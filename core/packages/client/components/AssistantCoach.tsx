'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {eventInfo} from '@cuberoot/shared/timer/types';
import {useT} from '@/hooks/useT';
import {getRolePreview} from '@/lib/auth-store';
import {readerIdentity} from '@/lib/assistant-reader-identity';
import {coachDatabase,coachReport,comparePractice,type PracticeBaseline} from '@/lib/assistant-coach';
import {events,type CoachEvent,type Preferences} from '@/lib/assistant-workspace';
import {restorePlan,savePlan} from '@/lib/assistant-coach-plan';
import AssistantCoachPractice,{CoachTimer} from './AssistantCoachPractice';
import MoreToggle from './MoreToggle';
import AppLink from './AppLink';

type WindowStats=PracticeBaseline['before'];

function useSeconds(){
  const t=useT();
  return (ms:number|null)=>ms===null?'—':!Number.isFinite(ms)?'DNF':(ms/1000).toFixed(2)+t(' 秒',' s');
}

function Measures({current,previous,retest=false,complete=true}:{
  current:WindowStats;previous?:WindowStats;retest?:boolean;complete?:boolean;
}){
  const t=useT();
  const seconds=useSeconds();
  const signed=(value:number,unit:string)=>(value>0?'+':'')+value+unit;
  const comparable=previous&&complete&&current.total===previous.total;
  const enough=comparable&&current.n>=5&&previous.n>=5;
  function change(now:number|null,before?:number|null){
    if(!enough||now==null||before==null||!Number.isFinite(now)||!Number.isFinite(before))return '—';
    // Compare at the same precision as the displayed times.
    const hundredths=(ms:number)=>Math.round(Number((ms/1000).toFixed(2))*100);
    const delta=hundredths(now)-hundredths(before);
    return (delta>0?'+':'')+(delta/100).toFixed(2)+t(' 秒',' s');
  }
  const rate=(s:WindowStats)=>Math.round(100*s.n/s.total);
  const solved=(s:WindowStats)=>s.total?<>{rate(s)}%<small>{s.n} / {s.total}</small></>:'—';
  return <table className="ax-measures" aria-label={retest?t('复测成绩对比','Retest comparison'):t('最近训练成绩','Recent training results')}>
    <thead><tr><th scope="col">{t('指标','Metric')}</th>
      <th scope="col">{retest?t('复测','Retest'):t('本组','Current')}</th>
      {previous&&<><th scope="col">{retest?t('基准','Baseline'):t('上组','Previous')}</th><th scope="col">{t('变化','Change')}</th></>}
    </tr></thead>
    <tbody>
      {(['median','ao5','spread'] as const).map(key=><tr key={key}>
        <th scope="row">{key==='median'?t('中位数','Median'):key==='spread'?t('标准差','Std. dev.'):'Ao5'}</th>
        <td>{seconds(current[key])}</td>
        {previous&&<><td>{seconds(previous[key])}</td><td>{change(current[key],previous[key])}</td></>}
      </tr>)}
      <tr><th scope="row">{t('成功率','Solved')}</th><td>{solved(current)}</td>
        {previous&&<><td>{solved(previous)}</td><td>{comparable&&current.total
          ?signed(rate(current)-rate(previous),t(' 个百分点',' pp')):'—'}</td></>}
      </tr>
      {retest&&previous&&<tr><th scope="row">+2</th><td>{current.penalties}</td><td>{previous.penalties}</td>
        <td>{comparable?signed(current.penalties-previous.penalties,''):'—'}</td></tr>}
    </tbody>
  </table>;
}

type Database=Awaited<ReturnType<typeof coachDatabase>>;
export default function AssistantCoach({profile,owner,temporary,plan:current,onPlan:notify}:{
  profile:Preferences;owner:string;temporary:boolean;plan?:PracticeBaseline;onPlan:(plan?:PracticeBaseline)=>void;
}){
  const [restored,setRestored]=useState(()=>!temporary&&!current?restorePlan(owner):undefined);
  const plan=current??restored;
  const [saveFailed,setSaveFailed]=useState(false);
  function onPlan(next?:PracticeBaseline){
    if(!allowed())return;
    const stored=temporary||savePlan(owner,next);
    setSaveFailed(!stored);
    if(!next&&!stored)return;
    setRestored(undefined);
    notify(next);
  }
  const t=useT();
  const [identity]=useState(()=>readerIdentity());
  const [db,setDb]=useState<Database>();
  const [event,setEvent]=useState<CoachEvent>(plan?.event??profile.event);
  const [session,select]=useState(plan?.session??'');
  const [size,setSize]=useState(plan?.count??12);
  const [status,setStatus]=useState<'idle'|'loading'|'error'|'ready'>('idle');
  const token=useRef(0);
  const allowed=()=>!!identity&&identity===readerIdentity()&&!getRolePreview();
  useEffect(()=>{
    return ()=>{token.current++;};
  },[]);
  async function load(){
    if(!allowed())return;
    const id=++token.current;
    setStatus('loading');
    try{
      const data=await coachDatabase();
      if(id!==token.current||!allowed())return;
      setDb(data);
      if(data)select(current=>data.sessions.some(s=>s.id===current)?current:data.activeSessionId);
      setStatus('ready');
    }catch{if(id===token.current)setStatus('error');}
  }
  const hasAccess=db!==undefined;
  useEffect(()=>{
    if(!hasAccess)return;
    const refresh=()=>{if(!document.hidden&&allowed())void load();};
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('focus',refresh);
    return ()=>{document.removeEventListener('visibilitychange',refresh);window.removeEventListener('focus',refresh);};
  },[hasAccess,identity]);
  const report=useMemo(()=>db&&coachReport(db.dataBySession[session]?.[event]??[],event,profile.goal,size),[db,session,event,profile.goal,size]);
  const seconds=useSeconds();
  if(!allowed())return <p>{t('请切回本人账号后查看。','Switch to your own account to continue.')}</p>;
  const progress=plan&&report?comparePractice(plan,session,event,report.attempts,plan.workout?.goal??profile.goal):undefined;
  const date=(ts?:number)=>ts===undefined?'—':new Date(ts).toLocaleString(t('zh-CN','en-US'));
  const name=(id:CoachEvent)=>t(eventInfo(id).nameZh,eventInfo(id).nameEn);
  return <section className="assistant-coach">
    <div className="ax-heading">
      <h3>{t('本机训练分析','On-device coaching')}</h3>
      {db&&<button type="button" className="btn-secondary" disabled={status==='loading'} onClick={load}>
        {status==='loading'?t('正在读取','Reading…'):t('刷新成绩','Refresh results')}</button>}
    </div>
    <p>{db?t('仅在本机分析，成绩不会发给模型。','Analyzed locally. No records go to the model.'):t('读取此浏览器的计时分组，可能包含共用设备上其他人的成绩。数据不发送给模型。','Reads timer sessions on this browser, possibly including other users on shared devices. No records go to the model.')}</p>
    {saveFailed&&<p role="alert">{t('无法保存到本机，请检查可用空间。','Local save failed. Check available storage.')}</p>}
    {!db&&<button className="btn-primary" type="button" disabled={status==='loading'} onClick={load}>
      {status==='loading'?t('正在读取','Reading…'):t('读取本机成绩','Read local results')}</button>}
    {status==='error'&&<p role="alert">{db?t('刷新失败，已保留上次结果。','Refresh failed. Previous results retained.'):t('未能读取，请重试。','Could not load results. Please retry.')}</p>}
    {plan&&(!db||!report)&&<button className="ax-discard" type="button" onClick={()=>onPlan()}>{t('结束复测计划','End plan')}</button>}
    {db===null&&<p role="status">{t('本机还没有计时记录。','No local timer data yet.')} <AppLink href="/timer" prefetch={false} target="_blank" rel="noopener noreferrer">{t('打开计时器','Open timer')}</AppLink></p>}
    {db&&<>
      <div className="ax-controls">
        <label>{t('分组','Session')}<select className="ax-select" value={session} onChange={e=>select(e.target.value)}>
          {db.sessions.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label>{t('项目','Event')}<select className="ax-select" value={event} onChange={e=>setEvent(e.target.value as CoachEvent)}>
          {events.map(id=><option key={id} value={id}>{name(id)}</option>)}</select></label>
        <label>{t('最近次数','Recent attempts')}<select className="ax-select" disabled={!!plan} value={size} onChange={e=>setSize(Number(e.target.value))}>
          {[5,12,25,50,100].map(n=><option key={n}>{n}</option>)}</select></label>
      </div>
      {!report?<p role="status">{t('这个分组没有该项目的有效记录。','No matching attempts in this session.')}</p>:<>
        {progress&&plan&&(!plan.workout||plan.workout.retestAt!=null)&&<>
          <div className="ax-heading" role="status">
            <h3>{progress.after.total===plan.count?t('复测完成','Retest complete'):t('复测进度','Retest progress')}</h3>
            <strong>{name(event)}　{progress.after.total}/{plan.count}</strong>
          </div>
          <progress value={progress.after.total} max={plan.count} aria-label={t('复测进度','Retest progress')}/>
          <Measures current={progress.after} previous={plan.before} retest complete={progress.after.total===plan.count}/>
          {progress.after.total===plan.count&&<p role="status">{progress.delta===null
            ?t('有效复原不足五次，暂不比较速度。','Fewer than five successes in a window. Speed comparison unavailable.')
            :progress.after.misses>plan.before.misses?t('注意，未成功次数增加。','More unsuccessful attempts.')
            :progress.after.penalties>plan.before.penalties?t('+2 次数增加，下一组先检查停表动作。','More +2 penalties. Check the timer stop first.')
            :progress.delta<0?t('用时下降，建议再复测一组。','Faster median. Confirm with another set.')
            :t('下一组优先练习稳定性。','Focus on consistency next.')}</p>}
        </>}
        {plan&&!progress&&<p role="status">{t('切回原分组和项目查看计划。','Return to the original session and event to view this plan.')}</p>}
        {plan&&(!plan.workout||progress?.after.total!==plan.count)&&<div className="ax-options">
          {progress&&plan.workout?.retestAt!=null&&<CoachTimer owner={owner} session={session} event={event} primary>{t('打开计时器','Open timer')}</CoachTimer>}
          <button className="ax-discard" type="button" onClick={()=>onPlan()}>{t('结束复测计划','End plan')}</button>
        </div>}
        {progress&&plan?.workout?.retestAt!=null?<details>
          <MoreToggle as="summary">{t('最近成绩与上一组','Recent results and previous set')}</MoreToggle>
          <Measures current={report.stats} previous={report.previous}/>
        </details>:<Measures current={report.stats} previous={report.previous}/>}
        {profile.goal>0&&<p>{t('最近成绩中快于目标','Recent attempts under')} {profile.goal}s　{report.stats.targetHits}/{report.stats.total}</p>}
        {!progress&&report.previous&&(report.previous.n<5||report.stats.n<5)&&<p>{t('每组至少需要 5 次成功复原才能比较速度。','Speed comparisons require five successes in each group.')}</p>}
        <details><MoreToggle as="summary">{progress?t('最近成绩的统计范围和排除记录','Recent results scope and exclusions'):t('统计范围和排除记录','Scope and exclusions')}</MoreToggle>
          <p>{date(report.stats.from)} – {date(report.stats.to)}</p>
          <p>DNF / DNS　{report.stats.misses}　+2　{report.stats.penalties}</p>
          <p>{t('中位数和总体标准差只计成功成绩，含罚时。Ao5 使用最近五把去尾平均。按时间排序，同一 ID 保留最新记录。排除无效或重复记录','Median and population deviation use successful solves including penalties. Ao5 trims the latest five. Latest entry per ID wins. Invalid or duplicate records excluded')} {report.excluded}</p>
          <ol>{report.attempts.slice(-size).map(s=><li key={s.id}>{date(s.ts)}　{seconds(s.timeMs)} {s.penalty==='ok'?'':s.penalty}</li>)}</ol>
        </details>
        {(!plan||progress)&&<AssistantCoachPractice owner={owner} temporary={temporary} session={session}
          event={event} size={size} profile={profile} report={report} ready={status==='ready'}
          plan={plan} progress={progress} onPlan={onPlan}/>}
      </>}
    </>}
  </section>;
}
