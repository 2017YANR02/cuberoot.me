import { bureauBikes } from './space-shanghai-banks31-laobaidu-bureau-bikes';
import { carRow } from './space-shanghai-banks31-laobaidu-cars';
import { both, edge, frame, maoxingKit, type MaoxingKit } from './space-shanghai-banks31-laobaidu-maoxing-kit';
import { maoxing } from './space-shanghai-banks31-laobaidu-maoxing-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { block, length, scaled, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

const { anchor, east, wall, west, store, parking, bikes, trees, key, requires } = maoxing;

function arrival(k: MaoxingKit) {
  const { box, ivory, charcoal, aluminium, enamel } = k;
  k.slab(ivory, store, -.37, 3.583);
  k.slab(enamel, scaled(store, 1.097, [20.694, -39.232]), 3.581, 3.804);
  k.slab(ivory, scaled(store, 1.061, [20.694, -39.232]), 3.801, 3.883);
  store.forEach((a, i) => {
    const b = store[(i + 1) % store.length], f = edge(a, b), w = length(a, b);
    box(enamel, f, 0, .184, .041, w + .087, .469, .105);
    box(enamel, f, 0, 2.911, .032, w + .094, .154, .153);
    if (!i) return;
    const l = i === 2 ? -.432 : .531 - w / 2, r = w / 2 - .532;
    const n = i === 2 ? 3 : 5;
    sheet(charcoal, f, .991, 2.698, l, r, .059);
    for (let j = 0; j <= n; j++) box(aluminium, f, l + (r - l) * j / n, .991, .09, .066, 1.711, .087);
    box(ivory, f, (l + r) / 2, .877, .154, r - l + .077, .119, .346);
    box(aluminium, f, (l + r) / 2, 2.227, .117, r - l + .013, .084, .082);
    if (i === 2) {
      box(enamel, f, -1.637, .031, .127, 1.462, 2.667, .266);
      sheet(charcoal, f, .197, 2.541, -2.23, -1.042, .281);
      box(aluminium, f, -1.193, .979, .326, .045, .451, .103);
    }
  });
  box(aluminium, frame, 13.227, .016, -39.684, 4.769, .047, 2.39);
  for (let i = 0; i < 4; i++) box(charcoal, frame, 10.876 + 1.567 * i, .062, -40.784, .097, .468, .096);
  bureauBikes(k, bikes);
}

function rail(k: MaoxingKit, p: Plan) {
  const { box, ivory, charcoal, aluminium } = k;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], w = length(a, b), f = edge(a, b);
    const n = Math.ceil(w / 4.737), d = w / n;
    box(ivory, f, 0, -.369, 0, w, 1.037, .354);
    box(aluminium, f, 0, .656, 0, w + .039, .127, .411);
    for (const y of [.864, 1.93, 2.127]) box(charcoal, f, 0, y, 0, w, .073, .077);
    for (let j = 0; j <= n; j++) {
      const x = j * d - w / 2;
      if (!j && (i > 1 || p === west)) continue;
      box(ivory, f, x, -.37, 0, .457, 2.671, .453);
      box(aluminium, f, x, 2.29, 0, .533, .103, .524);
    }
    for (let j = 0; j < n; j++) {
      for (let h = 1; h < 15; h++) {
        const x = (j + h / 15) * d - w / 2;
        charcoal.strut(f(x, .74), f(x, 2.216), .043);
      }
    }
  }
}

function orchard(k: MaoxingKit) {
  const plant = courtyardTrees(k.site, 'Courtyard foliage', 0x475936, .021, .623);
  trees.forEach(([x, z], i) => {
    const f = k.at(x, z);
    k.box(k.ivory, f, 0, .016, 0, 2.018, .161, 2.017);
    k.box(k.hedge, f, 0, .17, 0, 1.814, .266, 1.814);
    plant([...frame(x, .432, z), 2.281 + .408 * Math.cos(i), 6.834 + 1.334 * Math.sin(i * 2.71),
      2.733, 2.377, 1.278 * i, i % 4 === 3 ? 2 : 1, 37511 + i]);
  });
  for (const [x, z] of [[-26.331, -18.722], [28.134, -.651], [25.197, 29.838]]) {
    const f = k.at(x, z, Math.PI / 2);
    for (const s of both) k.box(k.charcoal, f, .717 * s, .017, 0, .141, .398, .574);
    for (let i = 0; i < 3; i++) k.box(k.ivory, f, 0, .398, (i - 1) * .218, 2.097, .117, .19);
  }
}

export const maoxingCourt: ShanghaiSite = {
  key, ways: [], requires,
  build(lots, material) {
    const k = maoxingKit(block('Maoxing Courtyard', anchor, lots, material));
    k.slab(k.stone, [west[0], [15.682, -42.729], [15.682, -44.776], [32.124, -44.776],
      ...east, [-17.346, 41.653], [-24.783, 19.884], [-24.437, 12.754]], -.37, .016);
    for (const p of [wall, east, west]) rail(k, p);
    for (let j = 0; j <= 8; j++) {
      const x = -8.593 + j * 2.852;
      k.box(k.ivory, frame, x, .016, -3.378, .097, .027, 5.349);
      if (j === 8) continue;
      k.box(k.ivory, frame, x + 1.421, .016, -6.002, 2.816, .022, .089);
    }
    for (const s of both) k.box(k.ivory, frame, 20.876 + s * 1.418, .016, 10.221, .091, .024, 5.305);
    carRow(k, parking);
    arrival(k);
    orchard(k);
    return k.done();
  },
};
