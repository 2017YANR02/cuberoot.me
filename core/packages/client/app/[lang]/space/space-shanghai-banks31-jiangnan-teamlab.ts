import { between, front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { curvedSign, footing, ground, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { broadleaf, foliage } from './space-shanghai-banks31-jiangnan-foliage';

// The C-2 corner faces the plaza. The long portion of the gallery is a
// dark, blind service wing beside the former power station. Keep just the
// permanent lettering and omit exhibition imagery and temporary posters.
// https://www.miustudio.com/blog/bridge-looks-52xps
export const teamlab: ShanghaiSite = {
  key: 'bansongTeamlab', ways: [745277155],
  build(lots, material, font) {
    const k = yard('UBPA C-2 Art Museum', [-583, 5551], lots, material);
    const { g, paint, box, outline, axes } = k;
    const raw = outline(745277155);
    const { plan, build } = axes(raw[2], raw[3]);
    const [a, b, c, d, e] = plan(745277155);
    const elbow = between(d, e, (b[1] - d[1]) / (e[1] - d[1]));
    const wall = paint('Charcoal zinc', 0x22262c, .237, .533, .115, 'aluminium');
    const seam = paint('Pressed seams', 0x464f55, .348, .432, .081);
    const roof = paint('Weathered deck', 0x686c6a, .148, .814, .127, 'tarmac');
    const glass = paint('Entrance glass', 0x3c505d, .309, .193, .132, 'glass');
    const silver = paint('Galvanised iron', 0xaaaead, .441, .414, .111);
    const plaza = paint('Stone paving', 0xb6b3ac, .053, .677, .104, 'square');
    const leaf = paint('Trees', foliage.sun, .011, .936, foliage.light);
    const wood = paint('Forecourt bark', 0x4e4239, .012, .904, .019);
    const light = paint('White neon', 0xfff7e6, .098, .37, 1.431);
    const yellow = paint('Amber neon', 0xffb328, .066, .296, 1.117);
    const red = paint('Red neon', 0xc24036, .054, .434, .875);
    const blue = paint('Blue neon', 0x387bd8, .071, .412, .922);
    const green = paint('Green neon', 0x61b84e, .058, .446, .771);

    const at = ([x, z]: Point, y: number): Vec3 => [x, y, z];
    const south = front(d, c), west = front(c, b), east = front(elbow, d);
    const width = length(c, d), side = length(b, c);
    const lower = 4.078, sill = 5.427, head = 12.921, high = 14.874;
    const roofBreak = 16 / 22, rearRoof = 12.519;
    g.extrude({ points: [a, b, c, d, e] }, footing, lower - footing, wall.material);
    g.extrude({ points: [a, b, elbow, e] }, lower + .002, rearRoof - lower - .002, wall.material);

    function sideGlazing(f: Face, w: number, sign: number) {
      const n = 22;
      const x = (j: number) => w * (j / n - .5);
      const h = (u: number) => head - Math.max(0, .5 - u * sign / w - roofBreak)
        * (high - rearRoof) / (1 - roofBreak);
      for (let j = 0; j < n; j++) {
        const l = x(j), r = x(j + 1), lo = h(l), hi = h(r);
        glass.quad(f(l, sill, .011), f(r, sill, .011), f(r, hi, .011), f(l, lo, .011), j, 0, j + 1, 2);
        wall.quad(f(l, lo, .048), f(r, hi, .048), f(r, hi + high - head, .048),
          f(l, lo + high - head, .048), j, 0, j + 1, 1);
        box(wall, l, (sill + lo) / 2, .089, .087, lo - sill, .137, f);
      }
      box(wall, 0, (lower + sill) / 2, .087, w, sill - lower, .347, f);
      box(wall, 0, 8.219, .108, w, .109, .139, f);
      for (const u of [-11.91, -4.611, 3.44]) {
        sheet(seam, f, 6.128, 7.694, u - .582, u + .618, .201);
        seam.strut(f(u - .579, 6.155, .253), f(u + .606, 6.155, .253), .106);
      }
    }
    sideGlazing(west, side, 1);
    sideGlazing(east, length(elbow, d), -1);
    sheet(glass, south, sill, head, -width / 2, width / 2, .023, 0, 0, 15, 2);
    for (let i = 0; i <= 15; i++)
      box(wall, width * (i / 15 - .5), (sill + head) / 2, .078, .091, head - sill, .163, south);
    box(wall, 0, 8.782, .098, width + .103, .148, .206, south);
    box(wall, 0, (lower + sill) / 2, .096, width + .124, sill - lower, .311, south);
    box(wall, 0, (head + high) / 2, .108, width + .142, high - head, .319, south);

    // Fit the roof return to the side elevations. The terrace and its
    // setback glazed room remain visible above the sign at shallow angles.
    const north = between(c, b, roofBreak), ne = between(d, elbow, roofBreak);
    roof.quad(at(c, high), at(d, high), at(ne, high), at(north, high));
    roof.quad(at(north, high), at(ne, high), at(elbow, rearRoof), at(b, rearRoof));
    box(wall, 6.227, high + .757, -14.278, 8.27, 1.621, 6.87);
    box(roof, 6.227, high + 1.613, -14.278, 8.65, .193, 7.132);
    box(glass, 6.227, high + .718, -10.834, 7.771, 1.32, .122);
    box(plaza, 9.451, high + .043, -5.097, 15.329, .137, 8.326);
    for (let i = 0; i < 11; i++) {
      const x = 1.798 + i * 1.526;
      silver.strut([x, high, -.742], [x, high + 1.181, -.742], .058);
      if (i % 5 === 0) seam.strut([x, high, -2.145], [x, high + 2.359, -2.145], .123);
    }
    box(silver, 9.412, high + 1.174, -.734, 15.278, .071, .095);
    box(roof, 9.43, high + 2.356, -4.25, 15.77, .158, 5.278);
    for (let x = 1.79; x < 17.21; x += 1.353)
      box(seam, x, high + 2.508, -4.258, .147, .164, 5.298);

    // Ground glazing fronts both sides of the corner. A thin steel
    // awning shelters the doors; keep its supports clear of the portals.
    for (const [f, x] of [[west, 2.11], [south, 3.27]] as const) {
      sheet(glass, f, ground, lower - .149, x - 4.54, x + 4.54, .069, 0, 0, 6, 1);
      for (let j = -3; j <= 3; j++) {
        const u = x + j * 1.517;
        box(wall, u, 2.096, .161, .129, 3.968, .233, f);
        if (j >= -1 && j <= 1) box(silver, u, 1.671, .367, .061, .912, .082, f);
      }
      box(wall, x, 3.117, .224, 9.094, .142, .126, f);
      box(wall, x, 3.881, 1.294, 9.573, .161, 2.681, f);
      box(light, x, 3.724, 2.511, 9.128, .079, .086, f);
      box(roof, x, .041, 1.66, 10.311, .213, 3.386, f);
      for (const s of signs)
        box(seam, x + s * 4.754, 1.943, 2.472, .104, 3.881, .111, f);
    }

    const star = (m: Members, f: Face, x: number, y: number, r: number, offset: number) => {
      const pt = (j: number) => f(x + (j % 2 ? .466 : 1) * r * Math.sin(j * Math.PI / 5),
        y + (j % 2 ? .466 : 1) * r * Math.cos(j * Math.PI / 5), offset);
      for (let j = 0; j < 10; j++) m.triangle(f(x, y, offset), pt(j + 1), pt(j));
    };
    const marque: Face = (x, y) => south(x, y, .284);
    curvedSign(light, marque, font, 'teamLab', -1.417, 10.98, 15.311, 3.971);
    curvedSign(light, marque, font, 'Borderless', 0, 7.014, 18.707, 3.727);
    star(light, south, 7.977, 11.34, 1.824, .297);
    // Use the approved city font and coloured strokes for the lit corner
    // lettering. Hold the sign in front of the metal cap strips.
    const label = (offset: number): Face => (x, h, extension = 0) => west(x, h, offset + extension);
    box(wall, 8.81, 8.971, .313, 5.811, 5.48, .177, west);
    star(wall, west, 11.77, 9.154, 2.932, .407);
    star(yellow, west, 11.77, 9.155, 2.552, .489);
    const colors = [red, yellow, blue, green];
    for (const [i, char] of Array.from('team').entries())
      curvedSign(colors[i], label(.494), font, char, 6.867 + i * 1.162, 10.717, i === 3 ? 1.312 : 1.031, 1.441);
    curvedSign(light, label(.507), font, 'Lab', 8.324, 8.309, 4.31, 2.68);
    curvedSign(light, label(.242), font, 'C-2', 12.41, 13.863, 2.414, .843);

    // Long blind wing and its lower roof screened behind the gallery.
    for (const [l, r] of [[b, a], [a, e], [e, elbow]] as const) {
      const f = front(l, r), w = length(l, r);
      box(seam, 0, 12.612, .023, w - .086, .277, .338, f);
      for (let j = 0; j < 3; j++) box(seam, 0, 2.067 + j * 3.817, .102, w - .067, .087, .121, f);
      const n = Math.round(w / 3.927);
      for (let j = 0; j < n; j++) {
        const x = w * ((j + .5) / n - .5);
        box(seam, x, 6.309, .075, .147, 12.488, .159, f);
        if (j % 3 === 1) box(light, x, 2.706, .236, .868, .108, .222, f);
        if (j % 6 === 0) box(seam, x + 1.067, 1.457, .211, 1.346, 2.902, .147, f);
      }
    }
    for (let j = 0; j < 7; j++) {
      const z = -36.37 - 10.286 * j;
      box(roof, 10.277, 12.98, z, 11.396, 1.117, 7.627);
      box(seam, 10.277, 13.548, z, 10.74, .123, 7.065);
      for (const s of signs)
        for (let i = -2; i <= 2; i++)
          box(silver, 10.277 + 2.03 * i, 13.708, z + s * 1.865, 1.812, .277, 2.856);
    }
    for (const [x, z, w, d] of [[-6.47, -92, 13.591, 17.62], [-2.816, -72.84, 6.592, 15.887]]) {
      box(seam, x, 13.19, z, w, 1.364, d);
      for (let i = 0; i < 4; i++)
        box(roof, x, 13.971, z + (i - 1.5) * d / 4, w - .614, .346, d / 4 - .441);
    }
    const court: Plan = [[-49.12, -129.17], [17.82, -135.13], [30.42, 36.86], [-10.15, 38.49],
      [-19.41, 20.41], [-51.47, 28.42], [-53.06, -13.77]];
    g.extrude({ points: court }, footing, -.041 - footing, plaza.material);
    for (let i = -3; i < 5; i++) box(roof, -9.51, -.026, 10.05 + i * 2.814, 56.981, .044, .148);
    for (const [x, z] of [[-11.4, 5.71], [-15.8, 8.68], [-25, 10.71], [-37.4, -17.47],
      [-25.29, -48.89], [-31.04, -72.66], [-37.91, -93.69], [-40.44, -110.21], [1.29, -121.01]]) {
      const h = 3.68 + .832 * Math.sin(z);
      box(seam, x, .344, z, 2.698, .774, 2.349);
      box(roof, x, .756, z, 2.447, .086, 2.082);
      broadleaf(g, wood, leaf.material, [x, .791, z], h * 1.284, 1.927);
    }
    return build();
  },
};
