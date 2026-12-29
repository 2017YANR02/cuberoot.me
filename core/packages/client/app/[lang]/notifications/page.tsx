'use client';

/**
 * /notifications — 站内消息收件箱。
 * 支持「全部 / 未读」切换、按类型筛选、单条点击自动已读、单条标回未读与一键全部已读。
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { CAREER_WORK_ARRANGEMENTS } from '@cuberoot/shared/careers';
import { installedContentUnavailable } from '@cuberoot/shared/installed-content';
import {
  AtSign, MessageSquare, Reply, GitBranch, LogIn, Check, CheckCheck, MessagesSquare, Flag,
  Hourglass, CircleCheck, CircleX, Plane, BellRing, CalendarPlus, CalendarCheck, Crown,
  FilePenLine, UserPlus, UserCheck, Settings, Mail, MailOpen,
} from '@app-foundation/icons/lucide';
import SearchInput from '@/components/SearchInput';
import PageBackLink from '@/components/PageBackLink';
import AppLink from '@/components/AppLink';
import BoolToggle from '@/components/BoolToggle';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { Tooltip } from '@/components/Tooltip';
import SettingsDialog from '@/components/SettingsDialog';
import { useT } from '@/hooks/useT';
import { safeNext } from '@/lib/safe-next';
import { installedGenerativeAiDisabled, installedWebsiteSurface, isInstalledCommunityHref, useInstalledCommunityDisabled } from '@/lib/installed-content';
import { useAuthUser, authActions } from '@/lib/auth-store';
import { type AccountHandoff, useInstalledAccountDetailNavigation, useInstalledAccountHandoff } from '@/lib/installed-shell-navigation';
import {
  fetchNotifications, markNotificationsRead, markNotificationsUnread, fetchEmailNotifyPref, setEmailNotifyPref,
  type SiteNotification, type NotificationKind,
} from '@/lib/notifications-api';
import { refreshNotificationsUnread, useNotificationsUnread } from '@/lib/notifications-unread';
import './notifications.css';
import TrafficAlert from './_TrafficAlert';
import { EMBEDDED_ACCOUNT_HANDOFF_MISSING } from '@/lib/mobile-embed-auth';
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
  comp_chat_reply: Reply,
  comp_chat_mention: AtSign,
  forum_reply: Reply,
  forum_mention: AtSign,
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
  timing_report: Flag,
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
  trail_film_ready: BellRing,
  membership_payment: BellRing,
  membership_granted: Crown,
  document_change: FilePenLine,
  cal_reminder: BellRing,
  cal_invite: CalendarPlus,
  cal_rsvp: CalendarCheck,
  teaching_message: MessagesSquare,
  friend_request: UserPlus,
  friend_accepted: UserCheck,
  friend_message: MessagesSquare,
};

type NotificationCategory = 'all' | 'interactions' | 'friends' | 'competitions' | 'teaching' | 'system';

const CATEGORY_KINDS: Record<Exclude<NotificationCategory, 'all'>, readonly NotificationKind[]> = {
  interactions: ['comp_chat_reply', 'comp_chat_mention', 'forum_mention', 'forum_reply', 'forum_thread', 'recon_reply', 'recon_comment', 'recon_alt'],
  friends: ['friend_request', 'friend_accepted', 'friend_message'],
  competitions: [
    'comp_reg', 'comp_announcement', 'comp_registration_open', 'comp_registration_close',
    'comp_registration_pause', 'comp_registration_reopen', 'comp_withdraw_deadline', 'comp_start',
    'trail_film_ready', 'wca_record', 'wca_result_change', 'competition_ready_reminder', 'competition_approved',
    'competition_rejected', 'competition_organizer_pending', 'competition_organizer_approved',
    'competition_organizer_rejected',
  ],
  teaching: ['teaching_message', 'cal_reminder', 'cal_invite', 'cal_rsvp', 'document_change', 'instructor_approved', 'instructor_rejected'],
  system: [
    'forum_report', 'forum_review', 'forum_approved', 'forum_rejected', 'timing_report', 'quiz_report', 'quiz_hidden',
    'sponsor_claim_pending', 'sponsor_claim_approved', 'sponsor_claim_rejected', 'sponsor_claim_revoked',
    'monitor_alert', 'assistant_alert', 'career_application', 'membership_payment', 'membership_granted',
  ],
};

/** TIMESTAMPTZ → 本地 `yyyy-mm-dd hh:mm`。 */
function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// A resumed account frame can have a cached profile but no confirmed session.
// Request the host's existing single recovery, never read from that cached account.
function WaitingForAccount() {
  const t = useT();
  const [state, setState] = useState<'initial' | 'waiting' | 'slow'>('initial');
  useEffect(() => {
    setState('waiting');
    // A notification can be opened while the native shell resumes. Repeat
    // only the public handshake, never a ticket or the notification id.
    const prompts = [1000, 3000].map(delay => window.setTimeout(() => {
      window.parent.postMessage({ type: 'cuberoot:mobile:request-init', surface: 'account' }, '*');
    }, delay));
    const timer = window.setTimeout(() => {
      setState('slow');
      window.dispatchEvent(new Event(EMBEDDED_ACCOUNT_HANDOFF_MISSING));
    }, 10_000);
    return () => {
      prompts.forEach(id => window.clearTimeout(id));
      window.clearTimeout(timer);
    };
  }, []);
  // Match NotificationsContent's server shell until hydration completes.
  if (state === 'initial') return <div className="ntf-page" />;
  return <div className="ntf-page" role="status">
    {state === 'slow' ? t('账号连接尚未完成。请返回消息列表，重新打开这条提醒。', 'Still connecting. Go back and reopen this alert in Notifications.')
      : t('正在连接账号…', 'Connecting to your account…')}
  </div>;
}

export default function NotificationsPage() {
  const user = useAuthUser();
  const handoff = useInstalledAccountHandoff();
  // A cached profile can belong to the same UID while the App is replacing
  // its session. Mount all protected reads only after this frame's handoff.
  if (installedWebsiteSurface() === 'account' && (!handoff || handoff.uid !== user?.uid)) {
    return <WaitingForAccount />;
  }
  return <NotificationsContent key={user?.uid ?? user?.wcaId ?? 'guest'} handoff={handoff} />;
}

// Only follow the authenticated inbox row's product link. A monitor alert
// pointing back to the inbox is itself the destination.
function notificationTarget(link: string) {
  const path = safeNext(link.replace(/^https:\/\/cuberoot\.me(?=\/)/, ''))?.replace(/^\/(?:en|zh)(?=\/)/, '');
  if (!path || !/^\/[a-z0-9_-]/i.test(path)
    || /^\/(?:notifications|api|v1|auth|_next)(?:[/?#]|$)/i.test(path)
    || installedContentUnavailable(path, installedGenerativeAiDisabled())) return null;
  return path;
}

function notificationCopy(item: SiteNotification, t: ReturnType<typeof useT>) {
  // Match only system templates. User text (including slashes in names and locations) stays intact.
  const { kind, title, excerpt } = item;
  if (kind === 'friend_request' || kind === 'friend_accepted' || kind === 'friend_message') {
    return { title: title === '好友 / Friends' || title === '好友聊天 / Friend chat' ? null : title, excerpt };
  }
  if (kind === 'career_application') {
    const work = Object.values(CAREER_WORK_ARRANGEMENTS).find(a => excerpt === `${a.zh} / ${a.en}`);
    return {
      title: title === '新招聘申请 / New job application' ? null : title,
      excerpt: work ? t(work.zh, work.en) : excerpt,
    };
  }
  if (kind === 'document_change' && excerpt === '打开协作文件查看最新正文、批注、建议和修改记录。 Open the collaborative file to review its latest content, comments, suggestions, and activity.') {
    return { title, excerpt: t('打开文件查看最近的修改、批注和建议。', 'Open the file to review recent changes, comments, and suggestions.') };
  }
  if (kind === 'cal_invite' || kind === 'cal_rsvp' || kind === 'cal_reminder') {
    const eventTitle = !title || title === '(无标题)' ? t('（无标题）', 'Untitled event') : title;
    let summary = excerpt;
    if (kind === 'cal_rsvp') {
      if (excerpt === '接受了邀请 / accepted') summary = t('接受了邀请', 'Accepted');
      if (excerpt === '拒绝了邀请 / declined') summary = t('拒绝了邀请', 'Declined');
    } else if (kind === 'cal_reminder') {
      // Only the prefix preceding the optional " @ location" comes from the reminder scheduler.
      summary = excerpt.replace(
        /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2} \([^)]+\) — )(?:现在开始 \/ starting now|(\d+) 分钟后 \/ in \2 min)(?=$| @ )/,
        (_, when, minutes) => when + (minutes ? t(`${minutes} 分钟后开始`, `Starts in ${minutes} min`) : t('现在开始', 'Starting now')),
      );
    } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(excerpt)) {
      summary = formatWhen(excerpt);
    }
    return { title: eventTitle, excerpt: summary };
  }
  if (item.kind !== 'membership_granted') return item;
  // Older servers only provide the original system-generated title and excerpt.
  const lifetime = item.membershipGrant?.lifetime ?? (item.title === '你已获赠 Pro 个人永久会员（永久免费）');
  if (lifetime) return {
    title: t(item.title, "You've received lifetime CubeRoot Pro"),
    excerpt: t(item.excerpt, 'Enjoy all personal Pro benefits for life. No payment or renewal is required.'),
  };
  const plan = item.membershipGrant?.nameEn.trim()
    || /^你的账号已开通 .+（([^（）]+)），点击查看会员有效期与权益。$/.exec(item.excerpt)?.[1];
  return {
    title: t(item.title, plan ? `Your ${plan} plan is active` : 'Your CubeRoot Pro membership is active'),
    excerpt: t(item.excerpt, 'View your benefits and expiration date.'),
  };
}

function OpenedNotification({ item, kindLabel, handoff, refresh, refreshing, preview }: {
  preview: boolean;
  item: SiteNotification; kindLabel: string; handoff: AccountHandoff | null; refresh: () => void; refreshing: boolean;
}) {
  const copy = notificationCopy(item, useT());
  const traffic = item.kind === 'monitor_alert' && item.title === 'CubeRoot 流量巡检异常';
  const target = handoff && !traffic ? notificationTarget(item.link) : null;
  const restricted = useInstalledCommunityDisabled(Boolean(target && isInstalledCommunityHref(target)));
  const handled = useRef(false);
  const redirected = useRef(false);
  useEffect(() => {
    if (preview) return;
    if (!handled.current && !item.read) {
      handled.current = true;
      void markNotificationsRead([item.id]).then(refreshNotificationsUnread).catch(() => undefined);
    }
    if (!handoff || restricted || redirected.current || traffic) return;
    if (!target) {
      if (item.kind === 'monitor_alert' && (/^https:\/\/live\.worldcubeassociation\.org\/competitions\/\d+\/rounds\/\d+$/.test(item.link)
        || /^https:\/\/cubing\.com\/competition\/[\w-]+\/live\?eventId=[\w-]+&roundNumber=\d+$/.test(item.link))) {
        redirected.current = true;
        handoff.openExternal(item.link);
      }
      return;
    }
    redirected.current = true;
    const locale = window.location.pathname.match(/^\/(?:en|zh)(?=\/)/)?.[0] ?? '';
    handoff.replaceEntry(locale + target);
  }, [item, handoff, restricted, target, traffic, preview]);

  if (target && !restricted) return <ContentSkeleton variant="list" />;
  const run = item.kind === 'monitor_alert'
    ? /https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/actions\/runs\/\d+$/.exec(item.excerpt) : null;
  return (
    <article className="ntf-detail">
      {!traffic && <time className="ntf-when" dateTime={item.createdAt}>{formatWhen(item.createdAt)}</time>}
      <h2>{copy.title ?? kindLabel}</h2>
      {item.actorName && <strong>{item.actorName}</strong>}
      {traffic ? <TrafficAlert item={item} refresh={refresh} refreshing={refreshing} /> : copy.excerpt && <p>{run ? <>{item.excerpt.slice(0, run.index)}<a href={run[0]} target="_blank" rel="noopener noreferrer">{run[0]}</a></> : copy.excerpt}</p>}
    </article>
  );
}

function NotificationsContent({ handoff }: { handoff: AccountHandoff | null }) {
  const t = useT();
  const appOwnsHeader = useInstalledAccountDetailNavigation();

  const user = useAuthUser();
  const login = authActions.login;
  const [mode, setMode] = useState<'loading' | 'inbox' | 'competition' | number>('loading');
  const mounted = mode !== 'loading';
  const competitionOnly = mode === 'competition';
  const [items, setItems] = useState<SiteNotification[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [emailNotify, setEmailNotify] = useState<boolean | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread'>('all');
  const [category, setCategory] = useState<NotificationCategory>('all');
  const [reloadSeq, setReloadSeq] = useState(0);
  const [selected, setSelected] = useState<SiteNotification | null>(null);
  const [preview, setPreview] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [missing, setMissing] = useState(false);
  const unreadCount = useNotificationsUnread();
  const [savingEmail, setSavingEmail] = useState(false);
  // Render optimistic flags separately from fetched rows. A failed write only
  // drops its own flag, never an entire (possibly filtered or paged) snapshot.
  const [pending, setPending] = useState(new Map<number | 'all', boolean>());
  const markingAll = pending.has('all');
  const revision = useRef(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const open = params.get('open');
    if (open && /^[1-9]\d*$/.test(open) && Number.isSafeInteger(Number(open))
      && (installedWebsiteSurface() === 'account' || window.parent === window)) {
      // A browser URL can come from outside the site. Only preview an owned
      // alert, without marking it read or following an embedded destination.
      setPreview(window.parent === window);
      setMode(Number(open));
    } else {
      setMode(params.get('settings') === 'competition' ? 'competition' : 'inbox');
    }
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
    comp_chat_mention: t('在比赛聊天中提到了你', 'Mentioned you in competition chat'),
    comp_chat_reply: t('比赛聊天回复', 'Competition chat reply'),
    forum_reply: t('回复', 'Reply'),
    forum_mention: t('提及了你', 'Mentioned you'),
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
    timing_report: t('数帧举报', 'Frame count report'),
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
    trail_film_ready: t('参赛轨迹影片已生成', 'Your competition film is ready'),
    membership_payment: t('Pro 收款成功', 'Pro payment received'),
    membership_granted: t('Pro 已开通', 'Pro activated'),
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
  const activeCategoryKinds = useMemo(
    () => (category === 'all' ? [] : [...CATEGORY_KINDS[category]]),
    [category],
  );
  const categoryKey = activeCategoryKinds.join(',');

  const loadFailure = t('暂时无法读取这条消息，请重试。', 'Could not load this notification. Try again.');
  useEffect(() => {
    if (typeof mode !== 'number' || !user?.uid) return;
    if (installedWebsiteSurface() === 'account' && handoff?.uid !== user.uid) return;
    // The page-level gate verified the frame. A manual selection in the
    // browser uses the same owner-scoped lookup without a native redirect.
    let active = true;
    setErr(null);
    setRefreshing(true);
    // An older API may ignore id. Never open or mark the first unrelated row.
    void fetchNotifications(50, { id: mode }).then(rows => {
      if (!active) return;
      const item = rows.find(row => row.id === mode && (!preview || row.kind === 'monitor_alert'));
      if (item) setSelected(item);
      else {
        setSelected(null);
        setItems(null);
        setMissing(true);
        setMode('inbox');
      }
    }).catch(() => {
      if (active) setErr(loadFailure);
    }).finally(() => { if (active) setRefreshing(false); });
    return () => { active = false; };
  }, [user?.uid, mode, handoff, reloadSeq, loadFailure, preview]);

  useEffect(() => {
    if (!user || mode !== 'inbox') return;
    let active = true;
    setErr(null);
    setLoading(true);
    if (!before) setItems(null);
    let fetching = false;
    async function load(background = false) {
      if (fetching || (background && document.hidden)) return;
      fetching = true;
      try {
        let rows: SiteNotification[];
        // Discard stale polls. Retry foreground reads so changing filters or
        // paging during a write doesn't leave the new list empty.
        while (true) {
          const started = revision.current;
          rows = await fetchNotifications(51, {
            q: term,
            kinds: matchingKinds.split(',').filter(Boolean),
            before,
            unreadOnly: statusFilter === 'unread',
            categoryKinds: categoryKey ? categoryKey.split(',') : undefined,
          });
          if (!active) return;
          if (started === revision.current) break;
          if (background) return;
        }
        setErr(null);
        // Older API deployments ignore the cursor on an unfiltered inbox.
        if (before && rows.some(row => row.id === before)) {
          setHasMore(false);
          return;
        }
        setHasMore(rows.length > 50);
        const list = rows.slice(0, 50);
        setItems(previous => (before ? [...(previous ?? []), ...list] : list));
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
  }, [user, mode, term, matchingKinds, before, statusFilter, categoryKey, reloadSeq]);

  useEffect(() => {
    if (!user || mode !== 'inbox') return;
    void refreshNotificationsUnread();
    let active = true;
    fetchEmailNotifyPref().then(value => { if (active) setEmailNotify(value); }).catch(() => {});
    return () => { active = false; };
  }, [user, mode]);

  // Apply client-side safety filtering so older API deployments still honor status & category filters.
  const visibleItems = useMemo(() => {
    if (!items) return null;
    const allowed = category === 'all' ? null : new Set<NotificationKind>(CATEGORY_KINDS[category]);
    return items.map(item => {
      const read = markingAll || (pending.get(item.id) ?? item.read);
      return read === item.read ? item : { ...item, read };
    }).filter((n) => {
      if (statusFilter === 'unread' && n.read) return false;
      if (allowed && !allowed.has(n.kind)) return false;
      return true;
    });
  }, [items, statusFilter, category, markingAll, pending]);

  // A complete, unfiltered result takes precedence over a lagging badge.
  // Otherwise older or filtered-out messages can still be marked read.
  const mayHaveHiddenRows = hasMore || category !== 'all' || Boolean(term);
  const hasUnread = items?.some(item => !item.read) || (mayHaveHiddenRows && unreadCount > 0);
  const hasFilters = statusFilter !== 'all' || category !== 'all' || Boolean(term);

  async function setReadState(id: number | 'all', read: boolean) {
    if (markingAll || pending.has(id) || (id === 'all' && pending.size)) return;
    setPending(current => new Map(current).set(id, read));
    setErr(null);
    try {
      if (id === 'all') await markNotificationsRead();
      else if (read) await markNotificationsRead([id]);
      else await markNotificationsUnread([id]);
      revision.current++;
      setItems(current => current?.map(item =>
        id === 'all' || item.id === id ? { ...item, read } : item) ?? null);
      void refreshNotificationsUnread();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setPending(current => {
        const next = new Map(current);
        next.delete(id);
        return next;
      });
    }
  }

  // 乐观切换:失败回滚,免开关卡在错的位置。
  async function toggleEmail(next: boolean) {
    if (savingEmail) return;
    setSavingEmail(true);
    const prev = emailNotify;
    setEmailNotify(next);
    try {
      await setEmailNotifyPref(next);
    } catch (e) {
      setEmailNotify(prev);
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setSavingEmail(false);
    }
  }

  if (!mounted) return <div className="ntf-page" />;
  if (typeof mode === 'number' && user) {
    const refresh = () => setReloadSeq(n => n + 1);
    const item = selected?.id === mode ? selected : null;
    return <div className="ntf-page" data-app-inbox="">
      {item && <OpenedNotification key={item.id} item={item} kindLabel={kindText(item.kind)} handoff={handoff} refresh={refresh} refreshing={refreshing} preview={preview} />}
      {err ? <div className="ntf-error" role="alert">
        <span>{err}</span>
        <button type="button" className="btn-secondary" onClick={refresh}>{t('重试', 'Retry')}</button>
      </div> : !item && <ContentSkeleton variant="list" />}
      <div className="ntf-detail-actions">
        <button type="button" className="btn-secondary" onClick={() => {
          setMode('inbox');
          setBefore(undefined);
          setItems(null);
          setSelected(null);
          setErr(null);
        }}>{t('查看消息列表', 'View inbox')}</button>
      </div>
    </div>;
  }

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
                disabled={savingEmail}
                onChange={toggleEmail}
                label={t('新消息也发邮件给我', 'Also email me about new notifications')}
              />
            </div>
          )}

          <RecordPreferences key={user.uid ?? user.wcaId} />
          <CompetitionPreferences key={`competitions:${user.uid ?? user.wcaId}`} />
          </SettingsDialog>}
          {appOwnsHeader ? <div className="ntf-app-controls">{search}{settingsButton}</div> : search}
          <div className="ntf-toolbar">
            <LiquidGlassChips<'all' | 'unread'>
              ariaLabel={t('消息状态筛选', 'Filter by read status')}
              value={statusFilter}
              onChange={(next) => { setBefore(undefined); setHasMore(false); setStatusFilter(next); }}
              items={[
                { value: 'all', label: t('全部', 'All') },
                { value: 'unread', label: t('未读', 'Unread') },
              ]}
            />
            <select
              className="native-select ntf-category-select"
              aria-label={t('消息分类筛选', 'Filter by category')}
              value={category}
              onChange={(e) => { setBefore(undefined); setHasMore(false); setCategory(e.target.value as NotificationCategory); }}
            >
              <option value="all">{t('全部分类', 'All categories')}</option>
              <option value="interactions">{t('互动与提及', 'Replies & mentions')}</option>
              <option value="friends">{t('好友与私信', 'Friends & messages')}</option>
              <option value="competitions">{t('比赛与纪录', 'Competitions & records')}</option>
              <option value="teaching">{t('教学与日程', 'Teaching & calendar')}</option>
              <option value="system">{t('系统与审核', 'System & moderation')}</option>
            </select>
            <button
              type="button"
              className="ntf-mark-all-btn"
              disabled={pending.size > 0 || !hasUnread}
              onClick={() => void setReadState('all', true)}
            >
              <CheckCheck size={15} aria-hidden="true" />
              <span>{t('全部已读', 'Mark all read')}</span>
            </button>
          </div>
          {err && (
            <div className="ntf-error" role="alert">
              <span>{err}</span>
              <button type="button" className="ntf-login-btn" onClick={() => setReloadSeq(n => n + 1)}>
                {t('重试', 'Retry')}
              </button>
            </div>
          )}
          {!visibleItems && !err && <ContentSkeleton variant="list" />}
          {visibleItems && visibleItems.length === 0 && (
            <div className="ntf-empty">
              <Check size={16} aria-hidden="true" />
              <span>
                {term
                  ? t('没有找到匹配的消息。', 'No matching notifications.')
                  : statusFilter === 'unread'
                    ? t('没有未读消息。', 'No unread notifications.')
                    : category !== 'all'
                      ? t('当前分类下暂无消息。', 'No notifications in this category.')
                      : t('还没有新消息。', 'Nothing new yet.')}
              </span>
              {hasFilters && (
                <button
                  type="button"
                  className="ntf-reset-btn"
                  onClick={() => {
                    setBefore(undefined);
                    setHasMore(false);
                    setQuery('');
                    setStatusFilter('all');
                    setCategory('all');
                  }}
                >
                  {t('查看全部', 'Show all')}
                </button>
              )}
            </div>
          )}

          {missing && <p role="status">{t('当前账号已找不到这条提醒。', 'This alert is unavailable in this account.')}</p>}
          <div className="ntf-list">
            {visibleItems?.map((n) => {
              const copy = notificationCopy(n, t);
              const Icon = KIND_ICON[n.kind] ?? MessageSquare;
              const application = n.kind === 'instructor_approved' || n.kind === 'instructor_rejected';
              const homework = n.kind === 'teaching_message' && /^\/training\/[a-z0-9-]+\?start=[a-f0-9-]{36}$/i.test(n.link);
              const studentInvite = n.kind === 'teaching_message' && n.link.startsWith('/account/student-binding#invite=');
              const courseReview = n.kind === 'teaching_message' && n.link.startsWith('/platform/instructor/courses/')
                ? /^(课程|课时|测验) \/ (Course|Lesson|Quiz) (?:· )?(审核通过|审核驳回) \/ (Approved|Rejected)$/.exec(n.title)
                : null;
              const headline = application ? kindText(n.kind) : courseReview ? t(
                `${courseReview[1]}${courseReview[3]}`, `${courseReview[2]} review ${courseReview[4].toLowerCase()}`,
              ) : null;
              const toggleLabel = n.read ? t('标为未读', 'Mark as unread') : t('标为已读', 'Mark as read');
              const content = <>
                <span className="ntf-icon"><Icon size={15} /></span>
                <span className="ntf-main">
                  {headline ? <strong className="ntf-review-headline">{headline}</strong> : <>
                    <span className="ntf-line">
                      <span className="ntf-action" data-kind={n.kind}>
                        {homework ? t('新作业', 'New homework') : studentInvite ? t('学员绑定邀请', 'Student profile invitation') : kindText(n.kind)}
                      </span>
                      {n.actorName && <strong className="ntf-actor">{n.actorName}</strong>}
                    </span>
                    {copy.title && <span className="ntf-target">{copy.title}</span>}
                  </>}
                  {copy.excerpt && <span className="ntf-excerpt">{copy.excerpt}</span>}
                  {homework && <span className="ntf-homework-open">{t('打开作业', 'Open homework')}</span>}
                </span>
                <span className="ntf-when">{formatWhen(n.createdAt)}</span>
              </>;
              return (
                <div key={n.id} className={`ntf-row${n.read ? '' : ' is-new'}`}>
                  {n.kind === 'monitor_alert' && n.link === '/notifications' ? (
                    <button type="button" className="ntf-item" onClick={() => {
                      setMissing(false);
                      setErr(null);
                      setPreview(false);
                      setSelected(n);
                      setMode(n.id);
                      window.scrollTo(0, 0);
                    }}>{content}</button>
                  ) : (
                    <AppLink href={n.link} className="ntf-item" prefetch={false}
                      onClick={() => { if (!n.read) void setReadState(n.id, true); }}>
                      {content}
                    </AppLink>
                  )}
                  <Tooltip content={toggleLabel}>
                    {(tip) => (
                      <button
                        {...tip}
                        type="button"
                        className="ntf-read-toggle"
                        disabled={markingAll || pending.has(n.id)}
                        aria-label={toggleLabel}
                        onClick={() => void setReadState(n.id, !n.read)}
                      >
                        {n.read ? <Mail size={15} aria-hidden="true" /> : <MailOpen size={15} aria-hidden="true" />}
                      </button>
                    )}
                  </Tooltip>
                </div>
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
