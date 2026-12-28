'use client';

import { useEffect, useRef, useState } from 'react';
import { Play } from '@app-foundation/icons/lucide';
import { replayStageRows } from '@cuberoot/timer-ui/reconstruct/replay-coaching';
import type { ReplayReply } from '@/lib/assistant-conversations';
import { useT } from '@/hooks/useT';
import MoreToggle from './MoreToggle';

type Summary = ReplayReply['summary'];
type Stage = Summary['stages'][number];

export default function ReplayStageOverview({summary, focus, review, replay}: {
  replay?:(parts:Stage[],label:string)=>boolean;
  summary: Summary; focus?: string; review?: (stage:Stage) => void;
}) {
  const t = useT();
  const [choice, choose] = useState<string>();
  useEffect(()=>choose(undefined),[focus]);
  const breakdown = useRef<HTMLDetailsElement>(null);
  function revealSplit() {
    if (breakdown.current?.open) breakdown.current.scrollIntoView({block:'nearest'});
  }
  const {evidence} = summary;
  const rows = replayStageRows(summary.stages, evidence?.excluded, evidence?.freePairs).map(row => ({
    ...row, median: row.comparable && !(row.label === 'OLL' && evidence?.skipped?.includes('PLL'))
      ? evidence?.stageMedians?.[row.label] : undefined,
  }));
  if (!rows.length) return null;
  const current = rows.find(r => r.label === choice)
    ?? rows.find(r => r.label===focus || r.parts.some(p => p.label === focus))
    ?? rows.reduce((a,b) => a.stepMs >= b.stepMs ? a : b);
  const max = Math.max(...rows.map(r => Math.max(r.stepMs,r.median?.stepMs ?? 0)));
  const counts = rows.flatMap(r => r.median ? [r.median.count] : []);
  const n = counts[0];
  const label = (key:string) => key === 'Cross' ? t('十字','Cross') : key;
  const seconds = (ms:number | null) => {
    if (ms == null || !Number.isFinite(ms) || ms < 0) return '—';
    const value = (Math.round(ms)/1000).toFixed(3);
    return t(`${value} 秒`,`${value} s`);
  };
  const name = label(current.label);
  const {median, parts} = current;
  const delta = median && Math.round(current.stepMs) - Math.round(median.stepMs);
  const share = current.comparable && summary.timeMs > 0 && current.stepMs <= summary.timeMs
    ? Math.round(current.stepMs / summary.timeMs * 100) : null;
  const title = t('分段用时','Stage times');
  const playable = parts.filter(part => (replay && part.range) || (review && part.key && part.original && part.setup));
  function difference(row:typeof current) {
    if(!row.median) return null;
    const ms=Math.round(row.stepMs)-Math.round(row.median.stepMs);
    return <small>{ms>0?'+':''}{(ms/1000).toFixed(3)} {t('秒','s')}</small>;
  }
  const play = (part:Stage) => <button key={part.label} type="button" className="rr-stage-play" aria-pressed={part.label===focus}
    aria-label={t(`回看 ${label(part.label)}`,`Replay ${label(part.label)}`)}
    onClick={() => { if(!replay?.([part],part.label) && part.key && part.original && part.setup) review?.(part); }}><Play size={14} aria-hidden/>{label(part.label)}</button>;
  const split = (part:Pick<Stage,'recognitionMs'|'executionMs'>, heading:string) => <tr key={heading}>
    <th scope="row">{heading}</th><td>{seconds(part.recognitionMs)}</td><td>{seconds(part.executionMs)}</td>
  </tr>;
  return <section className="rr-overview" aria-label={title}>
    <div className="rr-heading"><h4>{title}</h4>
      {!!counts.length && <small>{counts.every(c => c === n)
        ? t(`近 ${n} 局中位数`,`Median of last ${n} solves`) : t('近期同阶段中位数','Recent stage median')}</small>}
    </div>
    <div role="group" aria-label={t('选择复盘阶段','Select a stage')}>
      {rows.map(row => <button key={row.label} type="button" className="rr-stage-bar"
        aria-pressed={current === row} onClick={() => {
          choose(row.label);
          if (row.parts.length>1) {
            requestAnimationFrame(()=>{
              if (breakdown.current) breakdown.current.open=true;
              revealSplit();
            });
            return;
          }
          if(!replay?.(row.parts,row.label)) requestAnimationFrame(revealSplit);
        }}>
        <span>{label(row.label)}</span>
        <span className="rr-track" aria-hidden><span style={{width:100*row.stepMs/max+'%'}}/>
          {row.median && <i style={{left:100*row.median.stepMs/max+'%'}}/>}</span>
        <span className="rr-stage-value">{seconds(row.stepMs)}{difference(row)}</span>
      </button>)}
    </div>
    {summary.notes?.filter(note=>evidence?.excluded?.some(label=>note.startsWith(label+' '))).map(note=>
      <small key={note}>{note}</small>)}
    <div className="rr-reading" aria-live="polite" aria-atomic="true">
      <strong>{!current.comparable ? t(`${name} 不计入用时比较`,`${name} excluded from timing comparisons`)
        : delta == null ? (share == null ? name : t(`${name} 占整局 ${share}%`,`${name} took ${share}% of the solve`))
        : delta === 0 ? t(`${name} 与中位数持平`,`${name} matched the median`)
        : delta > 0 ? t(`${name} 比中位数慢 ${seconds(delta)}`,`${name} was ${seconds(delta)} slower than the median`)
        : t(`${name} 比中位数快 ${seconds(-delta)}`,`${name} was ${seconds(-delta)} faster than the median`)}</strong>
      {median && <small>{t(`近 ${median.count} 局中位数 ${seconds(median.stepMs)}`,`Median of last ${median.count} solves: ${seconds(median.stepMs)}`)}</small>}
      {median && median.count<5 && <small>{t('样本较少，仅供参考','Small sample, for reference only')}</small>}
    </div>
    {playable.length > 0 && (!replay || parts.length>1 || !parts[0].range) && <div className="rr-stage-links">
      <small aria-hidden>{t('回看','Replay')}</small>
      {replay && parts.length>1 && <button type="button" className="rr-stage-play" onClick={()=>replay(parts,current.label)}><Play size={14} aria-hidden/>{name}</button>}
      {playable.map(play)}
    </div>}
    {current.comparable && parts.some(p => p.recognitionMs != null || p.executionMs != null) &&
      <details ref={breakdown} onToggle={revealSplit}><MoreToggle as="summary" animate={false}>{t('起手前与执行','Before and during execution')}</MoreToggle>
        <table aria-label={name}><thead><tr><th scope="col">{name}</th><th scope="col">{t('起手前','Before execution')}</th><th scope="col">{t('执行','Execution')}</th></tr></thead>
          <tbody>{split(current,t('本局','This solve'))}
            {median && (median.recognitionMs != null || median.executionMs != null) && split(median,t('中位数','Median'))}
            {parts.length > 1 && parts.map(p => split(p,p.label))}</tbody>
        </table>
      </details>}
  </section>;
}
