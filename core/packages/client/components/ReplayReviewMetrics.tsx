'use client';

import { useState } from 'react';
import { Play } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import type { ReplayRecording, ReplayReply } from '@/lib/assistant-conversations';
import type { ReviewRow, SolveReview } from '@/lib/replay-breakdown';
import type { ReviewWindow } from '@/lib/replay-trends';
import { reviewLead, seconds, stageTitle, trainingCopy } from '@/lib/replay-review-reading';
import MoreToggle from './MoreToggle';

export function ReviewFocus({main,review,practice,replay}:{main:ReviewRow;review:SolveReview;practice:()=>void;
    replay?:(row:ReviewRow,first:number,last:number)=>void}){
  const t=useT();
  const copy=trainingCopy(main,t);
  const at=main.correction?main.first+main.correction.offset:main.training==='transition'||main.training==='recognition'?main.first:
    main.training==='execution'?main.split?.at:undefined;
  return <div className="rr-focus">
    <small>{t('优先改善','Top priority')}</small>
    <h3>{main.label!=='Cross' && stageTitle(main,t)+' '}{main.slot?'F2L ':''}{copy.title}</h3>
    <p className="rr-lead">{reviewLead(review,t)}</p>
    {main.pattern && main.pattern.basis!=='stage' && ['transition','recognition','execution'].includes(main.training) && <small className="rr-context">
      {main.pattern.basis==='case'?t('同局面','Same case'):t('同类起点','Similar start')}
      {main.training==='execution'?t(` ${main.pattern.count} 局中有 ${main.pattern.insideCount} 局出现段内停顿。`,`: internal pauses in ${main.pattern.insideCount}/${main.pattern.count} solves.`):
        t(` ${main.pattern.count} 局中有 ${main.pattern.entryCount} 局出现衔接停顿。`,`: entry pauses in ${main.pattern.entryCount}/${main.pattern.count} solves.`)}
    </small>}
    <p>{copy.action}</p>
    <div className="rr-actions">
      <button type="button" className="rr-action rr-time-primary" onClick={practice}>{t('针对性训练','Targeted practice')}</button>
      {replay && <button type="button" className="rr-action" onClick={()=>replay(main,
        at?Math.max(1,at-3):main.first,at?Math.min(review.records,at+2):main.last)}>
        <Play size={14}/>{t('回看问题动作','Replay key turns')}</button>}
    </div>
  </div>;
}

export function ReviewSources({review,report,update}:{review:SolveReview;report:ReplayReply;update:(r:SolveReview)=>void}){
  const t=useT();
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  const recording=report.origin?.recording;
  if(!review.sources?.length)return null;
  const issues=review.sources.filter(s=>s.status!=='ready');
  async function retry(){
    if(!recording||busy)return;
    setBusy(true);
    setFailed(false);
    try{
      const {retryReview}=await import('@/lib/replay-review-cases');
      const value=await retryReview(report.summary,review,recording);
      if(!value)throw Error('Review unavailable');
      update(value);
    }catch{setFailed(true);}
    finally{setBusy(false);}
  }
  return <>
    {!!issues.length && <div className="rr-actions" role="status"><small>{t('部分公式库未载入','Unavailable libraries')} {issues.map(s=>s.set).join(', ')}</small>
      {recording && <button type="button" disabled={busy} className="rr-action" onClick={retry}>{busy?t('核对中','Checking'):t('重试','Retry')}</button>}
      {failed && <small>{t('未能重新分析，保留上次结果。','Could not refresh. Previous review retained.')}</small>}</div>}
    <details className="rr-method">
      <MoreToggle as="summary" animate={false}>{t('公式来源','Algorithm sources')}</MoreToggle>
      {review.sources.map(s=><small key={s.set} className="rr-limits">{s.set.toUpperCase()} {s.status==='ready'?
        t(`${s.count} 个局面，数据采集日期 ${s.revision?.slice(0,10)??'—'}`,`${s.count} cases, source date ${s.revision?.slice(0,10)??'—'}`):
        s.status==='timeout'?t('读取超时','Timeout'):s.status==='invalid'?t('数据校验失败','Invalid data'):s.status==='403'?t('访问受限 403','Access denied 403'):t('读取失败','Read failed')}</small>)}
    </details>
  </>;
}

export function ReviewHistory({windows}:{windows:ReviewWindow[]}){
  const t=useT();
  const [size,setSize]=useState(30);
  const period=windows.find(w=>w.size===size)??windows[0];
  return <details className="rr-method rr-history">
    <MoreToggle as="summary" animate={false}>{t('近期反复出现的问题','Recurring patterns')}</MoreToggle>
    <div className="rr-actions">{windows.map(w=><button type="button" className="rr-action" key={w.size}
      onClick={()=>setSize(w.size)} aria-pressed={size===w.size}>{t(`近 ${w.size} 局`,`Last ${w.size}`)}</button>)}</div>
    <small>{t(`可比较的独立还原共 ${period.total} 局，同局同类只取首次。停顿和转动取估算值的中位数。`,
      `${period.total} comparable solves. First occurrence per solve. Median estimated pauses and turning times.`)}</small>
    {period.weak.length?period.weak.map(w=><div className="rr-pattern" key={w.name}>
      <strong>{w.name}</strong>
      <span>{t(`${w.count} 局中，衔接停顿 ${w.entryCount} 局，段内停顿 ${w.insideCount} 局，多余转动 ${w.extra} 局`,
        `${w.count} solves, ${w.entryCount} entry pauses, ${w.insideCount} mid-stage pauses, ${w.extra} with extra turns`)}</span>
      <small>{t(`停顿 ${seconds(w.pause)} 秒，转动 ${seconds(w.motion)} 秒`,
        `Pause ${seconds(w.pause)} s, turning ${seconds(w.motion)} s`)}</small>
    </div>):<p>{t('暂无出现至少 3 局且问题重复的局面。','No recurring issue across at least 3 matching solves.')}</p>}
  </details>;
}

export function ReviewIntervals({row,recording,median,threshold,active,onSeek}:{row:ReviewRow;recording:ReplayRecording;
    median?:number;threshold?:number;active:number;onSeek:(step:number)=>void}){
  const t=useT();
  const {split}=row;
  if(!split||split.grouped||split.recordedMs||!median||!threshold||!row.ms)return null;
  const steps=recording.moves.slice(row.first-1,row.last).map(({ts},i)=>{
    const gap=ts-recording.moves[Math.max(0,row.first-2+i)].ts;
    return {gap,pause:gap>=threshold?gap-median:0};
  });
  const chosen=active>0?active-1:split.at-row.first;
  const info=steps[chosen];
  if(!info)return null;
  return <div className="rr-intervals">
    <div role="group" aria-label={t('按转动查看原解','Inspect recorded turns')}>
      {steps.map(({gap,pause},i)=><button type="button" className="rr-interval" key={i} style={{flexGrow:gap}} onClick={()=>onSeek(i+1)}
        aria-pressed={active===i+1} aria-label={t(`第 ${row.first+i} 次转动，间隔 ${seconds(gap)} 秒`,`Turn ${row.first+i}, gap ${seconds(gap)} s`)}>
        <i><em style={{width:gap?100*pause/gap+'%':'0%'}}/></i>
      </button>)}
    </div>
    <small>{active<=0?t('最长间隔','Longest gap'):t('实录','Recording')} {t(`第 ${row.first+chosen} 次转动前 ${seconds(info.gap)} 秒，估计停顿 ${seconds(info.pause)} 秒`,
      `before turn ${row.first+chosen}: ${seconds(info.gap)} s, estimated pause ${seconds(info.pause)} s`)}</small>
  </div>;
}
