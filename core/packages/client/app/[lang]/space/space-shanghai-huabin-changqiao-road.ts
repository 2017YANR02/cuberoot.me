import { CylinderGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { between, block, localFace, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { baiseTaxiSign } from './space-shanghai-huabin-baise-north';
import {
  clinicFixtures, clinicSections, clinicStreetKey, hydrants, speedPost, westStops, westTaxi,
} from './space-shanghai-huabin-changqiao-road-plan';
import { longchuanRails } from './space-shanghai-huabin-longchuan-rails';
import { line, palette, shelters } from './space-shanghai-huabin-longchuan-street';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { curveLights, curvePavement } from './space-shanghai-huabin-yuannan-curve-road';
import { bendBearing, bendWorld } from './space-shanghai-huabin-yuannan-curve-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

const anchor=bendWorld(176,-1);
function furniture(site:ReturnType<typeof block>,m:ReturnType<typeof palette>,font:Font) {
  const red=new Members(site.g,site.finish('Red enamel',0xb43533,.177,.484,.031));
  for(const p of hydrants){
    const [x,,z]=m.at(p,0);
    const f=localFace(x,z,bendBearing);
    red.strut(f(0,.127),f(0,.817),.179,8);
    red.strut(f(0,.18),f(0,.261),.219,8);
    red.strut(f(0,.707),f(0,.781),.239,8);
    box(f,m.silver,0,.622,.009,.293,.113,.127);
  }
  const [x,,z]=m.at(speedPost,0);
  const angle=bendBearing-Math.PI/2;
  const f=localFace(x,z,angle);
  m.silver.strut(f(0,.083),f(0,5.652),.128,7);
  m.silver.strut(f(0,5.611),f(-1.341,5.611),.098,6);
  m.silver.strut(f(0,5.134),f(-.776,5.602),.082,6);
  function disc(radius:number,d:number,ink:Members) {
    const g=new CylinderGeometry(radius,radius,.066,28);
    g.rotateX(Math.PI/2);
    g.rotateY(-angle);
    site.g.add(g,ink.material,f(-1.469,5.61,d));
  }
  disc(.469,.116,red);
  disc(.381,.159,m.white);
  printSign(site.g,f,font,'40',[-1.469,5.608,.224],.516,.405,m.iron.material);
  const [a,,b]=m.at(westTaxi,0);
  baiseTaxiSign(site,{silver:m.silver,dark:m.iron,amber:m.yellow,white:m.white},font,[a,b],bendBearing+Math.PI);
  red.flush();
}
export const clinicRoad:ShanghaiSite={
  key:clinicStreetKey,ways:[],
  build(lots,material,font) {
    const site=block('Changqiao clinic street',anchor,lots,material);
    const trees=neighboringTrees(material,font,'Changqiao street trees');
    const m=palette(site,anchor);
    for(const {start:a,end:b,from,to} of clinicSections){
      curvePavement(m,a,b);
      for(const sign of [-1,1]){
        const mark=([x,z]:Point):Point=>[x+.142*sign,z-.064*sign];
        line(m,m.yellow,mark(a.centre),mark(b.centre),.019,.115);
      }
      if(from>=164.81)line(m,m.white,a.left.lane,b.left.lane,.015,.119);
      if(to<=170.884||from>=182.113)line(m,m.white,a.right.lane,b.right.lane,.015,.113);
      if(to<=164.81)line(m,m.white,a.left.lane,between(a.left.lane,b.left.lane,.671),.015,.147);
    }
    longchuanRails(m,clinicFixtures.rails);
    curveLights(m,site,clinicFixtures.lamps);
    shelters(site,m,font,westStops,'龙川北路上中路');
    furniture(site,m,font);
    for(const [i,{p,y,h,r}] of clinicFixtures.trees.entries())trees.tree(m.at(p,y),h,r,i%3===2?7:5);
    for(const batch of m.batches)batch.flush();
    return site.group().add(...trees.finish());
  },
};
