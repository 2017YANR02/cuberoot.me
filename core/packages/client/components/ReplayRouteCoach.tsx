'use client';

import MoreToggle from './MoreToggle';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { pairStarts, type VerifiedRetrace, wholeSolveCoaching } from '@cuberoot/timer-ui/reconstruct/replay-coaching';
import { useT } from '@/hooks/useT';
import { visualCubeSchemeForOrientation } from '@/lib/cube-orientation';
import { practiceMark, recordPractice } from '@/lib/replay-coach-history';
import type { TurnResult } from '@/lib/replay-retrace';
import { VisualCube } from './VisualCube';

const DeviceCheck=dynamic(()=>import('./ReplayRouteCheck'),{ssr:false});
type Mode='home'|'review'|'drill'|'device'|'result';

export default function ReplayRouteCoach({coach,plan,owner,scramble,first,slot,onExit}:{
  onExit?:()=>void;coach:Pick<ReturnType<typeof wholeSolveCoaching>,"heading"|"advice"|"review">;plan:VerifiedRetrace;owner?:string;scramble?:string;first:number;slot?:string;
}){
  const t=useT();
  const [mode,setMode]=useState<Mode>(onExit?'drill':'home');
  const [step,setStep]=useState(0);
  const [result,setResult]=useState<TurnResult>();
  const [device,setDevice]=useState(false);
  const [saved,setSaved]=useState(true);
  const [previous,setPrevious]=useState<TurnResult>();
  const region=useRef<HTMLElement>(null);
  const primary=useRef<HTMLButtonElement>(null);
  const {shorter,original,setup,group}=plan;
  const offset=plan.first-first,count=plan.last-plan.first+1;
  const review=mode==='review',home=mode==='home',drill=mode==='drill',finished=mode==='result';
  const line=review?original.slice(offset,offset+count):shorter;
  const complete=step===line.length;
  const success=result==='clean';
  const join=Math.max(0,offset-1);
  const retry=finished && result==='return';
  const layout=plan.layout && pairStarts[plan.layout];
  const shown=retry?shorter.slice(0,join):review?[...original.slice(0,offset),...line.slice(0,step)]:drill?line.slice(0,step):finished && success?shorter:[];
  const figure=[setup,...shown].join(' ');
  useEffect(()=>{setPrevious(owner && group?practiceMark(owner,group)?.result:undefined);},[owner,group]);
  function change(next:Mode,index=0){
    if(next==='home' && onExit){onExit();return;}
    setMode(next);setStep(index);
    requestAnimationFrame(()=>{
      primary.current?.focus({preventScroll:true});
      region.current?.scrollIntoView?.({block:'nearest'});
    });
  }
  function finish(value:TurnResult,automatic:boolean){
    setResult(value);setDevice(automatic);
    if(value!=='uncertain' && owner && group && scramble){
      setSaved(recordPractice(owner,group,{at:Date.now(),source:scramble.trim().replace(/\s+/g,' '),result:value,device:automatic}));
      setPrevious(value);
    }
    change('result');
  }
  const heading=home?coach.heading:review?t('回看这段多余转动','Trace the return')
    :drill?complete?t('你能连续做完吗？','Could you finish without going back?'):t('照着局面，逐步跟练','Follow the shorter route')
    :!finished?t('用智能魔方核对','Check with a smart cube')
    :success?t('下一次，换个局面试试','Try a fresh scramble')
    :result==='uncertain'?t('这次无法确认','Could not verify this attempt')
    :result==='wrong'?t('段末局面不同','The final position differs'):t('拆开练习多余转动前后的动作','Practise the join separately');
  const advice=home?coach.advice:review?(complete?t('和这段开始前的局面完全相同。','The position matches the start of this sequence.'):
    t('逐步对照转动前后的色块位置。','Compare the stickers after each turn.'))
    :drill?complete?t('对照终点。以下选择只记录你的自评。','Check the ending position. Your response is a self-assessment.')
      :t('先确认第一步，再连做后续动作。','Plan the first turn, then connect the remaining moves.')
    :!finished?null:success && layout?t(`换新打乱，遇到「${layout.zh}」时，先确定第一步，再检查有没有多余转动。`,`Look for this setup on a fresh scramble: ${layout.en}. Plan the first turn and check for returns.`)
    :success?t('换新打乱，遇到同类局面时，先确定第一步，再检查是否还有多余转动。','On a fresh scramble, plan the first turn and check for returns in similar cases.')
    :result==='uncertain'?t('核对起始局面与连接。记录不完整或过短的反向转动不计入结论。','Check setup and connection. Missing data or brief reversals cannot confirm the result.')
    :result==='wrong'?t('重新核对起点和朝向，再逐步跟练。','Check the starting position and grip, then follow the steps again.')
    :!offset && layout && plan.layout==='edge-slotted'?t('找到槽内的棱块，慢做下方动作，跟住这条棱，再试完整路线。','Locate the edge in the slot. Track it through these turns before trying the full route.')
    :t('先把下方动作连起来，再试完整路线。','Link the moves below, then try the complete route.');
  const excerpt=retry?shorter.slice(join,offset+3):shorter.slice(0,3);
  const visible=drill||review?line:excerpt;
  const caption=home?slot && /^F[1-4]$/.test(coach.review?.label??'')?t(`第 ${coach.review!.label[1]} 对起点，目标槽在右前方`,`Pair ${coach.review!.label[1]}, slot at front right`):t('起始局面','Starting position'):finished && success?t('完成局面','End position')
    :drill||review?t(`${review?'多余转动':'跟练'}　${step} / ${line.length}`,`${review?'Recorded':'Drill'}　${step} / ${line.length}`)
    :retry && join?t('衔接前的局面','Before the join'):t('重新摆好起点','Restore the setup');
  const grip=slot?t('目标槽已转到右前方','Target slot at front right'):t('按图示朝向练习','Use the grip shown');
  const main=(text:string,fn:()=>void)=><button ref={primary} type="button" className="rr-action rr-time-primary" onClick={fn}>{text}</button>;
  const back=<button type="button" className="rr-action" onClick={()=>change('home')}>{t('返回','Back')}</button>;
  const start=()=>change('drill');
  const verify=<button type="button" className="rr-action" onClick={()=>change('device')}>{t('智能魔方核对','Check with cube')}</button>;
  return <section className="rr-coach rr-direct" ref={region} aria-label={t('本局重点','Solve focus')}>
    <h3>{heading}</h3>
    {advice && <p>{advice}</p>}
    <div className="rr-position">
      <VisualCube local size={144} view="iso" scheme={visualCubeSchemeForOrientation('')} setup={figure} alt={caption}/>
      <div className="rr-position-info">
        <strong aria-live="polite">{caption}</strong>
        {!(finished&&success) && <div className="rr-tokens" dir="ltr">
          {visible.map((m,i)=><code key={i} aria-current={i===(drill||review?step-1:0)?'step':undefined}>{m}</code>)}
          {!review&&!drill && visible.length<shorter.length && <span>…</span>}
        </div>}
        <small>{(review||drill)&&!complete?t('下一步 ','Next ')+line[step]:home && layout?t(layout.zh,layout.en):grip}</small>
      </div>
    </div>
    {mode==='device' && <ReplayRouteDeviceSetup setup={setup}/>}
    {mode==='device'?<DeviceCheck plan={plan} onResult={r=>finish(r,true)} onClose={start}/>:
      <div className="rr-actions">
        {home?<>{main(t(`跟练这 ${shorter.length} 步`,`Practise ${shorter.length} turns`),start)}
          <button type="button" className="rr-action" onClick={()=>change('review')}>{t(`看原来的 ${count} 步`,`Review ${count} turns`)}</button></>
        :finished?<>{main(success?t('回到复盘','Back to review'):t('重新跟练','Try again'),()=>success?change('home'):start())}
          {!success && back}</>
        :drill&&complete?<>{main(t('已连做成功','Completed cleanly'),()=>finish('clean',false))}
          <button type="button" className="rr-action" onClick={()=>finish('return',false)}>{t('还有多余转动','Still retracing')}</button>
          {verify}{back}</>
        :<><button type="button" className="rr-action" disabled={!step} onClick={()=>change(mode,step-1)}>{t('上一步','Previous')}</button>
          {complete?main(t('开始跟练','Practise'),start):main(t('下一步','Next'),()=>change(mode,step+1))}
          {drill && join>=3 && !step && <button type="button" className="rr-action" onClick={()=>change('drill',join)}>{t('直达衔接','Jump to join')}</button>}
          {drill && verify}{back}</>}
      </div>}
    {drill && <ReplayRouteDeviceSetup setup={setup}/>}
    {finished && <small role="status">{device?t('智能魔方核对','Cube check'):t('手动自评','Self-assessment')}
      {!saved && t('，设备存储不可用',' — local storage unavailable')}</small>}
    {home && previous && <small>{previous==='clean'?t('已练过，下一次用新打乱检验。','Practised. Check it on a fresh scramble.'):
      t('上次未连做成功，先练多余转动前后的动作。','Start with the join that was difficult last time.')}</small>}
  </section>;
}

function ReplayRouteDeviceSetup({setup}:{setup:string}){
  const t=useT();
  return <details className="rr-setup"><MoreToggle as="summary">{t('起始打乱','Starting scramble')}</MoreToggle>
    <p>{t('白顶绿前，从还原状态开始。','Start solved, white up and green in front.')}</p><code dir="ltr">{setup}</code></details>;
}
