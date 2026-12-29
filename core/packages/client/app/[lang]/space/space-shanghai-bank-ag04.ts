import { block, front, length, offsetPoint, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { fold, solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// 济阳一村德州路南侧，沿小区中路往南数第三排。四处坡顶开口和两端后退见航片。
// https://www.openstreetmap.org/way/862247329
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.47525,31.16466,121.48042,31.16915&bboxSR=4326&size=1650,1620&imageSR=3857&format=jpg&f=image
// https://m.fang.com/xiaoqu/sh/1210764776.html (roof vents and window surrounds)
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// Section at nearby Xiying Road Lane 170 No. 19 sets the six-storey
// datum. Ridge height, individual sashes, room lights and tree crowns
// are estimates. Neither the street numbers nor lift additions are known.
const way = 862247329;
const floor = .26, pitch = 2.8, waist = floor + 2 * pitch, eave = floor + 6 * pitch + .35, ridge = eave + 2.4;

export const bankAG04: ShanghaiSite = {
  key: 'bankAG04', ways: [way],
  build(lots, material) {
    const { g, outline, group, finish } = block('Jiyang First Estate north court', [-2040, 9548], lots, material);
    const p = outline(way);
    if (p.length !== 8 || Math.abs(length(p[2], p[3]) - 53.57) > .2 || Math.abs(length(p[6], p[7]) - 48.76) > .2) {
      throw Error('Check Jiyang north court end returns');
    }
    const south = front(p[2], p[3]), north = front(p[6], p[7]);
    const wide = length(p[2], p[3]), narrow = length(p[6], p[7]);
    const m = {
      wall: new Members(g, exteriorFinish(finish('Cream painted render', 0xe8d9bb, .04, .79, .028), 'dash')),
      base: new Members(g, finish('Clay red lower floors', 0xab6250, .04, .74, .023)),
      pan: new Members(g, exteriorFinish(finish('Red roof tile', 0x963f31, .035, .71, .017), 'tile')),
      trim: new Members(g, finish('Ivory reveals', 0xe8e7da, .23, .49, .026)),
      dark: new Members(g, finish('Frames and shadows', 0x45413d, .15, .62, .012)),
      glass: new Members(g, curtain(finish('Apartment glazing', 0x516878, .31, .26), 'apartment')),
      warm: new Members(g, finish('Lit kitchens', 0xffd59c, .06, .49, .53)),
      cool: new Members(g, finish('Cool interiors', 0xcfdee9, .05, .48, .34)),
      leaf: new Members(g, finish('Courtyard trees', 0x4d693c, .02, .87, .014)),
    };
    g.extrude({ points: p }, -.57, .57 + floor, m.dark.material);
    g.extrude({ points: p }, floor, waist - floor, m.base.material);
    g.extrude({ points: p }, waist, eave - waist, m.wall.material);
    const edge = p.map((q, i) => offsetPoint([p[(i + 7) % 8], q, p[(i + 1) % 8]], 1, -.284));
    g.extrude({ points: edge }, eave - .193, .274, m.trim.material);

    // Each group has its own glazing coordinates. Lit rooms are inset
    // behind the outer sash and keep part of the transom in shadow.
    function sash(f: Face, x: number, b: number, d: number, w: number, h: number, panes: number, key: number) {
      const l = x - w / 2, r = x + w / 2, top = b + h;
      const code = Math.floor(Math.abs(Math.sin(key * 16.507 + .7)) * 65535);
      const frame = code % 7 === 1 ? m.dark : m.trim;
      const seed = code % 78;
      fold(m.dark, f, l - .064, r + .064, [[b - .047, d + .022], [top + .06, d + .022]]);
      m.glass.quad(f(r, b, d + .045), f(r, top, d + .045), f(l, top, d + .045), f(l, b, d + .045),
        seed + panes, 0, seed, 1);
      if (code % 17 < 6) {
        const a = l + .016 + (code % 4 === 1 && panes > 1 ? w / panes : 0);
        const t = top - .034 - (code % 5) * .058;
        fold(code % 3 === 0 ? m.cool : m.warm, f, a, r - .025, [[b + .018, d + .064], [t, d + .064]]);
        if (code % 2) fold(m.wall, f, a, a + w * .108, [[b + .023, d + .074], [t, d + .074]]);
      }
      fold(frame, f, l - .093, r + .093, [[b - .072, d + .165], [b + .014, d + .165], [b + .014, d + .023]]);
      // Narrow service windows share the dark outer reveal.
      const edgeBars = panes > 2 ? 0 : 1;
      for (let j = edgeBars; j <= panes - edgeBars; j++) {
        const u = l + w * j / panes;
        fold(frame, f, u - .029, u + .029, [[b, d + .116], [top, d + .116]]);
      }
      if (panes > 2 || code % 4 === 0) {
        fold(frame, f, l, r, [[top - .31, d + .124], [top - .254, d + .124]]);
      }
    }

    function outdoorUnit(f: Face, x: number, y: number, d: number) {
      solid(m.trim, f, [x, y, d + .158], [.718, .507, .343]);
      fold(m.dark, f, x - .297, x + .141, [[y - .178, d + .343], [y + .178, d + .343]]);
      for (let i = -1; i <= 1; i++) {
        const h = y + i * .091;
        fold(m.trim, f, x - .291, x + .138, [[h, d + .355], [h + .027, d + .355]]);
      }
    }

    // The south wall is continuous across the two projecting end wings.
    // Each pair of enclosed loggias faces a planted strip on the lane.
    for (let unit = 0; unit < 4; unit++) {
      const x = (unit - 1.5) * wide / 4;
      for (const side of [-1, 1]) {
        const a = x + side * 4.63, b = x + side * 1.645;
        for (const s of [-1, 1]) {
          const post = a + s * 1.67;
          solid(m.base, south, [post, (floor + waist) / 2, .398], [.175, waist - floor, .862]);
          solid(m.wall, south, [post, (waist + eave) / 2, .398], [.175, eave - waist, .862]);
        }
        for (let i = 0; i < 6; i++) {
          const y = floor + pitch * i, key = 403 + unit * 53 + side * 113 + i * 31;
          const wall = i < 2 ? m.base : m.wall;
          const d = key % 7 === 3 ? .429 : .681;
          fold(wall, south, a - 1.618, a + 1.618, [[y, -.008], [y, .852], [y + .87, .852], [y + .87, d]]);
          const lintel = i === 5 ? eave - .193 : y + pitch;
          fold(wall, south, a - 1.623, a + 1.623, [[y + 2.461, -.015], [y + 2.461, .846], [lintel, .846]]);
          fold(m.trim, south, a - 1.779, a + 1.779, [[y + .79, .861], [y + .877, .913], [y + .877, d]]);
          sash(south, a, y + .901, d, 3.137, 1.52, key % 2 ? 4 : 5, key);
          sash(south, b, y + .937, 0, 1.95, 1.41, 3, key + 7);
          if (key % 5 < 2) outdoorUnit(south, b + side * .48, y + .503, 0);
          if (key % 5 === 0) {
            fold(m.dark, south, b - 1.153, b + 1.153, [[y + 2.376, .672], [y + 2.448, .672], [y + 2.538, 0]]);
          }
          if (i === 0 || key % 9 === 0) {
            for (const h of [.942, 1.576, 2.288]) {
              fold(m.trim, south, a - 1.61, a + 1.61, [[y + h, .958], [y + h + .047, .958]]);
            }
            for (let j = -6; j <= 6; j++) {
              fold(m.trim, south, a + j * .248 - .014, a + j * .248 + .014, [[y + .939, .958], [y + 2.325, .958]]);
            }
          } else if (key % 4 === 0) {
            for (const j of [-1, 1]) {
              const u = a + j * 1.139;
              m.dark.strut(south(u, y + 1.84, .776), south(u, y + 2.013, 1.689), .043);
            }
            for (const j of [0, 1]) {
              const h = y + 1.971 + j * .041;
              m.trim.strut(south(a - 1.425, h, 1.46 + .218 * j), south(a + 1.425, h, 1.46 + .218 * j), .036);
            }
          }
        }
        solid(m.trim, south, [a, eave - .098, .429], [3.622, .194, 1.047]);
      }
    }

    // Half landings sit under the attic vents. A narrow vertical return
    // separates each stair from the flanking kitchens in the estate photo.
    for (let unit = 0; unit < 4; unit++) {
      const x = (unit - 1.5) * narrow / 4;
      for (const sign of [-1, 1]) {
        const u = x + sign * 3.047;
        solid(m.trim, north, [u, (floor + eave) / 2, .114], [.17, eave - floor, .275]);
        m.trim.strut(north(u + sign * .21, floor, .089), north(u + sign * .21, eave, .089), .115, 6);
        for (let i = 0; i < 6; i++) {
          const y = floor + pitch * i, key = 1151 + unit * 43 + sign * 127 + i * 29;
          sash(north, x + sign * 2.157, y + 1.201, 0, .739, 1.189, 1, key);
          sash(north, x + sign * 4.671, y + .894, 0, 2.019, 1.437, 3, key + 2);
          if (key % 6 === 1) outdoorUnit(north, x + sign * 5.13, y + .512, 0);
        }
      }
      for (let i = 1; i < 6; i++) {
        const h = floor + i * pitch + 1.449;
        sash(north, x, h, 0, 2.199, .918, 3, 725 + unit * 59 + i * 23);
        fold(m.wall, north, x - 1.458, x + 1.458, [[h - .55, .018], [h - .55, .156], [h - .055, .156], [h - .055, 0]]);
      }
      solid(m.dark, north, [x, floor + 1.173, .04], [2.055, 2.346, .147]);
      sash(north, x, floor + .192, .122, 1.732, 1.915, 2, 934 + unit * 73);
      for (let j = -4; j <= 4; j++) {
        const u = x + j * .19;
        m.dark.strut(north(u, floor + .07, .298), north(u, floor + 2.205, .298), .047);
      }
      for (const sign of [-1, 1]) solid(m.wall, north, [x + sign * 1.113, floor + 1.189, .151], [.203, 2.378, .382]);
      solid(m.trim, north, [x, floor + 2.416, .759], [2.83, .164, 1.632]);
      solid(m.warm, north, [x, floor + 2.315, 1.28], [1.238, .058, .142]);
      for (let j = 0; j < 3; j++) {
        const top = floor - .134 * j;
        solid(m.trim, north, [x, (top - .57) / 2, .644 + .396 * j], [2.73 + j * .12, top + .57, 1.31]);
      }
    }

    // The narrower north half leaves two shallow returns halfway along
    // the gable. Preserve these steps all the way to the split ridge.
    for (const i of [1, 3, 5, 7]) {
      const f = front(p[i], p[(i + 1) % 8]);
      const w = length(p[i], p[(i + 1) % 8]), end = i === 3 || i === 7 ? 1 : -1;
      const u = end * (w / 2 - .282);
      m.trim.strut(f(u, floor, .107), f(u, eave, .107), .127, 6);
      for (let j = 0; j < 6; j++) {
        const y = floor + j * pitch;
        fold(j === 1 ? m.trim : m.dark, f, -w / 2, w / 2, [[y + 2.56, .021], [y + 2.606, .021]]);
        if (i === 5 || i === 7) {
          sash(f, end * .362, y + 1.063, 0, 1.35, 1.256, 2, i * 107 + j * 79);
          if ((j + i) % 4 === 1) outdoorUnit(f, end * .362, y + .595, 0);
        }
      }
    }

    // The full-width south pitch and shorter north pitch end on the
    // same ridge. The two exposed pieces of ridge are closed in cream.
    const bottom = eave + .076, top = ridge - .082;
    const at = (i: number, y: number): Vec3 => [edge[i][0], y, edge[i][1]];
    const high = [true, true, false, false, true, true, false, false];
    for (const i of [0, 1, 3, 4, 5, 7]) {
      const j = (i + 1) % 8;
      const a = at(i, bottom), b = at(j, bottom);
      if (high[i] && high[j]) m.wall.quad(a, at(i, top), at(j, top), b);
      else if (high[i]) m.wall.triangle(a, at(i, top), b);
      else m.wall.triangle(a, at(j, top), b);
      m.trim.strut(at(i, high[i] ? top : bottom), at(j, high[j] ? top : bottom), .126);
    }
    for (const [a, b, u, v] of [[2, 3, 1, 4], [6, 7, 5, 0]]) {
      function tile(i: number, j: number, t: number, lip = 0): Vec3 {
        const [x, z] = edge[i], [X, Z] = edge[j];
        return [x + (X - x) * t, bottom + (top - bottom) * t + lip, z + (Z - z) * t];
      }
      for (let i = 0; i < 16; i++) {
        const l = i / 16, h = (i + 1) / 16;
        const p = tile(a, u, l, .018), q = tile(b, v, l, .018);
        m.pan.quad(tile(a, u, l), p, q, tile(b, v, l));
        m.pan.quad(p, tile(a, u, h), tile(b, v, h), q);
      }
      const f = front(edge[a], edge[b]), r = length(edge[a], edge[b]) / 2;
      fold(m.dark, f, -r, r, [[eave - .081, .047], [eave - .023, .047]]);
      fold(m.trim, f, -r, r, [[eave - .061, .098], [eave + .05, .092], [eave + .05, 0]]);
    }
    m.pan.strut(at(4, top), at(1, top), .164, 8);

    // White gabled attic vents, one per roof break visible above the lane.
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * narrow / 4, l = x - 1.049, r = x + 1.049;
      const d = -.353, low = bottom + .109, h = bottom + 1.144, t = h + .647;
      const peak = north(x, t, d + .143), tail = north(x, t, -3.76);
      fold(m.trim, north, l, r, [[low, d], [h, d]]);
      m.trim.triangle(north(r, h, d), north(x, t, d), north(l, h, d));
      m.trim.quad(north(l, low, d), north(l, h, d), north(l, h, -2.33), north(l, low, -2.33));
      m.trim.quad(north(r, low, d), north(r, low, -2.33), north(r, h, -2.33), north(r, h, d));
      m.pan.quad(peak, tail, north(l, h, -3.76), north(l, h, d + .143));
      m.pan.quad(north(r, h, d + .143), north(r, h, -3.76), tail, peak);
      m.trim.chain([north(l - .09, h, d + .14), peak, north(r + .09, h, d + .14)], .132);
      fold(m.dark, north, x - .66, x + .66, [[low + .291, d + .012], [h - .104, d + .012]]);
      for (let j = 0; j < 5; j++) {
        const y = low + .311 + .124 * j;
        fold(m.trim, north, x - .69, x + .69, [[y, d + .106], [y + .076, d + .063]]);
      }
    }

    // Irregular tree groups along the narrow green strip, leaving the
    // north entrances free. Facets and branch heights vary between trees.
    function crown(f: Face, x: number, y: number, z: number, size: number, seed: number) {
      function rim(j: number, high: boolean): Vec3 {
        const a = seed + j * Math.PI / 3 + (high ? .31 : 0);
        const w = size * (.8 + Math.sin(a * 3 + seed) * .093);
        return f(x + w * Math.cos(a), y + size * ((high ? .48 : -.314) + .1 * Math.sin(a)), z + w * Math.sin(a));
      }
      const tip = f(x, y + size, z), base = f(x, y - size * .734, z);
      for (let i = 0; i < 6; i++) {
        const a = rim(i, false), b = rim(i + 1, false), c = rim(i, true), d = rim(i + 1, true);
        m.leaf.triangle(base, a, b);
        m.leaf.quad(a, c, d, b);
        m.leaf.triangle(c, tip, d);
      }
    }
    for (const [x, d, h] of [[-22.95, 3.72, 5.81], [-13.31, 3.33, 8.453], [-3.8, 3.88, 5.19], [11.71, 3.13, 7.95], [19.914, 3.73, 5.69]]) {
      const foot = south(x, -.57, d), top = south(x - .15, h, d + .08);
      m.dark.strut(foot, top, .234, 6);
      crown(south, x - .15, h, d, 1.366 + h * .151, x);
      for (const sign of [-1, 1]) {
        const u = x + sign * 1.258, z = d + Math.sin(x + sign) * .726, y = h - 1.134 + .184 * sign;
        m.dark.strut(south(x - .066, h * .417, d), south(u, y, z), .139);
        crown(south, u, y, z, 1.594, x + sign);
      }
      for (let j = -1; j <= 1; j++) crown(south, x + j * 1.36, .19, d + .28 * Math.sin(j + x), 1.14 + j * .061, x + j);
    }
    for (const x of [-12.36, .779, 11.515]) {
      solid(m.trim, north, [x, -.138, 1.441], [4.798, .862, 1.176]);
      solid(m.leaf, north, [x, .41, 1.441], [4.607, .304, .965]);
      for (const sign of [-1, 1]) crown(north, x + sign * 1.301, .692, 1.441, .693 + .117 * sign, x);
    }
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
