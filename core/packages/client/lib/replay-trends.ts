import type { Solve } from '@cuberoot/shared/timer/types';
import { coachLayouts, independentSolves } from '@cuberoot/timer-ui/reconstruct/cfop-personal-baseline';
import { reviewClock, type ReviewStage, type SolveReview } from './replay-breakdown';
import { firstCorrection } from './replay-pair-trace';
import { longestReturn } from './replay-retrace';

type Sample={label:string; name?:string;layout?:string; time:number;pause:number;motion:number;entry:number;inside:number;extra:boolean};
type Stats={count:number;time:number;pause:number;motion:number;entry:number;inside:number;extra:number;entryCount:number;insideCount:number};
export type ReviewPattern=Stats & {basis:'case'|'layout'|'stage'};
export type ReviewWindow={size:number;total:number;rows:Record<string,ReviewPattern>;weak:(Stats & {name:string})[]};
type Identify=(fingerprint:string)=>string|undefined;
const observations=new WeakMap<Solve,ReturnType<typeof coachLayouts>>();

function measure(s:Solve,identify:Identify):Sample[]{
  const layouts=observations.get(s)??coachLayouts(s);
  observations.set(s,layouts);
  const stages=layouts.map(({label,range})=>({
    label,range:{first:range.firstMoveIndex+1,last:range.endMoveIndex+1,startMs:range.startMs},
    cumulativeMs:range.endMs,stepMs:range.endMs-range.startMs,turns:null,recognitionMs:null,executionMs:null,
  }));
  const {splits}=reviewClock(s.moves!,stages,[]);
  return layouts.flatMap(({label,range,start,fingerprint,formula},i)=>{
    const split=splits.get(label);
    if(!split)return [];
    const moves=s.moves!.slice(range.firstMoveIndex,range.endMoveIndex+1);
    const pair=fingerprint && identify(fingerprint);
    return [{label,layout:start,name:pair?'F2L '+pair:formula?.caseName,time:stages[i].stepMs,
      pause:split.pause,motion:split.motion,entry:split.entry,inside:split.inside,
      extra:!!firstCorrection(moves.map(m=>m.m)) || !!longestReturn(moves)}];
  });
}

function stats(samples:Sample[]):Stats{
  const median=(key:'time'|'pause'|'motion'|'entry'|'inside')=>{
    const values=samples.map(s=>s[key]).sort((a,b)=>a-b);
    return (values[(values.length-1)>>1]+values[values.length>>1])/2;
  };
  return {count:samples.length,time:median('time'),pause:median('pause'),motion:median('motion'),entry:median('entry'),inside:median('inside'),
    entryCount:samples.filter(s=>s.entry>0).length,insideCount:samples.filter(s=>s.inside>0).length,extra:samples.filter(s=>s.extra).length};
}

// At most one vote per solve even if the same case occurs twice.
// Use only earlier independent solves. Never send the underlying history to chat.
export function reviewWindows(history:readonly Solve[],current:Solve,stages:ReviewStage[],identify:Identify):ReviewWindow[]{
  const earlier=independentSolves(history,current)
    .filter(s=>s.ts<current.ts).slice(-100).reverse().map(s=>measure(s,identify)).filter(rows=>rows.length);
  if(!earlier.length)return [];
  return [12,30,100].map(size=>{
    const solves=earlier.slice(0,size);
    const matching=(fn:(s:Sample)=>boolean)=>solves.flatMap(solve=>solve.find(fn)??[]);
    const rows:Record<string,ReviewPattern>={};
    for(const stage of stages){
      const pair=stage.fingerprint && identify(stage.fingerprint);
      const name=pair?'F2L '+pair:stage.formula?.caseName;
      const same=name?matching(s=>s.name===name):[];
      const similar=stage.layout?matching(s=>s.layout===stage.layout && s.label===stage.label):[];
      const basis=same.length>=3?'case':similar.length>=5?'layout':'stage';
      const values=basis==='case'?same:basis==='layout'?similar:matching(s=>s.label===stage.label);
      if(values.length>=3)rows[stage.label]={basis,...stats(values)};
    }
    const names=new Set(solves.flatMap(solve=>solve.flatMap(s=>s.name?[s.name]:[])));
    const weak=[...names].flatMap(name=>{
      const samples=matching(s=>s.name===name);
      if(samples.length<3)return [];
      const summary=stats(samples);
      return Math.max(summary.entryCount,summary.insideCount,summary.extra)>=2?[{name,...summary}]:[];
    }).sort((a,b)=>b.pause*b.count-a.pause*a.count || b.extra-a.extra).slice(0,4);
    return {size,total:solves.length,rows,weak};
  });
}

export function applyTrends(review:SolveReview,windows:ReviewWindow[]){
  review.windows=windows;
  const recent=windows.find(w=>w.size===30);
  if(!recent)return;
  for(const row of review.rows){
    const pattern=recent.rows[row.label];
    if(!pattern)continue;
    row.pattern=pattern;
    if(row.rank<=0 || pattern.basis==='stage'||!row.split || row.split.recordedMs||row.split.grouped)continue;
    const repeated=(count:number)=>count>=3 && count*2>=pattern.count;
    const entry=row.split.entry>0 && repeated(pattern.entryCount);
    const inside=row.split.inside>0 && repeated(pattern.insideCount);
    if(!entry&&!inside)continue;
    const transition=entry && (!inside||pattern.entry>=pattern.inside);
    row.training=row.label==='Cross'?'cross':transition?(row.slot?'transition':'recognition'):'execution';
    const typical=transition?pattern.entry:pattern.inside;
    const observed=transition?row.split.entry:row.split.inside;
    row.rank=4500+Math.min(999,(typical+observed)/2);
  }
  review.focus=review.rows.reduce((a,b)=>b.rank>a.rank?b:a).label;
}
