import type { CompetitionMilestone } from '@cuberoot/shared/competition-notifications';
import { sessionFetch } from '@/lib/session-fetch';
import { apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';
import i18n, { normalizeAppLang } from '@/i18n/i18n-client';
import { tr } from '@/i18n/tr';
import type { RecordNotificationPreferences } from '@cuberoot/shared/record-notifications';
import type { CompetitionNotificationPreferences } from '@cuberoot/shared/competition-notifications';

export type NotificationKind =
  | 'monitor_alert' | 'assistant_alert'
  | 'recon_alt' | 'recon_comment' | 'recon_reply'
  | 'comp_chat_reply' | 'comp_chat_mention'
  | 'forum_thread' | 'forum_reply' | 'forum_mention' | 'forum_report'
  | 'forum_review' | 'forum_approved' | 'forum_rejected'
  | 'instructor_approved' | 'instructor_rejected'
  | 'comp_reg'
  | 'comp_announcement' | CompetitionMilestone
  | 'timing_report'
  | 'quiz_report'
  | 'quiz_hidden'
  | 'sponsor_claim_pending'
  | 'sponsor_claim_approved'
  | 'sponsor_claim_rejected'
  | 'sponsor_claim_revoked'
  | 'competition_ready_reminder'
  | 'competition_approved'
  | 'competition_organizer_pending'
  | 'competition_organizer_approved'
  | 'competition_organizer_rejected'
  | 'competition_rejected'
  | 'wca_record' | 'wca_result_change'
  | 'membership_payment' | 'membership_granted' | 'career_application' | 'trail_film_ready'
  | 'document_change'
  | 'cal_reminder' | 'cal_invite' | 'cal_rsvp'
  | 'teaching_message'
  | 'friend_request' | 'friend_accepted' | 'friend_message';

export interface TrafficSample {
  end: number;
  sources: Array<{
    source: 'www' | 'next' | 'api' | 'static' | 'contests';
    requests: number | null; denied: number | null; limited: number | null; errors: number | null;
    coreDenied: number | null; platformDenied: number | null; burstDenied: number | null; distributedData: number | null;
  }>;
  vercel: { denied: number | null; challenges: number | null };
}

export interface SiteNotification {
  membershipGrant?: { lifetime: boolean; nameEn: string };
  traffic?: { incident: TrafficSample; latest: TrafficSample | null };
  id: number;
  kind: NotificationKind;
  actorKey: string;
  actorName: string;
  actorUserId: number | null;
  /** 通知抬头,如 recon 的「选手 项目 比赛」。 */
  title: string;
  excerpt: string;
  /** 站内相对路径,如 /recon/2489。 */
  link: string;
  createdAt: string;
  read: boolean;
}

export async function fetchNotifications(
  limit = 30,
  search?: { q?: string; kinds?: string[]; before?: number; unreadOnly?: boolean; homework?: boolean; categoryKinds?: string[]; id?: number },
): Promise<SiteNotification[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (search?.homework) params.set('homework', '1');
  if (search?.id !== undefined) {
    params.set('id', String(search.id));
    params.set('v', '2');
  }
  if (search?.unreadOnly) params.set('unread', '1');
  if (search?.categoryKinds?.length) params.set('categoryKinds', search.categoryKinds.join(','));
  if (search?.q) {
    params.set('q', search.q);
    params.set('kinds', search.kinds?.join(',') ?? '');
    params.set('tz', Intl.DateTimeFormat().resolvedOptions().timeZone);
  }
  if (search?.before) params.set('before', String(search.before));
  const r = await sessionFetch(apiUrl(`/v1/notifications?${params}`), {
    headers: authHeaders(false),
    cache: 'no-store',
    signal: search?.id ? AbortSignal.timeout(12_000) : undefined,
  });
  if (search?.q) {
    const result = await handleApi<{ items: SiteNotification[] }>(r);
    if (!Array.isArray(result.items)) {
      throw new Error(tr({ zh: '当前服务器尚未启用消息搜索。', en: 'Notification search is not enabled on this server yet.' }));
    }
    return result.items;
  }
  return handleApi<SiteNotification[]>(r);
}

/**
 * 未读数(红点角标)。顺带把当前站点语言报给服务端 —— 通知邮件按收件人语言发,而收件人的
 * 语言只有他自己在站上时才知道。这是每个登录用户都会周期性打的请求,搭车即可,不新增请求。
 */
export async function fetchUnreadNotifications(): Promise<number> {
  const lang = normalizeAppLang(i18n.language);
  const r = await sessionFetch(apiUrl(`/v1/notifications/unread?lang=${lang}`), {
    headers: authHeaders(false),
    cache: 'no-store',
  });
  const data = await handleApi<{ count?: number }>(r);
  return data.count ?? 0;
}

/** 标记已读。不传 ids = 全部已读。 */
export async function markNotificationsRead(ids?: number[]): Promise<void> {
  const r = await sessionFetch(apiUrl('/v1/notifications/read'), {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(ids?.length ? { ids } : {}),
  });
  await handleApi<{ ok: boolean }>(r);
}

/** 标记指定通知为未读。 */
export async function markNotificationsUnread(ids: number[]): Promise<void> {
  if (!ids.length) return;
  const r = await sessionFetch(apiUrl('/v1/notifications/unread'), {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ ids }),
  });
  await handleApi<{ ok: boolean }>(r);
}

/** 邮件通知开关(关掉 = 退订;站内红点不受影响)。 */
export async function fetchEmailNotifyPref(): Promise<boolean> {
  const r = await sessionFetch(apiUrl('/v1/notifications/prefs'), {
    headers: authHeaders(false),
    cache: 'no-store',
  });
  const data = await handleApi<{ emailNotify?: boolean }>(r);
  return data.emailNotify ?? true;
}

export async function setEmailNotifyPref(emailNotify: boolean): Promise<void> {
  const r = await sessionFetch(apiUrl('/v1/notifications/prefs'), {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ emailNotify }),
  });
  await handleApi<{ ok: boolean }>(r);
}

export interface RecordNotifySettings {
  preferences: RecordNotificationPreferences;
  ownWcaId: string | null;
  homeCountry: string | null;
  emailReady: boolean;
  countries: string[];
}

export async function fetchRecordNotifySettings(): Promise<RecordNotifySettings> {
  return handleApi<RecordNotifySettings>(await sessionFetch(apiUrl('/v1/notifications/records?v=2'), {
    headers: authHeaders(false), cache: 'no-store',
  }));
}

export async function saveRecordNotifySettings(preferences: RecordNotificationPreferences): Promise<void> {
  await handleApi(await sessionFetch(apiUrl('/v1/notifications/records'), {
    method: 'PUT', headers: authHeaders(), body: JSON.stringify(preferences),
  }));
}

export interface CompetitionNotifySettings {
  hasWcaId: boolean;
  preferences: CompetitionNotificationPreferences;
  countries: string[];
}
export async function fetchCompetitionNotifySettings(): Promise<CompetitionNotifySettings> {
  return handleApi<CompetitionNotifySettings>(await sessionFetch(apiUrl('/v1/notifications/competitions'), {
    headers: authHeaders(false), cache: 'no-store',
  }));
}
export async function saveCompetitionNotifySettings(preferences: CompetitionNotificationPreferences): Promise<void> {
  await handleApi(await sessionFetch(apiUrl('/v1/notifications/competitions'), {
    method: 'PUT', headers: authHeaders(), body: JSON.stringify(preferences),
  }));
}
