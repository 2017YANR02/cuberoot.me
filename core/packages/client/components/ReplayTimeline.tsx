'use client';

import { LoadingIndicator } from './LoadingIndicator';
import { ClearButton } from './ClearButton';
import { Play, Columns2 } from '@app-foundation/icons/lucide';
import ReplayStageOverview from './ReplayStageOverview';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { CfopReplayRange } from '@cuberoot/timer-ui/reconstruct/cfop-diagnosis';
import type { wholeSolveCoaching } from '@cuberoot/timer-ui/reconstruct/replay-coaching';
import type { ReplayReply } from '@/lib/assistant-conversations';
import { useT } from '@/hooks/useT';
import { StageTimeline, stageReplayCaption } from '@cuberoot/timer-ui/reconstruct-report';
import { StagePractice } from './ReplayStageCard';

const Player = dynamic(() => import('./ReplayTransferPlayer'), {
  ssr:false, loading:()=><div className="rr-player-pending"><LoadingIndicator/></div>,
});
type Stage = ReplayReply['summary']['stages'][number];


export default function ReplayTimeline({report, coach, compare, focusLabel}: {
  focusLabel?:string;
  report:ReplayReply; coach:ReturnType<typeof wholeSolveCoaching>;
  compare:(stage:Stage)=>void;
}) {
  const t = useT();
  const {summary, origin} = report;
  const recording = origin?.recording;
  const [play, setPlay] = useState<{title:string; stage:string; range:CfopReplayRange; slot?:string; run:number}>();
  const player=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const node=player.current;
    if(!node || !play || typeof ResizeObserver==='undefined')return;
    // Wait for the lazy player to occupy space before positioning it above the composer.
    const align=()=>{
      if (node.offsetHeight<180) return false;
      node.scrollIntoView?.({block:'center',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
      return true;
    };
    if(align())return;
    const observer=new ResizeObserver(()=>{if(align())observer.disconnect();});
    observer.observe(node);
    return ()=>observer.disconnect();
  },[play]);
  const stages = summary.stages;
  const focus = stages.find(s => s.label === coach.review?.label);
  const clip = focus?.clips?.find(c => coach.review?.kind === 'entry' ? c.kind === 'transition'
    : coach.review?.kind === 'pause' && c.kind === 'pause' && c.first === coach.review.first);
  function open(stage:Stage, part?:typeof clip) {
    if (!recording || !stage.range || stage.cumulativeMs == null) return;
    const first = part?.first ?? stage.range.first, last = part?.last ?? stage.range.last;
    const startMs = part ? recording.moves[first-2]?.ts ?? 0 : stage.range.startMs;
    const endMs = part ? recording.moves[last-1]?.ts : stage.cumulativeMs;
    if (endMs == null || endMs <= startMs) return;
    playRange(stage,{startMs,endMs,firstMoveIndex:first-1,endMoveIndex:last-1});
  }
  function replay(parts:Stage[],label:string) {
    const first=parts[0], last=parts.at(-1);
    if(!recording || !first?.range || !last?.range || last.cumulativeMs==null) return false;
    if(parts.some((stage,i)=>!stage.range || stage.range.first<1 || stage.range.last<stage.range.first ||
      (i>0 && parts[i-1].range!.last+1!==stage.range.first))) return false;
    return playRange(parts.length===1 ? first : {...first,label,slot:undefined},{
      startMs:first.range.startMs,endMs:last.cumulativeMs,firstMoveIndex:first.range.first-1,endMoveIndex:last.range.last-1,
    });
  }
  function playRange(stage: Stage, range: CfopReplayRange) {
    if(!recording || range.firstMoveIndex<0 || range.endMoveIndex>=recording.moves.length ||
      range.firstMoveIndex>range.endMoveIndex || range.endMs<=range.startMs) return false;
    const title = stageReplayCaption(stage.label, stage.slot, range, copy=>t(copy.zh,copy.en));
    setPlay(prev => ({title, stage:stage.label, slot:stage.slot, range, run:(prev?.run ?? 0)+1}));
    return true;
  }
  const active=stages.find(s=>s.label===play?.stage) ?? (!play ? focus : undefined);
  const pauses=active?.clips?.filter(c=>c.kind==='pause' && c.ms>0 && active.range && c.first>=active.range.first && c.last>=c.first && c.last<=active.range.last &&
    recording && c.last<=recording.moves.length);
  return <>
    <ReplayStageOverview summary={summary} focus={play?.stage ?? focusLabel ?? focus?.label}
      review={summary.evidence?.wholeSolve ? compare : undefined} replay={recording ? replay : undefined}/>
    <StageTimeline totalMs={summary.timeMs} stages={stages} focus={focus?.label} selected={play?.stage}
    tr={copy=>t(copy.zh,copy.en)} onReplay={recording ? (stage,range)=>playRange(stage,range) : undefined}>
    {focus && (!play || active===focus) && <div className="rr-time-note">
      <div className="rr-actions">
      {recording && focus.range && clip?.kind!=='pause' && <button type="button" className="rr-action rr-time-primary" onClick={()=>open(focus,clip)}><Play size={14} aria-hidden/>{clip?.kind === 'transition'
        ? t('回放衔接','Play transition') : t('回放 ','Play ')+focus.label}</button>}
      {focus.original && focus.playbackReference && <button className="rr-action" type="button" onClick={()=>compare(focus)}>
        <Columns2 size={14} aria-hidden/>{focus.refUserTurns!=null && focus.refTurns!=null ? t('对照 ','Compare ')+focus.refUserTurns+' / '+focus.refTurns+t(' 步',' HTM') : t('模拟对照','Compare simulations')}</button>}
      {(focus.fingerprint || focus.formula) && <StagePractice stage={focus} origin={origin} goal={clip?.kind==='transition'?'transition':coach.review?.kind==='entry'?'recognition':coach.review?.kind==='route'?'routes':'execution'}/>}
      </div>
    </div>}
    {active && !!pauses?.length && <div className="rr-stage-links">
      {pauses.map(c=><button key={c.first} type="button" className="rr-stage-play rr-action" onClick={()=>open(active,c)}>
        <Play size={14} aria-hidden/>{t(`第 ${c.first} 步停顿`,`Pause at move ${c.first}`)} {(c.ms/1000).toFixed(2)} s
      </button>)}
    </div>}
    {play && recording && <div ref={player} className="rr-timeline-player"><div className="rr-heading"><strong>{play.title}</strong>
      <ClearButton variant="standalone" className="rr-time-close" ariaLabel={t('收起','Close')} onClick={()=>setPlay(undefined)}/></div><Player key={play.run} recording={recording} range={play.range} slot={play.slot} rotation={summary.reviewRotation} cfopStage={summary.method?.toUpperCase() === 'CFOP' ? play.stage : undefined}/></div>}
  </StageTimeline></>;
}
