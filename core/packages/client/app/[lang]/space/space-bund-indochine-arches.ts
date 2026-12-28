import * as THREE from 'three';
import type { Face, Point } from './space-shanghai-block';
import { move, pair, seq, type BankKit } from './space-bund-indochine-kit';
import { cartouche, consoleKey } from './space-bund-indochine-relief';

const spring = 4.939, shoulder = 7.419;
type Opening = { x: number; r: number; portal?: boolean; flat?: boolean };

// Chamfered horizontal courses continue into eleven tapering arch stones.
// Each joint runs from a bed outer edge to a point on the same semicircle
// used for the recessed glazing. The thin dark backing closes the joints.
function archHead(k: BankKit, f: Face, bay: Opening, left: number, right: number, east: boolean) {
  const { box, relief, m, place, arch } = k;
  const { x, r, portal, flat } = bay;
  const face = move(f, x);
  const a = left - x, b = right - x, rise = shoulder - spring;
  if (flat) {
    box(f, x+(a+b)/2, (spring+shoulder)/2, -.223, b-a, rise+.044, .338, m.shade);
    const base=spring+.011, top=shoulder-.008;
    for (const s of pair) {
      const limit = s < 0 ? a : b;
      relief(face, [[s*r, base], [limit, base], [limit, top], [s*(r+.497), top],
        [s*(r+.211), 6.1], [s*r, 6.1]], -.085, .141, m.block);
    }
    relief(face, [[-r+.02,base], [r-.02,base], [r+.172,6.043], [-r-.172,6.043]], -.11, .147, m.block);
    relief(face, [[-r-.174,6.096], [r+.174,6.096], [r+.451,top], [-r-.451,top]], -.11, .138, m.block);
    consoleKey(k, face, 0, 6.365, .03, .98, false);
    return;
  }
  const ray = (t: number): Point => [r*Math.cos(t), spring+r*Math.sin(t)];
  const circle = seq(23).map(i => ray(i * Math.PI / 22));
  relief(face, [[a, spring], [a, shoulder], [b, shoulder], [b, spring], ...circle],
    portal ? -1.05 : -.46, portal ? .988 : .398, m.shade);
  const cut = Math.PI / 11, h = rise / 5;
  const run = portal ? 1.69 : r + .312;
  const corner = (j: number) => j ? run * j * Math.tan(cut) / Math.tan(j * cut) : r + .071;
  for (const s of pair) for (const i of seq(5)) {
    const limit = s < 0 ? a + .005 : b - .005;
    const lower = spring + i*h + .021, upper = lower + h - .042;
    const stone = (t: number): Point => {
      const [q,v] = ray(t); return [s*q, v];
    };
    const depth = portal ? .972 : .104;
    relief(face, [stone(i*cut+.014), [s*corner(i),lower], [limit,lower],
      [limit,upper], [s*corner(i+1),upper], stone((i+1)*cut-.014), stone((i+.5)*cut)],
    -depth, depth+.062 - .006 * ((i + (s+1)/2) % 3), m.block);
  }
  relief(face, [[-corner(5)+.043, shoulder-.02], [corner(5)-.043,shoulder-.02],
    ray(5*cut+.013), ray(Math.PI/2), ray(6*cut-.013)], portal?-.993:-.12, portal?1.07:.197, m.carving);
  consoleKey(k, face, 0, spring+r-.042, .049, (rise-r+.171)/1.14, east);
  if (!portal) {
    // The six round-headed flank openings use true glazing in bund29Hall.
    if (east) place(face, new THREE.CircleGeometry(r+.014, 22, 0, Math.PI), [0,spring,-.245], m.glass);
    arch(face, 0, spring-.014, -.31, r-.099, .112, .19, m.iron, east ? 22 : 13);
    box(face, 0, spring+r*.46, -.172, .087, r*.98, .124, m.iron);
    if (east) for (const j of seq(9)) {
      const angle = (j+1)*Math.PI/10;
      place(face, new THREE.BoxGeometry(.124, .051, .189).rotateZ(angle-Math.PI/2),
        [(r-.072)*Math.cos(angle), spring+(r-.072)*Math.sin(angle), -.091], m.iron);
    }
  }
}

function flowerSill(k: BankKit, f: Face, x: number, seed: number) {
  const { m, box, place } = k;
  box(f, x, 1.317, -.007, 1.63, .127, .201, m.iron);
  box(f, x, 1.367, .089, 1.687, .036, .052, m.zinc);
  for (const i of seq(15)) {
    const angle = seed * 2.7 + 4.93*i;
    const u = x-.743+i*.106, v = 1.406 + .064*Math.cos(angle);
    place(f, new THREE.OctahedronGeometry(1).scale(.092,.143,.12).rotateZ(.74*Math.sin(angle)),
      [u,v,-.008+.046*Math.cos(2*angle)], m.leaf);
    if (Math.sin(angle*3.43) > .034)
      place(f, new THREE.IcosahedronGeometry(.049), [u,v+.109,.044], m.rose);
  }
}

function sash(k: BankKit, f: Face, bay: Opening, i: number, east: boolean) {
  const { m, box, pane, course } = k;
  const { x, r } = bay;
  const w = r*2, low = 1.222, h = spring-low;
  const glazing = east ? (Math.abs(x)>6 ? m.blinds : m.glass) : i%4===2 ? m.room : m.sky;
  box(f, x, .283, -.22, w+.021, 1.781, .491, m.block);
  course(f,x,1.092,0,w+.264,[[-.203,-.191],[-.203,.047],[-.034,.102],
    [.017,.196],[.143,.196],[.143,-.19]],m.carving);
  box(f, x, .976, .074, w-.258, .444, .133, m.block);
  if (east || bay.flat) pane(f,x,(spring+low)*.5,-.251,w+.024,h+.086,glazing);
  for (const s of pair) {
    box(f, x+s*(r-.057), low+h/2, -.205, .138, h+.086, .252, m.iron);
    if (east) {
      box(f,x+s*(r-.15),low+h/2,-.139,.044,h,.119,m.iron);
      box(f,x+s*.078,low+h/2,-.163,.041,h,.123,m.iron);
      box(f,x+s*r, .897, .079,.226,.249,.182,m.carving);
    }
  }
  box(f, x, low+h/2, -.161, .092, h-.021, .149, m.iron);
  box(f, x, spring-.021, -.13, w+.05, .159, .178, m.iron);
  box(f, x, low+.105, -.166, w-.02, .172, .202, m.iron);
  if (east) {
    box(f, x, spring-.165, -.109, w-.12, .069, .097, m.iron);
    flowerSill(k,f,x,i);
  }
}

function pier(k: BankKit, f: Face, l: number, r: number, seed: number) {
  const { m, box, course } = k;
  const x = (l+r)*.5, w = r-l;
  box(f, x, 2.19, -.26, w, 5.535, .372, m.shade);
  box(f, x, -.086, -.146, w+.035, .796, .423, m.block);
  box(f, x, .108, -.013, w+.154, .136, .316, m.carving);
  for (const j of seq(10)) {
    const h = (spring-.306)/10;
    k.strip(f, x, .306+(j+.5)*h, -.106, w-.018, h-.04, .325+.012*Math.sin(1.91*j+seed), m.block);
  }
  course(f, x, spring, 0, w+.243, [[-.188,-.132],[-.188,.083],[-.089,.138],[-.043,.137],
    [-.04,.205],[.027,.205],[.032,.168],[.121,.168],[.121,-.132]],m.edge);
}

// Five openings face the river. In the lanes, both return bays have flat
// lintels and stretchers, flanking the six central round-headed windows.
export function lowerOrder(k: BankKit, f: Face, span: number, east: boolean) {
  const { m, box, course } = k;
  const bays: Opening[] = east
    ? [-8.61,-4.444,0,4.444,8.61].map(x => ({ x, r:x===0?1.568:1.045, portal:x===0 }))
    : [-14.67,-11.63,-8.34,-5.00,-1.667,1.667,5.00,8.34,11.63,14.67].map(x =>
      ({ x, r:Math.abs(x)>10 ? .701 : .93, flat:Math.abs(x)>10 }));
  for (const [i, bay] of bays.entries()) {
    const prev = bays[i-1], next = bays[i+1];
    const left = prev ? (prev.x+bay.x)/2 : -span/2;
    const right = next ? (next.x+bay.x)/2 : span/2;
    archHead(k,f,bay,left,right,east);
    pier(k,f, prev ? prev.x+prev.r : left, bay.x-bay.r, i);
    if (!next) pier(k,f,bay.x+bay.r,right,i+1);
    if (!bay.portal) sash(k,f,bay,i,east);
  }
  // Deep projecting water table under the upper order.
  course(f,0,7.417,0,span+.33,[[-.046,-.359],[-.046,.072],[.07,.078],[.174,.23],
    [.262,.23],[.282,.184],[.378,.183],[.401,.334],[.5,.334],[.5,-.359]],m.carving);
  box(f,0,7.951,-.02,span+.776,.127,.849,m.edge);
  for (const s of pair) {
    if (east) cartouche(k,f,2.491*s,6.663,.059,.973,true);
    else cartouche(k,f,3.334*s,6.666,.061,.737,true);
  }
}
