/** Convert a fully joined, timestamped read to the site's replay protocol. */
import { assert, checkTimeline, json, text, type Job } from './job.mts';
import {checkReconCompletion} from '@cuberoot/shared/recon-completion';
import { searchGeometry } from './search-geometry.mts';
import {playTurns,applyTurn} from '../../../lib/video-recon/multi/geometry.ts';
import {viewpoint} from '../../../lib/video-recon/multi/camera-fit.ts';
import {orientNxNReplay} from '../../../lib/video-recon/multi/four-grip.ts';
import type {MultiResult,VideoTurn} from '../../../lib/video-recon/multi/types.ts';
import {fourWideToken} from '../../../lib/video-recon/score-four-replay.ts';
import {compactTurns,type Step,type StepRange} from './steps.mts';
import {computeStm} from '../../../lib/recon-stats.ts';
type Trace=NonNullable<MultiResult['diagnostics']>;
type Solved={
  alternatives?: {meeting?: unknown},
  order:number,scramble:string,mean:number,forwardDir:string,reverseDir:string,
  replay:string,uniform:boolean,first:number,last:number,anchorFit:number[],
  start:Step[],end:Step[],seam:string[],join:{differences:number,frame:number,sec:number,exactFrames:number},
};
type Segment = (order: number, scramble: string, moves: string[]) => Promise<string>;

export async function verifyReplay(job: Job, folder: string, elapsed: number, segment?: Segment, play: typeof playTurns = playTurns) {
  const read = (name: string) => json(job, name);
  const joined=read(folder+'/joined') as Solved;
  assert(joined.replay==='solved'&&joined.uniform&&joined.join.differences===0);
  const {order,scramble,join:meeting}=joined;
  const { puzzle, rotations: orientations, turns } = searchGeometry(order);
  const {source,time,boxes,first}=read('boxes') as {
    source:{width:number,height:number},time:number[],boxes:[number,number,number][],first:number,
  };
  const {change}=read('motion') as {change:number[]};
  const {side,frames}=read('crop');
  checkTimeline({time,first}, frames);
  assert(boxes.length === frames && change.length === frames - 1, 'Incomplete tracking observations');
  assert(first <= joined.first && joined.first <= meeting.frame && meeting.frame <= joined.last &&
    joined.last < first + frames, 'Meeting outside the selected frames');
  const {width,height}=source;
  const followCrops=boxes.map(([x,y,d])=>({x:x/width,y:y/height,width:d/width,height:d/height}));
  const track:Trace['track']=[];
  const event=puzzle.id;
  assert(event==='444'||event==='555'||event==='666'||event==='777');
  const paths = new Array<string>(joined.last - joined.first + 1);
  for(const reverse of [false,true]){
    const dir=reverse?joined.reverseDir:joined.forwardDir;
    const path=dir + '/' + (reverse?'reverse':'forward') + (joined.alternatives?.meeting?'.matched':'.path');
    for(const line of text(job, path).trim().split('\n')){
      const frame = Number.parseInt(line, 10) + first;
      if (frame >= joined.first && frame <= joined.last && reverse === (frame > meeting.frame))
        paths[frame - joined.first] = line;
    }
  }
  const joinSeconds=(time[meeting.frame-first]+(time[meeting.frame-first+1]??meeting.sec))/2;
  let prior;
  for(let i=joined.first;i<=joined.last;i++){
    const line = paths[i - joined.first];
    assert(line, 'Missing joined view at frame ' + i);
    const row = line.split(/\s+/);
    const [x,y,scale,perspective,rx,ry,rz,ux,uy,uz,tx,ty,tz]=row.slice(7,20).map(Number);
    const p=viewpoint({x,y,scale,perspective,right:[rx,ry,rz],up:[ux,uy,uz],toward:[tx,ty,tz]},prior);
    prior=p;
    track.push({time:time[i-first],pose:[x,y,scale,p.yaw,p.pitch,p.roll,perspective],fit:Number(row[2]),motion:change[i-first-1]||0});
  }
  const ranges:StepRange[]=[...compactTurns(joined.start,false,turns,first,time,change),...joined.seam.map(token=>({token,open:joinSeconds,close:joinSeconds,fit:1,rotation:true})),...compactTurns(joined.end,true,turns,first,time,change)];
  const moves:VideoTurn[]=[],intervals:Trace['intervals']=[];
  for(const [i,r] of ranges.entries()){
    const a=ranges[i-1]?.close??time[0],b=ranges[i+1]?.open??time.at(-1)!;
    const start=r.rotation?r.open:Math.max(r.open-.039,(r.open+a)/2);
    const end=r.rotation?r.close:Math.min(r.close+.039,(r.close+b)/2);
    assert(start<=end&&start>=time[0]&&end<=time.at(-1)!);
    moves.push({token:r.token,start,end,uncertain:r.fit<.48,inferredTiming:true});
    if(!r.rotation)intervals.push({from:start,to:end,peak:(start+end)/2,fit:r.fit,token:r.token});
  }
  const base:MultiResult={
    event,puzzle:event,status:'matched',scramble,moves,frames:time.length,frameTimes:time,
    elapsedMs:Number(elapsed),coverage:track.filter(r=>r.fit>=.55).length/time.length,
    diagnostics:{version:'nxn-local-v1',width:side,height:side,anchor:joined.last-first,followCrops,track,intervals,
      finishScore:joined.anchorFit[1],candidates:moves.length,matchFraction:joined.mean},
  };
  const replay=orientNxNReplay(base);
  assert(replay.diagnostics?.playerView,'Could not verify the player orientation');
  const rotated=replay.moves.map(m=>m.token);
  const body=[replay.initialGrip,...rotated].filter(Boolean).join(' ');
  const final=play(puzzle,puzzle.parse(scramble+' '+body));
  assert(orientations.some(t=>applyTurn(puzzle.solved,t).every((v,i)=>v===final[i])));
  assert(!/(?:^|\s)\d*b(?=$|[\s2'])/.test(body));
  const lines=segment
    ? await segment(order,scramble,body.split(/\s+/))
    : [replay.initialGrip?replay.initialGrip+' // inspection':'',rotated.join(' ')].filter(Boolean).join('\n');
  const solution=lines.split('\n').map(line=>{
    const [alg,...comments]=line.split('//');
    return [alg.replace(/(^|\s)(\d*)([URFDL])w(?=2?'?(?:$|\s))/g,(_s,a,b,c)=>a+b+c.toLowerCase()),...comments].join('//');
  }).join('\n');
  const canonical=solution.replace(/\/\/.*/g,'').trim().split(/\s+/).map(fourWideToken);
  const parsed = puzzle.parse(canonical.join(' ')), original = puzzle.parse(body);
  assert(parsed.length === original.length && parsed.every((move, i) => move === original[i]),
    'Reformatted moves differ from the verified replay');
  const proof=await checkReconCompletion({event:order+'x'+order,scramble,solution});
  assert(proof.status === 'solved', 'Replay does not solve the selected scramble');
  const score={steps:computeStm(solution,order+'x'+order),rotations:rotated.filter(m=>/^[xyz]/.test(m)).length};
  return { ...replay, ...score, solution };
}
