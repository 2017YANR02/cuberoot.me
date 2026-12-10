'use client';

import { Check, ChevronLeft, ChevronRight, ImagePlus, Star, Trash2 } from '@app-foundation/icons/lucide';
import type { TeacherPhotoMeta } from '@cuberoot/shared/platform';
import { useT } from '@/hooks/useT';
import { photoOrientation, useTeacherPhotoMeta } from '@/lib/teacher-bento-media';
import type { DirectoryImage } from '@/lib/teacher-directory-api';
import { localDirectoryText } from '@/lib/teacher-directory-presentation';

export function TeacherPhotoPicker({ photos, selected, limit, label, recommendation, photoMeta, onUpload, onChange, primaryId, onPrimary, onRemove }: {
  photos: DirectoryImage[];
  selected: number[];
  limit: number;
  label: string;
  recommendation: string;
  photoMeta?: TeacherPhotoMeta;
  onUpload?: () => void;
  onChange: (ids: number[]) => void;
  primaryId?: number;
  onPrimary?: (id: number) => void;
  onRemove?: (id: number) => void;
}) {
  const t = useT();
  const meta = useTeacherPhotoMeta(photos, photoMeta);
  const single = limit === 1;
  const selectedSet = new Set(selected);
  const pool = new Map(photos.map(photo => [photo.id, photo]));
  const ordered = [...selected.flatMap(id => pool.get(id) ?? []), ...photos.filter(photo => !selectedSet.has(photo.id))];
  const move = (index: number, delta: -1 | 1) => {
    const next = [...selected];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    onChange(next);
  };
  const labels = { portrait: t('竖图', 'Portrait'), square: t('方图', 'Square'), landscape: t('横图', 'Landscape') };
  return <div className="card-photo-manager">
    {recommendation && <p className="card-photo-spec">{recommendation}</p>}
    <div className="card-photo-strip" role="group" aria-label={label}>
      <button type="button" className="card-photo-upload" disabled={!onUpload || !single && selected.length >= limit} onClick={onUpload}>
        <ImagePlus size={18} aria-hidden />{single ? t('上传封面', 'Upload a cover') : t('上传照片', 'Upload photos')}
      </button>
      {ordered.map((photo, index) => {
        const picked = selectedSet.has(photo.id);
        const photoLabel = localDirectoryText(photo.captionZh, photo.captionEn) || t(`照片 ${index + 1}`, `Photo ${index + 1}`);
        const orientation = meta[photo.id] && labels[photoOrientation(meta[photo.id])];
        return <div className="card-photo-item" key={photo.id}>
          <button type="button" className="card-photo-choice" aria-label={photoLabel} aria-pressed={picked}
            disabled={!single && !picked && selected.length >= limit}
            onClick={() => onChange(picked ? selected.filter(id => id !== photo.id) : single ? [photo.id] : [...selected, photo.id])}>
            <img src={photo.url} alt="" />{picked && <Check size={15} aria-hidden />}
          </button>
          {onRemove && <button type="button" className="card-photo-delete platform-button"
            aria-label={t(`删除图库照片：${photoLabel}`, `Delete photo from library: ${photoLabel}`)}
            onClick={event => { event.stopPropagation(); onRemove(photo.id); }}><Trash2 size={13} aria-hidden /></button>}
          {orientation && <span className="card-photo-orientation">{orientation}</span>}
          {picked && !single && <div className="card-photo-order">
            <button type="button" className="platform-text-button" disabled={index === 0} onClick={() => move(index, -1)}
              aria-label={t(`前移${photoLabel}`, `Move ${photoLabel} earlier`)}><ChevronLeft size={14} aria-hidden /></button>
            {onPrimary && <button type="button" className="platform-text-button" aria-pressed={primaryId === photo.id} onClick={() => onPrimary(photo.id)}
              aria-label={t(`将${photoLabel}设为主图`, `Make ${photoLabel} the default photo`)}><Star size={14} aria-hidden /></button>}
            <button type="button" className="platform-text-button" disabled={index === selected.length - 1} onClick={() => move(index, 1)}
              aria-label={t(`后移${photoLabel}`, `Move ${photoLabel} later`)}><ChevronRight size={14} aria-hidden /></button>
          </div>}
        </div>;
      })}
    </div>
  </div>;
}
