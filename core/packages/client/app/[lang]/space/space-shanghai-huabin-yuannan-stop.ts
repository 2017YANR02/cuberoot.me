import { between, block, type Point } from './space-shanghai-block';
import { baiseTaxiSign } from './space-shanghai-huabin-baise-north';
import { longchuanRails } from './space-shanghai-huabin-longchuan-rails';
import { line, palette, shelters } from './space-shanghai-huabin-longchuan-street';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { curveLights, curvePavement } from './space-shanghai-huabin-yuannan-curve-road';
import { bendBearing, bendWorld } from './space-shanghai-huabin-yuannan-curve-plan';
import {
  stopCanopy, stopFurniture, stopKey, stopSections, taxiPosition,
} from './space-shanghai-huabin-yuannan-stop-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const anchor=bendWorld(116,-2);
export const yuannanStop:ShanghaiSite={
  key:stopKey,ways:[],
  build(lots,material,font){
    const site=block('Longchuan Yuannan stop',anchor,lots,material);
    const trees=neighboringTrees(material,font,'Yuannan stop plane trees');
    const m=palette(site,anchor);
    for(const {start:a,end:b,from,to} of stopSections){
      curvePavement(m,a,b);
      for(const sign of [-1,1]){
        const mark=([x,z]:Point):Point=>[x+.142*sign,z-.064*sign];
        line(m,m.yellow,mark(a.centre),mark(b.centre),.019,.115);
      }
      if(to<=143.103)line(m,m.white,a.left.lane,b.left.lane,.015,.113);
      if(to<=116.132||from>=143.758)line(m,m.white,a.right.lane,b.right.lane,.015,.115);
      if(from>=116.132&&to<=143.758)
        line(m,m.white,a.right.lane,between(a.right.lane,b.right.lane,.598),.015,.131);
    }
    longchuanRails(m,stopFurniture.rails);
    curveLights(m,site,stopFurniture.lamps);
    const [x,,z]=m.at(taxiPosition,0);
    baiseTaxiSign(site,{silver:m.silver,dark:m.iron,amber:m.yellow,white:m.white},font,[x,z],bendBearing+.038);
    shelters(site,m,font,[stopCanopy],'龙川北路上中路');
    for(const [i,{p,y,h,r}] of stopFurniture.trees.entries())trees.tree(m.at(p,y),h,r,i%3===1?7:5);
    for(const batch of m.batches)batch.flush();
    return site.group().add(...trees.finish());
  },
};
