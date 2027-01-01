import { printSign } from './space-bund-chen-square-inscriptions';
import { plant, rect, riverLot, rounded } from './space-shanghai-banks31-nanmatou-kit';
import { panel, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Survey, view directions and sources in design/space/references/banks31-nanmatou.md.
// Small rear roofs and the stops in the sunshades are photographic estimates.
const farEast = 1269024675;
const arawana = 1269024674;
const jifu = 1269024679;
const spic = 1269024678;

export const farEastSite: ShanghaiSite = {
  key: 'nanmatouFarEast', ways: [farEast],
  build(lots, material) {
    const k = riverLot('Bailianjing Far Eastern Tower', lots, material, farEast, 1, 0x356886, 0xd0d4d4, 0xab3f4d);
    const { w, d, m, box, band, wrap, frame, slab, face, door } = k;
    // Four glazed folds towards the river, with the flutes on the returns
    // following the creases. The two horizontal slots interrupt the fins.
    const stops = [[.15, 33.6, 0], [9.6, 33.6, 2], [21.9, 32.3, 5],
      [34.2, 33.7, 8], [46.5, 32.32, 11], [58.8, 33.48, 14]];
    const footprint = (x: number) => rect(x, .72, w - 1, d - .72);
    stops.slice(1).forEach(([hi, x, floor], i) => {
      const [lo, prev, start] = stops[i];
      wrap(i ? m.skin : m.clear, footprint(prev), lo, hi, floor - start, footprint(x), 1.44, start);
      for (let j = 1; j <= floor - start; j++) {
        const t = j / (floor - start);
        const at = prev + t * (x - prev);
        box(m.trim, at - .045, d / 2, lo + (hi - lo) * t, .088, d - 1.38, .104);
      }
      for (const side of [-1, 1]) {
        const z = side === -1 ? .52 : d - .52;
        for (let j = 0; j <= 36; j++) {
          const t = j / 36, a = prev + t * (w - 1 - prev), b = x + t * (w - 1 - x);
          const fin = (y: number, end: number) => {
            const pos = (h: number) => frame(a + (b - a) * (h - lo) / (hi - lo), h, z);
            m.fascia.strut(pos(y), pos(end), .139, 4, .49);
          };
          if (i === 3 && j >= 12 && j <= 24) {
            fin(lo, lo + 3.3);
            fin(lo + 5.07, hi);
          } else if (i || j % 4 === 0) fin(lo, hi);
        }
      }
    });
    for (const side of [-1, 1]) {
      const z = side === -1 ? .5 : d - .5;
      for (const y of [37.47, 39.33]) box(m.shade, 57.4, z, y, 17.91, .56, .29);
    }
    // The glazed winter garden stands forward of the office plate.
    const garden = rect(.95, 1.32, 33.68, d - 1.32);
    wrap(m.clear, garden, .15, 9.49, 2, garden, 1.8);
    slab(m.trim, garden, 9.46, 9.69);
    band(m.shade, garden, 9.19, .38, .178);
    const sky = rect(4.1, 3.11, 27.9, d - 3.11);
    slab(m.skin, sky, 9.68, 9.92);
    for (let j = 0; j <= 15; j++) box(m.trim, 4.1 + 23.8 * j / 15, d / 2, 9.953, .084, d - 6.2, .084);
    for (let j = 0; j <= 8; j++) box(m.trim, 16, 3.11 + (d - 6.22) * j / 8, 9.954, 23.9, .09, .108);
    for (let j = 1; j < 16; j++) box(m.trim, .889, 1.32 + (d - 2.64) * j / 16, 4.84, .154, .09, 9.32);
    door(face(15, 1.32, 25, 1.32), 6.4, 1.25);
    door(face(.95, d / 2 + 4, .95, d / 2 - 4), 5.8, .84);
    const top = footprint(33.48);
    slab(m.grille, top, 58.73, 59.01);
    band(m.trim, top, 58.81, .28, .13);
    plant(k, 63.7, d / 2, 58.99, 19, 13.4);
    box(m.bed, 42, d / 2, 59.13, 8.14, 21.1, .36);
    // Small striped FE device on the last flat pane of the north-west face.
    const f = face(33.48, d - .72, 33.48, .72);
    for (let i = 0; i < 3; i++)
      panel(k.g, f, [1.71, .37, .22], [9.87, 56.63 - i * .72, .54 - i * .068], m.accent.material);
    panel(k.g, f, [.47, 1.84, .26], [9, 55.9, .48], m.shade.material);
    return k.group();
  },
};

export const arawanaSite: ShanghaiSite = {
  key: 'nanmatouArawana', ways: [arawana],
  build(lots, material, font) {
    const k = riverLot('Arawana on Shibo Avenue', lots, material, arawana, 0, 0x376b75, 0xc5a385, 0xbe292b);
    const { m, w, d, box, wrap, band, slab, face, door } = k;
    const corners = rounded(.92, .81, 49.68, d - 1.09, 4.47, 5);
    const tower: Plan = [];
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % corners.length];
      tower.push(a);
      if (a[1] - b[1] > 10) tower.push([a[0], 11.33]);
      if (b[0] - a[0] > 10) tower.push([9.88, a[1]]);
    });
    const base = 8.76, cap = 58.84, floor = (cap - base) / 12;
    wrap(m.clear, tower, .15, base, 1, tower, 1.67);
    wrap(m.skin, tower, base, cap, 12, tower, 1.43, 1);
    // Ribbons thicken alternately towards the rear of the long elevations.
    // The two floors under the executive level share a glazed corner atrium.
    for (let j = 0; j < 12; j++) {
      const y = base + j * floor;
      const flex = ([x, z]: Point) => Math.max(0, (x - 8) * .017) * (j % 2 ? -1 : 1) * (z < d / 2 ? 1 : -1);
      const open = (a: Point, b: Point) => j === 10 && Math.min(a[0], b[0]) < 6 && Math.min(a[1], b[1]) < 6;
      band(m.fascia, tower, y - .627, 1.16, .251, flex, open);
      for (const z of [.538, d - .818]) box(m.shade, 13.5, z, y + .014, 15.62, .071, .138);
    }
    // The pronounced diagonal mullions either side of the tall glazed opening.
    m.fascia.strut(k.frame(.64, base + 9 * floor, 12.6), k.frame(.64, base + 11 * floor, 10), .64, 4, .45);
    m.fascia.strut(k.frame(11.1, base + 9 * floor, .62), k.frame(8.8, base + 11 * floor, .62), .66, 4, .45);
    band(m.fascia, tower, cap - .19, 1.35, .297);
    slab(m.stone, tower, cap - .08, 59.58);
    const river = face(.92, d - 5.56, .92, 5.28);
    // The shared subset font lacks 鱼. Draw its short, square strokes in
    // the same plane instead of letting FontLoader silently substitute '?'.
    printSign(k.g, river, font, '金龙', [-7.41, 59.31, .351], 2.39, 1.08, m.accent.material);
    const sign = (a: number, b: number, c: number, e: number) =>
      m.accent.strut(river(a - 5.54, b + 59.34, .353), river(c - 5.54, e + 59.34, .353), .075);
    sign(-.44, .14, -.14, .51); sign(-.24, .39, .19, .39); sign(.19, .39, 0, .2);
    for (const x of [-.366, 0, .366]) sign(x, -.231, x, .199);
    for (const y of [.186, -.022, -.222]) sign(-.385, y, .385, y);
    sign(-.524, -.444, .524, -.444);
    box(m.shade, .596, d / 2 + 2.46, 59.27, .062, 12.34, .173);
    plant(k, 27.3, d * .533, 59.57, 23.8, 10.2);
    box(m.bed, 18.4, d - 4.1, 59.78, 22, 3.02, .45);
    // Shared lobby and the separate, lower Bocheng Road garden wing.
    const link = rect(48, 5.43, 65, d - 5.43);
    wrap(m.clear, link, .15, 11.96, 2);
    slab(m.trim, link, 11.93, 12.06);
    for (let j = 1; j < 9; j++) box(m.shade, 49.66 + j * 1.59, d / 2, 12.124, .17, d - 10.65, .19);
    const wing = rounded(63.8, .79, w - .91, d - .83, 3.7);
    wrap(m.clear, wing, .15, 15.32, 3);
    slab(m.stone, wing, 15.31, 15.58);
    for (const y of [5.2, 10.05, 14.77]) band(m.fascia, wing, y, .83, .22);
    box(m.bed, 83.3, d * .36, 15.77, 14.3, 10.5, .43);
    box(m.bed, 71.8, d / 2, 15.75, 3.21, d - 9.7, .4);
    plant(k, w - 7.84, d / 2, 15.57, 8.34, 17.1);
    door(face(49.77, 5.43, 63.71, 5.43), 7.7, 3.84);
    door(face(w - .91, 6, w - .91, d - 6), 5.9, .88);
    return k.group();
  },
};

export const jifuSite: ShanghaiSite = {
  key: 'nanmatouJifu', ways: [jifu],
  build(lots, material) {
    const k = riverLot('Jifu Building Expo A09A-02', lots, material, jifu, 0, 0x526b82, 0xe5e5e0);
    const { m, w, d, frame, face, wrap, band, box, slab, door } = k;
    // The fifth-floor terrace narrows towards the base of the tower. Use
    // extra breakpoints down both long edges to carry the rolling parapets.
    const curve = rounded(.97, .93, w - 1.11, d - .92, 3.21);
    const skirt: Plan = [];
    curve.forEach((pt, i) => {
      const next = curve[(i + 1) % curve.length];
      skirt.push(pt);
      if (Math.abs(pt[0] - next[0]) > 40) {
        for (let j = 1; j < 15; j++) skirt.push([pt[0] + (next[0] - pt[0]) * j / 15, pt[1]]);
      }
    });
    const ground = rounded(6.13, 4.65, w - 3.76, d - 3.68, 3.81);
    wrap(m.clear, ground, .15, 5.01, 1);
    for (const z of [3.46, d - 3.46]) {
      for (const x of [9.7, 27.4, 43.1, 69.3, 88.4]) {
        m.fascia.strut(frame(x, .15, z), frame(x - 2.1, 5.11, z), .64, 4, .93);
      }
    }
    const ripple = ([x, z]: Point) => .83 * Math.cos((x + z * .37) * .089);
    const ridge = ([x]: Point) => 1.87 * Math.cos(Math.min(Math.PI, Math.max(0, (x - 8) * .088)));
    wrap(m.clear, skirt, 5.02, 21.19, 4, skirt, 1.84, 1);
    slab(m.shade, curve, 4.86, 5.11);
    slab(m.stone, curve, 21.15, 21.46);
    for (const y of [5.65, 10.01, 13.97]) band(m.fascia, skirt, y, 1.03, .28, ripple);
    band(m.fascia, skirt, 17.14, 1.4, .31, ridge);
    band(m.fascia, skirt, 20.91, 1.15, .29);
    const tower = rounded(41.63, 1.22, w - 1.53, d - 1.12, 4.52, 6);
    wrap(m.skin, tower, 21.38, 59.4, 9, tower, 1.53, 5);
    for (let i = 1; i < 8; i++) {
      const y = 21.38 + i * 4.224;
      band(m.fascia, tower, y - .89, 1.69, .253);
      band(m.shade, tower, y + .83, .098, .129);
    }
    // The top two levels share a dark double-height frieze.
    band(m.trim, tower, 55.16, .101, .12);
    band(m.fascia, tower, 59.17, .83, .36);
    slab(m.stone, tower, 59.1, 59.81);
    plant(k, 68.41, d / 2, 59.8, 21.6, 10.03);
    for (const z of [5.63, d - 5.63]) box(m.bed, 21.8, z, 21.69, 31.8, 2.54, .49);
    box(m.stone, 22, d / 2, 21.68, 16.52, 7.38, .46);
    box(m.grille, 22, d / 2, 21.94, 15.42, 6.81, .135);
    // The reflecting basin is contained inside the flared front arcade.
    const basin = rounded(1.21, 4.27, 5.42, d - 4.27, 1.81);
    slab(m.shade, basin, .13, .26);
    band(m.trim, basin, .19, .17, .18);
    door(face(26.34, 4.65, 43.1, 4.65), 7.82, 2.16);
    door(face(w - 3.76, 5.4, w - 3.76, d - 5.4), 6.82);
    return k.group();
  },
};

export const spicSite: ShanghaiSite = {
  key: 'nanmatouSpic', ways: [spic],
  build(lots, material) {
    const k = riverLot('SPIC Shanghai Electric Power', lots, material, spic, 0, 0x516674, 0xe3e5e2, 0x283a50);
    const { m, w, d, frame, face, box, slab, door, band, wrap } = k;
    const tower = rect(1.14, .92, 49.91, d - .92);
    wrap(m.clear, tower, .15, 8.79, 2);
    wrap(m.skin, tower, 8.79, 58.64, 11, tower, 1.58, 2);
    const crown = 52.36;
    tower.forEach(([x, z], i) => {
      const [u, v] = tower[(i + 1) % tower.length];
      const front = face(x, z, u, v), span = Math.hypot(x - u, z - v), n = Math.round(span / 1.58);
      // White blades narrow towards the atrium. Some stop below the roof
      // gallery, which is open behind a glazed balustrade at the river end.
      for (let j = 0; j <= n; j++) {
        const across = (j / n - .5) * span;
        const width = .109 + .48 * Math.pow(Math.abs(2 * j / n - 1), 1.89);
        const low = i === 2 && j % 5 === 0 ? .15 : 8.79;
        panel(k.g, front, [width, crown - low, .43], [across, (crown + low) / 2, .21], m.fascia.material);
        if (i !== 3 && !(i === 0 && j <= 6) && !(i === 2 && j >= n - 6))
          panel(k.g, front, [width, 6.26, .215], [across, 55.49, .106], m.fascia.material);
        else
          panel(k.g, front, [.062, 6.26, .112], [across, 55.49, .07], m.trim.material);
      }
      // Photovoltaic spandrels are confined to two elevations above level 6.
      if (i === 1 || i === 2) for (let j = 4; j < 11; j++)
        sheet(m.accent, front, 8.17 + j * 4.53, 9.47 + j * 4.53, -span / 2, span / 2, .038);
    });
    slab(m.stone, tower, 58.57, 58.9);
    band(m.trim, tower, 58.64, .42, .19);
    band(m.trim, tower, crown - .21, .31, .18);
    plant(k, 27.61, d / 2, 58.89, 21.03, 9.7);
    for (const z of [3.71, d - 3.71]) box(m.bed, 25.54, z, 59.09, 43.39, 2.31, .43);
    const hall = rounded(51.42, 2.02, w - 2.09, 14.42, 2.14);
    const annex = rounded(77.46, 14.29, w - 2.09, d - 1.73, 2.66);
    for (const ring of [hall, annex]) wrap(m.clear, ring, .15, 8.91, 2, ring, 1.79);
    const podium = [[49.85, .82], [w - .97, .82], [w - .97, d - .98], [75.18, d - .98],
      [75.18, 15.59], [49.85, 15.59]] as Plan;
    slab(m.fascia, podium, 8.67, 9.47);
    wrap(m.skin, podium, 9.45, 21.9, 3);
    slab(m.fascia, podium, 21.79, 22.44);
    plant(k, 86.7, d / 2, 22.41, 11.31, 19.48);
    podium.slice(0, -1).forEach(([x, z], i) => {
      const [u, v] = podium[i + 1], span = Math.hypot(x - u, z - v);
      const f = face(x, z, u, v), n = Math.round(span / .68);
      for (let j = 0; j < n; j++) {
        const t = ((j + .5) / n - .5) * span;
        const depth = .19 + .27 * (.5 + .5 * Math.cos(j * .28));
        m.fascia.strut(f(t, 9.46, depth / 2), f(t, 21.81, depth / 2), .117, 4, depth);
      }
    });
    // Retain the cut-out instead of filling the entire L-shaped court.
    box(m.bed, 61.33, 24.1, .51, 14.07, 4.73, .81);
    for (let j = 0; j < 6; j++) box(m.trim, 54.6 + j * 3.4, 26.91, .516, 2.9, .59, .73);
    door(face(49.91, 15.97, 49.91, d - 1.46), 6.16, 2.54);
    door(face(w - 2.09, 17.73, w - 2.09, d - 4.29), 5.84, 1.82);
    for (const v of [4.52, 9.61, 20.78, 25.71])
      m.trim.strut(frame(.69, .16, v), frame(.69, 8.81, v), .39, 10);
    return k.group();
  },
};
