'use client';

import { lazy, Suspense, useEffect, useState } from 'react';
import type { AssistantArtifact, AssistantChart } from '@cuberoot/shared/site-assistant';
import { tr, useLang } from '@/i18n/tr';
import { localizeCompName } from '@/lib/comp-localize';
import { compNameEnFromZh, compNameZh, loadFlagData } from '@/lib/country-flags';
import { progressChartHeading } from '@/lib/assistant-chart-heading';
import { formatWcaResult } from '@/lib/wca-format-result';
import Link from './AppLink';
import { compLinkProps } from '@/lib/comp-link';
import LiquidGlassChips from './LiquidGlassChips';
import { LoadingIndicator } from './LoadingIndicator';
import MoreToggle from './MoreToggle';
import { ResultsTable } from './wca-results/ResultsTable';

const WrHistoryChart = lazy(() => import('./wca-stats/WrHistoryChart').catch(() => ({default: () => null})));

export default function AssistantResultTrend({chart, previous, alternate, peers, identified}: {
  identified?:boolean;
  peers?:AssistantArtifact[];
  chart: AssistantChart; previous?: AssistantArtifact; alternate?: AssistantChart;
}) {
  const zh = useLang() === 'zh';
  const [namesReady, setNamesReady] = useState(false);
  useEffect(() => {
    let active = true;
    void loadFlagData({persons:false}).then(() => { if (active) setNamesReady(true); });
    return () => { active = false; };
  }, []);
  const [selected, select] = useState(chart.metric);
  const active = alternate?.metric === selected ? alternate : chart;
  const {event, metric, points} = active;
  const multipleBlind = event === '333mbf' || event === '333mbo';
  const [years,setYears]=useState(0);
  const [compare,setCompare]=useState(false);
  const [expanded,enlarge]=useState(false);
  const [point,inspect]=useState<number>();
  const names=new Set([points[0]?.person]);
  const others:AssistantChart[]=[];
  if (!multipleBlind && points[0]?.person && points.every(p=>p.person===points[0].person)) {
    for (const item of peers ?? []) {
      if (item.kind!=='progress' || item.event!==event || item.metric!==metric) continue;
      const name=item.points[0]?.person;
      if (!name || names.has(name) || !item.points.every(p=>p.person===name)) continue;
      others.push(item);
      names.add(name);
      if (others.length===3) break;
    }
  }
  const heading = progressChartHeading(chart, previous);
  const person = chart.points[0]?.person;
  const labels = {single: tr({zh:'单次',en:'Single'}), average:tr({zh:'平均',en:'Average'})};
  const groups=compare ? [active,...others] : [active];
  const history=groups.map(group=>group.points.filter(p=>p.value>0).sort((a,b)=>a.date.localeCompare(b.date)));
  const end=history.map(g=>g.at(-1)?.date ?? '').sort().at(-1)!;
  const start=years ? String(Number(end.slice(0,4))-years)+end.slice(4) : '';
  const rows=history.flatMap((list,series)=>list.filter(p=>p.date>=start).map(p=>{
    // Older saved answers contain the display label without its edition year.
    const name=p.competition, year=p.date.slice(0,4);
    const original=namesReady && name && !name.includes(year)
      ? (zh ? compNameZh(name+' '+year) : compNameEnFromZh(name+year)) : undefined;
    const competition=name && localizeCompName(p.compId ?? '',original || name,zh,{date:p.date});
    return {
      series, ...p, competition,
      detail: [groups.length>1 && p.person,p.date,competition].filter(Boolean).join('  '),
      label: formatWcaResult(p.value,event,metric),
      y: event==='333fm' && metric==='single' ? p.value : p.value/100,
    };
  }));
  const canPlot=!multipleBlind && rows.length>1;
  const hasEvents=rows.some(p=>p.competition);
  const latest=history[0].at(-1), prior=history[0].at(-2);
  const change=!multipleBlind && latest && prior && latest.value<prior.value
    ? event==='333fm' ? formatWcaResult(prior.value-latest.value,event,metric) : ((prior.value-latest.value)/100).toFixed(2) : undefined;
  const current=point!=null ? rows[point] : undefined;
  const competition=(p:typeof rows[number])=>p.compId && /^[a-z0-9_-]+$/i.test(p.compId) && p.competition
    ? <Link {...compLinkProps(p.compId,{event})}>{p.competition}</Link> : p.competition;
  return <section className="site-assistant-chart">
    {alternate ? <div className="assistant-trend-heading">
      <h4>{groups.length===1 && !identified && person && heading.startsWith(person+' ') ? person : tr({zh:'成绩趋势',en:'Progress'})}</h4>
      <LiquidGlassChips ariaLabel={tr({zh:'切换成绩趋势',en:'Select trend'})}
        items={[chart,alternate].map(c=>({value:c.metric,label:labels[c.metric]}))}
        value={metric} onChange={next=>{select(next);inspect(undefined);}}/>
    </div> : <h4>{heading}</h4>}
    {latest && groups.length===1 && <div className="assistant-trend-summary">
      <strong>{rows.length>1 && rows[0].label+' → '}{formatWcaResult(latest.value,event,metric)}</strong><span>{latest.date}</span>
      {change && <span>{event==='333fm' ? tr({zh:`减少 ${change} 步`,en:`${change} fewer moves`}) :
        tr({zh:`最近一次提升 ${change} 秒`,en:`Last gain ${change} s`})}</span>}
    </div>}
    <div className="assistant-trend-controls">
      {(points.length>1 || years>0) && <LiquidGlassChips<number> ariaLabel={tr({zh:'截至最新成绩的时间范围',en:'Period ending on the latest result'})}
        items={[{value:1,label:tr({zh:'一年',en:'1Y'})},{value:3,label:tr({zh:'三年',en:'3Y'})},{value:0,label:tr({zh:'全部',en:'All'})}]}
        value={years} onChange={n=>{setYears(n);inspect(undefined);}}/>}
      {!!others.length && <button className="assistant-trend-toggle" type="button" aria-pressed={compare} onClick={()=>{setCompare(!compare);inspect(undefined);}}>{tr({zh:'对比',en:'Compare'})}</button>}
      {canPlot && <button className="assistant-trend-toggle" type="button" aria-pressed={expanded} onClick={()=>enlarge(!expanded)}>
        {expanded ? tr({zh:'缩小',en:'Collapse'}) : tr({zh:'放大',en:'Enlarge'})}</button>}
    </div>
    {groups.length>1 && <div className="assistant-trend-legend">{groups.map((g,i)=>rows.some(r=>r.series===i) &&
      <span key={i} data-series={i}>{g.points[0].person}</span>)}</div>}
    {canPlot && <div className="assistant-trend-plot" key={metric+years+compare} role="img"
      aria-label={groups.length>1 ? tr({zh:'选手成绩对比',en:'Result comparison'}) : tr({zh:`${labels[metric]}从 ${rows[0].label} 到 ${rows.at(-1)!.label}`,en:`${labels[metric]} from ${rows[0].label} to ${rows.at(-1)!.label}`})}>
      <Suspense fallback={<LoadingIndicator/>}><WrHistoryChart rawPoints={rows} expanded={expanded} onPointSelect={inspect}/></Suspense>
    </div>}
    {current && <div className="assistant-point" aria-live="polite">
      {groups.length>1 && <span>{current.person}</span>}<time>{current.date}</time><strong>{current.label}</strong>{competition(current)}
    </div>}
    <details key={String(canPlot)} open={!canPlot}>
      <MoreToggle as="summary">{tr({zh:'查看成绩数据',en:'View result data'})}</MoreToggle>
      <div className="site-assistant-table"><ResultsTable>
        <thead><tr>{groups.length>1 && <th>{tr({zh:'选手',en:'Competitor'})}</th>}<th>{tr({zh:'日期',en:'Date'})}</th>{hasEvents && <th>{tr({zh:'比赛',en:'Competition'})}</th>}
          <th className="assistant-number">{labels[metric]}</th></tr></thead>
        <tbody>{rows.map((p,i)=><tr key={i}>{groups.length>1 && <td>{p.person}</td>}<td className="site-assistant-date">{p.date}</td>
          {hasEvents && <td>{competition(p)}</td>}<td className="assistant-number">{p.label}</td></tr>)}</tbody>
      </ResultsTable></div>
    </details>
  </section>;
}
