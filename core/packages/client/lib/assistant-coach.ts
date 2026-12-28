import {averageOfN,timerStatsCfopCases} from '@cuberoot/shared/timer/stats';
import {effectiveMs,type Solve} from '@cuberoot/shared/timer/types';
import type {Workout} from './assistant-coach-plan';
import type {CoachEvent} from './assistant-workspace';

// Never infer a stage from the total. Compare consecutive, disjoint windows
// from a single timer session, including unsuccessful attempts in the window.
export function coachWindow(solves:Solve[],goal:number){
  const times=solves.map(effectiveMs).filter(Number.isFinite).sort((a,b)=>a-b);
  const n=times.length;
  const median=n?(times[Math.floor((n-1)/2)]+times[Math.floor(n/2)])/2:null;
  const avg=n?times.reduce((a,b)=>a+b,0)/n:0;
  const spread=n>1?Math.sqrt(times.reduce((sum,v)=>sum+(v-avg)**2,0)/n):null;
  const completed=solves.filter(s=>Number.isFinite(effectiveMs(s)));
  const cases=(['oll','pll'] as const).flatMap(stage=>timerStatsCfopCases(completed.filter(s=>{
    const ms=s.stageSegments?.[stage==='oll'?'ollMs':'pllMs'];
    return ms!=null&&ms>0&&ms<=s.timeMs;
  }),stage)
    .filter(c=>c.count>=3&&c.avg>0&&!/\bskip$/i.test(c.id)).map(c=>({...c,stage})));
  return {n,total:solves.length,median,spread,ao5:averageOfN(solves,5),
    targetHits:times.filter(x=>x<goal*1000).length,
    misses:solves.filter(s=>s.penalty==='DNF'||s.penalty==='DNS').length,
    penalties:solves.filter(s=>s.penalty==='+2').length,
    cases:cases.sort((a,b)=>b.avg-a.avg).slice(0,3),
    from:solves[0]?.ts,to:solves.at(-1)?.ts};
}

function sessionAttempts(data:readonly Solve[],event:CoachEvent){
  const unique=new Map<string,Solve>();
  for(const s of data){
    if(s.event!==event||!Number.isFinite(s.ts)||s.ts<=0||!s.id)continue;
    if((unique.get(s.id)?.ts??0)<=s.ts)unique.set(s.id,s);
  }
  return [...unique.values()].sort((a,b)=>a.ts-b.ts).filter(s=>s.penalty==='DNF'||s.penalty==='DNS'||(s.timeMs>0&&Number.isFinite(s.timeMs)));
}

export function coachReport(data:readonly Solve[],event:CoachEvent,goal:number,size:number){
  if(!Number.isInteger(size)||size<5||size>100)return;
  const attempts=sessionAttempts(data,event);
  if(!attempts.length)return;
  const recent=attempts.slice(-size);
  const stats=coachWindow(recent,goal);
  const previous=attempts.length>=size*2?coachWindow(attempts.slice(-size*2,-size),goal):undefined;
  const focus:'sample'|'control'|'stage'|'steady'|'pace'=stats.n<5?'sample':stats.misses+stats.penalties>=Math.ceil(stats.total/5)?'control':
    stats.cases.length?'stage':stats.spread!==null&&stats.median&&stats.spread>stats.median*.15?'steady':'pace';
  return {stats,previous,focus,attempts,excluded:data.length-attempts.length};
}

export async function coachDatabase(){
  const [{localTimerSnapshot},{parseTimerDatabaseJson}]=await Promise.all([
    import('./local-timer-snapshot'),import('@cuberoot/shared/timer/persistence')]);
  const raw=await localTimerSnapshot();
  if(!raw)return null;
  const db=parseTimerDatabaseJson(raw,{nowMs:0,sessionId:'default'});
  if(!db)throw Error('Unreadable timer snapshot');
  return db;
}

// A retest must not reuse old solves, edited solves or attempts from another session.
export type PracticeBaseline={workout?:Workout;session:string;event:CoachEvent;start:number;count:number;ids:Set<string>;before:ReturnType<typeof coachWindow>};
export function comparePractice(plan:PracticeBaseline,session:string,event:CoachEvent,solves:Solve[],goal:number){
  if(plan.session!==session||plan.event!==event)return;
  const since=plan.workout?.retestAt??plan.start;
  const fresh=plan.workout&&!plan.workout.retestAt?[]:sessionAttempts(solves,event)
    .filter(s=>!plan.ids.has(s.id)&&s.ts>since).slice(0,plan.count);
  const after=coachWindow(fresh,goal);
  const delta=fresh.length===plan.count&&plan.before.total===plan.count&&after.n>=5&&plan.before.n>=5&&after.median!==null&&plan.before.median!==null
    ?after.median-plan.before.median:null;
  return {after,delta,fresh};
}
