import { localFace, type Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { kioskAxis, kioskKey, kioskSpan, kioskWay } from './space-shanghai-banks31-shiliupu-gucheng-west-plan';
import { office, type Office } from './space-shanghai-banks31-shiliupu-kit';

function shutter(k: Office, f: Face, timber: Members, panel: Members) {
  const w = 1.813;
  box(f, k.dark, 0, 1.625, .034, w, 1.759, .087);
  sheet(panel, f, .807, 2.438, -.819, .819, .086);
  for (let j = 0; j < 21; j++) {
    const y = .847 + j * .076;
    cap(f, j % 5 ? panel : k.frame, 0, y, .101, 1.616, .029, .022);
  }
  for (const s of [-1, 1]) box(f, timber, s * .885, 1.598, .092, .082, 1.859, .104);
  box(f, timber, 0, 2.551, .123, 1.923, .177, .187);
  box(f, k.frame, 0, .805, .122, 1.761, .043, .048);
  box(f, k.dark, 0, .858, .146, .126, .117, .039);
  box(f, timber, 0, .724, .119, 1.907, .099, .229);
  box(f, k.roof, 0, .76, .149, 1.89, .049, .267);
  for (const s of [-1, 1]) timber.strut(f(s * .593, .4, .033), f(s * .593, .693, .193), .057, 4);
}

function eaves(k: Office, f: Face, timber: Members) {
  const { roof, dark } = k;
  const a = 5.862, b = 1.262;
  for (const s of [-1, 1]) {
    const g = shift(f, 0, 0, s === 1 ? 0 : Math.PI);
    dark.quad(g(a, 2.847, b), g(a, 3.167), g(-a, 3.167), g(-a, 2.847, b));
    timber.quad(g(-a, 2.748, b), g(-a, 3.063), g(a, 3.063), g(a, 2.748, b));
    box(g, timber, 0, 2.773, b, 11.783, .164, .118);
    for (let j = -21; j <= 21; j++) {
      const u = j * .271;
      (j % 4 ? dark : roof).strut(g(u, 3.188), g(u, 2.854, b), .049, 4);
    }
    const end = shift(f, s * 5.786, 0, -s * Math.PI / 2);
    dark.triangle(end(-b, 2.757, .072), end(b, 2.757, .072), end(0, 3.171, .072));
    for (const t of [-1, 1]) roof.strut(end(0, 3.143, .098), end(t * b, 2.807, .098), .094, 5);
    box(end, timber, 0, 2.714, .048, 2.241, .126, .084);
    box(end, dark, 0, 2.221, .049, 1.032, .461, .076);
    for (let j = 0; j < 4; j++) cap(end, roof, 0, 2.077 + .097 * j, .091, .977, .054, .069);
  }
  roof.strut(f(-5.974, 3.147), f(5.974, 3.147), .129, 6);
}

export const salesKiosk: ShanghaiSite = {
  key: kioskKey, ways: [kioskWay],
  build(lots, material, font) {
    const [x, z, a] = kioskAxis;
    const k = office('Fuyou Road park kiosk', [x, z], lots, material, font, 0xaaa390, 0x586568);
    const timber = k.add(exteriorFinish(k.finish('Oiled timber', 0x6b4a36, .052, .684, .072), 'timber'));
    const wall = k.add(exteriorFinish(k.finish('Pale brick', 0xbcb8aa, .047, .817, .076), 'brick'));
    const panel = k.add(exteriorFinish(k.finish('Shutters', 0x6d7a79, .184, .569, .093), 'louvre'));
    const f = localFace(0, 0, a);
    const [l, r, north, south] = kioskSpan;
    const entry = shift(f, 0, south);
    const middle = shift(f, 0, (north + south) / 2);
    k.pavingBlock(middle, wall, 0, 2.805, 0, r - l, south - north);
    k.pavingBlock(middle, k.roof, 0, .224, 0, r - l + .093, south - north + .072);
    box(middle, timber, 0, 2.663, 0, r - l + .143, .141, south - north + .144);
    for (const x of [-4.532, -2.293, 0, 2.293]) shutter(k, shift(entry, x, 0), timber, panel);
    // The name of the old OSM retail unit is not evidence of a tenant
    // still trading today. Use closed shutters without a brand or hours.
    const door = shift(entry, 4.546, 0);
    box(door, timber, 0, 1.153, .069, 1.272, 2.514, .123);
    box(door, k.dark, 0, 1.152, .128, 1.124, 2.302, .047);
    sheet(k.glass, door, 1.069, 2.151, -.476, .476, .161);
    for (let j = -3; j <= 3; j++) box(door, timber, j * .138, 1.615, .167, .021, 1.167, .034);
    for (const y of [.189, 1.037]) box(door, timber, 0, y, .166, 1.079, .066, .039);
    box(door, k.frame, .437, .947, .201, .043, .211, .061);
    for (const x of [-5.663, -3.413, -1.146, 1.146, 3.423, 5.667]) {
      box(middle, timber, x, 1.317, 0, .127, 2.831, south - north + .139);
      const g = shift(f, x, north, Math.PI);
      if (Math.abs(x) < 5) {
        box(g, timber, 0, 2.113, .064, 1.522, .679, .077);
        sheet(k.glass, g, 1.837, 2.377, -.685, .685, .115);
        box(g, timber, 0, 2.137, .14, .056, .622, .077);
      } else k.dark.strut(g(0, -.116, .118), g(0, 2.831, .118), .093, 5);
    }
    eaves(k, middle, timber);
    return k.complete();
  },
};
