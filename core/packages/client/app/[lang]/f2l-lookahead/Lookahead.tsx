'use client';

import { useEffect, useRef, useState } from 'react';
import { parseAsInteger, parseAsString, parseAsStringEnum, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { BookOpen, Check, ChevronRight, Dumbbell, Pencil, RotateCcw, Shuffle } from '@app-foundation/icons/lucide';
import { formatMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import Link from '@/components/AppLink';
import HeaderToggles from '@/components/HeaderToggles';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import PageHeading from '@/components/PageHeading';
import TrainingStatsPanel from '@/components/TrainingStatsPanel';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { PAGE_META } from '@/lib/page-meta';
import { bottoms, complete, slotsHome, type Bottom } from '../dev/solvers/xcross-ranking/geometry';
import { side } from '../dev/solvers/xcross-ranking/explain';
import { nextScramble, ScrambleEditor, ScrambleInfo } from '../dev/solvers/xcross-ranking/ScrambleTools';
import type { Proposal } from '../dev/solvers/xcross-ranking/bridge';
import { chapterName, type Exercise, type CurrentQuestion } from './LessonParts';
import { topics, type Course, type Topic } from './plans';
import { useCourse } from './useCourse';
import { questionKey, readAttempt, resumeFrom, useProgress, type Checkpoint } from './progress';
import PivotLesson from './PivotLesson';
import TrackLesson from './TrackLesson';
import RelayLesson from './RelayLesson';
import CompareLesson from './CompareLesson';

const modes = ['learn', 'practice'] as const;
const queries = {
  topic: parseAsStringLiteral(topics).withDefault('pivot'),
  mode: parseAsStringLiteral(modes).withDefault('learn'),
  scramble: parseAsString.withDefault(''),
  bottom: parseAsStringEnum(bottoms).withDefault('W'),
  via: parseAsString.withDefault(''),
  budget: parseAsInteger.withDefault(3),
};

function Notes({ course, topic, edit, leadIn }: { course: Course; topic: Topic; edit: () => void; leadIn?: string }) {
  const t = useT();
  const { pos } = course;
  const query = new URLSearchParams({ scramble: pos.scramble, bottom: pos.bottom,
    stage: course.personal || topic === 'compare' ? 'xcross' : 'cross' });
  if (course.personal) query.set('via', formatMoves(course.cross.moves));
  return <footer className="xc-footer">
    <ScrambleInfo lesson={{ pos, stage: topic === 'compare' ? 1 : 0 }} edit={edit}
      leadIn={leadIn ?? (topic === 'relay' ? formatMoves(course.cross.moves) : '')} />
    {topic === 'compare' && <details className="xc-note">
      <MoreToggle as="summary">{t('怎么找半槽和构块？', 'How do I spot half slots and blocks?')}</MoreToggle>
      <div className="xc-info">
        <p>{t('先看目标槽。角和棱里有一块已经归位，就有了半槽。试着借用旁边的空位补上另一块，最后把底层转回。', 'Check the slot first. If the corner or edge is already home, you have a half slot. Borrow a neighbouring space to add its partner, then return the bottom layer.')}</p>
        <div className="xc-inline">
          <Link href="/dev/solvers/xcross-ranking?stage=xcross&lesson=key" prefetch={false}>{t('角好补棱', 'Add the edge')}</Link>
          <Link href="/dev/solvers/xcross-ranking?stage=xcross&lesson=key2" prefetch={false}>{t('棱好补角', 'Add the corner')}</Link>
        </div>
        <p>{t('再看十字棱旁边。角能和十字棱连成柱块，就把它们当成一块追。遇到半圈时，想想转到一半能不能借顶层把一对送走。', 'Look beside each cross edge for a corner that can travel with it as a block. Halfway through a double turn, could a top turn carry a pair away?')}</p>
        <div className="xc-inline">
          <Link href="/dev/solvers/xcross-ranking?stage=xcross&lesson=pillar" prefetch={false}>{t('先搭柱块', 'Build a block')}</Link>
          <Link href="/dev/solvers/xcross-ranking?stage=xcross&lesson=split" prefetch={false}>{t('拆开半圈', 'Split a half turn')}</Link>
        </div>
      </div>
    </details>}
    <details className="xc-note">
      <MoreToggle as="summary">{t('怎样判断标态和配对？', 'How are pairs and cases classified?')}</MoreToggle>
      <div className="xc-info">
        <p>{t('从底色找角，另外两种颜色决定它的棱和目标槽。朝向正确、角棱都在家才叫已入槽。', 'Find a corner with the bottom colour. Its other two colours identify the matching edge and target slot. Both pieces must be home and correctly oriented for a solved pair.')}</p>
        <p>{t('角三棱三指两块都在三楼。上下两个侧色都对齐才算配好。标态还包括其中一块或两块在自己槽里的情况。只要有块在其他槽，就按非标态处理。', 'Both pieces on top can be apart or matched. Both side colours must align to count as paired. Standard cases include pieces in their own slot. A piece in another slot makes the case non-standard.')}</p>
        <p>{t('每个外层动作算一步，半圈也算一步。连续控标态以本次找到的最短候选为基准，默认允许多走三步。候选来自本站 F2L 公式和取块动作，均逐步复核，不保证穷尽所有解。', 'Each outer turn, including a half turn, counts once. The relay allows up to three extra moves beyond the shortest candidate found here. We replay the site’s F2L algorithms and extractions. Other solutions may exist.')}</p>
        <p>{t('十字做好时已有完整的一槽，记为 XC。十字先完成，再补第一组，记为 Cross+1。顺手度由你自己评估。', 'An XC finishes the cross with a solved slot. Cross+1 completes the cross first, then adds a pair. Judge the handling for yourself.')}</p>
      </div>
    </details>
    <div className="xc-inline la-related">
      <Link href={`/dev/solvers/xcross-ranking?${query}`} prefetch={false}>{t('到十字课堂练这把', 'Open in Cross Lab')}</Link>
      <Link href="/tutorial/f2l?step=lesson-3" prefetch={false}>{t('F2L 标态公式', 'Standard F2L cases')}</Link>
      <Link href="/tutorial/f2l?step=lesson-4" prefetch={false}>{t('非标取块', 'F2L extractions')}</Link>
      <Link href="/predict" prefetch={false}>{t('单块预判', 'Track a sticker')}</Link>
    </div>
  </footer>;
}

export default function Lookahead() {
  const t = useT();
  const [nav, setNav] = useQueryStates(queries, { history: 'replace', shallow: true });
  const { topic, mode, bottom, scramble, via } = nav;
  const budget = Math.min(3, Math.max(0, nav.budget));
  const learn = mode === 'learn';
  const [editor, setEditor] = useState<'input' | 'edit'>();
  const editing = !!editor;
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  const [checkpoint, setCheckpoint] = useState<Checkpoint>();
  const { course, invalid, slowPath, progress } = useCourse(nav, retry);
  const { group, stats, completed, recent, save, unsaved } = useProgress(topic);
  const answered = useRef(new Set<string>());
  const [currentQuestion, setCurrentQuestion] = useState<CurrentQuestion>();
  const generation = useRef(0);
  const top = useRef<HTMLElement>(null);
  useEffect(() => () => { generation.current++; }, []);
  function scroll() {
    if ((top.current?.getBoundingClientRect().top ?? 0) < -8) top.current?.scrollIntoView({ block: 'start' });
  }
  function change(patch: Partial<typeof nav>, restore?: Checkpoint) {
    generation.current++;
    answered.current.clear();
    setCurrentQuestion(undefined);
    setBusy(false);
    setEditor(undefined);
    setCheckpoint(restore);
    setRound(n => n + 1);
    void setNav(patch);
    scroll();
  }
  function custom(value: string, face: Bottom, _stage?: number, _slot?: string, proposal?: Proposal) {
    change({ scramble: value, bottom: face, via: proposal?.via ?? '' });
  }
  async function shuffle(face = course?.pos.bottom ?? bottom) {
    const id = ++generation.current;
    setBusy(true);
    const next = await nextScramble(course?.pos.scramble ?? scramble);
    if (generation.current === id) custom(next, face);
  }
  function redo(entry: Checkpoint) {
    change({ topic: entry.topic, scramble: entry.scramble, bottom: entry.bottom, budget: entry.budget, via: entry.via }, entry);
  }
  const example = () => change({ scramble: '', via: '', bottom: 'W' });
  const edit = () => { scroll(); setEditor('edit'); };
  const nextTopic = topics[topics.indexOf(topic) + 1];
  const title = learn ? t(`教程 ${completed.length} / ${topics.length}`, `Lessons ${completed.length} / ${topics.length}`)
    : topic === 'compare' ? t(`已投票 ${stats.total} 次`, `${stats.total} votes`)
    : t(`答对 ${stats.correct} / ${stats.correct + stats.wrong}`, `${stats.correct} / ${stats.correct + stats.wrong} correct`);
  const exercise: Exercise | undefined = course && {
    course, learn, busy, editing, setCurrentQuestion,
    ...resumeFrom(checkpoint, course.cross.states.at(-1)!),
    record: (result, duration, plan) => {
      // A later miss review must use the same opening even if the solver
      // has become available again or ranks the candidates differently.
      const opening = !scramble || topic === 'compare' ? via : plan ?? formatMoves(course.cross.moves);
      const item = { topic, scramble, bottom, budget, via: opening, ...result };
      const id = questionKey(item);
      if (!learn && answered.current.has(id)) return;
      if (!learn) answered.current.add(id);
      save(learn, item, duration);
    },
    retry: slot => change({ mode: 'practice' }, slot ? { topic, scramble, bottom, budget, via, slot: slot.name } : checkpoint),
    follow: (chapter, plan, slot) => {
      const next = { topic: chapter, scramble: course.pos.scramble, bottom: course.pos.bottom, via: plan, budget };
      change(next, slot && { ...next, slot: slot.name });
    },
    next: () => learn ? change(nextTopic ? { topic: nextTopic } : { mode: 'practice', topic: topics[0] }) : void shuffle(),
    nextLabel: learn ? nextTopic ? t('下一课', 'Next lesson') : t('开始训练', 'Start practice')
      : busy ? t('正在打乱', 'Shuffling') : t('下一把', 'Next scramble'),
  };
  const key = JSON.stringify([topic, mode, scramble, via, bottom, round]);
  const empty = course && complete(course.pos.start, 0) && slotsHome(course.pos.start).length === 4;
  const waiting = progress === 'table' ? t('正在加载配对求解器…', 'Loading the pair solver…')
    : progress === 'xcross' ? t('正在检查 XC 候选…', 'Checking XCross candidates…')
    : t('正在找十字路线…', 'Planning the cross…');
  return <main className="xc-class la-class" ref={top}>
    <header className="la-head">
      <PageHeading backHref="/tutorial?puzzle=3x3">{tr(PAGE_META['f2l-lookahead'].title)}</PageHeading>
      <LiquidGlassChips className="la-mode" items={modes} value={mode} ariaLabel={t('学习方式', 'Mode')}
        onChange={value => change({ mode: value }, currentQuestion
          ? { topic, scramble, bottom, via, budget, ...currentQuestion.question } : checkpoint)}
        getLabel={v => <span>{v === 'learn' ? <BookOpen size={16} /> : <Dumbbell size={16} />}
          {v === 'learn' ? t('教程', 'Learn') : t('训练', 'Practise')}</span>} />
      <div className="la-tools">
        <MoreToggle className="xc-custom" type="button" expanded={editing} aria-controls="la-editor" onClick={() => setEditor(editing ? undefined : 'input')}>
          <Pencil size={15} />{t('输入打乱', 'My scramble')}
        </MoreToggle>
        <button className="xc-custom" type="button" disabled={busy} onClick={() => void shuffle()}>
          <Shuffle size={16} />{busy ? t('打乱中', 'Shuffling') : t('随机一把', 'Random')}
        </button>
      </div>
      <HeaderToggles />
    </header>
    <MoreTogglePanel expanded={editing} id="la-editor">
      <ScrambleEditor key={JSON.stringify([editor, scramble, bottom, via, topic])} followPairs
        initial={editor === 'edit' ? course?.pos.scramble ?? scramble : scramble}
        baseline={via} bottom={course?.pos.bottom ?? bottom}
        stage={1} slot="" dismiss={() => setEditor(undefined)} apply={custom} random={face => void shuffle(face)} shuffling={busy} />
    </MoreTogglePanel>
    <nav className="la-chapters" aria-label={t('四项训练', 'Four lessons')}>
      <LiquidGlassChips items={topics} value={topic} ariaLabel={t('选择章节', 'Choose lesson')}
        onChange={value => change({ topic: value })}
        getLabel={value => <span>{learn && completed.includes(value) ? <Check size={16} /> : <b>{`0${topics.indexOf(value) + 1}`}</b>}
          {chapterName(value, t)}</span>} />
      <span className="la-total">{title}</span>
    </nav>
    {(scramble || invalid || !learn && recent.length > 0 || unsaved) && <div className="la-source">
      {course && scramble && <button className="xc-quiet la-scramble" type="button" onClick={edit}>
        <span>{course.personal ? t('本题路线', 'Opening moves') : t('本题打乱', 'Scramble')}</span>
        <code>{course.personal ? formatMoves(course.cross.moves) : course.pos.scramble}</code>
      </button>}
      {(scramble || invalid) && <button type="button" className="xc-quiet" onClick={example}>{t('回到例题', 'Example')}</button>}
      {!learn && recent.length > 0 && <button type="button" className="xc-quiet" onClick={() => redo(recent[0])}>
        <RotateCcw size={15} />{t(`错题回练 ${recent.length}`, `Review misses ${recent.length}`)}
      </button>}
      {unsaved && <span role="status">{t('进度暂时只能保留在这个标签页。', 'Results are only available in this tab.')}</span>}
    </div>}
    {slowPath && <div className="la-source" role="status">
      {t('短解求解器暂时不可用，沿用你的路线或逐棱做十字。', 'Short-plan search is unavailable. Using your plan or placing edges one at a time.')}
      <button className="xc-quiet" type="button" onClick={() => setRetry(n => n + 1)}>{t('重试求解', 'Retry search')}</button>
    </div>}
    {exercise && !empty ? <div className="la-lesson" key={key}>
      {topic === 'pivot' ? <PivotLesson exercise={exercise} />
        : topic === 'track' ? <TrackLesson exercise={exercise} />
        : topic === 'relay' ? <RelayLesson exercise={exercise} allowance={budget} changeBudget={n => void setNav({ budget: n })} />
        : <CompareLesson exercise={exercise} />}
    </div> : <div className="xc-loading" role={invalid ? 'alert' : 'status'}>
      <h2>{invalid === 'scramble' ? t('请检查打乱，支持 1 到 60 步三阶转动。', 'Check the scramble. Enter 1 to 60 turns for a 3×3.')
        : invalid === 'via' ? t('这条十字路线和打乱或底色不符。', 'This cross plan does not match the scramble or bottom colour.')
        : empty ? t('这把的前两层已经完成', 'The first two layers are already solved') : waiting}</h2>
      {(invalid || empty) && <div className="xc-inline">
        <button className="xc-quiet" type="button" onClick={edit}>{t('修改打乱或底色', 'Edit scramble or bottom')}</button>
        <button className="xc-primary" type="button" disabled={busy} onClick={() => void shuffle()}>{t('换一把', 'New scramble')}<ChevronRight size={16} /></button>
      </div>}
    </div>}
    {!learn && <details className="xc-note la-records" key={group}>
      <MoreToggle as="summary">{t('本项训练记录', 'Practice history')}</MoreToggle>
      <TrainingStatsPanel group={group} ungraded={topic === 'compare'}
        description={topic === 'compare'
          ? t('只记录你的选择和顺手度。点最近记录里的选择，可以再比较一次。', 'Only your preference and feel are recorded. Select a recent vote to compare again.')
          : t('每题只记第一次判断。点最近记录里的结果，可以从当时的位置重练。', 'Only the first answer counts. Select a recent result to retry from that position.')}
        renderResult={entry => {
          const saved = readAttempt(entry, topic);
          if (!saved) return;
          const result = saved.vote ? t(`选了 ${saved.vote}`, `Chose ${saved.vote}`) : entry.correct ? t('正确', 'Correct') : t('错误', 'Wrong');
          return <button type="button" className="xc-quiet" onClick={() => redo(saved)}>
            {saved.slot && side(saved.slot, t)}
            {saved.follow && ' → ' + side(saved.follow, t)}
            <strong>{result}</strong>
            {saved.feel !== undefined && t(`${saved.rated ?? ''} 顺手度 ${saved.feel} 分`, `${saved.rated ?? ''} feel ${saved.feel}/100`)}
            <RotateCcw size={14} />
          </button>;
        }} />
    </details>}
    {course && <Notes course={course} topic={topic} edit={edit} leadIn={currentQuestion?.leadIn} />}
  </main>;
}
