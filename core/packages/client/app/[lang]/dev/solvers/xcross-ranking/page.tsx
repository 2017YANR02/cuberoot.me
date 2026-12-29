'use client';

import { persistItem } from '@/lib/safe-storage';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { parseAsInteger, parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import { ArrowRight, Check, ChevronLeft, ChevronRight, CircleHelp, Pencil, Play, ScanSearch, Shuffle, Star } from '@app-foundation/icons/lucide';
import DevTopbar from '../../_shared/DevTopbar';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import Link from '@/components/AppLink';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { formatMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { PlanChallenge } from './PlanChallenge';
import { buildOn, changeToStudy, simplerPlan, type Proposal } from './bridge';
import { Diagram, targets } from './Diagram';
import { DeqingLesson, DeqingNotation } from './DeqingLesson';
import { deqing, firstEight, lastTwo } from './deqing';
import { rehearsalStarts } from './coach';
import { Guided } from './Guided';
import { LetterSettings } from './FaceLetters';
import { EdgeWalk } from './EdgeWalk';
import { Practice } from './Practice';
import { Spot } from './Spot';
import { Challenge } from './XCrossChallenge';
import { opportunities } from './opportunities';
import { Reference } from './Reference';
import { Review } from './Review';
import { commonTurns, refineOpening } from './refine';
import { MethodInfo, nextScramble, ScrambleEditor, ScrambleInfo } from './ScrambleTools';
import { annotate, drills, readDrill, type Drill } from './drills';
import { decisions } from './decisions';
import { hold, turnPlan, turnSlots } from './holding';
import { bottoms, filled, fixedSlots, slotCombo, slotsHome, stages, trace, type Slot, type Stage } from './geometry';
import { methodTitle, side } from './explain';
import { inspect, type Lesson, type Plan } from './planner';
import { useLesson, type Contents, type Replan } from './useLesson';
import './ranking.css';

const progressKey = 'cuberoot.cross-classroom.progress.v1';
const starKey = (id: string) => id + '/solo';
const validProgress = new Set(drills.flatMap(d => [d.id, starKey(d.id)]));
const queries = {
  stage: parseAsStringEnum([...stages]).withDefault('cross'),
  lesson: parseAsString.withDefault(''),
  turn: parseAsInteger.withDefault(0),
  seed: parseAsInteger.withDefault(0),
  slot: parseAsString.withDefault(''),
  via: parseAsString.withDefault(''),
  keep: parseAsString.withDefault(''),
  scramble: parseAsString.withDefault(''),
  bottom: parseAsStringEnum(bottoms).withDefault('W'),
};

function useProgress() {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    try {
      const ids: unknown = JSON.parse(localStorage.getItem(progressKey) ?? '[]');
      if (Array.isArray(ids)) setDone(ids.filter(id => validProgress.has(id)));
    } catch { /* Private browsing can block local storage. */ }
  }, []);
  function mark(id?: string, independent = false) {
    if (!id || done.includes(independent ? starKey(id) : id)) return;
    const updated = [...new Set([...done, id, ...(independent ? [starKey(id)] : [])])];
    setDone(updated);
    persistItem(progressKey, JSON.stringify(updated));
  }
  return { done, mark };
}

function LessonList({ stage, current, done, choose, shuffle, busy }: {
  stage: Stage; current?: Drill; done: string[]; choose: (exercise: Drill) => void; shuffle: () => void; busy: boolean;
}) {
  const t = useT();
  const entries = useMemo(() => drills.filter(d => d.stage === stage).map(drill => ({
    drill, lesson: readDrill(drill).lesson,
  })), [stage]);
  const finished = entries.filter(e => done.includes(e.drill.id)).length;
  const solo = entries.filter(e => done.includes(starKey(e.drill.id))).length;
  const randomLabel = busy ? t('正在打乱', 'Shuffling') : t('随机练一把', 'Random scramble');
  return <section className="xc-lessons" aria-labelledby="xc-list-title">
    <div className="xc-row">
      <h2 id="xc-list-title">{t('练习路线', 'Lessons')}</h2>
      <span className="xc-small">{t(`已完成 ${finished} / ${entries.length}`, `${finished} of ${entries.length} complete`)}</span>
      {solo > 0 && <span className="xc-star" aria-label={t(`独立完成 ${solo} 题`, `${solo} solved on your own`)}><Star size={15} fill="currentColor" />{solo}</span>}
      <button type="button" className="xc-quiet" onClick={shuffle} disabled={busy} aria-label={randomLabel}>
        <Shuffle size={16} /><span className="xc-long">{randomLabel}</span><span className="xc-short">{busy ? randomLabel : t('随机', 'Random')}</span>
      </button>
    </div>
    <ol className="xc-route">
      {entries.map(({ drill, lesson: { pos, guide } }, i) => <li key={drill.id}>
        <button type="button" className="xc-exercise" aria-current={current === drill ? 'step' : undefined} onClick={() => choose(drill)}>
          <Diagram pos={pos} state={pos.start} pieces={targets(guide)} focus={drill.find} />
          <span className="xc-exercise-label">
            <span className="xc-number">{done.includes(starKey(drill.id))
              ? <Star className="xc-star" size={15} fill="currentColor" aria-label={t('独立完成', 'Solved on your own')} />
              : done.includes(drill.id) ? <Check size={15} strokeWidth={2.8} aria-label={t('已完成', 'Completed')} /> : i + 1}</span>
            {t(drill.title.zh, drill.title.en)}
          </span>
        </button>
      </li>)}
    </ol>
  </section>;
}

function Session({ contents: source, replan, original, onYaw, current, done, mark, choose, custom, shuffle, turn, build, challenge }: {
  contents: Contents; replan: Replan; current?: Drill; done: string[]; mark: (independent?: boolean) => void;
  original: Lesson; onYaw: (n: number) => void;
  build: (base: Plan) => void;
  challenge: () => void;
  choose: (exercise: Drill, turn?: number) => void; custom: (scramble: string, goal?: Stage, slot?: string) => void; shuffle: () => void;
  turn: number;
}) {
  const t = useT();
  const [branch, setBranch] = useState(0);
  const contents = useMemo(() => {
    const initial = source.lesson;
    const guide = !initial.bridge && initial.openings?.[branch];
    if (!guide || guide === initial.guide) return source;
    const alternative = initial.guide === initial.shortest ? initial.alternative : initial.guide;
    return annotate({ ...initial, guide, alternative: alternative === guide ? undefined : alternative });
  }, [branch, source]);
  const { lesson } = contents;
  const [view, setView] = useState<'guide' | 'review' | 'practice' | 'edges'>(turn ? 'practice' : 'guide');
  const [firstEdge, setFirstEdge] = useState<number>();
  const [prefix, setPrefix] = useState<number[]>([]);
  const [partnerSlot, setPartnerSlot] = useState<Slot>();
  const [round, setRound] = useState<number>();
  const [cursor, setCursor] = useState<{ index: number; offset?: number }>({ index: -1 });
  function go(index: number, offset?: number) { setCursor({ index, offset }); }
  const [finished, setFinished] = useState(false);
  const [preview, setPreview] = useState(!!lesson.bridge);
  const [spot, setSpot] = useState(false);
  const [help, setHelp] = useState(false);
  const helpButton = useRef<HTMLButtonElement>(null);
  const helpLabel = t('目标与转动记号', 'Goals and notation');
  // Keep recorded turns in the scramble's default frame. The same solve can
  // then be replayed with any front colour, even after repeated changes.
  const [own, setOwn] = useState<Plan>();
  const { yaw } = lesson.pos;
  const mine = useMemo(() => own && yaw ? turnPlan(own, lesson.pos, yaw) : own, [own, lesson.pos, yaw]);
  const revision = useMemo(() => own && refineOpening(own, original.min, original.fixed), [own, original]);
  const revised = useMemo(() => revision && yaw ? turnPlan(revision, lesson.pos, yaw) : revision, [revision, lesson.pos, yaw]);
  const [showMine, setShowMine] = useState(false);
  const [studyingKey, setStudyingKey] = useState<'guide' | 'shortest' | 'alternative' | 'revised'>('guide');
  const studying = (studyingKey === 'revised' ? revised : lesson[studyingKey]) ?? lesson.guide;
  const challenges = useMemo(() => opportunities(studying), [studying]);
  const base = useMemo(() => simplerPlan(lesson), [lesson]);
  const change = useMemo(() => changeToStudy(lesson, base), [lesson, base]);
  const adapted = useMemo(() => {
    if (lesson.bridge) return contents;
    if (change && base) return annotate({ ...lesson, bridge: { base, result: 'edit' } });
  }, [lesson, change, base, contents]);
  const [usingBase, setUsingBase] = useState(false);
  const active = useMemo(() => studying !== lesson.guide ? annotate({ ...lesson, guide: studying, bridge: undefined })
    : usingBase && adapted ? adapted : contents, [studying, lesson, usingBase, adapted, contents]);
  const starts = useMemo(() => rehearsalStarts(active.lesson, active.beats), [active]);
  const rehearsal = round !== undefined && starts.length > 1 ? {
    current: round + 1, total: starts.length, next: () => setRound(round + 1),
  } : undefined;
  const given = useMemo(() => round === undefined ? prefix : studying.moves.slice(0, starts[round]),
    [prefix, round, studying, starts]);
  function improve() {
    setStudyingKey('guide');
    go(-1);
    setUsingBase(true);
    setPreview(true);
    setFinished(false);
    setShowMine(false);
    setView('guide');
  }
  function study(plan: Plan) {
    const { notes: alternate, beats } = annotate({ ...lesson, guide: plan, bridge: undefined });
    if (plan !== revised && current && alternate && current !== alternate) { choose(alternate); return; }
    const from = plan === revised && mine ? commonTurns(mine, plan) : 0;
    const part = from ? beats.findIndex(b => b.to > from) : -1;
    go(part, part >= 0 && beats[part].moves.length > 1 ? from - beats[part].from : undefined);
    setPreview(false);
    setUsingBase(false);
    setShowMine(false);
    setFinished(false);
    setStudyingKey(plan === revised ? 'revised' : plan === lesson.guide ? 'guide' : plan === lesson.shortest ? 'shortest' : 'alternative');
    setView('guide');
  }
  const empty = !lesson.guide.moves.length;
  const review = view === 'review' || empty;
  const switchLabel = review ? finished ? t('重新学一遍', 'Start over') : t('回到引导', 'Back to lesson') : t('解法对照', 'Compare solutions');
  const i = current ? drills.indexOf(current) : -1;
  const prev = i > 0 ? drills[i - 1] : null;
  const next = current ? drills[i + 1] ?? drills.find(d => !done.includes(d.id) && d !== current) : undefined;
  const upgrade = !current && lesson.stage < 2 ? (lesson.stage + 1) as Stage : undefined;
  const advance = () => next ? choose(next) : upgrade ? custom(lesson.pos.scramble, upgrade) : shuffle();
  const back = () => {
    setView('guide');
    setShowMine(false);
    if (finished) {
      go(-1);
      setPreview((!!lesson.bridge || usingBase) && studying === lesson.guide);
      setFinished(false);
    }
  };
  function upgradePlan(plan: Plan) {
    build(yaw ? turnPlan(plan, original.pos, 4 - yaw) : plan);
  }
  const practice = (moves: number[] = [], slot?: Slot) => {
    setSpot(false);
    setPartnerSlot(slot);
    setRound(undefined);
    setPrefix(moves);
    setShowMine(false);
    setView('practice');
  };
  function record(moves: number[], independent: boolean, chosen?: Slot) {
    const start = lesson.pos.start;
    const placed = lesson.fixed?.slice() ?? slotsHome(trace(start, moves).at(-1)!);
    // A lucky second slot must not replace the block the learner protected.
    placed.sort((a, b) => Number(b === chosen) - Number(a === chosen)
      || Number(filled(start, a)) - Number(filled(start, b)));
    const plan = inspect(start, moves, placed.slice(0, lesson.stage));
    if (plan) {
      if (studyingKey === 'revised') {
        setStudyingKey('guide');
        go(-1);
      }
      setOwn(yaw ? turnPlan(plan, original.pos, 4 - yaw) : plan);
      mark(independent);
    }
  }
  function trySlot(slot: string) {
    const chosen = fixedSlots(slot, 1);
    custom(lesson.pos.scramble, 1, chosen && yaw ? slotCombo(turnSlots(chosen, 4 - yaw)) : slot);
  }
  const fixed = lesson.fixed?.map(s => side(s.name, t)).join(t('、', ', '));
  const title = view === 'edges' ? t('一条条做十字', 'Cross edge by edge') : fixed ? t(fixed + '槽', fixed)
    : !review && studying !== lesson.guide ? methodTitle(studying, t)
    : current ? t(current.title.zh, current.title.en) : lesson.bridge ? t('多做一对', 'Add a pair')
    : view === 'guide' && !empty ? methodTitle(studying, t) : t('我的打乱', 'My scramble');
  const vary = current && turn < 3 ? () => choose(current, turn + 1) : undefined;
  const nextLabel = upgrade ? t(`这把做 ${upgrade === 1 ? 'XCross' : 'XXCross'}`, `Try ${upgrade === 1 ? 'XCross' : 'XXCross'}`)
    : !next ? t('随机练一把', 'Try another scramble') : next.stage !== lesson.stage ? t(`挑战 ${stages[next.stage] === 'xcross' ? 'XCross' : next.stage === 2 ? 'XXCross' : '十字'}`,
    `Try ${next.stage === 1 ? 'XCross' : next.stage === 2 ? 'XXCross' : 'Cross'}`) : t('下一题', 'Next lesson');
  return <>
    <div className="xc-lesson-head">
      <div className="xc-lesson-nav">
        {prev && <Tooltip content={t('上一题', 'Previous lesson')}>{tip => <button type="button" className="xc-icon" {...tip} aria-label={t('上一题', 'Previous lesson')} onClick={() => choose(prev)}><ChevronLeft size={19} /></button>}</Tooltip>}
        <strong>{turn ? t(`变式 ${turn} / 3`, `Variation ${turn} / 3`) : title}</strong>
        <Tooltip content={nextLabel}>{tip => <button type="button" className="xc-icon" {...tip} aria-label={nextLabel} onClick={advance}><ChevronRight size={19} /></button>}</Tooltip>
      </div>
      <span className="xc-objective">{spot ? t('先选块，再试一转', 'Pick a piece and try one turn')
        : lesson.stage === 0 || view === 'edges' ? t('四条底棱对上侧面中心', 'Match four edges to their centres') : lesson.stage === 1
        ? t('十字和一组角棱对', 'Cross and one F2L pair') : t('十字和两组角棱对', 'Cross and two F2L pairs')}</span>
      <Tooltip content={helpLabel}>{tip => <button {...tip} type="button" ref={helpButton}
        className="xc-quiet xc-reference" aria-label={helpLabel} aria-expanded={help} aria-controls="xc-reference"
        onClick={() => setHelp(v => !v)}>
        <CircleHelp size={17} /><span>{t('目标与记号', 'Help')}</span>
      </button>}</Tooltip>
      {view === 'guide' && challenges.length > 0 && <button type="button" className="xc-quiet xc-spot-start"
        aria-pressed={spot} onClick={() => { setHelp(false); setSpot(v => !v); }}>
        <ScanSearch size={16} />{t('练眼力', 'Spot it')}
      </button>}
      {review && lesson.stage === 1 && <button type="button" className="xc-quiet xc-spot-start" onClick={challenge}>
        <Star size={16} />{t('五关挑战', 'Challenge')}
      </button>}
      {!empty && !spot && <button className="xc-quiet" type="button" aria-label={switchLabel} onClick={() => {
        setHelp(false);
        if (review) back();
        else setView('review');
      }}>
        <span className="xc-long">{switchLabel}</span>
        <span className="xc-short">{review ? finished ? t('重新学', 'Restart') : t('回到引导', 'Back') : t('解法对照', 'Compare')}</span>
        <ArrowRight size={15} />
      </button>}
    </div>
    <div id="xc-reference" hidden={!help}>
      {help && <Reference lesson={active.lesson} close={() => {
        setHelp(false);
        helpButton.current?.focus({ preventScroll: true });
      }} />}
    </div>
    <div hidden={help}>
    {spot ? <Spot pos={lesson.pos} plan={studying} rounds={challenges} fixed={lesson.fixed} close={() => setSpot(false)} practice={practice} />
      : review ? <Review contents={contents} finished={finished} mine={mine} revised={revised} showMine={showMine} studying={studying} study={study}
        rehearse={starts.length > 1 ? () => { practice(); setRound(0); } : undefined}
        practice={() => practice()} next={advance} nextLabel={nextLabel} build={upgradePlan}
        preferBuild={!current || current.id === 'carry' || current.id === 'leave'}
        base={base} improve={change ? improve : undefined}
        vary={vary} onYaw={n => { go(-1); onYaw(n); }} />
      : view === 'edges' ? <EdgeWalk lesson={lesson} first={firstEdge} close={back} practice={practice} solved={mark}
          compare={moves => { record(moves, false); setShowMine(true); setView('review'); }}
          build={moves => upgradePlan(inspect(lesson.pos.start, moves, [])!)} />
      : view === 'practice' ? <Practice key={round ?? 'free'} initial={partnerSlot} lesson={active.lesson}
          replan={replan} resume={back} startFromHere={scr => custom(scr, lesson.stage, slotCombo(original.fixed))}
          solved={record} next={advance} prefix={given} rehearsal={rehearsal}
          inCourse={!!current} vary={vary}
          compare={() => { setShowMine(true); setView('review'); }} />
      : preview && adapted ? <PlanChallenge contents={adapted} start={(part, offset) => { go(part, offset); setPreview(false); }} />
      : <Guided key={branch + '/' + studyingKey} contents={active} {...cursor} go={go} practice={practice} solved={mark}
          changeOpening={!lesson.bridge && lesson.openings && studying === lesson.guide ? index => {
            setBranch(index);
            setUsingBase(false);
            setPreview(false);
            go(-1);
          } : undefined}
          improve={change && studying === lesson.guide ? { slot: change.extra, show: improve } : undefined}
          trySlot={trySlot} edges={id => { setFirstEdge(id); setView('edges'); }}
          finish={() => { setFinished(true); setView('review'); }} />}
    </div>
  </>;
}

function Classroom() {
  const t = useT();
  const [nav, setNav] = useQueryStates(queries, { history: 'replace', shallow: true });
  const match = !nav.scramble && nav.lesson === 'deqing';
  const playing = !nav.scramble && nav.lesson === 'challenge';
  const stage = match || playing ? 1 : stages.indexOf(nav.stage) as Stage;
  const turn = !nav.scramble && nav.turn > 0 && nav.turn <= 3 ? nav.turn : 0;
  const { done, mark } = useProgress();
  const [editor, setEditor] = useState<'new' | 'edit'>();
  const [retry, setRetry] = useState(0);
  const [yaw, setYaw] = useState(0);
  const [shuffling, setShuffling] = useState(false);
  const generation = useRef(0);
  const top = useRef<HTMLDivElement>(null);
  const current = nav.scramble || match || playing ? undefined : drills.find(d => d.id === nav.lesson && d.stage === stage) ?? drills.find(d => d.stage === stage)!;
  const { contents: prepared, invalid, error, progress, replan } = useLesson(current, nav.scramble, nav.bottom, stage, retry, turn, nav.slot);
  const contents = useMemo(() => {
    if (!prepared || current || !nav.via) return prepared;
    return annotate(buildOn(prepared.lesson, nav.via, nav.keep));
  }, [prepared, current, nav.via, nav.keep]);
  const held = useMemo<Contents | undefined>(() => {
    if (!contents || !yaw) return contents;
    const lesson = hold(contents.lesson, yaw);
    return { lesson, beats: decisions(lesson.guide, contents.beats.map(b => b.to)) };
  }, [contents, yaw]);
  useEffect(() => () => { generation.current++; }, []);
  function reset(keepFront = false) {
    generation.current++;
    setShuffling(false);
    if (!keepFront) setYaw(0);
    setEditor(undefined);
    setRetry(n => n + 1);
    if ((top.current?.getBoundingClientRect().top ?? 0) < 0) top.current?.scrollIntoView({ block: 'start' });
  }
  function challenge() {
    reset();
    const seed = 1 + Math.floor(Math.random() * 0x7ffffffe);
    void setNav({ stage: 'xcross', lesson: 'challenge', seed, bottom: contents?.lesson.pos.bottom ?? nav.bottom,
      scramble: null, turn: null, via: null, keep: null, slot: null });
  }
  function custom(scramble: string, bottom = nav.bottom, goal = stage, combo = '', proposed?: Proposal) {
    reset();
    void setNav({ stage: stages[goal], scramble, bottom, slot: slotCombo(fixedSlots(combo, goal)) || null,
      lesson: null, turn: null, seed: null, via: proposed?.via || null, keep: proposed?.keep || null });
  }
  function build(base: Plan) {
    if (!contents || base.targets.length > 1) return;
    const { pos } = contents.lesson;
    reset(true);
    const keepGoal = contents.lesson.stage === base.targets.length + 1;
    void setNav({ stage: stages[base.targets.length + 1], scramble: pos.scramble, bottom: pos.bottom,
      slot: keepGoal ? slotCombo(contents.lesson.fixed) || null : null,
      lesson: null, turn: null, seed: null, via: formatMoves(base.moves), keep: slotCombo(base.targets) || null });
  }
  function choose(drill: Pick<Drill, 'stage' | 'id'>, rotation = 0) {
    reset();
    void setNav({ stage: stages[drill.stage], lesson: drill.id, turn: rotation, seed: null, slot: null, bottom: null, scramble: null,
      via: null, keep: null });
  }
  function selectStage(index: Stage) {
    if (stage === index) return;
    if (nav.scramble) custom(nav.scramble, nav.bottom, index);
    else choose(drills.find(d => d.stage === index && !done.includes(d.id)) ?? drills.find(d => d.stage === index)!);
  }
  const activePosition = match ? deqing.pos : contents?.lesson.pos;
  const base = nav.via ? contents?.lesson.bridge?.base : undefined;
  const opening = match ? `${firstEight} U ${lastTwo}`
    : contents ? formatMoves((base ?? contents.lesson.guide).moves) : '';
  async function shuffle(bottom = activePosition?.bottom ?? nav.bottom, target = stage, slot = nav.slot) {
    const id = ++generation.current;
    setShuffling(true);
    const scramble = await nextScramble(nav.scramble);
    if (id === generation.current) custom(scramble, bottom, target, slot);
  }
  const showEditor = (mode: 'new' | 'edit') => {
    setEditor(mode);
    if ((top.current?.getBoundingClientRect().top ?? 0) < 0) top.current?.scrollIntoView({ block: 'start' });
  };
  const waiting = progress === 'table' ? t('正在加载配对求解器…', 'Loading the pair solver…')
    : progress === 'cross' ? t('正在找十字路线…', 'Finding a cross plan…')
    : progress === 'xcross' ? t('正在找能一起拼好的块…', 'Looking for pieces to connect…')
    : t('正在比较两对的先后顺序…', 'Comparing pair orders…');
  return <main className="xc-class dev-width">
    <div ref={top} className="xc-top">
      <DevTopbar fallback="/tutorial">
        <h1>{t('十字课堂', 'Cross Lab')}</h1>
        <div className="xc-stage">
          <LiquidGlassChips<Stage> value={stage} items={[0, 1, 2]} onChange={selectStage} ariaLabel={t('选择学习阶段', 'Choose a stage')}
            getLabel={i => i === 0 ? t('十字', 'Cross') : i === 1 ? 'XCross' : 'XXCross'} />
        </div>
        <MoreToggle type="button" className="xc-custom" expanded={!!editor} aria-controls="xc-editor"
          onClick={() => editor ? setEditor(undefined) : showEditor(current || match || playing ? 'new' : 'edit')}>
          <Pencil size={16} />{t('输入打乱', 'My scramble')}
        </MoreToggle>
      </DevTopbar>
    </div>
    <MoreTogglePanel expanded={!!editor} id="xc-editor">
      <ScrambleEditor key={`${editor}-${nav.scramble}-${nav.lesson}-${stage}-${nav.slot}-${nav.via}`} slot={nav.slot}
        baseline={editor === 'edit' ? nav.via : ''}
        initial={editor === 'edit' ? (activePosition?.scramble ?? nav.scramble) : ''}
        bottom={activePosition?.bottom ?? nav.bottom} stage={stage}
        random={shuffle} shuffling={shuffling} apply={custom} dismiss={() => setEditor(undefined)} />
    </MoreTogglePanel>
    {playing ? <Challenge key={nav.seed + nav.bottom} seed={nav.seed} bottom={nav.bottom} fresh={challenge}
      learn={id => choose({ stage: 1, id })} open={(scramble, slot) => custom(scramble, nav.bottom, 1, slot && slotCombo([slot]))} />
      : match ? <DeqingLesson blueLesson={() => choose({ stage: 1, id: 'split' })} />
      : contents && held ? <Session key={`${current?.id}-${turn}-${nav.scramble}-${nav.bottom}-${stage}-${nav.slot}-${nav.via}-${nav.keep}-${retry}`} turn={turn}
      contents={held} challenge={challenge} original={contents.lesson} replan={replan} onYaw={setYaw} build={build} current={current} done={done}
      mark={solo => mark(current?.id ?? contents.notes?.id, solo)}
      choose={choose} custom={(scramble, goal, slot) => custom(scramble, contents.lesson.pos.bottom, goal, slot)} shuffle={() => void shuffle()} />
      : <div className="xc-loading" role={invalid || error ? 'alert' : 'status'}>
        <Image unoptimized loading="eager" alt="" src="/deskpet/rootbeast-3d/thinking.webp?v=1" width={106} height={106} />
        <h2>{invalid ? t('这条打乱没读懂', 'Could not read this scramble') : error ? t('求解器暂时没能完成', 'The solver could not finish') : waiting}</h2>
        <div className="xc-inline">
          {invalid || error ? <button className="xc-quiet" type="button" onClick={() => showEditor('edit')}>{t('修改打乱', 'Edit scramble')}</button> : null}
          {error && <button className="xc-quiet" type="button" onClick={() => setRetry(n => n + 1)}>{t('重试', 'Retry')}</button>}
          <button className="xc-quiet" type="button" onClick={() => choose(drills.find(d => d.stage === stage)!)}>{t('回到例题', 'Back to lessons')}</button>
        </div>
      </div>}
    <LessonList stage={stage} current={current ?? contents?.notes} done={done} choose={choose} busy={shuffling} shuffle={() => void shuffle()} />
    {!playing && stage === 1 && <button className="xc-quiet xc-bonus" type="button" onClick={challenge}>
      <Star size={16} /><strong>{t('XCross 五关挑战', 'XCross challenge')}</strong>{t('换新题，试试眼力', 'Try five new puzzles')}<ArrowRight size={16} />
    </button>}
    {!playing && !match && (stage === 1 || activePosition?.scramble === deqing.pos.scramble) &&
      <button className="xc-quiet xc-bonus" type="button" onClick={() => choose({ stage: 1, id: 'deqing' })}>
        <Play size={16} />{t('实战加练', 'From a solve')}<strong>{t('4.11 秒里的第 9 步', 'Move 9 in a 4.11 s solve')}</strong><ArrowRight size={16} />
      </button>}
    {activePosition && <Link className="xc-quiet xc-bonus" prefetch={false}
      href={`/f2l-lookahead?${new URLSearchParams({ scramble: activePosition.scramble, bottom: activePosition.bottom, topic: 'track', via: opening })}`}>
      {t('用这把练 F2L 预判', 'Practise F2L lookahead on this scramble')}<ArrowRight size={16} />
    </Link>}
    {match ? <footer className="xc-footer">
      <ScrambleInfo lesson={deqing} edit={() => showEditor('edit')} />
      <DeqingNotation />
    </footer> : held && <footer className="xc-footer">
      <ScrambleInfo lesson={held.lesson} edit={() => showEditor('edit')} />
      <MethodInfo lesson={held.lesson} />
    </footer>}
  </main>;
}

export default function CrossClassPage() {
  return <Suspense><LetterSettings><Classroom /></LetterSettings></Suspense>;
}
