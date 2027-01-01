import type { Font } from 'three/addons/loaders/FontLoader.js';
import { barriers, garden, portal, wallHeight, width, type Barrier } from './space-shanghai-banks31-dongjiadu-lanting-paths-plan';
import { hallGrade, lane, places, type Place } from './space-shanghai-banks31-dongjiadu-lanting-place';
import { ruyi } from './space-shanghai-banks31-dongjiadu-lanting-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { verge } from './space-shanghai-banks31-dongjiadu-yuelai-court';
import { inscription } from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import { zhongfuWay } from './space-shanghai-banks31-dongjiadu-yuelai-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { front, localFace, sides } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';

function finishes(k: Landscape) {
  return {
    bronze: k.paint('Bronze trim', 0x53443c, .593, .312, .065),
    gold: k.paint('Brass inlays', 0xb49259, .661, .333, .139),
    pale: k.paint('Sandstone faces', 0xe1ccaf, .096, .672, .107, 'cladding'),
    slate: k.paint('Polished granite', 0x514f53, .268, .364, .057, 'cladding'),
  };
}
type Finishes = ReturnType<typeof finishes>;

// The grilles are open to views from either street. Lay the vertical bars
// between two rails so they stay capped at their ends.
function grilles(k: Landscape, m: Finishes, { b }: Barrier) {
  const f = localFace(...b.centre, b.angle), w = b.w;
  box(m.slate, 0, .228, 0, w, .551, width, f);
  box(m.pale, 0, .532, 0, w, .066, width + .039, f);
  const bays = Math.ceil(w / 3.088), step = w / bays;
  const count = Math.max(1, Math.floor(step / .192));
  for (const y of [.627, wallHeight - .113])
    box(m.bronze, 0, y, 0, w + .011, .082, .124, f);
  box(m.gold, 0, wallHeight - .065, 0, w, .024, .132, f);
  for (let i = 0; i < bays; i++) {
    const u = i * step - w / 2;
    box(m.bronze, u, 1.352, 0, .144, 1.667, .152, f);
    box(i % 4 === 2 ? k.light : m.gold, u, 2.187, 0, .159, .052, .164, f);
    for (let j = 1; j < count; j++) {
      const x = u + step * j / count;
      m.bronze.strut(f(x, .652), f(x, wallHeight - .134), .036, 4, .071);
    }
  }
}

function opening(k: Landscape, m: Finishes, font: Font, { b, main }: Barrier, west: boolean) {
  const f = localFace(...b.centre, b.angle);
  const h = main ? portal : 3.134, w = main ? 1.085 : .736, d = b.d;
  for (const s of both) {
    const x = s * (b.w / 2 - .142), g = turn(f, x, 0, 0);
    box(m.slate, 0, h / 2, 0, w, h, d, g);
    box(m.bronze, 0, .194, 0, w + .032, .363, d + .042, g);
    for (const t of both) {
      const u = (w / 2 - .134) * t;
      box(m.gold, u, h * .476, d / 2, .026, h * .866, .036, g);
      box(m.pale, 0, 1.56, t * (d / 2 + .027), .239, 1.739, .104, g);
      box(k.light, 0, 1.561, t * (d / 2 + .087), .117, 1.423, .051, g);
    }
    for (const y of [.748, 2.379]) box(m.bronze, 0, y, 0, .302, .153, d + .264, g);
    if (main) continue;
    box(m.gold, 0, h - .195, 0, w + .07, .048, d + .06, g);
    box(m.bronze, 0, h - .082, 0, w + .093, .164, d + .128, g);
  }
  if (!main) return;
  box(k.granite, 0, .021, 0, b.w + 1.088, (hallGrade - .021) * 2, 3.041, f);
  for (const t of both) {
    const g = turn(f, 0, -.027, t === 1 ? 0 : Math.PI);
    top(m.gold, -b.w / 2, b.w / 2, 1.211, 1.288, hallGrade + .008, g);
    box(k.light, 0, h - .593, 1.472, b.w - .664, .045, .059, g);
    box(m.gold, 0, h - .423, 1.729, b.w + 1.724, .041, .129, g);
  }
  box(m.bronze, 0, h - .463, -.027, b.w + 1.724, .261, 3.519, f);
  box(m.slate, 0, h - .163, -.027, b.w + 1.465, .342, 3.255, f);
  box(m.bronze, 0, h + .059, -.027, b.w + 2.249, .144, 3.788, f);
  box(m.gold, 0, h + .009, -.027, b.w + 2.283, .048, 3.829, f);
  const n = Math.floor(b.w / .199);
  for (let i = 3; i < n - 2; i++)
    box(m.gold, b.w * (i / n - .5), h - .602, -.027, .057, .025, 2.681, f);
  box(m.slate, 0, 4.112, 1.819, 4.964, .648, .272, f);
  inscription(k, f, font, '外滩兰庭', [0, 4.128, 1.984], 3.526, .395, k.light, '外滩');
  const address = west ? '如意街22弄' : '如意街55弄';
  panel(m.bronze, b.w / 2 - .142, 2.942, .593, .994, .346, f);
  inscription(k, f, font, address, [b.w / 2 - .142, 2.962, .621], .863, .166, m.pale, west ? '22弄' : '55弄');
}

// An apron under the asphalt seals the mitres around the street corners.
// The upper paving follows the road width, keeping the through lane clear.
function paving(k: Landscape, p: Place) {
  const g = garden(p);
  k.pad(k.granite, verge(k, p.edge, .552), -.058);
  k.pad(k.granite, p.edge, lane - .037);
  k.fill(k.paving, verge(k, p.edge, -.749), lane - .009);
  k.fill(k.granite, g.rim, lane + .003);
  sides(p.edge, (a, b, i, w) => {
    const f = front(a, b), n = Math.floor(w / 4.564);
    for (let j = 0; j < n; j++) {
      const x = ((j + .5) / n - .5) * w;
      top(k.steel, x - .013, x + .013, -.731, -.053, lane - .028, f);
      if ((i + j) % 4 !== 2) continue;
      top(k.steel, x + .293, x + 1.082, -.614, -.181, lane - .024, f);
      for (let t = 0; t < 7; t++)
        top(k.granite, x + .322 + .106 * t, x + .387 + .106 * t, -.558, -.237, lane - .018, f);
    }
  });
  for (const [i, { points, width: span }] of g.routes.entries()) {
    const y = lane + .011 + .008 * i;
    k.strip(k.paving, points, span, y);
    for (const s of both) k.strip(k.granite, points, .139, y + .005, (span / 2 - .153) * s);
  }
}

export const lantingPaths: ShanghaiSite[] = places.map(p => ({
  key: p.pathKey, ways: [], requires: [zhongfuWay],
  build(lots, material, font, roads) {
    const k = landscape('Lanting ' + (p.west ? 'west' : 'east') + ' walks', ruyi.centre, ruyi.angle, lots, material, roads);
    const m = finishes(k);
    paving(k, p);
    for (const b of barriers(garden(p))) {
      if (b.gate) opening(k, m, font, b, p.west);
      else grilles(k, m, b);
    }
    return k.build();
  },
}));
