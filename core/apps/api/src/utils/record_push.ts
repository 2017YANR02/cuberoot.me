import { regionalCompetitionReminders, regionalReminderDue, milestoneKinds, COMPETITION_MILESTONES, dueCompetitionReminders, parseCompetitionNotificationPreferences, COMPETITION_REMINDER_GRACE_MS } from '@cuberoot/shared/competition-notifications';
import { ANDROID_PUSH_APP_IDS, NOTIFICATION_PUSH_KINDS } from '@cuberoot/shared/notification-push';
import { countryRegistrationRecipient, fetchCompetitionRegistration } from './competition_notifications.js';
import { WcaReadDeferred } from './wca_source.js';
import { isChatUuid } from '@cuberoot/shared/chat';
import { notificationActionText } from './notify.js';
import { randomBytes } from 'node:crypto';
import { sql, query, withTransaction, type QueryRunner } from '../db/connection.js';
import { ApnsError, sendApnsRecord, type ApnsEnvironment } from './apns.js';
import { drainMonitorAlerts } from './monitor_alerts.js';
import { pushConfigured, type PushProvider } from './push_provider.js';
import { sendRecordPush } from './getui.js';
import { sendHuawei } from './huawei_push.js';
import { ExpiredWnsChannel, sendWns } from './wns.js';

// Chat inbox rows aggregate a conversation without copying private text into the inbox.
async function incomingChatBody(run: QueryRunner, key: string | null, recipient: string | null) {
  const conversationId = key?.startsWith('friend-chat:') ? key.slice('friend-chat:'.length) : null;
  if (!recipient || !isChatUuid(conversationId)) return '';
  const [message] = await run<{ body: string }>(`SELECT m.body FROM friend_chat_conversations c
    JOIN friend_chat_messages m ON m.conversation_id = c.id
    WHERE c.id = ? AND ?::bigint IN (c.user_low_id, c.user_high_id)
      AND m.sender_user_id = CASE WHEN c.user_low_id = ? THEN c.user_high_id ELSE c.user_low_id END
    ORDER BY m.sequence DESC LIMIT 1`, [conversationId, recipient, recipient]);
  return message?.body ?? '';
}

const milestoneSql = milestoneKinds.map(kind => `'${kind}'`).join(', ');
const competitionKinds = `'comp_announcement', ${milestoneSql}`;
const reminderCountry = "split_part(n.dedupe_key, ':', 5)";
const milestoneLeadSql = milestoneKinds.map(kind => `WHEN '${kind}' THEN '${COMPETITION_MILESTONES[kind].minutes}'`).join(' ');
const regionalMilestone = `(n.kind IN (${milestoneSql}) AND split_part(n.dedupe_key, ':', 4) =
  CASE n.kind ${milestoneLeadSql} END
  AND ${reminderCountry} ~ '^[a-z]{2}$')`;
const guestMilestone = `(d.user_id IS NULL AND ${regionalMilestone} AND n.user_key = '@comp-' || ${reminderCountry}
  AND ${reminderCountry} = ANY(d.guest_countries) AND n.kind = ANY(d.guest_milestones))`;
const accountMilestone = `(d.user_id IS NOT NULL AND ${regionalMilestone}
  AND ${countryRegistrationRecipient(reminderCountry, "split_part(n.dedupe_key, ':', 6)", 'n.kind')})`;
const ownerMatch = `((d.user_id IS NOT NULL AND n.user_key IN (u.wca_id, 'u' || u.id::text))
  OR ${guestMilestone}
  OR (d.user_id IS NULL AND n.kind = 'comp_announcement' AND substring(n.user_key from 7) = ANY(d.guest_countries)
      AND n.user_key LIKE '@comp-%'
      AND EXISTS (SELECT 1 FROM competition_announcement_events event WHERE event.comp_id = n.dedupe_key
        AND event.announced_at >= d.bound_at AND event.announced_at > NOW() - INTERVAL '1 hour')))`;
const supported = `(n.kind = 'wca_record' OR (d.push_version >= 3 AND n.kind NOT IN (${competitionKinds})) OR (d.push_version >= 2
      AND n.kind IN (${competitionKinds})
      AND (${guestMilestone} OR (${accountMilestone} AND (pref.user_id IS NULL OR pref.preferences->>'systemPush' = 'true')
          AND (pref.updated_at IS NULL OR pref.updated_at <= n.created_at))
        OR (n.kind = 'comp_announcement' AND (d.user_id IS NULL OR
          (u.wca_id IS NOT NULL AND pref.user_id IS NULL
           AND EXISTS (SELECT 1 FROM competition_announcement_events e WHERE e.comp_id = n.dedupe_key AND lower(e.payload->>'country') = lower(u.country_iso2)))))
        OR (pref.preferences->>'systemPush' = 'true' AND pref.updated_at <= n.created_at
        AND ((n.kind = 'comp_announcement' AND pref.preferences->>'announcements' = 'true')
          OR (n.kind IN ('comp_registration_open', 'comp_registration_close')
            AND split_part(n.dedupe_key, ':', 4) = CASE WHEN n.kind = 'comp_registration_open'
              THEN pref.preferences->>'registrationOpenMinutes' ELSE pref.preferences->>'registrationCloseMinutes' END
            AND EXISTS (SELECT 1 FROM comp_follows f WHERE f.comp_id = split_part(n.dedupe_key, ':', 1)
              AND f.wca_id IN (u.wca_id, 'u' || u.id::text))))))))`;

/** Inbox is the durable source. No replay before device opt-in or after an account switch. */
async function cleanExpiredPushData(): Promise<void> {
  await query("DELETE FROM notification_push_devices WHERE refreshed_at < NOW() - INTERVAL '30 days'");
  await query(`DELETE FROM notification_push_deliveries p USING notifications n
    WHERE p.notification_id = n.id AND n.created_at < NOW() - INTERVAL '7 days'`);
}

export async function sweepRecordPush(): Promise<boolean> {
  const targets = [...ANDROID_PUSH_APP_IDS, 'me.cuberoot.desktop'].flatMap(app =>
    (['getui', 'apns', 'huawei', 'wns'] as const).flatMap(provider =>
      (['sandbox', 'production'] as const).filter(environment => pushConfigured(app, provider, environment))
        .map(environment => [app, provider, environment])));
  if (!targets.length) return false;
  const targetWhere = targets.map(() => '(d.app_id = ? AND d.provider = ? AND d.environment = ?)').join(' OR ');
  const targetValues = targets.flat();
  await query(`INSERT INTO notification_push_deliveries (notification_id, installation_id)
    SELECT n.id, d.installation_id FROM notification_push_devices d LEFT JOIN app_users u ON u.id = d.user_id
    LEFT JOIN competition_notification_preferences pref ON pref.user_id = u.id
    JOIN notifications n ON ${ownerMatch}
    WHERE ${supported} AND u.merged_into_user_id IS NULL AND n.created_at >= d.bound_at
      AND n.created_at > NOW() - INTERVAL '1 hour' AND d.refreshed_at > NOW() - INTERVAL '30 days'
      AND (${targetWhere})
    ON CONFLICT (notification_id, installation_id) DO NOTHING`, targetValues);
  // Hold the device lock through each bounded provider request: logout/rebind waits for
  // an in-flight send, then removes the device and all queued deliveries atomically.
  for (let index = 0; index < 30; index++) {
    const processed = await withTransaction(async run => {
      const rows = await run<{ id: number; installation_id: string; provider: PushProvider; environment: ApnsEnvironment; app_id: string; client_id: string; notification_id: number; actor_name: string; title: string; excerpt: string; link: string; attempts: number; kind: string; paused_at: Date | null; dedupe_key: string | null; user_id: string; push_version: number; created_at: string; preferences: unknown; followed_at: number | null; preferences_at: string | null; regional: boolean; bound_at: string }>(
        `SELECT p.id, d.installation_id, d.provider, d.environment, p.attempts, p.notification_id, d.app_id, d.client_id, n.actor_name, n.title, n.excerpt, n.link, n.kind, n.dedupe_key, n.created_at, checks.paused_at, d.user_id, d.push_version,
           (${accountMilestone} OR ${guestMilestone}) AS regional, d.bound_at, pref.preferences, pref.updated_at AS preferences_at, f.created_at AS followed_at
         FROM notification_push_deliveries p JOIN notification_push_devices d USING (installation_id)
         JOIN notifications n ON n.id = p.notification_id LEFT JOIN app_users u ON u.id = d.user_id
         LEFT JOIN competition_notification_preferences pref ON pref.user_id = u.id
         LEFT JOIN competition_registration_checks checks ON checks.comp_id = split_part(n.dedupe_key, ':', 1)
         LEFT JOIN LATERAL (SELECT created_at FROM comp_follows WHERE comp_id = split_part(n.dedupe_key, ':', 1)
           AND wca_id IN (u.wca_id, 'u' || u.id::text) ORDER BY created_at DESC LIMIT 1) f ON true
         WHERE ${supported} AND u.merged_into_user_id IS NULL AND p.accepted_at IS NULL AND p.attempts < 5 AND p.next_attempt_at <= NOW()
           AND n.created_at >= d.bound_at AND n.created_at > NOW() - INTERVAL '1 hour'
           AND ${ownerMatch} AND d.refreshed_at > NOW() - INTERVAL '30 days'
           AND (${targetWhere})
         ORDER BY p.next_attempt_at LIMIT 1 FOR UPDATE OF p, d SKIP LOCKED`, targetValues);
      const row = rows[0];
      if (!row) return false;
      try {
        let expiresAt = new Date(row.created_at).getTime() + 3_600_000;
        const isMilestone = milestoneKinds.some(kind => kind === row.kind);
        if (isMilestone) {
          const prefs = parseCompetitionNotificationPreferences(row.preferences);
          const compId = row.dedupe_key?.split(':')[0];
          if (!compId) throw new Error('Invalid reminder');
          // Recheck a fresh schedule before every provider attempt, including retries.
          const comp = await fetchCompetitionRegistration(compId, row.kind);
          comp.pausedAt = row.paused_at ? new Date(row.paused_at).getTime() : null;
          const now = Date.now();
          const since = Math.max(Date.parse(row.bound_at), row.preferences_at ? Date.parse(row.preferences_at) : 0);
          const regional = row.regional ? regionalCompetitionReminders(comp).filter(r => regionalReminderDue(r, now, since)) : [];
          const followed = prefs && row.followed_at != null ? dueCompetitionReminders(comp, prefs, now,
            Math.max(Number(row.followed_at), Date.parse(row.preferences_at ?? ''))) : [];
          const reminder = [...regional, ...followed].find(r => r.key === row.dedupe_key);
          if (!reminder) {
            await run("UPDATE notification_push_deliveries SET attempts = 5, last_error = 'Reminder no longer due' WHERE id = ?", [row.id]);
            return true;
          }
          expiresAt = Math.min(reminder.fireAt + COMPETITION_REMINDER_GRACE_MS,
            reminder.minutes > 0 ? reminder.at : Infinity,
            row.kind === 'comp_registration_open' ? Date.parse(comp.registration_close!) : Infinity);
        }
        if (expiresAt <= Date.now()) {
          await run("UPDATE notification_push_deliveries SET attempts = 5, last_error = 'Expired' WHERE id = ?", [row.id]);
          return true;
        }
        // Preferences/follows can change during the source request; device ownership
        // remains locked, but recheck those independent subscriptions before sending.
        const allowed = await run(`SELECT n.id FROM notifications n
          JOIN notification_push_devices d ON d.installation_id = ? LEFT JOIN app_users u ON u.id = d.user_id
          LEFT JOIN competition_notification_preferences pref ON pref.user_id = u.id
          WHERE n.id = ? AND ${ownerMatch} AND ${supported} AND u.merged_into_user_id IS NULL`, [row.installation_id, row.notification_id]);
        if (!allowed.length) return true;
        const publicKind = NOTIFICATION_PUSH_KINDS.find(kind => kind !== 'inbox' && kind === row.kind);
        const chatBody = row.kind === 'friend_message' ? await incomingChatBody(run, row.dedupe_key, row.user_id) : '';
        const title = [row.actor_name, row.title].filter(Boolean).join(' · ') || 'CubeRoot';
        const excerpt = chatBody || row.excerpt || notificationActionText(row.kind) || row.title || title;
        // Existing signed-out clients open public competition links using this payload kind.
        const kind = isMilestone && (!publicKind || row.user_id == null) ? 'comp_announcement' : publicKind ?? 'inbox';
        const input = { title, excerpt, kind, link: kind === 'inbox' ? '/notifications' : row.link,
          clientId: row.client_id, requestId: randomBytes(16).toString('hex'),
          notificationId: Number(row.notification_id), recipientUid: row.user_id == null ? undefined : String(row.user_id), pushVersion: row.push_version, expiresAt };
        switch (row.provider) {
          case 'apns': await sendApnsRecord(row.app_id, row.environment, input); break;
          case 'getui': await sendRecordPush(row.app_id, input); break;
          case 'wns': await sendWns(row.app_id, input); break;
          case 'huawei': await sendHuawei(row.app_id, input, row.kind); break;
          default: throw new Error('Unsupported push transport');
        }
        await run('UPDATE notification_push_deliveries SET accepted_at = NOW(), attempts = attempts + 1, last_error = NULL WHERE id = ?', [row.id]);
      } catch (error) {
        if (error instanceof WcaReadDeferred) {
          // No provider attempt was made. Recheck eligibility after the source recovers.
          await run(`UPDATE notification_push_deliveries SET last_error = 'WCA check deferred',
            next_attempt_at = clock_timestamp() + make_interval(secs => ?) WHERE id = ?`, [error.retryAfterSeconds, row.id]);
          return true;
        }
        if (error instanceof ExpiredWnsChannel || (error instanceof ApnsError && error.invalidDevice)) {
          await run('DELETE FROM notification_push_devices WHERE installation_id = ?', [row.installation_id]);
          return true;
        }
        // Keep diagnostic codes only; never persist provider response bodies/tokens/CIDs.
        const message = error instanceof ApnsError ? error.message : error instanceof Error && /^(?:getui|wns|huawei) (?:HTTP|auth|push) \d+$/.test(error.message) ? error.message : 'Push attempt failed';
        await run(`UPDATE notification_push_deliveries SET attempts = ?, last_error = ?,
          next_attempt_at = NOW() + make_interval(secs => ?) WHERE id = ?`, [error instanceof ApnsError && !error.retryable ? 5 : row.attempts + 1, message, Math.min(900, 30 * 2 ** row.attempts), row.id]);
      }
      return true;
    });
    if (!processed) return false;
  }
  return true;
}

export function startRecordPushSweep(): void {
  let running = false;
  let pending = false;
  async function wake() {
    pending = true;
    if (running) return;
    running = true;
    try {
      while (pending) {
        pending = false;
        if (await sweepRecordPush()) pending = true;
      }
    } catch {
      console.warn('[record-push] sweep pending');
    } finally {
      running = false;
    }
  }

  // PostgreSQL delivers the signal after commit and coalesces identical signals in a transaction.
  void sql.listen('cuberoot_notification_push', wake, wake)
    .catch(() => console.warn('[record-push] listener unavailable'));
  let maintaining = false;
  const timer = setInterval(() => {
    void wake();
    if (maintaining) return;
    maintaining = true;
    void Promise.allSettled([cleanExpiredPushData(), drainMonitorAlerts()]).then(results => {
      if (results.some(result => result.status === 'rejected')) console.warn('[record-push] maintenance pending');
    }).finally(() => { maintaining = false; });
  }, 30_000);
  timer.unref();
}
