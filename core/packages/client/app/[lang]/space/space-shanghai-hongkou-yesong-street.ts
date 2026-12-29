import type { Face } from './space-shanghai-block';
import {
  halfDepth, halfWidth, moonZ, north, towerRadius, towerX, towerZ, west, yesongYard, type Yard,
} from './space-shanghai-bund-yesong-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// 388 East Daming Road. Hongkou's inventory describes the segmental
// window heads. ECADI documents the cleaned brick and retained glazed
// drips above the entrances in the 2024 conservation work.
// https://m.thepaper.cn/newsDetail_forward_21478189
// https://m.thepaper.cn/baijiahao_30245919
// The bed recess and ceramic thickness are estimates. Keep the exact
// joint positions of the faces in yesong-facade and yesong-eaves.

// Along the course, across the brick, then outward from the wall.
// Close the exposed sides and set the pointing back from the brick face.
function joint({ m, quad }: Yard, f: Face, a: number, b: number, front: number) {
  const bed = front - .014;
  quad(m.red, f(a, 0, front), f(a, 0, bed), f(a, 1, bed), f(a, 1, front));
  quad(m.stone, f(a, 0, bed), f(b, 0, bed), f(b, 1, bed), f(a, 1, bed));
  quad(m.red, f(b, 0, bed), f(b, 0, front), f(b, 1, front), f(b, 1, bed));
  return bed;
}

function streetWindows(yard: Yard) {
  const f = north(-halfDepth);
  const span = 2 * halfWidth / 8;
  for (let i = 0; i < 8; i++) {
    const x = -halfWidth + (i + .5) * span;
    const course: Face = (u, v, z) =>
      f(x + (1.535 * .555 + v * .161) * u, 3.673 + .225 * (1 - u * u) + v * .161, z);
    for (let j = 1; j < 17; j++) {
      const u = j * 2 / 17 - 1;
      joint(yard, course, u - .006, u + .006, .096);
    }
  }
}

function archEdges(yard: Yard, f: Face, moon: boolean) {
  const { quad, m } = yard;
  const r = moon ? 1.228 : 1.12;
  const y = moon ? 1.883 : 2.548;
  const turn = moon ? Math.acos(.767 / r) : 0;
  const pitch = (Math.PI + 2 * turn) / 39;
  const course: Face = (u, v, z) => {
    const radius = r + .307 - .226 * v;
    return f(radius * Math.cos(u), y + radius * Math.sin(u), z);
  };
  // The lining already closes the inner edge. Return the projecting
  // outer edge to the brick wall and follow the circle past the spring.
  for (let j = 0; j < 39; j++) {
    const u = j * pitch - turn;
    const a = u + .003, b = u + pitch - .003;
    quad(m.red, course(a, 0, .043), course(a, 0, 0), course(b, 0, 0), course(b, 0, .043));
    if (j) {
      const prev = u - .003;
      const bed = joint(yard, course, prev, a, .043);
      quad(m.stone, course(prev, 0, bed), course(prev, 0, 0), course(a, 0, 0), course(a, 0, bed));
    }
  }
}

function dripEdges({ m, quad, tri }: Yard, f: Face, half: number) {
  // Each existing pointed drip is a single front triangle. Wrap its two
  // lower edges into a 37 mm deep return with a narrow raised glaze lip.
  const point = (u: number, tip: boolean, d: number, rise = 0) =>
    f(half * u, 4.109 + .817 * u ** 4 - (tip ? .201 : .126) + rise, 1.73 + d);
  for (let j = 0; j < 33; j++) {
    const a = j * 2 / 33 - 1, b = (j + 1) * 2 / 33 - 1;
    const mid = (a + b) / 2;
    const edge = (d: number, rise = 0) =>
      [point(a, false, d, rise), point(mid, true, d, rise), point(b, false, d, rise)];
    const front = edge(0), back = edge(-.037), lip = edge(.009, .012), root = edge(0, .02);
    tri(m.jade, back[2], back[1], back[0]);
    quad(m.jade, front[0], front[2], back[2], back[0]);
    for (let k = 0; k < 2; k++) {
      quad(m.jade, back[k], back[k + 1], front[k + 1], front[k]);
      quad(m.roll, front[k], front[k + 1], lip[k + 1], lip[k]);
      quad(m.jade, lip[k], lip[k + 1], root[k + 1], root[k]);
    }
  }
}

export const yesongStreet: ShanghaiSite = {
  key: 'bundYesongStreetRelief',
  ways: [],
  requires: [446939505],
  build(lots, material) {
    const yard = yesongYard(lots, material);
    yard.g.group.name = 'Yesong street arches and glazed drips';
    streetWindows(yard);
    const main = west(towerX - towerRadius, towerZ);
    const moon = west(-15.3, moonZ);
    archEdges(yard, main, false);
    archEdges(yard, moon, true);
    dripEdges(yard, main, 3.703);
    dripEdges(yard, moon, 3.559);
    return yard.finishSite();
  },
};
