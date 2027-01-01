import { localFace } from './space-shanghai-block';
import { avenuePalette } from './space-shanghai-huabin-street-avenue-road';
import { roadJoint } from './space-shanghai-huabin-street-grade';
import { marinaAngle, marinaLanes, marinaPoint } from './space-shanghai-huabin-street-marina-axis';
import { marinaEdge, marinaPlanting } from './space-shanghai-huabin-street-marina-road';
import { marinaLane } from './space-shanghai-huabin-street-marina-road-plan';
import { basinDrive } from './space-shanghai-huabin-street-shore-basin-plan';
import { quayStart } from './space-shanghai-huabin-street-shore-quay-plan';
import { spanSides } from './space-shanghai-huabin-street-span-plan';
import {
  southStreetEdges, southStreetGround, southStreetPoles, zhangSouthBeds,
  zhangSouthCuts, zhangSouthKey, zhangSouthToe,
} from './space-shanghai-huabin-street-zhang-south-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

// Fill the triangular breaks between adjacent caps of the base road,
// including the bends where an outer hedge briefly narrows.
function joints(p:Plot){
  const world=([u,y,v]:Vec3):Vec3=>{
    const [x,z]=marinaPoint(u,v);
    return [x,y,z];
  };
  for(const lane of marinaLanes)for(const axis of [lane.car,lane.cycle]){
    const at=(i:number)=>{
      const [x,z]=axis[i-1],[u,v]=axis[i];
      const slope=(u-x)/(v-z);
      return {slope,scale:Math.hypot(1,slope)};
    };
    for(let i=1;i+1<axis.length;i++){
      const [u,v]=axis[i];
      if(v<zhangSouthToe||v>quayStart)continue;
      const tri=roadJoint([u,-.64,v],at(i),at(i+1),axis===lane.car?4:1);
      if(tri)p.tri('patch',world(tri[0]),world(tri[1]),world(tri[2]));
    }
  }
}

function markings(p:Plot) {
  const [north,south]=basinDrive;
  for(const side of spanSides){
    for(const inside of [false,true]){
      const stripe=(a:number,b:number)=>marinaEdge(p,side,inside,a,b,zhangSouthCuts);
      if(side<0||inside)stripe(zhangSouthToe,quayStart);
      else{
        stripe(zhangSouthToe,north);
        stripe(south,quayStart);
        for(let v=north+.377;v+.957<south;v+=1.946)stripe(v,v+.957);
      }
    }
    for(let v=quayStart-6;v>zhangSouthToe;v-=6){
      const cuts=[v,...zhangSouthCuts.filter(q=>q>v&&q<v+2.911),v+2.911];
      p.strip('line',cuts.map(q=>marinaPoint(side<0?marinaLane(q).a:marinaLane(q).b,q)),-.614,.146);
    }
  }
  for(const v of [-177.63,-149.63,-122.13,-94.63,-69.13,-47.71]){
    const f=localFace(...marinaPoint(marinaLane(v).outer-.217,v),marinaAngle);
    p.quad('slot',f(-.176,-.603,-.41),f(-.176,-.603,.41),f(.176,-.603,.41),f(.176,-.603,-.41));
    for(let i=-5;i<=5;i++){
      const a=i*.072;
      p.quad('metal',f(-.176,-.598,a-.015),f(-.176,-.598,a+.015),f(.176,-.598,a+.015),f(.176,-.598,a-.015));
    }
  }
}

export const huabinLongtengMarinaRoad:ShanghaiSite={
  key:zhangSouthKey,ways:[],requires:[1303420409],
  build(_lots,material,font){
    const p=new Plot(material,font,-4620,11620,'Longteng Avenue south of Zhangjiatang');
    avenuePalette(p);
    p.surface('cycle','asphalt',0x535659,.025,.919,.033);
    for(const {cover,face} of southStreetGround)p.tri(cover,...face);
    for(const face of southStreetEdges)p.tri('edge',...face);
    joints(p);
    markings(p);
    marinaPlanting(p,zhangSouthBeds,southStreetPoles);
    return p.finish();
  },
};
