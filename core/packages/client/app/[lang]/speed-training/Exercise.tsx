'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, Check, ChevronLeft, ChevronRight, CircleHelp, Copy, EyeOff, Lightbulb, Move3D,
  RotateCcw, Undo2, X,
} from '@app-foundation/icons/lucide';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import type { SpeedAttempt, SpeedTrack } from '@cuberoot/shared/teaching';
import { tr, useLang } from '@/i18n/tr';
import { formatCubeMoveDescription } from '@/lib/alg-notation-display';
import { useT } from '@/hooks/useT';
import { useCopy } from '@/hooks/useCopy';
import Grip, { MoveLegend } from './Grip';
import { answerOrder } from './lessons';
import { canTurn, checkTurns, MAX_MOVES, turnGoal, solution, type Question } from '@cuberoot/shared/speed-training';
import { turnFeedback } from '@/lib/speed-training/feedback';
import { inputRhythm, rhythmText } from '@/lib/speed-training/rhythm';
import { TRACKS } from '@/lib/speed-training/tracks';
import { QuestionDiagram, sceneRotation } from './QuestionDiagram';
import DiagramPlayer from './DiagramPlayer';
import { useCubeDisplay } from '@/hooks/useCubeDisplay';
import { questionMask, reviewPosition, simulatorLink } from './mask';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import AppLink from '@/components/AppLink';
import BoolToggle from '@/components/BoolToggle';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle from '@/components/MoreToggle';
import TrainingFeedbackOverlay, { type TrainingFeedbackKind } from '@/components/TrainingFeedbackOverlay';
import { Tooltip } from '@/components/Tooltip';
import { independent, type Entry } from './practice-log';

const moveDurationMs = 650;
const modes = ['plan', 'turn'] as const;
const replays = ['solution', 'student'] as const;

export type DrillItem = { question: Question; byHand: boolean };

type Props = {
  question: Question;
  track: SpeedTrack;
  byHand: boolean;
  fixedMode: boolean;
  onMode: (turn: boolean) => void;
  onRecord: (attempt: SpeedAttempt, elapsed: number) => void;
  items: DrillItem[];
  index: number;
  recent: Entry[];
  jump: (position: number) => void;
  finish: () => void;
};

function usePracticeTime(paused: boolean) {
  const start = useRef(0);
  const elapsed = useRef(0);
  useEffect(() => {
    if (paused) return;
    function pause() {
      if (start.current) elapsed.current += performance.now() - start.current;
      start.current = 0;
    }
    function onVisibility() {
      pause();
      if (!document.hidden) start.current = performance.now();
    }
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      pause();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [paused]);
  return () => elapsed.current + (start.current ? performance.now() - start.current : 0);
}

function MovePad({ wide, disabled, preview, onSelect }: {
  wide: boolean; disabled: boolean; preview?: string; onSelect: (move: string) => void;
}) {
  const lang = useLang();
  const faces = wide ? ['R', 'U', 'F', 'L', 'D', 'B', 'r'] : ['R', 'U', 'F', 'L', 'D', 'B'];
  return <div className="sc-keys" style={{ gridTemplateColumns: `repeat(${faces.length}, 1fr)` }}>
    {['', "'", '2'].flatMap(suffix => faces.map(face => {
      const move = face + suffix;
      return <button data-sc-control type="button" key={move} title={formatCubeMoveDescription(move, lang)} disabled={disabled}
        aria-pressed={preview ? preview === move : undefined} onClick={() => onSelect(move)}>{move}</button>;
    }))}
  </div>;
}

function PhysicalCube({ q, answered }: { q: Question; answered: boolean }) {
  const t = useT();
  const { copied, copy, feedback } = useCopy({ scope: q.id });
  return <details className="sc-physical">
    <MoreToggle as="summary">{t('用手里的魔方练', 'Practise on a real cube')}</MoreToggle>
    <p>{t('从还原状态开始，白顶绿前。按顺序做完所有动作，转体也要做。', 'Start solved with white up and green in front. Follow all moves, including rotations.')}</p>
    <div className="sc-scramble">
      <code>{q.setup}</code>
      <button data-sc-control className="sc-link" onClick={() => void copy(q.setup)} aria-label={t('复制打乱', 'Copy setup')}>
        {copied ? <CopySuccessIcon size={18} /> : <Copy size={18} />}
      </button>
    </div>
    {feedback && !copied && <p role="status">{t('长按上面的转动记号即可复制。', 'Select the notation above to copy it.')}</p>}
    <MoveLegend />
    <p>{t('z2 绕前面中心把整颗翻半圈。y 像转顶面一样转整颗。', 'Roll the entire cube halfway around the front for z2. For y, turn the entire cube like U.')}</p>
    <AppLink href={simulatorLink(q, answered ? solution(q) : '')}>{t('在模拟器打开', 'Open in simulator')}</AppLink>
  </details>;
}

function Progress({ items, index, recent, jump }: Pick<Props, 'items' | 'index' | 'recent' | 'jump'>) {
  const t = useT();
  return <div className="sc-progress">
    <button data-sc-control onClick={() => jump(index - 1)} disabled={!index} aria-label={t('上一题', 'Previous question')}><ChevronLeft size={17} /></button>
    <span>{t(`第 ${index + 1} 题`, `Question ${index + 1}`)} <small>/ {items.length}</small></span>
    <div className="sc-rail">
      {items.map(({ question: q, byHand }, i) => {
        const entry = recent.findLast(row => row.speedAttempt.questionId === q.id && (row.speedAttempt.choice === null) === byHand);
        const status = !entry ? '' : independent(entry.speedAttempt) ? 'done' : 'review';
        return <Tooltip key={q.id + String(byHand)} content={tr(q.title) + (byHand ? t('，自己拧', ', Turn') : t('，看图选', ', Choose'))}>{tip => <button data-sc-control {...tip} aria-label={t(`第 ${i + 1} 题`, `Question ${i + 1}`)}
          data-state={status} aria-current={i === index ? 'step' : undefined}
          onClick={() => { if (i !== index) jump(i); }} />}</Tooltip>;
      })}
    </div>
    <button data-sc-control onClick={() => jump(index + 1)} disabled={index === items.length - 1}
      aria-label={t('跳到下一题', 'Skip to next question')}><ChevronRight size={17} /></button>
  </div>;
}

export default function Exercise({ question: q, track, byHand, fixedMode, onMode, onRecord, items, index, recent, jump, finish }: Props) {
  const t = useT();
  const lang = useLang();
  const player = useRef<AlgPlayerHandle>(null);
  const stage = useRef<HTMLDivElement>(null);
  const split = useRef<HTMLDivElement>(null);
  // A notation lookup is a free choice of letters. It cannot move the puzzle,
  // suggest a solution or add time to the student's first input.
  const [notation, setNotation] = useState('');
  const display = useCubeDisplay(stage);
  const diagram = display === 'diagram';
  const [simReady, setSimReady] = useState(false);
  const ready = diagram || simReady;
  const elapsed = usePracticeTime(!!notation || (byHand && !ready));
  const [hint, setHint] = useState(false);
  const [blind, setBlind] = useState(false);
  const [flat, setFlat] = useState(false);
  const [stroke, setStroke] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);
  const timing = useRef<{ times: number[]; edited: boolean; hidden: boolean }>({ times: [], edited: false, hidden: true });
  const [restore, setRestore] = useState({ moves: '', key: 0 });
  const [answer, setAnswer] = useState<SpeedAttempt | null>(null);
  const [replay, setReplay] = useState<typeof replays[number]>('solution');
  const [step, setStep] = useState(0);
  const [signal, setSignal] = useState<TrainingFeedbackKind | null>(null);
  const [warning, setWarning] = useState(false);
  const recorded = useRef(false);
  const moves = stroke.join(' ');
  const active = byHand && !answer;
  const alt = answer && (answer.choice === null ? answer.moves : q.answers[answer.choice]?.moves);
  const frame = useMemo(() => replay === 'student' && alt && !answer?.correct
    ? reviewPosition(q, alt) : q, [q, replay, alt, answer]);
  const feedback = useMemo(() => answer?.choice === null ? turnFeedback(q, moves) : null, [answer, q, moves]);
  const demo = replay === 'student' && alt ? alt : solution(q);
  const markers = useMemo(() => {
    let total = 0;
    return q.steps.map(item => { total += item.moves.split(' ').length; return total; });
  }, [q]);

  // Bring the demo back into view after a long answer, especially on a phone.
  useEffect(() => {
    if (stage.current && stage.current.getBoundingClientRect().top < -4) {
      stage.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, [answer]);

  const [order] = useState(() => answerOrder(q.id,
    recent.filter(entry => entry.speedAttempt.questionId === q.id).length));

  useEffect(() => {
    if (!signal) return;
    const timer = window.setTimeout(() => setSignal(null), 600);
    return () => window.clearTimeout(timer);
  }, [signal]);

  // The engine mounts its canvas before applying setup and stickering. Until
  // that frame is painted, show the same masked position as a static diagram.
  useEffect(() => {
    if (!mounted) return;
    let paint = requestAnimationFrame(() => {
      paint = requestAnimationFrame(() => setSimReady(true));
    });
    return () => cancelAnimationFrame(paint);
  }, [mounted]);

  function remount() {
    setSimReady(false);
    setMounted(false);
  }

  function submit(choice: number | null) {
    if (recorded.current || (choice === null && !moves)) return;
    recorded.current = true;
    const correct = choice === null ? checkTurns(q, moves).correct : choice === 0;
    const { times, edited, hidden } = timing.current;
    const attempt: SpeedAttempt = {
      speedTrack: track, questionId: q.id, hinted: hint, correct, choice, moves,
      ...(choice === null && !edited && times.length === stroke.length ? { moveTimes: [...times] } : {}),
      ...(choice === null && hidden && !edited ? { blind: true } : {}),
    };
    remount();
    setFlat(false);
    setAnswer(attempt);
    setBlind(false);
    setSignal(correct ? 'correct' : 'wrong');
    onRecord(attempt, elapsed());
  }

  function recordMove(move: string) {
    if (recorded.current || notation) return;
    timing.current.times.push(Math.min(86_400_000, Math.round(elapsed())));
    if (!blind) timing.current.hidden = false;
    setWarning(false);
    setStroke(prev => [...prev, move]);
  }

  function restoreMoves(keep: string[]) {
    // Do not label the time spent editing an earlier move as a pause.
    timing.current = { times: [], edited: true, hidden: false };
    remount();
    setStroke(keep);
    setWarning(false);
    setRestore(prev => ({ moves: keep.join(' '), key: prev.key + 1 }));
  }
  function showReplay(value: typeof replays[number]) {
    if (replay === value) return;
    remount();
    setReplay(value);
    setStep(0);
  }
  const rhythm = answer && inputRhythm(answer);
  const rhythmLabel = answer && rhythmText(answer);
  const setup = active && restore.moves ? q.setup + ' ' + restore.moves : q.setup;
  const studentChoice = answer && answer.choice !== null ? q.answers[answer.choice] : null;
  const fromBehind = frame.angle === 'backLeft' || frame.angle === 'backRight';
  const firstMove = q.steps[0].moves.split(' ')[0];
  const end = index + 1 === items.length;
  const topic = TRACKS[track];
  const playerKey = answer ? replay : restore.key;
  const stepMarkers = answer && replay === 'solution' ? markers.slice(0, -1) : undefined;
  const showNotation = () => {
    setFlat(false);
    setNotation('R');
    if (stage.current && stage.current.getBoundingClientRect().top < 0) {
      stage.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  };

  return <>
    <div ref={split} className="sc-split">
      <div ref={stage} className="sc-stage" id="sc-cube" data-site-surface="panel">
        <div className="sc-stage-head">
          <Grip setup={q.setup} />
          <div className="sc-angles">
            <button data-sc-control className="sc-link" disabled={blind || !ready} onClick={() => {
              setFlat(false);
              player.current?.setSceneRotation?.({
                x: Math.PI / 6, y: fromBehind ? -Math.PI / 6 : (frame.angle === 'left' ? 5 : -5) * Math.PI / 6, z: 0,
              });
            }}>{fromBehind ? t('看正面', 'See front') : t('看背面', 'See back')}</button>
            {frame.goal === 'oll' && !active && !answer && !notation ?
              <button data-sc-control className="sc-link" aria-pressed={flat} onClick={() => setFlat(!flat)}>
                {flat ? t('看立体图', '3D view') : t('看展开图', 'Flat view')}
              </button> :
              <button data-sc-control className="sc-link" disabled={blind || !ready} onClick={() => player.current?.setSceneRotation?.({
                x: frame.goal === 'oll' && !frame.focus ? Math.PI / 3 : -Math.PI / 3, y: -Math.PI / 7, z: 0,
              })}>{frame.goal === 'oll' && !frame.focus ? t('看顶面', 'See top') : t('看底面', 'See bottom')}</button>}
          </div>
        </div>
        <div className="sc-puzzle" data-ready={ready} data-flat={flat}>
          {diagram && <DiagramPlayer ref={player} key={playerKey} q={frame} moves={moves}
            alg={answer ? demo : ''} step={step} onStepChange={setStep} stepMarkers={stepMarkers}
            flat={flat} moveDurationMs={moveDurationMs} />}
          {display === 'sim' && <AlgPlayer ref={player} key={playerKey}
            engine="sim" puzzle="3x3" set="speed-training" alg={answer ? demo : ''}
            setup={setup} sceneRot={sceneRotation(frame)}
            moveHint={notation || (active && hint && !blind && !stroke.length ? firstMove : undefined)}
            fillPane hideResetView controlMode={answer ? 'full' : 'none'}
            autoPlay={!!answer} moveDurationMs={moveDurationMs} interactionMode={active && !notation ? 'turn' : 'view'}
            stickeringAtStep={questionMask(frame).atStep} onStepChange={setStep}
            stepMarkers={stepMarkers}
            allowUserLayerTurn={move => canTurn(q, move) && stroke.length < MAX_MOVES}
            lockUserTurns={() => !!notation || recorded.current || stroke.length >= MAX_MOVES}
            onBlockedUserLayerTurn={() => setWarning(true)}
            onReady={() => setMounted(true)}
            onUserMove={recordMove} />}
          {!diagram && (!ready || flat) && <div className="sc-static" aria-hidden="true">
            <QuestionDiagram q={frame} size={354} setup={setup} />
          </div>}
          {blind && active && <div className="sc-blind">
            <EyeOff size={42} />
            <strong>{t('凭记忆拧', 'Turn from memory')}</strong>
            <span>{t('用下面的字母键完成动作', 'Use the move keys to finish')}</span>
          </div>}
          <TrainingFeedbackOverlay kind={signal} correctLabel={t('答对了', 'Correct')} wrongLabel={t('再看看', 'Take another look')} />
        </div>
        <div className="sc-stage-foot">
          {answer && alt && alt !== solution(q) ? <LiquidGlassChips items={replays}
            ariaLabel={t('对比两种走法', 'Compare paths')} value={replay} onChange={showReplay}
            getLabel={value => value === 'solution' ? t('看示范', 'Example') : t('看我的走法', 'My route')} />
            : notation ? <span><Move3D size={17} />{diagram ? t('看字母，认方向', 'Read the turn direction') : t('拖动魔方，看看箭头', 'Drag to see the arrows')}</span>
            : active ? <BoolToggle label={t('遮住魔方', 'Hide the cube')} value={blind} onChange={value => {
              if (!value && stroke.length) timing.current.hidden = false;
              setBlind(value);
            }} />
            : <span><Move3D size={17} />{flat ? t('四边是侧面最上排', 'Outer strips show the sides') : answer ? t('拖进度条，慢慢看', 'Scrub to see each move') : diagram ? t('灰色先不看，点上方换角度', 'Ignore grey. Use the view buttons.') : t('灰色先不看，拖动换角度', 'Ignore grey pieces. Drag to rotate')}</span>}
          <button data-sc-control className="sc-link" onClick={() => { setFlat(false); void player.current?.resetView?.(); }}>
            <RotateCcw size={15} />{t('摆正', 'Reset view')}
          </button>
        </div>
      </div>
      <ResizeDivider className="sc-divider" direction={1} label={t('调整魔方区域宽度', 'Resize cube area')}
        aria-controls="sc-cube" getSize={() => stage.current?.getBoundingClientRect().width ?? 0}
        onResize={(_, requested) => {
          if (!split.current || !stage.current) return;
          split.current.style.setProperty('--cube-width', Math.round(requested) + 'px');
          return stage.current.getBoundingClientRect().width;
        }} />
      <section className="sc-task">
        <Progress items={items} recent={recent} index={index} jump={jump} />
        <h2>{notation ? t('看懂转动记号', 'Read move notation') : tr(q.title)}</h2>
        {notation ? <div className="sc-reference">
          <p className="sc-ask">{diagram ? t('点字母读方向。想象自己正对着要转的那一面。', 'Choose a move to read its direction. Imagine facing that side.') : t('点字母看箭头，魔方不会转。想象自己正对着要转的那一面。', 'Tap a move to see its arrows. The cube stays put. Look straight at the face you want to turn.')}</p>
          <div role="status" className="sc-direction"><code>{notation}</code>{formatCubeMoveDescription(notation, lang)}</div>
          <MovePad wide={q.goal === 'oll'} preview={notation} onSelect={setNotation} disabled={!ready} />
          <button data-sc-control className="sc-primary" onClick={() => setNotation('')}><ChevronLeft size={16} />{t('回到题目', 'Back to question')}</button>
          <p className="sc-rhythm">{t("带 ' 就反过来转，带 2 就转半圈。查字母时暂停计时。", "A ' reverses the turn. A 2 means halfway. Time pauses while you look up moves.")}</p>
        </div> : answer ? <div className="sc-feedback">
          <p className={'sc-verdict ' + (answer.correct ? 'is-good' : 'is-wrong')} role="status">
            {answer.correct ? <Check size={20} /> : <X size={20} />}
            {answer.correct ? answer.hinted ? t('跟着提示做对了', 'Correct with a hint') : t('答对了', 'Correct')
              : t('再看看这一步', 'Take another look')}
          </p>
          {feedback && <p>{tr(feedback)}</p>}
          {rhythmLabel && <div className="sc-rhythm">
            {tr(rhythmLabel)}
            {answer.correct && rhythm && rhythm.longestPauseMs > 500 && <strong>
              {t(`再练一次，把 ${rhythm.before} ${rhythm.after} 连起来。`, `Try joining ${rhythm.before} ${rhythm.after} next time.`)}
            </strong>}
          </div>}
          {!answer.correct && studentChoice && <p className="sc-missed">{t('你选了', 'You chose')} <strong>{tr(studentChoice.label)}</strong>{t('。', '. ')}{tr(studentChoice.why)}</p>}
          {answer.choice !== null && <strong className="sc-reply">{tr(q.answers[0].label)}</strong>}
          {frame === q && <p>{tr(q.answers[0].why)}</p>}
          {replay === 'student' ? <>
            {frame !== q && <p className="sc-rhythm">{t('回放里亮出了需要检查的块。', 'The replay highlights the pieces to check.')}</p>}
            <code className="sc-route">{alt}</code>
          </> :
            <ol className="sc-steps">{q.steps.map((item, i) => <li key={i}>
              <button data-sc-control onClick={() => player.current?.seekStep?.(markers[i])}
                aria-current={step <= markers[i] && (!i || step > markers[i - 1]) ? 'step' : undefined}>
                <code>{item.moves}</code><span>{tr(item.label)}</span>
              </button>
            </li>)}</ol>}
          <div className="sc-actions">
            <button data-sc-control className="sc-primary" onClick={() => end ? finish() : jump(index + 1)}>
              {end ? t('看练习记录', 'See results') : t('下一题', 'Next')}<ArrowRight size={17} />
            </button>
            <button data-sc-control className="sc-secondary" onClick={() => onMode(fixedMode ? byHand : true)}>
              {byHand ? t('再拧一次', 'Try again') : fixedMode ? t('再选一次', 'Try again') : t('自己拧一遍', 'Try it on the cube')}
            </button>
          </div>
        </div> : <>
          <p className="sc-ask">{tr(byHand ? turnGoal(q) : q.ask)}</p>
          {active ? <div className="sc-turns">
            <div className="sc-history-line" aria-live="polite">
              {moves ? <code>{moves}</code> : <span>{diagram ? t('点字母转动，看图检查每一步', 'Tap a move and check the diagram') : t('滑动色块，或点字母转动', 'Swipe a sticker or tap a move')}</span>}
              <button data-sc-control className="sc-link" disabled={!stroke.length} onClick={() => restoreMoves(stroke.slice(0, -1))}
                aria-label={t('撤销一步', 'Undo move')}><Undo2 size={18} /></button>
            </div>
            <MovePad wide={q.goal === 'oll'} disabled={!ready || stroke.length >= MAX_MOVES}
              onSelect={diagram ? recordMove : move => player.current?.applyUserMove?.(move)} />
            {warning && <small role="status">{t('请转最外层，或直接点字母。', 'Turn an outer layer or tap a move key.')}</small>}
            {stroke.length >= MAX_MOVES && <small role="status">{t('这一轮已满 60 步，请检查或重来。', '60 moves reached. Check the result or restart.')}</small>}
            <div className="sc-actions">
              <button data-sc-control className="sc-primary" disabled={!moves} onClick={() => submit(null)}>{t('检查', 'Check')}<Check size={17} /></button>
              <button data-sc-control className="sc-secondary" disabled={!moves} onClick={() => restoreMoves([])}>{t('重来', 'Restart')}</button>
            </div>
          </div> : <div className="sc-options">
            {order.map((choice, i) => <button data-sc-control key={choice} onClick={() => submit(choice)}>
              <span className="sc-letter">{'ABC'[i]}</span>
              <span>{tr(q.answers[choice].label)}</span>
              <ChevronRight size={18} />
            </button>)}
          </div>}
          <div className="sc-tools">
            <div className="sc-help">
              <button data-sc-control type="button" className="sc-hint" onClick={() => setHint(true)} disabled={hint}>
                <Lightbulb size={18} />{byHand ? t('提示第一步', 'First move') : t('给点提示', 'Hint')}
              </button>
              {!moves && !blind && <button data-sc-control type="button" className="sc-link" onClick={showNotation}>
                <CircleHelp size={16} />{t('认字母', 'Notation')}
              </button>}
            </div>
            {!fixedMode && <LiquidGlassChips items={modes} value={byHand ? 'turn' : 'plan'} ariaLabel={t('练习方式', 'Practice mode')}
              onChange={mode => onMode(mode === 'turn')}
              getLabel={mode => mode === 'plan' ? t('看图选', 'Choose') : t('自己拧', 'Turn')} />}
          </div>
          {hint && <p className="sc-clue" role="status">
            {byHand ? <><strong>{firstMove}</strong>　{formatCubeMoveDescription(firstMove, lang)}</> : tr(q.hint)}
          </p>}
        </>}
      </section>
    </div>
    <footer className="sc-bottom">
      <PhysicalCube q={q} answered={!!answer} />
      <AppLink href={topic.href}>{tr(topic.link)}<ArrowRight size={15} /></AppLink>
    </footer>
  </>;
}
