'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, Check, Lightbulb, RotateCcw, Star, Undo2, X } from '@app-foundation/icons/lucide';
import { formatMoves, INV_MOVE, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import { useT } from '@/hooks/useT';
import { nextQuestion, notice, planDrops, preserves, resumeAt, safeDrops, type Continuation } from './coach';
import { ElbowQuestion } from './ElbowQuestion';
import { elbowAt, elbowLesson, growElbow, type ElbowLesson } from './elbow';
import { Carry } from './Carry';
import { bringOneMore, type SpacingPuzzle } from './spacing';
import { SpacingQuestion } from './SpacingQuestion';
import { describeMove, pieceName, side } from './explain';
import { Board, lookAt, MovePad, usePieceMask, useRevealLanding } from './Board';
import { atHome, complete, cross, crossHome, faces, filled, joined, slotProgress, slots, stickers, trace, type Slot } from './geometry';
import { fold, remainingScramble } from './insertions';
import { Partners, partnerInfo, type Selection } from './Partners';
import { firstLink } from './planner';
import type { Link } from './contacts';
import type { Lesson, Plan } from './planner';
import type { Replan } from './useLesson';

type Help = 'thinking' | 'error' | { path: Continuation; direction: boolean; wait?: number };

export function Practice({ lesson, replan, initial, rehearsal, resume, startFromHere, solved, next, compare, prefix, inCourse, vary }: {
  lesson: Lesson;
  replan: Replan;
  initial?: Slot;
  rehearsal?: { current: number; total: number; next: () => void };
  resume: () => void;
  startFromHere: (scramble: string) => void;
  solved: (moves: number[], independent: boolean, chosen?: Slot) => void;
  inCourse: boolean;
  vary?: () => void;
  next: () => void;
  compare: () => void;
  prefix: number[];
}) {
  const t = useT();
  const { pos, stage } = lesson;
  const player = useRef<AlgPlayerHandle>(null);
  const [moves, setMoves] = useState(prefix);
  const [reset, setReset] = useState(0);
  const [ready, setReady] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const undo = useRef(false);
  const log = useRef(prefix);
  const locked = useRef(false);
  const [help, setHelp] = useState<Help>();
  const [asked, setAsked] = useState<Continuation>();
  const [selection, setSelection] = useState<Selection | undefined>(initial ? { slot: initial } : undefined);
  const [pin, setPin] = useState<Link>();
  // Once we ask for a multi-turn plan, follow it. Do not interleave
  // greedy one-turn goals with a setup the learner has just made.
  const [lookingForDrop, setLookingForDrop] = useState(false);
  const [pick, setPick] = useState<number>();
  const [quiz, setQuiz] = useState<SpacingPuzzle>();
  const [showTurn, setShowTurn] = useState(false);
  const [growing, setGrowing] = useState(false);
  const [study, setStudy] = useState<ElbowLesson>();
  const [common, showCommon] = useState(false);
  const [assisted, setAssisted] = useState(!!initial);
  const [focus, setFocus] = useState(!!initial);
  const active = useRef<AbortController | null>(null);
  const lastPath = useRef<Plan | undefined>(undefined);
  const states = useMemo(() => trace(pos.start, moves), [moves, pos]);
  const now = states.at(-1)!;
  const lockedPrefix = rehearsal ? prefix.length : 0;
  const rehearsing = rehearsal && rehearsal.current < rehearsal.total;
  const remaining = lesson.guide.moves.length - lockedPrefix;
  const before = moves.length > lockedPrefix ? states.at(-2) : undefined;
  const seen = useMemo(() => before ? notice(lesson, before, now, moves.at(-1)!, t, asked, pin) : undefined,
    [before, lesson, moves, now, t, asked, pin]);
  const question = useMemo(() => typeof help === 'object' ? nextQuestion(pos, help.path, t) : undefined, [help, pos, t]);
  const done = complete(now, stage, lesson.fixed);
  const count = crossHome(now).length;
  const countSlots = slotProgress(now, stage, lesson.fixed);
  const independent = !lockedPrefix && (!prefix.length || !!reset) && !assisted;
  const match = done ? undefined : selection;
  const info = useMemo(() => match && partnerInfo(now, match), [match, now]);
  const protectedLink = pin && joined(now, pin.slot, pin.edge) ? pin : undefined;
  const carry = useMemo(() => lookingForDrop && protectedLink && !match && !help && !done ? safeDrops(now, protectedLink) : undefined,
    [lookingForDrop, protectedLink, now, match, help, done]);
  const justPlaced = carry && before && joined(before, carry.info.slot, carry.info.edge)
    ? cross.filter(e => !atHome(before, e) && atHome(now, e)) : [];
  const selected = carry?.picks.find(x => x.id === pick && x.landing?.safe);
  const bottom = selected?.landing?.turn;
  const bonus = useMemo(() => carry && bottom !== undefined ? bringOneMore(now, bottom, [carry.info]) : undefined,
    [carry, now, bottom]);
  const growth = useMemo(() => carry && selected && !quiz ? growElbow(now, carry.info, selected.id) : undefined,
    [carry, selected, quiz, now]);
  const elbow = useMemo(() => {
    if (done || match || quiz || !stage || help || study || pick !== undefined) return;
    const active = protectedLink?.slot ?? seen?.link?.slot;
    return active ? elbowAt(now, active) : undefined;
  }, [done, match, quiz, stage, help, study, pick, protectedLink, seen, now]);
  const suggestion = growing && growth ? growth.turn : quiz ? pick === quiz.id ? quiz.move : undefined : selected?.landing?.turn;
  const direction = typeof help === 'object' && help.direction && question !== undefined ? question.turn
    : showTurn ? suggestion : undefined;
  const needsSplit = protectedLink && typeof help === 'object' && !preserves(help.path.plan, protectedLink, help.path.at);
  const path = useMemo(() => match ? resumeAt(lesson, now, lastPath.current) : undefined, [lesson, match, now]);
  const preferred = useMemo(() => path?.plan.moves.slice(path.at, path.at + 3), [path]);
  const ids = useMemo(() => done ? [] : study ? study.elbow.ids
    : growing && growth ? growth.elbow.ids : match ? [match.slot.corner, ...info ? [info.edge] : []]
    : carry ? [carry.info.slot.corner, carry.info.edge, ...cross]
    : question?.ids ?? seen?.ids ?? [], [question, seen, done, match, info, carry, study, growing, growth]);
  const highlight = useMemo(() => study ? common ? study.elbow.common : ids.flatMap(stickers)
    : growing && growth ? [growth.next.sticker, ...stickers(growth.next.edge)] : info ? [info.sticker] : carry ? [carry.info.sticker, ...(pick === undefined ? [] : stickers(pick))]
    : ids.flatMap(stickers), [ids, info, carry, pick, common, study, growing, growth]);
  useRevealLanding(player, now, ready ? match?.slot.corner : undefined, true);
  const mask = usePieceMask(ids, focus && !!ids.length);
  const fixed = lesson.fixed?.map(s => side(s.name, t)).join(t('、', ', '));
  const compact = useMemo(() => fold(moves), [moves]);
  const own = useMemo(() => lockedPrefix ? fold(moves.slice(lockedPrefix)) : compact, [lockedPrefix, moves, compact]);
  const setup = useMemo(() => remainingScramble(pos, compact), [pos, compact]);
  const tooLong = setup.split(' ').length > 60;

  useEffect(() => () => { active.current?.abort(); }, []);
  function clearHint() {
    active.current?.abort();
    active.current = null;
    setHelp(undefined);
    setQuiz(undefined);
    setGrowing(false);
    setStudy(undefined);
    showCommon(false);
    setShowTurn(false);
    setPick(undefined);
  }
  function select(next?: Selection) {
    clearHint();
    setSelection(next);
    setFocus(!!next);
    if (next) {
      setAssisted(true);
      lookAt(player.current, now, next.slot.corner);
    }
  }
  function openPartners() {
    if (!carry && seen?.chance) {
      select({ slot: seen.chance.slot, cover: seen.chance.extra });
      return;
    }
    const choices = lesson.fixed ?? slots;
    const expected = firstLink(lesson.guide)?.slot;
    const slot = expected && !filled(now, expected) ? expected : choices.find(s => !filled(now, s)) ?? choices[0];
    select({ slot });
  }
  function pickSticker(sid?: string) {
    if (!match || !sid) return;
    const slot = (lesson.fixed ?? slots).find(s => stickers(s.corner).includes(sid));
    if (slot) select({ slot, cover: faces(slot.corner)[stickers(slot.corner).indexOf(sid)] });
  }
  function inspectElbow() {
    if (!elbow) return;
    const keeper = protectedLink ?? seen?.link;
    let path = resumeAt(lesson, now, lastPath.current, keeper);
    if (!path && keeper && elbow.direct !== undefined) {
      const drops = carry ?? safeDrops(now, keeper);
      if (drops) path = planDrops(lesson, now, drops, moves.at(-1));
    }
    const preview = path && elbowLesson(path.plan, path.at);
    if (path && preview?.elbow.slot === elbow.slot) lastPath.current = path.plan;
    clearHint();
    setAssisted(true);
    setStudy(preview?.elbow.slot === elbow.slot ? preview : { elbow, comparison: undefined });
    lookAt(player.current, now, elbow.slot.corner);
  }
  function pickEdge(id: number) {
    setGrowing(false);
    setPick(id);
    setShowTurn(false);
    lookAt(player.current, now, id);
  }
  function addEdge(q: SpacingPuzzle) {
    setQuiz(q);
    setShowTurn(false);
    setPick(q.options.length === 1 ? q.id : undefined);
    lookAt(player.current, now, q.options.length === 1 ? q.id : q.waiting[0]);
  }
  function release() {
    clearHint();
    setPin(undefined);
  }
  function protect(link: Link) {
    setAssisted(true);
    setPin(link);
    setLookingForDrop(true);
  }
  function useBlock() {
    if (info?.reason === 'joined') protect({ slot: info.slot, edge: info.edge });
    select();
  }
  async function ask() {
    if (carry && suggestion !== undefined) { setShowTurn(true); return; }
    if (quiz) { pickEdge(quiz.id); return; }
    if (typeof help === 'object') {
      setHelp({ ...help, direction: true });
      return;
    }
    clearHint();
    const request = new AbortController();
    active.current = request;
    try {
      let path = resumeAt(lesson, now, lastPath.current, protectedLink);
      if (carry) path ??= planDrops(lesson, now, carry, moves.at(-1));
      if (!path) {
        setHelp('thinking');
        const goal = protectedLink && stage === 1 && !lesson.fixed ? { ...lesson, fixed: [protectedLink.slot] } : lesson;
        const plan = await replan(goal, moves, request.signal, protectedLink);
        if (!plan || request.signal.aborted) return;
        path = { plan, at: 0 };
      }
      lastPath.current = path.plan;
      let wait: number | undefined;
      if (carry && preserves(path.plan, carry.info, path.at)) {
        // Respect manual choices. On request, show a direct landing,
        // a shared D turn, or the reason to postpone a tempting drop.
        setHelp(undefined);
        const { moves: sequence, bonds, states } = path.plan;
        const { at } = path, move = sequence[at];
        const drop = carry.picks.find(x => x.landing?.safe && x.landing.turn === move);
        if (drop) { pickEdge(drop.id); return; }
        if (at + 1 < sequence.length) {
          const more = bringOneMore(now, sequence[at + 1], [carry.info], move);
          if (more) { addEdge(more); return; }
        }
        wait = carry.picks.find(x => x.landing?.safe && bonds.some(b => b.edge === x.id &&
          b.from > at && b.from <= at + 2 && !atHome(states[b.from], x.id)))?.id;
      }
      setLookingForDrop(false);
      const next = nextQuestion(pos, path, t);
      setAssisted(true);
      setHelp({ path, direction: false, wait });
      lookAt(player.current, now, next.ids[0]);
    } catch {
      if (!request.signal.aborted) setHelp('error');
    }
  }
  function handleMove(move: string) {
    const m = MOVE_NAMES.indexOf(move.replace("2'", '2'));
    if (m < 0 || locked.current) return;
    setAsked(!undo.current && typeof help === 'object' ? help.path : undefined);
    clearHint();
    if (!undo.current && quiz?.move === m) setPick(quiz.id);
    if (!undo.current && growth?.turn === m) setLookingForDrop(false);
    const updated = undo.current ? log.current.slice(0, -1) : [...log.current, m];
    undo.current = false;
    log.current = updated;
    setBlocked(false);
    setMoves(updated);
    if (complete(trace(pos.start, updated).at(-1)!, stage, lesson.fixed)) {
      locked.current = true;
      if (!rehearsing) solved(fold(updated), independent, protectedLink?.slot);
    }
  }
  function restart() {
    clearHint();
    setSelection(undefined);
    setAsked(undefined);
    setPin(undefined);
    setAssisted(false);
    setFocus(false);
    lastPath.current = undefined;
    log.current = rehearsal ? prefix : [];
    locked.current = false;
    undo.current = false;
    setMoves(log.current);
    setReady(false);
    setReset(n => n + 1);
    setBlocked(false);
  }
  function undoTurn() {
    if (moves.length <= lockedPrefix || done) return;
    undo.current = true;
    if (!player.current?.applyUserMove?.(MOVE_NAMES[INV_MOVE[moves.at(-1)!]])) undo.current = false;
  }
  return <Board pos={pos} ready={ready} player={player} state={now} cue={study ? 'elbow' : match ? 'partners' : quiz ? 'spacing' : growing ? 'add' : 'play'}
    pieces={ids.length ? ids : undefined} focused={focus} onFocus={ids.length ? () => setFocus(v => !v) : undefined}
    cube={<AlgPlayer key={reset} ref={player} puzzle="3x3" set="" setup={(reset && !rehearsal) || !prefix.length ? pos.setup : pos.setup + ' ' + formatMoves(prefix)} orientation={pos.orientation}
      alg="" engine="sim" fillPane controlMode="none" hideResetView interactionMode="turn"
      onReady={() => setReady(true)} onUserMove={handleMove} highlightedStickers={highlight} stickeringAtStep={mask}
      onCubeletTap={match ? s => pickSticker(s.stickerId) : carry && !study && !growing ? s => {
        const found = carry.picks.find(p => stickers(p.id).includes(s.stickerId ?? ''));
        if (found && (!quiz || quiz.options.includes(found.id))) pickEdge(found.id);
      } : undefined}
      moveHint={direction === undefined ? undefined : MOVE_NAMES[direction]}
      allowUserLayerTurn={move => /^[URFDLB]2?'?$/.test(move)}
      onBlockedUserLayerTurn={() => setBlocked(true)} lockUserTurns={() => locked.current} />}
    footer={<div className="xc-progress" aria-live="polite">
      <span data-ok={count === 4}>{count === 4 && <Check size={16} />}{t('十字', 'Cross')} {count}/4</span>
      {stage > 0 && <span data-ok={countSlots >= stage}>{countSlots >= stage && <Check size={16} />}{t('整槽', 'Slots')} {countSlots}/{stage}</span>}
    </div>}>
    <div className="xc-instruction-top">
      {done && inCourse && independent
        ? <span className="xc-star"><Star size={18} fill="currentColor" />{t('独立完成', 'Solved on your own')}</span>
        : match ? <button type="button" className="xc-quiet" onClick={() => select()}><X size={16} />{t('退出找搭档', 'Close partners')}</button>
        : rehearsal ? <span>{t(`接力练习 ${rehearsal.current} / ${rehearsal.total}`, `Finish practice ${rehearsal.current} / ${rehearsal.total}`)}</span>
        : <span>{assisted ? t('提示练习', 'With hints') : !independent ? t(`接着前 ${prefix.length} 步`, `After move ${prefix.length}`) : t('自主练习', 'Free solve')}</span>}
      <button type="button" className="xc-quiet xc-trial" onClick={resume}>{t('回到引导', 'Back to lesson')}<ArrowRight size={15} /></button>
    </div>
    {study ? <ElbowQuestion pos={pos} study={study} locate={id => lookAt(player.current, now, id)}
      reveal={() => showCommon(true)} close={clearHint} />
      : match ? <Partners key={moves.length + '/' + match.slot.name + '/' + match.cover} pos={pos} now={now}
      selection={match} options={lesson.fixed ?? slots} select={select} ready={ready} preferred={preferred}
      turn={m => player.current?.applyUserMove?.(m)} finish={useBlock} locate={id => lookAt(player.current, now, id)} />
      : quiz ? <div className="xc-body xc-practice" aria-live="polite">
        <SpacingQuestion pos={pos} puzzle={quiz} picked={pick} pick={pickEdge} />
        {direction !== undefined && <p className="xc-tip"><strong>{MOVE_NAMES[direction]}</strong>{describeMove(direction, t)}</p>}
        {blocked && <p role="status" className="xc-notice">{t('这道题只转外层。', 'Use outer turns for this exercise.')}</p>}
      </div>
      : carry ? <Carry pos={pos} now={now} puzzle={carry} picked={pick} pick={pickEdge} previous={justPlaced}
          growth={growth} growing={growing} grow={() => {
            setGrowing(true);
            setShowTurn(false);
            lookAt(player.current, now, carry.info.slot.corner);
          }}
          direction={direction} blocked={blocked} add={bonus ? () => addEdge(bonus) : undefined} />
      : <div className="xc-body xc-practice" aria-live="polite">
      {done && <Image unoptimized src="/deskpet/rootbeast-3d/catch-star.webp?v=1" alt="" width={82} height={82} className="xc-pet" />}
      <h2>{done ? t(`${own.length} 步完成！`, `Solved in ${own.length} ${own.length === 1 ? 'move' : 'moves'}!`)
        : typeof help === 'object' && help.wait !== undefined
        ? t(`先留着${pieceName(pos, help.wait, t)}搭柱块`, `Save the ${pieceName(pos, help.wait, t)} for a block`)
        : question ? t('这一转看哪里？', 'What should you watch?')
        : seen?.headline ?? (rehearsal?.current === 1 ? t('最后一段交给你', 'You take the last part')
          : rehearsing ? t('这次早点接手', 'Start a little earlier') : rehearsal ? t('整把自己来', 'Try the whole scramble') : t('轮到你了', 'Your turn'))}</h2>
      <p>{done && rehearsing ? (rehearsal.current + 1 === rehearsal.total
        ? t('记住刚才怎么收尾。下一关从打乱开始，看你能不能再走到这里。', 'Remember the finish. Can you get back here from the scramble?')
        : t('记住刚才怎么收尾。下一关多接手一段，看看能不能把它们连起来。', 'Remember the finish. Next time, link it to the part just before it.'))
        : done && assisted ? t('你跟着线索完成了。重来一次，看看能不能提前想出下一转。', 'You solved it with hints. Try again and predict the next turn yourself.')
        : done && !independent ? t('你自己走完了后半段。点「重来」，试着从头做一次。', 'You finished the rest yourself. Reset and try the whole route.')
        : done ? t('这是你自己找到的解法。可以和课堂里的路线对照，看看从哪一步开始不同。', 'You found your own solution. Compare it with the lesson and spot where the routes diverge.')
        : question?.text ?? seen?.text ?? (rehearsal
          ? t(`课堂从这里用了 ${remaining} 步。先自己想一想，走别的路也算。`, `The lesson took ${remaining} ${remaining === 1 ? 'move' : 'moves'} from here. Think first. Any solution counts.`)
          : t('拖动贴纸拧魔方，拖空白转视角。也可以点下面的记号。', 'Drag a sticker to turn a layer, or drag empty space to orbit. The buttons work too.'))}</p>
      {stage > 0 && !done && !question && !seen && <p className="xc-small">{fixed ? t(`完成十字和${fixed}槽。`, `Solve the cross and fill ${fixed}.`)
        : stage === 1 ? t('十字加任意一槽都算完成。', 'Solve the cross and any one slot.') : t('十字加任意两个完整槽都算完成。', 'Solve the cross and any two complete slots.')}</p>}
      {needsSplit && <p className="xc-notice">{t('找到的短路线会把这两块暂时分开。可以换个搭档，或继续试自己的走法。', 'The short route found would split your block. Try another partner or keep exploring your own route.')}</p>}
      {direction !== undefined && <p className="xc-tip"><strong>{MOVE_NAMES[direction]}</strong>{describeMove(direction, t)}</p>}
      {help === 'error' && <p role="status" className="xc-notice">{t('这次没取到线索。刚才拧的都还在，可以再试一次。', 'Could not find a hint. Your moves are safe. Try again.')}</p>}
      {blocked && <p role="status" className="xc-notice">{t('这道题只转外层。', 'Use outer turns for this exercise.')}</p>}
    </div>}
    {!done && !match && !study && <>
      <div className="xc-inline xc-coach">
        {elbow && !elbow.solved && <button type="button" className="xc-quiet" onClick={inspectElbow}>
          {t('三块一起走', 'Move the L')}
        </button>}
        {!help && seen?.chance && <button type="button" className="xc-quiet" onClick={openPartners}>
          {t('试试接上', 'Try the join')}
        </button>}
        {direction === undefined && <button type="button" className="xc-quiet" onClick={ask} disabled={!ready || help === 'thinking'}>
          <Lightbulb size={16} />{help === 'thinking' ? t('在想下一转', 'Finding a path') : question || suggestion !== undefined ? t('显示转向', 'Show direction')
            : help === 'error' ? t('重试', 'Retry') : t('给条线索', 'Give me a clue')}
        </button>}
        {(help || quiz || (carry && pick !== undefined)) && <button type="button" className="xc-quiet" onClick={clearHint}><X size={15} />{t('收起', 'Hide')}</button>}
        {protectedLink && <button type="button" className="xc-quiet" onClick={release}>
          <X size={15} />{t('结束保护', 'Stop protecting')}
        </button>}
        {!protectedLink && seen?.link && !help && <button type="button" className="xc-quiet" onClick={() => protect(seen.link!)}>{t('保住它继续', 'Keep this block')}</button>}
        {stage > 0 && !help && !seen?.chance && <button type="button" className="xc-quiet" onClick={openPartners}>{t('找搭档', 'Find partners')}</button>}
        {!!ids.length && !carry && <button type="button" className="xc-quiet" onClick={() => lookAt(player.current, now, ids[0])}>
          {t('看这几块', 'Locate pieces')}
        </button>}
      </div>
      <MovePad ready={ready} turn={m => player.current?.applyUserMove?.(m)} />
    </>}
    <div className="xc-log" aria-label={t('我的转动', 'My moves')}>
      {own.length > 0 && <code>{!done && own.length > 17 ? '… ' : ''}{formatMoves(done ? own : own.slice(-17))}</code>}
    </div>
    {tooLong && !done && <p className="xc-notice">{t('当前打乱超过 60 步，请撤销几步或重来。', 'The current scramble exceeds 60 turns. Undo a few turns or restart.')}</p>}
    <div className="xc-actions">
      {done && rehearsing ? <button type="button" className="xc-primary" onClick={rehearsal.next}>
        {rehearsal.current + 1 === rehearsal.total ? t('挑战整把', 'Whole scramble') : t('再往前练', 'Start earlier')}<ArrowRight size={16} />
      </button> : done ? <>
        <button type="button" className="xc-primary" onClick={compare}>{t('比较我的解法', 'Compare my solution')}<ArrowRight size={16} /></button>
        <button type="button" className="xc-quiet" onClick={next}>{t('下一题', 'Next')}</button>
        {vary && <button type="button" className="xc-quiet" onClick={vary}>{t('换个方向练', 'Try a variation')}</button>}
      </>
        : <>
          <button type="button" className="xc-quiet" onClick={undoTurn} disabled={moves.length <= lockedPrefix}><Undo2 size={16} />{t('撤销', 'Undo')}</button>
          {!match && <button type="button" className="xc-quiet" disabled={!moves.length || tooLong || !setup} onClick={() => startFromHere(setup)}><Lightbulb size={16} />{t('从这里教我', 'Help from here')}</button>}
        </>}
      <button type="button" className="xc-quiet" onClick={restart} disabled={moves.length <= lockedPrefix && !help && !assisted}><RotateCcw size={16} />{t('重来', 'Reset')}</button>
    </div>
  </Board>;
}
