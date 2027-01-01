import { between, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Members } from './space-shanghai-tower-members';
import { wireNet } from './space-shanghai-tennis';
import { expoBay, expoBays, expoDeck, expoDeckLevel, expoDeckWidth, expoPoint,
  type ExpoStair } from './space-shanghai-banks31-jiangnan-deck-plan';
import type { Yard } from './space-shanghai-banks31-jiangnan-kit';

export const deckOrigin = expoDeck[expoBays / 2];
export const halfDeck = expoDeckWidth / 2;
export const deckTop = expoDeckLevel + .65;
// Set eight pieces of the outer railing back over a bracket. Only
// furniture stands there. The clear walking width stays constant.
export const rests = [[3,-1],[12,1],[22,-1],[29,1],[43,-1],[51,1],[65,-1],[75,1]];
export const restReach=.578;
export const position = ([x, z]: Point, y: number): Vec3 => [x - deckOrigin[0], y, z - deckOrigin[1]];

// Interpolate along the actual deck chords. A stair cheek, its last
// handrail and the cut in the main balustrade all use the same point.
export function rim(at: number, across: number): Point {
  const i = Math.min(Math.floor(at / expoBay), expoBays - 1);
  return between(expoPoint(i * expoBay, across), expoPoint((i + 1) * expoBay, across), at / expoBay - i);
}

export function gate({ at, side }: ExpoStair, d: number) {
  if (!side) return d;
  const [x, z] = expoPoint(at, side * halfDeck);
  const [u, v] = expoPoint(at + expoBay, side * halfDeck);
  return at + side * d * expoBay / Math.hypot(x - u, z - v);
}

export function deckKit(yard: Yard) {
  const { paint } = yard;
  const stone = paint('Pale aggregate', 0xbfb8ae, .07, .773, .071, 'promenade');
  const paving = paint('Grey field', 0xa6a197, .056, .752, .066, 'promenade');
  const joint = paint('Step nosing', 0x473f38, .214, .683, .035);
  const beam = paint('Warm girders', 0xd2be94, .292, .619, .091);
  const soffit = paint('Slab underside', 0x888275, .093, .788, .071);
  const pier = paint('Cream finish', 0xded5bd, .149, .587, .127);
  const rail = paint('Painted rail', 0xdad6af, .364, .482, .135);
  const tube = paint('Canopy tubes', 0xd9d7c8, .377, .417, .134);
  const steel = paint('Brushed steel', 0x898c8c, .559, .386, .091);
  const light = paint('Frosted light', 0xffebc7, .131, .407, 2.183);
  const cloth = paint('Ivory membrane', 0xf2eee3, .068, .705, .211);
  const mesh = paint('Balustrade wire', 0xc4be94, .431, .585, .109);
  wireNet(mesh.material);

  function guard(a: Point, b: Point, from: number, to: number, end = false, curb = false) {
    const span = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const n = Math.max(1, Math.ceil(span / 1.59));
    const p = (t: number, h: number) => position(between(a, b, t), from + (to - from) * t + h);
    for (let i = 0; i < n + (end ? 1 : 0); i++)
      rail.strut(p(i / n, -.013), p(i / n, 1.184), .069);
    if(!curb)rail.strut(p(0, .158), p(1, .158), .069);
    mesh.quad(p(0,.162),p(0,.892),p(1,.892),p(1,.162),0,0,span,.731);
    rail.strut(p(0, .898), p(1, .898), .053);
    rail.strut(p(0, 1.18), p(1, 1.18), .089, 6);
  }

  return { stone, paving, joint, beam, soffit, pier, rail, tube, steel, light, cloth, guard };
}
export type DeckKit = ReturnType<typeof deckKit>;

// Side cladding is seen from below. The direction runs from left to
// right along the outer face in plan, with the bridge to the right.
export function fascia(m: Members, a: Point, b: Point, lo: number, hi: number) {
  m.quad(position(a, lo), position(a, hi), position(b, hi), position(b, lo));
}
