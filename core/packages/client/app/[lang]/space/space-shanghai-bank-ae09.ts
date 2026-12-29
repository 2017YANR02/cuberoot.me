import { block, front, length, panel, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Jiulu, the SE residential slab by Yincheng and Rongcheng roads.
// https://www.openstreetmap.org/way/1428265790
// SIADR locates the nine houses on 2E3-2 and gives a 100 m site maximum.
// https://www.siadr.com/projectdetails/5fad057d72f5dd0312e2968b/
// Southern pair in the foreground, east house at right. The image shows
// 31 white courses including the crown, an open centre at grade, two
// short service decks and a recessed transverse roof core.
// https://x0.ifengimg.com/res/2021/6654A1E5C51C90C2480FFDE6C4D7109F3AA7F209_size1698_w1080_h719.png
// https://i.ifeng.com/c/8C3WGjOhpKP
// https://m.fang.com/xf/sh/1210130318/housedetail.html
// The two 31-storey slabs use the same estimated storey pitch. Balcony
// offsets, ceramic piers, entrance detail and plant dimensions are inferred.
const way = 1428265790;
const lobby = 4.6, step = 3.07, homes = 30, roof = lobby + homes * step;

export const bankAE09: ShanghaiSite = {
  key: 'bankAE09',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Nove Mansion Yincheng East', [1208, 978], lots, material);
    const plan = outline(way);
    if (plan.length !== 4 || Math.abs(length(plan[1], plan[2]) - 40.19) > .09 ||
        Math.abs(length(plan[0], plan[1]) - 18.48) > .08 || plan[1][0] >= plan[2][0])
      throw Error('Check Jiulu southeast house and garden frontage');
    const street = front(plan[2], plan[1]), half = length(plan[0], plan[1]) / 2;
    const at: Face = (x, y, d = 0) => street(x, y, d - half);
    const grc = new Members(g, finish('white GRC waves', 0xefece7, .112, .456, .065));
    const soffit = new Members(g, finish('balcony undersides', 0xb2aea9, .069, .706, .079));
    const sand = new Members(g, exteriorFinish(finish('pale ceramic panels', 0xd5cec3, .105, .576, .105), 'cladding'));
    const flats = new Members(g, curtain(finish('recessed apartment panes', 0x4c687c, .351, .256, .036), 'apartment'));
    const rail = new Members(g, finish('balcony glass', 0x8ca3b1, .413, .237, .049));
    const bronze = new Members(g, finish('inset bronze frames', 0x494746, .525, .418, .042));
    const stone = new Members(g, finish('grey granite plinth', 0x827f7b, .065, .773, .058));
    const glow = new Members(g, finish('residential hall', 0xd5b98d, .194, .393, .93));
    const plant = new Members(g, exteriorFinish(finish('ventilation screens', 0x869094, .399, .561, .069), 'louvre'));
    function box(m: Members, x: number, y: number, z: number, w: number, h: number, d: number) {
      panel(g, at, [w, h, d], [x, y, z], m.material);
    }

    // Trace the sweeping sunrooms and shallow notches along Yincheng
    // Road. The north edge facing the court has a wider central bow.
    const south: Point[] = [
      [-18.06, 9.08], [-14.69, 8.97], [-11.72, 8.27], [-7.29, 8.34], [-5.04, 8.93],
      [5.04, 8.93], [7.29, 8.34], [11.72, 8.27], [14.69, 8.97], [18.06, 9.08],
    ];
    const end: Point[] = [
      [19.48, 8.46], [20.05, 7.08], [19.98, 3.94], [19.52, 2.26],
      [19.52, -2.26], [19.98, -3.94], [20.05, -7.08], [19.48, -8.46],
    ];
    const garden: Point[] = [
      [18.06, -9.08], [14.58, -8.91], [11.72, -8.14], [7.29, -8.24], [4.93, -9.06],
      [-4.93, -9.06], [-7.29, -8.24], [-11.72, -8.14], [-14.58, -8.91], [-18.06, -9.08],
    ];
    const edge: Point[] = [...south, ...end, ...garden, ...end.map<Point>(([x, z]) => [-x, -z])];
    const inner = edge.map<Point>(([x, z]) => [x * .966, z * (Math.abs(x) < 8 ? .864 : .916)]);
    function contour(ring: Point[]) {
      return ring.map<Point>(([x, d]) => {
        const [u, , v] = at(x, 0, d);
        return [u, v];
      });
    }
    g.extrude({ points: contour(edge) }, -.446, .583, stone.material);
    g.extrude({ points: contour(inner) }, roof - .34, .49, soffit.material);
    // Each continuous ribbon has a top and soffit returning to the
    // apartment wall. Leave the lower two-storey entrance void intact.
    for (let i = 0, pane = 0; i < edge.length; i++) {
      const j = (i + 1) % edge.length;
      const a = edge[i], b = edge[j], c = inner[i], d = inner[j];
      const local = (p: Point, y: number) => at(p[0], y, p[1]);
      const bay = i % 18, centre = bay >= 3 && bay <= 5;
      const pier = bay === 1 || bay === 7 || bay === 13;
      const guard = bay === 0 || bay === 4 || bay === 8 || bay === 11 || bay === 15;
      const bays = Math.max(1, Math.round(length(c, d) / 1.32));
      const first = centre ? 1 : 0, base = lobby + first * step;
      // Members.quad runs its second texture coordinate along its first
      // edge. Keep this edge vertical so a home lights on one floor only.
      if (pier) {
        const split = (k: number): Point => [c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k];
        const l = split(.304), r = split(.681);
        sand.quad(local(c, base), local(l, base), local(l, roof), local(c, roof));
        sand.quad(local(r, base), local(d, base), local(d, roof), local(r, roof));
        // A few narrow lamps survive in the static export too. Split
        // the strip at floor boundaries instead of stacking lit panes.
        let start = first;
        for (let n = first; n <= homes; n++) {
          if (n < homes && (n + 3 * i) % 9 !== 3) continue;
          const lo = lobby + start * step, y = lobby + n * step;
          if (n > start)
            flats.quad(local(r, lo), local(r, y), local(l, y), local(l, lo), pane + 1, start, pane, n);
          if (n < homes)
            glow.quad(local(l, y), local(r, y), local(r, y + step), local(l, y + step));
          start = n + 1;
        }
      } else {
        flats.quad(local(d, base), local(d, roof), local(c, roof), local(c, base),
          pane + bays, first, pane, homes);
        if (bay === 2 || bay === 4 || bay === 6 || bay === 11 || bay === 15) {
          const divisions = bay === 4 ? 4 : 2;
          for (let k = 1; k < divisions; k++) {
            const p: Point = [c[0] + (d[0] - c[0]) * k / divisions, c[1] + (d[1] - c[1]) * k / divisions];
            bronze.strut(local(p, base), local(p, roof), .097, 4, .133);
          }
        }
      }
      pane += bays;
      if (!centre) {
        const wall = pier || bay === 2 || bay === 6 ? sand : flats;
        wall.quad(local(d, .137), local(d, lobby), local(c, lobby), local(c, .137),
          pane + 71, 0, pane + 71 - bays, 1);
      }
      for (let n = first; n <= homes; n++) {
        const y = lobby + n * step, lo = y - .365, hi = y + .164;
        grc.quad(local(a, lo), local(b, lo), local(b, hi), local(a, hi));
        soffit.quad(local(a, lo), local(c, lo), local(d, lo), local(b, lo));
        grc.quad(local(a, hi), local(b, hi), local(d, hi), local(c, hi));
        if (n === 0 && bay === 2)
          grc.quad(local(b, lo), local(d, lo), local(d, hi), local(b, hi));
        if (n === 0 && bay === 6)
          grc.quad(local(c, lo), local(a, lo), local(a, hi), local(c, hi));
        if (guard) {
          const inset = (p: Point, q: Point, y: number) =>
            at(p[0] * .83 + q[0] * .17, y, p[1] * .83 + q[1] * .17);
          rail.quad(inset(a, c, hi), inset(b, d, hi), inset(b, d, hi + .891), inset(a, c, hi + .891));
        }
        if (n === homes)
          grc.quad(local(d, roof + .15), local(c, roof + .15), local(c, hi), local(d, hi));
      }
    }

    // Both entrances are set under the first complete ribbon. The
    // bronze door surrounds return to the stone piers at the opening.
    for (const side of [-1, 1]) {
      const depth = side > 0 ? 8.34 : 8.24, h = lobby + step;
      const rear = side * (depth * .864 - 1.72);
      box(bronze, 0, (h + .137) / 2, rear, 14.119, h - .137, .287);
      box(soffit, 0, h - .36, rear + side * 1.07, 14.101, .114, 2.23);
      for (const dir of [-1, 1]) {
        box(sand, dir * 6.85, 3.891, rear + side * 1.03, .574, 7.508, 2.447);
        box(sand, dir * 3.61, 3.891, side * 7.294, .936, 7.508, 1.021);
        box(bronze, dir * 3.61, .356, side * 7.294, 1.038, .441, 1.106);
      }
      for (let i = -4; i <= 4; i++) {
        box(Math.abs(i) < 3 ? glow : rail, i * 1.452, 1.642, rear + side * .189, 1.348, 2.975, .121);
        box(i % 3 ? rail : glow, i * 1.452, 5.174, rear + side * .191, 1.364, 3.773, .13);
      }
      box(bronze, 0, 3.236, side * 7.336, 8.179, .21, 3.724);
      box(glow, 0, 3.148, side * 8.876, 7.304, .064, .186);
      for (const dir of [-1, 1]) {
        box(bronze, dir * .143, 1.278, rear + side * .302, .064, .893, .164);
        box(bronze, dir * 5.896, 1.98, rear + side * .28, .297, 1.774, .175);
        box(glow, dir * 5.896, 1.98, rear + side * .386, .169, 1.625, .079);
      }
      for (let j = 0; j < 3; j++) {
        const top = -.184 + j * .158, height = j ? .181 : .268;
        box(stone, 0, top - height / 2, side * (9.897 - .365 * j), 7.789 - j * .158, height, .836);
      }
    }
    // Lift overrun, short parallel screened plant compounds and the
    // light parapet remain legible from above the riverfront roofs.
    box(sand, .192, 98.329, -2.614, 5.481, 3.114, 3.537);
    box(grc, .192, 99.923, -2.614, 5.742, .154, 3.751);
    box(plant, .192, 98.721, -.808, 3.892, 1.729, .212);
    for (const sign of [-1, 1]) {
      const x = sign * 10.212;
      box(stone, x, roof + .227, .443, 9.463, .218, 6.633);
      box(plant, x, roof + 1.005, 2.184, 6.988, 1.404, 2.367);
      box(bronze, x, roof + 1.617, 2.184, 7.192, .193, 2.57);
      for (let j = -1; j <= 1; j++) {
        box(soffit, x + j * 2.276, roof + .805, -1.149, 1.929, 1.063, 1.975);
        box(bronze, x + j * 2.276, roof + 1.337, -1.149, 1.437, .092, 1.417);
      }
    }
    for (const m of [grc, soffit, sand, flats, rail, bronze, stone, glow, plant]) m.flush();
    return group();
  },
};
