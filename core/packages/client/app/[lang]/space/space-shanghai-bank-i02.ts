import { CylinderGeometry } from 'three';
import { block, front, length, panel, planPoint, scaled, sides, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// CES West Bund Center, Building 2. The four slots and square core are on
// the L6–12 plan (1,958.88 m²), https://kaigai.starts.co.jp/shanghai/detail/30872
// The NW corner photograph shows the bypass glazing and blind retail panels.
// https://www.donghangbinjiang.cn/images/0loupantu/1.jpg
// T2 has shops through 4F, https://www.thepaper.cn/newsDetail_forward_2300518
// Heights, individual sashes, interiors and plant are estimated from the views.
const way = 745536108;
const podium = 20.7, base = 22.4, pitch = 4.06, rows = 13;
const crown = base + rows * pitch, top = crown + 6.8;

export const bankI02: ShanghaiSite = {
  key: 'bankI02', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('CES West Bund T2', [-4503, 9551], lots, material);
    const plan = outline(way);
    const office = new Members(g, curtain(finish('Blue office glass', 0x36566d, .38, .19, .003), 'bluecap'));
    const shop = new Members(g, curtain(finish('Shopfronts', 0x3d586a, .32, .21, .01), 'entrance'));
    const clear = new Members(g, architecturalGlass(finish('Vision panes', 0x8aafc2, .13, .16)));
    const stone = new Members(g, finish('Pale cladding', 0xc5cbd0, .21, .48, .038));
    const dark = new Members(g, finish('Graphite', 0x243441, .38, .37, .018));
    const blue = new Members(g, finish('Spandrel glass', 0x344958, .43, .23, .01));
    const silver = new Members(g, finish('Anodized aluminium', 0xb8c3c5, .59, .28, .07));
    const warm = new Members(g, finish('Warm light', 0xffda9e, .07, .38, 1.38));
    const white = new Members(g, finish('Cool light', 0xd2e8f3, .08, .37, .88));

    function facade(f: Face) {
      const box = (m: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
        panel(g, f, [w, h, d], [x, y, z], m.material);
      const pane = (m: Members, l: number, r: number, lo: number, hi: number, z = 0,
        u = 0, v = 0, cols = 1, floors = 1) =>
        m.quad(f(r, lo, z), f(r, hi, z), f(l, hi, z), f(l, lo, z), u, v, u + cols, v + floors);
      return { box, pane };
    }

    // The deep side portals cut into the shopfront plane. The stone jambs,
    // covered threshold, doors and vestibule are visible through clear glazing.
    function entrance(f: Face, x: number, width: number) {
      const { box, pane } = facade(f);
      const l = x - width / 2, r = x + width / 2;
      box(stone, x, -.19, .9, width + 1.35, .5, 3.1);
      box(silver, x, -.26, 2.82, width + 1.72, .3, .76);
      box(stone, x, 4.91, -.7, width, .28, 7.9);
      box(dark, x, 4.97, 3.29, width + .58, .29, .36);
      box(warm, x, 4.76, 3.02, width - .26, .06, .14);
      box(blue, x, 2.42, -4.52, width, 4.82, .18);
      box(stone, x, .028, -2.2, width, .06, 4.36);
      box(stone, x, .57, -3.56, 3.92, 1.05, .83);
      box(dark, x, 1.13, -3.56, 4.02, .1, .91);
      for (const side of [-1, 1]) {
        box(stone, x + side * (width / 2 - .19), 2.42, -2, .38, 4.84, 5.1);
        box(warm, x + side * 2.54, 2.55, -4.34, .09, 3.92, .09);
        box(dark, x + side * 1.86, 2.41, -.84, .13, 4.8, .21);
        box(silver, x + side * .12, 1.25, -.7, .055, .82, .092);
        silver.strut(f(x + side * (width / 2 - .74), 6.43, .22),
          f(x + side * (width / 2 - .74), 5.08, 2.9), .055);
      }
      pane(clear, l + .38, r - .38, .07, 4.76, -.85);
      box(silver, x, 1.59, -.83, .064, 3.1, .09);
      box(silver, x, 3.17, -.83, width - .67, .12, .12);
      for (let i = -2; i <= 2; ++i) box(white, x + i * 1.38, 4.753, -2.07, .1, .05, 2.86);
    }

    // OSM retains the east return to Longlan Road. Keep all seven corners
    // on the podium, including the re-entrant bend behind the north shops.
    g.extrude({ points: plan }, -.86, .87, dark.material);
    g.extrude({ points: plan }, podium - .32, .32, blue.material);
    sides(plan, (a, b, i, w) => {
      const f = front(a, b), { pane, box } = facade(f);
      const l = -w / 2, r = w / 2, bays = Math.round(w / 1.68);
      const door = i === 4 ? -8.3 : i === 2 ? 9.1 : null;
      if (door !== null) {
        entrance(f, door, 9.6);
        pane(shop, l, door - 4.8, 0, 5.17, 0, i * 53, 0, Math.round((door - 4.8 - l) / 1.7));
        pane(shop, door + 4.8, r, 0, 5.17, 0, i * 53 + 23, 0, Math.round((r - door - 4.8) / 1.7));
      } else pane(shop, l, r, 0, 5.17, 0, i * 53, 0, bays);
      for (let j = 0; j < bays; j++) {
        const x = l + j * w / bays;
        if (door !== null && Math.abs(x - door) < 4.83) continue;
        const pier = j % 5 === 0;
        box(pier ? dark : silver, x, 2.58, .058, pier ? .48 : .074, 5.18, pier ? .53 : .16);
      }
      box(dark, 0, 5.22, .08, w, .42, .49);
      pane(shop, l, r, 5.19, podium - .27, 0, i * 53, 1, bays, 3);
      for (let j = 0; j < bays; j += 2) box(silver, l + j * w / bays, 12.84, .03, .081, 15.23, .12);
      for (const y of [10.26, 15.33, podium]) box(silver, 0, y, .072, w, .115, .21);
      box(dark, 0, podium + .26, -.12, w, .53, .24);
      // Jointed light panels frame a short horizontal slot on both long
      // elevations. A vertical gap over the door admits light to the atrium.
      if (i !== 2 && i !== 4 && i !== 5) return;
      const start = i === 2 ? l + 2.1 : l + 8.7, end = i === 5 ? r - 10.4 : r - 2.35;
      const cols = Math.round((end - start) / 3.08), dx = (end - start) / cols;
      const slot = i === 4 ? 13.3 : i === 2 ? -7.3 : 0;
      if (i === 4) {
        // The tall grey screen sits between the corner glazing and atrium.
        box(blue, -22, 12.64, .369, 11.9, 12.21, .14);
        for (let rib = -11; rib <= 11; ++rib)
          box(silver, -22 + rib * .51, 12.64, .483, .093, 12.1, .138);
      }
      for (let j = 0; j < cols; ++j) {
        const x = start + (j + .5) * dx;
        if (door !== null && Math.abs(x - door) < 4.4) continue;
        const n = i === 5 ? 4 : 6, dy = (i === 5 ? 9.5 : 14.77) / n;
        box(dark, x, 5.43 + n * dy / 2, .175, dx - .002, n * dy, .15);
        for (let k = 0; k < n; ++k) {
          const sill = 5.43 + k * dy;
          if (k === 2 && i !== 5 && Math.abs(x - slot) < 7.3) {
            pane(office, x - dx / 2, x + dx / 2, sill, sill + dy, .265, j * 2, 4, 2);
          } else pane(stone, x - dx / 2 + .017, x + dx / 2 - .017, sill + .016, sill + dy - .016, .285);
        }
      }
    });

    // The tower sits at the south end. Measure its width on the mapped
    // south facade, then restore the L6–12 area lost to the four slots.
    const width = length(plan[3], plan[4]), axis = front(plan[3], plan[4]);
    const slotWidth = 2.55, recess = 1.36;
    const depth = (1958.88 + 4 * slotWidth * recess) / width;
    const corners: Plan = [planPoint(axis, -width / 2, -depth), planPoint(axis, width / 2, -depth),
      plan[3], plan[4]];
    const outlineAbove: Plan = [];
    sides(corners, (a, b, i, span) => {
      const f = front(a, b), { pane, box } = facade(f);
      const half = span * .5, flip = i % 2 !== 0;
      const left = (flip ? -.19 : .19) * span - (flip ? 0 : slotWidth), right = left + slotWidth;
      outlineAbove.push(a, planPoint(f, right), planPoint(f, right, -recess),
        planPoint(f, left, -recess), planPoint(f, left));
      box(dark, (left + right) / 2, (base + top) / 2, -recess, slotWidth, top - base, .12);
      for (const x of [left, right]) {
        box(blue, x, (base + top) / 2, -.67, .14, top - base, 1.39);
        box(silver, x, (base + top) / 2, .078, .115, top - base, .15);
      }
      const vl = flip ? -half : right, vr = flip ? left : half;
      const l = flip ? right : -half, r = flip ? half : left, grid = (r - l) / 19;
      const offset = 120 + 41 * i;
      // The NW and SE corners carry the uninterrupted vertical grids.
      pane(office, vl, vr, base, top, 0, offset + 22, 6, 9, rows + 2);
      for (let j = 0; j <= 9; j++) {
        const x = vl + j * (vr - vl) / 9;
        box(j % 3 ? silver : dark, x, (base + top) / 2, .074, j % 3 ? .085 : .19, top - base, .18);
      }
      for (let j = 1; j < 19; ++j)
        box(blue, l + j * grid, (base + crown) / 2, .026, .061, crown - base, .078);
      for (let k = 0; k < rows; k++) {
        const y = base + pitch * k;
        const nightRoom = (k * 7 + i * 5) % 11 < 5;
        const first = 1 + (k * 3 + i * 7) % 12, last = first + 3 + (i + k) % 3;
        const glazing = (start: number, end: number) => pane(office, l + start * grid, l + end * grid,
          y, y + pitch, 0, offset + start, k + 6, end - start);
        if (nightRoom) {
          // Leave a real opening in the opaque skin for a shallow office.
          const x0 = l + first * grid, x1 = l + last * grid, w = x1 - x0, x = (x0 + x1) / 2;
          glazing(0, first);
          glazing(last, 19);
          pane(clear, x0, x1, y, y + pitch);
          box(blue, x, y + pitch / 2, -2.36, w, pitch, .12);
          for (const edge of [x0, x1]) box(dark, edge, y + pitch / 2, -1.17, .09, pitch, 2.36);
          box(dark, x, y + .28, -1.19, w, .56, 2.42);
          box(stone, x, y + pitch - .31, -1.18, w, .62, 2.39);
          const lamp = (k + i * 2) % 5 < 2 ? warm : white;
          box(lamp, x - .23, y + 3.37, -1.54, w - 1.18, .18, .44);
          box(blue, x + .34, y + 1.08, -.85, w * .53, 1.17, .67);
          if (k % 3) box(stone, x0 + .66, y + 2.88, -.27, 1.29, 1.22, .042);
        } else glazing(0, 19);
        // Top-hung lights are staggered along the horizontal fields.
        for (const j of [2, 8, 15]) {
          if ((k + j + i) % 4 === 0 || (nightRoom && j >= first && j < last)) continue;
          const x = l + (j + .5) * grid, hw = grid * .43;
          const a0 = f(x - hw, y + 1.12, .35), a1 = f(x + hw, y + 1.12, .35);
          const b0 = f(x - hw, y + 2.35, .04), b1 = f(x + hw, y + 2.35, .04);
          blue.quad(a1, b1, b0, a0);
          dark.triangle(a0, b0, f(x - hw, y + 1.12));
          dark.triangle(a1, f(x + hw, y + 1.12), b1);
          dark.strut(a0, a1, .058);
        }
        box(blue, (l + r) / 2, y + .105, .153, r - l, .226, .38);
        pane(silver, l, r, y + .162, y + .235, .349);
        box(silver, (vl + vr) / 2, y + .4, .044, vr - vl, .074, .101);
        box(blue, (left + right) / 2, y + .15, -.82, slotWidth, .23, .94);
      }
      box(dark, (l + r) / 2, crown + .41, -.31, r - l, .82, .66);
      box(blue, (l + r) / 2, (crown + .81 + top) / 2, .1, r - l, top - crown - .81, .42);
      for (let j = 0; j <= 19; ++j) {
        box(silver, l + j * grid, (crown + .8 + top) / 2, .39, .091, top - crown - .8, .25);
      }
      for (const h of [.83, 2.54, 4.27, 5.99]) box(dark, (l + r) / 2, crown + h, .36, r - l, .12, .41);
      box(silver, (l + r) / 2, top, .19, r - l, .17, .75);
    });

    const centre = planPoint(axis, 0, -depth / 2);
    g.extrude({ points: scaled(outlineAbove, .91, centre) }, podium, base - podium, dark.material);
    g.extrude({ points: outlineAbove }, base - .34, .34, silver.material);
    g.extrude({ points: outlineAbove }, top - .22, .22, dark.material);
    const roof = facade(axis);
    roof.box(blue, 0, top + 1.12, -depth / 2, 15.6, 2.24, 17.2);
    roof.box(silver, 0, top + 2.28, -depth / 2, 15.92, .14, 17.52);
    for (const side of [-1, 1]) {
      for (let j = 0; j < 8; j++)
        roof.box(dark, 0, top + .37 + .21 * j, -depth / 2 + side * 8.64, 14.8, .097, .18);
      for (const d of [-14, -20, -26, -32]) {
        const x = 12.4 * side;
        roof.box(stone, x, top + .71, d, 4.4, 1.42, 4.17);
        g.add(new CylinderGeometry(1.52, 1.52, .24, 12), dark.material, axis(x, top + 1.51, d));
        for (let k = -2; k <= 2; k++) roof.box(silver, x, top + 1.68, d + k * .52, 2.81, .08, .073);
      }
    }
    for (const m of [office, shop, clear, stone, dark, blue, silver, warm, white]) m.flush();
    return group();
  },
};
