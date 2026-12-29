'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, Check, Copy, Play, ScanSearch } from '@app-foundation/icons/lucide';
import { formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { CUBE_COLOR_LETTER_FOR_FACE, CUBE_COLOR_NAMES } from '@cuberoot/puzzle-render-core/support/cube-colors';
import { orientedFaceColors } from '@cuberoot/shared/timer/cube-orientation';
import { rotateMovesToFrame, Y_ROT_LABEL } from '@cuberoot/shared/timer/scramble-variants';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import { CompactSelect } from '@/components/CompactSelect';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle from '@/components/MoreToggle';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { Board, lookAt, useMask } from './Board';
import { Diagram, targets } from './Diagram';
import { decisions } from './decisions';
import { annotate } from './drills';
import { caption, methodTitle, outcome, side, takeaway, type Translate } from './explain';
import { cross, crossHome, isCorner, slotProgress, stickers, type Position } from './geometry';
import { watch } from './observe';
import { Predict } from './Predict';
import { predictions } from './forecast';
import { hasIdleTurn, type Plan } from './planner';
import { compareRevision } from './refine';
import { milestone, type Milestone } from './milestones';
import type { Contents } from './useLesson';

function compareMine(plan: Plan, guide: Plan, t: Translate) {
  const idle = plan.moves.findIndex((_, i) => hasIdleTurn(plan, i, i + 1));
  if (idle >= 0) {
    const turn = MOVE_NAMES[plan.moves[idle]];
    return t(`第 ${idle + 1} 步 ${turn} 没有动到任何目标块。试试跳过这一步，后面照原样拧，检查结果。`,
      `Move ${idle + 1}, ${turn}, leaves all your target pieces still. Try skipping it and keeping every move that follows.`);
  }
  const i = plan.moves.findIndex((m, i) => m !== guide.moves[i]);
  if (i < 0 || i >= guide.moves.length) return t('你用的就是这条教学解法。再做一遍，试着在动手前想好最后一段。',
    'You followed the same route. Try planning the last part before turning next time.');
  const own = MOVE_NAMES[plan.moves[i]], other = MOVE_NAMES[guide.moves[i]];
  const same = plan.targets.every(a => guide.targets.some(b => a.name === b.name));
  return t(`第 ${i + 1} 步开始不同。你转了 ${own}，教学转了 ${other}。${same ? '可以切换路线，看看哪条更好记。' : '两条路线选的槽也不一样。'}`,
    `The plans diverge at move ${i + 1}. You chose ${own}, the lesson uses ${other}. ${same ? 'Switch plans to see which is easier to remember.' : 'The plans also use different slots.'}`);
}

function FrontChoice({ pos, alg, onYaw }: { pos: Position; alg: string; onYaw: (n: number) => void }) {
  const t = useT();
  const items = Y_ROT_LABEL.map((yaw, value) => {
    const delta = Y_ROT_LABEL[(value + 4 - pos.yaw) % 4];
    const front = orientedFaceColors([pos.orientation, delta].filter(Boolean).join(' ')).F;
    const name = CUBE_COLOR_NAMES[front];
    const n = rotateMovesToFrame(alg, delta).split(' ').filter(m => m[0] === 'B').length;
    const label = t(name.zh + '前', name.en + ' front');
    const backs = n ? t(`${n} 次 B 面`, `${n} back ${n === 1 ? 'turn' : 'turns'}`) : t('不用 B 面', 'No back turns');
    return {
      value, ariaLabel: [label, yaw, backs].filter(Boolean).join(' '),
      label: <span className="xc-hold-choice"><CubeColorChip colors={CUBE_COLOR_LETTER_FOR_FACE[front]} title="" />
        {label}<code>{yaw || t('原位', 'Start')}</code><span>{backs}</span>
      </span>,
    };
  });
  const title = t('换拿法', 'Change front');
  return <CompactSelect items={items} value={pos.yaw} label={title} ariaLabel={title} valueText={items[pos.yaw].ariaLabel}
    variant="plain" unstyledTrigger triggerClassName="xc-quiet" keyboardListNavigation showArrow
    onChange={n => { if (n !== pos.yaw) onYaw(n); }} />;
}

export function Review({ contents, finished, mine, revised, showMine, practice, rehearse, next, nextLabel, vary, studying, study, onYaw, build, preferBuild, base, improve }: {
  contents: Contents;
  finished: boolean;
  mine?: Plan;
  revised?: Plan;
  showMine: boolean;
  practice: () => void;
  rehearse?: () => void;
  vary?: () => void;
  studying: Plan;
  study: (plan: Plan) => void;
  onYaw: (n: number) => void;
  build: (plan: Plan) => void;
  preferBuild: boolean;
  base: Plan | null;
  improve?: () => void;
  next: () => void;
  nextLabel: string;
}) {
  const t = useT();
  const { lesson } = contents;
  const { pos, guide, shortest, min, alternative } = lesson;
  const handle = useRef<AlgPlayerHandle>(null);
  const [selected, setSelected] = useState(showMine && mine ? 'mine' : studying === revised ? 'revised' : studying === guide ? 'guide'
    : studying === shortest ? 'short' : 'other');
  const [frame, setFrame] = useState(0);
  const [peek, setPeek] = useState(0);
  const [focused, setFocused] = useState(true);
  const [request, setRequest] = useState(0);
  const [ready, setReady] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [showLinks, setShowLinks] = useState(!!revised && showMine);
  const [jump, setJump] = useState<Milestone>();
  const options = [
    { value: 'guide', label: t('教学', 'Guide'), plan: guide },
    ...(mine ? [{ value: 'mine', label: t('我的', 'Mine'), plan: mine }] : []),
    ...(shortest !== guide ? [{ value: 'short', label: t('最短', 'Min'), plan: shortest }] : []),
    ...(alternative ? [{ value: 'other', label: outcome(alternative, t) === 'Cross+1' ? 'Cross+1' : t('另一种', 'Other'), plan: alternative }] : []),
    ...(base ? [{ value: 'base', label: lesson.bridge ? t('原解', 'Original') : outcome(base, t), plan: base }] : []),
  ];
  const plan = selected === 'revised' && revised ? revised : options.find(x => x.value === selected)?.plan ?? guide;
  const adjustment = useMemo(() => mine && revised && (plan === mine || plan === revised)
    ? compareRevision(pos, mine, revised, t) : undefined, [mine, plan, pos, revised, t]);
  const compare = !!adjustment || (guide !== shortest && (selected === 'short' || selected === 'guide'));
  const points = useMemo(() => adjustment?.points ?? (compare ? [
    { key: 'guide', plan: guide, point: milestone(pos, guide, t), name: t('教学', 'Guide') },
    { key: 'short', plan: shortest, point: milestone(pos, shortest, t), name: t('最短', 'Min') },
  ] : []), [adjustment, compare, pos, guide, shortest, t]);
  const comparing = compare && showLinks;
  const focusPoint = comparing ? jump ?? adjustment?.points.find(p => p.plan === plan)?.point : undefined;
  const highlighted = useMemo(() => frame === focusPoint?.at ? focusPoint.ids.flatMap(stickers) : [], [focusPoint, frame]);
  const { beats, notes } = useMemo(() => plan === guide ? contents : annotate({ ...lesson, guide: plan, bridge: undefined }),
    [plan, guide, lesson, contents]);
  const rounds = useMemo(() => predictions(plan, beats, notes?.steps), [plan, beats, notes]);
  // Keep the extra pair in colour even when the simpler route misses it.
  const visible = plan === base && lesson.bridge?.result !== 'other' ? guide : plan;
  const mask = useMask(visible, focused);
  const alg = formatMoves(plan.moves);
  const copiedAlg = [pos.orientation, alg].filter(Boolean).join(' ');
  const { copy, copied, feedback } = useCopy({ scope: copiedAlg });
  const state = plan.states[Math.min(frame, plan.moves.length)];
  const diff = plan.moves.length - min;
  const active = frame ? beats.findIndex(b => frame > b.from && frame <= b.to) : -1;
  const note = notes?.steps[active];
  const empty = !plan.moves.length;
  const canBuild = !empty && plan !== base && plan.targets.length < 2 && plan.moves.length <= 60;
  const learn = plan !== studying && plan !== base && plan !== mine;
  const buildFirst = canBuild && !learn && (preferBuild || plan === mine);
  const buildLabel = t('多做一对', 'Add a pair');
  const why = note ? t(note.why.zh, note.why.en) : active >= 0 ? caption(pos, plan, beats[active], t).why : '';
  const intro = adjustment ? adjustment.intro : plan === mine ? compareMine(plan, guide, t)
    : plan === base && lesson.bridge ? t('这是刚才的走法。切回教学，比较从哪一步开始改变，以及哪些块还走原路。', 'This is your starting route. Switch to Guide to see where it changes and which pieces keep their path.')
    : plan === base && guide.detour ? t(`这里直接转 ${MOVE_NAMES[guide.detour.ordinary]}。十字能完成，${side(guide.detour.slot.name, t)}槽却没跟上。切回教学，看看怎么改这一转。`,
      `Use a plain ${MOVE_NAMES[guide.detour.ordinary]}. The cross works, but the ${side(guide.detour.slot.name, t)} slot misses. Switch to Guide to change that turn.`)
      : plan === base ? t('先看简化的路线，再切回教学，比较哪里多做了动作。', 'Watch the simpler plan. Switch to Guide to see where the extra work fits.')
        : notes ? t(notes.review.zh, notes.review.en) : takeaway(pos, plan, t);
  const conclusion = empty ? t('这个打乱已经达到目标。看看底色和侧面的中心都对上了吗？', 'The scramble already meets this goal. Check the bottom and the side centres.')
    : frame === plan.moves.length && plan !== base ? intro : why || intro;
  const details = frame === jump?.at ? jump.caption : adjustment ? adjustment.intro : lesson.stage === 0
    ? t('点图看两条棱从哪一步起排好了顺序，后面一直没打乱。', 'Choose a diagram to see when two edges first keep the correct spacing until the end.')
    : lesson.stage === 1
    ? t('点图看哪两块最早连在一起，而且从那一刻起再也没分开。', 'Choose a diagram to see the first two pieces that stay together until the finish.')
    : t('点图看两个槽各自的角从何时起，都和一条棱连到最后。', 'Choose a diagram to see when both corners have an edge they keep until the end.');
  const heading = empty ? t('已经完成', 'Already solved') : plan === mine ? t('我的走法', 'My solution')
    : plan === revised ? t('保留你的思路', 'Your idea, fewer moves')
    : notes ? t(notes.title.zh, notes.title.en) : methodTitle(plan, t);

  const opened = useRef(false);
  useEffect(() => {
    if (!ready || opened.current || focusPoint) return;
    const id = requestAnimationFrame(() => {
      opened.current = true;
      const atEnd = (finished && plan === studying) || empty;
      const step = atEnd ? plan.moves.length : 0;
      if (atEnd) handle.current?.seekStep?.(step);
      const focus = atEnd ? plan.targets[0]?.corner ?? cross[0] : beats[0]?.focus[0] ?? cross[0];
      lookAt(handle.current, plan.states[step], focus);
    });
    return () => cancelAnimationFrame(id);
  }, [ready, finished, plan, studying, beats, empty, focusPoint]);
  useEffect(() => {
    if (!ready || !focusPoint) return;
    const id = requestAnimationFrame(() => {
      opened.current = true;
      handle.current?.seekStep?.(focusPoint.at);
      lookAt(handle.current, plan.states[focusPoint.at], focusPoint.ids[0]);
    });
    return () => cancelAnimationFrame(id);
  }, [ready, plan, focusPoint]);

  if (tracking) return <Predict pos={pos} plan={plan} rounds={rounds} close={() => {
    setTracking(false);
    setReady(false);
    opened.current = false;
    setRequest(0);
    setFrame(0);
  }} />;
  return <Board pos={pos} ready={ready} player={handle} state={state} plan={visible} focused={focused} onFocus={() => setFocused(v => !v)}
    cue={[selected, request, peek, pos.yaw].join('/')}
    cube={<AlgPlayer key={pos.yaw} ref={handle} puzzle="3x3" engine="sim" set="" fillPane setup={pos.setup} orientation={pos.orientation}
      alg={alg} moveDurationMs={590} stepMarkers={beats.slice(0, -1).map(x => x.to)}
      highlightedStickers={highlighted}
      stickeringAtStep={mask} playRequest={request} hideResetView controlMode={empty ? 'none' : 'full'} onStepChange={setFrame}
      waitForTurnBeforeAdvance onReady={() => setReady(true)} />}
    footer={<div className="xc-progress"><span>{t('十字', 'Cross')} {crossHome(state).length}/4</span>
      {lesson.stage > 0 && <span>{t('整槽', 'Slots')} {slotProgress(state, lesson.stage, lesson.fixed)}/{lesson.stage}</span>}
    </div>}>
    {options.length > 1 && <div className="xc-instruction-top">
      <LiquidGlassChips items={options.map(({ value, label }) => {
        const brief = value === 'base' && (lesson.bridge || base?.targets.length) ? t(lesson.bridge ? '原解' : '一槽', 'Base')
          : label === 'Cross+1' ? t('接一对', 'Add 1') : label;
        if (options.length < 4 || label === brief) return { value, label };
        return { value, label: <span>
          <span className="xc-route-name">{label}</span><span className="xc-route-short">{brief}</span>
        </span> };
      })}
        value={selected === 'revised' ? 'mine' : selected} ariaLabel={t('比较解法', 'Compare solutions')} onChange={value => {
          const target = options.find(o => o.value === value)!.plan;
          setJump(undefined);
          setShowLinks(value === 'mine' && !!revised);
          setSelected(value);
          setFrame(0);
          handle.current?.seekStep?.(0);
          lookAt(handle.current, pos.start, decisions(target)[0]?.focus[0] ?? cross[0]);
        }} />
    </div>}
    <div className="xc-body xc-review">
      {finished && plan === studying && <Image width={72} height={72} className="xc-pet" unoptimized src="/deskpet/rootbeast-3d/happy.webp?v=1" alt="" />}
      <h2>{heading}</h2>
      <p aria-live="polite">{comparing ? details : conclusion}</p>
      <div className="xc-cost">
        <strong>{t(`${plan.moves.length} 步`, `${plan.moves.length} ${plan.moves.length === 1 ? 'move' : 'moves'}`)}</strong>
        {plan !== base && <span>{diff ? t(`最短 ${min} 步`, `Minimum ${min}`) : t('已是最短', 'Minimum length')}</span>}
        {!!plan.targets.length && !empty && <span>{outcome(plan, t)}</span>}
        {plan.targets.map(x => <span key={x.name}>{side(x.name, t)}</span>)}
        {compare && <MoreToggle expanded={showLinks} aria-controls="xc-plan-diagrams" onToggle={() => {
          setShowLinks(!showLinks);
          setJump(undefined);
        }}>{showLinks ? t('看步骤', 'Steps') : adjustment ? t('看改法', 'Compare edit') : t('差在哪？', 'What changes?')}</MoreToggle>}
      </div>
      {comparing ? <div className="xc-moments" id="xc-plan-diagrams">
        {points.map(({ key, plan: route, point, name }) => <button data-xc-control type="button" key={key} className="xc-quiet"
          disabled={!ready} aria-pressed={selected === key && frame === point.at && !!focusPoint}
          onClick={() => { setSelected(key); setPeek(n => n + 1); setJump({ ...point }); }}>
          <Diagram pos={pos} state={route.states[point.at]} pieces={point.ids} focus={point.ids[0]} size={75} />
          <span><b>{name} {t(`${route.moves.length} 步`, `${route.moves.length}`)}</b>
            {point.at ? t(`第 ${point.at} 步`, `Move ${point.at}`) : t('开局', 'Start')}<span>{point.kind}</span>
          </span>
        </button>)}
      </div> : !empty && <div id="xc-plan-diagrams" className="xc-sequence" role="group" aria-label={t('点一段看落点', 'Select a part to see where it lands')}>
        {beats.map((b, i) => {
          const ids = watch(plan, b, notes?.steps[i]?.watch);
          const focus = (b.aim === 'slot' || b.aim === 'restore') ? ids.find(isCorner) ?? ids[0] : ids[0];
          const moves = formatMoves(b.moves);
          return <button data-xc-control key={i} type="button" aria-current={active === i ? 'step' : undefined} disabled={!ready}
            aria-label={t(`查看第 ${i + 1} 段 ${moves}`, `Show part ${i + 1}, ${moves}`)}
            onClick={() => {
              setPeek(n => n + 1);
              handle.current?.seekStep?.(b.to);
              lookAt(handle.current, plan.states[b.to], focus);
            }}>
            <Diagram pos={pos} state={plan.states[b.to]} pieces={targets(visible)} focus={focus} size={61} />
            <code>{moves}</code>
          </button>;
        })}
      </div>}
    </div>
    {!empty && <div className="xc-review-tools">
      <button data-xc-control type="button" className="xc-quiet" onClick={() => {
        setJump(undefined);
        setShowLinks(false);
        lookAt(handle.current, pos.start, beats[0].focus[0]);
        setRequest(n => n + 1);
      }} disabled={!ready}><Play size={16} />{t('完整回放', 'Play all')}</button>
      {!!rounds.length && <button data-xc-control type="button" className="xc-quiet xc-think" onClick={() => { setJump(undefined); setShowLinks(false); setTracking(true); }}>
        <ScanSearch size={16} />{t('猜落点', 'Predict')}
      </button>}
      <button data-xc-control type="button" className="xc-quiet" onClick={() => void copy(copiedAlg)}>
        {copied ? <Check size={16} /> : <Copy size={16} />}{copied ? t('已复制', 'Copied') : feedback ? t('复制失败', 'Copy failed') : t('复制解法', 'Copy solution')}
      </button>
      <FrontChoice pos={pos} alg={alg} onYaw={n => {
        setJump(undefined);
        if (!adjustment) setShowLinks(false);
        opened.current = false;
        setReady(false);
        setRequest(0);
        setFrame(0);
        onYaw(n);
      }} />
    </div>}
    <div className="xc-actions">
      {adjustment && revised && studying !== revised
        ? <button data-xc-control type="button" className="xc-primary" onClick={() => study(revised)}>
          {adjustment.common ? t(`从第 ${adjustment.common + 1} 步改起`, `Try from move ${adjustment.common + 1}`)
            : t('试试这个开局', 'Try this opening')}<ArrowRight size={17} />
        </button>
        : plan === base && improve
        ? <button data-xc-control type="button" className="xc-primary" onClick={improve}>
          {base.targets.length ? t('从 XCross 改起', 'Build on XCross') : t('从十字改起', 'Build on this cross')}<ArrowRight size={17} />
        </button>
        : learn
        ? <button data-xc-control type="button" className="xc-primary" onClick={() => study(plan)}>{t('跟练这条', 'Learn this plan')}<ArrowRight size={17} /></button>
        : buildFirst ? <button data-xc-control type="button" className="xc-primary" onClick={() => build(plan)}>{buildLabel}<ArrowRight size={17} /></button>
        : <button data-xc-control type="button" className="xc-primary" onClick={next}>{nextLabel}<ArrowRight size={17} /></button>}
      {rehearse && plan === studying && <button data-xc-control type="button" className="xc-quiet" onClick={rehearse}>
        {t('从收尾练起', 'Finish in stages')}
      </button>}
      {!empty && <button data-xc-control type="button" className="xc-quiet" onClick={practice}>{t('自己拧一次', 'Free solve')}</button>}
      {canBuild && (!buildFirst || (adjustment && studying !== revised))
        ? <button data-xc-control type="button" className="xc-quiet" onClick={() => build(plan)}>{buildLabel}</button>
        : vary && <button data-xc-control type="button" className="xc-quiet" onClick={vary}>{t('换个方向练', 'Try a variation')}</button>}
    </div>
  </Board>;
}
