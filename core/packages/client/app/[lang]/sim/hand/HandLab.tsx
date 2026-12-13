'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useQueryStates } from 'nuqs';
import { Check, Fingerprint, Link2, Maximize, Minimize, Move3d, Pause, Play, RotateCcw, Sun, ZoomIn } from '@app-foundation/icons/lucide';
import PageBackLink from '@/components/PageBackLink';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import BoolToggle from '@/components/BoolToggle';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { HAND_DIGITS } from '../engine/hands/handModel';
import { SKIN_TONES } from '../engine/hands/skinTone';
import type { HandsLoadState } from '../engine/hands/handsRig';
import { mountStudio } from './studio';
import { poses, studyLink, studyParsers, tones, type StudyState } from './studyState';
import './hand-lab.css';

function Slider({ label, value, onChange, min = 0, max = 100, unit = '%', step = 1 }: {
  label: string; value: number; onChange(value: number): void; min?: number; max?: number; unit?: string; step?: number;
}) {
  return (
    <label className="hl-slider">
      <span>{label}</span>
      <input className="playback-scrubber" type="range" aria-label={label} min={min} max={max} step={step} value={value}
        style={{ '--pct': ((value - min) / (max - min) * 100) + '%' } as CSSProperties}
        onChange={e => onChange(e.currentTarget.valueAsNumber)} />
      <span>{value}{unit}</span>
    </label>
  );
}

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
  const canvas = useRef<HTMLCanvasElement>(null);
  const studio = useRef<ReturnType<typeof mountStudio> | null>(null);
  const { copy, copied, feedback } = useCopy();
  const turn = query.mode === 'turn';
  const progress = playing ?? query.progress;
  const ready = phase === 'ready';
  const update = (change: Partial<StudyState>) => {
    setPlaying(null);
    void setQuery({ progress, ...change });
  };

  useEffect(() => {
    if (!canvas.current) return;
    try {
      studio.current = mountStudio(canvas.current, setPhase, view => void setQuery({ view }));
    } catch (error) {
      console.error('[hand studio]', error);
      setPhase('webgl');
    }
    return () => { studio.current?.dispose(); studio.current = null; };
  }, [attempt, setQuery]);
  useEffect(() => { studio.current?.update({ ...query, progress }); }, [query, progress, attempt]);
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
  function share() {
    if (running) update({ progress });
    const url = studyLink(window.location.origin + window.location.pathname, {
      ...query, progress, view: studio.current?.currentView() ?? query.view,
    });
    void copy(url);
  }

  return (
    <main className="hand-lab" data-focus={focus || undefined}>
      <header className="hl-header">
        <PageBackLink fallback="/sim" />
        <h1><Fingerprint size={28} />{t('手部调试', 'Hand Studio')}</h1>
        <button className="hl-action hl-share" onClick={share} aria-live="polite">
          {copied ? <Check size={17} /> : <Link2 size={17} />}
          {copied ? t('已复制', 'Copied') : feedback ? t('复制失败', 'Copy failed') : t('复制链接', 'Copy link')}
        </button>
        <button className="hl-action" title={hide} aria-label={hide} onClick={() => setFocus(v => !v)}>
          {focus ? <Minimize size={17} /> : <Maximize size={17} />}
        </button>
      </header>
      <div className="hl-stage">
        <canvas ref={canvas} aria-label={turn ? t('三阶魔方手指转动演示', '3×3 turn preview') : t('手部模型', 'Hand model')}
          onDoubleClick={() => studio.current?.resetView()} />
        {!ready && <div role="status" className="hl-status">
          {phase === 'error' || phase === 'webgl' ? <>
            <span>{phase === 'error' ? t('手部模型加载失败', 'Could not load the hand model') : t('无法启动 3D 预览', '3D preview unavailable')}</span>
            <button className="hl-action" onClick={() => { setPhase('loading'); setAttempt(v => v + 1); }}>{t('重试', 'Retry')}</button>
          </> : phase === 'texturing' ? t('正在生成皮肤纹理…', 'Preparing skin textures…') : t('正在加载手部模型…', 'Loading hands…')}
        </div>}
        {!focus && <>
          <div className="hl-tools" data-site-surface="panel">
            <LiquidGlassChips ariaLabel={t('显示材质', 'Surface')} value={query.material}
              items={(['skin', 'clay', 'wire'] as const).map(value => ({
                value, label: <><i className={'hl-ball hl-' + value} />{
                  { skin: t('皮肤', 'Skin'), clay: t('素模', 'Clay'), wire: t('线框', 'Wire') }[value]}</>,
              }))} onChange={material => update({ material })} />
            <button className="hl-icon" aria-label={reset} title={reset} onClick={() => studio.current?.resetView()}><RotateCcw size={17} /></button>
          </div>
          <div className="hl-hint">
            <Move3d size={15} />{t('拖动旋转 · Shift 拖动平移', 'Drag to orbit · Shift-drag to pan')}
            <ZoomIn size={15} />{t('滚轮或双指缩放', 'Scroll or pinch to zoom')}
          </div>
        </>}
      </div>
      {!focus && <aside className="hl-panel" data-site-surface="panel">
        <LiquidGlassChips className="hl-mode" ariaLabel={t('调试模式', 'Mode')} value={query.mode}
          items={[{ value: 'pose', label: t('手势', 'Pose') }, { value: 'turn', label: t('魔方转动', 'Cube turn') }] as const}
          onChange={mode => update({ mode, view: null })} />
        <section>
          <div className="hl-row">
            <h2>{turn ? t('前层转动', 'Front layer') : t('手指弯曲', 'Finger curl')}</h2>
            <LiquidGlassChips className="hl-side" ariaLabel={turn ? t('转动', 'Move') : t('选择手', 'Select hand')} value={query.side}
              items={[{ value: 'L', label: turn ? 'F′' : t('左手', 'Left') },
                { value: 'R', label: turn ? 'F' : t('右手', 'Right') }] as const}
              onChange={side => update({ side, view: null })} />
          </div>
          {turn ? <div className="hl-turn">
            <div className="hl-row">
              <button disabled={!ready} className="hl-play" onClick={() => running ? update({ progress }) : setPlaying(progress === 100 ? 0 : progress)}
                title={motion} aria-label={motion}>{running ? <Pause size={18} /> : <Play size={18} />}</button>
              <strong>{query.side === 'L' ? 'F′' : 'F'} &nbsp;{+(progress * .9).toFixed(2)}°</strong>
              {query.side === 'L' ? t('左手食指', 'Left index') : t('右手食指', 'Right index')}
            </div>
            <Slider label={t('进度', 'Progress')} step={.1} value={progress} onChange={value => update({ progress: value })} />
            <div className="hl-presets">{[0, 50, 98.5, 100].map(p =>
              <button key={p} aria-pressed={progress === p} onClick={() => update({ progress: p })}>{p}%</button>)}</div>
            <BoolToggle label={t('显示魔方', 'Show cube')} value={query.cube} onChange={cube => update({ cube })} />
          </div> : <>
            {HAND_DIGITS.map(d => <Slider key={d} label={digits[d]} value={query[d]} onChange={v => update({ [d]: v })} />)}
            <div className="hl-presets">
              {(Object.keys(poses) as (keyof typeof poses)[]).map(pose => (
                <button key={pose} aria-pressed={HAND_DIGITS.every(d => query[d] === poses[pose][d])} onClick={() => update(poses[pose])}>
                  <PoseIcon pose={pose} />{labels[pose]}
                </button>
              ))}
            </div>
          </>}
        </section>
        <section>
          <div className="hl-row">
            <h2><Sun size={17} />{t('光照与材质', 'Lighting & surface')}</h2>
            <button className="hl-reset" onClick={() => update({ light: studyParsers.light.defaultValue, warmth: studyParsers.warmth.defaultValue, tone: studyParsers.tone.defaultValue, material: 'skin' })}>
              {t('重置', 'Reset')}
            </button>
          </div>
          <Slider label={t('光源角度', 'Light')} value={query.light} min={-180} max={180} unit="°" onChange={light => update({ light })} />
          {query.material === 'skin' && <>
            <Slider label={t('指腹红润', 'Blush')} value={query.warmth} onChange={warmth => update({ warmth })} />
            <div className="hl-row hl-tones" role="group" aria-label={t('肤色', 'Skin tone')}>
              <span>{t('肤色', 'Skin tone')}</span>
              {tones.map(tone => <button key={tone} title={names[tone]} aria-label={names[tone]} aria-pressed={tone === query.tone}
                style={{ backgroundColor: SKIN_TONES[tone] }} onClick={() => update({ tone })} />)}
            </div>
          </>}
        </section>
        <BoolToggle label={t('骨架线条', 'Skeleton')} value={query.skeleton} onChange={skeleton => update({ skeleton })} />
      </aside>}
    </main>
  );
}
