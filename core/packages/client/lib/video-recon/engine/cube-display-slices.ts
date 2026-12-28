import turns from '../pose-fitter/tables/render-turns.json';
import {axisAngle,multiply} from './cube-motion';
import type {CubePose,Quaternion,V3} from './cube-motion';
import type {MoveStep} from './move-search-types';
const moveTurns=turns as Record<string,{axis:number;angles:number[]}>;
const quarter=(angle:number)=>((angle%360)+360)%360;
const minAlignment = Math.cos(30 * Math.PI / 360);

// A wrist flick can cross a quarter-turn and return while both outer
// layers land. Confirm the same target for 50 ms (shorter than a regrip),
// including samples during later face turns and just past the final commit.
function holdsTarget(rows: readonly { frame: number; pose: CubePose }[], start: number, target: Quaternion, fps: number) {
  for (let i = start; i < rows.length; i++) {
    const elapsed = rows[i].frame - rows[start].frame;
    if (elapsed > fps * .12) return false;
    const rotation = rows[i].pose.rotation;
    const alignment = Math.abs(target.reduce((sum, v, j) => sum + v * rotation[j], 0));
    if (!(alignment >= minAlignment)) return false;
    if (elapsed >= fps * .05 - 1e-9) return true;
  }
  return false;
}
export interface DisplaySlice {startFrame:number;frame:number;beforeFrame:number;afterFrame:number;sourceFrames:number[];moves:string[];axis:number;coreDegrees:number;coreRotation:string}

/** Resolve only the slice/simultaneous ambiguity, using measured core motion.
 * Two equal outer rotations plus the observed opposing rigid quarter-turn are
 * exactly a middle-layer turn. Short lead/settle windows match the earlier
 * standalone renderer. One overlapping different-axis landing may share the lead-in. */
export function displaySliceCommits(input:readonly {frame:number;pose:CubePose}[],steps:readonly MoveStep[],fps:number):DisplaySlice[] {
 const end=steps.at(-1)?.frame_index??Infinity,rows=input.filter(row=>row.frame<=end);
 const indices=new Map(rows.map((row,i)=>[row.frame,i]));
 const events=steps.filter(step=>step.state_moves.length),committed=new Map(events.map(step=>[step.frame_index, step]));
 const resolve=(first:number,last:number,raw:string[]):DisplaySlice|undefined=>{
  if(raw.length<2||first===0)return;
  const parsed=raw.map(move=>moveTurns[move.replaceAll('’',"'").replace(/2'$/,'2')]);
  if(parsed.some(turn=>!turn)||parsed.some(turn=>turn.axis!==parsed[0].axis||turn.angles[1]!==0))return;
  const outer=[0,2].map(layer=>quarter(parsed.reduce((sum,turn)=>sum+turn.angles[layer],0)));
  if(!outer[0]||outer[0]!==outer[1])return;
  const axis=parsed[0].axis,coreDegrees=-outer[0],vector:V3=[0,0,0];vector[axis]=coreDegrees*Math.PI/180;
  const expected=axisAngle(vector),before:number[]=[],after:number[]=[last];
  for (let i = first - 1; i >= 0 && rows[first].frame - rows[i].frame <= fps * .12 + 1e-9; i--) {
    before.push(i);
    const landing = committed.get(rows[i].frame);
    if (!landing) continue;
    // A turn on another axis may land with this slice already in motion.
    const pose = rows[i].pose;
    const overlapping = pose.axis === axis
      && pose.angles.some(angle => Math.abs(angle - 90 * Math.round(angle / 90)) >= 12)
      && landing.state_moves.every(move => {
        const turn = moveTurns[move.replaceAll('’', "'").replace(/2'$/, '2')];
        return turn && turn.axis !== axis;
      });
    if (overlapping && i > 0 && !committed.has(rows[i - 1].frame)
      && rows[first].frame - rows[i - 1].frame <= fps * .12) before.push(i - 1);
    break;
  }
  for(let i=last+1;i<rows.length&&rows[i].frame-rows[last].frame<=fps*.085+1e-9;i++){if(committed.has(rows[i].frame))break;after.push(i);}
  for(const a of before)for(const b of after){
   // A pose within 30 degrees of a quarter/half turn already implies
   // at least 60 degrees of core motion from the lead-in pose.
   if(holdsTarget(input,b,multiply(rows[a].pose.rotation,expected),fps)){
    const coreRotation = Object.keys(moveTurns).find(move => /^[xyz](?:2|')?$/.test(move)
      && moveTurns[move].axis === axis && quarter(moveTurns[move].angles[0]) === quarter(coreDegrees));
    if (!coreRotation) continue;
    return {startFrame:rows[first].frame,frame:rows[last].frame,
    beforeFrame:rows[a].frame,afterFrame:rows[b].frame,sourceFrames:first===last?[rows[first].frame]:[rows[first].frame,rows[last].frame],moves:raw,axis,coreDegrees,coreRotation};
   }
  }
 };
 const result:DisplaySlice[]=[];
 for(let i=0;i<events.length;i++){
  const first=indices.get(events[i].frame_index);if(first==null)continue;
  let slice=resolve(first,first,events[i].state_moves);
  if(!slice&&events[i].state_moves.length===1&&i+1<events.length&&events[i+1].state_moves.length===1&&events[i+1].frame_index-events[i].frame_index<=fps*.085+1e-9){
   const last=indices.get(events[i+1].frame_index);
   if(last!=null){slice=resolve(first,last,[...events[i].state_moves,...events[i+1].state_moves]);if(slice)i++;}
  }
  if(slice)result.push(slice);
 }
 return result;
}
