import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { cloth, horizontal, mould, overhead, rail } from './space-shanghai-jinmao-suite-detail';
import type { SuitePlan } from './space-shanghai-jinmao-suite-plan';

function drapery(k: Studio, x: number, width: number, z: number, folds: number) {
  const { m } = k;
  // Side stacks behind the blind cassettes. Keep the central view and both
  // ends of the radiator rail clear, as in the opened daytime configuration.
  for (const side of both) {
    cloth(k, side === 1 ? m.linen : m.grey, folds * 6, 6, (u, v) => {
      const t = side === 1 ? u : 1 - u;
      const a = 2 * pi * folds * t + .34 * Math.sin(5 * t + 2.3 * v);
      return [x + (t - .5) * (width + .029 * v),
        2.394 - v * (2.36 - .01 * Math.sin(a)),
        z + .005 * side + (.044 + .008 * v) * (Math.sin(a) + .18 * Math.sin(2 * a))];
    });
  }
}

function westBay(k: Studio, p: SuitePlan) {
  const { m, box } = k;
  const { width, windowAt, pitch } = p;
  // The outward flare is 177 mm in this lift. Split at the old mullions,
  // retaining the exact top and bottom coordinates of the original surface.
  for (let i = 0; i < pitch; i++) {
    const pane = new THREE.PlaneGeometry(1, 1);
    const pos = pane.attributes.position;
    for (let j = 0; j < 4; ++j) pos.setXYZ(j, ...windowAt((i + j % 2) / pitch, j < 2 ? 1 : 0));
    pane.computeVertexNormals();
    k.add(m.glass, pane);
    const a = windowAt(i / pitch, .265), b = windowAt((i + 1) / pitch, .265);
    a[2] += .031; b[2] += .031;
    rail(k, m.silver, a, b, .042, .049);
  }
  for (let i = 0; i <= pitch; i++) {
    const a = windowAt(i / pitch, 0), b = windowAt(i / pitch, 1);
    a[2] += .033; b[2] += .033;
    rail(k, m.silver, a, b, i === 3 ? .092 : .056, .076);
    a[2] += .043; b[2] += .043;
    rail(k, m.bronze, a, b, .012, .012);
  }
  // Return at the head follows the outward slope. Wall returns seal the
  // small triangular reveals between the inclined facade and the sidewalls.
  cloth(k, m.smoke, pitch, 2, (u, v) => {
    const [x, y, z] = windowAt(u, .805 + .195*v);
    return [x, y, z+.012];
  });
  mould(k, m.wenge, width / 2, .052, .041, width, .104, .082);
  mould(k, m.silver, width / 2, .111, .047, width, .014, .106);
  mould(k, m.wenge, width / 2, 2.806, .079, width, .411, .407);
  mould(k, m.smoke, width / 2, 2.514, -.061, width, .164, .151);
  for (const u of [0, 3 / pitch, 1]) {
    const [x] = windowAt(u, 0);
    const w = u === 0 ? .084 : u === 1 ? .087 : .141;
    box(m.wenge, x + (u === 1 ? -.052 : .052), 1.309, .157, w, 2.62, .314);
    const off = u === 1 ? -.04 : .04;
    for (const face of both) {
      cloth(k, m.wenge, 2, 6, (a, b) => {
        const [px, y, pz] = windowAt(u, (.001 + .839 * b));
        return [px + off + .034 * face, y, pz + .002 + (.136 - pz) * (face > 0 ? a : 1 - a)];
      });
    }
  }
  for (const [a,b] of [[.08,3.09],[3.16,width-.08]]) {
    const x = (a+b)/2;
    mould(k, m.walnut, x, 2.53, .062, b-a, .202, .221);
    mould(k, m.linen, x, 2.361, .059, b-a-.015, .229, .015);
    mould(k, m.gold, x, 2.251, .068, b-a-.018, .013, .018);
    mould(k, m.glow, x, 2.426, .108, b-a-.087, .008, .019);
  }
  drapery(k, .181, .218, .228, 4);
  drapery(k, 2.961, .26, .174, 4);
  drapery(k, 3.577, .194, .16, 3);
  drapery(k, width-.187, .213, .153, 4);
  mould(k, m.walnut, width / 2, 2.507, .324, width, .089, .062);
  box(m.plaster, width/2, 2.672, .716, width, .28, .802);
  mould(k, m.plaster, width/2, 2.54, 1.136, width, .094, .064);
  for (const x of [.71,2.33,4.25,6.28]) overhead(k,x,2.532,.75,.039);
}

// An open sliding partition links the salon and bedroom. The secondary
// opening links the bedroom directly to the marble bath, not to the lobby.
function slidingFrame(k: Studio, left: number, right: number, h: number) {
  const { m } = k;
  for (const s of both) {
    const x = s < 0 ? left : right;
    mould(k, m.wenge, x, h/2, 0, .098, h, .201);
    mould(k, m.walnut, x - s*.044, h/2, 0, .048, h, .148);
    mould(k, m.silver, x - s*.074, 1.037, 0, .012, .196, .041);
  }
  mould(k,m.wenge,(left+right)/2,h+.042,0,right-left+.099,.098,.198);
  mould(k,m.bronze,(left+right)/2,h-.016,0,right-left,.026,.143);
  mould(k,m.wenge,(left+right)/2,.003,0,right-left,.006,.206);
}

export function envelope(k: Studio, p: SuitePlan) {
  const { m, box, place } = k;
  const w = p.width, d = p.depth;
  // The pile is the wearing surface itself. Stone and carpet finish exactly
  // at the passing sills, without an extra carpet floating over a base floor.
  mould(k, m.wenge, w/2,-.055,d/2,w,.108,d);
  horizontal(k,m.pearl,0,3.405,0,5.52,0,true,.19);
  horizontal(k,m.pearl,3.405,w,0,4.97,0,true,.19);
  horizontal(k,m.oak,0,3.405,5.52,d,0);
  horizontal(k,m.shell,3.405,w,4.97,d,0,true,.19);
  mould(k,m.gold,1.702,.002,5.52,3.405,.004,.014);
  horizontal(k,m.plaster,0,w,0,d,2.718,false,.25);
  mould(k,m.wenge,w/2,2.788,d/2,w,.138,d);
  for (const x of [.036,w-.036]) box(m.walnut,x,1.377,d/2,.072,2.754,d);
  for (const y of [.071,2.669]) for (const x of [.082,w-.082]) {
    mould(k,m.wenge,x,y,d/2,.049,.114,d);
  }
  for (const [a,b] of [[.052,1.714],[2.958,w-.052]]) box(m.walnut,(a+b)/2,1.35,d-.047,b-a,2.7,.094);
  mould(k,m.walnut,2.336,2.447,d-.047,1.244,.539,.094);
  westBay(k,p);
  // Salon left wall combines natural silk, piano-black trim and a low
  // rail. The walnut opposite is continuous into the writing recess.
  box(m.washed,.084,1.327,2.792,.025,2.494,4.959);
  for(const z of [.327,4.947,5.322])mould(k,m.wenge,.1,1.36,z,.038,2.72,.083);
  mould(k,m.wenge,.098,2.583,2.793,.036,.054,4.91);
  for (const [a,b] of [[.047,1.59],[3.964,6.163],[7.431,d-.083]]) {
    box(m.maple,3.405,1.36,(a+b)/2,.137,2.72,b-a);
    for(const y of [.065,2.66])mould(k,m.wenge,3.405,y,(a+b)/2,.163,.129,b-a);
    for(const y of [.86,1.84])mould(k,m.walnut,3.327,y,(a+b)/2,.014,.014,b-a-.055);
  }
  // The wall meets an existing vertical blade at 3/7 of the facade.
  mould(k,m.walnut,3.248,1.277,.174,.331,2.553,.349);
  for (const z of [1.386,4.177]) {
    box(m.washed,3.405,1.328,z,.152,2.487,.454);
    mould(k,m.wenge,3.405,1.347,z+(z<2?-.229:.229),.18,2.694,.058);
  }
  box(m.washed,3.405,2.472,2.777,.155,.493,2.751);
  place(3.405,0,2.777,pi/2,()=>slidingFrame(k,-1.19,1.19,2.231));
  for(const [a,b] of [[3.477,5.241],[6.51,w-.062]]) {
    box(m.maple,(a+b)/2,1.36,4.97,b-a,2.72,.133);
    for(const y of [.091,1.033,2.069,2.611])mould(k,m.walnut,(a+b)/2,y,4.894,b-a,.043,.027);
    mould(k,m.shell,(a+b)/2,1.296,5.046,b-a,2.592,.029);
  }
  box(m.walnut,5.876,2.45,4.97,1.276,.552,.143);
  slidingBath(k);
  box(m.walnut,3.405,2.432,6.797,.139,.573,1.268);
  place(3.405,0,6.797,pi/2,()=>slidingFrame(k,-.632,.632,2.167));
  for (const z of [2.049,3.866,5.267]) {
    overhead(k,.74,2.718,z,.046);
    overhead(k,2.743,2.718,z,.046);
  }
  for (const z of [1.808,3.781]) overhead(k,4.258,2.718,z,.039);
}

function slidingBath(k: Studio) {
  k.place(5.876,0,4.97,0,()=>slidingFrame(k,-.638,.638,2.184));
  const { m } = k;
  mould(k,m.piano,5.876,2.455,4.891,1.222,.234,.019);
  for(let j=0;j<7;j++)mould(k,m.bronze,5.876,2.371+j*.03,4.876,1.192,.008,.021);
  mould(k,m.satin,5.036,1.401,4.878,.093,.156,.016);
  mould(k,m.smoke,5.036,1.437,4.868,.074,.061,.009);
  for (const x of [5.016,5.056]) mould(k,m.gold,x,1.367,4.866,.023,.025,.012);
}
