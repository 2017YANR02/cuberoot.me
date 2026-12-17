import { Vector2 } from 'three';
import { AO, moyuCenter } from './aolong';
import { printDial } from './gan16';
import type { HardwareMold } from './hardwareMold';
import { camLevel } from './maglevMechanism';
import { Mold, turn, X, Y, Z } from './speedMold';
import { block, boardPalette, circle, coil, moyuContactSeats, cornerAxis as C, crossBlade as B, EC, edgeAxis as E,
  loft, padPlane, sheet, smartCore } from './smartCore';

// Super AoLong AI, 19th anniversary. The AI has the dual magnetic
// adjustment. The triple version and its repelling edge pins are different.
// Scale, groove counts and silhouettes: plates 04, 07, 08, 11 and 12.
const S = {
  skin: 140, rail: 141, dial: 142, script: 143, stem: 144,
  carriage: 145, bearing: 146, spring: 147, window: 148, socket: 149, contact: 150, bridge: 151,
} as const;
const U = X.clone().projectOnPlane(C).normalize(), V = C.clone().cross(U);
const around = (a: number) => U.clone().multiplyScalar(Math.cos(a)).addScaledVector(V,Math.sin(a));
const onCorner = (a: number, r: number, h: number) => around(a).multiplyScalar(r).addScaledVector(C,h);

function pad(m: Mold, w: number, plane: number, lo: number, hi: number, edge: boolean) {
  const { outline, point, normal } = padPlane(w,plane,lo,hi,edge);
  const seat = new Vector2(23.25,23.25), o = point(seat);
  sheet(m,S.skin,outline,[circle(seat,2.41,32)],point,normal);
  // Recessed silver insert. In the corner it rides in the translating
  // bracket behind a fixed clear window. The edge magnet stays put.
  const mount = edge ? EC.nickel : S.carriage;
  turn(m,normal,mount,[[-1.62,0],[-1.62,1.47],[-1.55,1.61],[-.28,1.61],
    [-.18,1.51],[-.18,0]],32,o,.76);
  turn(m,normal,S.window,[[0,2.41],[-.05,2.34],[-1.99,2.34],[-2.08,2.23],
    [-2.08,2.09],[-.24,2.09],[-.09,1.99],[-.08,1.74],[-.12,1.65],[-.12,0]],32,o);
  if (!edge) {
    const start = o.clone().addScaledVector(normal,-1.72);
    const end = C.clone().multiplyScalar(29.14);
    const d = end.clone().sub(start).normalize();
    block(m,S.stem,start.clone().lerp(end,.5),d,d.clone().cross(C).normalize(),2.44,1.42,start.distanceTo(end)+.38);
    turn(m,normal,S.stem,[[-2.26,0],[-2.26,1.78],[-2.16,1.92],[-.4,1.92],[-.29,1.8],[-.29,1.62],[-1.62,1.62]],24,o);
  }
}

function selector(m: Mold) {
  // CN117065315B, figs 2–4: a single carrier drives the three side
  // sockets and the long pushrod. Only the serrated nut rotates.
  turn(m,C,S.stem,[[12.68,.8],[12.68,1.06],[27.82,1.06],[28.07,2.42],
    [28.63,2.94],[29.92,2.94],[30.21,2.58],[30.21,0]],32);
  turn(m,C,S.dial,[[24.49,2.2],[24.49,2.7],[24.85,3.61],[25.28,4.29],[25.47,5.73],
    [25.59,6.23],[25.77,6.46],[27.37,6.46],[27.52,6.2],[27.52,2.21],[24.49,2.2]],64);
  // Wrap the markings round the knurled front bevel. The digits use the
  // same strokes as the centre dials, with the print plane facing the core.
  const stamp = new Mold();
  for (let j=0; j<24; j++) {
    const a = j*Math.PI/12;
    printDial(stamp,S.script,String(1+j%8),a,5.01,25.244,.82);
    const d = around(a);
    block(m,S.dial,onCorner(a,6.46,26.52),d,C,1.31,.75,.59);
    block(m,S.dial,onCorner(a+.13,6.48,26.53),d,C,.98,.25,.21);
    // Indexed ledge and the return between each group of eight stops.
    const h = .3 + (j%8)*.11;
    block(m,S.dial,onCorner(a,3.49,27.5+h/2),C,d,1.74,.93,h);
  }
  const glyph = stamp.build();
  const coords = glyph.getAttribute('position'), tri = glyph.getIndex()!;
  const ids = Array.from({length:coords.count}, (_,i) => m.vertex(
    onCorner(Math.atan2(coords.getX(i),coords.getY(i)), Math.hypot(coords.getX(i),coords.getY(i)),coords.getZ(i)),
    C.clone().negate(), S.script,1));
  for (let i=0; i<tri.count; i+=3) m.triangle(ids[tri.getX(i)],ids[tri.getX(i+1)],ids[tri.getX(i+2)]);
  glyph.dispose();
  turn(m,C,S.window,[[24.18,1.94],[24.27,3.92],[24.41,4.12],[24.66,4.11],[24.71,3.93],[24.71,2.12]],48);
  for (const a of [0,2*Math.PI/3,4*Math.PI/3]) {
    const p = onCorner(a,3.23,24.22);
    turn(m,C,EC.nickel,[[-.13,0],[-.13,.43],[-.05,.53],[.2,.53]],16,p);
    block(m,EC.chip,p.clone().addScaledVector(C,-.15),C,around(a),.69,.12,.043);
  }
}

function corner(m: Mold) {
  selector(m);
  turn(m,C,S.carriage,[[11.71,0],[11.71,1.16],[11.78,1.28],[12.84,1.28],[12.94,1.19],[12.94,0]],32);
  turn(m,C,S.rail,[[11.94,1.39],[11.77,1.43],[11.71,1.65],[11.8,1.84],
    [12.71,1.84],[13.19,2.02],[13.33,2.14],[14.48,2.06],[15.15,1.87],[23.34,1.87],
    [23.7,2.02],[24.34,2.61],[24.52,2.53],[24.52,1.19],[13.87,1.19],[13.67,1.39],[11.94,1.39]],48);
  // A single transparent triangular skirt with a dished underside and
  // exactly three channels on the back. The channels die out at the tips.
  const bands = [[2,0],[3,0],[4,0],[5,0],[5.57,0],[5.96,.04],[6.12,.22],[6.12,.77],[5.97,.97],[5.71,1],
    [5.31,1],[5.06,.77],[4.81,1],[4.4,1],[4.15,.77],[3.9,1],[3.49,1],[3.24,.77],[2.99,1],[2.47,1],[1.91,1]];
  loft(m,S.rail,bands.map(([base,side]) => Array.from({length:72},(_,j) => {
    const a = j*Math.PI/36, lobe = Math.cos(3*a);
    const r = base + Math.min(1,Math.max(0,(base-2.6)/2.9))*(.61*lobe+.085*Math.cos(6*a));
    const t = side===.77 && base<5.6 ? side+.22*Math.max(0,lobe) : side;
    return onCorner(a,r,13.5+1.3*t-(.055+.008*t)*r*r);
  })),.8);
}

function edge(m: Mold) {
  // The smart core has no opposing edge station. A fixed insert per edge
  // is inferred from the 88 total and the earlier 88-magnet AI assembly.
  // The end of the lip wraps over the two corner shoulders.
  const profile = [[14.39,.94,.91],[14.51,2.09,2.65],[14.79,3.2,3.82],[15.04,4.23,5.8],
    [15.2,4.94,7.03],[15.38,5.18,7.29],[15.64,5.31,7.41],[16.04,5.35,7.49],
    [16.27,5.23,7.35],[16.47,4.93,6.45],[16.95,4.46,5.46],[17.45,4.29,5.14],
    [20.71,4.31,5.14],[21.41,4.72,5.56],[22.11,5.61,6.13],[22.55,6.43,6.52]];
  const at = (x: number,y: number,h: number) =>
    E.clone().multiplyScalar(h+.211*(Math.hypot(x,.88)-.88)-.017*y*y).addScaledVector(B,x).addScaledVector(Y,y);
  loft(m,S.rail,profile.map(([h,width,length]) => Array.from({length:56},(_,j) => {
    const a = j*Math.PI/28;
    return at(width*Math.cos(a),length*Math.sin(a),h);
  })),.77);
  turn(m,E,S.rail,[[14.39,.96],[14.04,.91],[14.01,.74],[14.16,.67],[14.88,.67],[14.88,0]],28);
  turn(m,E,EC.nickel,[[14.08,0],[14.08,.55],[14.14,.61],[14.85,.61]],24);
  for (const sign of [-1,1]) {
    const n = B.clone().multiplyScalar(sign*.9).sub(E).normalize();
    turn(m,n,S.rail,[[-.97,.96],[-.22,.96],[0,.86],[0,.61],[-.12,.52],[-.98,.52]],
      24,at(sign*4.29,0,14.52));
    // Three rows of lubricant wells, descending in size towards the lip.
    for (const [row,count] of [[0,4],[1,3],[2,3]]) for (let i=0;i<count;i++) {
      const x = (i-(count-1)/2)*1.72;
      const y = sign*5.14*Math.sqrt(1-(x/4.3)**2);
      const dir = B.clone().multiplyScalar(x/4.3**2).addScaledVector(Y,y/5.14**2).normalize();
      const r = .65-.085*row, p = at(x,y,20.51-row*1.38);
      turn(m,dir,S.window,[[-.71,r],[-.04,r],[.04,r-.065],[.04,r-.18],[-.59,r-.23],[-.59,0]],16,p);
    }
  }
}

function suspension(m: Mold) {
  coil(m,S.spring,21.556,23.694,3.07,.154,4.25);
  turn(m,Z,S.bearing,[[21.28,1.91],[21.28,4.01],[21.34,4.11],[21.4,4.04],[21.4,1.91]],44);
  turn(m,Z,EC.nickel,[[23.85,1.91],[23.85,4.01],[23.91,4.11],[23.97,4.04],[23.97,1.91]],44);
}

export function superAolong(spring: boolean): HardwareMold {
  return {
    palette: {
      ...boardPalette, [S.skin]: [0xe2e9fa,'clear'], [S.rail]: [0xf2f2fa,'clear'],
      [S.dial]: [0xadbff4,'plastic'], [S.script]: [0x36477b,'ink'], [S.stem]: [0xb2c6f2,'clear'],
      [S.carriage]: [0xcfc6bf,'metal'], [S.bearing]: [0xb9bac4,'metal'], [S.spring]: [0xacacb2,'metal'],
      [S.window]: [0xdddff7,'clear'], [S.socket]: [0x252529,'rubber'], [S.contact]: [0xad8549,'metal'],
      [S.bridge]: [0xdde2f8,'clear'],
    },
    core(m) { smartCore(m,'moyu'); },
    chargingSeat(m) {
      moyuContactSeats(m,S.socket,S.contact);
      turn(m,Z,S.bridge,[[22.88,7.30],[22.88,7.64],[22.98,7.72],[23.26,7.72],
        [23.33,7.64],[23.33,7.30],[23.26,7.24],[22.98,7.24],[22.88,7.30]],64);
    },
    moyu: spring ? { ...AO, lower: S.bearing, upper: EC.nickel, coil: S.spring } : AO,
    center(m, charging) { moyuCenter(m,{charging,shell:S.skin,spring:spring ? suspension : undefined}); },
    bodySurface: S.skin, padSurface: S.skin, edgeRelief: 22.1, cornerRelief: 26.94,
    cornerFoot: corner, edgeFoot: edge, pad,
    pose(kind,{magnet},spread,gap,move) {
      if (kind==='corner') {
        const level = camLevel(magnet,8);
        move(S.dial,0,(magnet-1)*Math.PI/12,C);
        move(S.script,0,(magnet-1)*Math.PI/12,C);
        move(S.carriage,(7-level)*.115,0,C);
        move(S.stem,(7-level)*.115,0,C);
      }
      if (kind==='center') {
        // The socket bridge separates just in front of the dial.
        const bridge = 4.3*Math.max(0,(spread-.22)/.78)+.21*gap;
        move(S.socket,bridge);
        move(S.contact,bridge);
        move(S.bridge,bridge);
      }
    },
  };
}

export { S as superParts };
