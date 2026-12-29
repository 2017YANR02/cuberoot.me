import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { COMP_CHAT_REACTIONS, CHAT_MENTION_LIMIT, broadcastKey, type ChatMention, type ChatBroadcast } from '@cuberoot/shared/forum';
import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import { ownerKey, isWcaIdFormat } from '@cuberoot/shared/account';
import { query, withTransaction, type QueryRunner } from '../db/connection.js';
import { findUserByWcaId } from '../utils/account.js';
import { getIp } from '../utils/analytics_helpers.js';
import { needsWordReview } from '../utils/forum_words.js';
import { adminRecipients, insertNotifications, notify } from '../utils/notify.js';
import { checkRateLimit, optionalAuth, requireAuth } from '../utils/recon_helpers.js';

export const compChatRoutes = new Hono();
const validRound = /^[a-z0-9_]{1,24}:[a-z0-9]{1,6}$/;
const validId = (s: string) => /^[1-9]\d{0,15}$/.test(s) && Number.isSafeInteger(Number(s));

compChatRoutes.use('/comp/chat/:compId/*', bodyLimit({ maxSize: 4096 }), async (c, next) => {
  c.header('Cache-Control', 'no-store');
  const id = c.req.param('compId');
  if (!id || !/^[A-Za-z0-9_]{1,64}$/.test(id)) throw new HTTPException(400);
  const reading = c.req.method === 'GET';
  checkRateLimit(getIp(c), { bucket: reading ? 'comp-chat-read' : 'comp-chat-write', max: reading ? 1200 : 90 });
  await next();
});

async function author(c: Parameters<typeof requireAuth>[0]) {
  const user = await requireAuth(c);
  const uid = user.uid ?? (user.realWcaId ? (await findUserByWcaId(user.realWcaId))?.id : null);
  if (!uid) throw new HTTPException(401);
  checkRateLimit(String(uid), { bucket: 'comp-chat-user', max: 20 });
  return { ...user, uid };
}

function parseBroadcast(target: ChatBroadcast) {
  if (!Array.isArray(target) || typeof target[0] !== 'string' || !validRound.test(target[0])) throw new HTTPException(400);
  const [round, kind, person, value] = target;
  if (kind === 'progress' && target.length === 2) return broadcastKey([round, kind]);
  if ((kind === 'single' || kind === 'average') && target.length === 4 && typeof person === 'string'
    && person.trim() && person.length <= 200 && !/[\x00-\x1f]/.test(person) && Number.isSafeInteger(value) && value > 0)
    return broadcastKey([round, kind, person, value]);
  throw new HTTPException(400);
}

// Only explicit, non-overlapping spans of visible text can notify someone.
function parseMentions(body: string, input: ChatMention[] = []) {
  if (!Array.isArray(input) || input.length > CHAT_MENTION_LIMIT) throw new HTTPException(400);
  let end = 0;
  return input.map((m): ChatMention => {
    if (!m || !Number.isInteger(m.start) || m.start < end || typeof m.name !== 'string' || !m.name.trim()
      || m.name.length > 100 || !body.startsWith('@' + m.name, m.start)) throw new HTTPException(400);
    const { start, name } = m;
    end = start + name.length + 1;
    if (typeof m.userId === 'string' && validId(m.userId) && !m.person) return { start, name, userId: m.userId };
    if (!m.userId && typeof m.person === 'string' && m.person.trim() && m.person.length <= 200)
      return { start, name, person: m.person };
    throw new HTTPException(400);
  });
}

compChatRoutes.get('/comp/chat/:compId', async c => {
  const { round, before, message, sender } = c.req.query();
  if ((round != null && !validRound.test(round)) || (before != null && !validId(before))
    || (sender != null && !validId(sender))
    || (message != null && !validId(message))) throw new HTTPException(400);
  const args: unknown[] = [c.req.param('compId')];
  let filter = '';
  if (round) { filter += ' AND m.round_key = ?'; args.push(round); }
  if (c.req.query('head') === '1') {
    const [last] = await query<{ id: string }>(
      `SELECT m.id::text AS id FROM comp_chat_messages m WHERE m.comp_id = ?${filter} ORDER BY m.id DESC LIMIT 1`, args);
    return c.json({ latest: last?.id ?? '0' });
  }
  if (before) { filter += ' AND m.id < ?'; args.push(before); }
  if (message) { filter += ' AND m.id = ?'; args.push(message); }
  if (sender) { filter += ' AND u.id = ?'; args.push(sender); }
  const viewer = await optionalAuth(c);
  const rows = await query(
    `SELECT m.id::text AS id, m.round_key AS round, m.body, m.quote, m.mentions, m.created_at AS "createdAt",
            (SELECT json_agg(summary) FROM (
               SELECT reaction, count(*)::int AS count, bool_or(user_id = ?) AS mine
               FROM comp_chat_reactions WHERE message_id = m.id GROUP BY reaction
             ) summary) AS reactions,
            u.id::text AS "userId", u.display_name AS name, u.avatar_url AS "avatarUrl",
            u.avatar_preset AS "avatarPreset", u.wca_id AS "wcaId", u.forum_banned AS banned,
            CASE WHEN p.id IS NOT NULL THEN json_build_object(
              'id', p.id::text, 'round', p.round_key, 'body', p.body, 'quote', p.quote,
              'userId', a.id::text, 'name', a.display_name, 'wcaId', a.wca_id) END AS reply
     FROM comp_chat_messages m LEFT JOIN app_users u ON u.id = m.user_id AND u.merged_into_user_id IS NULL
     LEFT JOIN comp_chat_messages p ON p.id = m.reply_to AND p.comp_id = m.comp_id AND p.round_key = m.round_key
     LEFT JOIN app_users a ON a.id = p.user_id AND a.merged_into_user_id IS NULL
     WHERE m.comp_id = ?${filter} ORDER BY m.id DESC LIMIT 51`, [viewer?.uid ?? 0, ...args]);
  // Only the timestamp comes from the notification log. Current competition
  // results determine whether a record still stands after corrections.
  const observations = !message && c.req.query('records') === '1' ? await query(
    `SELECT (payload->>'eventId') || ':' || (payload->>'roundId') AS round,
            COALESCE(NULLIF(payload->>'personWcaId', ''), payload->>'personName') AS person,
            payload->>'type' AS kind, payload->'attemptResult' AS value, observed_at AS "at"
       FROM record_notification_events WHERE comp_id = ?
         AND payload->>'tag' IN ('WR','CR','NR','AsR','AfR','ER','NAR','SAR','OcR')`, [args[0]]) : undefined;
  const broadcasts = !message && !sender && c.req.query('broadcasts') === '1' ? await query(
    `SELECT target, reaction, count(*)::int AS count, bool_or(user_id = ?) AS mine
       FROM comp_chat_broadcast_reactions WHERE comp_id = ? GROUP BY target, reaction`, [viewer?.uid ?? 0, args[0]]) : undefined;
  return c.json({ broadcasts, messages: rows.slice(0, 50).reverse(), more: rows.length > 50, observations });
});

compChatRoutes.post('/comp/chat/:compId', async c => {
  const { uid, wcaId, name } = await author(c);
  const input = await c.req.json().catch(() => null);
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  // Only accept a locator. Never persist a client-supplied time, badge or announcement.
  const ref = input?.quote;
  if (ref != null && ref.kind !== 'progress' && (typeof ref.person !== 'string' || !ref.person.trim() || ref.person.length > 200
    || !(ref.kind === 'single' || ref.kind === 'average' || (Number.isInteger(ref.kind) && ref.kind >= 1 && ref.kind <= 5))))
    throw new HTTPException(400);
  const quote = ref == null ? null : ref.kind === 'progress' ? { kind: 'progress', person: '' } : { person: ref.person, kind: ref.kind };
  const replyTo = input?.replyTo ?? null;
  if (replyTo !== null && (typeof replyTo !== 'string' || !validId(replyTo) || quote)) throw new HTTPException(400);
  if ((!body && !quote) || body.length > 300 || typeof input?.round !== 'string' || !validRound.test(input.round))
    throw new HTTPException(400);
  if (needsWordReview(body) || (quote && needsWordReview(quote.person))) return c.json({ error: 'REVISE' }, 422);
  const compId = c.req.param('compId');
  const mentions = parseMentions(body, input.mentions);
  // WCA names and nicknames can differ. A missing results database must not block chat.
  const ids = mentions.flatMap(m => m.person && isWcaIdFormat(m.person) ? [m.person] : []);
  const official = ids.length ? await query<{ wca_id: string; name: string }>(
    'SELECT wca_id, name FROM wca_persons WHERE wca_id = ANY(?::text[])', [ids],
  ).catch(() => []) : [];
  const insert = (run: QueryRunner) => run<{ id: string }>(
    `INSERT INTO comp_chat_messages (comp_id, round_key, user_id, body, quote, reply_to, mentions)
     SELECT ?, ?, id, ?, ?, ?, ?::jsonb FROM app_users WHERE id = ? AND NOT forum_banned AND merged_into_user_id IS NULL
     RETURNING id`, [compId, input.round, body, quote, replyTo, mentions.length ? mentions : null, uid]);
  const rows = replyTo || mentions.length ? await withTransaction(async tx => {
    // Muting either way suppresses inbox alerts, including when replying and mentioning together.
    const unblocked = `NOT EXISTS (SELECT 1 FROM user_blocks b WHERE
      (b.blocker_user_id = u.id AND b.blocked_user_id = ?) OR
      (b.blocked_user_id = u.id AND b.blocker_user_id = ?))`;
    let replyOwner: string | undefined;
    if (replyTo) {
      const [parent] = await tx<{ uid: number | null; wca_id: string | null }>(
        `SELECT u.id AS uid, u.wca_id FROM comp_chat_messages m
         LEFT JOIN app_users u ON u.id = m.user_id AND u.merged_into_user_id IS NULL AND ${unblocked}
         WHERE m.id = ? AND m.comp_id = ? AND m.round_key = ? FOR KEY SHARE OF m`,
        [uid, uid, replyTo, compId, input.round]);
      if (!parent) throw new HTTPException(409);
      if (parent.uid && Number(parent.uid) !== uid) replyOwner = ownerKey(Number(parent.uid), parent.wca_id);
    }
    const recipients = new Set<string>();
    for (const m of mentions) {
      // A newcomer with only a competition name cannot identify a site account.
      if (m.userId === undefined && !isWcaIdFormat(m.person)) continue;
      const [target] = await tx<{ id: string; display_name: string; wca_id: string | null }>(
        `SELECT u.id, u.display_name, u.wca_id FROM app_users u WHERE u.merged_into_user_id IS NULL AND ${unblocked}
         AND u.${m.userId ? 'id' : 'wca_id'} = ?`, [uid, uid, m.userId ?? m.person]);
      if (!target) continue;
      const name = m.userId ? target.display_name : official.find(row => row.wca_id === m.person)?.name;
      if (!name || ![true, false].some(zh => displayCuberName(name, zh) === m.name)) {
        if (m.userId) throw new HTTPException(422);
        continue;
      }
      const key = ownerKey(Number(target.id), target.wca_id);
      if (Number(target.id) !== uid && key !== replyOwner) recipients.add(key);
    }
    const sent = await insert(tx);
    if (!sent.length) return sent;
    const common = {
      actorKey: wcaId, actorName: name, title: compId, excerpt: body,
      link: '/wca/comp/' + compId + '?view=result&chat=' + sent[0].id,
      dedupeKey: 'comp-chat:' + sent[0].id, email: false,
    };
    if (replyOwner) await insertNotifications({ ...common, recipients: [replyOwner], kind: 'comp_chat_reply' }, tx);
    if (recipients.size) await insertNotifications({ ...common, recipients: [...recipients], kind: 'comp_chat_mention' }, tx);
    return sent;
  }) : await insert(query);
  if (!rows.length) return c.json({ error: 'BANNED' }, 403);
  return c.json(rows[0], 201);
});

// Names and avatars are fetched only when someone inspects a particular emoji.
compChatRoutes.get('/comp/chat/:compId/:id/reaction', async c => {
  const { id, compId } = c.req.param();
  const { reaction, target, after } = c.req.query();
  if ((id !== 'broadcast' && !validId(id)) || !COMP_CHAT_REACTIONS.some(emoji => emoji === reaction)
    || (after !== undefined && !validId(after))) throw new HTTPException(400);
  const broadcast = id === 'broadcast';
  let key = id;
  if (broadcast) {
    try { key = parseBroadcast(JSON.parse(target)); } catch { throw new HTTPException(400); }
  }
  const viewer = await optionalAuth(c);
  const source = broadcast
    ? 'comp_chat_broadcast_reactions r'
    : 'comp_chat_reactions r JOIN comp_chat_messages m ON m.id = r.message_id';
  const scope = broadcast ? 'r.comp_id = ? AND r.target = ?' : 'm.comp_id = ? AND m.id = ?';
  const rows = await query<{ cursor: string; name: string; avatarUrl: string | null; avatarPreset: string | null; mine: boolean }>(
    `SELECT u.id::text AS cursor, u.display_name AS name, u.avatar_url AS "avatarUrl",
            u.avatar_preset AS "avatarPreset", u.id = ? AS mine
     FROM ${source} JOIN app_users u ON u.id = r.user_id AND u.merged_into_user_id IS NULL
     WHERE ${scope} AND r.reaction = ? AND r.user_id > ?
     ORDER BY r.user_id LIMIT 31`, [viewer?.uid ?? 0, compId, key, reaction, after ?? '0']);
  return c.json({
    people: rows.slice(0, 30).map(({ cursor: _, ...person }) => person),
    next: rows.length > 30 ? rows[29].cursor : null,
  });
});

compChatRoutes.post('/comp/chat/:compId/:id/reaction', async c => {
  const { uid } = await author(c);
  const { id, compId } = c.req.param();
  const input = await c.req.json().catch(() => null);
  if ((id !== 'broadcast' && !validId(id)) || (input?.reaction !== null && !COMP_CHAT_REACTIONS.includes(input?.reaction)))
    throw new HTTPException(400);
  if (id === 'broadcast') {
    // A reaction can never produce a broadcast. Only the scoreboard renders one.
    const target = parseBroadcast(input.target);
    if (input.reaction === null) {
      await query('DELETE FROM comp_chat_broadcast_reactions WHERE comp_id = ? AND target = ? AND user_id = ?', [compId, target, uid]);
    } else {
      const rows = await query(
        `INSERT INTO comp_chat_broadcast_reactions (comp_id, target, user_id, reaction)
         SELECT ?, ?, id, ? FROM app_users WHERE id = ? AND NOT forum_banned AND merged_into_user_id IS NULL
         ON CONFLICT (comp_id, target, user_id) DO UPDATE SET reaction = EXCLUDED.reaction RETURNING user_id`,
        [compId, target, input.reaction, uid]);
      if (!rows.length) throw new HTTPException(403);
    }
  } else if (input.reaction === null) {
    await query(`DELETE FROM comp_chat_reactions r USING comp_chat_messages m
      WHERE r.message_id = m.id AND m.comp_id = ? AND m.id = ? AND r.user_id = ?`, [compId, id, uid]);
  } else {
    const rows = await query(
      `INSERT INTO comp_chat_reactions (message_id, user_id, reaction)
       SELECT m.id, u.id, ? FROM comp_chat_messages m JOIN app_users u ON u.id = ?
       WHERE m.comp_id = ? AND m.id = ? AND NOT u.forum_banned AND u.merged_into_user_id IS NULL
       ON CONFLICT (message_id, user_id) DO UPDATE SET reaction = EXCLUDED.reaction RETURNING message_id`,
      [input.reaction, uid, compId, id]);
    if (!rows.length) throw new HTTPException(403);
  }
  return c.json({ ok: true });
});

compChatRoutes.delete('/comp/chat/:compId/:id', async c => {
  const { uid, isAdmin } = await author(c);
  const { id, compId } = c.req.param();
  if (!validId(id)) throw new HTTPException(400);
  const rows = await query(`WITH removed AS (
    DELETE FROM comp_chat_messages WHERE comp_id = ? AND id = ? AND (user_id = ? OR ?) RETURNING id
  ), cleared AS (
    DELETE FROM notifications WHERE kind IN ('comp_chat_reply', 'comp_chat_mention') AND dedupe_key = 'comp-chat:' || ?::text
      AND EXISTS (SELECT 1 FROM removed)
  ) SELECT id FROM removed`,
    [compId, id, uid, isAdmin, id]);
  if (!rows.length) throw new HTTPException(404);
  return c.json({ ok: true });
});

compChatRoutes.post('/comp/chat/:compId/:id/report', async c => {
  const user = await author(c);
  checkRateLimit(String(user.uid), { bucket: 'comp-chat-report', max: 4 });
  const { id, compId } = c.req.param();
  if (!validId(id)) throw new HTTPException(400);
  const [message] = await query<{ body: string }>(
    'SELECT body FROM comp_chat_messages WHERE comp_id = ? AND id = ? AND user_id IS DISTINCT FROM ?',
    [compId, id, user.uid]);
  if (!message) throw new HTTPException(404);
  await notify({ recipients: adminRecipients(), kind: 'forum_report', actorKey: user.wcaId, actorName: user.name,
    title: compId + ' #' + id, excerpt: message.body, link: '/wca/comp/' + compId + '?view=result&chat=' + id,
    dedupeKey: 'comp-chat:' + id, email: false });
  return c.json({ ok: true });
});
