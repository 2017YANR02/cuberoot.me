import type { AlgFile } from '@cuberoot/shared/alg';
import { isF2l, isOll, isSolved } from '@cuberoot/shared/timer/reconstruct/cfop-detect';
import { facesEqual, type CubeFaces } from '@cuberoot/shared/timer/reconstruct/state';
import { applyOneToken } from '@cuberoot/shared/timer/reconstruct/stage-segments';
import { compactPairTurns } from './replay-pair-trace';
import { reflected } from './replay-advanced-pairs';
import { inViewerGrip } from './replay-practice-view';
import { outer } from './replay-outer-turns';

type Entry={name:string;mirror:boolean;moves:string[]};
type Index=Map<string,Entry[]>;
const indices=new WeakMap<AlgFile,Index>();
const angles=['FR','FL','BL','BR'] as const;
const views=['Front Right','Front Left','Back Left','Back Right'];
const run=(s:CubeFaces,line:string[])=>line.reduce((f,m)=>applyOneToken(f,m),s);
const edges=(s:CubeFaces)=>[1,3,5,7].every(i=>s.U[i]===s.U[4]);
const corners=(s:CubeFaces)=>[s.F,s.R,s.B,s.L].every(f=>f[0]===f[2]);

// AUF may merge with the boundary turn. Strip it only for the lookup,
// then reconstruct both adjustments and verify the entire trace.
function body(line:string[]){
  const core=line.slice(Number(line[0]?.[0]==='U'),line.length-Number(line.at(-1)?.[0]==='U'));
  return core.length>=3?compactPairTurns(core)?.key:undefined;
}
function index(file:AlgFile){
  const saved=indices.get(file);
  if(saved)return saved;
  const result:Index=new Map();
  for(const c of file.cases)c.algs.forEach((group,i)=>{
    const orientation=c.oriNames?.[i];
    const slot=orientation?angles[views.indexOf(orientation)]:undefined;
    if(orientation&&!slot)return;
    for(const a of group){
      const line=outer(a.alg);
      if(!line)continue;
      const normalized=inViewerGrip(line.join(' '),slot);
      if(!normalized)continue;
      for(const mirror of [false,true]){
        const moves=compactPairTurns((mirror?reflected(normalized):normalized).split(' '))?.moves;
        const key=moves && body(moves);
        if(!moves||!key)continue;
        const bucket=result.get(key)??[];
        bucket.push({name:c.name,moves,mirror});
        result.set(key,bucket);
      }
    }
  });
  indices.set(file,result);
  return result;
}

const aufs=['','U','U2',"U'"];
function hit(file:AlgFile,start:CubeFaces,target:CubeFaces,raw:string[],post:boolean){
  const trace=compactPairTurns(raw);
  if(!trace || !facesEqual(run(start,trace.moves),target))return;
  for(const slot of angles){
    const viewed=inViewerGrip(trace.moves.join(' '),slot)?.split(' ');
    const key=viewed && body(viewed);
    if(!key)continue;
    const entries=index(file).get(key);
    if(!entries)continue;
    for(const entry of entries){
      for(const before of aufs)for(const after of post?aufs:['']){
        const sequence=[before,...entry.moves,after].filter(Boolean);
        if(compactPairTurns(sequence)?.key===compactPairTurns(viewed!)?.key)
          return {source:file.set,name:entry.name,mirror:entry.mirror};
      }
    }
  }
}

export type ExecutionProof={source:string;name:string;mirror:boolean;after?:number};
export function executionProof(files:AlgFile[],start:CubeFaces,target:CubeFaces,raw:string[],label:string):ExecutionProof|undefined{
  if(raw.length>96)return;
  const oll=label==='OLL',pll=label==='PLL';
  for(const file of files){
    if(file.set.startsWith('2-look-'))continue;
    if(['vls','wv'].includes(file.set)&&!isOll(target))continue;
    if(file.set==='zbls'&&(!isF2l(target)||!edges(target)))continue;
    if(file.set==='psf2l'&&!raw.some(m=>m.startsWith('D')))continue;
    const match=hit(file,start,target,raw,pll||isSolved(target));
    if(match)return match;
  }
  const two=files.find(f=>f.set==='2-look-'+label.toLowerCase());
  const main=files.find(f=>f.set===label.toLowerCase());
  if(!two||!main||!(oll||pll)|| (oll?edges(start):corners(start)))return;
  let state=start;
  for(let i=1;i<=raw.length-3;i++){
    state=applyOneToken(state,raw[i-1]);
    if(i<3 || (oll?(!isF2l(state)||!edges(state)||isOll(state)):(!isOll(state)||!corners(state)||isSolved(state))))continue;
    const first=hit(two,start,state,raw.slice(0,i),true);
    const second=first && (hit(main,state,target,raw.slice(i),pll)||hit(two,state,target,raw.slice(i),pll));
    if(first && second)return {source:two.set,name:first.name+' / '+second.name,mirror:first.mirror||second.mirror,after:i};
  }
}
