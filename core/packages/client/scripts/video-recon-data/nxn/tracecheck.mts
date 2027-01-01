/** Run only on frozen video results. No reference data enters tracking,
 * selection of a hypothesis, the completion test, or the player bundle. */
import { readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';
import { Alg } from 'cubing/alg';
import { cleanReconCubeStateMoves } from '@cuberoot/shared/recon-completion';
import { compareCubeFailure } from '../../../lib/video-recon/compare-four-failure.ts';
import { scoreFourReplay } from '../../../lib/video-recon/score-four-replay.ts';
import type { MultiResult, FourFailureTrack } from '../../../lib/video-recon/multi/types.ts';

const [base,...list]=process.argv.slice(2);
const read=(p:string)=> JSON.parse(readFileSync(p, 'utf8'));
const hash=(p:string)=>createHash('sha256').update(readFileSync(p)).digest('hex');
function track(dir:string,reverse:boolean):FourFailureTrack {
  const rows=readFileSync(join(dir,(reverse?'reverse':'forward')+'.path'),'utf8').trim().split('\n').map(row=>row.split(/\s+/));
  const start=Number(rows[0][0]);
  const moves:FourFailureTrack['moves']=[];
  for(const [i,row] of rows.entries()) {
    assert.equal(Number(row[0]),start+(reverse?-1:1)*i);
    assert.equal(row.length,21);
    if(row[1]!=='-')moves.push([Number(row[0]),row[1]]);
  }
  return {reverse,frame:start,initial:rows[0][20],moves};
}
async function compare(id:string) {
  assert(/^[1-9]\d*$/.test(id));
  const dir=join(base,'nxn/public/nz-'+id);
  const file=join(dir,'verification.json');
  const signature=hash(file);
  const ev=read(file);
  assert.equal(ev.source,'pixels');
  assert(ev.fullClip && ev.mode==='given' && ev.verifiedScramble);
  assert(/^[A-Za-z0-9_-]+$/.test(ev.version));
  const source=join(dir,ev.version);
  const result=read(join(source,'joined.json'));
  const boxes=read(join(dir,'boxes.json'));
  const times:number[]=boxes.time;
  const first=Number(boxes.first);
  const {order,scramble}=result;
  assert.equal(order,ev.order);
  assert.equal(scramble,ev.scramble);
  assert.equal(ev.frames,times.length);
  const receipt=join(base,'library/readback',id+'.json');
  const key=existsSync(receipt)?read(receipt):null;
  if(!key?.solution||scramble!==key.wcaScramble||key.event!==order+'x'+order)return;
  const ref=new Alg(cleanReconCubeStateMoves(key.solution)).expand().toString().trim().split(/\s+/)
    .map(word=>word.replace(/^([2-6]?[RLUDFBrludfb]w?|[xyz])3('?)$/,(_,stem,prime)=>stem+(prime?'':"'"))).join(' ');
  const shared={version:ev.version,jobSha256:ev.jobSha256,proof:signature,reference:hash(receipt),siteId:key.id,first,source:'after-run'};
  const text='无法确定最先出现差异的动作。';
  let record:Record<string,unknown>={...shared,text};
  if(ev.solved) {
    if(order!==4)return;
    const path=join(source,'replay.json');
    assert.equal(ev.replayHash,hash(path));
    const play=read(path) as MultiResult;
    const check=await scoreFourReplay(play,scramble,ref);
    assert(check.solved && check.initial && check.timeline && !check.referenceSource);
    const delta=check.detail.find(r=>!r.matched);
    const frame=delta?times.findIndex(t=>t>=delta.at-1e-6):-1;
    const label='与人工复盘按步序对照，'+check.hits+' / '+check.expected+' 步的状态吻合。';
    record={...shared,matched:check.hits,total:check.expected,firstDifference:delta,frame:frame<0?null:frame+first,
      text:label+(delta?'第 '+delta.turn+' 步起出现差异'+(frame>=0?'（原片第 '+(first+frame)+' 帧）':'')+'。':''),steps:check.detail};
  } else {
    const tracks=[track(join(dir,result.forwardDir),false),track(join(dir,result.reverseDir),true)];
    const event=String(order).repeat(3) as '444'|'555'|'666'|'777';
    const gap=compareCubeFailure({event,puzzle:event,status:'failed',scramble,frameTimes:times,frames:times.length,
      moves:[],coverage:0,elapsedMs:ev.elapsedMs,failure:{stage:'searching',tracks}},ref,true);
    if(gap) {
      const at=gap.frame+first,end=gap.lastFrame+first;
      const options=gap.alternatives.map(a=>({...a,frame:first+a.frame}));
      const words=options.map(o=>o.token).join(' 或 ');
      const label='从开头跟人工复盘对照，第 '+gap.step+' 步开始分开（原片第 '+at+'–'+end+' 帧）。';
      record={...shared,gap:{...gap,alternatives:options,frame:at,lastFrame:end},
        text:label+'人工记为 '+gap.expected+'，'+(words?'工具候选为 '+words:'工具的动作方向还不能确定')+'。动作顺序或合并方式也可能造成差异。'};
    }
  }
  assert.equal(hash(file),signature,'changed during comparison');
  const dest=join(dir,'comparison.json');
  writeFileSync(dest+'.part',JSON.stringify(record,null,2)+'\n');
  renameSync(dest+'.part',dest);
  console.log(id,record.text);
}
for(const id of list) {
  try {await compare(id)} catch(e) {console.error(id,String(e).slice(0,120));process.exitCode=1}
}

