'use client';

import { Suspense, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { parseAsInteger, parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { FunStatsLayout, type FunStatsGroup } from '@/components/FunStatsLayout';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import PageHeading from '@/components/PageHeading';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { useT } from '@/hooks/useT';
import type { ContestCatalog, ContestEvent, ContestPerson, ContestSummary } from '@/lib/contests-api';
import { ContestEventLink, ContestLink, Pagination, PersonLink, useData } from '../ContestViews';
import { contestEventIcon, contestEventName, contestPickerGroups } from '../catalog';
import '@cuberoot/timer-ui/compact-select.css';
import '@/components/sticky-table.css';
import '../../wca/fun-stats/fun_stats.css';
import '../contests.css';

interface StatRow {
  eventIds?: string[]; rank: number; count: number; eventId: string | null; contest?: ContestSummary; persons?: ContestPerson[]; contests: ContestSummary[];
}

function iconFirstEventIds(ids: readonly string[]) {
  const withIcon: string[] = [];
  const withoutIcon: string[] = [];
  for (const id of ids) {
    const group = contestEventIcon(id) ? withIcon : withoutIcon;
    group.push(id);
  }
  return withIcon.concat(withoutIcon);
}

function EventCountRow({ row, identity, eventMap, isZh }: {
  row: StatRow; identity: ReactNode; eventMap: Map<string, ContestEvent>; isZh: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  return <>
    <tr><td>{row.rank}</td><td>{identity}</td><td>{row.eventIds?.length
      ? <MoreToggle expanded={expanded} onToggle={() => setExpanded(!expanded)}>{row.count}</MoreToggle>
      : row.count}</td></tr>
    <tr aria-hidden={!expanded}><td colSpan={3} className="cc-leaderboard-detail">
      <MoreTogglePanel expanded={expanded}>
        <EventList ids={row.eventIds ?? []} eventMap={eventMap} isZh={isZh} />
      </MoreTogglePanel>
    </td></tr>
  </>;
}

function EventList({ ids, eventMap, isZh }: { ids: string[]; eventMap: Map<string, ContestEvent>; isZh: boolean }) {
  return <ul className="cc-leaderboard-events">{iconFirstEventIds(ids).map(id => {
    const event = eventMap.get(id);
    return <li key={id}><ContestEventLink id={id} name={event ? contestEventName(event, isZh) : id} showName /></li>;
  })}</ul>;
}

function Leaderboards() {
  const t = useT();
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const [params, set] = useQueryStates({
    stat: parseAsStringEnum(['most-events', 'most-partnerships', 'most-competitors-by-event', 'most-events-by-contest']).withDefault('most-events'),
    source: parseAsStringEnum(['all', 'competitions', 'meetups']).withDefault('all'),
    event: parseAsString.withDefault(''), offset: parseAsInteger.withDefault(0),
  }, { history: 'replace', scroll: false });
  const pairs = params.stat === 'most-partnerships';
  const byEvent = params.stat === 'most-competitors-by-event';
  const byContest = params.stat === 'most-events-by-contest';
  const offset = Math.max(0, Math.min(100000, params.offset));
  const catalog = useData<ContestCatalog>({ view: 'catalog' });
  const events = catalog.data?.events ?? [];
  const eventMap = new Map(events.map(event => [event.eventId, event]));
  const pickerGroups = contestPickerGroups(events.filter(e => e.participants === 2 && e.category.categoryId !== 'wca'), isZh);
  pickerGroups.unshift({ id: 'all', label: '', items: [{ id: '', label: t('全部项目', 'All events') }] });
  const response = useData<{ rows: StatRow[]; hasMore: boolean }>({
    view: 'fun-stats', stat: params.stat, source: params.source, event: pairs ? params.event : undefined, offset,
  });
  const groups: FunStatsGroup<typeof params.stat>[] = [{ id: 'persons', label: t('选手', 'Competitors'), items: [
    { id: 'most-events', label: t('参赛项目最多的选手', 'Most events entered') },
    { id: 'most-partnerships', label: t('合作场次最多的双人搭档', 'Most contests as a pair') },
  ] }, { id: 'events', label: t('项目', 'Events'), items: [
    { id: 'most-competitors-by-event', label: t('参与人数最多的非官方项目', 'Unofficial events with the most competitors') },
  ] }, { id: 'contests', label: t('比赛', 'Contests'), items: [
    { id: 'most-events-by-contest', label: t('非官方项目最多的比赛', 'Contests with the most unofficial events') },
  ] }];
  return <main className="fun-stats">
    <PageHeading backHref="/contests" titleClassName="fun-stats-title">{t('趣味统计', 'Fun statistics')}</PageHeading>
    <FunStatsLayout groups={groups} active={params.stat} onSelect={stat => void set({ stat, event: null, offset: null }, { history: 'push' })}>
      <h2 className="fun-stats-stat-title">{groups.flatMap(group => group.items).find(item => item.id === params.stat)?.label}</h2>
      <p className="fun-stats-intro">{byEvent
        ? t('每位选手在同一项目只计一次。双人或团队项目按成员分别计数。', 'Each competitor counts once per event, including each member of a pair or team.')
        : byContest ? t('按每场比赛有公开成绩的非官方项目数排名。同一项目的多轮只计一次。', 'Counts distinct unofficial events with public results at each contest. Multiple rounds count once.')
        : pairs ? t('按两位选手在同一双人项目共同参赛的场数排名。同一场多轮只计一次。', 'Pairs rank by distinct contests attended together in the same event. Multiple rounds count once.')
        : t('按选手在比赛或聚会中参加过的非官方项目数排名。每个项目只计一次。', 'Competitors rank by distinct unofficial events entered at competitions or meetups.')}</p>
      <div className="fun-stats-controls">
        <LiquidGlassChips<typeof params.source> ariaLabel={t('成绩来源', 'Result source')} value={params.source}
          items={[
            { value: 'all', label: t('全部', 'All') },
            { value: 'competitions', label: t('比赛', 'Competitions') },
            { value: 'meetups', label: t('聚会', 'Meetups') },
          ]} onChange={source => void set({ source, offset: null })} />
        {pairs && <PuzzlePicker groups={pickerGroups} selectedEvent={params.event} isZh={isZh} onSelect={event => void set({ event, offset: null })} />}
      </div>
      {response.loading && <ContentSkeleton variant="table" />}
      {(response.error || catalog.error) && <p className="fun-stats-error" role="alert">{t('数据加载失败。', 'Could not load data.')} <button onClick={() => { response.retry(); catalog.retry(); }}>{t('重试', 'Retry')}</button></p>}
      {response.data && <>
        {response.data.rows.length ? <div className="fun-stats-table-scroll sticky-scroll"><table className="fun-stats-table cc-leaderboard sticky-thead">
          <thead><tr><th>{t('排名', 'Rank')}</th><th>{byEvent ? t('项目', 'Event') : byContest ? t('比赛', 'Contest') : pairs ? t('搭档', 'Pair') : t('选手', 'Competitor')}</th>
            {pairs && <th>{t('项目', 'Event')}</th>}<th>{byEvent ? t('参与人数', 'Competitors') : pairs ? t('共同参赛场次', 'Contests together') : t('项目数', 'Events')}</th></tr></thead>
          <tbody>{response.data.rows.map(row => {
            const people = row.persons?.map((p, i) => <span key={p.id}>{i > 0 && ' ＋ '}<PersonLink person={p} isZh={isZh} /></span>);
            if (byContest || params.stat === 'most-events') {
              return <EventCountRow key={row.contest?.competitionId ?? row.persons?.[0]?.id} row={row}
                identity={row.contest ? <ContestLink contest={row.contest} /> : people} eventMap={eventMap} isZh={isZh} />;
            }
            const event = row.eventId ? eventMap.get(row.eventId) : undefined;
            return <tr key={row.contest?.competitionId ?? [row.eventId, ...(row.persons ?? []).map(p => p.id)].join('-')}><td>{row.rank}</td>
              <td>{byEvent && row.eventId ? <ContestEventLink id={row.eventId} name={event ? contestEventName(event, isZh) : row.eventId} showName /> : people}</td>
              {pairs && <td><ContestEventLink id={row.eventId!} name={event ? contestEventName(event, isZh) : row.eventId!} /></td>}
              <td>{pairs ? <details><MoreToggle as="summary">{row.count}</MoreToggle><ul>{row.contests.map(c =>
                <li key={c.competitionId}><ContestLink contest={c} event={row.eventId!} /></li>)}</ul></details> : row.count}</td>
            </tr>;
          })}</tbody>
        </table></div> : <p className="fun-stats-empty">{t('暂无数据', 'No results')}</p>}
        <Pagination offset={offset} size={50} more={response.data.hasMore} change={offset => void set({ offset })} />
      </>}
    </FunStatsLayout>
  </main>;
}

export default function ContestFunStatsPage() {
  return <Suspense fallback={<ContentSkeleton variant="table" />}><Leaderboards /></Suspense>;
}
