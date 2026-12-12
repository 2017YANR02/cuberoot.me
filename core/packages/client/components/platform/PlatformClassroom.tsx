'use client';

import { BookOpen, LockKeyhole, Play } from '@app-foundation/icons/lucide';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import { normalizePlatformLessonVideoChapters } from '@cuberoot/shared/platform';
import '@app-foundation/navigation-ui/resize-divider.css';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { visit } from 'unist-util-visit';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { getOwnerKey, useAuthUser } from '@/lib/auth-store';
import { renderArticleMarkdown } from '@/lib/article-markdown';
import { PlatformLessonMarkdown } from './PlatformLessonMarkdown';
import { loadPlatformResource, PlatformPermissionError } from '@/lib/platform-gateway';
import { displayPlatformLessonTitle } from '@/lib/platform-course-catalog';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import { platformLearningRequest, learningTime, readGuestLessonProgress, saveGuestLessonProgress, type LearningLesson, type LearningNote, type LearningAttempt, type LessonLearningState } from '@/lib/platform-learning';
import type { PlatformEntity } from '@/lib/platform-types';
import { PlatformState } from './PlatformState';
import { PlatformLessonThumbnail } from './PlatformLessonThumbnail';
import './platform-learning.css';

interface MediaProps { lessonId: string; title: string; startTime: number; hasMedia: boolean; denied?: 401 | 403; lockedNext?: boolean; onVideoElement: (video: HTMLVideoElement | null) => void; onNext?: () => void; onPrevious?: () => void }
interface Props { courseId: string; courseCover?: string; lessonId: string; title: string; lessons?: LearningLesson[]; locked?: boolean; startTime?: number; onSelectLesson?: (id: string, play?: boolean) => void; renderMedia: (props: MediaProps) => ReactNode }

interface DirectorySnapshot {
  lessons?: LearningLesson[];
  completedLessonIds?: readonly string[];
}

const EMPTY_LESSONS: LearningLesson[] = [];

/** The directory remains mounted while the selected lesson gets its own playback session. */
export function PlatformClassroom(props: Props) {
  const { courseId, courseCover, lessonId, lessons: initialLessons = EMPTY_LESSONS, onSelectLesson } = props;
  const t = useT();
  const user = useAuthUser();
  const english = t('zh', 'en') === 'en';
  const classroom = useRef<HTMLDivElement>(null);
  const directory = useRef<HTMLElement>(null);
  const playlist = useRef<HTMLOListElement>(null);
  const directoryId = useId();
  const directoryHeadingId = useId();
  const directoryListId = useId();
  const [directoryOpen, setDirectoryOpen] = useState(true);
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
  const title = (item: LearningLesson) => displayPlatformLessonTitle(item[english ? 'titleEn' : 'titleZh'] || item.titleZh || item.titleEn || '');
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
  function selectFromDirectory(item: LearningLesson) {
    const play = item.hasVideo !== false;
    const currentPlayer = play && item.id === lessonId ? classroom.current?.querySelector<HTMLVideoElement>('.lesson-video-player video') : null;
    if (currentPlayer) {
      if (currentPlayer.paused) void currentPlayer.play().catch(() => {});
      return;
    }
    onSelectLesson?.(item.id, play);
  }
  useEffect(() => {
    const list = playlist.current;
    const active = list?.querySelector('[aria-current="step"]');
    if (!directoryOpen || !list || !active || !list.clientHeight) return;
    const viewTop = list.getBoundingClientRect().top + list.clientTop;
    const item = active.getBoundingClientRect();
    if (item.top < viewTop || item.bottom > viewTop + list.clientHeight) {
      list.scrollTop += item.top - viewTop + (item.height - list.clientHeight) / 2;
    }
  }, [lessonId, index, directoryOpen]);
  return <div className="platform-learning-classroom" data-directory-open={directoryOpen} ref={classroom}>
    <ClassroomLessonSession key={lessonId} {...props} lessons={lessons} classroom={classroom}
      hasCourseDirectory={initialLessons.length > 0} updateDirectory={updateDirectory} />
    <ResizeDivider className="platform-learning-directory-divider" aria-controls={directoryId} direction={-1}
      label={t('调整课程目录宽度', 'Resize lesson directory')}
      getSize={() => directory.current?.offsetWidth ?? 0}
      onResize={(_, width) => {
        classroom.current?.style.setProperty('--platform-learning-directory-width', `${Math.round(width)}px`);
        return directory.current?.offsetWidth;
      }} />
    <nav className="platform-learning-directory" id={directoryId} aria-labelledby={directoryHeadingId} ref={directory}>
      <header className="platform-learning-directory-heading">
        <h2 id={directoryHeadingId}>{t('课程目录', 'Course lessons')}</h2>
        <MoreToggle animate={false} expanded={directoryOpen} aria-controls={directoryListId}
          aria-label={directoryOpen ? t('收起课程目录', 'Collapse course lessons') : t('展开课程目录', 'Expand course lessons')}
          onToggle={() => setDirectoryOpen(open => !open)} />
        {index >= 0 && <div className="platform-learning-directory-progress" aria-live="polite">
          <span>{t(`第 ${index + 1} / ${lessons.length} 节`, `Lesson ${index + 1} of ${lessons.length}`)}</span>
          <span>{t(`已完成 ${completed.size} / ${lessons.length} 节`, `${completed.size} of ${lessons.length} completed`)}</span>
        </div>}
      </header>
      <MoreTogglePanel id={directoryListId} className="platform-learning-directory-panel" expanded={directoryOpen} animate={false} keepMounted>
        <ol className="platform-learning-directory-scroll" ref={playlist} tabIndex={0} role="list" aria-label={t('课时列表', 'Lesson list')}>
          {lessons.map(item => {
            const current = item.id === lessonId ? 'step' : undefined;
            const Icon = item.locked ? LockKeyhole : item.hasVideo === false ? BookOpen : Play;
            const label = <>
              <span className="platform-learning-directory-title">{title(item)}</span>
              <span className="platform-learning-lesson-status">
                {completed.has(item.id) && <small>{t('已完成', 'Completed')}</small>}
                <Icon size={15} aria-hidden />
                {item.locked && <span className="sr-only">{t('需要解锁', 'Unlock required')}</span>}
              </span>
              <PlatformLessonThumbnail poster={item.posterUrl} cover={item.hasVideo === false ? undefined : courseCover}
                video={item.hasVideo !== false} duration={item.durationSeconds} sizes="96px" />
            </>;
            return <li key={item.id}>
              {item.locked ? <button className="platform-learning-directory-locked" type="button" disabled aria-current={current}>{label}</button>
                : onSelectLesson ? <button type="button" aria-current={current} onClick={() => selectFromDirectory(item)}>{label}</button>
                  : <AppLink href={platformCourseLessonHref(courseId, item.id)} prefetch={false} aria-current={current}>{label}</AppLink>}
            </li>;
          })}
        </ol>
      </MoreTogglePanel>
    </nav>
  </div>;
}

function ClassroomLessonSession({ courseId, lessonId, title, locked = false, startTime, lessons, onSelectLesson, renderMedia, classroom, hasCourseDirectory, updateDirectory }: Props & {
  lessons: LearningLesson[];
  classroom: RefObject<HTMLDivElement | null>;
  hasCourseDirectory: boolean;
  updateDirectory: (snapshot: DirectorySnapshot) => void;
}) {
  const t = useT(); const user = useAuthUser();
  const [lesson,setLesson] = useState<PlatformEntity | null>(null);
  const [state,setState] = useState<LessonLearningState | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<401 | 403>();
  const [error,setError] = useState(''); const [saveError,setSaveError] = useState('');
  const [video,setVideo] = useState<HTMLVideoElement | null>(null);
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
      if(abort.signal.aborted) return; setLesson(result.items[0]??null);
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
  }, [courseId, hasCourseDirectory, lessonId, locked, startTime, updateDirectory, user]);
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
        const completed = saveGuestLessonProgress(lessonId, positionSeconds, ended);
        if (ended && completed) updateDirectory({ completedLessonIds: [lessonId] });
        return;
      }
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
  },[video,user,lessonId,Boolean(state)]);
  const index = lessons.findIndex(item => item.id === lessonId);
  const previous = index > 0 ? lessons.slice(0, index).findLast(item => !item.locked) : undefined;
  const next = index >= 0 ? lessons.slice(index + 1).find(item => !item.locked) : undefined;
  const seek=(seconds:number)=>{if(video){video.currentTime=Math.min(seconds,Number.isFinite(video.duration)?video.duration:seconds);void video.play().catch(()=>{});}};
  const saveNote=async()=>{setBusy(true);try{await platformLearningRequest(`/me/notes/${encodeURIComponent(lessonId)}`,{...(editing?{noteId:editing.id}:{}),contentMarkdown:draft,positionSeconds:draftPosition},'PUT');setNoteOpen(false);setEditing(null);setDraft('');await refresh();}catch(reason){setSaveError(String(reason));}finally{setBusy(false);}};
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
  const materials = markdown ? <PlatformLessonMarkdown body={markdown} courseId={courseId} lessonId={lessonId}
    allowElement={(element, index, parent) => {
      if (index !== 0 || parent?.type !== 'root' || !/^h[1-6]$/.test(element.tagName)) return true;
      let heading = '';
      visit(element, 'text', node => { heading += node.value; });
      return displayPlatformLessonTitle(heading) !== displayPlatformLessonTitle(title);
    }} /> : null;
  return <>
    <div className="platform-learning-stage">{waiting || error
      ? <div className="platform-classroom-player platform-classroom-placeholder"><PlatformState kind={error ? 'error' : 'loading'} message={error || undefined} /></div>
      : renderMedia({ lessonId, title, startTime: initialPosition, hasMedia, denied,
        lockedNext: index >= 0 && lessons[index + 1]?.locked, onVideoElement: setVideo, onPrevious, onNext })}
    </div>
    {!waiting && !error && <div className="platform-learning-materials">
      {saveError ? <p role="status">{saveError}</p> : null}
      {!!videoChapters?.length && <section className="platform-lesson-video-chapters" aria-label={t('视频章节', 'Video chapters')}>
        <h3>{t('视频章节', 'Video chapters')}</h3>
        <ul>{videoChapters.map(chapter => <li key={chapter.startSeconds}>
          <button type="button" className="platform-text-button" disabled={!video} onClick={() => seek(chapter.startSeconds)}>
            <span>{learningTime(chapter.startSeconds)}</span>{t(chapter.titleZh || chapter.titleEn, chapter.titleEn || chapter.titleZh)}
          </button>
        </li>)}</ul>
      </section>}
      {materials && <div className="platform-prose">{materials}</div>}
      {!denied && !hasMedia && user ? <button className="platform-button platform-button-primary" type="button" disabled={busy || state?.progress?.status === 'completed'} onClick={() => void completeReading()}>
        {state?.progress?.status === 'completed' ? t('本节已完成', 'Lesson completed') : t('完成本节学习', 'Mark lesson complete')}
      </button> : null}
      {!denied && !hasMedia && (onPrevious || onNext) ? <div className="platform-write-actions">
        {onPrevious && <button type="button" className="platform-button" onClick={onPrevious}>{t('上一节', 'Previous lesson')}</button>}
        {onNext && <button type="button" className="platform-button" onClick={onNext}>{t('下一节', 'Next lesson')}</button>}
      </div> : null}
      {denied ? null : !user?<p>{t('登录后同步进度、笔记和测验。','Sign in to sync progress, notes and quizzes.')}</p>:<>
      <section className="platform-learning-panel" data-site-surface="panel"><h3>{t('课程笔记','Lesson notes')}</h3>
        <button className="platform-button" type="button" onClick={()=>{if (video && !video.paused) video.pause();setEditing(null);setDraft('');setDraftPosition(Math.floor(video?.currentTime??0));setNoteOpen(true);}}>{t('在当前时间记一笔','Take a note at this moment')}</button>
        {noteOpen?<form onSubmit={event=>{event.preventDefault();void saveNote();}}><label>{t('笔记','Note')} · {learningTime(draftPosition)}<textarea autoComplete="off" className="platform-field-control" required maxLength={20000} rows={4} value={draft} onChange={event=>setDraft(event.target.value)}/></label><div className="platform-write-actions platform-form-actions"><button className="platform-button" type="button" onClick={()=>setNoteOpen(false)}>{t('取消','Cancel')}</button><button className="platform-button platform-button-primary" type="submit" disabled={busy}>{t('保存','Save')}</button></div></form>:null}
        {!state?.notes.length?<p>{t('还没有笔记。','No notes yet.')}</p>:state.notes.map(note=><article key={note.id}><button type="button" className="platform-text-button" onClick={()=>seek(note.positionSeconds??0)}>{learningTime(note.positionSeconds??0)}</button><div className="platform-prose">{renderArticleMarkdown(note.body)}</div><div className="platform-write-actions"><button type="button" className="platform-text-button" onClick={()=>{setEditing(note);setDraft(note.body);setDraftPosition(note.positionSeconds??0);setNoteOpen(true);}}>{t('编辑','Edit')}</button><button type="button" className="platform-text-button" disabled={busy} onClick={()=>{if(window.confirm(t('删除这条笔记？','Delete this note?')))void platformLearningRequest(`/me/notes/${note.id}`,{},'DELETE').then(refresh).catch(reason=>setSaveError(String(reason)));}}>{t('删除','Delete')}</button></div></article>)}
      </section><ClassroomQuiz key={String(data.quizId??lessonId)} data={data} lessonId={lessonId} attempts={state?.attempts??[]} onSaved={refresh}/></>}
    </div>}
  </>;
}

function ClassroomQuiz({data,lessonId,attempts,onSaved}:{data:Record<string,unknown>;lessonId:string;attempts:LearningAttempt[];onSaved:()=>Promise<void>}){
  const t=useT();const english=t('zh','en')==='en';const questions=(Array.isArray(data.questions)?data.questions:[]) as Record<string,unknown>[];
  const [answers,setAnswers]=useState<Record<string,unknown>>({});const [result,setResult]=useState<LearningAttempt|null>(null);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const latest=attempts.find(item=>item.quizId===data.quizId);const exhausted=Number(data.maxAttempts)>0&&Number(latest?.attemptNumber??0)>=Number(data.maxAttempts);
  if(!data.quizId||!questions.length)return null;
  const complete=questions.every(question=>{const answer=answers[String(question.id)];return answer!==undefined&&answer!==''&&(!Array.isArray(answer)||answer.length>0);});
  const describe=(question:Record<string,unknown>,answer:unknown):string=>{const choices=Array.isArray(question.choices)?question.choices:[];return Array.isArray(answer)?answer.map(value=>String(choices[Number(value)]??value)).join(', '):String(choices[Number(answer)]??answer??'');};
  return <section className="platform-learning-panel" data-site-surface="panel"><h3>{t('课后测验','Lesson quiz')}</h3>
    {latest?<p>{t('上次成绩','Last score')} {latest.scoreBps/100}% · {t('第','Attempt')} {latest.attemptNumber} {t('次','')}</p>:null}
    {result?<p role="status">{result.scoreBps/100}% · {result.passed?t('通过','Passed'):t('未通过','Not passed')}{result.awardedPoints?' · +5':''}</p>:null}
    <form onSubmit={event=>{event.preventDefault();setBusy(true);setError('');void platformLearningRequest<LearningAttempt>(`/learning/lessons/${lessonId}/quiz`,{quizId:data.quizId,answers}).then(async next=>{setResult(next);await onSaved();}).catch(reason=>setError(String(reason))).finally(()=>setBusy(false));}}>
      {questions.map((question,index)=>{const id=String(question.id);const choices=Array.isArray(question.choices)?question.choices:[];const feedback=result?.feedback?.find(row=>row.questionId===id);return <fieldset key={id} disabled={busy||!!result||exhausted}><legend>{index+1}. {String(question[english?'promptEn':'promptZh']||question.promptZh||question.promptEn||'')}</legend>
      {question.type==='multiple_choice'?<div className="platform-write-actions">{choices.map((choice,i)=>{const selected=Array.isArray(answers[id])&&(answers[id] as number[]).includes(i);return <button key={i} className="platform-answer-option" type="button" aria-pressed={selected} onClick={()=>setAnswers(previous=>({...previous,[id]:selected?(previous[id] as number[]).filter(value=>value!==i):[...(Array.isArray(previous[id])?previous[id] as number[]:[]),i]}))}>{String(choice)}</button>;})}</div>:question.type==='single_choice'?<select className="platform-field-control" value={String(answers[id]??'')} onChange={event=>setAnswers(previous=>({...previous,[id]:Number(event.target.value)}))} required><option value="">{t('请选择','Choose an answer')}</option>{choices.map((choice,i)=><option key={i} value={i}>{String(choice)}</option>)}</select>:question.type==='boolean'?<select className="platform-field-control" value={String(answers[id]??'')} onChange={event=>setAnswers(previous=>({...previous,[id]:event.target.value==='true'}))} required><option value="">{t('请选择','Choose an answer')}</option><option value="true">{t('正确','True')}</option><option value="false">{t('错误','False')}</option></select>:<input autoComplete="off" className="platform-field-control" required value={String(answers[id]??'')} onChange={event=>setAnswers(previous=>({...previous,[id]:event.target.value}))}/>}
      {feedback?<p>{feedback.correct?t('答对了','Correct'):t('答错了，正确答案：','Incorrect. Correct answer: ')+describe(question,feedback.expected)}{feedback.explanation?` · ${feedback.explanation}`:''}</p>:null}</fieldset>;})}
      {error?<p role="alert">{error}</p>:null}<div className="platform-write-actions platform-form-actions">{result?<button type="button" className="platform-button" disabled={exhausted} onClick={()=>{setResult(null);setAnswers({});}}>{t('重新作答','Try again')}</button>:<button className="platform-button platform-button-primary" disabled={busy||!complete||exhausted}>{busy?t('提交中…','Submitting…'):exhausted?t('已用完作答次数','No attempts remaining'):t('提交答案','Submit answers')}</button>}</div>
    </form>{attempts.length?<details><MoreToggle as="summary">{t('作答记录','Attempt history')}</MoreToggle>{attempts.map(attempt=><p key={attempt.id}>{attempt.attemptNumber} · {attempt.scoreBps/100}% · {attempt.passed?t('通过','Passed'):t('未通过','Not passed')} <button type="button" className="platform-text-button" onClick={()=>setResult(attempt)}>{t('查看结果','View result')}</button></p>)}</details>:null}
  </section>;
}
