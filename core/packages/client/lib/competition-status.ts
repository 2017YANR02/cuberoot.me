import type { useT } from '@/hooks/useT';
import type { OnlineCompetitionSummary } from './online-competition-api';

export function statusLabel(status: string, t: ReturnType<typeof useT>) {
  const labels: Record<string, string> = {
    draft: t('草稿', 'Draft'), pending_approval: t('待平台审核', 'Pending review'), rejected: t('已退回修改', 'Changes requested'), reserved: t('待付款', 'Awaiting payment'), attended: t('已完赛', 'Finished'), published: t('已发布', 'Published'), completed: t('已结束', 'Completed'),
    cancelled: t('已取消', 'Cancelled'), confirmed: t('报名成功', 'Registered'), pending_payment: t('待付款', 'Awaiting payment'),
    checked_in: t('已检录', 'Checked in'), ready: t('待参赛', 'Ready'), competing: t('参赛中', 'Competing'),
    finished: t('已完成', 'Finished'), refunded: t('已退款', 'Refunded'), expired: t('已过期', 'Expired'),
    registration_open: t('报名中', 'Registration open'), registration_upcoming: t('即将报名', 'Registration opens soon'),
    registration_closed: t('报名已截止', 'Registration closed'), in_progress: t('比赛进行中', 'In progress'), provisional_results: t('成绩公示', 'Provisional results'),
    awaiting_results: t('待公布成绩', 'Awaiting results'),
  };
  return labels[status] ?? status;
}

export function publicCompetitionStatus(competition: OnlineCompetitionSummary, now: number) {
  if (!now || competition.status !== 'published') return competition.status;
  if (competition.finishedAt || (!competition.autoFinish && now >= Date.parse(competition.endsAt))) {
    return competition.finalizedAt ? 'completed' : competition.hasResults === false ? 'awaiting_results' : 'provisional_results';
  }
  if (now >= Date.parse(competition.startsAt)) return 'in_progress';
  if (now >= Date.parse(competition.registrationOpensAt) && now < Date.parse(competition.registrationClosesAt)) return 'registration_open';
  return now < Date.parse(competition.registrationOpensAt) ? 'registration_upcoming' : 'registration_closed';
}

export const publicStatusOrder: Record<string, number> = {
  in_progress: 0, registration_open: 1, registration_upcoming: 2, registration_closed: 3, awaiting_results: 4, provisional_results: 4, completed: 5,
};

export const isPastCompetition = (status: string) =>
  status === 'completed' || status === 'provisional_results' || status === 'awaiting_results';

export function competitionResultsHref(detail: string, format?: string) {
  return format === 'advancement' ? `${detail}?bracketTab=standings` : `${detail}#competition-results`;
}
