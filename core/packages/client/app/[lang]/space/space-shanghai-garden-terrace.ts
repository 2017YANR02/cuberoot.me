import * as THREE from 'three';
import { between, front, length, panel, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { up } from './space-shanghai-tower-layout';
import { avenueTree } from './space-shanghai-avenue';
import { plantMaterial } from './space-shanghai-planting';
import type { Apartments, Plate } from './space-shanghai-residential';

type Landscape = { paths:{w:number;line:number[][]}[];trees:number[][] };
export function gardenTerrace(k:Apartments, slab:Plate, park:Landscape, entries:number[][]){
  const {g,trim,post,lamp}=k;
  const y=slab.y[1];
  const grass=k.finish('lawn',0x617947,.057,.783,.035);
  const bark=k.finish('trees',0x564230,.084,.801,.04);
  const leaves=plantMaterial(k.finish('leaves',0xffffff,0,.81,.013));
  const paving=exteriorFinish(k.finish('garden paving',0xaca79b,.073,.621,.082),'square');
  k.slab({...slab,y:[-.12,y-.07]},k.stone);
  k.slab({...slab,y:[y-.07,y]},grass);
  trim.chain(slab.xz.map(p=>up(p,y+.018)),.196,4,true,.149);
  for(const {line,w} of park.paths){
    const p=line as Plan;
    for(let i=1;i<line.length;i++){
      const a=p[i-1],b=p[i],f=front(a,b),l=length(a,b);
      panel(g,f,[l+.081,.099,w],[0,y-.032+i*.0021,0],paving);
      if(i<p.length-1)g.add(new THREE.CylinderGeometry(w/2,w/2,.087,16),paving,up(b,y-.031));
      if(i%2===1){
        const z=w/2+.279;
        post.strut(f(0,y-.015,z),f(0,y+.72,z),.129);
        lamp.strut(f(0,y+.724,z),f(0,y+.87,z),.142);
        post.strut(f(0,y+.87,z),f(0,y+.921,z),.165);
      }
    }
  }
  // Travel towards the edge from inside the raised garden. Continue the
  // centre line past the kerb to meet street grade.
  for(const [i,sign,atEnd] of entries) {
    const p=park.paths[i],n=p.line.length;
    const a=p.line[atEnd?n-1:0] as Point,b=p.line[atEnd?n-2:1] as Point;
    const steps=Math.round(y/.17),run=.368*steps;
    const u=between(a,b,-run/length(a,b));
    const f=front(a,u);
    for(let j=0;j<steps;j++){
      const h=(y+.03)*(j+1)/steps;
      panel(g,f,[.371,h,p.w],[.368*(j+.5)-run/2,h/2,.015*sign],k.stone);
    }
  }
  for(const [i,[x,z,r,h]] of park.trees.entries()) {
    const clear=h*.289;
    avenueTree(g,[x,y-.015,z,clear,h-clear,r,r*.771,2.4*i,i%3,3412+i*73],bark,leaves);
  }
  return {bark,leaves};
}
