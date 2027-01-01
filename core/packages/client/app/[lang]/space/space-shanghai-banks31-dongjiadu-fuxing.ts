import type { Material } from 'three';
import { lobby } from './space-shanghai-banks31-dongjiadu-fuxing-foyer';
import { officeBlock, officeKey, offices, southKey } from './space-shanghai-banks31-dongjiadu-fuxing-plan';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { block, counterclockwise, front, length, planPoint, sides, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// The six Fuxing offices are across Waima Road from the sheds. Two towers
// face South Zhongshan Road, four stand on asymmetric riverside bases.
// The office plates stop short of the triangular extensions to the south.
// https://www.gzw.sh.gov.cn/shgzw_zxzx_xxjb/20150629/0054-52163.html
// https://imagecloud.thepaper.cn/thepaper/image/268/51/728.jpg
type Site = ReturnType<typeof block>;
function finishes({ g, finish }: Site) {
  const paint = (m: Material) => new Members(g, m);
  return {
    striped: paint(curtain(finish('Shade glass', 0x415764, .366, .18, .001), 'laminate')),
    blue: paint(curtain(finish('Night blue', 0x303f53, .37, .16, .001), 'bluecap')),
    lobby: paint(curtain(finish('Foyer', 0x486573, .32, .2, .001), 'entrance')),
    // These short piers have local door lights. The high-rise ashlar
    // shader adds an unrelated cool uplight across the whole wall.
    ashlar: paint(exteriorFinish(finish('Buff stone', 0xddcfb9, .052, .733, .044), 'cladding')),
    brass: paint(finish('Brass pulls', 0x956a3d, .486, .304, .145)),
    metal: paint(exteriorFinish(finish('Dark steel', 0x212834, .416, .327, .082), 'aluminium')),
    pewter: paint(finish('Silver shades', 0xbec9ce, .411, .302, .187)),
    service: paint(exteriorFinish(finish('Service grilles', 0x4e575e, .313, .437, .062), 'louvre')),
    rail: paint(curtain(finish('Glass rail', 0x778e9b, .251, .172, .126), 'pleat')),
    light: paint(finish('Warm soffits', 0xffdfab, .053, .465, 1.156)),
  };
}

type Paint = ReturnType<typeof finishes>;

function endScreen(m: Paint, e: Face, span: number, y: number, pitch: number) {
  const left = -span / 2, right = span / 2, opening = Math.min(5.33, span * .205);
  const split = right - opening, top = y + 10 * pitch;
  sheet(m.striped, e, y, y + 10 * pitch, left, right, 0, 0, 2, 17, 12);
  for (let j = 0; j < 6; j++) {
    const x = left + .24 + j * (span - opening - .48) / 5;
    jamb(m.metal, e, x, y, top, .158, .267);
  }
  // Four projecting sunshades per storey. Narrow balconies are stacked
  // beside the screen on both short ends and wrap onto the long face.
  for (let i = 0; i < 40; i++) {
    const h = y + i * pitch / 4, edge = i % 4 ? .171 : .327;
    const d = i % 4 ? .525 : .628;
    sheet(m.pewter, e, h, h + edge, left, split, d);
    m.metal.quad(e(left, h + edge, d), e(split, h + edge, d),
      e(split, h + edge + .113), e(left, h + edge + .113));
    m.metal.quad(e(left, h + .078), e(split, h + .078), e(split, h, d), e(left, h, d));
    m.metal.quad(e(left, h + .078), e(left, h, d), e(left, h + edge, d), e(left, h + edge + .113));
  }
  for (let i = 0; i < 10; i++) {
    const h = y + i * pitch, l = split + .163, centre = right - opening / 2;
    box(m.metal, centre, h + .061, .59, opening + .186, .268, 1.295, e);
    panel(m.pewter, centre, h + .11, 1.251, opening, .143, e);
    sheet(m.rail, e, h + .149, h + 1.23, l, right - .155, 1.146, 0, 0, 4, 1);
    panel(m.pewter, centre, h + 1.22, 1.178, opening - .284, .083, e);
    for (let j = 0; j <= 4; j++)
      panel(m.pewter, l + j * (opening - .318) / 4, h + .68, 1.179, .048, 1.079, e);
    for (const x of [l, right - .155])
      m.pewter.strut(e(x, h + 1.22), e(x, h + 1.22, 1.179), .061);
    for (const s of both) panel(m.metal, centre + s * 1.24, h + 2.225, .073, .115, 4.286, e);
  }
  box(m.metal, split, y + pitch * 5, .628, .311, pitch * 10, 1.304, e);
  box(m.metal, right - .085, y + pitch * 5, .162, .227, pitch * 10, .433, e);
}

function broadside(m: Paint, f: Face, w: number, y: number, pitch: number) {
  const n = Math.round(w / 2.81), top = y + 10 * pitch;
  sheet(m.blue, f, y, top, -w / 2, w / 2, 0, 0, 2, 2 * n, 12);
  for (let j = 0; j < n; j++) {
    const u = (j / n - .5) * (w - .43);
    sheet(m.metal, f, y, top, u - .212, u + .212, .29);
    m.metal.quad(f(u - .212, y), f(u - .212, y, .29), f(u - .212, top, .29), f(u - .212, top));
    m.metal.quad(f(u + .212, y, .29), f(u + .212, y), f(u + .212, top), f(u + .212, top, .29));
    panel(m.service, u + .108, (y + top) / 2, .312, .072, top - y, f);
  }
  for (let i = 1; i < 10; i++) panel(m.metal, 0, y + pitch * i, .062, w, .293, f);
  const centre = y + 4.46 * pitch;
  sheet(m.service, f, centre - .733, centre + .719, -w * .233, w * .233, .376);
  panel(m.metal, 0, centre + .779, .407, w * .481, .17, f);
}

function riser(m: Paint, f: Face, x: number, z: number, roof: number, r: number) {
  const point = (j: number, radius: number, up: number) =>
    f(x + radius * Math.cos(j * Math.PI / 6), roof + up, z + radius * Math.sin(j * Math.PI / 6));
  const centre = f(x, roof - .04, z);
  for (let j = 0; j < 12; j++) {
    m.metal.triangle(centre, point(j + 1, r, -.041), point(j, r, -.041));
    m.pewter.quad(point(j, r, -.041), point(j + 1, r, -.041),
      point(j + 1, .88 * r, -.014), point(j, .88 * r, -.014));
  }
  for (const s of both)
    m.service.strut(f(x - r * .746, roof - .024, z + s * .335 * r),
      f(x + r * .746, roof - .024, z + s * .335 * r), .041);
}

function rooftop(m: Paint, f: Face, w: number, d: number, y: number, roof: number) {
  const h = roof - y;
  box(m.metal, 0, y + .293, 0, w + .29, .617, d + .163, f);
  box(m.service, .038 * w, y + .483 * h, 0, .733 * w, h * .813, d * .787, f);
  box(m.pewter, .038 * w, y + .908 * h, 0, .745 * w, h * .062, d * .796, f);
  for (const s of both) {
    box(m.metal, 0, y + .971, s * (d / 2 - .043), w + .144, .797, .182, f);
    box(m.pewter, 0, y + 1.376, s * (d / 2 - .043), w + .231, .124, .235, f);
    box(m.metal, s * (w / 2 - .024), y + .979, 0, .164, .829, d + .089, f);
    for (let j = 0; j <= 8; j++)
      box(m.metal, w * ((j / 8 - .5) * .727 + .038), y + h * .488, s * d * .394,
        .133, h * .766, .204, f);
  }
  for (let j = -1; j <= 1; j++) {
    const x = w * (j * .201 + .034);
    box(m.metal, x, roof - .274, d * .143, .18 * w, .263, d * .293, f);
    for (let p = 0; p < 8; p++)
      box(m.service, x, roof - .123, d * (.019 + p * .0355), .171 * w, .104, .253, f);
    box(m.service, x, roof - .251, -d * .163, .173 * w, .329, d * .159, f);
    for (const s of both) riser(m, f, x + s * .041 * w, -d * .163, roof, Math.min(1.636, .036 * w));
  }
}

function cluster(key: string, anchor: Point): ShanghaiSite {
  const members = offices.filter(row => officeBlock(row) === key);
  return {
    key,
    ways: members.map(([way]) => way),
    build(lots, material, font) {
      const k = block(key === southKey ? 'Fuxing offices south' : 'Fuxing offices', anchor, lots, material);
      const m = finishes(k);
      for (const [way, road, depth, roof] of members) {
        const p = counterclockwise(k.outline(way));
        const west = road === 'west';
        // The northern run is the longest eastbound edge, including the
        // closing segment on way/859488828. Its start index varies by lot.
        const eastward = p.map(([x], i) => p[(i + 1) % p.length][0] - x);
        const edge = eastward.indexOf(Math.max(...eastward));
        const a = p[edge], b = p[(edge + 1) % p.length], w = length(a, b) - (west ? .883 : 2.035);
        const f = turn(front(b, a), 0, depth / 2 + .409, 0);
        const ring: Point[] = [
          planPoint(f, -w / 2, -depth / 2), planPoint(f, w / 2, -depth / 2),
          planPoint(f, w / 2, depth / 2), planPoint(f, -w / 2, depth / 2),
        ];
        const base = west ? 9.749 : 9.241, pitch = (roof - 5.96 - base) / 10;
        k.g.extrude({ points: p }, -.355, .581, m.ashlar.material);
        sides(p, (l, r, i, span) => lobby(k.g, font, m, front(l, r), span, base - .29,
          i === (west ? 0 : edge), way === 858839018 && i === 3, !west && i === (edge + 1) % p.length));
        k.g.extrude({ points: p }, base - .29, .29, m.metal.material);
        sides(ring, (l, r, i, span) => {
          if (i % 2) endScreen(m, front(l, r), span, base, pitch);
          else broadside(m, front(l, r), span, base, pitch);
        });
        rooftop(m, f, w, depth, roof - 5.96, roof);
      }
      for (const b of Object.values(m)) b.flush();
      return k.group();
    },
  };
}

export const fuxingSite = cluster(officeKey, [275, 3814]);
export const fuxingSouth = cluster(southKey, [356, 3982]);
