import { CylinderGeometry } from 'three';
import { between, block, front, length, localFace, offsetPoint, onFace, panel, ribbon, type Plan } from './space-shanghai-block';
import gallery from './space-shanghai-jinmao-gallery.json';
import lantern from './space-shanghai-jinmao-lantern.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The 2016 opening report describes two laminated glass layers on projecting
// stainless trusses (https://www.kankanews.com/detail/dVwrDaJA3y0). The edge
// section and fittings are estimates fitted to the existing 88F steelwork.
export const jinmaoDetail: ShanghaiSite = {
  key: 'jinmaoSkywalkEdges', ways: [], requires: [376075961],
  build(lots, material) {
    const { g, finish, group } = block('Jin Mao skywalk edges', [218, 1796], lots, material);
    const glass = finish('Laminate edges', 0x4c8b83, .282, .214, .104);
    const seal = finish('Setting strips', 0x262933, .42, .389, .101);
    const steel = finish('Satin steel saddles', 0xb5bec1, .66, .273, .15);
    const { walk } = gallery;
    const [axis, tread] = walk.y;
    // jinmaoGallery owns the walking surface and the 130 x 91 mm rails.
    // Close the gap above each rail, keeping every fitting below the tread.
    const bearing = axis + .091 / 2;
    const outside = walk.outside as Plan;
    for (const side of [outside, walk.inside.slice().reverse() as Plan]) {
      const row = (out: number, y: number) => side.map((_, i): Vec3 => {
        const [x, z] = offsetPoint(side, i, -out);
        return [x, y, z];
      });
      // Both outlines run with the exposed cut edge on their left. Miter
      // the shoe and polished arris through the bends at the panel joints.
      const shoe = row(.054, bearing + .006);
      const foot = row(.004, bearing + .006);
      const lower = row(.004, tread - .021);
      const upper = row(.004, tread - .018);
      const arris = row(.004, tread - .004);
      ribbon(g, row(.061, bearing), shoe, steel);
      ribbon(g, shoe, foot, seal);
      ribbon(g, foot, lower, glass);
      ribbon(g, lower, upper, seal);
      ribbon(g, upper, arris, glass);
      ribbon(g, arris, row(0, tread), glass);
    }

    // Use the same even-numbered joints as the cantilevers. The two end
    // posts are already part of the boarding gates and stay unobstructed.
    for (let j = 1; j < walk.brackets.length - 1; j++) {
      const [x, y, z] = walk.brackets[j][1];
      const [u, v] = offsetPoint(outside, 2 * j, -1);
      const face = localFace(x, z, Math.atan2(x - u, v - z));
      const low = y - .041, high = bearing + .015;
      panel(g, face, [.164, high - low, .046], [0, (low + high) / 2, .071], steel);
      panel(g, face, [.16, .012, .052], [0, high - .007, .031], steel);
      for (const h of [y, axis]) {
        const bolt = new CylinderGeometry(.024, .024, .017, 6);
        onFace(g, face, bolt.rotateX(Math.PI / 2).translate(0, h, .101), seal);
      }
    }
    return group();
  },
};

// A folded joint dies into its backing plate. Only its two cheeks are
// exposed, so don't submit a second, hidden pair of faces through the sheet.
function standingSeam(m: Members, [a, b, c]: Vec3[], [u, v, w]: Vec3[]) {
  m.quad(a, b, v, u);
  m.quad(b, c, w, v);
}

// Permasteelisa, Jin Mao Tower, crown and cladding details (see
// design/space/references/jin-mao.md). The folded profiles are estimates.
// Use the actual lantern post axes, recesses and sloped rims in root/132/0.
export const jinmaoFacadeDetail: ShanghaiSite = {
  key: 'jinmaoFacadeDetail', ways: [], requires: [376075961],
  build(lots, material) {
    const { g, finish, group } = block('Jin Mao lantern cladding', [218, 1796], lots, material);
    const silver = new Members(g, finish('Folded aluminium', 0xc9cdcc, .45, .46, .36));
    const edge = new Members(g, finish('Satin edges', 0xe2dfd2, .45, .36, .62));
    const shade = new Members(g, finish('Brushed returns', 0x73828a, .48, .4, .087));
    for (const [level, { links, posts, rails }] of lantern.levels.entries()) {
      const rim = links[1].top as Plan;
      const top = links[1].y[1];
      // Wrap the sheet over the terrace edge, mitring both the projecting
      // shoulders and re-entrant corners. The old 175 mm fascia stays below.
      const closed: Plan = [rim[rim.length - 1], ...rim, rim[0]];
      const fold = (out: number, rise: number) => rim.map((_, i): Vec3 => {
        const [x, z] = offsetPoint(closed, i + 1, -out);
        return [x, top + rise, z];
      });
      const lip = [fold(-.29, 0), fold(-.15, .13), fold(.145, .095), fold(.145, -.058), fold(-.043, -.12)];
      const upper = lantern.levels[level + 1]?.links[0].base as Plan | undefined;
      for (let i = 0; i < rim.length; i++) {
        const next = (i + 1) % rim.length;
        for (const [j, m] of [shade, silver, edge, shade].entries()) {
          m.quad(lip[j][i], lip[j][next], lip[j + 1][next], lip[j + 1][i]);
        }
        // Fan the standing seams from the shorter inner edge. Stop one
        // bay shy of the mitres where the sheet changes direction.
        if (!upper) continue;
        const bays = Math.ceil(length(upper[i], upper[next]) / 1.24);
        for (let k = 2; k <= bays - 2; k++) {
          const a = between(rim[i], rim[next], k / bays);
          const b = between(upper[i], upper[next], k / bays);
          const half = length(a, b) / 2, at = front(a, b);
          const ridge = (s: number) => [at(s, top - .004, .047), at(s, top + .056), at(s, top - .004, -.047)];
          standingSeam(shade, ridge(half), ridge(-half));
        }
      }

      // Each quarter has two fans of posts flanking a recessed screen.
      // The 82 x 230 mm steel spine lies diagonally across each post.
      // Its corners project up to 110 mm to either side of the axis.
      // Fold the cladding around the back and close the exposed head.
      const sides = rim.length / 5;
      const fan = posts.length / (2 * sides);
      for (const [index, [bottom, tip]] of posts.entries()) {
        const run = Math.floor(index / fan);
        const i = Math.floor(run / 2) * 5 + (run % 2 ? 4 : 0);
        const [x, z] = rim[i], [u, v] = rim[(i + 1) % rim.length];
        const yaw = Math.atan2(z - v, x - u);
        const section = ([px, py, pz]: number[], dy: number) => {
          const at = localFace(px, pz, yaw);
          const h = py + dy;
          return [at(.123, h, -.16), at(.123, h, .155), at(0, h, .23),
            at(-.123, h, .155), at(-.123, h, -.16)];
        };
        const a = section(bottom, links[0].y[0] - bottom[1] - .012), b = section(tip, .046);
        for (const [k, m] of [shade, silver, edge, shade, shade].entries()) {
          const j = (k + 1) % a.length;
          m.quad(a[k], b[k], b[j], a[j]);
        }
        edge.quad(b[4], b[3], b[1], b[0]);
        edge.triangle(b[3], b[2], b[1]);
      }

      // Each horizontal rail already exists. Set the blade heel inside it,
      // leaving the narrow returns at both ends of the recess exposed.
      const base = links[0].base as Plan;
      for (let i = 2; i < rim.length; i += 5) {
        const lower = front(base[i], base[i + 1]), higher = front(rim[i], rim[i + 1]);
        const width = length(base[i], base[i + 1]), cap = length(rim[i], rim[i + 1]);
        const spans = Math.ceil(width / 3.4);
        for (let k = 1; k < spans; k++) {
          const t = k / spans - .5;
          shade.strut(lower(t * width, links[0].y[0], .116), higher(t * cap, top, .116), .118);
        }
        for (const { xz, h, width: railWidth } of rails) {
          const row = xz as Plan;
          const face = front(row[i], row[i + 1]);
          const half = length(row[i], row[i + 1]) / 2 - .21;
          const heel = railWidth / 2 - .01;
          const blade = (u: number) => [
            face(u, h + .021, heel), face(u, h - .115, .365),
            face(u, h - .176, .365), face(u, h - .032, heel),
          ];
          const a = blade(half), b = blade(-half);
          for (const [k, m] of [silver, edge, shade].entries()) {
            m.quad(a[k], b[k], b[k + 1], a[k + 1]);
          }
          shade.quad(a[0], a[1], a[2], a[3]);
          shade.quad(b[3], b[2], b[1], b[0]);
        }
      }
    }

    // The eight wings above the screens turn through 45 degrees between
    // stages. Work from the plate faces: the existing beads sit ~20 mm
    // clear of the sheet, and the upper globe clears its bracket by ~98 mm.
    for (const { blades, frames, spheres } of lantern.wings) {
      const first = blades[0], last = blades[blades.length - 1];
      const [x, y, z] = spheres[blades.length];
      shade.strut(frames[1][1] as Vec3, [x, y, z], .17, 8);
      for (const side of ['a', 'b'] as const) {
        const other = side === 'a' ? 'b' : 'a';
        const seam = (blade: typeof first, i: number, depth: number): Vec3 => {
          const [u, h, v] = blade[side][i], [p, , q] = blade[other][i];
          const scale = depth / Math.hypot(u - p, v - q);
          return [u + (u - p) * scale, h, v + (v - q) * scale];
        };
        edge.strut(seam(first, 1, .034), seam(last, 2, .034), .117, 6);
        const rise = side === 'a' ? .046 : -.046;
        for (const blade of blades) {
          const ridge = (i: number): Vec3[] => {
            const [u, h, v] = seam(blade, i, -.014);
            return [[u, h + rise, v], seam(blade, i, .053), [u, h - rise, v]];
          };
          standingSeam(silver, ridge(0), ridge(1));
        }
      }
    }
    // Return the octagonal sheet seams into the uppermost hoop, keeping
    // the antenna point and the existing joint between mast sections clear.
    const lastHoop = lantern.hoops[lantern.hoops.length - 1].h;
    for (const mast of lantern.mast.slice(1, 3)) {
      const [y, end] = mast.y, high = Math.min(lastHoop, end);
      const ridge = ([x, z]: number[], h: number) => {
        const at = localFace(x, z, Math.atan2(-x, z));
        const width = Math.min(.055, .084 * Math.hypot(x, z));
        return [at(-width, h, -.6 * width), at(0, h, .84 * width), at(width, h, -.6 * width)];
      };
      const base = mast.base as Plan, tip = mast.top as Plan;
      for (const [i, p] of base.entries()) {
        const q = between(p, tip[i], (high - y) / (end - y));
        standingSeam(shade, ridge(p, y), ridge(q, high));
      }
    }
    for (const batch of [silver, edge, shade]) batch.flush();
    return group();
  },
};
