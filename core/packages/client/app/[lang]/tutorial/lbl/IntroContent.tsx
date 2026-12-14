'use client';

import ReadingFit from '../components/ReadingFit';

import { useEffect, useRef, useState } from 'react';
import { FM_IGNORED, FM_REGULAR } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import { engineHomeSid } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import PlaybackBar from '@/components/PlaybackBar';
import PlaybackScrubber from '@/components/PlaybackScrubber';
import AppLink from '@/components/AppLink';
import { RotateCcw } from '@app-foundation/icons/lucide';
import { tr, T } from '@/i18n/tr';
import { J_ALG, J_LESSON_MASK, LBL_BASICS, LBL_INITIAL_VIEW, LEFT, RIGHT } from './content';
import { resolvePlayerSetup } from '@/components/AlgPlayer/player-setup';
import { rightTopCornerStickers } from './complete-demo-state';
import AlgSteps from './AlgSteps';
import { useCubeOrbit } from './use-cube-orbit';
import { usePlayerVisible } from './use-player-visible';
import { getLblAlgGroups, opensOnLeft } from './alg-cues';
import { scheduleDemoPlay } from './schedule-demo-play';

const faceletMask = () => (piece: number, face: number) => engineHomeSid(piece, face, 3) === 'F2' ? FM_REGULAR : FM_IGNORED;

export function PieceLesson({ id }: { id: string }) {
  const player = useRef<AlgPlayerHandle>(null);
  const stopOrbit = useCubeOrbit(player, id);
  const visible = usePlayerVisible(player, id);
  const card = LBL_BASICS.find(item => item.id === id);
  return <div className="lbl-content lbl-content-pieces" data-tutorial-layout="A">
    <section className="lbl-demonstration lbl-piece-player" data-visible={visible} onPointerDownCapture={stopOrbit} aria-label={tr({ zh: '观察魔方', en: 'Explore the cube' })}>
      <AlgPlayer ref={player} puzzle="3x3" engine="sim" set={card?.mask ?? ''} alg="" startSolved orientation="z2" sceneRot={LBL_INITIAL_VIEW}
        stickeringAtStep={id === 'facelet' ? faceletMask : undefined}
        controlMode="none" hideResetView fillPane />
    </section>
    <section className="lbl-explanation"><ReadingFit pane>
      <p className="lbl-lead">{card ? tr(card.headline) : <T zh="表面一个彩色小方格，就是“一格”" en="Each colored square on the surface is a facelet" />}</p>
      <p>{card ? tr(card.hint) : <T zh="图中亮着的绿色小方格，叫“绿格”" en="The highlighted green square is a green facelet" />}</p>
    </ReadingFit></section>
  </div>;
}

const triggerMoves = [LEFT, RIGHT];
const jMoves = [J_ALG];
const jStartCorners = rightTopCornerStickers(resolvePlayerSetup('3x3', J_ALG, undefined, false));
const jEndCorners = rightTopCornerStickers('');
const faces: Record<string, { zh: string; en: string }> = {
  R: { zh: '右层', en: 'Right face' },
  L: { zh: '左层', en: 'Left face' },
  U: { zh: '顶层', en: 'Top face' },
  F: { zh: '前层', en: 'Front face' },
};
const variants = [
  { zh: '顺时针转一下', en: 'One clockwise quarter-turn' },
  { zh: '逆时针转一下', en: 'One counterclockwise quarter-turn' },
  { zh: '转两下', en: 'A half-turn' },
];

const turnLabels = [
  { zh: '顺时针', en: 'Clockwise' },
  { zh: '逆时针', en: 'Counterclockwise' },
  { zh: '半圈', en: 'Half-turn' },
];

const notationGroups = [
  { face: 'R', label: { zh: '右层', en: 'Right' }, turns: ['R', "R'", 'R2'] },
  { face: 'L', label: { zh: '左层', en: 'Left' }, turns: ['L', "L'", 'L2'] },
  { face: 'U', label: { zh: '顶层', en: 'Top' }, turns: ['U', "U'", 'U2'] },
  { face: 'F', label: { zh: '前层', en: 'Front' }, turns: ['F', "F'", 'F2'] },
  { face: 'd', label: { zh: '底下两层', en: 'Lower two' }, turns: ['d', "d'"] },
];

const notationMoves = notationGroups.flatMap(group => group.turns);

function notationCue(notation: string) {
  if (notation === 'U') return { zh: '勾', en: 'Hook' };
  if (notation === "U'") return { zh: '回', en: 'Back' };
  const doubled = notation.endsWith('2') && notation !== 'U2';
  const cue = getLblAlgGroups('structure', doubled ? notation[0] : notation)[0][0].cue;
  return doubled ? { zh: cue.zh + cue.zh, en: cue.en + ' twice' } : cue;
}

function NotationPicker({ notation, select }: { notation: string; select: (index: number) => void }) {
  const group = notationGroups.find(item => item.face === notation[0])!;
  return <div className="lbl-notation-picker">
    <LiquidGlassChips value={group.turns[0]}
      ariaLabel={tr({ zh: '选择转动层', en: 'Choose a layer to turn' })}
      items={notationGroups.map(item => ({ value: item.turns[0], label: tr(item.label) }))}
      onChange={turn => select(notationMoves.indexOf(turn))} />
    <div className="lbl-notation-actions" onClick={event => {
      if (!event.defaultPrevented && event.target instanceof Element && event.target.closest('button[data-selected]:enabled')) {
        select(notationMoves.indexOf(notation));
      }
    }}>
      <LiquidGlassChips value={notation}
        ariaLabel={tr({ zh: '选择转法', en: 'Choose a turn' })}
        items={group.turns.map((turn, index) => ({ value: turn, label: tr(turnLabels[index]) }))}
        onChange={turn => { if (turn !== notation) select(notationMoves.indexOf(turn)); }} />
    </div>
  </div>;
}

export function NotationLesson() { return <CyclingLesson mode="notation" />; }
export function TriggerOverview() { return <CyclingLesson mode="triggers" />; }
export function JOverview() { return <CyclingLesson mode="j" />; }


function CyclingLesson({ mode }: { mode: 'notation' | 'triggers' | 'j' }) {
  const triggers = mode === 'triggers';
  const j = mode === 'j';
  const moves = j ? jMoves : triggers ? triggerMoves : notationMoves;
  const finalStep = j ? getLblAlgGroups('corner-position', J_ALG).flat().length : triggers ? 4 : 1;
  const [index, setIndex] = useState(0);
  const [fading, setFading] = useState(false);
  const [playRequest, setPlayRequest] = useState(0);
  const [step, setStep] = useState(0);
  const [settled, setSettled] = useState(false);
  const [running, setRunning] = useState(true);
  const [revision, setRevision] = useState(0);
  const player = useRef<AlgPlayerHandle>(null);
  const manuallySought = useRef(false);
  const identity = `${index}:${revision}`;
  const visible = usePlayerVisible(player, identity);
  function select(next: number) {
    manuallySought.current = false;
    setRunning(false);
    setFading(false);
    setStep(0);
    setPlayRequest(0);
    setIndex(Math.max(0, Math.min(moves.length - 1, next)));
    setRevision(value => value + 1);
  }
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setRunning(false);
  }, []);
  const notation = moves[index];
  const turnVariant = notation.endsWith('2') ? 2 : notation.endsWith("'") ? 1 : 0;
  useEffect(() => {
    if (!visible) return;
    return scheduleDemoPlay(
      () => player.current,
      1000,
      opensOnLeft(notation),
      () => !manuallySought.current,
      () => setPlayRequest(value => value + 1),
    );
  }, [visible, identity, notation]);
  useEffect(() => {
    if (step < finalStep || (!running && !j)) return;
    let frame = 0;
    let timer = 0;
    const waitForTurn = () => {
      if (document.hidden || player.current?.isUserMovePending?.()) {
        frame = requestAnimationFrame(waitForTurn);
        return;
      }
      if (j) setSettled(true);
      if (mode === 'notation' && index === moves.length - 1) {
        setRunning(false);
        return;
      }
      if (running) timer = window.setTimeout(() => setFading(true), j ? 1800 : 1100);
    };
    frame = requestAnimationFrame(waitForTurn);
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [step, running, finalStep, j, mode, index, moves.length]);
  useEffect(() => {
    if (!fading || !running) return;
    const timer = window.setTimeout(() => {
      setStep(0);
      setSettled(false);
      setPlayRequest(0);
      setIndex(value => (value + 1) % moves.length);
      if (j) setRevision(value => value + 1);
      setFading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [fading, running, moves.length, j]);
  return <div className="lbl-content" data-tutorial-mode="teaching" data-tutorial-layout={j || triggers ? 'B' : 'A'}>
    <section className="lbl-demonstration lbl-notation-demonstration" aria-label={tr(j ? { zh: 'J公式轮播演示', en: 'J algorithm demonstration' } : triggers ? { zh: '左右公式轮播演示', en: 'Left and right trigger demonstration' } : { zh: '转动记号轮播演示', en: 'Move notation demonstration' })}>
      <div className="lbl-notation-player" data-visible={visible && !fading}>
      <AlgPlayer ref={player} key={identity} puzzle="3x3" engine="sim" set={j ? J_LESSON_MASK : ''} alg={moves[index]} startSolved={!j} orientation="z2"
        highlightedStickers={j ? step === 0 ? jStartCorners : settled ? jEndCorners : undefined : undefined}
        sceneRot={LBL_INITIAL_VIEW}
        controlMode="none" hideResetView interactionMode="none" fillPane playRequest={playRequest} onStepChange={setStep} moveDurationMs={1300} />
      </div>
      {mode === 'notation' && <div className="lbl-notation-controls">
        <div className="playback-bar-scrub">
          <PlaybackScrubber step={step} total={finalStep} disabled={!visible || fading}
            ariaLabel={tr({ zh: '当前转动的播放进度', en: 'Current turn progress' })}
            onScrub={next => {
              const adapter = player.current?.getPlayer();
              if (!adapter) return;
              manuallySought.current = true;
              setRunning(false);
              setFading(false);
              adapter.timestamp = next;
            }} />
        </div>
        <PlaybackBar step={index} total={moves.length - 1} playing={running}
          onSkipStart={() => select(0)} onStepBack={() => select(index - 1)}
          onStepForward={() => select(index + 1)} onSkipEnd={() => select(moves.length - 1)}
          onTogglePlay={() => {
            if (!running && index === moves.length - 1 && step >= finalStep) {
              select(0);
              setRunning(true);
            } else {
              if (!running && manuallySought.current) {
                manuallySought.current = false;
                if (step === 0) setPlayRequest(value => value + 1);
              }
              setFading(false);
              setRunning(value => !value);
            }
          }}
          trailing={<button type="button" className="playback-bar-btn playback-bar-reset-view" aria-label={tr({ zh: '重播当前转法', en: 'Replay this turn' })} onClick={() => select(index)}><RotateCcw size={14} /></button>}
          labels={{ skipStart: tr({ zh: '第一个转法', en: 'First turn' }), stepBack: tr({ zh: '上一个转法', en: 'Previous turn' }),
            play: tr({ zh: '继续轮播', en: 'Resume slideshow' }), pause: tr({ zh: '暂停轮播', en: 'Pause slideshow' }),
            stepForward: tr({ zh: '下一个转法', en: 'Next turn' }), skipEnd: tr({ zh: '最后一个转法', en: 'Last turn' }) }} />
      </div>}
    </section>
    <section className={`lbl-explanation lbl-notation-copy${j ? ' lbl-j-overview-copy' : ''}`} aria-live={mode === 'notation' ? undefined : 'polite'}><ReadingFit pane>
      {j ? <AlgSteps step="corner-position" alg={J_ALG} /> : triggers ? <>
        <p className="lbl-lead"><T zh="左公式和右公式是简短的手法" en="The left and right triggers are short move sequences" /></p>
        <p><T zh="在后面章节会反复出现，组合成其他长公式" en="They appear throughout later chapters as parts of longer algorithms" /></p>
        <p><T zh="反复练习，形成肌肉记忆" en="Practise until the moves become muscle memory" /></p>
      </> : <div className="lbl-notation-details">
        <div className="lbl-notation-summary" aria-live="polite" aria-atomic="true">
          <div className="lbl-notation-label">
            <code>{notation}</code>
            {notation[0] !== 'd' && <span className="lbl-notation-cue">{tr(notationCue(notation))}</span>}
          </div>
          <p className="lbl-notation-description">{notation[0] === 'd'
            ? <T zh="底下两层一起转" en="Turn the bottom two layers together" />
            : <T zh={faces[notation[0]].zh + variants[turnVariant].zh} en={`${faces[notation[0]].en} (${variants[turnVariant].en})`} />}</p>
        </div>
        <NotationPicker notation={notation} select={select} />
        <p className="lbl-notation-guide"><AppLink href="/notation" prefetch={false}><T zh="查看完整转动记号" en="View the full move notation guide" /></AppLink></p>
      </div>}
    </ReadingFit></section>
  </div>;
}
