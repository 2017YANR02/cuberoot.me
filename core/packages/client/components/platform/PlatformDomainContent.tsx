'use client';

import { competitionFeeText } from '@/lib/competition-fees';
import { eventDisplayName } from '@/lib/wca-events';
import { competitionHref } from '@/lib/competition-links';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Check, Clock3, LockKeyhole, Share2 } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { VisualCube } from '@/components/VisualCube';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { nextQuery, useOwnerKey } from '@/lib/auth-store';
import { persistItem } from '@/lib/safe-storage';
import { courseCatalogDetails, courseLessonAccess, platformLessonTitle } from '@/lib/platform-course-catalog';
import { loadPlatformLessonMedia, platformMediaBrowserUrl, PlatformPermissionError } from '@/lib/platform-gateway';
import { platformDisplayText, type PlatformEntity, type PlatformRouteDefinition } from '@/lib/platform-types';
import { isPlatformCourseClassroom, platformCourseCheckoutHref, platformLessonShareUrl } from '@/lib/platform-routes';
import { PlatformQrLanding } from './PlatformQrLanding';
import { PlatformLessonCoverEditor } from './PlatformLessonCoverEditor';
import { useSignedLessonMedia } from './useSignedLessonMedia';
import { PlatformClassroom } from './PlatformClassroom';
import { PlatformCourseDetail } from './PlatformCourseDetail';
import { PlatformLearningPath, PlatformCertificate } from './PlatformLearningWorkspace';
import { PlatformCommerceContent } from './PlatformCommerceContent';
import { LessonVideoPlayer } from '@/components/video/LessonVideoPlayer';
import { InstructorApplicationDetails } from './PlatformInstructorApplication';

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function string(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return null;
}

function localized(item: Record<string, unknown>, stem: string, english: boolean): string | null {
  return string(item[english ? `${stem}En` : `${stem}Zh`])
    ?? string(item[english ? `${stem}Zh` : `${stem}En`])
    ?? string(item[stem]);
}

function readableJson(value: unknown): string | null {
  if (typeof value === 'string') return value.trim() || null;
  if (!value || typeof value !== 'object') return null;
  const values: string[] = [];
  const visit = (current: unknown) => {
    if (typeof current === 'string' && current.trim()) values.push(current.trim());
    else if (Array.isArray(current)) current.forEach(visit);
    else if (current && typeof current === 'object') Object.values(current as Record<string, unknown>).forEach(visit);
  };
  visit(value);
  return values.length ? values.join('\n\n') : null;
}

function DomainList({ title, items, href, showStatus = true }: {
  title: string;
  items: unknown[];
  href?: (item: Record<string, unknown>) => string | null;
  showStatus?: boolean;
}) {
  const t = useT();
  if (!items.length) return <p className="platform-domain-note">{t('当前没有可展示的内容。', 'There is no content to display yet.')}</p>;
  const english = t('zh', 'en') === 'en';
  const list = (
    <div className="platform-detail-list">
      {items.map((raw, index) => {
        const item = record(raw) ?? {};
        const id = string(item.id) ?? string(item.slug) ?? String(index + 1);
        const label = platformDisplayText(localized(item, 'title', english) ?? string(item.displayName) ?? string(item.name) ?? string(item.label) ?? string(item.code) ?? id);
        const detail = localized(item, 'summary', english) ?? (showStatus ? string(item.status) ?? string(item.sku) : null);
        const target = href?.(item) ?? null;
        return (
          <div key={id}>
            <strong>{target ? <AppLink href={target} prefetch={false}>{label}</AppLink> : label}</strong>
            {detail ? <span>{detail}</span> : null}
          </div>
        );
      })}
    </div>
  );
  return <section className="platform-domain-content"><h2>{title}</h2>{list}</section>;
}

function lessonUnlockHref(courseId: string, enrollmentMode?: string) {
  if (enrollmentMode === 'invite') return '/platform/account/invites';
  if (enrollmentMode === 'purchase') return platformCourseCheckoutHref(courseId);
  const anchor = enrollmentMode === 'free' ? '#platform-course-access' : '';
  return `/platform/courses/${encodeURIComponent(courseId)}${anchor}`;
}

function LessonGate({ status, courseId, enrollmentMode, courseCover }: {
  status: 401 | 403; courseId: string; enrollmentMode?: string; courseCover?: string;
}) {
  const t = useT();
  if (status === 403) {
    const invite = enrollmentMode === 'invite';
    const action = invite ? t('兑换课程', 'Redeem course') : enrollmentMode === 'purchase' ? t('前往购买课程', 'Buy this course')
      : enrollmentMode === 'free' ? t('前往免费报名', 'Enroll for free') : t('查看课程目录', 'View course lessons');
    return <div className="platform-locked-media">
      <div className="platform-locked-media-visual" aria-hidden="true">{courseCover ? <img src={courseCover} alt="" /> : <VisualCube view="iso" size={240} local alt="" />}</div>
      <AppLink className="platform-button platform-button-primary platform-locked-media-action" href={lessonUnlockHref(courseId, enrollmentMode)} prefetch={false}>
        <LockKeyhole size={16} aria-hidden />{action}
      </AppLink>
    </div>;
  }
  const href = `/account${nextQuery(`${window.location.pathname}${window.location.search}`)}`;
  return <div className="platform-domain-note">
    <p>{t('请先登录，再继续观看这个课时。', 'Sign in to continue watching this lesson.')}</p>
    <AppLink className="platform-action-link" href={href} prefetch={false}>
      {t('前往登录', 'Go to sign in')}
    </AppLink>
  </div>;
}

function LessonMedia({ lessonId, title, courseId, enrollmentMode, courseCover, autoContinue, onAutoContinueChange, onNext, onPrevious, autoPlay, startTime, posterOverride, onVideoElement }: {
  lessonId: string;
  title: string;
  courseId: string;
  enrollmentMode?: string;
  courseCover?: string;
  startTime?: number;
  autoContinue?: boolean;
  onAutoContinueChange?: (enabled: boolean) => void;
  onNext?: () => void;
  onPrevious?: () => void;
  autoPlay?: boolean;
  posterOverride?: string;
  onVideoElement?: (element: HTMLVideoElement | null) => void;
}) {
  const t = useT();
  const load = useCallback((signal: AbortSignal) => loadPlatformLessonMedia(lessonId, signal), [lessonId]);
  const { media, error, retry, attachVideo, element, resume, transitionFrame, setTransitionFrame, onError, onLoadedMetadata } =
    useSignedLessonMedia(load, onVideoElement);
  if (error instanceof PlatformPermissionError) return <LessonGate status={error.status} courseId={courseId} enrollmentMode={enrollmentMode} courseCover={courseCover} />;
  if (error) return <div className="platform-domain-note">
    <p>{t('课时媒体暂时无法加载：', 'Lesson media could not be loaded: ')}{error.message}</p>
    <button type="button" className="platform-action-link" onClick={retry}>{t('重新加载播放器', 'Reload player')}</button>
  </div>;
  if (!media) return <p className="platform-domain-note">{t('正在取得课时媒体访问权限。', 'Requesting lesson media access.')}</p>;
  if (media.mimeType.startsWith('video/')) return <LessonVideoPlayer src={platformMediaBrowserUrl(media.accessUrl)} poster={posterOverride ?? (media.posterUrl ? platformMediaBrowserUrl(media.posterUrl) : courseCover)} onError={onError} onLoadedMetadata={onLoadedMetadata}
    lessonId={lessonId} lessonTitle={title} mediaId={media.mediaId} mimeType={media.mimeType} startTime={resume.current ? 0 : startTime}
    transitionFrame={transitionFrame} onFrameReady={() => setTransitionFrame(undefined)}
    autoContinue={autoContinue} onAutoContinueChange={onAutoContinueChange} onNext={onNext} onPrevious={onPrevious} autoPlay={autoPlay && !resume.current} onVideoElement={attachVideo} />;
  if (media.mimeType.startsWith('audio/')) return <audio ref={audio => { element.current = audio; }} className="platform-lesson-media" controls preload="metadata" src={media.accessUrl} onError={onError} onLoadedMetadata={onLoadedMetadata} />;
  return <a className="platform-action-link" href={media.accessUrl} target="_blank" rel="noreferrer">{t('打开课时媒体', 'Open lesson media')}</a>;
}

function OrderItems({ items, status, learner }: { items: unknown[]; status?: string; learner: boolean }) {
  const t = useT();
  const english = t('zh', 'en') === 'en';
  if (!items.length) return <p className="platform-domain-note">{t('订单没有项目。', 'This order has no items.')}</p>;
  const registrationGroups = new Map<string, (string | null)[]>();
  for (const raw of items) {
    const item = record(raw);
    const snapshot = record(item?.snapshot);
    const competitionId = record(snapshot?.competition) && string(snapshot?.eventId);
    if (!competitionId) continue;
    const group = registrationGroups.get(competitionId) ?? [];
    group.push(string(item?.registrationStatus));
    registrationGroups.set(competitionId, group);
  }
  function registrationMessage(states: (string | null)[]) {
    const remaining = states.filter(state => state !== 'cancelled');
    if (status === 'refunded' || states.every(state => state === 'refunded')) return t('报名费已退还。', 'Your registration fees were refunded.');
    if (!remaining.length || status === 'cancelled') return t('本单报名已取消。', 'Registration for this order was cancelled.');
    if (status === 'pending_payment') return t('请在订单到期前付款以确认报名。', 'Pay before the order expires to confirm registration.');
    if (status === 'paid') return t('已付款，正在确认报名。', 'Payment received. Registration is being confirmed.');
    if (status === 'fulfilled' && remaining.every(state => state === 'confirmed' || state === 'attended')) {
      return remaining.length < states.length ? t('其余项目报名已确认。', 'Your remaining entries are confirmed.')
        : t('报名已确认，请前往比赛查看场次和检录。', 'Your entry is confirmed. Open the competition for your session and check-in.');
    }
    return t('报名状态请在比赛页面查看。', 'Check your entry status on the competition page.');
  }
  return (
    <section className="platform-domain-content">
      <h2>{registrationGroups.size ? t('报名明细', 'Registration details') : t('订单项目与履约', 'Order items and fulfillment')}</h2>
      <div className="platform-detail-list">
        {items.map((raw, index) => {
          const item = record(raw) ?? {};
          const snapshot = record(item.snapshot) ?? {};
          const paid = learner && (status === 'paid' || status === 'fulfilled');
          const courseId = item.sellableType === 'course' ? string(item.courseId) ?? string(snapshot.id) : null;
          const lessonId = string(item.learningLessonId);
          const learningHref = paid && courseId ? `/platform/courses/${encodeURIComponent(courseId)}${lessonId ? `/learn/${encodeURIComponent(lessonId)}` : ''}`
            : paid && (item.sellableType === 'platform_membership' || item.sellableType === 'course_membership') ? '/platform/account/courses' : null;
          const division = record(snapshot.competition);
          const competitionId = division && string(snapshot.eventId);
          const eventLabel = division && typeof division.project === 'string'
            ? <strong className="platform-inline-facts">
                {eventDisplayName(division.project, !english)}
                <span>{division.device === 'smart' ? t('智能魔方', 'Smart cube') : t('普通魔方', 'Standard cube')}</span>
              </strong>
            : null;
          const fulfillment = record(item.fulfillment) ?? {};
          const events = Array.isArray(fulfillment.events) ? fulfillment.events : [];
          const label = localized(snapshot, 'title', english) ?? localized(snapshot, 'name', english) ?? string(snapshot.sku) ?? string(item.sellableType) ?? t('订单项目', 'Order item');
          const quantity = Number(item.quantity ?? 0);
          const shipped = Number(fulfillment.shippedQuantity ?? 0);
          const delivered = Number(fulfillment.deliveredQuantity ?? 0);
          const returned = Number(fulfillment.returnedQuantity ?? 0);
          return (
            <div key={string(item.id) ?? String(index)}>
              {eventLabel ?? <strong>{platformDisplayText(label)}</strong>}
              {division && typeof division.projectFeeMinor === 'number' && <span>
                {Number(division.baseFeeMinor) > 0 && <>{t('基础报名费', 'Base fee')} {competitionFeeText(Number(division.baseFeeMinor))} + </>}
                {t('分项费', 'Event fee')} {competitionFeeText(division.projectFeeMinor)}
              </span>}
              {competitionId ? item.registrationStatus === 'cancelled' && <span>{t('该组已取消。', 'This entry was cancelled.')}</span>
                : <span>{item.fulfillmentType === 'shipment'
                ? t(`共 ${quantity}，已发 ${shipped}，已送达 ${delivered}，已退回 ${returned}`, `${quantity} total, ${shipped} shipped, ${delivered} delivered, ${returned} returned`)
                : status === 'fulfilled' ? t(`数量 ${quantity}，已发放`, `Quantity ${quantity}, fulfilled`)
                  : t(`数量 ${quantity}`, `Quantity ${quantity}`)}</span>}
              {learningHref && <AppLink className="platform-button platform-button-primary" href={learningHref} prefetch={false}>
                {courseId ? t('开始学习', 'Start learning') : t('查看我的课程', 'View my courses')}
              </AppLink>}
              {events.map((eventRaw, eventIndex) => {
                const event = record(eventRaw) ?? {};
                const type = string(event.type) ?? t('履约', 'Fulfillment');
                const reference = string(event.externalReference);
                const details = [string(event.carrier), string(event.trackingNumber), string(event.note)].filter((value): value is string => Boolean(value));
                return <span key={string(event.id) ?? String(eventIndex)}>{type} {Number(event.quantity ?? 0)}{reference ? ` #${reference}` : ''}{details.length ? ` — ${details.join(' / ')}` : ''}</span>;
              })}
            </div>
          );
        })}
        {[...registrationGroups].map(([competitionId, states]) => <div key={competitionId}>
          <span role="status">{registrationMessage(states)}</span>
          <AppLink href={competitionHref(competitionId)} prefetch={false}>{t('查看比赛与报名', 'View competition and entry')}</AppLink>
        </div>)}
      </div>
    </section>
  );
}

function ClassroomLessonStage({ title, noteAction, courseId, lessonId, enrollmentMode, hasMedia, canEditCover, startTime, autoContinue, onAutoContinueChange, autoPlay, onPrevious, onNext, onVideoElement, denied, courseCover, lockedNext }: {
  title: string;
  noteAction?: ReactNode;
  courseId: string;
  lessonId: string;
  enrollmentMode?: string;
  hasMedia: boolean;
  denied?: 401 | 403;
  lockedNext?: boolean;
  courseCover?: string;
  canEditCover: boolean;
  startTime?: number;
  autoContinue?: boolean;
  onAutoContinueChange?: (enabled: boolean) => void;
  autoPlay?: boolean;
  onPrevious?: () => void;
  onNext?: () => void;
  onVideoElement?: (video: HTMLVideoElement | null) => void;
}) {
  const t = useT();
  const [posterOverride, setPosterOverride] = useState<string>();
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);
  const attachVideo = useCallback((element: HTMLVideoElement | null) => { setVideoElement(element); onVideoElement?.(element); }, [onVideoElement]);
  const { copiedKey, copy, feedback } = useCopy({ scope: lessonId });
  const share = (withTime: boolean) => {
    const position = withTime ? videoElement?.currentTime : undefined;
    void copy(platformLessonShareUrl(window.location.href, lessonId, position), withTime ? 'time' : 'lesson');
  };
  return <section className="platform-classroom-stage" aria-label={title}>
    {denied ? <div className="platform-classroom-player">
      {denied === 403 && <p className="sr-only">{t('这个课时需要解锁。', 'This lesson requires access.')}</p>}
      <LessonGate status={denied} courseId={courseId} enrollmentMode={enrollmentMode} courseCover={courseCover} />
    </div> : hasMedia ? <div className="platform-classroom-player"><LessonMedia
      lessonId={lessonId}
      title={title}
      courseId={courseId}
      enrollmentMode={enrollmentMode}
      courseCover={courseCover}
      startTime={startTime}
      autoContinue={autoContinue}
      onAutoContinueChange={onAutoContinueChange}
      autoPlay={autoPlay}
      onPrevious={onPrevious}
      onNext={onNext}
      posterOverride={posterOverride}
      onVideoElement={attachVideo}
    /></div> : null}
    <div className="platform-classroom-stage-heading">
      <h2 aria-live="polite">{title}</h2>
      {!denied && <div className="platform-classroom-share" role="group" aria-label={t('课时操作', 'Lesson actions')}>
        {noteAction}
        <button type="button" className="platform-text-button" aria-label={t('分享课时', 'Share lesson')} onClick={() => share(false)}>
          {copiedKey === 'lesson' ? <Check size={16} aria-hidden /> : <Share2 size={16} aria-hidden />}
          {t('分享课时', 'Share')}
        </button>
        {hasMedia && <button type="button" className="platform-text-button" aria-label={t('分享当前时间', 'Share from current time')} disabled={!videoElement} onClick={() => share(true)}>
          {copiedKey === 'time' ? <Check size={16} aria-hidden /> : <Clock3 size={16} aria-hidden />}
          {t('分享当前时间', 'Share time')}
        </button>}
      </div>}
      {feedback && <p role="status" className={feedback.copied ? 'sr-only' : 'platform-classroom-share-feedback'}>
        {feedback.copied ? t('已复制课时链接', 'Lesson link copied') : t('复制失败，请检查剪贴板权限后重试。', 'Copy failed. Check clipboard permissions and try again.')}
      </p>}
      {canEditCover && hasMedia && !denied ? <PlatformLessonCoverEditor
        scope="classroom"
        courseId={courseId}
        lessonId={lessonId}
        currentVideo
        videoElement={videoElement}
        onCoverUpdated={(posterUrl) => { if (posterUrl) setPosterOverride(posterUrl); }}
      /> : null}
    </div>
    {!denied && lockedNext && <AppLink className="platform-text-button platform-classroom-unlock-next" href={lessonUnlockHref(courseId, enrollmentMode)} prefetch={false}>
      {t('解锁下一节', 'Unlock the next lesson')}
    </AppLink>}
  </section>;
}

export function PlatformDomainContent({ definition, entity, params, previewRedirect, selectedLessonId, onSelectLesson, lessonStartTime, courseActions, courseBack, courseReview }: {
  definition: PlatformRouteDefinition;
  entity?: PlatformEntity;
  params: Record<string, string>;
  previewRedirect?: boolean;
  selectedLessonId?: string | null;
  lessonStartTime?: number;
  onSelectLesson?: (id: string) => void;
  courseActions?: ReactNode;
  courseBack?: ReactNode;
  courseReview?: ReactNode;
}) {
  const t = useT();
  const ownerKey = useOwnerKey();
  const [autoContinue, setAutoContinue] = useState(false);
  useEffect(() => {
    try { setAutoContinue(localStorage.getItem('platform.lesson.autoplay') === 'true'); } catch {}
  }, []);
  const updateAutoContinue = (enabled: boolean) => {
    setAutoContinue(enabled);
    persistItem('platform.lesson.autoplay', String(enabled));
  };
  const [autoPlayLessonId, setAutoPlayLessonId] = useState<string | null>(null);
  const [localLessonId, setLocalLessonId] = useState<string | null>(null);
  if (['product-detail', 'event-detail', 'news-detail', 'admin', 'admin-event-analytics'].includes(definition.id)) return <PlatformCommerceContent definition={definition} entity={entity} />;
  if (!entity || (!entity.data && definition.id !== 'course-detail')) return null;
  const data = entity.data ?? {};
  const english = t('zh', 'en') === 'en';
  const canEditCover = Boolean(ownerKey && data.lessonCoverEditorKey === ownerKey);

  if (definition.id === 'admin-application') {
    return <InstructorApplicationDetails entity={entity} admin />;
  }

  const directLesson = definition.id === 'course-lesson';
  if (definition.id === 'course-detail' || (isPlatformCourseClassroom(definition.id) && (!directLesson || Array.isArray(data.lessons)))) {
    const lessons = Array.isArray(data.lessons) ? data.lessons.map(record).filter(lesson => lesson !== null) : [];
    if (definition.id === 'course-detail') return <PlatformCourseDetail course={entity} lessons={lessons} definition={definition} actions={courseActions} back={courseBack} review={courseReview} />;

    const { canWatch, entries } = courseLessonAccess(data);
    const progress = new Map(entries.map(item => [item.id, item.status]));
    const directory = lessons.flatMap(lesson => {
      const id = string(lesson.id) ?? string(lesson.slug);
      if (!id) return [];
      const title = platformLessonTitle(lesson, t);
      return [{
        id, slug: string(lesson.slug) ?? undefined, title,
        titleZh: string(lesson.titleZh) ?? title, titleEn: string(lesson.titleEn) ?? title,
        locked: !canWatch(id, lesson.accessScope),
        status: string(progress.get(id)) ?? undefined, durationSeconds: Number(lesson.durationSeconds) || undefined,
        hasVideo: typeof lesson.hasVideo === 'boolean' ? lesson.hasVideo : lesson.mediaId !== null,
        posterUrl: typeof lesson.posterUrl === 'string' ? lesson.posterUrl : undefined,
      }];
    });
    const requested = selectedLessonId ?? localLessonId ?? (directLesson ? params.lessonId : undefined);
    const active = (requested ? directory.find(item => item.id === requested || item.slug === requested) : undefined)
      ?? (directLesson && requested ? undefined : directory.find(item => !item.locked) ?? directory[0]);
    if (!active) return <div className="platform-domain-stack">
      <p role="status" className="platform-domain-note">{directory.length
        ? t('这节课已不可用，请从课程目录选择其他课时。', 'This lesson is no longer available. Choose another lesson from the course directory.')
        : t('暂无课时。', 'No lessons yet.')}</p>
      <AppLink className="platform-button" href={`/platform/courses/${encodeURIComponent(entity.id)}`} prefetch={false}>
        {t('查看课程目录', 'View course lessons')}
      </AppLink>
    </div>;
    const chooseLesson = onSelectLesson ?? setLocalLessonId;
    const select = (id: string, play = false) => { setAutoPlayLessonId(play ? id : null); chooseLesson(id); };
    const { coverUrl, fallbackCoverUrl } = courseCatalogDetails(entity);
    const courseCover = active.posterUrl ? platformMediaBrowserUrl(active.posterUrl) : coverUrl ?? fallbackCoverUrl;
    return <PlatformClassroom key={entity.id} courseId={entity.id} lessonId={active.id} title={active.title}
      lessons={directory} locked={active.locked} startTime={lessonStartTime} onSelectLesson={select}
      renderMedia={mediaProps => <ClassroomLessonStage {...mediaProps} courseId={entity.id}
        lockedNext={data.isPublic !== false && mediaProps.lockedNext}
        enrollmentMode={data.isPublic === false ? undefined : string(data.enrollmentMode) ?? undefined} courseCover={courseCover}
        canEditCover={canEditCover} autoContinue={autoContinue} onAutoContinueChange={updateAutoContinue}
        autoPlay={autoPlayLessonId === active.id} />} />;
  }

  if (directLesson) {
    return <PlatformClassroom key={entity.id} courseId={params.id} lessonId={entity.id} title={entity.title} startTime={lessonStartTime}
      renderMedia={mediaProps => <ClassroomLessonStage {...mediaProps} courseId={params.id} canEditCover={canEditCover} />} />;
  }
  if (definition.id === 'path-detail') return <PlatformLearningPath entity={entity} />;

  if (definition.id === 'event-detail') {
    return <DomainList title={t('活动票种', 'Ticket types')} items={Array.isArray(data.tickets) ? data.tickets : []} />;
  }

  if (definition.id === 'product-detail') {
    return <DomainList title={t('商品规格', 'Product variants')} items={Array.isArray(data.variants) ? data.variants : []} />;
  }

  if (definition.id === 'news-detail') {
    const body = readableJson(data[english ? 'bodyEn' : 'bodyZh']) ?? readableJson(data[english ? 'bodyZh' : 'bodyEn']);
    return body ? <section className="platform-domain-content platform-prose"><h2>{t('资讯正文', 'Article')}</h2>{body.split('\n\n').map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>)}</section> : null;
  }

  if (definition.id === 'order-detail' || definition.id === 'admin-order') {
    const lines = Array.isArray(data.items) ? data.items : Array.isArray(data.lines) ? data.lines : [];
    const payments = Array.isArray(data.paymentAttempts) ? data.paymentAttempts : [];
    const refunds = Array.isArray(data.refunds) ? data.refunds : [];
    return (
      <div className="platform-domain-stack">
        <OrderItems items={lines} status={string(data.status) ?? undefined} learner={definition.id === 'order-detail'} />
        {payments.length ? <DomainList title={t('支付记录', 'Payment attempts')} items={payments} /> : null}
        {refunds.length ? <DomainList title={t('退款记录', 'Refunds')} items={refunds} /> : null}
      </div>
    );
  }

  if (definition.id === 'certificate') return <PlatformCertificate entity={entity} code={params.code} />;

  if (definition.id === 'qr') {
    return <PlatformQrLanding entity={entity} previewRedirect={previewRedirect} />;
  }

  void params;
  return null;
}
