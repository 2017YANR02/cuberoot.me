import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { panel, planPoint, roundedPlan, wall, wordmark, type Face, type Plan } from './space-shanghai-block';
import { riverDoors } from './space-shanghai-shangri-lobby-plan';
import { hotelDatum, hotelSite } from './space-shanghai-river-wing';
import { hotelCrest } from './space-shanghai-hotel-signs';
import { apron, path } from './space-shanghai-plaza';
import { tree } from './space-shanghai-planting';
import labels from './space-shanghai-inscriptions.json';

type ArrivalKit = Record<'stone'|'ivory'|'bronze'|'fascia'|'steel'|'dark'|'lamp'|'gilt'|'ground'|'bark'|
  'leaves'|'daylight'|'pavingStone'|'tarmac'|'pool',THREE.Material>;

export function hotelEntrances(g: CityGeometry, font: Font, roads: ShanghaiRoad[],
  turn: (u:number,v:number,a:number)=>Face, kit:ArrivalKit) {
  const { stone,ivory,bronze,fascia,steel,dark,lamp,gilt,ground,bark,leaves,daylight,
    pavingStone,tarmac,pool }=kit;
  const site=hotelSite, pt=(u:number,v:number)=>planPoint(site,u,v);
  const drive=roads.find(r=>r.id===964446755);
  if(drive) {
    const loop: Plan=drive.points.map(([x,z])=>[x-hotelDatum[0],z-hotelDatum[1]]);
    path(g,loop,4.48,.055,tarmac);
  }
  function lantern(u:number,v:number,y:number,scale=1) {
    const face=turn(u,v,0);
    panel(g,face,[.62*scale,.187*scale,.62*scale],[0,y+.091*scale,0],dark);
    panel(g,face,[.435*scale,1.087*scale,.435*scale],[0,y+.672*scale,0],lamp);
    for (const k of [-1,1])for(const j of [-1,1]) {
      panel(g,face,[.055*scale,1.378*scale,.055*scale],[k*.226*scale,y+.757*scale,j*.226*scale],dark);
    }
    for (const h of [.33,1.04,1.226])panel(g,face,[.49*scale,.063*scale,.49*scale],[0,y+h*scale,0],dark);
    g.add(new THREE.CylinderGeometry(.147*scale,.464*scale,.257*scale,4).rotateY(Math.PI/4+.464),
      bronze,site(u,y+1.381*scale,v));
  }

  // The long canopy over the arrivals lane is supported on the far
  // sidewalk. Keep a clear route under both the gateway and the ballroom.
  panel(g,site,[17.64,.811,12.95],[141.52,10.376,53.174],stone);
  for(const u of [133.22,149.62]){
    panel(g,site,[1.22,10.284,1.984],[u,5.109,58.69],ivory);
    panel(g,site,[1.32,.581,2.127],[u,.261,58.69],bronze);
    panel(g,site,[.541,.582,12.44],[u,9.746,53.07],fascia);
    panel(g,site,[.134,.081,11.99],[u,9.451,53],lamp);
  }
  for(const v of [47.44,58.64])panel(g,site,[17.53,.274,.35],[141.52,9.86,v],bronze);
  // Trimmed borders and frosted square lanterns as seen on the entrance
  // road. The pedestrian path stays between the light row and the wall.
  for(const [u,v,len] of [[87.3,45.83,46.1],[141.7,45.81,18.7],[99.8,55.72,78.5]]) {
    panel(g,site,[len,.304,1.92],[u,.118,v],ivory);
    panel(g,site,[len-.19,.379,1.7],[u,.408,v],ground);
    const n=Math.floor(len/6.7);
    for(let j=0;j<n;j++) lantern(u+((j+.5)/n-.5)*len,v,.29);
  }
  for(const u of [69,81,93,107,123,137,147])tree(g,site(u,.061,58.2),4.63+Math.cos(u),1.47,bark,leaves);
  for(const u of [72.1,88.1,99.1])tree(g,site(u,.55,45.9),5.22,1.82,bark,leaves);

  const island=turn(42.69,47.27,0);
  const bed=(w:number,l:number,lo:number,h:number,m:THREE.Material)=>
    g.extrude({points:roundedPlan(island,w,l,3.91,48)},lo,h,m);
  bed(10.27,9.72,-.165,.397,ivory);
  bed(9.71,9.11,.21,.19,stone);
  bed(8.67,8.23,.394,.151,ground);
  for(const u of [34.16,46.1]) for(const v of [40.38,53.73]){
    g.add(new THREE.CylinderGeometry(.535,.56,5.25,16),ivory,site(u,2.943,v));
    g.add(new THREE.CylinderGeometry(.76,.794,.51,16),stone,site(u,.57,v));
    g.add(new THREE.CylinderGeometry(.81,.642,.57,16),stone,site(u,5.25,v));
    g.add(new THREE.CylinderGeometry(.65,.641,.104,16),fascia,site(u,4.92,v));
  }
  for(const v of [30.9,35.3,46.4,58.4,63.1])panel(g,site,[24.1,.066,.107],[36.25,5.434,v],lamp);
  for(const [u,v] of [[41.3,42.5],[41.3,51.6],[49.6,42.8],[49.6,51.22]]) {
    g.add(new THREE.CylinderGeometry(1.11,.93,.751,16),stone,site(u,.854,v));
    tree(g,site(u,1.19,v),3.72,1.37,bark,leaves);
  }
  // Small tiered bowl seen from the guest floors, surrounded by low planting.
  for(const [r,y,h,m] of [[3.25,.527,.31,ivory],[2.956,.823,.157,bronze],[2.782,.932,.091,pool],
    [.48,.977,.89,stone],[1.841,1.81,.191,ivory],[1.641,1.986,.064,pool],[.223,2.02,.797,fascia],
    [.936,2.792,.122,ivory]] as const) {
    g.add(new THREE.CylinderGeometry(r,r*.97,h,36),m,site(46.94,y+h/2,47.23));
  }
  for(const k of [-1,1]) {
    lantern(50.411,47.22+k*2.121,.397,.72);
    lantern(33.19,47.22+k*3.44,.26,.8);
  }

  // Revolving entrance portals use separate side lights and outer hoods.
  function portals(face:Face,pitch:number,w:number,threshold:number,openCentre=false) {
    const setout = pitch<6 ? 1.525:1.364;
    panel(g,face,[w,.885,.226],[0,4.386,setout],bronze);
    for (const s of [-1,1]){
      panel(g,face,[w,.063,.252],[0,4.386+s*.438,setout+.013],fascia);
      panel(g,face,[.112,.687,.11],[s*w*.41,5.142,setout-.032],bronze);
    }
    const signWidth=Math.min(w*.477,8.1);
    hotelCrest(g,face,gilt,-signWidth/2-.19,4.39,setout+.132,.74);
    wordmark(g,face,font,labels.shangriRoof,[.46,4.394,setout+.135],signWidth-.19,.63,gilt,
      {depth:.083,spacing:.081});
    for(const u of [-pitch,0,pitch]) {
      const hood=(h:number,r:number,depth:number,m:THREE.Material)=>
        g.add(new THREE.CylinderGeometry(r,r,depth,24),m,face(u,h,.45));
      hood(3.45,1.31,.257,fascia); hood(3.29,1.27,.079,lamp);
      hood(threshold+.046,1.248,.099,bronze);
      const pass = openCentre && u === 0;
      const arc: Plan=[];
      for(let i=0;i<=16;i++){
        const a=Math.PI*i/16,x=u+1.204*Math.cos(a),d=.45+1.204*Math.sin(a);
        arc.push(planPoint(face,x,d));
        if(i%4===0 && !(pass && i===8))panel(g,face,[.074,3.21-threshold,.074],[x,(3.24+threshold)/2,d],fascia);
      }
      if (pass) {
        // Breakout mode. Keep both side drums, the circular threshold,
        // head, and outer posts. The folded leaves sit at either jamb.
        for (const side of [arc.slice(0,5),arc.slice(12)]) {
          wall(g,side,threshold+.092,3.262,daylight,undefined,false);
        }
        continue;
      }
      wall(g,arc,threshold+.092,3.262,daylight,undefined,false);
      g.add(new THREE.CylinderGeometry(.107,.107,3.22-threshold,10),fascia,face(u,(3.28+threshold)/2,.45));
      for(let k=0;k<3;k++){
        const a=k*2*Math.PI/3+.174;
        const b=face(u,1.41,.45), c=face(u+Math.cos(a)*1.18,1.41,.45+Math.sin(a)*1.18);
        g.beam(b,c,.057,steel);
        g.beam([c[0],threshold+.14,c[2]],[c[0],3.26,c[2]],.058,fascia);
      }
    }
  }
  apron(g,turn(22.52,46.9,-Math.PI/2),pavingStone,-11.44,11.44,-.09,1.77,.286,4.6,1.5,4);
  portals(turn(22.52,riverDoors.v,-Math.PI/2),4.6,16.06,.283,true);
  for(const v of [39.3,43.45,50.25,54.5]) {
    g.add(new THREE.CylinderGeometry(.249,.318,5.333,12),ivory,site(23.36,2.842,v));
    g.add(new THREE.CylinderGeometry(.331,.36,.377,12),bronze,site(23.36,.433,v));
  }

  const grand=turn(117.8,27.89,0);
  apron(g,site,pavingStone,90.01,131.55,28.18,48.73,.086,8,31,4);
  apron(g,site,pavingStone,97.485,131.415,28.107,35.973,.232,6.6,30.6,6.2);
  panel(g,site,[29.74,.481,14.14],[116.66,5.86,35.15],steel);
  panel(g,site,[29.72,.16,14.09],[116.66,5.575,35.14],bronze);
  for(const u of [102.36,109.5,125.88,130.71]) {
    g.add(new THREE.CylinderGeometry(.231,.305,5.61,16),steel,site(u,2.859,40.62));
    g.add(new THREE.CylinderGeometry(.374,.374,.47,16),dark,site(u,.281,40.62));
  }
  for(let j=0;j<9;j++)panel(g,site,[.102,.091,12.31],[102.5+j*3.48,5.478,35.63],lamp);
  for(const y of [5.53,6.06])panel(g,site,[29.71,.092,.083],[116.66,y,42.236],fascia);
  portals(grand,6.6,22.18,.237);

  // The low semicircular portico faces the side street south of the hall.
  const fan:Plan=[];
  for(let i=0;i<=16;i++){
    const u=13.75+8.35*Math.cos(Math.PI*i/16),v=66.11+6.05*Math.sin(Math.PI*i/16);
    fan.push(pt(u,v));
    g.beam(site(13.75,4.315,66.11),site(u,4.326,v),.118,fascia);
    if([2,6,10,14].includes(i))g.add(new THREE.CylinderGeometry(.127,.163,4.265,10),fascia,site(u,2.173,v));
  }
  g.extrude({points:fan},4.181,.121,daylight);
  g.extrude({points:fan},-.161,.36,ivory);
  wall(g,fan,4.096,4.391,bronze,undefined,false);
  for(const u of [10,11.95,13.9,15.85,17.8])panel(g,site,[.158,3.83,.157],[u,2.124,66.219],fascia);
  panel(g,site,[8.12,.34,.361],[13.9,3.77,66.303],ivory);
  for(const [u,v,h] of [[2,71,6.6],[8.43,77,4.62],[24,75.6,6.26],[32,75.42,7],[44,76,6.42],[-24.07,42.22,5.61],
    [-25.53,28.13,6.81],[-26.89,-14.41,5.81],[-20.82,-21.32,5.49],[36.2,-21,6.09],[63.9,-20.66,5],[87.15,-21,6.14]]){
    panel(g,site,[3.61,.44,2.55],[u,.172,v],stone);
    panel(g,site,[3.43,.099,2.39],[u,.425,v],ground);
    tree(g,site(u,.479,v),h,h*.318,bark,leaves);
  }
}
