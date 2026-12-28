import { between, block, length, localFace, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { box, foot, pair, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheetMetal } from './space-shanghai-masonry';
import { Members } from './space-shanghai-tower-members';

// Hiba Academy Shanghai (formerly Huili School), west wing at Wenle and Linyao Roads.
// https://www.openstreetmap.org/way/863174863
// https://www.dlrgroup.com/work/huili-international-school-ch/
// DLR photos N31 and N26 locate the grass roofs and the lower gate wing.
// N15 shows the west court stair, N24 the dark upper rooms at dusk.
// The six teaching levels belong to the separate north block. The west
// return has two, with estimated sill depths and west-facing bay spacing.
const way = 863174863;
// block() places the origin at -0.65 m, street grade is -1.0 m.
const footing = -.47, upper = 4.65, eaves = 9.3;

function wing(lots: Lot, material: MaterialFactory) {
  const p = lots.get('way/' + way)!.points;
  const { g, group, outline, finish } = block('Hiba Academy Shanghai West Wing', between(p[1], p[5], .5), lots, material);
  const ring = outline(way);
  const [sx, sz] = ring[2], [ex, ez] = ring[1];
  const street = localFace(sx, sz, Math.atan2(ez - sz, ex - sx));
  const x = (i: number) => ((ring[i][0] - sx) * (ex - sx) + (ring[i][1] - sz) * (ez - sz)) / length(ring[1], ring[2]);
  const width = length(ring[1], ring[2]), side = x(5), court = x(6);
  const bend = -length(ring[0], ring[1]), back = bend - length(ring[6], ring[7]);
  // P03 owns the gate posts. The inner terminus of the quarter circle
  // lands on the western post, 4.89 m back from the OSM street corner.
  const radius = 4.89;
  const gate = (t: number, inset = 0): Point =>
    [width - (radius + inset) * Math.cos(t), -(radius + inset) * Math.sin(t)];
  const arc = Array.from({ length: 21 }, (_, i) => gate((20 - i) * Math.PI / 40));
  const plan: Plan = [[0, 0], [0, bend], [side, bend], [side, back],
    [court, back], [court, bend], [width, bend], ...arc];
  const south = (z: number): Face => (u, y, v = 0) => street(u, y, z + v);
  const north = (z: number): Face => (u, y, v = 0) => street(-u, y, z - v);
  const west = (x: number): Face => (u, y, v = 0) => street(x - v, y, u);
  const east = (x: number): Face => (u, y, v = 0) => street(x + v, y, -u);
  const m = {
    brick: new Members(g, exteriorFinish(finish('Russet facing brick', 0xa35743, .028, .76, .112), 'brick')),
    stone: new Members(g, exteriorFinish(finish('Ivory stone trim', 0xe6d9c1, .053, .62, .121), 'cladding')),
    slate: new Members(g, sheetMetal(finish('Standing seam zinc', 0x47535b, .38, .37, .043))),
    iron: new Members(g, finish('Bronze sash and railings', 0x29363c, .43, .365, .025)),
    shade: new Members(g, finish('Deep blue rooms', 0x233444, .25, .34, .042)),
    glass: new Members(g, architecturalGlass(finish('Low iron glazing', 0x84a5b2, .31, .17, .001))),
    warm: new Members(g, finish('Warm desk lamps', 0xffc987, .017, .47, .74)),
    cool: new Members(g, finish('Entry luminaires', 0xe3f4ff, .04, .37, 1.32)),
    grass: new Members(g, bedding(finish('Planted roof', 0x678345, .016, .87, .047))),
    leaf: new Members(g, bedding(finish('Clipped hedging', 0x384f30, .021, .86, .035))),
  };
  const floor = (mat: Members, shape: Plan, lo: number, hi: number) =>
    g.extrude({ points: shape.map(([u, v]) => planPoint(street, u, v)) }, lo, hi - lo, mat.material);
  floor(m.stone, plan, footing, foot + .065);
  floor(m.brick, plan, upper - .17, upper);
  return { m, group, floor, street, south, north, west, east, width, side, back, bend, court, gate, radius };
}
type Wing = ReturnType<typeof wing>;
type Paint = Wing['m'];
type Opening = [centre: number, width: number, kind?: 'door' | 'vent' | 'warm' | 'cool'];

function openingLevels(level: number, kind: Opening[2]) {
  const sill = level + (kind === 'door' ? .46 : level === upper ? .51 : 1.02);
  const head = level + (level === upper ? 3.47 : 3.54);
  return { sill, head };
}

// Each light has a recessed back, separate transom and a pane in front.
// The tall fixed windows have a spandrel below the opening lights.
function sash(m: Paint, f: Face, [x, width, kind]: Opening, level: number) {
  const door = kind === 'door', upperFloor = level === upper;
  const a = x - width / 2, b = x + width / 2;
  const { sill, head } = openingLevels(level, kind);
  const depth = door ? -.4 : -.22;
  if (kind === 'vent') {
    pane(m.iron, f, a, b, sill, head, -.14);
    reveal(m.brick, f, a, b, sill, head, -.15);
    for (let i = 0; i < 17; i++) {
      const y = sill + .14 * i;
      m.slate.quad(f(a, y, -.022), f(b, y, -.022), f(b, y + .092, -.125), f(a, y + .092, -.125));
    }
    return;
  }
  reveal(m.brick, f, a, b, sill, head, -.79);
  const lit = kind === 'cool' || door ? m.cool : kind === 'warm' ? m.warm : m.shade;
  pane(lit, f, a, b, sill, head, -.78);
  if (lit !== m.shade) {
    pane(m.shade, f, a, b, sill, sill + (door ? .19 : .55), -.62);
    const blind = x > 0 ? .19 : .41;
    pane(m.stone, f, a, a + width * blind, sill, head - .49, -.52);
    pane(m.iron, f, a, b, head - .81, head - .73, -.59);
  }
  pane(m.glass, f, a, b, sill, head, depth);
  const z = depth + .022;
  for (const u of [a + .038, x, b - .038]) {
    m.iron.strut(f(u, sill, z), f(u, head, z), .074);
  }
  for (const y of [sill + .042, head - .68, head - .036]) {
    m.iron.strut(f(a, y, z), f(b, y, z), .078);
  }
  if (door) {
    for (const s of pair) {
      box(m.stone, f, x + .113 * s, sill + 1.08, z + .08, .036, .72, .045);
    }
  } else {
    if (upperFloor) {
      pane(m.slate, f, a + .066, b - .066, sill + .051, sill + .58, z - .014);
      box(m.iron, f, x, sill + .585, z, width, .066, .086);
    } else {
      for (const s of pair) box(m.stone, f, x + s * (width / 2 + .083), head - .72, .03, .19, .137, .19);
    }
    box(m.stone, f, x, sill - .083, -.043, width + .24, .18, .373);
  }
  box(m.stone, f, x, head + .144, .014, width + .43, .297, .242);
  box(m.stone, f, x, head + .028, .093, width + .216, .07, .158);
}

function elevation(m: Paint, f: Face, a: number, b: number, level: number, openings: Opening[]) {
  const top = level === upper ? eaves : upper;
  const bottom = level === upper ? level : foot + .064;
  let left = a;
  for (const opening of openings) {
    const [x, w, kind] = opening;
    const l = x - w / 2, r = x + w / 2;
    const { sill, head } = openingLevels(level, kind);
    pane(m.brick, f, left, l, bottom, top);
    if (sill > bottom) pane(m.brick, f, l, r, bottom, sill);
    pane(m.brick, f, l, r, head, top);
    sash(m, f, opening, level);
    left = r;
  }
  pane(m.brick, f, left, b, bottom, top);
  const mid = (a + b) / 2;
  box(m.stone, f, mid, top - .09, .03, b - a + .045, .188, .195);
  if (level !== upper) box(m.stone, f, mid, foot + .214, .016, b - a, .36, .097);
}

function pilasters(m: Paint, f: Face, axes: number[], lo: number, hi: number) {
  for (const x of axes) {
    box(m.brick, f, x, (lo + hi) / 2, .079, .66, hi - lo, .19);
    for (const side of pair) box(m.brick, f, x + side * .249, (lo + hi) / 2, .181, .124, hi - lo - .16, .084);
    box(m.stone, f, x, hi - .067, .093, .79, .151, .345);
    if (lo === foot) box(m.stone, f, x, lo + .234, .089, .743, .492, .282);
  }
}

function walls(k: Wing) {
  const { m, street, south, north, west, east, width, side, bend, back, court, radius } = k;
  // Five upper south windows, with the lower facade projecting towards
  // Linyao Road. The two green terraces sit on different levels.
  elevation(m, street, 0, width - radius, foot, [
    [2.13, 1.3], [5.58, 1.31], [9.16, 1.79, 'door'], [12.63, 1.64, 'warm'],
    [16.09, 1.3], [19.61, 1.31], [22.11, 1.12],
  ]);
  pilasters(m, street, [.42, 3.76, 7.32, 17.85, width - radius - .42], foot, upper);
  elevation(m, south(-4.85), side, court, upper, [
    [2.39, 1.29], [5.92, 1.3], [9.17, 1.46, 'warm'], [12.04, 1.28], [14.97, 1.54],
  ]);
  pilasters(m, south(-4.85), [.69, 4.05, 7.63, court - .42], upper, eaves);
  const streetSide = west(side);
  elevation(m, west(0), bend, 0, foot, [[-8.37, 1.36], [-5.55, 1.41], [-2.37, 1.41, 'warm']]);
  pane(m.brick, north(bend), -side, 0, foot, upper);
  elevation(m, streetSide, back, bend, foot, [
    [-26.07, 1.29], [-23.11, 1.31, 'warm'], [-20.22, 1.27],
    [-17.25, 1.41], [-14.41, 1.43, 'cool'], [-11.89, 1.18],
  ]);
  elevation(m, streetSide, back, -4.85, upper, [
    [-26.07, 1.29], [-23.11, 1.31], [-20.22, 1.27], [-17.25, 1.41, 'warm'],
    [-14.41, 1.43], [-11.89, 1.18], [-8.94, 1.42], [-6.47, 1.19],
  ]);
  pilasters(m, streetSide, [back + .43, -21.64, -15.83, -10.52], foot, eaves);
  pilasters(m, west(0), [-9.72, -4.1, -.43], foot, upper);
  pilasters(m, streetSide, [-5.29], upper, eaves);

  // Court side from DLR N15. The stair glazing sits over a double door,
  // next to a recessed vent, with paired windows to the north.
  const courtyard = east(court);
  elevation(m, courtyard, -bend, -back, foot, [
    [12.53, 1.87, 'vent'], [16.68, 1.94, 'door'], [21.06, 1.33, 'cool'],
    [23.72, 1.31, 'cool'], [26.27, 1.25],
  ]);
  elevation(m, courtyard, 4.85, -back, upper, [
    [6.67, 1.19], [9.35, 1.17], [12.53, 1.29], [16.68, 1.94, 'warm'],
    [21.06, 1.31], [23.72, 1.31], [26.27, 1.25],
  ]);
  pilasters(m, courtyard, [10.73, 14.41, 18.84, 25.08, -back - .43], foot, eaves);
  box(m.slate, courtyard, 16.68, 4.59, .032, 1.92, 1.72, .118);
  box(m.iron, courtyard, 16.68, 4.56, .112, .064, 1.71, .056);
  const rear = north(back);
  for (const level of [foot, upper]) {
    elevation(m, rear, -court, -side, level, [
      [-16.08, 1.14], [-8.62, 1.37], [-5.43, 1.37, level === foot ? 'warm' : undefined], [-2.35, 1.37],
    ]);
  }
  elevation(m, north(bend), -width, -court, foot, [
    [-26.89, 1.33], [-24.46, 1.35, 'warm'], [-21.97, 1.32], [-19.43, 1.32],
  ]);
  elevation(m, east(width), radius, -bend, foot, [[6.68, 1.31], [8.94, 1.04, 'door']]);
}

// A seamed metal skirt surrounds a planted terrace. The standing seams
// follow the rake up to the inboard edge, including the two hip joints.
function roofs(k: Wing) {
  const { m, street, south, north, east, west, court, width, radius, side, bend, back, floor, gate } = k;
  const skirt = (f: Face, start: number, end: number) => {
    const left = start - .085, right = end + .085, rise = eaves + 1.58;
    const low = (t: number) => f(left + (right - left) * t, eaves, .085);
    const high = (t: number) => f(left + .52 + (right - left - 1.04) * t, rise, -.435);
    m.slate.quad(low(1), high(1), high(0), low(0));
    const seams = Math.round((end - start) / .51);
    for (let i = 0; i < seams; i++) m.iron.strut(low(i / seams), high(i / seams), .043);
    m.iron.strut(high(0), high(1), .097);
    const span = end - start;
    box(m.brick, f, (start + end) / 2, eaves + .75, -.543, span - .85, 1.51, .186);
    box(m.stone, f, (start + end) / 2, rise - .048, -.54, span - .83, .082, .235);
    box(m.stone, f, (start + end) / 2, eaves - .281, .047, span + .15, .2, .176);
  };
  const lawn: Plan = [[side, back], [court, back], [court, -4.85], [side, -4.85]];
  floor(m.stone, lawn, eaves - .164, eaves + .023);
  box(m.grass, street, (court + side) / 2, eaves + .096, (back - 4.85) / 2,
    court - side - 1.12, .186, -back - 5.97);
  skirt(south(-4.85), side, court);
  skirt(north(back), -court, -side);
  skirt(east(court), 4.85, -back);
  skirt(west(side), back, -4.85);
  // Short vent hoods flank the stair bulkhead at the north end of the lawn.
  box(m.brick, street, 12.52, eaves + .86, back + 1.73, 3.16, 1.68, 2.62);
  box(m.stone, street, 12.52, eaves + 1.734, back + 1.73, 3.3, .176, 2.73);
  for (const x of [10.3, 14.74]) {
    box(m.slate, street, x, eaves + .423, back + 2.14, .91, .62, 1.31);
    for (let i = 0; i < 6; i++) box(m.iron, street, x, eaves + .765, back + 1.69 + .18 * i, .84, .086, .067);
  }
  for (const s of pair) {
    const x = s < 0 ? side + 1.04 : court - 1.04;
    box(m.leaf, street, x, eaves + .297, -16.27, .69, .27, 20.14);
  }

  const curve = Array.from({ length: 21 }, (_, i) => gate((20 - i) * Math.PI / 40, .22));
  floor(m.grass, [[.16, -.2], [.16, -4.91], [court + .05, -4.91],
    [court + .05, bend + .12], [width - .15, bend + .12], ...curve], upper, upper + .103);
  const parapet = (f: Face, start: number, end: number) => {
    const mid = (start + end) / 2, span = end - start;
    box(m.brick, f, mid, upper + .45, -.14, span, .91, .28);
    box(m.stone, f, mid, upper + .981, -.135, span + .012, .186, .431);
  };
  parapet(street, 0, width - radius);
  parapet(east(width), radius, -bend);
  parapet(north(bend), -width, -court);
  parapet(west(0), -4.85, 0);
  box(m.leaf, street, 10.28, upper + .225, -.72, 19.42, .29, .58);
}

function curvedWall({ m, gate, width, radius, floor, street }: Wing) {
  const arc = (inset: number) => Array.from({ length: 21 }, (_, i) => gate(i * Math.PI / 40, inset));
  const band = (surface: Members, lo: number, hi: number, offset: number, depth: number) =>
    floor(surface, [...arc(-offset), ...arc(depth).reverse()], lo, hi);
  band(m.brick, foot, upper + .92, 0, .361);
  band(m.stone, foot, foot + .481, .109, .38);
  band(m.stone, upper - .18, upper, .093, .364);
  band(m.stone, upper + .89, upper + 1.072, .122, .41);
  band(m.stone, footing, .49, .881, -.169);
  band(m.leaf, .482, .985, .793, -.19);
  // Raised border and enamel shield on the concave face at the gate.
  const plaque: Face = (u, h, offset = 0) => {
    const [x, z] = gate(Math.PI / 4 + u / radius, -offset);
    return street(x, h, z);
  };
  const outline: Plan = [[-.48, 3.5], [0, 3.63], [.48, 3.5], [.46, 2.88], [.33, 2.61],
    [0, 2.37], [-.33, 2.61], [-.46, 2.88]];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    m.iron.triangle(plaque(0, 3.08, .182), plaque(...b, .16), plaque(...a, .16));
    m.stone.strut(plaque(...a, .203), plaque(...b, .203), .071);
  }
  for (const offset of [-.31, 0, .31]) {
    const bottom = 2.565 + Math.abs(offset) * .79;
    pane(m.brick, plaque, offset - .11, offset + .11, bottom, 3.43, .201);
    m.stone.strut(plaque(offset, 3.4, .229), plaque(offset, bottom, .229), .06);
  }
  m.stone.strut(plaque(-.298, 3.69, .173), plaque(.298, 3.69, .173), .094);
  for (const u of [-.24, -.12, 0, .12, .24]) {
    m.stone.strut(plaque(u, 3.7, .173), plaque(u * 1.32, 3.83, .173), .067);
  }
  for (const sign of pair) {
    const sweep = Array.from({ length: 13 }, (_, i) => {
      const t = .122 + i * .103;
      return plaque(sign * .958 * Math.sin(t), 3.39 - 1.021 * Math.cos(t), .179);
    });
    m.stone.chain(sweep, .061);
    for (let i = 3; i < sweep.length; i += 2) {
      const t = .122 + i * .103;
      m.stone.strut(sweep[i], plaque(sign * (Math.sin(t) + .147), 3.41 - Math.cos(t), .176), .059);
    }
  }
  box(m.brick, street, width - radius, 2.836, -.06, .63, 5.46, .59);
  box(m.stone, street, width - radius, 5.694, -.06, .78, .27, .736);
}

function railing(m: Paint, f: Face, from: number, to: number, y: number, d: number, height: number, pitch: number) {
  const n = Math.ceil((to - from) / pitch);
  for (let i = 0; i <= n; i++) {
    const u = from + i / n * (to - from);
    m.iron.strut(f(u, y, d), f(u, y + height, d), i % 7 === 0 ? .059 : .027);
  }
  for (const h of [.1, height - .13, height]) {
    m.iron.strut(f(from, y + h, d), f(to, y + h, d), h === height ? .065 : .035);
  }
}

function entry(k: Wing) {
  const { m, street, east, court, width } = k;
  for (const [f, u, w] of [[east(court), 16.68, 3.24], [east(width), 8.94, 1.78], [street, 9.16, 2.73]] as const) {
    const start = f === street ? -.35 : .04;
    const steps = f === street ? 6 : 3;
    for (let i = 0; i < steps; i++) {
      const h = start + (i + 1) * (.67 - start) / steps;
      const depth = 1.04 + (steps - i) * .313;
      box(m.stone, f, u, (footing + h) / 2, depth / 2 - .02, w, h - footing, depth);
    }
    box(m.iron, f, u, 4.05, 1.47, w + .194, .091, .131);
    for (const side of pair) {
      const a = u + side * w * .41;
      m.iron.strut(f(a, 4.04, 0), f(a, 4.04, 1.49), .104);
      m.iron.strut(f(a, 4.45, 0), f(a, 4.04, 1.36), .034);
    }
    const cover = f === street ? m.slate : m.glass;
    cover.quad(f(u - w / 2, 4.095, 1.46), f(u + w / 2, 4.095, 1.46),
      f(u + w / 2, 4.095, 0), f(u - w / 2, 4.095, 0));
    box(m.warm, f, u, 4.017, .14, w * .56, .045, .107);
  }
  const f = east(court);
  for (const [a, b] of [[10.41, 15.06], [18.30, 27.74]]) {
    box(m.stone, f, (a + b) / 2, (.745 + footing) / 2, .925, b - a, .745 - footing, 1.89);
    box(m.stone, f, (a + b) / 2, .767, .96, b - a, .109, 1.966);
    railing(m, f, a, b, .82, 1.834, 1.04, .139);
  }
}

// Short runs of railings around the corner planter leave the lit
// Linyao Road door and the recessed gate entirely clear.
function approach({ m, street, west, back, floor }: Wing) {
  const segment = (f: Face, a: number, b: number, d: number) => {
    const x = (a + b) / 2;
    box(m.stone, f, x, (.546 + footing) / 2, d, b - a, .546 - footing, .34);
    box(m.brick, f, x, (.19 + footing) / 2, d - .791, b - a, .19 - footing, 1.24);
    box(m.leaf, f, x, .609, d - .764, b - a, .873, .96);
    railing(m, f, a, b, .54, d, 1.021, .208);
    const count = Math.round((b - a) / 4.2);
    for (let i = 0; i <= count; i++) {
      const u = a + (b - a) * i / count;
      box(m.brick, f, u, 1.058, d, .396, 1.187, .4);
      box(m.stone, f, u, 1.693, d, .452, .135, .473);
      box(m.stone, f, u, .459, d, .44, .178, .447);
    }
  };
  segment(street, .17, 7.4, 2.49);
  segment(street, 10.96, 23.35, 2.49);
  segment(west(0), back, -1.01, 3.33);
  const turn = (t: number, r: number): Point => [.17 - r * Math.cos(t), -1.01 + r * Math.sin(t)];
  const arc = (r: number) => Array.from({ length: 13 }, (_, i) => turn(i * Math.PI / 24, r));
  const planter: Plan = [...arc(3.67), ...arc(2.11).reverse()];
  const bed: Plan = [...arc(3.27), ...arc(2.26).reverse()];
  floor(m.stone, planter, footing, .54);
  floor(m.leaf, bed, .539, 1.075);
  for (let i = 0; i <= 26; i++) {
    const [x, z] = turn(i * Math.PI / 52, 3.51);
    m.iron.strut(street(x, .537, z), street(x, 1.561, z), .031);
  }
  for (const h of [.64, 1.431, 1.561]) m.iron.chain(arc(3.51).map(([x, z]) => street(x, h, z)), .045);
}

// A two-level link fills the 3.65 m gap to the main school's second
// structural bay. Its north end just penetrates the face owned by P03.
function link({ m, street, back, east, west }: Wing) {
  const end = -31.89, depth = back - end, z = (end + back) / 2;
  box(m.brick, street, 12.45, (eaves + footing) / 2, z, 2.86, eaves - footing, depth + .08);
  box(m.stone, street, 12.45, (.36 + footing) / 2, z, 4.62, .36 - footing, depth + .04);
  for (const [f, from, to] of [[west(10.15), end, back], [east(14.75), -back, -end]] as const) {
    const mid = (from + to) / 2;
    for (const level of [foot, upper]) {
      elevation(m, f, from, to, level, [[mid, 2.63, level === upper ? undefined : 'warm']]);
    }
    box(m.stone, f, mid, eaves + .13, -.03, depth, .31, .29);
    railing(m, f, from, to, eaves + .232, -.04, .66, .157);
  }
  box(m.slate, street, 12.45, eaves - .015, z, 4.61, .093, depth + .04);
}

export const bankP09: ShanghaiSite = {
  key: 'bankP09',
  ways: [way],
  build(lots, material) {
    const k = wing(lots, material);
    walls(k);
    roofs(k);
    curvedWall(k);
    entry(k);
    link(k);
    approach(k);
    for (const batch of Object.values(k.m)) batch.flush();
    return k.group();
  },
};
