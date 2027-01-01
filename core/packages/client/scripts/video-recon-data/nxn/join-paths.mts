import { recoverFrontier } from './frontier.mts';
import {compactTurns} from './steps.mts';
/** Join independent readings only where every sticker agrees at the same
 * frame, up to a rigid whole-cube orientation. Use only the video, the
 * selected competition scramble and the solved state. */
import { assert, checkTimeline, json, text, write, type Job } from './job.mts';
import { searchGeometry } from './search-geometry.mts';
import { previousContacts } from './cross-paths.mts';
import {applyTurn,playTurns} from '../../../lib/video-recon/multi/geometry.ts';
import {checkReconCompletion} from '@cuberoot/shared/recon-completion';

interface Parallel {
  searchPair: typeof import('./parallel.mts').searchPair;
  commands: [string[], string[]];
}

export async function stitch(
  job: Job, output: string, forwardDir = output, reverseDir = output, parallel?: Parallel,
): Promise<void> {
  const file = (name: string) => json(job, name);
  const {order,scramble}=file('input') as {order:number,scramble:string};
  const {first,time}=file('boxes') as {first:number,time:number[]};
  const crop=file('crop') as {frames:number,fps:number};
  checkTimeline({ time, first }, crop.frames);
  assert(scramble.trim());
  const { puzzle, rotations, turns } = searchGeometry(order);
  const initial=playTurns(puzzle,puzzle.parse(scramble));
  function readPath(dir:string,reverse:boolean,until?:number){
    const lines=text(job, dir + '/' + (reverse?'reverse':'forward') + (until===undefined?'.path':'.matched')).trim().split('\n');
    let state=reverse?puzzle.solved:initial,last=-1,area=0;
    let board = state.join('');
    const steps=lines.map((row,i)=>{
      const fields=row.split(/\s+/),frame=Number(fields[0]),move=fields[1],fit=Number(fields[2]),mass=Number(fields[3]);
      assert(fields.length===21 && Number.isFinite(fit)&& Number.isFinite(mass));
      assert(Number.isInteger(frame)&&frame>=0&&frame<time.length&&(i===0?move==='-':frame===last+(reverse?-1:1)));
      if(move!=='-'){
        const turn=turns.get(move);
        assert(turn&&!turn.rotation);
        state=applyTurn(state,turn);
        board = state.join('');
      }
      assert(board === fields[20],'Corrupted state at '+frame);
      last=frame;
      area+=Math.min(1,Math.max(0,fit))*Math.min(1,mass/(.5*order*order));
      return {frame,move,fit,mass,state,area,angle:Number(fields[6]),pose: move === '-' ? undefined : fields.slice(7,20).map(Number)};
    });
    const bounds=dir + '/window.json';
    let begin=0,end=time.length-1;
    if(job.has(bounds)){
      const w = file(dir + '/window'), expected = file('window');
      assert(Object.keys(w).length === Object.keys(expected).length &&
        Object.keys(w).every(key => w[key] === expected[key]), 'Mismatched search window');
      assert(w.frames===time.length && Number.isInteger(w.first) && Number.isInteger(w.last));
      assert(0<=w.first&&w.last<w.frames&&w.last>w.first);
      if(w.first!==0||w.last!==w.frames-1){
        assert(w.expected>0&&w.last-w.first>=w.expected+Math.floor(crop.fps*2.35),'Insufficient footage');
        begin=w.first;end=w.last;
      }
    }
    assert(last===(until??(reverse?begin:end)),'Partial clip');
    assert(steps[0].frame>=begin&&steps[0].frame<=end);
    return steps;
  }
  const pair=parallel ? await parallel.searchPair(parallel.commands,reverse=>readPath(output,reverse),time.length,order,rotations) : undefined;
  if(pair)write(job, output + '/parallel.json', JSON.stringify(pair.timing));
  let front=pair?.front??readPath(forwardDir,false),back=pair?.back??readPath(reverseDir,true);
  type Observation=typeof front[number];
  type Meeting={f:number,r:number,rot:number,error:number,quality:number};
  function match(front: Observation[], back: Observation[], bound?: Meeting, exactOnly = false) {
    // Seed the bound with the controller's verified contact. Keep the same
    // chronological tie-break even if the reverse process finishes first.
    let best = bound, count = 0, low = Infinity, high = -Infinity;
    for (let f = 0; f < front.length; f++) {
      const a = front[f], r = back[0].frame - a.frame;
      if (r < 0 || r >= back.length) continue;
      const b = back[r];
      assert(a.frame === b.frame);
      for (let k = 0; k < rotations.length; k++) {
        const { to } = rotations[k];
        const limit = exactOnly ? 0 : best?.error ?? Infinity;
        let error = 0;
        for (let j = 0; j < to.length && error <= limit; j++) {
          if (a.state[to[j]] !== b.state[j]) error++;
        }
        if (error > limit) continue;
        if (error === 0) {
          count++;
          low = Math.min(low, a.frame);
          high = Math.max(high, a.frame);
        }
        const quality = a.area + b.area + 4 * (a.fit + b.fit) - 2 * (Math.abs(a.angle) + Math.abs(b.angle));
        if (!best || error < best.error || quality > best.quality) best = { f, r, rot: k, error, quality };
      }
    }
    return { best, count, low, high };
  }
  const bound = pair?.contact ? { ...pair.contact, error: 0, quality: -Infinity } : undefined;
  let { best, count, low, high } = match(front, back, bound);
  assert(best && (!pair?.contact || count > 0));
  let alternatives;
  if(best.error && output===forwardDir && output===reverseDir){
    alternatives=recoverFrontier(job, output,puzzle,rotations,initial,
      front[0].frame,back[0].frame,back.at(-1)!.frame,front.at(-1)!.frame);
    const hit=alternatives?.meeting;
    if(hit){
      const a=readPath(output,false,hit.frame), b=readPath(output,true,hit.frame);
      assert(a[0].frame===front[0].frame && b[0].frame===back[0].frame);
      assert(rotations[hit.rotation].to.every((to,i)=>a.at(-1)!.state[to]===b.at(-1)!.state[i]));
      front=a;back=b;
      best={f:a.length-1,r:b.length-1,rot:hit.rotation,error:0,quality:hit.quality};
      ({count,low,high}=hit);
    } else {
      // Reuse one side of an earlier attempt only after this reader, including
      // its alternate parents, has failed. Never search another clip or job.
      for (const other of previousContacts(job, output, front, back, rotations, order)) {
        const a = other.reverse ? front : readPath(other.dir, false);
        const b = other.reverse ? readPath(other.dir, true) : back;
        const cross = match(a, b, undefined, true);
        if (!cross.best || !cross.count) continue;
        front = a;
        back = b;
        if (other.reverse) reverseDir = other.dir;
        else forwardDir = other.dir;
        best = cross.best;
        ({ count, low, high } = cross);
        break;
      }
    }
  }
  const meet = best;
  const meeting=front[meet.f].frame;
  let total = 0;
  for (let i = 0; i <= meet.f; i++) total += front[i].fit;
  for (let i = meet.r - 1; i >= 0; i--) total += back[i].fit;
  const mean = total / (meet.f + 1 + meet.r);
  const base={order,scramble,frames:time.length,forwardDir,reverseDir,first:first+front[0].frame,last:first+back[0].frame,
    alternatives,anchorFit:[front[0].fit,back[0].fit],mean,join:{frame:first+meeting,sec:time[meeting],differences:meet.error,
      exactFrames:count,firstExact:count?first+low:null,lastExact:count?first+high:null,rotation:rotations[meet.rot].inverse}};
  function save(value:unknown){
    write(job, output + '/joined.json', JSON.stringify(value, null, 2) + '\n');
  }
  function from(row:Observation,invert:boolean){
    const move=invert?turns.get(row.move)!.inverse:row.move;
    return {move,frame:row.frame+first,seconds:time[row.frame],fit:row.fit,pose:row.pose};
  }
  // Keep these candidates outside the replay so an unjoined path cannot
  // be treated as a reconstruction. Frame numbers refer to the entire source.
  const candidates = compactTurns(front.filter(v=>v.move!=='-').map(v=>from(v,false)),false,
    turns,first,time,file('motion').change);
  write(job, output + '/forward.steps.json', JSON.stringify(candidates, null, 2) + '\n');
  if(meet.error===0){
    const a=front.slice(0,meet.f+1).filter(v=>v.move!=='-').map(v=>from(v,false));
    const b=back.slice(1,meet.r+1).reverse().filter(v=>v.move!=='-').map(v=>from(v,true));
    const seam=rotations[meet.rot].inverse.trim().split(' ').filter(Boolean);
    const words=[...a.map(v=>v.move),...seam,...b.map(v=>v.move)];
    const solved=playTurns(puzzle,puzzle.parse(words.join(' ')),initial);
    const uniform=rotations.some(r=>applyTurn(puzzle.solved,r).every((v,j)=>v===solved[j]));
    assert(uniform,'Joined path did not replay to the solved state');
    const check=await checkReconCompletion({event:order+'x'+order,scramble,solution:words.join(' ')});
    const report={...base,uniform,replay:check.status,count:a.length+b.length};
    save({...report,start:a,seam,end:b,raw:words.join(' ')});
    job.report?.(JSON.stringify({...report,scramble:undefined}));
  }else{
    save({...base,uniform:false});
    job.report?.(JSON.stringify({...base,scramble:undefined}));
  }
}
