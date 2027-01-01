import { worldRankTop100 } from '../routes/wca_stats_extra.js';
import { formatRecords } from '../routes/wca_format.js';
import { notifyMonitorOwner } from './monitor_alerts.js';
import type { RecordEvent } from './record_format.js';
import { createHash } from 'node:crypto';
import { defaultRecordNotificationPreferences, matchesRecordNotification, parseRecordNotificationPreferences,
  type RecordNotificationCandidate, type RecordNotificationPreferences } from '@cuberoot/shared/record-notifications';
import { query, withTransaction } from '../db/connection.js';
import { resolveRecordResult, type InferredRecord } from '../routes/cubing_live.js';
import { formatInferred } from '../routes/wca_recent_records.js';
import { ISO2_TO_CR } from './record_format.js';
import { notify } from './notify.js';

const CONTINENT_BY_RECORD: Record<string, string> = { AfR: 'AF', AsR: 'AS', ER: 'EU', NAR: 'NA', OcR: 'OC', SAR: 'SA' };
interface Subscriber {
  id: number; wca_id: string | null; country_iso2: string | null; lang: string | null;
  preferences: RecordNotificationPreferences | null;
  created_at: string; updated_at: string | null;
}

/** The same result keeps one ledger row across sources and adjudications. */
export function recordNotificationKey(record: Pick<InferredRecord, 'compId' | 'eventId' | 'roundId' | 'personWcaId' | 'personName' | 'type' | 'attemptResult'>): string {
  return createHash('sha256').update(JSON.stringify([
    record.compId, record.eventId, record.roundId, record.personWcaId || record.personName,
    record.type, record.attemptResult,
  ])).digest('hex');
}

// A WR merits its own alert even if this recipient already saw the provisional
// result. Both the live monitor and the competition poller use the same key.
function inboxKey(key: string, tag: string) {
  return tag === 'WR' ? 'WR:' + key : key;
}

const continental = ['CR', ...Object.keys(CONTINENT_BY_RECORD)];
function supersededTags(tag: string): string[] {
  if (tag === 'WR') return ['PR', 'NR', 'FWR', 'NWR', ...continental];
  if (continental.includes(tag)) return ['PR', 'NR'];
  if (tag === 'NR' || tag === 'FWR' || tag === 'NWR') return ['PR'];
  return [];
}

/** Reuses the competition prewarmer and its adjudicated records; never scrapes another feed. */
export async function observeRecordNotifications(compId: string, records: InferredRecord[]): Promise<void> {
  await withTransaction(async tx => {
    // Existing competitions already have a baseline for records. Establish one
    // independently for previously untracked performances on rollout.
    const performanceScope = `top10:${compId}`;
    const first = await tx<{ comp_id: string }>(
      'INSERT INTO record_notification_snapshots (comp_id) VALUES (?), (?) ON CONFLICT DO NOTHING RETURNING comp_id', [compId, performanceScope],
    );
    // Serializes first-snapshot detection and event writes across overlapping warmers/processes.
    await tx('SELECT comp_id FROM record_notification_snapshots WHERE comp_id = ? FOR UPDATE', [compId]);
    for (const record of records) {
      const performance = record.tag === 'TOP10';
      const key = recordNotificationKey(record);
      // A provisional performance must not suppress a later adjudicated record.
      // The inbox still deduplicates both observations by the achievement key.
      const observationKey = performance ? createHash('sha256').update('top10:' + key).digest('hex') : key;
      const baseline = first.some(row => row.comp_id === compId || (performance && row.comp_id === performanceScope));
      const lower = supersededTags(record.tag);
      // Preserve the original observation time so an upgrade cannot reopen
      // historical competitions or notify subscribers who joined afterwards.
      const conflict = lower.length ? `DO UPDATE SET payload = EXCLUDED.payload, delivered = FALSE
         WHERE record_notification_events.observed_at > NOW() - INTERVAL '24 hours'
           AND record_notification_events.payload->>'tag' IN (${lower.map(() => '?').join(',')})` : 'DO NOTHING';
      await tx(
        `INSERT INTO record_notification_events (event_key, comp_id, payload, delivered)
         VALUES (?, ?, ?, ?) ON CONFLICT (event_key) ${conflict}`,
        [observationKey, compId, record, baseline, ...lower],
      );
    }
  });
  await deliverRecordNotifications(compId);
}

async function recordSubscribers() {
  return query<Subscriber>(
    `SELECT u.id, u.wca_id, u.country_iso2, u.lang, u.created_at, p.preferences, p.updated_at
     FROM app_users u LEFT JOIN record_notification_preferences p ON p.user_id = u.id
     WHERE (u.wca_id IS NOT NULL OR p.user_id IS NOT NULL) AND u.merged_into_user_id IS NULL`,
  );
}

async function recordRecipients(subscribers: Subscriber[], record: RecordNotificationCandidate, observedAt: string) {
  const rank = record.tag !== 'WR' && subscribers.some(user => user.preferences?.worldTop10 === true)
    ? await worldRankTop100(record.eventId, record.type, record.attemptResult) : null;
  const continent = CONTINENT_BY_RECORD[ISO2_TO_CR[record.personIso2.toUpperCase()]];
  return subscribers.filter(user => {
    if (Date.parse(user.created_at) > Date.parse(observedAt)) return false;
    const own = !!user.wca_id && user.wca_id === record.personWcaId && record.tag !== 'TOP10'
      && (record.tag !== 'NWR' || record.alsoPersonalRecord);
    if (!own && user.updated_at && Date.parse(user.updated_at) > Date.parse(observedAt)) return false;
    const prefs = parseRecordNotificationPreferences(user.preferences) ?? defaultRecordNotificationPreferences();
    return matchesRecordNotification(prefs, user.wca_id, record, continent, user.wca_id ? user.country_iso2 : null, rank);
  });
}

/** A fresh monitor hit may precede the competition prewarmer. Both use the same recipient dedupe key. */
export async function notifyLiveRecord(event: RecordEvent, personWcaId: string, personName: string, sourceId: string) {
  const link = new URL(event.url);
  const destination = link.pathname.match(/^\/wca\/comp\/([^/]+)\/result\/[^/]+\/([^/]+)\//);
  const text = await formatRecords([event]);
  if (!destination || link.origin !== 'https://cuberoot.me') {
    await notifyMonitorOwner(text.cn, text.en, sourceId, event.url);
    return;
  }
  const type = event.rec_type;
  if (type !== 'single' && type !== 'average') throw new Error('Invalid record type');
  const record: RecordNotificationCandidate & { compId: string; roundId: string; personName: string } = { compId: destination[1], roundId: destination[2], personWcaId, personName,
    personIso2: event.person_iso2, eventId: event.event_id, type,
    tag: event.tag, attemptResult: event.attempt_result };
  const key = recordNotificationKey(record);
  for (const user of await recordRecipients(await recordSubscribers(), record, new Date().toISOString())) {
    await notify({ recipients: [user.wca_id || `u${user.id}`], kind: 'wca_record', actorKey: '', actorName: '',
      title: event.comp_name_en || event.comp_name, excerpt: user.lang === 'zh' ? text.cn : user.lang === 'en' ? text.en : text.cn + '\n' + text.en,
      dedupeKey: inboxKey(key, record.tag), link: link.pathname + link.search });
  }
}

export async function deliverRecordNotifications(compId: string): Promise<void> {
  const pending = await query<{ event_key: string; payload: InferredRecord; observed_at: string }>(
    `SELECT event_key, payload, observed_at FROM record_notification_events
     WHERE comp_id = ? AND NOT delivered AND observed_at > NOW() - INTERVAL '24 hours'
     ORDER BY observed_at, event_key`, [compId],
  );
  if (!pending.length) return;
  const subscribers = await recordSubscribers();
  for (const item of pending) {
    const record = item.payload;
    const recipients = await recordRecipients(subscribers, record, item.observed_at);
    if (recipients.length) {
      // Each achievement has its own dedupe key; the other PR is delivered from its own event.
      const destination = await resolveRecordResult(record.compId, {
        eventId: record.eventId, roundId: record.roundId, roundNumber: record.roundNumber,
        personWcaId: record.personWcaId, personName: record.personName, type: record.type, value: record.attemptResult,
      }, record.tag, record.personIso2);
      const formatted = await formatInferred({ ...record, tied: record.tied || destination.tied, companionPr: undefined });
      if (!formatted.cn || !formatted.en) throw new Error(`Empty record notification: ${item.event_key}`);
      for (const user of recipients) {
        const excerpt = user.lang === 'zh' ? formatted.cn : user.lang === 'en' ? formatted.en : `${formatted.cn}\n${formatted.en}`;
        await notify({
          recipients: [user.wca_id || `u${user.id}`], kind: 'wca_record', actorKey: '', actorName: '',
          title: record.compNameEn, excerpt, dedupeKey: inboxKey(record.tag === 'TOP10' ? recordNotificationKey(record) : item.event_key, record.tag),
          link: destination.href,
        });
      }
    }
    // A slower worker finishing a PR must not acknowledge a concurrent WR.
    await query(`UPDATE record_notification_events SET delivered = TRUE WHERE event_key = ? AND payload->>'tag' = ?`,
      [item.event_key, record.tag]);
  }
}

/** Retry durable inbox events independently of a competition's next successful refresh. */
export async function sweepRecordNotifications(): Promise<void> {
  // delivered already also denotes a silently absorbed baseline. Expired events are
  // terminal too; retain their keys so another source refresh cannot recreate them.
  await query(`UPDATE record_notification_events SET delivered = TRUE
    WHERE NOT delivered AND observed_at <= NOW() - INTERVAL '24 hours'`);
  const comps = await query<{ comp_id: string }>(`SELECT comp_id FROM record_notification_events
    WHERE NOT delivered GROUP BY comp_id ORDER BY MIN(observed_at) LIMIT 30`);
  for (const { comp_id: compId } of comps) {
    try { await deliverRecordNotifications(compId); }
    catch (error) { console.warn('[record-notifications] retry pending:', compId, (error as Error).message); }
  }
}

export function startRecordNotificationSweep(): void {
  let running = false;
  const timer = setInterval(() => {
    if (running) return;
    running = true;
    void sweepRecordNotifications().catch(error => console.warn('[record-notifications] sweep failed:', (error as Error).message))
      .finally(() => { running = false; });
  }, 60_000);
  timer.unref();
}
