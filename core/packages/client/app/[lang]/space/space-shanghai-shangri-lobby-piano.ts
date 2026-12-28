import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import { pi, sides, type Kit } from './space-shanghai-shangri-lobby-kit';
import { salonAxis as A, teaFloor as T } from './space-shanghai-shangri-lobby-plan';

// Static concert grand on the centre bay of the glass wall. The keyboard,
// lid, lyre and castors are separate shapes, without an audio asset.
function concertGrand(k: Kit) {
  const { box, m, disc, slab, line } = k;
  const body:Plan = [[-.775,.411],[-.775,-1.412],[-.739,-1.588],[-.632,-1.726],
    [-.471,-1.792],[-.226,-1.792],[-.013,-1.726],[.109,-1.604],[.178,-1.401],
    [.223,-1.126],[.28,-.882],[.388,-.697],[.484,-.612],[.647,-.532],
    [.752,-.38],[.785,-.194],[.785,.411]];
  slab(m.piano,body,.627,.358);
  const rim=body.map(([x,z]):[number,number]=>[x*.921,z*.955-.026]);
  slab(m.gold,rim,.985,.025);
  slab(m.walnut,rim.map(([x,z])=>[x*.971,z*.956-.015]),1.01,.012);
  // Both bridges support the strings. Follow the curved edge of the
  // sounding board at the tail, including the shorter treble strings.
  const bridge: Plan = [[-.644,-1.445],[-.486,-1.581],[-.228,-1.633],
    [-.012,-1.523],[.093,-1.262],[.189,-.832],[.311,-.614],[.426,-.479]];
  box(m.gold,0,1.028,.302,1.371,.025,.036);
  for(let i=1;i<bridge.length;i++) {
    const [x,z]=bridge[i-1],[u,v]=bridge[i];
    line(m.maple,[x,1.031,z],[u,1.031,v],.031);
  }
  for(let i=0;i<24;i++) {
    const x=-.662+i*.055, u=x*.82-.089;
    const j=bridge.findIndex(([a])=>a>u);
    const [a,b]=bridge[j-1],[c,d]=bridge[j];
    const end=b+(u-a)*(d-b)/(c-a);
    line(i%3?m.gold:m.silver,[x,1.036,.302],[u,1.043,end],.01);
  }
  for(const x of [-.462,-.119,.339]) line(m.gold,[x,1.035,.287],[x-.099,1.056,x<0?-1.536:-.893],.042);
  // Pivot the upper lid about the straight bass rim.
  const lid=new THREE.Shape(body.map(([x,z])=>new THREE.Vector2(x+.775,-z)));
  k.add(m.piano,new THREE.ExtrudeGeometry(lid,{depth:.043,bevelEnabled:false})
    .rotateX(-pi/2).rotateZ(.543),-.775,1.022,0);
  line(m.gold,[.736,1.014,-.098],[.377,1.714,-.124],.038);
  box(m.piano,0,.659,.492,1.566,.119,.321);
  box(m.gold,0,.723,.661,1.392,.019,.011);
  box(m.cabernet,0,.798,.415,1.286,.037,.059);
  for (const s of sides) box(m.piano,s*.706,.769,.507,.147,.168,.304);
  const w=1.261/52;
  for (let i=0;i<52;i++) {
    const x=(i-25.5)*w;
    box(m.satin,x,.751,.539,w-.0015,.052,.196);
    if (i<51 && ![1,4].includes(i%7)) box(m.piano,x+w/2,.799,.497,w*.62,.049,.122);
  }
  for (const [x,z] of [[-.663,.374],[.661,.374],[-.331,-1.52]]) {
    line(m.piano,[x,.107,z],[x,.659,z],.096);
    disc(m.gold,x,.143,z,.061,.062,8);
    k.add(m.gold,new THREE.CylinderGeometry(.064,.064,.065,9).rotateZ(pi/2),x,.061,z);
  }
  for(const s of sides) {
    line(m.piano,[s*.137,.638,.31],[s*.092,.137,.294],.032);
    line(m.bronze,[s*.155,.621,-.106],[s*.091,.131,.29],.012);
  }
  box(m.piano,0,.141,.29,.269,.064,.096);
  for(let i=-1;i<=1;i++) box(m.gold,.065*i,.119,.386,.042,.032,.185,0,-.108,0);
  box(m.piano,0,.426,.981,.739,.132,.39,.044);
  for (const s of sides) for (const t of sides) {
    line(m.piano,[.333*s,.012,.981+t*.159],[.3*s,.402,.981+t*.133],.046);
    box(m.gold,.333*s,.022,.981+t*.159,.046,.045,.047);
  }
}

function harp(k: Kit) {
  const { m, line, box, disc } = k;
  box(m.walnut,0,.067,0,.751,.134,.418);
  box(m.gold,.011,.141,0,.828,.027,.451);
  disc(m.gold,-.346,.964,0,.042,1.67,10,1.12);
  for (const y of [.232,1.662,1.755]) disc(m.bronze,-.346,y,0,.076,.084,10,.915);
  const head:Plan=[[-.368,1.815],[-.22,1.749],[-.044,1.761],[.182,1.85],[.286,1.849],[.459,1.721]];
  k.tube(m.maple,head.map(([x,y])=>[x,y,0]),.057,12);
  line(m.maple,[-.256,.231,0],[.438,1.68,0],.133,.169);
  for(let i=0;i<28;i++) {
    const right=-.267+i*.024, y=1.776+.052*Math.sin(8*right);
    line(i%7===0?m.cabernet:m.gold,[right,.208+2.064*(right+.255),0],[right,y,0],.006);
  }
}

export function piano(k: Kit) {
  k.place(-14.895,T,A-.282,-pi/2+.338,()=>concertGrand(k));
  k.foot(-15.377,A-.349,1.863,1.246,.57);
  k.place(-13.705,T,A+1.686,-pi/2-.531,()=>harp(k));
  k.foot(-13.705,A+1.686,.543);
}
