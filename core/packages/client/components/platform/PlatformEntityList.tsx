'use client';

import { ArrowRight, BookOpen, MapPin, Plus, Trophy } from '@app-foundation/icons/lucide';
import { useEffect, useMemo, useState } from 'react';
import { platformLocalDateTime } from '@/lib/platform-commerce-fields';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { isValidZone, wallPartsIn } from '@cuberoot/shared/tz';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { useLang } from '@/i18n/tr';
import type { CompetitionVenue, OnlineCompetitionSummary } from '@/lib/online-competition-api';
import { eventDisplayName } from '@/lib/wca-events';
import AppLink from '@/components/AppLink';
import { competitionResultsHref, isPastCompetition, publicCompetitionStatus, statusLabel } from '@/lib/competition-status';
import { competitionHref } from '@/lib/competition-links';
import { entityStatusLabel } from '@/components/teaching/TeachingUi';
import { useT } from '@/hooks/useT';
import { PLATFORM_ACTION_LABELS } from '@/lib/platform-gateway';
import { courseCatalogDetails } from '@/lib/platform-course-catalog';
import type { PlatformActionId, PlatformEntity, PlatformRouteDefinition } from '@/lib/platform-types';
import { instructorApplicationStatus, localDetailHref } from './PlatformRouteHelpers';
import { PlatformCourseCover, PlatformCourseLabels } from './PlatformCourseCatalog';
import BoolToggle from '@/components/BoolToggle';
import { ContentReviewBadge, reviewPublicationLabel } from './PlatformContentReview';
import { commerceMoney, commerceRecord } from '@/lib/platform-commerce-format';

type EventState = 'active' | 'upcoming' | 'ended';
type CatalogCompetition = OnlineCompetitionSummary & { offlineVenue?: Pick<CompetitionVenue, 'city' | 'address'> | null };

export function useEventCatalog(items: PlatformEntity[], enabled: boolean) {
  const [competitions, setCompetitions] = useState<ReadonlyMap<string, CatalogCompetition> | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const updateClock = () => setNow(Date.now());
    updateClock();
    const timer = window.setInterval(updateClock, 60_000);
    void import('@/lib/online-competition-api').then(async api => {
      const { competitions } = await api.listOnlineCompetitions();
      if (!active) return;
      const entries = new Map<string, CatalogCompetition>(competitions.map(competition => [competition.id, competition]));
      setCompetitions(entries);
      // Older API versions only returned the location on the detail endpoint.
      const offline = competitions.filter(competition => competition.supervisionMode === 'offline' && !('offlineVenue' in competition));
      const details = await Promise.allSettled(offline.map(async summary => {
        const { competition } = await api.getOnlineCompetition(summary.id);
        return { ...summary, offlineVenue: competition.offlineVenue };
      }));
      if (!active || !details.some(detail => detail.status === 'fulfilled')) return;
      const enriched = new Map(entries);
      for (const detail of details) {
        if (detail.status === 'fulfilled') enriched.set(detail.value.id, detail.value);
      }
      setCompetitions(enriched);
    }).catch(() => { if (active) setCompetitions(new Map()); });
    return () => { active = false; window.clearInterval(timer); };
  }, [enabled]);

  return useMemo(() => enabled ? items.map(item => {
    const data = item.data ?? {};
    const venue = commerceRecord(data.venue);
    const competition = competitions?.get(item.id);
    const online = competition?.supervisionMode !== 'offline' && (venue.online === true || Boolean(competition));
    const offlineVenue = competition?.offlineVenue;
    const location = [...new Set([offlineVenue?.city || venue.city, venue.name, offlineVenue?.address || venue.address]
      .filter((value): value is string => typeof value === 'string' && Boolean(value.trim()))
      .map(value => value.trim()))].join(' · ');
    const start = typeof data.startsAt === 'string' ? data.startsAt : '';
    const starts = Date.parse(start);
    const ends = typeof data.endsAt === 'string' ? Date.parse(data.endsAt) : NaN;
    const phase = competition && now ? publicCompetitionStatus(competition, now) : undefined;
    const state: EventState = phase ? isPastCompetition(phase) ? 'ended' : phase === 'in_progress' ? 'active' : 'upcoming'
      : now && now >= ends ? 'ended' : now && now >= starts ? 'active' : 'upcoming';
    return { item, competition, online, location, state, phase, start, starts, linkPending: online && competitions === null };
  }) : [], [items, enabled, now, competitions]);
}

type CatalogEvent = ReturnType<typeof useEventCatalog>[number];

function EventCard({ event }: { event: CatalogEvent }) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const { item, competition, online, location, state, start, starts, linkPending } = event;
  const data = item.data ?? {};
  const zone = typeof data.timezone === 'string' && isValidZone(data.timezone) ? data.timezone : 'UTC';
  const parts = Number.isFinite(starts) ? wallPartsIn(zone, new Date(starts)) : null;
  const pad = (part: number) => String(part).padStart(2, '0');
  const date = parts ? `${String(parts.y).padStart(4, '0')}-${pad(parts.mo)}-${pad(parts.d)} ${pad(parts.h)}:${pad(parts.mi)}` : '';
  const status = event.phase ? statusLabel(event.phase, t) : state === 'active' ? t('进行中', 'In progress') : state === 'ended' ? t('已结束', 'Ended') : t('即将开始', 'Upcoming');
  const format = online ? (competition ? t('线上赛', 'Online contest') : t('线上活动', 'Online event')) : t('线下活动', 'In person');
  const venueDetail = !online ? location : competition?.supervisionMode === 'supervised' ? t('视频监考', 'Live judging')
    : competition?.supervisionMode === 'self_service' ? t('自助参赛', 'Self-service') : '';
  const organizer = competition?.organizationName || (typeof data.organizationName === 'string' ? data.organizationName : '');
  const projects = [...new Set(competition?.projects?.map(project => project.project))];
  const rawPrice = data.fromAmountMinor;
  const price = (typeof rawPrice === 'number' || (typeof rawPrice === 'string' && rawPrice.trim())) ? Number(rawPrice) : NaN;
  const currency = typeof data.currency === 'string' && /^[A-Z]{3}$/.test(data.currency) ? data.currency : 'CNY';
  const priceLabel = price === 0 ? t('免费', 'Free') : Number.isFinite(price) && price > 0 ? t(`${commerceMoney(price, currency)} 起`, `From ${commerceMoney(price, currency)}`) : '';
  const showResults = Boolean(competition && competition.hasResults !== false && state === 'ended');
  const href = competition ? (showResults ? competitionResultsHref(competitionHref(item.id), competition.format) : competitionHref(item.id)) : `/platform/events/${encodeURIComponent(item.id)}`;
  const content = <>
    {parts && <div className="platform-event-date" aria-hidden>
      <span>{isZh ? `${parts.mo}月` : new Intl.DateTimeFormat('en', { month: 'short', timeZone: zone }).format(new Date(starts))}</span>
      <strong>{pad(parts.d)}</strong>
    </div>}
    <div className="platform-event-card-content">
      <div className="platform-event-title-row"><h2>{item.title}</h2><span className="platform-event-status">{status}</span></div>
      <div className="platform-event-meta">
        {date && <time dateTime={start}>{date}</time>}
        <span className="platform-event-format">{online ? <Trophy size={13} aria-hidden /> : <MapPin size={13} aria-hidden />}
          <span>{format}{venueDetail && ` · ${venueDetail}`}</span>
        </span>
        {organizer && <span className="platform-event-organizer">{t('主办方', 'Organizer')}{' '}{organizer}</span>}
      </div>
      {projects.length > 0 && <ul className="platform-event-projects" aria-label={t('比赛项目', 'Competition events')}>
        {projects.slice(0, 4).map(project => <li key={project}>
          <EventIcon event={project} aria-hidden /><span>{eventDisplayName(project, isZh)}</span>
        </li>)}
        {projects.length > 4 && <li aria-label={t(`另有 ${projects.length - 4} 个项目`, `${projects.length - 4} more events`)}>+{projects.length - 4}</li>}
      </ul>}
    </div>
    <div className="platform-event-card-footer">
      {priceLabel && state !== 'ended' && <strong>{priceLabel}</strong>}
      <span>{showResults ? t('查看赛果', 'View results') : t('详情', 'Details')}<ArrowRight size={13} aria-hidden /></span>
    </div>
  </>;
  return <article className="platform-event-card" data-event-state={state}>
    {linkPending ? <div className="platform-event-card-link" aria-busy>{content}</div>
      : <AppLink href={href} className="platform-event-card-link" prefetch={false}>{content}</AppLink>}
  </article>;
}

export function EventCards({ events, showGroups }: { events: CatalogEvent[]; showGroups: boolean }) {
  const t = useT();
  const grid = (items: CatalogEvent[]) => <div className="platform-event-grid">
    {items.map(event => <EventCard key={event.item.id} event={event} />)}
  </div>;
  if (!showGroups) return grid(events);
  return <div className="platform-event-groups">
    {[
      { key: 'current', label: t('进行中与即将开始', 'In progress and upcoming'), items: events.filter(event => event.state !== 'ended') },
      { key: 'past', label: t('往期活动', 'Past events'), items: events.filter(event => event.state === 'ended') },
    ].map(({ key, label, items }) => items.length > 0 && <section key={key} aria-label={label}>
      <div className="platform-event-group-label" aria-hidden>{label}</div>
      {grid(items)}
    </section>)}
  </div>;
}

function favoriteType(definition: PlatformRouteDefinition, item: PlatformEntity): 'course' | 'product' | 'event' | 'news' {
  const explicit = item.data?.targetType;
  if (explicit === 'product' || explicit === 'event' || explicit === 'news') return explicit;
  if (definition.resource === 'products') return 'product';
  if (definition.resource === 'events') return 'event';
  if (definition.resource === 'news') return 'news';
  return 'course';
}

function platformStatusLabel(status: string, t: ReturnType<typeof useT>) {
  const labels: Record<string, [string, string]> = {
    pending: ['待处理', 'Pending'], approved: ['已批准', 'Approved'], rejected: ['已拒绝', 'Rejected'],
    unverified: ['未认证', 'Unverified'],
    submitted: ['已提交', 'Submitted'], failed: ['失败', 'Failed'], paid: ['已付款', 'Paid'],
    unpaid: ['待付款', 'Unpaid'], refunded: ['已退款', 'Refunded'], partially_refunded: ['部分退款', 'Partially refunded'],
    paid_out: ['已结算', 'Paid out'], reconciled: ['已对账', 'Reconciled'], unresolved: ['待核对', 'Unresolved'],
    resolved: ['已处理', 'Resolved'], disabled: ['已停用', 'Disabled'], sold_out: ['已售罄', 'Sold out'],
    issued: ['已签发', 'Issued'], not_started: ['未开始', 'Not started'], unlisted: ['不公开列出', 'Unlisted'],
  };
  return labels[status] ? t(...labels[status]) : entityStatusLabel(status, t);
}

function entityDisplayFields(item: PlatformEntity, t: ReturnType<typeof useT>): { label: string; value: string }[] {
  const data = item.data ?? {};
  const fields: { label: string; value: string }[] = [];
  const currency = typeof data.currency === 'string' && /^[A-Z]{3}$/.test(data.currency) ? data.currency : 'CNY';
  const price = data.baseAmountMinor ?? data.fromAmountMinor ?? data.amountMinor;
  if (price != null && Number.isFinite(Number(price))) fields.push({ label: t('价格', 'Price'), value: new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(price) / 100) });
  const memberPrice = data.memberAmountMinor ?? data.fromMemberAmountMinor;
  if (memberPrice != null && Number.isFinite(Number(memberPrice))) fields.push({ label: t('会员价', 'Member price'), value: new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(memberPrice) / 100) });
  const labels: Record<string, string> = {
    category: t('分类', 'Category'), brand: t('品牌', 'Brand'), level: t('难度', 'Level'),
    lessonCount: t('课时', 'Lessons'), studentCount: t('学员', 'Learners'), code: t('编码', 'Code'),
    displayName: t('姓名', 'Name'), recipientName: t('获得者', 'Recipient'), email: t('邮箱', 'Email'),
    phone: t('电话', 'Phone'), scanCount: t('扫码次数', 'Scans'), points: t('积分', 'Points'),
    available: t('可用数量', 'Available'), capacity: t('名额', 'Capacity'), action: t('操作', 'Action'),
    orderNumber: t('订单号', 'Order number'), provider: t('支付渠道', 'Payment provider'),
    note: t('备注', 'Note'), resolutionNote: t('处理说明', 'Resolution'),
  };
  for (const [key, label] of Object.entries(labels)) {
    const value = data[key];
    if (typeof value === 'string' && value.trim() || typeof value === 'number') fields.push({ label, value: String(value) });
  }
  for (const [key, label] of [['startsAt', t('开始时间', 'Starts')], ['endsAt', t('结束时间', 'Ends')], ['publishedAt', t('发布日期', 'Published')], ['occurredAt', t('时间', 'Time')]] as const) {
    const raw = data[key];
    if (typeof raw === 'string' && Number.isFinite(Date.parse(raw))) fields.push({ label, value: new Date(raw).toLocaleString(t('zh-CN', 'en-US')) });
  }
  return fields;
}

export function PlatformEntityList({
  definition,
  items,
  detailBaseHref,
  redeemedCourseIds,
  onAction,
  actionBusy,
}: {
  definition: PlatformRouteDefinition;
  items: PlatformEntity[];
  detailBaseHref?: string;
  redeemedCourseIds: ReadonlySet<string>;
  onAction: (action: PlatformActionId, id: string, payload?: Record<string, unknown>) => void;
  actionBusy: string | null;
}) {
  const t = useT();
  const baseActions = definition.kind === 'collection' || definition.kind === 'dashboard'
    ? (definition.actions ?? []).filter((action) => ['favorite', 'wishlist', 'enroll', 'cancel-order', 'delete-course', 'delete-note'].includes(action))
    : [];
  const quickActions: PlatformActionId[] = [
    ...baseActions,
    ...(definition.id === 'admin-qr' ? ['qr-toggle' as const] : []),
    ...(['admin-paths', 'admin-events', 'admin-news', 'admin-products', 'admin-teachers'].includes(definition.id) ? ['admin-delete' as const] : []),
  ];
  const learnerCourses = ['courses', 'account-courses'].includes(definition.id);
  // Course API fields and publication statuses are not learner-facing content.
  const learnerContent = learnerCourses || definition.id === 'course-lesson';
  const orderContent = definition.resource === 'orders' || definition.resource === 'admin-orders';
  if (definition.id === 'admin-applications') return <div className="platform-entity-list platform-application-list">
    {items.map(item => {
      const href = localDetailHref(definition, item);
      const application = item.data?.application as Record<string, unknown> | undefined;
      const specialties = Array.isArray(application?.specialties) ? application.specialties.filter((value): value is string => typeof value === 'string').join(t('、', ', ')) : '';
      const submitted = typeof item.data?.createdAt === 'string' && Number.isFinite(Date.parse(item.data.createdAt)) ? new Date(item.data.createdAt).toLocaleString(t('zh-CN', 'en-US'), { dateStyle: 'medium', timeStyle: 'short' }) : '';
      const pending = item.status === 'pending';
      return <article className="platform-entity platform-application-list-row" key={item.id}>
        <div className="platform-application-list-name"><h2>{item.title}</h2>{typeof item.data?.wcaId === 'string' && item.data.wcaId && <span>WCA ID: {item.data.wcaId}</span>}</div>
        <div className="platform-application-list-info">{specialties && <p>{specialties}</p>}{submitted && <span>{t('申请时间', 'Submitted')} <time dateTime={String(item.data?.createdAt)}>{submitted}</time></span>}</div>
        <span className="platform-status platform-application-status" data-application-state={item.status}>{instructorApplicationStatus(item.status ?? '', t)}</span>
        {href && <AppLink href={href} className="platform-button" prefetch={false} aria-label={pending ? t(`审核${item.title}的申请`, `Review ${item.title}'s application`) : t(`查看${item.title}的申请`, `View ${item.title}'s application`)}>{pending ? t('审核', 'Review') : t('查看', 'View')}<ArrowRight aria-hidden /></AppLink>}
      </article>;
    })}
  </div>;
  const orderStatuses: Record<string, string> = {
    pending_payment: t('待付款', 'Awaiting payment'), paid: t('已付款', 'Paid'),
    partially_fulfilled: t('部分完成', 'Partially fulfilled'), fulfilled: t('已完成', 'Completed'),
    cancelled: t('已取消', 'Cancelled'), expired: t('已过期', 'Expired'), refunded: t('已退款', 'Refunded'),
  };
  const instructorCourses = definition.id === 'instructor-courses';
  const renderActions = (item: PlatformEntity) => quickActions.length && !(definition.id === 'admin-teachers' && item.status === 'unverified') ? (
    <div className="platform-row-actions">
      {quickActions.map((action) => (
        <button key={action} type="button" className="platform-text-button"
          disabled={actionBusy === `${action}:${item.id}`}
          onClick={() => {
            if (action === 'admin-delete' && !window.confirm(t('确定归档这条记录吗？', 'Archive this record?'))) return;
            if (action === 'delete-course' && !window.confirm(t('确定归档这门课程吗？', 'Archive this course?'))) return;
            if (action === 'cancel-order' && !window.confirm(t('确定取消这笔订单吗？', 'Cancel this order?'))) return;
            if (action === 'delete-note' && !window.confirm(t('确定删除这条笔记吗？', 'Delete this note?'))) return;
            const payload = action === 'favorite'
              ? { targetType: favoriteType(definition, item), active: definition.id !== 'account-favorites' }
              : action === 'wishlist' ? { active: definition.id !== 'account-wishlist' }
                : action === 'qr-toggle' ? { disabled: item.data?.status !== 'disabled' } : undefined;
            onAction(action, item.id, payload);
          }}>
          {actionBusy === `${action}:${item.id}` ? t('处理中…', 'Working…') : action === 'favorite' && definition.id === 'account-favorites' ? t('取消收藏', 'Remove favorite')
            : action === 'wishlist' && definition.id === 'account-wishlist' ? t('移出心愿单', 'Remove from wishlist')
            : t(PLATFORM_ACTION_LABELS[action].zh, PLATFORM_ACTION_LABELS[action].en)}
        </button>
      ))}
    </div>
  ) : null;
  return (
    <div className={`platform-entity-list${learnerCourses ? ' platform-course-list' : ''}${instructorCourses ? ' platform-instructor-course-list' : ''}`}>
      {items.map((item) => {
        const href = detailBaseHref ? `${detailBaseHref}/${encodeURIComponent(item.id)}`
          : !instructorCourses && item.href?.startsWith('/') ? item.href : localDetailHref(definition, item);
        const title = orderContent ? String(item.data?.orderNumber ?? item.title) : item.title;
        const amount = Number(item.data?.totalAmountMinor);
        const currency = typeof item.data?.currency === 'string' ? item.data.currency : '';
        const fields = orderContent ? [
          ...(Number.isFinite(amount) && /^[A-Z]{3}$/.test(currency) ? [{ label: t('订单金额', 'Order total'), value: amount === 0 ? t('免费', 'Free') : new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount / 100) }] : []),
          ...(typeof item.data?.createdAt === 'string' ? [{ label: t('下单时间', 'Created'), value: new Date(item.data.createdAt).toLocaleString(t('zh-CN', 'en-US')) }] : []),
        ] : entityDisplayFields(item, t);
        if (href && (definition.id === 'news' || definition.id === 'paths')) {
          const rawDate = String(item.data?.publishedAt ?? item.updatedAt ?? '');
          const date = Date.parse(rawDate);
          return <article key={item.id} className="platform-reading-entry">
            <AppLink href={href} prefetch={false}>
              {definition.id === 'news' && Number.isFinite(date) && <time dateTime={rawDate}>{toLocalIsoDate(new Date(date))}</time>}
              {definition.id === 'paths' && <span className="platform-reading-icon"><BookOpen size={22} aria-hidden /></span>}
              <div><h2>{title}</h2>{item.summary && item.summary !== title && <p>{item.summary}</p>}</div>
              <ArrowRight size={18} aria-hidden />
            </AppLink>
          </article>;
        }
        if (definition.id === 'admin-courses' && href) {
          const lessons = Array.isArray(item.data?.lessons) ? item.data.lessons.map(commerceRecord) : [];
          const publication = item.data?.isPublic === false ? t('已关闭学员访问', 'Learner access paused') : reviewPublicationLabel(item.status, t);
          const pendingLessons = lessons.filter(lesson => lesson.status !== 'archived' && lesson.reviewStatus === 'pending');
          const pendingQuizzes = Number(item.data?.pendingQuizCount) || 0;
          const pendingCourse = item.data?.reviewStatus === 'pending';
          const count = Number(pendingCourse) + pendingLessons.length + pendingQuizzes;
          if (item.status === 'draft' && !count && item.data?.reviewStatus !== 'rejected') return null;
          const scope = [
            pendingCourse ? t('课程资料', 'Course details') : '',
            pendingLessons.length ? t(`${pendingLessons.length} 节课时`, `${pendingLessons.length} ${pendingLessons.length === 1 ? 'lesson' : 'lessons'}`) : '',
            pendingQuizzes ? t(`${pendingQuizzes} 个测验`, `${pendingQuizzes} ${pendingQuizzes === 1 ? 'quiz' : 'quizzes'}`) : '',
          ].filter(Boolean).join(t('、', ', '));
          // Only label submissions that actually have a submitter or timestamp.
          // Quiz-only rows expose a count, not a submission record.
          const submissions = [...(pendingCourse && item.data ? [item.data] : []), ...pendingLessons];
          const latest = submissions.filter(row => platformLocalDateTime(row.reviewSubmittedAt))
            .sort((a, b) => Date.parse(String(b.reviewSubmittedAt)) - Date.parse(String(a.reviewSubmittedAt)))[0];
          const submitter = latest?.reviewSubmittedBy ?? submissions[0]?.reviewSubmittedBy;
          const submitted = platformLocalDateTime(latest?.reviewSubmittedAt).replace('T', ' ');
          return <article className="platform-entity platform-admin-course-list-row" key={item.id}>
            <AppLink className="platform-admin-course-list-link" href={href} prefetch={false}>
              <div>
                <div className="platform-review-list-title"><h2>{title}</h2><span>{publication}</span></div>
                {scope && <p>{scope}</p>}
                {(submitted || typeof submitter === 'string') && <div className="platform-review-submission">
                  {typeof submitter === 'string' && <span>{t('提交人', 'Submitted by')} {submitter}</span>}
                  {submitted && <time dateTime={String(latest?.reviewSubmittedAt)}>{submitted}</time>}
                </div>}
              </div>
              {count > 0 ? <strong className="platform-review-list-count">{t(`${count} 项待审`, `${count} to review`)}</strong>
                : item.data?.reviewStatus === 'rejected' ? <ContentReviewBadge entity={item} /> : null}
              <ArrowRight size={16} aria-hidden />
            </AppLink>
          </article>;
        }
        if (instructorCourses && href) {
          const details = courseCatalogDetails(item);
          const lessonCount = Array.isArray(item.data?.lessons)
            ? item.data.lessons.filter(lesson => lesson && typeof lesson === 'object' && (lesson as Record<string, unknown>).status !== 'archived').length
            : details.lessonCount;
          const courseFields = lessonCount !== undefined && item.data?.lessonCount == null
            ? [{ label: t('课时', 'Lessons'), value: String(lessonCount) }, ...fields] : fields;
          const returnNote = item.data?.reviewStatus === 'rejected' && typeof item.data.reviewNote === 'string'
            ? item.data.reviewNote.trim() : '';
          return <article key={item.id} className="platform-instructor-course-card">
            <AppLink className="platform-instructor-course-card-main" href={href} prefetch={false}>
              <PlatformCourseCover {...details} />
              <div className="platform-instructor-course-card-info">
                <div className="platform-instructor-course-card-title">
                  <h2>{title}</h2>
                  {item.status && <span className="platform-status" data-course-status={item.status}>{platformStatusLabel(item.status, t)}</span>}
                  {item.data?.isPublic === false && <span className="platform-status">{t('不公开', 'Private')}</span>}
                  <ContentReviewBadge entity={item} />
                </div>
                <PlatformCourseLabels details={details} />
                {returnNote ? <p className="platform-course-return-note">{t('退回意见', 'Review feedback')} · {returnNote}</p>
                  : item.summary && item.summary.trim() !== title.trim() && <p className="platform-course-card-summary">{item.summary}</p>}
                {courseFields.length > 0 && <dl>{courseFields.map(field => <div key={field.label}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl>}
                <span className="platform-instructor-course-manage-link">{t('管理课程', 'Manage course')}<ArrowRight aria-hidden /></span>
              </div>
            </AppLink>
            {item.status !== 'archived' && <div className="platform-instructor-course-card-actions">
              <BoolToggle label={t('允许学员访问', 'Allow learner access')} ariaLabel={t(`允许学员访问：${title}`, `Allow learner access: ${title}`)}
                value={item.data?.isPublic !== false} disabled={Boolean(actionBusy)}
                onChange={isPublic => onAction('set-course-visibility', item.id, { isPublic })} />
              <AppLink className="platform-button" href={`${href}/lessons/new`} prefetch={false}>{t('新增课时', 'Add lesson')}<Plus aria-hidden /></AppLink>
            </div>}
          </article>;
        }
        return (
          <article className="platform-entity" key={item.id}>
            <div className="platform-entity-heading">
              <div>
                {item.eyebrow ? <span>{item.eyebrow}</span> : null}
                <h2>{href ? <AppLink href={href} prefetch={false}>{title}</AppLink> : title}</h2>
              </div>
              {learnerCourses && redeemedCourseIds.has(item.id) ? <span className="platform-course-redeemed">{t('已兑换', 'Redeemed')}</span> : null}
              {!learnerContent && item.status ? <span className="platform-status">{orderContent ? orderStatuses[item.status] ?? t('等待确认', 'Awaiting confirmation') : platformStatusLabel(item.status, t)}</span> : null}
            </div>
            {item.summary ? <p>{item.summary}</p> : null}
            {fields?.length ? (
              <dl>
                {fields.map((field) => (
                  <div key={field.label}><dt>{field.label}</dt><dd>{field.value}</dd></div>
                ))}
              </dl>
            ) : null}
            {learnerCourses && href ? <AppLink className="platform-button" href={href} prefetch={false}>{t('查看课程', 'View course')}<ArrowRight aria-hidden /></AppLink> : null}
            {renderActions(item)}
          </article>
        );
      })}
    </div>
  );
}
