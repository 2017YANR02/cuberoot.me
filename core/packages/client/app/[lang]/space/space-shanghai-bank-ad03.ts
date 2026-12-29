import * as THREE from 'three';
import { block, front, length, onFace, panel, type Face, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Second short east-west block south of Dezhou Road, Jiyang No. 1 Village.
// https://www.openstreetmap.org/way/862247331
// Roof breaks, two north-facing dormers and unequal returns on both ends:
// https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214332/439057
// The district section at No. 19 in the same estate gives six 2.8 m levels
// and a 350 mm raised ground floor. No proposed lift is modelled here.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235/903bfaf49dfa461a802645f2ffaf0f6e.pdf
// Estate photographs show the dormer cheeks and the narrow landing lights.
// https://www.fang.com/xiaoqu/sh-1210764776/
// Openings, loggia conversions, services and illumination are estimated.
const way = 862247331;
const base = .35, level = 2.8, edge = base + 6 * level, crest = 19.4;

export const bankAD03: ShanghaiSite = {
  key: 'bankAD03',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jiyang Village stepped west slab', [-2108, 9540], lots, material);
    const ring = outline(way);
    const face = (i: number) => front(ring[i], ring[(i + 1) % ring.length]);
    const span = (i: number) => length(ring[i], ring[(i + 1) % ring.length]);
    const south = face(6), north = face(2), bay = span(6) / 8, stair = span(2) / 2;
    const cream = new Members(g, exteriorFinish(finish('cream render', 0xe7d6a8, .016, .88, .074), 'dash'));
    const clay = new Members(g, exteriorFinish(finish('red pantiles', 0x9e4638, .037, .804, .065), 'tile'));
    const brick = new Members(g, exteriorFinish(finish('oxide red base', 0xae5749, .023, .875, .069), 'dash'));
    const trim = new Members(g, finish('enamel trim', 0xf3eedc, .122, .581, .092));
    const cast = new Members(g, finish('concrete and galvanised work', 0xa4967e, .029, .863, .042));
    const steel = new Members(g, finish('dark sashes and recesses', 0x33414b, .089, .622, .041));
    const gold = new Members(g, finish('warm rooms', 0xf3b473, .048, .517, .78));
    const pearl = new Members(g, finish('cool rooms', 0xcbe1e7, .061, .512, .739));
    const pane = new Members(g, architecturalGlass(finish('sliding glazing', 0x819caa, .159, .105, .008)));
    const box = (m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [x, y, d], m.material);
    const patch = (m: Members, f: Face, l: number, r: number, lo: number, hi: number, z = 0) => {
      if (hi - lo > .001 && r - l > .001) m.quad(f(r, lo, z), f(r, hi, z), f(l, hi, z), f(l, lo, z));
    };
    const tint = (i: number) => {
      // Avoid lighting entire floors or columns as each flat changes use.
      const fraction = Math.abs(Math.sin(i * 81.267) * 7301.73) % 1;
      return fraction < .192 ? gold : fraction < .311 ? pearl : steel;
    };
    // A real opening with an exposed sill, two cheeks and a dark head.
    function opening(f: Face, x: number, w: number, b: number, t: number,
      key: number, room: Members, count = 2, d = 0, frame = trim) {
      const l = x - w / 2, r = x + w / 2;
      // The narrow north casements sit closer to the outer render
      // than the inner windows behind the balcony screens.
      const z = d - (f === north ? .228 : .347);
      patch(room, f, l, r, b, t, z);
      cast.quad(f(l, b, z), f(l, t, z), f(l, t, d), f(l, b, d));
      cast.quad(f(r, b, d), f(r, t, d), f(r, t, z), f(r, b, z));
      steel.quad(f(l, t, z), f(r, t, z), f(r, t, d), f(l, t, d));
      trim.quad(f(l, b - .022, d + .073), f(r, b - .022, d + .073), f(r, b, z), f(l, b, z));
      patch(cast, f, l - .056, r + .056, b - .098, b - .022, d + .073);
      if (key % 5 === 1 || room !== steel) {
        const stop = t - .196 - .114 * (key % 6);
        patch(key % 3 === 0 ? cream : trim, f, l, r, stop, t, z + .078);
        patch(cast, f, l, r, stop, stop + .033, z + .092);
      }
      patch(pane, f, l, r, b, t, d - .109);
      for (let i = 0; i <= count; i++) {
        const u = l + .035 + i * (w - .07) / count;
        patch(frame, f, u - .034, u + .034, b, t, d - .071);
      }
      const head = t - (count > 2 ? .342 : .221);
      if (count > 2 || key % 4 !== 0) patch(frame, f, l, r, head, head + .061, d - .064);
      patch(frame, f, l, r, b, b + .066, d - .065);
    }
    function windowBay(m: Members, f: Face, x: number, w: number, y: number, glassWidth: number, code: number,
      bottom = .888, top = 2.312) {
      const l = x - w / 2, r = x + w / 2, b = y + bottom, t = y + top;
      patch(m, f, l, r, y, b);
      patch(m, f, l, r, t, y + level);
      patch(m, f, l, x - glassWidth / 2, b, t);
      patch(m, f, x + glassWidth / 2, r, b, t);
      opening(f, x, glassWidth, b, t, code, tint(code), glassWidth > 1.64 ? 3 : 2);
    }
    function condenser(f: Face, u: number, y: number, z: number) {
      box(trim, f, u, y, z + .225, .868, .556, .419);
      cast.quad(f(u + .485, y - .277, z + .502), f(u + .485, y - .277, z),
        f(u - .485, y - .277, z), f(u - .485, y - .277, z + .502));
      patch(cast, f, u - .485, u + .485, y - .344, y - .277, z + .502);
      const disk = new THREE.CircleGeometry(.208, 9).translate(u - .105, y, z + .438);
      onFace(g, f, disk, steel.material);
      for (let j = -1; j <= 1; j++) {
        patch(cast, f, u - .303, u + .092, y + j * .094, y + j * .094 + .024, z + .448);
      }
    }
    // South-facing loggias combine original open rails with individually
    // enclosed bays. The inner room remains behind the projecting screen.
    function loggia(m: Members, x: number, y: number, code: number, row: number) {
      const half = bay * .5, run = 1.225, left = x - half, right = x + half;
      const open = code % 7 === 2 || code % 11 === 1;
      const frame = code % 3 === 0 ? steel : trim, top = y + level;
      if (row === 0) box(cast, south, x, (base - .494) / 2, run * .472, bay - .012, base + .494, run * .939);
      box(cast, south, x, y + .049, run * .5, bay - .015, .135, run);
      box(m, south, x, y + .461, run - .085, bay - .012, .754, .166);
      box(trim, south, x, y + .886, run - .059, bay - .022, .093, .193);
      for (const s of [-1, 1]) {
        const u = x + s * (half - .078), a = u - .07, b = u + .07;
        const z = run * .974, lo = y + .087, hi = top - .008;
        patch(m, south, a, b, lo, hi, z);
        m.quad(south(a, lo, z), south(a, hi, z), south(a, hi), south(a, lo));
        m.quad(south(b, lo), south(b, hi), south(b, hi, z), south(b, lo, z));
      }
      const l = left + .143, r = right - .143;
      patch(m, south, left, right, y, y + .149);
      patch(m, south, left, right, top - .303, top);
      patch(m, south, left, l, y + .149, top - .303);
      patch(m, south, r, right, y + .149, top - .303);
      opening(south, x, r - l, y + .149, top - .303, code, tint(code), 3, 0, frame);
      if (open) {
        for (let i = 0; i <= 10; i++) {
          const u = left + .117 + (bay - .234) * i / 10;
          patch(steel, south, u - .027, u + .027, y + .932, y + 1.207, run - .025);
        }
        steel.strut(south(left + .063, y + 1.205, run - .025), south(right - .063, y + 1.205, run - .025), .057);
      } else {
        patch(pane, south, l, r, y + .935, top - .063, run - .095);
        const n = code % 2 ? 4 : 5;
        for (let i = 0; i <= n; i++) {
          const u = l + i * (r - l) / n;
          patch(frame, south, u - .034, u + .034, y + .922, top, run - .054);
        }
        patch(frame, south, l, r, top - .403, top - .315, run - .049);
        patch(frame, south, l, r, top - .094, top - .023, run - .052);
        if (code % 6 === 0) patch(cream, south, l, x + .18, y + .94, top - .104, run - .172);
      }
      if (row === 5) box(trim, south, x, edge + .051, run * .5, bay - .004, .143, run + .137);
      if (row > 0 && code % 4 === 1) {
        const z = run + .677;
        for (const u of [x - 1.175, x + 1.175]) cast.strut(south(u, y + 1.937, run), south(u, y + 1.879, z), .052);
        trim.strut(south(x - 1.35, y + 1.879, z), south(x + 1.35, y + 1.879, z), .046);
      }
    }
    function entrance(x: number, key: number) {
      const f = north, h = base + 2.223;
      patch(brick, f, x - 1.381, x - .986, base, h);
      patch(brick, f, x + .986, x + 1.381, base, h);
      patch(brick, f, x - 1.381, x + 1.381, h, base + level);
      opening(f, x, 1.972, base, h, key, gold, 2, 0, steel);
      patch(steel, f, x - .952, x + .952, base, base + .641, -.056);
      box(cast, f, x - 1.177, h - .186, .098, .268, .365, .124);
      box(gold, f, x - 1.177, h - .186, .176, .213, .293, .081);
      for (let i = 0; i < 3; i++) {
        const y = base - i * .163;
        box(cast, f, x, (y - .535) / 2, .521 + .277 * i, 2.631 + i * .153, y + .535, 1.051 + .139 * i);
      }
      box(cast, f, x, h + .095, .731, 2.954, .172, 1.583);
      box(trim, f, x, h + .152, .769, 3.047, .099, 1.598);
      box(gold, f, x, h - .011, .952, .645, .072, .175);
      for (const s of [-1, 1]) {
        box(steel, f, x + s * .101, base + 1.08, .003, .047, .459, .057);
        steel.strut(f(x + s * 1.21, base + 1.748, .044), f(x + s * 1.21, h, 1.187), .065);
      }
    }

    g.extrude({ points: ring }, -.564, base + .564, cast.material);
    const entrySpan = 2.762;
    for (let row = 0; row < 6; row++) {
      const y = base + row * level, wall = row < 2 ? brick : cream;
      for (let i = 0; i < 8; i++) {
        const x = bay * (i - 3.5), code = 43 * row + i * 11 + 6 + 3 * i * row;
        if (i === 0 || i === 3 || i === 4 || i === 7) {
          loggia(wall, x, y, code, row);
        } else {
          windowBay(wall, south, x, bay, y, 1.982, code);
          if (code % 4 < 2) condenser(south, x + (i % 2 ? .776 : -.763), y + .413, 0);
          if (!row || code % 7 === 0) {
            for (let j = -4; j <= 4; j++) {
              const u = x + .223 * j;
              patch(steel, south, u - .019, u + .019, y + .888, y + 2.311, .082);
            }
            patch(steel, south, x - 1, x + 1, y + 1.714, y + 1.756, .087);
          }
        }
      }
      // The wider north wing is divided at the two dormers.
      for (const s of [-1, 1]) {
        const x = s * stair / 2, code = 157 + s * 34 + row * 23;
        if (!row) entrance(x, code);
        else windowBay(wall, north, x, entrySpan, y, 1.335, code, .296, 2.124);
        const w = (stair - entrySpan) / 6;
        for (const side of [-1, 1]) {
          for (let j = 0; j < 3; j++) {
            const u = x + side * (entrySpan / 2 + (j + .5) * w), key = code + side * (41 + 11 * j);
            windowBay(wall, north, u, w, y, j === 0 ? .793 : 1.263, key, j === 0 ? 1.241 : .981, 2.273);
            if (j === 2 && key % 3 === 0) condenser(north, u - .292, y + .433, 0);
          }
        }
      }
      // Smaller casements on the exposed shoulder and the two gable ends.
      for (const i of [0, 1, 3, 4, 5, 7]) {
        const f = face(i), w = span(i);
        if (i === 0) windowBay(wall, f, 0, w, y, 1.631, row * 7 + 281);
        else if (i === 5 || i === 7) {
          const x = i === 7 ? .876 : -1.16, b = y + .991, t = y + 2.2;
          patch(wall, f, -w / 2, w / 2, y, b);
          patch(wall, f, -w / 2, w / 2, t, y + level);
          patch(wall, f, -w / 2, x - .571, b, t);
          patch(wall, f, x + .571, w / 2, b, t);
          opening(f, x, 1.142, b, t, row + 66, i === 7 && row === 4 ? gold : tint(row * 11 + i));
          if (i === 7 && row % 2) condenser(f, x, y + .457, 0);
        } else patch(wall, f, -w / 2, w / 2, y, y + level);
      }
    }
    for (let i = 0; i < ring.length; i++) {
      const f = face(i), w = span(i);
      box(trim, f, 0, edge - .071, .091, w + .244, .182, .383);
      box(cast, f, 0, edge - .191, .045, w + .096, .066, .174);
      for (let j = 1; j < 6; j++) {
        const y = base + j * level;
        patch(cast, f, -w / 2, w / 2, y - .051, y, .015);
      }
    }
    for (const side of [-1, 1]) {
      const x = side * stair * .5;
      for (const s of [-1, 1]) {
        box(cream, north, x + s * 1.403, (edge + base) / 2 + level, .086,
          .167, 4 * level, .229);
      }
    }
    for (const [f, xs] of [[north, [-stair + .31, -stair * .41, .012, stair * .59, stair - .31]],
      [south, [-3 * bay + .094, 0, 3 * bay - .094]]] as const) {
      for (const x of xs) {
        const run = f === south && x === 0 ? 1.311 : .183;
        cast.strut(f(x, -.423, run), f(x, edge - .158, run), .114, 6);
        for (const y of [1.35, 7.223, 12.72]) {
          patch(steel, f, x - .098, x + .098, y, y + .075, run + .063);
        }
      }
    }

    function dormer(f: Face, x: number) {
      const low = edge + .16, high = low + 1.019, peak = high + .646;
      const z = -.606, w = 1.143;
      const pitch = (crest - edge) / (f === north ? 5.697 : 8.117);
      const cheek = (high - edge) / pitch, ridge = (peak + .048 - edge) / pitch;
      patch(trim, f, x - w, x + w, low, high, z);
      trim.triangle(f(x - w, high, z), f(x + w, high, z), f(x, peak, z));
      patch(steel, f, x - .548, x + .548, low + .115, high - .089, z + .029);
      for (let j = 0; j < 6; j++) {
        const y = low + .16 + j * .128;
        patch(cast, f, x - .506, x + .506, y, y + .047, z + .047);
      }
      for (const s of [-1, 1]) {
        const side = x + s * w;
        const a = f(side, low, z), b = f(side, high, z), c = f(side, high, -cheek - .03);
        if (s > 0) cream.triangle(a, c, b);
        else cream.triangle(a, b, c);
        const r = f(x, peak + .048, z + .192), t = f(x, peak + .048, -ridge - .24);
        const p = f(side + s * .122, high + .014, z + .192), q = f(side + s * .122, high + .014, -cheek - .26);
        if (s > 0) clay.quad(r, p, q, t);
        else clay.quad(p, r, t, q);
        trim.strut(p, r, .106);
      }
    }
    // Tie the ridge to the two inside corners of the actual stepped plan.
    // The west return is almost twice the width of the eastern one.
    const at = (p: Point, y: number): Vec3 => [p[0], y, p[1]];
    const rim = ring.map(p => at(p, edge)), a = at(ring[0], crest), b = at(ring[5], crest);
    clay.quad(rim[2], a, b, rim[3]);
    clay.quad(rim[7], rim[6], b, a);
    clay.triangle(rim[2], rim[1], a);
    clay.triangle(rim[3], b, rim[4]);
    cream.triangle(rim[1], rim[0], a);
    cream.triangle(rim[7], a, rim[0]);
    cream.triangle(rim[5], rim[4], b);
    cream.triangle(rim[6], rim[5], b);
    clay.strut(a, b, .224, 8);
    for (const [u, v] of [[a, rim[2]], [b, rim[3]]]) clay.strut(u, v, .147, 6);
    for (const [u, v] of [[a, rim[1]], [a, rim[7]], [b, rim[4]], [b, rim[6]]]) trim.strut(u, v, .156);
    for (const s of [-1, 1]) {
      dormer(north, s * stair / 2);
      dormer(south, s * bay * 2);
    }
    // Short vent stacks sit just back from the ridge. Leave the dormers
    // and the service stacks separated when seen from the elevated road.
    for (const u of [-10.87, -3.712, 3.708, 10.81]) {
      box(cast, south, u, crest - .124, -7.11, .563, .984, .62);
      box(steel, south, u, crest + .424, -7.11, .508, .151, .552);
      box(trim, south, u, crest + .546, -7.11, .742, .128, .778);
    }
    for (const m of [cream, clay, brick, trim, cast, steel, gold, pearl, pane]) m.flush();
    return group();
  },
};
