import { CUBE_ORIENTATIONS } from '@cuberoot/shared/timer/cube-orientation';
import { applyScramble, fromFaceletString, facesEqual, isSolvedFaces, toFaceletString, type CubeFaces } from '@cuberoot/shared/timer/reconstruct/state';
import { applyOneToken } from '@cuberoot/shared/timer/reconstruct/stage-segments';
import type { SolveMove } from '@cuberoot/shared/timer/types';
import { recordingRotation, reviewAlg, reviewSlotYaw } from '@cuberoot/timer-ui/reconstruct/replay-view';
import type { VerifiedRetrace } from '@cuberoot/timer-ui/reconstruct/replay-coaching';
import type { ReconstructAssistantSummary } from '@cuberoot/timer-ui/reconstruct-report';
import { inViewerGrip, practiceSlot } from './replay-practice-view';

type Stage=ReconstructAssistantSummary['stages'][number];
type Recording={scramble:string; moves:SolveMove[]};
const token=/^[URFDLB](?:2'?|'?)$/;
const advance=(state:CubeFaces,line:readonly string[])=>line.reduce((cube,m)=>applyOneToken(cube,m),state);

// Include the position BEFORE the first turn. Treat adjacent inverse flicks and
// short bursts conservatively. Never turn elapsed time into promised savings.
export function longestReturn(moves:readonly SolveMove[]){
  if(!moves.length || moves.some(({m,ts},i)=>!token.test(m) || !Number.isFinite(ts) || ts<0 || (i>0 && ts<=moves[i-1].ts)))return;
  let state=applyScramble(3,'');
  const seen=new Map([[toFaceletString(state),0]]);
  let best:{offset:number; count:number}|undefined;
  for(let i=0;i<moves.length;i++){
    state=applyOneToken(state,moves[i].m);
    const key=toFaceletString(state), offset=seen.get(key);
    if(offset===undefined){seen.set(key,i+1);continue;}
    const count=i+1-offset;
    if(count>=4 && moves[i].ts-moves[offset].ts>=150 && (!best || count>best.count))best={offset,count};
  }
  return best;
}

/** Derive both displayed lines from the same raw trace, never a solver substitution. */
export function verifiedRetrace(record:Recording,stage:Pick<Stage,'range'|'slot'|'cumulativeMs'>):VerifiedRetrace|undefined {
  const {range,slot}=stage, {moves,scramble}=record;
  if(!range || !Number.isInteger(range.first) || !Number.isInteger(range.last) || range.first<1 ||
    range.last>moves.length || range.last<range.first || moves[range.last-1].ts!==stage.cumulativeMs ||
    !scramble || moves.some(m=>!token.test(m.m)))return;
  const start=range.first-1, segment=moves.slice(start,range.last);
  if(start && (moves[start-1].ts!==range.startMs || segment[0].ts<=range.startMs))return;
  const loop=longestReturn(segment);
  if(!loop || loop.count===segment.length)return;
  const {offset,count}=loop;
  const omit=(line:string[])=>[...line.slice(0,offset),...line.slice(offset+count)];
  const pre=[scramble,...moves.slice(0,start).map(m=>m.m)].join(' ');
  const raw=segment.map(m=>m.m);
  const initial=applyScramble(3,pre);
  const endpoint=advance(initial,raw);
  if(!facesEqual(endpoint,advance(initial,omit(raw))) || !isSolvedFaces(advance(endpoint,moves.slice(range.last).map(m=>m.m))))return;
  const shown=reviewAlg(pre,raw.join(' '),recordingRotation(record),true);
  if(slot && !practiceSlot(slot))return;
  const line=inViewerGrip(shown.alg,practiceSlot(slot))?.split(' ');
  if(!line || line.length!==raw.length || line.some(m=>!token.test(m)))return;
  const yaw=reviewSlotYaw[slot??'']??'';
  const setup=[shown.setup,yaw].filter(Boolean).join(' ');
  const shorter=omit(line);
  // Never prescribe a line that would fail its own device check. If there
  // are multiple separate returns, leave the full replay available instead.
  let check=applyScramble(3,setup);
  const seen=new Set([toFaceletString(check)]);
  for(const m of shorter){
    check=applyOneToken(check,m);
    const key=toFaceletString(check);
    if(seen.has(key))return;
    seen.add(key);
  }
  const target=applyScramble(3,[shown.setup,shown.alg,yaw].join(' '));
  if(!facesEqual(target,check))return;
  return {first:range.first+offset,last:range.first+offset+count-1,setup,original:line,shorter};
}

// A practice cube reports faces in its own centre coordinates. Match one
// fixed orientation for the entire run, including non-white original crosses.
function inDeviceFrame(setup:string,rotation:string){
  const faces=toFaceletString(applyScramble(3,setup+' '+rotation));
  const centers=new Map(Array.from('URFDLB',(face,i)=>[faces[9*i+4],face]));
  return Array.from(faces,f=>centers.get(f)).join('');
}

export type TurnResult='clean'|'return'|'uncertain'|'wrong';
/** Compare every reported face state, not just the final turn or manual mark. */
export function gradeTrace(plan:VerifiedRetrace,initial:string,trace:readonly (SolveMove & {faces:string})[]):TurnResult {

  const start=fromFaceletString(initial);
  if(!trace.length || !start)return 'uncertain';
  let state:CubeFaces=start;
  // Keep only frames whose start state exactly matches the tracked setup.
  const frames=CUBE_ORIENTATIONS.filter(({value})=>inDeviceFrame(plan.setup,value)===initial);
  if(!frames.length)return 'uncertain';
  const seen=new Set([initial]);
  let repeated=false;
  for(const [i,{m,ts,faces}] of trace.entries()){
    if(!token.test(m) || !Number.isFinite(ts) || (i && ts<=trace[i-1].ts))return 'uncertain';
    state=applyOneToken(state,m);
    if(toFaceletString(state)!==faces)return 'uncertain';
    if(seen.has(faces))repeated=true;
    seen.add(faces);
  }
  const end=[plan.setup,...plan.shorter].join(' ');
  if(!frames.some(({value})=>inDeviceFrame(end,value)===toFaceletString(state)))return 'wrong';
  if(longestReturn(trace))return 'return';
  return repeated?'uncertain':'clean';
}
