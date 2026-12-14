'use client';

/**
 * /notifications — 站内消息。两个来源:recon(别人回复你的评论,或提了另解/评论 → 管理员收)
 * 和论坛(别人回复你的主题;新主题/举报 → 管理员收)。
 * 进页即把列出的未读标记已读(红点回落),但列表仍保留「新」高亮,免得用户还没看清就被清空。
 */
import { useEffect, useState } from 'react';
import {
  MessageSquare, Reply, GitBranch, LogIn, Check, MessagesSquare, Flag,
  Hourglass, CircleCheck, CircleX, Plane, BellRing, CalendarPlus, CalendarCheck,
  FilePenLine, UserPlus, UserCheck, Settings,
} from '@app-foundation/icons/lucide';
import SearchInput from '@/components/SearchInput';
import PageBackLink from '@/components/PageBackLink';
import AppLink from '@/components/AppLink';
import BoolToggle from '@/components/BoolToggle';
import { Tooltip } from '@/components/Tooltip';
import SettingsDialog from '@/components/SettingsDialog';
import { useT } from '@/hooks/useT';
import { useAuthUser, authActions } from '@/lib/auth-store';
import { useInstalledAccountDetailNavigation } from '@/lib/installed-shell-navigation';
import {
  fetchNotifications, markNotificationsRead, fetchEmailNotifyPref, setEmailNotifyPref,
  type SiteNotification, type NotificationKind,
} from '@/lib/notifications-api';
import { refreshNotificationsUnread } from '@/lib/notifications-unread';
import './notifications.css';
import RecordPreferences from './_RecordPreferences';
import CompetitionPreferences from './_CompetitionPreferences';
import { ContentSkeleton } from '@/components/ContentSkeleton';

const KIND_ICON: Record<NotificationKind, typeof MessageSquare> = {
  monitor_alert: BellRing,
  assistant_alert: BellRing,
  recon_alt: GitBranch,
  recon_comment: MessageSquare,
  recon_reply: Reply,
  forum_thread: MessagesSquare,
  forum_reply: Reply,
  forum_report: Flag,
  forum_review: Hourglass,
  forum_approved: CircleCheck,
  forum_rejected: CircleX,
  instructor_approved: CircleCheck,
  instructor_rejected: CircleX,
  comp_reg: Plane,
  comp_announcement: Flag,
  comp_registration_open: CalendarPlus,
  comp_registration_close: CalendarCheck,
  comp_registration_pause: Hourglass,
  comp_registration_reopen: CalendarPlus,
  comp_withdraw_deadline: CalendarCheck,
  comp_start: Flag,
  quiz_report: Flag,
  quiz_hidden: CircleX,
  sponsor_claim_pending: Hourglass,
  sponsor_claim_approved: CircleCheck,
  sponsor_claim_rejected: CircleX,
  sponsor_claim_revoked: CircleX,
  competition_ready_reminder: BellRing,
  competition_approved: CircleCheck,
  competition_rejected: CircleX,
  competition_organizer_pending: Hourglass,
  competition_organizer_approved: CircleCheck,
  competition_organizer_rejected: CircleX,
  wca_record: BellRing,
  wca_result_change: FilePenLine,
  career_application: BellRing,
  membership_payment: BellRing,
  document_change: FilePenLine,
  cal_reminder: BellRing,
  cal_invite: CalendarPlus,
  cal_rsvp: CalendarCheck,
  teaching_message: MessagesSquare,
  friend_request: UserPlus,
  friend_accepted: UserCheck,
  friend_message: MessagesSquare,
};

/** TIMESTAMPTZ → 本地 `yyyy-mm-dd hh:mm`。 */
function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function NotificationsPage() {
  const user = useAuthUser();
  return <NotificationsContent key={user?.uid ?? user?.wcaId ?? 'guest'} />;
}

function NotificationsContent() {
  const t = useT();
  const appOwnsHeader = useInstalledAccountDetailNavigation();

  const user = useAuthUser();
  const login = authActions.login;
  const [mode, setMode] = useState<'loading' | 'inbox' | 'competition'>('loading');
  const mounted = mode !== 'loading';
  const competitionOnly = mode === 'competition';
  const [items, setItems] = useState<SiteNotification[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [emailNotify, setEmailNotify] = useState<boolean | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    setMode(new URLSearchParams(window.location.search).get('settings') === 'competition' ? 'competition' : 'inbox');
  }, []);

  const [query, setQuery] = useState('');
  const term = query.trim();
  const [before, setBefore] = useState<number>();
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const kindText = (k: NotificationKind): string => ({
    monitor_alert: t('监控通知', 'Monitor notification'),
    assistant_alert: t('AI 服务告警', 'AI service alert'),
    recon_alt: t('另解', 'Alternative'),
    recon_comment: t('评论', 'Comment'),
    recon_reply: t('回复', 'Reply'),
    forum_thread: t('新主题', 'New thread'),
    forum_reply: t('回复', 'Reply'),
    forum_report: t('举报', 'Report'),
    forum_review: t('待审核', 'Pending review'),
    forum_approved: t('审核通过', 'Approved'),
    forum_rejected: t('审核未通过', 'Declined'),
    instructor_approved: t('讲师申请已通过', 'Instructor application approved'),
    instructor_rejected: t('讲师申请未通过', 'Instructor application declined'),
    comp_reg: t('比赛报名', 'Registration'),
    comp_announcement: t('比赛公示', 'Competition announced'),
    comp_registration_open: t('报名开放提醒', 'Registration opening'),
    comp_registration_pause: t('报名暂停', 'Registration paused'),
    comp_registration_reopen: t('报名重启提醒', 'Registration reopening'),
    comp_withdraw_deadline: t('退赛截止提醒', 'Withdrawal deadline'),
    comp_start: t('比赛开始提醒', 'Competition start'),
    comp_registration_close: t('报名截止提醒', 'Registration closing'),
    wca_result_change: t('往期成绩变更', 'Past result change'),
    quiz_report: t('题目举报', 'Quiz report'),
    quiz_hidden: t('题目已下架', 'Quiz question hidden'),
    sponsor_claim_pending: t('赞助认领待审', 'Supporter claim pending'),
    sponsor_claim_approved: t('赞助认领通过', 'Supporter claim approved'),
    sponsor_claim_rejected: t('赞助认领未通过', 'Supporter claim declined'),
    sponsor_claim_revoked: t('赞助认领已解除', 'Supporter claim revoked'),
    competition_ready_reminder: t('对局就绪提醒', 'Match readiness reminder'),
    competition_approved: t('赛事已发布', 'Competition published'),
    competition_rejected: t('赛事退回修改', 'Competition changes requested'),
    competition_organizer_pending: t('办赛资质待审', 'Organizer application pending'),
    competition_organizer_approved: t('办赛资质已通过', 'Organizer application approved'),
    competition_organizer_rejected: t('办赛资质申请被退回', 'Organizer application returned'),
    wca_record: t('纪录快讯', 'Record news'),
    career_application: t('新招聘申请', 'New job application'),
    membership_payment: t('会员收款成功', 'Membership payment received'),
    document_change: t('文件更新', 'File update'),
    cal_reminder: t('日程提醒', 'Event reminder'),
    cal_invite: t('日程邀请', 'Event invitation'),
    cal_rsvp: t('邀请回应', 'Invitation response'),
    teaching_message: t('教学消息', 'Teaching message'),
    friend_request: t('好友申请', 'Friend request'),
    friend_accepted: t('好友申请通过', 'Friend request accepted'),
    friend_message: t('私信', 'Message'),
  }[k] ?? t('消息', 'Notification'));

  const matchingKinds = Object.keys(KIND_ICON).filter(k =>
    kindText(k as NotificationKind).toLowerCase().includes(term.toLowerCase())).join(',');
  useEffect(() => {
    if (!user || !mounted || competitionOnly) return;
    let active = true;
    setErr(null);
    setLoading(true);
    if (!before) setItems(null);
    let fetching = false;
    async function load(background = false) {
      if (fetching || (background && document.hidden)) return;
      fetching = true;
      try {
        const rows = await fetchNotifications(51, { q: term, kinds: matchingKinds.split(',').filter(Boolean), before });
        if (!active) return;
        setErr(null);
        // Older API deployments ignore the cursor on an unfiltered inbox.
        if (before && rows.some(row => row.id === before)) {
          setHasMore(false);
          return;
        }
        setHasMore(rows.length > 50);
        const list = rows.slice(0, 50);
        setItems(previous => {
          if (before) return [...(previous ?? []), ...list];
          if (!background) return list;
          // Keep the new-message highlight while the reader stays on this page.
          const highlighted = new Set(previous?.filter(row => !row.read).map(row => row.id));
          return list.map(row => highlighted.has(row.id) ? { ...row, read: false } : row);
        });
        const unreadIds = list.filter(n => !n.read).map(n => n.id);
        if (unreadIds.length && !document.hidden) {
          await markNotificationsRead(unreadIds).catch(() => {});
          if (active) await refreshNotificationsUnread();
        }
      } catch (e) {
        if (active && !background) setErr(e instanceof Error ? e.message : String(e));
      } finally {
        fetching = false;
        if (active) setLoading(false);
      }
    }
    void load();
    // Keep the newest page current without disturbing someone browsing older messages.
    const refresh = () => { if (!before) void load(true); };
    const timer = before ? undefined : window.setInterval(refresh, 5000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [user, mounted, term, matchingKinds, before, competitionOnly]);

  useEffect(() => {
    if (!user || !mounted || competitionOnly) return;
    fetchEmailNotifyPref().then(setEmailNotify).catch(() => {});
  }, [user, mounted, competitionOnly]);

  // 乐观切换:失败回滚,免开关卡在错的位置。
  async function toggleEmail(next: boolean) {
    const prev = emailNotify;
    setEmailNotify(next);
    try {
      await setEmailNotifyPref(next);
    } catch (e) {
      setEmailNotify(prev);
      setErr(e instanceof Error ? e.message : String(e));
    }
  }

  if (!mounted) return <div className="ntf-page" />;

  const settingsButton = user && !competitionOnly && <Tooltip content={t('消息设置', 'Notification settings')}>
    {(tip) => <button {...tip} type="button" className="ntf-settings-button"
      aria-label={t('消息设置', 'Notification settings')}
      aria-expanded={settingsOpen} aria-haspopup="dialog"
      onClick={() => setSettingsOpen(open => !open)}>
      <Settings size={19} aria-hidden="true" />
    </button>}
  </Tooltip>;
  const search = <SearchInput className="ntf-search" withSearchIcon value={query} debounceMs={220}
    onChange={value => { setBefore(undefined); setHasMore(false); setQuery(value); }}
    placeholder={t('搜索消息', 'Search notifications')} ariaLabel={t('搜索消息', 'Search notifications')} />;

  return (
    <div className="ntf-page" data-app-inbox={appOwnsHeader ? '' : undefined}>
      {!appOwnsHeader && <header className="ntf-header page-back-heading">
        <PageBackLink className="ntf-back" />
        <h1 className="ntf-title">{competitionOnly ? t('比赛通知', 'Competition notifications') : t('消息', 'Notifications')}</h1>
        {settingsButton}
      </header>}

      {!user ? (
        <div className="ntf-login">
          <p className="ntf-login-hint">
            {t('登录后即可看到好友申请、复盘互动和论坛回复。',
              'Sign in to see friend requests, reconstruction activity, and forum replies.')}
          </p>
          <button type="button" className="ntf-login-btn" onClick={login}>
            <LogIn size={15} /> {t('登录', 'Sign in')}
          </button>
        </div>
      ) : competitionOnly ? <CompetitionPreferences showHeading={false} /> : (
        <>
          {settingsOpen && <SettingsDialog label={t('消息设置', 'Notification settings')} onClose={() => setSettingsOpen(false)}>
          <h2 className="ntf-settings-title">{t('消息设置', 'Notification settings')}</h2>
          {emailNotify !== null && (
            <div className="ntf-prefs">
              <BoolToggle
                value={emailNotify}
                onChange={toggleEmail}
                label={t('新消息也发邮件给我', 'Also email me about new notifications')}
              />
            </div>
          )}

          <RecordPreferences key={user.uid ?? user.wcaId} />
          <CompetitionPreferences key={`competitions:${user.uid ?? user.wcaId}`} />
          </SettingsDialog>}
          {appOwnsHeader ? <div className="ntf-app-controls">{search}{settingsButton}</div> : search}
          {err && <div className="ntf-error">{err}</div>}
          {!items && !err && <ContentSkeleton variant="list" />}
          {items && items.length === 0 && (
            <div className="ntf-empty">
              <Check size={16} />
              <span>{term ? t('没有找到匹配的消息。', 'No matching notifications.') : t('还没有新消息。', 'Nothing new yet.')}</span>
            </div>
          )}

          <div className="ntf-list">
            {items?.map((n) => {
              const Icon = KIND_ICON[n.kind] ?? MessageSquare;
              const application = n.kind === 'instructor_approved' || n.kind === 'instructor_rejected';
              const courseReview = n.kind === 'teaching_message' && n.link.startsWith('/platform/instructor/courses/')
                ? /^(课程|课时|测验) \/ (Course|Lesson|Quiz) (?:· )?(审核通过|审核驳回) \/ (Approved|Rejected)$/.exec(n.title)
                : null;
              const headline = application ? kindText(n.kind) : courseReview ? t(
                `${courseReview[1]}${courseReview[3]}`, `${courseReview[2]} review ${courseReview[4].toLowerCase()}`,
              ) : null;
              return (
                <AppLink
                  key={n.id}
                  href={n.link}
                  className={`ntf-item${n.read ? '' : ' is-new'}`}
                  prefetch={false}
                >
                  <span className="ntf-icon"><Icon size={15} /></span>
                  <span className="ntf-main">
                    {headline ? <strong className="ntf-review-headline">{headline}</strong> : <>
                      <span className="ntf-line">
                        <span className="ntf-action" data-kind={n.kind}>{kindText(n.kind)}</span>
                        {n.actorName && <strong className="ntf-actor">{n.actorName}</strong>}
                      </span>
                      <span className="ntf-target">{n.title}</span>
                    </>}
                    {n.excerpt && <span className="ntf-excerpt">{n.excerpt}</span>}
                  </span>
                  <span className="ntf-when">{formatWhen(n.createdAt)}</span>
                </AppLink>
              );
            })}
          </div>
          {hasMore && items?.length ? <button type="button" className="ntf-login-btn"
            disabled={loading} onClick={() => setBefore(items[items.length - 1]!.id)}>
            {t('加载更多', 'Load more')}
          </button> : null}
        </>
      )}
    </div>
  );
}
