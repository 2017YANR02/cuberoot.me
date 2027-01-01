import { between, block, localFace, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { longchuanRoadY } from './space-shanghai-huabin-longchuan-plan';
import { longchuanRails } from './space-shanghai-huabin-longchuan-rails';
import { line, palette, streetPavement } from './space-shanghai-huabin-longchuan-street';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { bendBearing, bendWorld } from './space-shanghai-huabin-yuannan-curve-plan';
import {
  curveCrossing, curveLamps, curveRails, curveRoadKey, curveSection, curveSections, curveTrees,
} from './space-shanghai-huabin-yuannan-curve-road-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

type Trim=ReturnType<typeof palette>;
const origin=bendWorld(17,-3.46);
type Section=typeof curveSections[number]['start'];
export function curvePavement(m:Trim,a:Section,b:Section) {
  const {at}=m,y=longchuanRoadY-.011;
  m.asphalt.quad(at(a.left.curb,y),at(b.left.curb,y),at(b.right.curb,y),at(a.right.curb,y));
  streetPavement(m,-1,a.left,b.left);
  streetPavement(m,1,a.right,b.right);
}
function asphalt(m:Trim) {
  const {at}=m;
  for(const {start:a,end:b,from,to} of curveSections){
    curvePavement(m,a,b);
    const u=(from+to)/2;
    if(Math.abs(u-curveCrossing)<2){
      const stripe=(t:number,s:typeof a)=>at(between(s.left.curb,s.right.curb,t),longchuanRoadY+.026);
      for(let i=0;i<21;i++){
        const l=(i+.214)/21,r=(i+.77)/21;
        m.white.quad(stripe(l,a),stripe(l,b),stripe(r,b),stripe(r,a));
      }
      continue;
    }
    for(const sign of [-1,1]){
      const shift=([x,z]:Point):Point=>[x+.142*sign,z-.064*sign];
      line(m,m.yellow,shift(a.centre),shift(b.centre),.013,.114);
    }
    line(m,m.white,a.left.lane,b.left.lane,.016,.098);
    if(u<curveCrossing||u>4.132)line(m,m.white,a.right.lane,b.right.lane,.016,.098);
  }
  const stop=curveSection(curveCrossing-4.689);
  line(m,m.white,stop.left.curb,stop.centre,.022,.385);
  const second=curveSection(5.414);
  line(m,m.white,second.centre,second.right.lane,.022,.356);
  for(const u of [-27.963,11.208,33.926,63.07]){
    const q=curveSection(u);
    const end=curveSection(u+4.913);
    line(m,m.white,between(q.centre,q.left.lane,.514),between(end.centre,end.left.lane,.514),.014,.136);
    line(m,m.white,between(q.centre,q.right.lane,.474),between(end.centre,end.right.lane,.474),.014,.136);
  }
  const diamond=(u:number,d:number)=>{
    const v=[[u-1.697,d],[u,d-.621],[u+1.697,d],[u,d+.621],[u-1.697,d]];
    for(let i=1;i<v.length;i++)line(m,m.white,bendWorld(v[i-1][0],v[i-1][1]),bendWorld(v[i][0],v[i][1]),.021,.137);
  };
  for(const d of [-1.588,2.183])diamond(54.136,d);
}

export function curveLights(m:Trim,s:ReturnType<typeof block>,lamps:typeof curveLamps) {
  const light=new Members(s.g,s.finish('Lamp lens',0xffeed8,.118,.387,1.027));
  for(const {p,side} of lamps){
    const [x,,z]=m.at(p,0),f=localFace(x,z,bendBearing);
    m.silver.strut(f(0,.055),f(0,7.019),.129,7);
    m.silver.strut(f(0,.016),f(0,.941),.224,7);
    m.iron.strut(f(0,.73),f(0,.94),.248,7);
    const arm=[f(0,6.873),f(0,7.326,.379*side),f(0,7.745,1.061*side),f(0,7.942,2.033*side)];
    m.silver.chain(arm,.102);
    box(f,m.iron,0,7.942,side*2.059,.334,.124,.834);
    box(f,light,0,7.866,side*2.087,.28,.064,.582);
  }
  light.flush();
}

export const curveRoad:ShanghaiSite={
  key:curveRoadKey,ways:[],
  build(lots,material,font){
    const s=block('Longchuan Yuannan crossing',origin,lots,material);
    const trees=neighboringTrees(material,font,'Longchuan plane trees');
    const m=palette(s,origin);
    asphalt(m);
    longchuanRails(m,curveRails);
    curveLights(m,s,curveLamps);
    for(const [i,{p,y,h,r}] of curveTrees.entries())trees.tree(m.at(p,y),h,r,i%3===1?7:5);
    for(const batch of m.batches)batch.flush();
    return s.group().add(...trees.finish());
  },
};
