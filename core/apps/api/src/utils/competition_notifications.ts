import { COUNTRY_REGISTRATION_MINUTES, defaultCompetitionNotificationPreferences, COMPETITION_MILESTONES, regionalCompetitionReminders, regionalReminderDue, dueCompetitionReminders, matchesCompetitionAnnouncement,
  parseCompetitionNotificationPreferences, type CompetitionAnnouncement, type CompetitionRegistration } from '@cuberoot/shared/competition-notifications';
import { query } from '../db/connection.js';
import { formatDateRangeIso } from '../monitors/config.js';
import { ISO2_TO_CONTINENT } from '@cuberoot/shared/continent';
import { getUpcomingComps } from './upcoming_comps_cache.js';
import { addCompetitionMilestones } from './competition_milestone_schedule.js';
import { requireWcaResponse, wcaFetch, WcaReadDeferred } from './wca_source.js';
import { notify } from './notify.js';

interface Subscriber { id: number; country_iso2?: string; wca_id: string | null; lang: string | null; preferences: unknown; updated_at: string; followed_at?: number }
const owner = (u: Pick<Subscriber, 'id' | 'wca_id'>) => u.wca_id || `u${u.id}`;
const localized = (lang: string | null, zh: string, en: string) => lang === 'zh' ? zh : lang === 'en' ? en : `${zh}\n${en}`;

/** Reuses the existing paginated announcement snapshot; independent of Bark's enabled/absorbed state. */
export async function observeCompetitionAnnouncements(comps: CompetitionAnnouncement[], retryInMonitor = false): Promise<void> {
  for (const comp of comps) {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(comp.id) || !Number.isFinite(Date.parse(comp.announced_at))) continue;
    await query(`INSERT INTO competition_announcement_events (comp_id, payload, announced_at)
      VALUES (?, ?, ?) ON CONFLICT (comp_id) DO UPDATE SET payload = EXCLUDED.payload
      WHERE competition_announcement_events.processed_at IS NULL`, [comp.id, comp, comp.announced_at]);
  }
  // Only the current, successfully fetched non-cancelled snapshot can authorize delivery.
  // Missing/cancelled events wait for expiry, never replayed from stale payload alone.
  const current = new Set(comps.map(comp => comp.id));
  const pending = await query<{ comp_id: string; payload: CompetitionAnnouncement; announced_at: string }>(
    `SELECT comp_id, payload, announced_at FROM competition_announcement_events
     WHERE processed_at IS NULL AND announced_at > NOW() - INTERVAL '48 hours' ORDER BY announced_at`);
  for (const event of pending) {
    if (!current.has(event.comp_id)) continue;
    try {
      const subscribers = await query<Subscriber>(`SELECT u.id, u.wca_id, u.lang, u.country_iso2, p.preferences, p.updated_at
        FROM app_users u LEFT JOIN competition_notification_preferences p ON u.id = p.user_id
        WHERE (p.updated_at <= ? OR (p.user_id IS NULL AND u.wca_id IS NOT NULL AND lower(u.country_iso2) = ?)) AND u.created_at <= ? AND u.merged_into_user_id IS NULL`, [event.announced_at, event.payload.country.toLowerCase(), event.announced_at]);
      const comp = event.payload;
      const link = comp.cubingAlias && /^[A-Za-z0-9_-]{1,128}$/.test(comp.cubingAlias)
        ? `https://cubing.com/competition/${comp.cubingAlias}` : `/wca/comp/${comp.id}`;
      const continent = ISO2_TO_CONTINENT[comp.country.toUpperCase()];
      const details = [formatDateRangeIso(comp.start_date, comp.end_date), comp.city, comp.country.toUpperCase()].filter(Boolean).join(' | ');
      await notify({ recipients: ['@comp-' + comp.country.toLowerCase()], kind: 'comp_announcement', actorKey: '', actorName: '',
        title: comp.name_zh || comp.name, excerpt: details, link, dedupeKey: comp.id, email: false });
      for (const user of subscribers) {
        const prefs = parseCompetitionNotificationPreferences(user.preferences) ?? defaultCompetitionNotificationPreferences(user.wca_id ? user.country_iso2 : null);
        if (!matchesCompetitionAnnouncement(prefs, comp, continent)) continue;
        await notify({ recipients: [owner(user)], kind: 'comp_announcement', actorKey: '', actorName: '',
          title: localized(user.lang, comp.name_zh || comp.name, comp.name), excerpt: details,
          link, dedupeKey: comp.id, email: false });
      }
      await query('UPDATE competition_announcement_events SET processed_at = NOW() WHERE comp_id = ?', [event.comp_id]);
    } catch (error) {
      console.warn('[competition-notifications] announcement pending:', event.comp_id, (error as Error).message);
      if (retryInMonitor) throw error;
    }
  }
  await query(`DELETE FROM competition_announcement_events WHERE announced_at < NOW() - INTERVAL '7 days'`);
}

/** A fresh public detail, never the daily catalog or a stale-on-error cache. */
export async function fetchCompetitionRegistration(compId: string, requested?: string): Promise<CompetitionRegistration> {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(compId)) throw new Error('Invalid competition ID');
  const response = await wcaFetch(`https://www.worldcubeassociation.org/api/v0/competitions/${encodeURIComponent(compId)}`,
    { signal: AbortSignal.timeout(10_000) }, requested ? 'urgent' : undefined);
  requireWcaResponse(response, 'Competition detail');
  const value = await response.json() as Record<string, unknown>;
  const dateOrNull = (x: unknown) => x === null || (typeof x === 'string' && Number.isFinite(Date.parse(x)));
  if (!value || value.id !== compId || typeof value.name !== 'string' || !dateOrNull(value.cancelled_at)
    || !dateOrNull(value.registration_open) || !dateOrNull(value.registration_close)) throw new Error('Invalid competition schedule');
  const comp: CompetitionRegistration = { id: compId, name: value.name, country_iso2: typeof value.country_iso2 === 'string' ? value.country_iso2 : undefined, cancelled_at: value.cancelled_at as string | null,
    registration_open: value.registration_open as string | null, registration_close: value.registration_close as string | null };
  await addCompetitionMilestones(comp, value, requested);
  return comp;
}

// Older linked accounts may not have refreshed their WCA profile since country_iso2 was added.
export const registrationWcaCountry = `COALESCE(u.country_iso2, (SELECT country.iso2 FROM wca_persons person
  JOIN wca_countries country ON country.id = person.country_id WHERE person.wca_id = u.wca_id LIMIT 1))`;

/** Shared account eligibility for inbox creation and the final device delivery check. */
export function countryRegistrationRecipient(countrySql: string, continentSql: string, kindSql: string): string {
  return `(((u.wca_id IS NOT NULL AND lower(${registrationWcaCountry}) = ${countrySql})
      OR (u.wca_id IS NULL AND pref.user_id IS NOT NULL AND (pref.preferences->'regions' = '[]'::jsonb
        OR jsonb_exists_any(pref.preferences->'regions', ARRAY[${countrySql}, ${continentSql}]))))
    AND CASE WHEN ${kindSql} = 'comp_registration_open'
      THEN COALESCE(pref.preferences->>'countryRegistration', pref.preferences->>'announcements', 'true') = 'true'
      ELSE jsonb_exists(pref.preferences->'extraMilestones', ${kindSql}) END)`;
}

export async function sweepCompetitionRegistrationReminders(): Promise<void> {
  // The catalog discovers competitions. Only a fresh WCA response can authorize delivery.
  // Preserve the followed-competition scan and its persisted checks if discovery fails.
  const catalog = await getUpcomingComps().catch(error => {
    console.warn('[competition-notifications] registration catalog unavailable:', (error as Error).message);
    return null;
  });
  const nowMs = Date.now();
  const upcoming = (catalog ?? []).filter(c => /^[A-Za-z0-9_-]{1,64}$/.test(c.id));
  const catalogIds = upcoming.map(c => c.id).join(',');
  const imminent = upcoming.filter(c => {
    return [c.registration_open, c.registration_close].some(iso => {
      const fireAt = Date.parse(iso ?? '') - COUNTRY_REGISTRATION_MINUTES * 60_000;
      return Math.abs(fireAt - nowMs) <= 10 * 60_000;
    });
  }).map(c => c.id).join(',');
  const candidates = await query<{ comp_id: string }>(`WITH followed AS (
      SELECT DISTINCT f.comp_id FROM comp_follows f JOIN app_users u ON f.wca_id IN (u.wca_id, 'u' || u.id::text)
      JOIN competition_notification_preferences p ON p.user_id = u.id
      WHERE u.merged_into_user_id IS NULL
        AND (p.preferences->>'registrationOpenMinutes' IS NOT NULL OR p.preferences->>'registrationCloseMinutes' IS NOT NULL)
    ), candidates AS (
      SELECT comp_id FROM followed UNION SELECT unnest(string_to_array(?, ','))
      UNION SELECT comp_id FROM competition_registration_checks WHERE ?::boolean
    )
    SELECT x.comp_id FROM candidates x LEFT JOIN competition_registration_checks c ON c.comp_id = x.comp_id
    LEFT JOIN followed f ON f.comp_id = x.comp_id
    WHERE c.next_check_at IS NULL OR c.next_check_at <= NOW() OR (f.comp_id IS NOT NULL AND c.checked_at <= NOW() - INTERVAL '5 minutes')
    ORDER BY (x.comp_id = ANY(string_to_array(?, ','))) DESC, (f.comp_id IS NOT NULL) DESC,
      c.checked_at ASC NULLS FIRST, x.comp_id LIMIT 30`, [catalogIds, catalog === null, imminent]);
  for (const { comp_id: compId } of candidates) {
    // Fair scheduling persists across restarts. A failed source check retries in one minute.
    await query(`INSERT INTO competition_registration_checks (comp_id, checked_at, next_check_at)
      VALUES (?, NOW(), NOW() + INTERVAL '1 minute') ON CONFLICT (comp_id) DO UPDATE
      SET checked_at = NOW(), next_check_at = NOW() + INTERVAL '1 minute'`, [compId]);
    try {
      const comp = await fetchCompetitionRegistration(compId);
      // Re-read after the network request: unfollow/disable while fetching takes effect.
      const subscribers = await query<Subscriber>(`SELECT u.id, u.wca_id, u.lang, p.preferences, p.updated_at, f.created_at AS followed_at
        FROM comp_follows f JOIN app_users u ON f.wca_id IN (u.wca_id, 'u' || u.id::text)
        JOIN competition_notification_preferences p ON p.user_id = u.id
        WHERE f.comp_id = ? AND u.merged_into_user_id IS NULL`, [compId]);
      if (comp.paused !== undefined) {
        const [state] = await query<{ paused_at: Date | null }>(`UPDATE competition_registration_checks
          SET paused_at = CASE WHEN ?::boolean AND paused = FALSE THEN NOW()
            WHEN ?::boolean THEN paused_at ELSE NULL END, paused = ?
          WHERE comp_id = ? RETURNING paused_at`, [comp.paused, comp.paused, comp.paused, compId]);
        comp.pausedAt = state?.paused_at ? new Date(state.paused_at).getTime() : null;
      }
      const now = Date.now();
      const milestones = regionalCompetitionReminders(comp);
      for (const regional of milestones.filter(reminder => regionalReminderDue(reminder, now, 0))) {
        const country = comp.country_iso2!.toLowerCase();
        const recipients = await query<Pick<Subscriber, 'id' | 'wca_id' | 'lang'>>(`SELECT u.id, u.wca_id, u.lang FROM app_users u
          CROSS JOIN (SELECT ?::text AS country, ?::text AS continent, ?::text AS kind) host
          LEFT JOIN competition_notification_preferences pref ON pref.user_id = u.id
          WHERE u.merged_into_user_id IS NULL AND ${countryRegistrationRecipient('host.country', 'host.continent', 'host.kind')}
            AND COALESCE(pref.updated_at, u.created_at) <= ?`, [country, ISO2_TO_CONTINENT[country.toUpperCase()] ?? '', regional.kind, new Date(regional.fireAt).toISOString()]);
        const when = new Date(regional.at).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
        const label = COMPETITION_MILESTONES[regional.kind];
        const notifyMilestone = (key: string, lang: string | null) => notify({
          recipients: [key], kind: regional.kind, actorKey: '', actorName: '', title: comp.name,
          excerpt: localized(lang, `${label.zh} · ${when}`, `${label.en} · ${when}`),
          link: `/wca/comp/${compId}`, dedupeKey: regional.key, email: false,
        });
        await notifyMilestone('@comp-' + country, null);
        for (const user of recipients) await notifyMilestone(owner(user), user.lang);
      }
      const monitorPause = comp.paused !== undefined && now >= Date.parse(comp.registration_open ?? '') && now < Date.parse(comp.reopen ?? '');
      let nextCheck = now + (comp.scheduleUnavailable ? 1 : monitorPause ? 2 : subscribers.length ? 5 : 60) * 60_000;
      for (const reminder of milestones) {
        if (reminder.fireAt > now) nextCheck = Math.min(nextCheck, reminder.fireAt);
      }
      for (const user of subscribers) {
        const prefs = parseCompetitionNotificationPreferences(user.preferences);
        if (!prefs) continue;
        const since = Math.max(Number(user.followed_at), Date.parse(user.updated_at));
        for (const reminder of dueCompetitionReminders(comp, prefs, now, since)) {
          const when = new Date(reminder.at).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
          const open = reminder.kind === 'comp_registration_open';
          await notify({ recipients: [owner(user)], kind: reminder.kind, actorKey: '', actorName: '',
            title: localized(user.lang, `你关注的比赛：${comp.name}`, `Competition you follow: ${comp.name}`),
            excerpt: localized(user.lang,
              `${open ? '报名开放' : '报名截止'}：${when}`, `${open ? 'Registration opens' : 'Registration closes'}: ${when}`),
            link: `/wca/comp/${compId}`, dedupeKey: reminder.key, email: false });
        }
        for (const [date, lead] of [[comp.registration_open, prefs.registrationOpenMinutes],
          [comp.registration_close, prefs.registrationCloseMinutes]] as const) {
          if (!date || lead === null) continue;
          const fireAt = Date.parse(date) - lead * 60_000;
          if (fireAt > now) nextCheck = Math.min(nextCheck, fireAt);
        }
      }
      await query('UPDATE competition_registration_checks SET next_check_at = ? WHERE comp_id = ?', [new Date(nextCheck).toISOString(), compId]);
    } catch (error) {
      console.warn('[competition-notifications] registration check pending:', compId, (error as Error).message);
      // Leave later candidates pending instead of marking an entire batch checked during cooldown.
      if (error instanceof WcaReadDeferred) break;
    }
  }
  if (catalog) await query(`DELETE FROM competition_registration_checks c WHERE NOT (c.comp_id = ANY(string_to_array(?, ',')))
    AND NOT EXISTS (SELECT 1 FROM comp_follows f WHERE f.comp_id = c.comp_id)`, [catalogIds]);
}

export function startCompetitionRegistrationReminders(): void {
  let running = false;
  const run = () => {
    if (running) return;
    running = true;
    void sweepCompetitionRegistrationReminders().catch(error => console.warn('[competition-notifications] sweep failed:', (error as Error).message))
      .finally(() => { running = false; });
  };
  setTimeout(run, 120_000).unref();
  setInterval(run, 60_000).unref();
}
