import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readPickup } from './pickup.mjs';
import { advance, cube, G } from './turns.mjs';

const run = promisify(execFile);
const fields = (row) => row.split(/\s+/);
const median = (xs) => [...xs].sort((a,b)=>a-b)[xs.length>>1];
const rotations = G.map(g=>Array.from(g.to));
function canonical(s) {
  let best = rotations[0];
  for (const perm of rotations) {
    for (let i=0;i<96;i++) {
      if (s[perm[i]]===s[best[i]]) continue;
      if (s[perm[i]]<s[best[i]]) best=perm;
      break;
    }
  }
  return best.map(i=>s[i]).join('');
}
const solved = canonical(cube.solved.join(''));

function quality(t) {
  if(!t.reverse||t.lines.length<38||Number(fields(t.lines.at(-1))[0])!==0) return -Infinity;
  const body=t.lines.slice(10,-15);
  return body.reduce((s,row)=>s+Number(fields(row)[3]),0)/body.length;
}

// Re-anchor at an observation with substantial sticker support, avoiding a
// partly completed turn. The prefix includes the move that reached that pose.
function pivot(t,fraction) {
  const head=Number(fields(t.lines[0])[0]);
  const centre=Math.round(head*(1-fraction));
  let index=centre;
  const support=(i)=>{
    const row=fields(t.lines[i]);
    return Number(row[3])*Number(row[4]);
  };
  for(let j=Math.max(1,centre-5);j<=Math.min(t.lines.length-2,centre+5);j++)
    if(support(j)>support(index)) index=j;
  return {row:fields(t.lines[index]),prefix:t.lines.slice(0,index+1)};
}

function anchor(dir,name,p,images,source,target) {
  const {row,prefix}=p;
  const pose=row.slice(9,22).map(Number);
  if(source!==target) {
    const {selection:{display:[width,height],crop},context,follow,boxes}=images;
    const [x,y,w]=boxes[Number(row[0])];
    const fixed=[width*crop.x,height*crop.y,width*crop.width/context.w,height*crop.height/context.h];
    const close=[x,y,w/follow.w,w/follow.h];
    const a=source==='follow'?close:fixed,b=target==='follow'?close:fixed;
    for (let j=0;j<2;j++) pose[j]=(a[j]+pose[j]*a[j+2]-b[j])/b[j+2];
    pose[2]*=a[2]/b[2];
  }
  assert(pose.every(Number.isFinite)&&pose[2]>0);
  const file=path.join(dir,name+'.anchor');
  fs.writeFileSync(file,[row[0],...pose,row[22]].join(' ')+'\n');
  return {file,prefix};
}

// A hand, mat or shirt can momentarily look like a cube. Require sustained
// visual support in the same image stream before admitting a pickup.
function onset(beam) {
  const a=[];
  for(let i=0;i<64;i++) {
    const hit=beam.frames.get(i)?.get(0);
    if(!hit)break;
    a.push(hit.fit*hit.mass);
  }
  if(a.length<8)return;
  const normal=median(a.slice(Math.floor(a.length/2)));
  if(normal<7)return;
  for(let i=0;i<=a.length-6;i++){
    const span=a.slice(i,i+6);
    if(Math.min(...span.slice(0,2))>=normal*.44 &&
        Math.min(...span)>normal*.28 && median(span)>=normal*.68)return i;
  }
}

function proposals(beams) {
  const estimates=beams.map(b=>onset(b.run)).filter(Number.isFinite);
  if(!estimates.length)return;
  const gate=Math.max(...estimates);
  const groups=new Map();
  for(const {run,view,key} of beams)for(const hit of run.candidates) {
    const {i,rank,state,fit,mass,gap}=hit;
    if(Math.abs(i-gate)>5||gap>12||mass<5)continue;
    const signature=canonical(state);
    if(signature===solved)continue;
    const q=(fit-.48)*Math.min(19,mass)-.75*gap-.14*Math.abs(i-gate);
    const g=groups.get(signature)??{support:[],q:-Infinity};
    if(q>g.q)Object.assign(g,{q,state,i,rank,mass,fit,gap,view,key});
    if(gap<.5&&fit>.72&&mass>=9)g.support.push({view,i});
    groups.set(signature,g);
  }
  const list=[...groups.values()].sort((a,b)=>b.q-a.q);
  return {gate,list};
}

async function inspect({executable,shape,inspection,dir},list) {
  const src=path.join(dir,'inspection.states');
  const dest=path.join(dir,'inspection.scores');
  fs.writeFileSync(src,list.map(x=>x.state).join('\n')+'\n');
  await run(executable,['inspect',shape,inspection,src,dest]);
  const scores=fs.readFileSync(dest,'utf8').trim().split('\n');
  assert.equal(scores.length,list.length);
  const ranked=scores.map((line,j)=>{
    const [state,value,evidence]=fields(line);
    assert.equal(state,list[j].state);
    assert(Number.isFinite(+value)&&Number.isInteger(+evidence));
    return {...list[j],value:+value,evidence:+evidence};
  }).sort((a,b)=>b.value-a.value||b.q-a.q);
  const top=ranked[0];
  const margin=top.value-ranked[1].value;
  const strong=top.evidence>=6 && top.value>=25 && margin>=Math.max(3,top.value*.015);
  return {top,margin,strong,leaders:ranked.slice(0,5)};
}

function validate(rows,state){
  let current=cube.solved;
  let prior;
  for(const row of rows) {
    const a=fields(row);
    if(prior!==undefined)assert.equal(Number(a[0]),prior-1);
    if(a[2]!=='-')current=advance(current,a[2]);
    assert.equal(current.join(''),a[22]);
    prior=Number(a[0]);
  }
  assert.equal(current.join(''),state);
}

// The input trajectories all originate at the observed solved cube.
// No scramble or reference solution is accepted by this procedure.
export async function recoverOpening({tracks,images,dir,track,views,executable,shape,inspection,note=()=>{}}) {
  const ranked=tracks.filter(Boolean).map(t=>({t,fit:quality(t)}))
    .filter(x=>Number.isFinite(x.fit)).sort((a,b)=>b.fit-a.fit);
  if(!ranked.length)return;
  const {t,fit}=ranked[0];
  const resume='resume-'+t.key;
  // A weak overall trajectory can lose the cube during an earlier fast
  // regrip. Reopen the camera search before the reduced stage ends.
  const early=fit<.72;
  const prior=await track([resume,t.view,'resume-motion',260,2401,23,early?3:6,1.53,1.4,1.2,.18,1.32,.12,1.2,24],true,
    anchor(dir,resume,pivot(t,early?.85:.35),images,t.view,t.view));
  if(!prior)return;
  const beams=[];
  const probes=views.map(view=>({view,fraction:.115}));
  probes.push({view:prior.view,fraction:.10});
  for(const {view,fraction} of probes) {
    const p=pivot(prior,fraction);
    if(beams.some(b=>b.view===view&&b.run.pivot.i===Number(p.row[0])))continue;
    const key='pickup-'+view+'-'+p.row[0]+'-'+t.key;
    const result=await track([key,view,'pickup',300,2401,26,6,1.24,.77,1.9,.25,1.1,.24,.8,9],true,
      anchor(dir,key,p,images,prior.view,view));
    if(!result)continue;
    const run=readPickup(fs.readFileSync(path.join(dir,key+'.beam'),'utf8'));
    assert.equal(run.pivot.state,p.row[22]);
    beams.push({view,run,key});
  }
  const proposed=proposals(beams);
  if(!proposed||proposed.list.length<2)return;
  const {gate,list}=proposed;
  const optical={source:t.key,fit,gate,candidates:list.length};
  let chosen,evidence;
  if(inspection) {
    const match=await inspect({executable,shape,inspection,dir},list);
    evidence={...optical,method:'inspection',...match};
    note('inspection-vote',evidence);
    if(match.strong)chosen=match.top;
  }
  if(!chosen && !inspection) {
    const reliable=list.filter(x=>x.support.length>=4 && new Set(x.support.map(o=>o.view)).size>=2);
    if(reliable.length!==1){note('uncertain-pickup',{...optical,competing:reliable.length});return;}
    chosen=reliable[0];
    evidence={...optical,method:'pickup',top:chosen};
    note('pickup-vote',evidence);
  }
  if(!chosen)return;
  const {view,i,rank,state}=chosen;
  const beam=beams.find(x=>x.key===chosen.key).run;
  const lines=beam.track(beam.frames.get(i).get(rank),prior.lines);
  validate(lines,state);
  return {initial:Uint8Array.from(state,Number),track:{key:'recovered-'+t.key,reverse:true,view,lines},evidence};
}
