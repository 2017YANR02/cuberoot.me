'use client';

import { LoadingIndicator } from './LoadingIndicator';
import { ClearButton } from './ClearButton';
import { Play } from '@app-foundation/icons/lucide';
import MoreToggle from './MoreToggle';
import ReplayStageOverview from './ReplayStageOverview';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { CfopReplayRange } from '@cuberoot/timer-ui/reconstruct/cfop-diagnosis';
import { retraceReading, type wholeSolveCoaching } from '@cuberoot/timer-ui/reconstruct/replay-coaching';
import type { ReplayReply } from '@/lib/assistant-conversations';
import { useT } from '@/hooks/useT';
import { StageTimeline, stageReplayCaption } from '@cuberoot/timer-ui/reconstruct-report';
import ReplayBreakdown from './ReplayBreakdown';
import ReplayRouteCoach from './ReplayRouteCoach';
import { ReplayPracticeCube } from './ReplayPracticeCube';
import { reviewAlg } from '@cuberoot/timer-ui/reconstruct/replay-view';
import { inViewerGrip, practiceSlot } from '@/lib/replay-practice-view';
import { StagePractice } from './ReplayStageCard';

const Player = dynamic(() => import('./ReplayTransferPlayer'), {
  ssr:false, loading:()=><div className="rr-player-pending"><LoadingIndicator/></div>,
});
type Stage = ReplayReply['summary']['stages'][number];


export default function ReplayTimeline({report, coach, compare, focusLabel, expanded, onExpand}: {
  expanded:boolean; onExpand:(next:boolean)=>void;
  focusLabel?:string;
  report:ReplayReply; coach:ReturnType<typeof wholeSolveCoaching>;
  compare:(stage:Stage)=>void;
}) {
  const t = useT();
  const {summary, origin} = report;
  const recording = origin?.recording;
  const [play, setPlay] = useState<{title:string; stage:string; range:CfopReplayRange; slot?:string; run:number}>();
  const trigger=useRef<HTMLElement|null>(null);
  const player=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const node=player.current;
    if(!node || !play || typeof ResizeObserver==='undefined')return;
    // Wait for the lazy player to occupy space before positioning it above the composer.
    const align=()=>{
      if (node.offsetHeight<180) return false;
      node.scrollIntoView?.({block:'center',behavior:'instant'});
      return true;
    };
    if (align() && !node.querySelector('.rr-player-pending')) return;
    const observer=new ResizeObserver(()=>{
      if (!node.querySelector('.rr-player-pending') && align()) observer.disconnect();
    });
    observer.observe(node);
    return ()=>observer.disconnect();
  },[play]);
  const stages = summary.stages;
  const focus = stages.find(s => s.label === coach.review?.label);
  const clip=coach.review?.clip;
  const kind=coach.review?.kind;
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
    if (!play || !player.current?.contains(document.activeElement)) trigger.current=document.activeElement as HTMLElement;
    const title = stageReplayCaption(stage.label, stage.slot, range, copy=>t(copy.zh,copy.en));
    setPlay(prev => ({title, stage:stage.label, slot:stage.slot, range, run:(prev?.run ?? 0)+1}));
    return true;
  }
  const active=stages.find(s=>s.label===play?.stage) ?? (!play ? focus : undefined);
  const boundary=active?.range;
  const transition=play && boundary && play.range.firstMoveIndex<boundary.first-1 && active.recognitionMs!=null &&
    boundary.startMs>=play.range.startMs && boundary.startMs+active.recognitionMs<=play.range.endMs ? {
      entryStart:boundary.startMs-play.range.startMs,
      executionStart:boundary.startMs+active.recognitionMs-play.range.startMs,
    } : undefined;
  const pauses=active?.clips?.filter(c=>c.kind==='pause' && c.ms>0 && active.range && c.first>=active.range.first && c.last>=c.first && c.last<=active.range.last &&
    recording && c.last<=recording.moves.length);
  const isTransition=clip?.kind==='transition';
  const goal=isTransition?'transition':kind==='entry'?'recognition':kind==='route'?'routes':'execution';
  const actionLabel=isTransition?t('练两段衔接','Practise the transition')
    :kind==='entry'?t('练起手方向','Practise alignment')
    :kind==='route'?t('交替练两条路线','Practise both routes')
    :kind==='pause'?t('练完整段','Practise the full stage')
    :t('练本段执行','Practise execution');
  const recorded=recording && focus?.range && focus.cumulativeMs!=null && focus.range.first>=1 &&
    focus.range.last<=recording.moves.length && focus.cumulativeMs>focus.range.startMs;
  const practice=origin && focus && (focus.fingerprint || focus.formula);
  const gap=kind==='pause' && clip?.setup && clip.alg?reviewAlg(clip.setup,clip.alg,summary.reviewRotation,true):undefined;
  const link=gap && inViewerGrip(gap.alg,practiceSlot(focus?.slot));
  const setup=isTransition?clip.setup:focus?.setup;
  const picture=gap?.setup ?? (setup && reviewAlg(setup,'',summary.reviewRotation,isTransition || !!focus?.rawSetup).setup);
  return <>
    {report.review ? <ReplayBreakdown report={report} review={report.review}
      onReplay={(row,first,last)=>{
        const source=stages.find(s=>s.label===row.label);
        if(recording)playRange(source??{label:row.label,turns:row.turns,stepMs:row.ms,cumulativeMs:null,recognitionMs:null,executionMs:null},
          {firstMoveIndex:first-1,endMoveIndex:last-1,startMs:recording.moves[first-2]?.ts??0,endMs:recording.moves[last-1].ts});
      }}/> : focus?.retrace && focus.range && kind==='retrace' ?
      <ReplayRouteCoach key={focus.label+focus.retrace.setup} plan={focus.retrace} first={focus.range.first}
        slot={focus.slot} owner={origin?.owner} scramble={recording?.scramble} coach={coach}/> :
      <section className="rr-coach" aria-label={t('本局重点','Solve focus')}>
        <h3>{coach.heading}</h3>
        {coach.advice && <p>{coach.advice}</p>}
        {picture && focus && <div className="rr-position">
          <ReplayPracticeCube setup={picture} slot={focus.slot} set={focus.formula?.set??'f2l'} size={132} alt={t('练习起点','Starting position')}/>
          <div className="rr-position-info"><strong>{isTransition?t('从上段末尾开始','Start at the previous stage'):gap?t('先连做这两步','Link these two turns'):t('本段起点','Stage setup')}</strong>
            {link && <div className="rr-tokens" dir="ltr"><code>{link}</code></div>}
            <small>{focus.formula?.caseName ?? focus.label} {focus.slot}</small>
            <small>{coach.fact}</small>
          </div>
        </div>}
        {focus && <div className="rr-actions">
          {practice && <StagePractice stage={focus} origin={origin} goal={goal} actionLabel={actionLabel}/>}
          {kind==='route' && focus.key && focus.setup && focus.original ?
            <button type="button" className={'rr-action'+(practice?'':' rr-time-primary')} onClick={()=>compare(focus)}>
              <Play size={15} aria-hidden/>{t('对照回放','Compare playback')}</button> :
            recorded && <button type="button"  className={'rr-action'+(practice?'':' rr-time-primary')} onClick={()=>open(focus,clip)}>
            <Play size={15} aria-hidden/>{isTransition?t('回看衔接','Replay transition'):clip?t('回看间隔','Replay gap'):t('回看 ','Replay ')+focus.label}</button>}
          {kind!=='route' && !recorded && focus.key && focus.setup && focus.original &&
            <button className="rr-action" type="button" onClick={()=>compare(focus)}>{t('模拟原解','Simulate moves')}</button>}
        </div>}
      </section>}
    {play && recording && <div ref={player} className="rr-timeline-player"><div className="rr-heading"><strong>{play.title}</strong>
      <ClearButton variant="standalone" className="rr-time-close" ariaLabel={t('收起','Close')} onClick={()=>{
        setPlay(undefined);
        requestAnimationFrame(()=>{trigger.current?.focus({preventScroll:true});trigger.current?.scrollIntoView?.({block:'nearest'});});
      }}/></div>
      {active?.range && play.range.firstMoveIndex<active.range.first-1 && <small>
        {t(`第 ${active.range.first} 个动作进入 ${active.label}`,`${active.label} starts at move ${active.range.first}`)}
      </small>}
      <Player key={play.run} transition={transition} recording={recording} range={play.range} slot={play.slot} rotation={summary.reviewRotation} cfopStage={summary.method?.toUpperCase() === 'CFOP' ? play.stage : undefined}/>
    </div>}
    {summary.evidence?.retraceCheck && <details className="rr-reason">
      <MoreToggle as="summary" animate={false}>{t('新打乱复测','Fresh scramble check')}</MoreToggle>
      <p>{retraceReading(summary.evidence.retraceCheck,copy=>t(copy.zh,copy.en))}</p>
    </details>}
    {!report.review && focus && <details className="rr-reason">
      <MoreToggle as="summary" animate={false}>{t('为什么选这段','Why this segment?')}</MoreToggle>
      {(!picture || kind==='retrace') && <p>{coach.fact}</p>}
      <p>{coach.reason}</p>
      {kind==='retrace' && <p>{t('按转动记录逐个计数，动作已按图示朝向转换。','Turns are counted individually and shown in the displayed grip.')}</p>}
    </details>}
    <button type="button" className="rr-expand-report" aria-expanded={expanded} onClick={()=>onExpand(!expanded)}>
      {report.review?(expanded?t('收起时间轴与详细记录','Hide timeline and records'):t('时间轴与详细记录','Timeline and records')):expanded?t('收起完整数据','Hide full report'):t('查看完整数据','Full report')}</button>
    <div hidden={!expanded} className="rr-metrics">
    {coach.f2lReading && <p>{coach.f2lReading}</p>}
    {focus?.original && focus.playbackReference && <div className="rr-actions">
      <button className="rr-action" type="button" onClick={()=>compare(focus)}>{t('原解与参考路线对照','Compare recorded and reference routes')}</button>
    </div>}
    <ReplayStageOverview summary={summary} focus={play?.stage ?? focusLabel ?? focus?.label}
      review={summary.evidence?.wholeSolve ? compare : undefined} replay={recording ? replay : undefined}/>
    <details className="rr-full-timeline"><MoreToggle as="summary" animate={false}>{t('整局时间轴','Solve timeline')}</MoreToggle>
    <StageTimeline totalMs={summary.timeMs} stages={stages} focus={focus?.label} selected={play?.stage}
    tr={copy=>t(copy.zh,copy.en)} onReplay={recording ? (stage,range)=>playRange(stage,range) : undefined}>
    {active && !!pauses?.length && <div className="rr-stage-links">
      {pauses.map(c=><button key={c.first} type="button" className="rr-stage-play rr-action" onClick={()=>open(active,c)}>
        <Play size={14} aria-hidden/>{t(`第 ${c.first} 步间隔`,`Gap at move ${c.first}`)} {(c.ms/1000).toFixed(2)} s
      </button>)}
    </div>}
    </StageTimeline></details></div>
  </>;
}
