import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, ribbon, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arrivalKit, at, ceiling, galleryFloor, lobbyFloor as floor, type ArrivalKit } from './space-shanghai-map-arrival-kit';
import { ticketHall } from './space-shanghai-map-arrival-service';
import { museumStore } from './space-shanghai-map-arrival-shop';
import { lobbyStairs } from './space-shanghai-map-arrival-stairs';
import { mapStone } from './space-shanghai-map-stone';
import { spanDeck } from './space-shanghai-walkway';
import plan from './space-shanghai-map-plan.json';

// AJN describes the metal-lined stone points and the paving ending at
// the doors: https://www.jeannouvel.com/en/projects/shanghai-pudong-art-museum/
// Estimated folds, fitted to the existing 227 mm stone skin and steel jambs.
function stoneReturn({g,m}:ArrivalKit, a:number,b:number,base:number,top:number) {
  // Follow the entire opening with a mitred section. Positive d runs
  // inwards from the wall. Leave the head light and sill uncovered.
  const edge = (inset:number,d:number) => [
    at(a+inset,d,base), at(a+inset,d,top-inset),
    at(b-inset,d,top-inset), at(b-inset,d,base),
  ];
  const face=edge(-.146,-.031), arris=edge(-.024,-.031), fold=edge(.017,-.009);
  const throat=edge(.03,.109), rebate=edge(.03,.129);
  ribbon(g,edge(-.162,0),face,m.shadow);
  ribbon(g,face,arris,m.grey);
  ribbon(g,arris,fold,m.steel);
  ribbon(g,fold,throat,m.grey);
  ribbon(g,throat,rebate,m.shadow);
  ribbon(g,rebate,edge(.03,.187),m.steel);
}

// Carry the broken granite joints up each sloping approach. Every segment
// stays on one plane, ending at the change in grade before the door track.
function approach({g,m}:ArrivalKit, left:number,right:number,sill:number) {
  const foot=-3.33, toe=.0626, crest=-.077;
  const edge=(u:number)=>[at(u,foot,toe),at(u,crest,sill),at(u,.383,sill),at(u,2.49,floor+.0007)];
  spanDeck(g,m.stone,edge(left),edge(right),.09);
  const point = (s:number,t:number) =>
    at(left+(right-left)*s,foot+(crest-foot)*t,toe+(sill-toe)*t+.004);
  // Oblique cuts meet at shared nodes, with a broader edge at the two
  // raised sides. The centre joint appears only on the double-width walk.
  const wide=right-left>3, trim=.026/(right-left);
  for (const s of [0,1-trim]) ribbon(g,[point(s,0),point(s,1)],[point(s+trim,0),point(s+trim,1)],m.steel);
  const rows=[[.27,.39,.24],[.73,.62,.8]];
  for(const [l,c,r] of rows) {
    const cut=(dt:number)=>[point(trim,l+dt),point(.46,c+dt),point(1-trim,r+dt)];
    ribbon(g,cut(.0027),cut(-.0027),m.shadow);
  }
  if (wide) {
    const line=(s:number)=>[point(.595+s,0),point(.46+s,rows[0][1]),point(.46+s,rows[1][1]),point(.308+s,1)];
    ribbon(g,line(-.0023),line(.0023),m.shadow);
  }
}

// Replacement for just four *sheets* of the east curtain wall in museumPudong.
// Keep its original sill, jambs, transom, pulls and intermediate mullions.
// The public entrance is the tall southern opening. Two other doors open
// out of the shop, on the opposite side of the ticket and security line.
function streetDoors(kit:ArrivalKit) {
  const {m,slab,box,pane,label,bar}=kit;
  const openings = [
    [4.285,12.12,.21,8.322,4,1,3],
    [32.095,38.75,.167,4.97,4,0,0],
    [40.858,53.06,.167,4.97,7,3,4],
    [55.129,65.212,.167,4.97,5,2,3],
  ];
  for (const [a,b,base,top,n,left,right] of openings) {
    if (!right) {
      pane(a,.283,b,.283,base,top,m.exterior);
      continue;
    }
    const main=base===.21, pitch=(b-a)/n, x=a+left*pitch,z=a+right*pitch;
    const head=main?3.15:3.08, sill=base+.039, mid=(x+z)/2;
    pane(a,.283,x,.283,base,head,m.exterior);
    pane(z,.283,b,.283,base,head,m.exterior);
    pane(a,.283,b,.283,head,top,m.exterior);
    slab(m.steel,a,b,.208,.359,head-.036,head+.036);
    slab(m.shadow,x-.07,z+.07,.336,.49,head-.058,head+.103);
    box(m.dark,mid,.502,head+.028,.22,.071,.078);
    box(m.green,mid,.541,head+.026,.058,.011,.015);
    // Open leaves fold back beside the fixed panes, clear of both lanes.
    for (const s of [-1,1]) {
      const u=(s<0?x:z)-s*.021, v=u+s*.17, e=main?1.62:1.12;
      pane(u,.33,v,e,sill+.022,head-.05);
      for (const y of [sill+.069,head-.08]) bar(m.steel,at(u,.33,y),at(v,e,y),.046,.064);
      box(m.steel,v,e,(sill+head)/2,.046,.049,head-sill-.085);
      box(m.steel,v-s*.097,e-.14,1.34,.031,.037,.87);
      for (const y of [.935,1.746]) bar(m.steel,at(v,e-.14,y),at(v-s*.102,e-.14,y),.023);
    }
    // The kerb-free stone walk rises gently to the existing metal sill.
    approach(kit,x+.012,z-.012,sill);
    box(m.steel,mid,.183,sill+.002,z-x-.027,.23,.007);
    if (main) {
      box(m.white,mid,-.025,head+.294,1.39,.082,.351);
      label('入口 1',mid,-.068,head+.351,0,.638,.118);
      label('Entrance 1',mid,-.068,head+.216,0,.7,.075);
    } else {
      box(m.white,mid,.5,head+.234,1.03,.071,.231);
      label('出口  EXIT',mid,.539,head+.234,Math.PI,.812,.102);
    }
  }
  // Thin inner doors, standing open. Their top rail continues the reveal
  // of the wind lobby without inserting a full sheet across the walk.
  for (const u of [4.36,12.04]) {
    pane(u,.35,u,4.16,.21,8.21);
    box(m.steel,u,4.16,4.21,.061,.061,8.02);
    box(m.steel,u,2.238,3.15,.059,3.86,.072);
  }
  for (const u of [6.135,10.27]) box(m.steel,u,4.16,4.21,.061,.061,8.02);
  for (const [l,r] of [[4.36,6.135],[10.27,12.04]]) pane(l,4.16,r,4.16,floor,3.15);
  pane(4.36,4.16,12.04,4.16,3.15,8.21);
  for (const h of [3.15,8.206]) box(m.steel,8.2,4.16,h,7.69,.072,.078);
  slab(m.plaster,4.31,12.1,.31,4.204,8.213,8.32);
  slab(m.shadow,5.678,10.728,2.56,5.49,floor+.001,floor+.012);
  for(let i=0;i<29;i++) box(m.grey,8.203,2.607+i*.101,floor+.014,5.045,.015,.007);
  for (const [a,b,base,top] of openings) stoneReturn(kit,a,b,base,top);
}

// Long section through Entrance 1. Only the lower part of the suspended
// theatre visible from the double-height lobby is included in this site.
function suspendedHall({g,m,slab,box,pane,track,bar}:ArrivalKit) {
  const soffit=5.302, high=12.539;
  slab(m.plaster,.313,.583,.25,38.236,floor,high);
  slab(m.plaster,.309,.583,41.124,44.076,floor,high);
  slab(m.plaster,.576,2.917,43.937,44.067,floor,high);
  slab(m.plaster,2.862,3.091,44.061,55.992,floor,high);
  // Preserve the existing floor-to-ceiling narrow south window.
  for (const d of [38.243,41.115]) box(m.grey,.415,d,6.335,.396,.059,12.389);
  slab(m.plaster,13.827,14.099,.24,55.98,6.296,7.973);
  slab(m.plaster,13.827,14.099,.24,35.986,7.969,9.354);
  slab(m.plaster,13.827,14.099,49.11,55.98,7.969,9.354);
  slab(m.plaster,13.827,14.099,.24,55.98,9.348,high);
  pane(14.009,35.985,14.009,49.11,7.974,9.349);
  for (const y of [7.991,9.326]) box(m.steel,13.98,42.548,y,.129,13.147,.038);
  // The plaster portal aligns with the opening in the upper corridor.
  for (const [a,b] of [[.241,29.617],[48.952,52.763]]) {
    slab(m.plaster,13.827,18.625,a,b,floor,6.312);
    slab(m.grey,13.81,13.829,a,b,.155,.215);
  }
  slab(m.plaster,13.812,18.641,29.611,48.958,5.266,6.314);
  for(const d of [29.634,48.935]) box(m.steel,13.973,d,2.701,.208,.056,5.147);
  box(m.shadow,13.965,39.264,5.26,.156,19.282,.028);
  for (let i=0;i<3;i++) track(14.728+i*1.55,29.729,14.728+i*1.55,48.789,5.265,6,i===1?.078:.171);
  // Recessed cabinet leaves on both sides of the portal.
  for(const d of [11.426,13.105,22.32,24.003,51.41]) {
    box(m.grey,13.809,d,1.558,.042,1.629,2.813);
    box(m.plaster,13.777,d,1.562,.044,1.606,2.786);
    box(m.steel,13.744,d+.713,1.206,.037,.023,.184);
  }
  // Dark auditorium wall recessed behind the much taller glass. The
  // finished first-floor soffit is independent of the gallery above.
  slab(m.plaster,.581,13.831,18.45,35.655,soffit,galleryFloor);
  for(const u of [.788,13.644]) box(m.plaster,u,27.05,9.581,.424,17.115,5.901);
  slab(m.recess,1.003,13.436,18.817,34.624,6.632,12.535);
  for (const d of [18.529,35.545]) {
    pane(.991,d,13.419,d,6.641,12.518);
    for(let i=0;i<=14;i++) {
      const u=.993+i*.8875;
      box(m.shadow,u,d,9.581,.021,.052,5.915);
      box(m.recess,u,d<25?18.745:35.09,9.566,.043,d<25?.268:.838,5.79);
      if(i<14) box(m.steel,u+.443,d,12.331,.067,.053,.029);
    }
    box(m.dark,7.206,d,6.671,12.57,.071,.061);
  }
  for(let i=0;i<8;i++) {
    const d=19.535+i*2.148;
    track(1.067,d,13.244,d,soffit,5,i%3===1?.113:.204);
    if (i%3===1) track(1.089,d+.421,13.221,d+.421,soffit,0,.032);
  }
  // Tall ceiling strips are broken at the suspended volume.
  for (const d of [5.67,8.141,10.61,13.099,15.608,17.993,36.89,39.523,42.155,44.798,47.437,50.078,52.721,55.36]) {
    track(d<43?1.041:3.396,d,13.473,d,12.541,4,d>35?.236:.165);
  }
  // Interchangeable hanging banners use the permanent MAP mark and
  // original graphic studies, without reproducing a temporary exhibition.
  for (let i=0;i<3;i++) {
    const d=10.043+i*2.92;
    box(m.white,.698,d,8.075,.042,2.771,7.49);
    for (const e of [d-1.266,d+1.266])
      bar(m.steel,at(.701,e,11.785),at(.701,e,12.54),.015);
    if(i===0) {
      mapStone(g,localFace(.868,-d,-Math.PI/2),2.612,5.03,7.241,m.white,m.dark,'banner');
    } else {
      const ink=i===1?m.blue:m.red, tilt=i===1?1:-1;
      bar(ink,at(.742,d-tilt*.87,5.103),at(.742,d+tilt*.84,10.581),.041,.441);
      bar(m.dark,at(.781,d+tilt*.863,5.933),at(.781,d-tilt*.812,8.891),.05,.194);
      box(m.amber,.768,d-tilt*.294,10.743,.054,1.778,.184);
    }
  }
}

export function museumArrival(lots:Lot, material:MaterialFactory, font:Font) {
  const site=block('MAP entrance and east arcade',[-680,1464],lots,material);
  const kit=arrivalKit(site,font);
  streetDoors(kit);
  suspendedHall(kit);
  ticketHall(kit);
  lobbyStairs(kit);
  museumStore(kit);
  // Apply the exact p12-to-p13 basis to the merged buffers only. The
  // published site retains the same unrotated anchor as the parent shell.
  const [x,z]=plan.outline[12], [v,e]=plan.outline[13];
  const yaw=Math.atan2(z-e,v-x);
  // The service return follows the axis of Hall X. Join its north wall
  // exactly at local x=0, without crossing into museumGallery's floor area.
  const back=(a:number,b:number,c:number,d:number,lo:number,hi:number,mat:THREE.Material)=>{
    const panel=new THREE.BoxGeometry(b-a,hi-lo,d-c).translate((a+b)/2-x,(lo+hi)/2,(c+d)/2-z);
    kit.g.add(panel.rotateY(-yaw),mat);
  };
  back(0,4.512,-8.512,-8.2,floor,ceiling,kit.m.plaster);
  back(4.23,4.512,-31.72,-8.503,floor,ceiling,kit.m.plaster);
  for(const q of [-12.344,-21.953,-28.467]) {
    back(4.504,4.55,q-.673,q+.673,floor,2.892,kit.m.grey);
    back(4.549,4.571,q-.655,q+.654,floor+.007,2.871,kit.m.plaster);
    back(4.571,4.633,q+.426,q+.58,1.092,1.125,kit.m.steel);
  }
  const group=site.group();
  for(const mesh of group.children as THREE.Mesh[]) {
    mesh.geometry.rotateY(yaw).translate(x,0,z);
  }
  return group;
}
