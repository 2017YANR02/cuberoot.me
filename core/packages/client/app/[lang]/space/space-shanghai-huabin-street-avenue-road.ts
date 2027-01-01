import type { Plan, Point } from './space-shanghai-block';
import { avenueKnots, avenueOrigin, avenueSection, avenueStart } from './space-shanghai-huabin-street-avenue-axis';
import { advanceArrows, avenueHydrantBody, longruiStop, longtengBoard, stormDrain } from './space-shanghai-huabin-street-avenue-board';
import {
  avenueArms, avenueBoard, avenueCentre, avenueEnd, avenueInfill, avenueKerbs, avenueKey, avenueLine, avenueMedian,
  avenueMedianTrees, avenueSections, avenueVerge, avenueWalks, avenueWest, avenueWestTrees,
  eastLamp, eastPlatform, eastStop,
} from './space-shanghai-huabin-street-avenue-road-plan';
import { avenueLamp } from './space-shanghai-huabin-street-landing';
import { roadJoint } from './space-shanghai-huabin-street-grade';
import { spanSides, type SpanSide } from './space-shanghai-huabin-street-span-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export function avenuePavement(p:Plot) {
  p.surface('edge','concrete',0xb8b6ac,.027,.782,.031);
  p.surface('walk','pavers',0xcfcabe,.033,.819,.023);
}
export function avenuePalette(p:Plot) {
  avenuePavement(p);
  p.surface('verge','verge',0x5c793c,.02,.942,.006);
  p.paint('rail',0xa7aeb2,.496,.48,.036);
  p.paint('line',0xe7e4d9,.014,.797,.114);
  p.paint('lamp',0xffe7c4,.038,.47,2.06);
  p.paint('metal',0x44474a,.152,.673,.017);
  p.paint('slot',0x252728,.072,.82,.008);
  p.paint('patch',0x414746,.025,.93,.001);
}
export function avenueJoints(p:Plot,a:number,b:number) {
  for(const z of avenueKnots)if(z>a&&z<b)for(const s of spanSides){
    const before=avenueSection(s,z-.01),after=avenueSection(s,z+.01);
    for(const road of ['motor','bike'] as const) {
      const tri=roadJoint([avenueSection(s,z)[road].x,-.64,z],before[road],after[road],road==='motor'?4:1);
      if(tri)p.tri('patch',...tri);
    }
  }
}
export function avenueStripe(p:Plot,side:SpanSide,line:'inner'|'outer'|'divider',a:number,b:number) {
  const cuts=avenueSections(a,b,avenueStart+6.44);
  let last:Vec3[]|undefined;
  for(const z of cuts){
    const [x]=avenueLine(side,z,line), {motor}=avenueSection(side,z);
    const half=(line==='divider'?.071:.066)*motor.scale;
    const now:Vec3[]=[[x-half,-.614,z],[x+half,-.614,z]];
    if(last)p.quad('line',last[0],now[0],now[1],last[1]);
    last=now;
  }
}
export function plantedStrip(p:Plot,ring:Plan) {
  p.slab('verge',ring,-.827,-.53);
  // Open the end caps at the shared station of the next piece.
  const n=ring.length/2;
  for(const cut of [ring.slice(0,n),ring.slice(n)])p.line('edge',cut,-.574,.124,.186);
}
export function planeStays(p:Plot,[x,z]:Point,narrow=false) {
  const yaw=Math.atan(avenueSection(-1,z).motor.slope);
  for(let j=0;j<3;j++){
    const t=.43+j*Math.PI*2/3;
    const u=(narrow ? .119 : .733)*Math.cos(t),d=.764*Math.sin(t);
    p.beam('bark-ridge',[x+u*Math.cos(yaw)+d*Math.sin(yaw),-.529,z-u*Math.sin(yaw)+d*Math.cos(yaw)],
      [x,1.79,z],narrow?.051:.067,5);
  }
}

function marking(p:Plot) {
  const drains=[12194.57,12234.23,12274.52,12314.63,12371.11];
  for(const side of spanSides) {
    avenueStripe(p,side,'inner',avenueStart,avenueEnd);
    let last=avenueStart;
    if(side<0) for(const z of drains) {
      const {motor}=avenueSection(side,z);
      const offset=.802/motor.scale,x=motor.x+side*3.767*motor.scale;
      const middle=z+side*.055*motor.slope;
      avenueStripe(p,side,'outer',last,middle-offset);
      stormDrain(p,[x,z],motor.slope);
      last=middle+offset;
    }
    avenueStripe(p,side,'outer',last,avenueEnd);
    const solid=side<0 ? 12349.51 : avenueEnd;
    for(let z=12185.33;z<=solid-2.9;z+=6)avenueStripe(p,side,'divider',z,z+2.91);
    if(side<0)avenueStripe(p,side,'divider',solid,avenueEnd);
  }
  for(const z of [12329.38,12350.63,12372.81])advanceArrows(p,z);
}

export const huabinLongtengAvenue:ShanghaiSite={
  key:avenueKey,ways:[],requires:[1303420407],
  build(_lots,material,font) {
    const p=new Plot(material,font,...avenueOrigin,'Longteng Avenue to Longrui Road');
    avenuePalette(p);
    avenueJoints(p,avenueStart,avenueEnd);
    for(const tri of [...avenueWalks,...avenueKerbs])p.tri('walk',...tri);
    p.slab('metal',avenueInfill,-.811,-.653);
    p.slab('walk',eastPlatform,-.799,-.53);
    longruiStop(p,font,eastStop,1);
    avenueLamp(p,eastLamp,avenueSection(1,eastLamp[1]).motor.slope);
    plantedStrip(p,avenueMedian);
    plantedStrip(p,avenueVerge);
    const {plants,tree}=streetTrees(p);
    for(let z=avenueStart+.59;z<avenueEnd;z+=1.167){
      for(const row of [.231,.5,.769]) {
        const [x]=avenueWest(z,row);
        plants.tuft(leaf.privet,x,-.529,z,1.697,.477+.137*p.random(),3,.18);
      }
      if(z<12358.77) {
        const {x,r}=avenueCentre(z);
        plants.tuft(leaf.privet,x,-.529,z,Math.max(.731,2.029*r),.416+.069*p.random(),3,.163);
      }
    }
    for(const point of avenueWestTrees) {
      const [x,z]=point;
      tree([x,-.535,z],6.61+.645*p.random(),2.326,5);
      planeStays(p,point);
    }
    for(const point of avenueMedianTrees) {
      const [x,z]=point;
      // The younger plane trees by the sign must leave its lower
      // right-turn instruction legible from both lanes on approach.
      const lead=avenueBoard[1]-z;
      tree([x,-.535,z],7.79+.575*p.random(),lead>0&&lead<36?1.168:1.773,5);
      planeStays(p,point,true);
    }
    for(const pt of avenueArms)avenueLamp(p,pt,avenueSection(-1,pt[1]).motor.slope);
    marking(p);
    longtengBoard(p,font);
    avenueHydrantBody(p);
    plants.flush();
    return p.finish();
  },
};
