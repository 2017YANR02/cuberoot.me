import * as THREE from 'three';
import { front, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import { bays, floor, hall, pavement, recess, sides, sill, type Jiushi } from './space-shanghai-bund-jiushi-kit';

function arrivalCourt(k: Jiushi) {
  const { m, slab, treeAt, drum } = k;
  // Stay on the Jiushi side of Dongmen Road, including the forecourt
  // between the main building and the bank arcade at the back.
  const pad: Plan = [[-80,31],[-33,-11],[-6,-35],[28,-18],[39,2],[32,28],[1,51],
    [-23,68],[-48,64],[-79,40]];
  slab(m.paving,pad,.01,pavement);
  for (const [x,z,h] of [[-28.5,-9.72,6.9],[-35,-3.7,6.13],[23.77,-13.22,5.76],[29,-8.7,6.39]]) {
    drum(m.frame,x,z,pavement,.13,1.21,1.26,20);
    drum(m.stone,x,z,pavement+.13,.31,1.23,1.18,20);
    drum(m.turf,x,z,pavement+.44,.106,1.113,1.1,20);
    treeAt(x,pavement+.52,z,h,h*.32);
  }
}

function lawn(k: Jiushi) {
  const { band, m, rim, faceAt, slab, sign } = k;
  // Recent property photographs show the pale folded-stone plinth
  // replacing the former red script in a clipped hedge.
  const start = 14.45, end = 31.25;
  function strip(inner: number, outer: number, bottom: number, top: number, finish = m.turf) {
    slab(finish,[...rim(start,end,inner), ...rim(start,end,outer).reverse()],bottom,top);
  }
  strip(-.74,1.94,pavement,2.151);
  strip(-.937,-.73,pavement,2.244,m.panel);
  strip(1.92,2.31,pavement,2.721,m.white);
  strip(4.23,4.52,pavement,.779,m.white);
  strip(6.78,7.013,pavement,.378,m.white);
  const slope = (inner: number, outer: number, top: number, bottom: number) => {
    band(m.turf,[[outer,bottom],[inner,top]],start,end);
    for (const i of [start,end]) {
      const d = i===start ? inner : outer, e = i===start ? outer : inner;
      const u = i===start ? top : bottom, v = i===start ? bottom : top;
      m.panel.quad(k.arc(i,pavement,d),k.arc(i,u,d),k.arc(i,v,e),k.arc(i,pavement,e));
    }
  };
  slope(2.31,4.23,1.038,.775);
  slope(4.52,6.78,.694,.352);
  band(m.glow,[[2.328,1.048],[2.328,1.077]],start,end);
  const f = faceAt(20,2.31);
  // Two shallow folds per joint produce the repeating chevron relief.
  for (let row = 0; row < 4; row++) {
    for (let j = -24; j < 12; j++) {
      const u = j*.718 + (row%2)*.359;
      const y = 1.124 + row*.405;
      for (const dir of sides) {
        const u1 = u + dir*.356;
        const a = dir>0 ? u1 : u, b = dir>0 ? u : u1;
        const y1 = dir>0 ? y : y+.182, y2 = dir>0 ? y+.182 : y;
        m.panel.quad(f(a,y1,.015),f(a,y1+.024,.016),f(b,y2+.024,.016),f(b,y2,.015));
      }
    }
  }
  sign(m.frame,f,'久事大厦',[-3.85,1.861,.018],4.13,.723,.109);
  sign(m.frame,f,'JIUSHI TOWER',[2.516,1.852,.018],7.947,.643,.102);
}

function colonnade(k: Jiushi) {
  const { arc, point, m, radius, turn, g, drum } = k;
  for (const x of [-18,-10.8,-3.6,3.6,10.8,18]) {
    const i = 20 + Math.asin(x/(radius-1.156))/turn;
    const [,z] = point(i,-1.156);
    drum(m.joint,x,z,pavement,.174,.961,.961,24);
    drum(m.white,x,z,pavement+.174,sill-pavement-.625,.908,.908,24);
    for (let j = 1; j < 17; j++) {
      g.add(new THREE.CylinderGeometry(.916,.916,.024,24,1,true), m.silver.material, [x,.32+j*1.378,z]);
    }
    for (let level = 2; level <= 5; level++) {
      m.white.strut(arc(i,floor(level)-.29,-1.72),arc(i,floor(level)-.29,recess-.1),1.173,4,.673);
    }
    const [a,b] = point(i,-.1);
    drum(m.glow,a,b,pavement,.043,.142);
  }
  // Circumferential beam, spanning a column-free drop-off beneath the
  // front of the upper storeys.
  for (let j=-2.5; j<2.5; j++) {
    const at = (a: number) => arc(20+Math.asin(a*7.2/(radius-1.156))/turn,sill-.68,-1.156);
    m.white.strut(at(j),at(j+1),1.051,4,.361);
  }
}

function revolvingDoor(k: Jiushi, face: Face, center: number) {
  const { m, drum } = k;
  const [x,z] = planPoint(face,center);
  const hi = hall+2.693, r = 1.117;
  drum(m.joint,x,z,hi,.244,r+.055,r+.055,28);
  drum(m.silver,x,z,hi-.044,.044,r+.049,r+.049,28);
  drum(m.frame,x,z,hall,.026,r+.01,r+.02,28);
  drum(m.silver,x,z,hall+.023,hi-hall-.061,.061);
  const at = (t: number,y: number) => face(center+r*Math.cos(t),y,r*Math.sin(t));
  for (let i = 0; i < 3; i++) {
    const t = i * Math.PI * 2/3 + .235;
    k.m.clear.quad(face(center,hall+.035),face(center,hi-.051),at(t,hi-.051),at(t,hall+.035));
    m.joint.strut(at(t,hall+.026),at(t,hi-.04),.059);
    for (const h of [hall+.091,hall+1.03,hi-.104]) m.frame.strut(face(center,h),at(t,h),.054);
  }
  for (const t of [0, Math.PI]) {
    for (let j = -4; j < 4; j++) {
      const a = t + j*.203, b = a+.203;
      m.clear.quad(at(a,hall+.029),at(a,hi-.046),at(b,hi-.046),at(b,hall+.029));
      for (const h of [hall+.053,hi-.083]) m.frame.strut(at(a,h),at(b,h),.07);
    }
    for (const dir of sides) m.joint.strut(at(t+dir*.812,hall+.024),at(t+dir*.812,hi-.044),.059);
  }
}

function doors(k: Jiushi) {
  const { point, rect, pane, band, arc, m, drum, sign } = k;
  const a = point(7,recess), b = point(13,recess);
  const f = front(a,b), w = length(a,b);
  const head = hall+2.961;
  pane(m.clear,f,0,w,head,floor(2));
  rect(m.joint,f,0,head,-.013,w,.147,.226);
  for (let j = -3; j <= 3; j++) rect(m.joint,f,j*w/6,5.708,-.034,.114,5.04,.205);
  for (const h of [5.485,7.336]) rect(m.joint,f,0,h,-.034,w,.102,.21);
  // The central pair of sliding leaves is parked alongside the revolving
  // doors. The clear opening is exactly the passage used in walking mode.
  for (const dir of sides) {
    revolvingDoor(k,f,dir*2.248);
    const wide = w/2-3.41;
    pane(m.clear,f,dir*(w/2-wide/2),wide,hall,head);
    for (const u of [1.034,3.415,w/2]) rect(m.joint,f,dir*u,(head+hall)/2,0,.079,head-hall,.164);
    pane(m.clear,f,dir*1.626,1.107,hall,head,1.273);
    rect(m.joint,f,dir*1.073,(head+hall)/2,1.271,.058,head-hall,.066);
    rect(m.frame,f,dir*1.147,hall+1.14,1.36,.052,.69,.049);
    rect(m.joint,f,dir*1.624,head+.003,.678,.065,.124,1.337);
  }
  rect(m.frame,f,0,head+.06,1.277,4.64,.157,.122);
  rect(m.joint,f,0,head+.028,1.356,.358,.101,.045);
  rect(m.silver,f,0,hall-.017,.355,2.07,.035,2.13);
  rect(m.frame,f,3.824,1.915,.11,.526,.72,.058);
  sign(m.white,f,'28',[3.824,1.947,.145],.396,.247,.016);

  // The low curved canopy follows the glass at the north end of the
  // colonnade. Its top and underside are separate from the office slab.
  const canopy: Plan = [...k.rim(4.08,14.241,-3.893),...k.rim(4.08,14.241,1.461).reverse()];
  k.slab(m.silver,canopy,5.25,5.526);
  band(m.frame,[[1.472,5.28],[1.472,5.361]],4.08,14.241);
  for (let j=0; j<9; j++) {
    const i = 4.93 + j*1.053, [x,z] = point(i,.623);
    drum(m.lamp,x,z,5.22,.037,.116,.116,10);
    if (j%2===0) m.frame.strut(arc(i,5.28,1.131),arc(i,5.28,recess-.6),.112);
  }
  for (const i of [1,2.6,4.2,5.8,7.4,12.6,14]) {
    const [x,z] = point(i,.532);
    drum(m.silver,x,z,pavement,.716,.09,.098,10);
    drum(m.gold,x,z,pavement+.716,.114,.094,.094,10);
    drum(m.joint,x,z,pavement+.83,.032,.098,.098,10);
  }
  for (const u of [-3.322,3.322]) rect(m.gold,f,u,pavement+.009,6.118,.084,.015,2.566);
  for (const v of [4.86,7.38]) rect(m.gold,f,0,pavement+.009,v,6.65,.015,.084);
  for (const dir of sides) {
    m.gold.strut(f(dir*3.28,pavement+.012,4.91),f(-dir*3.28,pavement+.012,7.311),.069,4,.012);
  }
  for (const off of [8.24,8.352,8.464]) {
    rect(m.frame,f,0,pavement+.006,off,15.201,.014,.043);
  }
}

function podiumSkin(k: Jiushi) {
  const { m, arc, base, band, pane, rect, slab } = k;
  slab(m.tile,base,pavement-.021,hall);
  slab(m.ceiling,base,floor(2)-.562,floor(2)-.181);
  const entry = (j: number) => j>=7 && j<13;
  for (let j=0; j<bays; j++) {
    if (!entry(j)) {
      m.skin.quad(arc(j,hall,recess),arc(j,floor(2),recess),arc(j+1,floor(2),recess),arc(j+1,hall,recess),j,0,j+1,2);
      const inner = recess-.076;
      m.clear.quad(arc(j,hall,inner),arc(j,floor(2),inner),arc(j+1,floor(2),inner),arc(j+1,hall,inner));
      if (j!==13) m.frame.strut(arc(j,hall,recess),arc(j,floor(2),recess),.036);
    }
    m.shade.quad(arc(j,floor(2),recess),arc(j,sill,recess),arc(j+1,sill,recess),arc(j+1,floor(2),recess),j,2,j+1,6);
    m.joint.strut(arc(j,floor(2),recess),arc(j,sill-.511,recess),.07);
  }
  for (const [lo,hi] of [[0,7],[13,bays]]) {
    for (const h of [.328,4.73,7.642]) {
      band(m.joint,[[recess+.023,h-.064],[recess+.023,h+.064]],lo,hi);
    }
  }
  for (let l=2; l<=5; l++) {
    const h = floor(l);
    band(m.joint,[[recess-.049,h-.093],[recess+.112,h-.093],[recess+.112,h+.103],[recess-.049,h+.103]]);
  }
  for (let i=bays; i<base.length; i++) {
    const a = base[i], b = base[(i+1)%base.length];
    const f = front(a,b), w = length(a,b);
    if (w>20) {
      pane(m.shop,f,0,w,hall,floor(2),0,11,2,i,0);
      pane(m.shade,f,0,w,floor(2),sill,0,14,4,i,2);
      for (let j=0; j<=11; j++) rect(m.frame,f,w*(j/11-.5),sill/2,.032,.082,sill-.24,.154);
      for (let j=2; j<=5; j++) rect(m.silver,f,0,floor(j),.01,w-.05,.184,.146);
    } else rect(m.panel,f,0,(sill+hall)/2,-.073,w+.005,sill-hall,.146);
  }
}

export function jiushiArrival(k: Jiushi) {
  arrivalCourt(k);
  lawn(k);
  colonnade(k);
  podiumSkin(k);
  doors(k);
}
