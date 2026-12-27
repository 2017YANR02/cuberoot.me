'use client';

import { type CSSProperties, Fragment, useEffect, useMemo, useState } from 'react';
import { isAssistantSourceHref, type AssistantTable, type AssistantSource } from '@cuberoot/shared/site-assistant';
import { assistantEntityParts, competitionPlace, isCompetitionDirectoryTable, visibleAssistantTable, presentCompetitionTable } from '@cuberoot/shared/site-assistant-competition-table';
import { loadPersonsIndex } from '@cuberoot/shared/persons-index';
import { isNumericColumn, profileMetrics, profileUnit } from '@/lib/assistant-reply-layout';
import { tr } from '@/i18n/tr';
import { countryToIso2 } from '@cuberoot/shared/country-flag';
import LiquidGlassChips from './LiquidGlassChips';
import Link from '@/components/AppLink';
import { CompCell } from '@/components/CompCell/CompCell';
import { Flag } from '@/components/Flag';
import { ResultPerson, ResultsTable } from '@/components/wca-results/ResultsTable';
import { compFlagIso2, loadFlagData } from '@/lib/country-flags';
import { countryName } from '@/lib/country-name';
import { getCanonicalCompCityLabels } from '@/lib/comp-city';

const personPath = /^\/wca\/persons\/(\d{4}[A-Z]{4}\d{2})$/;
const competitionPath = /^\/wca\/comp\/([\w-]+)$/;

export default function AssistantResultsTable({table, lang, sources}: {table: AssistantTable; sources?: AssistantSource[]; lang: 'zh' | 'en'}) {
  const a = useMemo(() => presentCompetitionTable(visibleAssistantTable(table,sources), lang), [table, sources, lang]);
  const directory = isCompetitionDirectoryTable(a);
  const cityColumn = a.columns.findIndex(c => /^(城市|举办地|City|Venue city)$/i.test(c));
  const countryColumn = a.columnKinds?.indexOf('country') ?? -1;
  const dateColumn = a.columnKinds?.indexOf('date') ?? -1;
  const grid = useMemo(() => a.rows.map((row, i) => row.map((cell, j) => {
    const parts = assistantEntityParts(cell);
    return parts.length ? parts : [{text:cell, href:a.cellLinks?.[i]?.[j] ?? (j===0 ? a.links?.[i] : undefined)}];
  })), [a]);
  // Older analysis replies stored just an ID in the competitor cell. Resolve
  // these rows by ID, so even two people with the same name retain their links.
  const [indexedNames, setIndexedNames] = useState(new Map<string,string>());
  useEffect(() => {
    const ids = new Set(grid.flat(2).filter(({href,text}) => personPath.exec(href ?? '')?.[1] === text).map(p=>p.text));
    if (!ids.size) return;
    let active = true;
    void loadPersonsIndex().then(({records}) => {
      if (!active) return;
      const names = new Map<string,string>();
      for (const [id,name] of records) {
        if (ids.delete(id)) names.set(id,name);
        if (!ids.size) break;
      }
      setIndexedNames(names);
    }).catch(()=>{});
    return () => {active = false;};
  }, [grid]);
  const [cities, setCities] = useState(new Map<string,string>());
  const [, refreshFlags] = useState(0);
  useEffect(() => {
    let active = true;
    const competitions = new Set<string>();
    const titleComp=competitionPath.exec(a.titleHref ?? '')?.[1];
    if (titleComp) competitions.add(titleComp);
    let needsPersons = personPath.test(a.titleHref ?? '');
    for (const [i, row] of grid.entries()) {
      for (const {href} of row.flat()) {
        const comp = competitionPath.exec(href ?? '')?.[1];
        if (comp) competitions.add(comp);
        if (!a.personCountries?.[i] && !a.rows[i][countryColumn] && personPath.test(href ?? '')) needsPersons = true;
      }
    }
    if (needsPersons || competitions.size) {
      void loadFlagData({persons:needsPersons}).then(async version => {
        if (!active) return;
        refreshFlags(version);
        if (cityColumn >= 0 || !competitions.size) return;
        const locations = await getCanonicalCompCityLabels(Array.from(competitions, id => ({id, country:compFlagIso2(id)})));
        if (active) setCities(locations);
      }).catch(() => {});
    }
    return () => { active = false; };
  }, [a, grid, countryColumn, cityColumn]);

  const zh = lang === 'zh';
  function linkedValue(text:string, href:string, country?:string, date?:string) {
    const person = personPath.exec(href)?.[1];
    if (person) {
      const name = text === person ? indexedNames.get(person) || tr({zh:'选手主页',en:'Competitor profile'}) : text;
      return <ResultPerson id={person} name={name} isZh={zh} country={country} showCountryName={countryColumn<0}/>;
    }
    const comp = competitionPath.exec(href)?.[1];
    if (comp) {
      const city = cityColumn < 0 && cities.get(comp);
      return <><Link href={href} prefetch={false}><CompCell compId={comp} compName={text} isZh={zh} date={date || null} noFlag={directory}/></Link>
        {city && <small className="site-assistant-venue">{competitionPlace(city, compFlagIso2(comp), lang)}</small>}</>;
    }
    if (!isAssistantSourceHref(href)) return text;
    return <Link href={href} prefetch={false} {...(href.startsWith('https://') && {target:'_blank', rel:'noopener noreferrer'})}>{text}</Link>;
  }

  const [rankScope,setRankScope]=useState<'world'|'continent'|'country'>();
  const {metrics,numeric,balanced,digits} = useMemo(() => {
    const metrics = profileMetrics(a);
    const numeric = a.columns.map((_,j) => metrics ? j > 0 : isNumericColumn(a,j));
    const balanced = numeric.every(Boolean) && grid.every(row =>
      row.length === a.columns.length && row.every(parts => parts.length === 1 && !parts[0].href));
    const digits = balanced ? a.rows.reduce((max,row) =>
      row.reduce((width,cell) => Math.max(width,cell.length),max),0) : 0;
    return {metrics,numeric,balanced,digits};
  }, [a,grid]);
  if (!a.columns.length) return null;
  const title = a.titleHref ? linkedValue(a.title, a.titleHref) : a.title;
  const attribution = metrics && sources?.some(s=>s.read && s.href===a.titleHref)
    ? <small className="assistant-profile-source">{tr({zh:'来源 WCA 选手档案',en:'Source: WCA profile'})}</small> : null;
  if (metrics && a.rows.length === 1) {
    const row = a.rows[0];
    const {ranks,initial}=a.standings ?? {};
    const labels={
      world:tr({zh:'世界排名',en:'World rank'}), continent:tr({zh:'洲际排名',en:'Continental rank'}),
      country:tr({zh:'全国排名',en:'National rank'}),
    };
    const scopes=(['world','continent','country'] as const).filter(scope=>scope===initial ||
      Object.values(ranks ?? {}).some(data=>data?.[scope]));
    const selected=rankScope && scopes.includes(rankScope) ? rankScope : initial;
    const switchable=scopes.length>1 && metrics.every(metric=>metric.rank!==undefined);
    return <section className="assistant-personal-bests">
      <h4>{title} <span className="assistant-event-name">{row[0]}</span>{attribution}</h4>
      {switchable && selected && <LiquidGlassChips ariaLabel={tr({zh:'排名范围',en:'Ranking scope'})}
        items={scopes.map(value=>({value,label:labels[value]}))} value={selected} onChange={setRankScope}/>}
      <dl>{metrics.map(({column,rank})=>{
        const metric=/^(单次|single)$/i.test(a.columns[column]) ? 'single' : 'average';
        const unit=profileUnit(row[0],row[column]);
        return <div key={column}>
          <dt>{a.columns[column]}</dt>
          <dd>{row[column]}{unit && <small> {tr(unit)}</small>}</dd>
          {rank !== undefined && <dd className="assistant-standing">{switchable && selected && selected!==initial ? labels[selected] : a.columns[rank]} <b>{switchable && selected && selected!==initial ? ranks?.[metric]?.[selected] ?? '—' : row[rank]}</b></dd>}
        </div>;
      })}</dl>
    </section>;
  }
  const months=directory && dateColumn>=0 ? a.rows.map(row=>/^\d{4}-\d{2}(?=-|$)/.exec(row[dateColumn])?.[0]) : [];
  const byMonth=months.length>=4 && months[0]!==months.at(-1) &&
    months.every((month,i)=>!!month && (!i || month>=months[i-1]!));
  if (balanced && grid.length === 1 && a.columns.length >= 2 && a.columns.length <= 4 && digits <= 6) {
    return <section className="assistant-stat-summary">
      {a.title && <h4>{title}</h4>}
      <dl data-columns={a.columns.length}>
        {a.columns.map((column,j) => <div key={j}>
          <dt>{column}</dt><dd>{a.rows[0][j]}</dd>
        </div>)}
      </dl>
    </section>;
  }
  return <section className={metrics ? 'assistant-profile-grid' : undefined}>
    {a.title && <h4>{title}{attribution}</h4>}
    <div className="site-assistant-table" data-balanced={balanced || undefined}>
      <ResultsTable style={balanced ? {'--stat-columns':a.columns.length, '--stat-digits':digits} as CSSProperties : undefined}>
      <thead><tr>
        {a.columns.map((column,j) => <th key={j} scope="col" className={numeric[j] ? 'assistant-number' : undefined}>{column}</th>)}
      </tr></thead>
      <tbody>{grid.map((row,i) => {
        const country = a.personCountries?.[i] || a.rows[i][countryColumn];
        const hasPerson = row.flat().some(({href}) => href && personPath.test(href));
        return <Fragment key={i}>
          {byMonth && months[i]!==months[i-1] && <tr className="assistant-month"><th colSpan={a.columns.length}>{months[i]}</th></tr>}
          <tr>{row.map((parts,j) => {
          const kind = a.columnKinds?.[j];
          return <td key={j} className={numeric[j] ? 'assistant-number' : kind==='date' ? 'site-assistant-date' : kind==='country' ? 'site-assistant-country' : undefined}>
            {parts.map(({href,text},k) => <Fragment key={k}>{href ? linkedValue(text,href,country,a.rows[i][dateColumn])
              : kind==='country' && text ? <>{!hasPerson && <Flag iso2={text} spanClassName="country-flag" imgClassName="country-flag-ct"/>} {countryName(countryToIso2(text) || text,zh)}</> : text}</Fragment>)}
          </td>;
        })}</tr></Fragment>;
      })}</tbody>
    </ResultsTable></div>
  </section>;
}
