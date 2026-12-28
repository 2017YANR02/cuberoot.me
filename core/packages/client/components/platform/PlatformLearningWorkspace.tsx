'use client';
import { localZone } from '@cuberoot/shared/tz';
import { platformDate } from '@/lib/platform-commerce-format';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { useCopy } from '@/hooks/useCopy';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { InstructorEarnings, InstructorOverview } from './PlatformInstructorStudio';
import { parseAsInteger, parseAsStringEnum, useQueryState } from 'nuqs';
import Paginator from '@/components/wca-stats/Paginator';
import AppLink from '@/components/AppLink';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import SettingsDialog from '@/components/SettingsDialog';
import { useT } from '@/hooks/useT';
import { getOwnerKey, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { apiUrl } from '@/lib/api-base';
import dynamic from 'next/dynamic';
import { platformLearningRequest, learningTime, type LearningNote } from '@/lib/platform-learning';
import { platformDisplayText, type PlatformEntity, type PlatformRouteDefinition } from '@/lib/platform-types';
import { PLATFORM_INSTRUCTOR_PAGE_SIZES, platformCourseLessonHref } from '@/lib/platform-routes';
import { courseCatalogDetails } from '@/lib/platform-course-catalog';
import { PlatformCourseArt, PlatformCourseCover } from './PlatformCourseCatalog';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { ArrowRight, Award, BookOpen, CalendarCheck, Check, ChevronRight, Clock3, LockKeyhole, Medal, NotebookPen, Ticket, Trash2 } from '@app-foundation/icons/lucide';
import { PlatformEmptyView, PlatformState } from './PlatformState';
import './platform-learning.css';

// The notebook renderer includes the Markdown parser and embed handlers.
// Keep the library and dashboards independent of it, including their loading states.
const PlatformNoteBody = dynamic(() => import('./PlatformNoteBody'), { loading: () => null });
const VisualCube = dynamic(() => import('@/components/VisualCube').then(module => module.VisualCube), { loading: () => null });

type Row = Record<string, unknown>;
const rows=(value:unknown):Row[]=>Array.isArray(value)?value.filter((item):item is Row=>!!item&&typeof item==='object'):[];
const text=(value:unknown)=>typeof value==='string'?value:'';
const localized=(row:Row,key:string,english:boolean)=>text(row[`${key}${english?'En':'Zh'}`])||text(row[`${key}Zh`])||text(row[`${key}En`])||text(row[key]);
export { isPlatformLearningWorkspace } from '@/lib/platform-routes';

export function PlatformLearningWorkspace({definition}:{definition:PlatformRouteDefinition;params?:Record<string,string>;entity?:PlatformEntity;entities?:PlatformEntity[]}){
  const t = useT();
  const english = t('zh', 'en') === 'en';
  const owner = useOwnerKey();
  const [loaded, setLoaded] = useState<{ owner: string; requestPath: string; data: Row } | null>(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const id=definition.id;
  const pageSizeOptions=id.startsWith('instructor')?PLATFORM_INSTRUCTOR_PAGE_SIZES:[12,30,60];
  const defaultSize=pageSizeOptions[0];
  const [page,setPage]=useQueryState('page',parseAsInteger.withDefault(1));
  const [requestedSize,setSize]=useQueryState('pageSize',parseAsInteger.withDefault(defaultSize));
  const size=pageSizeOptions.includes(requestedSize)?requestedSize:defaultSize;
  const [metric,setMetric]=useQueryState('metric',parseAsStringEnum(['points','learning'] as const).withDefault('points'));
  const [period,setPeriod]=useQueryState('period',parseAsStringEnum(['week','month','all'] as const).withDefault('all'));
  const pageQuery=`?page=${Math.max(1,page)}&pageSize=${size}`;
  const accountCourses=['account-courses','progress','account-progress'].includes(id);
  const requestPath = accountCourses ? `/me/courses${pageQuery}&v=5`
    : id === 'leaderboard' ? `/leaderboard${pageQuery}&metric=${metric}&period=${period}&v=3`
    : id === 'account-notes' ? `/me/notes${pageQuery}`
    : id === 'account-badges' ? '/me/badges'
    : id === 'instructor-students' ? `/instructor/students${pageQuery}&v=2`
    : `/instructor/dashboard?view=${id === 'instructor' ? 'overview' : 'earnings'}&v=2`;
  const data = loaded && loaded.owner === owner && loaded.requestPath === requestPath ? loaded.data : null;
  const reload=()=>setRevision(value=>value+1);
  useEffect(()=>{const abort=new AbortController();setLoaded(null);setError('');void(async()=>{
    let result:Row;
    if(accountCourses){
      result = await platformLearningRequest<Row>(requestPath, undefined, 'GET', abort.signal);
      // The library stays usable even if the optional certificate service is slow.
      if (!abort.signal.aborted && rows(result.items).length) {
        setLoaded({ owner, requestPath, data: result });
        const certificates = await platformLearningRequest<Row>('/me/certificates', undefined, 'GET',
          AbortSignal.any([abort.signal, AbortSignal.timeout(8000)])).catch(() => null);
        result = { ...result, certificates: certificates?.items ?? null };
      }
    }else result=await platformLearningRequest<Row>(requestPath,undefined,'GET',abort.signal);
    if(id==='instructor'||id==='instructor-earnings'){
      // Older API deployments lack the additional overview fields. Only fetch missing data.
      const [courses,payouts]=await Promise.allSettled([
        id==='instructor'&&!Array.isArray(result.recentCourses)?platformLearningRequest<Row>('/instructor/courses?page=1&pageSize=12',undefined,'GET',abort.signal):null,
        result.availableMinor==null?platformLearningRequest<Row>('/instructor/payouts',undefined,'GET',abort.signal):null,
      ]);
      if(courses.status==='fulfilled'&&Array.isArray(courses.value?.courses))result={...result,recentCourses:rows(courses.value.courses).filter(course=>course.status!=='archived').slice(0,4).map(course=>({...course,publishedLessons:Array.isArray(course.lessons)?rows(course.lessons).filter(lesson=>lesson.status==='published').length:undefined}))};
      if(payouts.status==='fulfilled'&&payouts.value?.availableMinor!=null)result={...result,availableMinor:payouts.value.availableMinor,availableCurrency:'CNY'};
    }
    if(!abort.signal.aborted)setLoaded({owner,requestPath,data:result});
  })().catch(reason=>{if(!abort.signal.aborted)setError(String(reason.message??reason));});return()=>abort.abort();},[id,revision,requestPath,accountCourses,owner]);
  const mutate=async(path:string,payload:Row,method='POST')=>{setBusy(true);setError('');try{const result=await platformLearningRequest<Row>(path,payload,method);reload();return result;}catch(reason){setError(String(reason));return null;}finally{setBusy(false);}};
  const items = rows(data?.items);
  const learningList = accountCourses || id === 'account-notes' || id === 'leaderboard';
  const beyondLastPage = learningList && data !== null && page > 1 && !items.length;
  // Empty pages have no row to carry the total, including after deleting the last note on a page.
  useEffect(() => { if (beyondLastPage) void setPage(1); }, [beyondLastPage, setPage]);
  const showPager = data && !beyondLastPage && (id === 'instructor-students' || page > 1 ||
    (learningList && size !== defaultSize) || Number(data.total) > size || (data.total == null && items.length === size));
  const pager = showPager && <Paginator page={Math.max(1, page)} totalPages={Math.max(1, Math.ceil(Number(data.total ?? items.length) / size))}
    size={size} pageSizeOptions={pageSizeOptions} isZh={!english} className="platform-pagination" onPageChange={value => void setPage(value)}
    onSizeChange={value => { void setSize(value); void setPage(1); }} />;
  const failure = error && <PlatformState kind="error" message={error} onRetry={reload} />;
  if (id === 'leaderboard') {
    const unit = metric === 'points' ? t('积分', 'Points') : t('已完成课时', 'Lessons completed');
    return <div className="platform-learning-workspace platform-rankings">
      <div className="platform-ranking-options">
        <LiquidGlassChips<'points' | 'learning'> value={metric} ariaLabel={t('榜单', 'Leaderboard')}
          items={[{ value: 'points', label: t('积分', 'Points') }, { value: 'learning', label: t('学习', 'Learning') }]}
          onChange={value => { void setMetric(value); void setPage(1); }} />
        <LiquidGlassChips<'week' | 'month' | 'all'> value={period} ariaLabel={t('时间', 'Period')}
          items={[{ value: 'week', label: t('近七天', '7 days') }, { value: 'month', label: t('近三十天', '30 days') }, { value: 'all', label: t('全部时间', 'All time') }]}
          onChange={value => { void setPeriod(value); void setPage(1); }} />
      </div>
      {!data || beyondLastPage ? failure || <ContentSkeleton variant="table" columns={3} rows={8} /> : items.length > 0 ? <table className="platform-ranking-table">
        <thead><tr><th scope="col">{t('名次', 'Rank')}</th><th scope="col">{t('学员', 'Learner')}</th><th scope="col">{unit}</th></tr></thead>
        <tbody>{items.map(item => <tr key={String(item.id)}>
          <td>{Number(item.rank)}</td><th scope="row">{text(item.title)}</th><td>{String(item.value ?? '')}</td>
        </tr>)}</tbody>
      </table> : <PlatformState kind="empty" icon={Medal} title={t('这段时间还没有排名', 'No rankings for this period')} />}
      <AppLink className="platform-text-button" href="/timer">{t('前往计时器', 'Open timer')}<ChevronRight size={15} aria-hidden /></AppLink>
      {pager}
    </div>;
  }
  if (accountCourses) {
    const records = id !== 'account-courses';
    // The API orders certificates newest first. Keep the first issued one per course.
    const certificates = new Map<unknown, Row>();
    for (const row of rows(data?.certificates)) {
      if (row.status === 'issued' && !certificates.has(row.courseId)) certificates.set(row.courseId, row);
    }
    const courses = items.map(course => {
      const total = Number(course.totalLessons) || 0;
      const complete = Number(course.completedLessons) || 0;
      const bps = Number(course.progressBps) || 0;
      const finished = total > 0 && complete === total;
      const unavailable = course.courseStatus === 'draft' || course.courseStatus === 'archived';
      const active = !unavailable && course.status === 'active' && course.hasCurrentGrant !== false;
      const partial = active && typeof course.availableLessons === 'number' && course.availableLessons < total;
      // Only the server-selected lesson is eligible. Old progress may outlive its grant.
      const lessonId = active && total > 0 && course.availableLessons !== 0 && text(course.continueLessonId);
      const status = unavailable ? t('课程暂不可用', 'Course unavailable')
        : course.status === 'expired' ? t('权益已到期', 'Access expired')
        : !active ? t('暂无有效权益', 'Access inactive')
        : !total ? t('暂无课时', 'No lessons yet')
        : partial ? t(`可学 ${course.availableLessons} 节`, `${course.availableLessons} available`) : null;
      const started = bps > 0 || complete > 0 || !!course.lastInProgressAt;
      const action = !lessonId ? t('查看课程', 'View course') : finished ? t('复习', 'Review')
        : started ? t('继续学习', 'Continue learning') : t('开始学习', 'Start learning');
      const percent = finished ? 100 : Math.min(99, Math.floor(bps / 100));
      const progressLabel = bps > 0 && !percent ? t('平均课时进度不足 1%', 'Average lesson progress under 1%')
        : t(`平均课时进度 ${percent}%`, `Average lesson progress ${percent}%`);
      return { course, total, complete, bps, started, finished, unavailable, active, partial, lessonId, status, action, progressLabel };
    });
    // Promote one resumable course on the first page, keeping all other rows in catalog order.
    const lead = !records && page <= 1 && courses.find(item => item.lessonId && !item.finished && item.started);
    const list = lead ? [lead, ...courses.filter(item => item !== lead)] : courses;
    const browse = <AppLink className="platform-text-button" href="/platform/courses" prefetch={false}>
      <BookOpen size={17} aria-hidden />{t('浏览课程', 'Browse courses')}
    </AppLink>;
    const redeem = <AppLink className="btn-secondary" href="/platform/account/invites" prefetch={false}>
      <Ticket size={17} aria-hidden />{t('兑换课程', 'Redeem a code')}
    </AppLink>;
    return <div className="platform-learning-workspace platform-personal-learning">
      {records && <LearningActivity key={owner} owner={owner} />}
      {!data || beyondLastPage ? failure || <ContentSkeleton variant="list" rows={3} /> : <>
        {error && <p role="alert">{error}</p>}
        {records ? <div className="platform-library-toolbar">
          <h2>{t('课程进度', 'Course progress')}</h2>
          <AppLink className="platform-text-button" href="/platform/account/courses" prefetch={false}>
            {t('我的课程', 'My courses')}<ArrowRight size={16} aria-hidden />
          </AppLink>
        </div> : items.length > 0 && <div className="platform-library-toolbar">
          {typeof data.total === 'number' && <span>{t(`共 ${data.total} 门课程`, data.total === 1 ? '1 course' : `${data.total} courses`)}</span>}
          <div>{browse}{redeem}</div>
        </div>}
        {!items.length ? records
          ? <p className="platform-library-hint">{t('加入课程后，可以在这里查看每门课的完成进度。', 'Join a course to track your progress here.')}</p>
          : <section className="platform-courses-empty">
            <div>
              <h2>{t('选一门课开始学习', 'Find your first course')}</h2>
              <p>{t('加入的课程会出现在这里，方便你下次接着学。', 'Come back here to pick up where you left off.')}</p>
              <div className="platform-library-actions">
                <AppLink className="btn-primary" href="/platform/courses" prefetch={false}>
                  {t('浏览课程', 'Browse courses')}<ArrowRight size={17} aria-hidden />
                </AppLink>
                {redeem}
              </div>
            </div>
            <div aria-hidden className="platform-library-diagram">
              <VisualCube local size={188} alt="" view="iso" setup="R U R' U' F2 U" />
            </div>
          </section> : <div className="platform-my-courses" data-progress={records || undefined}>
          {list.map(item => {
            const { course, total, complete, bps, finished, unavailable, active, partial, lessonId, status, action, progressLabel } = item;
            const courseId = String(course.id);
            const title = platformDisplayText(localized(course, 'title', english));
            const certificate = certificates.get(course.id);
            const href = `/platform/courses/${encodeURIComponent(courseId)}`;
            const Heading = records ? 'h3' : 'h2';
            const cover = !records && courseCatalogDetails({ id: courseId, title, data: course }, { inferPuzzle: true });
            const recent = item === lead ? Date.parse(text(course.lastInProgressAt)) : NaN;
            const overview = <>
              {cover && <PlatformCourseCover {...cover}
                artwork={item === lead && !cover.coverUrl && cover.puzzles.length === 1
                  ? <PlatformCourseArt eventId={cover.puzzles[0]} size={110} /> : undefined}
                eager={item === lead} sizes={item === lead ? '(max-width: 600px) 108px, 228px' : '(max-width: 600px) 108px, 148px'} />}
              <div className="platform-my-course-info">
                {Number.isFinite(recent) && <small className="platform-course-recent">
                  {t('上次学习', 'Last studied')} <time dateTime={toLocalIsoDate(new Date(recent))}>{toLocalIsoDate(new Date(recent))}</time>
                </small>}
                <Heading>{title}</Heading>
                <p>
                  {status && <span>{status}</span>}
                  {total > 0 && <span>{t(`已完成 ${complete} / ${total} 节`, `Lessons completed ${complete}/${total}`)}</span>}
                  {records && total > 0 && <span>{progressLabel}</span>}
                </p>
                {records && total > 0 && <progress max={10000} value={bps} aria-label={progressLabel} />}
              </div>
            </>;
            return <article key={courseId} className="platform-my-course" data-lead={item === lead || undefined}>
              {unavailable ? <div className="platform-my-course-overview">{overview}</div>
                : <AppLink className="platform-my-course-overview" href={href} prefetch={false}>{overview}</AppLink>}
              <div className="platform-my-course-actions">
                {!unavailable && <AppLink className={item === lead ? 'btn-primary platform-course-open' : 'platform-text-button platform-course-open'}
                  href={lessonId ? platformCourseLessonHref(courseId, lessonId) : href}
                  aria-label={`${action} ${title}`} prefetch={false}>{action}<ChevronRight size={15} aria-hidden /></AppLink>}
                {certificate?.verificationCode
                  ? <AppLink className="btn-secondary" href={`/platform/cert/${encodeURIComponent(String(certificate.verificationCode))}`} prefetch={false}>{t('查看结课证书', 'View certificate')}</AppLink>
                  : active && !partial && finished && Array.isArray(data.certificates) && !certificate &&
                    <button className="btn-secondary" disabled={busy} type="button" onClick={() => void mutate('/me/certificates', { courseId })}>
                      {t('领取结课证书', 'Claim certificate')}
                    </button>}
              </div>
            </article>;
          })}
        </div>}
        {data.certificates === null && <div className="platform-personal-retry" role="status">
          <span>{t('证书暂时无法加载。', 'Certificates unavailable.')}</span>
          <button type="button" className="platform-text-button" onClick={reload}>{t('重试', 'Retry')}</button>
        </div>}
        {pager}
      </>}
    </div>;
  }
  if (!data || beyondLastPage) return failure || (id.startsWith('instructor')
    ? <ContentSkeleton variant={id === 'instructor-students' ? 'list' : 'cards'} rows={id === 'instructor' ? 4 : 3}
        label={t('正在加载讲师数据…', 'Loading instructor data…')} />
    : <ContentSkeleton variant={id === 'account-badges' ? 'cards' : 'list'} rows={6} />);
  if (id === 'account-notes') {
    const groups = new Map<string, LearningNote[]>();
    for (const raw of items) {
      const note = raw as unknown as LearningNote;
      const key = note.courseId ?? '';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(note);
    }
    return <div className="platform-learning-workspace platform-notebook">
      {error && <p role="alert">{error}</p>}
      {[...groups].map(([courseId, notes]) => <section key={courseId}>
        <h2>{courseId ? <AppLink href={`/platform/courses/${encodeURIComponent(courseId)}`} prefetch={false}>
          {platformDisplayText(localized(notes[0] as unknown as Row, 'courseTitle', english)) || t('课程', 'Course')}
          <ChevronRight size={16} aria-hidden />
        </AppLink> : t('课堂笔记', 'Class notes')}</h2>
        {notes.map(note => {
          const href = note.lessonId && courseId ? platformCourseLessonHref(courseId, note.lessonId)
            + (note.positionSeconds == null ? '' : `?t=${note.positionSeconds}`) : null;
          const timed = note.positionSeconds != null;
          return <article key={note.id}>
            <div className="platform-note-meta">
              <h3>{platformDisplayText(note.title || t('课堂笔记', 'Class notes'))}</h3>
              {note.updatedAt && Number.isFinite(Date.parse(note.updatedAt)) &&
                <time dateTime={note.updatedAt}>{toLocalIsoDate(new Date(note.updatedAt))}</time>}
            </div>
            <PlatformNoteBody body={note.body} />
            <div className="platform-note-actions">
              {href && <AppLink className="platform-text-button platform-note-open" href={href} prefetch={false}>
                {timed ? <><Clock3 size={15} aria-hidden /><span>{learningTime(note.positionSeconds ?? 0)}</span><span>{t('回到视频', 'Open video')}</span></>
                  : <><NotebookPen size={15} aria-hidden />{t('回到课堂', 'Open lesson')}</>}
              </AppLink>}
              {href && <AppLink className="platform-text-button" href={`${href}#edit-note-${encodeURIComponent(note.id)}`} prefetch={false}>
                <NotebookPen size={15} aria-hidden />{t('在课堂编辑', 'Edit in class')}
              </AppLink>}
              <button type="button" className="platform-text-button platform-note-delete" disabled={busy} onClick={() => {
                if (window.confirm(t('删除这条笔记？', 'Delete this note?'))) void mutate(`/me/notes/${encodeURIComponent(note.id)}`, {}, 'DELETE');
              }}><Trash2 size={14} aria-hidden />{t('删除', 'Delete')}</button>
            </div>
          </article>;
        })}
      </section>)}
      {!items.length && <PlatformEmptyView id={id} />}
      {pager}
    </div>;
  }
  if (id === 'account-badges') {
    const unlocked = items.filter(item => item.awardedAt).length;
    const badges = items.map(item => {
      const threshold = Math.max(1, Number((item.rule as Row | undefined)?.threshold) || 1);
      const progress = Math.min(threshold, Math.max(0, Number(item.progress) || 0));
      return { item, threshold, progress, ratio: progress / threshold };
    });
    const closest = badges.filter(row => !row.item.awardedAt && row.progress > 0 && row.ratio < 1)
      .sort((a,b) => b.ratio - a.ratio)[0];
    return <div className="platform-learning-workspace platform-badges">
      <div className="platform-badges-overview">
        <h2>{t('已解锁', 'Unlocked')} <strong>{unlocked}</strong> / {items.length}</h2>
        <button className="btn-secondary" type="button" disabled={busy} onClick={() => void mutate('/me/badges/refresh', {})}>
          {busy ? t('检查中…', 'Checking…') : t('检查新成就', 'Check for new achievements')}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="platform-badge-grid">
        {badges.map(row => {
          const { item, threshold, progress } = row;
          const earned = Boolean(item.awardedAt);
          const Icon = earned ? Award : row === closest ? Medal : LockKeyhole;
          const title = platformDisplayText(localized(item, 'title', english));
          return <article key={String(item.id)} data-earned={earned} data-nearest={row === closest}>
            <Icon aria-hidden size={21} />
            <div>
              <h3>{title}</h3>
              <p>{localized(item, 'description', english)}</p>
              <small className="platform-inline-facts">
                <span>{earned ? t('已解锁', 'Unlocked') : row === closest ? t('最接近解锁', 'Closest to unlocking') : t('尚未解锁', 'Locked')}</span>
                <span>+{Number(item.pointReward)} {t('积分', 'pts')}</span>
              </small>
              {earned ? <time>{toLocalIsoDate(new Date(String(item.awardedAt)))}</time> :
                <div className="platform-badge-progress"><progress aria-label={title} value={progress} max={threshold} />
                  <span>{progress}/{threshold}</span></div>}
            </div>
          </article>;
        })}
      </div>
      {!items.length && <PlatformState kind="empty" icon={Award} title={t('暂无徽章', 'No badges yet')} />}
    </div>;
  }
  if(id==='instructor-students')return <InstructorLearners key={String(owner)} items={items} pager={pager} pageUnavailable={page > 1}/>;
  if(id==='instructor')return <InstructorOverview data={data}/>;
  return <InstructorEarnings key={String(owner)} data={data}/>;
}

type Checkin = { timezone: string; today: string; checkedToday: boolean; current: number; longest: number; balance: number };

// History and check-in are independent of course ownership. Loading the library
// never fetches them, and a failed request must not hide the other actions.
function useActivityData<T>(path: string) {
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<T | null>();
  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]);
    const url = path === '/me/checkins' ? path + '?timezone=' + encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone) : path;
    void platformLearningRequest<T>(url, undefined, 'GET', signal)
      .then(value => { if (!controller.signal.aborted) setData(value); })
      .catch(() => { if (!controller.signal.aborted) setData(null); });
    return () => controller.abort();
  }, [path, revision]);
  return { data, reload: () => { setData(undefined); setRevision(n => n + 1); } };
}

function LearningActivity({ owner }: { owner: string }) {
  const t = useT();
  const { data: checkin, reload } = useActivityData<Checkin>('/me/checkins');
  const history = useActivityData<{ items: Row[] }>('/me/progress?context=lesson');
  const [historyOpen, setHistoryOpen] = useState(false);
  const english = t('zh', 'en') === 'en';
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  async function submit() {
    if (!checkin || checkin.checkedToday || saving || !owner || owner !== getOwnerKey()) return;
    setFailed(false);
    setSaving(true);
    try {
      await platformLearningRequest('/me/checkins', { timezone: checkin.timezone, localDate: checkin.today });
      if (owner === getOwnerKey()) reload();
    } catch { setFailed(true); }
    finally { setSaving(false); }
  }

  const records = rows(history.data?.items).filter(item =>
    item.status === 'completed' || item.status === 'in_progress' || Number(item.positionSeconds) > 0 || Number(item.progressBps) > 0);
  const recordList = (entries: Row[]) => <ol className="platform-study-history">
    {entries.map(item => {
      const title = platformDisplayText(localized(item, 'title', english) || text(item.title)) || t('未命名课时', 'Untitled lesson');
      const parent = platformDisplayText(localized(item, 'courseTitle', english));
      const timestamp = text(item.updatedAt);
      const time = Number(item.positionSeconds);
      const course = text(item.courseId);
      const lesson = text(item.lessonId) || text(item.id);
      const complete = item.status === 'completed';
      const paused = !complete && Number.isInteger(time) && time > 0 && time <= 86400;
      const status = complete ? t('已完成', 'Completed')
        : paused ? t(`上次看到 ${learningTime(time)}`, `Paused at ${learningTime(time)}`) : t('学习中', 'In progress');
      const direct = course && lesson && item.canResume === true;
      const href = direct ? platformCourseLessonHref(course, lesson) + (paused ? `?t=${time}` : complete ? '?t=0' : '')
        : course && item.isPublic === true ? `/platform/courses/${encodeURIComponent(course)}` : null;
      const action = direct ? complete ? t('重新学习', 'Review lesson') : t('继续学习', 'Resume lesson') : t('查看课程', 'View course');
      const content = <>
        <span className="platform-history-copy">
          {parent && <small>{parent}</small>}
          <strong>{title}</strong>
          <small className="platform-history-metadata">
            {Number.isFinite(Date.parse(timestamp)) && <time dateTime={timestamp}>{toLocalIsoDate(new Date(timestamp))}</time>}
            <span>{status}</span>
          </small>
        </span>
        {href && <span className="platform-history-action">{action}<ArrowRight size={15} aria-hidden /></span>}
      </>;
      return <li key={lesson}>{href ? <AppLink href={href} prefetch={false}>{content}</AppLink> : content}</li>;
    })}
  </ol>;
  return <>
    <section className="platform-study-checkin">
      <div className="platform-checkin-summary">
        <h2><CalendarCheck size={19} aria-hidden />{t('学习打卡', 'Study check-in')}</h2>
        {checkin && <p>
          {checkin.current > 0 && <span>{t(`连续 ${checkin.current} 天`, `Streak ${checkin.current}d`)}</span>}
          {checkin.longest > 0 && <span>{t(`最长 ${checkin.longest} 天`, `Best ${checkin.longest}d`)}</span>}
          <span>{t(`${checkin.balance} 积分`, `${checkin.balance} pts`)}</span>
        </p>}
      </div>
      <div className="platform-library-actions">
        {checkin && <button className="btn-primary platform-study-checkin-action" type="button" disabled={saving || checkin.checkedToday}
          onClick={() => void submit()}>
          {checkin.checkedToday ? t('今日已签到', 'Checked in today') : saving ? t('签到中…', 'Checking in…') : t('今日签到 +5', 'Check in today +5')}
        </button>}
        <AppLink className="platform-text-button" href="/platform/account/badges" prefetch={false}>
          <Award size={17} aria-hidden />{t('我的徽章', 'My badges')}<ChevronRight size={15} aria-hidden />
        </AppLink>
      </div>
      {(checkin === null || failed) && <div className="platform-personal-retry" role="status">
        {failed ? t('未能签到，请重试。', 'Check-in failed. Try again.') : t('签到暂时无法加载。', 'Check-in unavailable.')}
        <button type="button" className="platform-text-button" onClick={failed ? () => void submit() : reload}>{t('重试', 'Retry')}</button>
      </div>}
    </section>
    {history.data === null && <div className="platform-personal-retry" role="status">
      {t('课时记录暂时无法加载。', 'Lesson history unavailable.')}
      <button className="platform-text-button" type="button" onClick={history.reload}>{t('重试', 'Retry')}</button>
    </div>}
    {records.length > 0 && <section className="platform-history-section">
      <div className="platform-library-toolbar">
        <h2>{t('最近学习', 'Recent lessons')}</h2>
        {records.length > 5 && <button type="button" className="platform-text-button" aria-haspopup="dialog" onClick={() => setHistoryOpen(true)}>
          {t('全部记录', 'All lessons')}<ChevronRight size={16} aria-hidden />
        </button>}
      </div>
      {recordList(records.slice(0, 5))}
      {historyOpen && <SettingsDialog heading label={t('课时记录', 'Lesson history')}
        panelClassName="platform-history-dialog" onClose={() => setHistoryOpen(false)}>
        {recordList(records)}
      </SettingsDialog>}
    </section>}
  </>;
}

function InstructorLearners({items,pager,pageUnavailable}:{items:Row[];pager:ReactNode;pageUnavailable:boolean}){
  const t=useT();const english=t('zh','en')==='en';
  const pending=useRef<string|null>(null);
  const requests=useRef(new Map<string,string>());
  const [busy,setBusy]=useState<string|null>(null);
  const [issued,setIssued]=useState<Record<string,string>>({});
  const [failure,setFailure]=useState<{id:string;message:string}|null>(null);
  const issue=async(student:Row,name:string)=>{
    if(pending.current)return;
    const id=String(student.id);const key=requests.current.get(id)??crypto.randomUUID();requests.current.set(id,key);
    pending.current=id;setBusy(id);setFailure(null);
    try{
      const result=await platformLearningRequest<Row>('/instructor/certificates',{courseId:student.courseId,userId:Number(student.userId),recipientName:name},'POST',undefined,key);
      setIssued(previous=>({...previous,[id]:text(result.verificationCode)}));requests.current.delete(id);
    }catch{setFailure({id,message:t('签发结果未确认，请重试。','Issuance is unconfirmed. Retry the request.')});}
    finally{pending.current=null;setBusy(null);}
  };
  return <div className="platform-learning-workspace"><section className="platform-instructor-section"><h2>{t('有效学员','Active learners')}</h2>{items.length?<div className="platform-instructor-learner-list">{items.map(student=>{
    const id=String(student.id);const name=text(student.title);const named=Boolean(name&&name!==String(student.userId));
    const completed=Math.max(0,Number(student.completedLessons)||0);const total=Math.max(0,Number(student.totalLessons)||0);
    const certificate=student.hasCertificate===true||Object.hasOwn(issued,id);
    return <article className="platform-instructor-learner-row" key={id}>
      <div className="platform-instructor-learner-identity"><h3>{named?name:t('未设置姓名','Unnamed learner')}</h3><p>{platformDisplayText(localized(student,'courseTitle',english))}</p></div>
      <div className="platform-instructor-learner-progress"><span>{t('完成课时','Completed lessons')} {completed}/{total}</span>{total>0&&<progress value={Math.min(completed,total)} max={total} aria-label={t('课程进度','Course progress')}/>}<small>{[text(student.validFrom), text(student.validUntil)].filter(date => Number.isFinite(Date.parse(date))).map(date => toLocalIsoDate(new Date(date))).join(' – ')}{!student.validUntil && t(' 长期有效', ' No expiry')}</small></div>
      <div className="platform-instructor-learner-actions">{certificate?<><span role="status">{t('已签发证书','Certificate issued')}</span>{issued[id]&&<AppLink className="platform-button" href={`/platform/cert/${encodeURIComponent(issued[id])}`} prefetch={false}>{t('查看证书','View certificate')}</AppLink>}</>:<button type="button" className="platform-button" disabled={Boolean(busy)||student.status!=='active'||!named} onClick={()=>void issue(student,name)}>{busy===id?t('签发中…','Issuing…'):failure?.id===id?t('重试签发','Retry issuance'):t('签发证书','Issue certificate')}</button>}{!named && !certificate && <small>{t('设置姓名后可签发', 'A learner name is required')}</small>}{failure?.id===id&&<p role="alert">{failure.message}</p>}</div>
    </article>;
  })}</div>:<PlatformState kind="empty" title={t('暂无有效学员','No active learners yet')}/>}</section>{(items.length > 0 || pageUnavailable) && pager}</div>;
}

export function PlatformLearningPath({ entity }: { entity: PlatformEntity }) {
  const t = useT();
  const user = useAuthUser();
  const english = t('zh', 'en') === 'en';
  const items = rows(entity.data?.items);
  const needsCourses = items.some(item => !item.lessonId);
  const needsLessons = items.some(item => item.lessonId);
  const [progress, setProgress] = useState<{
    owner: typeof user;
    courses?: Map<unknown, Row>;
    completed?: Set<unknown>;
    error?: string;
  }>();
  useEffect(() => {
    setProgress(undefined);
    if (!user || (!needsCourses && !needsLessons)) return;
    const controller = new AbortController();
    const { signal } = controller;
    void Promise.all([
      needsCourses ? platformLearningRequest<Row>('/me/courses?v=3', undefined, 'GET', signal) : null,
      needsLessons ? platformLearningRequest<Row>('/me/progress', undefined, 'GET', signal) : null,
    ]).then(([catalog, history]) => {
      if (signal.aborted) return;
      const courses = new Map<unknown, Row>();
      for (const course of rows(catalog?.items)) {
        if (!courses.has(course.id)) courses.set(course.id, course);
      }
      const completed = new Set(rows(history?.items).filter(row => row.status === 'completed').map(row => row.lessonId));
      setProgress({ owner: user, courses, completed });
    }).catch(reason => {
      if (!signal.aborted) setProgress({ owner: user, error: String(reason) });
    });
    return () => controller.abort();
  }, [user, needsCourses, needsLessons]);
  const snapshot = progress?.owner === user ? progress : undefined;
  const error = snapshot?.error;
  let total = 0;
  let complete = 0;
  const steps = items.map(item => {
    const course = item.lessonId ? null : snapshot?.courses?.get(item.courseId);
    const done = item.lessonId ? !!snapshot?.completed?.has(item.lessonId)
      : course && Number(course.totalLessons) > 0 && Number(course.completedLessons) >= Number(course.totalLessons);
    total += Number(item.totalLessons ?? (item.lessonId ? 1 : 0));
    complete += item.lessonId ? Number(done) : Number(course?.completedLessons ?? 0);
    const href = item.lessonId ? platformCourseLessonHref(String(item.lessonCourseId ?? item.courseId), String(item.lessonId))
      : `/platform/courses/${encodeURIComponent(String(item.courseId))}`;
    return { course, done, href, title: platformDisplayText(localized(item, 'title', english)) };
  });
  const current = steps.findIndex(step => !step.done);
  return <section className="platform-learning-workspace platform-path-detail">
    {error && <p role="alert">{t('学习进度加载失败。', 'Could not load your progress. ')}{error}</p>}
    {user && !error && total > 0 && <div className="platform-path-total">
      <span>{t('整体进度', 'Overall progress')} {complete}/{total}</span>
      <progress value={complete} max={total} aria-label={t('整体进度', 'Overall progress')} />
    </div>}
    <ol className="platform-learning-path">{steps.map(({ course, done, href, title }, index) =>
      <li key={index} aria-current={index === current && !error ? 'step' : undefined}>
        <AppLink href={href} prefetch={false}>
          <span className="platform-path-step">{done ? <Check size={18} aria-label={t('已完成', 'Completed')} /> : index + 1}</span>
          <span>{title}{course && <small>{Number(course.completedLessons)}/{Number(course.totalLessons)}</small>}</span>
          <ChevronRight size={17} aria-hidden />
        </AppLink>
      </li>)}</ol>
    {!steps.length && <PlatformState kind="empty" title={t('暂无学习步骤', 'No lessons yet')} />}
  </section>;
}

export function PlatformCertificate({ entity, code }: { entity: PlatformEntity; code: string }) {
  const t = useT();
  const { copied, copy, feedback } = useCopy({ scope: code, persist: 'all' });
  const data = entity.data ?? {};
  const valid = data.status === 'issued';
  const image = apiUrl(`/v1/platform/certificates/${encodeURIComponent(code)}/image?v=4&timezone=${encodeURIComponent(localZone())}`);
  return <section className="platform-learning-workspace">
    <h2>{valid ? t('证书有效', 'Valid certificate') : t('证书已撤销', 'Certificate revoked')}</h2>
    <p className="platform-inline-facts"><span>{text(data.recipientName)}</span><span>{entity.title}</span></p>
    <time>{platformDate(data.issuedAt)}</time>
    {valid && <>
      <img className="platform-learning-certificate" src={image} alt={t('结课证书', 'Certificate of completion')} />
      <div className="platform-write-actions">
        <a className="platform-button" href={image} download>{t('下载证书', 'Download certificate')}</a>
        <button className="platform-button" type="button" onClick={() => copy(window.location.href)}>
          {copied ? t('已复制', 'Copied') : t('复制验证链接', 'Copy verification link')}
        </button>
      </div>
      {feedback?.copied === false && <p role="alert">{t('复制失败，请从地址栏复制链接。', 'Copy failed. Copy the link from the address bar.')}</p>}
    </>}
  </section>;
}
