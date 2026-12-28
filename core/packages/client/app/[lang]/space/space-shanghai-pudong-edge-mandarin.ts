import { DoubleSide } from 'three';
import type { Vec3 } from './space-state';
import { block, localFace, panel, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import hotels from './space-shanghai-north-hotels.json';
import finishes from './space-shanghai-north-materials.json';

// Twin curved rooflines and sign positions in the architect's elevation:
// https://arquitectonica.com/brochures/134210275-Arquitectonica-Hospitality.pdf#page=22
// The moCap screen above each name is a flat surface in the original loft.
// Match the 132 mm louvre pitch in space-shanghai-finishes. Blade folds and
// jamb returns are estimated from the original moCap frame and reveal sizes.
export const mandarinEdge: ShanghaiSite = {
  key: 'mandarinEdge',
  ways: [],
  requires: hotels.mandarin.ways,
  build(lots, material) {
    const hotel = hotels.mandarin;
    const { g, finish, group } = block('Mandarin curved crown screens', hotel.anchor as Point, lots, material);
    const [base, frame, recess, width, , depth] = finishes.moCap.slice(0, 6).map(Number);
    const blades = new Members(g, finish('inclined aluminium', base, .42, .36, .09));
    const hems = new Members(g, finish('folded edges', frame, .48, .33, .155));
    const jamb = finish('recessed mullions', recess, .36, .41, .08);
    blades.material.side = hems.material.side = DoubleSide;
    const pitch = .132;
    for (const wing of ['hotel', 'residence']) {
      const cap = hotel.parts.find(p => p.id === wing + '-crown')!;
      const rooms = hotel.parts.find(p => p.id === wing + '-rooms')!;
      const trim = (role: string) => hotel.trim.find(t => t.id === wing + '-' + role)!.lines;
      const sill = trim('final-spandrel')[0][0][1] + .137;
      const strips = trim('ne-strips');
      const first = rooms.front.findIndex(f => f[4] === 'moRoom');
      const last = rooms.front.findLastIndex(f => f[4] === 'moRoom');
      const lit = (x: number, z: number) => strips.some(([[u, , v]]) => Math.hypot(u - x, v - z) < .3);
      const top = cap.ceiling!;
      // Leave the original corner frames and full-height light strips clear.
      for (let i = first + 1; i < last; i++) {
        const [x, z] = cap.base[i], [a, b] = cap.base[i + 1];
        const dx = a - x, dz = b - z, span = Math.hypot(dx, dz);
        // The two wings wind in opposite directions. Follow the loft normals.
        const nx = Number(cap.front[i][0]), nz = Number(cap.front[i][1]);
        const start = lit(x, z) ? .139 : width * .43;
        const end = span - (lit(a, b) ? .139 : width * .43);
        const out = (s: number, y: number, d: number): Vec3 =>
          [x + dx * s / span + nx * d, y, z + dz * s / span + nz * d];
        const rise = (top[i + 1] - top[i]) / span;
        const limit = top[i] - .185;
        if (!lit(x, z)) {
          const post = localFace(x, z, Math.atan2(-nx, nz));
          panel(g, post, [width, limit - sill, depth + .038], [0, (limit + sill) / 2, .049], jamb);
        }
        // Cut each row to the inclined coping at the end of the run.
        const firstRow = Math.ceil((sill + .022 - 4.8) / pitch);
        for (let row = firstRow; ; row++) {
          const y = 4.8 + row * pitch;
          if (y + .051 > Math.max(limit, limit + span * rise)) break;
          const l = rise > 0 ? Math.max(start, (y + .051 - limit) / rise) : start;
          const r = rise < 0 ? Math.min(end, (y + .051 - limit) / rise) : end;
          if (r - l < .06) continue;
          const left = out(l, y + .012, depth), right = out(r, y + .012, depth);
          blades.quad(out(l, y + .051, -.008), out(r, y + .051, -.008), right, left);
          hems.quad(left, right, out(r, y - .016, depth - .006), out(l, y - .016, depth - .006));
        }
      }
    }
    blades.flush();
    hems.flush();
    return group();
  },
};
