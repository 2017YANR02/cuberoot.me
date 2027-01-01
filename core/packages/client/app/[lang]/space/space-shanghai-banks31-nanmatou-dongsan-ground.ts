import { siteAxis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import {
  courtAxis, courtBays, courtBlocks, courtKey, courtParkingKey, courtPlanter,
  dongsanAnnex, dongsanAxis, dongsanTowerKey, dongsanTowerTop, dongsanTowerWall,
  haiboAxis, haiboKey, haiboTop, haiboWall, tangnanKey, tangnanRows, tangnanTop,
  yuanhuaKey, yuanhuaTop, yuanhuaWall,
} from './space-shanghai-banks31-nanmatou-dongsan-plan';
import {
  dongsanLane, dongsanStreetKey, east, eastLanes, lanePaving, north, northLanes, streetFlags,
} from './space-shanghai-banks31-nanmatou-dongsan-street-plan';
import {
  lane15CycleStands, lane15Depth, lane15GardenKey, lane15Key, lane15Paths, lane15Ridge, lane15Rows, lane15Wall,
} from './space-shanghai-banks31-nanmatou-lane15-plan';
import {
  coachBase, coachPad, longyangAxis, longyangCoach, longyangCoachKey,
  longyangCourtKey, longyangStops, longyangStopsKey,
  platformApron, platformLots, platformTrees, stopFloor, stopFootings, stopHeight,
} from './space-shanghai-banks31-nanmatou-longyang-plan';
import type { Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import {
  qiaonanAwning, qiaonanBlocks, qiaonanDepth, qiaonanGardenKey, qiaonanGate, qiaonanLodge,
  qiaonanPavers, qiaonanTop, qiaonanWall,
} from './space-shanghai-banks31-nanmatou-qiaonan-plan';
import type { Plan } from './space-shanghai-block';

export function bindDongsanPaving(terrain:Paving,keys:ReadonlySet<string>) {
  if (keys.has(dongsanStreetKey)) {
    for (const [edge,yard] of [[east,eastLanes],[north,northLanes]]) {
      terrain.addPaving(yard,()=>dongsanLane);
      for (const {ring,y} of streetFlags(edge,yard)) terrain.addPaving(ring,()=>y);
    }
  }
  if (keys.has(lane15GardenKey)||keys.has(qiaonanGardenKey)) {
    const at=siteAxis(haiboAxis);
    const pave=(ring:Plan,y:number)=>terrain.addPaving(ring.map(a=>at(...a)),()=>y);
    if (keys.has(qiaonanGardenKey)) lanePaving(qiaonanPavers,qiaonanDepth,pave);
    if (keys.has(lane15GardenKey)) lanePaving(lane15Paths,lane15Depth,pave);
  }
  if (keys.has(longyangCourtKey)) {
    const at=siteAxis(longyangAxis);
    for (const ring of platformLots) terrain.addPaving(ring.map(q=>at(...q)),()=>platformApron);
  }
  if (keys.has(longyangCoachKey)) {
    const at=siteAxis(longyangAxis);
    terrain.addPaving(coachPad.map(q=>at(...q)),()=>coachBase);
  }
  if (keys.has(longyangStopsKey)) for (const {axis,edge} of longyangStops) {
    const at=siteAxis(axis);
    terrain.addPaving(stopFloor(edge).map(q=>at(...q)),()=>stopHeight);
  }
}

export function bindDongsanGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if (keys.has(courtKey)) {
    courtBlocks.forEach(({axis,wall,h},i)=>site(courtKey+'/'+i,axis).wall(h,wall));
    site(courtKey+'/green',courtAxis).wall(.677,courtPlanter);
  }
  if (keys.has(courtParkingKey)) {
    courtBays.forEach(({axis,cars},i)=>{
      const {box} = site(courtParkingKey+'/'+i,axis);
      for (const {u,v,width,length,height} of cars) box(u,v,width,length,height);
    });
  }
  if (keys.has(dongsanTowerKey)) {
    const {block,wall} = site(dongsanTowerKey,dongsanAxis);
    wall(dongsanTowerTop,dongsanTowerWall);
    for (const [a,b,c,d,h] of dongsanAnnex) block(a,b,c,d,h);
  }
  if (keys.has(tangnanKey)) {
    const {block} = site(tangnanKey,dongsanAxis);
    for (const [a,b,c,d] of tangnanRows) block(a,b,c,d,tangnanTop);
  }
  if (keys.has(yuanhuaKey)) site(yuanhuaKey,dongsanAxis).wall(yuanhuaTop,yuanhuaWall);
  if (keys.has(haiboKey)) site(haiboKey,haiboAxis).wall(haiboTop,haiboWall);
  for (const {key,ring} of qiaonanBlocks) if (keys.has(key)) site(key,haiboAxis).wall(qiaonanTop,qiaonanWall(ring));
  if (keys.has(qiaonanGardenKey)) {
    const {block,box}=site(qiaonanGardenKey,haiboAxis);
    const {left,right,end,street,pillar,gateHeight,fenceHeight}=qiaonanGate;
    block(...qiaonanLodge);
    block(...qiaonanAwning);
    for (const u of [left,right]) box(u,street,pillar,pillar,gateHeight);
    block(right+pillar/2,street-.167,end+.155,street+.167,fenceHeight);
    for (const u of [left+.441,right-.441]) box(u,street-1.516,.25,2.246,2.038);
  }
  if (keys.has(longyangCourtKey)) {
    const {box}=site(longyangCourtKey,longyangAxis);
    for (const [u,v,h] of platformTrees) box(u,v,h*.069,h*.069,h*.365);
  }
  if (keys.has(longyangCoachKey)) {
    const {u,v,length,width,height}=longyangCoach;
    site(longyangCoachKey,longyangAxis).box(u,v,length,width,height);
  }
  if (keys.has(longyangStopsKey)) for (const {axis,line} of longyangStops) {
    const {box}=site(longyangStopsKey+'/'+line,axis);
    for (const [u,v,w,d,h] of stopFootings) box(u,v,w,d,h);
  }
  if (keys.has(lane15GardenKey)) {
    const {box}=site(lane15GardenKey,haiboAxis);
    for (const [x,z] of lane15CycleStands) box(x,z,1.781,.578,1.119);
  }
  if (keys.has(lane15Key)) {
    const {wall}=site(lane15Key,haiboAxis);
    for (const row of lane15Rows) wall(lane15Ridge,lane15Wall(row));
  }
}
