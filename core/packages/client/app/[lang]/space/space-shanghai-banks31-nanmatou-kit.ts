import type { Material } from 'three';
import {
  block, counterclockwise, front, length, localFace, offsetPoint, panel, planPoint, type Face, type Lot,
  type Plan, type Point,
} from './space-shanghai-block';
import { plinthBottom } from './space-shanghai-banks31-nanmatou-plan';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// A09 and A02 have dissimilar rooflines but share survey axes. u increases
// from Shibo Avenue to Bocheng Road, v to the southwest (towards the arena).
// Every alignment comes from the outline which this site actually retires.
type Parcel = number | { anchor: Point; perimeter: Plan };

export function riverLot(name: string, lots: Lot, material: MaterialFactory, way: Parcel,
  corner: number, glass: number, metal: number, accent = 0x244b78) {
  const centre = (poly: Plan): Point =>
    [Math.round((poly[0][0] + poly[2][0]) / 2), Math.round((poly[0][1] + poly[2][1]) / 2)];
  const anchor = typeof way === 'number' ? centre(lots.get('way/' + way)!.points) : way.anchor;
  const site = block(name, anchor, lots, material);
  const { g, finish } = site;
  const batch = (m: Material) => new Members(g, m);
  const m = {
    skin: batch(curtain(finish('Low-E office glass', glass, .39, .2, .002), 'laminate')),
    clear: batch(curtain(finish('Lobby and gallery', 0x648391, .31, .183, .003), 'entrance')),
    fascia: batch(exteriorFinish(finish('Cladding', metal, .39, .35, .057), 'aluminium')),
    shade: batch(finish('Recessed transoms', 0x283744, .38, .39, .035)),
    trim: batch(finish('Satin mullions', 0x9fa9ac, .46, .37, .06)),
    grille: batch(exteriorFinish(finish('Rooftop screens', 0x63707a, .37, .42, .038), 'louvre')),
    stone: batch(exteriorFinish(finish('Terrace', 0xb5afa5, .052, .63, .04), 'ashlar')),
    bed: batch(bedding(finish('Planting', 0x5e784e, .012, .88, .045))),
    glow: batch(finish('Recessed lights', 0xffdaa2, .16, .4, 1.48)),
    accent: batch(finish('Enamel', accent, .21, .42, .34)),
  };

  function axes(id: Parcel, start: number) {
    // A commercial land-use boundary can orient a campus but does not
    // retire any building or justify paving over the whole block.
    const plan = counterclockwise(typeof id === 'number' ? site.outline(id)
      : id.perimeter.map(([x, z]): Point => [x - anchor[0], z - anchor[1]]));
    if (typeof id === 'number') g.extrude({ points: plan }, plinthBottom, .161 - plinthBottom, m.stone.material);
    const a = plan[start], b = plan[(start + 1) % plan.length], c = plan[(start + plan.length - 1) % plan.length];
    const frame = localFace(...a, Math.atan2(b[1] - a[1], b[0] - a[0]));
    const point = (u: number, v: number) => planPoint(frame, u, v);
    const face = (u: number, v: number, x: number, z: number) => front(point(u, v), point(x, z));
    const box = (mat: Members, x: number, z: number, y: number, w: number, d: number, h: number) =>
      panel(g, frame, [w, h, d], [x, y, z], mat.material);
    const slab = (mat: Members, ring: Plan, lo: number, hi: number) =>
      g.extrude({ points: ring.map(p => point(...p)) }, lo, hi - lo, mat.material);

    // Break UV addresses at each facade, preserving a continuous pane grid
    // through radiused corners. 1 UV unit = one floor by one glazing bay.
    function wrap(mat: Members, ring: Plan, lo: number, hi: number, count: number,
      upper = ring, pitch = 1.48, base = 0) {
      let u = 0;
      ring.forEach((p, i) => {
        const j = (i + 1) % ring.length, q = ring[j];
        const end = u + Math.max(1, Math.round(length(p, q) / pitch));
        const at = (r: Point, y: number) => frame(r[0], y, r[1]);
        mat.quad(at(p, lo), at(upper[i], hi), at(upper[j], hi), at(q, lo), u, base, end, base + count);
        u = end;
      });
    }

    // The projecting returns are visible from boats and rooftops alike.
    // A shared offset keeps the three faces joined around curved corners.
    function band(mat: Members, ring: Plan, y: number, height: number, depth: number,
      shift: (p: Point) => number = () => 0, skip?: (a: Point, b: Point) => boolean) {
      const closed = [ring[ring.length - 1], ...ring, ring[0]];
      const rim = ring.map((p, i) => {
        const [u, v] = offsetPoint(closed, i + 1, -depth);
        const low = y + shift(p), high = low + height;
        return [frame(p[0], low, p[1]), frame(u, low, v), frame(u, high, v), frame(p[0], high, p[1])];
      });
      rim.forEach((a, i) => {
        const j = (i + 1) % rim.length, b = rim[j];
        if (skip?.(ring[i], ring[j])) return;
        for (let k = 0; k < 3; k++) mat.quad(a[k], a[k + 1], b[k + 1], b[k]);
      });
    }
    return { w: length(a, b), d: length(c, a), frame, face, point, box, slab, wrap, band };
  }
  function door(f: Face, span: number, canopy = 1.84) {
    const cross = (mat: Members, u: number, y: number, out: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [u, y, out], mat.material);
    // Two pairs of closed glass doors, with transom, jambs and paired pulls.
    sheet(m.shade, f, .16, 3.77, -span / 2, span / 2, .056);
    sheet(m.clear, f, .21, 3.66, .085 - span / 2, span / 2 - .085, .092, 10, 0, 14, 1);
    for (let j = -2; j <= 2; j++) cross(m.trim, j * span / 4, 1.96, .117, .073, 3.6, .1);
    for (const hand of [-1, 1]) for (const sign of [-1, 1])
      cross(m.fascia, sign * span / 4 + hand * .126, 1.35, .201, .044, 1.34, .069);
    cross(m.fascia, 0, 3.88, canopy / 2, span + 1.38, .24, canopy);
    cross(m.glow, 0, 3.74, canopy - .18, span + .87, .047, .055);
    const tread = Math.min(.96, canopy - .04);
    cross(m.stone, 0, .111, tread / 2, span + 1.18, .115, tread);
  }
  function group() {
    for (const part of Object.values(m)) part.flush();
    return site.group();
  }
  return { ...site, ...axes(way, corner), axes, m, door, group };
}
export type RiverLot = ReturnType<typeof riverLot>;

export function rect(x: number, z: number, u: number, v: number): Plan {
  return [[x, z], [u, z], [u, v], [x, v]];
}

export function rounded(x: number, z: number, u: number, v: number, r: number, steps = 4): Plan {
  const corners = rect(u - r, v - r, x + r, z + r);
  return corners.flatMap(([cx, cz], i) => Array.from({ length: steps + 1 }, (_, j): Point => {
    const a = (i + j / steps) * Math.PI / 2;
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
  }));
}

// Enclosed lift overruns and a lower plant deck. Paired vent banks sit inside
// the parapet and never set the height of the visible curtain wall.
export function plant(k: Pick<RiverLot, 'box' | 'm'>, x: number, z: number, y: number, w: number, d: number) {
  const { box, m } = k;
  box(m.grille, x, z, y + .88, w, d, 1.82);
  box(m.trim, x, z, y + 1.86, w + .19, d + .19, .18);
  box(m.shade, x, z, y + 1.97, w - .54, d - .55, .1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    box(m.grille, x + sx * w * .233, z + sz * d * .24, y + 2.26, .433 * w, .422 * d, .5);
}
