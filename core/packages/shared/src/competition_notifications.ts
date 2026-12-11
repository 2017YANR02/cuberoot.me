import { ISO2_TO_CONTINENT } from '@cuberoot/shared/continent';
import { RECORD_NOTIFICATION_EVENTS } from '@cuberoot/shared/record-notifications';

export const COUNTRY_REGISTRATION_MINUTES = 30;
export const COMPETITION_MILESTONES = {
  comp_registration_open: { minutes: COUNTRY_REGISTRATION_MINUTES, zh: '报名开始', en: 'Registration opens' },
  comp_withdraw_deadline: { minutes: COUNTRY_REGISTRATION_MINUTES, zh: '退赛截止', en: 'Withdrawal deadline' },
  comp_registration_pause: { minutes: 0, zh: '报名暂停', en: 'Registration paused' },
  comp_registration_reopen: { minutes: COUNTRY_REGISTRATION_MINUTES, zh: '报名重启', en: 'Registration reopens' },
  comp_registration_close: { minutes: COUNTRY_REGISTRATION_MINUTES, zh: '报名截止', en: 'Registration closes' },
  comp_start: { minutes: 1440, zh: '比赛开始', en: 'Competition starts' },
} as const;
export type CompetitionMilestone = keyof typeof COMPETITION_MILESTONES;
export const milestoneKinds = Object.keys(COMPETITION_MILESTONES) as CompetitionMilestone[];
export function validMilestoneSelection(value: unknown): value is CompetitionMilestone[] {
  return Array.isArray(value) && value.length <= milestoneKinds.length && new Set(value).size === value.length
    && value.every(kind => milestoneKinds.includes(kind));
}

export const COMPETITION_REMINDER_MINUTES = [0, 10, COUNTRY_REGISTRATION_MINUTES, 60, 1440] as const;
export type CompetitionReminderMinutes = typeof COMPETITION_REMINDER_MINUTES[number];
export interface CompetitionNotificationPreferences {
  announcements: boolean;
  systemPush: boolean;
  countryRegistration: boolean;
  extraMilestones?: CompetitionMilestone[];
  events: string[];
  /** Host country/continent, unlike record subscriptions which filter the competitor. */
  regions: string[];
  registrationOpenMinutes: CompetitionReminderMinutes | null;
  registrationCloseMinutes: CompetitionReminderMinutes | null;
}
export function defaultCompetitionNotificationPreferences(country?: string | null): CompetitionNotificationPreferences {
  const region = country?.toLowerCase();
  const enabled = !!region && /^[a-z]{2}$/.test(region);
  return { announcements: enabled, systemPush: enabled, countryRegistration: enabled, events: [...RECORD_NOTIFICATION_EVENTS], regions: enabled ? [region] : [],
    registrationOpenMinutes: null, registrationCloseMinutes: null };
}
export function parseCompetitionNotificationPreferences(value: unknown): CompetitionNotificationPreferences | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  const keys = ['extraMilestones', 'countryRegistration', 'systemPush', 'announcements', 'events', 'regions', 'registrationOpenMinutes', 'registrationCloseMinutes'];
  const strings = (a: unknown, max: number): a is string[] => Array.isArray(a) && a.length <= max
    && a.every(x => typeof x === 'string') && new Set(a).size === a.length;
  const lead = (x: unknown): x is CompetitionReminderMinutes | null => x === null
    || (COMPETITION_REMINDER_MINUTES as readonly unknown[]).includes(x);
  if (Object.keys(v).some(k => !keys.includes(k)) || typeof v.announcements !== 'boolean'
    || (v.extraMilestones !== undefined && (!validMilestoneSelection(v.extraMilestones) || v.extraMilestones.includes('comp_registration_open')))
    || (v.countryRegistration !== undefined && typeof v.countryRegistration !== 'boolean')
    || (v.systemPush !== undefined && typeof v.systemPush !== 'boolean')
    || !strings(v.events, RECORD_NOTIFICATION_EVENTS.length) || !v.events.every(x => (RECORD_NOTIFICATION_EVENTS as readonly string[]).includes(x))
    || !strings(v.regions, 256) || !v.regions.every(x => /^[a-z]{2}$/.test(x) || ['AF', 'AS', 'EU', 'NA', 'OC', 'SA'].includes(x))
    || !lead(v.registrationOpenMinutes) || !lead(v.registrationCloseMinutes)) return null;
  return { ...(v.extraMilestones ? { extraMilestones: [...v.extraMilestones] } : {}),
    countryRegistration: v.countryRegistration ?? v.announcements, announcements: v.announcements, systemPush: v.systemPush === true, events: [...v.events], regions: [...v.regions],
    registrationOpenMinutes: v.registrationOpenMinutes, registrationCloseMinutes: v.registrationCloseMinutes };
}

export interface CompetitionAnnouncement {
  cubingAlias?: string;
  id: string; name: string; name_zh: string | null; country: string; city: string;
  start_date: string; end_date: string; events: string[]; announced_at: string;
}
export function matchesCompetitionAnnouncement(p: CompetitionNotificationPreferences, c: CompetitionAnnouncement, continent?: string): boolean {
  return p.announcements && c.events.some(event => p.events.includes(event))
    && (!p.regions.length || p.regions.includes(c.country.toLowerCase()) || (!!continent && p.regions.includes(continent)));
}

export interface CompetitionRegistration {
  id: string; name: string; country_iso2?: string;
  registration_open: string | null; registration_close: string | null;
  cancelled_at: string | null;
  withdraw?: string | null;
  reopen?: string | null;
  start?: string | null;
  scheduleUnavailable?: boolean;
  paused?: boolean;
  pausedAt?: number | null;
}
export const COMPETITION_REMINDER_GRACE_MS = 10 * 60_000;
export type CompetitionReminderKind = 'comp_registration_open' | 'comp_registration_close';
/** No local timezone arithmetic, historical replay, or late "in ten minutes" messages. */
export function dueCompetitionReminders(c: CompetitionRegistration, p: Pick<CompetitionNotificationPreferences, 'registrationOpenMinutes' | 'registrationCloseMinutes'>, now: number, subscribedAt: number) {
  const open = c.registration_open ? Date.parse(c.registration_open) : NaN;
  const close = c.registration_close ? Date.parse(c.registration_close) : NaN;
  if (c.cancelled_at || !Number.isFinite(open) || !Number.isFinite(close) || close <= open || !Number.isFinite(subscribedAt)) return [];
  const milestones = [
    { kind: 'comp_registration_open' as const, at: open, minutes: p.registrationOpenMinutes },
    { kind: 'comp_registration_close' as const, at: close, minutes: p.registrationCloseMinutes },
  ];
  return milestones.flatMap(({ kind, at, minutes }) => {
    if (minutes === null) return [];
    const fireAt = at - minutes * 60_000;
    if (subscribedAt > fireAt || fireAt > now || now - fireAt >= COMPETITION_REMINDER_GRACE_MS
      || (minutes > 0 && now >= at) || (kind === 'comp_registration_open' && now >= close)) return [];
    return [competitionReminder(c, kind, at, minutes)];
  });
}

function competitionReminder(comp: CompetitionRegistration, kind: CompetitionMilestone, at: number, minutes: number) {
  const country = comp.country_iso2?.toLowerCase();
  const scope = country && minutes === COMPETITION_MILESTONES[kind].minutes
    ? `:${country}:${ISO2_TO_CONTINENT[country.toUpperCase()] ?? ''}` : '';
  return { kind, at, minutes, fireAt: at - minutes * 60_000, key: `${comp.id}:${kind}:${at}:${minutes}${scope}` };
}

/** A calendar day alone (or a wall time without an offset) cannot schedule a half-hour reminder. */
function milestoneInstant(value: string | null | undefined) {
  return value && /T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? Date.parse(value) : NaN;
}

export function regionalCompetitionReminders(comp: CompetitionRegistration) {
  if (comp.cancelled_at || !comp.country_iso2 || !/^[a-z]{2}$/i.test(comp.country_iso2)) return [];
  const dates: Record<CompetitionMilestone, number> = {
    comp_registration_open: milestoneInstant(comp.registration_open),
    comp_withdraw_deadline: milestoneInstant(comp.withdraw),
    comp_registration_pause: comp.paused ? comp.pausedAt ?? NaN : NaN,
    comp_registration_reopen: milestoneInstant(comp.reopen),
    comp_registration_close: milestoneInstant(comp.registration_close),
    comp_start: milestoneInstant(comp.start),
  };
  return milestoneKinds.filter(kind => Number.isFinite(dates[kind])).map(kind =>
    competitionReminder(comp, kind, dates[kind], COMPETITION_MILESTONES[kind].minutes));
}

export function regionalReminderDue(reminder: ReturnType<typeof competitionReminder>, now: number, since: number) {
  return since <= reminder.fireAt && reminder.fireAt <= now && now < reminder.fireAt + COMPETITION_REMINDER_GRACE_MS
    && (reminder.minutes === 0 || now < reminder.at);
}
