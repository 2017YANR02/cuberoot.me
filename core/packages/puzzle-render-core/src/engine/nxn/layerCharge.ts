import { type BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { axes, type Mold, turn, Y } from './speedMold';
import { EC } from './smartCore';

// WeiPo V5 AI. CN221846022U, figures 1, 3–9, paragraphs 49 and 53.
// The four charging pins pass through the lids, bodies, feet, centre cup
// and sphere to reach the pads on the encoder board. Bore diameter and
// spacing are estimates from the yellow face, in the 51 mm render frame.
// Two independent face photos give a pitch of .224 and a bore diameter
// of .047 face widths. Use one centre line right through to the PCB.
export const weiPoPorts = { offset: 5.71, radius: 1.19 } as const;
const { offset, radius } = weiPoPorts;
const segments = 24;
const directions = Array.from({length: segments}, (_, i) => {
  const a = (i + .5) * 2 * Math.PI / segments;
  return [Math.cos(a), Math.sin(a)];
});
const tangent = radius * Math.cos(Math.PI / segments);
const contacts = [-offset, offset].flatMap(x => [-offset, offset].map(z => new Vector3(x, 0, z)));

export function cornerSleeves(m: Mold, axis: number, resin: number, seat: number) {
  const w = axes[axis], center = new Vector3(offset, offset, offset).setComponent(axis, 0);
  turn(m, w, resin, [[19.09, 1.29], [19.09, 1.47], [19.18, 1.58], [seat, 1.58],
    [seat, 1.31], [seat - .11, radius], [19.22, radius], [19.09, 1.29]], segments, center, .52);
  turn(m, w, resin, [[10.04, 1.31], [10.04, 1.44], [10.18, 1.59], [11.24, 1.59],
    [11.37, 1.46], [11.37, 1.31], [11.25, radius], [10.16, radius], [10.04, 1.31]], segments, center, .55);
}

export function chargingCup(m: Mold, resin: number) {
  const down = Y.clone().negate();
  for (const p of contacts) {
    // Flared bosses on the four corners of the square centre cup.
    turn(m, down, resin, [[13.45, 1.28], [13.45, 1.4], [13.67, 1.73], [18.25, 1.73],
      [18.51, 1.54], [18.51, 1.32], [18.31, radius], [13.6, radius], [13.45, 1.28]], segments, p);
    turn(m, down, EC.lens, [[6.23, 1.36], [7.29, 1.4], [7.7, 1.34], [7.7, 1.29],
      [7.6, radius], [6.23, radius]], segments, p);
    turn(m, down, EC.pcb, [[5.73, 0], [5.73, 1.31], [6.03, 1.31], [6.03, 0]], segments, p);
    turn(m, down, EC.gold, [[6.04, .91], [6.09, .89], [6.12, .8], [6.12, 0]], segments, p, .84);
  }
}

// Subtract a polygonal tube from the existing curved and faceted moulds.
// Appending vertices leaves the pre-recorded adjustment ranges intact.
// Only static geometry intersects the pins. The moving ring is narrower.
export function openChannels(g: BufferGeometry, seat: number, axis?: number) {
  const corner = axis !== undefined;
  const w = axis ?? 1, u = (w + 1) % 3, v = (w + 2) % 3;
  const position = g.getAttribute('position');
  const original = position.count;
  const attrs = ['position', 'normal', 'surface', 'rimDistance'].map(name => {
    const source = g.getAttribute(name);
    return { name, source, width: source.itemSize, extra: [] as number[] };
  });
  const get = (i: number, k: number) => i < original
    ? position.array[3 * i + k] : attrs[0].extra[3 * (i - original) + k];
  const intersect = (i: number, j: number, t: number) => {
    const next = original + attrs[0].extra.length / 3;
    for (const { width, source, extra } of attrs) {
      const value = (a: number, k: number) => a < original
        ? source.array[width * a + k] : extra[width * (a - original) + k];
      for (let k = 0; k < width; ++k) extra.push(value(i, k) * (1 - t) + value(j, k) * t);
    }
    return next;
  };
  const indices = g.getIndex()!;
  const surface = g.getAttribute('surface');
  const out: number[] = [];
  for (let j = 0; j < indices.count; j += 3) {
    const a = indices.getX(j), b = indices.getX(j + 1), c = indices.getX(j + 2);
    // Only the coloured lid is already perforated. The liner overlaps
    // the lid by 0.04 mm, so its backing must still be cut at this depth.
    if (corner ? surface.getX(a) === w && Math.min(get(a, w), get(b, w), get(c, w)) >= seat - .001
      : Math.min(get(a, w), get(b, w), get(c, w)) >= -6.13) {
      out.push(a, b, c);
      continue;
    }
    const x = corner || get(a, u) + get(b, u) + get(c, u) >= 0 ? offset : -offset;
    const y = corner || get(a, v) + get(b, v) + get(c, v) >= 0 ? offset : -offset;
    const outside = (k: number, d: number) =>
      Math.min(get(a, k), get(b, k), get(c, k)) >= d + radius ||
      Math.max(get(a, k), get(b, k), get(c, k)) <= d - radius;
    if (outside(u, x) || outside(v, y)) {
      out.push(a, b, c);
      continue;
    }
    if (directions.some(([nx, ny]) => {
      const distance = (i: number) => nx * (get(i, u) - x) + ny * (get(i, v) - y);
      return Math.min(distance(a), distance(b), distance(c)) >= tangent - 1e-5;
    })) {
      out.push(a, b, c);
      continue;
    }
    let polygon = [a, b, c];
    // At each plane the outer polygon is final. Carry only the remaining
    // interior forward to the next plane. The last interior is the bore.
    for (const [nx, ny] of directions) {
      const inner: number[] = [], keep: number[] = [];
      const distance = (i: number) => nx * (get(i, u) - x) + ny * (get(i, v) - y) - tangent;
      for (let k = 0; k < polygon.length; ++k) {
        const p = polygon[k], q = polygon[(k + 1) % polygon.length];
        const s = distance(p), t = distance(q);
        if (s >= 0) keep.push(p);
        if (s <= 0) inner.push(p);
        if (s * t < 0) {
          const idx = intersect(p, q, s / (s - t));
          keep.push(idx);
          inner.push(idx);
        }
      }
      for (let n = 2; n < keep.length; ++n) out.push(keep[0], keep[n - 1], keep[n]);
      if (inner.length < 3) break;
      polygon = inner;
    }
  }
  for (const {name, source, width, extra} of attrs) {
    const values = new Float32Array(source.array.length + extra.length);
    values.set(source.array);
    values.set(extra, source.array.length);
    g.setAttribute(name, new Float32BufferAttribute(values, width));
  }
  g.setIndex(out);
}
