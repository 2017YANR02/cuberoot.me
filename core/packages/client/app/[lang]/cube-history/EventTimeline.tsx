'use client';

import { ArrowUpRight, ChevronRight } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import PersonLink from '@/components/PersonLink';
import { tr, useLang } from '@/i18n/tr';
import { formatWcaResult } from '@/lib/wca-format-result';
import { eventTitle } from '@/lib/wca-hardware/EventPicker';
import { announcement, asSize, eventsAvailable, localized, official, retired, simulatorHref, type EventId } from '@/lib/wca-hardware/events';
import RegulationLink from '../regulation/_components/RegulationLink';
import { CUBES } from './_data/archive';
import { BRANDS } from './_data/labels';
import { chapters, resultsLink, type ChapterId } from './_data/event-history';
import recordBook from './_data/event-records.json';
import { groupCubesByModel, type CubeModelGroup } from './_data/query';

export function EventName({ id }: { id: ChapterId }) {
  const isZh = useLang() === 'zh';
  return <span className="ch-event-name"><span aria-hidden="true"><EventIcon event={id} /></span>{eventTitle(id, isZh)}</span>;
}

function Source({ url }: { url: string }) {
  const u = new URL(url);
  const patent = u.pathname.match(/\/patent\/([^/]+)/)?.[1];
  const competition = u.pathname.match(/\/competitions\/([^/]+)/)?.[1];
  const host = u.hostname.replace(/^www\./, '');
  const label = patent ?? competition ?? (host === 'worldcubeassociation.org'
    ? 'WCA' + (u.hash ? ' ' + u.hash.slice(1) : '')
    : host);
  return <RegulationLink href={url} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRight size={12} aria-hidden="true" /></RegulationLink>;
}

function WorldRecords({ id }: { id: Exclude<ChapterId, 'fto'> }) {
  const isZh = useLang() === 'zh';
  const records = recordBook.records[id];
  if (!records?.length) return null;
  return <aside className="ch-records" aria-labelledby="ch-records-heading">
    <h3 id="ch-records-heading">{tr({ zh: '单次世界纪录选摘', en: 'Selected single world records' })}</h3>
    <p className="ch-muted">{tr({ zh: '成绩资料截至', en: 'Results through' })} <time dateTime={recordBook.updated}>{recordBook.updated}</time></p>
    <ol>{records.map(r => <li key={r.c + r.p + r.v}>
      <strong>{formatWcaResult(r.v, id, 'single')}{id === '333fm' ? tr({ zh: ' 步', en: ' moves' }) : ''}</strong>
      <a href={resultsLink(r.c)} title={r.c} target="_blank" rel="noopener noreferrer"><time dateTime={r.d}>{r.d}</time><ArrowUpRight size={12} /></a>
      <PersonLink wcaId={r.p} name={r.pn} isZh={isZh} prefetch={false} showTeam={false} />
    </li>)}</ol>
    <AppLink href={'/wca/results?tab=records&rshow=history&revent=' + id} prefetch={false}>
      {tr({ zh: '完整纪录演变', en: 'Full record history' })}<ChevronRight size={15} />
    </AppLink>
  </aside>;
}

const modelGroups = groupCubesByModel(CUBES, CUBES);
const dateLabel = (date: string) => date.startsWith('~') ? tr({
  zh: '约 ' + date.slice(1) + ' 年', en: 'Around ' + date.slice(1),
}) : date;

function ProductYears({ id, onOpen }: { id: EventId; onOpen: (id: string) => void }) {
  const size = asSize(id);
  const byYear = new Map<number, CubeModelGroup[]>();
  for (const group of modelGroups) {
    if ((group.representative.event ?? '333') !== size) continue;
    const year = Number(group.firstRelease?.date?.slice(0, 4));
    if (!year) continue;
    const same = byYear.get(year) ?? [];
    same.push(group);
    byYear.set(year, same);
  }
  if (!byYear.size) return null;
  return <section className="ch-product-years">
    <h3>{tr({ zh: '按年代看器材', en: 'Hardware by year' })}</h3>
    <p className="ch-muted">{tr({ zh: '按各型号最早可核对的年份排列。点开型号可查看版本、时间依据和原始资料。',
      en: 'Each model appears at its earliest documented year. Open it for edition details, date evidence and original sources.' })}</p>
    {[...byYear].sort(([a], [b]) => a - b).map(([year, groups]) => <div key={year}>
      <strong>{year}</strong>
      <div>{groups.map(g => {
        const brand = g.representative.brand;
        const maker = BRANDS[brand] ? tr(BRANDS[brand]) : brand;
        const name = tr(g.name);
        return <button data-ch-control type="button" className="ch-text-button" key={g.id} onClick={() => onOpen(g.representative.id)}>
          {name.toLowerCase().startsWith(maker.toLowerCase()) ? name : maker + ' ' + name}
        </button>;
      })}</div>
    </div>)}
  </section>;
}

function ChapterIndex({ onEvent }: { onEvent: (id: ChapterId) => void }) {
  const section = (title: string, ids: readonly ChapterId[]) => <section className="ch-chapter-index">
    <h3>{title}</h3>
    {ids.map(id => {
      const { summary, entries } = chapters[id];
      return <button data-ch-control key={id} type="button" onClick={() => onEvent(id)}>
        <EventName id={id} />
        <span>{tr(localized(summary))}</span>
        <span>{dateLabel(entries[0].date).slice(0, entries[0].date.startsWith('~') ? 12 : 4)}</span>
        <ChevronRight size={16} />
      </button>;
    })}
  </section>;
  return <>
    <div className="ch-chapter-intro">
      <h2>{tr({ zh: '项目发展史', en: 'Event histories' })}</h2>
      <p>{tr({ zh: '从早期专利、第一批比赛到今天的器材。选一个项目，沿时间线查看结构变化、规则和世界纪录。',
        en: 'Trace an event from early patents and competitions to modern hardware, rules and world records.' })}</p>
    </div>
    {section(tr({ zh: '现行 WCA 项目', en: 'Current WCA events' }), official)}
    {section(tr({ zh: '2027 年新增项目', en: 'Joining in 2027' }), ['fto'])}
    <p className="ch-event-note">{tr({ zh: '转面八面体从 2027-01-02 起可以设项。魔表保留到 2027 年世界锦标赛结束。',
      en: 'FTO can be offered from 2027-01-02. Clock remains official through the 2027 World Championship.' })} <Source url={announcement} /></p>
    {section(tr({ zh: '已废止项目', en: 'Former events' }), retired)}
  </>;
}

export default function EventTimeline({ id, onEvent, onOpen, onBrowse, classic }: {
  id: ChapterId | null;
  onEvent: (id: ChapterId) => void;
  onOpen: (id: string) => void;
  onBrowse: (flagship: boolean) => void;
  classic: React.ReactNode;
}) {
  if (!id) return <ChapterIndex onEvent={onEvent} />;
  const edition = eventsAvailable.has(id) ? id as EventId : null;
  const { summary, entries } = chapters[id];
  return <article className="ch-chapter">
    <div className="ch-chapter-intro">
      <h2><EventName id={id} /></h2>
      <p>{tr(localized(summary))}</p>
      {edition && <div className="ch-chapter-actions">
        <button data-ch-control type="button" className="ch-text-button" onClick={() => onBrowse(false)}>{tr({ zh: '历代型号', en: 'All generations' })}</button>
        <button data-ch-control type="button" className="ch-text-button" onClick={() => onBrowse(true)}>{tr({ zh: '现役旗舰', en: 'Current flagships' })}</button>
        <AppLink href={simulatorHref(edition)} prefetch={false}>{tr({ zh: '打开模拟器', en: 'Open simulator' })}<ArrowUpRight size={15} /></AppLink>
      </div>}
    </div>
    <div className="ch-chapter-body">
      <ol className="ch-events">
        {entries.map(({ date, title, body, sources }) => <li key={date + title[1]}>
          <span className="ch-event-date">{dateLabel(date)}</span>
          <div><h3>{tr(localized(title))}</h3><p>{tr(localized(body))}</p>
            <div className="ch-event-refs">{sources.map(url => <Source url={url} key={url} />)}</div>
          </div>
        </li>)}
      </ol>
      {id !== 'fto' && <WorldRecords id={id} />}
    </div>
    {id === '333' && classic}
    {edition && asSize(edition) !== '333' && <ProductYears id={edition} onOpen={onOpen} />}
  </article>;
}
