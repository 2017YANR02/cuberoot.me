import {effectiveMs,type Solve} from '@cuberoot/shared/timer/types';
import {PLL_RENAME} from '@cuberoot/shared/recon/alg-case-display';
import type {Preferences} from './assistant-workspace';

export type Stage='cross'|'f2l'|'oll'|'pll'|'fb'|'sb'|'cmll'|'lse';
export type Observation={
  stage:Stage; ms:number; label?:string; pair?:number; slot?:string; fingerprint?:string;
  entry?:number; execution?:number; gap?:number; auf?:number; turns?:number;
};
export type Evidence=Map<string,Observation[]>;
export type Focus='entry'|'execution'|'gap'|'auf'|'turns'|'total';
export type Drill={
  stage:Stage; key:string; label?:string; pair?:number; slot?:string; fingerprint?:string;
  count:number; mean:number; median:number; reference?:number; score:number; baselineCount:number;
  focus:Focus; signal?:number; prior?:number; solveId?:string; spread:number;
};
export function median(values:number[]){
  if(!values.length)return;
  const a=values.slice().sort((x,y)=>x-y);
  return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;
}
export function caseLabel(stage:'oll'|'pll',value:string|null|undefined){
  if(typeof value!=='string')return;
  const id=value.trim().replace(/^(oll|pll)[ -]+/i,(_,prefix:string)=>prefix.toLowerCase()===stage?'':prefix+' ');
  if(!id)return;
  if(stage==='pll'){
    const alias=Object.keys(PLL_RENAME).find(key=>PLL_RENAME[key]===id.toUpperCase());
    if(alias)return 'PLL '+alias;
  }
  if(stage==='oll'){
    const number=/^(\d{1,2})(?: \([^()]+\))?$/.exec(id)?.[1];
    if(number&&+number>=1&&+number<=57)return 'OLL '+Number(number);
  }else if(/^(?:[agjnru][ab]|g[cd]|[efhtvxyz])$/i.test(id)){
    return 'PLL '+id[0].toUpperCase()+id.slice(1).toLowerCase();
  }
}

export function basicEvidence(s:Solve,method:Preferences['method']):Observation[]{
  if(s.reconOk===false||!['333','333oh'].includes(s.event)||method==='Roux'||method==='LBL'||!Number.isFinite(effectiveMs(s)))return [];
  const seg=s.stageSegments;
  const result:Observation[]=[];
  const stages=['cross','f2l','oll','pll'] as const;
  for(const [i,stage] of stages.entries()){
    // Manual marks are cumulative. Never bridge a missing boundary or mix clocks.
    const end=s.stages?.[stage],start=i===0?0:s.stages?.[stages[i-1]];
    const ms=seg?seg[`${stage}Ms`]:
      start!=null&&end!=null&&start>=0&&end<=s.timeMs?end-start:null;
    if(ms==null||!(ms>0&&ms<=s.timeMs))continue;
    if((stage==='oll'||stage==='pll')&&/\bskip$/i.test(seg?.[stage==='oll'?'ollCase':'pllCase']??''))continue;
    // A PLL skip can also be a combined last layer (e.g. ZBLL).
    // Its duration is not isolated OLL execution or a PLL drill.
    if(stage==='oll'&&/\bskip$/i.test(seg?.pllCase??''))continue;
    const label=stage==='oll'||stage==='pll'?caseLabel(stage,seg?.[stage==='oll'?'ollCase':'pllCase']):undefined;
    result.push({stage,ms,label,turns:seg?.[`${stage}Htm`]??undefined});
  }
  return result;
}
type Sample=Observation & {solve:Solve};
const positive=(n:number|undefined):n is number=>n!=null&&Number.isFinite(n)&&n>=0;
const variation=(xs:number[],mid:number)=>median(xs.map(n=>Math.abs(n-mid)))??0;
const ratio=(n:number)=>Math.min(1,Math.max(0,n));
const keyOf=(s:Observation)=>s.label??(s.pair?'F2L-'+s.pair:s.stage);

function signal(current:Sample[],past:Sample[]){
  let focus:Focus='total',difference=0,signal:number|undefined,prior:number|undefined;
  for(const field of ['entry','gap','auf','execution','turns'] as const){
    const now=current.map(s=>s[field]).filter(positive),before=past.map(s=>s[field]).filter(positive);
    if(now.length<6||before.length<6)continue;
    const m=median(now)!,b=median(before)!;
    const excess=m-b;
    if(excess<Math.max(field==='turns'?2:80,variation(before,b)))continue;
    const weight=field==='turns'?excess*45:field==='execution'?excess*.8:excess;
    if(weight>difference){focus=field;signal=m;prior=b;difference=weight;}
  }
  return {focus,signal,prior};
}

// Both windows contain attempts, not just successes. Never attribute a failed
// solve to a specific step. A case is compared only with its own prior samples.
export function recommend(attempts:Solve[],size:number,method:Preferences['method'],evidence:Evidence=new Map()){
  const window=attempts.slice(-size),history=attempts.slice(-size-100,-size);
  function collect(rows:Solve[]){
    const groups=new Map<string,Sample[]>();
    for(const solve of rows){
      if(!Number.isFinite(effectiveMs(solve)))continue;
      for(const item of evidence.get(solve.id)??basicEvidence(solve,method)){
        if(!(item.ms>0&&item.ms<=solve.timeMs))continue;
        const add=(value:Observation)=>{
          const key=keyOf(value);
          const values=groups.get(key)??[];
          values.push({...value,solve});
          groups.set(key,values);
        };
        add(item);
        if(item.label)add({...item,label:undefined});
      }
    }
    return groups;
  }
  const past=collect(history),current=collect(window);
  const ranked:Drill[]=[];
  for(const [key,rows] of current){
    const count=rows.length;
    if(count<3)continue;
    const {stage,label,pair}=rows[0];
    const prior=past.get(key)??[];
    const times=rows.map(s=>s.ms),mid=median(times)!;
    const reference=prior.length>=6?median(prior.map(s=>s.ms)):undefined;
    const spread=variation(times,mid);
    const excess=reference==null?0:Math.max(0,mid-reference);
    const frequency=count/window.length;
    const trend=count>=6?median(times.slice(-Math.floor(count/2)))!-median(times.slice(0,Math.floor(count/2)))!:0;
    // Overall penalties are handled by coachReport. Only use observed signals here.
    const score=(.30*ratio(excess/(reference??mid))+.25*ratio(excess*frequency/500)+
      .15*frequency+.10*ratio(spread/mid)+.05*ratio(trend/mid)) * Math.min(1,count/6);
    const representative=rows.slice().sort((a,b)=>Math.abs(a.ms-mid)-Math.abs(b.ms-mid));
    const sample=representative.find(s=>s.solve.moves?.length);
    ranked.push({key,stage,label,pair,slot:sample?.slot,fingerprint:sample?.fingerprint,solveId:sample?.solve.id,
      count,mean:times.reduce((a,b)=>a+b,0)/count,median:mid,reference,baselineCount:prior.length,score,spread,
      ...signal(rows,prior)});
  }
  // Without a baseline prefer verifiable cases over declaring the longest step weak.
  const actionable=(d:Drill)=>d.count>=6&&d.reference!=null&&d.median-d.reference>=Math.max(80,d.spread);
  const sorted=ranked.sort((a,b)=>Number(actionable(b))-Number(actionable(a))||
    Number(!!b.label)-Number(!!a.label)||b.score-a.score||b.median-a.median);
  const picks:Drill[]=[];
  for(const d of sorted){
    if(!actionable(d)&&!d.label&&d.focus==='total'&&d.spread/d.median<.15)continue;
    if(picks.some(p=>p.stage===d.stage&&(!p.label||!d.label)))continue;
    picks.push(d);
    if(picks.length===3)break;
  }
  return {picks,ranked};
}
