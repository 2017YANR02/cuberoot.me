'use client';

import { useMemo, useState } from 'react';
import { ScanSearch } from '@app-foundation/icons/lucide';
import { formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { useT } from '@/hooks/useT';
import { lookAt } from '../dev/solvers/xcross-ranking/Board';
import { pieceColors, pieceName, place, readingOrder, side, type Translate } from '../dev/solvers/xcross-ranking/explain';
import { cross, faces, filled, location, slots, type Slot } from '../dev/solvers/xcross-ranking/geometry';
import { CaseLink, Finish, Hint, landing, SlotPicker, StagePicker, stageName, Takeaway, useAnswer, type Exercise } from './LessonParts';
import { movingSteps, observation, trackingOptions } from './plans';
import { pairStage, pieces, type PairStage } from './pairs';
import { LessonBoard, Steps, type Replay } from './Replay';
import { useWalkthrough } from './Walkthrough';
import { trackStops } from './teaching';

function selectionTip(option: ReturnType<typeof trackingOptions>['options'][number], t: Translate) {
  const { slot, turns, onTop, connected, solved } = option;
  const name = side(slot.name, t);
  if (!turns.length) return t(`${name}这组全程不动。先记住它，再腾出注意力看另一组。`,
    `The ${name} pair stays put. Remember its position and track another pair.`);
  if (solved) return t('四组起手都已入槽。观察做十字时哪一组会被带出来。', 'All four slots start solved. Which pair will move out as you make the cross?');
  const start = connected ? t('起手就连在一起', 'starts connected')
    : onTop === 2 ? t('角和棱都在三楼', 'starts with both pieces on top')
    : onTop ? t('有一块在三楼', 'has one piece on top')
    : t('两块都在下方', 'starts below the top layer');
  return t(`${name}这组${start}，有 ${turns.length} 步要追。`, `The ${name} pair ${start} with ${turns.length} turn${turns.length === 1 ? '' : 's'} to track.`);
}

function Trace({ replay, slot, yaw }: { replay: Replay; slot: Slot; yaw: number }) {
  const t = useT();
  const { moves, states } = replay.line;
  const marks = pieces(slot).map(id => movingSteps(replay.line, id));
  return <div className="la-trace">
    <div className="la-trace-heading">
      <strong>{t('逐步追踪', 'Piece paths')}</strong>
      <span>{t('高亮表示这一步带动了该块。字母顺序对应色块顺序。', 'Highlighted positions moved on this turn. Letters follow the sticker colours in order.')}</span>
    </div>
    <div className="la-trace-table">
      <div className="la-trace-key">
        <b>{t('走法', 'Move')}</b><span>{t('角块', 'Corner')}</span><span>{t('棱块', 'Edge')}</span>
      </div>
      {states.map((s, i) => <button className="la-trace-row" type="button" key={i} aria-current={i === replay.step ? 'step' : undefined}
        onClick={() => replay.go(i)}>
        <b>{i ? MOVE_NAMES[moves[i - 1]] : t('起点', 'Start')}</b>
        {pieces(slot).map((id, j) => <span key={id} data-moved={marks[j].includes(i - 1) || undefined}>{readingOrder(id, yaw).map(face => location(s, id)[faces(id).indexOf(face)]).join('')}</span>)}
      </button>)}
    </div>
  </div>;
}

export default function TrackLesson({ exercise }: { exercise: Exercise }) {
  const { course, learn } = exercise;
  const { pos } = course;
  const t = useT();
  const line = useMemo(() => observation(course), [course]);
  const { options, suggested } = useMemo(() => trackingOptions(line), [line]);
  const [slot, setSlot] = useState(() => exercise.startSlot ?? (course.example ? slots[0] : suggested));
  const [answers, setAnswers] = useState<Record<string, PairStage>>({});
  const answer = answers[slot.name];
  const end = line.states.at(-1)!;
  const expected = pairStage(end, slot);
  const stops = useMemo(() => trackStops(pos, line, slot, t), [pos, line, slot, t]);
  const { replay, lesson, moment, open } = useWalkthrough(pos, line, stops, { limit: answer ? line.moves.length : 0 });
  const record = useAnswer(exercise, replay, { slot: slot.name });
  const { corner, edge, turns } = options.find(x => x.slot === slot)!;
  const tip = options.find(x => x.slot === suggested)!;
  function track(s: Slot) {
    if (slot === s) return;
    setSlot(s);
    replay.go(0);
    lookAt(replay.left.current, pos.start, s.corner);
  }
  const touched = (indexes: number[]) => indexes.length ? indexes.map(i => `${i + 1} ${MOVE_NAMES[line.moves[i]]}`).join(t('、', ', ')) : t('不动', 'stationary');
  function choose(s: PairStage) {
    if (answer) return;
    setAnswers({ ...answers, [slot.name]: s });
    record({ correct: s === expected, complete: true });
    replay.go(0, true);
  }
  const target = pieces(slot);
  return <>
    <LessonBoard pos={pos} replay={replay} pieces={moment?.watch ?? [...target, ...cross]} highlighted={target} focusOn={slot.corner}
      endFocus={answer ? slot.corner : undefined} assist={learn} verdict={answer ? answer === expected : undefined} cue={slot.name + (answer ?? '')}>
      {lesson ?? <>
      <div className="la-eyebrow">
        <span>{course.cross.moves.length && course.cross.crossAt < line.moves.length ? t(`${line.moves.length} 步路线`, `${line.moves.length}-move opening`)
          : course.cross.moves.length ? t(`${line.moves.length} 步十字`, `${line.moves.length}-move cross`)
          : t(`十字已好，接着做 ${line.moves.length} 步`, `Cross solved. Follow the next ${line.moves.length} moves`)}</span>
        {learn && !answer ? open : <span>{t(`已追踪 ${Object.keys(answers).length} / 4`, `${Object.keys(answers).length} of 4 tracked`)}</span>}
      </div>
      <h2>{answer ? stageName(expected, t) : t('你想先追哪一组？', 'Which pair will you track?')}</h2>
      {!answer && <p className="la-copy">{learn ? t('选一组，先找含底色的角，再找同色的棱。在脑中走完下列步骤，猜最后的状态。', 'Pick a pair. Locate the corner with the bottom colour, then its matching edge. Predict the result before turning.')
        : t('在脑中走完这条路线，判断目标角棱的最终状态。', 'Trace the moves mentally. Where will the chosen pair end up?')}</p>}
      <SlotPicker pos={pos} value={slot} label={t('要追踪的角棱', 'Pair to track')} detail={learn && !answer ? s => {
        const n = options.find(x => x.slot === s)!.turns.length;
        return n ? t(`追 ${n} 步`, `${n} turn${n === 1 ? '' : 's'}`) : t('不动', 'Still');
      } : undefined} onChange={track} />
      <div className="la-locate">
        {target.map(id => <button type="button" className="xc-quiet" key={id}
          onClick={() => lookAt(replay.left.current, replay.state, id)}>
          <CubeColorChip className="la-chip" colors={pieceColors(pos, id)} title="" />
          {pieceName(pos, id, t)}<ScanSearch size={14} />
        </button>)}
      </div>
      <Steps moves={line.moves} replay={replay} accent={learn || answer ? turns : []} />
      {answer ? <>
        <Takeaway correct={answer === expected}>
          {landing(end, slot, t)} <CaseLink state={end} slot={slot} />
        </Takeaway>
        <p className="la-copy">{t('点走法回看单步，或切换另一组继续猜。', 'Select a move to inspect it, or switch pairs for another prediction.')}</p>
        <Finish exercise={exercise} slot={slot}>
          {!filled(end, slot) && <button type="button" className="xc-quiet"
            onClick={() => exercise.follow('relay', formatMoves(line.moves), slot)}>
            {t('接着做这一组', 'Insert this pair next')}
          </button>}
        </Finish>
      </> : <>
        {learn && <div className="la-guide">
          <span>{slot !== suggested && (turns.length
            ? t(`只追标出的 ${turns.length} 步。`, `Track the ${turns.length} highlighted turn${turns.length === 1 ? '' : 's'}. `)
            : t('这条路线碰不到你选的两块。', 'Neither selected piece moves. '))}
            {!answers[suggested.name] && selectionTip(tip, t)}
            {corner.some(i => edge.includes(i)) && t('角棱同时动，只记一次。', ' Count a turn moving both pieces once.')}
          </span>
          {slot !== suggested && !answers[suggested.name] && <button type="button" className="xc-quiet la-try-pair" onClick={() => track(suggested)}>
            {t(`试追${side(suggested.name, t)}`, `Try ${side(suggested.name, t)}`)}
          </button>}
        </div>}
        <StagePicker choose={choose} expected={expected} />
        <Hint key={slot.name}>
          {t(`角从${place(pos.start, slot.corner, t)}出发，受影响的步骤为 ${touched(corner)}。棱从${place(pos.start, slot.edge, t)}出发，受影响的步骤为 ${touched(edge)}。`,
            `The corner starts at the ${place(pos.start, slot.corner, t)} (${touched(corner)}). The edge starts at the ${place(pos.start, slot.edge, t)} (${touched(edge)}).`)}
        </Hint>
      </>}
      </>}
    </LessonBoard>
    {answer && <Trace replay={replay} slot={slot} yaw={pos.yaw} />}
  </>;
}
