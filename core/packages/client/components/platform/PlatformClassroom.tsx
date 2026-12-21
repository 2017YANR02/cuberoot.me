'use client';

import { BookOpen, Check, ChevronLeft, ChevronRight, ListOrdered, LockKeyhole, NotebookPen } from '@app-foundation/icons/lucide';
import VideoPlayIcon from '@/components/VideoPlayIcon';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import { platformLessonTasks, normalizePlatformLessonVideoChapters } from '@cuberoot/shared/platform';
import '@app-foundation/navigation-ui/resize-divider.css';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import SettingsDialog from '@/components/SettingsDialog';
import { useCallback, useEffect, useEffectEvent, useId, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { visit } from 'unist-util-visit';
import AppLink from '@/components/AppLink';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useT } from '@/hooks/useT';
import { getOwnerKey, nextQuery, useAuthUser } from '@/lib/auth-store';
import PlatformNoteBody from './PlatformNoteBody';
import { PlatformLessonMarkdown } from './PlatformLessonMarkdown';
import { loadPlatformResource, PlatformPermissionError } from '@/lib/platform-gateway';
import { platformLessonTitle } from '@/lib/platform-course-catalog';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import { platformLearningRequest, learningTime, readGuestLessonProgress, saveGuestLessonProgress, type LearningLesson, type LearningNote, type LearningAttempt, type LessonLearningState } from '@/lib/platform-learning';
import { platformDisplayText, type PlatformEntity } from '@/lib/platform-types';
import { ClassroomTimerTask } from './PlatformLessonTask';
import { PlatformState } from './PlatformState';
import { PlatformLessonThumbnail } from './PlatformLessonThumbnail';
import './platform-learning.css';
import './platform-catalog.css';

interface NoteDraft { body: string; position: number; noteId?: string }
interface MediaProps { lessonId: string; noteAction?: ReactNode; title: string; startTime: number; hasMedia: boolean; denied?: 401 | 403; lockedNext?: boolean; onVideoElement: (video: HTMLVideoElement | null) => void; onNext?: () => void; onPrevious?: () => void }
interface Props { courseId: string; lessonId: string; title: string; lessons?: LearningLesson[]; locked?: boolean; startTime?: number; onSelectLesson?: (id: string, play?: boolean) => void; renderMedia: (props: MediaProps) => ReactNode }

interface DirectorySnapshot {
  lessons?: LearningLesson[];
  completedLessonIds?: readonly string[];
}

const EMPTY_LESSONS: LearningLesson[] = [];

/** The wide sidebar stays mounted across lesson changes. Single-column layouts open the same list in a dialog. */
export function PlatformClassroom(props: Props) {
  const { courseId, lessonId, lessons: initialLessons = EMPTY_LESSONS, onSelectLesson } = props;
  const t = useT();
  const user = useAuthUser();
  const classroom = useRef<HTMLDivElement>(null);
  const directory = useRef<HTMLElement>(null);
  const playlist = useRef<HTMLOListElement>(null);
  const sidebarToggle = useRef<HTMLButtonElement>(null);
  // Keep unfinished notes only while this learner has this course open.
  const drafts = useMemo(() => new Map<string, NoteDraft>(), [courseId, user]);
  const directoryId = useId();
  const directoryLabel = t('课程目录', 'Course lessons');
  const directoryListId = useId();
  const mobile = useIsMobile(760);
  const [theater, setTheater] = useState(false);
  const compact = mobile || theater;
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const directoryOpen = compact ? dialogOpen : sidebarOpen;
  useEffect(() => {
    if (!compact && dialogOpen) {
      setDialogOpen(false);
      sidebarToggle.current?.focus({ preventScroll: true });
    }
  }, [compact, dialogOpen]);
  const [directorySnapshot, setDirectorySnapshot] = useState<{ courseId: string; user: typeof user; lessons?: LearningLesson[]; completedLessonIds: ReadonlySet<string> }>();
  const saved = directorySnapshot && directorySnapshot.courseId === courseId && directorySnapshot.user === user ? directorySnapshot : undefined;
  const updateDirectory = useCallback((snapshot: DirectorySnapshot) => {
    setDirectorySnapshot(previous => {
      const current = previous && previous.courseId === courseId && previous.user === user ? previous : undefined;
      return {
        courseId, user,
        lessons: snapshot.lessons ?? current?.lessons,
        completedLessonIds: new Set([...(current?.completedLessonIds ?? []), ...(snapshot.completedLessonIds ?? [])]),
      };
    });
  }, [courseId, user]);
  const lessons = initialLessons.length ? initialLessons : saved?.lessons ?? EMPTY_LESSONS;
  const index=lessons.findIndex(item=>item.id===lessonId);
  const savedStatuses = new Map(saved?.lessons?.map(lesson => [lesson.id, lesson.status]));
  const completed = new Set(lessons.filter(lesson => saved?.completedLessonIds.has(lesson.id)
    || (savedStatuses.get(lesson.id) ?? lesson.status) === 'completed').map(lesson => lesson.id));
  useEffect(() => {
    if (user) return;
    const completedLessonIds = lessons.filter(lesson => readGuestLessonProgress(lesson.id)?.completed).map(lesson => lesson.id);
    if (completedLessonIds.length) updateDirectory({ completedLessonIds });
  }, [lessons, user, updateDirectory]);
  // Lesson switches update the query without a page navigation. Return to the
  // lesson when the learner has scrolled down to a long article's controls.
  const selectLesson = (id: string, play?: boolean) => {
    const stage = classroom.current;
    if (stage && stage.getBoundingClientRect().top < 0 && !document.fullscreenElement) {
      stage.scrollIntoView({ block: 'start' });
    }
    onSelectLesson?.(id, play);
  };
  function selectFromDirectory(item: LearningLesson) {
    const play = item.hasVideo !== false;
    const currentPlayer = play && item.id === lessonId ? classroom.current?.querySelector<HTMLVideoElement>('.lesson-video-player video') : null;
    if (currentPlayer) {
      if (currentPlayer.paused) void currentPlayer.play().catch(() => {});
      return;
    }
    selectLesson(item.id, play);
  }
  useEffect(() => {
    const list = playlist.current;
    if (!directoryOpen || !list) return;
    const active = list.querySelector<HTMLElement>('[aria-current="step"]');
    if (compact) (active && !active.matches(':disabled') ? active : list).focus({ preventScroll: true });
    if (!active || !list.clientHeight) return;
    const viewTop = list.getBoundingClientRect().top + list.clientTop;
    const item = active.getBoundingClientRect();
    if (item.top < viewTop || item.bottom > viewTop + list.clientHeight) {
      list.scrollTop += item.top - viewTop + (item.height - list.clientHeight) / 2;
    }
  }, [lessonId, index, compact, directoryOpen]);
  function lessonList(close?: () => void) {
    return <ol className="platform-learning-directory-scroll" ref={playlist} tabIndex={0} role="list" aria-label={t('课时列表', 'Lesson list')}>
      {lessons.map((item, index) => {
        const displayTitle = platformLessonTitle(item, t);
        const current = item.id === lessonId ? 'step' : undefined;
        const Icon = item.locked ? LockKeyhole : item.hasVideo === false ? BookOpen : VideoPlayIcon;
        const label = <>
          <span className="platform-learning-directory-title">{displayTitle}</span>
          <span className="platform-learning-lesson-status">
            {completed.has(item.id) && <small>{t('已完成', 'Completed')}</small>}
            <Icon size={15} aria-hidden />
            {item.locked && <span className="sr-only">{t('需要解锁', 'Unlock required')}</span>}
          </span>
          <PlatformLessonThumbnail poster={item.posterUrl} title={displayTitle} position={index + 1}
            video={item.hasVideo !== false} duration={item.durationSeconds} sizes="96px" />
        </>;
        return <li key={item.id}>
          {item.locked ? <button className="platform-learning-directory-locked" type="button" disabled aria-current={current}>{label}</button>
            : onSelectLesson ? <button type="button" aria-current={current} onClick={() => { close?.(); selectFromDirectory(item); }}>{label}</button>
              : <AppLink href={platformCourseLessonHref(courseId, item.id)} prefetch={false} aria-current={current} onNavigate={close}>{label}</AppLink>}
        </li>;
      })}
    </ol>;
  }
  return <div className="platform-learning-classroom" data-directory-open={compact ? undefined : sidebarOpen}
    data-directory-dialog={compact || undefined} ref={classroom}>
    <ClassroomLessonSession key={lessonId} {...props} onSelectLesson={onSelectLesson ? selectLesson : undefined} drafts={drafts} lessons={lessons} classroom={classroom}
      hasCourseDirectory={initialLessons.length > 0} updateDirectory={updateDirectory} onTheaterChange={setTheater} />
    {!compact && <ResizeDivider className="platform-learning-directory-divider" aria-controls={directoryId} direction={-1}
      label={t('调整课程目录宽度', 'Resize lesson directory')}
      getSize={() => directory.current?.offsetWidth ?? 0}
      onResize={(_, width) => {
        classroom.current?.style.setProperty('--platform-learning-directory-width', `${Math.round(width)}px`);
        return directory.current?.offsetWidth;
      }} />}
    <nav className="platform-learning-directory" id={directoryId} aria-label={directoryLabel} ref={directory}>
      <header className="platform-learning-directory-heading">
        <h2>
          {compact ? <button type="button" className="btn-secondary" aria-haspopup="dialog" disabled={!lessons.length} onClick={() => setDialogOpen(true)}>
            <ListOrdered size={18} aria-hidden />{directoryLabel}
          </button> : <MoreToggle ref={sidebarToggle} animate={false} expanded={sidebarOpen} aria-controls={directoryListId}
            aria-label={sidebarOpen ? t('收起课程目录', 'Collapse course lessons') : t('展开课程目录', 'Expand course lessons')}
            onToggle={() => setSidebarOpen(!sidebarOpen)}>
            {directoryLabel}
          </MoreToggle>}
        </h2>
        {index >= 0 && <div className="platform-learning-directory-progress" aria-live="polite">
          <span>{t(`第 ${index + 1} / ${lessons.length} 节`, `Lesson ${index + 1} of ${lessons.length}`)}</span>
          <span>{t(`已完成 ${completed.size} / ${lessons.length} 节`, `${completed.size} of ${lessons.length} completed`)}</span>
          <progress className="platform-directory-meter" value={completed.size} max={lessons.length}
            aria-label={t('已完成课时', 'Completed lessons')} />
        </div>}
      </header>
      {!compact && <MoreTogglePanel id={directoryListId} className="platform-learning-directory-panel" expanded={sidebarOpen} animate={false} keepMounted>
        {lessonList()}
      </MoreTogglePanel>}
    </nav>
    {compact && dialogOpen && <SettingsDialog heading label={directoryLabel} panelClassName="platform-directory-dialog"
      onClose={() => setDialogOpen(false)}>{lessonList}</SettingsDialog>}
  </div>;
}

function lessonHeadingKey(title: string): string {
  // Older handouts may repeat the lesson title without its original prefix.
  const display = platformDisplayText(title);
  return display.replace(/^(?:引言|先导课|试听课?|正式课|Introduction|Trial(?: lessons?)?|Core lessons?)(?:\s*[:：–—-]\s*|\s+|(?=\d))/i, '').trim() || display;
}

function ClassroomLessonSession({ courseId, lessonId, title, locked = false, startTime, lessons, onSelectLesson, renderMedia, classroom, hasCourseDirectory, updateDirectory, drafts, onTheaterChange }: Props & {
  lessons: LearningLesson[];
  drafts: Map<string, NoteDraft>;
  classroom: RefObject<HTMLDivElement | null>;
  hasCourseDirectory: boolean;
  updateDirectory: (snapshot: DirectorySnapshot) => void;
  onTheaterChange: (theater: boolean) => void;
}) {
  const t = useT(); const user = useAuthUser();
  const [lesson,setLesson] = useState<PlatformEntity | null>(null);
  const [state,setState] = useState<LessonLearningState | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<401 | 403>();
  const unavailable = t('这节课暂时无法打开。', 'This lesson is currently unavailable.');
  const [retry, setRetry] = useState(0);
  const [error,setError] = useState(''); const [saveError,setSaveError] = useState('');
  const [video,setVideo] = useState<HTMLVideoElement | null>(null);
  // Theater mode belongs to the player, which can toggle it via a shortcut or a button.
  useEffect(() => {
    const player = video?.closest('.lesson-video-player');
    if (!player) return;
    let theater = false;
    const sync = () => {
      const next = player.classList.contains('is-theater');
      if (next === theater) return;
      theater = next;
      onTheaterChange(theater);
    };
    const observer = new MutationObserver(sync);
    observer.observe(player, { attributes: true, attributeFilter: ['class'] });
    sync();
    return () => { observer.disconnect(); if (theater) onTheaterChange(false); };
  }, [video, onTheaterChange]);
  const [initialPosition,setInitialPosition] = useState(startTime ?? 0);
  const [editing,setEditing] = useState<LearningNote | null>(null); const [draft,setDraft] = useState('');
  const [draftPosition,setDraftPosition] = useState(0); const [noteOpen,setNoteOpen] = useState(false); const [busy,setBusy] = useState(false);
  const progress = useRef({ progressBps:0, status:'not_started' });
  const saveQueue = useRef(Promise.resolve());
  const session = useRef({ active: false, user });
  session.current.user = user;
  useEffect(() => {
    const current = session.current;
    current.active = true;
    return () => { current.active = false; };
  }, []);
  const english=t('zh','en')==='en';
  const refresh=useCallback(async()=>{
    if(!user) return;
    const data=await platformLearningRequest<LessonLearningState>(`/learning/lessons/${encodeURIComponent(lessonId)}/state`,undefined,'GET');
    if (!session.current.active || session.current.user !== user) return;
    setState(data);
    updateDirectory({ lessons: data.lessons, completedLessonIds: data.progress?.status === 'completed' ? [lessonId] : undefined });
  }, [lessonId, updateDirectory, user]);
  useEffect(()=>{
    if (locked) return;
    const abort=new AbortController();setLesson(null);setPermissionStatus(undefined);setState(null);setError('');setSaveError('');setNoteOpen(false);setEditing(null);setDraft('');
    void (async()=>{
      const result=await loadPlatformResource('course-lesson',{params:{id:courseId,lessonId},signal:abort.signal});
      if (abort.signal.aborted) return;
      if (!result.items[0]) throw new Error(unavailable);
      setLesson(result.items[0]);
      if(user){
        const next=await platformLearningRequest<LessonLearningState>(`/learning/lessons/${encodeURIComponent(lessonId)}/state`,undefined,'GET',abort.signal);
        if (abort.signal.aborted) return;
        setState(next);
        progress.current = next.progress ?? { progressBps: 0, status: 'not_started' };
        setInitialPosition(startTime ?? next.progress?.positionSeconds ?? 0);
        updateDirectory({ lessons: next.lessons, completedLessonIds: next.progress?.status === 'completed' ? [lessonId] : undefined });
      }else {
        setInitialPosition(startTime ?? readGuestLessonProgress(lessonId)?.positionSeconds ?? 0);
        if (!hasCourseDirectory) {
          const course=await loadPlatformResource('courses',{params:{id:courseId},signal:abort.signal});
          const directory=course.items[0]?.data?.lessons;
          if (!abort.signal.aborted && Array.isArray(directory)) {
            const publicLessons = directory.filter((item): item is LearningLesson => !!item && typeof item === 'object' && typeof item.id === 'string')
              .map(item => ({ ...item, locked: item.accessScope === 'entitled' }));
            updateDirectory({ lessons: publicLessons });
          }
        }
      }
    })().catch(reason=>{if(!abort.signal.aborted){if(reason instanceof PlatformPermissionError){setPermissionStatus(reason.status);setLesson({id:lessonId,title:'',data:{}});setState({progress:null,notes:[],lessons:[],attempts:[]});}else setError(String(reason.message??reason));}});
    return()=>abort.abort();
  }, [courseId, hasCourseDirectory, lessonId, locked, retry, startTime, updateDirectory, user, unavailable]);
  useEffect(()=>{
    if (!video || user && !state) return;
    const ownerKey=getOwnerKey();
    let last=0;
    const save=(ended=false, keepalive=false)=>{
      if(!Number.isFinite(video.duration)||video.duration<=0)return;
      const positionSeconds=Math.max(0,Math.min(86400,Math.floor(video.currentTime)));
      if (!user) {
        if (getOwnerKey() !== ownerKey) return;
        if (positionSeconds === 0 && !ended && !readGuestLessonProgress(lessonId)) return;
        const completed = saveGuestLessonProgress(lessonId, positionSeconds, ended, courseId);
        if (ended && completed) updateDirectory({ completedLessonIds: [lessonId] });
        return;
      }
      if (!ended && video.currentTime === 0 && progress.current.status === 'not_started') return;
      const progressBps=Math.max(progress.current.progressBps,ended?10000:Math.min(9999,Math.round(video.currentTime/video.duration*10000)));
      const status=ended||progress.current.status==='completed'?'completed':'in_progress';
      progress.current={progressBps,status};
      const write = async () => {
        if(getOwnerKey()!==ownerKey)return;
        await platformLearningRequest(`/me/progress/${encodeURIComponent(lessonId)}`,{positionSeconds,progressBps,status},'PUT',undefined,undefined,keepalive);if(session.current.active && session.current.user === user)setSaveError('');
        if (ended && getOwnerKey() === ownerKey) {
          updateDirectory({ completedLessonIds: [lessonId] });
          await refresh();
        }
      };
      const report = () => { if (session.current.active && session.current.user === user) setSaveError(t('学习记录暂未同步，暂停或继续播放时会重试。','Progress could not sync. Pausing or continuing playback retries.')); };
      if (keepalive) void write().catch(report);
      else saveQueue.current = saveQueue.current.then(write).catch(report);
    };
    const tick=()=>{if(Date.now()-last>=10000){last=Date.now();save();}};
    const pause=()=>save(); const ended=()=>save(true); const pagehide=()=>save(false,true); const visibility=()=>{if(document.visibilityState==='hidden')pagehide();};
    video.addEventListener('timeupdate',tick);video.addEventListener('pause',pause);video.addEventListener('ended',ended);document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',pagehide);
    if (!user) video.addEventListener('seeked', pause);
    return()=>{save();video.removeEventListener('timeupdate',tick);video.removeEventListener('pause',pause);video.removeEventListener('ended',ended);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',pagehide);if (!user) video.removeEventListener('seeked', pause);};
    // Only a new player/session installs listeners; progress updates must not trigger save loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[video,user,courseId,lessonId,Boolean(state)]);
  const index = lessons.findIndex(item => item.id === lessonId);
  const previous = index > 0 ? lessons.slice(0, index).findLast(item => !item.locked) : undefined;
  const next = index >= 0 ? lessons.slice(index + 1).find(item => !item.locked) : undefined;
  const seek=(seconds:number)=>{if(video){video.currentTime=Math.min(seconds,Number.isFinite(video.duration)?video.duration:seconds);void video.play().catch(()=>{});}};
  const [noteError, setNoteError] = useState('');
  const unsaved = drafts.get(lessonId);
  const openNote = (note?: LearningNote) => {
    if (video && !video.paused) video.pause();
    const pending = drafts.get(lessonId);
    const previous = pending?.noteId ? state?.notes.find(entry => entry.id === pending.noteId) : note;
    setNoteError('');
    setEditing(previous ?? null);
    setDraft(pending?.body ?? previous?.body ?? '');
    setDraftPosition(pending?.position ?? previous?.positionSeconds ?? Math.floor(video?.currentTime ?? 0));
    setNoteOpen(true);
  };
  // Resolve only notes returned for this learner and lesson. A local draft takes precedence.
  const handledNoteLink = useRef(false);
  const openLinkedNote = useEffectEvent(() => {
    if (!state || handledNoteLink.current) return;
    handledNoteLink.current = true;
    if (noteOpen || unsaved || busy) return;
    const note = state.notes.find(entry => window.location.hash === `#edit-note-${encodeURIComponent(entry.id)}`);
    if (note) openNote(note);
  });
  useEffect(() => { if (state) openLinkedNote(); }, [state]);
  const saveNote = async () => {
    if (busy || !draft.trim()) return;
    setBusy(true);
    setNoteError('');
    try {
      const submitted = drafts.get(lessonId);
      await platformLearningRequest(`/me/notes/${encodeURIComponent(lessonId)}`, {
        ...(editing && { noteId: editing.id }), contentMarkdown: draft, positionSeconds: draftPosition,
      }, 'PUT');
      if (drafts.get(lessonId) === submitted) drafts.delete(lessonId);
      setNoteOpen(false);
      setEditing(null);
      setDraft('');
      // A failed read after a successful write must not invite a duplicate submission.
      await refresh().catch(() => setSaveError(t('笔记已保存，重新打开本节可查看。', 'Note saved. Reopen the lesson to see it.')));
    } catch {
      setNoteError(t('笔记未能保存，内容已保留，请重试。', 'Could not save the note. Your text is still here. Try again.'));
    } finally { setBusy(false); }
  };
  const completeReading = async () => {
    setBusy(true);
    setSaveError('');
    try {
      await platformLearningRequest(`/me/progress/${encodeURIComponent(lessonId)}`, {
        positionSeconds: 0, progressBps: 10000, status: 'completed',
      }, 'PUT');
      await refresh();
    } catch {
      setSaveError(t('未能保存学习进度，请重试。', 'Could not save your progress. Try again.'));
    } finally { setBusy(false); }
  };
  const denied = locked ? 403 : permissionStatus;
  const data = lesson?.data ?? {};
  const timerTasks = platformLessonTasks(data);
  const hasMedia = !denied && data.mediaId !== null;
  const videoChapters = hasMedia ? normalizePlatformLessonVideoChapters(data.videoChapters) : null;
  const onPrevious = previous && onSelectLesson ? () => onSelectLesson(previous.id, previous.hasVideo !== false) : undefined;
  const onNext = next && onSelectLesson ? () => onSelectLesson(next.id, next.hasVideo !== false) : undefined;
  useEffect(() => {
    if (hasMedia || denied) return;
    const switchLesson = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!event.shiftKey || event.altKey || event.metaKey || event.ctrlKey || event.isComposing || event.defaultPrevented) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.closest('input, textarea, select, [contenteditable]')
        || (target !== document.body && target !== document.documentElement && !classroom.current?.contains(target)))) return;
      const action = key === 'n' ? onNext : key === 'p' ? onPrevious : undefined;
      if (action) { event.preventDefault(); action(); }
    };
    document.addEventListener('keydown', switchLesson);
    return () => document.removeEventListener('keydown', switchLesson);
  }, [hasMedia, denied, onNext, onPrevious]);
  const waiting = !denied && (!lesson || (user && !state));
  const readBody=(body:unknown):string=>{if(typeof body==='string')return body; if(!body||typeof body!=='object')return ''; const fields=body as Record<string,unknown>; return ['markdown','text','content'].map(key=>fields[key]).find((value):value is string=>typeof value==='string'&&Boolean(value.trim()))??'';};
  const markdown=readBody(data[english?'bodyEn':'bodyZh'])||readBody(data[english?'bodyZh':'bodyEn']);
  const materials = useMemo(() => markdown ? <PlatformLessonMarkdown body={markdown} courseId={courseId} lessonId={lessonId}
    allowElement={(element, index, parent) => {
      if (index !== 0 || parent?.type !== 'root' || !/^h[1-6]$/.test(element.tagName)) return true;
      let heading = '';
      visit(element, 'text', node => { heading += node.value; });
      return lessonHeadingKey(heading) !== lessonHeadingKey(title);
    }} /> : null, [markdown, courseId, lessonId, title]);
  const noteAction = !denied && user && !noteOpen ? <button className="platform-text-button platform-note-start" type="button"
    aria-label={!unsaved && hasMedia ? t('在当前时间记一笔', 'Take a note at this moment') : undefined}
    disabled={busy} onClick={() => openNote()}>
    <NotebookPen size={16} aria-hidden />
    {unsaved ? t('继续写笔记', 'Resume note') : hasMedia ? t('记笔记', 'Take note') : t('添加笔记', 'Add a note')}
  </button> : null;
  const noteForm = user && !denied && noteOpen && <form className="platform-classroom-notepad"
    onSubmit={event => { event.preventDefault(); void saveNote(); }}>
    <label>
      <span className="platform-inline-facts">
        <span>{t('笔记', 'Note')}</span>
        {hasMedia && <span>{learningTime(draftPosition)}</span>}
      </span>
      <textarea autoFocus autoComplete="off" className="platform-field-control platform-classroom-note-input" required maxLength={20000} rows={4}
        disabled={busy} value={draft} onChange={event => {
          const body = event.target.value;
          setDraft(body);
          if (body !== (editing?.body ?? '')) {
            drafts.set(lessonId, { body, position: draftPosition, noteId: editing?.id });
          } else drafts.delete(lessonId);
        }} />
    </label>
    {noteError && <p role="alert">{noteError}</p>}
    <div className="platform-write-actions platform-form-actions">
      <button className="platform-button" type="button" disabled={busy} onClick={() => {
        drafts.delete(lessonId);
        setNoteOpen(false);
      }}>{t('取消', 'Cancel')}</button>
      <button className="platform-button platform-button-primary" type="submit" disabled={busy || !draft.trim()}>{t('保存', 'Save')}</button>
    </div>
  </form>;
  const readingDone = state?.progress?.status === 'completed';
  return <>
    <div className="platform-learning-stage">{waiting || error
      ? <div className="platform-classroom-player platform-classroom-placeholder"><PlatformState kind={error ? 'error' : 'loading'} message={error || undefined} onRetry={() => setRetry(value => value + 1)} /></div>
      : renderMedia({ lessonId, title, startTime: initialPosition, hasMedia, denied, noteAction: hasMedia && noteAction,
        lockedNext: index >= 0 && lessons[index + 1]?.locked, onVideoElement: setVideo, onPrevious, onNext })}
      {!waiting && !error && hasMedia && noteForm}
    </div>
    {!waiting && !error && <div className="platform-learning-materials" data-reading={!hasMedia && !denied || undefined}>
      {saveError ? <p role="status">{saveError}</p> : null}
      {!denied && lesson && timerTasks.length > 0 &&
        <ClassroomTimerTask key={lesson.id} courseId={courseId} lessonId={lesson.id} tasks={timerTasks} />}
      {!!videoChapters?.length && <section className="platform-lesson-video-chapters" aria-label={t('视频章节', 'Video chapters')}>
        <h3>{t('视频章节', 'Video chapters')}</h3>
        <ul>{videoChapters.map(chapter => <li key={chapter.startSeconds}>
          <button type="button" className="platform-text-button" disabled={!video} onClick={() => seek(chapter.startSeconds)}>
            <span>{learningTime(chapter.startSeconds)}</span>{platformDisplayText(t(chapter.titleZh || chapter.titleEn, chapter.titleEn || chapter.titleZh))}
          </button>
        </li>)}</ul>
      </section>}
      {materials && <div className="platform-prose">{materials}</div>}
      {!denied && !hasMedia && (onPrevious || onNext || user) && <div className="platform-reading-actions">
        {onPrevious && <button type="button" className="platform-text-button" onClick={onPrevious}>
          <ChevronLeft size={16} aria-hidden />{t('上一节', 'Previous lesson')}
        </button>}
        {user && <button className={readingDone ? 'platform-text-button' : 'platform-button platform-button-primary'}
          type="button" disabled={busy || readingDone} onClick={() => void completeReading()}>
          {readingDone && <Check size={16} aria-hidden />}
          {readingDone ? t('本节已完成', 'Lesson completed') : t('完成本节学习', 'Mark lesson complete')}
        </button>}
        {onNext && <button type="button" className={readingDone ? 'platform-button platform-button-primary platform-reading-next' : 'platform-text-button platform-reading-next'}
          onClick={onNext}>{t('下一节', 'Next lesson')}<ChevronRight size={16} aria-hidden /></button>}
      </div>}
      {denied ? null : !user ? <AppLink className="platform-action-link" prefetch={false}
        href={`/account${nextQuery(window.location.pathname + window.location.search)}`}>
        {t('登录后同步学习进度、记笔记和参加测验', 'Sign in to sync progress, take notes and attempt quizzes')}
      </AppLink> : <>
      {(!hasMedia || Boolean(state?.notes.length)) && <section className="platform-lesson-notes">
        <div className="platform-lesson-notes-heading">
          <h3>{t('课程笔记','Lesson notes')}</h3>
          {!hasMedia && noteAction}
        </div>
        {!hasMedia && noteForm}
        {state?.notes.map(note => <article key={note.id}>
          {hasMedia && <button type="button" className="platform-text-button" onClick={() => seek(note.positionSeconds ?? 0)}>{learningTime(note.positionSeconds ?? 0)}</button>}
          <PlatformNoteBody body={note.body} />
          <div className="platform-write-actions">
            <button type="button" className="platform-text-button" disabled={noteOpen || busy || !!unsaved} onClick={() => openNote(note)}>{t('编辑','Edit')}</button>
            <button type="button" className="platform-text-button" disabled={noteOpen || busy || !!unsaved} onClick={() => {
              if (window.confirm(t('删除这条笔记？','Delete this note?'))) void platformLearningRequest(`/me/notes/${note.id}`, {}, 'DELETE').then(refresh).catch(reason => setSaveError(String(reason)));
            }}>{t('删除','Delete')}</button>
          </div>
        </article>)}
      </section>}<ClassroomQuiz key={String(data.quizId??lessonId)} data={data} lessonId={lessonId} attempts={state?.attempts??[]} onSaved={refresh}/></>}
    </div>}
  </>;
}

function ClassroomQuiz({data,lessonId,attempts,onSaved}:{data:Record<string,unknown>;lessonId:string;attempts:LearningAttempt[];onSaved:()=>Promise<void>}){
  const t=useT();const english=t('zh','en')==='en';const questions=(Array.isArray(data.questions)?data.questions:[]) as Record<string,unknown>[];
  const [answers,setAnswers]=useState<Record<string,unknown>>({});const [result,setResult]=useState<LearningAttempt|null>(null);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [reviewedAttempt, setReviewedAttempt] = useState<LearningAttempt>();
  const shownResult = reviewedAttempt ?? result;
  const historyLabel = t('作答记录', 'Attempt history');
  const latest=attempts.find(item=>item.quizId===data.quizId);const exhausted=Number(data.maxAttempts)>0&&Number(latest?.attemptNumber??0)>=Number(data.maxAttempts);
  if(!data.quizId||!questions.length)return null;
  const complete=questions.every(question=>{const answer=answers[String(question.id)];return answer!==undefined&&answer!==''&&(!Array.isArray(answer)||answer.length>0);});
  const booleanLabel = (value: boolean) => value ? t('正确', 'True') : t('错误', 'False');
  const describe = (question: Record<string, unknown>, answer: unknown): string => {
    if (question.type === 'boolean' && typeof answer === 'boolean') return booleanLabel(answer);
    const choices = Array.isArray(question.choices) ? question.choices : [];
    const label = (value: unknown) => String(choices[Number(value)] ?? value ?? '');
    return Array.isArray(answer) ? answer.map(label).join(t('、', ', ')) : label(answer);
  };
  return <section className="platform-learning-panel" data-site-surface="panel">
    <div className="platform-quiz-heading">
      <h3>{t('课后测验','Lesson quiz')}</h3>
      {attempts.length > 0 && <button type="button" className="platform-text-button" aria-haspopup="dialog"
        disabled={busy} onClick={() => setHistoryOpen(true)}>
        {historyLabel}<ChevronRight size={16} aria-hidden />
      </button>}
    </div>
    {latest && !reviewedAttempt && <p><span className="platform-inline-facts">
      <span>{t('上次成绩', 'Last score')} {latest.scoreBps / 100}%</span>
      <span>{t(`第 ${latest.attemptNumber} 次`, `Attempt ${latest.attemptNumber}`)}</span>
    </span></p>}
    {shownResult && <p role="status"><span className="platform-inline-facts">
      {reviewedAttempt && <span>{t(`第 ${reviewedAttempt.attemptNumber} 次`, `Attempt ${reviewedAttempt.attemptNumber}`)}</span>}
      <strong>{shownResult.scoreBps / 100}%</strong>
      <span>{shownResult.passed ? t('通过', 'Passed') : t('未通过', 'Not passed')}</span>
      {shownResult.awardedPoints ? <span>+5</span> : null}
    </span></p>}
    <form onSubmit={event=>{event.preventDefault();setBusy(true);setError('');void platformLearningRequest<LearningAttempt>(`/learning/lessons/${lessonId}/quiz`,{quizId:data.quizId,answers}).then(async next=>{setResult(next);await onSaved();}).catch(reason=>setError(String(reason))).finally(()=>setBusy(false));}}>
      {questions.map((question, index) => {
        const id = String(question.id);
        const choices = Array.isArray(question.choices) ? question.choices : [];
        const multiple = question.type === 'multiple_choice';
        const options = question.type === 'boolean'
          ? [true, false].map(value => ({ value, label: booleanLabel(value) }))
          : multiple || question.type === 'single_choice'
            ? choices.map((choice, value) => ({ value, label: String(choice) })) : null;
        const feedback = shownResult?.feedback?.find(row => row.questionId === id);
        const answer = reviewedAttempt ? feedback?.selected : answers[id];
        const prompt = String(question[english ? 'promptEn' : 'promptZh'] || question.promptZh || question.promptEn || '');
        const setAnswer = (answer: unknown) => setAnswers(previous => ({ ...previous, [id]: answer }));
        return <fieldset key={id} disabled={busy || !!shownResult || exhausted}>
          <legend>{index + 1}. {prompt}</legend>
          {options ? <div className="platform-answer-options">
            {options.map(({ value, label }) => {
              const selected = multiple ? Array.isArray(answer) && answer.includes(value) : answer === value;
              return <label className="platform-answer-option" key={String(value)}>
                <input className="platform-answer-control" type={multiple ? 'checkbox' : 'radio'} name={`answer-${id}`} value={String(value)}
                  checked={selected} required={!multiple} onChange={event => {
                    if (!multiple) { setAnswer(value); return; }
                    const previous = Array.isArray(answer) ? answer : [];
                    setAnswer(event.currentTarget.checked ? [...previous, value] : previous.filter(item => item !== value));
                  }} />
                <span>{label}</span>
              </label>;
            })}
            {!multiple && !shownResult && !exhausted && <button type="button" className="platform-text-button"
              disabled={answer === undefined || answer === ''} onClick={() => setAnswer('')}>
              {t('清除选择', 'Clear selection')}
            </button>}
          </div> : <input autoComplete="off" className="platform-field-control" aria-label={prompt} required
              value={String(answer ?? '')} onChange={event => setAnswer(event.currentTarget.value)} />}
          {feedback && <>
            <p>{feedback.correct ? t('答对了', 'Correct') : t('答错了，正确答案：', 'Incorrect. Correct answer: ') + describe(question, feedback.expected)}</p>
            {feedback.explanation && <p>{feedback.explanation}</p>}
          </>}
        </fieldset>;
      })}
      {error && !reviewedAttempt && <p role="alert">{error}</p>}
      <div className="platform-write-actions platform-form-actions">
        {reviewedAttempt ? <button type="button" className="platform-button" onClick={() => setReviewedAttempt(undefined)}>
          {t('返回测验', 'Back to quiz')}
        </button> : result ? <button type="button" className="platform-button" disabled={exhausted} onClick={() => { setResult(null); setAnswers({}); }}>
          {t('重新作答','Try again')}
        </button> : <button type="submit" className="platform-button platform-button-primary" disabled={busy || !complete || exhausted}>
          {busy ? t('提交中…','Submitting…') : exhausted ? t('已用完作答次数','No attempts remaining') : t('提交答案','Submit answers')}
        </button>}
      </div>
    </form>
    {historyOpen && <SettingsDialog heading label={historyLabel} panelClassName="platform-history-dialog" onClose={() => setHistoryOpen(false)}>
      {close => <ol className="platform-quiz-history">
        {attempts.map(attempt => <li key={attempt.id}>
          <button type="button" className="platform-text-button" onClick={() => { setReviewedAttempt(attempt); close(); }}>
            <span className="platform-inline-facts">
              <span>{t(`第 ${attempt.attemptNumber} 次`, `Attempt ${attempt.attemptNumber}`)}</span>
              <strong>{attempt.scoreBps / 100}%</strong>
              <span>{attempt.passed ? t('通过', 'Passed') : t('未通过', 'Not passed')}</span>
            </span>
            <span>{t('查看结果', 'View result')}</span>
          </button>
        </li>)}
      </ol>}
    </SettingsDialog>}
  </section>;
}
