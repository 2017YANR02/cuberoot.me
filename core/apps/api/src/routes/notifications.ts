/**
 * 站内通知 —— 当前登录用户收件箱。
 * 写入侧在 utils/notify.ts(由 recon 评论/另解、论坛主题/回帖/举报触发),这里只读 + 标已读。
 * 收件人键 = ownerKey(requireAuth 的 user.wcaId)。
 */
import { ISO2_TO_CONTINENT } from '@cuberoot/shared/continent';
import { resolveIpCountry } from '../utils/ip_geolocation.js';
import { getIp } from '../utils/analytics_helpers.js';
import { checkRateLimit } from '../utils/rate_limit.js';
import { Hono } from 'hono';
import { query } from '../db/connection.js';
import { requireAuth } from '../utils/recon_helpers.js';
import { registrationWcaCountry } from '../utils/competition_notifications.js';
import { readTrafficDetail } from '../utils/traffic_alert_detail.js';
import { adminRecipients, rememberLang, verifyUnsubToken } from '../utils/notify.js';
import { publicUserIdsForOwnerKeys } from '../utils/account.js';
import { defaultRecordNotificationPreferences, parseRecordNotificationPreferences } from '@cuberoot/shared/record-notifications';
import { ISO2_TO_CR } from '../utils/record_format.js';
import { pushConfigured } from '../utils/push_provider.js';
import { parsePushDevice } from '../utils/push_device.js';
import { validMilestoneSelection, defaultCompetitionNotificationPreferences, parseCompetitionNotificationPreferences } from '@cuberoot/shared/competition-notifications';

export const notificationRoutes = new Hono();

notificationRoutes.get('/notifications/push/config', async (c) => {
  c.header('Cache-Control', 'no-store');
  return c.json({ enabled: pushConfigured(c.req.query('appId') ?? '', c.req.query('provider'), c.req.query('environment')) });
});

notificationRoutes.put('/notifications/push/device', async (c) => {
  c.header('Cache-Control', 'no-store');
  const body = await c.req.json().catch(() => null);
  const guest = !c.req.header('Authorization') && body && Object.hasOwn(body, 'guestCountries');
  const user = guest ? null : await requireAuth(c);
  let countries: string[] | null = null;
  let guestMilestones: string[] | undefined;
  if (guest) {
    checkRateLimit(getIp(c), { bucket: 'guest-competition-device', max: 120 });
    if (Object.hasOwn(body, 'guestMilestones')) {
      if (!validMilestoneSelection(body.guestMilestones)) return c.json({ error: 'Invalid competition milestones' }, 400);
      guestMilestones = [...body.guestMilestones].sort();
      delete body.guestMilestones;
    }
    const selection = body.guestCountries;
    delete body.guestCountries;
    if (selection === null) {
      const country = await resolveIpCountry(getIp(c));
      countries = country ? [country] : [];
    } else if (Array.isArray(selection) && selection.length <= 256 &&
      selection.every(code => typeof code === 'string' && /^[a-z]{2}$/.test(code) && ISO2_TO_CONTINENT[code.toUpperCase()])) {
      countries = [...new Set<string>(selection)].sort();
    } else return c.json({ error: 'Invalid competition countries' }, 400);
  }
  const device = parsePushDevice(body);
  if (!device) return c.json({ error: 'Invalid push device' }, 400);
  if (!pushConfigured(device.appId, device.provider, device.environment)) return c.json({ error: 'Push is not configured' }, 503);
  const id = user ? await userIdForOwnerKey(user.wcaId) : null;
  if (user && id == null) return c.json({ error: 'Account not found' }, 404);
  if (guest && device.pushVersion !== 3) return c.json({ error: 'Updated app required' }, 400);
  try {
    const rows = await query(`INSERT INTO notification_push_devices (installation_id, secret_hash, user_id, app_id, client_id, provider, environment, push_version, guest_countries, guest_milestones)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, string_to_array(?::text, ','), string_to_array(?::text, ',')) ON CONFLICT (installation_id) DO UPDATE SET
        guest_milestones = CASE WHEN ? THEN EXCLUDED.guest_milestones ELSE notification_push_devices.guest_milestones END,
        guest_countries = EXCLUDED.guest_countries, user_id = EXCLUDED.user_id, app_id = EXCLUDED.app_id, client_id = EXCLUDED.client_id,
        provider = EXCLUDED.provider, environment = EXCLUDED.environment, push_version = EXCLUDED.push_version,
        bound_at = CASE WHEN notification_push_devices.user_id IS NOT DISTINCT FROM EXCLUDED.user_id
          AND (NOT ? OR notification_push_devices.guest_milestones = EXCLUDED.guest_milestones)
          AND notification_push_devices.guest_countries IS NOT DISTINCT FROM EXCLUDED.guest_countries
          AND notification_push_devices.push_version = EXCLUDED.push_version AND notification_push_devices.app_id = EXCLUDED.app_id
          AND notification_push_devices.provider = EXCLUDED.provider AND notification_push_devices.environment = EXCLUDED.environment
          THEN notification_push_devices.bound_at ELSE NOW() END, refreshed_at = NOW()
      WHERE notification_push_devices.secret_hash = EXCLUDED.secret_hash RETURNING installation_id`,
    [device.installationId, device.secretHash, id, device.appId, device.clientId, device.provider, device.environment, device.pushVersion, countries?.join(',') ?? null, (guestMilestones ?? ['comp_registration_open']).join(','), guestMilestones !== undefined, guestMilestones !== undefined]);
    if (!rows.length) return c.json({ error: 'Device binding conflict' }, 409);
  } catch (error) {
    if ((error as { code?: string }).code === '23505') return c.json({ error: 'Device binding conflict' }, 409);
    throw error;
  }
  return c.json({ ok: true });
});

// A device-scoped 256-bit credential permits retrying logout revocation after
// its account session has already been removed. It grants no read/send access.
notificationRoutes.delete('/notifications/push/device', async (c) => {
  c.header('Cache-Control', 'no-store');
  const device = parsePushDevice(await c.req.json().catch(() => null), true);
  if (!device) return c.json({ error: 'Invalid device credential' }, 400);
  await query('DELETE FROM notification_push_devices WHERE installation_id = ? AND secret_hash = ?',
    [device.installationId, device.secretHash]);
  return c.json({ ok: true });
});

/** ownerKey(真 wca_id 或 `u<uid>`)→ app_users.id。查不到返回 null。 */
async function userIdForOwnerKey(key: string): Promise<number | null> {
  const rows = await query<{ id: number }>(
    `SELECT id FROM app_users WHERE wca_id = ? OR ('u' || id::text) = ? LIMIT 1`,
    [key, key],
  );
  return rows[0]?.id != null ? Number(rows[0].id) : null;
}

/** 关掉某人的邮件通知。幂等:重复退订不报错。返回是否命中账号。 */
async function disableEmailNotify(ownerKey: string): Promise<boolean> {
  const id = await userIdForOwnerKey(ownerKey);
  if (id == null) return false;
  await query('UPDATE app_users SET email_notify = FALSE WHERE id = ?', [id]);
  return true;
}

/** 退订结果页(免登录,邮件里点进来的人不一定还有会话)。双语 + 跟随系统深浅色。 */
function unsubPage(ok: boolean): string {
  const title = ok ? '已退订' : '链接无效';
  const zh = ok
    ? '你不会再收到新消息的邮件通知了。消息列表不受影响。'
    : '这个退订链接无效或已失效。';
  const en = ok
    ? 'You will no longer receive email notifications. Your inbox is unaffected.'
    : 'This unsubscribe link is invalid or expired.';
  const back = ok
    ? `<p style="margin:20px 0 0"><a href="https://cuberoot.me/notifications" style="color:#0b7;font-size:14px">想改回来?在「消息」页重新打开 / Re-enable in Notifications</a></p>`
    : '';
  return `<!doctype html><html lang="zh-Hans"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} — cuberoot.me</title>
<style>
  :root { color-scheme: light dark; }
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
    font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; background:#faf9f5; color:#181716; }
  main { max-width:460px; padding:32px 24px; }
  h1 { font-size:20px; margin:0 0 12px; }
  p { margin:0 0 8px; font-size:14px; line-height:1.6; }
  .en { color:#888; }
  @media (prefers-color-scheme: dark) { body { background:#1c1917; color:#f0ebe3; } .en { color:#999; } }
</style></head>
<body><main>
  <h1>${title}</h1>
  <p>${zh}</p>
  <p class="en">${en}</p>
  ${back}
</main></body></html>`;
}

// GET /v1/notifications/unsubscribe?t=… — 邮件里点进来的退订(免登录,签名令牌)
notificationRoutes.get('/notifications/unsubscribe', async (c) => {
  c.header('Cache-Control', 'no-store');
  const key = verifyUnsubToken(c.req.query('t') ?? '');
  const ok = key ? await disableEmailNotify(key) : false;
  return c.html(unsubPage(ok), ok ? 200 : 400);
});

// POST /v1/notifications/unsubscribe?t=… — 邮件客户端一键退订(RFC 8058,无正文交互)
notificationRoutes.post('/notifications/unsubscribe', async (c) => {
  c.header('Cache-Control', 'no-store');
  const key = verifyUnsubToken(c.req.query('t') ?? '');
  if (!key) return c.json({ error: 'Invalid token' }, 400);
  await disableEmailNotify(key);
  return c.json({ ok: true });
});

// GET /v1/notifications/prefs — 当前用户的通知偏好
notificationRoutes.get('/notifications/prefs', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  const id = await userIdForOwnerKey(user.wcaId);
  if (id == null) return c.json({ emailNotify: false });
  const rows = await query<{ email_notify: boolean }>(
    'SELECT email_notify FROM app_users WHERE id = ?', [id],
  );
  return c.json({ emailNotify: rows[0]?.email_notify ?? true });
});

// PUT /v1/notifications/prefs — 开 / 关邮件通知
notificationRoutes.put('/notifications/prefs', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  const body = await c.req.json<{ emailNotify?: boolean }>().catch(() => ({} as { emailNotify?: boolean }));
  if (typeof body.emailNotify !== 'boolean') {
    return c.json({ error: 'emailNotify (boolean) is required' }, 400);
  }
  const id = await userIdForOwnerKey(user.wcaId);
  if (id == null) return c.json({ error: 'Account not found' }, 404);
  await query('UPDATE app_users SET email_notify = ? WHERE id = ?', [body.emailNotify, id]);
  return c.json({ ok: true, emailNotify: body.emailNotify });
});

notificationRoutes.get('/notifications/records', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  const id = await userIdForOwnerKey(user.wcaId);
  if (id == null) return c.json({ error: 'Account not found' }, 404);
  const rows = await query<{ wca_id: string | null; country_iso2: string | null; preferences: unknown; email_ready: boolean }>(
    `SELECT u.wca_id, u.country_iso2, p.preferences, EXISTS (SELECT 1 FROM auth_identities i
       WHERE i.user_id = u.id AND i.provider = 'email' AND i.verified_at IS NOT NULL) AS email_ready
     FROM app_users u LEFT JOIN record_notification_preferences p ON p.user_id = u.id WHERE u.id = ?`, [id],
  );
  return c.json({ preferences: parseRecordNotificationPreferences(rows[0]?.preferences) ?? defaultRecordNotificationPreferences(),
    homeCountry: rows[0]?.wca_id ? rows[0].country_iso2 ?? null : null,
    ownWcaId: rows[0]?.wca_id ?? null, emailReady: rows[0]?.email_ready ?? false,
    countries: Object.keys(ISO2_TO_CR).map(code => code.toLowerCase()) });
});

notificationRoutes.put('/notifications/records', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  const preferences = parseRecordNotificationPreferences(await c.req.json().catch(() => null));
  if (!preferences || preferences.regions.some(code => /^[a-z]/.test(code) && !ISO2_TO_CR[code.toUpperCase()])) {
    return c.json({ error: 'Invalid record notification preferences' }, 400);
  }
  const id = await userIdForOwnerKey(user.wcaId);
  if (id == null) return c.json({ error: 'Account not found' }, 404);
  await query(`INSERT INTO record_notification_preferences (user_id, preferences) VALUES (?, ?)
    ON CONFLICT (user_id) DO UPDATE SET preferences = EXCLUDED.preferences, updated_at = NOW()`, [id, preferences]);
  return c.json({ preferences });
});

notificationRoutes.get('/notifications/competitions', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  const id = await userIdForOwnerKey(user.wcaId);
  if (id == null) return c.json({ error: 'Account not found' }, 404);
  const rows = await query<{ preferences: unknown; country: string | null; has_wca_id: boolean; registration_country: string | null }>(`SELECT p.preferences, u.wca_id IS NOT NULL AS has_wca_id,
    CASE WHEN u.wca_id IS NOT NULL THEN ${registrationWcaCountry} END AS registration_country,
    CASE WHEN u.wca_id IS NOT NULL THEN u.country_iso2 END AS country
    FROM app_users u LEFT JOIN competition_notification_preferences p ON p.user_id = u.id WHERE u.id = ?`, [id]);
  const defaults = defaultCompetitionNotificationPreferences(rows[0]?.country);
  if (rows[0]?.registration_country) { defaults.countryRegistration = true; defaults.systemPush = true; }
  return c.json({ preferences: parseCompetitionNotificationPreferences(rows[0]?.preferences) ?? defaults,
    hasWcaId: rows[0]?.has_wca_id === true, countries: Object.keys(ISO2_TO_CONTINENT).map(code => code.toLowerCase()) });
});

notificationRoutes.put('/notifications/competitions', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  const body = await c.req.json().catch(() => null);
  const preferences = parseCompetitionNotificationPreferences(body);
  if (!preferences || preferences.regions.some(code => /^[a-z]/.test(code) && !ISO2_TO_CONTINENT[code.toUpperCase()])) {
    return c.json({ error: 'Invalid competition notification preferences' }, 400);
  }
  const id = await userIdForOwnerKey(user.wcaId);
  if (id == null) return c.json({ error: 'Account not found' }, 404);
  // Older clients only know the followed-competition controls. Preserve the regional switch on update.
  const { countryRegistration, ...previousFields } = preferences;
  const saved = Object.hasOwn(body, 'countryRegistration') ? { ...previousFields, countryRegistration } : previousFields;
  const [row] = await query<{ preferences: unknown }>(`INSERT INTO competition_notification_preferences AS p (user_id, preferences) VALUES (?, ?)
    ON CONFLICT (user_id) DO UPDATE SET preferences = p.preferences || EXCLUDED.preferences,
      updated_at = CASE WHEN p.preferences IS DISTINCT FROM (p.preferences || EXCLUDED.preferences) THEN NOW() ELSE p.updated_at END
    RETURNING preferences`, [id, saved]);
  return c.json({ preferences: parseCompetitionNotificationPreferences(row!.preferences) });
});

interface NotificationRow {
  id: number;
  kind: string;
  membership_grant: { lifetime: boolean; nameEn: string } | null;
  actor_key: string;
  actor_name: string;
  title: string;
  excerpt: string;
  link: string;
  created_at: string;
  read_at: string | null;
}

// An inbox push contains only its ID, never a private assignment URL.
notificationRoutes.get('/notifications/:id/homework', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  const id = c.req.param('id');
  if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n) return c.json({ link: null });
  const [row] = await query<{ link: string }>(
    `SELECT link FROM notifications
     WHERE user_key = ? AND id = ? AND kind = 'teaching_message'
       AND dedupe_key LIKE 'teaching-homework:%'`,
    [user.wcaId, id],
  );
  const valid = /^\/training\/[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?\?start=[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
  return c.json({ link: row && valid.test(row.link) ? row.link : null });
});

// GET /v1/notifications — 最近通知(默认 30 条)
notificationRoutes.get('/notifications', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  const requestedLimit = c.req.query('limit') ?? '30';
  if (!/^[1-9]\d*$/.test(requestedLimit) || !Number.isSafeInteger(Number(requestedLimit))) {
    return c.json({ error: 'Invalid notification limit' }, 400);
  }
  const limit = Math.min(100, Number(requestedLimit));
  const term = (c.req.query('q') ?? '').trim();
  const unreadOnly = c.req.query('unread') === '1';
  const categoryKinds = (c.req.query('categoryKinds') ?? '')
    .split(',')
    .map((k) => k.trim())
    .filter((k) => /^[a-z0-9_]{1,32}$/.test(k));
  const params: unknown[] = [user.wcaId];
  let filter = '';
  const id = c.req.query('id');
  if (id !== undefined) {
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return c.json({ error: 'Invalid notification id' }, 400);
    filter += ' AND id = ?';
    params.push(id);
  }
  if (unreadOnly) {
    filter += ' AND read_at IS NULL';
  }
  if (c.req.query('homework') === '1') {
    // The learning home only prompts for work that this account can start now.
    filter += ` AND kind = 'teaching_message' AND dedupe_key LIKE 'teaching-homework:%'
      AND EXISTS (
        SELECT 1 FROM training_assignments a
        JOIN organizations o ON o.id = a.organization_id AND o.status = 'active'
        JOIN training_assignment_targets t ON t.organization_id = a.organization_id AND t.assignment_id = a.id
        JOIN student_profiles s ON s.organization_id = t.organization_id AND s.id = t.student_id
        JOIN app_users u ON u.id = s.account_user_id AND u.merged_into_user_id IS NULL
        WHERE a.id::text = split_part(notifications.dedupe_key, ':', 2)
          AND a.status = 'published' AND a.starts_at <= NOW() AND (a.ends_at IS NULL OR NOW() < a.ends_at)
          AND t.target_kind = 'student' AND s.status = 'active'
          AND COALESCE(NULLIF(u.wca_id, ''), 'u' || u.id::text) = notifications.user_key
          AND notifications.link = '/training/' || o.slug || ? || a.id::text
      )`;
    params.push('?start=');
  }
  if (categoryKinds.length > 0) {
    filter += ' AND kind = ANY(?::text[])';
    params.push(categoryKinds);
  }
  if (term) {
    const kinds = (c.req.query('kinds') ?? '').split(',').filter(Boolean);
    let zone = c.req.query('tz') || 'UTC';
    try {
      zone = new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions().timeZone;
    } catch {
      zone = 'UTC';
    }
    filter += ` AND (strpos(lower(concat_ws(' ', actor_name, actor_key, title, excerpt, link,
      to_char(created_at AT TIME ZONE ?, 'YYYY-MM-DD HH24:MI'))), lower(?)) > 0
      OR kind = ANY(?::text[]))`;
    params.push(zone, term, kinds);
  }
  const before = c.req.query('before');
  if (before && /^\d{1,18}$/.test(before)) {
    if (term) {
      filter += ' AND id < ?';
      params.push(before);
    } else {
      filter += ' AND (created_at, id) < (SELECT created_at, id FROM notifications WHERE user_key = ? AND id = ?)';
      params.push(user.wcaId, before);
    }
  }
  const order = term ? 'id DESC' : 'created_at DESC, id DESC';
  const rows = await query<NotificationRow>(
    `SELECT id, kind, actor_key, actor_name, title, excerpt, link, created_at, read_at,
            CASE WHEN kind = 'membership_granted' AND dedupe_key LIKE 'membership:grant:%' THEN (
              SELECT json_build_object('lifetime', p.period = 'lifetime', 'nameEn', p.name_en)
              FROM membership_orders o JOIN membership_plans p ON p.slug = o.plan_slug
              WHERE o.out_trade_no = split_part(notifications.dedupe_key, ':', 3)
                AND o.wca_id = notifications.user_key AND o.provider = 'manual'
            ) END AS membership_grant
       FROM notifications WHERE user_key = ?${filter} ORDER BY ${order} LIMIT ?`,
    [...params, limit],
  );
  const userIds = await publicUserIdsForOwnerKeys(rows.map((r) => r.actor_key));
  const tapped = id && rows.length === 1 && Number(rows[0].id) === Number(id) ? rows[0] : undefined;
  const traffic = tapped?.kind === 'monitor_alert' && tapped.title === 'CubeRoot 流量巡检异常'
    && adminRecipients().includes(user.wcaId)
    ? await readTrafficDetail(tapped.excerpt, tapped.created_at) : undefined;
  const items = rows.map((r) => ({
    ...(traffic ? { traffic } : {}),
    ...(r.membership_grant ? { membershipGrant: r.membership_grant } : {}),
    id: Number(r.id),
    kind: r.kind,
    actorKey: r.actor_key,
    actorName: r.actor_name,
    actorUserId: userIds.get(r.actor_key) ?? null,
    title: r.title,
    excerpt: r.excerpt,
    link: r.link,
    createdAt: r.created_at,
    read: r.read_at != null,
  }));
  return c.json(term ? { items } : items);
});

// GET /v1/notifications/unread?lang=zh|en — 未读数(给红点角标)
//
// ?lang 顺带记住这人的站点语言(通知邮件按收件人语言发)。搭这个端点的车,是因为它是唯一
// 「每个登录用户都会周期性打」的已认证请求 —— 收件人的语言只有他自己在场时才能知道,
// 发通知的那一刻在场的是 actor。rememberLang 内部 memo + 幂等,轮询频繁也不会写放大。
notificationRoutes.get('/notifications/unread', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  rememberLang(user.wcaId, c.req.query('lang'));
  const rows = await query<{ count: number }>(
    'SELECT COUNT(*)::int AS count FROM notifications WHERE user_key = ? AND read_at IS NULL',
    [user.wcaId],
  );
  return c.json({ count: Number(rows[0]?.count ?? 0) });
});

// POST /v1/notifications/read — 标记已读。body 省略 = 全部已读;{ ids: [...] } = 只标这些
notificationRoutes.post('/notifications/read', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  const raw = await c.req.text();
  let body: { ids?: number[] };
  try {
    const parsed: unknown = raw.trim() ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return c.json({ error: 'Invalid read request' }, 400);
    body = parsed as { ids?: number[] };
  } catch { return c.json({ error: 'Invalid read request' }, 400); }
  if (body.ids !== undefined && (!Array.isArray(body.ids) || body.ids.length > 100
    || !body.ids.every(n => Number.isSafeInteger(n) && n > 0))) return c.json({ error: 'Invalid notification IDs' }, 400);
  const ids = body.ids ?? [];
  if (body.ids !== undefined && ids.length === 0) return c.json({ ok: true });

  if (ids.length > 0) {
    // ids 已过滤为整数,占位符按个数展开(query() 只做 ? → $N,不接 JS 数组当 PG array)
    const holes = ids.map(() => '?').join(',');
    await query(
      `UPDATE notifications SET read_at = NOW()
        WHERE user_key = ? AND read_at IS NULL AND id IN (${holes})`,
      [user.wcaId, ...ids],
    );
  } else {
    await query(
      'UPDATE notifications SET read_at = NOW() WHERE user_key = ? AND read_at IS NULL',
      [user.wcaId],
    );
  }
  return c.json({ ok: true });
});

// POST /v1/notifications/unread — 将指定通知标回未读({ ids: [...] })
notificationRoutes.post('/notifications/unread', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  const raw = await c.req.text();
  let body: { ids?: number[] };
  try {
    const parsed: unknown = raw.trim() ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return c.json({ error: 'Invalid unread request' }, 400);
    body = parsed as { ids?: number[] };
  } catch { return c.json({ error: 'Invalid unread request' }, 400); }
  if (!Array.isArray(body.ids) || body.ids.length === 0 || body.ids.length > 100
    || !body.ids.every(n => Number.isSafeInteger(n) && n > 0)) {
    return c.json({ error: 'Invalid notification IDs' }, 400);
  }
  const holes = body.ids.map(() => '?').join(',');
  await query(
    `UPDATE notifications SET read_at = NULL
      WHERE user_key = ? AND read_at IS NOT NULL AND id IN (${holes})`,
    [user.wcaId, ...body.ids],
  );
  return c.json({ ok: true });
});
