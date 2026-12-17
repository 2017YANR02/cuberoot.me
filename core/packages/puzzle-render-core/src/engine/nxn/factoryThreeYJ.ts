import { Vector2, Vector3 } from 'three';
import { hasMetaHousing, hasSpareFeet, type FactoryHardware } from '../turnFeel';
import { F, stations } from './factoryThreeCore';
import type { MovePart } from './hardwareMold';
import { boss, printDial, radial, relief } from './gan16';
import { block, circle, cornerAxis as C, crossBlade as B, edgeAxis as E, loft, type padPlane, sheet } from './smartCore';
import { type Mold, turn, X, Y, Z } from './speedMold';

const rightAngle = Math.PI / 2;
const corner = 3.64;
const arc = 5;
const pitch = 2 * corner + rightAngle * arc;
const diagonal = pitch / 2;

type Profile = [number, number][];

/** Distance along the skirt from the middle of a flat side. The cap,
 * barbs and their receiving slots share this outline and the same datum. */
function track(s: number) {
  const quadrant = Math.floor(s / pitch);
  const u = s - pitch * quadrant;
  const a = quadrant * rightAngle;
  const b = a + Math.max(0, Math.min(rightAngle, (u - corner) / arc));
  const outward = radial(b, 1), across = radial(b + rightAngle, 1);
  const point = radial(a + rightAngle / 2, corner * Math.SQRT2)
    .addScaledVector(across, Math.min(0, u - corner) + Math.max(0, u - pitch + corner));
  return { outward, across, point };
}

/** Sweep a convex section along part of the rounded square. Each profile
 * is a clockwise run of [height, radius from the local fillet centre]. */
function sweep(m: Mold, id: number, start: number, end: number, section: Profile, close = true) {
  const steps = Math.ceil((end - start) / .54);
  const bands = Array.from({ length: steps + 1 }, (_, k) => track(start + (end - start) * k / steps));
  for (let i = 0; i < section.length; i++) {
    const [z,r] = section[i], [h,q] = section[(i + 1) % section.length];
    const line = (height: number, radius: number) => bands.map(({ outward, point }) =>
      m.vertex(point.clone().addScaledVector(outward, radius).setZ(height),
        outward.clone().multiplyScalar(h - z).setZ(r - q).normalize(), id, .72));
    const lower = line(z,r), upper = line(h,q);
    for (let k = 0; k < steps; k++) {
      m.triangle(lower[k], upper[k], upper[k+1]);
      m.triangle(lower[k], upper[k+1], lower[k+1]);
    }
  }
  if (!close) return;
  for (const k of [0,steps]) {
    const { outward, across, point } = bands[k];
    const n = across.clone().multiplyScalar(k ? 1 : -1);
    const row = section.map(([h,r]) => m.vertex(point.clone().addScaledVector(outward,r).setZ(h), n, id, .68));
    for (let i = 2; i < row.length; i++) m.triangle(row[0], row[i-1], row[i]);
  }
}

/** The inverted green lids on META3 plate 05 and MGC3 Beta plate 09
 * show a split lower skirt. The longer diagonal tongue hooks into the
 * side wall. Keep its root outside the two apertures in the top plate. */
export function yjCapSkirt(m: Mold, surface: number, base: number) {
  const bottom = base - 3.65, root = base - .99;
  sweep(m, surface, 0, 4*pitch,
    [[root,4.84],[root,5.13],[base,5.15],[base,4.84]], false);
  const leaf: Profile = [[bottom,4.91],[bottom,5.05],[bottom+.11,5.14],
    [root,5.13],[root,4.84],[bottom+.09,4.84]];
  for (let i = 0; i < 4; i++) {
    const s = i*pitch, d = s + diagonal;
    // A central short split and two deeper splits isolate the corner clip.
    sweep(m, surface, s+.31, s+4.09, leaf);
    sweep(m, surface, s+4.97, s+pitch-4.97, leaf);
    sweep(m, surface, s+pitch-4.09, s+pitch-.31, leaf);
    sweep(m, surface, s-.31, s+.31,
      [[root-.78,4.84],[root-.78,5.13],[root,5.13],[root,4.84]]);
    sweep(m, surface, d-1.38, d+1.38, [[bottom+.37,5.09],[bottom+.88,5.49],
      [bottom+1.16,5.49],[bottom+1.24,5.39],[bottom+1.24,5.09]]);
  }
}

/** Internal bosses visible through the transparent 20th anniversary plates.
 * The corner has a single diagonal oval. The edge carries a pair of smaller
 * sockets close to its two magnet pockets. Depths estimated from side photos. */
export function betaRibs(m: Mold, corner: boolean) {
  const axes = corner ? [X, Y, Z] : [X, Z];
  for (const normal of axes) {
    const u = normal === X ? Z : X, v = normal === Y ? Z : Y;
    const along = corner ? u.clone().add(v).normalize() : u;
    const side = normal.clone().cross(along);
    const point = (x: number, y: number, depth: number) =>
      normal.clone().multiplyScalar(depth).addScaledVector(u,x).addScaledVector(v,y);
    const bar = (x: number,y: number,d: Vector3,w: number,h: number) => {
      block(m,F.rib,point(x,y,25.68),normal,d,w,h,1.94,.86);
      block(m,F.rib,point(x,y,24.7),normal,d,w+.08,h+.27,.26,.95);
    };
    for (const y of corner ? [19.94] : [-4.63,4.63]) {
      const x = corner ? 19.94 : 15.76;
      const rx = corner ? 2.94 : 1.67, ry = corner ? 1.48 : 1.09;
      const profile = [[26.67,0],[22.83,0],[22.71,.1],[22.68,.25],
        [22.73,.39],[22.87,.47],[26.55,.47],[26.67,.36],[26.67,0]];
      loft(m,F.rib,profile.map(([depth,delta]) =>
        Array.from({length: 28}, (_,i) => {
          const a = i * full / 28;
          return point(x,y,depth).addScaledVector(along,(rx-delta)*Math.cos(a))
            .addScaledVector(side,(ry-delta)*Math.sin(a));
        })),.97);
      if (corner) {
        block(m,F.rib,point(16.20,16.20,24.68),normal,along,6.8,.31,3.48,.9);
        bar(13.05,13.05,side,3.07,.42);
        for (const offset of [-1.86,1.86]) {
          // Two sloping webs run past the boss and into the folded edge.
          const p = point(21.08,21.08,25.19).addScaledVector(side,offset);
          block(m,F.rib,p,normal,along,12.17,.24,2.85,.91);
        }
        bar(25.26,21.9,v,2.69,.39);
        bar(21.9,25.26,u,2.69,.39);
        bar(18.55,10.82,u,2.71,.43);
        bar(10.82,18.55,v,2.71,.43);
      } else {
        block(m,F.rib,point(13.18,y,25.21),normal,along,2.08,.34,2.81,.91);
        bar(25.55,y,v,2.2,.44);
        bar(20.8,Math.sign(y)*7.83,u,2.29,.34);
      }
    }
    if (!corner) bar(10.93,0,v,2.02,.4);
  }
}

export const hasWing = (hw: FactoryHardware) => hasMetaHousing(hw) && hw.edition !== 'core';
export const yjHousing = (hw: FactoryHardware) => hasMetaHousing(hw) || hw.id === '333-mgc3-beta';

/** Hollow barrel and the corner windows directly opposite the four barbs.
 * These single slots are independent of the paired holes in the lid. */
function receivingWall(m: Mold, id: number) {
  const inner = 5.21, outer = 5.51;
  const low = 23.37, high = 24.49;
  sweep(m, id, 0, 4*pitch, [[19.86,inner],[19.86,outer],[low,outer],[low,inner]], false);
  sweep(m, id, 0, 4*pitch, [[high,inner],[high,outer],[26.46,outer],
    [26.56,outer-.09],[26.56,inner+.09],[26.46,inner]], false);
  for (let i = 0; i < 4; i++) {
    const mid = i * pitch, half = diagonal - 1.62;
    sweep(m, id, mid-half, mid+half, [[low,inner],[low,outer],[high,outer],[high,inner]]);
    // Three ribs on each side of the cup can be seen under the clear
    // dial of the spring and MagLev versions (beta-*-scs-02).
    for (const sign of [-1,0,1]) {
      const n = radial(i*rightAngle + sign*.447, 1);
      const span = sign ? 3.88 : 3.18;
      block(m, id, n.clone().multiplyScalar(5.65+span/2).setZ(21.3),
        n, Z, 3.62, sign ? .28 : .39, span);
    }
  }
}

/** A shallow four-sided saddle follows the edge cut-out. On the two wing
 * versions each blue saddle carries one nickel disk per flat. Their four
 * mates are on the inner edge faces (META3 plates 06, 10, 14 and 16). */
export function yjSeat(m: Mold, hw: FactoryHardware) {
  const wing = hasWing(hw);
  const id = wing ? F.lens : F.shell;
  receivingWall(m,id);
  turn(m, Z, F.shell, [[9.96,1.37],[9.96,1.78],[13.58,1.93],[14.24,4.49],
    [14.45,5.15],[14.93,5.15],[15.07,4.48],[15.79,4.51],[16.18,5.42],
    [17.45,6.05],[17.49,1.37],[9.96,1.37]], 32);
  const skirt: Profile = [[16.48,5.17],[16.76,6.62],[17.65,8.08],
    [17.91,9.19],[18.41,10.67],[18.66,10.98],[19.98,11.05],[20.13,11.01],
    [20.13,10.73],[19.17,10.65],[19.41,9.49],[19.54,7.94],
    [19.32,6.19],[19.32,1.44],[16.48,1.44],[16.48,5.17]];
  const shell = skirt.map(([h,r]) => Array.from({length: 64}, (_, j) => {
    const a = -j * Math.PI / 32;
    const f = Math.max(0, (r-6.62)/4.43);
    const relief = f * (.5 - .5 * Math.cos(4*a));
    return radial(a, r+.26*relief, h - .89*relief);
  }));
  loft(m, id, shell, .74);
  for (let i = 0; i < 4; i++) {
    const a = i*rightAngle;
    const n = radial(a,1);
    // Cross ribs between the hanging skirt and the shallow bearing cup.
    for (const side of [-1,1]) {
      block(m,id,radial(a+.167*side,9.77,19.91),Z,n,1.94,.32,.83);
      block(m,id,radial(a+.626*side,9.62,19.54),Z,n,2.38,.34,1.05);
    }
    if (wing) wingMagnet(m, n, radial(a,11.23,19.37));
  }
  turn(m, Z, id, [[19.28,5.73],[23.47,5.73],[23.66,5.57],
    [23.66,5.24],[19.57,5.24],[19.57,1.42],[19.28,1.42]], 40);
}

function wingMagnet(m: Mold, n: Vector3, origin: Vector3) {
  turn(m, n, F.lens, [[-1.58,.96],[-1.58,1.34],[-.11,1.34],[-.04,1.28],
    [-.04,1.05],[-.13,.99],[-1.58,.96]], 24, origin);
  turn(m, n, F.pin, [[-1.31,0],[-1.31,.94],[-.06,.94],[0,.86],[0,0]], 24, origin);
}

function yjEdgeMagnets(m: Mold) {
  wingMagnet(m, X.clone().negate(), new Vector3(11.44,0,19.37));
  wingMagnet(m, Z.clone().negate(), new Vector3(19.37,0,11.44));
}

/** A clear open-ended cup contains the spring or pair of magnetic rings.
 * The screw has no numbered travel wheel on these versions. Two sets
 * of nine sloping teeth on the rim seat against the fixed fingers in the centre. */
export function yjRatchet(m: Mold) {
  turn(m, Z, F.tension, [[19.37,1.32],[19.37,4.92],[19.51,5.09],[23.72,5.09],
    [23.89,6.04],[24.92,6.04],[25.01,5.94],[25.01,4.21],
    [24.91,4.1],[23.79,4.1],[23.58,4.93],[19.84,4.93],[19.84,1.32],[19.37,1.32]], 54);
  for (let i = 0; i < 18; i++) {
    const f = Math.PI / 9;
    const a = rightAngle/2 + i*f;
    const rim: Vector3[] = [];
    for (const s of [-1,1]) for (let j = -3; j <= 3; j++) {
      rim.push(radial(a-.043*s*j, s === 1 ? 5.94 : 6.38));
    }
    boss(m, F.tension, rim, [[24.08,0,0],[24.91,0,0],[25.01,-.078,1.57]]);
    // The lower surface of each tooth is a real ramp, visible from below.
    const outline = [[23.92,5.85],[23.92,6.29],[24.3,6.29],[24.3,5.85]];
    let prev: number[] = [];
    for (let j = 0; j <= 6; j++) {
      const b = a - (.40 - j*.13)*f;
      const row = outline.map(([z,r],k) =>
        m.vertex(radial(b,r,z - (k < 2 ? j*.063 : 0)),radial(b,k === 1 || k === 2 ? 1 : -1,
          k < 2 ? -1 : 1).normalize(),F.tension,.68));
      if (prev.length) m.link(prev,row);
      if (!j || j === 6) {
        m.triangle(row[0],row[1],row[2]);
        m.triangle(row[2],row[3],row[0]);
      }
      prev=row;
    }
    printDial(m, F.tensionInk, String(1+i%9), a, 5.14, 25.035, 1.13);
  }
  turn(m, Z, F.travel, [[23.52,1.13],[23.52,3.28],[24.59,3.28],
    [24.59,3.77],[24.74,3.77],[24.81,3.66],[24.81,1.13],[23.52,1.13]],40);
}

/** The broad Phillips head in the META3 and MGC3 Beta teardown photos
 * seats on a central washer. Cut the socket below the rolled edge. */
export function yjScrewHead(m: Mold, top: number) {
  turn(m, Z, F.driver, [[top-.97,1.03],[top-.97,2.96],[top-.84,3.15],
    [top-.31,3.15],[top-.14,3.04],[top-.04,2.87],[top,2.67]], 40);
  const outline = [[.35,1.38],[.35,.52],[.52,.35],[1.38,.35],
    [1.38,-.35],[.52,-.35],[.35,-.52],[.35,-1.38],
    [-.35,-1.38],[-.35,-.52],[-.52,-.35],[-1.38,-.35],
    [-1.38,.35],[-.52,.35],[-.35,.52],[-.35,1.38]].map(([x,y])=>new Vector2(x*.83,y*.83));
  const face = (z: number) => (p: Vector2) => new Vector3(p.x,p.y,z);
  sheet(m,F.driver,circle(new Vector2(),2.67,40),[outline],face(top),Z,.77);
  const bore = outline.map(p=>p.clone().multiplyScalar(.69));
  m.link(outline.map(p=>m.vertex(face(top)(p),new Vector3(-p.x,-p.y,.42).normalize(),F.driver,.57)),
    bore.map(p=>m.vertex(face(top-.62)(p),new Vector3(-p.x,-p.y,.49).normalize(),F.driver,.38)));
  sheet(m,F.key,bore,[],face(top-.62),Z,.41);
}

const full = Math.PI * 2;
const U = X.clone().projectOnPlane(C).normalize(), V = C.clone().cross(U);
const spoke = (a: number) => U.clone().multiplyScalar(Math.cos(a)).addScaledVector(V, Math.sin(a));
const footprint = (a: number) => .128*Math.cos(3*a) + .039*Math.cos(6*a);
const aero = (hw: FactoryHardware) => hw.id === '333-mgc3-beta' && hw.edition === 'aero';

function innerPole(m: Mold, normal: Vector3, origin: Vector3) {
  turn(m, normal, F.shoe, [[-.91,.74],[-.91,1.1],[-.08,1.1],[0,1.01],[0,.74]],20,origin);
  turn(m, normal, F.pin, [[-.89,.72],[-.08,.72],[-.027,.66],[-.027,0]],20,origin);
}

/** On both moulds the broad triangular foot belongs to the corner. The
 * coloured cartridge belongs to the edge (MGC3 Beta CN plates 10–11).
 * Twelve radial webs separate the recessed pockets around the hub. */
export function yjCorner(m: Mold, hw: FactoryHardware) {
  const core = stations(hw) > 0;
  collar(m);
  const profile = [[1.31,12.08,0],[1.56,12.04,0],[1.79,12.19,0],[1.87,12.49,0],
    [3.77,12.49,1],[3.84,12.19,1],[4.13,12.19,1],[4.24,13.58,1],
    [5.54,13.58,1],[5.63,12.32,1],[5.78,12.16,1],[6.02,12.16,1],
    [6.24,12.42,1],[6.18,13.13,1],[5.82,13.99,1],[4.71,15.68,.78],
    [4.15,16.62,.69],[3.46,18.61,.52],[3.04,19.86,.31],[2.99,22.24,.16],
    [3.23,22.54,.12],[3.24,23.11,0],[1.31,23.11,0],[1.31,12.08,0]];
  loft(m, F.shoe, profile.map(([r,z,t]) => Array.from({ length: 60 }, (_,i) => {
    const a = i*full/60;
    return spoke(a).multiplyScalar(r*(1+t*footprint(a))).addScaledVector(C,z);
  })),.74);
  for (let i = 0; i < 12; i++) {
    const a = i*full/12, d = spoke(a), f = 1 + footprint(a);
    block(m, F.shoe, d.clone().multiplyScalar(4.91*f).addScaledVector(C,12.94),
      C,d,1.66*f,.34,1.33);
    if (aero(hw) && !(i%4)) {
      const n = C.clone().negate().addScaledVector(d,-.21).normalize();
      innerPole(m, n, d.multiplyScalar(4.86*f).addScaledVector(C,13.61));
    }
  }
  if (core) {
    turn(m, C, F.rod, [[10.69,0],[10.69,1.09],[10.82,1.29],
      [13.53,1.29],[13.53,0]], 28);
  } else {
    turn(m, C, F.shoe, [[12.83,0],[12.83,.88],[12.15,.91],[12.04,1.06],
      [12.04,1.26],[12.21,1.39],[13.14,1.4]], 28);
  }
}

function edgeInsert(m: Mold, magnetic: boolean) {
  const id = magnetic ? F.drum : F.traveller;
  const p = [[1.24,10.36],[1.41,10.33],[1.62,10.48],[2.05,10.55],
    [2.29,10.86],[2.29,11.48],[2.23,11.65],[2.18,12.01],[2.34,12.15],
    [2.34,12.45],[2.17,12.56],[1.43,12.56],[1.31,12.39],[1.24,10.36]];
  const softSquare = (v: number) => Math.sign(v) * Math.pow(Math.abs(v),.64);
  loft(m, id, p.map(([radius,h]) => Array.from({ length: 40 },(_,i)=>{
    const a = i*full/40, t = Math.max(0,radius-1.28);
    const x = Math.cos(a), y = Math.sin(a);
    return E.clone().multiplyScalar(h).addScaledVector(B,radius*x+t*(softSquare(x)-x))
      .addScaledVector(Y,radius*y+t*(softSquare(y)-y+.79*y));
  })),.82);
  for (const sign of [-1,1]) {
    for (const side of [-1,1]) {
      const foot = E.clone().multiplyScalar(13.61).addScaledVector(B,sign*1.21).addScaledVector(Y,side*1.74);
      block(m,id,foot,E,B,.85,.73,2.31);
      block(m,id,foot.addScaledVector(E,.98).addScaledVector(B,.17*sign),E,B,1.05,.73,.4);
    }
    block(m,id,E.clone().multiplyScalar(11.9).addScaledVector(B,sign*2.23),E,B,.54,2.46,.47);
  }
  if (magnetic) {
    turn(m,E,F.slug,[[10.34,0],[10.34,1.12],[10.47,1.23],[12.57,1.23],[12.57,0]],28);
  } else {
    turn(m,E,id,[[10.57,0],[10.57,1.01],[10.49,1.08],[10.36,1.23],
      [10.36,1.28],[12.57,1.28],[12.57,0]],28);
  }
}

export function yjEdge(m: Mold, hw: FactoryHardware) {
  const wing = hasWing(hw);
  if (wing) yjEdgeMagnets(m);
  // An arched double lip surrounds the removable insert. The waist clears
  // the wider triangular corner foot on each side of the running track.
  const profile = [[.47,2.1,2.17],[.26,2.69,2.21],[.21,3.47,2.24],
    [.29,4.49,2.27],[.63,5.39,6.42],[1.06,5.53,6.54],[1.74,5.53,6.54],
    [1.88,5.34,6.43],[2.02,4.73,6.03],[2.26,4.68,5.87],[2.64,4.73,5.93],
    [2.97,5.36,6.49],[3.42,5.49,6.51],[3.56,5.42,6.42],[3.86,4.42,5.59],
    [4.13,4.16,5.06],[6.34,4.24,4.93],[7.34,4.76,5.38],[9.08,6.24,6.68],
    [9.58,6.19,6.55],[9.61,1.35,1.35],[2.67,1.35,1.35],[2.57,2.06,2.67],[.47,2.1,2.17]];
  const edgePoint = (x: number,y: number,z: number) => E.clone().multiplyScalar(z)
    .addScaledVector(B,x).addScaledVector(Y,y);
  const round = (v: number) => Math.sign(v) * Math.pow(Math.abs(v),.71);
  loft(m,F.shoe,profile.map(([h,w,r]) => Array.from({ length: 52 }, (_,i)=>{
    const a = i*full/52;
    const x = w * round(Math.cos(a));
    // The corner shoe sweeps past the narrow end of both lips. Flare
    // outwards with the radius of that path, leaving the clips recessed.
    const rise = Math.max(0,h-.5);
    const waist = 2.27 + .37*rise + .33*rise*rise + .072*x*x;
    const y = Math.min(r,waist) * round(Math.sin(a));
    return edgePoint(x,y,12.79 + h + .064*x*x);
  })),.76);
  const magnetic = hw.mechanism.includes('repelling');
  edgeInsert(m,magnetic);
  if (hasSpareFeet(hw)) edgeInsert(m,false);
  if (aero(hw)) for (const side of [-1,1]) {
    innerPole(m, Y.clone().multiplyScalar(side).addScaledVector(E,-.31).normalize(),
      edgePoint(0,side*3.06,14.84));
  }
}

/** One complete insert unclips before the second seats. The unused
 * cartridge stays out of sight behind the opaque contact shell. */
export function yjSwap(move: MovePart, setting: number, spread: number) {
  const phase = (setting - 1)*Math.PI;
  const out = -(1.26 + 2.92*spread)*Math.sin(phase)**2;
  const spare = Math.cos(phase) < 0;
  move(F.drum, spare ? 8.06 : out, 0, E);
  move(F.slug, spare ? 8.06 : out, 0, E);
  move(F.traveller, spare ? out : 8.06, 0, E);
}


/** The Aero plate has two blue scales and no exposed screw. Compare
 * beta-aero-real-02 with the separate pieces in beta-jp-14. The keyed
 * spindle, two-lobed collar and dial are concentric but move separately. */
export function yjAero(m: Mold) {
  const scallops = (r: number, depth: number) => Array.from({length:96}, (_,i)=>{
    const a = i*full/96;
    return radial(a,r+depth*Math.cos(12*a));
  });
  const rim = scallops(7.07,.36), bore = scallops(5.89,0);
  const top = relief(m,F.tension,rim,[[23.23,-.15,-1.57],[23.34,0,0],
    [24.46,0,0],[24.58,-.09,1.04],[24.61,-.17,1.57]]);
  m.link(top,relief(m,F.tension,bore,[[23.26,.11,-1.57],[23.34,0,Math.PI],
    [24.49,0,Math.PI],[24.61,.08,1.57]]));
  m.link(relief(m,F.tension,rim,[[23.23,-.15,-1.57]]),relief(m,F.tension,bore,[[23.26,.11,-1.57]]));
  turn(m,Z,F.tension,[[19.34,1.57],[19.34,4.9],[19.51,5.05],[23.08,5.05],
    [23.24,6.24],[23.62,6.24],[23.62,4.81],[19.84,4.81],[19.84,1.57],[19.34,1.57]],48);
  for (let i = 0; i < 12; i++) {
    const a=i*full/12;
    printDial(m,F.tensionInk,String(1+i%6),a,6.59,24.633,.94);
    block(m,F.tension,radial(a,6.33,23.31),Z,radial(a,1),1.13,.8,.44+.035*(i%6));
  }

  turn(m,Z,F.travel,[[23.57,2.4],[23.57,5.32],[23.67,5.49],[24.7,5.49],
    [24.88,5.32],[24.88,4.92],[24.77,4.7],[25.13,4.7],[25.22,4.61],[25.25,4.48],
    [25.25,2.56],[25.16,2.42],[23.57,2.4]],60);
  for (let i = 0; i < 10; i++) {
    const a = rightAngle/2 + i*full/10;
    printDial(m,F.travelInk,String(1+i%5),a,3.53,25.271,1.18);
    // The ramps bear on the fixed cross pin.
    block(m,F.travel,radial(a,3.3,23.69),Z,radial(a,1),1.46,1.27,.24 + .08*(i%5));
  }
  for (const a of [0,Math.PI]) {
    const arc:Vector3[]=[];
    for (const d of [-1,1]) for (let i=0;i<6;i++) arc.push(radial(a+d*(.29-.116*i),5.33+d*.48));
    boss(m,F.travel,arc,[[23.96,0,0],[24.82,0,.21],[24.91,-.12,1.57]]);
  }
  turn(m,Z,F.driver,[[23.42,0],[23.42,1.39],[24.66,1.39],[24.81,1.23],[24.81,0]],32);
  for (let i = 0; i < 4; i++) {
    const a=rightAngle*(i+.5);
    block(m,F.driver,radial(a,1.68,24.19),Z,radial(a,1),1.44,1.25,.99);
  }
}

/** The tabs are continuations of the two adjacent face plates, not more
 * magnets. Use the actual colour channels of the piece so a turned or
 * recoloured puzzle still exposes the matching plastic in both windows. */
export function yjTabs(m: Mold, plane: ReturnType<typeof padPlane>, w: number, lo: number,
                       hi: number, holes: Vector2[][]) {
  const { normal, point, u, v } = plane;
  const a = hi - .52, b = lo + Math.min(3.69,(hi-lo)*.195);
  for (const flip of [false,true]) {
    const center = flip ? new Vector2(b,a) : new Vector2(a,b);
    const along = flip ? v : u, width = .76, span = 2.24;
    const shape = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y]) => {
      const p = new Vector2(x * width/2, y * span/2);
      return (flip ? new Vector2(p.y,p.x) : p).add(center);
    });
    holes.push(shape);
    const edge = (h: number) => shape.map(p => {
      const q = point(p).addScaledVector(normal,h);
      return m.vertex(q, point(center).sub(q).normalize(), F.shell, .54);
    });
    m.link(edge(0),edge(-.68));
    block(m, F.well, point(center).addScaledVector(normal,-.68), normal, along, width, span, .12);
    block(m, (w+(flip ? 2 : 1))%3, point(center).addScaledVector(normal,-.36),
      normal,along,width-.087,span-.23,.53);
  }
}

function collar(m: Mold) {
  const face = (h: number) => (p: Vector2) =>
    C.clone().multiplyScalar(h).addScaledVector(U,p.x).addScaledVector(V,p.y);
  const rim = Array.from({length:60},(_,i)=>{
    const a = i*full/60;
    return new Vector2(Math.cos(a),Math.sin(a)).multiplyScalar(6.69*(1+.46*footprint(a)));
  });
  const bores = Array.from({length:6},(_,i)=>{
    const a = i*full/6;
    return new Vector2(4.9*Math.cos(a),4.9*Math.sin(a));
  });
  const facing = C.clone().negate();
  sheet(m,F.shoe,rim,[circle(new Vector2(),2.73),...bores.map(p=>circle(p,.61,16))],
    face(22.62),facing,.71);
  loft(m,F.shoe,[[22.62,1],[22.89,1.04],[23.49,1.05],[24.04,1.09]].map(([z,r]) =>
    rim.map(p=>face(z)(p.clone().multiplyScalar(r)))));
  for (const p of bores) {
    turn(m,C,F.shoe,[[22.62,.61],[22.71,.53],[23.68,.53],[23.74,.47],[23.74,0]],16,face(0)(p),.38);
  }
}
