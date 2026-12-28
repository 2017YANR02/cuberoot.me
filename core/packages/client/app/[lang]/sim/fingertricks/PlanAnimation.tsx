import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { CompactSelect } from '@/components/CompactSelect';
import { useBackViewMotion, resolveBackViewOptions } from '@/components/PlaybackBar';
import { mountSimWorld } from '@/components/sim-embed/mountSimWorld';
import { attachEmbeddedSimInteraction } from '@/components/sim-embed/attachEmbeddedSimInteraction';
import { useMembership } from '@/hooks/useMembership';
import { useFingerT as useT } from './finger-locale';
import { simSpeedToTps } from '@/lib/sim_timing';
import { SimAnimationPanel, SimBackViewButton, SimFullscreenButton, SimPlaybackControls, layoutSimOverlay, swapSimView } from '../SimAnimationPanel';
import { applySettings, DEFAULT_SETTINGS, loadSettings, resetWorldView, Toggle, withCustomLogoAccess, type SimSettings } from '../SettingDrawer';
import { SimBackground } from '../SwatchCell';
import { createBackView, type BackView } from '../engine/backView';
import { SIZE } from '../engine/define';
import HandsRig, { type HandsLoadState } from '../engine/hands/handsRig';
import type Cube from '../engine/nxn/cube';
import tweener, { type Tween } from '../engine/tweener';
import { bindWorldZoom } from '../engine/viewZoom';
import type { Plan } from './search';
import { duration, sequence } from './sequence';

type Phase = HandsLoadState['hands'] | 'webgl' | 'unavailable';

function planSettings(saved: SimSettings): SimSettings {
  return resolveBackViewOptions({
    ...saved, hands: true, hint: false, fullBody: false, showSmplxBody: false, viewMode: 'cube',
    roomTheme: 'off', pictureCube: false, debugIsolate: 'off', pointerTurns: false, dragEmpty: 'view',
    viewAngle: DEFAULT_SETTINGS.viewAngle, viewGradient: DEFAULT_SETTINGS.viewGradient, playbackMode: 'algorithm',
  });
}

type Props = {
  plan: Plan; position: number; playing: boolean;
  seek(value: number, playing?: boolean): void;
  setPlaying(value: boolean): void;
  children: ReactNode;
};

// Search supplies the exact grips and strokes. The simulator owns both cameras,
// the hand lighting and the playback controls, with no second formula editor.
export function PlanAnimation({ plan, position, playing, seek, setPlaying, children }: Props) {
  const t = useT();
  const { isMember } = useMembership();
  const [settings, setSettings] = useState(() => planSettings(DEFAULT_SETTINGS));
  useEffect(() => { setSettings(planSettings(loadSettings())); }, []);
  const [fullscreen, setFullscreen] = useState(false);
  const [phase, setPhase] = useState<Phase>('loading');
  const [attempt, retry] = useState(0);
  const container = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const motion = useBackViewMotion(frame, backButton, settings.backView, phase === 'ready' && !settings.hint, settingsButton);
  const swap = useRef<Tween | null>(null);
  const previous = useRef<SimSettings | undefined>(undefined);
  const stage = useRef<ReturnType<typeof mountSimWorld> | null>(null);
  const cursor = useRef<{ player: ReturnType<typeof sequence>; plan: Plan; position: number; elapsed: number; anchor: SimSettings['playbackMode'] } | null>(null);
  const count = plan.steps.length;
  const loaded = phase === 'ready' || phase === 'unavailable';
  const ready = phase === 'ready';

  const advance = useEffectEvent((dt: number) => {
    const current = cursor.current;
    if (!current || !playing || !ready || current.plan !== plan || current.position >= count) return false;
    const beats = Math.min(dt, 100) * simSpeedToTps(settings.speed) / 1000;
    let next: number | null;
    if (settings.animatePlayback) {
      // Convert TPS to the plan's preparation and rotation clock for this move.
      const step = plan.steps[Math.floor(current.position)];
      next = current.player.advance(plan, current.position, beats * duration(step));
    } else {
      current.elapsed += beats;
      if (current.elapsed < 1) return false;
      current.elapsed -= 1;
      next = Math.floor(current.position) + 1;
      if (!current.player.sample(plan, next)) next = null;
    }
    if (next === null) {
      setPhase('unavailable');
      setPlaying(false);
      return false;
    }
    current.position = next;
    seek(next, next < count);
    return true;
  });
  const canvasLabel = t('双手指法演示', '3D finger trick demonstration');
  const drawBack = useEffectEvent(() => settings.backView || motion.current?.playState === 'running');
  useEffect(() => {
    const host = container.current!;
    let back: BackView | undefined;
    let size = layoutSimOverlay(host);
    let mounted: ReturnType<typeof mountSimWorld>;
    try {
      mounted = mountSimWorld({
        host, interactive: true, faceHints: true,
        measure: element => {
          const next = layoutSimOverlay(element);
          if (next !== size) back?.setSize(next);
          size = next;
          return { width: element.clientWidth, height: element.clientHeight };
        },
        onFrame: (world, dt) => {
          const changed = advance(dt);
          return !!world.hands?.tickFade(dt) || changed;
        },
        drawScene: (world, renderer) => {
          (world.cube as Cube).updateLogoTransform();
          world.renderScene(renderer, world.camera, true);
        },
        onRendered: world => {
          if (!drawBack() || !frame.current) return;
          if (!back) {
            back = createBackView(THREE, SIZE, size, (renderer, _scene, camera) => world.renderScene(renderer, camera, true));
            frame.current.appendChild(back.domElement);
          }
          back.render(world, camera => world.faceHints.prepareForCamera(camera));
          world.faceHints.prepareForCamera(world.camera);
        },
      });
    } catch {
      setPhase('webgl');
      return;
    }
    previous.current = undefined;
    stage.current = mounted;
    const { world, renderer } = mounted;
    const rig = new HandsRig();
    world.handsFactory = () => rig;
    world.faceHints.setCameraOverlay(true);
    let handsPhase = rig.getLoadState().hands;
    const unsubscribe = rig.subscribeLoadState(() => {
      // A late body or texture swap needs a redraw even on a paused frame.
      world.dirty = true;
      const { hands } = rig.getLoadState();
      if (hands === handsPhase) return;
      handsPhase = hands;
      setPhase(hands);
    });
    const detach = attachEmbeddedSimInteraction({ dom: renderer.domElement, world, mode: 'view' });
    const unzoom = bindWorldZoom(renderer.domElement, world);
    return () => {
      if (swap.current) tweener.cancel(swap.current);
      swap.current = null;
      unsubscribe();
      detach();
      unzoom();
      cursor.current?.player.release();
      cursor.current = null;
      back?.dispose();
      rig.dispose();
      mounted.dispose();
      stage.current = null;
    };
  }, [attempt]);

  useEffect(() => {
    const world = stage.current?.world;
    if (!world) return;
    stage.current?.renderer.domElement.setAttribute('aria-label', canvasLabel);
    const next = withCustomLogoAccess(settings, isMember);
    applySettings(world, next, previous.current);
    previous.current = next;
    if (next.faceLabels) world.faceHints.show();
    else world.faceHints.hide();
  }, [settings, isMember, attempt, canvasLabel]);

  useEffect(() => {
    const world = stage.current?.world;
    if (!loaded || !world?.hands) return;
    const anchor = settings.playbackMode;
    let current = cursor.current;
    if (!current || current.plan !== plan || current.anchor !== anchor) {
      current?.player.release();
      const player = sequence(world.cube as Cube, world.hands, anchor === 'moves' ? '' : undefined);
      current = cursor.current = { player, plan, position, anchor, elapsed: 0 };
    } else if (current.position === position || playing) return;
    current.position = position;
    current.elapsed = 0;
    world.dirty = true;
    const ok = current.player.sample(plan, position);
    setPhase(ok ? 'ready' : 'unavailable');
    if (!ok) setPlaying(false);
  }, [plan, position, playing, loaded, settings.playbackMode, setPlaying]);

  function toggle() {
    if (!ready) return;
    if (!playing && position >= count) {
      const current = cursor.current;
      if (!current || !current.player.sample(plan, 0)) { setPhase('unavailable'); return; }
      current.position = current.elapsed = 0;
      stage.current?.invalidate();
      seek(0, true);
    } else setPlaying(!playing);
  }
  const back = () => seek(Math.max(0, Math.ceil(position) - 1));
  const forward = () => seek(Math.min(count, Math.floor(position) + 1));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as Element)?.closest('[role=dialog], [role=listbox]')) return;
      if (e.key === 'Escape' && fullscreen) { setFullscreen(false); return; }
      if ((e.target as Element)?.closest('input, textarea, button, [contenteditable], [role=listbox], select')) return;
      if (e.code === 'Space') toggle();
      else if (e.key === 'ArrowLeft') back();
      else if (e.key === 'ArrowRight') forward();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const views = {
    perspective: [t('右前方', 'Front right'), 30, 30],
    front: [t('正面', 'Front'), 0, 12], left: [t('左侧', 'Left'), -67, 23],
    right: [t('右侧', 'Right'), 67, 23], top: [t('俯视', 'Top'), 0, 90], back: [t('背面', 'Back'), 180, 14],
  } as const;
  type View = keyof typeof views;
  const [view, setView] = useState<View>('perspective');
  function changeView(value: View) {
    const world = stage.current?.world;
    if (!world) return;
    if (swap.current) tweener.cancel(swap.current);
    swap.current = null;
    setView(value);
    const [, yaw, pitch] = views[value];
    resetWorldView(world, { ...settings, scale: DEFAULT_SETTINGS.scale, viewAngle: 50 - yaw / 1.8, viewGradient: 50 - pitch / 1.8 });
  }
  const failed = phase === 'error' || phase === 'webgl';
  return <div className={fullscreen ? 'ft-player ft-fullscreen' : 'ft-player'}>
    <SimAnimationPanel containerRef={container} boardBg={settings.boardBg} backFrameRef={frame} showFrame backView={settings.backView}
      onSwap={() => { if (stage.current) swapSimView(stage.current.world, swap); }}
      onHide={() => setSettings(prev => ({ ...prev, backView: false }))}
      onDoubleClick={e => { if (e.target === stage.current?.renderer.domElement) changeView('perspective'); }}
      playback={<SimPlaybackControls settings={settings} onSettingsChange={setSettings} settingsButtonRef={settingsButton}
        step={position} total={count} playing={playing} continuous disabled={!ready}
        onScrub={seek} onSkipStart={() => seek(0)} onStepBack={back} onTogglePlay={toggle}
        onStepForward={forward} onSkipEnd={() => seek(count)}
        fullscreenButton={<SimFullscreenButton fullscreen={fullscreen} setFullscreen={setFullscreen} />}
        backViewButton={<SimBackViewButton buttonRef={backButton} settings={settings} onSettingsChange={setSettings} />}
        onResetView={() => changeView('perspective')}
        canvasTools={<>
          <div className="sim-bg-overlay"><SimBackground value={settings.boardBg} onChange={boardBg => setSettings({ ...settings, boardBg })} /></div>
          <CompactSelect ariaLabel={t('视角', 'View')} label={views[view][0]} value={view} onChange={changeView}
            items={(Object.keys(views) as View[]).map(value => ({ value, label: views[value][0] }))} />
        </>}
        options={<>
          <Toggle label={t('字母', 'Letters')} value={settings.faceLabels} onChange={faceLabels => setSettings({ ...settings, faceLabels })} />
          <Toggle label={t('骨架', 'Skeleton overlay')} value={settings.handsSkeleton} onChange={handsSkeleton => setSettings({ ...settings, handsSkeleton })} />
        </>}
      />}>
      {!ready && <div className="ft-loading" role="status">
        {failed ? t('无法加载三维手模', 'Could not load the hands') : phase === 'unavailable'
          ? t('该起手无法演示这一步，请切换指法', 'Cannot preview this stroke. Try another finger trick.')
          : t('正在加载双手…', 'Loading hands…')}
        {failed && <button data-finger-control data-ft-button onClick={() => { setPhase('loading'); retry(n => n + 1); }}>{t('重试', 'Retry')}</button>}
      </div>}
    </SimAnimationPanel>
    {children}
  </div>;
}
