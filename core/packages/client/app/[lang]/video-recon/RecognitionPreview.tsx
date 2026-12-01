import { useEffect, useRef, useState } from 'react';
import { useT } from '@/hooks/useT';
import { setNativePreviewWindow } from '@/lib/video-recon/engine/native-review-camera';

const bounded = (value: number) => Math.max(0, Math.min(1, value));

export function RecognitionPreview({ attach, visible, native = false }: {
  attach: (canvas: HTMLCanvasElement | null) => void;
  visible: boolean;
  native?: boolean;
}) {
  const t = useT();
  const area = useRef<HTMLDivElement>(null);
  const tile = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const [position, place] = useState({ x: 0, y: 0.25 });
  useEffect(() => {
    if (!native || !visible || !tile.current || !area.current) return;
    const element = tile.current;
    const sync = () => setNativePreviewWindow(element.getBoundingClientRect());
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(element);
    observer.observe(area.current);
    return () => observer.disconnect();
  }, [native, visible, position]);
  useEffect(() => {
    if (native && visible) return () => setNativePreviewWindow(null);
  }, [native, visible]);

  return <div ref={area} className="recognition-preview-area">
    <div ref={tile} className="recognition-preview-tile" hidden={!visible} tabIndex={0} role="group"
      aria-label={t('识别小窗，可拖动或用方向键移动', 'Recognition preview. Drag or use arrow keys to move.')}
      style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%`,
        translate: `${-position.x * 100}% ${-position.y * 100}%` }}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.stopPropagation();
        const rect = event.currentTarget.getBoundingClientRect();
        drag.current = { id: event.pointerId, x: event.clientX - rect.left, y: event.clientY - rect.top };
        event.currentTarget.setPointerCapture(event.pointerId);
      }} onPointerMove={event => {
        const grip = drag.current;
        if (!grip || grip.id !== event.pointerId || !area.current) return;
        const bounds = area.current.getBoundingClientRect();
        const rect = event.currentTarget.getBoundingClientRect();
        place({ x: bounded((event.clientX - grip.x - bounds.left) / Math.max(1, bounds.width - rect.width)),
          y: bounded((event.clientY - grip.y - bounds.top) / Math.max(1, bounds.height - rect.height)) });
      }} onLostPointerCapture={() => { drag.current = null; }}
      onClick={event => event.stopPropagation()} onKeyDown={event => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        place(({ x, y }) => ({ x: bounded(x + (event.key === 'ArrowRight' ? .05 : event.key === 'ArrowLeft' ? -.05 : 0)),
          y: bounded(y + (event.key === 'ArrowDown' ? .05 : event.key === 'ArrowUp' ? -.05 : 0)) }));
      }}>
      <canvas ref={attach} className="timer-recognition-preview" />
    </div>
  </div>;
}
