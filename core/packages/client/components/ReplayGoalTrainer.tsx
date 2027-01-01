'use client';

import MoreToggle from '@/components/MoreToggle';
import dynamic from 'next/dynamic';
import { reviewCamera } from '@cuberoot/timer-ui/reconstruct/replay-view';
import { useEffect, useRef, useState } from 'react';
import type { AlgCase } from '@cuberoot/shared/alg';
import { useT } from '@/hooks/useT';
import { goalLabels, returnToTrainingReplay, type GuidedDrill, type PracticeRole } from '@/lib/replay-training-session';
import { loadLibrarySource } from '@/lib/alg-library-cache';
import { useBluetoothCube } from '@/lib/bluetooth';
import type { MoveClockSample } from '@cuberoot/shared/smart-cube/move-clock';
import { routeAssessment, type RouteAttempt, practiceTimes, measuredTransition, measuredTurnSpan, storeGuidedSample } from '@/lib/replay-guided-practice';
import { caseKey } from '@/lib/trainer-case-key';
import { ReplayPracticeCube } from './ReplayPracticeCube';
import { inPracticeSlot, inViewerGrip } from '@/lib/replay-practice-view';
import type { F2lSlotId } from '@cuberoot/shared/timer/reconstruct/f2l-slots';
import './replay-reply.css';

const Player = dynamic(() => import('./AlgPlayer'), {ssr:false});
const aufs = ['', 'U', 'U2', "U'"];
type Attempt = {startedAt:number; tick:number; adjustment:number; connected:boolean};

export default function ReplayGoalTrainer({owner, set, caseId, session}: {owner:string; set:string; caseId:number;
  session:{id:string; role:PracticeRole; scope:string; returnPath:string; slot?:F2lSlotId; drill:GuidedDrill}}) {
  const t = useT(), drill = session.drill, goal = drill.goal;
  const [item, setItem] = useState<AlgCase>();
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [attempt, setAttempt] = useState<Attempt>();
  const active = useRef<Attempt | undefined>(undefined);
  const turns = useRef<{clocks:MoveClockSample[]; moves:string[]; valid:boolean}>({clocks:[],moves:[],valid:false});
  const [macRequest, setMacRequest] = useState<{device:string; finish:(value:string|null)=>void}>();
  const [mac, setMac] = useState('');
  const cube = useBluetoothCube({
    shareConnection: true,
    allowSimulated:false,
    onNeedMac:(device)=>new Promise(resolve=>{setMac('');setMacRequest({device,finish:resolve});}),
    onConnectionEvent:event=>{if(event.kind!=='reconnected') turns.current.valid=false;},
    onMove:(move,ts,_faces,metadata,clock)=>{
      const run=active.current, stream=turns.current;
      if (!run || !stream.valid || ts<run.tick) return;
      if (!clock || metadata?.estimatedTime || metadata?.futureHistory) {stream.valid=false;return;}
      stream.clocks.push(clock);
      stream.moves.push(move);
    },
  });
  const [completed, setCompleted] = useState(0);

  const guided=goal==='transition' || goal==='execution';
  const [round,setRound]=useState<RouteAttempt[]>([]);
  const angles=useRef<number[]>([]);
  const slow=goal==='transition'?5:3;
  const limit=goal==='routes'||goal==='transition'?10:goal==='recognition'?8:5;
  const done=round.length===limit;
  const assessment=goal==='routes'?routeAssessment(round):undefined;
  const pair=goal==='routes'?JSON.stringify([drill.setup,drill.original,drill.reference]):undefined;
  const results=round.map(r=>r.correct);
  const normalCorrect=results.slice(slow).filter(Boolean).length;
  const [feedback, setFeedback] = useState('');
  useEffect(()=>{
    let live = true;
    setLoadError(false);
    loadLibrarySource('3x3',set).then(file=>{
      const found=file.cases.find(c=>c.id===caseId);
      if(live){setItem(found);setLoadError(!found);}
    }).catch(()=>{if(live)setLoadError(true);});
    return ()=>{live=false;};
  },[set,caseId,retry]);
  const route = goal==='routes' ? completed%2===0?'recorded':'reference' : 'case';
  const librarySetup = item?.algs[0]?.[0]?.setup || item?.setup;
  const setup = drill.setup || (librarySetup && inPracticeSlot(librarySetup, session.slot));
  const line = route==='reference' ? drill.reference : drill.original || inPracticeSlot(item?.algs[0]?.[0]?.alg ?? '', session.slot);
  const [stepping, setStepping] = useState(false);
  const [step, setStep] = useState(0);
  const viewSetup = [(drill.whiteBottom || !drill.setup) && 'z2', setup, aufs[attempt?.adjustment ?? 0]].filter(Boolean).join(' ');
  const shownLine = line && inViewerGrip(line, session.slot);
  function start() {
    if(active.current || !item) return;
    if(goal==='recognition' && !angles.current.length)angles.current=[0,1,2,3];
    const adjustment=goal==='recognition'?angles.current.splice(Math.floor(Math.random()*angles.current.length),1)[0]:0;
    const next={connected:cube.status.connected,startedAt:Date.now(),tick:performance.now(),adjustment};
    turns.current={clocks:[],moves:[],valid:cube.status.connected && goal!=='recognition'};
    setStepping(false); setStep(0); active.current=next; setAttempt(next); setFeedback('');
  }
  function finish(correct:boolean) {
    const current=active.current;
    if(!current || !item || !setup) return;
    active.current=undefined;
    const ms=Math.max(1,Math.round(performance.now()-current.tick));
    const stream=turns.current;
    const times=practiceTimes(stream.clocks);
    const split=goal==='transition' && stream.valid && correct
      ? measuredTransition(drill.original,drill.entryAfter,stream.moves,times):undefined;
    const ok=storeGuidedSample(set,{goal,pair,variant:route,i:completed+1,caseKey:caseKey(item),caseName:item.name,
      ms,deviceEntryMs:split?.deviceEntryMs,
      turnSpan:goal==='transition'?split?.turnSpan:stream.valid?measuredTurnSpan(times):undefined,
      scramble:[setup,aufs[current.adjustment]].filter(Boolean).join(' '),penalty:correct?'ok':'DNF',
      practiceSample:{id:crypto.randomUUID(),startedAt:current.startedAt,owner,clock:'guided-manual',
        conditions:JSON.stringify([goal,route,setup]),replay:{scope:session.scope,role:session.role}}});
    setAttempt(undefined);
    if(ok) {
      setCompleted(n=>n+1);
      setRound(rows=>[...rows,{ms,correct}]);
    }
    if(!ok && goal==='recognition')angles.current.push(current.adjustment);
    const answer = goal==='recognition' && !correct ? ' '+(aufs[(4-current.adjustment)%4] || t('原位','Aligned')) : '';
    const timing=goal!=='transition' || !correct ? '' : split
      ? t(` 执行前 ${(split.deviceEntryMs/1000).toFixed(3)} 秒（智能魔方）`,` Entry ${(split.deviceEntryMs/1000).toFixed(3)} s (smart cube)`)
      : current.connected?t(' 转动记录无法确认衔接，仅保留手动总用时。',' Could not verify the transition. Only the manual total was saved.'):
        t(' 手动计时仅记录总用时。',' Manual timing records only the total.');
    setFeedback(ok ? t(correct?'正确':'未完成或答错',correct?'Correct':'Missed')+' '+(ms/1000).toFixed(3)+' s'+answer+timing
      : t('未能保存成绩，请检查设备存储。','Could not save the attempt. Check device storage.'));
  }
  return <section className="replay-reply rr-panel rr-guided" data-no-timer aria-label={t('复盘专项练习','Guided replay practice')}>
    <header><h3>{item?.name}&ensp;{t(goalLabels[goal].zh,goalLabels[goal].en)}{drill.sourceStage && ' '+drill.sourceStage+' '+(session.slot ?? '')}</h3></header>
    {loadError ? <button className="rr-action" type="button" onClick={()=>setRetry(n=>n+1)}>{t('重新加载公式','Reload case')}</button> : !item ? <p role="status">{t('正在加载公式…','Loading case…')}</p> : setup ? <>
      <p>{goal==='recognition'?t('记住原位。开始后，选择让顶层回到原位的调整。','Study this orientation. Start, then choose the adjustment that restores it.')
        : goal==='transition'?t('按起始打乱摆好魔方。从上一段末尾连做，完成后再记录。连接智能魔方并按原解转动，可自动测量执行前用时。','Set up the scramble and link both stages without stopping. Record the result at the end. Follow the recorded turns with a connected cube to measure entry automatically.')
        : goal==='routes'?t('从同一起点交替练原解和参考解，每轮记录正确情况和用时。','Alternate the recorded and reference routes from this position. Mark each result and time.')
        : t('按打乱摆好起始状态。开始后连续完成公式，再标记结果。','Set up the fixed position. Start, execute the algorithm without pausing and mark the result.')}</p>
      {!guided && <p aria-live="polite" className="rr-practice-progress">
        {!done?t(`第 ${round.length+1}/${limit} 次`,`Attempt ${round.length+1}/${limit}`):
          assessment?<>{[assessment.original,assessment.reference].map((v,i)=><span key={i}>{i?t(' 参考解 ',' Reference '):t('原解 ','Recorded ')}
            {v.correct}/5 {v.median!=null && t(`中位数 ${(v.median/1000).toFixed(3)} 秒`,`median ${(v.median/1000).toFixed(3)} s`)}</span>)}
          <br/>{assessment.choice==='insufficient'?t('每条路线至少正确 3 次再比较。','Get at least 3 correct on each route before comparing.'):
            assessment.choice==='reference'?t('参考解用时中位数更短且正确率未降低，换新打乱复测。','The reference was faster without lower accuracy. Retest on fresh scrambles.'):
              t('本轮没有证据支持换公式，先保留原解。','Keep the original based on this round.')}</>:
          t(`顶层调整正确 ${round.filter(a=>a.correct).length}/8 次。`,`Alignment correct on ${round.filter(a=>a.correct).length}/8 trials.`)}
      </p>}
      {guided && <p className="rr-practice-progress" aria-live="polite">{!done
        ? <><strong>{t(`第 ${results.length+1}/${limit} 次`,`Attempt ${results.length+1}/${limit}`)}</strong>&ensp;{results.length>=slow
          ? t('按平时速度连做，保持准确。','Use your normal speed and check accuracy.')
          : goal==='transition' ? t('放慢速度，提前找到目标角块和棱块。','Slow down and track the next corner and edge.')
          : t('慢做原解，保持转动连续。','Execute slowly and keep the turns continuous.')}</>
        : <><strong>{t(`慢速正确 ${results.slice(0,slow).filter(Boolean).length}/${slow}，常速正确 ${normalCorrect}/${limit-slow}。`,
          `Slow ${results.slice(0,slow).filter(Boolean).length}/${slow} correct, normal ${normalCorrect}/${limit-slow} correct. `)}</strong>
          {normalCorrect===limit-slow ? t('换新打乱，比较同类局面的起手前和执行用时，练前练后各至少 3 局。','Try fresh scrambles. Compare entry and execution in at least three matching solves before and after practice.')
            : t('常速还有失误，先逐步核对原解，再练一轮。','Check the recorded moves step by step before repeating at normal speed.')}</>}</p>}
      <div className="rr-practice-demo">{stepping && line ? <Player puzzle="3x3" set="" setup={viewSetup} alg={line} sceneRot={reviewCamera(session.slot,set)}
        size={200} moveDurationMs={450} interactionMode="none" hideResetView onStepChange={setStep}/> :
        <ReplayPracticeCube setup={viewSetup} slot={session.slot} set={set} size={160} alt={t('当前练习的魔方状态','Current practice position')}/>}
      {goal!=='recognition' && line && !attempt && <div className="rr-actions"><button className="rr-action" type="button" aria-pressed={stepping}
        onClick={()=>{setStep(0);setStepping(!stepping);}}>{stepping?t('收起逐步跟练','Close walkthrough'):t('逐步跟练','Step through')}</button></div>}
      </div>
      {goal!=='recognition' && <><details><MoreToggle as="summary">{t('起始打乱','Starting scramble')}</MoreToggle><code>{inViewerGrip(setup, session.slot) ?? setup}</code></details>
        {line && <p>{route==='reference'?t('参考解','Reference'):route==='recorded'?t('原解','Recorded'):t('练习路线','Practice moves')}{session.slot && shownLine && t('（当前视角）',' (as viewed)')}&ensp;<code>{(shownLine ?? line).split(/\s+/).map((m,i)=><span key={i}>{i>0?' ':''}{drill.entryAfter===i && <b> | </b>}{stepping && step===i+1 ? <strong aria-current="step"><u>{m}</u></strong> : m}</span>)}</code>
          {route==='recorded' && drill.recordedTurns!=null && ' '+drill.recordedTurns+' HTM'}
          {route==='reference' && drill.referenceTurns!=null && ' '+drill.referenceTurns+' HTM'}
          {drill.entryAfter!=null && <small>{t(' ｜ 后进入目标段',' Target stage begins after |')}</small>}</p>}</>}
      {goal!=='recognition' && <details><MoreToggle as="summary">{t('智能魔方转动间隔','Smart cube turn intervals')}</MoreToggle>
        <p>{t('连接后记录首末转动用时和最长相邻转动间隔。','Connect to measure first-to-last turn time and the longest gap between turns.')}</p>
        <button className="rr-action" type="button" disabled={!!attempt} onClick={()=>cube.status.connected?cube.disconnect():void cube.connect().catch(()=>
          setFeedback(t('连接未完成，可继续手动计时。','Connection incomplete. Manual timing is available.')))}>
          {cube.status.connected?t('断开智能魔方','Disconnect cube'):t('连接智能魔方','Connect cube')}</button>
        {macRequest && <form onSubmit={e=>{e.preventDefault();macRequest.finish(mac.trim());setMacRequest(undefined);}}>
          <label>{macRequest.device} MAC <input value={mac} required onChange={e=>setMac(e.target.value)}/></label>
          <button type="submit">{t('确认','Confirm')}</button><button type="button" onClick={()=>{macRequest.finish(null);setMacRequest(undefined);}}>{t('取消','Cancel')}</button></form>}
      </details>}
      <div className="rr-actions">{done
        ? <button className="rr-action" type="button" onClick={()=>{setRound([]);setFeedback('');}}>{t(`再练 ${limit} 次`,`Repeat ${limit} attempts`)}</button>
        : !attempt ? <button className="rr-action rr-practice-start" type="button" onClick={start}>{t('开始本次练习','Start attempt')}</button> :
        goal==='recognition' ? aufs.map((auf,i)=><button className="rr-action" key={i} type="button" onClick={()=>finish((attempt.adjustment+i)%4===0)}>{auf || t('原位','Aligned')}</button>) :
          <><button className="rr-action rr-practice-start" type="button" onClick={()=>finish(true)}>{t('完成 正确','Finish correct')}</button>
          <button className="rr-action" type="button" onClick={()=>finish(false)}>{t('记为失误','Mark missed')}</button></>}</div>
      <small>{t('手动计时','Manual timing')}&ensp;{t('本次已记','Attempts saved')} {completed}</small>
    </> : <p role="status">{t('该情况缺少经确认的起始状态。','A verified starting position is unavailable for this case.')}</p>}
    {feedback && <p role="status">{feedback}</p>}<div className="rr-actions"><button className={done ? 'rr-action rr-practice-start' : 'rr-action'} type="button" onClick={()=>returnToTrainingReplay(session.id,session.returnPath)}>{t('回到本局复盘','Return to this solve')}</button></div>
  </section>;
}
