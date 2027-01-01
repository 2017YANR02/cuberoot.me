import { bay, flats, racks } from './space-shanghai-banks31-laobaidu-maoxing-bays';
import { both, count, edge, first, local, maoxingKit, type MaoxingKit } from './space-shanghai-banks31-laobaidu-maoxing-kit';
import { lobby } from './space-shanghai-banks31-laobaidu-maoxing-lobby';
import { maoxing } from './space-shanghai-banks31-laobaidu-maoxing-plan';
import { maoxingCourt } from './space-shanghai-banks31-laobaidu-maoxing-yard';
import { cage, cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { block, length, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

const { one, two, anchor } = maoxing;

function serviceCore(k: MaoxingKit, f: Face, top: number, n: number, pitch: number) {
  const { box, ivory, charcoal, stone, paint, aluminium } = k;
  lobby(k, f, n);
  for (const s of both) {
    for (const [x, w] of [[18.103, 4.079], [12.113, 4.017], [8.476, 3.21]]) {
      flats(k, f, s * x, w, pitch, 4 + n + s);
      windowBay(k, f, s * x, .974, w - 1.233, 1.861, 3, n + s, aluminium, true);
      if (x > 10) cage(k, f, s * x, .938, w - 1.119, 1.932);
    }
    cooler(k, f, s * 5.414, 1.151, 4 + s);
    racks(k, f, s * 15.168, 1.746, pitch, 9 + s);
    racks(k, f, s * 5.318, 2.519, pitch, 7 + n - s);
    box(paint, f, s * 3.728, first, .117, .418, top - first + .365, .303);
    for (let i = 0; i < count; i++) {
      const y = first + i * pitch;
      const u = s * 2.261;
      sheet(charcoal, f, y + .714, y + 2.312, u - 1.061, u + 1.061, .037);
      sheet(k.pane, f, y + .783, y + 2.227, u - .951, u + .951, .051, i, 0, i + 2, 1);
      sheet(ivory, f, y + .769, y + 2.232, u - .041, u + .041, .082);
      if (s === 1) sheet(aluminium, f, y + .541, y + .746, -3.551, 3.551, .143);
    }
  }
  box(paint, f, 0, top - .158, -7.674, 11.483, 3.189, 5.802);
  box(ivory, f, 0, top + 3.017, -7.672, 11.834, .239, 6.186);
  for (const s of both) {
    box(stone, f, s * 9.024, top, -10.529, 3.276, 1.711, 2.184);
    box(ivory, f, s * 9.024, top + 1.693, -10.529, 3.407, .178, 2.315);
    for (const d of [-10.598, -4.735]) {
      box(charcoal, f, s * 2.664, top + .786, d, 3.562, 1.433, .108);
      for (let j = 0; j < 5; j++) box(aluminium, f, s * 2.664, top + .941 + j * .234, d,
        3.571, .094, .164);
    }
    aluminium.strut(f(s * 4.826, top + 3.104, -9.872), f(s * 4.826, top + 4.357, -9.872), .091);
  }
}

function elevation(k: MaoxingKit, f: Face, j: number, w: number, pitch: number) {
  const n = w > 7.916 ? 2 : 1, top = first + count * pitch;
  if (j === 6) {
    racks(k, f, 0, 2.879, pitch, 1);
    for (const s of both) {
      racks(k, f, 7.757 * s, 1.833, pitch, s + 6);
      for (const u of [4.179, 11.281]) bay(k, f, u * s, 4.852, pitch, Math.floor(u) + 2 * s);
    }
  } else if (j === 2 || j === 10 || j === 8 || j === 4) {
    racks(k, f, 0, w, pitch, j + 2);
    if (w > 4.921) flats(k, f, -1.835, 1.862, pitch, 1);
  } else if (j === 5 || j === 7) {
    bay(k, f, .078, 4.413, pitch, j);
    racks(k, f, (j === 7 ? 1 : -1) * (w / 2 - .843), 1.612, pitch, j);
  } else {
    const cols = w > 5.639 ? 2 : 1;
    for (let ix = 0; ix < cols; ix++) flats(k, f, w / cols * (ix - (cols - 1) / 2), w / cols, pitch, ix + j);
    if (j === 1 || j === 11) k.box(k.gray, f, w * .417, first, .052, .381, top - first, .161);
  }
  if (w < 2.774) return;
  const cols = j === 6 ? 6 : n;
  const size = w / cols;
  for (let i = 0; i < cols; i++) {
    const x = size * (i + .5 - cols / 2), width = Math.min(3.066, size - 1.592);
    windowBay(k, f, x, .994, width, 1.923, 3, j + i, k.aluminium, true);
    if ((i + j) % 3 === 0) cage(k, f, x, .941, width + .094, 1.985);
  }
}

function highrise(wing: typeof one, n: number): ShanghaiSite {
  const { key, way, pitch } = wing;
  const top = first + pitch * count;
  return {
    key, ways: [way],
    build(lots, material) {
      const k = maoxingKit(block('Maoxing Tower ' + n, anchor, lots, material));
      const ring = k.site.outline(way).map(local);
      if (ring.length !== 12 || length(ring[0], wing.first) > .076 || length(ring[1], wing.last) > .076)
        throw Error('Recheck Maoxing entrance orientation');
      k.slab(k.stone, ring, -.37, .613);
      k.slab(k.paint, ring, .612, top);
      k.slab(k.stone, ring, top, top + .136);
      ring.forEach((a, j) => {
        const b = ring[(j + 1) % ring.length], f = edge(b, a), w = length(a, b);
        k.box(k.ivory, f, 0, top + .116, -.036, w + .108, .414, .217);
        k.box(k.gray, f, 0, first - .241, .026, w + .066, .249, .118);
        if (j === 0) serviceCore(k, f, top, n, pitch);
        else elevation(k, f, j, w, pitch);
      });
      return k.done();
    },
  };
}

export const maoxingSites: ShanghaiSite[] = [highrise(one, 1), highrise(two, 2), maoxingCourt];
