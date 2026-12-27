import type {PracticeBaseline} from './assistant-coach';
import {median,type Drill} from './assistant-coach-analysis';
import {events,type Preferences} from './assistant-workspace';
import {practiceGroups} from './replay-practice-retest';
import type {TrainerSolve} from './trainer-store';
import {persistItem} from './safe-storage';

export type Workout={
  owner:string; temporary:boolean; id:string; minutes:number; method:Preferences['method']; goal:number;
  items:Drill[]; links?:(null|{set:string;key:string})[]; skipped:string[]; done:string[]; paused?:boolean; pauses?:{from:number;to?:number}[]; retestAt?:number;
};
export type Receipt={
  id:string; at:number; method?:Preferences['method']; event:string; session:string; delta:number|null; misses:number;
  tasks:{key:string; count:number; elapsed:number; delta?:number}[];
};
const day=86400000;
const key=(owner:string)=>'cuberoot.assistant.coach.v1:'+owner;
export function savePlan(owner:string,plan?:PracticeBaseline){
  if(!plan){try{localStorage.removeItem(key(owner));return true;}catch{return false;}}
  if(plan.workout?.temporary||plan.workout?.owner!==owner||owner==='guest')return false;
  return persistItem(key(owner),JSON.stringify({...plan,ids:[...plan.ids],
    before:{...plan.before,ao5:plan.before.ao5===Infinity?'DNF':plan.before.ao5}}));
}
export function restorePlan(owner:string):PracticeBaseline|undefined{
  try{
    const data=JSON.parse(localStorage.getItem(key(owner))??'null');
    const w=data?.workout;
    if(owner==='guest'||!w||w.owner!==owner||w.temporary||!events.includes(data.event)||typeof data.session!=='string'||
      !Array.isArray(data.ids)||!data.ids.every((id:unknown)=>typeof id==='string')||!Number.isFinite(data.start)||
      ![5,12,25,50,100].includes(data.count)||data.before?.total!==data.count||!Number.isFinite(data.before.n)||
      !['CFOP','Roux','LBL','none'].includes(w.method)||w.minutes<1||w.minutes>120||
      (w.retestAt!=null&&(!Number.isFinite(w.retestAt)||w.retestAt<data.start))||
      !Array.isArray(w.items)||w.items.length>3||!w.items.every((d:Drill)=>d&&typeof d.key==='string'&&['cross','f2l','oll','pll','fb','sb','cmll','lse'].includes(d.stage)&&
        typeof d.count==='number'&&Number.isFinite(d.median)&&Number.isFinite(d.mean)&&(!d.label||typeof d.label==='string'))||
      (w.links!=null&&(!Array.isArray(w.links)||!w.links.every((x:{set:string;key:string}|null)=>x==null||
        (['f2l','adv-f2l','oll','pll'].includes(x.set)&&typeof x.key==='string'))))||
      (w.pauses!=null&&(!Array.isArray(w.pauses)||!w.pauses.every((p:{from:number;to?:number})=>Number.isFinite(p?.from)&&(p.to==null||Number.isFinite(p.to)))))||
      !Array.isArray(w.done)||!Array.isArray(w.skipped)||!Number.isFinite(w.minutes)||!Number.isFinite(w.goal)||
      !/^[a-f0-9-]{36}$/.test(w.id))return;
    if(data.before.ao5==='DNF')data.before.ao5=Infinity;
    return {...data,ids:new Set<string>(data.ids)};
  }catch{return;}
}
export function history(owner:string,days:number):Receipt[]{
  try{
    const all=JSON.parse(localStorage.getItem(key(owner)+':history')??'[]');
    return all.filter((r:Receipt)=>r?.at>=Date.now()-days*day&&r.at<=Date.now()&&typeof r.id==='string'&&
      Array.isArray(r.tasks)&&r.tasks.every(task=>typeof task?.key==='string'&&Number.isFinite(task.elapsed)&&Number.isFinite(task.count)));
  }catch{return [];}
}
export function finishPlan(owner:string,receipt:Receipt){
  const previous=history(owner,30).filter(r=>r.id!==receipt.id);
  return persistItem(key(owner)+':history',JSON.stringify([receipt,...previous].slice(0,100)));
}

export function trainingDose(minutes:number,index:number,typicalMs:number){
  const share=minutes<=5?1:minutes<30?[.6,.4][index]:[.5,.3,.2][index];
  const budget=minutes*(share??.2);
  const reps=Math.max(3,Math.min(50,Math.round(budget*60/(14+typicalMs/2000))));
  return reps>=10?Math.round(reps/5)*5:reps;
}

export function practiceResult(rows:TrainerSolve[],owner:string,token:string,caseKey:string,start:number,
  workout?:Pick<Workout,'pauses'|'retestAt'>){
  const until=workout?.retestAt??Infinity;
  const groups=practiceGroups(rows.filter(s=>s.practiceSample?.coach===token&&s.practiceSample.startedAt>=start&&s.practiceSample.startedAt<until&&
    !workout?.pauses?.some(p=>s.practiceSample!.startedAt>=p.from&&s.practiceSample!.startedAt<(p.to??Infinity))&&
    Number.isFinite(s.ms)&&s.ms>0),owner,caseKey);
  const all=[...groups.values()].flat();
  const group=[...groups.values()].sort((a,b)=>b.length-a.length)[0]??[];
  const time=(s:TrainerSolve)=>s.ms+(s.penalty==='+2'?2000:0);
  const successful=group.filter(s=>s.penalty!=='DNF');
  const delta=successful.length>=10?
    median(successful.slice(-5).map(time))!-median(successful.slice(0,5).map(time))!:undefined;
  return {count:all.length,correct:all.filter(s=>s.penalty!=='DNF').length,elapsed:all.reduce((sum,s)=>sum+s.ms,0),delta};
}
