'use client';

import type { CSSProperties } from 'react';
import { Eraser, Trash2, Undo2 } from '@app-foundation/icons/lucide';
import { VideoCropSelection } from '@cuberoot/timer-ui/video/crop-selection';
import type { VideoImageTransform } from '@cuberoot/timer-ui/video/image-tools';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import type { SourceCrop } from '@/lib/video-recon/engine/source-crop';

export function ExclusionTools({ selecting, count, onToggle, onUndo, onClear }: {
  selecting: boolean;
  count: number;
  onToggle: () => void;
  onUndo: () => void;
  onClear: () => void;
}) {
  const t = useT();
  const exclude = t('排除区域', 'Exclude area');
  const undo = t('撤销上一次排除', 'Undo last exclusion');
  const clear = t('清空排除区域', 'Clear all exclusions');
  return <div className="fc-exclusion-tools">
    <Tooltip content={t('拖框排除不参与识别的区域', 'Drag a box to exclude an area from recognition')}>{tip =>
      <button {...tip} type="button" className="video-image-tool" aria-label={exclude} aria-pressed={selecting} onClick={onToggle}>
        <Eraser size={16} aria-hidden />
      </button>
    }</Tooltip>
    {count > 0 && <Tooltip content={undo}>{tip =>
      <button {...tip} type="button" className="video-image-tool" aria-label={undo} onClick={onUndo}>
        <Undo2 size={16} aria-hidden />
      </button>
    }</Tooltip>}
    {count > 1 && <Tooltip content={clear}>{tip =>
      <button {...tip} type="button" className="video-image-tool fc-clear-exclusions" aria-label={clear} onClick={onClear}>
        <Trash2 size={16} aria-hidden />
      </button>
    }</Tooltip>}
  </div>;
}

function rectStyle({ x, y, width, height }: SourceCrop): CSSProperties {
  return { left: `${x * 100}%`, top: `${y * 100}%`, width: `${width * 100}%`, height: `${height * 100}%` };
}

/** Keep saved boxes in original video coordinates, even when the user draws on a cropped frame. */
export function ExclusionOverlay({ areas, selecting, style, transform, crop = { x: 0, y: 0, width: 1, height: 1 }, onAdd, onCancel }: {
  areas: SourceCrop[];
  selecting: boolean;
  style: CSSProperties;
  transform: VideoImageTransform;
  crop?: SourceCrop;
  onAdd: (area: SourceCrop) => void;
  onCancel: () => void;
}) {
  const t = useT();
  return <div className="fc-exclusions" style={style}>
    {areas.map((area, i) => <div key={i} className="fc-excluded-area" style={rectStyle(area)} />)}
    {selecting && <div className="fc-exclusion-selection" style={rectStyle(crop)}>
      <VideoCropSelection hint={t('框选要排除的区域', 'Select an area to exclude')} transform={transform} onCancel={onCancel}
        onSelect={({ left, top, right, bottom }) => onAdd({
          x: crop.x + left * crop.width, y: crop.y + top * crop.height,
          width: (right - left) * crop.width, height: (bottom - top) * crop.height,
        })} />
    </div>}
  </div>;
}
