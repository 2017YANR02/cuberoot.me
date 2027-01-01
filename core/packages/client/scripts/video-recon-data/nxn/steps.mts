/** Share step boundaries between complete replays and failed candidate paths. */
import { assert } from './job.mts';
import type {Turn} from '../../../lib/video-recon/multi/geometry.ts';

export type Step = {move:string,frame:number,seconds:number,fit:number};
export type StepRange = {token:string,open:number,close:number,fit:number,rotation?:boolean};
type MeasuredRange = StepRange & {firstFrame:number,lastFrame:number};

export function compactTurns(
  list:Step[], reverse:boolean, turns:ReadonlyMap<string,Turn>,
  first:number, time:number[], change:number[],
) {
  const out:MeasuredRange[]=[];
  for(const step of list){
    const prev=out.at(-1),turn=turns.get(step.move);
    const frame=step.frame-first,sec=(time[frame]+time[frame+(reverse?1:-1)])/2;
    assert(turn&&!turn.rotation&&Number.isFinite(sec));
    if(prev&&prev.token===step.move&&Math.abs(turn.cube!.quarters)===1&&sec-prev.close<=.125){
      const half=turns.get(step.move.replace(/('?)$/,'2$1'));
      // A pause followed by a second sweep counts as two steps.
      // Midpoints in reverse scans correspond to the next source frame.
      const lo=prev.lastFrame-first+(reverse?1:0);
      const hi=frame+(reverse?1:0);
      let still=0,paused=false;
      for(let f=lo;f<hi;f++){
        still=(change[f-1]||0)<1.45?still+1:0;
        if(still>=3)paused=true;
      }
      if(!paused&&half&&turn.to.every((d,j)=>turn.to[d]===half.to[j])){
        prev.token=half.token;
        prev.close=sec;
        prev.lastFrame=step.frame;
        prev.fit=Math.min(prev.fit,step.fit);
        continue;
      }
    }
    out.push({token:step.move,open:sec,close:sec,fit:step.fit,firstFrame:step.frame,lastFrame:step.frame});
  }
  return out;
}
