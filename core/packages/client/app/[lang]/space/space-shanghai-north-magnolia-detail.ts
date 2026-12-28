import { block, offsetPoint, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { bays, floor, section } from './space-shanghai-white-magnolia-kit';
import type { Vec3 } from './space-state';

// Chua et al., CTBUH Shanghai 2014, p. 166, "Façades": a pair of aluminium
// fins at each spandrel, perforated and varying in depth with exposure.
// https://global.ctbuh.org/resources/papers/1860-Chua_2014_CitiesoftheFuture.pdf
// The existing tower supplies the deep lower shelf and the vertical fins.
// Match its coarser glass chords except at the three walkable window levels.
const modules = Array.from({ length: bays }, (_, i) => i);
const chords = modules.filter(i => i % 4 === 0 || Math.abs(i % 32 - 16) < 4);

// The lot includes both retail links. Use the office tower's two short
// opposite edges, not the centroid or the bearing of the shopping arcade.
function towerAngle(plan: Plan) {
  const tip = (i: 0 | 1, sign: number) => plan.reduce((a, b) => sign * a[i] > sign * b[i] ? a : b);
  const sw = tip(0, -1), se = tip(1, 1), nw = tip(1, -1), ne = tip(0, 1);
  return Math.atan2(se[1] - sw[1] + ne[1] - nw[1], se[0] - sw[0] + ne[0] - nw[0]);
}

type Profile = (depth: number, drop: number) => Vec3;

// Keep the top, return, underside and root watertight around each bend.
function fold(sheet: Members, edge: Members, a: Profile, b: Profile, from: number, to: number) {
  const low = (p: Profile, t: number) => p(t, .09);
  const high = (p: Profile, t: number) => p(t, .029 * t);
  sheet.quad(low(a, from), low(a, to), low(b, to), low(b, from));
  edge.quad(low(a, to), high(a, to), high(b, to), low(b, to));
  sheet.quad(high(a, to), high(a, from), high(b, from), high(b, to));
  sheet.quad(high(a, from), low(a, from), low(b, from), high(b, from));
}

// Resolve the perforated row only where visitors can look down onto it.
// The openings are grouped into slots. Their pitch is an estimate based
// on the width of one pane, not a fabrication drawing.
function punched(sheet: Members, edge: Members, a: Profile, b: Profile) {
  fold(sheet, sheet, a, b, 0, .54);
  fold(sheet, edge, a, b, .76, 1);
  const web = (u: number): Profile => (d, h) => {
    const p = a(d, h), q = b(d, h);
    return [p[0] + (q[0] - p[0]) * u, p[1], p[2] + (q[2] - p[2]) * u];
  };
  for (let i = 0; i < 6; i++) {
    const p = web((i + .17) / 6), q = web((i + .83) / 6);
    const corner = (profile: Profile, d: number, h: number) => profile(d, .029 * d + h);
    for (const h of [.005, .018]) {
      const [l, r] = h === .005 ? [p, q] : [q, p];
      sheet.quad(corner(l, .766, h), corner(l, .534, h), corner(r, .534, h), corner(r, .766, h));
    }
    for (const k of [p, q]) {
      const [l, r] = k === p ? [.534, .766] : [.766, .534];
      sheet.quad(corner(k, l, .005), corner(k, r, .005), corner(k, r, .018), corner(k, l, .018));
    }
  }
}

export const magnoliaDetail: ShanghaiSite = {
  key: 'whiteMagnoliaSunshades',
  ways: [],
  requires: [442978949],
  build(lots, material) {
    const site = block('White Magnolia upper sunshades', [-521.54, 236.7], lots, material);
    const angle = towerAngle(site.outline(442978949));
    const c = Math.cos(angle), s = Math.sin(angle);
    const sheet = new Members(site.g, site.finish('Brushed aluminium', 0xaebabc, .47, .37, .056));
    const edge = new Members(site.g, site.finish('Silver hems', 0xd6dedc, .49, .31, .092));
    // Stay above the retail parapets and below the six-band crown.
    for (let n = 5; n < 65; n++) {
      const lobby = n === 36 || n === 37, close = lobby || n === 51;
      // Align to the real sill geometry in the lobby and sample office.
      // Elsewhere use the +half-spandrel line of the tower's IFC glazing.
      const y = floor(n) + (lobby ? .132 : n === 51 ? .218 : .133 * (floor(n + 1) - floor(n)));
      const path = (close ? modules : chords).map(i => section(i, y));
      const closed = [path[path.length - 1], ...path, path[0]];
      const sections = path.map(([x, z], i): Profile => {
        const [u, v] = offsetPoint(closed, i + 1, -1);
        const dx = u - x, dz = v - z;
        // +Z is south. Estimate a 26–48 cm projection from the depth of
        // the existing lower shelf, with the longest return facing the river.
        const south = (dx * s + dz * c) / Math.hypot(dx, dz);
        const reach = .37 + .11 * south;
        // The taper is steepest just above the retail roofs. Seat the
        // underside inside the spandrel even there, clear of room interiors.
        const seat = close ? .007 : .018;
        return (t, drop) => {
          const out = (reach + seat) * t - seat;
          return [x + dx * out, y - drop, z + dz * out];
        };
      });
      sections.forEach((a, i) => {
        const b = sections[(i + 1) % sections.length];
        if (close) punched(sheet, edge, a, b);
        else fold(sheet, edge, a, b, 0, 1);
      });
    }
    for (const batch of [sheet, edge]) batch.flush(geo => geo.rotateY(-angle));
    return site.group();
  },
};
