'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import { useData, External, PersonLink, ResultTable, CompetitionList, Pagination } from './ContestViews';
import { formatContestScheduleTime } from './_helpers';
import MoreToggle from '@/components/MoreToggle';
import { Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { parseAsInteger, parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import Markdown from 'react-markdown';
import AppLink from '@/components/AppLink';
import BackHome from '@/components/BackHome';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { RegionPicker } from '@/components/RegionPicker';
import { Flag } from '@/components/Flag';
import { SearchInput } from '@/components/SearchInput';
import { tr } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { countryName } from '@/lib/country-name';
import { formatDateRangeIso } from '@/lib/wca-date';
import { contestsHref, type ContestCatalog, type ContestDetail, type ContestEvent,
  type ContestPerson, type ContestResult, type ContestSummary } from '@/lib/contests-api';
import { contestPickerGroups, CONTEST_GROUPS, CONTEST_TYPES, contestEventName } from './catalog';
import '@/components/sticky-table.css';
import './contests.css';

const VIEWS = ['home', 'competitions', 'contest', 'rankings', 'records', 'persons'] as const;
const REGION_CODES: Record<string, string> = { asia: 'XA', africa: 'XF', europe: 'XE', northAmerica: 'XN', southAmerica: 'XS', oceania: 'XO' };
const FORMATS: Record<string, string> = { a: 'Ao5', m: 'Mo3', '5': 'Bo5', '3': 'Bo3', '2': 'Bo2', '1': 'Bo1' };

type Activity = { id: number; activityCode: string; name?: string; startTime: string; endTime: string; childActivities?: Activity[] };
type Schedule = { venues?: { id: number; name: string; timezone: string; rooms: { id: number; name: string; activities: Activity[] }[] }[] };
function ScheduleView({ schedule, events, isZh }: { schedule: Schedule; events: ContestEvent[]; isZh: boolean }) {
  const t = useT();
  function activities(items: Activity[], zone: string): ReactNode {
    return <ul>{items.map(a => {
      const event = events.find(e => a.activityCode.startsWith(`${e.eventId}-r`));
      return <li key={a.id}><span className="contests-date">{formatContestScheduleTime(a.startTime, zone)} – {formatContestScheduleTime(a.endTime, zone)}</span>{' '}
        {event ? `${contestEventName(event, isZh)} ${a.activityCode.slice(event.eventId.length + 1)}` : a.name ?? a.activityCode}
        {a.childActivities?.length ? activities(a.childActivities, zone) : null}</li>;
    })}</ul>;
  }
  return <details className="contests-section"><MoreToggle as="summary">{t('赛程（举办地时间）', 'Schedule (venue local time)')}</MoreToggle>
    {schedule.venues?.map(v => <section key={v.id}><h3>{v.name}&ensp;{v.timezone}</h3>{v.rooms.map(room => <div key={room.id}>
      <h4>{room.name}</h4>{activities(room.activities, v.timezone)}
    </div>)}</section>)}
  </details>;
}

function ContestsPageInner() {
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const legacyPersonRedirect = search.get('view') === 'person' && search.get('id')
    ? (pathname?.match(/^\/(zh|en)(?=\/)/)?.[0] ?? '') + contestsHref(Object.fromEntries(search.entries()))
    : null;
  useEffect(() => {
    if (legacyPersonRedirect) router.replace(legacyPersonRedirect);
  }, [legacyPersonRedirect, router]);
  if (legacyPersonRedirect) return <ClientLoadStatus />;
  return <ContestDirectory />;
}

export default function ContestsPage() {
  return (
    <Suspense fallback={<ClientLoadStatus />}>
      <ContestsPageInner />
    </Suspense>
  );
}

function ContestDirectory() {
  const t = useT();
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const [params, setParams] = useQueryStates({
    view: parseAsStringEnum([...VIEWS]).withDefault('home'), event: parseAsString.withDefault(''),
    id: parseAsString.withDefault(''), region: parseAsString.withDefault(''), group: parseAsString.withDefault('main'),
    category: parseAsStringEnum(['competitions', 'meetups', 'online']).withDefault('competitions'),
    type: parseAsStringEnum(['single', 'average', 'all-avg-formats']).withDefault('single'), q: parseAsString.withDefault(''),
    offset: parseAsInteger.withDefault(0), history: parseAsStringEnum(['current', 'all']).withDefault('current'),
  }, { history: 'replace', scroll: false });
  const { view } = params;
  const catalog = useData<ContestCatalog>({ view: 'catalog' });
  const events = catalog.data?.events ?? [];
  const eventId = params.event || (view === 'rankings' ? 'fto' : '');
  const selectedEvent = events.find(e => e.eventId === eventId);
  const recordCategory = selectedEvent?.category.videoBased || (view === 'records' && events.some(e => e.category.categoryId === params.group && e.category.videoBased)) ? 'online' : params.category;
  const request = useMemo(() => {
    if (view === 'home') return { view: 'competitions' };
    const p: Record<string, string | number | undefined> = { view };
    if (['rankings', 'records', 'competitions', 'persons'].includes(view)) p.region = params.region;
    if (['rankings', 'records', 'competitions', 'contest', 'person'].includes(view)) p.event = eventId;
    if (['rankings', 'records'].includes(view)) p.category = recordCategory;
    if (view === 'rankings') p.type = params.type;
    if (view === 'records') { p.group = params.group; p.history = params.history; }
    if (view === 'contest') p.id = params.id;
    if (view === 'persons') p.q = params.q;
    if (view === 'persons') p.offset = Math.max(0, params.offset);
    return p;
  }, [view, params.region, params.type, params.group, params.history, params.id, params.q, params.offset, eventId, recordCategory]);
  const response = useData<ContestSummary[] | ContestResult[] | ContestPerson[] | ContestDetail>(catalog.data ? request : null);
  const detail = view === 'contest' ? response.data as ContestDetail | undefined : undefined;
  const update = (next: Partial<typeof params>) => void setParams({ offset: 0, ...next });
  const groups = Array.from(new Set(events.map(e => e.category.categoryId)));
  const pickerEvents = detail?.events ?? (view === 'records' ? events.filter(e => e.category.categoryId === params.group) : events);
  const pickerGroups = contestPickerGroups(pickerEvents, isZh);
  if (view !== 'rankings' && view !== 'contest') pickerGroups.unshift({ id: 'all', label: '', items: [{ id: '', label: t('全部项目', 'All events'), searchText: '' }] });
  const regionValue = Object.entries(REGION_CODES).find(([, value]) => value === params.region)?.[0] ?? (params.region.toLowerCase() || 'world');
  const nav = [
    ['home', t('概览', 'Overview')], ['competitions', t('比赛', 'Contests')], ['rankings', t('排名', 'Rankings')],
    ['records', t('纪录', 'Records')], ['persons', t('选手', 'Competitors')],
  ] as const;
  const active = view === 'contest' ? 'competitions' : view;
  const competitionRows = (view === 'competitions' || view === 'home') && Array.isArray(response.data)
    ? (response.data as ContestSummary[]).filter(c => `${c.shortName} ${c.city} ${c.competitionId}`.toLowerCase().includes(params.q.toLowerCase())) : [];
  const error = catalog.error ?? response.error;
  const loading = catalog.loading || response.loading;

  return <main className="contests-page">
    <header className="contests-header"><BackHome /><h1>{t('非官方比赛与纪录', 'Unofficial contests & records')}</h1>
      <p>{t('来自 Cubing Contests 的比赛、排名与纪录，每天同步。这里的成绩与 WCA 官方成绩分开展示。', 'Contests, rankings and records from Cubing Contests, synced daily and displayed separately from official WCA results.')}</p>
    </header>
    <nav className="contests-nav" aria-label={t('Contests 导航', 'Contests navigation')}>{nav.map(([key, label]) =>
      <AppLink key={key} href={contestsHref({ view: key })} prefetch={false} aria-current={active === key ? 'page' : undefined}>{label}</AppLink>)}
      <AppLink href="/contests/fun-stats">{t('趣味统计', 'Fun statistics')}</AppLink></nav>
    {view === 'home' && <section className="contests-intro" data-site-surface="panel">
      <h2>CubeRoot Contests</h2><p>{t('探索镜面、转面八面体、团队接力与极限盲拧等项目，也可查询非官方比赛中的 WCA 项目成绩。', 'Explore mirror blocks, FTO, team relays, extreme blindfolded events and WCA events held at unofficial contests.')}</p>
      <div className="contests-actions">
        <AppLink href={contestsHref({ view: 'rankings', event: 'fto', region: 'CN' })} prefetch={false}>{t('中国选手排名', 'Chinese competitor rankings')}</AppLink>
        <AppLink href={contestsHref({ view: 'competitions', region: 'CN' })} prefetch={false}>{t('中国比赛', 'Contests in China')}</AppLink>
        <AppLink href={contestsHref({ view: 'records', group: 'main' })} prefetch={false}>{t('非官方项目纪录', 'Unofficial event records')}</AppLink>
      </div>
    </section>}
    {view !== 'home' && <div className="contests-filters">
      {view === 'records' && <label>{t('项目分类', 'Event category')}<select className="contests-filter-select" value={params.group} onChange={e => update({ group: e.target.value, event: '' })}>
        {groups.map(group => <option key={group} value={group}>{CONTEST_GROUPS[group] ? tr(CONTEST_GROUPS[group]) : group}</option>)}</select></label>}
      {view !== 'persons' && <div className="contests-picker-field"><span>{t('项目', 'Event')}</span><PuzzlePicker groups={pickerGroups} selectedEvent={eventId || detail?.events[0]?.eventId}
        onSelect={event => update({ event })} isZh={isZh} /></div>}
      {view !== 'contest' && <div className="contests-picker-field"><span>{view === 'competitions' ? t('举办地区', 'Contest region') : t('选手地区', 'Competitor region')}</span>
        <RegionPicker isZh={isZh} value={regionValue} onChange={region => update({ region: REGION_CODES[region] ?? (region === 'world' ? '' : region.toUpperCase()) })}
          restrictTo={catalog.data?.regions.filter(r => r.type !== 'super-region').map(r => r.code)} allLabel={t('全球', 'Worldwide')} />
      </div>}
      {['rankings', 'records'].includes(view) && <label>{t('成绩来源', 'Result category')}<select className="contests-filter-select" value={recordCategory} disabled={recordCategory === 'online' && (selectedEvent?.category.videoBased || params.group === 'extreme-bld')} onChange={e => update({ category: e.target.value as typeof params.category })}>
        <option value="competitions">{t('比赛', 'Competitions')}</option><option value="meetups">{t('聚会', 'Meetups')}</option><option value="online">{t('线上', 'Online')}</option>
      </select></label>}
      {view === 'rankings' && <label>{t('成绩类型', 'Result type')}<select className="contests-filter-select" value={params.type} onChange={e => update({ type: e.target.value as typeof params.type })}>
        <option value="single">{t('单次', 'Single')}</option><option value="average">{t('平均（标准赛制）', 'Average (standard format)')}</option><option value="all-avg-formats">{t('平均（全部赛制）', 'Average (all formats)')}</option>
      </select></label>}
      {view === 'records' && <label>{t('纪录范围', 'Record view')}<select className="contests-filter-select" value={params.history} onChange={e => update({ history: e.target.value as typeof params.history })}>
        <option value="current">{t('当前纪录', 'Current records')}</option><option value="all">{t('纪录历史', 'Record history')}</option></select></label>}
      {['persons', 'competitions'].includes(view) && <SearchInput value={params.q} onChange={q => update({ q })} debounceMs={300} maxLength={100}
        ariaLabel={t('搜索', 'Search')} placeholder={view === 'persons' ? t('姓名或 WCA ID', 'Name or WCA ID') : t('比赛名称或城市', 'Contest name or city')} />}
    </div>}
    {selectedEvent && ['rankings', 'records'].includes(view) && <details className="contests-section"><MoreToggle as="summary">{contestEventName(selectedEvent, isZh)}&ensp;{t('项目说明与规则', 'Description & rules')}</MoreToggle>
      <p>{t('以下为来源网站的原文。', 'The following is the original source text.')}</p><Markdown>{selectedEvent.description || selectedEvent.rule || t('暂无项目说明。', 'No description available.')}</Markdown>
      {selectedEvent.description && selectedEvent.rule && <Markdown>{selectedEvent.rule}</Markdown>}
    </details>}
    {error ? <div role="alert" className="contests-empty"><p>{error === 404 ? t('未找到这项公开内容。', 'This public entry was not found.') : t('数据暂时无法加载，请重试。', 'Data could not be loaded. Please retry.')}</p>
      <button className="contests-action-button" type="button" onClick={() => { catalog.retry(); response.retry(); }}>{t('重试', 'Retry')}</button></div>
      : loading ? <ClientLoadStatus /> : null}
    {!loading && !error && response.data && <>
      {(view === 'home' || view === 'competitions') && <><h2>{t('比赛', 'Contests')} <small>{competitionRows.length}</small></h2>
        <CompetitionList rows={competitionRows.slice(view === 'home' ? 0 : Math.max(0, params.offset), view === 'home' ? 8 : Math.max(0, params.offset) + 50)} isZh={isZh} />
        {view === 'home' ? <AppLink href={contestsHref({ view: 'competitions' })} prefetch={false}>{t('查看全部比赛', 'View all contests')}</AppLink>
          : <Pagination offset={params.offset} size={50} more={params.offset + 50 < competitionRows.length} change={offset => update({ offset })} />}</>}
      {view === 'rankings' && <><p className="contests-note">{t('每名选手的最佳成绩，最多展示前 100 名；团队项目按原始成员顺序展示。', 'Best results per competitor, up to the top 100. Team members retain their source order.')}</p>
        <ResultTable rows={response.data as ContestResult[]} events={events} isZh={isZh} rankings /></>}
      {view === 'records' && (() => {
        const allRecords = response.data as ContestResult[];
        const paginateRecords = params.history === 'all';
        const recordPageSize = 100;
        const recordOffset = paginateRecords
          ? Math.min(Math.max(0, params.offset), Math.floor(Math.max(0, allRecords.length - 1) / recordPageSize) * recordPageSize)
          : 0;
        const visibleRecords = paginateRecords
          ? allRecords.slice(recordOffset, recordOffset + recordPageSize)
          : allRecords;
        return <>
          <ResultTable rows={visibleRecords} events={events} isZh={isZh} records />
          {paginateRecords && (
            <Pagination offset={recordOffset} size={recordPageSize} more={recordOffset + recordPageSize < allRecords.length} change={offset => update({ offset })} />
          )}
        </>;
      })()}
      {view === 'persons' && <><div className="contests-person-list">{(response.data as ContestPerson[]).slice(0, 50).map(p => <div key={p.id}>
        <PersonLink person={p} isZh={isZh} /> <small>{p.wcaId}</small></div>)}</div>
        {!(response.data as ContestPerson[]).length && <p className="contests-empty">{t('未找到选手。', 'No competitors found.')}</p>}
        <Pagination offset={params.offset} size={50} more={(response.data as ContestPerson[]).length > 50} change={offset => update({ offset })} /></>}
      {detail && <><h2><Flag iso2={detail.contest.regionCode} /> {detail.contest.name}</h2>
        <p className="contests-date">{formatDateRangeIso(detail.contest.startDate?.slice(0, 10) ?? '', detail.contest.endDate?.slice(0, 10))}&ensp;{countryName(detail.contest.regionCode, isZh)}&ensp;{detail.contest.city}</p>
        <p>{detail.contest.venue} {detail.contest.address}</p>
        <p>{CONTEST_TYPES[detail.contest.type] ? tr(CONTEST_TYPES[detail.contest.type]) : detail.contest.type}&ensp;{detail.contest.participants ?? 0} {t('人', 'competitors')}</p>
        {detail.contest.description && <details className="contests-section"><MoreToggle as="summary">{t('比赛说明（来源原文）', 'Contest description (source text)')}</MoreToggle><Markdown>{detail.contest.description}</Markdown></details>}
        {(detail.contest.schedule as Schedule | null)?.venues?.length ? <ScheduleView schedule={detail.contest.schedule as Schedule} events={detail.events} isZh={isZh} /> : null}
        <External href={`https://cubingcontests.com/competitions/${encodeURIComponent(detail.contest.competitionId)}`}>{t('来源比赛页', 'Source contest page')}</External>
        {detail.rounds.map(round => <section key={round.id} className="contests-section"><h3>{round.roundTypeId === 'f' ? t('决赛', 'Final') : `${t('轮次', 'Round')} ${round.roundNumber}`}&ensp;{FORMATS[round.format] ?? round.format}</h3>
          <ResultTable rows={detail.results.filter(r => r.roundId === round.id)} events={events} persons={detail.persons} isZh={isZh} positions />
        </section>)}
        {!detail.rounds.length && <p className="contests-empty">{t('尚无公开轮次或成绩。', 'No public rounds or results yet.')}</p>}
      </>}
    </>}
    <footer className="contests-footer"><span>{t('数据来源', 'Data source')}: <External href="https://cubingcontests.com/">Cubing Contests</External></span>
      <span>{t('数据服务', 'Data service')}: <External href="https://github.com/2017YANR02/RecordRanks">RecordRanks</External></span>
      <AppLink href="/wca/comp" prefetch={false}>{t('WCA 比赛中心', 'WCA competitions')}</AppLink>
      <External href="https://contests.cuberoot.me/default/mod">{t('赛事管理', 'Contest management')}</External>
      <AppLink href="/about" prefetch={false}>{t('关于与联系', 'About & contact')}</AppLink>
    </footer>
  </main>;
}
