'use client';

import { CubingIcon } from '@/components/EventIcon/EventIcon';
import { Tooltip } from '@/components/Tooltip';
import { RecordBadge } from '@/components/RecordBadge';
import MoreToggle from '@/components/MoreToggle';
import { useEffect, useState, type ReactNode } from 'react';
import AppLink from '@/components/AppLink';
import { Flag } from '@/components/Flag';
import { tr } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { countryName } from '@/lib/country-name';
import { displayCuberName } from '@/lib/cuber-name-display';
import { formatDateRangeIso } from '@/lib/wca-date';
import { contestsHref, getContestsData, ContestsError, type ContestEvent, type ContestPerson, type ContestResult, type ContestSummary } from '@/lib/contests-api';
import { CONTEST_TYPES, contestEventIcon, contestEventName } from './catalog';
export const RESULT_SOURCES = { competitions: { zh: '比赛', en: 'Competitions' }, meetups: { zh: '聚会', en: 'Meetups' }, online: { zh: '线上', en: 'Online' } } as const;
export function useData<T>(params: Record<string, string | number | undefined> | null, load = getContestsData<T>) {
  const key = params ? JSON.stringify(params) : '';
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ key: string; data?: T; error?: number }>({ key: '' });
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    setState({ key });
    load(JSON.parse(key), controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ key, data });
    }).catch(error => {
      if (!controller.signal.aborted) setState({ key, error: error instanceof ContestsError ? error.status : 502 });
    });
    return () => controller.abort();
  }, [key, revision, load]);
  const current = state.key === key ? state : { key };
  return { ...current, loading: !!key && !current.data && !current.error, retry: () => setRevision(v => v + 1) };
}

export function External({ href, children }: { href: string | null | undefined; children: ReactNode }) {
  if (!href || !/^https?:\/\//i.test(href)) return null;
  return <a href={href} target="_blank" rel="noopener noreferrer">{children} ↗</a>;
}

export function contestPersonName(person: ContestPerson, isZh: boolean) {
  const name = person.localizedName && !person.name.includes(person.localizedName) ? `${person.name} (${person.localizedName})` : person.name;
  return displayCuberName(name, isZh);
}

export function PersonLink({ person, isZh }: { person: ContestPerson; isZh: boolean }) {
  return <AppLink href={contestsHref({ view: 'person', id: person.id })} prefetch={false} className="contests-person">
    <Flag iso2={person.regionCode} /> {contestPersonName(person, isZh)}
  </AppLink>;
}

export function ContestEventLink({ id, name, category, showName }: { id: string; name: string; category?: string; showName?: boolean }) {
  const href = contestsHref({ view: 'rankings', event: id, category });
  const icon = contestEventIcon(id);
  if (!icon) return <AppLink href={href}>{name}</AppLink>;
  if (showName) return <AppLink href={href} className="contests-event-label">
    <span aria-hidden="true"><CubingIcon icon={icon} /></span><span>{name}</span>
  </AppLink>;
  return <Tooltip content={name}>{tip => <AppLink {...tip} href={href} aria-label={name} className="contests-event-icon">
    <CubingIcon icon={icon} ariaLabel={name} />
  </AppLink>}</Tooltip>;
}

export function ContestLink({ contest, event }: { contest: ContestSummary; event?: string }) {
  return <AppLink href={contestsHref({ view: 'contest', id: contest.competitionId, event })} prefetch={false}>
    <Flag iso2={contest.regionCode} /> {contest.shortName}
  </AppLink>;
}

export function localizeResult(text: string) {
  return text.replaceAll('Unknown time', tr({ zh: '用时未知', en: 'Unknown time' })).replaceAll('Unknown', tr({ zh: '未知', en: 'Unknown' }));
}

export function ResultTable({ rows, events, persons = [], contests = [], isZh, rankings = false, records = false, positions = false, recordMarks = false, profilePersonId }: {
  rows: ContestResult[]; events: ContestEvent[]; persons?: ContestPerson[]; contests?: ContestSummary[]; isZh: boolean; rankings?: boolean; records?: boolean; positions?: boolean; recordMarks?: boolean; profilePersonId?: number;
}) {
  const t = useT();
  if (!rows.length) return <p className="contests-empty">{t('没有符合条件的公开成绩。', 'No public results match these filters.')}</p>;
  return <div className="sticky-scroll contests-table-scroll"><table className="sticky-thead contests-table">
    <thead><tr><th>{rankings || positions ? t('排名', 'Rank') : t('项目', 'Event')}</th>
      {records && <th>{t('类型', 'Type')}</th>}{profilePersonId === undefined && <th>{t('选手', 'Competitor')}</th>}
      <th>{rankings ? t('成绩', 'Result') : t('单次', 'Single')}</th>{!rankings && <th>{t('平均', 'Average')}</th>}
      <th>{t('日期', 'Date')}</th><th>{t('比赛 / 来源', 'Contest / source')}</th><th>{t('各次成绩', 'Attempts')}</th></tr></thead>
    <tbody>{rows.map((row, index) => {
      const event = events.find(e => e.eventId === row.eventId);
      const people = row.persons ?? (row.personIds ?? []).flatMap(id => { const p = persons.find(p => p.id === id); return p ? [p] : []; });
      const personLinks = people.filter(p => p.id !== profilePersonId).map(p => <PersonLink key={p.id} person={p} isZh={isZh} />);
      const contest = row.contest ?? contests.find(c => c.competitionId === row.competitionId);
      const attempts = <ol className="contests-attempts">{row.attemptsText.map((attempt, i) => <li key={i}>
          {localizeResult(attempt)}{row.memoText?.[i] && <>&ensp;{t('记忆', 'Memo')}: {localizeResult(row.memoText[i]!)}</>}
        </li>)}</ol>;
      return <tr key={row.rankingId ?? row.id ?? index}>
        <td>{rankings || positions ? row.ranking : <ContestEventLink id={row.eventId} name={event ? contestEventName(event, isZh) : row.eventId} category={row.recordCategory} />}
          {profilePersonId !== undefined && personLinks.length > 0 && <div className="contests-people">{personLinks}</div>}</td>
        {records && <td>{row.type === 'single' ? t('单次', 'Single') : row.type === 'average' ? t('平均', 'Average') : t('单次与平均', 'Single & average')}</td>}
        {profilePersonId === undefined && <td><div className="contests-people">{personLinks}</div></td>}
        <td className="contests-result">{localizeResult((rankings ? row.resultText : row.bestText) ?? '—')}{recordMarks && row.regionalSingleRecord && <RecordBadge record={row.regionalSingleRecord} variant="inline" />}</td>{!rankings && <td className="contests-result">{localizeResult(row.averageText ?? '—')}{recordMarks && row.regionalAverageRecord && <RecordBadge record={row.regionalAverageRecord} variant="inline" />}</td>}
        <td className="contests-date">{row.date?.slice(0, 10)}</td>
        <td>{contest?.competitionId ? <ContestLink contest={contest} event={row.eventId} /> : <External href={row.videoLink}>{t('视频', 'Video')}</External>}
          {recordMarks && row.recordCategory && <small>{tr(RESULT_SOURCES[row.recordCategory])}</small>}
          {row.discussionLink && <div><External href={row.discussionLink}>{t('讨论', 'Discussion')}</External></div>}</td>
        <td>{profilePersonId !== undefined ? attempts : <details><MoreToggle as="summary">{t('展开', 'Show')}</MoreToggle>{attempts}</details>}</td>
      </tr>;
    })}</tbody>
  </table></div>;
}

export function CompetitionList({ rows, isZh }: { rows: ContestSummary[]; isZh: boolean }) {
  const t = useT();
  if (!rows.length) return <p className="contests-empty">{t('没有符合条件的比赛。', 'No contests match these filters.')}</p>;
  return <div className="sticky-scroll contests-table-scroll"><table className="sticky-thead contests-table">
    <thead><tr><th>{t('比赛', 'Contest')}</th><th>{t('日期', 'Date')}</th><th>{t('地点', 'Location')}</th><th>{t('类型', 'Type')}</th><th>{t('人数', 'Competitors')}</th></tr></thead>
    <tbody>{rows.map(c => <tr key={c.competitionId}><td><ContestLink contest={c} /></td>
      <td className="contests-date">{formatDateRangeIso(c.startDate?.slice(0, 10) ?? '', c.endDate?.slice(0, 10))}</td>
      <td>{countryName(c.regionCode, isZh)}{c.city && ` ${c.city}`}</td><td>{CONTEST_TYPES[c.type] ? tr(CONTEST_TYPES[c.type]) : c.type}</td><td>{c.participants ?? '—'}</td></tr>)}</tbody>
  </table></div>;
}

export function Pagination({ offset, size, more, change }: { offset: number; size: number; more: boolean; change: (offset: number) => void }) {
  const t = useT();
  if (!offset && !more) return null;
  return <div className="contests-pagination"><button className="contests-action-button" type="button" disabled={offset <= 0} onClick={() => change(Math.max(0, offset - size))}>{t('上一页', 'Previous')}</button>
    <span>{Math.floor(Math.max(0, offset) / size) + 1}</span><button className="contests-action-button" type="button" disabled={!more} onClick={() => change(offset + size)}>{t('下一页', 'Next')}</button></div>;
}
