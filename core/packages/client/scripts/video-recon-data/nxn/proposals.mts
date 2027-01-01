/** Local camera proposals from the same grid and facelet numbering as the web player. */
import { assert, checkTimeline, json, write, type Job } from './job.mts';
import type { CubePreview } from '../../../lib/video-recon/multi/types.ts';
import { searchGeometry } from './search-geometry.mts';
import { resetTrials } from './cross-paths.mts';
import { playTurns } from '../../../lib/video-recon/multi/geometry.ts';
import { gridFrame, gridRGB } from '../../../lib/video-recon/multi/grid-observation.ts';
import { fitGrid } from '../../../lib/video-recon/multi/grid-fit.ts';
import { observePreview } from '../../../lib/video-recon/multi/cube-preview.ts';

export function measure(
  job: Job, readFrame: (i: number) => Uint8Array, seconds?: number, preview?: (sample: CubePreview) => void,
): void {
  const opts: { order: number; scramble: string } = json(job, 'input');
  const n=opts.order;
  resetTrials(job);
  const { puzzle, rotations } = searchGeometry(n);
  const facelets=puzzle.slots.length;
  const turns=puzzle.turns.filter(t=>!t.setupOnly&&!t.rotation);
  assert(n>=4&&n<=7&&opts.scramble.trim());
  const initial=playTurns(puzzle,puzzle.parse(opts.scramble));
  const out:string[]=[];
  out.push([n, facelets, rotations.length, turns.length].join(' '));
  out.push(Array.from(initial).join(' '));
  out.push(Array.from(puzzle.solved).join(' '));
  for(const s of puzzle.slots)out.push([...s.center,...s.normal].join(' '));
  for(const r of rotations){
    const columns=[0,1,2].map(k=>puzzle.slots[r.to[puzzle.slots.findIndex(s=>s.normal[k]===1)]].normal)
    out.push([r.token.replaceAll(' ','_')||'-',...columns.flat(),...r.to].join(' '));
  }
  for(const t of turns){
    const {axis,mask,quarters}=t.cube!;
    out.push([t.token,axis,mask,quarters,...t.to].join(' '));
  }
  write(job, 'shape.txt', out.join('\n')+'\n');
  const rgb = new Uint16Array(32**3);
  for(let i=0;i<rgb.length;i++){
    const r=(i&31)*8+4, g=((i>>5)&31)*8+4, b=((i>>10)&31)*8+4;
    rgb[i]=gridRGB(r,g,b);
  }
  job.set('ink.bin', new Uint8Array(rgb.buffer));
  const {side,frames}=json(job, 'crop');
  const track=json(job, 'boxes');
  const {time,boxes}=track;
  checkTimeline(track, frames);
  assert(boxes.length === frames);
  const stride = side * side * 3;
  const list:string[]=[];
  const positions=new Set<number>();
  // The operator may leave the camera running after the finish. Choose the
  // most active interval of the recorded result's duration. Keep padding for
  // pickup, release and lockups. No reference steps are used for this.
  const expected=Math.round(Number(seconds)*track.source.fps);
  let first=0, last=frames-1;
  if(expected>0 && expected+6*track.source.fps<frames){
    const change:number[]=json(job, 'motion').change;
    assert(change.length===frames-1 && change.every(Number.isFinite));
    const values=change.slice().sort((a,b)=>a-b);
    const limit=values[Math.floor(.8*values.length)]||1;
    const integral=[0];
    for(const y of change)integral.push(integral[integral.length-1]+Math.min(1,y/limit));
    let best=-Infinity, at=0;
    for(let i=0;i+expected<frames;i++){
      const value=integral[i+expected]-integral[i];
      if(value>best){best=value;at=i}
    }
    const pad=Math.round(2.4*track.source.fps);
    first=Math.max(0,at-pad);
    last=Math.min(frames-1,at+expected+pad);
  }
  write(job, 'window.json', JSON.stringify({first,last,frames,expected:expected||null}));

  // The first and last seconds can include an empty table before or after
  // pickup. Fit extra hypotheses throughout those intervals.
  for(let i=0;i<frames;i++){
    const range=Math.min(time[i]-time[0],time[frames-1]-time[i],Math.abs(time[i]-time[first]),Math.abs(time[i]-time[last]));
    const step=Math.round(track.source.fps*(range<6?.14:1.25));
    if(i%Math.max(1,step)===0||i===frames-1)positions.add(i);
  }
  // All consumers finish synchronously before the next frame arrives.
  const rgba = new Uint8ClampedArray(side * side * 4);
  let nextPreview = 0;
  for(const i of positions){
    const bytes = readFrame(i);
    assert(bytes.length === stride, 'Incomplete camera frame ' + i);
    for(let j=0,k=0;j<stride;j+=3,k+=4){
      rgba[k]=bytes[j+2];rgba[k+1]=bytes[j+1];rgba[k+2]=bytes[j];rgba[k+3]=255;
    }
    const pixels={time:time[i],width:side,height:side,data:rgba};
    const frame=gridFrame(pixels,side,undefined,n);
    const len=side*Math.max(.26,Math.min(.8,track.medianWidth/boxes[i][2]*.74));
    const seed=frame.candidates.find(x=>Math.hypot(x.x-side/2,x.y-side/2)<side*.25&&x.pose);
    const poses=fitGrid(frame,n,{x:side/2,y:side/2,score:1,size:len},seed,len,6);
    if (preview && poses.length && performance.now() >= nextPreview) {
      nextPreview = performance.now() + 150;
      try {
        const sample = observePreview(pixels, poses[0], puzzle);
        preview({ ...sample, frame: track.first + i });
      } catch { /* Preview is optional and never used to rank poses. */ }
    }
    list.push([i,poses.length].join(' '));
    for(const p of poses)list.push([p.x,p.y,p.scale,p.perspective,...p.right,...p.up,...p.toward,p.score].join(' '));
  }
  write(job, 'seeds.txt', list.join('\n') + '\n');
  job.report?.('frames',frames,'proposals',positions.size,'slots',facelets,'moves',turns.length);
}
