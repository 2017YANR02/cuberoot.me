import { Vector3 } from 'three';
import type { HardwareMold } from './hardwareMold';
import { aolongCornerFoot, aolongEdgeFoot, aolongPad } from './aolongFeet';
import { moyuRatchet } from './moyuCam';
import { axes, Mold, POM, SEAM, turn, Z } from './speedMold';
import { boss, centerSkirt, printDial, radial, relief } from './gan16';

// AoLong V6, 20-magnet ball core. The common 3x3 envelope uses 56 units
// across the face (55.5 mm here). Internal dimensions are photo estimates.
// See docs/design/sim-realistic-puzzle-sources.md for the reference set.
export const AO = {
  gear: 39, number: 40, cup: 41, lower: 42, upper: 43, cap: 44,
  carbon: 45, ball: 46, gold: 47, steel: 48, rim: 49,
} as const;

export function aolongCore(m: Mold) {
  // One carbon spider with six flared roots and keyed ends. The ends stay
  // with the axle when the user lifts the split retaining caps.
  const arms = axes.flatMap(a => [a, a.clone().negate()]);
  for (const axis of arms) {
    turn(m, axis, AO.carbon, [[0, 3.5], [3.25, 3.54], [4.1, 3.04], [5.6, 2.47],
      [7.32, 2.12], [8.55, 1.71], [9.36, 1.71], [9.56, 1.55], [10.04, 1.55],
      [10.15, 1.29], [22.77, 1.29], [22.88, 1.17], [23.23, 1.17],
      [23.34, .92], [24.46, .92], [24.46, 1.19], [25.87, 1.19], [26.02, 1.06], [26.02, 0]], 32);
    turn(m, axis, AO.carbon, [[12.45, 1.28], [12.58, 1.47], [12.84, 1.47], [12.92, 1.28]], 28);
    const u = new Vector3(axis.y, axis.z, axis.x), v = axis.clone().cross(u);
    for (const side of [u,v,u.clone().negate(),v.clone().negate()]) {
      const t = axis.clone().cross(side);
      const point = (z: number, h: number, w: number, n: Vector3) =>
        m.vertex(axis.clone().multiplyScalar(z).addScaledVector(side,h).addScaledVector(t,w),n,AO.carbon,.62);
      // Tapered webs carry load between perpendicular roots.
      for (const s of [-1,1]) {
        const n = t.clone().multiplyScalar(s);
        const strip = [[2, 6.55], [3.14, 4.78], [4, 4], [4.78, 3.14], [6.55, 2]]
          .map(([z,h]) => point(z,h,.39*s,n));
        const mid = point(2,2,.39*s,n);
        strip.slice(1).forEach((p,i) => m.triangle(mid,strip[i],p));
      }
    }
  }
  // Eight corner and twelve edge stations. Nickel and gold faces protrude
  // through the translucent shell, each in a stepped, polished cup.
  const poles: Vector3[] = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    if (x*x + y*y + z*z < 2) continue;
    const axis = new Vector3(x,y,z).normalize();
    poles.push(axis);
    turn(m, axis, x*y*z ? AO.gold : AO.steel,
      [[7.19, 0], [7.19, 1.18], [7.27, 1.27], [9.58, 1.27], [9.67, 1.2], [9.67, 0]], 28);
  }
  for (const axis of poles) {
    turn(m, axis, AO.rim, [[6.42, 0], [6.42, 1.84], [6.76, 2.08], [8.85, 2.08],
      [9.36, 1.92], [9.72, 1.69], [9.8, 1.56], [9.8, 1.37], [9.7, 1.29], [8.8, 1.29]], 28);
  }
  // Six spherical patches run from the bore of each arm to the shared
  // great-circle boundary. Smooth analytic normals keep the seams invisible.
  for (const axis of arms) {
    const u = new Vector3(axis.y, axis.z, axis.x), v = axis.clone().cross(u);
    let prev: number[] = [];
    for (let j = 0; j <= 12; j++) {
      const row = Array.from({ length: 64 }, (_, i) => {
        const a = i * Math.PI / 32, c = Math.cos(a), s = Math.sin(a);
        const r = .196 + (1 / Math.max(Math.abs(c), Math.abs(s)) - .196) * j / 12;
        const n = axis.clone().addScaledVector(u,c*r).addScaledVector(v,s*r).normalize();
        return m.vertex(n.clone().multiplyScalar(9.15),n,AO.ball,.78);
      });
      if (j) m.link(prev,row);
      prev = row;
    }
    turn(m, axis, AO.rim, [[8.65, 2.42], [9.11, 2.32], [9.33, 2.22], [9.33, 1.8], [8.97, 1.74]], 32);
  }
  turn(m, Z, AO.rim, [[-.12, 9.14], [-.06, 9.21], [.06, 9.21], [.12, 9.14]], 80);
}

const step = Math.PI / 8;

export type MoYuDials = Record<'gear' | 'number' | 'cup' | 'lower' | 'upper' | 'cap', number> & { tensionTrack?: 'v11' };

export function moyuCenter(m: Mold, { shell = POM, spring, parts = AO, retainer, charging, index = SEAM, sockets, follower, lidCatch, stemBase = 10.1 }: {
  shell?: number;
  stemBase?: number;
  charging?: boolean;
  spring?: (m: Mold) => void;
  parts?: MoYuDials;
  retainer?: (m: Mold) => void;
  index?: number;
  sockets?: (m: Mold) => void;
  follower?: (m: Mold) => void;
  lidCatch?: (m: Mold, angle: number, lip: number) => void;
} = {}) {
  const { wall, lip } = centerSkirt(m, shell, shell === POM ? undefined : shell, stemBase);
  // Thin wall and rectangular lid catches. The regular and charging
  // faces can carry different inserts at the four corner positions.
  const window = (z: number, i: number) => z === 25.65 && i % 20 >= 8 && i % 20 < 12;
  const outside = relief(m,shell,wall,[[17.62,-1.17,-.8],[19.3,-.73,0],[24.75,-.18,0],
    [25.65,-.10,0],[lip-.16,0,0],[lip,-.1,1.57],[lip,-.61,1.57]],false,window);
  const inner = wall.map(p => p.clone().setLength(p.length()-.77));
  const inside = relief(m,shell,inner,[[19.3,-.58,Math.PI],[24.75,-.12,Math.PI],
    [25.65,-.04,Math.PI],[lip-.1,0,Math.PI]],false,window);
  m.link(outside,inside);
  turn(m,Z,shell,[[19.3,8.9],[19.3,1.67],[stemBase,1.67]],64);
  if (!charging) sockets?.(m);
  for (let i = 0; i < 4; i++) {
    const a = (i+.5)*Math.PI/2;
    // Close the four reveals, leaving real windows after the lid is removed.
    const j = 20*i + 8;
    const edge = (k: number, z: number, r: number, inside: boolean, n: Vector3) =>
      m.vertex((inside ? inner : wall)[k].clone().addScaledVector(radial(k*Math.PI/40,1),r).setZ(z),n,shell,.43);
    const bottom: number[] = [], upper: number[] = [];
    for (let k = j; k < j+4; k++) {
      for (const [z,r0,r1,sign] of [[24.75,-.18,-.12,1],[25.65,-.1,-.04,-1]]) {
        const n = Z.clone().multiplyScalar(sign);
        const lo = edge(k,z,r0,false,n), hi = edge(k+1,z,r0,false,n);
        const il = edge(k,z,r1,true,n), ih = edge(k+1,z,r1,true,n);
        m.triangle(lo,hi,il);
        m.triangle(hi,ih,il);
        const list = sign > 0 ? bottom : upper;
        if (k === j) list.push(lo,il);
        if (k === j+3) list.push(hi,ih);
      }
    }
    m.link(bottom,upper,[false,true,false,true]);
    // The charging lid keys on the contact posts in these same four corners.
    if (!charging && !sockets) {
      if (lidCatch) {
        lidCatch(m, a, lip);
        continue;
      }
      const slot = radial(a,8.71);
      turn(m,Z,2,[[24.8,0],[24.8,.52],[25.19,.85],[25.5,.59],[lip+.16,.59]],12,slot);
    }
  }
  // CN220276263U figs. 1–4: shell, compass, follower, axle, retainer,
  // opposed rings. The two scales share the orange teeth.
  moyuRatchet(m, 'travel', shell, parts.gear);
  // V11 teardown photos 11 and 17 show the guide filling about 37%
  // of the wheel diameter. The seat and lower ring slide over it.
  const bore = follower ? 2.06 : 1.74;
  const guide: [number, number][] = follower
    ? [[20.19,2.91],[20.27,2.75],[22.68,2.75],[22.78,2.66],[22.78,2.15],[22.68,bore]] : [];
  // The V11 leaves the upper teeth exposed above a thin numbered skirt.
  const rim: [number, number][] = follower
    ? [[20.62,6.16],[20.71,6.39],[21.06,6.39],[21.14,6.28]]
    : [[21.72,6.39],[21.82,6.21],[21.82,6.13],[21.73,6.07],[21.2,6.07]];
  const crest = follower ? 21.17 : 21.82;
  const skirt = follower ? 20.59 : 20.01;
  turn(m,Z,parts.gear,[[19.91,bore],[19.91,follower ? 6.03 : 6.23],[20.04,follower ? 6.16 : 6.39],...rim,[21.2,5.51],[21.14,5.46],
    [20.19,5.46],...guide,[20.19,bore],[19.91,bore]],64);
  for (let i = 0; i < 16; i++) {
    const a = -i*step;
    const contour = [[-.146,6.12],[-.117,6.71],[-.103,7.25],[-.076,7.46],
      [.076,7.46],[.103,7.25],[.117,6.71],[.146,6.12]].map(([da,r]) => radial(a+da,r));
    boss(m,parts.gear,contour,[[skirt,-.13,-1.53],[skirt+.12,0,0],[crest-.1,0,0],[crest,-.09,1.57]]);
    printDial(m,parts.number,String(i%8 || 8),a,follower ? 6.88 : 6.81,crest+.02,follower ? .74 : .86);
  }
  moyuRatchet(m, parts.tensionTrack ?? 'tension', parts.gear, parts.cup);
  if (follower) follower(m);
  else aolongFollower(m, parts.cup);
  if (spring) spring(m);
  else for (const [id,z] of [[parts.lower,follower ? 21 : 21.3],[parts.upper,23.27]]) {
    const r = follower && id === parts.lower ? 2.85 : 1.88;
    turn(m,Z,id,[[z,r+.1],[z,4.11],[z+.09,4.21],[z+.59,4.21],[z+.68,4.11],
      [z+.68,r+.1],[z+.58,r],[z+.1,r],[z,r+.1]],56);
  }
  if (retainer) retainer(m);
  else aolongRetainer(m);
  const tick = (x: number,y: number) => m.vertex(new Vector3(x,y,lip+.01),Z,index,.9);
  m.triangle(tick(-.45,8.69),tick(.45,8.69),tick(0,8.09));
}

function aolongFollower(m: Mold, cup: number) {
  turn(m,Z,cup,[[20.75,1.59],[20.75,5.05],[20.91,5.23],[21.95,5.23],[22.06,5.35],
    [22.06,6.01],[22.12,6.07],[22.28,6.07],[22.38,5.94],[22.38,5.23],[24.13,5.23],[24.29,5.08],
    [24.29,4.52],[24.17,4.4],[21.38,4.4],[21.25,4.26],[21.25,1.59],[20.75,1.59]],64);
  for (const a of [0,Math.PI]) {
    const pointer = [[-.116,5.06],[-.07,5.66],[0,5.92],[.07,5.66],[.116,5.06]].map(([da,r]) => radial(a+da,r));
    boss(m,cup,pointer,[[22.41,-.08,-.75],[22.56,0,0],[24.18,0,0],[24.28,-.08,1.57]]);
  }
}

function aolongRetainer(m: Mold) {
  turn(m,Z,AO.cap,[[22.96,1.4],[22.96,1.76],[24,1.76],[24,3.85],[24.11,4.03],
    [24.74,4.03],[24.91,3.82],[24.91,1.64],[24.8,1.47],[22.96,1.4]],56);
  for (let i = 0; i < 4; i++) {
    const center = radial(i*Math.PI/2,2.99);
    turn(m,Z,AO.cap,[[24.87,.62],[25.11,.54],[25.22,.45],[25.22,.34],[25.12,.28],[24.9,.28]],20,center);
  }
}

export const aolongV6: HardwareMold = {
  palette: {}, moyu: AO, core: aolongCore, center: m => moyuCenter(m),
  edgeRelief: 22.1, pad: aolongPad,
  cornerFoot: aolongCornerFoot, edgeFoot: aolongEdgeFoot,
};
