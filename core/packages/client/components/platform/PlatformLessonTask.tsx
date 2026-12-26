'use client';

import { useEffect, useMemo, useState } from 'react';
import { platformDrills, isPlatformTimerTask, type PlatformTimerAssignment, type PlatformTimerTask } from '@cuberoot/shared/platform';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { ArrowRight, Check, ChevronRight } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import SettingsDialog from '@/components/SettingsDialog';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { eventDisplayName } from '@/lib/wca-events';
import { nextQuery, useOwnerKey } from '@/lib/auth-store';
import { platformDisplayText } from '@/lib/platform-types';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import { platformLearningRequest } from '@/lib/platform-learning';
import {
  lastHomeworkKey, loadLessonTasks, lessonTaskHref, platformDrillName,
  platformTaskLimits, rememberHomework, subscribeHomework,
} from '@/lib/platform-timer-task';
import { StudyLessonThumbnail } from './home/StudyLessonThumbnail';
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
    // Private assignments must come from the authorized list, not from a remembered preview.
    tasks.unshift(...latest.filter(row => row.isPublic !== false));
  }
  return tasks;
}

type AssignmentState = { owner: string; lessonId?: string; items: PlatformTimerAssignment[]; failed?: boolean; recent?: string | null };
const noAssignments: PlatformTimerAssignment[] = [];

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
    refresh();
    const unsubscribe = subscribeHomework(refresh);
    return () => {
      active?.abort();
      unsubscribe();
    };
  }, [owner, lessonId, retry]);
  const current = state?.owner === owner && state.lessonId === lessonId ? state : undefined;
  return { items: current?.items ?? noAssignments, recent: current?.recent, loading: !!owner && !current,
    failed: current?.failed, retry: () => setRetry(n => n + 1) };
}

function groupAssignments(items: PlatformTimerAssignment[]) {
  const groups = new Map<string, PlatformTimerAssignment[]>();
  for (const item of items) {
    const rows = groups.get(item.lessonId) ?? [];
    rows.push(item);
    groups.set(item.lessonId, rows);
  }
  for (const group of groups.values()) group.sort((a, b) => (a.taskIndex ?? 0) - (b.taskIndex ?? 0));
  return groups;
}

export function useCourseHomework(courseId: string | undefined) {
  const owner = useOwnerKey();
  const { items, failed, retry } = useAssignments(courseId ? owner : '');
  const groups = useMemo(() => groupAssignments(items.filter(row => row.courseId === courseId)), [items, courseId]);
  return { groups, failed, retry };
}

export function useTodayHomework(owner: string, eventId: string, today: string, studiedId?: string, nextId?: string) {
  const { items, recent, ...request } = useAssignments(owner);
  const [choice, setChoice] = useState<{ owner: string; eventId: string; lessonId: string }>();
  // Filter per task: the same lesson can contain drills for several puzzles.
  // The classroom and course outline still show the full assignment.
  const { listed, groups, lessons } = useMemo(() => {
    const listed = items.filter(row => row.isPublic !== false);
    const groups = groupAssignments(listed.filter(row => row.timerTask.eventId === eventId));
    return { listed, groups, lessons: [...groups.values()] };
  }, [items, eventId]);
  const pending = (group: PlatformTimerAssignment[]) => group.some(row => !row.completed);
  const manual = choice?.owner === owner && choice.eventId === eventId ? groups.get(choice.lessonId) : undefined;
  const studied = studiedId ? groups.get(studiedId) : undefined;
  const next = nextId ? groups.get(nextId) : undefined;
  const latest = recent ? groups.get(recent) : undefined;
  const completedToday = (group: PlatformTimerAssignment[]) => !pending(group) && group.some(row =>
    row.completedAt && Number.isFinite(Date.parse(row.completedAt)) && toLocalIsoDate(new Date(row.completedAt)) === today);
  // Switching is explicit for this visit. A new visit follows study progress,
  // even when an unvisited lesson happens to sort ahead of the current one.
  const selected = manual
    ?? (studied && pending(studied) ? studied : undefined)
    ?? (latest && pending(latest) ? latest : undefined)
    ?? (next && pending(next) ? next : undefined)
    ?? lessons.find(pending) ?? lessons.find(completedToday) ?? studied ?? next ?? lessons[0];
  const select = (lessonId: string) => {
    if (!groups.has(lessonId)) return;
    rememberHomework(owner, lessonId);
    setChoice({ owner, eventId, lessonId });
  };
  const completeLesson = selected && !listed.some(row => row.lessonId === selected[0].lessonId && !row.completed);
  return { lessons, selected: selected ?? [], completedToday: !!completeLesson && completedToday(selected), select, ...request };
}

export function PlatformTaskGoal({ task, showCount = true }: { task: PlatformTimerTask; showCount?: boolean }) {
  const t = useT();
  const isZh = t('zh', 'en') === 'zh';
  const drill = platformDrills(task.eventId).find(row => row.id === (task.drill ?? 'full'));
  const limits = platformTaskLimits(task, isZh);
  const count = task.targetCount;
  return <span className="platform-task-target">
    <span className="platform-inline-facts platform-task-subject">
      <span>{eventDisplayName(task.eventId, isZh)}</span>
      {drill && <span>{platformDrillName(drill, isZh)}</span>}
      {showCount && <span>{t(`${count} 把`, `${count} ${count === 1 ? 'solve' : 'solves'}`)}</span>}
    </span>
    {limits.length > 0 && <small className="platform-inline-facts">
      {limits.map(limit => <span key={limit}>{limit}</span>)}
    </small>}
  </span>;
}

type AssignmentLocation = 'home' | 'course' | 'classroom';

function TaskRow({ task, lessonId, assignment, primary, location, index }: {
  task: PlatformTimerTask; lessonId: string; assignment?: PlatformTimerAssignment; primary: boolean; location: AssignmentLocation; index: number;
}) {
  const t = useT();
  const drill = location === 'classroom' && platformDrills(task.eventId).find(row => row.id === (task.drill ?? 'full'));
  const numbered = (assignment?.taskCount ?? 0) > 1;
  const action = location !== 'course'
    ? assignment?.attemptCount ? t('继续计时', 'Resume') : t('开始计时', 'Start timer')
    : assignment?.attemptCount ? t('继续作业计时', 'Resume homework') : t('开始作业计时', 'Start homework timer');
  const content = <>
    {(numbered || location !== 'home') && <span className="platform-task-puzzle" aria-hidden>
      {numbered
        ? <span>{String(index + 1).padStart(2, '0')}</span> : <EventIcon event={task.eventId} />}
    </span>}
    <div className="platform-task-copy">
      {assignment && <span className="sr-only">{t(`作业 ${index + 1}`, `Task ${index + 1}`)}</span>}
      <PlatformTaskGoal task={task} showCount={!assignment} />
      {drill && <small>{t(drill.hintZh, drill.hintEn)}</small>}
      {assignment && <div className="platform-task-meter">
        <progress aria-label={t(`作业 ${index + 1} 已达标把数`, `Task ${index + 1} qualifying solves`)} max={task.targetCount} value={assignment.qualifiedCount} />
        <span>{t(`已达标 ${assignment.qualifiedCount} / ${task.targetCount} 把`, `${assignment.qualifiedCount} / ${task.targetCount} qualified`)}</span>
      </div>}
    </div>
    {assignment?.completed ? <span className="platform-task-complete"><Check size={16} aria-hidden />
      {assignment.completionMethod === 'manual' ? t('已手动完成', 'Marked complete') : t('已完成', 'Completed')}</span>
      : assignment && <span className={primary ? 'platform-button platform-button-primary' : 'platform-home-secondary'}>
        {action}<ArrowRight size={15} aria-hidden />
      </span>}
  </>;
  return <li className="platform-lesson-task">
    {assignment ? <AppLink className="platform-task-row" prefetch={false}
      href={lessonTaskHref(lessonId, task, assignment.taskVersion)}>{content}</AppLink>
      : <div className="platform-task-row">{content}</div>}
  </li>;
}

export function RetryTask({ retry }: { retry: () => void }) {
  const t = useT();
  return <div className="platform-task-retry" role="status">{t('作业进度暂时无法读取', 'Task progress unavailable')}
    <button type="button" className="platform-text-button" onClick={retry}>{t('重试', 'Retry')}</button>
  </div>;
}

export function LessonAssignments({ lessonId, items, location = 'home', rules = [] }: {
  lessonId: string; items: PlatformTimerAssignment[]; location?: AssignmentLocation; rules?: PlatformTimerTask[];
}) {
  const t = useT();
  const first = items.findIndex(row => !row.completed);
  const tasks = items.length ? items.map(item => item.timerTask) : rules;
  return <>
    {location !== 'home' && <div className="platform-task-heading">
      <strong>{t('课时作业', 'Lesson tasks')}</strong>
      {items.length > 0 && <CompletionCount items={items} />}
    </div>}
    <ol className="platform-assignment-list">
      {tasks.map((task, index) => <TaskRow key={items[index]?.taskVersion ?? index} index={items[index]?.taskIndex ?? index} task={task}
        location={location} lessonId={lessonId} assignment={items[index]} primary={index === first} />)}
    </ol>
  </>;
}

function CompletionCount({ items }: { items: PlatformTimerAssignment[] }) {
  const t = useT();
  const done = items.filter(item => item.completed).length;
  return <span className="study-task-count" aria-live="polite">
    {t(`已完成 ${done} / ${items.length} 项`, `Tasks completed ${done}/${items.length}`)}
  </span>;
}

export function ClassroomTimerTask({ courseId, lessonId, tasks }: { courseId: string; lessonId: string; tasks: PlatformTimerTask[] }) {
  const owner = useOwnerKey();
  const { items, loading, failed, retry } = useAssignments(owner, lessonId);
  const t = useT();
  const lang = useLang();
  if (owner && !loading && !failed && !items.length) return null;
  return <section className="platform-classroom-task">
    <LessonAssignments lessonId={lessonId} items={items} rules={tasks} location="classroom" />
    {failed ? <RetryTask retry={retry} /> : !owner
      ? <AppLink className="platform-home-secondary" href={`/account${nextQuery((lang === 'zh' ? '/zh' : '') + platformCourseLessonHref(courseId, lessonId))}`}>
          {t('登录后练习', 'Sign in to practise')}</AppLink>
      : <small>{t('各项作业独立累计。未达标的成绩不计入，已有进度保留。', 'Only qualifying solves count toward each task. Missing a target leaves your progress unchanged.')}</small>}
  </section>;
}

export function LessonHomework({ homework, pending, status, currentLesson }: {
  homework: ReturnType<typeof useTodayHomework>; pending: boolean; status?: string; currentLesson: boolean;
}) {
  const { selected, lessons, select } = homework;
  const [choosing, setChoosing] = useState(false);
  const t = useT();
  const first = selected[0];
  const title = (item: PlatformTimerAssignment) => platformDisplayText(t(item.titleZh || item.titleEn || '', item.titleEn || item.titleZh || ''));
  const course = (item: PlatformTimerAssignment) => platformDisplayText(t(item.courseTitleZh || item.courseTitleEn || '', item.courseTitleEn || item.courseTitleZh || ''));
  // Older tasks can lack an explicit ordinal. Keep the source number when moving finished tasks below pending work.
  const ordered = useMemo(() => selected.map((item, index) => item.taskIndex == null ? { ...item, taskIndex: index } : item)
    .sort((a, b) => Number(a.completed) - Number(b.completed)), [selected]);
  if (!first) return null;
  const switchLabel = t('切换课时', 'Switch lesson');
  return <section className="platform-home-tasks" data-pending={pending || undefined} aria-labelledby="homework-title">
    <div className="study-heading">
      <h2 id="homework-title">{pending ? t('待完成作业', 'Pending homework') : t('课时作业', 'Lesson tasks')}</h2>
      {(!pending || selected.length > 1 || lessons.length > 1) && <div className="platform-task-heading">
        {(!pending || selected.length > 1) && <CompletionCount items={selected} />}
        {lessons.length > 1 && <button type="button" className="platform-text-button" aria-label={switchLabel} aria-haspopup="dialog"
          onClick={() => setChoosing(true)}>{switchLabel}<ChevronRight size={16} aria-hidden /></button>}
        {choosing && lessons.length > 1 && <SettingsDialog label={switchLabel} heading panelClassName="platform-home-lesson-menu" onClose={() => setChoosing(false)}>
          {close => lessons.map(group => {
            const lesson = group[0];
            return <button className="platform-lesson-choice" type="button" key={lesson.lessonId} aria-pressed={first.lessonId === lesson.lessonId}
              onClick={() => { select(lesson.lessonId); close(); }}>
              <span>{course(lesson) && <small>{course(lesson)}</small>}{title(lesson)}</span>
              <span>{group.filter(row => row.completed).length}/{group.length}</span>
            </button>;
          })}
        </SettingsDialog>}
      </div>}
    </div>
    {!currentLesson && <AppLink className="study-task platform-home-lesson" data-lesson="" data-current={pending || undefined}
      href={platformCourseLessonHref(first.courseId, first.lessonId)} prefetch={false}>
      <StudyLessonThumbnail key={first.lessonId} lessonId={first.lessonId} courseId={first.courseId} eventId={first.timerTask.eventId} hasVideo={first.hasVideo} />
      <span className="study-task-copy">
        {course(first) && <small>{course(first)}</small>}
        <strong>{title(first)}</strong>
      </span>
      <span className="platform-home-secondary">{t('查看课时', 'View lesson')}<ArrowRight size={15} aria-hidden /></span>
    </AppLink>}
    <LessonAssignments items={ordered} lessonId={first.lessonId} />
    {status && <p className="study-source" role="status">{status}</p>}
  </section>;
}
