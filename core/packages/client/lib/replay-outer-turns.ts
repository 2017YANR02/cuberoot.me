import { toMoveStringStrict } from '@cuberoot/shared/alg-notation';
import { outerTurnSequence } from '@cuberoot/shared/recon-ground-truth';

const face=/^[URFDLB](?:2'?|'?)$/;
// Expand wide/slice turns in the starting frame. Reject annotations we cannot
// interpret losslessly. No change of metric between the two comparison lines.
export function outer(alg:string){
  // Bound repeated groups before expansion, including nested notation.
  if(alg.length>2048)return;
  let repeats=1;
  for(const [,n] of alg.matchAll(/\)(\d+)/g)){
    if(Number(n)<1 || (repeats*=Number(n))>96)return;
  }
  try{
    const tokens=toMoveStringStrict(alg).split(' ');
    if(!tokens.length || tokens.length>96 || tokens.some(m=>!/^(?:[URFDLB]w?|[urfdlbMESxyz])(?:2'?|'?)$/.test(m)))return;
    const seq=outerTurnSequence(tokens.map(t=>t.replace("2'","2"))).moves;
    return seq.length && seq.every(m=>face.test(m)) ? seq : undefined;
  }catch{return;}
}
