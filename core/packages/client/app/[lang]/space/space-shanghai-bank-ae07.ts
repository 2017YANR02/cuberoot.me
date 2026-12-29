import {
  block, counterclockwise, front, length, localFace, panel, scaled,
  type Face, type Lot, type Plan,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The northern commercial villa on the *east* side of Jimo Road. It is
// separated from the old shipyard by the east-west pedestrian route.
// https://www.cp-properties.cn/index.php?a=show&c=index&catid=27&id=5&m=content
// Built views from both banks: stepped, dark upper rooms with staggered
// silver piers, facing the rounded white building across the avenue.
// https://www.cp-properties.cn/uploadfile/2021/0323/20210323100114635.jpg
// https://www.cp-properties.cn/uploadfile/2021/0323/20210323092605510.jpg
// North cut, rooftop plant rows and the transverse service passage:
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214199/439103
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214200/439103
// The 12 m value in the survey is a fallback. The three retail levels,
// facade spacing, plant heights and interior light are photo estimates.
const lot = 959022811;
const foundation = -.441, sill = .104, transfer = 5.27, middle = 9.85, roof = 14.43;

function shop(lots: Lot, material: MaterialFactory) {
  const kit = block('Gala Avenue Jimo east', [908, 848], lots, material);
  const { g, finish } = kit;
  const ring = counterclockwise(kit.outline(lot));
  if (ring.length !== 5 || Math.abs(length(ring[1], ring[2]) - 33.29) > .15)
    throw Error('Check the east Jimo Road retail villa and its clipped corner');
  const axis = localFace(0, 0, Math.atan2(ring[1][0] - ring[2][0], ring[2][1] - ring[1][1]));
  const part = (label: string, c: number, metal: number, rough: number, light = 0) =>
    new Members(g, finish(label, c, metal, rough, light));
  const m = {
    pearl: part('Porcelain silver', 0xd3dadb, .38, .34, .128),
    mist: part('Pewter returns', 0x8196a4, .46, .38, .028),
    ink: part('Gunmetal', 0x252e3b, .38, .361),
    bronze: part('Champagne bronze', 0x987658, .58, .41, .12),
    blue: part('River glass', 0x3b5365, .35, .23),
    foyer: part('Storefront', 0x544f44, .21, .28, .138),
    shop: part('Warm interior', 0xe3b67d, .1, .45, .61),
    lamp: part('Recessed light', 0xffdea1, .17, .37, 1.17),
    stone: part('Granite base', 0x696965, .072, .73),
  };
  curtain(m.blue.material, 'laminate');
  curtain(m.foyer.material, 'entrance');
  const plate = (p: Plan, a: number, b: number, c: Members) =>
    g.extrude({ points: p }, a, b - a, c.material);
  const box = (f: Face, c: Members, u: number, v: number, d: number, w: number, h: number, t: number) =>
    panel(g, f, [w, h, t], [u, v, d], c.material);
  const done = () => {
    for (const member of Object.values(m)) member.flush();
    return kit.group();
  };
  return { ring, axis, plate, box, m, done };
}
type Shop = ReturnType<typeof shop>;

function faces(p: Plan, visit: (f: Face, edge: number, span: number) => void) {
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    visit(front(a, b), i, length(a, b));
  });
}

// Keep an actual recess behind the column line. The warm return surfaces
// carry the storefront lighting into street views at grazing incidence.
function display(f: Face, frame: Members, pane: Members, l: number, r: number,
  low: number, top: number, back: number, cell: number, floor: number) {
  const a = f(l, low, back), b = f(r, low, back), c = f(r, top, back), d = f(l, top, back);
  pane.quad(a, b, c, d, cell, floor, cell + 1, floor + 1);
  frame.quad(f(l, low), f(r, low), b, a);
  frame.quad(d, c, f(r, top), f(l, top));
}

function lobby({ ring, plate, box, m }: Shop) {
  const low = scaled(ring, .922);
  plate(scaled(ring, .993), foundation, sill, m.stone);
  plate(scaled(ring, 1.003), transfer - .381, transfer, m.ink);
  faces(low, (f, edge, w) => {
    const n = Math.max(4, Math.round(w / 1.79)), step = w / n;
    const door = edge === 3 || edge === 4;
    const center = door ? edge === 3 ? Math.floor(n * .6) : Math.floor(n / 2) : -4;
    for (let j = 0; j < n; j++) {
      const l = step * (j - n / 2), r = l + step, u = (l + r) / 2;
      const glass = (j + edge * 3) % 7 === 3 ? m.shop : m.foyer;
      display(f, m.bronze, glass, l + .042, r - .042, .07 + edge * .002, 4.961 - edge * .002, -.338, edge * 30 + j, 0);
      box(f, m.ink, l, 2.51, -.182, .109, 4.891, .44);
      box(f, m.bronze, u, 3.76 + edge * .001, -.162, step - .095, .109, .405);
      if (j === center || j === center - 1) {
        box(f, m.bronze, u, 1.943, -.061, step - .118, 3.711, .181);
        box(f, m.ink, u, 1.957, .054, step - .217, 3.561, .1);
        m.foyer.quad(f(l + .169, .296, .107), f(r - .169, .296, .107),
          f(r - .169, 3.663, .107), f(l + .169, 3.663, .107), j, 2, j + 1, 3);
        const handle = u + (j === center ? -1 : 1) * (step * .5 - .292);
        box(f, m.pearl, handle, 1.45, .181, .061, 1.136, .057);
        for (const y of [.942, 1.953]) box(f, m.bronze, handle, y, .126, .043, .047, .14);
      } else if ((j + edge) % 3 === 0) {
        box(f, m.stone, u, .396, -.177, step - .239, .544, .374);
        box(f, m.shop, u, .694, -.133, step - .287, .089, .338);
        box(f, m.bronze, u, 1.135, -.218, step * .394, .865, .219);
        box(f, m.lamp, u, 3.682, -.138, step - .351, .075, .083);
      }
    }
    box(f, m.ink, w / 2 - .018, 2.467, -.169, .143, 4.953, .414);
    box(f, m.bronze, 0, 4.474 + edge * .001, -.123, w - .042, .804, .496);
    box(f, m.lamp, 0, 4.036, .049, w - .272, .091, .094);
    if (door) {
      const x = (center - n / 2) * step, d = edge === 3 ? 2.441 : 1.206;
      box(f, m.ink, x, 3.909, d / 2 - .153, 4.4 * step, .21, d + .192);
      box(f, m.bronze, x, 3.91, d - .064, 4.46 * step, .142, .132);
      for (let k = -3; k <= 3; k++)
        box(f, m.lamp, x + k * .556 * step, 3.791, d / 2, .09, .043, d - .457);
      box(f, m.stone, x, -.162, .564, 2.22 * step, .596, 1.304);
    }
  });
}

// Facade cassettes, not stripes painted over a single glass box. The
// alternating rows of long silver pieces turn the north corner and stop
// at the recessed mechanical return beside the bank forecourt.
function screens({ ring, m, box, plate }: Shop) {
  const glass = scaled(ring, .991);
  plate(scaled(ring, .996), middle - .247, middle + .093, m.ink);
  plate(scaled(ring, .998), roof - .264, roof, m.mist);
  const sequence = [0, 1, 0, 2, 1, 0, 3, 0, 2, 0, 1, 2, 0];
  faces(glass, (f, i, w) => {
    const n = Math.round(w / 1.301), step = w / n;
    for (const row of [0, 1]) {
      const y = row ? middle : transfer;
      const cladding = i === 0 || i === 1 || i === 4;
      for (let j = 0; j < n; j++) {
        const l = (j - n / 2) * step, u = l + .5 * step;
        const k = sequence[(j * 3 + 2 * i + row * 4) % sequence.length];
        const pane = (i * 4 + j + row * 3) % 11 === 2 ? m.shop : m.blue;
        display(f, m.ink, pane, l + .027, l + step - .027, y - .036 + i * .001, y + 4.396 - i * .001,
          -.244, 41 * i + j, row + 1);
        const a = l - .032, b = l + .066, lo = y - .06, hi = y + 4.42;
        m.ink.quad(f(a, lo, -.28), f(a, lo, .074), f(a, hi, .074), f(a, hi, -.28));
        m.ink.quad(f(b, lo, .074), f(b, lo, -.28), f(b, hi, -.28), f(b, hi, .074));
        m.ink.quad(f(a, lo, .074), f(b, lo, .074), f(b, hi, .074), f(a, hi, .074));
        if (k || cladding) {
          const color = k === 3 ? m.mist : k === 1 || k === 2 ? m.pearl : m.ink;
          const d = k === 1 ? .159 : k === 2 ? .102 : .075;
          const h = step * [.084, .2415, .36, .4325][k], front = 2 * d + .16;
          const l = u - h, r = u + h, top = y + 4.42;
          color.quad(f(l, lo, front), f(r, lo, front), f(r, top, front), f(l, top, front));
          color.quad(f(l, lo, -.263), f(l, lo, front), f(l, top, front), f(l, top, -.263));
          color.quad(f(r, lo, front), f(r, lo, -.263), f(r, top, -.263), f(r, top, front));
        }
        if ((j + row) % 6 === 3)
          box(f, m.bronze, u, y + .712, -.216, step - .094, .109, .162);
      }
      box(f, m.ink, w / 2 - .046, y + 2.148, -.124, .13, 4.485, .37);
      box(f, m.ink, 0, y + 4.392 + i * .001, -.064, w - .083, .238, .496);
    }
    box(f, m.pearl, 0, 5.163, .12, w - .188, .133, .161);
    box(f, m.mist, 0, 9.737, .151, w - .135, .104, .282);
    box(f, m.ink, 0, 14.481 - i * .001, -.164, w - .036, .724, .523);
    box(f, m.pearl, 0, 14.816 - i * .001, -.13, w - .186, .092, .638);
    if (i === 3 || i === 4)
      box(f, m.lamp, 0, 5.087, .154, w - .334, .058, .111);
  });
}

// A transverse maintenance walk divides the two equipment banks seen
// from above. Keep it open between the discharge boxes and service door.
function plant({ axis, m, box }: Shop) {
  const unit = (u: number, v: number, w: number, d: number) => {
    box(axis, m.ink, u, 14.495, v, w + .24, .24, d + .264);
    box(axis, m.mist, u, 15.227, v, w, 1.394, d);
    box(axis, m.pearl, u, 15.944, v, w + .079, .132, d + .102);
    for (let i = 0; i < 5; i++)
      box(axis, m.ink, u, 14.814 + i * .206, v - d / 2, w - .208, .116, .121);
    m.ink.strut(axis(u, 15.991, v), axis(u, 16.124, v), 1.468, 14);
    const rim = (i: number) => {
      const a = i * Math.PI / 7;
      return axis(u + .734 * Math.cos(a), 16.018, v + .734 * Math.sin(a));
    };
    for (let i = 0; i < 14; i++)
      m.ink.triangle(axis(u, 16.018, v), rim(i + 1), rim(i));
    for (let i = -3; i <= 3; i++)
      box(axis, m.stone, u + i * .181, 16.025, v, .112, .061, 1.29 - .049 * i * i);
  };
  for (const x of [-7.6, -3.6, .4, 4.4]) {
    unit(x, 13.29, 3.115, 2.54);
    unit(x, -5.16, 3.117, 2.53);
  }
  box(axis, m.stone, 2.342, 15.618, -10.406, 5.86, 2.503, 4.226);
  box(axis, m.pearl, 2.342, 16.861, -10.406, 6.126, .216, 4.492);
  box(axis, m.ink, 3.475, 15.521, -8.28, 1.345, 2.163, .137);
  for (const z of [-2, 10]) {
    box(axis, m.mist, -1.46, 14.872, z, 16.14, .936, 1.101);
    for (let i = 0; i < 10; i++)
      box(axis, m.pearl, -8.625 + i * 1.566, 14.929, z, .121, .927, 1.177);
  }
  for (const x of [-10.541, 7.785])
    box(axis, m.ink, x, 14.649, 5, .543, .631, 26.342);
}

export const bankAE07: ShanghaiSite = {
  key: 'bankAE07',
  ways: [lot],
  build(lots, material) {
    const site = shop(lots, material);
    lobby(site);
    screens(site);
    plant(site);
    return site.done();
  },
};
