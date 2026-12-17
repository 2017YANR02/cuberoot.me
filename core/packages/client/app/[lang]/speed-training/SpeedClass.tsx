'use client';

import { useMemo, useState } from 'react';
import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { BookOpen, GraduationCap, History } from '@app-foundation/icons/lucide';
import { SPEED_TRACKS, type SpeedTrack } from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import PageHeading from '@/components/PageHeading';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { QuestionDiagram } from './QuestionDiagram';
import { useAuthStore } from '@/lib/auth-store';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { shuffle } from '@/lib/pll-helpers';
import { TRACKS } from '@/lib/speed-training/tracks';
import { PAGE_META } from '@/lib/page-meta';
import { LESSONS } from './lessons';
import { usePracticeLog, type Entry } from './practice-log';
import Exercise, { type DrillItem } from './Exercise';
import { Teacher, Records } from './Review';

const panels = ['play', 'history', 'teacher'] as const;
const modes = ['plan', 'turn'] as const;
const parsers = {
  track: parseAsStringLiteral(SPEED_TRACKS).withDefault('cross'),
  mode: parseAsStringLiteral(modes).withDefault('plan'),
  trainingMode: parseAsStringLiteral(modes),
  view: parseAsStringLiteral(panels).withDefault('play'),
  q: parseAsString.withDefault(''),
  list: parseAsString.withDefault(''),
};

type Drill = { group: string; kind: 'retry' | 'mix'; items: DrillItem[] };

export default function SpeedClass() {
  const t = useT();
  const [{ track, mode: requestedMode, view: requestedPanel, q, list, trainingMode }, setLocation] = useQueryStates(parsers);
  const log = usePracticeLog(track, list);
  const view = log.destination && requestedPanel === 'teacher' ? 'history' : requestedPanel;
  const lockedMode = log.destination ? trainingMode : null;
  const mode = lockedMode ?? requestedMode;
  const login = useAuthStore(state => state.login);
  const [round, setRound] = useState(0);
  const bank = LESSONS[track];
  const questions = useMemo(() => {
    if (!list) return bank;
    const ids = new Set(list.split(','));
    const filtered = bank.filter(item => ids.has(item.id));
    return filtered.length ? filtered : bank;
  }, [bank, list]);
  // Freeze a short round at its start. A right answer clears the retry in
  // history immediately, but must not skip the next item on the progress bar.
  const [drill, setDrill] = useState<Drill | null>(null);
  const inRound = drill?.group === log.group && view === 'play'
    && drill.items.some(item => item.question.id === q && item.byHand === (mode === 'turn'));
  const items = inRound ? drill.items : questions.map(question => ({ question, byHand: mode === 'turn' }));
  const index = Math.max(0, items.findIndex(item => item.question.id === q && item.byHand === (mode === 'turn')));
  const current = items[index].question;
  const topic = TRACKS[track];
  const labels = {
    play: t('练一练', 'Practise'), history: t('记录', 'History'), teacher: t('老师', 'Teacher'),
  };
  const icons = { play: BookOpen, history: History, teacher: GraduationCap };

  function topicHref(next: SpeedTrack) {
    const params = new URLSearchParams({ track: next });
    if (mode === 'turn') params.set('mode', mode);
    if (view !== 'play') params.set('view', view);
    return '/speed-training?' + params;
  }
  function changeTrack(next: SpeedTrack) {
    if (track === next) return;
    setDrill(null);
    void setLocation({ track: next, q: null, list: null });
  }
  function start(id: string, byHand = mode === 'turn') {
    setRound(value => value + 1);
    void setLocation({ view: 'play', q: id, mode: byHand ? 'turn' : 'plan',
      list: questions.some(item => item.id === id) ? list : null });
  }

  function setPanel(view: typeof panels[number]) {
    setDrill(null);
    void setLocation({ view });
  }
  function beginRound(retry?: Entry[]) {
    const items = retry ? retry.flatMap(({ speedAttempt }) => {
      const question = questions.find(q => q.id === speedAttempt.questionId);
      const byHand = speedAttempt.choice === null;
      if (!question || (lockedMode && byHand !== (lockedMode === 'turn'))) return [];
      return [{ question, byHand }];
    }) : shuffle([...questions]).slice(0, 5).map(question => ({ question, byHand: mode === 'turn' }));
    if (!items.length) return;
    setDrill({ group: log.group, kind: retry ? 'retry' : 'mix', items });
    start(items[0].question.id, items[0].byHand);
  }

  return <main className="speed-class">
    <header className="sc-head">
      <PageHeading backHref="/tutorial">{tr(PAGE_META['speed-training'].title)}</PageHeading>
      <LiquidGlassChips items={log.destination ? panels.slice(0, 2) : panels} value={view} onChange={setPanel}
        ariaLabel={t('提速课', 'Class')} getLabel={v => {
          const Icon = icons[v];
          return <span className="sc-tab"><Icon size={16} aria-hidden="true" />{labels[v]}</span>;
        }} />
    </header>
    {log.destination ? <div className="sc-assignment">
      <strong>{t('班级任务', 'Class assignment')}　{tr(topic.title)}
        {lockedMode && (lockedMode === 'turn' ? t('，自己拧', ', Turn') : t('，看图选', ', Choose'))}
        {t(`，共 ${questions.length} 题`, `, ${questions.length} questions`)}</strong>
      {!log.owner && <button className="sc-link" onClick={login}>{t('登录后交作业', 'Sign in to submit')}</button>}
      <span role="status">{!log.owner ? t('未登录，练习只记在本机。登录后重新练习才能交给老师。', 'Signed out. Sign in and try again to send new attempts to your teacher.')
        : log.delivery === 'failed' ? t('有记录未提交，请返回任务核对，或复制记录给老师。', 'Some attempts were not sent. Check the task or copy your log for your teacher.')
        : log.delivery === 'queued' ? t('记录等待同步', 'Waiting to sync')
        : log.delivery === 'sent' ? t('已同步到本次任务', 'Synced to this assignment')
        : t('答题会计入本次任务，老师可以查看记录。', 'Your teacher can review attempts on this assignment.')}</span>
      <AppLink href={'/training/' + log.destination.organizationSlug}>{t('返回任务', 'Back to tasks')}</AppLink>
    </div> : <>
      {log.invalidAssignment && <p role="alert">{t('任务链接不完整，本次只保存在本机。', 'This assignment link is incomplete. Results stay on this device.')}</p>}
      <nav className="sc-tracks" aria-label={t('练习主题', 'Practice topic')}>
        {SPEED_TRACKS.map(item => <AppLink key={item} href={topicHref(item)} aria-current={item === track ? 'page' : undefined}
          onClick={event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            if (item === track && !list) event.preventDefault();
            else setDrill(null);
          }}>
          <span className="sc-mini" aria-hidden="true">
            <QuestionDiagram q={LESSONS[item][0]} />
          </span>
          <span>{tr(TRACKS[item].title)}</span>
        </AppLink>)}
      </nav>
      <select className="sc-track-picker" aria-label={t('练习主题', 'Practice topic')}
        value={track} onChange={event => changeTrack(event.target.value as SpeedTrack)}>
        {SPEED_TRACKS.map(item => <option value={item} key={item}>{tr(TRACKS[item].title)}</option>)}
      </select>
    </>}
    {inRound && <div className="sc-assignment">
      <strong>{drill.kind === 'retry' ? t('待复练', 'Retry round') : t('随机练习', 'Mixed round')}
        {mode === 'turn' ? t('，自己拧', ', Turn') : t('，看图选', ', Choose')}</strong>
      <button className="sc-link" onClick={() => setPanel('history')}>{t('返回记录', 'Back to history')}</button>
    </div>}
    {list && !inRound && !log.destination && <div className="sc-assignment">
      <strong>{t(`指定练习，共 ${questions.length} 题`, `Practice set of ${questions.length}`)}</strong>
      <button className="sc-link" onClick={() => void setLocation({ list: null })}>{t('全部题目', 'All questions')}</button>
    </div>}
    {view === 'play' ? <Exercise key={log.group + current.id + mode + round} question={current} track={track}
      byHand={mode === 'turn'} fixedMode={!!lockedMode || inRound} onMode={turn => start(current.id, turn)} onRecord={log.record}
      items={items} index={index} recent={log.recent} jump={i => start(items[i].question.id, items[i].byHand)}
      finish={() => setPanel('history')} />
      : view === 'history' ? <Records key={track} track={track} questions={questions} recent={log.recent}
        start={start} beginRound={beginRound} assign={log.destination ? undefined : () => setPanel('teacher')} />
      : <Teacher key={track + list} track={track} initialMode={mode} questions={questions} recent={log.recent} start={start} />}
    {log.unsaved && <p role="status">{t('本机存储空间不足，离开前请复制练习记录。', 'Local storage unavailable. Copy your results before leaving.')}</p>}
  </main>;
}
