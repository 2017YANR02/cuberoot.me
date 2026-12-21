import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';
import { Sun } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';

type Point = { x: number; y: number };
type Metering = { pointsOfInterest?: Point[]; focusMode?: string; exposureMode?: string; exposureCompensation?: number };
type Capabilities = { focusMode?: string[]; exposureMode?: string[]; exposureCompensation?: MediaSettingsRange };
type Target = Point & { id: number; locked: boolean; bias: number; sliding: boolean };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

// The browser may silently ignore advanced constraints. Only show controls for reported settings.
export function CameraFocus({ track, preview, canvas, zoom }: {
  track: MediaStreamTrack; preview: RefObject<HTMLVideoElement | null>; canvas: RefObject<HTMLCanvasElement | null>; zoom: number;
}) {
  const t = useT();
  const [target, setTarget] = useState<Target>();
  const readZoom = useEffectEvent(() => zoom);
  const [frame, setFrame] = useState<{ width: number; height: number; aspect: number }>();
  const overlay = useRef<HTMLDivElement>(null);
  const caps = track.getCapabilities?.() as Capabilities | undefined;
  const range = caps?.exposureCompensation;
  const min = Math.max(-3, range?.min ?? 0), max = Math.min(3, range?.max ?? 0);
  const step = range?.step || 0.1;
  const canLock = !!caps?.focusMode?.includes('single-shot') && !!caps.exposureMode?.includes('single-shot')
    && caps.focusMode.includes('continuous') && caps.exposureMode.includes('continuous');
  const canSlide = min < max && 'exposureCompensation' in track.getSettings();
  useEffect(() => {
    const video = preview.current, crop = canvas.current, layer = overlay.current;
    if (!video || !crop || !layer || !('pointsOfInterest' in track.getSettings() ||
        (navigator.mediaDevices?.getSupportedConstraints?.() as { pointsOfInterest?: boolean } | undefined)?.pointsOfInterest)) return;
    const measure = () => {
      const { width, height } = layer.getBoundingClientRect();
      setFrame({ width, height, aspect: video.videoWidth / video.videoHeight });
    };
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : undefined;
    observer?.observe(layer);
    video.addEventListener('resize', measure);
    const elements: HTMLElement[] = [video, crop];
    let generation = 0, timer = 0, dragging = false;
    let selection: Target | undefined;
    let down: (Point & { id: number; bias: number; moved: boolean; held: boolean }) | undefined;
    let pending: Metering | undefined, applying = false, disposed = false;
    const render = (value?: Target) => { selection = value; setTarget(value); };
    const apply = async (value: Metering) => {
      pending = value;
      if (applying) return;
      applying = true;
      while (pending && !disposed) {
        const update: Metering = pending;
        pending = undefined;
        const id = generation;
        try {
          const previous = track.getConstraints();
          const advanced = (previous.advanced ?? []).filter(entry => !('pointsOfInterest' in entry));
          await track.applyConstraints({ ...previous, advanced: [...advanced, update as MediaTrackConstraintSet] });
          if (disposed || generation !== id || !selection) continue;
          const actual = track.getSettings() as Metering;
          const point = actual.pointsOfInterest?.[0], expected = update.pointsOfInterest![0];
          if (!point || Math.hypot(point.x - expected.x, point.y - expected.y) > .02) { render(); continue; }
          render({ ...selection, locked: actual.focusMode === 'single-shot' && actual.exposureMode === 'single-shot',
            bias: actual.exposureCompensation ?? 0, sliding: dragging });
        } catch { if (!disposed && generation === id) render(); }
      }
      applying = false;
    };
    let settings: Metering = {};
    function choose(hold: boolean) {
      if (!down || down.moved || !video || !layer || !video.videoWidth || !video.videoHeight) return;
      down.held = hold;
      measure();
      const zoom = readZoom();
      const rect = (zoom > 1 && crop ? crop : video).getBoundingClientRect();
      const scale = Math.min(rect.width/video.videoWidth, rect.height/video.videoHeight);
      if (!scale) return;
      const dx = (down.x - rect.left - rect.width/2) / (scale * video.videoWidth);
      const dy = (down.y - rect.top - rect.height/2) / (scale * video.videoHeight);
      if (Math.max(Math.abs(dx), Math.abs(dy)) > .5) return;
      const x = .5 + dx / zoom, y = .5 + dy / zoom;
      down.bias = 0;
      selection = { id: ++generation, x, y, bias: 0, sliding: false, locked: false };
      const mode = hold && canLock ? 'single-shot' : 'continuous';
      settings = { pointsOfInterest: [{ x, y }],
        ...(canLock && { focusMode: mode, exposureMode: mode }), ...(canSlide && { exposureCompensation: 0 }) };
      void apply(settings);
    }
    function cancel() {
      window.clearTimeout(timer);
      down = undefined;
      dragging = false;
      if (selection?.sliding) render({ ...selection, sliding: false });
    }
    function start(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0 || down) { cancel(); return; }
      if (layer?.closest('.video-recon-page')?.querySelector('.camera-format-sheet[data-open=true]')) return;
      down = { x: event.clientX, y: event.clientY, bias: selection?.bias ?? 0, id: event.pointerId, moved: false, held: false };
      const el = event.currentTarget as HTMLElement;
      el.setPointerCapture?.(event.pointerId);
      timer = window.setTimeout(() => choose(true), 500);
    }
    function move(event: PointerEvent) {
      if (!down || event.pointerId !== down.id) return;
      const dx = event.clientX - down.x, dy = down.y - event.clientY;
      if (!down.moved && Math.hypot(dx, dy) > 6) {
        down.moved = true;
        window.clearTimeout(timer);
        dragging = canSlide && !!selection && Math.abs(dy) > Math.abs(dx);
      }
      if (!dragging || !selection) return;
      const bias = clamp(Math.round((down.bias + dy/48) / step) * step, min, max);
      if (settings.exposureCompensation === bias) return;
      settings = { ...settings, exposureCompensation: bias };
      void apply(settings);
    }
    function end(event: PointerEvent) {
      if (down?.id === event.pointerId && !down.held && !down.moved) choose(false);
      cancel();
    }
    const preventMenu = (event: Event) => event.preventDefault();
    for (const el of elements) {
      el.dataset.cameraFocus = '';
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', cancel);
      el.addEventListener('contextmenu', preventMenu);
    }
    return () => {
      disposed = true;
      observer?.disconnect();
      video.removeEventListener('resize', measure);
      window.clearTimeout(timer);
      for (const el of elements) {
        delete el.dataset.cameraFocus;
        el.removeEventListener('pointerdown', start);
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', end);
        el.removeEventListener('pointercancel', cancel);
        el.removeEventListener('contextmenu', preventMenu);
      }
    };
  }, [track, preview, canvas, canLock, canSlide, min, max, step]);
  const width = frame?.width ?? 0, height = frame?.height ?? 0, aspect = frame?.aspect || 1;
  const dx = ((target?.x ?? .5) - .5) * zoom, dy = ((target?.y ?? .5) - .5) * zoom;
  const x = clamp(width / 2 + dx * Math.min(width, height * aspect), 40, width - 40);
  const y = clamp(height / 2 + dy * Math.min(height, width / aspect), 40, height - 40);
  const offset = target ? -62 * target.bias / Math.max(.01, target.bias < 0 ? -min : max) : 0;
  return <div ref={overlay} className="camera-focus">
    {target && Math.max(Math.abs(dx), Math.abs(dy)) <= .5 && <div key={target.id} className="camera-focus-box" data-sliding={target.sliding} style={{ left: x, top: y }}>
      {canSlide && <span style={{ left: x + 72 > width ? -18 : 94, top: clamp(y, 78, height - 78) - y - 39 }}>
        <Sun aria-hidden size={22} fill="currentColor" style={{ top: 76 + offset }} />
      </span>}
    </div>}
    {target?.locked && <strong role="status">{t('自动曝光/自动对焦锁定', 'AE/AF LOCK')}</strong>}
  </div>;
}
