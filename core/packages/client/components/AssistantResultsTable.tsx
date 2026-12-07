'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { isAssistantSourceHref, type AssistantTable, type AssistantSource } from '@cuberoot/shared/site-assistant';
import { assistantEntityParts, competitionPlace, isCompetitionDirectoryTable, visibleAssistantTable, presentCompetitionTable } from '@cuberoot/shared/site-assistant-competition-table';
import { loadPersonsIndex } from '@cuberoot/shared/persons-index';
import { tr } from '@/i18n/tr';
import { countryToIso2 } from '@cuberoot/shared/country-flag';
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

  if (!a.columns.length) return null;
  return <section>
    {a.title && <h4>{a.titleHref ? linkedValue(a.title, a.titleHref) : a.title}</h4>}
    <div className="site-assistant-table"><ResultsTable>
      <thead><tr>{a.columns.map((column,j) => <th key={j} scope="col">{column}</th>)}</tr></thead>
      <tbody>{grid.map((row,i) => {
        const country = a.personCountries?.[i] || a.rows[i][countryColumn];
        const hasPerson = row.flat().some(({href}) => href && personPath.test(href));
        return <tr key={i}>{row.map((parts,j) => {
          const kind = a.columnKinds?.[j];
          return <td key={j} className={kind==='date' ? 'site-assistant-date' : kind==='country' ? 'site-assistant-country' : undefined}>
            {parts.map(({href,text},k) => <Fragment key={k}>{href ? linkedValue(text,href,country,a.rows[i][dateColumn])
              : kind==='country' && text ? <>{!hasPerson && <Flag iso2={text} spanClassName="country-flag" imgClassName="country-flag-ct"/>} {countryName(countryToIso2(text) || text,zh)}</> : text}</Fragment>)}
          </td>;
        })}</tr>;
      })}</tbody>
    </ResultsTable></div>
  </section>;
}
