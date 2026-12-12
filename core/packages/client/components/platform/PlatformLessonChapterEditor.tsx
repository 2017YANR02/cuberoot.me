'use client';

import { MAX_PLATFORM_LESSON_CHAPTER_TITLE, MAX_PLATFORM_LESSON_VIDEO_CHAPTERS, type PlatformLessonVideoChapter } from '@cuberoot/shared/platform';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { editableCopyKey, updatedCopyPair } from '@/lib/localized-form-copy';

export type LessonVideoChapterDraft = Omit<PlatformLessonVideoChapter, 'startSeconds'> & { startSeconds: number | null };

export function PlatformLessonChapterEditor({ chapters, duration, preview, disabled, onChange }: {
  chapters: LessonVideoChapterDraft[];
  duration?: number | null;
  preview?: HTMLVideoElement | null;
  disabled?: boolean;
  onChange: (chapters: LessonVideoChapterDraft[]) => void;
}) {
  const t = useT();
  const preferred = t('zh', 'en') === 'zh' ? 'titleZh' : 'titleEn';
  const alternate = preferred === 'titleZh' ? 'titleEn' : 'titleZh';
  const add = (startSeconds: number | null) => onChange([...chapters, { startSeconds, titleZh: '', titleEn: '' }]);
  const update = (index: number, patch: Partial<LessonVideoChapterDraft>) =>
    onChange(chapters.map((chapter, row) => row === index ? { ...chapter, ...patch } : chapter));
  const max = duration != null ? Math.max(0, Math.ceil(duration) - 1) : 86399;
  const full = chapters.length >= MAX_PLATFORM_LESSON_VIDEO_CHAPTERS;

  return <details className="platform-form-wide platform-lesson-chapter-editor" open={chapters.length > 0}>
    <MoreToggle as="summary">{t('视频章节（可选）', 'Video chapters (optional)')}</MoreToggle>
    {chapters.map((chapter, index) => {
      const key = editableCopyKey(chapter, preferred, alternate);
      return <fieldset key={index} disabled={disabled} className="platform-lesson-chapter-fields">
      <legend>{t(`章节 ${index + 1}`, `Chapter ${index + 1}`)}</legend>
      <label>{t('起始时间（秒）', 'Start time (seconds)')}
        <input className="platform-field-control" type="number" min={0} max={max} step={1} value={chapter.startSeconds ?? ''}
          onChange={event => update(index, { startSeconds: Number.isNaN(event.target.valueAsNumber) ? null : event.target.valueAsNumber })} />
      </label>
      <label>{t('章节名称', 'Chapter title')}
        <input className="platform-field-control" maxLength={MAX_PLATFORM_LESSON_CHAPTER_TITLE} value={chapter[key]}
          onChange={event => update(index, updatedCopyPair(chapter, key, key === 'titleZh' ? 'titleEn' : 'titleZh', event.target.value))} />
      </label>
      <button type="button" className="platform-text-button" aria-label={t(`移除章节 ${index + 1}`, `Remove chapter ${index + 1}`)}
        onClick={() => onChange(chapters.filter((_, row) => row !== index))}>{t('移除', 'Remove')}</button>
    </fieldset>;
    })}
    <div className="platform-write-actions">
      <button type="button" className="platform-button" disabled={disabled || full} onClick={() => add(chapters.length ? null : 0)}>{t('添加章节', 'Add chapter')}</button>
      {preview && <button type="button" className="platform-button" disabled={disabled || full} onClick={() => add(Math.floor(preview.currentTime))}>
        {t('在当前播放位置添加', 'Add at current playback position')}
      </button>}
    </div>
  </details>;
}
