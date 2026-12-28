import { avenueTree } from './space-shanghai-avenue';
import { between, block, length, localFace, type Face, type Lot } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pair, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';

// South range in the yard east of Jiyang Road, north of the residential wall.
// https://www.openstreetmap.org/way/1332568489
// https://livingatlas.arcgis.com/wayback/#active=12718&mapCenter=121.478599,31.164108,19
// World Imagery, 7 April 2025, shows a continuous pale grey-green ridge.
// The earlier Wayback 49849 roof is red. Two former entrance hoods mark
// the 16 m and 33 m stations along the court. Their current depth, the
// low eaves inferred from the north shadow and the sash layout are estimates.
// The court belongs to Z01. No use or tenant is identified on the facade.
const way = 1332568489;
const bottom = -.49, apron = -.27, floor = -.095, eave = 3.81, ridge = 4.68;

function range(lots: Lot, material: MaterialFactory) {
  const p = lots.get('way/' + way)!.points;
  const { g, group, outline, finish } = block('Jiyang Road south range', between(p[0], p[2], .5), lots, material);
  const [a, b, , d] = outline(way);
  const span = length(a, d), depth = length(a, b);
  const angle = Math.atan2(d[1] - a[1], d[0] - a[0]);
  const plan = localFace(a[0], a[1], angle);
  const north: Face = (u, h, v = 0) => plan(span - u, h, -v);
  const south: Face = (u, h, v = 0) => plan(u, h, depth + v);
  const west: Face = (u, h, v = 0) => plan(-v, h, u);
  const east: Face = (u, h, v = 0) => plan(span + v, h, depth - u);
  const m = {
    wall: new Members(g, exteriorFinish(finish('Warm painted render', 0xd9d7c9, .015, .86, .067), 'dash')),
    base: new Members(g, exteriorFinish(finish('Grey plinth and aprons', 0x858983, .031, .81, .026), 'cladding')),
    tray: new Members(g, finish('Pale sage metal roof', 0xbfc8b9, .226, .54, .044)),
    zinc: new Members(g, finish('Galvanised edge metal', 0x83918f, .443, .394, .047)),
    frame: new Members(g, finish('Blue grey aluminium', 0x2c3e45, .226, .51, .026)),
    leaf: new Members(g, plantMaterial(finish('South boundary trees', 0xb5c497, .015, .875, .021))),
    glass: new Members(g, architecturalGlass(finish('Court glazing', 0x8fa8b1, .22, .164, .002))),
    amber: new Members(g, finish('Warm interior light', 0xffcb92, .019, .49, .68)),
    white: new Members(g, finish('Cool porch lights', 0xd9eefb, .041, .416, 1.061)),
  };
  box(m.base, plan, span / 2, (bottom + floor) / 2, depth / 2, span + .081, floor - bottom, depth + .081);
  return { m, g, group, angle, plan, north, south, west, east, span, depth };
}

type Range = ReturnType<typeof range>;
type Paint = Range['m'];
type Section = [centre: number, width: number, use?: 'door' | 'vent' | 'warm' | 'cool' | 'high'];

// Form both pans and folded joints in the local roof axis. The gable
// direction differs from the shared roof shader's fixed projection.
function cover({ m, north, south, west, east, span, depth, plan }: Range) {
  const end = .284, over = .459, half = depth / 2;
  const bays = Math.round((span + 2 * end) / .812);
  const pitch = (span + 2 * end) / bays;
  for (const f of [north, south]) {
    const low = (x: number, dh = 0) => f(x, eave + dh, over);
    const high = (x: number, dh = 0) => f(x, ridge + dh, -half);
    const a = -end, b = span + end;
    for (let i = 0; i < bays; i++) {
      const l = a + i * pitch, r = l + pitch;
      const rib = l + .033;
      m.tray.quad(low(l), low(rib, .049), high(rib, .049), high(l));
      m.tray.quad(low(rib, .049), low(rib + .042, .049), high(rib + .042, .049), high(rib, .049));
      m.zinc.quad(low(rib + .042, .049), low(l + .11), high(l + .11), high(rib + .042, .049));
      m.tray.quad(low(l + .11), low(r), high(r), high(l + .11));
    }
    m.base.quad(high(a, -.088), high(b, -.088), low(b, -.088), low(a, -.088));
    box(m.tray, f, span / 2, eave - .057, over, b - a, .137, .068);
    // The ridge cap overlaps the pans and has a turned-down apron.
    const lip = (x: number) => f(x, ridge + .017, -half + .248);
    m.tray.quad(lip(a), lip(b), high(b, .079), high(a, .079));
    box(m.zinc, f, span / 2, ridge - .013, -half + .247, b - a, .061, .032);
    // Dark gutter well below the bright, folded outer lip.
    box(m.frame, f, span / 2, eave - .145, over + .091, b - a, .101, .235);
    box(m.zinc, f, span / 2, eave - .109, over + .195, b - a + .027, .197, .048);
    box(m.wall, f, span / 2, eave - .181, .034, span, .271, .182);
    for (let i = 0; i <= 24; i++) {
      const u = .15 + i * (span - .3) / 24;
      m.zinc.strut(f(u, eave - .273, .085), f(u, eave - .226, over + .213), .058);
    }
  }
  for (const f of [west, east]) {
    pane(m.wall, f, 0, depth, eave - .058, eave + .028);
    m.wall.triangle(f(0, eave + .028), f(depth, eave + .028), f(half, ridge - .029));
    for (const s of pair) {
      const edge = half + s * (half + over);
      m.zinc.strut(f(edge, eave - .068, end), f(half, ridge - .052, end), .149, 4, .18);
      m.tray.strut(f(edge, eave + .037, end), f(half, ridge + .068, end), .068, 4, .098);
      m.frame.strut(f(half + s * half, eave - .145, .082), f(half, ridge - .178, .082), .117);
    }
    box(m.zinc, f, half, eave - .158, .064, depth + .128, .113, .19);
  }
  // The present roof is uninterrupted. Service equipment stays at the ends.
  box(m.frame, plan, span / 2, eave - .41, half, span - .2, .081, depth - .24);
}

function grille(m: Paint, f: Face, x: number, width: number, lo: number, hi: number) {
  const l = x - width / 2, r = x + width / 2;
  pane(m.frame, f, l, r, lo, hi, -.181);
  reveal(m.base, f, l, r, lo, hi, -.191);
  const n = Math.round((hi - lo) / .113), pitch = (hi - lo) / n;
  for (let i = 0; i < n; i++) {
    const h = lo + i * pitch;
    m.zinc.quad(f(l, h, .012), f(r, h, .012), f(r, h + pitch * .83, -.119), f(l, h + pitch * .83, -.119));
  }
  for (const u of [l, x, r]) box(m.frame, f, u, (lo + hi) / 2, -.024, .066, hi - lo, .139);
}

function opening(m: Paint, f: Face, section: Section, sill: number, head: number) {
  const [x, w, use] = section;
  if (use === 'vent') return grille(m, f, x, w, sill, head);
  const l = x - w / 2, r = x + w / 2, door = use === 'door', high = use === 'high';
  const z = door ? -.394 : -.169, back = door ? -1.339 : -.733;
  const transom = head - (high ? .28 : .526);
  const interior = use === 'warm' ? m.amber : use === 'cool' || door ? m.white : m.frame;
  reveal(m.base, f, l, r, sill, head, back - .018);
  pane(interior, f, l, r, sill, head, back);
  if (interior !== m.frame) {
    // A translucent fanlight is visible from the oblique entrance view,
    // even when the masonry return hides the illuminated back wall.
    pane(interior, f, l + .042, r - .042, transom + .041, head - .042, z - .064);
    const blind = x < 31 ? .28 : .43;
    pane(door ? m.frame : m.wall, f, l, l + w * blind, sill, transom - .09, back + .193);
    pane(m.frame, f, l, r, sill, sill + (door ? .23 : .497), back + .37);
    pane(m.frame, f, l, r, transom - .175, transom - .092, back + .201);
  } else if (!high) {
    const h = head - .18 - Math.abs(Math.sin(x * .78)) * .581;
    pane(m.base, f, x, r, h, head, back + .22);
  }
  pane(m.glass, f, l, r, sill, head, z);
  for (const u of [l + .035, x, r - .035]) {
    m.frame.strut(f(u, sill, z + .036), f(u, head, z + .036), .073);
  }
  for (const h of [sill + .043, transom, head - .042]) {
    m.frame.strut(f(l, h, z + .039), f(r, h, z + .039), .082);
  }
  if (door) {
    for (const sign of pair) {
      const jamb = x + sign * (w / 2 + .191);
      box(m.frame, f, jamb, 2.333, .048, .18, .412, .13);
      box(m.amber, f, jamb, 2.329, .125, .126, .282, .083);
      const u = x + sign * .133;
      box(m.zinc, f, u, 1.112, z + .126, .041, .754, .065);
      box(m.zinc, f, x + sign * w * .25, .14, z + .064, w / 2 - .052, .307, .07);
    }
    box(m.base, f, x, (bottom + floor) / 2 + .013, .34, w + .56, floor - bottom + .027, 1.185);
    box(m.zinc, f, x, floor + .026, .905, w + .579, .056, .079);
  } else {
    if (!high) {
      const side = Math.cos(2.27 * x) > 0 ? 1 : -1;
      const centre = x + side * w * .249;
      m.zinc.strut(f(centre, sill, z - .021), f(centre, transom, z - .021), .046);
      box(m.zinc, f, x, sill + .21, z + .026, w, .042, .051);
    }
    box(m.base, f, x, sill - .045, -.018, w + .214, .113, .305);
    box(m.wall, f, x, head + .083, .013, w + .24, .168, .208);
  }
}

function elevation(m: Paint, f: Face, width: number, list: Section[]) {
  let a = 0;
  const top = eave - .058;
  for (const section of list) {
    const [x, w, use] = section;
    const door = use === 'door';
    const l = x - w / 2, r = x + w / 2;
    const sill = door ? floor : use === 'high' ? 1.917 : use === 'vent' ? 1.382 : .933;
    const head = door ? 2.983 : 2.835;
    pane(m.wall, f, a, l, floor, top);
    if (!door) pane(m.wall, f, l, r, floor, sill);
    pane(m.wall, f, l, r, head, top);
    opening(m, f, section, sill, head);
    a = r;
  }
  pane(m.wall, f, a, width, floor, top);
  let u = 0;
  for (const [x, w, kind] of list) {
    if (kind !== 'door') continue;
    const end = x - w / 2;
    box(m.base, f, (u + end) / 2, .141, .009, end - u, .482, .083);
    u = x + w / 2;
  }
  box(m.base, f, (u + width) / 2, .141, .009, width - u, .482, .083);
}

function walls({ m, north, south, west, east, depth, span }: Range) {
  // Positions run west to east. Reverse them only for the north-facing wall.
  const court: Section[] = [
    [2.18, 2.03, 'warm'], [5.64, 2.06], [9.08, 1.74], [12.49, 1.53, 'high'],
    [15.79, 2.39, 'door'], [19.17, 1.61, 'high'], [22.69, 2.09], [26.19, 2.09, 'cool'],
    [29.48, 1.28], [32.92, 2.88, 'door'], [36.48, 1.46], [39.93, 2.08, 'warm'],
    [43.39, 2.08], [46.84, 2.04, 'warm'], [50.29, 2.04], [53.75, 2.04],
    [57.18, 1.53, 'vent'], [60.59, 1.47, 'high'],
  ];
  elevation(m, north, span, court.map<Section>(([x, w, k]) => [span - x, w, k]).reverse());
  elevation(m, south, span, [
    [2.19, 1.83], [5.63, 1.85, 'warm'], [9.1, 1.85], [12.54, 1.84, 'cool'],
    [15.81, 1.68, 'high'], [19.15, 1.71, 'high'], [22.69, 1.82], [26.17, 1.82],
    [29.51, 1.61, 'warm'], [32.94, 1.66, 'high'], [36.41, 1.69], [39.96, 1.79],
    [43.48, 1.81, 'door'], [46.83, 1.66, 'high'], [50.29, 1.82], [53.79, 1.83, 'warm'],
    [57.15, 1.83], [60.59, 1.49, 'vent'],
  ]);
  elevation(m, west, depth, [[2.21, 1.78], [5.56, 2.41, 'cool'], [8.97, 1.8]]);
  elevation(m, east, depth, [[2.25, 1.51, 'vent'], [5.62, 1.68, 'door'], [9.03, 1.47, 'high']]);
  for (const f of [north, south]) {
    for (const x of [.175, 10.74, 20.87, 31.14, 41.72, 52.04, span - .175]) {
      const u = f === north ? span - x : x;
      box(m.wall, f, u, 1.957, .027, .294, 3.218, .123);
      box(m.base, f, u, .166, .046, .329, .553, .132);
    }
  }
}

function porches({ m, north, span, east }: Range) {
  // Keep both doors, steps and lights within Z01's 1.5 m court setback.
  for (const [f, x, width, depth] of [[north, span - 15.79, 4.84, 1.16],
    [north, span - 32.92, 7.21, 1.367], [east, 5.62, 2.65, 1.023]] as const) {
    const left = x - width / 2, right = x + width / 2;
    const y = 3.226;
    m.tray.quad(f(left, y, depth), f(right, y, depth), f(right, y + .128), f(left, y + .128));
    m.base.quad(f(left, y + .057), f(right, y + .057), f(right, y - .07, depth), f(left, y - .07, depth));
    box(m.frame, f, x, y - .037, depth, width + .078, .143, .094);
    box(m.zinc, f, x, y + .041, depth + .02, width + .099, .062, .101);
    box(m.frame, f, x, y + .042, .062, width, .168, .157);
    const n = width > 6 ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const u = left + width * i / (n - 1);
      m.zinc.strut(f(u, y + .093), f(u, y - .039, depth), .081);
      if (i !== 0 && i !== n - 1) continue;
      m.frame.strut(f(u, y, depth - .017), f(u, y - .721, .073), .068);
      box(m.frame, f, u, y - .327, .027, .119, .886, .108);
    }
    for (const sign of pair) {
      const u = x + sign * width * .268;
      box(m.zinc, f, u, y - .032, depth * .511, .565, .114, .19);
      box(m.white, f, u, y - .093, depth * .511, .468, .044, .121);
    }
    box(m.base, f, x, (bottom + apron) / 2 + .026, .537, width, apron - bottom + .052, 1.195);
  }
}

function drainage({ m, south, north, span }: Range) {
  for (const f of [north, south]) {
    for (const u of [.593, 21.32, 42.24, span - .59]) {
      const x = f === north ? span - u : u;
      m.zinc.chain([f(x, eave - .121, .531), f(x, eave - .348, .531),
        f(x, eave - .678, .156), f(x, .049, .156), f(x, -.092, .267)], .116, 7);
      for (const h of [.296, 1.61, 2.972]) box(m.frame, f, x, h, .112, .169, .044, .222);
      box(m.base, f, x, (bottom + apron) / 2 + .031, .346, .44, apron - bottom + .062, .673);
      pane(m.frame, (v, h, z = 0) => f(v, -.198 + z, .42 - h), x - .16, x + .16, -.17, .17);
      for (const s of pair) {
        box(m.zinc, f, x + s * .086, -.191, .421, .032, .024, .317);
      }
    }
  }
}

// Compact condenser racks below the eastern verge, clear of the ridge.
function serviceEnd({ m, east, south }: Range) {
  for (const [f, x, y] of [[east, 3.96, 1.488], [east, 7.33, 1.487],
    [south, 46.69, .882], [south, 15.812, .87]] as const) {
    box(m.wall, f, x, y, .296, .927, .656, .429);
    for (const s of pair) {
      const u = x + s * .364;
      m.zinc.strut(f(u, y - .36, .537), f(u, y - .36), .068);
      m.frame.strut(f(u, y - .364, .485), f(u, y - .669), .044);
    }
    const centre = x - .11;
    const ring = (i: number, radius: number, out: number) =>
      f(centre + radius * Math.cos(i * Math.PI / 8), y + radius * Math.sin(i * Math.PI / 8), out);
    for (let i = 0; i < 16; i++) {
      m.frame.triangle(f(centre, y, .524), ring(i, .253, .524), ring(i + 1, .253, .524));
      m.zinc.quad(ring(i, .286, .543), ring(i + 1, .286, .543),
        ring(i + 1, .252, .543), ring(i, .252, .543));
    }
    for (let i = -4; i <= 4; i++) {
      const dy = i * .052, w = Math.sqrt(.255 ** 2 - dy ** 2);
      pane(m.base, f, centre - w, centre + w, y + dy - .009, y + dy + .009, .536);
    }
    pane(m.zinc, f, x + .252, x + .389, y + .108, y + .214, .516);
    m.wall.chain([f(x + .44, y + .21, .217), f(x + .57, y + .209, .217),
      f(x + .61, y + .32, .115), f(x + .61, y + .643, .115), f(x + .61, y + .672)], .046);
  }
}

// The apron on the other side of this joint is 1.49 m back at the
// west end and 1.56 m at the east end. Its finish is at world y = -.92.
function perimeter({ m, g, north, east, west, span, depth, angle, plan }: Range) {
  const top = apron + .019;
  box(m.base, north, span / 2, (bottom + top) / 2, .774, span + 1.261, top - bottom, 1.649);
  for (const f of [east, west]) {
    const w = f === east ? 1.493 : 1.17;
    box(m.base, f, depth / 2 - .041, (bottom + top) / 2 + .004, w / 2, depth + .191, top - bottom + .008, w);
  }
  const floorFace: Face = (u, d, v = 0) => north(u, top + v, -d);
  for (let i = 0; i <= 18; i++) {
    const u = i * span / 18;
    pane(m.frame, floorFace, u - .012, u + .012, -1.563, -.051, .009);
  }
  pane(m.zinc, floorFace, -.57, span + .57, -1.466, -1.412, .008);
  for (const x of [6.83, 24.42, 38.11, 55.73]) {
    pane(m.frame, floorFace, x - .35, x + .35, -1.162, -.81, .011);
    for (let i = -4; i <= 4; i++) {
      const u = x + .074 * i;
      pane(m.zinc, floorFace, u - .017, u + .017, -1.154, -.819, .018);
    }
  }
  // Aerial crowns partly cover the southern edge of the roof. Trunks sit
  // in the strip between the south eave and the residential boundary.
  for (const [u, h, r, spread] of [[2.6, 4.72, 3.14, 1.72], [9.15, 5.21, 3.41, 1.63],
    [17.58, 4.66, 3.18, 1.48], [24.79, 4.27, 3.07, 1.423], [31.82, 4.43, 2.81, 1.29],
    [40.27, 4.04, 2.31, 1.03], [52.74, 4.05, 2.94, 1.43], [60.08, 4.83, 3.52, 1.79]]) {
    const centre = plan(u, -.246, depth + 1.408 + .132 * Math.cos(u));
    avenueTree(g, [...centre, 4.52, h, r, spread, angle, 2], m.frame.material, m.leaf.material);
  }
}

export const bankZ09: ShanghaiSite = {
  key: 'bankZ09',
  ways: [way],
  build(lots, material) {
    const k = range(lots, material);
    walls(k);
    cover(k);
    porches(k);
    drainage(k);
    serviceEnd(k);
    perimeter(k);
    for (const batch of Object.values(k.m)) batch.flush();
    return k.group();
  },
};
