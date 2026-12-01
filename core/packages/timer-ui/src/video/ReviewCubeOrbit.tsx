import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { RotateCcw } from 'lucide-react';
import { Tooltip } from '../Tooltip';
import { dragCubeView, nudgeCubeView, type CubeDragKind, type DragPoint } from './cube-drag';
import { multiply, type DisplayPose, type Quaternion } from './cube-replay-motion';
import { mountVideoThreeView, mountVideoCubingView, type VideoCubeViewEngine } from './cube-view-engines';
import type { VideoCubeEngine } from './timed-cubing-cube';
import './review-cube-orbit.css';
type Drag = { id: number; kind: CubeDragKind; start: DragPoint; view: Quaternion; x: number; y: number; radius: number };

export function ReviewCubeOrbit<P extends DisplayPose>({engine,onEngineChange,solidFoundation=false,t,pose,live=false,clockFps,sourceTimestamp,
  reviewPlayback,sample,transitionFor,transitionMs=0,orientation,setOrientation,openingView}: {
  engine: VideoCubeEngine; onEngineChange(engine: VideoCubeEngine): void; solidFoundation?: boolean;
  t(zh:string,en:string): string; pose?: P; live?: boolean; clockFps:number; sourceTimestamp:number;
  reviewPlayback?: {playing:boolean;readTime(now:number):number}; sample?: (frame:number)=>P|undefined;
  transitionFor?: (from:P,to:P)=>{sample(progress:number):P}; transitionMs?:number;
  orientation: Quaternion; setOrientation(q:Quaternion):void; openingView:Quaternion;
}) {
  const resetLabel = t('重置视角', 'Reset view');
  const readPlaybackTime=reviewPlayback?.readTime;
  const reviewPlaying=reviewPlayback?.playing ?? false;
  const engineHost = useRef<HTMLDivElement>(null);
  const renderer = useRef<VideoCubeViewEngine | null>(null);
  const rendered = useRef<P | undefined>(undefined);
  const previousTimestamp = useRef<number | undefined>(undefined);
  const drag = useRef<Drag | null>(null);
  const view = useRef(orientation);
  const [engineState, setEngineState] = useState<{ engine: typeof engine; ready: boolean }>();
  const [retry, setRetry] = useState(0);
  const ready = engineState?.engine === engine && engineState.ready;
  const unavailable = engineState?.engine === engine && !engineState.ready;
  function draw() {
    if (!renderer.current) return;
    const current = rendered.current;
    renderer.current.draw(current ? { ...current, rotation: multiply(view.current, current.rotation) } : undefined);
  }

  useEffect(() => {
    const host = engineHost.current;
    if (!host) return;
    const abort = new AbortController();
    const mount = engine === 'three' ? mountVideoThreeView : mountVideoCubingView;
    setEngineState(undefined);
    void mount(host, abort.signal).then(instance => {
      if (abort.signal.aborted) { instance.dispose(); return; }
      renderer.current = instance;
      draw();
      setEngineState({ engine, ready: true });
    }).catch(() => {
      if (abort.signal.aborted) return;
      renderer.current?.dispose();
      renderer.current = null;
      setEngineState({ engine, ready: false });
    });
    return () => {
      abort.abort();
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, [engine, retry]);

  useEffect(() => {
    if (ready) renderer.current?.setSolidFoundation?.(solidFoundation);
  }, [ready, solidFoundation]);

  useEffect(() => {
    view.current = orientation;
    draw();
  }, [orientation]);

  useEffect(() => {
    if (!reviewPlaying || !readPlaybackTime || !sample || !ready) return;
    let lastTime: number | undefined;
    let animation = requestAnimationFrame(function tick(now) {
      const time = readPlaybackTime!(now);
      if (time !== lastTime) {
        lastTime = time;
        rendered.current = sample!(time * clockFps);
        draw();
      }
      animation = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(animation);
  }, [reviewPlaying, readPlaybackTime, sample, clockFps, ready]);

  useEffect(() => {
    if (reviewPlaying && sample) return;
    const previous = rendered.current;
    const adjacent = previousTimestamp.current !== undefined && Math.abs(sourceTimestamp - previousTimestamp.current) <= 0.15;
    previousTimestamp.current = sourceTimestamp;
    if (readPlaybackTime || !previous || !pose || !adjacent) {
      rendered.current = pose;
      draw();
      return;
    }
    if (!transitionFor) { rendered.current = pose; draw(); return; }
    const transition = transitionFor(previous, pose);
    const start = performance.now();
    const duration = transitionMs;
    let animation = requestAnimationFrame(function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      rendered.current = transition.sample(progress);
      draw();
      if (progress < 1) animation = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(animation);
  }, [pose, sourceTimestamp, transitionMs, transitionFor, reviewPlaying, readPlaybackTime, sample]);

  function beginDrag(event: PointerEvent<HTMLDivElement>) {
    if (!pose || !ready || !event.isPrimary || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const radius = Math.min(rect.width, rect.height) * 0.42;
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const start: DragPoint = [(event.clientX - x) / radius, (event.clientY - y) / radius];
    drag.current = { id: event.pointerId, kind: Math.hypot(...start) >= 0.85 ? 'roll' : 'orbit', start, view: orientation, x, y, radius };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    event.preventDefault();
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const point: DragPoint = [(event.clientX - current.x) / current.radius, (event.clientY - current.y) / current.radius];
    setOrientation(dragCubeView(current.view, current.start, point, current.kind));
  }

  return <div className="video-recon-orbit">
      <div className="video-recon-orbit-interaction" tabIndex={pose && ready ? 0 : -1} role="application"
        aria-label={t('调整魔方视角', 'Adjust cube view')}
        aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Q E"
        onPointerDown={beginDrag} onPointerMove={moveDrag} onLostPointerCapture={() => { drag.current = null; }}
        onKeyDown={event => {
          if (!pose || !ready || event.altKey || event.ctrlKey || event.metaKey) return;
          const next = nudgeCubeView(orientation, event.key, event.shiftKey);
          if (!next) return;
          event.preventDefault();
          event.stopPropagation();
          setOrientation(next);
        }}>
        <div className="video-recon-cube-renderer" ref={engineHost} data-engine={engine}
          role="img" aria-label={t('复盘的三维魔方', 'Reconstructed 3D cube')} aria-hidden={!pose || !ready} />
        {pose && ready && <span className="video-recon-roll-ring" aria-hidden="true" />}
        {!pose && !live && <p>{t('此帧暂无复盘状态', 'No reconstructed cube state for this frame')}</p>}
        {(live || pose) && (!ready || !pose) && (unavailable
          ? <div className="video-recon-orbit-status" role="status">
            <p>{t('无法加载此渲染引擎。', 'Could not load this rendering engine.')}</p>
            <button type="button" className="btn-secondary" onClick={() => setRetry(value => value + 1)}>{t('重试', 'Retry')}</button>
          </div>
          : <>
            <span className="skeleton-block video-recon-orbit-shimmer" aria-hidden />
            <span className="sr-only" role="status">{t('正在加载三维魔方…', 'Loading the 3D cube…')}</span>
          </>)}
      </div>
      <select className="video-recon-orbit-engine" aria-label={t('渲染引擎', 'Rendering engine')}
        value={engine} onChange={event => onEngineChange(event.currentTarget.value as VideoCubeEngine)}>
        <option value="three">cuberoot.js</option>
        <option value="cubing">cubing.js</option>
      </select>
      {pose && ready && <Tooltip content={resetLabel}>{tip =>
        <button {...tip} type="button" className="playback-bar-btn video-recon-orbit-reset"
          aria-label={resetLabel} onClick={() => setOrientation(openingView)}>
          <RotateCcw size={16} aria-hidden="true" />
        </button>
      }</Tooltip>}
    </div>;
}
