'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Check, Clock3, LockKeyhole, Share2 } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { VisualCube } from '@/components/VisualCube';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { nextQuery, useOwnerKey } from '@/lib/auth-store';
import { persistItem } from '@/lib/safe-storage';
import { courseCatalogDetails, courseLessonAccess, platformLessonTitle } from '@/lib/platform-course-catalog';
import { loadPlatformLessonMedia, platformMediaBrowserUrl, PlatformPermissionError } from '@/lib/platform-gateway';
import { type PlatformEntity } from '@/lib/platform-types';
import { platformCourseCheckoutHref, platformLessonShareUrl } from '@/lib/platform-routes';
import { PlatformLessonCoverEditor } from './PlatformLessonCoverEditor';
import { userErrorMessage } from '@/lib/user-error';
import { useSignedLessonMedia } from './useSignedLessonMedia';
import { PlatformClassroom } from './PlatformClassroom';
import { LessonVideoPlayer } from '@/components/video/LessonVideoPlayer';

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function string(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return null;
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
    <p>{userErrorMessage(error, { zh: '课时媒体暂时无法加载，请稍后重试。', en: 'Lesson media could not be loaded. Please try again.' })}</p>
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

export function PlatformClassroomContent({ directLesson, entity, params, selectedLessonId, onSelectLesson, lessonStartTime }: {
  directLesson: boolean;
  entity?: PlatformEntity;
  params: Record<string, string>;
  selectedLessonId?: string | null;
  lessonStartTime?: number;
  onSelectLesson?: (id: string) => void;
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
  const data = entity?.data;
  const directory = useMemo(() => {
    if (!data || !Array.isArray(data.lessons)) return [];
    const lessons = data.lessons.map(record).filter(lesson => lesson !== null);
    const { canWatch, entries } = courseLessonAccess(data);
    const progress = new Map(entries.map(item => [item.id, item.status]));
    return lessons.flatMap(lesson => {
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
  }, [data, t]);
  const details = useMemo(() => entity && courseCatalogDetails(entity), [entity]);
  if (!entity || !data) return null;
  const canEditCover = Boolean(ownerKey && data.lessonCoverEditorKey === ownerKey);
  if (!directLesson || Array.isArray(data.lessons)) {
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
    const courseCover = active.posterUrl ? platformMediaBrowserUrl(active.posterUrl) : details?.coverUrl ?? details?.fallbackCoverUrl;
    return <PlatformClassroom key={entity.id} courseId={entity.id} lessonId={active.id} title={active.title}
      lessons={directory} locked={active.locked} startTime={lessonStartTime} onSelectLesson={select}
      renderMedia={mediaProps => <ClassroomLessonStage {...mediaProps} courseId={entity.id}
        lockedNext={data.isPublic !== false && mediaProps.lockedNext}
        enrollmentMode={data.isPublic === false ? undefined : string(data.enrollmentMode) ?? undefined} courseCover={courseCover}
        canEditCover={canEditCover} autoContinue={autoContinue} onAutoContinueChange={updateAutoContinue}
        autoPlay={autoPlayLessonId === active.id} />} />;
  }

  return <PlatformClassroom key={entity.id} courseId={params.id} lessonId={entity.id} title={entity.title} startTime={lessonStartTime}
      renderMedia={mediaProps => <ClassroomLessonStage {...mediaProps} courseId={params.id} canEditCover={canEditCover} />} />;
}
