import { between, front, length, type Face, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { classrooms, corner, east, north } from './space-shanghai-banks31-shiliupu-shiba-classrooms';
import { arcade, round, school, site, terrace, top, way, type Campus } from './space-shanghai-banks31-shiliupu-shiba-kit';

function ground(k: Campus, sweep: Plan) {
  const { ring, f, pier, tile, frame, lobby, dark } = k;
  // The teaching wing stands on a full foundation. Keep the east end
  // open at street level, so the colonnade runs through to the court.
  const q = between(ring[4], ring[3], .349);
  const northWall = [ring[0], ring[1], q, ...sweep, ring[7]];
  k.slab(northWall, .125, arcade - .043, pier);
  k.foundation([ring[0], ring[1], ring[2], ring[3], ...sweep, ring[7]], .177, k.roof);
  const end = [ring[2], ring[3], between(ring[3], ring[4], .126), between(ring[2], ring[1], .193)];
  k.slab(end, .132, arcade - .071, tile);
  const hall = front(q, ring[1]);
  k.entrance(hall, 0, .114, 4.416);
  const south = front(ring[3], ring[2]);
  k.entrance(south, -.979, .082, 3.619);
  for (const u of [39.508, 44.121, 48.768]) {
    box(f, pier, u, arcade - .314, 10.713, .583, .653, 21.64);
    for (const d of [.685, 7.238, 13.791, 20.344]) {
      if (d < 1 && u === 44.121) continue;
      box(f, tile, u, 1.665, d, .665, 3.164, .665);
      box(f, pier, u, 3.628, d, .646, 1.496, .646);
      box(f, dark, u, .448, d, .721, .581, .721);
    }
  }
  for (const d of [.685, 7.238, 13.791, 20.344]) {
    box(f, pier, 44.307, arcade - .313, d, 11.737, .636, .586);
    for (const u of [41.931, 46.436]) {
      box(f, dark, u, arcade - .434, d + 2.164, .395, .189, 1.266);
      box(f, k.warm, u, arcade - .54, d + 2.164, .339, .081, 1.163);
    }
  }
  const screen = front(ring[4], q);
  box(screen, tile, 0, .619, .017, length(ring[4], q), 1.142, .129);
  for (const x of [-2.978, .094, 3.166]) {
    box(screen, dark, x, 2.42, .037, 2.756, 2.012, .15);
    for (let j = 0; j < 11; j++)
      box(screen, k.plant, x, 1.569 + .169 * j, .126, 2.611, .103, .149);
    box(screen, pier, x, 1.332, .158, 2.923, .158, .357);
  }
  for (const [a, b, n] of [[1, 0, 5], [0, 7, 3], [7, 6, 6]]) {
    const wall = front(ring[a], ring[b]);
    const w = length(ring[a], ring[b]), step = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + .5 - n / 2) * step;
      const l = x - step * .38, r = x + step * .38;
      sheet(lobby, wall, .944, 3.701, l, r, .061, 0, 0, 5, 1);
      box(wall, tile, x, .486, .027, step, .989, .181);
      box(wall, frame, x, 3.057, .143, r - l, .088, .151);
      for (const s of [-1, 1]) box(wall, pier, x + s * step * .38, 2.37, .149, .207, 2.826, .349);
    }
    box(wall, pier, 0, arcade - .134, .156, w + .213, .329, .438);
  }
}

function coping(k: Campus, f: Face, w: number, high = .846) {
  box(f, k.pier, 0, top + high / 2, -.065, w + .116, high, .288);
  box(f, k.roof, 0, top + high + .044, -.067, w + .181, .135, .383);
}

function roof(k: Campus) {
  const { f, pier, plant, dark } = k;
  box(f, pier, 43.253, terrace + 1.846, -5.782, 7.484, 3.773, 6.555);
  box(f, k.roof, 43.253, terrace + 3.804, -5.782, 7.893, .19, 6.886);
  const g = shift(f, 39.491, -5.782, Math.PI / 2);
  box(g, dark, 1.444, terrace + 1.191, .087, 1.533, 2.411, .202);
  box(g, plant, 1.444, terrace + 1.209, .192, 1.355, 2.271, .113);
  box(g, pier, 1.444, terrace + 2.562, .678, 2.534, .264, 1.532);
  k.cooling(f, 43.853, 7.695, terrace, 2, 2.852);
  k.cooling(f, 43.514, 16.447, terrace, 3, 2.334);
}

const campus: ShanghaiSite = {
  key: site, ways: [way],
  build(lots, material, font) {
    const k = school(lots, material, font);
    const p = k.ring, sweep = round(p);
    const upper = [p[0], p[1], p[2], p[3], ...sweep, p[7]];
    ground(k, sweep);
    k.slab(upper, arcade - .361, top - arcade + .421, k.pier);
    k.slab(upper, top + .027, terrace - top - .027, k.roof);
    for (const [a, b, n] of [[1, 0, 5], [2, 1, 3], [3, 2, 2], [0, 7, 3]]) {
      const f = front(p[a], p[b]), w = length(p[a], p[b]);
      classrooms(k, f, w, n, a === 2 || a === 0);
      coping(k, f, w);
    }
    const long = front(p[4], p[3]), side = front(p[7], p[6]);
    east(k, long, length(p[3], p[4]));
    north(k, side, length(p[6], p[7]));
    coping(k, long, length(p[3], p[4]), .81);
    coping(k, side, length(p[6], p[7]), .81);
    corner(k, sweep);
    for (let j = 0; j < sweep.length - 1; j++)
      coping(k, front(sweep[j + 1], sweep[j]), length(sweep[j], sweep[j + 1]), .811);
    roof(k);
    return k.complete();
  },
};

export const shiliupuShibaSites: ShanghaiSite[] = [campus];
