'use client';

import { useEffect, useState } from 'react';
import { platformDrills, isPlatformTimerTask, type PlatformTimerAssignment, type PlatformTimerTask } from '@cuberoot/shared/platform';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { ArrowRight, Check } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { eventDisplayName } from '@/lib/wca-events';
import { persistItem } from '@/lib/safe-storage';
import { nextQuery, useOwnerKey } from '@/lib/auth-store';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import { platformLearningRequest } from '@/lib/platform-learning';
import { lastHomeworkKey, loadLessonTasks, lessonTaskHref, platformTaskGoal, rememberHomework } from '@/lib/platform-timer-task';
import { StudyLessonThumbnail } from './home/TodayTraining';
import './platform-lesson-task.css';

function recentLesson(owner: string) {
  try { return localStorage.getItem(lastHomeworkKey(owner)); }
  catch { return null; }
}

// An opened video can precede its first playback checkpoint. Ask the server
// for all its current assignments before using a locally remembered lesson.
async function loadHomework(owner: string, signal: AbortSignal) {
  const { items } = await platformLearningRequest<{ items: PlatformTimerAssignment[] }>('/me/lesson-tasks', undefined, 'GET', signal);
  const tasks = items.filter(item => isPlatformTimerTask(item.timerTask));
  const recent = recentLesson(owner);
  if (recent && !tasks.some(row => row.lessonId === recent)) {
    const latest = await loadLessonTasks(recent, signal).catch(() => []);
    tasks.unshift(...latest);
  }
  return tasks;
}

type AssignmentState = { owner: string; lessonId?: string; items: PlatformTimerAssignment[]; failed?: boolean; recent?: string | null };

function useAssignments(owner: string, lessonId?: string) {
  const [state, setState] = useState<AssignmentState>();
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!owner) { setState(undefined); return; }
    let active: AbortController | undefined;
    const refresh = () => {
      active?.abort();
      const controller = new AbortController();
      active = controller;
      const { signal } = controller;
      const load = lessonId ? loadLessonTasks(lessonId, signal) : loadHomework(owner, signal);
      void load.then(items => {
        if (signal.aborted) return;
        if (lessonId && items.length) rememberHomework(owner, lessonId);
        setState({ owner, lessonId, items, recent: recentLesson(owner) });
      }).catch(() => {
        if (!signal.aborted) setState({ owner, lessonId, items: [], failed: true });
      });
    };
    const restore = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', restore);
    return () => {
      active?.abort();
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', restore);
    };
  }, [owner, lessonId, retry]);
  const current = state?.owner === owner && state.lessonId === lessonId ? state : undefined;
  return { items: current?.items ?? [], recent: current?.recent, loading: !!owner && !current,
    failed: current?.failed, retry: () => setRetry(n => n + 1) };
}

export function useTodayHomework(owner: string, eventId: string, today: string) {
  const { items, recent, ...request } = useAssignments(owner);
  const [choice, setChoice] = useState<{ owner: string; eventId: string; lessonId: string }>();
  const selectionKey = `${lastHomeworkKey(owner)}:selection:${eventId}`;
  useEffect(() => {
    if (!owner) return;
    try {
      const lessonId = localStorage.getItem(selectionKey);
      if (lessonId && lessonId === recentLesson(owner)) setChoice({ owner, eventId, lessonId });
    } catch { /* In-memory selection still works. */ }
  }, [owner, eventId, selectionKey]);
  const groups = new Map<string, PlatformTimerAssignment[]>();
  for (const item of items) {
    const rows = groups.get(item.lessonId) ?? [];
    rows.push(item);
    groups.set(item.lessonId, rows);
  }
  const lessons = [...groups.values()];
  for (const group of lessons) group.sort((a, b) => (a.taskIndex ?? 0) - (b.taskIndex ?? 0));
  const matches = (group: PlatformTimerAssignment[]) => group.some(row => row.timerTask.eventId === eventId);
  const pending = (group: PlatformTimerAssignment[]) => group.some(row => !row.completed);
  const manual = choice?.owner === owner && choice.eventId === eventId ? groups.get(choice.lessonId) : undefined;
  const latest = recent && groups.get(recent);
  const completedToday = (group: PlatformTimerAssignment[]) => !pending(group) && group.some(row =>
    row.completedAt && Number.isFinite(Date.parse(row.completedAt)) && toLocalIsoDate(new Date(row.completedAt)) === today);
  const selected = manual ?? (latest && (completedToday(latest) || (matches(latest) && pending(latest))) ? latest : undefined)
    ?? lessons.find(group => matches(group) && pending(group)) ?? lessons.find(pending)
    ?? lessons.find(matches) ?? lessons[0];
  const select = (lessonId: string) => {
    if (!groups.has(lessonId)) return;
    rememberHomework(owner, lessonId);
    persistItem(selectionKey, lessonId);
    setChoice({ owner, eventId, lessonId });
  };
  return { lessons, selected: selected ?? [], completedToday: !!selected && completedToday(selected), select, ...request };
}

function TaskRow({ task, lessonId, assignment, primary, classroom, index }: {
  task: PlatformTimerTask; lessonId: string; assignment?: PlatformTimerAssignment; primary: boolean; classroom: boolean; index: number;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const goal = platformTaskGoal(task, isZh);
  const drill = platformDrills(task.eventId).find(row => row.id === (task.drill ?? 'full'));
  const label = drill ? t(drill.zh, drill.en) : '';
  const limit = task.drill === 'slow'
    ? t(`停顿 ≤ ${task.maxGapMs! / 1000} 秒 · 平均 ≤ ${task.maxTps} TPS`, `Gap ≤ ${task.maxGapMs! / 1000}s · Avg ≤ ${task.maxTps} TPS`)
    : task.maxMs === null ? '' : t(`每把 ≤ ${task.maxMs / 1000} 秒`, `≤ ${task.maxMs / 1000}s each`);
  const action = assignment?.attemptCount ? t('继续计时', 'Resume') : t('开始计时', 'Start timer');
  return <li className="platform-lesson-task">
    <span className="platform-task-puzzle" aria-hidden>
      {assignment?.taskCount && assignment.taskCount > 1
        ? <span>{String(index + 1).padStart(2, '0')}</span> : <EventIcon event={task.eventId} />}
    </span>
    <div className="platform-task-copy">
      {assignment ? <div className="platform-task-target">
        <strong>{eventDisplayName(task.eventId, isZh)} · {label}</strong>
        {limit && <small>{limit}</small>}
      </div> : <strong>{goal}</strong>}
      {classroom && drill && <small>{t(drill.hintZh, drill.hintEn)}</small>}
      {assignment && <div className="platform-task-meter">
        <progress aria-label={t(`作业 ${index + 1} 已达标把数`, `Task ${index + 1} qualifying solves`)} max={task.targetCount} value={assignment.qualifiedCount} />
        <span>{t(`已达标 ${assignment.qualifiedCount} / ${task.targetCount}`, `${assignment.qualifiedCount} / ${task.targetCount} qualified`)}</span>
      </div>}
    </div>
    {assignment?.completed ? <span className="platform-task-complete"><Check size={16} aria-hidden />{t('已完成', 'Completed')}</span>
      : assignment && <AppLink className={primary ? 'platform-button platform-button-primary' : 'platform-home-secondary'} prefetch={false}
        aria-label={t(`${action} · 作业 ${index + 1} · ${goal}`, `${action} · Task ${index + 1} · ${goal}`)}
        href={lessonTaskHref(lessonId, task, assignment.taskVersion)}>
        {action}<ArrowRight size={15} aria-hidden />
      </AppLink>}
  </li>;
}

export function RetryTask({ retry }: { retry: () => void }) {
  const t = useT();
  return <div className="platform-task-retry" role="status">{t('作业进度暂时无法读取', 'Task progress unavailable')}
    <button type="button" className="platform-text-button" onClick={retry}>{t('重试', 'Retry')}</button>
  </div>;
}

function Assignments({ lessonId, items, classroom = false, rules = [] }: {
  lessonId: string; items: PlatformTimerAssignment[]; classroom?: boolean; rules?: PlatformTimerTask[];
}) {
  const first = items.findIndex(row => !row.completed);
  const tasks = items.length ? items.map(item => item.timerTask) : rules;
  return <ol className="platform-assignment-list">
    {tasks.map((task, index) => <TaskRow key={items[index]?.taskVersion ?? index} index={index} task={task}
      classroom={classroom} lessonId={lessonId} assignment={items[index]} primary={index === first} />)}
  </ol>;
}

function CompletionCount({ items }: { items: PlatformTimerAssignment[] }) {
  const t = useT();
  const done = items.filter(item => item.completed).length;
  return <span className="study-task-count" aria-live="polite">
    {t(`已完成 ${done} / ${items.length} 项`, `${done} of ${items.length} tasks done`)}
  </span>;
}

export function ClassroomTimerTask({ courseId, lessonId, tasks }: { courseId: string; lessonId: string; tasks: PlatformTimerTask[] }) {
  const owner = useOwnerKey();
  const { items, loading, failed, retry } = useAssignments(owner, lessonId);
  const t = useT();
  const lang = useLang();
  if (owner && !loading && !failed && !items.length) return null;
  return <section className="platform-classroom-task">
    <div className="platform-task-heading"><strong>{t('课时作业', 'Lesson tasks')}</strong>
      {items.length > 0 && <CompletionCount items={items} />}</div>
    <Assignments lessonId={lessonId} items={items} rules={tasks} classroom />
    {failed ? <RetryTask retry={retry} /> : !owner
      ? <AppLink className="platform-home-secondary" href={`/account${nextQuery((lang === 'zh' ? '/zh' : '') + platformCourseLessonHref(courseId, lessonId))}`}>
          {t('登录后练习', 'Sign in to practise')}</AppLink>
      : <small>{t('各项作业独立累计。未达标的成绩不计入，已有进度保留。', 'Progress is saved separately for each task. Misses do not reset it.')}</small>}
  </section>;
}

export function LessonHomework({ homework, status, institutional }: {
  homework: ReturnType<typeof useTodayHomework>; status?: string; institutional: boolean;
}) {
  const { selected, lessons, select } = homework;
  const t = useT();
  const first = selected[0];
  if (!first) return null;
  const title = (item: PlatformTimerAssignment) => t(item.titleZh || item.titleEn, item.titleEn || item.titleZh);
  const course = (item: PlatformTimerAssignment) => t(item.courseTitleZh || item.courseTitleEn || '', item.courseTitleEn || item.courseTitleZh || '');
  const label = (item: PlatformTimerAssignment) => [course(item), title(item)].filter(Boolean).join(' · ');
  const switchLabel = t('切换课时', 'Switch lesson');
  return <section className="study-training platform-home-tasks" aria-labelledby="study-training-title">
    <div className="study-heading">
      <h2 id="study-training-title">{t('今日练习', "Today’s practice")}</h2>
      <div className="platform-task-heading">
        <CompletionCount items={selected} />
        {lessons.length > 1 && <CompactSelect ariaLabel={switchLabel} label={switchLabel} valueText={label(first)}
          variant="plain" align="end" showArrow keyboardListNavigation popupClassName="platform-home-lesson-menu"
          items={lessons.map(group => ({ value: group[0].lessonId,
            label: `${label(group[0])} · ${group.filter(row => row.completed).length}/${group.length}` }))}
          value={first.lessonId} onChange={select} />}
      </div>
    </div>
    <AppLink className="study-task platform-home-lesson" data-lesson="" data-current=""
      href={platformCourseLessonHref(first.courseId, first.lessonId)} prefetch={false}>
      <StudyLessonThumbnail key={first.lessonId} lessonId={first.lessonId} />
      <span className="study-task-copy">
        {course(first) && <small>{course(first)}</small>}
        <strong>{title(first)}</strong>
      </span>
      <span className="platform-home-secondary">{t('查看课时', 'View lesson')}<ArrowRight size={15} aria-hidden /></span>
    </AppLink>
    <Assignments items={selected} lessonId={first.lessonId} />
    {status && <p className="study-source" role="status">{status}</p>}
    {institutional && <AppLink className="platform-home-secondary" href="/learn">{t('查看机构作业', 'School assignments')}</AppLink>}
  </section>;
}
