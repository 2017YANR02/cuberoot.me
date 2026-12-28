import { moveClockElapsed, type MoveClockSample } from '@cuberoot/shared/smart-cube/move-clock';
import { CUBE_ORIENTATIONS } from '@cuberoot/shared/timer/cube-orientation';
import { conjugateSequence, facePermFor } from '@cuberoot/shared/timer/reconstruct/orient';
import { metricForRange } from '@cuberoot/shared/timer/reconstruct/step-metrics';
import { htmMoves } from '@cuberoot/shared/timer/reconstruct/htm';
import { persistItem } from './safe-storage';
import type { TrainerSolve } from './trainer-store';
import type { PracticeGoal } from './replay-training-session';

export type GuidedSample = TrainerSolve & {goal:PracticeGoal; variant:'recorded'|'reference'|'case'; entryMs?:number; deviceEntryMs?:number; turnSpan?:{executionMs:number; longestGapMs:number}};
const prefix = 'cfop-guided-attempt:';

// The connection may recalibrate mid-attempt. Use one rate for the entire trace.
export function practiceTimes(samples:readonly MoveClockSample[]) {
  const last=samples.at(-1);
  if (!last) return [];
  return samples.map(sample=>moveClockElapsed(samples[0],{...sample,rate:last.rate}) ?? NaN);
}

export function measuredTurnSpan(times:readonly number[]) {
  if (times.length<2) return;
  let longestGapMs=0;
  for (let i=1;i<times.length;i++) {
    const gap=times[i]-times[i-1];
    if (!Number.isFinite(gap) || gap<=0) return;
    longestGapMs=Math.max(longestGapMs,gap);
  }
  return {executionMs:times[times.length-1]-times[0],longestGapMs};
}

// Match the complete encoder trace in one fixed holding frame. A missing
// move, a different route or a merged turn invalidates the split, not the attempt.
export function measuredTransition(original:string|undefined, entryAfter:number|undefined, moves:readonly string[], times:readonly number[]) {
  if (!original || !entryAfter || !Number.isInteger(entryAfter) || entryAfter<1 || entryAfter>=moves.length ||
    moves.length!==times.length || !measuredTurnSpan(times)) return;
  const expected=original.trim().split(/\s+/);
  if(expected.length!==moves.length || !moves.every(m=>/^[URFDLB](?:2'?|'?)$/.test(m))) return;
  const recorded=moves.join(' ');
  if(!CUBE_ORIENTATIONS.some(({value})=>conjugateSequence(recorded,facePermFor(value))===original.trim()))return;
  const trace=expected.map((m,i)=>({m,ts:times[i]}));
  const {recognitionMs}=metricForRange(trace,htmMoves(trace),entryAfter-1,times[entryAfter-1],trace.length-1);
  return {deviceEntryMs:recognitionMs,turnSpan:measuredTurnSpan(times.slice(entryAfter))};
}

export function storeGuidedSample(set:string, sample:GuidedSample) {
  return persistItem(prefix+set+':'+sample.practiceSample!.id, JSON.stringify(sample));
}

export function guidedSamples(set:string, owner:string, scopes:ReadonlyMap<string,unknown>) {
  const rows:GuidedSample[] = [];
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(prefix+set+':')) continue;
    try {
      const row:GuidedSample = JSON.parse(localStorage.getItem(key) ?? 'null');
      const sample = row?.practiceSample;
      if (sample?.owner===owner && sample.replay && scopes.has(sample.replay.scope) && row.ms>0) rows.push(row);
    } catch { /* Skip an incomplete local entry. */ }
  }
  return rows;
}

export function goalResults(samples:GuidedSample[]) {
  const groups = new Map<string, GuidedSample[]>();
  for (const row of samples) {
    const key = row.goal+'/'+row.variant;
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key,group);
  }
  const median = (values:number[]) => {
    if (!values.length) return null;
    values.sort((a,b)=>a-b);
    return (values[(values.length-1)>>1]+values[values.length>>1])/2;
  };
  return [...groups.values()].map(group => {
    const valid = group.filter(row=>row.penalty==='ok');
    return {goal:group[0].goal,variant:group[0].variant, attempts:group.length, correct:valid.length,
      entryCount:valid.filter(row=>row.deviceEntryMs!=null).length,
      deviceEntryMs:median(valid.flatMap(row=>row.deviceEntryMs!=null?[row.deviceEntryMs]:[])),
      deviceCount:valid.filter(row=>row.turnSpan).length,
      deviceExecutionMs:median(valid.flatMap(row=>row.turnSpan?[row.turnSpan.executionMs]:[])),
      longestGapMs:median(valid.flatMap(row=>row.turnSpan?[row.turnSpan.longestGapMs]:[])),
      medianMs:median(valid.map(row=>row.ms)), entryMs:median(valid.flatMap(row=>row.entryMs!=null?[row.entryMs]:[]))};
  });
}
