import { between, length, localFace, type Point } from './space-shanghai-block';
import { avenueHydrantBody, turnArrows } from './space-shanghai-huabin-street-avenue-board';
import { avenuePalette, plantedStrip } from './space-shanghai-huabin-street-avenue-road';
import { junctionSignals, streetNamePlate } from './space-shanghai-huabin-street-junction-signs';
import { avenueLamp } from './space-shanghai-huabin-street-landing';
import { marinaCuts } from './space-shanghai-huabin-street-marina-axis';
import { spanSides } from './space-shanghai-huabin-street-span-plan';
import {
  tianAngle, tianAxes, tianBranch, tianBridge, tianCenter, tianCross, tianHalf, tianLocal,
  tianNorth, tianOrigin, tianPoint,
} from './space-shanghai-huabin-street-tian-axis';
import {
  tianBedRows, tianBeds, tianBollards, tianCrossingKey, tianFill, tianHydrant, tianKerbs,
  tianLamps, tianLights, tianNorthLights, tianPlanting, tianSidewalk, tianStreetName, tianStrip,
} from './space-shanghai-huabin-street-tian-crossing-plan';
import { tianSouthbound } from './space-shanghai-huabin-street-tian-sign';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const mark=([x,z]:Point):Vec3=>[x,-.614,z];
function crossings(p:Plot) {
  const paint=(l:number,r:number,count:number,v:number,west=false)=>{
    const at=(u:number,d:number)=>mark(west?tianPoint(v+d,u+tianCenter(v+d)):tianPoint(u,v+d));
    for(let i=0;i<count;i++){
      const u=l+i*(r-l)/count,w=u+.453*(r-l)/count;
      const a=at(u,-tianHalf),b=at(u,tianHalf),c=at(w,tianHalf),d=at(w,-tianHalf);
      if(west)p.quad('line',a,d,c,b);
      else p.quad('line',a,b,c,d);
    }
  };
  for(const v of tianCross) {
    const [a,b]=tianAxes.map(r=>tianLocal(r.edge(v))[0]);
    paint(a+.316,b+.137,22,v);
  }
  paint(-2.716,3.035,6,tianBranch,true);
  const r=tianBranch-tianHalf-1.613;
  const side=(u:number,v:number)=>mark(tianPoint(u,tianCenter(u)+v));
  p.quad('line',side(r-.354,.16),side(r-.354,2.949),side(r,2.949),side(r,.16));
  for(const [j,{side:dir,car}] of tianAxes.entries()){
    const v=tianCross[j]+dir*(tianHalf+1.419);
    p.quad('line',mark(car.point(v-.162,-3.631)),mark(car.point(v+.162,-3.631)),
      mark(car.point(v+.162,3.631)),mark(car.point(v-.162,3.631)));
    const arrow=v+dir*6.831;
    turnArrows(p,car.point(arrow),Math.atan(car.at(arrow).slope)-tianAngle,dir);
  }
}

function markings(p:Plot) {
  for(const [i,{side,car}] of tianAxes.entries()){
    const end=tianLocal(tianBridge.beds[i*2][1-i].point)[1];
    const line=(u:number,a:number,b:number)=>{
      const cuts=marinaCuts([a,b,...tianAxes.flatMap(axis=>axis.car.line.map(q=>q[1]).filter(v=>v>a&&v<b))]);
      // The two mapped carriageways converge north of the crossroads.
      // Let the white lines follow the verge instead of crossing it.
      const edge=(v:number)=>{
        if(u*side>=0)return u;
        const {x,scale}=car.at(v);
        return -side*Math.min(Math.abs(u),(Math.abs(tianLocal(tianStrip(1,v))[0]-x)-.427)/scale);
      };
      for(let j=1;j<cuts.length;j++){
        const v=cuts[j-1],w=cuts[j],l=edge(v),r=edge(w);
        p.quad('line',mark(car.point(v,l-.067)),mark(car.point(w,r-.067)),
          mark(car.point(w,r+.067)),mark(car.point(v,l+.067)));
      }
    };
    for(const s of spanSides){
      const last=tianLocal(tianBridge.beds[s===side?i*2:1][s===side?1-i:i].point)[1];
      line(s*3.657,tianNorth,tianCross[0]-tianHalf-1.55);
      line(s*3.657,tianCross[1]+tianHalf+1.55,last);
    }
    const stop=tianCross[0]-tianHalf-1.55;
    line(0,-44.618,stop);
    for(let v=-47.618;v>tianNorth+.124;v-=6)line(0,Math.max(tianNorth,v-2.91),v);
    line(0,tianCross[1]+tianHalf+1.55,42.318);
    for(let v=45.318;v<end-.124;v+=6)line(0,v,Math.min(end,v+2.91));
  }
}

function verges(p:Plot) {
  const {tree,plants}=streetTrees(p);
  for(const [i,rows] of tianBedRows.entries()){
    plantedStrip(p,tianBeds[i]);
    for(let j=1;j<rows.length;j++){
      const [a,b]=rows[j-1],[c,d]=rows[j];
      const count=Math.max(1,Math.round(length(a,c)/.803));
      for(let k=0;k<count;k++){
        const t=(k+.5)/count,u=between(a,c,t),v=between(b,d,t),[x,z]=between(u,v,.5);
        if(i===2||i===0&&tianLocal([x,z])[1]>-47.482)continue;
        const w=Math.min(1.668,length(u,v)*1.227);
        plants.tuft(i===1?leaf.silver:leaf.privet,x,-.53,z,w,.368+.196*p.random(),3,.137);
      }
    }
  }
  for(const [x,z] of tianPlanting){
    tree([x,-.587,z],6.999+p.random()*.799,2.094+p.random()*.328,5,'quay');
    const f=localFace(x,z,tianAngle);
    for(const u of [-1,1])for(const v of [-1,1])p.beam('bark-ridge',
      f(.511*u,-.553,.697*v),f(.089*u,1.484,.095*v),.054,5);
  }
  plants.flush();
}

export const huabinTianyaoqiaoCrossing:ShanghaiSite={
  key:tianCrossingKey,ways:[],requires:[1194270017],
  build(_lots,material,font) {
    const p=new Plot(material,font,...tianOrigin,'Tianyaoqiao South Road junction');
    avenuePalette(p);
    p.paint('yellow',0xe1b946,.052,.766,.151);
    p.paint('red',0xad302d,.037,.612,.05);
    p.paint('blue',0x2b609f,.081,.591,.293);
    p.paint('porcelain',0xf4f5e9,.014,.683,.565);
    for(const tri of tianFill)p.tri('patch',...tri);
    for(const tri of tianSidewalk)p.tri('walk',...tri);
    for(const tri of tianKerbs)p.tri('edge',...tri);
    crossings(p);
    markings(p);
    verges(p);
    for(const [x,z] of tianBollards){
      p.beam('line',[x,-.654,z],[x,.178,z],.096,7);
      for(const y of [-.438,-.134])p.beam('red',[x,y,z],[x,y+.164,z],.102,7);
    }
    for(const [i,pt] of tianLamps.entries()){
      const {side,car}=tianAxes[i];
      avenueLamp(p,pt,Math.tan(Math.atan(car.at(tianLocal(pt)[1]).slope)-tianAngle),side,-.53);
    }
    avenueHydrantBody(p,tianHydrant,-.555,tianAngle);
    for(const pt of tianNorthLights)avenueLamp(p,pt,Math.tan(Math.atan(tianAxes[0].bike.at(tianLocal(pt)[1]).slope)-tianAngle),-1,-.555);
    junctionSignals(p,font,tianLights);
    tianSouthbound(p,font);
    streetNamePlate(p,font,tianStreetName,'Longteng',tianAngle+Math.PI/2);
    return p.finish();
  },
};
