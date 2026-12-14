'use client';

import { LessonVideoPlayer } from '@/components/video/LessonVideoPlayer';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle from '@/components/MoreToggle';
import AppLink from '@/components/AppLink';

import { useCallback, useEffect, useEffectEvent, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Check, Upload, Film, Plus, ArrowRight, RefreshCw } from '@app-foundation/icons/lucide';
import { normalizePlatformLessonVideoChapters } from '@cuberoot/shared/platform';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { useAuthUser } from '@/lib/auth-store';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { formatBytes } from '@/lib/format-bytes';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useSignedLessonMedia } from './useSignedLessonMedia';
import { loadLessonUploadPreview, platformMediaBrowserUrl, uploadPlatformLessonCover } from '@/lib/platform-gateway';
import type { PlatformEntity } from '@/lib/platform-types';
import dynamic from 'next/dynamic';
import { PlatformLessonCoverEditor } from './PlatformLessonCoverEditor';
import { PlatformLessonChapterEditor, type LessonVideoChapterDraft } from './PlatformLessonChapterEditor';
import { persistItem } from '@/lib/safe-storage';
import { cancelDriveUpload, courseLessonUploadTransport, createDriveUpload, uploadDriveChunk } from '@/lib/drive-api';
import type { CommonProps } from './PlatformActionTypes';
import { LESSON_ACCESS_OPTIONS } from './PlatformFormDefinitions';
import { PlatformLessonTimerTaskEditor } from './PlatformLessonTimerTaskEditor';
import { lessonTimerTaskValues, sameLessonTimerTasks, type LessonTimerTaskDraft } from './PlatformFormValues';

const PlatformLessonBodyEditor = dynamic(() => import('./PlatformLessonBodyEditor').then(module => module.PlatformLessonBodyEditor),
  { ssr: false });

const MAX_BYTES = 1024 ** 3;
const VIDEO_TYPES: Record<string, string> = { mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };
type VideoDraft = { name: string; size: number; lastModified: number; mime: string; storedName: string; offset: number; uploadId?: string; nodeId?: string };
type LessonAccess = (typeof LESSON_ACCESS_OPTIONS)[number]['value'];
type Draft = { slug: string; courseId?: string; titleZh: string; titleEn: string; bodyZh: string; bodyEn: string; mode: 'video' | 'text'; lessonId?: string; accessScope?: LessonAccess; timerTasks: LessonTimerTaskDraft[]; savedTimerTasks?: LessonTimerTaskDraft[]; video?: VideoDraft; durationSeconds?: number; videoChapters?: LessonVideoChapterDraft[]; pendingCoverName?: string; coverSaved?: boolean };

function newLessonDraft(mode: Draft['mode'] = 'video'): Draft {
  return { slug: `lesson-${crypto.randomUUID()}`, titleZh: '', titleEn: '', bodyZh: '', bodyEn: '', mode, timerTasks: [] };
}

function videoTitle(name: string) {
  return (name.replace(/\.[^.]+$/, '').trim() || name).slice(0, 240);
}

function readDraft(key: string): Draft {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null') as (Draft & {
      lessonType?: string; trial?: boolean; timerTask?: LessonTimerTaskDraft | null; savedTimerTask?: LessonTimerTaskDraft | null;
    }) | null;
    if (value?.slug && typeof value.titleZh === 'string' && typeof value.titleEn === 'string') {
      const { lessonType, trial, timerTask, savedTimerTask, ...draft } = value;
      return {
        ...draft,
        accessScope: draft.accessScope ?? ((trial ?? lessonType === 'introduction') ? 'public' : 'entitled'),
        timerTasks: draft.timerTasks ?? (timerTask ? [timerTask] : []),
        savedTimerTasks: draft.savedTimerTasks ?? (savedTimerTask ? [savedTimerTask] : []),
      };
    }
  } catch { /* Storage may be unavailable. */ }
  return newLessonDraft();
}

function sameFile(video: VideoDraft | undefined, file: File) {
  return video?.name === file.name && video.size === file.size && video.lastModified === file.lastModified;
}

function UploadedVideoPreview({ courseId, nodeId, title, onDuration, onVideoElement }: {
  courseId: string; nodeId: string; title: string; onDuration: (duration: number) => void;
  onVideoElement?: (video: HTMLVideoElement | null) => void;
}) {
  const t = useT();
  const load = useCallback((signal: AbortSignal) => loadLessonUploadPreview(courseId, nodeId, signal), [courseId, nodeId]);
  const { media, error, retry, attachVideo, transitionFrame, setTransitionFrame, onError, onLoadedMetadata } =
    useSignedLessonMedia(load, onVideoElement);
  if (error || !media) return <div className="platform-lesson-upload-placeholder" role="status">
    {error ? <div>
      <p>{t('视频预览加载失败，已保留草稿。', 'Could not load the preview. Your draft is saved.')}</p>
      <button type="button" className="platform-text-button" onClick={retry}>{t('重新加载预览', 'Reload preview')}</button>
    </div> : <LoadingIndicator>{t('正在恢复视频预览…', 'Restoring video preview…')}</LoadingIndicator>}
  </div>;
  return <LessonVideoPlayer src={platformMediaBrowserUrl(media.accessUrl)} mimeType={media.mimeType}
    lessonTitle={title} onVideoElement={attachVideo} onError={onError} transitionFrame={transitionFrame}
    onFrameReady={() => setTransitionFrame(undefined)} onLoadedMetadata={event => {
      onLoadedMetadata(event);
      const duration = event.currentTarget.duration;
      if (Number.isFinite(duration) && duration > 0 && duration <= 86400) onDuration(Math.round(duration));
    }} />;
}

export function PlatformLessonVideoUpload({ courseId, video, initialFile, disabled, onFileChange, onVideoChange, onDuration, onVideoElement }: {
  courseId?: string;
  video?: VideoDraft;
  initialFile?: File;
  onFileChange?: (file: File) => void;
  disabled?: boolean;
  onVideoChange: (video: VideoDraft, sameFile: boolean) => void;
  onDuration: (duration: number) => void;
  onVideoElement?: (video: HTMLVideoElement | null) => void;
}) {
  const t = useT();
  const latest = useRef(video);
  latest.current = video;
  const [file, setFile] = useState(initialFile);
  const initialSelection = useRef(initialFile);
  const [preview, setPreview] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(video?.offset ?? 0);
  const [error, setError] = useState('');
  const [uploadFailed, setUploadFailed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const expectingOriginal = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; controller.current?.abort(); };
  }, []);
  useEffect(() => {
    if (!file || typeof URL.createObjectURL !== 'function') { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function upload(selected: File, selectedVideo: VideoDraft) {
    if (!courseId) return;
    const transport = courseLessonUploadTransport(courseId);
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setUploading(true);
    setError('');
    setUploadFailed(false);
    let video = selectedVideo;
    const active = () => alive.current && controller.current === current && !current.signal.aborted;
    try {
      const session = await createDriveUpload(new File([selected], video.storedName, { type: video.mime, lastModified: video.lastModified }), null, current.signal, transport);
      if (!active()) return;
      video = { ...video, uploadId: session.id, offset: session.receivedBytes };
      if (session.receivedBytes === selected.size) video.nodeId = session.nodeId;
      onVideoChange(video, true);
      setProgress(video.offset);
      while (video.offset < selected.size) {
        const start = video.offset;
        const result = await uploadDriveChunk(session.id, start, selected.slice(start, start + session.chunkBytes), current.signal, bytes => {
          if (active()) setProgress(start + bytes);
        }, transport);
        if (!active()) return;
        if (result.offset <= start || result.offset > selected.size || (result.complete && !result.nodeId)) throw new Error(t('上传进度异常，请重试。', 'Invalid upload progress. Please retry.'));
        video = { ...video, offset: result.offset, nodeId: result.complete ? result.nodeId : undefined };
        onVideoChange(video, true);
        setProgress(video.offset);
      }
      if (!video.nodeId) throw new Error(t('未收到文件确认，请重试。', 'File confirmation was not received. Please retry.'));
    } catch {
      if (active()) {
        setUploadFailed(true);
        setError(t('重试会从已确认的进度继续。', 'Retry to resume from the last confirmed progress.'));
        setProgress(video.offset);
      }
    } finally {
      if (alive.current && controller.current === current) { controller.current = null; setUploading(false); }
    }
  }

  const startInitialUpload = useEffectEvent(() => {
    const selected = initialSelection.current;
    if (courseId && selected && video && !video.nodeId) void upload(selected, video);
  });
  useEffect(() => {
    let current = true;
    // Skip the throwaway mount in React Strict Mode before starting a request.
    queueMicrotask(() => { if (current) startInitialUpload(); });
    return () => { current = false; };
  }, [courseId]);

  function pause() {
    controller.current?.abort();
    controller.current = null;
    setUploading(false);
    setProgress(latest.current?.offset ?? 0);
  }

  function choose(selected?: File) {
    const mustMatch = expectingOriginal.current;
    expectingOriginal.current = false;
    if (!selected || disabled || uploading) return;
    const old = latest.current;
    const matches = sameFile(old, selected);
    if (mustMatch && !matches) {
      setError(t('请选择同一个视频文件以继续上传。', 'Select the same video file to resume the upload.'));
      return;
    }
    const mime = VIDEO_TYPES[selected.name.split('.').pop()?.toLowerCase() ?? ''];
    if (!mime || selected.size < 1 || selected.size > MAX_BYTES) { setError(t('请选择不超过 1 GB 的 MP4、WebM 或 MOV 视频。', 'Choose an MP4, WebM or MOV video up to 1 GB.')); return; }
    if (!matches) {
      pause();
      if (courseId && old?.uploadId && !old.nodeId) void cancelDriveUpload(old.uploadId, courseLessonUploadTransport(courseId)).catch(() => {});
    }
    // Explicitly replacing an already completed upload must not reuse a
    // missing Drive node. A matching partial upload can still resume.
    const video = matches && old && !old.nodeId ? old : { name: selected.name, size: selected.size, lastModified: selected.lastModified, mime, storedName: `${crypto.randomUUID()}-${selected.name.replace(/[\\/]/g, '_').slice(-120)}`, offset: 0 };
    setFile(selected);
    onFileChange?.(selected);
    setError('');
    setUploadFailed(false);
    setProgress(video.offset);
    onVideoChange(video, matches);
    if (courseId && !video.nodeId) void upload(selected, video);
  }

  function openPicker(resume = false) {
    expectingOriginal.current = resume;
    picker.current?.click();
  }

  const percent = video ? Math.min(100, Math.floor(progress * 100 / video.size)) : 0;
  return <section className="platform-lesson-upload">
      <input ref={picker} type="file" accept=".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime" hidden disabled={disabled} onChange={event => { choose(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }} />
      {!video ? <div className="platform-lesson-dropzone" data-site-surface="panel" data-dragging={dragging}
        onDragOver={event => {
          if (!event.dataTransfer.types.includes('Files')) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
          if (!disabled) setDragging(true);
        }}
        onDragLeave={event => {
          if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setDragging(false);
        }}
        onDrop={event => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files[0]); }}>
        <span className="platform-lesson-upload-icon"><Upload size={22} aria-hidden /></span>
        <div className="platform-lesson-dropzone-copy">
          <strong>{t('上传课时视频', 'Upload a lesson video')}</strong>
          <span className="platform-lesson-drag-hint">{t('也可以将视频拖到这里', 'Or drop your video here')}</span>
          <small>{t('MP4、WebM 或 MOV，最大 1 GB', 'MP4, WebM or MOV up to 1 GB')}</small>
        </div>
        <button type="button" className="platform-button platform-button-primary platform-lesson-file-picker" disabled={disabled} onClick={() => openPicker()}>{t('选择视频', 'Select video')}</button>
      </div> : <div className="platform-lesson-upload-selected">
        {preview ? <LessonVideoPlayer key={preview} src={preview} lessonTitle={video.name} mimeType={video.mime}
          onVideoElement={onVideoElement} onLoadedMetadata={event => {
            const duration = event.currentTarget.duration;
            if (Number.isFinite(duration) && duration <= 86400) onDuration(Math.round(duration));
          }} /> : !file && courseId && video.nodeId
          ? <UploadedVideoPreview key={video.nodeId} courseId={courseId} nodeId={video.nodeId}
              title={video.name} onDuration={onDuration} onVideoElement={onVideoElement} />
          : <div className="platform-lesson-upload-placeholder"><Film aria-hidden /></div>}
        <div className="platform-lesson-upload-detail">
          <strong>{video.name}</strong>
          <div className="platform-lesson-upload-meta">
            <small className="platform-lesson-upload-state" role="status" data-complete={Boolean(video.nodeId)}>{video.nodeId && <Check size={14} aria-hidden />}{video.nodeId ? t('上传完成', 'Upload complete') : uploading ? t('正在上传视频', 'Uploading video')
            : !file ? t('请重新选择原视频', 'Select the original video again')
              : !courseId ? t('选择课程后开始上传', 'Upload starts when you choose a course')
                : uploadFailed ? t('上传中断', 'Upload interrupted') : t('上传已暂停', 'Upload paused')}</small>
            <small className="platform-upload-size">{formatBytes(video.size)}</small>
          </div>
          {courseId && !video.nodeId && <div className="platform-lesson-upload-progress"><progress max={100} value={percent} aria-label={t('视频上传进度', 'Video upload progress')} /><span aria-hidden>{percent}%</span></div>}
          {uploading && <small className="platform-upload-size">{t('离开页面会暂停上传。', 'Leaving this page pauses the upload.')}</small>}
          <div className="platform-lesson-upload-actions">
            {uploading ? <button className="platform-button" type="button" onClick={pause}>{t('暂停', 'Pause')}</button> : !video.nodeId && (courseId || !file) && (
              <button className="platform-button platform-button-primary" type="button" disabled={disabled} onClick={() => file && sameFile(video, file) ? void upload(file, video) : openPicker(true)}>
                {!file ? t('重新选择原视频', 'Reselect original video') : uploadFailed ? t('重试上传', 'Retry upload') : t('继续上传', 'Resume upload')}
              </button>)}
            {!uploading && <button type="button" className="platform-text-button" disabled={disabled} onClick={() => openPicker()}>
              <RefreshCw size={14} aria-hidden />{t('更换视频', 'Replace video')}
            </button>}
          </div>
        </div>
      </div>}
      {error && <p className="platform-form-error" role="alert">{error}</p>}
    </section>;
}

type RenderCoursePicker = (selected: string | undefined, onSelect: (id: string) => void, disabled: boolean, onCourseLoaded: (course: PlatformEntity | undefined) => void) => ReactNode;
type LessonCreatorProps = CommonProps & { draftKey: string; nextOrdinal: number; courseId?: string; renderCoursePicker?: RenderCoursePicker };

function LessonCreator({ courseId: fixedCourseId, draftKey, nextOrdinal, entity, busy, runAction, renderCoursePicker }: LessonCreatorProps) {
  const t = useT();
  const lang = useLang();
  const router = useEntryRouter();
  const localTitleKey = lang === 'zh' ? 'titleZh' : 'titleEn';
  const otherTitleKey = lang === 'zh' ? 'titleEn' : 'titleZh';
  const contentKey = lang === 'zh' ? 'bodyZh' : 'bodyEn';
  const otherContentKey = lang === 'zh' ? 'bodyEn' : 'bodyZh';
  const publishVideo = Boolean(renderCoursePicker);
  const [draft, setDraft] = useState(() => {
    const restored = readDraft(draftKey);
    if (restored.mode === 'video' && restored.video && !restored.titleZh.trim() && !restored.titleEn.trim()) {
      restored[localTitleKey] = videoTitle(restored.video.name);
    }
    return restored;
  });
  const [primaryTitleKey, setPrimaryTitleKey] = useState<'titleZh' | 'titleEn'>(() =>
    !draft[localTitleKey].trim() && draft[otherTitleKey].trim() ? otherTitleKey : localTitleKey);
  const [primaryContentKey, setPrimaryContentKey] = useState<'bodyZh' | 'bodyEn'>(() =>
    !draft[contentKey]?.trim() && draft[otherContentKey]?.trim() ? otherContentKey : contentKey);
  const latest = useRef(draft);
  const lastDraftPayload = useRef<string>(undefined);
  const writeAttempts = useRef<Partial<Record<'draft' | 'published', { payload: string; key: string }>>>({});
  const coverAttempt = useRef<{ file: File; key: string }>(undefined);
  const [selectedCourse, setSelectedCourse] = useState<PlatformEntity>();
  const [saved, setSaved] = useState<boolean | null>(null);
  const [draftMessage, setDraftMessage] = useState('');
  const [error, setError] = useState('');
  const [cover, setCover] = useState<File>();
  const [bodyUploading, setBodyUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File>();
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);
  const [saving, setSaving] = useState<'draft' | 'cover' | 'review' | null>(null);
  const [saveIntent, setSaveIntent] = useState<'draft' | 'another' | 'review'>('draft');
  const [reviewResult, setReviewResult] = useState<{ courseId: string; courseSubmitted: boolean }>();
  // The receipt only supersedes the course snapshot that was submitted.
  // A fresh picker response may already contain a decision on that submission.
  const [submittedCourse, setSubmittedCourse] = useState<PlatformEntity>();
  const noteId = useId();
  const lessonForm = useRef<HTMLFormElement>(null);
  const videoPublisher = useRef<HTMLDivElement>(null);
  const focusNext = useRef(false);
  const submitting = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  function update(patch: Partial<Draft>) {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setDraft(next);
    setDraftMessage('');
    setSaved(persistItem(draftKey, JSON.stringify(next)));
  }

  const courseId = fixedCourseId ?? draft.courseId;
  const course = fixedCourseId ? entity : selectedCourse?.id === courseId ? selectedCourse : undefined;
  const courseStatus = course?.status ?? course?.data?.status;
  const courseReview = course && course === submittedCourse ? 'pending' : course?.data?.reviewStatus;
  const hasTitle = Boolean(draft[primaryTitleKey].trim());
  const emptyArticle = draft.mode === 'text' && !draft[primaryContentKey]?.trim();
  const missingCover = draft.mode === 'video' && Boolean(draft.pendingCoverName) && !cover;
  const chapters = normalizePlatformLessonVideoChapters(draft.mode === 'video' ? draft.videoChapters ?? [] : [], draft.durationSeconds);
  const invalidTask = lessonTimerTaskValues(draft.timerTasks) === undefined;
  const invalidVideoSettings = missingCover || chapters === null;

  useEffect(() => {
    if (!invalidVideoSettings) return;
    const settings = lessonForm.current?.querySelector<HTMLDetailsElement>('details.platform-create-options');
    if (settings && !settings.open) settings.open = true;
  }, [invalidVideoSettings]);

  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    const form = videoPublisher.current ?? lessonForm.current;
    form?.scrollIntoView?.({ block: 'start' });
    form?.querySelector<HTMLElement>('.platform-lesson-file-picker, .platform-create-title input')?.focus({ preventScroll: true });
  }, [draft.slug]);

  function addNextLesson(message: string) {
    focusNext.current = true;
    const next = { ...newLessonDraft(draft.mode), courseId: draft.courseId };
    setSelectedFile(undefined);
    setVideoElement(null);
    setCover(undefined);
    lastDraftPayload.current = undefined;
    writeAttempts.current = {};
    latest.current = next;
    setDraft(next);
    setPrimaryTitleKey(localTitleKey);
    setPrimaryContentKey(contentKey);
    setSaved(null);
    setDraftMessage(message);
    setReviewResult(undefined);
  }

  async function save(status: 'draft' | 'published', addAnother = false) {
    const value = latest.current;
    if ((status === 'published' && emptyArticle) || !courseId || (publishVideo && !course) || submitting.current || busy || bodyUploading || !hasTitle || missingCover || (value.mode === 'video' && !value.video?.nodeId)) return;
    const timerTasks = lessonTimerTaskValues(value.timerTasks);
    if (!chapters || timerTasks === undefined) return;
    submitting.current = true;
    setSaveIntent(status === 'published' ? 'review' : addAnother ? 'another' : 'draft');
    setError('');
    let lessonId = value.lessonId;
    const selectedCover = value.mode === 'video' ? cover : undefined;
    const payload = {
      titleZh: value.titleZh.trim() || value.titleEn.trim(), titleEn: value.titleEn.trim() || value.titleZh.trim(),
      bodyZh: { markdown: value.bodyZh }, bodyEn: { markdown: value.bodyEn },
      accessScope: value.accessScope ?? 'entitled',
      driveVideo: value.mode === 'video' ? value.video?.nodeId : undefined,
      durationSeconds: value.mode === 'video' ? value.durationSeconds : undefined,
      videoChapters: chapters,
    };
    let courseSubmitted = false;
    const draftPayload = JSON.stringify({ ...payload, timerTasks });
    function saveLesson(nextStatus: 'draft' | 'published') {
      const request = {
        ...(!lessonId || !sameLessonTimerTasks(value.timerTasks, latest.current.savedTimerTasks ?? []) ? { timerTasks } : {}),
        ...payload, ...(lessonId ? { lessonId } : { slug: value.slug, ordinal: nextOrdinal, appendToCourse: true }), status: nextStatus,
      };
      const signature = JSON.stringify({ courseId, request });
      const previous = writeAttempts.current[nextStatus];
      const key = previous?.payload === signature ? previous.key : crypto.randomUUID();
      writeAttempts.current[nextStatus] = { payload: signature, key };
      return runAction('save-course-lesson', courseId, { ...request, requestKey: key });
    }
    let phase: NonNullable<typeof saving> = status === 'draft' || selectedCover ? 'draft' : 'review';
    try {
      setSaving(phase);
      if (selectedCover) {
        if (!lessonId || lastDraftPayload.current !== draftPayload) {
          const draftResult = await saveLesson('draft');
          if (!alive.current) return;
          lessonId = draftResult?.lesson?.id;
          if (!lessonId) throw new Error();
          lastDraftPayload.current = draftPayload;
          update({ lessonId, savedTimerTasks: value.timerTasks });
        }
        phase = 'cover';
        setSaving(phase);
        const coverKey = coverAttempt.current?.file === selectedCover ? coverAttempt.current.key : crypto.randomUUID();
        coverAttempt.current = { file: selectedCover, key: coverKey };
        await uploadPlatformLessonCover('instructor', courseId, lessonId, selectedCover, coverKey);
        if (!alive.current) return;
        coverAttempt.current = undefined;
        setCover(undefined);
        update({ pendingCoverName: undefined, coverSaved: true });
      }
      if (!selectedCover || status === 'published') {
        phase = status === 'draft' ? 'draft' : 'review';
        setSaving(phase);
        const result = await saveLesson(status);
        if (!alive.current) return;
        if (!result?.lesson?.id) throw new Error();
        if (status === 'published' && result.lesson.reviewStatus !== 'pending') throw new Error();
        courseSubmitted = Boolean(result.lesson.courseReviewId);
      }
      try { localStorage.removeItem(draftKey); } catch { /* Storage may be unavailable. */ }
      if (status === 'published') {
        if (courseSubmitted) setSubmittedCourse(course);
        setReviewResult({ courseId, courseSubmitted });
      } else if (addAnother) {
        addNextLesson(t('课时已保存，可以添加下一节。', 'Lesson saved. Add the next lesson.'));
      } else {
        router.replace(`${lang === 'zh' ? '/zh' : ''}/platform/instructor/courses/${encodeURIComponent(courseId)}`);
      }
    } catch {
      if (alive.current) setError(phase === 'cover'
        ? t('课时已保存为草稿，封面上传未完成。请重试或更换封面。', 'The lesson draft is saved. Retry the cover upload or choose another image.')
        : phase === 'review'
          ? t('未能确认送审结果。已填写的内容仍在，请重试。', 'The review submission could not be confirmed. Your entries are still here. Try again.')
          : t('未能确认草稿已保存。已填写的内容仍在，请重试。', 'The draft save could not be confirmed. Your entries are still here. Try again.'));
    } finally {
      submitting.current = false;
      if (alive.current) setSaving(null);
    }
  }

  const video = draft.video;
  const savingOrBusy = Boolean(saving || busy);
  const videoReady = draft.mode === 'text' || Boolean(video?.nodeId);
  const canSave = Boolean(courseId) && (!publishVideo || Boolean(course)) && !savingOrBusy && !bodyUploading && videoReady && hasTitle && !invalidVideoSettings && !invalidTask;
  const fallbackTitleKey = primaryTitleKey === 'titleZh' ? 'titleEn' : 'titleZh';
  const draftStatus = draftMessage || (saved === false
    ? t('无法将当前编辑保存到此设备', 'Could not save the current edits on this device')
    : saved || draft.video || draft.timerTasks.length || draft.titleZh || draft.titleEn || draft.bodyZh || draft.bodyEn
      ? t('编辑内容已暂存到此设备', 'Edits saved on this device') : null);
  const firstVideo = draft.mode === 'video' && courseStatus === 'draft';
  const reviewNote = firstVideo
    ? firstVideoPublicationNote(t)
    : courseStatus !== 'draft'
      ? t('仅提交本节课时，审核通过后发布。', 'Only this lesson will be submitted. It will publish after approval.')
      : courseReview === 'pending'
        ? t('课程已在审核中，本次只提交课时。', 'Course details are already in review. Only this lesson will be submitted.')
        : courseReview === 'rejected' || courseReview === 'withdrawn'
          ? t('本次只提交课时。课程资料需在课程管理中单独重新送审。', 'Only this lesson will be submitted. Resubmit the course details separately in course management.')
          : t('本次一并提交课程资料和这节课时，两项都需要审核。', 'The course details and this lesson will be submitted together. Both need approval.');
  function readinessNote() {
    if (draft.mode === 'video' && !video) return t('请选择视频文件，上传完成后即可提交。', 'Choose a video and wait for the upload to finish.');
    if (!courseId) return t('请选择或新建所属课程，随后会自动上传。', 'Choose or create a course to start the upload.');
    if (publishVideo && !course) return t('请先确认所属课程。', 'Confirm the course before submitting.');
    if (!videoReady) return t('视频上传完成后即可保存或送审。', 'Finish uploading the video to save or submit.');
    if (!hasTitle) return t('请填写课时标题。', 'Enter a lesson title.');
    if (bodyUploading) return t('正在上传插图…', 'Uploading images…');
    if (invalidTask) return t('请检查计时作业。', 'Check the timed assignments.');
    if (emptyArticle) return t('请先添加图文内容。也可以先保存为草稿。', 'Add lesson content before submitting, or save a draft.');
    if (missingCover) return t('请在视频封面中重新选择图片或取消选择。', 'In Video cover, reselect or clear the cover image.');
    if (!chapters) return t('请补全章节名称。起始时间需逐章递增，且早于视频结束时间。', 'Name each video chapter and enter increasing start times before the end of the video.');
    return reviewNote;
  }
  const savingLabel = saving === 'review' ? t('正在提交审核…', 'Submitting for review…')
    : saving === 'cover' ? t('正在上传封面…', 'Uploading cover…') : t('正在保存草稿…', 'Saving draft…');

  function selectVideo(next: VideoDraft, same: boolean) {
    if (publishVideo && courseId !== latest.current.courseId) return;
    if (same) { update({ video: next }); return; }
    const current = latest.current;
    const fromOldFile = current.video && current[primaryTitleKey] === videoTitle(current.video.name) && !current[fallbackTitleKey];
    const title = !current[primaryTitleKey].trim() || fromOldFile ? { [primaryTitleKey]: videoTitle(next.name) } : {};
    setCover(undefined);
    update({ ...title, video: next, durationSeconds: undefined, videoChapters: [], pendingCoverName: undefined });
  }

  function selectCourse(id: string) {
    const current = latest.current;
    if (current.courseId === id || current.lessonId || submitting.current) return;
    if (current.courseId && current.video && (current.video.uploadId || current.video.nodeId)
      && !window.confirm(t('切换课程后需要重新上传视频，继续吗？', 'Switching courses requires uploading the video again. Continue?'))) return;
    if (current.courseId && current.video?.uploadId && !current.video.nodeId) {
      void cancelDriveUpload(current.video.uploadId, courseLessonUploadTransport(current.courseId)).catch(() => {});
    }
    setError('');
    setVideoElement(null);
    update({
      courseId: id,
      video: current.video && { ...current.video, uploadId: undefined, nodeId: undefined, offset: 0 },
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canSave) void save('draft');
  }

  const draftLabel = <small className="platform-lesson-draft-status" role="status">{draftStatus}</small>;
  const uploader = <PlatformLessonVideoUpload key={`video-${draft.slug}-${courseId ?? ''}`} courseId={courseId}
    video={video} initialFile={selectedFile} disabled={savingOrBusy}
    onFileChange={setSelectedFile} onVideoChange={selectVideo}
    onDuration={durationSeconds => { if (durationSeconds !== latest.current.durationSeconds) update({ durationSeconds }); }} onVideoElement={setVideoElement} />;

  const Settings = publishVideo ? 'section' : 'details';

  const receipt = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (reviewResult) receipt.current?.focus(); }, [reviewResult]);
  const needsCourseReview = !firstVideo && courseStatus === 'draft' && !reviewResult?.courseSubmitted && courseReview !== 'pending';
  if (reviewResult) return <div className="platform-lesson-create platform-submission-receipt">
    <h2 ref={receipt} tabIndex={-1}>
      <Check size={20} aria-hidden />
      <span role="status">{reviewResult.courseSubmitted
        ? t('课程和课时已提交审核。', 'The course and lesson have been submitted for review.')
        : t('课时已提交审核。', 'The lesson has been submitted for review.')}</span>
    </h2>
    <p className="platform-submission-name">{course?.title && <>{course.title}&ensp;</>}<strong>{draft[primaryTitleKey].trim()}</strong></p>
    {needsCourseReview && <p>{t('课程资料尚未送审。课程和课时都通过审核后，学员才能学习。', 'The course details still need review. Both the course and the lesson need approval.')}</p>}
    {firstVideo && <p>{reviewNote}</p>}
    <div className="platform-form-actions">
      <AppLink href={`/platform/instructor/courses/${encodeURIComponent(reviewResult.courseId)}${needsCourseReview ? '?tab=details' : ''}`}
        className="platform-button platform-button-primary" prefetch={false}>{needsCourseReview ? t('核对课程资料', 'Review course details') : t('管理课程', 'Manage course')}</AppLink>
      <AppLink href={`/platform/instructor/courses/${encodeURIComponent(reviewResult.courseId)}?tab=history`}
        className="platform-button" prefetch={false}>{t('查看审核记录', 'View review history')}</AppLink>
      <button type="button" className="platform-text-button" onClick={() => addNextLesson('')}>
        <Plus size={16} aria-hidden />{t('添加下一节', 'Add another lesson')}
      </button>
    </div>
  </div>;

  const form = <form ref={lessonForm} className="platform-lesson-create" noValidate onSubmit={submit}
    data-video={!publishVideo && draft.mode === 'video' || undefined}>
    {!publishVideo && <div className="platform-lesson-context">
      {entity?.title && <p>{entity.title}</p>}
      <fieldset disabled={savingOrBusy || bodyUploading || Boolean(draft.lessonId)} className="segment-fieldset">
        <LiquidGlassChips
          ariaLabel={t('课时类型', 'Lesson type')}
          items={[
            { value: 'video', label: t('视频课时', 'Video lesson') },
            { value: 'text', label: t('图文课时', 'Text lesson') },
          ] as const}
          value={draft.mode}
          onChange={mode => update({ mode })}
        />
      </fieldset>
    </div>}
    {!publishVideo && draft.mode === 'video' && uploader}
    <div className="platform-lesson-fields">
      <label className="platform-create-title">
        <span>{t('课时标题（必填）', 'Lesson title (required)')}</span>
        <input autoComplete="off" className="platform-field-control" value={draft[primaryTitleKey]} disabled={savingOrBusy} required
          maxLength={240} onChange={event => {
            const title = event.currentTarget.value;
            update({
              [primaryTitleKey]: title,
              ...(draft[primaryTitleKey] === draft[fallbackTitleKey] ? { [fallbackTitleKey]: title } : {}),
            });
          }} />
      </label>
      {draft.mode === 'text' && courseId ? <PlatformLessonBodyEditor courseId={courseId} label={t('课时内容', 'Lesson content')}
        rows={5} value={draft[primaryContentKey] ?? ''} disabled={savingOrBusy}
        onChange={content => update({ [primaryContentKey]: content })} onUploadPending={setBodyUploading} /> :
        <label className="platform-create-title">
          <span>{t('课时内容（选填）', 'Lesson content (optional)')}</span>
          <textarea className="platform-field-control platform-field-textarea platform-lesson-content-input" rows={3}
            value={draft[primaryContentKey] ?? ''} disabled={savingOrBusy}
            onChange={event => update({ [primaryContentKey]: event.currentTarget.value })} />
        </label>}
      <fieldset className="platform-lesson-create-details platform-lesson-access" disabled={savingOrBusy}>
        <legend>{t('观看权限', 'Viewing access')}</legend>
        <LiquidGlassChips ariaLabel={t('观看权限', 'Viewing access')}
          items={LESSON_ACCESS_OPTIONS.map(({ value, label }) => ({ value, label: t(label.zh, label.en), disabled: savingOrBusy }))}
          value={draft.accessScope ?? 'entitled'} onChange={accessScope => update({ accessScope })} />
        <small>{draft.accessScope === 'public'
          ? t('访客无需登录即可观看本节。', 'Guests can view this lesson without signing in.')
          : t('只有已解锁本节的学员可以观看。', 'Learners need access to this lesson to view it.')}</small>
      </fieldset>
      <PlatformLessonTimerTaskEditor key={`task-${draft.slug}`} tasks={draft.timerTasks} disabled={savingOrBusy}
        onChange={timerTasks => update({ timerTasks })} />
      {draft.mode === 'video' && <Settings key={draft.slug} className="platform-create-options">
        {publishVideo ? <h2>{t('视频设置', 'Video settings')}</h2>
          : <MoreToggle as="summary">{t('课时设置（选填）', 'Lesson settings (optional)')}</MoreToggle>}
        <fieldset className="platform-create-options-fields" disabled={savingOrBusy}>
          {video ? <>
            {courseId && <PlatformLessonCoverEditor key={video.storedName} scope="instructor" courseId={courseId} lessonId={draft.slug} currentVideo
              videoElement={videoElement} onDraftCover={file => {
                if (submitting.current) return;
                setCover(file);
                update({ pendingCoverName: file?.name });
              }}
              draftCover={cover}
              draftCoverStatus={cover
                ? t('已选中封面，保存或送审时上传。', 'The selected cover will upload when you save or submit.')
                : missingCover ? t('请重新选择封面，或取消使用这张图片。', 'Reselect the cover image or clear the selection.')
                  : draft.coverSaved ? t('封面已上传到课时草稿。', 'Cover uploaded to the lesson draft.') : undefined}
              canClearDraftCover={Boolean(draft.pendingCoverName)} />}
            <PlatformLessonChapterEditor chapters={draft.videoChapters ?? []} duration={draft.durationSeconds}
              preview={videoElement} disabled={savingOrBusy} onChange={videoChapters => update({ videoChapters })} />
          </> : <p>{t('选择视频后可设置封面和章节。', 'Choose a video to set its cover and chapters.')}</p>}
        </fieldset>
      </Settings>}
      {error && <p className="platform-form-error" role="alert">{error}</p>}
      <div className="platform-authoring-readiness">
        {draftLabel}
      </div>
      <footer className="platform-lesson-create-footer platform-form-actions" data-site-surface="heading">
        <p id={noteId} className="platform-form-action-note" aria-live="polite">{readinessNote()}</p>
        {!publishVideo && <button type="button" className="platform-text-button platform-lesson-next" disabled={!canSave} onClick={() => void save('draft', true)}>
          <Plus size={15} aria-hidden />{saving && saveIntent === 'another' ? savingLabel : t('保存并添加下一节', 'Save and add another')}
        </button>}
        <button type="submit" className="platform-button platform-lesson-save-action" disabled={!canSave}>
          {saving && saveIntent === 'draft' ? savingLabel : t('保存为草稿', 'Save as draft')}
        </button>
        <button type="button" className="platform-button platform-button-primary platform-lesson-save-action" aria-describedby={noteId} disabled={!canSave || emptyArticle} onClick={() => void save('published')}>
          {saving && saveIntent === 'review' ? savingLabel : t('提交审核', 'Submit for review')}<ArrowRight aria-hidden />
        </button>
      </footer>
    </div>
  </form>;

  if (!renderCoursePicker) return form;
  return <div ref={videoPublisher} className="platform-video-publisher" data-video={Boolean(video) || undefined}>
    {uploader}
    {!video && <p className="platform-video-before-upload">
      {t('选好视频后，可选择已有课程或新建课程。确认所属课程后才开始上传。', 'After choosing a video, select an existing course or create one to start the upload.')}
    </p>}
    {video && <div className="platform-video-info">
      {renderCoursePicker(courseId, selectCourse, savingOrBusy || Boolean(draft.lessonId), setSelectedCourse)}
      {form}
    </div>}
  </div>;
}

export function firstVideoPublicationNote(t: ReturnType<typeof useT>) {
  return t('视频审核通过后，课程会自动显示在首页。', 'The course will appear on the homepage once a video is approved.');
}

export function ArchivedCourseNotice() {
  const t = useT();
  return <p>{t('课程已归档。如需重新发布，请新建课程并送审。', 'This course is archived. To publish again, create a new course and submit it for review.')}</p>;
}

export function PlatformInstructorLessonCreate(props: CommonProps & { renderCoursePicker?: RenderCoursePicker }) {
  const user = useAuthUser();
  const owner = user?.uid ?? user?.wcaId;
  if (owner == null) return null;
  if (props.renderCoursePicker) {
    const key = `cuberoot:platform:video-publish:v1:${owner}`;
    return <LessonCreator key={key} draftKey={key} nextOrdinal={1} {...props} />;
  }
  if (props.entity?.status === 'archived') return <ArchivedCourseNotice />;
  const courseId = props.entity?.id ?? props.params.id;
  if (!courseId) return null;
  const lessons = Array.isArray(props.entity?.data?.lessons) ? props.entity.data.lessons : [];
  const nextOrdinal = Math.max(0, ...lessons.map(item => Number((item as { ordinal?: number })?.ordinal) || 0)) + 1;
  const key = `cuberoot:platform:lesson-create:v1:${owner}:${courseId}`;
  return <LessonCreator key={key} draftKey={key} courseId={courseId} nextOrdinal={nextOrdinal} {...props} />;
}
