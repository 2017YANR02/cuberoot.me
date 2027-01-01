'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Play, Pause } from '@app-foundation/icons/lucide';
import { practicePair } from '@/lib/replay-route-choice';
import { useT } from '@/hooks/useT';
import type { ReplayReply } from '@/lib/assistant-conversations';
import type { SolveReview, ReviewRow } from '@/lib/replay-breakdown';
import { caseReading, correctionReading, executionReading, clockNote, timingReading, compareLine, formulaStatus, priorities, referenceName, reviewLead, seconds, stageTitle, trainingCopy } from '@/lib/replay-review-reading';
import { visualCubeSchemeForOrientation } from '@/lib/cube-orientation';
import { practiceSlot } from '@/lib/replay-practice-view';
import { transferReading } from '@cuberoot/timer-ui/reconstruct/replay-coaching';
import { ReviewHistory, ReviewIntervals, ReviewFocus, ReviewSources } from './ReplayReviewMetrics';
import { VisualCube } from './VisualCube';
import ReplayRouteCoach from './ReplayRouteCoach';
import { StagePractice, GuidedResults } from './ReplayStageCard';
import AppLink from './AppLink';
import MoreToggle from './MoreToggle';
import './replay-breakdown.css';

type Props={report:ReplayReply;review:SolveReview;onReplay:(row:ReviewRow,first:number,last:number)=>void};
type Translate=ReturnType<typeof useT>;
function slotName(row:ReviewRow,t:Translate){
  const slot=practiceSlot(row.slot);
  return slot?{FR:t('右前','FR'),FL:t('左前','FL'),BR:t('右后','BR'),BL:t('左后','BL')}[slot]:'';
}

function caseLabel(row:ReviewRow){
  if(row.caseName==='AUF')return '';
  return row.caseName?.replace(/^(OLL|PLL|ZBLL) /,'')??'';
}

export default function ReplayBreakdown({report,review:initial,onReplay}:Props){
  const [refreshed,setRefreshed]=useState<{base:SolveReview;value:SolveReview;version:number}>();
  const review=refreshed?.base===initial?refreshed.value:initial;
  const [open,setOpen]=useState(false);
  const [compare,setCompare]=useState(false);
  const t=useT();
  const [label,setLabel]=useState(review.focus);
  const current=review.rows.find(r=>r.label===label)??review.rows[0];
  const detail=useRef<HTMLDivElement>(null);
  const picks=priorities(review);
  const max=Math.max(1,...review.rows.map(r=>r.ms??0));
  const grouped=review.rows.some(r=>r.match==='block');
  const select=(row:ReviewRow,practice=false)=>{
    if(row.slot)setOpen(true);
    setLabel(row.label);
    requestAnimationFrame(()=>{
      const node=practice?detail.current?.querySelector<HTMLElement>('.rr-drill'):detail.current;
      if(practice && node){
        node.scrollIntoView({block:'center'});
        node.querySelector<HTMLElement>('a,button,summary')?.focus({preventScroll:true});
        return;
      }
      if(node && (node.getBoundingClientRect().top>window.innerHeight*.49 || node.getBoundingClientRect().top<0))node.scrollIntoView({block:'start'});
    });
  };
  const minutes=picks.length===1?[12]:picks.length===2?[7,5]:[5,4,3];
  return <section className="rr-review rr-coach" aria-label={t('CFOP 智能复盘','CFOP solve review')}>
    <div className="rr-brand">{t('CFOP 智能复盘','CFOP solve review')}</div>
    <div className="rr-totals">
      <strong>{seconds(report.summary.timeMs)} <small>{t('秒','s')} {report.summary.penalty!=='ok' && report.summary.penalty}</small></strong>
      <span>{review.turns} HTM</span><span>{t(`${review.records} 次转动记录`,`${review.records} recorded turns`)}</span>
    </div>
    {picks[0]?<ReviewFocus main={picks[0]} review={review} practice={()=>select(picks[0],true)}
      replay={report.origin?.recording?onReplay:undefined}/>:<p className="rr-lead">{reviewLead(review,t)}</p>}
    <div className="rr-section-title"><h3>{t('分段表现','Stage breakdown')}</h3>
      <small className="rr-legend"><i/>{t('停顿','Pause')}<i/>{t('转动','Turning')}</small>
      <small>{t('时间单位为秒','Time in seconds')}</small></div>
    <div className="rr-actions rr-tools">
      {grouped && <button type="button" className="rr-action" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?t('收起各对','Hide pairs'):t('展开各对','Show pairs')}</button>}
      {(!!review.windows?.length||report.summary.evidence?.stageMedians) && <button type="button" className="rr-action" aria-pressed={compare} onClick={()=>setCompare(!compare)}>{t('个人中位数','Personal medians')}</button>}
    </div>
    <div className="rr-columns" role="group" aria-label={t('选择分析阶段','Inspect a stage')}>
      <div className="rr-data-row rr-labels"><span>{t('阶段','Stage')}</span><span>HTM</span><span>{t('用时','Time')}</span>
        <span>{t('停顿估计','Pause*')}</span><span>{t('转动估计','Turning*')}</span><span>{t('时间分布','Duration')}</span></div>
      {review.rows.filter(row=>!grouped||open||!row.slot).map(row=>{
        const median=report.summary.evidence?.stageMedians?.[row.label];
        const usual=row.pattern?.time??median?.stepMs;
        const split=row.split?.recordedMs?undefined:row.split;
        const tag=slotName(row,t)||caseLabel(row)||(row.match==='block'?t('合计','Total'):'');
        return <button key={row.label} type="button" className="rr-data-row" data-stage={row.label}
          aria-pressed={row===current} onClick={()=>select(row)}>
          <span>{stageTitle(row,t)}{tag && <small>{tag}</small>}</span>
          <span>{row.turns}</span><span>{row.ms==null?'—':seconds(row.ms)}
            {compare && usual!=null && <small className="rr-usual">{seconds(usual)}</small>}</span><span>{split?seconds(split.pause):row.bounds&&!row.bounds.recorded?t('范围','Range'):'—'}</span>
          <span>{split?seconds(Math.round(row.ms!)-Math.round(split.pause)):row.bounds&&!row.bounds.recorded?t('范围','Range'):'—'}</span>
          <span aria-hidden="true">{split && row.ms!=null && <i style={{width:100*row.ms/max+'%'}}><em style={{width:100*split.pause/row.ms+'%'}}/></i>}</span>
        </button>;
      })}
    </div>
    {compare && <small>{t('用时下方为个人中位数，优先使用相同局面，其次为同类或同阶段。','Medians below times use matching cases, then similar starts or the same stage.')}</small>}
    <details className="rr-method">
      <MoreToggle as="summary" animate={false}>{t('停顿与转动为估算值，查看计算依据','* Estimated pauses and turning time')}</MoreToggle>
      <p>{review.median && review.threshold?t(
        `本局可靠转动间隔中位数为 ${seconds(review.median)} 秒。间隔达到 ${seconds(review.threshold)} 秒（中位数的 3 倍和 0.250 秒取较大值）时，超出正常间隔的部分计入停顿。其余计入转动。`,
        `Median reliable interval: ${seconds(review.median)} s. For gaps ≥ ${seconds(review.threshold)} s (3 times the median or 0.250 s, whichever is larger), only the excess over the median counts as a pause. The remainder counts as turning.`)
        :t('可靠间隔少于 8 个，不估算停顿。','Fewer than 8 reliable gaps. No split estimated.')}</p>
      <p>{t('衔接停顿不能直接等同于识别用时。转动间隔可能包含观察、换手和转体。HTM 将同一面的连续转动合并，半圈计 1 步。跨段合并计入起始段，解法对比则从本段独立计步。','Entry pauses do not measure recognition directly. Gaps may include recognition, regrips and rotations. HTM combines consecutive same-face turns. A half turn is one move. Merged moves belong to their starting stage. Comparisons count each line independently.')}</p>
      <p>{t('F2L 合计只统计十字之后的前两层用时。各对参考解从各自真实起点计算，不能相加作为整段最优步数。','F2L excludes the cross. Each pair starts from its own recorded position. Pair references cannot be summed to find an overall optimum.')}</p>
    </details>
    {review.rows.some(r=>r.split?.grouped && !r.split.recordedMs) && <small className="rr-limits">
      {review.rows.filter(r=>r.split?.grouped && r.match!=='block' && !r.split.recordedMs).map(r=>stageTitle(r,t)).join(t('、',', '))}
      {t(' 按同一时间戳合并计算，仅估计整段停顿与转动。',' — grouped timestamps. Only aggregate intervals are estimated.')}</small>}
    {review.rows.filter(r=>r.bounds||r.split?.recordedMs).map(r=><small key={r.label} className="rr-limits">
      {stageTitle(r,t)}　{clockNote(r,t)} {timingReading(r,t)}</small>)}
    {review.rows.some(r=>!r.split && !r.bounds && r.ms!=null) && <small className="rr-limits">{review.rows.filter(r=>!r.split&&!r.bounds&&r.ms!=null&&r.match!=='block').map(r=>stageTitle(r,t)).join(', ')}
      {t(' 缺少可靠的连续时间戳，暂不拆分用时。',' has insufficient timing evidence for an interval split.')}</small>}
    {review.rows[0].first===1 && review.rows[0].last===1 && review.rows[0].ms==null &&
      <small className="rr-limits">{t('首步即完成该阶段，无法单独计时。','The first turn completed the stage. No separate timing interval is available.')}</small>}
    {review.partial && !review.rows.some(r=>r.split?.recordedMs || r.bounds?.recorded) && !(review.rows[0].last===1 && review.rows.slice(1).every(r=>r.ms!=null)) && <small className="rr-limits">{t('部分阶段缺少独立计时或可靠边界，仅显示可核实的数据。','Some intervals or boundaries are unavailable. Only verified data is shown.')}</small>}
    {!!review.free && <small className="rr-limits">{t(`十字完成时已有 ${review.free} 对入槽。`,`${review.free} pairs solved with the cross.`)}</small>}
    {!!review.skipped.length && <small className="rr-limits">{t('跳过阶段 ','Skipped ')}{review.skipped.join(', ')}</small>}
    <ReviewSources review={review} report={report} update={value=>{setRefreshed(prev=>({base:initial,value,version:(prev?.version??0)+1}));setLabel(value.focus);}}/>
    {!!review.windows?.length && <ReviewHistory windows={review.windows}/>}
    <div ref={detail} className="rr-inspect">
      <Inspection key={current.label+(refreshed?.version??0)} row={current} report={report} onReplay={onReplay}/>
    </div>
    {!!picks.length && <details className="rr-session">
      <MoreToggle as="summary" animate={false}>{t('整局训练计划（15 分钟）','15-minute practice plan')}</MoreToggle>
      {picks.map((r,i)=><button className="rr-task" type="button" key={r.label} onClick={()=>{select(r);detail.current?.scrollIntoView({block:'start'});}}>
        <strong>{minutes[i]} {t('分钟','min')}</strong><span>{stageTitle(r,t)}　{trainingCopy(r,t).title}</span><ChevronRight size={15}/>
      </button>)}
      <p>{t('最后 3 分钟换新打乱做完整还原。比较练前练后各至少 3 局同类局面的表现，同时核对失误次数。','Use fresh scrambles for the last 3 minutes. Compare at least 3 matching solves before and after, including errors.')}</p>
    </details>}
  </section>;
}

function Inspection({row,report,onReplay}:Pick<Props,'report'|'onReplay'>&{row:ReviewRow}){
  const t=useT();
  const {origin,summary}=report;
  const stage=summary.stages.find(s=>s.label===row.label);
  const [line,setLine]=useState(['transition','recognition','execution'].includes(row.training)?row.lines[0]:compareLine(row));
  const [step,setStep]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [loop,setLoop]=useState(false);
  const [speed,setSpeed]=useState(1);
  const [drill,setDrill]=useState(false);
  const {split,baseline,continuation,correction}=row;
  const moves=line.alg.split(' ');
  const end=moves.length;
  const candidate=line.kind==='original'?compareLine(row):line;
  const compare=candidate.kind!=='original' && candidate.alg!==row.lines[0].alg;
  const name=stageTitle(row,t);
  const mark=row.match==='redundant'?stage?.retrace:undefined;
  const useShorter=mark && (line.kind==='shorter'||line.kind==='original' && row.training==='retrace');
  const goal=compare && !useShorter && (line.kind!=='original'||row.training==='routes')?'routes':
    row.training==='transition' && stage?.clips?.some(c=>c.kind==='transition')?'transition':
    row.training==='recognition'?'recognition':'execution';
  const copy=trainingCopy(useShorter?{...row,training:'retrace'}:goal==='routes' && stage && (row.slot || stage.formula)
    ?{...row,keepOriginal:false,training:'routes',correction:candidate.kind==='shorter'?row.correction:undefined}:row,t);
  const compared=useMemo(()=>{
    if(goal!=='routes')return;
    return practicePair(row,candidate);
  },[goal,row,candidate]);
  useEffect(()=>{
    if(!playing)return;
    const id=setTimeout(()=>{
      if(step<end)setStep(step+1);
      else if(loop)setStep(0);
      else setPlaying(false);
    },500/speed);
    return ()=>clearTimeout(id);
  },[playing,step,end,speed,loop]);
  function seek(n:number){setPlaying(false);setStep(n);}
  const pair=compared && JSON.stringify([compared.setup,compared.original,compared.reference]);
  const history=stage?.transfer?.filter(item=>item.role==='recorded').flatMap(row=>row.goals??[]).filter(g=>g.goal!=='routes'||g.pair===pair)??[];
  const recorded=history.find(g=>g.variant==='recorded'), reference=history.find(g=>g.variant==='reference');
  const balanced=recorded && reference && recorded.attempts===reference.attempts && recorded.attempts>=5 &&
    Math.min(recorded.correct,reference.correct)>=3 && recorded.medianMs!=null && reference.medianMs!=null;
  const suggested=compareLine(row);
  const difference=row.localTurns-candidate.htm;
  const [more,setMore]=useState(false);
  const alternatives=row.lines.filter((l,i)=>!i||l.alg!==row.lines[0].alg);
  const detail=slotName(row,t);
  const sub=row.slot==='FR'?t('右前槽','Front right slot'):row.slot?t(`${detail}槽，演示时转到右前方`,`${detail} slot shown at front right`):
    row.caseName==='AUF'?'':row.label==='OLL'?t('顶层色向','Last layer orientation'):row.label==='PLL'?t('顶层排列','Last layer permutation'):'';
  return <>
    <div className="rr-section-title"><h3>{name} {row.slot&&!row.displaced?'F2L ':''}{row.displaced?caseReading(row,t):caseLabel(row)}</h3>
      <span className="rr-status">{formulaStatus(row,t)}</span></div>
    {sub && <small>{sub}</small>}
    {row.displaced && <p>{t(`按演示视角，目标角块在 ${row.displaced.corner}，底色朝 ${row.displaced.down}。目标棱块在 ${row.displaced.edge}，前面色朝 ${row.displaced.front}。`,
      `In this view the corner is at ${row.displaced.corner} with the bottom colour on ${row.displaced.down}. The edge is at ${row.displaced.edge} with the front colour on ${row.displaced.front}.`)}</p>}
    {correction && <p>{correctionReading(row,t)}</p>}
    {(row.proof || row.candidates || row.continuation || row.finalAuf || row.mirrorExecution) && <small className="rr-limits">{executionReading(row,t)}</small>}
    {row.combined && <small className="rr-limits">{t('识别的是起始局面，用时包含整个末层。','Identified from the starting position. Timing covers the entire last layer.')}</small>}
    {(row.bounds||split?.recordedMs) && <p>{clockNote(row,t)} {timingReading(row,t)}</p>}
    {mark && <p>{t(`第 ${mark.first}–${mark.last} 次转动后，魔方回到这段转动前的局面。`,`Turns ${mark.first}–${mark.last} return the cube to the previous position.`)}</p>}
    {row.pattern && <small className="rr-limits">{row.pattern.basis==='case'?t('同局面','Same case'):row.pattern.basis==='layout'?t('同类起点','Similar start'):t('同阶段','Same stage')}
      {t(` ${row.pattern.count} 局中，${row.pattern.entryCount} 局出现衔接停顿，${row.pattern.insideCount} 局出现段内停顿。`,
        ` in ${row.pattern.count} solves: ${row.pattern.entryCount} entry pauses and ${row.pattern.insideCount} with internal pauses.`)}</small>}
    {difference>0 && <p>{t(`从相同起点完成本段，可少 ${difference} HTM。`,`This stage can be completed in ${difference} fewer HTM from the same setup.`)}
      {candidate.sameEnd?t('结束局面与原解相同。','Same end state.'):candidate.losesPair?t('会失去原解同时完成的配对。','Loses a pair solved by the original.'):t('其余色块位置会改变。','Other pieces change position.')}</p>}
    {drill && stage && mark?<ReplayRouteCoach first={row.first} plan={mark} owner={origin?.owner} scramble={origin?.recording?.scramble}
      onExit={()=>setDrill(false)} slot={row.slot} coach={{heading:name,advice:copy.action,review:{label:row.label,kind:'retrace',clip:undefined,comparison:undefined}}}/>:
    <>
    <div className="rr-compare">
      <VisualCube local size={132} view="iso" scheme={visualCubeSchemeForOrientation('')}
        setup={[row.setup,...moves.slice(0,step)].join(' ')} alt={name+' '+step+'/'+end}/>
      <div className="rr-sequences">
        {alternatives.filter(l=>more||l===suggested||l.kind==='original').map(l=><button key={l.kind} type="button" className="rr-sequence" data-line={l.kind} aria-pressed={l===line}
          onClick={()=>{setLine(l);seek(0);}}>
          <span>{l===line && <Check size={14} aria-hidden/>}{referenceName(l.kind,t)}　{l.htm} HTM
            {l.kind==='original' && row.last-row.first+1!==l.htm && t(`，${row.last-row.first+1} 次记录`,`, ${row.last-row.first+1} records`)}
            {l.kind!=='original' && l.htm!==row.localTurns && ' ('+(l.htm>row.localTurns?'+':'')+(l.htm-row.localTurns)+')'}</span>
          <code dir="ltr">{l.alg.split(' ').map((m,i)=><span key={i} aria-current={l===line&&i===step-1?'step':undefined}
            className={l.kind==='original' && ((mark && row.first+i>=mark.first && row.first+i<=mark.last) ||
              (correction && i>=correction.offset && i<correction.offset+correction.count))?'rr-redundant':undefined}>{m}</span>)}</code>
        </button>)}
        {alternatives.some(l=>l!==suggested && l.kind!=='original') && <button className="rr-more" type="button" aria-expanded={more}
          onClick={()=>{if(more && line!==suggested && line.kind!=='original'){setLine(suggested);seek(0);}setMore(!more);}}>
          {more?t('收起其他解法','Hide alternatives'):t('其他参考解','Other solutions')}</button>}
      </div>
    </div>
    {origin?.recording && <ReviewIntervals row={row} recording={origin.recording} median={report.review?.median} threshold={report.review?.threshold} active={line.kind==='original'?step:-1}
      onSeek={n=>{setLine(row.lines[0]);seek(n);}}/>}
    <div className="rr-controls rr-actions">
      <button className="rr-action" type="button" disabled={!step} aria-label={t('上一步','Previous')} onClick={()=>seek(step-1)}><ChevronLeft size={17}/></button>
      <output>{step} / {end}</output>
      <button className="rr-action" type="button" disabled={step===end} aria-label={t('下一步','Next')} onClick={()=>seek(step+1)}><ChevronRight size={17}/></button>
      <button type="button" className="rr-action" aria-label={playing?t('暂停','Pause'):t('播放','Play')} onClick={()=>{if(step===end)setStep(0);setPlaying(!playing);}}>
        {playing?<Pause size={15}/>:<Play size={15}/>}</button>
      <button type="button" className="rr-action" aria-pressed={loop} onClick={()=>setLoop(!loop)}>{t('循环','Loop')}</button>
      <button type="button" className="rr-action" aria-label={t('切换播放速度','Change speed')} onClick={()=>setSpeed(speed===1?0.5:speed===0.5?2:1)}>{speed}×</button>
      {correction && <button type="button" className="rr-action"
        onClick={()=>{setLine(row.lines[0]);seek(correction.offset);}}>
        {t('定位到多余转动','Show extra turns')}</button>}
      {continuation && <button type="button" className="rr-action"
        onClick={()=>{setLine(row.lines[0]);seek(continuation.after);}}>
        {t(`定位到 ${continuation.name}`,`Jump to ${continuation.name}`)}</button>}
    </div>
    {line.kind!=='original' && !line.sameEnd && difference<=0 && <small className="rr-limits">{t('完成本段后其余色块不同，下一阶段需重新观察。','Other pieces differ at the end. Reassess the next stage.')}</small>}
    {row.slot && row.lines.some(l=>l.kind==='slot' && l.htm===row.localTurns) && <small className="rr-limits">{t('与同槽最短参考解等长。','Same length as the restricted slot minimum.')}</small>}
    {row.slot && row.lines.some(l=>l.kind==='slot') && <small className="rr-limits">{t('同槽搜索保留十字和已完成槽位，不使用 D 层转动。','Same-slot search preserves the cross and solved slots, excluding D turns.')}</small>}
    {(row.label==='PLL' && row.caseName!=='AUF') || row.label==='OLL'?<small className="rr-limits">{t('按外层转动展开计步，包含前后顶层调整。公式库参考解仅限已验证的候选公式。','HTM includes both alignments after expansion to outer turns. Library results cover verified candidates only.')}</small>:null}
    {row.match==='block' && <small className="rr-limits">{t('按求解器选择的顺序逐对还原，未证明四对整体最优。','Sequential pair search does not prove a global optimum.')}</small>}
    <details className="rr-method"><MoreToggle as="summary" animate={false}>{t('起始打乱与分段数据','Setup and stage metrics')}</MoreToggle>
      <p>{t('从白顶绿前的还原状态开始。','Start solved with white up and green in front.')}</p><code dir="ltr">{row.setup}</code>
      {split && !split.recordedMs && <p>{t(`衔接停顿估计 ${seconds(split.entry)} 秒，执行中停顿估计 ${seconds(split.inside)} 秒。`,
        `Estimated pauses at entry ${seconds(split.entry)} s, during execution ${seconds(split.inside)} s.`)}
        {split.motion>0 && ' '+(1000*row.turns/split.motion).toFixed(2)+' '+t('估计 TPS','estimated TPS')}</p>}
      {baseline && <p>{baseline.metric==='recognitionMs'?t('起手前','Before execution'):t('执行','Execution')}
        {t(`同类 ${baseline.count} 局中位数 ${seconds(baseline.ms)} 秒，本局相差 ${baseline.delta>0?'+':''}${seconds(baseline.delta)} 秒。`,
          ` median ${seconds(baseline.ms)} s across ${baseline.count} matching solves, difference ${baseline.delta>0?'+':''}${seconds(baseline.delta)} s.`)}</p>}
      {origin?.recording && row.ms!=null && <div className="rr-actions"><button className="rr-action" type="button" onClick={()=>onReplay(row,row.first,row.last)}>{t('回看本段实录','Replay recording')}</button></div>}
    </details>
    {split && !split.grouped && !split.recordedMs && split.at>1 && split.longest>0 && origin?.recording &&
      <button type="button" className="rr-gap-link" onClick={()=>onReplay(row,Math.max(1,split.at-2),Math.min(report.review!.records,split.at+1))}>
        <Play size={14}/>{t(`第 ${split.at-1}–${split.at} 次转动间隔 ${seconds(split.longest)} 秒`,`Turns ${split.at-1}–${split.at}: ${seconds(split.longest)} s apart`)}</button>}
    <div className="rr-drill"><strong>{copy.title}</strong><p>{copy.action}</p>
      <div className="rr-actions">
        {useShorter && <button type="button" className="rr-time-primary rr-action" onClick={()=>{setPlaying(false);setDrill(true);}}>{t('跟练精简路线','Practise reduced solution')}</button>}
        {!useShorter && origin && stage && (stage.fingerprint||stage.formula) && <StagePractice stage={stage} origin={origin} goal={goal} compared={compared} executionCase={row.executionCase}
          actionLabel={goal==='routes'?t('交替练两条路线','Practise both solutions'):goal==='transition'?t('练习衔接','Practise transition'):
            goal==='recognition'?t('练习顶层调整','Practise alignment'):t('练习本段','Practise execution')}/>}
        {row.label==='Cross' && <AppLink href="/alg/3x3/cross" className="site-assistant-action">{t('练习十字','Practise cross')}</AppLink>}
        <details className="rr-plan"><MoreToggle as="summary" animate={false}>{t('训练安排','Training plan')}</MoreToggle>
          <p>{copy.plan}</p></details>
      </div>
      <GuidedResults goals={history}/>
      {stage?.transfer?.filter(item=>item.role==='recorded').map(item=>{
        const trend=item.comparison && transferReading(item.comparison,copy=>t(copy.zh,copy.en));
        return <p key={item.set+'-'+item.caseId}>{t('新打乱复测','Fresh solves')} {item.name} {item.count}
          {trend?' '+trend:item.count<3?t('，样本不足，暂不判断改善。','. Too few samples to assess progress.'):
            item.medianMs==null?'':t(`，${item.signal==='recognitionMs'?'起手前':'执行'}中位数 ${seconds(item.medianMs)} 秒。`,
              `, median ${item.signal==='recognitionMs'?'entry':'execution'} ${seconds(item.medianMs)} s.`)}</p>;
      })}
      {balanced && <p>{reference.correct>=recorded.correct && reference.medianMs!<recorded.medianMs!
        ?t('这条参考解正确率未降低且用时中位数更短，换新打乱复测。','This reference was faster without losing accuracy. Retest on fresh scrambles.')
        :t('现有训练成绩支持先保留原解。','Keep the original for now based on practice results.')}</p>}
    </div>
    </>}
  </>;
}
