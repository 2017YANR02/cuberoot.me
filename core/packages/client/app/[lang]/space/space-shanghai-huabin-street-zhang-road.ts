import { between, type Point } from './space-shanghai-block';
import { avenuePalette } from './space-shanghai-huabin-street-avenue-road';
import { roadJoint } from './space-shanghai-huabin-street-grade';
import { avenueLamp } from './space-shanghai-huabin-street-landing';
import { marinaAngle, marinaCuts, marinaPoint } from './space-shanghai-huabin-street-marina-axis';
import { deckRail } from './space-shanghai-huabin-street-span';
import { spanSides } from './space-shanghai-huabin-street-span-plan';
import { zhangAxes, zhangNorthToe } from './space-shanghai-huabin-street-zhang-axis';
import {
  portSouthCut, railEnd, railStart, zhangOuter, zhangPiers, zhangRoadKey, zhangRoadRow,
  zhangRows, zhangWalkways,
} from './space-shanghai-huabin-street-zhang-road-plan';
import { zhangSouthToe } from './space-shanghai-huabin-street-zhang-south-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const xyz=([x,z]:Point,h:number):Vec3=>[x,h,z];
function capGaps(p:Plot) {
  const world=([u,y,v]:Vec3)=>xyz(marinaPoint(u,v),y);
  for(const {car,bike} of zhangAxes)for(const lane of [car,bike]){
    for(const [u,v] of lane.line){
      if(v<zhangNorthToe||v>zhangSouthToe)continue;
      const tri=roadJoint([u,lane.section(v).y,v],lane.section(v-.013),lane.section(v+.013),lane===car?4:1);
      if(tri)p.tri('patch',world(tri[0]),world(tri[1]),world(tri[2]));
    }
  }
}

function markings(p:Plot) {
  for(const [i,side] of spanSides.entries()){
    const axis=zhangAxes[i].car;
    for(const internal of [false,true]){
      const offset=axis.offset(side*(internal?-3.74:3.74));
      let previous:Vec3[]|undefined;
      for(const row of zhangRows){
        const {v,beds}=row,section=axis.section(v);
        const edge=internal?beds[1][i]:beds[i*2][1-i];
        const sign=internal?-side:side;
        const d=offset.at(v);
        const u=sign*Math.min(sign*d.u,sign*edge.u-.219);
        const stripe=[-.066,.066].map(a=>xyz(marinaPoint(u+a*section.scale,v),d.y+.026));
        if(previous)p.quad('line',previous[0],stripe[0],stripe[1],previous[1]);
        previous=stripe;
      }
    }
    for(let v=zhangSouthToe-5.641;v<zhangSouthToe&&v>zhangNorthToe;v-=6){
      const end=v+2.91;
      const cuts=[v,...axis.line.map(p=>p[1]).filter(z=>z>v&&z<end),end];
      const edge=(v:number,d:number)=>{
        const {x,y,scale}=axis.section(v);
        return xyz(marinaPoint(x+d*scale,v),y+.026);
      };
      for(let j=1;j<cuts.length;j++){
        const a=cuts[j-1],b=cuts[j];
        p.quad('line',edge(a,-.073),edge(b,-.073),edge(b,.073),edge(a,.073));
      }
    }
  }
}

// The original four OSM surfaces sit at independent grades. Fold the
// underside into the median and the side planters at the same sections.
// This leaves the visible, navigable water continuous between the piers.
function substructure(p:Plot) {
  for(const face of zhangWalkways)p.tri('walk',...face);
  const profiles=zhangRows.map(row=>{
    const {walk,beds}=row;
    const low=(j:number,d:number,drop:number)=>xyz(walk[j][d][0],walk[j][d][1]-drop);
    const plate=(j:number,d:number,drop:number)=>xyz(beds[j][d].point,beds[j][d].y-drop);
    const rib=(j:number)=>{
      const [a,b]=beds[j],h=Math.min(a.y,b.y)-.636;
      return [plate(j,0,.529),xyz(between(a.point,b.point,.26),h),xyz(between(a.point,b.point,.74),h),plate(j,1,.529)];
    };
    return [low(0,0,0),low(0,0,.364),low(0,1,.569),...rib(0),...rib(1),...rib(2),
      low(1,0,.569),low(1,1,.364),low(1,1,0)];
  });
  for(let i=1;i<zhangRows.length;i++){
    const a=profiles[i-1],b=profiles[i];
    const bank=zhangRows[i-1].v>=portSouthCut;
    for(let j=1;j<a.length;j++){
      if(bank&&j===a.length-1)continue;
      p.quad(j===1||j===a.length-1?'lip':'box',a[j-1],a[j],b[j],b[j-1]);
    }
    for(const j of [0,1]){
      if(j&&bank)continue;
      const top=(i:number,h:number)=>{
        const [point,y]=zhangRows[i].walk[j][1-j];
        return xyz(point,y+h);
      };
      const [x,z]=j?[i,i-1]:[i-1,i];
      p.quad('edge',top(x,0),top(z,0),top(z,-.165),top(x,-.165));
    }
  }
  for(const {point:[x,z],y,width,angle} of zhangPiers){
    const top=y-.718;
    p.box('box',x,(top-.81)/2,z,width,top+.81,1.113,angle);
    p.box('box',x,top+.033,z,width+.396,.213,1.201,angle);
    p.box('slot',x,top+.144,z,width-.159,.128,.946,angle);
  }
}

function medians(p:Plot) {
  const plants=new Plants(p);
  for(let k=0;k<3;k++){
    const bed=zhangRows.map(row=>{
      const [l,r]=row.beds[k];
      const y=Math.max(l.y,r.y)+.184;
      const top=(s:number,h:number)=>xyz(between(l.point,r.point,s),y+h);
      const lip=Math.min(.233,.107/(r.u-l.u));
      return [xyz(l.point,l.y-.574),top(0,0),top(lip,0),top(lip,.032),
        top(1-lip,.032),top(1-lip,0),top(1,0),xyz(r.point,r.y-.574)];
    });
    for(let i=1;i<bed.length;i++){
      const a=bed[i-1],b=bed[i];
      for(let j=1;j<a.length;j++)p.quad(j===4?'verge':'edge',a[j-1],b[j-1],b[j],a[j]);
    }
    const length=zhangSouthToe-zhangNorthToe,count=Math.ceil(length/1.045);
    for(let j=0;j<count;j++){
      const v=zhangNorthToe+length*(j+.5)/count;
      const [a,b]=zhangRoadRow(v).beds[k],w=b.u-a.u;
      const y=Math.max(a.y,b.y)+.211;
      const cols=w>2.44?3:w>1.237?2:1;
      for(let i=0;i<cols;i++){
        const [x,z]=between(a.point,b.point,(i+.5)/cols);
        const tile=k===1&&j%5===3?leaf.silver:leaf.privet;
        plants.tuft(tile,x,y,z,Math.min(1.841,Math.max(.779,1.432*w/cols)),.34+.152*p.random(),2,.163);
      }
    }
  }
  plants.flush();
}

function parapets(p:Plot) {
  for(const [i,side] of spanSides.entries()){
    const at=(v:number,y:number)=>{
      const [point,h]=zhangOuter(zhangRoadRow(v),side);
      return xyz(point,h+y);
    };
    // Only the outside path controls the parapet. Changes in street
    // markings and the opposite carriageway do not require extra posts.
    const {bike,rim}=zhangAxes[i];
    const cuts=marinaCuts([railStart[i],railEnd[i],...bike.line.map(p=>p[1]),...rim.axis.map(p=>p[1]),
      ...(i?[portSouthCut-9]:[])]).filter(v=>v>=railStart[i]&&v<=railEnd[i]);
    deckRail(p,cuts,at,'rail',!i);
    for(const v of i?[-394.17,-364.62,-334.98,-306.32,-270.79,-240.74]:[-403.66,-371.33,-339.46,-307.09,-274.94,-241.96]){
      const row=zhangRoadRow(v),[a,b]=row.beds[2*i];
      const pole=between(a.point,b.point,.5);
      const slope=zhangAxes[i].car.section(v).slope;
      avenueLamp(p,pole,Math.tan(Math.atan(slope)-marinaAngle),side,Math.max(a.y,b.y)+.193);
    }
  }
}

export const huabinZhangjiatangRoad:ShanghaiSite={
  key:zhangRoadKey,ways:[],requires:[1303420409],
  build(_lots,material,font){
    const p=new Plot(material,font,-4585,11451,'Longteng Avenue at Zhangjiatang');
    avenuePalette(p);
    p.surface('box','concrete',0xa49f95,.034,.831,.014);
    p.surface('lip','concrete',0xcccdc8,.035,.743,.022);
    substructure(p);
    capGaps(p);
    markings(p);
    medians(p);
    parapets(p);
    return p.finish();
  },
};
