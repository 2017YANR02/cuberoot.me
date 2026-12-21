'use client';

import { LessonVideoPlayer } from '@/components/video/LessonVideoPlayer';

import MoreToggle from '@/components/MoreToggle';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useT } from '@/hooks/useT';
import { getOwnerKey, useOwnerKey } from '@/lib/auth-store';
import {
  loadPlatformManagedLessonMedia,
  platformMediaBrowserUrl,
  uploadPlatformLessonCover,
  type PlatformCourseManagementScope,
  type PlatformManagedLessonMedia,
} from '@/lib/platform-gateway';
import { useEditorChanges } from './PlatformEditorLeave';
import { LoadingIndicator } from '@/components/LoadingIndicator';

interface Props {
  scope: PlatformCourseManagementScope | 'classroom';
  courseId: string;
  lessonId: string;
  currentVideo?: boolean;
  videoElement?: HTMLVideoElement | null;
  onDraftCover?: (file?: File) => void;
  draftCover?: File;
  draftCoverStatus?: string;
  canClearDraftCover?: boolean;
  onCoverUpdated?: (posterUrl: string | null) => void;
}

export function PlatformLessonCoverEditor(props: Props) {
  const owner = useOwnerKey();
  return <CoverEditor key={JSON.stringify([owner, props.scope, props.courseId, props.lessonId])} owner={owner} {...props} />;
}

function CoverEditor({
  owner,
  scope,
  courseId,
  lessonId,
  currentVideo = false,
  videoElement,
  onCoverUpdated,
  onDraftCover,
  draftCover,
  draftCoverStatus,
  canClearDraftCover,
}: Props & { owner: string }) {
  const t = useT();
  // Canvas encoding and upload may finish after the account or lesson changed.
  const mounted = useRef(false);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const current = () => mounted.current && getOwnerKey() === owner;
  const fileInput = useRef<HTMLInputElement>(null);
  const [pickerVideo, setPickerVideo] = useState<HTMLVideoElement | null>(null);
  const previewObjectUrl = useRef<string | null>(null);
  const [draftPreview, setDraftPreview] = useState<string>();
  useEffect(() => {
    if (!draftCover || typeof URL.createObjectURL !== 'function') {
      setDraftPreview(undefined);
      return;
    }
    const url = URL.createObjectURL(draftCover);
    setDraftPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [draftCover]);
  const [opened, setOpened] = useState(false);
  const [media, setMedia] = useState<PlatformManagedLessonMedia | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  useEditorChanges({ busy: scope === 'instructor' && uploading });
  const [framePicker, setFramePicker] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => () => {
    if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
  }, []);

  const load = async (): Promise<PlatformManagedLessonMedia | null> => {
    if (scope === 'classroom' || !current()) return null;
    setLoading(true);
    setMessage('');
    try {
      const value = await loadPlatformManagedLessonMedia(scope, courseId, lessonId);
      if (!current()) return null;
      setMedia(value);
      return value;
    } catch (error) {
      if (current()) setMessage(error instanceof Error ? error.message : t('无法加载视频封面。', 'Could not load the video cover.'));
      return null;
    } finally {
      if (current()) setLoading(false);
    }
  };

  const upload = async (file: File) => {
    if (!current()) return;
    if (onDraftCover) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size === 0 || file.size > 5 * 1024 ** 2) {
        setMessage(t('请选择不超过 5 MB 的 JPEG、PNG 或 WebP 图片。', 'Choose a JPEG, PNG or WebP image up to 5 MB.'));
        if (fileInput.current) fileInput.current.value = '';
        return;
      }
      onDraftCover(file);
      setMessage('');
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    setUploading(true);
    setMessage('');
    try {
      const result = await uploadPlatformLessonCover(scope, courseId, lessonId, file);
      if (!current()) return;
      setFramePicker(false);
      if (result.lesson?.unchanged) {
        setMessage(t('当前封面已是这张图片。', 'This image is already the current cover.'));
        return;
      }
      if (currentVideo) {
        if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
        previewObjectUrl.current = URL.createObjectURL(file);
        onCoverUpdated?.(previewObjectUrl.current);
      } else {
        const updated = await load();
        if (!current()) return;
        if (updated) onCoverUpdated?.(updated.posterUrl);
      }
      if (result.lesson?.editStatus === 'draft' || result.lesson?.status === 'draft') {
        setMessage(t('封面已保存到草稿。', 'Cover saved to the draft.'));
      } else {
        setMessage(t('封面已更新。', 'Cover updated.'));
      }
    } catch (error) {
      if (current()) setMessage(error instanceof Error && error.message === 'Restore the archived lesson to draft first'
        ? t('请先将归档课时恢复为草稿，再更换封面。', 'Restore the archived lesson to draft before changing its cover.')
        : error instanceof Error ? error.message : t('封面上传失败。', 'Cover upload failed.'));
    } finally {
      if (current()) {
        setUploading(false);
        if (fileInput.current) fileInput.current.value = '';
      }
    }
  };

  const captureFrame = async () => {
    if (!current() || uploading) return;
    const element = currentVideo ? videoElement : pickerVideo;
    if (!element || element.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !element.videoWidth || !element.videoHeight) {
      setMessage(t('请先播放或拖动到要使用的画面。', 'Play or seek to the frame you want first.'));
      return;
    }
    setUploading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = element.videoWidth;
      canvas.height = element.videoHeight;
      canvas.getContext('2d')?.drawImage(element, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
      if (!current()) return;
      if (!blob) throw new Error(t('无法读取当前画面。', 'Could not read the current frame.'));
      await upload(new File([blob], `lesson-${lessonId}-cover.jpg`, { type: 'image/jpeg' }));
    } catch (error) {
      if (current()) setMessage(error instanceof Error ? error.message : t('无法读取当前画面。', 'Could not read the current frame.'));
    } finally {
      if (current()) setUploading(false);
    }
  };

  const frameVideoUrl = media?.accessUrl ? platformMediaBrowserUrl(media.accessUrl) : null;
  const framePosterUrl = media?.posterUrl ? platformMediaBrowserUrl(media.posterUrl) : undefined;

  return (
    <details className={`platform-video-cover-editor${currentVideo ? ' platform-classroom-cover-editor' : ''}`} onToggle={(event) => {
      const nextOpened = event.currentTarget.open;
      setOpened(nextOpened);
      if (nextOpened && !currentVideo && !media && !loading) void load();
    }}>
      <MoreToggle as="summary">{currentVideo && !onDraftCover ? t('编辑封面', 'Edit cover') : t('视频封面', 'Video cover')}</MoreToggle>
      {opened && (
        <div className="platform-video-cover-editor-content">
          {loading ? <p className="platform-domain-note"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p> : (
            <>
              {draftCover && draftPreview && <img className="platform-video-cover-editor-preview" data-draft=""
                src={draftPreview} alt={t('待上传的视频封面', 'Selected video cover')} />}
              {!currentVideo && (media?.posterUrl
                ? <img className="platform-video-cover-editor-preview" src={platformMediaBrowserUrl(media.posterUrl)} alt={t('当前视频封面', 'Current video cover')} />
                : <p className="platform-domain-note">{t('当前没有自定义封面。', 'No custom cover yet.')}</p>)}
              <div className="platform-video-cover-editor-actions">
                <input ref={fileInput} className="sr-only" type="file" disabled={uploading} accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  if (file) void upload(file);
                }} />
                <button type="button" className="platform-button" disabled={uploading} onClick={() => fileInput.current?.click()}>
                  {onDraftCover ? t('选择图片', 'Choose image') : t('上传图片', 'Upload image')}
                </button>
                {!currentVideo ? (
                  <button type="button" className="platform-button" disabled={uploading || !media?.accessUrl} onClick={() => setFramePicker(value => !value)}>
                    {t('从视频选择', 'Choose from video')}
                  </button>
                ) : (
                  <button type="button" className="platform-button platform-button-primary" disabled={uploading || !videoElement} onClick={() => void captureFrame()}>
                    {uploading ? t('正在保存…', 'Saving…') : t('使用当前画面', 'Use current frame')}
                  </button>
                )}
                {onDraftCover && canClearDraftCover && <button type="button" className="platform-button" disabled={uploading} onClick={() => onDraftCover()}>
                  {t('取消选择', 'Clear selection')}
                </button>}
              </div>
              {!currentVideo && framePicker && frameVideoUrl && (
                <div className="platform-lesson-frame-picker">
                  <LessonVideoPlayer src={frameVideoUrl} poster={framePosterUrl} lessonId={lessonId} onVideoElement={setPickerVideo} />
                  <button type="button" className="platform-button platform-button-primary" disabled={uploading} onClick={() => void captureFrame()}>
                    {uploading ? t('正在保存…', 'Saving…') : t('使用当前画面', 'Use current frame')}
                  </button>
                </div>
              )}
              {message && <p className="platform-domain-note" role="status">{message}</p>}
              {draftCoverStatus && <p className="platform-domain-note" role="status">{draftCoverStatus}</p>}
            </>
          )}
        </div>
      )}
    </details>
  );
}
