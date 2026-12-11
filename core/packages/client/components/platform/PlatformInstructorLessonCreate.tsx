'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle from '@/components/MoreToggle';
import AppLink from '@/components/AppLink';

import { useEffect, useEffectEvent, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Check, Upload, Film } from '@app-foundation/icons/lucide';
import { normalizePlatformLessonVideoChapters } from '@cuberoot/shared/platform';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { useAuthUser } from '@/lib/auth-store';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { uploadPlatformLessonCover } from '@/lib/platform-gateway';
import type { PlatformEntity } from '@/lib/platform-types';
import dynamic from 'next/dynamic';
import { PlatformLessonCoverEditor } from './PlatformLessonCoverEditor';
import { PlatformLessonChapterEditor, type LessonVideoChapterDraft } from './PlatformLessonChapterEditor';
import { persistItem } from '@/lib/safe-storage';
import { cancelDriveUpload, courseLessonUploadTransport, createDriveUpload, uploadDriveChunk } from '@/lib/drive-api';
import type { CommonProps } from './PlatformActionTypes';
import { LESSON_ACCESS_OPTIONS } from './PlatformFormDefinitions';

const PlatformLessonBodyEditor = dynamic(() => import('./PlatformLessonBodyEditor').then(module => module.PlatformLessonBodyEditor),
  { ssr: false });

const MAX_BYTES = 1024 ** 3;
const VIDEO_TYPES: Record<string, string> = { mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };
type VideoDraft = { name: string; size: number; lastModified: number; mime: string; storedName: string; offset: number; uploadId?: string; nodeId?: string };
type LessonAccess = (typeof LESSON_ACCESS_OPTIONS)[number]['value'];
type Draft = { slug: string; courseId?: string; titleZh: string; titleEn: string; bodyZh: string; bodyEn: string; mode: 'video' | 'text'; lessonId?: string; accessScope?: LessonAccess; video?: VideoDraft; durationSeconds?: number; videoChapters?: LessonVideoChapterDraft[]; pendingCoverName?: string; coverSaved?: boolean };

function newLessonDraft(mode: Draft['mode'] = 'video'): Draft {
  return { slug: `lesson-${crypto.randomUUID()}`, titleZh: '', titleEn: '', bodyZh: '', bodyEn: '', mode };
}

function videoTitle(name: string) {
  return (name.replace(/\.[^.]+$/, '').trim() || name).slice(0, 240);
}

function readDraft(key: string): Draft {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null') as (Draft & { lessonType?: string; trial?: boolean }) | null;
    if (value?.slug && typeof value.titleZh === 'string' && typeof value.titleEn === 'string') {
      const { lessonType, trial, ...draft } = value;
      return { ...draft, accessScope: draft.accessScope ?? ((trial ?? lessonType === 'introduction') ? 'public' : 'entitled') };
    }
  } catch { /* Storage may be unavailable. */ }
  return newLessonDraft();
}

function sameFile(video: VideoDraft | undefined, file: File) {
  return video?.name === file.name && video.size === file.size && video.lastModified === file.lastModified;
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
  const [compatibility, setCompatibility] = useState(video?.mime === 'video/quicktime');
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
    const video = matches && old ? old : { name: selected.name, size: selected.size, lastModified: selected.lastModified, mime, storedName: `${crypto.randomUUID()}-${selected.name.replace(/[\\/]/g, '_').slice(-120)}`, offset: 0 };
    setFile(selected);
    onFileChange?.(selected);
    setError('');
    setUploadFailed(false);
    setProgress(video.offset);
    setCompatibility(mime === 'video/quicktime');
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
      </div> : <div className="platform-lesson-upload-selected" data-site-surface="panel">
        {preview ? <video ref={onVideoElement} controls playsInline preload="metadata" src={preview} onError={() => setCompatibility(true)} onLoadedMetadata={event => { const player = event.currentTarget; if (!player.videoWidth) setCompatibility(true); if (Number.isFinite(player.duration) && player.duration <= 86400) onDuration(Math.round(player.duration)); }} /> : <div className="platform-lesson-upload-placeholder"><Film aria-hidden /></div>}
        <div className="platform-lesson-upload-detail">
          <strong>{video.name}</strong>
          <small className="platform-lesson-upload-state" role="status">{video.nodeId && <Check size={14} aria-hidden />}{video.nodeId ? t('上传完成', 'Upload complete') : uploading ? t('正在上传视频', 'Uploading video')
            : !file ? t('请重新选择原视频', 'Select the original video again')
              : !courseId ? t('选择课程后开始上传', 'Upload starts when you choose a course')
                : uploadFailed ? t('上传中断', 'Upload interrupted') : t('上传已暂停', 'Upload paused')}</small>
          {courseId && !video.nodeId && <div className="platform-lesson-upload-progress"><progress max={100} value={percent} aria-label={t('视频上传进度', 'Video upload progress')} /><span aria-hidden>{percent}%</span></div>}
          <div className="platform-lesson-upload-actions">
            {uploading ? <button className="platform-button" type="button" onClick={pause}>{t('暂停', 'Pause')}</button> : !video.nodeId && (courseId || !file) && (
              <button className="platform-button platform-button-primary" type="button" disabled={disabled} onClick={() => file && sameFile(video, file) ? void upload(file, video) : openPicker(true)}>
                {!file ? t('重新选择原视频', 'Reselect original video') : uploadFailed ? t('重试上传', 'Retry upload') : t('继续上传', 'Resume upload')}
              </button>)}
            {!uploading && <button type="button" className="platform-button" disabled={disabled} onClick={() => openPicker()}>{t('更换视频', 'Replace video')}</button>}
          </div>
        </div>
      </div>}
      {compatibility && <p role="status">{t('当前视频可能无法在部分浏览器播放。建议导出为 H.264 视频、AAC 音频的 MP4。', 'This video may not play in some browsers. Export an MP4 with H.264 video and AAC audio for compatibility.')}</p>}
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
  const [reviewResult, setReviewResult] = useState<{ courseId: string; courseSubmitted: boolean; courseNeedsProfile: boolean }>();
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
  const courseReview = course?.data?.reviewStatus;
  const hasTitle = Boolean(draft[primaryTitleKey].trim());
  const missingCover = draft.mode === 'video' && Boolean(draft.pendingCoverName) && !cover;

  async function save(status: 'draft' | 'published', addAnother = false) {
    const value = latest.current;
    if (!courseId || (publishVideo && !course) || submitting.current || busy || bodyUploading || !hasTitle || missingCover || (value.mode === 'video' && !value.video?.nodeId)) return;
    const chapters = normalizePlatformLessonVideoChapters(value.mode === 'video' ? value.videoChapters ?? [] : [], value.durationSeconds);
    if (!chapters) {
      setError(t('每个章节都需要名称，起始时间须按顺序排列、互不重复且在视频时长内。', 'Give each chapter a title and enter unique start times in increasing order within the video.'));
      return;
    }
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
    let courseNeedsProfile = false;
    const draftPayload = JSON.stringify(payload);
    function saveLesson(nextStatus: 'draft' | 'published') {
      const request = {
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
          update({ lessonId });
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
        courseNeedsProfile = result.lesson.courseReviewNeedsPublicProfile === true;
      }
      try { localStorage.removeItem(draftKey); } catch { /* Storage may be unavailable. */ }
      if (status === 'published') {
        setReviewResult({ courseId, courseSubmitted, courseNeedsProfile });
      } else if (addAnother) {
        const next = { ...newLessonDraft(value.mode), courseId: value.courseId };
        setSelectedFile(undefined);
        setVideoElement(null);
        lastDraftPayload.current = undefined;
        writeAttempts.current = {};
        latest.current = next;
        setDraft(next);
        setPrimaryTitleKey(localTitleKey);
        setPrimaryContentKey(contentKey);
        setSaved(null);
        setDraftMessage(t('课时已保存，可以添加下一节。', 'Lesson saved. Add the next lesson.'));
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
  const canSave = Boolean(courseId) && (!publishVideo || Boolean(course)) && !savingOrBusy && !bodyUploading && videoReady && hasTitle && !missingCover;
  const fallbackTitleKey = primaryTitleKey === 'titleZh' ? 'titleEn' : 'titleZh';
  const draftStatus = draftMessage || (saved === false
    ? t('无法将当前编辑保存到此设备', 'Could not save the current edits on this device')
    : saved || draft.video || draft.titleZh || draft.titleEn || draft.bodyZh || draft.bodyEn
      ? t('编辑草稿保存在此设备', 'Editing draft saved on this device') : null);
  const reviewNote = courseStatus !== 'draft' || !course
    ? t('审核通过后课时才可发布。', 'The lesson must pass review before publication.')
    : courseReview === 'pending'
      ? t('课程已在审核中，本次只提交课时。', 'The course is already in review. This submits the lesson.')
      : courseReview === 'rejected' || courseReview === 'withdrawn'
        ? t('本次提交课时。如需重新送审课程，请前往课程管理。', 'This submits the lesson. Resubmit the course from course management.')
        : t('符合条件的草稿课程会随课时一起送审。课程送审需要相关讲师公开个人主页。', 'Eligible draft courses are submitted alongside the lesson. The instructors involved must have public profiles for course review.');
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

  const context = <div className="platform-lesson-context">
    {!publishVideo && entity?.title && <p>{entity.title}</p>}
    <p className="platform-lesson-draft-status" role="status">{draftStatus}</p>
  </div>;
  const uploader = <PlatformLessonVideoUpload key={`video-${draft.slug}-${courseId ?? ''}`} courseId={courseId}
    video={video} initialFile={publishVideo ? selectedFile : undefined} disabled={savingOrBusy}
    onFileChange={publishVideo ? setSelectedFile : undefined} onVideoChange={selectVideo}
    onDuration={durationSeconds => update({ durationSeconds })} onVideoElement={setVideoElement} />;

  const Settings = publishVideo ? 'section' : 'details';

  if (reviewResult) return <div className="platform-lesson-create">
    <p role="status">{reviewResult.courseSubmitted
      ? t('课程和课时已提交审核。', 'The course and lesson have been submitted for review.')
      : t('课时已提交审核。', 'The lesson has been submitted for review.')}</p>
    {reviewResult.courseNeedsProfile && <p>{t('课程仍是草稿。请先公开相关讲师主页，再到「课程资料」提交课程审核。',
      'The course is still a draft. Make the required instructor profiles public, then submit the course from Course details.')}</p>}
    <div className="platform-form-actions">
      <AppLink href={`/platform/instructor/courses/${encodeURIComponent(reviewResult.courseId)}${reviewResult.courseNeedsProfile ? '?tab=details' : ''}`}
        className="platform-button platform-button-primary" prefetch={false}>{t('查看课程', 'View course')}</AppLink>
    </div>
  </div>;

  const form = <form className="platform-lesson-create" noValidate onSubmit={submit}>
    {context}
    {!publishVideo && <fieldset disabled={savingOrBusy || bodyUploading || Boolean(draft.lessonId)} className="segment-fieldset">
      <LiquidGlassChips
        ariaLabel={t('课时类型', 'Lesson type')}
        items={[
          { value: 'video', label: t('视频课时', 'Video lesson') },
          { value: 'text', label: t('图文课时', 'Text lesson') },
        ] as const}
        value={draft.mode}
        onChange={mode => update({ mode })}
      />
    </fieldset>}
    {!publishVideo && draft.mode === 'video' && uploader}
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
        <textarea className="platform-field-control platform-field-textarea" rows={3}
          value={draft[primaryContentKey] ?? ''} disabled={savingOrBusy}
          onChange={event => update({ [primaryContentKey]: event.currentTarget.value })} />
      </label>}
    <Settings key={draft.slug} className="platform-create-options">
      {publishVideo ? <h2>{t('视频设置', 'Video settings')}</h2>
        : <MoreToggle as="summary">{t('课时设置（选填）', 'Lesson settings (optional)')}</MoreToggle>}
      <fieldset className="platform-lesson-create-details platform-create-options-fields" disabled={savingOrBusy}>
        <div className="platform-form-grid">
          <div className="platform-form-select-field">
            <span>{t('观看权限', 'Viewing access')}</span>
            <LiquidGlassChips ariaLabel={t('观看权限', 'Viewing access')}
              items={LESSON_ACCESS_OPTIONS.map(({ value, label }) => ({ value, label: t(label.zh, label.en), disabled: savingOrBusy }))}
              value={draft.accessScope ?? 'entitled'} onChange={accessScope => update({ accessScope })} />
          </div>
        </div>
        {draft.mode === 'video' && video && <>
          {courseId && <PlatformLessonCoverEditor key={video.storedName} scope="instructor" courseId={courseId} lessonId={draft.slug} currentVideo
            videoElement={videoElement} onDraftCover={file => {
              if (submitting.current) return;
              setCover(file);
              update({ pendingCoverName: file?.name });
            }}
            draftCoverStatus={cover
              ? t(`已选封面：${cover.name}。保存或送审时上传。`, `Selected cover: ${cover.name}. Uploads when you save or submit.`)
              : missingCover ? t('请重新选择封面，或取消使用这张图片。', 'Reselect the cover image or clear the selection.')
                : draft.coverSaved ? t('封面已上传到课时草稿。', 'Cover uploaded to the lesson draft.') : undefined}
            canClearDraftCover={Boolean(draft.pendingCoverName)} />}
          <PlatformLessonChapterEditor chapters={draft.videoChapters ?? []} duration={draft.durationSeconds}
            preview={videoElement} disabled={savingOrBusy} onChange={videoChapters => update({ videoChapters })} />
        </>}
      </fieldset>
    </Settings>
    {error && <p className="platform-form-error" role="alert">{error}</p>}
    <p className="platform-form-action-note">{draft.mode === 'video' && !video
      ? t('请选择视频文件，上传完成后即可提交。', 'Choose a video file and wait for the upload to finish before submitting.')
      : !hasTitle ? t('请填写课时标题后再提交。', 'Enter a lesson title before submitting.') : reviewNote}</p>
    <footer className="platform-lesson-create-footer platform-form-actions">
      {courseId && video && !videoReady && <p className="platform-form-action-note">{t('离开页面会暂停上传。', 'Leaving this page pauses the upload.')}</p>}
      {missingCover && <p className="platform-form-action-note">{t('请在视频封面中重新选择图片或取消选择。', 'In Video cover, reselect or clear the cover image.')}</p>}
      {!publishVideo && <button type="button" className="platform-button" disabled={!canSave} onClick={() => void save('draft', true)}>
        {saving && saveIntent === 'another' ? savingLabel : t('保存并添加下一节', 'Save and add another')}
      </button>}
      <button type="submit" className="platform-button" disabled={!canSave}>
        {saving && saveIntent === 'draft' ? savingLabel : t('保存为草稿', 'Save as draft')}
      </button>
      <button type="button" className="platform-button platform-button-primary" disabled={!canSave} onClick={() => void save('published')}>
        {saving && saveIntent === 'review' ? savingLabel : t('提交审核', 'Submit for review')}
      </button>
    </footer>
  </form>;

  if (!renderCoursePicker) return form;
  return <div className="platform-video-publisher">
    {uploader}
    {video && <>
      {renderCoursePicker(courseId, selectCourse, savingOrBusy || Boolean(draft.lessonId), setSelectedCourse)}
      {form}
    </>}
  </div>;
}

export function PlatformInstructorLessonCreate(props: CommonProps & { renderCoursePicker?: RenderCoursePicker }) {
  const user = useAuthUser();
  const owner = user?.uid ?? user?.wcaId;
  if (owner == null) return null;
  if (props.renderCoursePicker) {
    const key = `cuberoot:platform:video-publish:v1:${owner}`;
    return <LessonCreator key={key} draftKey={key} nextOrdinal={1} {...props} />;
  }
  const courseId = props.entity?.id ?? props.params.id;
  if (!courseId) return null;
  const lessons = Array.isArray(props.entity?.data?.lessons) ? props.entity.data.lessons : [];
  const nextOrdinal = Math.max(0, ...lessons.map(item => Number((item as { ordinal?: number })?.ordinal) || 0)) + 1;
  const key = `cuberoot:platform:lesson-create:v1:${owner}:${courseId}`;
  return <LessonCreator key={key} draftKey={key} courseId={courseId} nextOrdinal={nextOrdinal} {...props} />;
}
