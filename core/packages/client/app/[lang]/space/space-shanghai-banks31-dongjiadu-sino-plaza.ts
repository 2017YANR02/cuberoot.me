import {
  dwelling, frontage, lowerRoof, mallRoof, towerRoof, upperPlan,
} from './space-shanghai-banks31-dongjiadu-sino-plaza-plan';
import { northKey, northWay, southKey, southWay } from './space-shanghai-banks31-dongjiadu-sino-plan';
import { retail } from './space-shanghai-banks31-dongjiadu-sino-retail';
import { cornice, finish, limestone, type Paint, type Site } from './space-shanghai-banks31-dongjiadu-sino-stone';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { shiftPlan } from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import { block, front, localFace, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, post, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

const pad = (m: Paint, f: Face, w: number, d: number, h: number) => {
  box(m.base, 0, h + 1.109, 0, w, 2.347, d, f);
  box(m.light, 0, h + 2.316, 0, w + .374, .186, d + .211, f);
  for (const s of both)
    panel(m.vent, 0, h + 1.325, d / 2 + .017, w - .788, 1.281, turn(f, 0, 0, s === 1 ? 0 : Math.PI));
};

function apartments(k: Site, m: Paint) {
  const plan = shiftPlan(upperPlan, frontage);
  const y = lowerRoof, high = towerRoof, rise = (high - y) / 11;
  k.g.extrude({ points: plan }, y - .101, high - y + .101, m.sand.material);
  sides(plan, (a, b, i, w) => {
    const f = front(a, b), n = i % 2 === 0 ? 10 : 6;
    const step = w / n, main = i === 0 || i === 2;
    for (let j = 0; j <= n; j++) {
      const x = w * (j / n - .5);
      const heavy = !j || j === n || j % 3 === 2;
      const u = heavy ? .843 : .693;
      jamb(m.sand, f, x, y + .17, high, u, heavy ? .527 : .276);
      if (heavy) panel(m.light, x, (y + high) / 2, .547, .437, high - y - .267, f);
      if (j === n || (!main && j === 2)) continue;
      const g = turn(f, x + step / 2, 0, 0);
      for (let floor = 0; floor < 11; floor++) {
        const h = y + floor * rise;
        const r = (step - 1.096) / 2, loggia = main && j % 4 === 1;
        sheet(loggia ? m.green : m.glass, g, h + .557, h + 2.63, -r, r, .072, j, floor, j + 1, floor + 1);
        panel(m.dark, 0, h + 1.591, .084, .057, 2.173, g);
        if (loggia) {
          panel(m.slate, 0, h + .488, .287, step - .617, .846, g);
          panel(m.bronze, 0, h + 1.083, .268, step - .732, .058, g);
        }
      }
    }
    for (const j of [1, 4, 7, 9]) {
      box(m.slate, 0, y + rise * j - .062, .184, w + .357, .205, .807, f);
      box(m.light, 0, y + rise * j + .079, .146, w + .412, .099, .918, f);
    }
    cornice(m, f, w, high - .144, true, .465);
    box(m.sand, 0, high + .568, -.124, w, 1.281, .293, f);
    box(m.light, 0, high + 1.236, -.138, w + .087, .187, .421, f);
  });
  const g = localFace(dwelling.centre[0] - frontage[0], dwelling.centre[1] - frontage[1], dwelling.angle);
  pad(m, turn(g, 0, -3.717, 0), 14.089, 7.58, high);
  for (const s of both) {
    pad(m, turn(g, s * 10.614, -.116, Math.PI / 2), 13.074, 4.842, high);
    box(m.slate, s * 10.614, high + 2.518, -.116, 4.424, .404, 12.446, g);
    for (const j of [-2, 0, 2]) post(m.vent, s * 10.614, high + 2.92, j * 1.861, 1.344, .67, 14, 1.194, g);
  }
  plant(m, turn(g, 0, 26.583, 0), lowerRoof, 4);
}

function lightwell(m: Paint, f: Face, w: number, d: number, n: number) {
  const h = mallRoof;
  box(m.base, 0, h + .692, 0, w + .426, 1.249, d + .472, f);
  const r = w / 2, half = d / 2;
  top(m.shop, -r, r, -half, half, h + 1.335, f);
  for (let j = 0; j <= 5; j++)
    box(m.slate, (j / 5 - .5) * w, h + 1.445, 0, .106, .262, d, f);
  for (let j = 0; j <= n; j++)
    box(m.slate, 0, h + 1.421, (j / n - .5) * d, w + .173, .213, .144, f);
}

function plant(m: Paint, f: Face, h: number, n: number) {
  const w = 5.209;
  box(m.base, 0, h + .471, 0, w * n + .435, .753, 4.677, f);
  for (let j = 0; j < n; j++) {
    const x = w * (j + .5 - n / 2);
    box(m.slate, x, h + 1.009, 0, w - .124, .641, 3.683, f);
    for (const s of both) {
      post(m.vent, x + s * 1.262, h + 1.432, 0, .994, .338, 12, 1.081, f);
      panel(m.vent, x, h + 1.069, 1.879, w - .583, .359, turn(f, 0, 0, s > 0 ? 0 : Math.PI));
    }
  }
}

// Two light wells and the screened plant at the ends follow the aerial
// view of the completed building, which differs from the early render.
function roof(m: Paint) {
  const f = localFace(.354, 36.207, .0034), y = mallRoof;
  lightwell(m, turn(f, 0, 1.239, 0), 11.961, 31.52, 11);
  lightwell(m, turn(f, 0, -20.336, 0), 12.541, 9.924, 4);
  for (const s of both) {
    const g = turn(f, 0, s * 32.626, 0);
    plant(m, g, y, 5);
    const a = turn(f, 11.475 * s, -1.478, Math.PI / 2);
    pad(m, turn(a, 7.187 * s, 0, 0), 10.645, 6.654, y);
    for (const t of both)
      plant(m, turn(a, 15.536 * t - s * 1.33, 0, 0), y, 2);
    for (const t of both)
      box(m.slate, s * 14.638, y + 1.319, t * 16.041, .286, 2.467, 28.499, f);
  }
}

export const sinoRetail: ShanghaiSite[] = [false, true].map(north => {
  const way = north ? northWay : southWay;
  return {
    key: north ? northKey : southKey, ways: [way],
    build(lots, material, font) {
      const k = block('Sino Plaza ' + way, frontage, lots, material);
      const m = limestone(k, true);
      retail(k, m, font, k.outline(way), north);
      if (north) apartments(k, m);
      else roof(m);
      return finish(k, m);
    },
  };
});
