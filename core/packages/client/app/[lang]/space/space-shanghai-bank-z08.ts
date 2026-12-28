import { block, front, length, localFace, offsetPoint, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pane, reveal, shifted } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Jiyang Yicun, 13-16 Lane 170 Xiying Road, second row north of Chuanyang River.
// https://www.openstreetmap.org/way/862247319 in estate 1431116171
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// No. 19's notice locates all four entrances, south one-storey extensions
// and the six-storey block. Its adjacent section gives the 2.8 m pitch.
// https://www.fang.com/xiaoqu/sh-1210764776/ (north stair lights and dormers)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer
// Keep the OSM western jog. Window spacing, tile pitch, attached appliances,
// ground-floor enclosures and evening occupancy are estimates.
const way = 862247319;
const grade = .21, floor = grade + .45, pitch = 2.8;
const eave = floor + 6 * pitch, ridge = grade + 19.4;
const pair = [-1, 1] as const;
const stairHalf = .1145, pierStart = .2805, advance = .386;

function finishes({ g, finish }: ReturnType<typeof block>) {
  return {
    plaster: new Members(g, exteriorFinish(finish('buff render', 0xe7d9b2, .026, .866, .061), 'dash')),
    base: new Members(g, exteriorFinish(finish('oxide render', 0xa35e50, .033, .822, .051), 'dash')),
    chalk: new Members(g, finish('ivory trim', 0xeeeae0, .144, .59, .081)),
    steel: new Members(g, finish('ageing zinc', 0x92938a, .358, .502, .054)),
    dark: new Members(g, finish('screens', 0x333e42, .22, .49, .033)),
    roof: new Members(g, exteriorFinish(finish('red clay tiles', 0x9b4034, .036, .731, .046), 'tile')),
    blue: new Members(g, curtain(finish('sliding sashes', 0x45596a, .227, .261), 'apartment')),
    clear: new Members(g, architecturalGlass(finish('loggia panes', 0xa5b6bc, .233, .199))),
    lamp: new Members(g, finish('household lamps', 0xffd39a, .03, .59, .584)),
  };
}
type Paint = ReturnType<typeof finishes>;

// Cut each aperture out of its own strip of painted masonry. A deeper
// room behind the lit sashes keeps the side returns dark at grazing angles.
function bay(m: Paint, f: Face, level: number, id: number, span: number, w: number,
  role: 'porch' | 'landing' | 'window' | 'balcony') {
  const wall = level < 2 ? m.base : m.plaster;
  const y = floor + level * pitch, loggia = role === 'balcony', stair = role === 'landing';
  const l = -w / 2, r = w / 2, low = y + (stair ? 1.43 : loggia ? .79 : .911), high = y + 2.387;
  const state = (id * 67 + id * id * 27 + level * 37 + level * id * 7 + level * level * 5) % 103;
  pane(wall, f, -span / 2, l, y, y + pitch);
  pane(wall, f, r, span / 2, y, y + pitch);
  pane(wall, f, l, r, high, y + pitch);
  if (role === 'porch') {
    reveal(m.steel, f, l, r, y, high, -.54);
    pane(m.dark, f, l, r, y, high, -.54);
    for (const s of pair) {
      const x = s * w * .24;
      pane(m.blue, f, x - w * .193, x + w * .193, y + .31, high - .24, -.509);
      pane(m.chalk, f, x * .26 - .025, x * .26 + .025, y + .75, y + 1.26, -.46);
    }
    return;
  }
  pane(wall, f, l, r, y, low);
  const depth = loggia ? -.33 : -.166;
  reveal(m.chalk, f, l, r, low, high, depth);
  const n = loggia ? 5 : w > 1.63 ? 3 : 2;
  if (state < (stair ? 15 : 24)) {
    const back = depth - .581;
    reveal(m.dark, f, l, r, low, high, back, depth);
    pane(m.lamp, f, l, r, low, high, back);
    const x = state % 2 ? l : r - w * .27;
    pane(m.plaster, f, x, x + w * .27, low, high, depth - .083);
    pane(m.dark, f, l + w * .18, r - w * .11, low, low + .13 + state % 4 * .063, back + .24);
    pane(m.clear, f, l, r, low, high, depth);
  } else {
    const u = 110 + id * 6, v = 30 + level;
    m.blue.quad(f(r, low, depth), f(r, high, depth), f(l, high, depth), f(l, low, depth),
      u, v, u + n, v + 1);
  }
  const frame = state % 7 === 0 ? m.dark : m.chalk;
  for (let i = 1; i < n; i++) {
    const x = l + w * i / n;
    pane(frame, f, x - .039, x + .039, low, high, depth + .027);
  }
  if (!stair) pane(frame, f, l, r, high - .314, high - .26, depth + .043);
  if (loggia) {
    box(m.chalk, f, 0, low - .064, .057, w + .28, .128, .236);
    if (state % 3 !== 0) {
      const d = .78 + state % 5 * .119;
      const height = (z: number) => low - .064 + .171 * (z - .125) / (d - .125);
      for (const s of pair) m.steel.strut(f(s * w * .311, height(.125), .125), f(s * w * .311, height(d), d), .043);
      for (const z of [d - .247, d]) m.steel.strut(f(l, height(z) + .024, z), f(r, height(z) + .024, z), .034);
    }
  } else {
    pane(m.steel, f, l - .1, r + .1, low - .079, low, .031);
    if (state % 7 === 1 && !stair) {
      const x = (state % 5 - 2) * .087;
      box(m.chalk, f, x, y + .508, .223, .838, .539, .388);
      pane(m.dark, f, x - .339, x + .168, y + .288, y + .714, .428);
      for (let i = 0; i < 4; i++)
        pane(m.steel, f, x - .339, x + .168, y + .319 + .101 * i, y + .35 + .101 * i, .439);
      m.steel.strut(f(x - .446, y + .204, .218), f(x + .446, y + .204, .218), .437, 4, .073);
    }
  }
}

// Three risers beside a descending strip, both entering the short
// landing under the north canopy. The low end meets the existing ground.
function entry(m: Paint, f: Face) {
  box(m.steel, f, 0, floor + 2.475, .781, 3.294, .161, 1.724);
  box(m.lamp, f, 0, floor + 2.384, .893, .946, .044, .228);
  box(m.steel, f, 0, (floor - .469) / 2, .591, 3.069, floor + .469, 1.203);
  box(m.steel, f, 0, (grade - .451) / 2, 2.813, 3.231, grade + .451, 3.949);
  for (let i = 0; i < 2; i++) {
    const top = floor - (i + 1) * .15;
    box(m.chalk, f, -.708, (top - .472) / 2, 1.344 + i * .31, 1.435, top + .472, .31);
  }
  const l = .049, r = 1.515, d = 1.19, end = 4.64, lower = grade;
  m.chalk.quad(f(l, floor, d), f(l, lower, end), f(r, lower, end), f(r, floor, d));
  for (const s of pair) {
    const x = s < 0 ? l : r;
    const a = f(x, floor, d), b = f(x, lower, end), c = f(x, lower, d);
    if (s < 0) m.steel.triangle(c, b, a);
    else m.steel.triangle(a, b, c);
    m.chalk.chain([a, f(x, floor + .831, d), f(x, lower + .831, end), b], .068);
  }
}

// On the north wall the narrow bathroom lights and common stair sit
// between two projecting groups of paired kitchen windows.
function pier(m: Paint, f: Face, s: number, unit: number, end: boolean) {
  const x = s * unit * pierStart, z = advance, w = unit * (.5 - pierStart);
  const center = x + s * w / 2;
  const side = (mat: Members, u: number, low: number, high: number, sign: number) => {
    const a = sign > 0 ? 0 : z, b = z - a;
    mat.quad(f(u, low, a), f(u, high, a), f(u, high, b), f(u, low, b));
  };
  side(m.base, x, floor, floor + 2 * pitch, -s);
  side(m.plaster, x, floor + 2 * pitch, eave, -s);
  if (end) {
    side(m.base, s * unit / 2, floor, floor + 2 * pitch, s);
    side(m.plaster, s * unit / 2, floor + 2 * pitch, eave, s);
  }
  box(m.steel, f, center, (grade + floor) / 2, z / 2, w, floor - grade, z);
  box(m.chalk, f, center, eave - .131, .343, w, .27, .565);
  m.chalk.strut(f(x, grade, .407), f(x, eave, .407), .117);
  for (let i = 1; i < 6; i++) {
    const y = floor + pitch * i;
    pane(m.steel, f, center - w / 2, center + w / 2, y - .045, y, z + .012);
  }
}

// One-storey additions on the south of each pair of flats. Their parapets
// stop short of the bedroom windows and leave a break at each party wall.
function gardenRoom(m: Paint, f: Face, w: number, id: number) {
  const d = 1.885 + (id % 3) * .315, top = floor + 2.557;
  const l = -w / 2, r = w / 2, bottom = -.463;
  for (const s of pair) {
    const x = s * r;
    m.base.quad(f(x, bottom, s > 0 ? 0 : d), f(x, top, s > 0 ? 0 : d),
      f(x, top, s > 0 ? d : 0), f(x, bottom, s > 0 ? d : 0));
  }
  box(m.steel, f, 0, top + .064, d / 2, w + .116, .131, d + .22);
  const facade = shifted(f, 0, d);
  pane(m.base, facade, l, r, bottom, floor);
  pane(m.base, facade, l, l + .211, floor, top);
  pane(m.base, facade, r - .211, r, floor, top);
  reveal(m.chalk, facade, l + .211, r - .211, floor, top, -.161);
  const lit = id % 4 === 1;
  pane(lit ? m.lamp : m.dark, facade, l + .211, r - .211, floor, top, -.161);
  pane(id % 3 === 1 ? m.base : m.steel, facade, l + .211, r - .211, floor, floor + .77, -.089);
  const panes = 4 + id % 3;
  for (let i = 1; i < panes; i++) {
    const x = (w - .422) * (i / panes - .5);
    pane(m.chalk, facade, x - .041, x + .041, floor + .77, top, -.074);
  }
  if (lit) pane(m.plaster, facade, l + .211, l + w * .315, floor + .77, top, -.132);
  if (id % 3 !== 0) {
    for (let i = 1; i < 14; i++) {
      const x = (w - .422) * (i / 14 - .5);
      pane(m.steel, facade, x - .024, x + .024, floor + .77, top, .046);
    }
    pane(m.steel, facade, l + .211, r - .211, top - .66, top - .61, .047);
  }
}

function dormer(m: Paint, f: Face) {
  const sill = eave + .175, h = eave + 1.156, apex = eave + 2.019;
  const frontZ = -.43, rear = -5.98;
  box(m.chalk, f, 0, (sill + h) / 2, -2.03, 2.31, h - sill, 3.2);
  m.chalk.triangle(f(-1.155, h, frontZ), f(1.155, h, frontZ), f(0, apex, frontZ));
  pane(m.dark, f, -.477, .477, sill + .081, h - .04, -.412);
  for (let i = 0; i < 5; i++)
    pane(m.steel, f, -.765 + i * .153, .765 - i * .153, h + .043 + i * .121, h + .092 + i * .121, -.378);
  for (const s of pair) {
    const a = f(s * 1.342, h - .098, -.31), b = f(s * 1.342, h - .098, -3.952);
    const c = f(0, apex + .102, rear), d = f(0, apex + .102, -.31);
    if (s > 0) m.roof.quad(a, b, c, d);
    else m.roof.quad(d, c, b, a);
    m.chalk.strut(a, d, .292, 4, .137);
  }
}

export const bankZ08: ShanghaiSite = {
  key: 'bankZ08', ways: [way],
  build(lots, material) {
    const site = block('Jiyang Yicun 13-16', [-1906, 9701], lots, material);
    const m = finishes(site), plan = site.outline(way);
    const wrap = [plan[plan.length - 1], ...plan, plan[0]];
    const paving = plan.map((_, i) => offsetPoint(wrap, i + 1, -.82));
    site.g.extrude({ points: paving }, -.473, grade + .473, m.steel.material);
    site.g.extrude({ points: plan }, grade, floor - grade, m.steel.material);
    // The west unit sits half a building depth further south. Two oblique
    // valleys join its shorter hip to the long roof over entrances 13-15.
    const a = plan[1], b = plan[2], axis = localFace(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
    const east = axis(40.13, ridge, 5.96), elbow = axis(5.82, ridge, 5.96);
    const joint = axis(-1.68, ridge, 11.41), west = axis(-5.62, ridge, 11.89);
    const peaks = [joint, elbow, east, east, elbow, joint, west, west];
    const skirt = plan.map(([x, z]): Vec3 => [x, eave, z]);
    m.roof.chain([west, joint, elbow, east], .218, 6);
    plan.forEach((p, i) => {
      const j = (i + 1) % plan.length, q = plan[j], f = front(p, q), w = length(p, q);
      if (peaks[i] === peaks[j]) m.roof.triangle(skirt[i], peaks[i], skirt[j]);
      else m.roof.quad(skirt[i], peaks[i], peaks[j], skirt[j]);
      m.roof.strut(skirt[i], peaks[i], .149, 6);
      box(m.chalk, f, 0, eave - .143, .077, w + .155, .286, .374);
      box(m.steel, f, 0, eave - .031, .283, w + .165, .118, .109);
      for (let k = 1; k < 6; k++) pane(m.steel, f, -w / 2, w / 2,
        floor + k * pitch - .045, floor + k * pitch, .012);
      const north = i === 1 || i === 7, south = i === 3 || i === 5;
      const count = i === 1 || i === 3 ? 3 : 1;
      const unit = w / count;
      for (let u = 0; u < count; u++) {
        const face = shifted(f, unit * (u + .5) - w / 2);
        const id = i * 20 + u * 5;
        if (north || south) dormer(m, face);
        if (north) {
          entry(m, face);
          for (const s of pair) pier(m, face, s, unit, s < 0 ? u === 0 : u === count - 1);
        }
        const pipe = unit / 2 - .266;
        const rain = shifted(face, pipe, north ? advance : 0);
        m.chalk.chain([rain(0, eave, .216), rain(0, eave - .487, .114),
          rain(0, .37, .114), rain(0, .241, .296)], .126, 6);
        for (let level = 0; level < 6; level++) {
          if (north) {
            bay(m, face, level, id, 2 * unit * stairHalf, level ? 2.53 : 1.9, level ? 'landing' : 'porch');
            for (const s of pair) {
              const inner = shifted(face, s * unit * (stairHalf + pierStart) / 2);
              const outer = shifted(face, s * unit * (pierStart + .5) / 2, advance);
              bay(m, inner, level, id + s, unit * (pierStart - stairHalf), .982, 'window');
              bay(m, outer, level, id + 2 * s, unit * (.5 - pierStart), unit * .147, 'window');
            }
          } else if (south) {
            for (const s of pair) {
              const loggia = shifted(face, s * unit * .15);
              if (level) bay(m, loggia, level, id + s, unit * .3, unit * .261, 'balcony');
              else {
                pane(m.base, loggia, -unit * .15, unit * .15, floor, floor + pitch);
                gardenRoom(m, loggia, unit * .289, id + s);
              }
              bay(m, shifted(face, s * unit * .4), level, id + 2 * s, unit * .2, unit * .141, 'window');
            }
          } else {
            bay(m, face, level, id, w, w > 8 ? 1.41 : .865, 'window');
          }
        }
      }
    });
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
