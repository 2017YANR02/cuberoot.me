import { front, length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { courtyard } from './space-shanghai-banks31-shiliupu-danfeng-lane-court';
import { highSash, sash } from './space-shanghai-banks31-shiliupu-danfeng-lane-sash';
import { backLane, returnWall, roof } from './space-shanghai-banks31-shiliupu-kangjia-houses';
import {
  easternKey, eastLanes, kangjiaCorners, westernKey, westLanes,
} from './space-shanghai-banks31-shiliupu-kangjia-plan';
import { frontage } from './space-shanghai-banks31-shiliupu-lane-front';
import { neighbourhood, type Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { stoneGate } from './space-shanghai-banks31-shiliupu-lane-stone-gate';
import { drain } from './space-shanghai-banks31-shiliupu-lane-windows';

type House = {
  height: number; rise: number; frontEdge: number; bays: number; chim: number;
  finish: 'brick' | 'plaster' | 'lime'; roof: 'grey' | 'red'; style: 'lane' | 'gate' | 'shop';
};

// The southwest rows face south along 116982946 and 116982872.
// The easternmost frontage looks onto the bend from Zhonghua Road.
const west: House[] = [
  { height: 6.565, rise: 1.397, frontEdge: 2, bays: 4, chim: .37,
    finish: 'brick', roof: 'red', style: 'shop' },
  { height: 6.197, rise: 1.625, frontEdge: 0, bays: 3, chim: 0,
    finish: 'plaster', roof: 'red', style: 'lane' },
  { height: 6.843, rise: 1.412, frontEdge: 0, bays: 5, chim: .25,
    finish: 'lime', roof: 'red', style: 'gate' },
  { height: 6.315, rise: 1.183, frontEdge: 3, bays: 4, chim: .69,
    finish: 'plaster', roof: 'grey', style: 'lane' },
];
const east: House[] = [
  { height: 6.463, rise: 1.774, frontEdge: 1, bays: 5, chim: .321,
    finish: 'lime', roof: 'red', style: 'lane' },
  { height: 6.911, rise: 1.989, frontEdge: 1, bays: 5, chim: .797,
    finish: 'brick', roof: 'red', style: 'gate' },
  { height: 6.623, rise: 1.192, frontEdge: 2, bays: 4, chim: 0,
    finish: 'plaster', roof: 'red', style: 'shop' },
];

function gates(k: Lane, f: Face, w: number, y: number, seed: number) {
  const step = w / 5;
  box(f, k.brick, 0, .232, .021, w - .046, .836, .128);
  box(f, k.lime, 0, .669, .036, w, .091, .121);
  box(f, k.shutter, 0, 4.266, .097, w + .073, .163, .236);
  for (let i = -2; i <= 2; i++) {
    const g = shift(f, i * step, 0);
    const door = seed % 2 ? Math.abs(i) === 1 : i === 0;
    if (door) stoneGate(k, g, 2.699, i === 1);
    else sash(k, g, 1.588, .971, 1.654, seed + i + 3);
    highSash(k, g, Math.abs(i) === 1 ? 1.73 : 1.516, y - 2.25, seed + i + 2);
    for (const s of [-1, 1]) {
      const u = step * .381 * s;
      k.stain.strut(g(u, y - .408, 0), g(u, y - .143, .284), .083);
    }
  }
  box(f, k.stain, 0, y - .138, .143, w + .131, .137, .339);
  for (const s of [-1, 1]) drain(k, f, (w / 2 - .226) * s, y, .223);
}

function house(k: Lane, plan: Plan, h: House, seed: number) {
  // Rotate the ring, retaining its positive winding and source corners.
  const p = plan.map((_, i) => plan[(i + h.frontEdge + 2) % plan.length]);
  const [a, b, c, d] = p;
  const f = front(c, d), w = length(c, d);
  const y = h.height;
  const finish = h.finish === 'brick' ? k.brick : h.finish === 'lime' ? k.lime : k.shutter;
  k.foundation(p, y, finish);
  roof(k, p, y, h.rise, h.roof === 'red', h.bays > 3 ? 1 : 0, h.chim);
  if (h.style === 'shop') frontage(k, f, w, y, h.bays, seed, 'timber', .217);
  else if (h.style === 'gate') gates(k, f, w, y, seed);
  else courtyard(k, f, w, y, h.bays, seed, 'short');
  backLane(k, front(a, b), length(a, b), y, h.bays - 1, seed + 1);
  returnWall(k, front(b, c), length(b, c), y, seed + 2, seed % 2 === 0);
  returnWall(k, front(d, a), length(d, a), y, seed + 4, seed % 2 === 1);
}

function terraces(key: string, ways: number[], anchor: Point, rows: House[], seed: number): ShanghaiSite {
  return {
    key, ways,
    build(lots, material, font) {
      const k = neighbourhood(key, [0, 0, 0], anchor, lots, material, font);
      ways.forEach((way, index) => {
        const p = lots.get('way/' + way)!.points.slice(0, -1);
        const footprint = kangjiaCorners(way, p).map(([x, z]) => planPoint(k.f, x, z));
        house(k, footprint, rows[index], seed + index);
      });
      return k.complete();
    },
  };
}

export const kangjiaWest = terraces(westernKey, westLanes, [-723.91, 2950.38], west, 2);
export const kangjiaEast = terraces(easternKey, eastLanes, [-659.89, 2958.31], east, 6);
