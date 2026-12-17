import { useEffect, useRef, useState } from 'react';
import { MathUtils, PerspectiveCamera, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { CompactSelect } from '@/components/CompactSelect';
import { handScene } from '../hand/handScene';
import type { HandsLoadState } from '../engine/hands/handsRig';
import type { StickeringMaskFn } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import type { Plan } from './search';
import { sequence } from './sequence';

type Phase = HandsLoadState['hands'] | 'webgl' | 'unavailable';
const views = {
  perspective: [.55, .68, 1], front: [0, .22, 1], left: [-1, .45, .42],
  right: [1, .45, .42], top: [0, 1, .001], back: [0, .25, -1],
} as const;
type Angle = keyof typeof views;

function mount(canvas: HTMLCanvasElement, report: (phase: Phase) => void, initialAlg?: string) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const camera = new PerspectiveCamera(31, 1, 1, 12000);
  const controls = new OrbitControls(camera, canvas);
  controls.zoomToCursor = true;
  controls.screenSpacePanning = true;
  controls.minDistance = 165;
  controls.maxDistance = 5800;
  const { scene, rig, cube, prepare, shading, light } = handScene(camera);
  const player = sequence(cube, rig, initialAlg);
  shading.isolated.value = false;
  shading.padWarmth.value = .35;
  light(0);
  let frame = 0, fitDistance = 0, ready = false;
  let current: { plan: Plan; position: number } | undefined;
  function draw() {
    frame = 0;
    if (ready) renderer.render(scene, camera);
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function pose(plan: Plan, position: number) {
    if (ready && current?.plan === plan && current.position === position) return;
    current = { plan, position };
    if (!ready) return;
    const ok = player.sample(plan, position);
    report(ok ? 'ready' : 'unavailable');
    invalidate();
  }
  function advance(dt: number) {
    if (!current || !ready) return;
    const position = player.advance(current.plan, current.position, dt);
    if (position === null) {
      report('unavailable');
      return;
    }
    current.position = position;
    // A hand can still be in motion while the playhead waits at a layer boundary.
    if (frame) cancelAnimationFrame(frame);
    draw();
    return position;
  }
  function reset(view: Angle) {
    controls.target.set(0, 0, 0);
    camera.position.fromArray(views[view]).normalize().multiplyScalar(fitDistance);
    controls.update();
    invalidate();
  }
  function fit() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const prev = fitDistance;
    fitDistance = Math.max(429, 833 / camera.aspect) / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)));
    if (!prev) reset('perspective');
    else {
      camera.position.sub(controls.target).multiplyScalar(fitDistance / prev).add(controls.target);
      controls.update();
      invalidate();
    }
  }
  controls.addEventListener('change', invalidate);
  const observer = new ResizeObserver(fit);
  observer.observe(canvas);
  fit();
  const unsubscribe = rig.subscribeLoadState(() => {
    const phase = rig.getLoadState().hands;
    if (ready) return;
    report(phase);
    if (phase !== 'ready') return;
    prepare();
    if (current && !player.sample(current.plan, current.position)) report('unavailable');
    ready = true;
    invalidate();
  });
  return { pose, advance, reset, appearance(hint: boolean, mask: StickeringMaskFn | null) {
    cube.instancedRenderer.hint = hint;
    cube.instancedRenderer.setStickering(mask);
    invalidate();
  }, dispose() {
    unsubscribe();
    observer.disconnect();
    controls.dispose();
    cancelAnimationFrame(frame);
    player.release();
    rig.dispose();
    cube.dispose();
    renderer.dispose();
  } };
}

export function Stage({ plan, position, speed, onAdvance, onReady, initialAlg, hint = false, mask = null, playbackRun }: {
  initialAlg?: string;
  hint?: boolean;
  mask?: StickeringMaskFn | null;
  playbackRun?: number;
  plan: Plan; position: number; speed: number;
  onAdvance(position: number, playing: boolean): void;
  onReady?(ready: boolean): void;
}) {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<ReturnType<typeof mount> | null>(null);
  const [view, setView] = useState<Angle>('perspective');
  const [phase, setPhase] = useState<Phase>('loading');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    try { viewer.current = mount(canvas.current!, setPhase, initialAlg); }
    catch { setPhase('webgl'); }
    return () => { viewer.current?.dispose(); viewer.current = null; };
  }, [attempt, initialAlg]);
  useEffect(() => {
    if (initialAlg !== undefined) viewer.current?.appearance(hint, mask);
  }, [hint, mask, attempt, initialAlg]);
  const cursor = useRef({ position, onAdvance });
  useEffect(() => {
    cursor.current = { position, onAdvance };
    if (!speed) viewer.current?.pose(plan, position);
  }, [plan, position, speed, onAdvance, attempt, initialAlg]);
  useEffect(() => {
    if (!speed || phase !== 'ready') return;
    const stage = viewer.current!;
    stage.pose(plan, cursor.current.position);
    let frame = 0, previous = performance.now();
    function tick(now: number) {
      const dt = Math.max(0, Math.min(now - previous, 32)) * speed;
      previous = now;
      const pos = stage.advance(dt);
      if (pos === undefined) return;
      const playing = pos < plan.steps.length;
      cursor.current.onAdvance(pos, playing);
      if (playing) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [plan, speed, phase, attempt, initialAlg, playbackRun]);
  useEffect(() => { onReady?.(phase === 'ready'); }, [phase, onReady]);
  const names = {
    perspective: t('右前方', 'Front right'), left: t('左侧', 'Left'), top: t('俯视', 'Top'),
    front: t('正面', 'Front'), right: t('右侧', 'Right'), back: t('背面', 'Back'),
  };
  const failed = phase === 'error' || phase === 'webgl';
  function changeView(next: Angle) {
    setView(next);
    viewer.current?.reset(next);
  }
  return <div className="ft-scene">
    <canvas ref={canvas} aria-label={t('双手指法演示', '3D finger trick demonstration')} onDoubleClick={() => changeView(view)} />
    <div className="ft-view">
      <CompactSelect ariaLabel={t('视角', 'View')} label={names[view]} value={view} onChange={changeView}
        items={(Object.keys(names) as Angle[]).map(value => ({ value, label: names[value] }))} />
      <button data-finger-control data-ft-button onClick={() => changeView('perspective')} title={t('重置视角', 'Reset view')}><RotateCcw size={16}/></button>
    </div>
    {phase !== 'ready' && <div className="ft-loading" role="status">
      {failed ? t('无法加载三维手模', 'Could not load the hands') : phase === 'unavailable'
        ? t('该起手无法演示这一步，请切换指法', 'Cannot preview this stroke. Try another finger trick.')
        : t('正在加载双手…', 'Loading hands…')}
      {failed && <button data-finger-control data-ft-button onClick={() => retry(n => n + 1)}>{t('重试', 'Retry')}</button>}
    </div>}
  </div>;
}
