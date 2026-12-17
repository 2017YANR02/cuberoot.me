import { Vector2 } from 'three';
import type { FactoryHardware } from '../turnFeel';
import { F, stations } from './factoryThreeCore';
import { circle, cornerAxis as C, crossBlade as B, edgeAxis as E, loft, sheet } from './smartCore';
import { type Mold, turn, X, Y } from './speedMold';

const tau = 2 * Math.PI;
const U = X.clone().projectOnPlane(C).normalize();
const V = C.clone().cross(U);
const wave = (hw: FactoryHardware) => hw.id === '333-waverider-v2';
export const hasCupShoe = (hw: FactoryHardware) => wave(hw) || hw.id === '333-m-pro-v3';

/** HaiTun 36205/36219 and QiYi 37843/37837. The ball faces a hollow
 * triangular cup, with a narrow central post rising out of the recess.
 * At each edge-facing flat the lip recedes from the bridge of the next
 * piece. Heights are scaled from the assembled photos. */
export function cupCorner(m: Mold, hw: FactoryHardware) {
  const haitun = wave(hw);
  const pole = !!stations(hw);
  const front = haitun ? 9.64 : 10.14;
  const shape = haitun ? .123 : .139;
  const bands = [
    // Mean radius, depth along the body diagonal, triangular weight.
    [1.49,13.29,0], [1.93,13.35,0], [2.61,13.29,.2], [3.66,13.02,.62],
    [4.18,12.67,.88], [4.38,12.31,1], [4.57,11.04,1],
    [4.68,10.82,1], [4.86,10.73,1], [5.31,10.73,1], [5.43,10.82,1],
    [5.52,11.02,1], [5.51,11.52,1], [5.48,12.11,1], [5.38,12.57,1],
    [5.21,12.84,1], [4.72,13.26,1], [3.56,13.94,.65],
    [2.41,14.28,.23], [1.67,14.39,0],
  ];
  loft(m, F.shoe, bands.map(([r, height, f]) => Array.from({length:60}, (_, j) => {
    const a = tau*j/60, q = Math.cos(3*a);
    const scale = 1 + f * (shape*q + .019*Math.cos(6*a));
    const w = r * scale;
    return U.clone().multiplyScalar(w*Math.cos(a)).addScaledVector(V,w*Math.sin(a))
      .addScaledVector(C, height - .38*f*q);
  })), .68);
  const inner = pole ? 1.065 : .69;
  turn(m, C, F.shoe, [[13.39,inner], [front+.125,inner], [front+.06,inner+.073],
    [front+.06,1.39], [front+.14,1.53], [front+.32,1.56], [12.95,1.62],
    [13.15,1.67], [13.31,1.86], [13.4,1.9]], 36);
  if (pole) {
    turn(m, C, F.rod, [[front,0], [front,.92], [front+.064,1.038],
      [front+1.72,1.038], [front+1.72,0]], 32, undefined, .83);
  } else {
    // The same mould is used without corner magnets in the Flagship.
    turn(m, C, F.shoe, [[12.18,0], [12.18,.73]], 24, undefined, .29);
  }
  turn(m, C, F.shoe, [[14.27,1.74], [14.49,1.52], [15.16,1.47],
    [22.71,1.46], [23.28,1.87], [24.27,2.57], [24.27,0]], 30);
}

const power = (v: number, n: number) => Math.sign(v) * Math.abs(v) ** n;
function oval(x: number, y: number, n = .62) {
  return Array.from({ length: 48 }, (_, i) => {
    const a = tau*i/48;
    return new Vector2(x*power(Math.cos(a), n), y*power(Math.sin(a), n));
  });
}

/** A bridge across the split in the two coloured halves. In plan the
 * WaveRider has one magnet or a blind oval, the M Pro has paired bores. */
export function bridgeEdge(m: Mold, hw: FactoryHardware) {
  const haitun = wave(hw);
  const magnet = haitun && hw.edition !== 'flagship';
  const z = haitun ? 10.42 : 10.89;
  const end = (xy: Vector2, h: number) => E.clone().multiplyScalar(h)
    .addScaledVector(B, xy.x).addScaledVector(Y, xy.y);
  const w = haitun ? 1.63 : 2.08;
  const depth = haitun ? 2.07 : 1.98;
  const tip = oval(w, depth, haitun ? .57 : .81);
  const holes = haitun ? [magnet ? circle(new Vector2(),1.03,32) : oval(.6,1.19,.8)]
    : [-.835,.835].map(x => circle(new Vector2(x,0),.52,24));
  const facing = E.clone().negate();
  sheet(m, F.shoe, tip, holes, p=>end(p,z), facing, .71);
  for (const hole of holes) {
    const bottom = z + (magnet ? .66 : haitun ? .61 : 1.86);
    loft(m, F.shoe, [bottom,z+.14,z].map((h,i) => hole.map(p =>
      end(i===2 ? p : p.clone().multiplyScalar(.942),h))), .45);
    if (!magnet) sheet(m, F.shoe, hole, [], p=>end(p,bottom), facing, .32);
  }
  if (magnet) turn(m,E,F.slug,[[z-.054,0],[z-.054,.85],[z+.018,.96],[z+.88,.96],
    [z+.88,0]],32,undefined,.79);
  loft(m, F.shoe, [[z,w,depth],[z+.15,w+.09,depth+.05],[12.42,w+.14,depth+.1],
    [13.2,w+.31,depth+.08],[14.54,w+.21,depth+.21]].map(([h,x,y]) =>
    oval(x,y,haitun ? .57 : .81).map(p=>end(p,h))), .73);
  const arc = (u: number) => .043*u*u;
  const width = haitun ? 6.11 : 5.87;
  const profile = [
    [12.31,.14,.21], [12.39,4.48,.83], [12.48,width-.54,1.08],
    [12.67,width-.15,1.13], [12.93,width,1.16], [13.66,width,1.23],
    [13.94,width-.13,1.33], [14.16,width-.48,1.51], [14.61,4.38,1.77],
    [14.88,3.71,2.66], [15.36,3.52,3.55], [16.03,3.27,4.42],
    [17.31,3.25,4.68], [19.66,3.64,4.84], [21.74,4.31,5.24],
    [22.73,5.36,5.79],
  ];
  loft(m,F.shoe,profile.map(([h,x,y]) => oval(x,y,.53)
    .map(p=>end(p,h - arc(p.x) * Math.max(0,Math.min(1,(18-h)/4))))),.75);
}
