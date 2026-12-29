import { between, block, front, length, panel, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Jingyao Tower 2 on NYU Shanghai's map is 11-3, building 7 on the
// planning drawing. The latter gives 26 floors. The footprint includes
// the two-storey Deheng Road shops, not the full height of the slab.
// https://cdn.shanghai.nyu.edu/sites/default/files/media/p-residential-life-2-2_0.jpg
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://img.huazhu.com/hdata_hcube/2f254a5abe520f17016e0b5009b4f0cc.jpg
// https://img.huazhu.com/hdata_hcube/4641d15d00cfb3d9e73cd25ba3b4af2d.jpg
// Depth, storey pitch, service recesses and light levels are photographic estimates.
const way = 1269024709;
const podium = 9.75, pitch = 3, homes = 26 - 2, roof = podium + homes * pitch;

// Scatter lit flats independently of the repeating architectural grid.
function room(floor: number, bay: number) {
  const n = Math.imul(way + 179 * floor + 727 * bay, 0x9e3779b1);
  const h = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) % 97;
}

export const bankS02: ShanghaiSite = {
  key: 'bankS02', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jingyao Tower 2', [-2437, 9295], lots, material);
    const plan = outline(way);
    const wall = new Members(g, finish('Warm grey walls', 0xccc6b9, .07, .72, .017));
    const band = new Members(g, finish('Pale slab edges', 0xddd7ca, .055, .65, .032));
    const frame = new Members(g, finish('Anthracite frames', 0x272a30, .36, .38, .009));
    const lead = new Members(g, finish('Deep grey panels', 0x42474d, .26, .46, .012));
    const home = new Members(g, curtain(finish('Apartment glazing', 0x40566a, .29, .22, .001), 'apartment'));
    const warm = new Members(g, finish('Drawn shades', 0xffd59c, .055, .64, .48));
    const shop = new Members(g, curtain(finish('Retail windows', 0x35404a, .36, .22, .002), 'entrance'));
    const trim = new Members(g, finish('Shop frames', 0x322e2e, .35, .39, .014));
    const tile = new Members(g, finish('Podium stone', 0xd5cfc4, .08, .63, .022));
    const bronze = new Members(g, finish('Bronze fins', 0xb29170, .5, .31, .085));

    // Measure station from the left jamb as seen from the street.
    function elevation(a: Point, b: Point) {
      const span = length(a, b), face = front(a, b);
      const at = (s: number, y: number, z = 0) => face(s - span / 2, y, z);
      const box = (m: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
        panel(g, face, [w, h, d], [x - span / 2, y, z], m.material);
      const pane = (m: Members, l: number, r: number, lo: number, hi: number, z: number,
        u = 0, v = 0, width = 1, height = 1) =>
        m.quad(at(r, lo, z), at(r, hi, z), at(l, hi, z), at(l, lo, z), u, v, u + width, v + height);
      const rail = (m: Members, l: number, r: number, y: number, z: number, h: number, d: number) =>
        m.strut(at(l, y, z), at(r, y, z), d, 4, h);
      return { span, at, box, pane, rail };
    }

    // The eastern edge abuts S10. End all the bronze blades and mullions
    // inside this lot and leave the double-height entrance to that building.
    g.extrude({ points: plan }, -.79, podium + .79, trim.material);
    const shops = elevation(plan[6], plan[7]), width = shops.span;
    shops.box(tile, width / 2, 8.83, .19, width, 1.78, .46);
    shops.box(trim, width / 2, 9.68, .25, width, .14, .63);
    shops.box(lead, width / 2, .23, .15, width, .46, .55);
    shops.box(lead, width / 2, 9.72, -5.86, width - .12, .099, 11.55);
    for (let j = 1; j < 26; j++) {
      const x = width * j / 26;
      shops.pane(wall, x - .021, x + .021, 8.23, 9.55, .427);
    }
    for (const [l, r, fins] of [[1, 7.6, 0], [9.5, width - 10, 0], [width - 8.26, width - .76, 1]]) {
      const n = Math.round((r - l) / 1.24);
      for (const x of [l, r]) shops.box(trim, x, 4.15, .31, .24, 7.98, .56);
      shops.box(trim, (l + r) / 2, 8.03, .312, r - l, .25, .51);
      shops.box(fins ? trim : lead, (l + r) / 2, 4.65, .17, r - l, 1.8, .29);
      shops.pane(shop, l, r, .39, 3.75, .035, Math.round(l), 0, n);
      shops.pane(shop, l, r, 5.55, 8, .036, Math.round(l), 1, n);
      for (let j = 1; j < n; j++)
        shops.box(trim, l + (r - l) * j / n, 4.19, .1, .093, 7.6, .18);
      if (fins) {
        for (let j = 0; j < 39; j++)
          shops.box(bronze, l + .21 + j * (r - l - .42) / 38, 4.65, .36, .058, 1.77, .153);
        shops.rail(warm, l + .13, r - .13, 3.67, .22, .069, .091);
      } else {
        for (let j = 1; j < 8; ++j)
          shops.rail(trim, l + .11, r - .11, 3.75 + j * .222, .317, .036, .05);
      }
      for (const y of [2.86, 6.51]) shops.rail(trim, l, r, y, .12, .093, .118);
    }
    for (const [l, r] of [[0, .85], [7.75, 9.35], [width - 9.85, width - 8.41], [width - .61, width]]) {
      shops.box(tile, (l + r) / 2, 4.15, .175, r - l, 8.2, .45);
    }
    const westBase = elevation(plan[7], plan[0]);
    westBase.box(tile, westBase.span / 2, 8.86, .11, westBase.span, 1.76, .38);
    westBase.pane(shop, .39, westBase.span - .33, .24, 7.96, .035, 32, 0, 18, 2);
    for (let i = 0; i <= 6; i++)
      westBase.box(tile, .38 + (westBase.span - .76) * i / 6, 4.07, .18, .56, 8.1, .55);
    westBase.box(lead, westBase.span / 2, 4.65, .14, westBase.span, 1.8, .28);
    for (let i = 0; i < 5; i++) {
      const e = elevation(plan[i], plan[i + 1]), w = e.span;
      e.pane(shop, .16, w - .16, .31, 8.77, .04, 74 + i * 18, 0, Math.round(w / 1.6), 2);
      e.box(tile, w / 2, 9.2, .12, w, 1.08, .37);
      for (const x of [.23, w - .23]) e.box(tile, x, 4.36, .17, .46, 8.76, .54);
      if (i === 2) {
        e.box(lead, w / 2, 4.03, 1.5, 9.1, .31, 3.32);
        e.box(warm, w / 2, 3.88, 2.95, 8.81, .049, .084);
        e.box(tile, w / 2, -.14, 2.08, 9.47, .46, 4.48);
        for (const x of [-3.93, 0, 3.93]) e.box(trim, w / 2 + x, 1.96, .24, .16, 3.93, .31);
      }
    }

    // Retain the surveyed notch along the north. The slab is approximately
    // 14.8 m deep on the aerial. Its services stand on the remaining setback.
    const end = (a: Point, b: Point) => between(a, b, 14.8 / length(a, b));
    const slab: Plan = [...plan.slice(0, 6), end(plan[5], plan[6]), end(plan[0], plan[7])];
    g.extrude({ points: slab }, podium, roof - podium, frame.material);
    const south = elevation(slab[6], slab[7]), edge = south.span - 1.18;
    const shoulders = [6.52, 11.51, 16.1, 23.56, 27.56, 35.34, 40.25, edge];
    const run = roof - podium;
    south.box(lead, .31, podium + run / 2, .43, .62, run, .91);
    south.box(band, 5.92, podium + run / 2 + 3.45, .61, 1.2, run - 5.29, 1.28);
    south.box(band, edge + .59, podium + run / 2 + 3.45, .61, 1.18, run - 5.29, 1.28);
    south.box(band, (5.32 + south.span) / 2, roof + .2, .56, south.span - 5.32, 1.21, 1.47);
    south.pane(home, .59, 5.35, podium, roof, .19, 0, 2, 5, homes);
    for (const x of [1.62, 3.89]) south.box(frame, x, podium + run / 2, .26, .13, run, .24);
    for (let j = 0; j < 7; j++) {
      const l = shoulders[j], r = shoulders[j + 1], span = r - l, x = (l + r) / 2;
      if (j % 2) {
        // Paired service recesses with a screened condenser between the
        // two doors. They interrupt the pale upper step of the floor edge.
        south.pane(home, l, r, podium, roof, .041, 40 + j * 6, 2, 4, homes);
        for (const jamb of [l, r]) south.box(frame, jamb, podium + run / 2, .45, .095, run, .93);
        south.box(lead, x, podium + run / 2, .165, 1.15, run, .3);
        for (let k = 0; k < homes; ++k) {
          const y = podium + k * pitch;
          south.pane(frame, x - .47, x + .47, y + .77, y + 1.66, .327);
          const fan = (n: number) => south.at(x - .063 + .326 * Math.cos(n * Math.PI / 5),
            y + 1.21 + .326 * Math.sin(n * Math.PI / 5), .342);
          for (let n = 0; n < 10; ++n)
            lead.triangle(south.at(x - .063, y + 1.21, .342), fan(n), fan(n + 1));
          for (let n = 0; n < 4; ++n)
            south.pane(frame, x - .402, x + .264, y + .972 + n * .15, y + .998 + n * .15, .348);
          south.rail(frame, l, r, y + 1.13, .89, .073, .07);
          south.rail(frame, l, r, y + .5, .88, .083, .09);
          for (const s of [-1, 1]) south.pane(lead, x + s * .6 - .04, x + s * .6 + .04,
            y + .3, y + 1.13, .891);
          for (let n = 1; n < 10; n++) {
            const u = l + span * n / 10;
            south.pane(frame, u - .025, u + .025, y + .5, y + 1.13, .878);
          }
        }
      } else {
        const n = Math.round(span / .99), dx = span / n;
        for (let col = 1; col < n; ++col)
          south.box(frame, l + dx * col, podium + run / 2, .84, .075, run, .11);
        for (let k = 0; k < homes; ++k) {
          const y = podium + pitch * k;
          const seed = room(k, j);
          const glow = seed < 23, start = 1 + seed % (n - 3), stop = start + 1 + seed % 2;
          const windows = (a: number, b: number) => south.pane(home, l + a * dx, l + b * dx,
            y, y + pitch, .81, 105 + j * 9 + a, 2 + k, b - a);
          if (glow) {
            windows(0, start);
            windows(stop, n);
            const a = l + start * dx, b = l + stop * dx;
            south.box(warm, (a + b) / 2, y + 1.64, .42, b - a, 2.28, .095);
            for (const end of [a, b]) south.box(frame, end, y + 1.64, .6, .08, 2.34, .52);
            south.pane(lead, a, b, y + .53, y + .89 + seed * .018, .725);
            const curtain = (b - a) * (.12 + .05 * (seed % 5));
            south.pane(wall, b - curtain, b, y + .64, y + 2.68, .514);
            south.rail(frame, a, b, y + 2.48, .61, .087, .33);
          } else windows(0, n);
          south.pane(frame, l, r, y + 1.23, y + 1.305, .903);
          south.rail(k < 2 ? lead : band, l, r, y + .445, .82, .32, .62);
        }
      }
    }
    // Two charcoal levels below the 22 broad pale bands on the Deheng side.
    for (let k = 0; k < homes; k++) {
      const y = podium + k * pitch;
      south.box(lead, 2.88, y + .04, .304, 5.47, .51, .6);
      south.box(k < 2 ? lead : band, (edge + 6.52) / 2, y + .008, .539, edge - 6.52, .716, 1.115);
      if (k < 2) for (const [l, r] of [[5.32, 6.52], [edge, south.span]])
        south.pane(lead, l, r, y, y + pitch, .82);
    }

    // At the exposed ends the service stair is read as narrow vertical
    // slots. The corner windows turn towards the north garden.
    for (const i of [5, 7]) {
      const e = elevation(slab[i], slab[(i + 1) % slab.length]);
      const x = (s: number) => i === 7 ? s : e.span - s;
      const strip = (m: Members, l: number, r: number, d: number) =>
        e.box(m, x((l + r) / 2), podium + run / 2, d / 2, r - l, run + .06, d);
      strip(wall, 0, .66, .42);
      strip(wall, 5.65, 6.22, .46);
      strip(lead, 6.22, 7.29, .23);
      strip(wall, 7.72, 8.5, .33);
      strip(wall, 8.92, 10.66, .37);
      strip(wall, 11.17, e.span, .42);
      const lo = Math.min(x(.66), x(5.65)), hi = lo + 4.99;
      e.pane(home, lo, hi, podium, roof, .07, 224 + i * 5, 2, 5, homes);
      for (const s of [1.64, 3.04, 4.72]) strip(frame, s - .063, s + .063, .237);
      for (let k = 0; k < homes; ++k) {
        const y = podium + k * pitch;
        e.rail(lead, lo, hi, y + .09, .201, .62, .415);
        e.rail(frame, lo, hi, y + 1.28, .164, .085, .092);
        const seed = room(k, i);
        if (seed < 24) {
          const a = seed % 2 ? lo + .12 : lo + 2.71;
          e.pane(warm, a, a + 1.08, y + .75 + .017 * seed, y + 2.52, .102);
          e.pane(lead, a, a + .32, y + .69, y + 2.53, .132);
        }
        for (const s of [7.5, 8.7, 10.89]) {
          const u = x(s);
          e.pane(lead, u - .19, u + .19, y, y + .81, .068);
          if (room(k + i, Math.floor(s)) < 11)
            e.pane(warm, u - .138, u + .138, y + 1.22, y + 2.39, .033);
        }
        if (k % 2 === 0) {
          const a = x(11.23), b = x(14.73);
          e.pane(lead, Math.min(a, b), Math.max(a, b), y + 1.43, y + 1.47, .43);
        }
      }
      e.box(wall, e.span / 2, roof + .16, .134, e.span, .71, .34);
    }
    for (let i = 0; i < 5; i++) {
      const e = elevation(slab[i], slab[i + 1]), w = e.span;
      const n = Math.round(w / 1.17);
      e.pane(home, 0, w, podium, roof, .039, 320 + 26 * i, 2, n, homes);
      for (let j = 0; j <= n; j += 2) {
        const core = j === 0 || j === n || j % 6 === 0;
        e.box(core ? wall : frame, j * w / n, podium + run / 2, .132, core ? .49 : .097, run, .315);
      }
      for (let k = 0; k < homes; k++) {
        const y = podium + k * pitch;
        e.rail(i === 2 ? lead : wall, 0, w, y + .09, .14, .77, .34);
        if (i % 2 === 0) e.pane(frame, 0, w, y + 1.42, y + 1.51, .108);
      }
      e.box(lead, w / 2, roof + .29, -.06, w, .65, .24);
    }

    // Rooftop access over the cores and an open slatted screen at the
    // eastern end, above the pale gable. The street roof carries smaller units.
    south.box(lead, 13, roof + 1.14, -9.05, 7.1, 2.28, 6.45);
    south.box(wall, 13, roof + 2.32, -9.05, 7.23, .14, 6.58);
    south.box(lead, 37.1, roof + 1.03, -10.4, 6.35, 2.06, 5.45);
    for (const x of [13, 37.1]) {
      const z = x === 13 ? -5.8 : -7.64;
      for (let j = 0; j < 8; j++)
        south.box(frame, x, roof + .38 + .18 * j, z, 5.12, .093, .19);
    }
    south.box(lead, 2.67, roof + .22, .04, 5.34, .44, .32);
    south.rail(frame, .1, 5.31, roof + 1.03, .028, .085, .075);
    for (let j = 0; j < 6; j++) south.box(frame, .11 + j * 1.04, roof + .67, .028, .074, .72, .071);
    for (const x of [40.16, 46.83]) {
      for (const z of [-11.27, -5.01]) south.box(frame, x, roof + 1.64, z, .22, 3.28, .22);
      south.box(frame, x, roof + 3.21, -8.14, .21, .21, 6.43);
      for (let j = 0; j < 14; j++)
        south.box(lead, x, roof + .61 + .174 * j, -8.14, .12, .068, 6.23);
    }
    for (const z of [-11.27, -5.01]) {
      south.box(frame, 43.495, roof + 3.21, z, 6.84, .21, .22);
      for (let j = 0; j < 14; ++j)
        south.rail(lead, 40.16, 46.83, roof + .61 + .174 * j, z, .068, .12);
    }
    for (const z of [-2.65, -3.17]) {
      shops.box(wall, 18.13, podium + .32, z, 30.41, .34, .36);
      for (const x of [3.2, 13.6, 23.1, 33]) shops.box(frame, x, podium + .09, z, .28, .17, .48);
    }
    for (let k = 0; k < 21; k++) {
      const x = 3.42 + 1.34 * k + (k > 8 ? 2.68 : 0);
      shops.box(wall, x, podium + .53, -1.69, 1.18, .9, .65);
      shops.pane(lead, x - .44, x + .31, podium + .25, podium + .82, -1.353);
      shops.rail(lead, x - .55, x + .55, podium + .065, -1.69, .13, .57);
      shops.box(lead, x, podium + .33, -2.26, .21, .15, .57);
    }
    for (const m of [wall, band, frame, lead, home, warm, shop, trim, tile, bronze]) m.flush();
    return group();
  },
};
