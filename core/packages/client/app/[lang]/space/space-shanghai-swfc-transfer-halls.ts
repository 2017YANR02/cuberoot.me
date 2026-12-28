import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { letters, surface, trim } from './space-shanghai-swfc-deck-kit';
import { bottomRuns, gate, halfRun, landing, low, mid } from './space-shanghai-swfc-transfer-plan';
import { sheets } from './space-shanghai-swfc-transfer-sheets';
import type { Plan } from './space-shanghai-block';

const rectangle=(x:number,b:number,z:number,d:number):Plan=>[[x,z],[b,z],[b,d],[x,d]];

// Brushed double-deck lift landings. The glass sightline is always towards
// the central bridges. These sills terminate at actual closed door leaves.
export function liftBank(k:Studio,font:Font,level:'94'|'95',span:number) {
  const {m}=k, x=33.74;
  trim(k,m.ink,x+.056,1.532,0,.112,3.064,span);
  for(const s of both) {
    const z=s*1.12;
    for(const d of both) {
      trim(k,m.silver,x-.045,1.19,z+d*.391,.068,2.38,.769);
      trim(k,m.smoke,x-.119,1.227,z+d*.831,.251,2.454,.107);
      trim(k,m.ink,x-.251,1.217,z+d*.826,.016,2.414,.023);
      trim(k,m.smoke,x-.081,1.193,z+d*.024,.014,2.341,.017);
    }
    trim(k,m.smoke,x-.123,2.429,z,.239,.108,1.714);
    trim(k,m.silver,x-.109,.012,z,.246,.024,1.659);
    trim(k,m.piano,x-.027,2.685,z,.05,.319,.993);
    letters(k,font,level+'F',m.glow,x-.055,2.677,z,.177,.418,-pi/2);
    const edge=span/2;
    trim(k,m.smoke,x-.041,1.512,s*(edge+2.011)/2,.079,3.019,edge-2.011);
    for(let j=0;j<3;j++) {
      const t=s*(2.11+(edge-2.08)*j/3);
      trim(k,m.silver,x-.092,1.46,t,.024,2.92,.017);
    }
  }
  trim(k,m.silver,x-.054,1.167,0,.059,.764,.251);
  for(const h of [1.073,1.25])
    k.add(m.glow,new THREE.CylinderGeometry(.037,.037,.017,10).rotateZ(pi/2),x-.091,h,0);
}

function guard(k:Studio,x0:number,z0:number,x1:number,z1:number) {
  const {m}=k;
  k.span([x0,z0],[x1,z1],w=>{
    k.pane(0,mid+.585,0,w-.007,1.081);
    trim(k,m.silver,0,mid+.053,0,w,.106,.092);
    trim(k,m.silver,0,mid+1.117,0,w,.021,.026);
    for(const s of both) trim(k,m.smoke,s*(w/2-.072),mid+.182,0,.048,.215,.072);
  });
}

function lowerWell(k:Studio) {
  const {m}=k;
  const skin=sheets(k,m.washed);
  // Both escalators climb towards -Z. Solid cheek panels close the volume
  // below the belt, including the short horizontal return at each newel.
  for(const {u,z} of bottomRuns) {
    const z1=z-low.run;
    for (const s of both) {
      const x=u+halfRun*s;
      skin.quad([x,-.018,z],[x,-.018,z1],[x,mid+.018,z1],[x,.026,z],s<0);
      skin.quad([x,-.018,z1],[x,-.018,z1-landing],[x,mid-.012,z1-landing],[x,mid-.012,z1],s<0);
      k.rod(m.silver,[x,.042,z],[x,mid+.031,z1],.049,.058,false);
      for(let i=1;i<7;i++) {
        const v=z-low.run*i/7,h=mid*i/7;
        trim(k,m.smoke,x+s*.006,h*.5,v,.015,h,.012);
      }
    }
    trim(k,m.washed,u,(mid-.17)/2,z1-landing+.036,2*halfRun,mid-.17,.071);
  }
  skin.flush();
  const a=bottomRuns[0].z-low.run-landing, b=bottomRuns[1].z-low.run-landing;
  // These two offsets are read from the operator's 94F circulation plan.
  const elbow=17.43;
  const plan:Plan=[[14.11,-8.28],[31.98,-8.28],[31.98,-5.2],[gate,-5.2],[gate,-2.035],
    [20.45,-2.035],[20.45,b],[elbow,b],[elbow,a],[14.11,a]];
  k.slab(m.shale,plan,mid-.183,.183);
  guard(k,14.11,a-.037,bottomRuns[0].u-halfRun,a-.037);
  guard(k,bottomRuns[0].u+halfRun,a-.037,elbow,a-.037);
  guard(k,elbow,b-.037,bottomRuns[1].u-halfRun,b-.037);
  guard(k,bottomRuns[1].u+halfRun,b-.037,20.45,b-.037);
  guard(k,elbow-.04,b,elbow-.04,a);
  guard(k,20.488,b,20.488,-2.035);
  // The corridor to the upper escalators turns behind the light wall.
  trim(k,m.smoke,23.046,mid+1.563,-8.321,17.867,3.126,.082);
  trim(k,m.smoke,32.021,mid+1.563,-6.742,.082,3.126,3.084);
  trim(k,m.smoke,(20.45+gate)/2,mid+1.562,-1.993,gate-20.45,3.124,.081);
  trim(k,m.silver,23.05,mid+.076,-8.251,17.848,.152,.055);
  for (let i=0;i<15;i++) {
    const x=14.706+i*1.191;
    trim(k,m.shale,x,mid+1.623,-8.253,1.172,2.904,.053);
    if (i%3===1) trim(k,m.glow,x,mid+2.935,-8.196,.904,.032,.045);
  }
  for (let j=0;j<2;j++) {
    const z=-7.68+j*1.173;
    trim(k,m.smoke,22.731,mid+.002,z,16.734,.004,.009);
  }
  for (let j=0;j<14;j++) {
    trim(k,m.smoke,14.765+j*1.222,mid+.002,-6.959,.009,.004,2.613);
  }
}

export function arrival(k:Studio,font:Font) {
  const {m}=k;
  const outline:Plan=[[14.11,-8.28],[23.46,-8.28],[23.46,-2.51],[33.74,-2.51],
    [33.74,2.51],[23.46,2.51],[23.46,8.28],[14.11,8.28]];
  const combs=bottomRuns.map(({u,z})=>rectangle(u-halfRun,u+halfRun,z,z+landing));
  k.slab(m.shale,outline,-.192,.192,combs);
  for(const s of both) {
    // Inner return over the sill meets the original 94F gallery jamb.
    trim(k,m.washed,14.064,3.737,s*5.105,.092,7.474,6.35);
    trim(k,m.silver,14.066,1.46,s*1.908,.122,2.92,.058);
    trim(k,m.smoke,14.158,1.468,s*1.981,.104,2.936,.068);
    trim(k,m.washed,18.785,mid/2-.088,s*8.322,9.35,mid-.176,.084);
    trim(k,m.washed,23.503,mid/2-.088,s*5.394,.086,mid-.176,5.772);
    if(s>0) trim(k,m.washed,18.785,mid+1.47,s*8.322,9.35,3.303,.084);
    trim(k,m.smoke,18.788,.069,s*8.244,9.305,.138,.071);
    trim(k,m.smoke,23.426,.069,s*5.398,.068,.138,5.736);
    for(let i=0;i<7;i++) {
      const x=14.807+1.324*i;
      trim(k,m.plaster,x,1.928,s*8.254,1.307,3.537,.048);
      trim(k,m.silver,x-.645,1.921,s*8.22,.019,3.526,.021);
    }
    // The second ELV HALL on map_94f.png sits below the 95F arrival.
    trim(k,m.washed,28.606,1.53,s*2.556,10.302,3.06,.093);
    trim(k,m.smoke,28.61,.053,s*2.477,10.301,.106,.068);
    for(let i=0;i<8;i++) {
      const x=24.15+1.267*i;
      trim(k,m.plaster,x,1.464,s*2.485,1.253,2.662,.048);
      trim(k,m.silver,x-.612,1.476,s*2.454,.02,2.704,.02);
      trim(k,m.smoke,x,.003,s*1.25,.009,.006,2.483);
      if(i%2===0) {
        trim(k,m.ink,x,3.042,s*.853,.35,.045,.168);
        for (const q of both) k.disc(m.glow,x+.084*q,3.011,s*.853,.047,.023,.047,1,8);
      }
    }
    trim(k,m.glow,28.57,3.021,s*2.263,10.185,.028,.036);
  }
  trim(k,m.washed,14.064,5.193,0,.092,4.562,3.86);
  trim(k,m.ink,14.109,2.994,0,.179,.227,3.956);
  trim(k,m.piano,14.151,3.529,0,.109,.552,3.173);
  letters(k,font,'SKY ARENA 94',m.glow,14.213,3.535,0,.287,2.731,pi/2);
  trim(k,m.smoke,23.503,(mid+2.894)/2,0,.086,mid-3.216,5.023);
  surface(k,m.washed,20.45,23.5,-8.28,8.28,3.059,false,.86);
  surface(k,m.washed,23.5,33.74,-2.51,2.51,3.059,false,.91);
  lowerWell(k);
  liftBank(k,font,'94',5.02);
}
