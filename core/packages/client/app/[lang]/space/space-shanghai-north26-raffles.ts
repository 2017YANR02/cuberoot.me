import { between, block, length, localFace, offsetPoint, scaled, type Face, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// PCPA, tower elevations and entrance. RFR, 880 / 500 mm external frame
// and concealed plant exhaust. Fold depths and the lobby joints are estimates.
// https://www.archiposition.com/items/20211021032302
// https://www.sohu.com/a/380266834_120246127
const east = 730914401;
const centre: Point = [437.04992676, -138.27668762];
// Use the five actual shell setbacks and slab datums in hongkou_towers.twin.
const tiers = [[0, 9, .927], [9, 18, .946], [18, 29, .968], [29, 40, .986], [40, 46, 1]] as const;
const slab = (level: number) => 27 + level * 212.5 / 46;
type Frame = { steel: Members; satin: Members; shadow: Members };
type Housing = Pick<Frame, 'satin' | 'shadow'>;

export function rafflesEastRing(p: Plan, anchor: Point): Plan {
  if (p.length !== 10 || Math.abs(p[9][0] + anchor[0] - 429.6) > .01 ||
      Math.abs(p[7][1] + anchor[1] + 142.3) > .01 || Math.abs(p[0][0] + anchor[0] - 398.5) > .01) {
    throw Error('Review Raffles East office frame and street corner');
  }
  return [p[0], ...p.slice(1).reverse()];
}

function section(path: Plan, i: number, coordinates: [number, number][]) {
  return coordinates.map(([depth, rise]) => {
    const [x, z] = offsetPoint(path, i, depth);
    return (y: number): Vec3 => [x, y + rise, z];
  });
}

// On ordinary office bands the bright wings frame a dimmer central slot.
// Fold the housing over the recessed HK_L_Raffles_Return only, stopping
// against the end plates of the two projecting .853 m lenses. Keep both
// continuous bands at each sky lobby. Fold and aperture sizes are estimates.
function recessedBands(ring: Plan, southEnd: 1 | 2, low: number, high: number, { satin, shadow }: Housing) {
  const a = ring[0], b = ring[1], c = ring[southEnd], d = ring[southEnd + 1];
  const left = length(a, b), right = length(b, c), inset = .265 * (left + right);
  const south = southEnd === 1 ? [between(a, b, .265), between(a, b, .735)] :
    [between(a, b, inset / left), b, between(c, b, inset / right)];
  for (const path of [south, [between(c, d, .427), between(c, d, .609)]]) {
    const profile = path.map((_, i) => section(path, i,
      [[.495, .967], [.848, .953], [.848, .368], [.75, .388]]));
    for (let j = low + low % 2; j < high - 1; j += 2) {
      const row = profile.map(s => s.map(p => p(slab(j))));
      for (let i = 1; i < row.length; i++) {
        const l = row[i - 1], r = row[i];
        satin.quad(l[0], l[1], r[1], r[0]);
        shadow.quad(l[1], l[2], r[2], r[1]);
        satin.quad(l[2], l[3], r[3], r[2]);
      }
    }
  }
}

// From 1777 Binjiang Avenue the end lights return around the two towers.
// HK_L_Raffles_Edge stops square at each wall plane. Fill only the two
// short legs beyond those planes, matching the baked colour and switch rows.
export function rafflesReturns(plan: Plan, pivot: Point, southEnd: 1 | 2, lamp: Members, frame: Housing) {
  const corners = southEnd === 2 ? [0, 2] : [1];
  for (const [low, high, scale] of tiers) {
    const ring = scaled(plan, scale, pivot);
    recessedBands(ring, southEnd, low, high, frame);
    for (const k of corners) {
      const a = ring[(k + ring.length - 1) % ring.length], b = ring[k], c = ring[(k + 1) % ring.length];
      const turn = (d: number) => [
        offsetPoint([a, b], 1, d), offsetPoint([a, b, c], 1, d), offsetPoint([b, c], 0, d),
      ];
      const outer = turn(.853), inner = turn(.538), plant = turn(.815);
      const band = (path: Plan, y: number, h: number, back?: Plan) => {
        const point = ([x, z]: Point, s: number): Vec3 => [x, y + s * h * .5, z];
        for (let i = 1; i < path.length; i++) {
          const l = path[i - 1], r = path[i];
          lamp.quad(point(l, -1), point(r, -1), point(r, 1), point(l, 1));
          if (back) {
            const u = back[i - 1], v = back[i];
            frame.satin.quad(point(l, 1), point(r, 1), point(v, 1), point(u, 1));
            frame.satin.quad(point(u, -1), point(v, -1), point(r, -1), point(l, -1));
          }
        }
      };
      for (let j = low; j < high; j++) {
        if (j % 2 === 0 || j === high - 1) band(outer, slab(j) + .594, j === high - 1 ? .916 : .785, inner);
      }
      band(plant, slab(high) - .429, .729);
    }
  }
}

// A closed ring mitres the two concave returns as well as the outside corners.
// The inner edges seat in the spandrel. Leave the existing light faces clear.
function shelves(ring: Plan, low: number, high: number, { steel, satin, shadow }: Frame) {
  const loop = [ring[ring.length - 1], ...ring, ring[0]];
  const sections = ring.map((_, i) => section(loop, i + 1,
    [[.045, .112], [.88, .096], [.88, .036], [.045, .012]]));
  for (let j = low; j < high; j++) {
    const row = sections.map(s => s.map(p => p(slab(j))));
    for (let i = 0; i < row.length; i++) {
      const a = row[i], b = row[(i + 1) % row.length];
      satin.quad(a[0], a[1], b[1], b[0]);
      steel.quad(a[1], a[2], b[2], b[1]);
      shadow.quad(a[2], a[3], b[3], b[2]);
    }
  }
}

// West already has the river-side fins in bundRafflesWestShades. Its
// continuation across the roof garden uses only the five back segments.
export function rafflesFins(ring: Plan, low: number, high: number, { steel, satin }: Frame,
  start = 0, end = ring.length) {
  // The first two OSM edges are a single south face. Only its outer
  // quarters have heavy jambs, so keep their axes continuous across p[9].
  const left = length(ring[0], ring[1]), width = left + length(ring[1], ring[2]);
  const bottom = slab(low) + .086, top = slab(high) - 3.033;
  for (let i = start; i < end; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], span = length(a, b);
    const f = localFace(...a, Math.atan2(b[1] - a[1], b[0] - a[0]));
    const count = Math.round(span / 1.58);
    const jambs = i === 0 ? [width * .265 - .247] : i === 1 ? [width * .735 + .247 - left] :
      span > 30 ? [span * .427 - .247, span * .609 + .247] : [];
    // At the collinear OSM split the original east glazing starts with
    // another gasket, not a corner post. Omitting it gives a double bay.
    for (let k = i === 1 ? 0 : 1; k < count; k++) {
      const u = k * span / count + .0655;
      if (jambs.some(x => Math.abs(x - u) < .254)) continue;
      // The back is the original HK_M_Black gasket. The cut top is visible
      // in the open mechanical recess, with no louvres over the dark glass.
      const section = (y: number) => [
        f(u - .053, y, .102), f(u - .032, y, .5),
        f(u + .032, y, .5), f(u + .053, y, .102),
      ];
      const [l, p, q, r] = section(bottom), [h, s, t, v] = section(top);
      satin.quad(l, p, s, h);
      steel.quad(p, q, t, s);
      satin.quad(q, r, v, t);
      steel.quad(h, s, t, v);
    }
  }
}

export { tiers as rafflesTiers, slab as rafflesSlab, east as rafflesEastLot, centre as rafflesEastCentre };

// Two panes share the asymmetric centre cap in bundRafflesEastBase.
// Preserve the original lobby light behind a reflective outer pane.
function lobby(f: Face, span: number, { steel, satin, shadow }: Frame, stone: Members, glass: Members) {
  const bays = Math.round(span / 4.85), pitch = span / bays;
  // Three taller floors sit between the lobby and the first setback. The
  // coating lies outside the 43 mm lights but behind the 107 mm metal caps.
  const storey = (27 - 8.8) / 3;
  for (let level = 0; level < 3; level++) {
    const y = 8.8 + storey * level;
    const bottom = y + storey * .232, top = y + storey - (level === 2 ? .22 : .1);
    glass.quad(f(.089, bottom, .084), f(span, bottom, .084), f(span, top, .084), f(.089, top, .084));
  }
  const transom = [[4.648, .093], [4.636, .196], [4.589, .196], [4.573, .126], [4.525, .093]];
  const finish = [satin, steel, shadow, satin];
  for (let j = 0; j < bays; j++) {
    const x = j * pitch, split = x + pitch * .54;
    for (const [a, b] of [[x + .44, split - .043], [split + .043, x + pitch - .241]]) {
      glass.quad(f(a, 1.006, .098), f(b, 1.006, .098), f(b, 7.898, .098), f(a, 7.898, .098));
      // Sloping drip and recessed pressure plate below the clerestory.
      finish.forEach((m, n) => {
        const [y, d] = transom[n], [h, e] = transom[n + 1];
        m.quad(f(a, y, d), f(a, h, e), f(b, h, e), f(b, y, d));
      });
    }
    // Honed stone returns on the existing 315 mm pier, stainless joints,
    // and a bevel catching the available facade light at night.
    const l = x + .017, r = x + .301, start = .772, end = start + 5 * 1.447 - .016;
    const plan = [[l, .232], [l, .326], [l + .024, .35], [r - .024, .35], [r, .326], [r, .232]];
    for (const k of [1, 2, 4, 5]) {
      const [a, d] = plan[k - 1], [b, e] = plan[k];
      const m = k === 2 || k === 4 ? steel : stone;
      m.quad(f(a, start, d), f(b, start, e), f(b, end, e), f(a, end, d));
    }
    for (const k of [0, 1]) {
      const [a, d] = plan[k], [b, e] = plan[k + 1], [c] = plan[4 - k], [u] = plan[5 - k];
      satin.quad(f(a, end, d), f(b, end, e), f(c, end, e), f(u, end, d));
      shadow.quad(f(u, start, d), f(c, start, e), f(b, start, e), f(a, start, d));
    }
    const face = (m: Members, y: number, h: number) => {
      m.quad(f(l + .024, y, .35), f(r - .024, y, .35), f(r - .024, h, .35), f(l + .024, h, .35));
    };
    for (let course = 0; course < 5; course++) {
      const y = start + course * 1.447;
      if (course) face(shadow, y - .016, y);
      face(stone, y, y + 1.431);
    }
  }
}

export const raffles26: ShanghaiSite = {
  key: 'bundRafflesEastFrame26',
  ways: [],
  requires: [east],
  build(lots, material) {
    const { g, finish, outline, group } = block('Raffles East external frame', centre, lots, material);
    const ring = rafflesEastRing(outline(east), centre);
    const frame = {
      steel: new Members(g, finish('Brushed stainless edge', 0xbbc5cb, .56, .33, .055)),
      satin: new Members(g, finish('Satin fins', 0x778792, .45, .4, .028)),
      shadow: new Members(g, finish('Recessed soffit', 0x455462, .3, .49, .023)),
    };
    const stone = new Members(g, finish('Honed limestone', 0xcac0ad, .06, .62, .19));
    const glass = new Members(g, architecturalGlass(finish('Street glazing', 0x97b6c6, .21, .21, .001)));
    for (const [lo, hi, scale] of tiers) {
      const tier = scaled(ring, scale);
      shelves(tier, lo, hi, frame);
      rafflesFins(tier, lo, hi, frame);
    }
    // Only these three elevations are clear of the shopping centre.
    for (let i = 1; i <= 3; i++) {
      const a = ring[i], b = ring[i + 1];
      lobby(localFace(...a, Math.atan2(b[1] - a[1], b[0] - a[0])), length(a, b), frame, stone, glass);
    }
    for (const m of [frame.steel, frame.satin, frame.shadow, stone, glass]) m.flush();
    return group();
  },
};
