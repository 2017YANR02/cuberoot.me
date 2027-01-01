import { between, front, length, localFace, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { footing, ground, lattice, signs, yard, type Yard } from './space-shanghai-banks31-jiangnan-kit';

// The U-shaped office and the narrow riverside hospital are different
// sites. Compare the location diagram with the 2009 restoration model.
// https://finance.sina.com.cn/jjxw/2025-04-20/doc-inetvawu9686624.shtml
// https://news.ifeng.com/mil/history/200906/0610_1567_1195990.shtml
function offices(k: Yard, plan: Plan, hospital: boolean) {
  const { g, paint, box, post } = k;
  const plaster = paint('Lime render', hospital ? 0xece5d8 : 0xd9cbbb, .04, .82, .093, 'dash');
  const sill = paint('Carved stone', 0xf3ead8, .06, .65, .11);
  const masonry = paint('Granite base', 0x9d8e7f, .1, .68, .072, 'ashlar');
  const tiles = paint('Clay roof', 0xb55836, .061, .74, .123, 'tile');
  const ridge = paint('Terracotta copings', 0xcf7450, .07, .61, .131);
  const frame = paint('Timber sashes', 0x3c3025, .14, .58, .062);
  const glass = paint('Window panes', 0x354756, .34, .23, .038, 'glass');
  const brass = paint('Bronze', 0x96653c, .63, .34, .137);
  const lamps = paint('Porch lamps', 0xffdfaa, .13, .36, 1.48);
  const ledge = hospital ? 9.14 : 9.71;
  const width = length(plan[hospital ? 0 : 1], plan[hospital ? 1 : 2]);
  const entries = hospital ? [width / 2] : [7.87, width - 9.26];

  g.extrude({ points: plan }, footing, .79 - footing, masonry.material);
  g.extrude({ points: plan }, .815, ledge - .815, plaster.material);
  const lift = (p: Point, h: number): Vec3 => [p[0], h, p[1]];
  // A continuous ridge folds around the two valleys. No stacks of box
  // roofs across the central courtyard or through the shorter east eave.
  const cap = ledge + (hospital ? 2.65 : 3.77);
  const crests: Plan = hospital
    ? [[4.73, -4.82], [width - 4.84, -4.82], [width - 4.84, -4.82],
      [49.53, -4.82], [49.53, -4.82], [14.96, -4.82], [14.96, -4.82], [4.73, -4.82]]
    : [[7.86, -39.31], [7.86, -9.28], [81.32, -9.28], [81.32, -40.19],
      [81.32, -40.19], [81.32, -9.28], [7.86, -9.28], [7.86, -39.31]];
  for (let i = 0; i < plan.length; i++) {
    const j = (i + 1) % plan.length;
    const e = lift(plan[i], ledge), f = lift(plan[j], ledge);
    const a = lift(crests[i], cap), b = lift(crests[j], cap);
    tiles.triangle(e, f, b);
    if (length(crests[i], crests[j]) > .1) {
      tiles.triangle(e, b, a);
      if (hospital ? i : i < 3) ridge.strut(a, b, .224);
    }
    if (!hospital || ![3, 6].includes(i)) ridge.strut(e, a, .15);
  }

  function window(m: Face, x: number, floor: number, w: number, arch = false) {
    const bottom = floor ? ledge / 2 + .86 : 1.49, top = bottom + (hospital ? 2.73 : 2.79);
    const l = x - w / 2, r = x + w / 2;
    sheet(frame, m, bottom - .035, top + .092, l - .085, r + .085, .044);
    sheet(glass, m, bottom, top, l, r, .085, 0, 0, 3, 3);
    sheet(frame, m, bottom, top, x - .037, x + .037, .12);
    sheet(frame, m, top - .84, top - .765, l, r, .14);
    sheet(sill, m, bottom - .124, bottom, l - .126, r + .126, .16);
    if (arch) {
      const arc = (n: number) => m(x + 1.015 * Math.cos(n * Math.PI / 12),
        top + .415 * Math.sin(n * Math.PI / 12), .142);
      for (let n = 0; n < 12; n++) {
        const p = arc(n), q = arc(n + 1);
        const rim = (v: Vec3): Vec3 => [v[0], v[1] + .087, v[2]];
        masonry.quad(p, rim(p), rim(q), q);
      }
    } else if (!floor) sheet(tiles, m, top + .11, top + .32, l - .17, r + .17, .094);
  }
  sides(plan, (a, b, _i, span) => {
    const f = front(a, b);
    const south = Math.abs(a[1]) < .08 && Math.abs(b[1]) < .08;
    const count = south ? (hospital ? 26 : 32) : Math.max(1, Math.round(span / 3));
    for (let i = 0; i < count; i++) {
      const x = (i + .5) * span / count - span / 2;
      if (south && entries.some(p => Math.abs(x + width / 2 - p) < (hospital ? 3.3 : 2.32))) continue;
      const arches = hospital && south && [3, 4, 5, 20, 21, 22].includes(i);
      for (const floor of [0, 1]) window(f, x, floor, Math.min(1.36, .52 * span / count), arches && !floor);
    }
    for (const [h, thick, out] of [[.804, .22, .176], [ledge / 2 + .203, .13, .141],
      [ledge - .43, .193, .21], [ledge - .108, .24, .39]]) {
      box(sill, 0, h, .063, span + .026, thick, out, f);
    }
    for (const s of signs)
      box(sill, s * (span / 2 - .19), ledge / 2 + .26, .06, .33, ledge - 1.04, .165, f);
  });

  const south = localFace(0, 0, 0);
  for (const u of entries) {
    const span = hospital ? 8.28 : 5.72;
    k.foundation(masonry, u, ground + .16, 2.26, span + .71, 4.45);
    for (let n = 1; n < 4; n++)
      box(masonry, u, ground + .08 + n * .16, 2.26 - n * .175, span + .71 - n * .13, .16, 4.45 - n * .35);
    box(frame, u, 2.49, .069, 3.68, 3.35, .202);
    for (const s of signs) {
      sheet(glass, south, .99, 3.93, u + s * .842 - .77, u + s * .842 + .77, .18, 0, 0, 2, 2);
      box(brass, u + s * .185, 2.1, .274, .058, .86, .091);
      box(frame, u + s * 2.21, 3.98, .266, .37, .17, .56);
      box(lamps, u + s * 2.21, 3.67, .394, .234, .478, .218);
    }
    window(south, u, 1, 1.72);
    const roof = hospital ? ledge : 4.72;
    for (const side of [-1, -.67, .67, 1]) {
      const x = u + side * (span / 2 - .51);
      post(sill, x, 2.95, 1.16, roof - .4, .302, .234, 10);
      box(sill, x, .987, 2.95, .741, .37, .745);
      box(sill, x, roof - .434, 2.95, .69, .218, .699);
    }
    box(plaster, u, roof - .142, 1.76, span, .53, 3.56);
    box(sill, u, roof + .164, 1.84, span + .41, .215, 3.79);
    if (hospital) {
      const point = (s: number, y: number, z: number): Vec3 => [u + s * (span / 2 + .26), y, z];
      const a = point(-1, roof + .22, 3.69), b = point(1, roof + .22, 3.69), c = point(0, roof + 2.65, 3.69);
      plaster.triangle(a, b, c);
      for (const s of signs) {
        const end = s < 0 ? a : b;
        const back = point(s, roof + .22, -4.85), mid = point(0, roof + 2.65, -4.85);
        if (s < 0) tiles.quad(end, c, mid, back);
        else tiles.quad(c, end, back, mid);
        sill.strut(end, c, .235);
      }
      const red = paint('Pediment star', 0xb1382c, .21, .43, .203);
      const centre: Vec3 = [u, roof + 1.181, 3.745];
      const ray = (n: number): Vec3 => {
        const t = n * Math.PI / 5, r = n % 2 ? .209 : .55;
        return [u + r * Math.sin(t), centre[1] + r * Math.cos(t), centre[2]];
      };
      for (let n = 0; n < 10; n++) red.triangle(centre, ray(n + 1), ray(n));
    } else {
      box(tiles, u, roof + .347, 1.82, span + .49, .184, 3.86);
    }
  }

  if (hospital) {
    for (const s of signs) {
      for (let j = 0; j < 5; j++) {
        const x = width / 2 + s * (7.71 + j * 4.91);
        box(plaster, x, ledge + 1.57, -2.46, 1.72, 1.83, 2.39);
        box(sill, x, ledge + 2.476, -2.45, 1.94, .13, 2.53);
        const a: Vec3 = [x - 1.04, ledge + 2.528, -1.094], b: Vec3 = [x + 1.04, ledge + 2.528, -1.094];
        const c: Vec3 = [b[0], b[1], -3.8], d: Vec3 = [a[0], a[1], -3.8];
        const front: Vec3 = [x, ledge + 2.911, -1.927], rear: Vec3 = [x, ledge + 2.911, -3.08];
        tiles.triangle(a, b, front);
        tiles.quad(b, c, rear, front);
        tiles.triangle(c, d, rear);
        tiles.quad(d, a, front, rear);
        sheet(glass, south, ledge + .83, ledge + 2.38, x - .665, x + .665, -1.21, 0, 0, 3, 3);
        sheet(frame, south, ledge + .83, ledge + 2.38, x - .049, x + .049, -1.18);
        sheet(frame, south, ledge + 1.71, ledge + 1.79, x - .666, x + .666, -1.178);
      }
    }
  }
}

export const headquarters: ShanghaiSite = {
  key: 'jiangnanHeadquarters', ways: [441873546],
  build(lots, material) {
    const k = yard('Jiangnan Shipyard General Office', [-1314.8, 6049.35], lots, material);
    const p = k.outline(441873546);
    const { plan, build } = k.axes(p[1], p[2]);
    offices(k, plan(441873546), false);
    return build();
  },
};

export const hospital: ShanghaiSite = {
  key: 'jiangnanHospital', ways: [496382750],
  build(lots, material) {
    const k = yard('Jiangnan Former Naval Hospital', [-2197.05, 6518], lots, material);
    const p = k.outline(496382750);
    // Luban Road (8887473) is 15 m in the street mesh. The original
    // fallback shell overlaps its west carriageway by 1.9 m. Recess just
    // the end wall, retaining the other six corners and the street itself.
    const corner = between(p[0], p[1], 2.668 / length(p[0], p[1]));
    const { plan, build } = k.axes(corner, p[1]);
    const shell = plan(496382750);
    shell[0][0] = shell[7][0] = 0;
    offices(k, shell, true);
    return build();
  },
};

// The seven relief characters on the original lintel read right to left.
// Use hand-drawn strokes here because the city subset lacks these glyphs.
function inscription(ink: Members, bright: Members, x: number, h: number) {
  // Each pair of hex digits is one x/y point in a 16 by 16 stroke grid.
  // Keep the actual reading order visible when maintaining this lintel.
  const words: Record<string, string[]> = {
    處: ['70 76 88 d8', '71 d1', '0e 1a 24 23 d3 d5', '45 b4',
      '57 49 3b', '59 89 7b 6d 4e 3f', '4a 6d 9e fe', '9c ab a9 d9 dc ed fd fb'],
    機: ['04 44', '20 2f', '25 08 0a', '25 47', '70 53 73', '82 56 86 85',
      'd0 b3 d3', 'e2 b6 e6 e5', '90 97 ab bd de ee fc', 'c7 d9', '49 f9',
      '69 6b 5d 4e', '6b 9d', 'eb cd 9f'],
    飛: ['11 a1 b5 d7 e7 f5', 'e1 c3', 'b3 f5', '53 14', '34 39 2c 0e',
      '73 7f', '08 a8 bc de ef fd', 'ea cb', 'bb fd'],
    造: ['00 32', '05 35 17 38 2b 0e', '2b 4d 7e fe', '60 43', '52 d2',
      '90 95', '45 e5', '67 c7 cb 6b 67'],
    製: ['10 03', '11 81', '03 83', '40 48', '17 15 75 77 67', 'a1 a6',
      'e0 e7 d8 b8', '77 89', '09 f9', '79 5b 3c 0d', '4c 4f 8e',
      '8a ac ce ef', 'da bc'],
    軍: ['13 11 e1 e3', '24 d4', '36 c6 cb 3b 36', '38 c8', '1d ed', '71 7f'],
    海: ['00 32', '04 36', '0f 2a', '60 42 34', '52 e2', '5d 66 d6 cd be 9e',
      '39 f9', '5d ed', '86 a8', '8a ac'],
  };
  const pen = (a: Vec3, b: Vec3, m = ink, w = .057) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], k = .35 * w / Math.hypot(dx, dy);
    lattice(m, [a[0] - dx * k, a[1] - dy * k, a[2]], [b[0] + dx * k, b[1] + dy * k, b[2]], w, [0, 0, 1]);
  };
  for (const [i, character] of [...'處機飛造製軍海'].entries()) {
    for (const path of words[character]) {
      const points = path.split(' ').map((pair): Vec3 => [
        x + (i - 3) * 1.31 + (parseInt(pair[0], 16) - 7.5) * .052,
        h + (7.5 - parseInt(pair[1], 16)) * .054, .416,
      ]);
      for (let j = 1; j < points.length; j++) pen(points[j - 1], points[j]);
    }
  }
  // Three swept bands and four short feathers either side of the anchor.
  for (const s of signs) for (let i = 0; i < 4; i++) {
    const wing = (u: number, v: number): Vec3 => [x + s * u, h + v, .433];
    pen(wing(.31, 1.57 - i * .133), wing(4.12 - i * .49, 1.661 - i * .176), ink, .135);
    pen(wing(.493 + i * .249, 1.33), wing(.68 + i * .341, .814 + i * .039), ink, .176);
  }
  for (let i = 0; i < 7; i++) {
    const centre = x + (i - 3) * .934;
    const point = (j: number): Vec3 => [centre + .396 * Math.cos(j * Math.PI / 8),
      12.558 + .303 * Math.sin(j * Math.PI / 8), .415];
    for (let j = 0; j < 8; j++) pen(point(j), point(j + 1), bright, .054);
  }
  const ring = (i: number): Vec3 => [x + .513 * Math.cos(i * Math.PI / 9), h + 1.32 + .513 * Math.sin(i * Math.PI / 9), .478];
  for (let j = 0; j < 18; j++) pen(ring(j), ring(j + 1), bright, .078);
  pen([x, h + 1.01, .48], [x, h + 1.69, .48], bright, .081);
  for (const s of signs) {
    pen([x, h + 1.04, .48], [x + s * .332, h + 1.224, .48], bright, .078);
    pen([x, h + 1.47, .48], [x + s * .234, h + 1.47, .48], bright, .066);
  }
}

export const hangar: ShanghaiSite = {
  key: 'jiangnanHangar', ways: [496382749],
  build(lots, material) {
    const { g, outline, axes, box, paint } = yard('Jiangnan Seaplane Workshop', [-1963.3, 6451.1], lots, material);
    const p = outline(496382749);
    const { plan, build } = axes(p[2], p[3]);
    const shell = plan(496382749);
    const width = length(p[2], p[3]), depth = length(p[1], p[2]), mid = width / 2;
    const brick = paint('Red brick', 0x9d4a33, .038, .79, .087, 'brick');
    const trim = paint('Limestone piers', 0xd5c8ae, .041, .67, .087, 'cladding');
    const lintel = paint('Cast pediment', 0x9d8773, .07, .72, .111, 'dash');
    const frame = paint('Door irons', 0x212625, .46, .43, .078);
    const door = paint('Timber panels', 0x805436, .12, .66, .097, 'timber');
    const zinc = paint('Sheet roof', 0x7a7b7b, .32, .55, .074, 'aluminium');
    const glass = paint('Steel windows', 0x364753, .247, .197, .048, 'glass');
    const lamp = paint('Wall lamps', 0xffd6a2, .11, .39, 1.8);
    g.extrude({ points: shell }, footing, 9.48 - footing, brick.material);
    for (const [w, h, y] of [[30.02, 1.16, 8.97], [16.1, 3.38, 10.13], [11.06, .72, 12.12],
      [6.73, .83, 12.8], [1.02, .35, 13.37]]) {
      box(lintel, mid, y, -.07, w, h, .77);
      box(trim, mid, y + h / 2, -.043, w + .19, .114, .86);
    }
    inscription(frame, trim, mid, 10.04);
    const south = localFace(mid, 0, 0);
    for (const s of signs) {
      box(trim, mid + 8.13 * s, 4.3, .072, .42, 8.6, .34);
      box(trim, mid + 11.65 * s, 6.61, .087, 6.6, .28, .31);
      sheet(glass, south, 1.24, 3.85, 11.48 * s - 1.37, 11.48 * s + 1.37, .093, 0, 0, 6, 5);
      sheet(glass, south, 6.88, 7.84, 11.48 * s - 1.59, 11.48 * s + 1.59, .093, 0, 0, 9, 2);
      for (let j = -2; j <= 2; j++) {
        const u = 11.48 * s + .462 * j;
        sheet(frame, south, 1.24, 3.85, u - .044, u + .044, .153);
        sheet(frame, south, 6.88, 7.84, u - .048, u + .048, .153);
      }
      for (const y of [1.861, 2.505, 3.149, 7.36])
        sheet(frame, south, y - .035, y + .035, 11.48 * s - 1.371, 11.48 * s + 1.371, .159);
      box(trim, mid + 11.48 * s, 1.176, .175, 3.06, .135, .37);
      box(lamp, mid + 8.68 * s, 4.17, .154, .371, .139, .26);
    }
    box(trim, mid, 6.057, .067, 16.04, 1.04, .33);
    box(trim, mid, 7.53, .063, 16.13, 1.94, .29);
    box(frame, mid, 2.87, .092, 15.94, 5.47, .22);
    for (let j = 0; j < 6; j++) {
      const x = mid + (j - 2.5) * 2.59;
      sheet(glass, south, 6.82, 8.25, x - mid - 1.18, x - mid + 1.18, .257, 0, 0, 5, 3);
      for (let k = -2; k <= 2; k++) {
        const u = x - mid + .399 * k;
        sheet(frame, south, 6.82, 8.25, u - .032, u + .032, .283);
      }
      for (const y of [7.274, 7.752])
        sheet(frame, south, y - .035, y + .035, x - mid - 1.18, x - mid + 1.18, .299);
      for (let i = 0; i < 2; i++) {
        const y = 1.58 + i * 2.64;
        box(door, x, y, .216, 2.35, 2.37, .087);
        for (const s of signs)
          frame.strut([x + 1.19 * s, y - 1.18, .31], [x - 1.19 * s, y + 1.18, .31], .143, 4, .082);
      }
      box(frame, x, 2.88, .31, .107, 5.24, .12);
      box(frame, x, 2.91, .311, 2.44, .103, .128);
    }
    for (const s of signs) box(frame, mid + s * 2.59, 2.898, .327, .461, 5.349, .216);
    sides(shell, (a, b, _i, w) => {
      if (Math.abs(a[1]) < .1 && Math.abs(b[1]) < .1) return;
      const f = front(a, b), n = Math.round(w / 3.29);
      for (let i = 0; i < n; i++) {
        const x = (i + .5) * w / n - w / 2;
        if (i % 3 === 2) continue;
        for (const y of [1.06, 5.88]) {
          sheet(trim, f, y - .13, y + 2.91, x - 1.24, x + 1.24, .042);
          sheet(glass, f, y, y + 2.84, x - 1.053, x + 1.053, .088, 0, 0, 4, 6);
          box(frame, x, y + 1.41, .12, .11, 2.96, .118, f);
          box(trim, x, y - .11, .147, 2.5, .182, .285, f);
        }
      }
      box(lintel, 0, 9.24, .165, w + .07, .65, .36, f);
    });
    // The historic shed has one central roof with lower side aisles.
    box(zinc, mid, 9.53, -depth / 2, width + .11, .147, depth + .13);
    for (const s of signs) {
      const a: Vec3 = [mid, 11.71, -.4], b: Vec3 = [mid, 11.71, -depth];
      const c: Vec3 = [mid + s * 7.89, 9.55, -.4], d: Vec3 = [c[0], 9.55, -depth];
      if (s > 0) zinc.quad(a, c, d, b);
      else zinc.quad(a, b, d, c);
      brick.triangle(b, s > 0 ? d : [mid, 9.55, -depth], s > 0 ? [mid, 9.55, -depth] : d);
      for (let i = 1; i < 8; i++) {
        const x = mid + s * i;
        trim.strut([x, 11.73 - .27 * i, -.42], [x, 11.73 - .27 * i, -depth], .096);
      }
    }
    return build();
  },
};
