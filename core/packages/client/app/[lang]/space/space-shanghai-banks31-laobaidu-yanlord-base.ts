import { at, both, deck, east, edge, frame, ground, local, yanlordKit, type YanlordKit } from './space-shanghai-banks31-laobaidu-yanlord-kit';
import { yanlord } from './space-shanghai-banks31-laobaidu-yanlord-plan';
import { block, length, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// The south-east corner turns in a single white band with three
// dark-green window strips and an enlarged screen over the entrance.
const projection = 1.176, turn = 3.243, entranceZ = 47.306, soffit = 4.072;
const { podium, anchor, way, key } = yanlord;
const x = podium[1][0], z = podium[2][1];
function envelope(): Plan {
  const ring: Plan = [[-.109, -.091], [x + projection, -.091]];
  for (let j = 0; j <= 6; j++) {
    const a = Math.PI / 12 * j;
    ring.push([x + projection - turn + turn * Math.cos(a), z + projection - turn + turn * Math.sin(a)]);
  }
  return [...ring, [-26.016, z + projection], [-26.016, 19.314], [-.109, 19.314]];
}

function door(k: YanlordKit) {
  const { box, ivory, brass, glass, red, stone, light, aluminium } = k;
  const f = at(x, entranceZ, east);
  box(red, f, 0, .018, .048, 14.814, 4.019, .104);
  box(stone, f, 0, .012, 1.867, 14.422, .081, 3.781);
  box(red, f, 0, .089, 1.617, 13.917, .106, 3.247);
  sheet(glass, f, .19, 3.954, -4.977, 4.977, .125, 0, 0, 7, 1);
  for (const s of both) {
    box(aluminium, f, s * 2.188, .183, .193, .186, 3.166, .201);
    box(aluminium, f, s * 3.818, .209, .157, .068, 2.426, .079);
    box(brass, f, s * 3.555, 2.531, .173, 2.817, .177, .06);
    box(brass, f, s * 3.573, 1.586, .179, 2.783, .079, .062);
    box(ivory, f, s * 6.974, .193, .121, .418, 3.887, .339);
  }
  // A shallow arch and a brass revolving door are separate from the
  // orthogonal glass transom. Keep the handle line clear of the jambs.
  const arch = (u: number) => f(u, 3.446 - .054 * u ** 2, .217);
  for (let j = 1; j <= 12; j++) aluminium.strut(arch((j - 7) * .368), arch((j - 6) * .368), .176);
  const drum: Face = (u, y, d = 0) => f((1.22 + d) * Math.sin(u), y, .362 + (1.22 + d) * Math.cos(u));
  for (let j = 0; j < 14; j++) {
    const a = (j / 14 - .5) * Math.PI, b = a + Math.PI / 14;
    sheet(brass, drum, .197, .29, a, b, .025);
    sheet(glass, drum, .267, 2.657, a, b, 0, j / 3, 0, (j + 1) / 3, 1);
    sheet(brass, drum, 2.633, 2.91, a, b, .039);
    sheet(brass, drum, 1.362, 1.412, a, b, .031);
    if (j % 3 === 1) brass.strut(drum(a, .258, .023), drum(a, 2.711, .023), .071, 5);
  }
  brass.strut(f(0, 2.864, .364), f(0, 2.977, .364), 2.565, 20);
  box(ivory, f, 0, 3.856, 3.726, 16.077, .217, 7.547);
  box(ivory, f, 0, 4.058, 3.75, 16.293, .454, 7.647);
  for (let i = -5; i <= 5; i++) {
    const u = 1.416 * i;
    box(aluminium, f, u, 3.815, 3.765, .082, .102, 7.404);
    if (i < 5) {
      for (const d of [2.323, 6.071]) box(light, f, u + .708, 3.796, d, .283, .078, .283);
      aluminium.strut(f(u, 4.523, 7.437), f(u + .708, 5.117, 7.437), .059);
      aluminium.strut(f(u + .708, 5.117, 7.437), f(u + 1.416, 4.523, 7.437), .059);
    }
  }
  box(aluminium, f, 0, 5.094, 7.437, 14.237, .082, .105);
}

function bands(k: YanlordKit, f: Face, l: number, r: number, corner: boolean) {
  const { charcoal, aluminium, glass } = k;
  if (r <= l) return;
  const n = Math.ceil((r - l) / 1.922);
  for (let i = 0; i < 3; i++) {
    const lo = soffit + .281 + i * 2.843;
    sheet(charcoal, f, lo, lo + 1.602, l, r, .038);
    sheet(glass, f, lo + .068, lo + 1.491, l, r, .061, 0, i, n, i + 1);
    for (let j = corner ? 0 : 1; j < n; j++) {
      const u = l + j * (r - l) / n;
      sheet(aluminium, f, lo + .044, lo + 1.552, u, u + .069, .08);
    }
  }
}

function podiumWing(k: YanlordKit) {
  const { box, slab, paint, red, stone, glass, ivory } = k;
  slab(stone, podium, -.369, ground);
  slab(red, podium, ground, soffit);
  const deckPlan = envelope();
  slab(paint, deckPlan, soffit, deck);
  deckPlan.forEach((a, i) => {
    const b = deckPlan[(i + 1) % deckPlan.length], f = edge(b, a);
    const w = length(a, b), corner = i >= 2 && i <= 7;
    if (i === 1) {
      const mid = (a[1] + b[1]) / 2 - entranceZ;
      bands(k, f, -w / 2, mid - 5.327, false);
      bands(k, f, mid + 5.327, w / 2 - 1.162, false);
      box(ivory, f, mid, soffit - .159, .073, 10.426, deck - soffit + .416, .311);
      sheet(glass, f, soffit - .08, deck + .179, mid - 5.131, mid + 5.131, .264, 0, 0, 6, 4);
      for (let j = -2; j <= 2; j++) box(k.aluminium, f, mid + 1.71 * j, soffit, .291, .058, deck - soffit, .066);
    } else bands(k, f, -w / 2 + (corner ? 0 : .877), w / 2 - (corner || i === 8 ? 0 : .877), corner);
    box(ivory, f, 0, deck - .112, .03, w, .319, .247);
  });
  podium.forEach((a, i) => {
    const b = podium[(i + 1) % podium.length], f = edge(b, a), w = length(a, b), n = Math.ceil(w / 4.522);
    for (let j = 0; j < n; j++) {
      const u = (j + .5 - n / 2) * w / n;
      if (i === 1 && Math.abs(u + entranceZ - (a[1] + b[1]) / 2) < 8.22) continue;
      const half = w / n / 2 - .387;
      sheet(glass, f, .523, 3.607, u - half, u + half, .067, j, 0, j + 2, 1);
      box(k.aluminium, f, u, .536, .082, .089, 3.072, .123);
      box(k.aluminium, f, u, 2.976, .084, half * 2, .117, .117);
      box(ivory, f, u - half - .389, .078, .071, .343, 4.016, .184);
    }
  });
  for (let i = 0; i < 6; i++) {
    const u = 7.319 + i * 3.724;
    box(k.aluminium, frame, u, deck, 8.032, 3.486, 1.109, 5.375);
    box(k.charcoal, frame, u, deck + 1.108, 8.032, 3.123, .069, 5.04);
    for (let j = 0; j < 10; j++) box(ivory, frame, u, deck + 1.164, 5.74 + .497 * j, 3.117, .075, .115);
  }
  door(k);
}

export const yanlordBase: ShanghaiSite = {
  key, ways: [way],
  build(lots, material) {
    const site = block('Yanlord Plaza Podium', anchor, lots, material);
    const plan: Plan = site.outline(way).map(local);
    if (plan.length !== podium.length || plan.some((p, j) => length(p, podium[j]) > .069))
      throw Error('Recheck Yanlord Plaza podium at Maoxing Road');
    const k = yanlordKit(site);
    podiumWing(k);
    return k.done();
  },
};
