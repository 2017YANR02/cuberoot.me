import type { Material } from 'three';
import { panel, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';

type TreadMaterials = Record<'grate' | 'joint' | 'riser' | 'edge' | 'rub' | 'coping' | 'steel' | 'rubber' | 'lamp', Material>
  & { treads: readonly Material[] };

export const grateWidth = .94;

export function stairBays(a: number, b: number, channels: Plan) {
  const bounds = [a, ...channels.flatMap(([, v]) => [v - grateWidth / 2, v + grateWidth / 2]), b];
  return bounds.slice(1).map((right, i) => ({ left: bounds[i], right, grille: i % 2 === 1 }));
}

// Each tread has its own shadow line, projecting lip, light catching bevel
// and traction strip. A dark grille continues over every second plaza light.
export function riverStairTreads(g: CityGeometry, m: TreadMaterials, f: Face, start: number, end: number, bottom: number,
  top: number, count: number, a: number, b: number, channels: Plan = []) {
  const step = (end - start) / count, rise = (top - bottom) / count;
  const ranges: { left: number; right: number; material: Material; type: 'stone' | 'joint' | 'rib' }[] = [];
  for (const [k, { left, right, grille }] of stairBays(a, b, channels).entries()) {
    if (grille) {
      ranges.push({ left, right, type: 'rib', material: m.grate });
      continue;
    }
    const slabs = Math.max(1, Math.round((right - left) / 1.18));
    for (let j = 0; j < slabs; ++j) {
      const p = left + j * (right - left) / slabs, q = left + (j + 1) * (right - left) / slabs;
      const seam = j ? .007 : 0;
      if (seam) ranges.push({ left: p, right: p + seam, material: m.joint, type: 'joint' });
      ranges.push({ left: p + seam, right: q, material: m.treads[(j + k) % m.treads.length], type: 'stone' });
    }
  }

  for (let i = 0; i < count; ++i) {
    const u = start + step * i, y = bottom + rise * (i + 1);
    const p: Point[] = [
      [u, y - rise], [u, y - .033], [u - .014, y - .033], [u - .014, y - .009],
      [u - .005, y], [u + .046, y], [u + .077, y], [u + step, y],
    ];
    // Only illuminated grilles have negative V. Unwrap each pair from
    // -2 to 0, putting the second riser's lamp and its spill at V=-.90.
    const girth = p.slice(1).reduce((sum, [x, h], j) => sum + Math.hypot(x - p[j][0], h - p[j][1]), 0);
    for (const { left, right, type, material } of ranges) {
      const cross = (section: Point[], mat: Material) => ribbon(g, section.map(([x, h]) => f(x, h, left)),
        section.map(([x, h]) => f(x, h, right)), mat,
        type === 'rib' ? (d, v) => [v * grateWidth, i % 2 - 2 + d / girth] : undefined);
      if (type === 'stone') {
        cross(p.slice(0, 2), m.riser);
        cross(p.slice(1, 3), m.joint);
        cross(p.slice(2, 5), m.edge);
        cross(p.slice(4, 6), material);
        cross(p.slice(5, 7), m.rub);
        cross(p.slice(6, 8), material);
      } else {
        cross([p[0], p[1], p[2], p[3], p[4], p[7]], material);
      }
    }
    // Split each exposed cheek at the tread ends. Triangulating the entire
    // sawtooth outline leaves slivers along the line through all the noses.
    if (channels.length) for (const v of [a, b]) {
      const close = (low: Point[], high: Point[]) => {
        const side = (path: Point[]) => path.map(([x, h]) => f(x, h, v));
        ribbon(g, side(v === a ? low : high), side(v === a ? high : low), m.coping);
      };
      close([[u, bottom - .022], [u + step, bottom - .022]], [[u, y], [u + step, y]]);
      close([p[2], [u - .005, y - .033], p[1]], [p[3], p[4], [u, y]]);
    }
    if (i % 2 === 1) for (const [, v] of channels) {
      // Narrow luminaire recessed in the vertical face of the grate.
      panel(g, f, [.021, .101, .379], [-.008 + u, y - .086, v], m.steel);
      panel(g, f, [.008, .068, .328], [-.022 + u, y - .086, v], m.rubber);
      panel(g, f, [.005, .031, .291], [-.028 + u, y - .085, v], m.lamp);
    }
  }
}
