import { block, length, localFace, type Face } from './space-shanghai-block';
import { box, lobby, north, platform, signs } from './space-shanghai-bund-marina-centre-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// JIC Books, 18 Gongping Road, Building 8. The 2017 Shanghai Navi exterior
// photographs (821415/821416) and the August 2024 street view show planting
// against the glazed entrance. Sizes and leaf profiles are estimates using
// the existing 2.011 m door opening and its vertical sign as scale references.
// https://www.shanghainavi.com/shop/402/
// https://ameblo.jp/longlai/entry-12864136044.html
// https://www.sohu.com/a/555649246_121123804
const building = 1318770895;
const jamb = 2.011 / 2, sign = -4.713;

// The front of each leaf curves over a raised midrib. The lower surface
// closes it across the edges so the foliage also reads from the pavement.
function foliage(f: Face, x: number, z: number, phase: number, dark: Members, light: Members) {
  for (let i = 0; i < 11; i++) {
    const angle = phase + i * 2.4, c = Math.cos(angle), s = Math.sin(angle);
    const span = .084 + .023 * i + .022 * Math.sin(3 * angle);
    const rise = .484 - .027 * i + .067 * Math.sin(2 * angle);
    const width = .038 + .012 * Math.cos(angle);
    const point = (t: number, side: number, fold: number) => {
      const u = span * t, v = side * width;
      const y = platform + .385 + rise * t + (.083 + i * .006) * Math.sin(Math.PI * t);
      return f(x + c * u - s * v, y + fold, z + s * u + c * v);
    };
    const stem = point(0, 0, 0), tip = point(1, 0, 0);
    const a = point(.41, 1, 0), b = point(.41, 0, .018), d = point(.41, -1, 0);
    const p = point(.74, .72, 0), q = point(.74, 0, .011), r = point(.74, -.72, 0);
    const face = i % 3 ? light : dark;
    face.triangle(stem, a, b);
    face.quad(a, p, q, b);
    face.triangle(p, tip, q);
    dark.triangle(stem, b, d);
    dark.quad(b, q, r, d);
    dark.triangle(q, tip, r);
    dark.triangle(stem, d, a);
    dark.quad(d, r, p, a);
    dark.triangle(r, tip, p);
  }
}

function planter(f: Face, centre: number, width: number, stone: Members, shadow: Members,
  dark: Members, light: Members) {
  // The storefront's flat landing ends at an angled joint with the street
  // ramp. Keep the planting tight to the wall, behind the pedestrian route.
  const z = .597;
  box(shadow, centre, platform + .033, z, width - .126, .078, .496, f);
  box(stone, centre, platform + .209, z, width - .02, .312, .596, f);
  box(shadow, centre, platform + .377, z, width - .042, .032, .581, f);
  for (const side of signs) {
    box(stone, centre, platform + .412, z + side * .278, width, .071, .066, f);
    box(stone, centre + side * (width / 2 - .033), platform + .412, z, .066, .071, .486, f);
  }
  const count = Math.round((width - .28) / .217);
  for (let i = 0; i < count; i++) {
    const x = centre + (width - .38) * (i / (count - 1) - .5);
    foliage(f, x, z + .109 * Math.sin(i * 2.92 + centre), centre + i * 1.71, dark, light);
  }
}

function threshold(f: Face, stone: Members, shadow: Members) {
  // The apron in forecourt() is 60 mm below the shop. A bevel bridges
  // that difference, ending below the parked door leaves at both jambs.
  const half = jamb - .006, run = .49;
  // The three grip inserts share the stone's edges and the same gradient.
  // Return both ends just inside the existing floor slabs.
  const cuts = [-.003, .298, .312, .343, .357, .388, .402, run + .003];
  const rows = cuts.map(d => {
    const y = lobby - .001 + (platform - lobby) * d / run;
    return [f(-half, y, d), f(half, y, d), f(-half, platform - .01, d), f(half, platform - .01, d)];
  });
  for (let i = 1; i < rows.length; i++) {
    const [l, r, a, b] = rows[i - 1], [u, v, c, e] = rows[i];
    const top = i % 2 ? stone : shadow;
    top.quad(l, u, v, r);
    stone.quad(a, c, u, l);
    stone.quad(b, r, v, e);
    stone.quad(a, b, e, c);
  }
  const [l, r, a, b] = rows[0], [u, v, c, e] = rows[rows.length - 1];
  stone.quad(a, l, r, b);
  stone.quad(c, e, v, u);
}

// A single stepped section connects the gasket to the collar. The back
// seats in the sliding glass and the front cap meets the square pull stem.
function escutcheon(f: Face, x: number, y: number, steel: Members, shadow: Members) {
  const ring = (i: number) => {
    const t = i * Math.PI / 5;
    const point = (r: number, d: number) => f(x + r * Math.cos(t), y + r * Math.sin(t), d);
    return [point(.0535, .132), point(.0535, .155), point(.0445, .155), point(.0445, .187)];
  };
  for (let i = 0; i < 10; i++) {
    const [a, b, c, d] = ring(i), [p, q, r, s] = ring((i + 1) % 10);
    shadow.triangle(f(x, y, .132), p, a);
    shadow.quad(a, p, q, b);
    shadow.quad(b, q, r, c);
    steel.quad(c, r, s, d);
    steel.triangle(f(x, y, .187), d, s);
  }
}

function fittings(f: Face, steel: Members, shadow: Members) {
  // centre-arrival.entry() supplies both sliding panes, handles and the
  // illuminated head. Fit shoes, back seals and pull escutcheons to them.
  const head = lobby + 2.582;
  for (const side of signs) {
    const x = side * (jamb + .457);
    box(steel, x, lobby + .062, .141, .792, .098, .067, f);
    box(shadow, x, lobby + .122, .14, .778, .022, .053, f);
    box(steel, x, head - .061, .139, .795, .093, .077, f);
    box(shadow, x + side * .394, (lobby + head) / 2, .143, .025, head - lobby - .088, .039, f);
    box(steel, side * 1.622, head + .102, .145, .557, .184, .197, f);
    for (const h of [.565, 1.928]) {
      escutcheon(f, side * (jamb + .224), lobby + h, steel, shadow);
    }
    // The existing characters, red mark and luminance stay untouched.
    const cy = lobby + 6.789 - 1.664;
    box(steel, sign + side * .612, cy, .044, .022, 4.886, .092, f);
    box(steel, sign, cy + side * 2.454, .045, 1.244, .021, .093, f);
  }
}

export const jiayuStreet: ShanghaiSite = {
  key: 'bundMarinaCentreBookshopEntry',
  ways: [],
  requires: [building],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jiayu JIC Books street entrance', [552.46, 108.53], lots, material);
    const survey = outline(building);
    if (survey.length !== 16 || Math.abs(length(survey[0], survey[1]) - 23.91) > .2 ||
        Math.abs(survey[9][0] - 24.94) > .01) throw Error('Review Jiayu north portal alignment');
    const [a, b] = survey;
    const bearing = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const [x, , z] = localFace(0, 0, bearing)(17.637, 0, north);
    const door = localFace(x, z, bearing + Math.PI);
    const stone = new Members(g, finish('Honed grey stone', 0x848483, .12, .59, .065));
    const shadow = new Members(g, finish('Dark recesses', 0x252a2b, .16, .58, .044));
    const steel = new Members(g, finish('Satin steel', 0xb6bec0, .55, .31, .102));
    const dark = new Members(g, finish('Leaf undersides', 0x305939, .01, .74, .058));
    const light = new Members(g, finish('Leaf blades', 0x729840, .02, .62, .087));
    planter(door, sign, 1.845, stone, shadow, dark, light);
    planter(door, 3.148, 1.426, stone, shadow, dark, light);
    threshold(door, stone, shadow);
    fittings(door, steel, shadow);
    for (const batch of [stone, shadow, steel, dark, light]) batch.flush();
    return group();
  },
};
