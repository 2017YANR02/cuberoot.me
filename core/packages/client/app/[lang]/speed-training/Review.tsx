'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, ClipboardList, Copy, Printer, RotateCcw } from '@app-foundation/icons/lucide';
import type { SpeedTrack } from '@cuberoot/shared/teaching';
import { useT } from '@/hooks/useT';
import { useCopy } from '@/hooks/useCopy';
import AppLink from '@/components/AppLink';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle from '@/components/MoreToggle';
import QuestionPicker from './QuestionPicker';
import { tr, useLang } from '@/i18n/tr';
import { turnFeedback } from '@/lib/speed-training/feedback';
import { rhythmText } from '@/lib/speed-training/rhythm';
import { TRACKS } from '@/lib/speed-training/tracks';
import type { Question } from '@cuberoot/shared/speed-training';
import AttemptReview from './AttemptReview';
import { LESSONS, practicePath } from './lessons';
import { independent, type Entry } from './practice-log';

const Worksheet = dynamic(() => import('./Worksheet'));

type ReviewProps = {
  track: SpeedTrack;
  recent: Entry[];
  start: (id: string, byHand?: boolean) => void;
};

function CopyButton({ prepare, label, scope }: { prepare: () => string; label: string; scope: string }) {
  const t = useT();
  const { copy, feedback, copied } = useCopy({ scope, persist: 'failure' });
  return <>
    <button data-sc-control className="sc-primary" onClick={() => void copy(prepare())}>
      {copied ? <CopySuccessIcon size={17} /> : <Copy size={17} />}
      {copied ? t('已复制', 'Copied') : label}
    </button>
    {feedback && !copied && <textarea data-sc-control readOnly rows={4} onFocus={event => event.target.select()}
      aria-label={t('手动复制', 'Copy manually')} value={prepare()} />}
  </>;
}

function EntryList({ rows, bank, start }: { rows: Entry[]; bank: Question[]; start: ReviewProps['start'] }) {
  const t = useT();
  const lang = useLang();
  return <div className="sc-log">
    {rows.map(item => {
      const { questionId, choice, correct, hinted, moves } = item.speedAttempt;
      const position = bank.findIndex(q => q.id === questionId);
      const q = bank[position];
      if (!q) return null;
      return <div key={item.id} className="sc-row">
        <details>
          <MoreToggle as="summary">
            <span className="sc-row-label">
              <strong>{position + 1}　{tr(q.teacherTitle ?? q.title)}</strong>
              <span>{choice === null ? moves : tr(q.answers[choice].label)}</span>
            </span>
            <span className="sc-row-score" data-state={!correct ? 'miss' : hinted ? 'help' : 'pass'}>
              {correct ? hinted ? t('用过提示', 'With help') : t('独立做对', 'Independent') : t('再练练', 'Try again')}
              <small>{new Date(item.at).toLocaleString(lang, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })}</small>
            </span>
          </MoreToggle>
          <AttemptReview attempt={item.speedAttempt} onOpen={() => start(q.id, choice === null)} />
        </details>
        <button data-sc-control className="sc-link" onClick={() => start(q.id, choice === null)}>
          <RotateCcw size={15} />{t('重练', 'Retry')}
        </button>
      </div>;
    })}
  </div>;
}

function reviewRows(recent: Entry[], questions: Question[]) {
  const selected = new Set(questions.map(q => q.id));
  const rows = recent.filter(item => selected.has(item.speedAttempt.questionId)).reverse();
  const latest = new Map<string, Entry>();
  for (const item of rows) {
    // A correct multiple-choice response cannot clear a failed hands-on solve.
    const key = item.speedAttempt.questionId + (item.speedAttempt.choice === null ? ':turn' : ':plan');
    if (!latest.has(key)) latest.set(key, item);
  }
  const retry = [...latest.values()].filter(item => !independent(item.speedAttempt));
  const first = new Map<string, Entry>();
  for (const row of rows) first.set(row.speedAttempt.questionId, row);
  return { rows, retry, first, latest };
}

export function Records({ track, recent, start, questions, assign, beginRound }: ReviewProps & {
  questions: Question[]; assign?: () => void; beginRound: (retry?: Entry[]) => void;
}) {
  const t = useT();
  const lang = useLang();
  const [onlyRetry, setOnlyRetry] = useState(false);
  const { rows, retry, first, latest } = reviewRows(recent, questions);
  const untouched = questions.find(q => !first.has(q.id));
  const firstPasses = [...first.values()].filter(row => independent(row.speedAttempt)).length;
  const hinted = rows.filter(row => row.speedAttempt.hinted).length;
  const done = rows.filter(row => independent(row.speedAttempt)).length;
  const seconds = Math.round(rows.reduce((sum, item) => sum + (item.durationMs ?? 0), 0) / 1000);
  const duration = t(`${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒`, `${Math.floor(seconds / 60)} min ${seconds % 60} s`);
  const topic = TRACKS[track];
  const title = tr(topic.title);
  // Keep assigned modes and reporting in the classroom. Only free practice
  // progresses from recognising a route to doing it and trying a new scramble.
  const canAdvance = assign && !untouched && !retry.length;
  const toTurn = canAdvance ? questions.find(q => !latest.has(q.id + ':turn')) : undefined;
  const timerLabel = topic.timing === 'cross' ? t('换个打乱，计时练十字', 'Try a timed cross')
    : topic.timing === 'f2l' ? t('换个打乱，计时练 F2L', 'Try a timed F2L solve')
    : t('去计时器选 OLL', 'Choose OLL cases in the timer');
  function report() {
    const lines = [
      t(`提速课练习记录（${title}）`, `Speedcubing class (${title})`),
      t(`练了 ${first.size}/${questions.length} 题，首次独立做对 ${firstPasses} 题。`, `Covered ${first.size}/${questions.length} questions, ${firstPasses} independent on first try.`),
      t(`共 ${rows.length} 次，独立做对 ${done} 次，用提示 ${hinted} 次。练习用时 ${duration}。`, `${rows.length} ${rows.length === 1 ? 'attempt' : 'attempts'}, ${done} independent, ${hinted} with hints. Practice time ${duration}.`),
    ];
    for (const { speedAttempt: attempt } of latest.values()) {
      const q = questions.find(item => item.id === attempt.questionId)!;
      const byHand = attempt.choice === null;
      const response = attempt.choice === null ? attempt.moves : tr(q.answers[attempt.choice].label);
      const title = `${questions.indexOf(q) + 1}  ${tr(q.teacherTitle ?? q.title)}`;
      const result = independent(attempt) ? t('独立做对', 'Independent') : t('待复练', 'Review');
      const rhythm = rhythmText(attempt);
      lines.push('', result + '  ' + title + '  ' + (byHand ? t('动手', 'Turn') : t('选择', 'Choice')) + '  ' + response
        + (attempt.hinted ? t('（用了提示）', ' (used a hint)') : ''));
      if (rhythm) lines.push(tr(rhythm));
      if (!independent(attempt)) {
        if (!attempt.correct) lines.push(tr(attempt.choice === null
          ? turnFeedback(q, attempt.moves) : q.answers[attempt.choice].why));
        lines.push(new URL((lang === 'zh' ? '/zh' : '') + practicePath(track, q.id, byHand), window.location.origin).href);
      }
    }
    return lines.join('\n');
  }
  return <section className="sc-notebook">
    <div className="sc-book-head">
      <h2>{t('我的练习记录', 'My practice log')}</h2>
      {assign && <button data-sc-control className="sc-link" onClick={assign}>{t('老师检查', 'Teacher review')}<ArrowRight size={16} /></button>}
    </div>
    {!rows.length ? <div className="sc-empty">
      <ClipboardList size={36} />
      <h3>{t('练完第一题，就能在这里看到记录', 'Your first result will appear here')}</h3>
      <button data-sc-control className="sc-primary" onClick={() => start(questions[0].id)}>{t('开始练习', 'Start practice')}<ArrowRight size={17} /></button>
    </div> : <>
      <div className="sc-figures">
        <div><strong>{first.size}<small> / {questions.length}</small></strong>{t('练过的题', 'Questions tried')}</div>
        <div><strong>{firstPasses}<small> / {first.size}</small></strong>{t('首次独立做对', 'Independent first tries')}</div>
        <div><strong>{hinted}</strong>{t('提示次数', 'Hints used')}</div>
        <div><strong>{duration}</strong>{t('练习用时', 'Practice time')}</div>
      </div>
      <div className="sc-actions">
        {retry.length ? <button data-sc-control className="sc-secondary" onClick={() => beginRound(retry)}>
          <RotateCcw size={16} />{t(`复练 ${retry.length} 项`, `Retry ${retry.length}`)}
        </button> : <button data-sc-control className="sc-secondary" onClick={() => toTurn ? start(toTurn.id, true) : start((untouched ?? questions[0]).id)}>
          {toTurn ? t('换成自己拧', 'Try turning') : untouched ? t('继续练习', 'Continue') : t('再练一轮', 'Another round')}<ArrowRight size={16} /></button>}
        {questions.length >= 5 && <button data-sc-control className="sc-secondary" onClick={() => beginRound()}>
          {t('随机抽 5 题', 'Pick 5 at random')}
        </button>}
        <CopyButton prepare={report} label={t('复制给老师', 'Copy for teacher')} scope={track + rows[0].id} />
      </div>
      {canAdvance && <div className="sc-book-head sc-next">
        {toTurn
          ? <p>{t('你已经能选出路线了。现在不看选项，自己把它拧出来。', 'You can spot the route. Now try it without the choices.')}</p>
          : <>
            <p>{tr(topic.tip)}</p>
            <AppLink href={topic.timing === 'oll' ? '/timer?content=oll&source=cases&view=select' : '/timer?content=' + topic.timing}
              prefetch={false}>
              {timerLabel}<ArrowRight size={15} />
            </AppLink>
          </>}
      </div>}
      <div className="sc-book-head">
        <p>{t('本机按主题或题组保留最近 50 次。用时包含观察和答题。', 'The latest 50 tries per topic or set on this device. Time includes inspection and answering.')}</p>
        <LiquidGlassChips items={['all', 'retry'] as const} value={onlyRetry ? 'retry' : 'all'}
          ariaLabel={t('筛选练习', 'Filter log')} getLabel={v => v === 'all' ? t('全部', 'All') : t('待复练', 'To retry')}
          onChange={v => setOnlyRetry(v === 'retry')} />
      </div>
      {onlyRetry && !retry.length ? <p>{t('每道练过的题都已经独立做对了。', 'Every attempted exercise is now solved independently.')}</p>
        : <EntryList rows={onlyRetry ? retry : rows} bank={questions} start={start} />}
    </>}
  </section>;
}

export function Teacher({ track, recent, start, questions, initialMode }: ReviewProps & { questions: Question[]; initialMode: 'plan' | 'turn' }) {
  const t = useT();
  const lang = useLang();
  const bank = questions;
  const { retry } = reviewRows(recent, bank);
  const [selected, setSelected] = useState(() => bank.map(item => item.id));
  const [mode, setMode] = useState<'plan' | 'turn'>(initialMode);
  const [paper, setPaper] = useState(false);
  const topic = TRACKS[track];
  function prepare() {
    const url = new URL((lang === 'zh' ? '/zh' : '') + practicePath(track, undefined, mode === 'turn'), window.location.origin);
    if (selected.length !== LESSONS[track].length) {
      url.searchParams.set('list', bank.filter(q => selected.includes(q.id)).map(q => q.id).join(','));
    }
    return url.href;
  }

  if (paper) return <Worksheet track={track} questions={bank.filter(q => selected.includes(q.id))}
    byHand={mode === 'turn'} onBack={() => setPaper(false)} />;

  return <section className="sc-notebook sc-teacher">
    <div className="sc-book-head">
      <h2>{t('选题给学生', 'Choose exercises')}</h2>
      <LiquidGlassChips items={['plan', 'turn'] as const} value={mode} ariaLabel={t('练习方式', 'Practice mode')}
        getLabel={v => v === 'turn' ? t('自己拧', 'Turn') : t('看图选', 'Choose')} onChange={setMode} />
    </div>
    <p>{tr(topic.check)}</p>
    <QuestionPicker track={track} questions={bank} selected={selected} onChange={setSelected}
      retry={[...new Set(retry.map(item => item.speedAttempt.questionId))]} />
    <div className="sc-actions">
      {selected.length ? <CopyButton prepare={prepare} scope={selected.join(',') + mode}
        label={t(`复制 ${selected.length} 题练习链接`, `Copy link for ${selected.length} ${selected.length === 1 ? 'exercise' : 'exercises'}`)} /> : <p>{t('请先选一道题。', 'Choose at least one exercise.')}</p>}
      {selected.length > 0 && <button data-sc-control type="button" className="sc-secondary" onClick={() => setPaper(true)}>
        <Printer size={16} />{t('做成练习纸', 'Make worksheet')}
      </button>}
      <span>{t('学生练完，在「记录」里复制结果给你。', 'Students can copy their results from History.')}</span>
    </div>
    <div className="sc-book-head">
      <h3>{t('本机待复练', 'Retry on this device')}</h3>
      <AppLink href="/org" prefetch={false}>{t('进入机构工作台', 'Open organization workspace')}<ArrowRight size={16} /></AppLink>
    </div>
    {retry.length ? <EntryList rows={retry} bank={questions} start={start} /> : <p>{t('本机暂时没有待复练的题。', 'There are no local retries for this topic.')}</p>}
    <p className="sc-note">{t('班级跟进可在机构工作台的训练模板里选「魔方提速课」。学生从任务进入，老师就能按人查看答案、提示和转动记录，写下点评。普通练习链接只在学生本机记分。', 'For class tracking, choose Speedcubing Class in a training template. When students enter through the assignment, you can review answers, hints and moves and leave feedback. Ordinary links keep results on the student’s device.')}</p>
  </section>;
}
