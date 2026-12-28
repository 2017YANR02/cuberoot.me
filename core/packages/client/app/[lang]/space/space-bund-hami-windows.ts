import { type Face } from './space-shanghai-block';
import { bay, pair, porch, seq, type Kit, type Mat } from './space-bund-hami-kit';

export type Sash = ReturnType<typeof casements>;
type Frame = 'steel' | 'narrow' | 'office' | 'loggia';

export function casements(k: Kit) {
  const { m, box, pane, frame, reveal } = k;

  function window(f: Face, x: number, w: number, sill: number, top: number, z: number, glass: Mat, type: Frame) {
    const h = top - sill, cy = (sill + top) / 2;
    const fine = type === 'steel' || type === 'narrow';
    const depth = fine ? .311 : .223;
    const metal = z - depth + .035;
    reveal(f, x, sill, top, w, z, depth + .02, fine ? m.shade : m.plaster);
    pane(f, x, cy, z - depth, w, h, glass);
    frame(f, x, cy, metal, w, h, fine ? .06 : .052, .075, m.iron);
    const rail = (y: number, thickness: number, along = .028) =>
      box(f, x, y, metal + along, w - .091, thickness, .036, m.iron);
    const bar = (t: number, a: number, b: number, thickness: number, along = .022) =>
      box(f, x + w * t, (a + b) / 2, metal + along, thickness, b - a, .043, m.iron);

    if (fine) {
      // Broad lights have four opening leaves below the fanlight. The
      // two outer lights have a wider middle leaf and paired sidelights.
      const cross = top - .363 * h;
      rail(cross, .072, .036);
      rail(cross + .183, .025);
      rail(cross - .179, .026);
      const divisions = type === 'steel' ? [-.25, 0, .25] : [-.276, .276];
      for (const t of divisions) {
        bar(t, sill + .049, cross - .02, .051, .034);
        if (t !== 0) bar(t, cross + .032, top - .046, .058, .039);
      }
      const slender = type === 'steel' ? [.187, .318, .433] : [.179, .404];
      for (const t of slender.flatMap(t => [-t, t])) {
        bar(t, sill + .05, cross - .028, .024, .011);
        bar(t, cross + .029, top - .052, .023, .013);
      }
      if (type === 'steel') for (const s of pair) bar(s * .066, sill + .047, cross - .025, .021, .012);
    } else {
      const n = type === 'loggia' ? 3 : Math.max(1, Math.round(w / .805));
      for (const i of seq(n - 1)) bar((i + 1) / n - .5, sill + .042, top - .04, .046);
      if (w > 1.29) rail(top - Math.min(.44, .23 * h), .033);
    }
    if (type !== 'loggia') {
      box(f, x, sill - .036, z - depth / 2 + .026, w + .111, .077, depth + .114, m.trim);
      if (fine) box(f, x, sill - .107, z - .014, w + .062, .077, .129, m.shade);
    }
  }

  function frenchDoors(f: Face, z: number, low: number, top: number, storey: 5 | 6 | 7 | 8) {
    const light = [1, 3, 2, 0][storey - 5];
    const holes: [number, number, number, number][] = [-bay, 0, bay].map(x => [x, 3.02, low + .078, top - .51]);
    k.row(f, -porch, porch, low, top, z, holes, m.shade);
    holes.forEach(([x, w, sill, head], i) => {
      window(f, x, w, sill, head, z, m.glass[(i + light) % 4], 'loggia');
      for (const s of pair) {
        const u = x + s * .496;
        box(f, u, sill + 1.14, z - .126, .017, .38, .03, m.brass);
        if (x && storey > 5) {
          box(f, x + s * .708, (low + top) / 2, z + .086, .162, top - low, .294, m.plaster);
        }
      }
    });
  }
  return { window, frenchDoors };
}
