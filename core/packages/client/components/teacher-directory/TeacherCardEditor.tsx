'use client';

import { ImagePlus, X } from '@app-foundation/icons/lucide';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';

export function TeacherInlinePhotoControls({ label, onAdd, onRemove, otherCount }: {
  label: string; onAdd?: () => void; onRemove?: () => void; otherCount?: number;
}) {
  const t = useT();
  const removeLabel = t('移除此比例照片', 'Remove photo for this ratio');
  return <>
    {onAdd && <Tooltip content={otherCount
      ? t(`${label} · 另有 ${otherCount} 个尺寸已配图`, `${label} · ${otherCount} other slots have photos`) : label}>
      {trigger => <button {...trigger} type="button" className="platform-button" onClick={onAdd} aria-label={label}>
        <ImagePlus size={16} aria-hidden />{otherCount ? <span>+{otherCount}</span> : null}
      </button>}
    </Tooltip>}
    {onRemove && <Tooltip content={removeLabel}>
      {trigger => <button {...trigger} type="button" className="platform-button" onClick={onRemove} aria-label={removeLabel}>
        <X size={16} aria-hidden />
      </button>}
    </Tooltip>}
  </>;
}
