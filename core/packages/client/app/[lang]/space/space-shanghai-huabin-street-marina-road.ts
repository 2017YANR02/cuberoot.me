import { between, length, localFace } from './space-shanghai-block';
import { avenueOrigin } from './space-shanghai-huabin-street-avenue-axis';
import { turnArrows } from './space-shanghai-huabin-street-avenue-board';
import { avenuePalette, plantedStrip } from './space-shanghai-huabin-street-avenue-road';
import { roadJoint } from './space-shanghai-huabin-street-grade';
import { junctionSignals, streetNamePlate } from './space-shanghai-huabin-street-junction-signs';
import { avenueLamp } from './space-shanghai-huabin-street-landing';
import { marinaAngle, marinaCrossings, marinaPoint } from './space-shanghai-huabin-street-marina-axis';
import {
  crossN, crossS, marinaHedges, marinaKerbs, marinaLane, marinaPaving, marinaPlate, marinaRoadKey,
  marinaSignals, marinaStations, marinaStop, marinaTower, marinaTreesByRoad,
} from './space-shanghai-huabin-street-marina-road-plan';
import { quayStart } from './space-shanghai-huabin-street-shore-quay-plan';
import { approachEnds, bridgehead, northApproach, spanSides, type SpanSide } from './space-shanghai-huabin-street-span-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function closures(p:Plot){
  for(const side of spanSides) {
    const {car,cycle}=northApproach[side<0?0:1];
    for(const [x,z] of car.slice(1,-2))if(z>11780){
      const at=(v:number)=>bridgehead(side,false,v).motor;
      const tri=roadJoint([x,-.64,z],at(z-.01),at(z+.01),4);
      if(tri)p.tri('patch',...tri);
    }
    for(const [x,z] of cycle.slice(1,-1))if(z>11770){
      const at=(v:number)=>bridgehead(side,false,v).bike;
      const tri=roadJoint([x,-.64,z],at(z-.01),at(z+.01),1);
      if(tri)p.tri('patch',...tri);
    }
  }
}

export function marinaEdge(p:Plot,side:SpanSide,inside:boolean,a:number,b:number,stations=marinaStations) {
  const line=(v:number,d:number):Vec3=>{
    const {a:left,b:right,mid,half,outer,remote}=marinaLane(v);
    const stripe=inside?mid+side*(half+.219):side<0?left-3.74:Math.min(right+3.74,outer-.21,remote-.206);
    const [x,z]=marinaPoint(stripe+d,v);
    return [x,-.614,z];
  };
  const cuts=[a,...stations.filter(v=>v>a&&v<b),b];
  let last:Vec3[]=[];
  for(const v of cuts){
    const next=[line(v,-.066),line(v,.066)];
    if(last.length)p.quad('line',last[0],next[0],next[1],last[1]);
    last=next;
  }
  if(b===marinaStop){
    const z=approachEnds.north,{motor}=bridgehead(side,false,z);
    const x=motor.x+side*(inside?-3.74:3.74)*motor.scale;
    p.quad('line',last[0],[x-.066*motor.scale,-.614,z],[x+.066*motor.scale,-.614,z],last[1]);
  }
}

// The cycle symbol is painted on the northbound lane just beyond the
// crossing. Its footprint stays between the kerb and the narrow hedge.
function cycleSymbol(p:Plot){
  const v=-25.44,u=marinaLane(v).d;
  const spot=(x:number,z:number)=>marinaPoint(u+x,v+z);
  for(const z of [-.694,.694]){
    const ring=Array.from({length:16},(_,i)=>spot(.364*Math.sin(i*Math.PI/8),z+.38*Math.cos(i*Math.PI/8)));
    p.strip('line',[...ring,ring[0]],-.601,.073);
  }
  for(const path of [
    [[0,.694],[.054,.077],[-.391,-.324],[0,.694]],[[.054,.077],[-.342,.125],[-.36,-.338],[0,-.694]],
    [[-.342,.125],[-.389,.26]],[[-.398,-.309],[-.49,-.394],[-.49,-.616]],
  ])p.strip('line',path.map(([x,z])=>spot(x,z)),-.6,.066);
}

function paint(p:Plot) {
  const bar=(a:number,b:number,u:number,v:number)=>p.strip('line',[marinaPoint(a,v),marinaPoint(b,v)],-.607,u);
  const longitudinal=(u:number,a:number,b:number,w:number)=>p.strip('line',[marinaPoint(u,a),marinaPoint(u,b)],-.607,w);
  for(const [a,b] of marinaCrossings) {
    const mid=(a+b)/2,{c,d}=marinaLane(mid);
    const count=Math.floor(d-c+1.44),pitch=(d-c+1.47)/count;
    for(let i=0;i<count;i++)longitudinal(c-.735+pitch*(i+.5),a,b,.432);
  }
  for(let i=0;i<6;i++)bar(-20.433,-16.507,.441,-2.51+i*1.031);
  bar(-2.993,3.289,.319,crossS+1.47);
  bar(-10.564,-3.974,.319,crossN-1.433);
  longitudinal(-21.73,.235,2.918,.284);
  const axis=(side:SpanSide,v:number)=>marinaPoint(side<0?marinaLane(v).a:marinaLane(v).b,v);
  for(const side of spanSides) {
    for(const inner of [false,true]){
      marinaEdge(p,side,inner,quayStart,crossN);
      marinaEdge(p,side,inner,crossS,marinaStop);
    }
    for(const [start,end] of [[quayStart,crossN-1.894],[crossS+1.935,marinaStop]]){
      for(let v=start;v+2.911<=end;v+=6){
        const cuts=[v,...marinaStations.filter(q=>q>v&&q<v+2.911),v+2.911];
        p.strip('line',cuts.map(q=>axis(side,q)),-.614,.146);
      }
    }
    const marker=side<0?-30.77:26.21;
    turnArrows(p,axis(side,marker),-marinaAngle,side);
  }
  cycleSymbol(p);
}

export function marinaPlanting(p:Plot,hedges=marinaHedges,posts=marinaTreesByRoad) {
  const {tree,plants}=streetTrees(p);
  for(const {side,edges,ring} of hedges){
    plantedStrip(p,ring);
    if(side==='centre'&&edges.length===2)continue;
    for(let i=1;i<edges.length;i++){
      const [a,b]=edges[i-1],[c,d]=edges[i];
      const n=Math.ceil(length(a,c)/.899);
      for(let j=0;j<n;j++){
        const r=(j+.5)/n,left=between(a,c,r),right=between(b,d,r);
        const width=length(left,right),cols=Math.max(1,Math.round(width/.99));
        for(let k=0;k<cols;k++){
          const [x,z]=between(left,right,(k+.5)/cols),h=.379+p.random()*.164;
          plants.tuft((j+k)%6?leaf.privet:leaf.spiraea,x,-.53,z,Math.min(width/cols*1.54,1.24),h,3,.134);
        }
      }
    }
  }
  for(const {point:[x,z],angle,lamp,side} of posts) {
    if(lamp){avenueLamp(p,[x,z],-Math.tan(angle),side);continue;}
    const f=localFace(x,z,angle);
    tree([x,-.539,z],7.39+p.random()*.75,2.266,5,'quay');
    for(const d of [-1,1])p.beam('bark-ridge',f(0,-.533,d*.787),f(0,1.804),.068,5);
  }
  plants.flush();
}

export const huabinLongtengXitai:ShanghaiSite={
  key:marinaRoadKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...avenueOrigin,'Longteng Avenue and Xitai Branch Road');
    avenuePalette(p);
    p.paint('yellow',0xe1b946,.052,.766,.151);
    p.paint('red',0xad302d,.037,.612,.05);
    p.paint('porcelain',0xf4f5e9,.014,.683,.565);
    p.paint('blue',0x2b609f,.081,.591,.293);
    p.surface('cycle','asphalt',0x535659,.025,.919,.033);
    for(const {cover,face} of marinaPaving)p.tri(cover,...face);
    for(const face of marinaKerbs)p.tri('edge',...face);
    closures(p);
    paint(p);
    marinaPlanting(p);
    junctionSignals(p,font,marinaSignals);
    streetNamePlate(p,font,marinaPlate,'Longteng',marinaAngle+Math.PI/2);
    const [x,z]=marinaTower,f=localFace(x,z,marinaAngle);
    p.taper('rail',f(0,-.619),f(0,8.515),.179,.112,8);
    p.beam('rail',f(-.477,8.448),f(.477,8.448),.067);
    for(const d of [-1,1]){
      p.box('rail',...f(d*.371,8.589),.491,.221,.366,marinaAngle);
      p.box('lamp',...f(d*.371,8.479),.427,.041,.319,marinaAngle);
    }
    return p.finish();
  },
};
