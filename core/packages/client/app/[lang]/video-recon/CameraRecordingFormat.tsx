import { type CSSProperties, type RefObject, useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { ClearButton } from '@/components/ClearButton';
import { Zap, ZapOff } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { cameraFormatLabels, fallbackRecordingHeight, recordingHeightLabel, recordingHeights, recordingRates } from '@cuberoot/timer-ui/video/recording-formats';
import { rememberRecordingFormat } from '@/lib/video-recon/engine/camera-source';
import { nativeRecordingFormats, type NativeRecordingFormat } from '@/lib/video-recon/engine/native-review-camera';
import { cameraZoomRange } from '@/lib/video-recon/engine/camera-zoom';
import { bindTrackpadZoom } from '@/lib/cube-trackpad';
import './camera-format.css';

type LensSettings = MediaTrackSettings & { zoom?: number; torch?: boolean };
type LensCapabilities = MediaTrackCapabilities & { torch?: boolean | boolean[] };

export function CameraRecordingFormat({ track, disabled, onChanging, nativeFormat, onNativeFormat, changeLens = action => action(), zoomOnly, preview, digitalZoom, onDigitalZoom }: {
  changeLens?(change: () => Promise<void>): Promise<void>; zoomOnly?: boolean;
  nativeFormat?: NativeRecordingFormat; onNativeFormat?(format?: NativeRecordingFormat): void;
  track: MediaStreamTrack; disabled: boolean; onChanging(value: boolean): void;
  preview?: RefObject<HTMLVideoElement | null>; digitalZoom?: number; onDigitalZoom?(value: number): void;
}) {
  const t = useT();
  const labels = cameraFormatLabels(t);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [rejected, setRejected] = useState<string[]>([]);
  const [settings, setSettings] = useState<LensSettings>(() => track.getSettings());
  const { width = 0, height = 0, frameRate = 0, zoom = digitalZoom ?? 1, torch = false } = settings;
  const initialHeight = useRef(Math.min(width, height));
  const size = nativeFormat?.height ?? Math.min(width, height);
  const fps = nativeFormat?.rate ?? Math.round(frameRate);
  const front = settings.facingMode === 'user';
  const [nativePairs, setNativePairs] = useState<string[]>([]);
  useEffect(() => {
    if (!onNativeFormat) return;
    let active = true;
    nativeRecordingFormats(front).then(pairs => { if (active) setNativePairs(pairs); }).catch(() => {});
    return () => { active = false; };
  }, [front, onNativeFormat]);
  const caps: LensCapabilities = track.getCapabilities?.() ?? {};
  const hardwareZoom = cameraZoomRange(track);
  const range = hardwareZoom ?? (digitalZoom !== undefined ? { min: 1, max: 5, step: undefined } : undefined);
  const pinch = useRef<{ start: number; target?: number; applying?: Promise<void>; active: boolean }>({ start: 1, active: false });
  const gestureZoom = useEffectEvent((factor: number, begin: boolean) => {
    const state = pinch.current;
    if (disabled || open || nativeFormat || !range || pending.current) { state.target = undefined; return; }
    if (begin && !state.applying) state.start = hardwareZoom ? (track.getSettings() as LensSettings).zoom ?? zoom : zoom;
    state.start = Math.min(range.max, Math.max(range.min, state.start * factor));
    if (!hardwareZoom) { onDigitalZoom?.(state.start); return; }
    const step = range.step;
    state.target = step ? Math.min(range.max, range.min + Math.round((state.start - range.min) / step) * step) : state.start;
    if (state.applying) return;
    if (Math.abs(((track.getSettings() as LensSettings).zoom ?? 1) - state.target) < 0.001) {
      state.target = undefined;
      return;
    }
    state.applying = (async () => {
      try {
        // Keep only the newest request while the camera applies constraints.
        while (state.active && state.target !== undefined && track.readyState === 'live' && !pending.current) {
          const target = state.target;
          state.target = undefined;
          if (Math.abs(((track.getSettings() as LensSettings).zoom ?? 1) - target) < 0.001) continue;
          await track.applyConstraints(lensConstraints(track.getConstraints(), { zoom: target }));
          if (state.active) setSettings(track.getSettings());
        }
      } catch { state.target = undefined; }
    })().finally(() => { state.applying = undefined; });
  });
  const gestureEnabled = !!range && !nativeFormat && !disabled && !open;
  useEffect(() => {
    const surface = preview?.current?.parentElement;
    if (!surface || !gestureEnabled) return;
    const state = pinch.current;
    state.active = true;
    const unbind = bindCameraPinch(surface, (factor, begin) => gestureZoom(factor, begin));
    return () => { state.active = false; state.target = undefined; unbind(); };
  }, [gestureEnabled, preview, track]);
  const label = (value: number) => recordingHeightLabel(value, t);
  const close = () => { setOpen(false); trigger.current?.focus(); };
  useEffect(() => {
    if (!open) return;
    const embedded = window.parent !== window && !!sheet.current?.closest('.timer-video-embedded');
    if (embedded) window.parent.postMessage({ type: 'cuberoot:video-review:format', open: true }, '*');
    const panel = sheet.current;
    panel?.querySelector('button')?.focus({ preventScroll: true });
    const page = panel?.closest<HTMLElement>('[data-viewfinder]');
    const syncHeight = () => { if (panel && page) page.style.setProperty('--camera-sheet-height', panel.offsetHeight + 'px'); };
    syncHeight();
    const observer = new ResizeObserver(syncHeight);
    if (panel) observer.observe(panel);
    const outside = (event: MouseEvent) => {
      if (event.target instanceof Node && !sheet.current?.contains(event.target) && !trigger.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopImmediatePropagation(); event.preventDefault(); close(); }
    };
    const hostBack = (event: MessageEvent) => {
      if (event.source === window.parent && event.data?.type === 'cuberoot:video-review:close-format') close();
    };
    if (embedded) window.addEventListener('message', hostBack);
    document.addEventListener('click', outside);
    document.addEventListener('keydown', escape, true);
    return () => {
      if (embedded) window.parent.postMessage({ type: 'cuberoot:video-review:format', open: false }, '*');
      window.removeEventListener('message', hostBack);
      observer.disconnect();
      page?.style.removeProperty('--camera-sheet-height');
      document.removeEventListener('click', outside);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open]);
  function available(h: number, rate: number) {
    const { width: w, height: d, frameRate: f } = caps;
    const currentHeight = Math.min(width, height);
    const boundedSize = w?.max && d?.max
      ? h <= Math.min(w.max, d.max) && Math.round(h * 16 / 9) <= Math.max(w.max, d.max)
      : h <= Math.max(currentHeight, initialHeight.current);
    const currentRate = Math.round(frameRate);
    const boundedRate = f?.max ? rate <= f.max + .5 && rate >= (f.min ?? 0) - .5 : rate === currentRate;
    return (boundedSize || h === currentHeight) && boundedRate && !rejected.includes(`${h}/${rate}`);
  }
  function supported(h: number, rate: number) {
    return nativePairs.includes(`${h}/${rate}`) || available(h, rate);
  }
  async function apply(h: number, rate: number, lens?: { zoom: number } | { torch: boolean }, resolutionChange = false) {
    if (disabled || pending.current) return;
    pending.current = true;
    pinch.current.target = undefined;
    if (!zoomOnly) onChanging(true);
    setError('');
    await pinch.current.applying;
    const previous = track.getConstraints();
    try {
      if (!lens && nativePairs.includes(`${h}/${rate}`) &&
        (rate > 60 || h === 2160 && rate >= 60 || !available(h, rate))) {
        onNativeFormat?.({ height: h, rate, front, trackId: track.id });
        return;
      }
      if (lens) {
        await track.applyConstraints(lensConstraints(previous, lens));
      } else {
        const current = track.getSettings();
        const landscapeWidth = h === Math.min(current.width ?? 0, current.height ?? 0) ? Math.max(current.width ?? width, current.height ?? height) : Math.round(h * 16 / 9);
        const portrait = (current.width ?? width) < (current.height ?? height);
        const request = (w: number, d: number) => track.applyConstraints({ ...previous,
          width: { exact: w }, height: { exact: d }, frameRate: resolutionChange ? { ideal: rate } : { exact: rate } });
        try { await request(portrait ? h : landscapeWidth, portrait ? landscapeWidth : h); }
        catch (cause) {
          if (!(cause instanceof DOMException && cause.name === 'OverconstrainedError')) throw cause;
          await request(portrait ? landscapeWidth : h, portrait ? h : landscapeWidth);
        }
      }
      const actual: LensSettings = track.getSettings();
      if (lens ? ('zoom' in lens ? Math.abs((actual.zoom ?? 1) - lens.zoom) > .05 : !!actual.torch !== lens.torch) :
        Math.min(actual.width ?? 0, actual.height ?? 0) !== h || (!resolutionChange && Math.abs((actual.frameRate ?? 0) - rate) > .5)) {
        await track.applyConstraints(previous);
        throw new Error('Unsupported configuration');
      }
      if (!lens) {
        onNativeFormat?.(undefined);
        rememberRecordingFormat(h, Math.round(actual.frameRate ?? rate));
      }
    } catch (cause) {
      if (!lens && cause instanceof Error && (cause.name === 'OverconstrainedError' || cause.message === 'Unsupported configuration')) setRejected(values => [...values, `${h}/${rate}`]);
      setError(t('当前镜头不支持此设置', 'Unavailable on this camera'));
    } finally {
      setSettings(track.getSettings());
      pending.current = false;
      if (!zoomOnly) onChanging(false);
    }
  }
  const heights = Array.from(new Set([...recordingHeights, size]))
    .filter(h => h > 0 && (h === size || recordingRates.some(rate => supported(h, rate))));
  const rates = Array.from(new Set([...recordingRates, fps]))
    .filter(rate => rate > 0 && (rate === fps || supported(size, rate)));
  const apple = /Mac|iPhone|iPad|iPod/i.test(navigator.platform);
  const tablet = /iPad/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const visibleHeights = apple && heights.some(h => !fallbackRecordingHeight(h))
    ? heights.filter(h => h === size || !fallbackRecordingHeight(h)) : heights;
  const hasTorch = caps.torch === true || Array.isArray(caps.torch) && caps.torch.includes(true);
  const zooms = range
    ? Array.from(new Set([range.min, 1, 2, 3, 5])).filter(z => z >= range.min && z <= range.max &&
      (!range.step || Math.abs((z - range.min) / range.step - Math.round((z - range.min) / range.step)) < 0.001)).sort((a, b) => a - b)
    : [];
  const selectedZoom = zooms.reduce<number | undefined>((closest, value) => closest === undefined || Math.abs(value - zoom) < Math.abs(closest - zoom) ? value : closest, undefined);
  return <>
    {!zoomOnly && <div className="camera-format-trigger" data-apple={apple || undefined} data-tablet={tablet || undefined}>
      {hasTorch && !nativeFormat && <button className="camera-format-control" type="button" disabled={disabled} aria-pressed={torch} aria-label={t('补光灯', 'Torch')}
        onClick={() => void apply(size, fps, {torch: !torch})}>{torch ? <Zap /> : <ZapOff />}</button>}
      <button className="camera-format-control" type="button" ref={trigger} aria-label={labels.title} aria-expanded={open} aria-controls={id} disabled={disabled}
        onClick={() => { setOpen(!open); setError(''); }}><span>{label(size)}</span><small>{fps}</small></button>
    </div>}
    {zooms.length > 0 && !nativeFormat && <div className="camera-zooms" role="group" aria-label={t('变焦', 'Zoom')}>
      {zooms.map(z => <button className="camera-format-control" type="button" key={z} aria-label={`${z}×`} aria-pressed={selectedZoom === z} disabled={disabled}
        onClick={() => hardwareZoom ? void changeLens(() => apply(size, fps, { zoom: z })) : onDigitalZoom?.(z)}>
        {selectedZoom === z ? `${Number(zoom.toFixed(1))}×` : z === .5 ? '.5' : z}</button>)}
    </div>}
    <div id={id} ref={sheet} className="camera-format-sheet" data-open={open} inert={!open} aria-hidden={!open} style={{ '--format-columns': Math.max(visibleHeights.length, rates.length, 1) } as CSSProperties} role={open ? "dialog" : undefined} aria-label={labels.title}>
      <header><ClearButton variant="standalone" className="camera-format-control" ariaLabel={labels.close} onClick={close} />
        <span>{labels.title}</span></header>
      <div className="camera-format-row" role="group" aria-label={labels.resolution}>
        <span>{labels.resolution}</span>
        {visibleHeights.map(h => <button className="camera-format-control" type="button" key={h} disabled={disabled || !recordingRates.some(rate => supported(h, rate))}
          aria-pressed={size === h} onClick={() => {
            const rates = recordingRates.filter(rate => supported(h, rate));
            const nextRate = rates.filter(rate => rate <= fps).pop() ?? rates[0];
            if (nextRate) void apply(h, nextRate, undefined, true);
          }}>{label(h)}</button>)}
      </div>
      <div className="camera-format-row" role="group" aria-label={labels.frameRate}>
        <span>{labels.frameRate}</span>
        {rates.map(rate => {
          return <button className="camera-format-control" type="button" key={rate} disabled={disabled}
            aria-pressed={fps === rate} onClick={() => void apply(size, rate)}><span className="camera-format-rate">{rate}</span></button>;
        })}
      </div>
      {error && <p className="camera-format-message" role="status">{error}</p>}
    </div>
    {!open && error && <span className="camera-format-error" role="status">{error}</span>}
  </>;
}

function lensConstraints(previous: MediaTrackConstraints, lens: { zoom: number } | { torch: boolean }): MediaTrackConstraints {
  const key = ('zoom' in lens ? 'zoom' : 'torch') as keyof MediaTrackConstraintSet;
  const next = { ...previous };
  delete next[key];
  next.advanced = [...(previous.advanced ?? []).map(existing => {
    const copy = { ...existing };
    delete copy[key];
    return copy;
  }), lens as MediaTrackConstraintSet];
  return next;
}

function bindCameraPinch(surface: HTMLElement, zoom: (factor: number, begin: boolean) => void) {
  let distance = 0;
  let trackpadTime = -Infinity;
  const isPreview = (event: Event) => event.target instanceof HTMLElement && event.target.hasAttribute('data-camera-zoom');
  const touch = (event: TouchEvent) => {
    if (!isPreview(event) || event.touches.length !== 2) { distance = 0; return; }
    const [first, second] = [event.touches[0], event.touches[1]];
    const span = Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
    if (!span) return;
    event.preventDefault();
    zoom(distance ? span / distance : 1, !distance);
    distance = span;
  };
  const reset = () => { distance = 0; };
  surface.addEventListener('touchstart', touch, { passive: false });
  surface.addEventListener('touchmove', touch, { passive: false });
  surface.addEventListener('touchend', reset);
  surface.addEventListener('touchcancel', reset);
  const unbindTrackpad = Array.from(surface.querySelectorAll<HTMLElement>('[data-camera-zoom]'), preview =>
    bindTrackpadZoom(preview, factor => {
      if (distance) return;
      const now = performance.now();
      zoom(factor, now - trackpadTime > 180);
      trackpadTime = now;
    }, () => {}));
  return () => {
    unbindTrackpad.forEach(unbind => unbind());
    surface.removeEventListener('touchstart', touch);
    surface.removeEventListener('touchmove', touch);
    surface.removeEventListener('touchend', reset);
    surface.removeEventListener('touchcancel', reset);
  };
}
