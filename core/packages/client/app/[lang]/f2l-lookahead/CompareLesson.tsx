'use client';

import { useMemo, useState } from 'react';
import { Check, Play } from '@app-foundation/icons/lucide';
import { formatMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { useT } from '@/hooks/useT';
import { Board } from '../dev/solvers/xcross-ranking/Board';
import { colorName, pieceName, side, type Translate } from '../dev/solvers/xcross-ranking/explain';
import { cross, crossHome, filled, slots, slotsHome, type Position } from '../dev/solvers/xcross-ranking/geometry';
import type { Plan } from '../dev/solvers/xcross-ranking/planner';
import { Finish, Pair, useAnswer, type Exercise } from './LessonParts';
import { pairStage, pieces } from './pairs';
import { comparison, isIntegrated } from './plans';
import { ReplayCube, Steps, Transport, type Replay } from './Replay';
import { useWalkthrough } from './Walkthrough';
import { compareStops } from './teaching';

function name(plan: Plan, t: Translate) {
  if (!plan.crossAt) return t('已有十字', 'Cross in place');
  if (isIntegrated(plan)) return plan.states.every(s => filled(s, plan.targets[0]))
    ? t('保槽 XC', 'Preserved XC') : 'XCross';
  return 'Cross+1';
}

function Summary({ plan, pos, replay, id, reveal }: {
  plan: Plan; pos: Position; replay: Replay; id: 'A' | 'B'; reveal: boolean;
}) {
  const t = useT();
  const slot = plan.targets[0];
  const step = Math.min(plan.moves.length, replay.step);
  const state = plan.states[step];
  const after = plan.moves.length - plan.crossAt;
  const end = plan.states.at(-1)!;
  const inPlace = slotsHome(end).length;
  const ready = slots.filter(x => pairStage(end, x) === 'paired').length;
  const bond = plan.bonds.find(b => b.edge === slot.edge)!;
  return <div className="la-solution">
    <div className="la-solution-name">
      <strong>{id}　{reveal && name(plan, t)}</strong>
      <Pair pos={pos} slot={slot} />
      <span>{reveal && after > 0 && plan.crossAt > 0 ? `${plan.crossAt} + ${after} = ` : ''}
        {t(`${plan.moves.length} 步`, `${plan.moves.length} moves`)}</span>
    </div>
    <Steps moves={plan.moves} replay={replay} mark={reveal ? plan.crossAt : undefined} />
    <div className="la-live">
      <button type="button" className="xc-quiet" disabled={!reveal || plan.crossAt > replay.count} onClick={() => replay.go(plan.crossAt)}>
        <span>{t(`十字 ${crossHome(state).length}/4`, `Cross ${crossHome(state).length}/4`)}</span>
        {reveal && <span>{plan.crossAt ? t(`第 ${plan.crossAt} 步完成`, `at move ${plan.crossAt}`) : t('起手已好', 'at start')}</span>}
      </button>
      {reveal && <button type="button" className="xc-quiet" disabled={bond.from > replay.count} onClick={() => replay.go(bond.from)}>
        {bond.from ? t(`第 ${bond.from} 步配好`, `Paired at ${bond.from}`) : t('起手已配好', 'Paired at start')}
      </button>}
    </div>
    {reveal && <button type="button" className="xc-quiet la-outcome"
      disabled={plan.moves.length > replay.count} onClick={() => replay.go(plan.moves.length)}>
      {t(`收尾后入槽 ${inPlace} 组，顶层配好 ${ready} 对`, `At finish, ${inPlace} solved, ${ready} paired on top`)}
    </button>}
  </div>;
}

export default function CompareLesson({ exercise }: { exercise: Exercise }) {
  const t = useT();
  const routes = useMemo(() => comparison(exercise.course), [exercise.course]);
  if (!routes) return <div className="xc-loading">
    <p>{t('这一把在十字结束时就完成了前两层。', 'The first two layers are complete by the end of this cross.')}</p>
    <Finish exercise={exercise} />
  </div>;
  return <Duel exercise={exercise} left={routes.left} right={routes.right ?? undefined} />;
}

function Duel({ exercise, left, right }: { exercise: Exercise; left: Plan; right?: Plan }) {
  const { course, learn } = exercise;
  const { pos } = course;
  const t = useT();
  const stops = useMemo(() => right ? compareStops(pos, left, right, t) : [], [pos, left, right, t]);
  const { replay, open, lesson, moment } = useWalkthrough(pos, left, stops, { other: right });
  const record = useAnswer(exercise, replay);
  const [vote, setVote] = useState<'A' | 'B'>();
  const [feel, setFeel] = useState<number>();
  const [focused, setFocused] = useState(learn);
  const reveal = !!vote || learn || !right;
  const xc = right && isIntegrated(right) ? right : isIntegrated(left) ? left : undefined;
  const rating = xc === left ? 'A' : 'B';
  const integrated = right && isIntegrated(right) !== isIntegrated(left);
  const both = right && isIntegrated(left) && isIntegrated(right);
  const chosen = vote === 'A' ? left : vote === 'B' ? right : undefined;
  const title = !right ? t('看看这条路线怎样收尾', 'Follow the finish')
    : integrated ? t('这把值得做 XC 吗？', 'Would you plan an XCross?')
    : !left.crossAt && left.targets[0] === right.targets[0] ? t('同一组，哪条走法更顺手？', 'Same pair. Which insertion feels smoother?')
    : !left.crossAt ? t('十字已经做好，先接哪一组？', 'Cross solved. Which pair first?')
    : both ? t('两种 XC，你会选哪条？', 'Which XCross would you choose?')
      : t('哪一条更顺手？', 'Which plan feels smoother?');
  const tie = right && left.moves.length === right.moves.length;
  const opening = right && tie ? t('步数相同，', 'Both plans are the same length. ') : '';
  function surface(plan: Plan, id: 'A' | 'B') {
    const targets = plan.targets.flatMap(pieces);
    const marked = moment?.side === id ? moment.watch : targets;
    const ids = [...cross, ...targets];
    return {
      plan, pieces: ids, focused, onFocus: () => setFocused(v => !v),
      player: id === 'A' ? replay.left : replay.right,
      diagram: (id === 'A' ? replay.readyA : replay.readyB) === 'diagram',
      state: plan.states[Math.min(replay.step, plan.moves.length)],
      cube: <ReplayCube pos={pos} replay={replay} pieces={ids} highlighted={marked} second={id === 'B'}
        focused={focused} endFocus={plan.targets[0].corner} />,
      footer: <Summary plan={plan} pos={pos} replay={replay} id={id} reveal={reveal} />,
    };
  }
  const choose = (id: 'A' | 'B') => {
    if (vote) return;
    record({ vote: id, feel: xc ? feel : undefined, rated: xc && feel !== undefined ? rating : undefined, complete: true });
    setVote(id);
  };
  const keyPair = xc?.bonds.find(b => b.edge === b.slot.edge);
  const pairAt = keyPair?.from ?? 0;
  const keyMoves = [...new Set([left.crossAt, right?.crossAt ?? 0, pairAt])].filter(i => i > 0).sort((a, b) => a - b);
  return <section className="la-duel">
    <div className="la-duel-title">
      <h2>{title}</h2>
      <p className="la-copy">{!right ? t('点任一步，观察角棱从什么时候开始一起移动。', 'Select a move and see when the corner and edge begin moving together.')
        : !left.crossAt ? t('起手十字已好。比较两种入槽方法，再看收尾后还能直接接几对。', 'The cross is already solved. Compare the insertions and the pairs left on top.')
        : both ? t('两条路线都能同时做好十字和一组。再比步数、换手和留下的配对。', 'Both finish the cross and a slot together. Compare moves, regrips and pairs left on top.')
        : !xc ? t('本次候选没有找到十字和第一组同时完成的路线。比较实际找到的走法。', 'No simultaneous finish appeared in this search. Compare the routes found.')
        : opening + t('一起播放，看最后一条十字棱落下时，目标槽是否也做好了。', 'Play together. Is the target slot solved as the last cross edge drops?')}</p>
      {learn && right && !lesson && !vote && open}
    </div>
    <Board pos={pos} {...surface(left, 'A')} other={right ? surface(right, 'B') : undefined}>
      {!right && <p className="la-copy">{t('这次只找到一条不同的走法。可以逐步查看十字和角棱的连接。', 'Only one distinct plan was found. Inspect the cross and pair one turn at a time.')}</p>}
    </Board>
    <div className="la-duel-play">
      <span>{t(`${colorName(pos, 'D', t)}底${colorName(pos, 'F', t)}前`, `${colorName(pos, 'D', t)} down, ${colorName(pos, 'F', t)} front`)}</span>
      <Transport replay={replay} markers={reveal ? keyMoves : []} />
      <button type="button" className="xc-quiet" disabled={!replay.ready} onClick={() => replay.go(0, true)}>
        <Play size={15} />{right ? t('同步回放', 'Replay both') : t('从头播放', 'Replay')}
      </button>
    </div>
    {lesson ?? <>
    {reveal && xc && keyPair && <div className="la-guide la-xc-cue">
      <button className="xc-quiet" type="button" onClick={() => replay.go(pairAt)}>
        {pairAt ? t(`看 ${rating} 第 ${pairAt} 步`, `See ${rating} at move ${pairAt}`) : t('看起点', 'See start')}
      </button>
      {t(`${pieceName(pos, keyPair.edge, t)}和角从这里开始一直连着。第 ${xc.crossAt} 步十字完成时，${side(keyPair.slot.name, t)}槽也好了。`,
        `The ${pieceName(pos, keyPair.edge, t)} stays with its corner from here. The ${side(keyPair.slot.name, t)} slot is solved when the cross finishes at move ${xc.crossAt}.`)}
    </div>}
    {right && !vote ? <div className="la-vote">
      {xc && <label>{t(`路线 ${rating} 的顺手度`, `How smooth is ${rating}?`)}
        <input className="la-feel" type="range" min={0} max={100} value={feel ?? 50} step={1}
          onPointerUp={e => setFeel(Number(e.currentTarget.value))} onChange={e => setFeel(Number(e.target.value))} />
        <output>{feel === undefined ? t('选填', 'Optional') : `${feel} / 100`}</output>
      </label>}
      <div className="la-actions">
        {(['A', 'B'] as const).map(id => <button key={id} type="button" className="xc-custom" onClick={() => choose(id)}>
          {t(`我选 ${id}`, `Choose ${id}`)}
        </button>)}
      </div>
      <p className="la-copy">{xc ? t('50 分是一个选手的个人参考线。试拧后，按自己的手感投票。', '50 is one solver’s personal reference. Try both and choose by feel.')
        : t('比较记忆负担、换手和下一组的可见度。', 'Compare what you need to remember, regrips and visibility of the next pair.')}</p>
    </div> : <div className="la-vote">
      {vote && <div role="status" className="la-preference"><Check size={16} />
        <strong>{t(`你选了 ${vote}`, `You chose ${vote}`)}</strong>
        {xc && feel !== undefined && <span>{t(`路线 ${rating} 顺手度 ${feel} 分`, `Route ${rating} feel ${feel}/100`)}</span>}
        <span>{learn ? t('试完两条再选，手感由你判断。', 'Judge the feel after trying both.')
          : t('只记偏好，不计对错。', 'Preference only. No right or wrong answer.')}</span>
      </div>}
      <Finish exercise={exercise}>
        {chosen && chosen.moves.length <= 60 && slotsHome(chosen.states.at(-1)!).length < 4 && <button type="button" className="xc-quiet"
          onClick={() => exercise.follow('relay', formatMoves(chosen.moves))}>
          {t(`沿 ${vote} 继续做 F2L`, `Continue F2L on ${vote}`)}
        </button>}
      </Finish>
    </div>}
    </>}
  </section>;
}
