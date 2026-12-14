'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useQueryStates } from 'nuqs';
import { Axis3d, Check, Diamond, Fingerprint, Focus, Hand, Link2, Maximize, Minimize, Move3d, Pause, Pencil, Play, Rotate3d, RotateCcw, Sun, ZoomIn } from '@app-foundation/icons/lucide';
import { Tooltip } from '@/components/Tooltip';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import PageBackLink from '@/components/PageBackLink';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import BoolToggle from '@/components/BoolToggle';
import MoreToggle from '@/components/MoreToggle';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { HAND_DIGITS } from '../engine/hands/handModel';
import { SKIN_TONES } from '../engine/hands/skinTone';
import type { HandsLoadState } from '../engine/hands/handsRig';
import { mountStudio } from './studio';
import { EditPanel } from './EditPanel';
import { selection } from './editTrack';
import type { Reading } from './editSession';
import { poses, studyLink, studyParsers, tones, type StudyState } from './studyState';
import { Slider } from './LabSlider';
import { CameraGuide, CameraSettings, Monitors, ShotSelect, useCameraPlan } from './CameraPlanner';
import './hand-lab.css';
import './camera-planner.css';

function PoseIcon({ pose }: { pose: keyof typeof poses }) {
  if (pose === 'pinch') return (
    <svg width="26" height="26" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 13 9 5a2.1 2.1 0 0 1 4-1l3 8-1-9a2 2 0 0 1 4-.5l1 10 2-7a2 2 0 0 1 4 1l-1 12q0 11-9 12h-1Q8 30 5 23l-2-5a2 2 0 0 1 1-3l4-2q4-2 7 1" />
      <path d="M8 18q4-3 6 0t-1 4q-4 1-5-4Z" />
    </svg>
  );
  const heights = {
    relaxed: [7, 6, 8, 12], open: [4, 1, 3, 7], fist: [13, 12, 13, 14],
    point: [1, 12, 13, 14], peace: [3, 1, 13, 14],
  }[pose];
  return <svg width="26" height="26" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={'M9 19V' + (heights[0] + 2) + heights.map((_, i) =>
      'a2.2 2.2 0 0 1 4.4 0' + (i < 3 ? 'V17V' + (heights[i + 1] + 2) : 'V21')).join('') +
      'Q26.6 30 18.5 30H16Q11 30 8 26L2.8 18Q2 14 6 16L9 19'} />
    {poses[pose].thumb > 50 && <path d="M9 19h8q4 0 2 4h-5" />}
  </svg>;
}

export default function HandLab() {
  const t = useT();
  const [query, setQuery] = useQueryStates(studyParsers);
  const [phase, setPhase] = useState<HandsLoadState['hands'] | 'webgl'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [focus, setFocus] = useState(false);
  const [playing, setPlaying] = useState<number | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const guides = useRef<HTMLCanvasElement>(null);
  const studio = useRef<ReturnType<typeof mountStudio> | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const [panelWidth, setPanelWidth] = useState<number>();
  const [past, setPast] = useState<Partial<StudyState>[]>([]);
  const [future, setFuture] = useState<Partial<StudyState>[]>([]);
  const { copy, copied, feedback } = useCopy();
  const turn = query.mode === 'turn';
  const shoot = query.mode === 'shoot';
  const editing = !shoot && query.edit;
  const progress = playing ?? query.progress;
  const ready = phase === 'ready';
  const { track } = selection(query);
  const samples = query.frames.filter(f => f.track === track);
  const snapshot = () => ({ frames: query.frames, side: query.side, hand: query.hand, mode: query.mode,
    finger: query.finger, joint: query.joint, progress });
  const update = (change: Partial<StudyState>) => {
    setPlaying(null);
    if (change.frames) {
      setPast(prev => [...prev.slice(-79), snapshot()]);
      setFuture([]);
    }
    void setQuery({ progress, ...change });
  };
  const planner = useCameraPlan(query, patch => void setQuery(patch), update);
  const cameras = shoot ? planner.plan : query.cams;
  const editorMode = useRef<StudyState['mode']>(query.mode === 'pose' ? 'pose' : 'turn');
  function switchMode(mode: StudyState['mode']) {
    if (mode === query.mode) return;
    if (mode === 'shoot') {
      editorMode.current = query.mode;
      // Keep the editor view and keys intact. Enter directly on the open front turn.
      const move = query.side === 'L' ? "F'" : 'F';
      if (turn) planner.select(move, 'auto');
      else update({ mode });
    } else if (shoot && mode === editorMode.current) {
      update({ mode });
    } else {
      update({ mode, hand: null, view: null });
    }
  }
  function restore(undo: boolean) {
    const from = undo ? past : future;
    const item = from.at(-1);
    if (!item) return;
    setPlaying(null);
    (undo ? setFuture : setPast)(prev => [...prev, snapshot()]);
    (undo ? setPast : setFuture)(from.slice(0, -1));
    void setQuery({ ...item, ...(item.side !== query.side || item.mode !== query.mode ? { view: null } : {}) });
  }
  const change = useRef(update);
  useEffect(() => { change.current = update; });
  useEffect(() => {
    if (!editing) return;
    function shortcut(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== 'z' || !(e.metaKey || e.ctrlKey) || e.altKey) return;
      e.preventDefault();
      restore(!e.shiftKey);
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });

  useEffect(() => {
    if (!canvas.current || !guides.current) return;
    try {
      studio.current = mountStudio(canvas.current, guides.current, setPhase, view => void setQuery({ view }), {
        change: patch => change.current(patch), read: setReading, unavailable: setUnavailable,
      });
    } catch (error) {
      console.error('[hand studio]', error);
      setPhase('webgl');
    }
    return () => { studio.current?.dispose(); studio.current = null; };
  }, [attempt, setQuery]);
  useEffect(() => { studio.current?.update({ ...query, progress, cams: cameras, mirrorPose: planner.mirror }); }, [query, progress, cameras, planner.mirror, attempt]);
  const running = playing !== null;
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let current = query.progress === 100 ? 0 : query.progress;
    let frame = requestAnimationFrame(step);
    function step(now: number) {
      current += Math.min(80, now - last) / 24;
      last = now;
      if (current >= 100) {
        setPlaying(null);
        void setQuery({ progress: 100 });
        return;
      }
      setPlaying(Math.floor(current * 10) / 10);
      frame = requestAnimationFrame(step);
    }
    return () => cancelAnimationFrame(frame);
  }, [running, query.progress, setQuery]);
  const digits = { thumb: t('拇指', 'Thumb'), index: t('食指', 'Index'), middle: t('中指', 'Middle'),
    ring: t('无名指', 'Ring'), pinky: t('小指', 'Pinky') };
  const labels = { pinch: t('对指', 'Pinch'), relaxed: t('放松', 'Relax'), open: t('张开', 'Open'), fist: t('握拳', 'Fist'),
    peace: t('胜利', 'Peace'), point: t('指向', 'Point') };
  const names = { fair: t('浅瓷', 'Fair'), beige: t('暖米', 'Warm beige'), honey: t('小麦', 'Honey'),
    chestnut: t('栗棕', 'Chestnut'), deep: t('深棕', 'Deep brown') };
  const hide = focus ? t('显示面板', 'Show controls') : t('隐藏面板', 'Hide controls');
  const reset = t('重置视角', 'Reset view');
  const motion = running ? t('暂停', 'Pause') : t('播放', 'Play');
  const zoom = t('聚焦所选手指', 'Focus on finger');
  const tools = {
    drag: [Hand, t('拖动', 'Drag')], pole: [Rotate3d, t('弯向', 'Bend')], axes: [Axis3d, t('三轴', 'Axes')],
  } as const;
  const materialControl = <LiquidGlassChips ariaLabel={t('显示材质', 'Surface')} value={query.material}
    items={(['skin', 'clay', 'wire'] as const).map(value => ({
      value, label: <><i className={'hl-ball hl-' + value} />{
        { skin: t('皮肤', 'Skin'), clay: t('素模', 'Clay'), wire: t('线框', 'Wire') }[value]}</>,
    }))} onChange={material => update({ material })} />;
  const appearance = <>
    <section>
      <div className="hl-row">
        <h2><Sun size={17} />{t('光照与材质', 'Lighting & surface')}</h2>
        <button data-hl-button className="hl-reset" onClick={() => update({ light: studyParsers.light.defaultValue, warmth: studyParsers.warmth.defaultValue, tone: studyParsers.tone.defaultValue, material: 'skin' })}>
          {t('重置', 'Reset')}
        </button>
      </div>
      {(editing || shoot) && materialControl}
      <Slider label={t('光源角度', 'Light')} value={query.light} min={-180} max={180} unit="°" onChange={light => update({ light })} />
      {query.material === 'skin' && <>
        <Slider label={t('指腹红润', 'Blush')} value={query.warmth} onChange={warmth => update({ warmth })} />
        <div className="hl-row hl-tones" role="group" aria-label={t('肤色', 'Skin tone')}>
          <span>{t('肤色', 'Skin tone')}</span>
          {tones.map(tone => <button data-hl-button key={tone} title={names[tone]} aria-label={names[tone]} aria-pressed={tone === query.tone}
            style={{ backgroundColor: SKIN_TONES[tone] }} onClick={() => update({ tone })} />)}
        </div>
      </>}
    </section>
    <BoolToggle label={t('骨架线条', 'Skeleton')} value={query.skeleton} onChange={skeleton => update({ skeleton })} />
  </>;
  function share() {
    if (running) update({ progress });
    const url = studyLink(window.location.origin + window.location.pathname, {
      ...query, progress, cams: cameras, view: shoot ? query.view : studio.current?.currentView() ?? query.view,
    });
    void copy(url);
  }

  return (
    <main className="hand-lab" data-focus={focus || undefined} data-edit={editing || undefined}
      data-shoot={shoot || undefined} data-multi={editing && query.multi || undefined}
      style={panelWidth ? { '--hl-chosen': panelWidth + 'px' } as CSSProperties : undefined}>
      <header className="hl-header">
        <PageBackLink fallback="/sim" />
        <h1><Fingerprint size={28} />{t('手部调试', 'Hand Studio')}</h1>
        {!shoot && <button data-hl-button className="hl-action hl-edit-toggle" aria-pressed={query.edit} onClick={() => update({ edit: !query.edit })}>
          <Pencil size={16} />{query.edit ? t('退出编辑', 'Exit edit') : t('编辑', 'Edit')}
        </button>}
        <button data-hl-button className="hl-action hl-share" onClick={share} aria-live="polite">
          {copied ? <Check size={17} /> : <Link2 size={17} />}
          {copied ? t('已复制', 'Copied') : feedback ? t('复制失败', 'Copy failed') : shoot ? t('复制机位链接', 'Share plan') : editing ? t('复制调整链接', 'Share edits') : t('复制链接', 'Copy link')}
        </button>
        <button data-hl-button className="hl-action" title={hide} aria-label={hide} onClick={() => setFocus(v => !v)}>
          {focus ? <Minimize size={17} /> : <Maximize size={17} />}
        </button>
      </header>
      <div className="hl-stage">
        <canvas ref={canvas} aria-label={shoot ? t('双机位同步预览', 'Two synchronized camera previews')
          : turn ? t('三阶魔方手指转动演示', '3×3 turn preview') : t('手部模型', 'Hand model')}
          onPointerDownCapture={() => { if (running && editing) update({ progress }); }}
          onDoubleClick={() => { if (!query.edit && !shoot) studio.current?.resetView(); }} />
        <canvas ref={guides} className="hl-guides" aria-hidden="true" />
        {shoot && <Monitors planner={planner} />}
        {ready && unavailable && <div className="hl-status" role="alert">{t('无法预览该指法，请切换指法', 'Cannot preview this stroke. Choose another finger trick.')}</div>}
        {!ready && <div role="status" className="hl-status">
          {phase === 'error' || phase === 'webgl' ? <>
            <span>{phase === 'error' ? t('手部模型加载失败', 'Could not load the hand model') : t('无法启动 3D 预览', '3D preview unavailable')}</span>
            <button data-hl-button className="hl-action" onClick={() => { setPhase('loading'); setAttempt(v => v + 1); }}>{t('重试', 'Retry')}</button>
          </> : phase === 'texturing' ? t('正在生成皮肤纹理…', 'Preparing skin textures…') : t('正在加载手部模型…', 'Loading hands…')}
        </div>}
        {!focus && !shoot && <>
          <div className="hl-tools" data-site-surface="panel">
            {query.edit ? <>
              <LiquidGlassChips ariaLabel={t('编辑工具', 'Edit tool')} value={query.tool}
                items={(['drag', 'pole', 'axes'] as const).map(value => {
                  const [Icon, label] = tools[value];
                  return { value, label: <><Icon size={15} />{label}</> };
                })} onChange={tool => update({ tool, ...(tool === 'pole' ? { joint: 'mid' } : {}) })} />
              <Tooltip content={zoom}>{tip =>
                <button data-hl-button {...tip} className="hl-icon" aria-label={zoom} onClick={() => studio.current?.focusFinger()}><Focus size={17} /></button>}
              </Tooltip>
            </> : materialControl}
            <Tooltip content={reset}>{tip =>
              <button data-hl-button {...tip} className="hl-icon" aria-label={reset} onClick={() => studio.current?.resetView()}><RotateCcw size={17} /></button>}
            </Tooltip>
          </div>
          <div className="hl-hint">
            <Move3d size={15} />{t('拖动旋转，Shift 拖动平移', 'Drag to orbit Shift-drag to pan')}
            <ZoomIn size={15} />{t('滚轮或双指缩放', 'Scroll or pinch to zoom')}
          </div>
        </>}
        {shoot && !focus && <div className="hl-hint">
          <Move3d size={15} />{t('点击切换主画面，拖动调整机位', 'Click to select Drag to orbit')}
          <ZoomIn size={15} />{t('滚轮或双指调整距离', 'Scroll or pinch to adjust distance')}
        </div>}
      </div>
      {!focus && <ResizeDivider label={t('调节面板宽度', 'Resize controls')} className="hl-divider" direction={-1}
        getSize={el => el.nextElementSibling?.getBoundingClientRect().width ?? 0}
        onResize={(_, requested) => {
          const value = Math.max(320, Math.min(requested, 510, window.innerWidth * .47));
          setPanelWidth(value);
          return value;
        }} />}
      {!focus && <aside className="hl-panel" data-site-surface="panel">
        <LiquidGlassChips className="hl-mode" ariaLabel={t('调试模式', 'Mode')} value={query.mode}
          items={[{ value: 'pose', label: t('手势', 'Pose') }, { value: 'turn', label: t('魔方转动', 'Cube turn') },
            { value: 'shoot', label: t('拍摄', 'Cameras') }] as const}
          onChange={switchMode} />
        {editing && <BoolToggle label={t('三视图', 'Three views')} value={query.multi} onChange={multi => update({ multi })} />}
        <section>
          {shoot ? <ShotSelect planner={planner} /> : <div className="hl-row">
            <h2>{turn ? t('前层转动', 'Front layer') : query.edit ? t('选择手', 'Select hand') : t('手指弯曲', 'Finger curl')}</h2>
            <LiquidGlassChips className="hl-side" ariaLabel={turn ? t('转动', 'Move') : t('选择手', 'Select hand')} value={query.side}
              items={[{ value: 'L', label: turn ? "F'" : t('左手', 'Left') },
                { value: 'R', label: turn ? 'F' : t('右手', 'Right') }] as const}
              onChange={side => update({ side, hand: null, view: null })} />
          </div>}
          {turn || shoot ? <div className="hl-turn">
            <div className="hl-row">
              <button data-hl-button disabled={!ready || unavailable} className="hl-play" onClick={() => running ? update({ progress }) : setPlaying(progress === 100 ? 0 : progress)}
                title={motion} aria-label={motion}>{running ? <Pause size={18} /> : <Play size={18} />}</button>
              {shoot ? <Slider label={t('进度', 'Progress')} step={.1} value={progress} onChange={value => update({ progress: value })} /> : <>
                <strong>{query.side === 'L' ? "F'" : 'F'} &nbsp;{+(progress * .9).toFixed(2)}°</strong>
                {query.side === 'L' ? t('左手食指', 'Left index') : t('右手食指', 'Right index')}
              </>}
            </div>
            {!shoot && <Slider label={t('进度', 'Progress')} step={.1} value={progress} onChange={value => update({ progress: value })} />}
            {editing && samples.length > 0 && <div className="hl-keys" aria-label={t('本指关键帧', 'Finger keyframes')}>
              {samples.map(k => <button data-hl-button key={k.time} aria-pressed={k.time === Math.round(progress * 10)}
                onClick={() => update({ progress: k.time / 10 })}><Diamond size={11} fill="currentColor" />{k.time / 10}%</button>)}
            </div>}
            <div className="hl-presets">{(shoot ? [0, 50, 100] : [0, 50, 98.5, 100]).map((p, i) =>
              <button data-hl-button key={p} aria-pressed={progress === p} onClick={() => update({ progress: p })}>
                {shoot ? [t('起手', 'Start'), t('转到一半', 'Halfway'), t('结束', 'End')][i] : p + '%'}
              </button>)}</div>
            {turn && <BoolToggle label={t('显示魔方', 'Show cube')} value={query.cube} onChange={cube => update({ cube })} />}
          </div> : !query.edit && <>
            {HAND_DIGITS.map(d => <Slider key={d} label={digits[d]} value={query[d]} onChange={v => update({ [d]: v })} />)}
            <div className="hl-presets">
              {(Object.keys(poses) as (keyof typeof poses)[]).map(pose => (
                <button data-hl-button key={pose} aria-pressed={HAND_DIGITS.every(d => query[d] === poses[pose][d])} onClick={() => update(poses[pose])}>
                  <PoseIcon pose={pose} />{labels[pose]}
                </button>
              ))}
            </div>
          </>}
        </section>
        {shoot && <CameraGuide planner={planner} />}
        {editing && <EditPanel state={{ ...query, progress }} studio={studio.current} update={update} digits={digits}
          reading={reading} undo={past.length ? () => restore(true) : undefined} redo={future.length ? () => restore(false) : undefined} />}
        {shoot ? <details className="hl-tuning">
          <MoreToggle as="summary">{t('微调机位与画面', 'Fine-tune cameras and lighting')}</MoreToggle>
          <CameraSettings planner={planner} />
          {appearance}
        </details> : appearance}
      </aside>}
    </main>
  );
}
