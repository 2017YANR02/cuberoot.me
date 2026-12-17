'use client';

import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Focus, Pause, Play, RotateCcw } from '@app-foundation/icons/lucide';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';
import type { FactoryChoice } from '../factorySelection';
import { captureSetup, setupChoice, setupKey, type Setup } from './config';
import { programFor, requestFrame } from './program';
import { ItemLegend } from './ItemLegend';
import { createPlayer } from './unboxPlayer';
import styles from './Unbox.module.css';

type Props = {
  choice: FactoryChoice;
  opening: 'play' | 'box' | 'kit';
  sound: boolean;
  plainCaps?: boolean;
  closing: boolean;
  fromShelf: boolean;
  onDone: () => void;
  onUse: (choice: FactoryChoice) => void;
  onLab: () => void;
};

type Player = ReturnType<typeof createPlayer>;
function clock(seconds: number) {
  return '0:' + String(Math.floor(seconds)).padStart(2, '0');
}

function withFilm(choice: FactoryChoice, film: Setup['film']) {
  return setupChoice(choice.product, { ...captureSetup(choice), film });
}

export default function Unbox({ choice, opening, sound, plainCaps = false, closing, fromShelf, onDone, onUse, onLab }: Props) {
  const t = useT();
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [rate, setRate] = useState(1);
  const [focus, setFocus] = useState('');
  const [page, setPage] = useState(-1);
  const [player, setPlayer] = useState<Player>();
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const program = useMemo(() => programFor(choice), [choice]);
  const { duration, pickEnd, pickStart } = program;
  const id = setupKey(captureSetup(choice)) + (plainCaps ? '/plain' : '');
  const hasStickers = !!choice.hardware.surface?.stickerKit;
  const [film, setFilm] = useState(() => captureSetup(choice).film);
  // Loose sheets stay in the box. Only the isolated cube wears the selected
  // decals, and only an explicit Apply changes the user's main cube.
  const fitted = useMemo(() => hasStickers ? withFilm(choice, film) : choice, [choice, film, hasStickers]);
  const initialize = useEffectEvent((canvas: HTMLCanvasElement) => {
    const runtime = createPlayer(canvas, hasStickers ? withFilm(choice, null) : choice, {
      position: setTime, playing: setPlaying, detail: setFocus, page: setPage,
      fail(error) { console.error(error); setFailed(true); },
      finish() { if (!fromShelf) onDone(); },
    }, program, plainCaps);
    runtime.setSound(sound);
    if (opening === 'kit') runtime.detail('kit');
    else if (opening === 'play' && !closing) runtime.start();
    return runtime;
  });
  useEffect(() => {
    // Allow the modal to paint before the GPU builds its stage. A StrictMode
    // mount cancelled before that frame does not acquire a WebGL context.
    let instance: Player | undefined;
    const canvas = ref.current!;
    const lost = () => {
      instance?.pause();
      setFailed(true);
    };
    canvas.addEventListener('webglcontextlost', lost);
    const cancel = requestFrame(choice, () => {
      try {
        instance = initialize(canvas);
        setPlayer(instance);
      } catch (error) {
        console.error(error);
        setFailed(true);
      }
    });
    return () => {
      cancel();
      canvas.removeEventListener('webglcontextlost', lost);
      instance?.dispose();
    };
  }, [id, choice]);
  useEffect(() => {
    player?.setSound(sound);
    if (closing) player?.pause();
  }, [player, sound, closing]);
  useEffect(() => {
    if (hasStickers) player?.preview(focus === 'cube' ? fitted : null);
  }, [focus, player, fitted, hasStickers]);

  const chapters = program.chapters.map(([start, to, pair]) => [start, to, t(...pair)] as const);
  const inventory = program.inventory(t);
  const item = inventory.flatMap(s => s.items).find(part => part.id === focus);
  const active = chapters.reduce((n, [start], i) => time >= start ? i : n, 0);
  const playText = playing ? t('暂停开箱', 'Pause') : time === 0 ? t('开始开箱', 'Play') : time === duration ? t('重新开箱', 'Replay') : t('继续开箱', 'Resume');
  const next = fromShelf ? t('应用调校', 'Apply setup') : (playing && time < pickEnd) ? t('跳过开箱', 'Skip') : t('去试拧', 'Try it');
  const help = focus === 'kit' || (!focus && time >= pickStart && time <= pickEnd)
    ? t('点选配件查看细节', 'Select a piece to inspect it')
    : t('拖动旋转，滚轮或双指缩放', 'Drag to rotate, pinch or scroll to zoom');

  if (failed) return <div role="alert" className={styles.failed}>
    {t('无法载入三维包装，请关闭后重试。', '3D packaging unavailable. Close and try again.')}
  </div>;
  return <section className={styles.unbox} data-inspect={!!item} aria-label={t('开箱演示', 'Unboxing')}>
    {item && <nav className={styles.shelf} aria-label={t('装箱清单', 'Box contents')}>
      {inventory.map(({ title, items }) => <div key={title}>
        <h3>{title}</h3>
        {items.map(({ id, name, count }) => <button data-hardware-control key={id} type="button"
          aria-current={id === focus ? 'true' : undefined} onClick={() => { if (id !== focus) player?.detail(id); }}>
          {name}{count && <small>×{count}</small>}
        </button>)}
      </div>)}
    </nav>}
    <div className={styles.stage}>
      <canvas key={id} ref={ref} className={styles.canvas} tabIndex={0}
        aria-label={t('三维开箱。用方向键旋转，加减键缩放，空格暂停或继续。', '3D unboxing. Arrow keys rotate, plus and minus zoom, and space pauses or resumes.')} />
      {!player && <div className={styles.loading}><LoadingIndicator /></div>}
      <div className={styles.caption}>
        <strong>{item?.name ?? chapters[active][2]}</strong>
        <span>{help}</span>
      </div>
      <div className={styles.view}>
        {item ? <>
          <span className={styles.picker}>
            <select data-hardware-control aria-label={t('装箱清单', 'Box contents')} value={focus} onChange={e => player?.detail(e.target.value)}>
              {inventory.map(({ title, items }) => <optgroup key={title} label={title}>
                {items.map(({ id, name, count }) => <option key={id} value={id}>{name}{count ? ' ×' + count : ''}</option>)}
              </optgroup>)}
            </select>
            <ChevronDown size={14} aria-hidden />
          </span>
          <button data-hardware-control type="button" onClick={() => player?.detail('')}>{t('返回开箱', 'Back')}</button>
        </> : <button data-hardware-control type="button" disabled={!player} onClick={() => player?.detail('kit')}>
          {program.retail?.spec.evidence === 'partial' ? t('查看清单', 'Contents') : t('全套物品', 'All items')}
        </button>}
        <button data-hardware-control type="button" onClick={() => player?.center()} aria-label={t('复位视角', 'Reset view')}><Focus size={18}/></button>
      </div>
    </div>
    {item && player ? <ItemLegend player={player} item={item} key={focus} page={page} onLab={onLab}
      onApply={() => onUse(fitted)} film={film} canFit={hasStickers} tryFilm={value => {
        setFilm(value);
        if (focus !== 'cube') player.detail('cube');
      }}/> : <footer className={styles.controls}>
      <nav className={styles.chapters} aria-label={t('开箱步骤', 'Unboxing steps')}>
        {chapters.map(([, to, name], i) => <button data-hardware-control type="button" key={name}
          aria-current={i === active && !focus ? 'step' : undefined}
          disabled={!player} onClick={() => player?.jump(to)}>{name}</button>)}
      </nav>
      <input data-hardware-control aria-label={t('开箱进度', 'Unboxing position')} className={styles.seek} type="range" min={0} max={duration}
        step={.01} value={time.toFixed(2)} disabled={!player} onChange={e => player?.jump(e.target.valueAsNumber)}
        aria-valuetext={time.toFixed(1) + t(' 秒', ' s')} />
      <div className={styles.transport}>
        <button data-hardware-control type="button" className={styles.play} disabled={!player} aria-label={playText}
          onClick={() => playing ? player?.pause() : player?.play()}>
          {playing ? <Pause size={17} fill="currentColor"/> : <Play size={17} fill="currentColor"/>}
        </button>
        <button data-hardware-control type="button" disabled={!player} aria-label={t('从头重播', 'Play from start')}
          onClick={() => player?.play(true)}><RotateCcw size={17}/></button>
        <time>{clock(time)} / {clock(duration)}</time>
        <select data-hardware-control aria-label={t('开箱速度', 'Playback speed')} disabled={!player} value={rate}
          onChange={e => { setRate(Number(e.target.value)); player?.rate(Number(e.target.value)); }}>
          {[.25, .5, 1, 1.5, 2].map(v => <option key={v} value={v}>{v}×</option>)}
        </select>
        <button data-hardware-control type="button" className={styles.skip} onClick={() => {
          player?.pause();
          if (fromShelf) onUse(choice);
          else onDone();
        }}>{next}<ArrowRight size={16}/></button>
      </div>
    </footer>}
  </section>;
}
