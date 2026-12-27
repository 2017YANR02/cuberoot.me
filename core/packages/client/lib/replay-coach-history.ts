import type { Solve } from '@cuberoot/shared/timer/types';
import type { ReconstructAssistantSummary as Summary } from '@cuberoot/timer-ui/reconstruct-report';
import { analyzeCfopHistory, coachLayouts, independentSolves, isIndependentAttempt, stageComparisons } from '@cuberoot/timer-ui/reconstruct/cfop-personal-baseline';
import type { RetracePeriod, StageComparison } from '@cuberoot/timer-ui/reconstruct/replay-coaching';
import { verifiedRetrace, longestReturn, type TurnResult } from './replay-retrace';
import { persistItem } from './safe-storage';

export type PracticeMark={at:number; source:string; result:TurnResult; device:boolean};
const key=(owner:string,group:string)=>'cfop-return-check:'+JSON.stringify([owner,group]);
export function practiceMark(owner:string,group:string):PracticeMark|undefined {
  try{
    const value=JSON.parse(localStorage.getItem(key(owner,group))??'null');
    if(value && typeof value.source==='string' && Number.isFinite(value.at) && value.at>0 && value.at<=Date.now() &&
      ['clean','return','wrong'].includes(value.result) && typeof value.device==='boolean')return value;
  }catch{ /* Local storage may be unavailable. */ }
}
export function recordPractice(owner:string,group:string,mark:PracticeMark) {
  return mark.result!=='uncertain' && persistItem(key(owner,group),JSON.stringify(mark));
}

function priorComparisons(solves:Solve[],solve:Solve):StageComparison[]{
  const analysis=analyzeCfopHistory(solves,solve,new Set(solves.map(s=>s.id)));
  return stageComparisons(analysis);
}

/** Once per solve and layout. A second pair never creates another history vote. */
export function retracePeriod(solves:readonly Solve[],group:string,read=coachLayouts):RetracePeriod {
  let matches=0,returns=0;
  for(const solve of solves){
    const records=read(solve).filter(item=>item.group===group);
    if(!records.length)continue;
    matches++;
    if(records.some(({range})=>longestReturn(solve.moves!.slice(range.firstMoveIndex,range.endMoveIndex+1))))returns++;
  }
  return {matches,returns};
}

export function withCoachHistory(owner:string,summary:Summary,solve:Solve,history:readonly Solve[]):Summary {
  if(!summary.evidence?.wholeSolve || summary.method?.toUpperCase()!=='CFOP' || !solve.moves?.length ||
    solve.reconOk===false || solve.penalty==='DNS' || solve.penalty==='DNF' || solve.videoReconstruction==='solved')return summary;
  const recorded=(s:Solve)=>!('simulated' in s && s.simulated) && !s.videoReconstruction;
  const all=independentSolves(history.filter(recorded),solve);
  const earlier=all.filter(s=>s.ts<solve.ts).slice(-20);
  const evidence={...summary.evidence};
  if(evidence.selected==null && earlier.length>=8)evidence.comparisons=priorComparisons(earlier,solve);
  const cache=new Map<Solve,ReturnType<typeof coachLayouts>>();
  const read=(record:Solve)=>{
    const rows=cache.get(record)??coachLayouts(record);
    cache.set(record,rows);
    return rows;
  };
  const layouts=read(solve);
  let lastCheck=0;
  for(const {label,group} of layouts) {
    const mark=practiceMark(owner,group);
    if(!mark || mark.at<=lastCheck)continue;
    lastCheck=mark.at;
    const usable=all.filter(s=>s.scramble.trim().replace(/\s+/g,' ')!==mark.source);
    const after=usable.filter(s=>s.ts-s.timeMs>mark.at);
    // Count this solve only when it is a fresh independent record already in the timer.
    if(solve.scramble.trim().replace(/\s+/g,' ')!==mark.source && solve.ts-solve.timeMs>mark.at &&
       recorded(solve) && history.some(s=>s.id===solve.id) && isIndependentAttempt(solve))after.push(solve);
    evidence.retraceCheck={label,before:retracePeriod(usable.filter(s=>s.ts<mark.at).slice(-20),group,read),
      after:retracePeriod(after.sort((a,b)=>a.ts-b.ts).slice(-20),group,read)};
  }
  const recording={scramble:solve.scramble,moves:solve.moves};
  const stages=summary.stages.map(stage=>{
    if(!stage.range || !stage.stepMs || evidence.excluded?.includes(stage.label) || evidence.skipped?.includes(stage.label))return stage;
    const layout=layouts.find(l=>l.label===stage.label && l.range.firstMoveIndex+1===stage.range!.first &&
      l.range.endMoveIndex+1===stage.range!.last);
    const plan=verifiedRetrace(recording,stage);
    const details=layout?.start?{...stage,layout:layout.start}:stage;
    if(!plan)return details;
    if(layout){
      const group=layout.group;
      plan.group=group;
      plan.layout=layout.start;
      plan.history=retracePeriod(earlier,group,read);
    }
    return {...details,retrace:plan};
  });
  return {...summary,evidence,stages};
}
