import { block, front, length, offsetPoint, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// SDIC Shanghai, 168 Yangshupu Road. The folded elevation, white frame
// and dark glass follow the existing Hongkou tower and bankN09.
// https://www.sdic.com.cn/cn/25years/list3-7.html
// https://guotoudasha.51cbd.com/static/picture/11.jpg
// The mitres, gaskets and folded metal thicknesses are estimates.
const way = 499430059;
const sill = 9.6, parapet = 187.52, pitch = (parapet - sill) / 32;

export const sdic26: ShanghaiSite = {
  key: 'north26Sdic',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('SDIC glazing junctions', [1034, 89], lots, material);
    const plan = outline(way);
    const steel = new Members(g, finish('folded steel', 0x758b99, .46, .32, .041));
    const seal = new Members(g, finish('rebated jambs', 0x243443, .33, .49, .016));
    const alloy = new Members(g, finish('drip edges', 0xb9c5c9, .54, .32, .062));

    // Positive u follows the original winding, west to east. The two
    // faces have different lengths. Use their offset intersection for
    // every depth so the crease stays closed above and below the sill.
    const faces = [0, 1].map(i => {
      const w = length(plan[i], plan[i + 1]);
      const f = front(plan[i + 1], plan[i]);
      const at: Face = (u, y, d) => f(u - w / 2, y, d);
      return { at, w };
    });
    const [west, east] = faces;
    function crease(y: number, d: number): Vec3 {
      const [x, z] = offsetPoint(plan, 1, d);
      return [x, y, z];
    }
    function wrap(m: Members, y: number, d: number, h: number, out: number, setback = 0) {
      const a = crease(y, d), b = crease(h, out);
      const u = west.w - setback;
      m.quad(west.at(u, y, d), a, b, west.at(u, h, out));
      m.quad(a, east.at(setback, y, d), east.at(setback, h, out), b);
    }

    // Do not bridge the luminous crossbars. Recess the seam behind
    // them and fold it back to the silver glass on both sides.
    function jamb(low: number, high: number, d: number) {
      const section = (y: number) => [
        west.at(west.w, y, .137), west.at(west.w, y, d - .026),
        crease(y, d), east.at(0, y, d - .026), east.at(0, y, .137),
      ];
      const a = section(low), b = section(high);
      for (let j = 0; j < 4; j++) {
        const m = j === 1 || j === 2 ? steel : seal;
        m.quad(a[j], a[j + 1], b[j + 1], b[j]);
      }
    }
    for (let k = 0; k < 32; k++) {
      const y = sill + pitch * k;
      // The two old shelf edges finish 85 mm short on each face.
      // Continue their exact slope and reach, including the soffit.
      jamb(k ? y - pitch + 1.22 : sill, y + .932, .475);
      wrap(seal, y + .932, .137, y + .932, .683, .085);
      wrap(steel, y + .932, .683, y + 1.22, .485, .085);
      wrap(seal, y + 1.22, .485, y + 1.22, .137, .085);
    }
    jamb(parapet - pitch + 1.22, parapet, .475);
    wrap(steel, parapet, .475, parapet, .31);
    wrap(steel, parapet, .31, 188, .31);
    // At zero offset both sides meet at a single vertex. Stop at
    // each cap's end instead of laying a second skin across its top.
    const crown = crease(188, .31), tip = crease(188, 0);
    alloy.triangle(west.at(west.w, 188, .31), crown, tip);
    alloy.triangle(crown, east.at(0, 188, .31), tip);

    // Lobby bays reuse base_storeys' actual pier and glazing divisions.
    // Return the head and sill into the glass, stopping at the original
    // full-depth ribs. The centre cap follows each existing black jamb.
    for (const { at, w } of faces) {
      const n = Math.round(w / 4.85), bay = w / n;
      for (let i = 0; i < n; i++) {
        const l = i * bay + .159 + .315 / 2;
        const r = i + 1 === n ? w : (i + 1) * bay + .159 - .315 / 2;
        const x = (i + .54) * bay;
        function strip(m: Members, y: number, d: number, h: number, out: number) {
          m.quad(at(l, y, d), at(r, y, d), at(r, h, out), at(l, h, out));
        }
        strip(alloy, .722, .19, .755, .218);
        strip(steel, .755, .218, .816, .015);
        strip(seal, 8.716, .015, 8.797, .174);
        strip(steel, 8.797, .174, 8.865, .174);
        const section = (y: number) => [
          at(x - .064, y, .041), at(x - .049, y, .135),
          at(x + .049, y, .135), at(x + .064, y, .041),
        ];
        const a = section(.764), b = section(8.792);
        for (let j = 0; j < 3; j++) {
          (j === 1 ? seal : steel).quad(a[j], a[j + 1], b[j + 1], b[j]);
        }
      }
    }
    wrap(seal, .005, .19, .722, .19);
    wrap(alloy, .722, .19, .755, .218);
    wrap(steel, .755, .218, .816, .015);
    wrap(seal, .816, .018, 8.716, .018);
    wrap(seal, 8.716, .015, 8.797, .174);
    wrap(steel, 8.797, .174, 8.86, .174);
    wrap(seal, 8.86, .174, 8.86, .46);
    wrap(steel, 8.86, .46, 9.58, .46);
    for (const m of [steel, seal, alloy]) m.flush();
    return group();
  },
};
