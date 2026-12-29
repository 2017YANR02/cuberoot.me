import { IcosahedronGeometry } from 'three';
import { between, block, front, length, localFace, panel, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The long hall north of the cruise terminal, within the old Huangpu wharf.
// https://www.openstreetmap.org/way/307126049
// The historical photograph shows three paired lancets, a stepped crest,
// recessed arches in the lower storey and a brick-walled garden entrance.
// https://www.sohu.com/a/46235597_105227
// https://photocdn.sohu.com/20151203/mp46235597_1449142438155_1_th.jpeg
// The two orthophotos locate the hips, western rooflight and side lawn.
// https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/tile/19/214188/439111
// https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/tile/19/214188/439112
// OSM supplies the 77.1 x 26.7 m footprint only. Eaves, window pitch,
// gate setback, rear service openings and lighting are estimates. The
// generic 12 m height is used as a ridge datum, not a measured elevation.
const way = 307126049;
const signs = [-1, 1] as const;

export const bankD03: ShanghaiSite = {
  key: 'bankD03', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Huangpu wharf north hall', [1449.8, 93.75], lots, material);
    const ring = outline(way);
    const [nw, sw, se, ne] = ring;
    if (ring.length !== 4 || Math.abs(length(nw, ne) - 77.1) > .3 || Math.abs(length(nw, sw) - 26.74) > .3) {
      throw Error('Review the north hall roof and entrance against the revised wharf plan');
    }
    const half = length(nw, ne) / 2, depth = length(nw, sw) / 2;
    const at = localFace(...between(nw, se, .5), Math.atan2(ne[1] - nw[1], ne[0] - nw[0]));
    const north = front(nw, ne), south = front(se, sw), west = front(sw, nw), east = front(ne, se);
    const brick = new Members(g, exteriorFinish(finish('old pressed brick', 0xa2624e, .025, .83, .12), 'brick'));
    const red = new Members(g, exteriorFinish(finish('red brick dressings', 0xbd725b, .04, .77, .20), 'brick'));
    const stone = new Members(g, finish('limestone dressings', 0xe0d4bd, .052, .68, .25));
    const iron = new Members(g, finish('wrought iron', 0x293037, .53, .41, .042));
    const glass = new Members(g, finish('smoke blue glass', 0x49626b, .31, .21, .13));
    const amber = new Members(g, finish('lit panes', 0xd2b082, .17, .27, 1.33));
    const oak = new Members(g, finish('panelled oak', 0x63392c, .07, .56, .112));
    const slate = new Members(g, exteriorFinish(finish('slate roof and flags', 0x717a7c, .14, .61, .079), 'tile'));
    const grass = new Members(g, finish('garden turf and hedges', 0x57743e, .025, .92, .042));
    const box = (m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], m.material);
    function pane(m: Members, f: Face, l: number, r: number, b: number, t: number, d: number) {
      m.quad(f(l, b, d), f(r, b, d), f(r, t, d), f(l, t, d), l, b, r, t);
    }
    const eaves = 9.34, ridge = 12, portal = 6.43;

    // Build the window reveals out of the brickwork. The inner skin sits
    // behind the arch, so the sill, head and glazing cast distinct shadows.
    function bay(f: Face, x: number, span: number, index: number, loading: boolean) {
      const l = x - span / 2, r = x + span / 2;
      for (let floor = 0; floor < 2; floor++) {
        const door = !floor && loading;
        const base = floor ? 4.49 : -.045, top = floor ? eaves : 4.49;
        const sill = floor ? 5.5 : door ? .012 : .78;
        const spring = floor ? 7.55 : 3.1;
        const halfWidth = door ? 1.26 : floor ? .88 : .921;
        const left = x - halfWidth, right = x + halfWidth;
        const rise = door ? .375 : .271;
        const h = (u: number) => spring + rise * (1 - ((u - x) / halfWidth) ** 2);
        const infill = door ? oak : (index * 7 + floor * 11) % 13 < 2 ? amber : glass;
        pane(brick, f, l, left, base, top, 0);
        pane(brick, f, right, r, base, top, 0);
        pane(brick, f, left, right, base, sill, 0);
        pane(infill, f, left, right, sill, spring, -.212);
        brick.quad(f(left, sill), f(right, sill), f(right, sill, -.212), f(left, sill, -.212));
        for (const side of signs) {
          const edge = x + side * halfWidth;
          brick.quad(f(edge, sill, side === 1 ? -.212 : 0), f(edge, sill, side === 1 ? 0 : -.212),
            f(edge, spring, side === 1 ? 0 : -.212), f(edge, spring, side === 1 ? -.212 : 0));
        }
        for (let j = 0; j < 4; j++) {
          const a = left + j * halfWidth / 2, b = left + (j + 1) * halfWidth / 2;
          const ha = h(a), hb = h(b);
          brick.quad(f(a, ha + .19), f(b, hb + .19), f(b, top), f(a, top));
          red.quad(f(a, ha), f(b, hb), f(b, hb + .19), f(a, ha + .19));
          red.quad(f(a, ha), f(a, ha, -.212), f(b, hb, -.212), f(b, hb));
          infill.triangle(f(x, spring, -.212), f(b, hb, -.212), f(a, ha, -.212));
        }
        const middle = (sill + spring) / 2;
        for (const u of [-.51, 0, .51]) {
          const q = x + u * halfWidth;
          pane(iron, f, q - .032, q + .032, sill, h(q) - .009, -.191);
        }
        for (const y of [middle, spring]) pane(iron, f, left, right, y - .034, y + .034, -.18);
        box(door ? slate : stone, f, x, sill - .066, -.043, halfWidth * 2 + .24, .14, .402);
        if (door) {
          for (const side of signs) {
            box(iron, f, x + side * .105, 1.32, -.155, .042, .59, .134);
            box(iron, f, x + side * .62, 2.59, -.188, .96, .5, .064);
          }
        }
      }
      // Brick piers separate the two tiers of sash windows.
      box(red, f, l + .137, 4.67, .058, .288, 9.31, .184);
    }

    function row(f: Face, l: number, r: number, n: number, doors: number[], offset: number) {
      const step = (r - l) / n;
      for (let j = 0; j < n; j++) {
        bay(f, l + (j + .5) * step, step, j + offset, doors.includes(j));
      }
      for (const j of [1, n - 1]) {
        const x = l + j * step + .147;
        box(iron, f, x, 4.632, .175, .109, 9.29, .114);
        for (const y of [.43, 4.55, 8.94]) box(slate, f, x, y, .173, .164, .061, .169);
      }
      for (const [y, height, width] of [[.216, .47, .098], [4.479, .183, .134], [8.948, .25, .21]]) {
        if (y < 1 && doors.length) {
          for (let i = 0; i < n; i++) {
            if (!doors.includes(i)) box(red, f, l + (i + .5) * step, y, 0, step - .312, height, width);
          }
        } else box(red, f, (l + r) / 2, y, 0, r - l - .32, height, width);
      }
    }
    row(north, -half, -portal, 9, [], 1);
    row(north, portal, half, 9, [], 13);
    row(south, -half, half, 22, [4, 10, 11, 17], 26);
    row(west, -depth, depth, 7, [3], 55);
    row(east, -depth, depth, 7, [1, 5], 62);
    box(slate, at, 0, -.217, 0, half * 2 + 1.32, .454, depth * 2 + 1.27);

    // The central arch rises past the eaves. Keep even the recessed
    // window in front of the projecting roof, with masonry returns.
    const porch: Face = (u, y, d = 0) => north(u, y, d + .446);
    for (const s of signs) {
      box(red, north, s * (portal - .152), 4.657, .147, .281, 9.359, .698);
    }

    // Three Gothic bays. Each lower door has a second, taller lancet
    // directly above it. Two parabolic branches meet at a sharp apex.
    function lancet(x: number, r: number, sill: number, shoulder: number, rise: number, door: boolean) {
      const f = porch, face = .622, inset = .275, border = .187;
      const form = (u: number) => Math.sqrt(Math.max(0, (1 - Math.abs(u)) * (1 + .35 * Math.abs(u))));
      const infill = door && x !== 0 ? oak : glass;
      const cap = door ? 5.19 : x ? 9.57 : 10.68;
      pane(infill, f, x - r, x + r, sill, shoulder, inset);
      for (const s of signs) {
        box(stone, f, x + s * (r + border / 2), (shoulder + sill) / 2, (face + inset) / 2,
          border, shoulder - sill, face - inset + .008);
      }
      for (let i = 0; i < 16; i++) {
        const u = -Math.cos(Math.PI * i / 16), v = -Math.cos(Math.PI * (i + 1) / 16);
        const point = (q: number, extra: number, d: number) =>
          f(x + (r + extra) * q, shoulder + (rise + extra) * form(q), d);
        const a = point(u, 0, face), b = point(v, 0, face);
        const c = point(v, border, face), d = point(u, border, face);
        stone.quad(a, b, c, d);
        stone.quad(a, point(u, 0, inset), point(v, 0, inset), b);
        stone.quad(d, c, point(v, border, .49), point(u, border, .49));
        red.quad(point(u, border, .49), point(v, border, .49),
          f(x + (r + border) * v, cap, .49), f(x + (r + border) * u, cap, .49));
        infill.triangle(f(x, shoulder, inset), point(v, 0, inset), point(u, 0, inset));
      }
      if (door) {
        for (const s of signs) {
          const u = x + s * r * .5;
          for (const y of [.47, 1.82]) {
            const h = y < 1 ? .57 : 1.85;
            pane(x ? oak : amber, f, u - r * .397, u + r * .397, y - h / 2, y + h / 2, .294);
            for (const k of signs) {
              box(oak, f, u + k * r * .401, y, .323, .066, h + .074, .099);
              box(oak, f, u, y + k * h / 2, .318, r * .825, .07, .083);
            }
          }
          box(stone, f, x + s * .112, 1.42, .356, .041, .639, .157);
        }
        box(iron, f, x, 1.513, .316, .067, 2.90, .097);
      } else {
        // Narrow leaded lights behind the outer archivolt.
        for (let j = -3; j <= 3; j++) {
          const q = j / 4, u = x + q * r, h = shoulder + rise * form(q) - sill;
          box(iron, f, u, sill + h / 2, .301, .047, h, .066);
        }
        for (let j = -4; j < 4; j++) {
          const u = x + r * j / 4;
          for (let k = 0; k < 3; k++) {
            const b = sill + (shoulder - sill) * k / 3;
            const h = (shoulder - sill) / 3;
            if ((k + j + 7) % 4 === 0) pane(amber, f, u, u + r / 4, b, b + h, .281);
            const lead = .2983 + .005 * k + .0015 * j;
            iron.strut(f(u, b, lead), f(u + r / 4, b + h, lead), .022);
            iron.strut(f(u, b + h, lead + .021), f(u + r / 4, b, lead + .021), .022);
          }
        }
        box(stone, f, x, sill - .092, .452, r * 2 + .413, .19, .379);
      }
    }

    for (const x of [-4.06, 0, 4.06]) {
      const r = x ? 1.097 : 1.483;
      lancet(x, r, .047, 3.049, x ? 1.173 : 1.521, true);
      lancet(x, r, 5.264, x ? 6.893 : 7.807, x ? 1.756 : 2.027, false);
      box(slate, porch, x, .018, .39, r * 2 + .6, .097, .867);
    }
    for (const s of signs) {
      for (const [a, b, height] of [[1.67, 2.776, 10.648], [5.344, portal, 9.916]]) {
        const middle = s * (a + b) / 2;
        box(red, porch, middle, height / 2, .155, b - a + .017, height, .677);
        for (const k of signs) {
          box(stone, porch, middle + k * .387, height / 2, .54, .151, height - .035, .148);
        }
        box(stone, porch, middle, height, .26, b - a + .173, .192, .91);
        box(stone, porch, middle, .407, .242, b - a + .069, .78, .778);
      }
      box(stone, porch, s * 4.06, 9.577, .27, 2.567, .137, .711);
      box(iron, porch, s * 5.884, 2.532, .697, .285, .616, .418);
      for (const k of signs) box(amber, porch, s * 5.884 + k * .059, 2.527, .881, .092, .439, .072);
    }
    // Small stepped masonry crest and pale roundel above the centre light.
    for (let j = 0; j < 5; j++) {
      const w = 3.45 - j * .667;
      box(red, porch, 0, 10.803 + j * .292, .164, w, .288, .677);
      box(stone, porch, 0, 10.948 + j * .292, .177, w + .077, .061, .751);
    }
    for (let j = 0; j < 24; j++) {
      const pt = (i: number, radius: number, d: number) =>
        porch(radius * Math.cos(i * Math.PI / 12), 11.112 + radius * Math.sin(i * Math.PI / 12), d);
      stone.triangle(porch(0, 11.112, .622), pt(j, .456, .622), pt(j + 1, .456, .622));
      stone.quad(pt(j, .456, .622), pt(j, .513, .457), pt(j + 1, .513, .457), pt(j + 1, .456, .622));
    }

    // Low hipped roof, with a genuine interruption of both slopes for
    // the off-centre glass ridge lantern. Keep the four hip lines exposed.
    const w = half + .539, d = depth + .584, tip = w - 6.459;
    const skylight = -23.36, radius = 5.83, run = 4.34;
    const slope = (v: number) => ridge - (ridge - eaves) * v / d;
    box(slate, at, 0, eaves - .128, 0, 2 * w, .256, 2 * d);
    box(iron, at, 0, eaves - .329, 0, half * 2 + .463, .162, depth * 2 + .463);
    for (const s of signs) {
      const f: Face = (u, y, v = 0) => at(s * u, y, s * v);
      const slopePoint = (u: number, v: number, lift = 0) => f(u, slope(v) + lift, v);
      const l = s * skylight - radius, r = s * skylight + radius;
      const bend = tip + (w - tip) * run / d;
      const edge = [-w, l, r, w], seam = [-bend, l, r, bend];
      for (let i = 0; i < 3; i++) {
        slate.quad(slopePoint(edge[i], d), slopePoint(edge[i + 1], d),
          slopePoint(seam[i + 1], run), slopePoint(seam[i], run));
      }
      slate.quad(slopePoint(-bend, run), slopePoint(l, run), slopePoint(l, 0), slopePoint(-tip, 0));
      slate.quad(slopePoint(r, run), slopePoint(bend, run), slopePoint(tip, 0), slopePoint(r, 0));
      slate.triangle(f(w, eaves, d), f(w, eaves, -d), f(tip, ridge));
      for (const k of signs) iron.strut(f(tip, ridge), f(w, eaves, k * d), .128);
      for (let j = 1; j <= 13; j++) {
        const z = d * j / 14, edge = tip + (w - tip) * z / d;
        const courses = z < run ? [[-edge, l], [r, edge]] : [[-edge, edge]];
        for (const [a, b] of courses) iron.strut(slopePoint(a, z), slopePoint(b, z), .046);
      }
      const light = (u: number, v: number) => slopePoint(u, v, .191);
      glass.quad(light(l, run), light(r, run), light(r, 0), light(l, 0));
      box(iron, f, s * skylight, slope(run) + .088, run, radius * 2 + .142, .236, .171);
      for (const x of [l, r]) {
        iron.strut(slopePoint(x, run, .087), slopePoint(x, 0, .087), .181 + .002 * s, 4, .264);
      }
      for (let j = 1; j < 8; j++) {
        const x = l + (r - l) * j / 8;
        iron.strut(light(x, run), light(x, 0), .074 + .002 * s);
      }
      for (const z of [run / 3, 2 * run / 3]) iron.strut(light(l, z), light(r, z), .063);
    }
    for (const [a, b, lift] of [[-tip, skylight - radius, 0], [skylight - radius, skylight + radius, .191],
      [skylight + radius, tip, 0]]) box(iron, at, (a + b) / 2, ridge + lift, 0, b - a, .127, .183);

    // Separate the paved approach from the road around the terminal.
    // The flanking gate leaves fold towards the garden, off the path.
    const gate = 14.21;
    box(slate, north, 0, -.212, gate / 2 + .35, 2 * half + 1.65, .433, gate - .401);
    box(stone, north, 0, -.207, gate / 2 + .25, 6.673, .452, gate + .28);
    // Descend to the public ground at -1 m, beyond the open gate leaves.
    for (const i of [0, 1]) {
      const top = -.104 - .123 * i, bottom = -.416 - .018 * i;
      box(stone, north, 0, (top + bottom) / 2, gate + .555 + i * .338, 6.71 + i * .08, top - bottom, .346);
    }
    for (let j = 1; j <= 13; j++) {
      const v = j * 1.037;
      box(slate, north, 0, .016, v, 6.615, .011, .014);
    }
    for (const s of signs) {
      box(grass, north, s * 20.42, -.015, gate / 2 + .68, 32.17, .135, gate - 2.938);
      box(red, north, s * 11.59, .517, gate, 15.57, 1.064, .337);
      box(stone, north, s * 11.59, 1.057, gate, 15.62, .093, .434);
      box(stone, north, s * 11.59, .157, gate, 15.64, .329, .438);
      for (const u of [3.66, 8.67, 13.998, 19.31]) {
        const h = u === 3.66 ? 1.886 : 1.427;
        box(red, north, s * u, h / 2, gate, .567, h, .625);
        box(stone, north, s * u, h, gate, .688, .105, .733);
        box(iron, north, s * u, h + .139, gate, .24, .227, .24);
        box(amber, north, s * u, h + .156, gate + .015, .265, .144, .255);
      }
      for (let i = 0; i <= 17; i++) {
        box(iron, north, s * 3.37, .875, gate - .184 * i, .039, 1.458 + .111 * Math.sin(i * .34), .042);
      }
      for (const y of [.258, 1.348]) box(iron, north, s * 3.37, y, gate - 1.58, .062, .091, 3.22);
      box(grass, north, s * 13.6, .277, gate - .946, 15.24, .516, .912);
    }
    // The gate photograph shows garden trees against both window ranges.
    // Keep the low forks out of the leaded lights and off the central walk.
    for (const s of signs) {
      for (const [u, v, height] of [[11.74, 3.228, 5.62], [22.87, 4.633, 6.32], [31.59, 3.41, 5.87]]) {
        const trunk = north(s * u, height * .56, v);
        oak.strut(north(s * u - .042, -.02, v), north(s * u, height * .65, v), .254, 6);
        for (let j = 0; j < 4; j++) {
          const t = j * 2.4 + u;
          const tip = north(s * u + 1.08 * Math.sin(t), height + (j === 3 ? .933 : j * .174),
            v + 1.017 * Math.cos(t));
          oak.strut(trunk, tip, .144);
          const crown = new IcosahedronGeometry(1).rotateY(t).scale(1.625, 1.892, 1.613);
          g.add(crown, grass.material, tip);
        }
      }
    }
    for (const m of [brick, red, stone, iron, glass, amber, oak, slate, grass]) m.flush();
    return group();
  },
};
