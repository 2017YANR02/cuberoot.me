import { block, front, localFace, panel, scaled, sides, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Tower C, not the shorter D across the courtyard. The lettings plan gives
// 2,132–2,175 m² per floor, 10.15 m clear at the lobby and a 120 m parapet.
// https://www.blissoffice.com.cn/index/Article/show/catid/6/id/57.html
// Guozhan Road entrance, paired dark frames, uninterrupted glazed chamfers:
// https://www.lunengguojizhongxin.cn/static/picture/22.jpg
// https://www.workplace.sh.cn/resources/upload/a40c0a8332afdd8/1612010789167.jpeg
const way = 524011522;
const sill = .36, soffit = sill + 10.15, office = 11.5, pitch = 4.5, crown = 110.5;

export const bankH03: ShanghaiSite = {
  key: 'bankH03',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Luneng International Center C', [-1582, 7794], lots, material);
    const base = outline(way);
    // Keep the full OSM octagon as the landing. Set the upper glass back
    // to the published floor area, retaining the unequal corner cuts.
    const plan = scaled(base, .922);
    const south = front(plan[4], plan[5]);
    const axis = localFace(0, 0, Math.atan2(plan[4][1] - plan[5][1], plan[4][0] - plan[5][0]));
    const dark = new Members(g, finish('Insulated shadow boxes', 0x243848, .33, .39, .018));
    const metal = new Members(g, finish('Graphite paired frames', 0x354654, .58, .32, .03));
    const trim = new Members(g, finish('Silver edge profiles', 0xb7c5cb, .62, .26, .067));
    const stone = new Members(g, finish('Lobby travertine', 0xcac2ae, .09, .55, .115));
    const pane = new Members(g, curtain(finish('Low-E offices', 0x44677f, .43, .19, .001), 'laminate'));
    const clear = new Members(g, architecturalGlass(finish('Clear vision glass', 0x73909c, .32, .18, .001)));
    const blue = new Members(g, finish('Corner frit and roof screen', 0x7394ae, .46, .21, .052));
    const warm = new Members(g, finish('Amber interior light', 0xffda98, .09, .34, .82));
    const cool = new Members(g, finish('Cool ceiling panels', 0xc3deeb, .08, .36, .51));
    const pair = [-1, 1];

    // Clear bays share shallow rooms in groups. Leave the adjacent Low-E
    // panels on the city's reflection and night shader, with continuous UVs.
    const suite = (face: Face, l: number, r: number, y: number, seed: number) => {
      const top = y + 3.32, back = -1.44 - seed % 5 * .26;
      const light = seed % 3 === 0 ? warm : cool;
      sheet(clear, face, y, top, l, r, 0);
      sheet(blue, face, y, top, l, r, back);
      for (const [a, b] of [[l, r], [r, l]]) {
        const h = a === l ? y : top;
        metal.quad(face(a, h), face(b, h), face(b, h, back), face(a, h, back));
        dark.quad(face(a, h), face(a, h, back), face(a, y + top - h, back), face(a, y + top - h));
      }
      sheet(light, face, top - 1.28, top - .11, l + .18, r - .2, back + .03);
      const split = l + (r - l) * (.29 + .08 * (seed % 6));
      sheet(stone, face, y, top, split, split + .16, back * .59);
      if (seed % 4) sheet(trim, face, top - .26 - .16 * (seed % 9), top, l, split, -.17);
      sheet(dark, face, y, y + .66, split, r, back * .43);
      light.quad(face(l + .34, top - .09, -.9), face(r - .34, top - .09, -.9),
        face(r - .34, top - .09, -.4), face(l + .34, top - .09, -.4));
      // Furniture stays behind the low glass, clear of the lowered blind.
      const desk = (split + r) / 2;
      sheet(trim, face, y + .66, y + .74, split, r, back * .43);
      sheet(metal, face, y + .74, y + .99, desk - .042, desk + .042, back * .52);
      sheet(dark, face, y + .94, y + 1.36, desk - .36, desk + .36, back * .53);
      if (seed % 2) sheet(warm, face, y + 1.78, y + 1.92, l + .22, split - .19, back * .85);
    };

    function offices(face: Face, width: number, edge: number) {
      const bays = Math.round(width / 2.25), half = width / 2, step = width / bays;
      const at = (i: number) => -half + step * i;
      const u = edge * 23;
      // Eleven paired frames. One dark service row at mid-height is an
      // estimate, leaving 21 office levels above the double-height lobby.
      for (let row = 0; row < 22; row++) {
        const y = office + row * pitch;
        if (row === 11) {
          sheet(dark, face, y, y + pitch, -half, half, 0);
          for (let k = 0; k < 11; k++) {
            const h = y + .52 + k * .31;
            sheet(metal, face, h, h + .123, -half, half, .073);
          }
          continue;
        }
        sheet(dark, face, y + 3.32, y + 3.84, -half, half, 0);
        sheet(blue, face, y + 3.84, y + pitch, -half, half, 0);
        sheet(metal, face, y + 3.4, y + 3.48, -half, half, .05);
        metal.strut(face(-half, y + 3.83, .043), face(half, y + 3.83, .043), .119, 4, .087);
        // Advance by tenant bay groups. Seed both floor and facade so that
        // the two street elevations do not have matching lights and blinds.
        let first = 0;
        for (let i = 0; i < bays;) {
          const seed = Math.abs(Math.imul(1 + i + 31 * row + 709 * edge, 1597334677) ^ (row << 16));
          const next = Math.min(i + 2 + (seed >>> 7) % 3, bays);
          if (seed % 13 < 3 && next - i > 1 && i > 0 && next < bays) {
            sheet(pane, face, y, y + 3.32, at(first), at(i), 0, u + first, row, u + i, row + 1);
            suite(face, at(i), at(next), y, seed);
            first = next;
          }
          i = next;
        }
        sheet(pane, face, y, y + 3.32, at(first), half, 0, u + first, row, u + bays, row + 1);
      }
      // The leading edges of the pressed aluminium fins fold back into
      // both jambs. Projecting cross rails cast a shadow every second slab.
      for (let i = 0; i <= bays; i++) {
        const x = at(i);
        const fold = (m: Members, a: number, d: number, b: number, e: number) =>
          m.quad(face(x + b, office, e), face(x + b, crown, e),
            face(x + a, crown, d), face(x + a, office, d));
        fold(dark, -.225, 0, -.225, .51);
        fold(metal, -.225, .51, -.13, .64);
        fold(metal, -.13, .64, .13, .64);
        fold(trim, .13, .64, .225, .51);
        fold(dark, .225, .51, .225, 0);
      }
      for (let i = 0; i <= 11; i++) {
        const h = office + 2 * pitch * i;
        panel(g, face, [width + .47, .24, .84], [0, h - .09, .378], metal.material);
        sheet(trim, face, h - .04, h + .02, -half - .225, half + .225, .813);
      }
    }

    // Unbroken chamfer glass continues above the last paired frame and
    // turns across the ventilated roof screen. Corner seams stay finer.
    function screen(face: Face, width: number, corner: boolean) {
      const half = width / 2, low = corner ? office : crown;
      const n = Math.round(width / 1.17);
      sheet(blue, face, low, 120, -half, half, 0);
      for (let i = 0; i < n; i++) {
        const x = -half + width * i / n;
        sheet(metal, face, low, 120, x, x + .087, .042);
      }
      if (corner) {
        for (let i = 1; i <= 22; i++) {
          const y = office + pitch * i;
          sheet(metal, face, y - .16, y, -half, half, .071);
          sheet(trim, face, y - .74, y - .675, -half, half, .056);
        }
        for (const s of pair) {
          panel(g, face, [.13, crown - office, .39], [s * (half - .16), (office + crown) / 2, .106], trim.material);
        }
      }
      for (const h of [111.1, 117.9, 119.65]) sheet(metal, face, h, h + .13, -half, half, .073);
      panel(g, face, [width, .18, .62], [0, 119.91, -.21], trim.material);
    }

    // Actual octagonal thresholds, structural piers and clear glass down
    // to the plaza. The south opening is reserved for the revolving doors.
    g.extrude({ points: base }, -.42, .58, metal.material);
    g.extrude({ points: scaled(base, .972) }, .16, sill - .16, stone.material);
    g.extrude({ points: scaled(plan, 1.018) }, soffit, office - soffit, metal.material);
    sides(plan, (a, b, edge, width) => {
      const face = front(a, b), half = width / 2, corner = edge % 2 !== 0;
      const n = Math.round(width / 1.52);
      if (edge === 4) {
        sheet(clear, face, sill, 4.8, -half, -5.61, 0);
        sheet(clear, face, sill, 4.8, 5.61, half, 0);
        sheet(clear, face, 4.8, soffit, -half, half, 0);
      } else sheet(clear, face, sill, soffit, -half, half, 0);
      for (let i = 0; i < n; i++) {
        const x = -half + width * i / n;
        const bottom = edge === 4 && Math.abs(x) < 5.61 ? 4.8 : sill;
        sheet(metal, face, bottom, soffit, x, x + .082, .035);
      }
      for (const h of [4.8, 7.63, 10.23]) sheet(metal, face, h, h + .067, -half, half, .048);
      if (!corner) {
        const columns = width > 36 ? 5 : 4;
        for (let i = 0; i < columns; i++) {
          const x = width * ((i + .5) / columns - .5);
          if (edge === 4 && Math.abs(x) < 5.61) continue;
          panel(g, face, [1.2, 10.15, 1.27], [x, (sill + soffit) / 2, -1.48], stone.material);
          sheet(warm, face, .51, 10.36, x - .52, x - .446, -.822);
        }
        offices(face, width, edge);
      }
      screen(face, width, corner);
    });

    // A lit portal, two glass drums and the canopy's paired suspension rods.
    panel(g, south, [24.4, .18, 6.2], [0, .097, 4.93], stone.material);
    panel(g, south, [22.8, .175, 5.32], [0, .2675, 3.21], stone.material);
    panel(g, south, [23.2, .38, 6.48], [0, 4.82, 2.64], metal.material);
    panel(g, south, [23.25, .07, .12], [0, 4.97, 5.91], trim.material);
    panel(g, south, [22.95, .037, .14], [0, 4.66, 5.892], warm.material);
    // The C marker is mounted to the left jamb at the entry, below the
    // soffit. Draw its outline independently of any downloaded typeface.
    const arc = (i: number, radius: number) => {
      const t = .66 + (2 * Math.PI - 1.32) * i / 18;
      return south(-5.3 + radius * Math.cos(t), 2.81 + radius * Math.sin(t), .254);
    };
    for (let i = 0; i < 18; i++) dark.quad(arc(i, .46), arc(i + 1, .46), arc(i + 1, .314), arc(i, .314));
    panel(g, south, [.54, 3.32, .29], [0, 2.02, .08], metal.material);
    for (const s of pair) {
      const x = 2.64 * s;
      panel(g, south, [1.34, 9.97, 1.31], [s * 11.02, 5.35, .12], metal.material);
      metal.strut(south(6.39 * s, 4.96, 5.31), south(6.39 * s, 8.4, -.07), .085, 6);
      panel(g, south, [1.11, 4.34, 1.12], [s * 5.31, 2.53, -.34], stone.material);
      panel(g, south, [4.98, 1.11, .44], [x, 4.19, -.21], dark.material);
      panel(g, south, [4.86, .091, .14], [x, 3.79, .068], warm.material);
      for (let j = 0; j < 4; j++) {
        const d = 2.46 + j * 1.83, u = s * 12.47;
        metal.strut(south(u, -.08, d), south(u, .83, d), .168, 8);
        warm.strut(south(u, .83, d), south(u, .92, d), .169, 8);
      }
      for (const y of [.43, 3.61]) {
        const ring = Array.from({ length: 16 }, (_, j) => south(x + 1.89 * Math.cos(j * Math.PI / 8),
          y, 1.89 * Math.sin(j * Math.PI / 8)));
        trim.chain(ring, .114, 4, true);
      }
      const p = (j: number, h: number) => south(x + 1.87 * Math.cos(j * Math.PI / 8), h, 1.87 * Math.sin(j * Math.PI / 8));
      for (let j = 0; j < 16; j++) {
        if (j % 8 < 2 || j % 8 >= 6) clear.quad(p(j, .43), p(j, 3.61), p(j + 1, 3.61), p(j + 1, .43));
        if (j % 4 === 1) {
          clear.quad(south(x, .43), south(x, 3.61), p(j, 3.61), p(j, .43));
          trim.strut(p(j, .43), p(j, 3.61), .082);
        }
      }
      trim.strut(south(x, .36), south(x, 3.64), .14, 8);
      for (const sign of pair) {
        const jamb = x + 2.19 * sign;
        sheet(clear, south, sill, 3.66, jamb - .34, jamb + .34, 0);
      }
    }
    for (let i = -8; i <= 8; i++) {
      panel(g, south, [.091, .124, 5.86], [1.32 * i, 4.592, 2.91], trim.material);
      if (i % 2) panel(g, south, [.072, .046, 4.14], [1.32 * i, 4.512, 2.91], warm.material);
    }
    // Recessed stone lift core and reflected light across the lobby ceiling.
    panel(g, axis, [18.2, 10.15, 23.6], [0, (sill + soffit) / 2, 0], stone.material);
    for (const s of pair) {
      for (const z of [-6.4, -2.43, 2.43, 6.4]) {
        panel(g, axis, [.32, 3.6, 2.48], [9.19 * s, 2.16, z], metal.material);
        for (const leaf of pair) {
          panel(g, axis, [.08, 3.36, .98], [9.38 * s, 2.04, z + .512 * leaf], trim.material);
        }
        panel(g, axis, [.091, .123, 1.32], [9.39 * s, 4.17, z], warm.material);
      }
      panel(g, axis, [.14, .12, 22.94], [9.13 * s, 8.47, 0], warm.material);
      for (let j = 0; j < 6; j++) {
        const d = 12.23 + j * .94;
        panel(g, axis, [.16, .132, 39.4], [s * d, soffit - .07, 0], trim.material);
      }
    }
    panel(g, axis, [10.84, 1.06, 1.3], [0, .89, 15.5], metal.material);
    panel(g, axis, [10.96, .14, 1.39], [0, 1.45, 15.5], stone.material);
    for (let j = -4; j <= 4; j++) {
      panel(g, axis, [.12, .061, 39.23], [j * 4.08, soffit - .039, 0], warm.material);
      sheet(warm, axis, .6, 10.22, j * 2.02 - .055, j * 2.02 + .055, 11.84);
    }

    // The screen hides the service deck. Heights and plant positions are
    // estimates. Keep all equipment below the photographed flat skyline.
    g.extrude({ points: scaled(plan, .987) }, 116.71, .44, metal.material);
    sides(scaled(plan, .982), (a, b, _, width) => {
      const inside = front(b, a);
      sheet(trim, inside, 117.08, 119.92, -width / 2, width / 2, 0);
      sheet(metal, inside, 117.17, 117.41, -width / 2, width / 2, .042);
    });
    panel(g, axis, [17.2, 2.49, 20], [0, 118.395, 0], blue.material);
    panel(g, axis, [17.62, .16, 20.42], [0, 119.72, 0], trim.material);
    for (const s of pair) {
      for (const t of pair) {
        panel(g, axis, [7.43, 1.87, .18], [s * 4.19, 118.42, t * 10.03], dark.material);
        for (let k = 0; k < 7; k++) {
          panel(g, axis, [7.37, .085, .24], [s * 4.19, 117.69 + k * .243, t * 10.16], metal.material);
        }
      }
      // The project uses solar hot water. Tilt the collectors towards
      // Guozhan Road and carry the return headers back to the enclosure.
      // https://www.colliers.com.cn/zh-cn/news/bc24-20240701lunengcenter
      for (const z of [13.5, 17.7]) {
        const x = s * 6.13;
        metal.quad(axis(x - 5.43, 117.36, z + 1.24), axis(x + 5.43, 117.36, z + 1.24),
          axis(x + 5.43, 118.59, z - 1.24), axis(x - 5.43, 118.59, z - 1.24));
        trim.strut(axis(x - 5.45, 118.65, z - 1.24), axis(x + 5.45, 118.65, z - 1.24), .17, 8);
        for (let i = -8; i <= 8; i++) {
          const u = x + i * .633;
          blue.strut(axis(u, 117.45, z + 1.24), axis(u, 118.68, z - 1.24), .172, 6);
          if (i % 4 === 0) trim.strut(axis(u, 117.13, z - 1.24), axis(u, 118.57, z - 1.24), .125);
        }
      }
      trim.strut(axis(s * .72, 118.64, 9.9), axis(s * .72, 118.64, 16.46), .146, 6);
      for (let i = 0; i < 2; i++) {
        const x = s * (1.58 + i * .39), z = -16.71 + i * .39, end = s * (13.09 - i * .39);
        trim.chain([axis(x, 117.33, -10), axis(x, 117.33, z), axis(end, 117.33, z),
          axis(end, 117.33, -12.87)], .193, 6);
      }
      for (let j = -2; j <= 2; j++) {
        const x = 13.08 * s, z = 5.4 * j;
        panel(g, axis, [4.66, 1.52, 4.2], [x, 117.91, z], dark.material);
        for (let v = -4; v <= 4; v++) {
          panel(g, axis, [4.48, .098, .19], [x, 118.72, z + v * .462], trim.material);
        }
      }
    }
    for (const m of [dark, metal, trim, stone, pane, clear, blue, warm, cool]) m.flush();
    return group();
  },
};
