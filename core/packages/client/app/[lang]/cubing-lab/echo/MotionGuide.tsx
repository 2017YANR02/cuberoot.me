import { useEffect, useMemo, useRef, useState } from 'react';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import AlgPlaybackControls from '@/components/AlgPlayer/AlgPlaybackControls';
import { VisualCube } from '@/components/VisualCube';
import { useClassDisplay } from '@/components/sim-embed/useClassDisplay';
import { useT } from '@/hooks/useT';
import { visualCubeSchemeForOrientation } from '@/lib/cube-orientation';
import { LBL_INITIAL_VIEW, LBL_LEFT_VIEW_YAW } from '../../tutorial/lbl/content';
import PlaybackOptions, { type PlaybackOptionsProps } from './PlaybackOptions';
import { EVEN, rehearsal, type Sheet } from './phrase';
import { usePlayback } from './usePlayback';
import c from '../controls.module.css';
import s from './Echo.module.css';

type Props = PlaybackOptionsProps & {
  sheet: Sheet; group: number; cues?: string[]; title?: string;
  exit: (group: number) => void;
};

const leftView = { ...LBL_INITIAL_VIEW, y: LBL_INITIAL_VIEW.y + LBL_LEFT_VIEW_YAW };

export default function MotionGuide({ sheet, group, title, cues, exit, ...options }: Props) {
  const t = useT();
  const { moves, cuts, gaps } = sheet;
  const { setup, grip } = useMemo(() => rehearsal(sheet, 0), [sheet]);
  const stage = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const steps = useRef<HTMLDivElement>(null);
  const player = useRef<AlgPlayerHandle>(null);
  const { display, onMountError } = useClassDisplay(stage);
  const [mounted, setMounted] = useState(false);
  const ready = display === 'diagram' || mounted;
  const [point, setPoint] = useState(cuts[group]);
  const [before, setBefore] = useState(true);
  const { play, stop, cursor, pass, noAudio } = usePlayback();
  const playing = pass > 0;
  // PlaybackBar counts completed turns. The guide shows the current turn
  // while in motion, then snaps to the completed position when paused.
  const step = cursor >= 0 ? cursor + 1 : point;
  const waiting = cursor < 0 && (playing || before || point === 0);
  const index = waiting ? step : step - 1;
  const chunk = cuts.findLastIndex(cut => cut <= index);
  const recorded = gaps.some(gap => gap !== EVEN);
  // On the shared 260 px scrubber a run of adjacent chunk markers can
  // cover the track. The labelled buttons still show every chunk below.
  const markers = cuts.slice(1).filter((cut, i) => (cut - cuts[i]) * 24 >= moves.length);

  useEffect(() => { heading.current?.focus(); }, []);
  useEffect(() => {
    // Keep long algorithms in view without scrolling the page past the cube.
    const list = steps.current;
    if (!list || list.scrollHeight <= list.clientHeight) return;
    const button = list.querySelector('[aria-current="step"]');
    if (!button) return;
    const box = button.getBoundingClientRect();
    const viewport = list.getBoundingClientRect();
    if (box.top < viewport.top) list.scrollTop += box.top - viewport.top - 4;
    else if (box.bottom > viewport.bottom) list.scrollTop += box.bottom - viewport.bottom + 4;
  }, [index]);
  useEffect(() => {
    if (mounted) player.current?.seekStep?.(cuts[group]);
  }, [mounted, group, cuts]);

  function settle(next: number, beforeTurn = false) {
    player.current?.seekStep?.(next);
    setPoint(next);
    setBefore(beforeTurn);
  }
  function seek(next: number) {
    stop();
    settle(Math.max(0, Math.min(moves.length, next)));
  }
  function single(at: number) {
    if (at < 0 || at >= moves.length) return;
    stop();
    player.current?.playMove?.(at);
    setPoint(at + 1);
    setBefore(false);
  }
  function toggle() {
    if (playing) { stop(); return; }
    const from = point === moves.length ? 0 : point;
    settle(from, before);
    play(sheet, options.speed, options.sound, null, undefined, {
      from,
      // A pause in the lead-in hasn't consumed the first move of this
      // chunk. The preceding turn belongs to the previous chunk.
      settle: completed => settle(completed, before && completed === from),
      sample: (at, fraction) => player.current?.seekTurn?.(at, fraction),
    });
  }

  return <div className={s.echo}>
    <div className={c.row}>
      <h2 className={c.title} tabIndex={-1} ref={heading}>{title ?? t('动作演示', 'Move guide')}</h2>
      <button type="button" className={c.plain} onClick={() => exit(chunk)}>
        {t('回到节奏练习', 'Back to rhythm practice')}
      </button>
    </div>
    <div className={s.guide}>
      <div className={s.player}>
        <div className={s.stage} ref={stage}>
          {display === 'sim' && <AlgPlayer ref={player} onMountError={onMountError} puzzle="3x3" engine="sim" set=""
            setup={setup} orientation={grip} alg={moves.join(' ')} controlMode="none"
            sceneRot={/^L/.test(moves[0]) ? leftView : LBL_INITIAL_VIEW} interactionMode="view"
            hideResetView fillPane moveDurationMs={500} onReady={() => setMounted(true)} />}
          {display === 'diagram' && <VisualCube local view="iso" size={240} setup={[setup, ...moves.slice(0, step)].join(' ')}
            scheme={visualCubeSchemeForOrientation(grip)}
            alt={step ? t(`第 ${step} 步后的魔方状态`, `Cube after step ${step}`) : t('起始状态', 'Starting state')} />}
        </div>
        {ready && <AlgPlaybackControls step={step} count={moves.length} playing={playing}
          stepMarkers={markers} onScrub={seek} onTogglePlay={toggle}
          onStepBack={() => seek(step - 1)} onStepForward={() => single(step)}
          onResetView={display === 'sim' ? () => void player.current?.resetView?.() : undefined} />}
      </div>
      <div className={c.section}>
        <div className={c.row}>
          <div className={s.moveNow} aria-live={playing ? 'off' : 'polite'}>
            {waiting ? t(`从第 ${index+1} 步开始`, `Start at move ${index+1}`)
              : t(`第 ${index+1} 步`, `Move ${index+1}`)}
            <strong>{moves[index]}</strong>{cues?.[index]}
          </div>
          <PlaybackOptions {...options} busy={playing} />
        </div>
        <p className={c.hint}>{recorded
          ? t('跟着自己的节奏看动作。点一个记号可单看这一步。', 'Follow your own rhythm. Pick any move to see it on its own.')
          : t('点一个记号看单步，或播放整条。回到练习敲出自己的节奏，动作也会跟着变。', 'Pick a move or press play. Tap your own rhythm in practice to change the timing here.')}</p>
        <div className={s.guideSteps} ref={steps}>
          {cuts.map((start, i) => <div key={start}>
            <span className={c.hint}>{t(`第 ${i+1} 段`, `Chunk ${i+1}`)}</span>
            <div>
              {moves.slice(start, cuts[i+1]).map((move, j) => <button className={s.buttonControl} type="button" key={j}
                disabled={!ready} aria-current={start+j === index ? 'step' : undefined}
                aria-label={t(`演示第 ${start+j+1} 步 ${move}`, `Show move ${start+j+1} ${move}`)}
                onClick={() => single(start+j)}>
                {move}{cues && <small>{cues[start+j]}</small>}
              </button>)}
            </div>
          </div>)}
        </div>
        {display === 'diagram' && <p className={c.hint} role="status">
          {t('当前设备显示每步转完后的魔方图。', 'This view shows the cube after each move.')}
        </p>}
        {noAudio && <p className={c.hint} role="status">{t('无法播放声音，请跟随高亮。', 'Audio unavailable. Follow the highlight.')}</p>}
      </div>
    </div>
  </div>;
}
