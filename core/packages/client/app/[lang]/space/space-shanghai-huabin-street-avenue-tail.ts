import { localFace, type Point } from './space-shanghai-block';
import { avenueSection } from './space-shanghai-huabin-street-avenue-axis';
import { stormDrain } from './space-shanghai-huabin-street-avenue-board';
import { avenuePalette, planeStays, plantedStrip } from './space-shanghai-huabin-street-avenue-road';
import {
  avenueTailKey, medianEnd, tailBeds, tailKerbs, tailMotor, tailPoint, tailStations, tailTracks, tailWalks, vergeEnd,
} from './space-shanghai-huabin-street-avenue-tail-plan';
import { junctionDashes, junctionEnd, junctionOrigin } from './space-shanghai-huabin-street-junction-plan';
import { avenueLamp } from './space-shanghai-huabin-street-landing';
import { spanSides, type SpanSide } from './space-shanghai-huabin-street-span-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';
import { polar } from './space-xuhui-survey';

// Use the actual segment tangent, including the curb flare before the map edge.
const tangent=(s:SpanSide,z:number,e:'drive'|'walk')=>tailPoint(s,z+.5,e)[0]-tailPoint(s,z-.5,e)[0];
function stripes(p:Plot,side:SpanSide) {
  const stripe=(a:number,b:number,line:'outer'|'inner'|'divider')=>{
    let last:Vec3[]|undefined;
    for(const z of [a,...tailStations.filter(t=>t>a&&t<b),b]) {
      const k=avenueSection(side,z).motor.scale;
      const inner=tailPoint(side,z,'divider')[0]+side*(.025+.26*k);
      const outer=tailPoint(side,z,'drive')[0]-side*.26*k;
      const x=line==='outer'?outer:line==='inner'?inner:(inner+outer)/2;
      const w=k*(line==='divider'?.071:.066);
      const next:Vec3[]=[[x-w,-.614,z],[x+w,-.614,z]];
      if(last)p.quad('line',last[0],next[0],next[1],last[1]);
      last=next;
    }
  };
  let from=junctionEnd;
  if(side<0)for(const z of [12528.33,12557.54,12586.77]){
    const slope=tangent(side,z,'drive'),scale=Math.hypot(1,slope);
    stripe(from,z-.828/scale,'outer');
    stormDrain(p,[tailPoint(side,z,'drive')[0]-side*.233*scale,z],slope);
    from=z+.828/scale;
  }
  stripe(from,vergeEnd,'outer');
  stripe(junctionEnd,medianEnd,'inner');
  for(const [a,b] of junctionDashes(side,junctionEnd,medianEnd))stripe(a,b,'divider');
}
function drainage(p:Plot,side:SpanSide) {
  const edge=(z:number,d:number):Point=>[tailPoint(side,z,'walk')[0]+side*d,z];
  const cuts=tailStations.filter(z=>z<=vergeEnd);
  p.strip('edge',cuts.map(z=>edge(z,-.121)),-.629,.223);
  for(const z of [12528.57,12558.42,12587.32]){
    const angle=-Math.atan(tangent(side,z,'walk'));
    const f=localFace(...edge(z,0),angle);
    // Narrow cast-iron slots across the footway feed the broad cycle gutter.
    p.box('edge',...f(side*1.165,-.552),2.269,.013,.268,angle);
    for(let j=0;j<28;j++){
      const a=side*(.078+j*.079),b=a+.033;
      for(const d of [-.061,.061])p.quad('metal',f(a,-.542,d-.043),f(a,-.542,d+.043),
        f(b,-.542,d+.043),f(b,-.542,d-.043));
    }
    p.box('metal',...f(-side*.143,-.62),.26,.017,.585,angle);
    for(let i=-4;i<=4;i++)p.box('slot',...f(-side*.143,-.611,i*.058),.213,.011,.029,angle);
  }
  if(side<0)for(const z of [12508.13,12526.94]){
    const [x]=edge(z,1.713);
    const lid=(r:number)=>Array.from({length:12},(_,j)=>polar(x,z,r,j*Math.PI/6));
    p.slab('metal',lid(.312),-.566,-.548);
    p.slab('edge',lid(.284),-.549,-.545);
  }
}
function planting(p:Plot) {
  const {tree,plants}=streetTrees(p);
  for(const ring of tailBeds) {
    plantedStrip(p,ring);
    p.line('edge',ring.slice(ring.length/2-1,ring.length/2+1),-.574,.124,.186);
  }
  const row=(side:0|SpanSide,z:number):[Point,number]=>{
    const x=side ? tailPoint(side,z,'drive')[0] : tailPoint(-1,z,'divider')[0];
    const u=side ? tailPoint(side,z,'cycle')[0] : tailPoint(1,z,'divider')[0];
    return [[(x+u)/2,z],Math.abs(x-u)];
  };
  const poles=[12519.96,12552.28,12584.6,12612.87];
  for(const z of poles) {
    const slope=avenueSection(-1,z).motor.slope;
    const [[x],w]=row(-1,z);
    avenueLamp(p,[x+.173*w,z],slope);
  }
  for(const side of [0,...spanSides] as const) {
    const end=side ? vergeEnd : medianEnd;
    const pitch=side===0 ? 9.254 : side<0?9.413:8.233;
    for(let z=side===0 ? 12499.65 : side<0 ? 12500.99 : 12502.057;z<end-1.18;z+=pitch){
      const [[x],w]=row(side,z);
      if(w<.554||(side<0&&poles.some(b=>Math.abs(b-z)<2.063)))continue;
      tree([x,-.535,z],6.767+p.random()*.805,w<1.88?1.661:2.198,5);
      planeStays(p,[x,z],w<1.88);
    }
    for(let z=junctionEnd+.54;z<end-.17;z+=1.161){
      const [[x],w]=row(side,z),n=Math.ceil(w/1.713),cell=w/n;
      for(let j=0;j<n;j++){
        plants.tuft(leaf.privet,x+cell*(j+.5-n/2),-.529,z,Math.max(.67,cell*1.118),.493+p.random()*.137,3,.169);
      }
    }
  }
  plants.flush();
}
export const huabinLongtengTail:ShanghaiSite={
  key:avenueTailKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...junctionOrigin,'Longteng Avenue south of Longrui Road');
    avenuePalette(p);
    p.paint('cycle',0x484c51,.025,.93,.007);
    for(const face of tailMotor)p.tri('patch',...face);
    for(const face of tailTracks)p.tri('cycle',...face);
    for(const face of [...tailWalks,...tailKerbs])p.tri('walk',...face);
    for(const side of spanSides){
      stripes(p,side);
      drainage(p,side);
    }
    planting(p);
    return p.finish();
  },
};
