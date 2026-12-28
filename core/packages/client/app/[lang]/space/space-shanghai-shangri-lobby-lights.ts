import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import { pi, sides, wave, type Kit } from './space-shanghai-shangri-lobby-kit';
import { salonAxis as A } from './space-shanghai-shangri-lobby-plan';

// Fluted, stepped baskets and drops around a warm alabaster core. The
// longest pendant stops above the host's flower display and the sightline.
function cascade(k: Kit, x: number, z: number, ceiling: number, size: number, rays: number) {
  const { m, skin, disc, triangle } = k;
  const rows = [[.22,1.54],[.92,1.22],[1.16,.897],[2.27,.849],[2.47,.779],[3.34,.599],[3.54,.449],[3.91,.233]];
  const row = (r:number,h:number,n:number,flute=0) => wave(n,(t,i) => {
    const radius = size*(r-flute*(i%2));
    return [x+radius*Math.cos(t*pi*2),ceiling-size*h,z+radius*Math.sin(t*pi*2)];
  });
  disc(m.bronze,x,ceiling-.085*size,z,1.46*size,.175*size,24);
  disc(m.gold,x,ceiling-.196*size,z,1.59*size,.094*size,24);
  // The exposed band is a single fluted sheet. Its vertical folds catch
  // different sides of the sky probe as the viewer walks underneath it.
  skin(m.crystal, rows.slice().reverse().map(([h,r])=>row(r,h,rays*2,.081)));
  for (const [h,r] of [[.358,1.526],[1.1,.972],[2.34,.858],[3.388,.585]]) {
    skin(m.gold,[row(r-.031,h+.065,rays),row(r,h+.022,rays),row(r,h-.025,rays)]);
  }
  for (const [band,h0,h1,r0,r1,n] of [
    [0,.371,.984,1.572,1.206,rays],[1,1.154,2.27,.945,.894,rays-2],
    [2,2.437,3.29,.845,.662,rays-4],[3,3.426,3.982,.567,.219,8],
  ]) {
    for (let i=0;i<n;i++) {
      const angle = (i + band*.5)*2*pi/n;
      const u = Math.cos(angle), v = Math.sin(angle);
      const l = h1 + .073*(i%2);
      const w = Math.min(.113,.79*pi*r1/n);
      const y = (h0+l)/2;
      const r = (r0+r1)/2;
      const coordinates: [number,number,number][] = [[h0,r0,0],[l,r1,0],[y,r+.135,0],
        [y,r,w],[y,r-.081,0],[y,r,-w]];
      const points = coordinates.map(([h,a,t]): [number,number,number] =>
        [x+size*(u*a-v*t),ceiling-h*size,z+size*(v*a+u*t)]);
      // Tiny facets are lit individually. Avoid sphere poles at the tips.
      triangle((i+band)%5===0 ? m.wick : i%3===0 ? m.crystal : m.glow,points,
        [0,3,2,0,4,3,0,5,4,0,2,5,1,2,3,1,3,4,1,4,5,1,5,2]);
    }
  }
  disc(m.glow,x,ceiling-3.91*size,z,.194*size,.032*size,12);
  k.ball(m.crystal,x,ceiling-4.048*size,z,.14*size,.199*size,.14*size,8);
}

export function lights(k: Kit, {arc}: {arc: Plan}) {
  const { m, box, border, add } = k;
  const spot = (x:number,y:number,z:number, radius = .099) => {
    add(m.bronze,new THREE.RingGeometry(radius*.61,radius,8).rotateX(pi/2),x,y,z);
    add(m.wick,new THREE.CircleGeometry(radius*.628,8).rotateX(pi/2),x,y+.001,z);
  };
  const coffer = (x:number,z:number,w:number,d:number,y:number,size:number,high=true) => {
    box(high?m.gold:m.shell,x,y-.035,z,w*.626,.073,d*.62);
    border(m.gold,x,y-.083,z,w*.625,d*.625,.095,.113);
    border(m.plaster,x,y-.218,z,w,d,.397,.427);
    border(m.glow,x,y-.235,z,w-.48,d-.48,.116,.103);
    border(m.gold,x,y-.431,z,w-.396,d-.396,.059,.052);
    for (const s of sides) for (const t of sides) spot(x+s*(w*.5-.772),y-.021,z+t*(d*.5-.772));
    if (size) cascade(k,x,z,y-.079,size,size>.81?24:16);
  };
  k.field(m.plaster,[...arc,[22.1,arc.at(-1)![1]],[22.1,arc[0][1]]],10.393,false);
  coffer(-7.92,A,10.22,10.171,10.382,1.04);
  coffer(5.29,A,11.55,12.07,10.382,.938);
  for (const s of sides) {
    coffer(-7.92,A+s*9.361,8.207,6.32,10.382,.684);
    for (const x of [-13.4,-2.37,10.72]) {
      if (s === 1) {
        box(m.plaster,x,10.049,A,1.387,.482,13.37);
        for (const t of sides) box(m.gold,x+t*.591,9.781,A,.053,.071,13.3);
      }
      for (const t of [1.66,3.89,5.3]) spot(x,9.799,A+s*t);
    }
    for (const z of [6.484,12.15]) {
      box(m.plaster,5.729,10.067,A+s*z,15.94,.377,.755);
      for (let i = 0; i < 9; i++) spot(-.83+i*1.58,9.866,A+s*z);
    }
    for (const x of [-14.831,12.782]) {
      if (s === 1) box(m.plaster,x,10.151,A,1.744,.439,10.801);
      for (const t of [1.35,3.67]) spot(x,9.924,A+s*t);
    }
    for (const i of [0,1,2]) {
      const z = A+s*(1.604+1.8*i);
      box(m.plaster,-16.114,10.043,z,1.411,.361,1.662);
      box(m.glow,-16.114,9.845,z,.992,.054,.054);
    }
  }
  // Lower vestibule and stair-free waiting halls, beneath the surviving
  // transfer beams. Their recessed fittings sit below the real slab.
  for (const [x,z,w,d] of [[18.336,41.85,7.958,36.4],[6.34,26.921,15.47,6.56],
    [6.345,55.397,15.59,8.87],[10.4,62.93,23.71,5.41]]) {
    box(m.plaster,x,5.365,z,w,.163,d);
  }
  for (const z of [28.82,37.72,46.9,55.925]) {
    coffer(18.41,z,6.221,7.779,5.274,0,false);
    for (const x of [16.872,19.932]) for (const t of sides) spot(x,5.186,z+1.814*t,.119);
  }
  for (const [z,d] of [[26.83,4.884],[55.33,6.89],[62.886,4.036]]) {
    for (const x of [2.323,9.801]) coffer(x,z,6.836,d,5.274,0,false);
    for (let i=0;i<8;i++) spot(-.42+1.927*i,5.277,z+.131,.095);
  }
  box(m.walnut,17.98,5.156,62.91,6.727,.23,3.72);
  border(m.glow,17.98,5.011,62.91,6.57,3.558,.113,.062);
}
