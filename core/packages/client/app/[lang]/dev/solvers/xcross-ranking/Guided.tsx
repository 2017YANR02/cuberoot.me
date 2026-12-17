'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, Lightbulb, Play, RotateCcw, RotateCw, ScanSearch, Undo2 } from '@app-foundation/icons/lucide';
import { FACE_NAMES, formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import TrainingFeedbackOverlay from '@/components/TrainingFeedbackOverlay';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { Board, lookAt, pieceView, usePieceMask, useRevealLanding } from './Board';
import { Inspection, type Improvement } from './Inspection';
import { Diagram, sharedView, targets, FacePath, TurnArc } from './Diagram';
import { choicesFor, type Aim, type Choice } from './decisions';
import { caption, describeMove, feedback, findFirst, introduction, landingLabel, pieceColors, pieceName, pieceTip } from './explain';
import { crossHome, faceTile, stickers, trace, type Position, type State } from './geometry';
import type { Detour } from './insertions';
import { clue, partner, secondQuestion, watch } from './observe';
import { oneTurn, oneTurnText } from './oneTurn';
import type { Contents } from './useLesson';

function CompareTurn({ pos, detour, landed, label }: {
  pos: Position; detour: Pick<Detour, 'changed' | 'slot' | 'ordinary' | 'plain'>; landed: State; label: string;
}) {
  const t = useT();
  const { changed, slot, ordinary, plain } = detour;
  const id = changed[0];
  const show = [...new Set([...changed, slot.corner, slot.edge])];
  const angle = sharedView(plain, landed, show);
  return <div className="xc-contrast" role="group" aria-label={t('比较这两种走法的落点', 'Compare where the pieces land')}>
    {[plain, landed].map((state, i) => <div key={i}>
      <Diagram pos={pos} state={state} pieces={show} focus={id} view={angle} size={72} />
      <span><code>{i ? label : MOVE_NAMES[ordinary]}</code>{landingLabel(pos, state, i ? plain : landed, id, t)}</span>
    </div>)}
  </div>;
}

export function Guided({ contents, index, offset, go, finish, practice, solved, trySlot, improve, edges }: {
  contents: Contents;
  index: number;
  offset?: number;
  go: (index: number, offset?: number) => void;
  finish: () => void;
  practice: (moves: number[]) => void;
  solved: () => void;
  trySlot: (slot: string) => void;
  edges: (edge?: number) => void;
  improve?: Improvement;
}) {
  const t = useT();
  const { lesson: { pos, guide, fixed }, beats, notes } = contents;
  const player = useRef<AlgPlayerHandle>(null);
  const [ready, setReady] = useState(false);
  const [focused, setFocused] = useState(offset !== undefined);
  const [thinking, setThinking] = useState(false);
  const [hint, setHint] = useState(0);
  const [pairing, setPairing] = useState(false);
  const [attempt, setAttempt] = useState<Choice>();
  const [request, setRequest] = useState(0);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [tap, setTap] = useState<{ correct: boolean; count: number }>();
  const finding = index < 0;
  const group = beats[Math.max(0, index)];
  const note = notes?.steps[index];
  const groupIds = useMemo(() => watch(guide, group, note?.watch), [guide, group, note]);
  const beat = useMemo(() => offset === undefined ? group : oneTurn(guide, group, offset, groupIds), [guide, group, offset, groupIds]);
  const detail = offset === undefined ? undefined : oneTurnText(pos, guide, group, beat, t);
  const groupEnd = beat.to === group.to;
  const first = notes?.find ?? findFirst(guide, beats);
  const mate = partner(guide, first, beats[0]);
  const second = pairing && mate;
  const find = second ? second.id : first;
  const watching = offset === undefined ? groupIds : beat.focus;
  const piece = finding ? find : watching[0];
  const name = pieceName(pos, piece, t);
  const choices = useMemo(() => choicesFor(guide, beat, fixed), [guide, beat, fixed]);
  const explanation = note ? { ask: t(note.ask.zh, note.ask.en), why: t(note.why.zh, note.why.en) } : caption(pos, guide, group, t);
  const ask = detail?.ask ?? explanation.ask;
  const why = detail && !groupEnd ? detail.why : explanation.why;
  const intro = second ? secondQuestion(pos, first, second, t)
    : notes ? t(notes.intro.zh, notes.intro.en) : introduction(pos, guide, find, t);
  const showHint = hint > 0 && !attempt;
  const visible = useMemo(() => [...new Set([...targets(guide), ...(finding ? [find] : watching)])], [guide, finding, find, watching]);
  const stickering = usePieceMask(visible, focused || showHint);
  const focus = useMemo(() => {
    if (finding) return hint ? stickers(find) : pairing ? stickers(first) : [];
    return watching.flatMap(stickers);
  }, [finding, hint, find, first, pairing, watching]);
  const start: State = guide.states[beat.from];
  const sequence = attempt?.moves ?? beat.moves;
  const currentAlg = formatMoves(sequence);
  const prefix = formatMoves(guide.moves.slice(0, beat.from));
  const setup = [pos.setup, prefix].filter(Boolean).join(' ');
  const live = useMemo(() => trace(start, sequence)[Math.min(frame, sequence.length)], [start, sequence, frame]);
  const [firstView] = useState(() => pieceView(start, piece));

  // AlgPlayer reports a move when its animation begins. Wait until it
  // physically settles before inviting the next decision.
  useEffect(() => {
    if (!playing || frame < sequence.length) return;
    let raf = 0;
    const settle = () => {
      if (player.current?.isUserMovePending?.(false)) raf = requestAnimationFrame(settle);
      else setPlaying(false);
    };
    raf = requestAnimationFrame(settle);
    return () => cancelAnimationFrame(raf);
  }, [frame, sequence.length, playing]);

  function reset(next: number, turn?: number) {
    player.current?.seekStep?.(0);
    setHint(0);
    setPairing(false);
    setAttempt(undefined);
    setFrame(0);
    setPlaying(false);
    setTap(undefined);
    go(next, turn);
  }
  function choose(option: Choice) {
    if (playing || !ready) return;
    setHint(0);
    setFrame(0);
    setAttempt(option);
    setPlaying(true);
    setRequest(n => n + 1);
    setTap(undefined);
  }
  function advanceSearch() {
    setHint(0);
    if (!second && mate) setPairing(true);
    else {
      setPairing(false);
      go(0);
    }
  }
  function identify(id?: string) {
    const found = !!id && stickers(find).includes(id);
    setTap(last => ({ correct: found, count: (last?.count ?? 0) + 1 }));
    if (found) advanceSearch();
  }
  function reveal() {
    setHint(h => h + 1);
    setTap(undefined);
    lookAt(player.current, start, piece);
  }
  const goals: Record<Aim, string> = {
    shelter: t('先让一块躲开', 'Move one piece clear'),
    park: t('先借一个空位', 'Borrow a space'), insert: t('把缺的那块送入', 'Fill the gap'),
    restore: t('把底层转回来', 'Restore the bottom'), split: t('半圈中间能做什么？', 'What fits in a half turn?'),
    slot: t('把这对送进槽里', 'Fill the slot'), pair: t('让两块连起来', 'Join the pair'),
    block: t('角和十字棱先碰面', 'Build a block'), align: t('把几条棱一起对齐', 'Line up the edges'),
    relative: t('先看相对位置', 'Use the spacing'), edge: t('让棱对准中心', 'Match the centre'),
    position: t('先对好位置', 'Set up the next move'), setup: t('借一下顶层', 'Borrow the top'),
  };
  const response = !!attempt && !playing;
  const correct = response && attempt.correct;
  const joinedCorner = correct && groupEnd && group.slot && guide.bonds.some(b => b.slot === group.slot && b.from <= group.to)
    ? group.slot.corner : undefined;
  const followPair = group.aim === 'split' && offset !== undefined && beat.focus.length === 2;
  const crossTop = followPair && offset === 1;
  const compare = group.shelter ?? (group.aim === 'split' || group.aim === 'setup' ? guide.detour : undefined);
  const wrong = response && !attempt.correct;
  const face = FACE_NAMES[Math.floor(beat.moves[0] / 3)];
  const sameFace = !finding && choices.every(o => o.moves.length === 1 && MOVE_NAMES[o.moves[0]][0] === face);
  const rider = sameFace ? watching.find(id => faceTile(start, id, face) !== undefined) : undefined;
  const cell = rider === undefined ? undefined : faceTile(start, rider, face);
  const firstSteps = notes?.id === 'align' || notes?.id === 'two';
  const bothEdges = notes?.id === 'two' && beat.from === 0;
  const showPath = cell !== undefined && hint < 2 && (firstSteps || crossTop || wrong || hint === 1);
  // Seeing the white top sticker is not enough if the next question is
  // about the green front sticker on that same edge.
  const follow = joinedCorner ?? (showPath ? rider : piece);
  useRevealLanding(player, live, !thinking && !finding && !playing && ready ? follow : undefined,
    joinedCorner !== undefined || followPair || showPath);
  const last = index === beats.length - 1 && groupEnd;
  const handoff = finding || (correct && last) ? [] : [
    ...guide.moves.slice(0, beat.from), ...(response ? attempt.moves : []),
  ];
  useEffect(() => {
    if (last && correct) solved();
  }, [correct, last, solved]);
  const signal = response ? attempt.correct : tap?.correct;
  const message = finding ? intro : wrong ? feedback(pos, guide, beat, attempt, t) : correct ? why : ask;
  const heading = finding ? second ? t(`再找${name}`, `Now find the ${name}`) : t(`先找${name}`, `Find the ${name}`)
    : wrong ? t('看看哪里变了', 'What changed?') : correct ? (last ? t('做到了！', 'You got it!') : t('这一步对了', 'That works'))
      : detail?.title ?? (note?.heading ? t(note.heading.zh, note.heading.en) : goals[beat.aim]);

  if (thinking) return <Inspection pos={pos} plan={guide} first={first} close={() => setThinking(false)}
    fixed={fixed} trySlot={trySlot} practice={practice} improve={improve} edges={edges} />;

  return <Board pos={pos} player={player} focused={focused || showHint} state={live} pieces={visible} cue={`${index}/${offset}/${hint}/${pairing}`}
    onFocus={() => { setHint(0); setFocused(!(focused || showHint)); }}
    cube={<>
      <AlgPlayer ref={player} puzzle="3x3" set="" engine="sim" setup={setup} alg={currentAlg} orientation={pos.orientation}
        fillPane controlMode="none" hideResetView interactionMode="view" highlightedStickers={focus} sceneRot={firstView}
        stickeringAtStep={stickering} moveHint={!finding && hint > 1 ? MOVE_NAMES[beat.moves[0]] : undefined}
        moveDurationMs={510} waitForTurnBeforeAdvance playRequest={request} onStepChange={setFrame}
        onReady={() => setReady(true)} onCubeletTap={finding ? selection => identify(selection.stickerId) : undefined} />
      <div key={`${tap?.count}-${signal}-${request}`} className="xc-flash">
        <TrainingFeedbackOverlay kind={signal === undefined ? null : signal ? 'correct' : 'wrong'}
          correctLabel={t('正确', 'Correct')} wrongLabel={t('再试一次', 'Try again')} />
      </div>
    </>}
    footer={playing ? <div className="xc-playing">{sequence.map((m, i) =>
      <span key={i} aria-current={i + 1 === frame ? 'step' : undefined}>{MOVE_NAMES[m]}</span>)}</div>
      : <span><RotateCw size={15} aria-hidden />{t('拖动魔方看另一面', 'Drag the cube to look around')}</span>}>
    <div className="xc-instruction-top">
      {finding ? <>
        <CubeColorChip className="xc-piece" colors={pieceColors(pos, piece)} title="" />
        <button type="button" className="xc-quiet xc-think" onClick={() => {
          setReady(false);
          setRequest(0);
          setFrame(0);
          setThinking(true);
        }}>
          <Lightbulb size={16} />{t('怎么想到的？', 'How to plan')}
        </button>
      </> : <>
        <Tooltip content={t(`看${name}`, `Locate the ${name}`)}>{tip =>
          <button {...tip} type="button" className="xc-quiet xc-locate" disabled={playing} aria-label={t(`看${name}`, `Locate the ${name}`)}
            onClick={() => lookAt(player.current, live, piece)}>
            <CubeColorChip className="xc-piece" colors={pieceColors(pos, piece)} title="" /><ScanSearch size={15} />
          </button>
        }</Tooltip>
        <span>{offset === undefined ? t(`第 ${index + 1} 段，共 ${beats.length} 段`, `Part ${index + 1} of ${beats.length}`)
          : t(`第 ${index + 1} 段  ${offset + 1} / ${group.moves.length}`, `Part ${index + 1}  ${offset + 1} / ${group.moves.length}`)}</span>
      </>}
      <button type="button" className="xc-quiet xc-trial" onClick={() => practice(handoff)} disabled={playing}>
        {handoff.length ? t('接着拧', 'Take over') : t('自己拧', 'Free solve')}<ArrowRight size={15} />
      </button>
    </div>
    <div className="xc-body" aria-live="polite" aria-atomic="true">
      <h2>{heading}</h2>
      <p>{message}</p>
      {showPath && rider !== undefined && <FacePath face={face} pos={pos} pieces={crossTop || bothEdges ? watching : [rider]}
        before={wrong ? live : start} goal={guide.states[beat.to]} miss={wrong ? attempt.label : undefined} />}
      {showPath && hint === 1 && rider !== undefined && <p className="xc-tip">
        <Lightbulb size={17} />{firstSteps && face === 'U'
          ? t(`小方块是${pieceName(pos, rider, t)}的起点。哪支箭头能带它走到目标？`,
            `The square marks the start of the ${pieceName(pos, rider, t)}. Which arrow takes it to the target?`)
          : clue(pos, guide, beat, watching, t)}
      </p>}
      {correct && groupEnd && compare &&
        <CompareTurn pos={pos} detour={compare} landed={guide.states[group.to]} label={formatMoves(group.moves)} />}
      {finding && tap && !tap.correct && <p className="xc-notice">{t(`再看看颜色。需要找到的这块是${name}。`, `Check the colours again. Look for the ${name}.`)}</p>}
      {showHint && finding && <p className="xc-tip"><Lightbulb size={17} />{pieceTip(pos, start, find, t)}</p>}
      {!showPath && ((showHint && !finding) || wrong) && <div className="xc-target">
        <div>
          <Diagram pos={pos} state={guide.states[hint > 1 ? beat.from + 1 : beat.to]} pieces={watching} focus={piece} size={76} />
          <strong>{hint > 1 ? t('第一转之后', 'After one turn') : t('目标位置', 'Aim for this')}</strong>
        </div>
        <span>{hint > 1 ? <><b>{MOVE_NAMES[beat.moves[0]]}</b> {describeMove(beat.moves[0], t)}</>
          : clue(pos, guide, beat, watching, t)}</span>
      </div>}
    </div>
    {!finding && <div className="xc-answer-space">
      {response ? <div className="xc-chosen">
        <strong data-good={correct}>{correct && <Check size={21} />}{attempt.label}</strong>
        <button type="button" className="xc-quiet" onClick={() => choose(attempt)}><Play size={15} />{t('再看一遍', 'Replay')}</button>
      </div> : <div className="xc-choices" role="group" aria-label={t('选一个转法试试', 'Try a sequence')}>
        {choices.map(option => <button key={option.label} type="button" className="xc-move"
          aria-description={option.moves.length === 1 ? describeMove(option.moves[0], t) : undefined}
          aria-pressed={attempt === option} disabled={!ready || playing} onClick={() => choose(option)}>
          {showPath && cell !== undefined && <TurnArc cell={cell} move={option.moves[0]} />}{option.label}
        </button>)}
      </div>}
    </div>}
    <div className="xc-actions">
      {finding ? <>
        <button type="button" className="xc-primary" onClick={() => { setTap(undefined); advanceSearch(); }} disabled={!ready}>
          {hint ? t('继续', 'Continue') : t('找到了', 'I found it')}<ArrowRight size={18} />
        </button>
        {!hint && <button type="button" className="xc-quiet" onClick={reveal} disabled={!ready}><ScanSearch size={18} />{t('指给我看', 'Show me')}</button>}
        {improve && !second && <button type="button" className="xc-quiet" onClick={improve.show}>
          {guide.targets.length === 2 ? t('从 XCross 改起', 'Build on XCross') : t('从十字改起', 'Build on this cross')}
        </button>}
        {!guide.targets.length && (crossHome(pos.start).length < 3 || guide.moves.length > 2) && <button type="button" className="xc-quiet" onClick={() => edges()}>
          {t('一条条做', 'Edge by edge')}
        </button>}
      </> : <>
        <Tooltip content={offset ? t('上一转', 'Previous turn') : t('上一段', 'Previous part')}>{tip =>
          <button {...tip} type="button" className="xc-icon" disabled={playing} onClick={() => offset ? reset(index, offset - 1) : reset(index - 1)}
            aria-label={offset ? t('上一转', 'Previous turn') : t('上一段', 'Previous part')}><ChevronLeft size={20} /></button>
        }</Tooltip>
        {correct ? <button type="button" className="xc-primary" onClick={() => !groupEnd ? reset(index, offset! + 1) : last ? finish() : reset(index + 1)}>
          {!groupEnd ? t('下一转', 'Next turn') : last ? t('回顾解法', 'Review solution') : t('下一段', 'Next part')}<ArrowRight size={17} />
        </button> : wrong ? <button type="button" className="xc-primary" onClick={() => reset(index, offset)}>
          <Undo2 size={17} />{t('退回去再试', 'Undo and retry')}
        </button> : hint < 2 && <button type="button" className="xc-quiet" disabled={!ready || playing} onClick={reveal}><Lightbulb size={17} />{hint ? t('提示第一步', 'First turn') : t('给个提示', 'Hint')}</button>}
        {group.moves.length > 1 && !correct && <button type="button" className="xc-quiet" disabled={!ready || playing}
          onClick={() => reset(index, offset === undefined ? 0 : undefined)}>
          {offset === undefined ? t('拆开练', 'Break it down') : t('整段练', 'Whole part')}
        </button>}
        {correct ? <button type="button" className="xc-quiet" onClick={() => reset(index, offset)}><RotateCcw size={15} />{t('重试', 'Retry')}</button>
          : <button type="button" className="xc-quiet" disabled={!ready || playing} onClick={() => choose(choices.find(o => o.correct)!)}>
            <Play size={15} />{t('看示范', 'Show the move')}
          </button>}
      </>}
    </div>
  </Board>;
}
