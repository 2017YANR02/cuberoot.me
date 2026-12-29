import { between, counterclockwise, front, length, planPoint, ribbon, sides, wall, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { anchor, expand, fillet, pitch, rect, signs, taikooSite, type Site } from './space-shanghai-qiantan-taikoo-kit';
import { Members } from './space-shanghai-tower-members';

// The long eastern frontage of the Wood Zone. The official map locates
// Dongyu Road, the design team shows the staggered slabs and the roof garden.
// https://www.taikooliqiantan.com/en/aboutus.html
// https://www.5plusdesign.com/architecture/taikoo-li-qiantan
// https://www.archina.com/index.php?a=show&g=works&id=11971&m=index
// The footprint records a nominal 20 m. Match the neighbouring Stone Zone
// floors, with only a recessed pavilion above the third full storey.
// Setbacks, window divisions and the screened plant are estimates.
const way = 1206370538;
const bearing = Math.atan2(-45.3, 255.1);
const c = Math.cos(bearing), s = Math.sin(bearing);

function local([x, z]: Point): Point {
  return [(x - anchor[0]) * c + (z - anchor[1]) * s,
    (z - anchor[1]) * c - (x - anchor[0]) * s];
}

// The two narrow ends are skew to one another. Set out both long sides
// along the measured edges instead of fitting a rectangular envelope.
function parcel([nw, ne, se, sw]: Plan) {
  const across = (at: number, inset: number): Point => {
    const a = between(nw, sw, at), b = between(ne, se, at);
    return inset < 0 ? between(b, a, -inset / length(a, b)) : between(a, b, inset / length(a, b));
  };
  const contour = (north: number, south: number, east: number, waist: number, west: number) => fillet([
    across(north, west), across(north, -east), across(.38, -waist),
    across(.72, -east - .26), across(south, -east - 1.1), across(south, west + .47),
    across(.58, west + 1.36), across(.32, west + .19),
  ], 5.1, 3);
  return { across, contour };
}

function entrance(k: Site, f: Face, x: number, y: number, h: number, span: number) {
  const { m, beam } = k;
  // The opening has real depth. Its returns and ceiling terminate at the
  // recessed doors rather than extending across the outside pavement.
  for (const side of signs) {
    beam(f, x + side * (span / 2 - .09), y + h / 2, -.62, .19, h + .02, 1.43, m.wood);
    beam(f, x + side * 1.39, y + 1.727, -1.21, .089, 3.46, .148, m.dark);
    beam(f, x + side * .19, y + 1.28, -1.095, .053, 1.05, .05, m.teak);
    for (const height of [.824, 1.74]) {
      beam(f, x + side * .19, y + height, -1.173, .044, .046, .16, m.dark);
    }
  }
  beam(f, x, y + 1.729, -1.242, .056, 3.47, .094, m.dark);
  beam(f, x, y + 3.42, -1.22, span - .22, .112, .161, m.dark);
  beam(f, x, y + 3.59, -.067, span + .23, .202, 2.53, m.teak);
  beam(f, x, y + 3.488, .993, span - .12, .041, .097, m.night);
  beam(f, x, y + h - .106, -.61, span - .18, .236, 1.34, m.wood);
}

function shopfront(k: Site, window: Members, f: Face, width: number, level: number, offset: number) {
  const { m, beam } = k;
  const y = pitch[level], h = pitch[level + 1] - y - .67;
  const count = Math.max(1, Math.round(width / 5.28)), bay = width / count;
  // The front and two cheeks are the only exposed faces. Both ends
  // enter the slabs and the rear is buried in the shopfront.
  const upright = (x: number, width: number, back: number, out: number, surface = m.dark) => {
    const l = x - width / 2, r = x + width / 2;
    const row = (v: number) => [f(l, v, back), f(l, v, out), f(r, v, out), f(r, v, back)];
    ribbon(k.g, row(y + h + .012), row(y - .009), surface);
  };
  const door = level === 0 && width > 10 ? Math.floor((count - 1) / 2) : -1;
  for (let j = 0; j < count; j++) {
    const left = j * bay - width / 2, right = left + bay, x = left + bay / 2;
    const opaque = j !== door && count > 1 && (j + level + offset) % 4 === 1;
    const depth = j === door ? -1.266 : -.27;
    const a = f(left, y - .009, depth), b = f(right, y - .009, depth);
    const t = f(left, y + h + .012, depth), u = f(right, y + h + .012, depth);
    if (opaque) {
      beam(f, x, y + h / 2, -.037, bay + .028, h + .014, .16, m.wood);
      // Alternating reveal depths cast a fine vertical shadow on the bays.
      for (let i = 0; i < 7; i++) {
        upright(left + bay * (i + .5) / 7, .145, .025, i % 2 ? .245 : .214, m.teak);
      }
    } else {
      // UVs in the existing gallery glass system include the night fittings.
      const origin = (offset * 13 + j * 3) * 1.49;
      window.quad(b, u, t, a, origin + 4.47, level * 5.136 + 10.299, origin, (level + 1) * 5.136 + 10.299);
      if (j === door) entrance(k, f, x, y, h, bay);
      else {
        beam(f, x, y + .087, -.12, bay + .02, .19, .367, m.dark);
        beam(f, x, y + h - .323, -.12, bay + .02, .672, .373, m.wood);
        beam(f, x, y + h - .672, -.077, bay - .08, .037, .099, m.night);
        for (const side of signs) upright(x + side * bay / 6, .062, -.285, -.169);
      }
    }
  }
  for (let j = 0; j <= count; j++) {
    upright(j * bay - width / 2, .204, -.313, .156);
  }
}

function tier(k: Site, window: Members, edge: Plan, level: number, inset: number) {
  const { m, plate, trim, band } = k;
  const y = pitch[level], top = pitch[level + 1], skin = expand(edge, -inset);
  sides(skin, (a, b, j, w) => {
    if (w > 3.4) shopfront(k, window, front(a, b), w, level, j);
    else {
      wall(k.g, [a, b], y - .015, top - .654, m.shop, [a, b], false, j * 1.49);
      k.pillar(a, y - .014, top - y - .633, .085, m.dark);
    }
  });
  plate(edge, top, .67, m.pearl);
  // The wood wraps each rounded corner. A narrow light channel sits
  // underneath the projecting nosing, behind the outermost edge.
  trim(edge, top - .112, .456, .033, m.wood);
  trim(edge, top - .088, .067, .063, m.teak);
  trim(edge, top - .657, .052, .105, m.night, -.16);
  trim(edge, top + .148, .167, .199, m.dark, -.128);
  if (level < 3) {
    band(edge, top + .133, top + 1.146, m.glass, -.14);
    trim(edge, top + 1.182, .07, .087, m.dark, -.14);
  }
}

function roofGarden(k: Site, lot: ReturnType<typeof parcel>, shell: Plan) {
  const { m, plate, beam } = k;
  const terrace = pitch[3];
  // Short, planted ends leave the long sides of the terrace clear.
  const hedge = (from: number, to: number, margin: number) => {
    const plan = fillet([lot.across(from, margin), lot.across(from, -margin),
      lot.across(to, -margin), lot.across(to, margin)], 1.34, 3);
    plate(plan, terrace + .438, .454, m.pearl);
    plate(expand(plan, -.19), terrace + .637, .227, m.turf);
    for (let i = 0; i < 11; i++) {
      const p = between(lot.across((from + to) / 2, margin + 1), lot.across((from + to) / 2, -margin - 1), i / 10);
      k.crown(p, terrace + .65, .657 + .129 * Math.cos(i), .35 + .207 * Math.sin(i * 2.3), m.turf, i);
    }
  };
  hedge(.077, .117, 4.36);
  hedge(.826, .9, 5.12);
  // A louvred enclosure and two low fan wells are tucked into the
  // garden behind the north balustrade, well below the pavilion roof.
  const f = front(lot.across(.206, 6.91), lot.across(.206, -6.91));
  const screen = fillet(rect(f, 0, 0, 13.62, 6.43), .72, 2);
  plate(screen, terrace + 1.35, 1.36, m.dark);
  for (const side of signs) {
    for (let i = 0; i < 9; i++) beam(f, 0, terrace + .123 + i * .149, side * 3.22, 12.33, .083, .184, m.teak);
    const p = planPoint(f, side * 3.13, 0);
    k.pillar(p, terrace + 1.322, .292, 1.817, m.pearl);
    k.pillar(p, terrace + 1.593, .103, 1.544, m.dark);
    for (let i = -4; i <= 4; i++) {
      beam(f, side * 3.13 + i * .298, terrace + 1.705, 0, .052, .04, 2 * Math.sqrt(1.47 ** 2 - (i * .298) ** 2), m.pearl);
    }
  }
  plate(expand(shell, -.6), pitch[4] + .088, .105, m.turf);
}

export const bankE03: ShanghaiSite = {
  key: 'bankE03',
  ways: [way],
  build(lots, material, font) {
    const site = taikooSite(lots, material, font, true);
    site.g.group.name = 'Qiantan Wood Zone east frontage';
    const { m } = site;
    const window = new Members(site.g, m.shop);
    const outline = counterclockwise(lots.get('way/' + way)!.points.slice(0, 4).map(local));
    const lot = parcel(outline);
    // The common kit adds 210 mm at finish. Carry the foot below the
    // underlying terrain, retaining the stone zone's -0.44 m street datum.
    const base = fillet(outline, 2.24, 3);
    for (let j = 0; j < 4; j++) {
      site.plate(expand(base, (j - 3) * .317), -.14 * j, j === 3 ? .314 : .158, m.pave);
    }
    const lower = lot.contour(.026, .973, 1.04, 2.43, 1.51);
    const middle = lot.contour(.032, .965, 1.53, 1.05, .96);
    const upper = lot.contour(.043, .952, 2.16, 1.78, 1.34);
    const terrace = fillet([lot.across(.314, 6.43), lot.across(.314, -7.17),
      lot.across(.664, -6.3), lot.across(.763, -10.7), lot.across(.754, 7.68)], 3.56, 4);
    tier(site, window, lower, 0, 1.62);
    tier(site, window, middle, 1, 2.42);
    tier(site, window, upper, 2, 2.72);
    tier(site, window, terrace, 3, .92);
    roofGarden(site, lot, terrace);
    window.flush();
    return site.group();
  },
};
