import { DoubleSide } from 'three';
import type { Vec3 } from './space-state';
import { expoBay, expoBays, expoPoint } from './space-shanghai-banks31-jiangnan-deck-plan';
import { deckTop, position, type DeckKit } from './space-shanghai-banks31-jiangnan-deck-kit';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

// A low cantilever at the railing leaves the deck below each peak
// unobstructed. The frame and radial fabric profile follow the World
// Expo Museum photograph looking towards Lupu Bridge.
function canopy(k: DeckKit, bay: number, sign: number) {
  const at = (bay + .5) * expoBay;
  const p = (u: number, y: number, d: number) => position(expoPoint(at + u, d * sign), deckTop + y);
  const a = expoBay * .498, b = 3.41;
  const centre = 8.141;
  const tip = p(0, 5.617, centre);
  const hem = [
    [-a, -b], [0, -b], [a, -b], [a, 0], [a, b], [0, b], [-a, b], [-a, 0],
  ];
  const edge: Vec3[] = [];
  const mid: Vec3[] = [];
  for (const [x, z] of hem) {
    const corner = x !== 0 && z !== 0;
    const y = (corner ? 3.814 : 3.526) - .034 * z;
    edge.push(p(x, y, centre + z));
    mid.push(p(.494 * x, y * .519 + 5.617 * .481 - (corner ? .553 : .439), centre + .494 * z));
  }
  if (sign < 0) {
    edge.reverse();
    mid.reverse();
  }
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    k.cloth.triangle(tip, mid[j], mid[i]);
    k.cloth.quad(mid[i], mid[j], edge[j], edge[i]);
  }

  // The brace outside the rail takes the load of the inner curved bow.
  // No columns are planted in the pedestrian surface.
  const knee = p(0, 3.031, 12.974), heel = p(0, 4.553, 11.765);
  const foot = p(0, -.115, 11.765), nose = p(0, 3.614, centre - b);
  k.tube.strut(foot, heel, .183);
  k.tube.strut(foot, knee, .129);
  k.tube.strut(knee, heel, .115);
  k.tube.strut(knee, p(0, 2.956, 11.765), .156);
  k.tube.strut(heel, nose, .132);
  k.tube.chain([knee, p(0, 3.082, 10.45), p(0, 3.314, 7.167), nose], .144);
  k.tube.strut(p(0, 3.261, centre), tip, .096);
  k.tube.strut(knee, p(a, 3.673, centre + b), .077);
  k.tube.strut(knee, p(-a, 3.673, centre + b), .077);
  k.tube.chain([p(-a, 3.891, centre - b), nose, p(a, 3.891, centre - b)], .113);
  k.light.strut(p(0, 3.073, 10.031), p(0, 3.196, 8.273), .065);
}

// Clear spaces at the upper landings and several intermediate bays
// are visible in the vertical imagery of the surviving structure.
const omit = [[0, 19, 20, 30, 36, 37, 48, 60, 61, 70, 77, 79], [0, 9, 10, 19, 30, 36, 37, 48, 60, 61, 70, 77, 79]];
export function covered(i:number,side:number) {
  return !omit[side<0?0:1].includes(i);
}
export function membraneRows(k: DeckKit) {
  k.cloth.material.side = DoubleSide;
  for (const s of signs)for(let i=0;i<expoBays;i++)if(covered(i,s))canopy(k,i,s);
}
