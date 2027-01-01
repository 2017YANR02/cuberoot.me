'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { personalBests } from '../../personal-bests';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { parseAsInteger, parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import AppLink from '@/components/AppLink';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { Flag } from '@/components/Flag';
import { tr } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { getContestCareer, type ContestCatalog, type ContestPersonDetail, type ContestPersonBests, type ContestEvent, type ContestResult, type ContestSummary } from '@/lib/contests-api';
import { contestPickerGroups, CONTEST_GROUPS, contestEventName } from '../../catalog';
import { formatDateRangeIso } from '@/lib/wca-date';
import { countryName } from '@/lib/country-name';

import { ContestLink, ContestEventLink, External, Pagination, ResultTable, localizeResult, useData, contestPersonName } from '../../ContestViews';
import { usePathname } from 'next/navigation';
import PageBackLink from '@/components/PageBackLink';
import { RankCell } from '@/components/persons/RankCell';
import { ProfileTabs } from '@/components/persons/ProfileTabs';
import { WcaPersonTeamBadge } from '@/components/WcaPersonTeamBadge';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import '@/components/persons/persons.css';
import '@/components/sticky-table.css';
import '../../contests.css';

export default function ContestProfile() {
  const pathname = usePathname();
  const [id, setId] = useState('');
  useEffect(() => { setId(window.location.pathname.split('/').filter(Boolean).at(-1) ?? ''); }, [pathname]);
  const t = useT();
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const [params, setParams] = useQueryStates({
    section: parseAsStringEnum(['bests', 'records', 'contests', 'results']),
    source: parseAsStringEnum(['all', 'competitions', 'meetups', 'online']).withDefault('all'),
    profileGroup: parseAsString,
    event: parseAsString.withDefault(''), offset: parseAsInteger.withDefault(0),
  }, { history: 'replace', scroll: false });
  const profileSection = params.section ?? (params.offset > 0 ? 'results' : 'bests');
  const catalog = useData<ContestCatalog>({ view: 'catalog' });
  const career = useData<ContestPersonDetail>(id ? { view: 'person', id } : null, getContestCareer);
  const profile = career.data;
  const events = catalog.data?.events ?? [];
  const eventId = params.event;
  const groups = [...new Set(events.map(e => e.category.categoryId))];
  const selectedGroup = params.profileGroup ?? events.find(e => e.eventId === eventId)?.category.categoryId ?? 'all';
  const filteredEvents = events.filter(e => !selectedGroup || selectedGroup === 'all' || e.category.categoryId === selectedGroup);
  const pickerGroups = contestPickerGroups(filteredEvents, isZh);
  pickerGroups.unshift({ id: 'all', label: '', items: [{ id: '', label: t('全项目', 'All events'), searchText: '' }] });
  const update = (next: Partial<typeof params>) => void setParams({ offset: 0, ...next });
  const sources = [['competitions', t('比赛', 'Competitions')], ['meetups', t('聚会', 'Meetups')], ['online', t('线上', 'Online')]] as const;
  const profileEvents = new Set(filteredEvents.map(e => e.eventId));
  const profileRows = (profile?.results ?? []).filter(r => profileEvents.has(r.eventId) && (!eventId || r.eventId === eventId) &&
    (params.source === 'all' || r.recordCategory === params.source));
  const historyRows = profileSection === 'records' ? profileRows.filter(r => r.regionalSingleRecord || r.regionalAverageRecord) : profileRows;
  const profileOffset = Math.min(Math.max(0, params.offset), Math.floor(Math.max(0, historyRows.length - 1) / 100) * 100);
  const ranked = useData<ContestPersonBests[]>(id && profileSection === 'bests'
    ? { view: 'person-bests', id, source: params.source } : null);
  const rankedByEvent = new Map(ranked.data?.map(row => [row.eventId, row]));
  const bests = ranked.data ? filteredEvents.flatMap(event => {
    if (eventId && event.eventId !== eventId) return [];
    const row = rankedByEvent.get(event.eventId);
    return row ? [{ event, single: row.single, average: row.average }] : [];
  }) : profileSection === 'bests' ? personalBests(events, profileRows).map(({ event, single, average }) => ({
    event, single: single?.bestText ? { text: single.bestText, worldRank: null } : null,
    average: average?.averageText ? { text: average.averageText, worldRank: null } : null,
  })) : [];
  const contestCount = new Set(profile?.results.map(r => r.competitionId).filter(id => id != null)).size;
  const person = profile?.person;
  const name = person ? contestPersonName(person, isZh) : '';
  useDocumentTitle(name ? name + ' CC 选手档案' : 'CC 选手档案', name ? name + ' CC profile' : 'CC profile');
  const tabs = [
    { value: 'bests', label: t('个人最佳', 'Personal bests') },
    { value: 'records', label: t('纪录历史', 'Record history') },
    { value: 'contests', label: t('活动记录', 'Activity history') },
    { value: 'results', label: t('全部成绩', 'All results') },
  ] as const;
  const error = catalog.error ?? career.error;
  return <div className="wp-page wp-person-detail"><main className="wp-main cc-profile">
    <header className="wp-hero-card">
      <div className="wp-hero-avatar-wrap"><PageBackLink className="wp-hero-back" fallback="/contests?view=persons" />
        <div className="wp-hero-name-row">
          <span className="wp-hero-name-flag">{person?.wcaId && <WcaPersonTeamBadge wcaId={person.wcaId} />}{person && <Flag iso2={person.regionCode} className="wp-flag" />}</span>
          <h1 className="wp-hero-name">{name || t('CC 选手档案', 'CC profile')}</h1>
          <div className="wp-hero-id cc-profile-id">{person && <>
            <External href={`https://cubingcontests.com/persons/${person.id}`}>CC #{person.id}</External>
            {person.wcaId && <AppLink className="wp-hero-id-link" href={`/wca/persons/${person.wcaId}`}>{person.wcaId}</AppLink>}
          </>}</div>
        </div>
      </div>
      {profile && <dl className="wp-hero-table cc-profile-stats">
        {[
          ...(contestCount || !profile.results.length ? [[t('参赛场数', 'Contests attended'), contestCount]] : []),
          [t('成绩项目', 'Events with results'), new Set(profile.results.map(r => r.eventId)).size],
          [t('成绩记录', 'Results'), profile.results.length]].map(([label, count]) => <div className="wp-hero-cell" key={label}>
            <dt className="wp-hero-cell-label">{label}</dt><dd className="wp-hero-cell-value">{count}</dd>
          </div>)}
      </dl>}
    </header>
    {error ? <div role="alert"><p>{error === 404 ? t('未找到该选手的 CC 公开档案。', 'No public CC profile found.') : t('数据暂时无法加载。', 'Could not load the profile.')}</p>
      <button onClick={() => { catalog.retry(); career.retry(); }}>{t('重试', 'Retry')}</button></div>
      : !profile || !catalog.data ? <ClientLoadStatus />
      : <section className="wp-tabs-card"><ProfileTabs items={tabs} active={profileSection} onChange={section => void setParams({ section, offset: 0 }, { history: 'push' })} />
        <div className="wp-tab-body">
          <div className="contests-filters">
            <label>{t('成绩来源', 'Result category')}<select className="contests-filter-select" value={params.source} onChange={e => update({ source: e.target.value as typeof params.source })}>
              <option value="all">{t('全部来源', 'All sources')}</option>{sources.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
            <label>{t('项目分类', 'Event category')}<select className="contests-filter-select" value={selectedGroup || 'all'} onChange={e => update({ profileGroup: e.target.value, event: '' })}>
              <option value="all">{t('全部分类', 'All categories')}</option>{groups.map(id => <option key={id} value={id}>{CONTEST_GROUPS[id] ? tr(CONTEST_GROUPS[id]) : id}</option>)}</select></label>
            <div className="contests-picker-field"><span>{t('项目', 'Event')}</span><PuzzlePicker groups={pickerGroups} selectedEvent={eventId}
              onSelect={event => update({ event })} isZh={isZh} /></div>
          </div>
          {profileSection === 'bests' && ranked.error && <p role="status">{t('世界排名暂时无法加载。', 'World rankings are unavailable.')} <button onClick={ranked.retry}>{t('重试', 'Retry')}</button></p>}
          {profileSection === 'bests' && (bests.length > 0
            ? <div className="wp-table-scroll wp-rankings-scroll"><table className="wp-pr-table">
                <thead><tr>
                  <th className="wp-th-event">{t('项目', 'Event')}</th>
                  <th aria-label={t('单次世界排名', 'Single world rank')} title={t('单次世界排名', 'Single world rank')}>WR</th>
                  <th className="wp-result-heading">{t('单次', 'Single')}</th>
                  <th className="wp-result-heading">{t('平均', 'Average')}</th>
                  <th aria-label={t('平均世界排名', 'Average world rank')} title={t('平均世界排名', 'Average world rank')}>WR</th>
                </tr></thead>
                <tbody>{bests.map(({ event, single, average }) => <tr key={event.eventId}>
                  <th scope="row" className="wp-cell-event"><ContestEventLink id={event.eventId} name={contestEventName(event, isZh)} category={params.source === 'all' ? undefined : params.source} /></th>
                  <td><RankCell r={single?.worldRank} /></td>
                  <td className="wp-cell-result">{localizeResult(single?.text ?? '—')}</td>
                  <td className="wp-cell-result">{localizeResult(average?.text ?? '—')}</td>
                  <td><RankCell r={average?.worldRank} /></td>
                </tr>)}</tbody>
              </table></div>
            : <p>{t('暂无有效的个人最佳成绩。', 'No personal bests for these filters.')}</p>)}
          {(profileSection === 'results' || profileSection === 'records') && <>
            <ResultTable rows={historyRows.slice(profileOffset, profileOffset + 100)} events={events} persons={profile.persons} profilePersonId={profile.person.id}
              contests={profile.contests} isZh={isZh} recordMarks />
            <Pagination offset={profileOffset} size={100} more={profileOffset + 100 < historyRows.length} change={offset => update({ offset })} />
          </>}
          {profileSection === 'contests' && <ActivityHistory rows={profileRows} events={events} contests={profile.contests} isZh={isZh} />}
        </div>
      </section>}
  </main></div>;
}

function ActivityHistory({ rows, events, contests, isZh }: {
  rows: ContestResult[]; events: ContestEvent[]; contests: ContestSummary[]; isZh: boolean;
}) {
  const t = useT();
  const hasContests = rows.some(r => r.competitionId);
  const directory = useData<ContestSummary[]>(hasContests ? { view: 'competitions' } : null);
  const byId = new Map([...contests, ...(directory.data ?? [])].map(c => [c.competitionId, c]));
  const byEvent = new Map(events.map(e => [e.eventId, e]));
  // A submission has its own date and video, even if several share the same day.
  const groups = new Map<string, ContestResult[]>();
  for (const [index, row] of rows.entries()) {
    const key = row.competitionId ? `contest-${row.competitionId}` : `submission-${row.id ?? index}`;
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  const activities = Array.from(groups, ([key, results]) => {
    const first = results[0];
    const contest = first.competitionId ? byId.get(first.competitionId) ?? first.contest : undefined;
    return { key, results, contest, date: (contest?.startDate || first.date).slice(0, 10) };
  }).sort((a, b) => b.date.localeCompare(a.date));
  if (!activities.length) return <p className="contests-empty">{t('没有符合条件的活动。', 'No activities match these filters.')}</p>;
  return <div className="sticky-scroll contests-table-scroll">
    <table className="sticky-thead contests-table">
      <thead><tr><th>{t('日期', 'Date')}</th><th>{t('来源', 'Source')}</th>
        <th>{t('项目', 'Event')}</th><th>{t('成绩', 'Result')}</th></tr></thead>
      {activities.map(({ key, results, contest, date }) => <tbody key={key}>
        {results.map((row, index) => {
          const event = byEvent.get(row.eventId);
          const score = localizeResult(row.bestText || row.resultText || '—');
          const source = row.recordCategory === 'meetups' || contest?.type === 'meetup' ? t('聚会', 'Meetup')
            : row.competitionId ? t('比赛', 'Competition')
            : row.videoLink ? t('视频提交', 'Video submission') : t('线上', 'Online');
          return <tr key={row.id ?? index}>
            {index === 0 && <>
              <td rowSpan={results.length} className="contests-date">{formatDateRangeIso(date, contest?.endDate?.slice(0, 10))}</td>
              <td rowSpan={results.length}>
                <span className="cc-activity-source">{source}</span>
                {contest && <div><ContestLink contest={contest} /></div>}
                {contest?.city && <small>{countryName(contest.regionCode, isZh)} {contest.city}</small>}
                {contest?.participants != null && <div><small>{t('人数', 'Competitors')} {contest.participants}</small></div>}
              </td>
            </>}
            <td><ContestEventLink id={row.eventId} name={event ? contestEventName(event, isZh) : row.eventId} category={row.recordCategory} showName /></td>
            <td className="contests-result">{row.videoLink && /^https?:\/\//i.test(row.videoLink)
              ? <External href={row.videoLink}>{score}</External> : score}</td>
          </tr>;
        })}
      </tbody>)}
    </table>
  </div>;
}
