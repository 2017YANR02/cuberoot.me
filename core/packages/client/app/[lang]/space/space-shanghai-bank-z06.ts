import { between, length } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { ground, sportsVenue, type Surface, type V } from './space-shanghai-oriental-sports-kit';

// NW apartment row at 333 Jiyang Road, inside OSM parcel 1430761618,
// south of the two riverside sheds and across the lane from 862247980.
// https://www.openstreetmap.org/way/862247981
// https://www.fang.com/xiaoqu/sh-1210766302/ (2012 courtyard photographs)
// South loggias 1333271104616, rear twin wells 1333271109513, west return
// 1333271187949. Heights follow the visible six storeys, not the 12 m default.
const way = 862247981;
const eaves = 17.95, ridge = 21.2, pitch = eaves / 6;
const signs = [-1, 1] as const;

export const bankZ06: ShanghaiSite = {
  key: 'bankZ06',
  ways: [way],
  build(lots, material, font) {
    const [se, sw, nw, ne] = lots.get('way/' + way)!.points;
    const angle = -Math.atan2(se[1] - sw[1], se[0] - sw[0]);
    const half = length(sw, se) / 2, depth = length(nw, sw) / 2;
    const k = sportsVenue('Vanke Golden Mansion north-west pair', between(sw, ne, .5), angle, lots, material, font);
    const { surface, quad, tri, stick } = k;
    const brick = exteriorFinish(surface('Red brown face brick', 0x8b4c3a, .04, .83, .047), 'brick');
    const stone = exteriorFinish(surface('Buff surrounds', 0xd8c7ab, .06, .68, .068), 'ashlar');
    const base = exteriorFinish(surface('Honed entrance stone', 0xd2cfc2, .045, .71, .061), 'cladding');
    const tile = exteriorFinish(surface('Clay roof', 0x76554b, .06, .78, .031), 'tile');
    const iron = surface('Dark bronze rails', 0x35444a, .43, .45, .014);
    const glass = curtain(surface('Recessed apartment windows', 0x546979, .27, .31, .009), 'apartment');
    const clear = architecturalGlass(surface('Loggia enclosure', 0xa4bbc0, .25, .19, .009));
    const light = surface('Wall lanterns and room light', 0xffd498, .03, .42, .94);
    const hedge = surface('Garden hedges', 0x485535, .03, .92, .033);
    const front = depth - 1.92, back = -depth + 1.36;
    const outer = depth - .38, end = half - 3.12;
    const step = half - 7.59;
    const rear = (x: number) => Math.abs(x) < step ? back - .58 : back;
    const point = (x: number, y: number, z: number): V => [x, y + ground, z];
    function box(m: Surface, x: number, y: number, z: number, w: number, h: number, d: number) {
      k.box(m, point(x, y, z), w, h, d);
    }
    // Flat bars are used within frames. Sills, rails and piers have depth.
    function panel(m: Surface, x: number, y: number, z: number, w: number, h: number, panes = 0) {
      const dx = z < 0 ? -w / 2 : w / 2;
      const a = x - dx, b = x + dx, lo = y - h / 2, hi = y + h / 2;
      const u = Math.floor(x * 5 + 128), v = Math.floor(y / pitch) + (z < 0 ? 20 : 0);
      quad(m, point(a, lo, z), point(b, lo, z), point(b, hi, z), point(a, hi, z),
        panes ? [[u,v], [u + panes,v], [u + panes,v + 1], [u,v + 1]] : undefined);
    }
    function bar(m: Surface, x: number, y: number, z: number, w: number, h: number, d: number) {
      stick(m, point(x - w / 2, y, z), point(x + w / 2, y, z), d, h, false);
    }
    function guard(x: number, y: number, z: number, w: number) {
      const n = Math.ceil(w / .225);
      bar(iron, x, y + 1.025, z, w, .066, .085);
      panel(iron, x, y + .24, z, w, .054);
      for (let i = 0; i < n; i++) {
        panel(iron, x + w * ((i + .5) / n - .5), y + .58, z + Math.sign(z) * .015, .031, .85);
      }
    }
    function windowBay(x: number, y: number, z: number, w: number, h: number, seed: number) {
      const dir = Math.sign(z), centre = y + .63 + h / 2;
      panel(iron, x, centre, z + .018 * dir, w + .14, h + .16);
      panel(glass, x, centre, z + .041 * dir, w, h, 2);
      if (seed % 9 === 1) panel(light, x - w / 4, centre + .18, z + .056 * dir, w * .44, h - .42);
      if (seed % 5 === 0) panel(stone, x + w * .31, centre + .01, z + .061 * dir, w * .33, h - .04);
      panel(iron, x, centre, z + .079 * dir, .069, h);
      panel(iron, x, centre + .31 * h, z + .078 * dir, w, .057);
      bar(stone, x, y + .497, z + .101 * dir, w + .32, .145, .222);
      for (const s of signs) {
        const edge = x + s * (w + .13) / 2;
        quad(iron, point(edge, centre - h / 2, z), point(edge, centre + h / 2, z),
          point(edge, centre + h / 2, z + dir * .132), point(edge, centre - h / 2, z + dir * .132));
      }
    }

    // The building follows the north-west edge of the estate. The west
    // garden and the covered returns are exposed to the Jiyang viaduct.
    const toe = -1.12 - k.g.group.position.y - ground;
    box(base, 0, toe / 2, .67, half * 2 + 1.48, -toe, depth * 2 + 2.7);
    for (const [bottom, top, finish] of [
      [0, pitch, base], [pitch, 5 * pitch, brick], [5 * pitch, eaves, stone],
    ] as const) {
      const y = (bottom + top) / 2, h = top - bottom;
      box(finish, 0, y, (back + 3.63) / 2, 2 * half, h, 3.63 - back);
      box(finish, 0, y, (3.6 + front) / 2, 2 * end, h, front - 3.6);
      box(finish, 0, y, back - .267, 2 * step, h, .626);
    }
    for (const y of [pitch, pitch * 5, eaves - .21]) {
      const finish = y === pitch ? base : stone;
      box(finish, 0, y, back + .04, half * 2 + .33, .28, .45);
      box(finish, 0, y, back - .392, 2 * step + .34, .267, .773);
      box(finish, 0, y, front + .05, end * 2 + .29, .33, .44);
      for (const s of signs) box(finish, s * (half - .06), y, (3.64 + back) / 2, .398, .27, 3.91 - back);
    }
    // The high stone belt turns the blank gable and stops at the step in
    // the north elevation. A finer drip runs just under it.
    for (const s of signs) {
      for (const [y, h, d] of [[4 * pitch, .552, .12], [4 * pitch - .33, .065, .179], [5 * pitch - .198, .09, .21]]) {
        box(stone, s * (half - .029), y, (3.662 + back) / 2, 2 * d, h, 3.919 - back);
        box(stone, s * (half + step) / 2, y, back + .02, half - step + .24, h, 2 * d);
      }
      box(iron, s * (step + .143), eaves / 2, back - .24, .083, eaves, .085);
      for (let j = 0; j < 6; j++) {
        box(iron, s * (step + .143), .89 + j * pitch, back - .185, .107, .069, .271);
      }
    }

    // Two independent entrance towers project beyond the living rooms.
    // The lanterns flank a dark glazed door below a thin copper canopy.
    function entrance(c: number) {
      for (const s of signs) {
        box(base, c + s * 1.69, 2.95, depth - .83, .77, 5.9, 2.21);
        box(stone, c + s * 1.28, 1.28, depth - .28, .20, 2.56, .45);
        box(iron, c + s * 1.69, 1.69, depth + .315, .27, .93, .14);
        panel(light, c + s * 1.69, 1.69, depth + .39, .18, .73);
        box(iron, c + s * .112, 1.2, depth - 1.013, .034, .69, .154);
        for (const y of [.371, .635, 2.492, 3.134, 5.462]) {
          box(stone, c + s * 1.69, y, depth - .685, .824, .055, 2.011);
        }
      }
      box(iron, c, 1.4, depth - 1.46, 2.73, 2.8, .23);
      panel(clear, c, 1.37, depth - 1.11, 2.25, 2.44);
      panel(light, c, 2.38, depth - 1.32, 2.19, .158);
      box(iron, c, 1.34, depth - 1.078, .075, 2.68, .093);
      box(tile, c, 2.77, depth + .09, 3.58, .126, 2.77);
      box(iron, c, 2.68, depth + .1, 3.39, .068, 2.62);
      box(base, c, 4.49, depth - .94, 2.85, 3.24, 1.95);
      windowBay(c, pitch, depth + .04, 2.05, 1.55, 3);
      box(iron, c, 5.562, depth + .09, .58, .247, .128);
      box(base, c, 5.99, depth - .786, 4.37, .284, 2.47);
      box(stone, c, 6.16, depth - .801, 4.51, .092, 2.62);
      for (let i = 0; i < 3; i++) {
        box(base, c, .042 + .061 * i, depth + .548 - i * .144, 3.26 - .11 * i, .084, 2.3 - .34 * i);
      }
    }
    for (const unit of signs) {
      const c = unit * half / 2;
      entrance(c);
      for (const s of signs) {
        const x = c + s * 4.74, bedroom = c + s * 10.33;
        box(stone, c + s * 1.61, 12.015, front + .69, .92, 11.91, 1.71);
        box(stone, c + s * 7.88, 10.47, front + .665, .893, 14.95, 1.792);
        box(base, c + s * 7.88, 2.93, front + .678, .934, 5.86, 1.83);
        for (let i = 0; i < 6; i++) {
          const y = i * pitch, seed = 17 * i + (unit + 1) * 13 + (s + 1) * 11 + i * s * unit;
          const edge = i < 2 ? base : stone;
          box(edge, x, y + .071, front + .726, 5.56, .226, 1.702);
          bar(edge, x, y + .238, outer + .03, 5.67, .109, .159);
          panel(iron, x, y + 1.51, front + .021, 5.43, 2.83);
          panel(glass, x, y + 1.548, front + .056, 5.29, 2.52, 5);
          if (seed % 7 < 2) {
            panel(light, x + .26 * s, y + 1.68, front + .072, 2.12, 1.64);
            panel(stone, x - 1.03 * s, y + 1.58, front + .115, .66, 2.33);
          }
          // Some households have enclosed the original open balcony.
          const closed = i > 1 && seed % 5 !== 0;
          const z = closed ? outer - .222 : front + .12;
          if (closed) panel(clear, x, y + 1.61, z, 5.42, 2.7);
          for (let j = -2; j <= 2; j++) panel(iron, x + .903 * j, y + 1.591, z + .024, .055, 2.695);
          panel(iron, x, y + 2.45, z + .033, 5.39, .062);
          guard(x, y + .109, outer + .011, 5.42);
          if (s * unit < 0) {
            windowBay(bedroom, y, front, 1.79, 1.78, seed + 1);
            if (i > 0 && i < 5) {
              panel(stone, bedroom, y + .023, front + .023, 1.862, .683);
              bar(stone, bedroom, y - .363, front + .062, 1.937, .095, .146);
            }
            const air = c + s * 8.78;
            panel(iron, air, y + 1.54, front + .038, .71, 2.57);
            for (let j = 0; j < 10; j++) panel(tile, air, y + .37 + .256 * j, front + .068, .695, .092);
          }
          // Six smaller kitchen and bedroom windows on the north face.
          for (let j = 0; j < 3; j++) {
            const xw = c + s * [3.02, 6.85, 10.36][j];
            const face = rear(xw);
            windowBay(xw, y, face, j === 1 ? 1.95 : 1.675, i === 5 ? 1.42 : 1.67, seed + j * 3 + 6);
            if (i > 0 && i < 5 && j !== 1) panel(stone, xw, y + .047, face - .015, 1.73, .761);
          }
          if (i === 5) continue;
          const service = c + s * .98;
          panel(glass, service, y + 1.48, rear(service) - .035, 1.26, 2.39, 1);
          box(stone, service, y + .107, back - .55, 1.56, .28, 1.21);
          panel(iron, service, y + 2.193, back - .647, 1.262, .057);
          guard(service, y + .17, back - 1.144, 1.45);
        }
        box(brick, c + 1.842 * s, pitch * 3, back - .589, .334, pitch * 4, 1.285);
        box(base, c + 1.842 * s, pitch / 2, back - .59, .345, pitch, 1.299);
      }
      box(brick, c, pitch * 3, back - .603, .41, 4 * pitch, 1.32);
      box(base, c, pitch / 2, back - .613, .43, pitch, 1.36);
      box(stone, c, pitch * 5 + 1.48, back - .49, 4.136, 3.07, 1.58);
      windowBay(c, 5 * pitch, back - 1.281, 1.72, 1.56, 0);
      for (let i = 2; i < 6; i++) {
        const y = i * pitch;
        windowBay(c, y, front, .976, 1.45, i + 3 * unit);
        box(stone, c, y + .059, front + .66, 2.48, .185, 1.47);
        guard(c, y + .104, outer - .15, 2.29);
      }
      for (const i of [2,5,6]) {
        box(i === 2 ? base : stone, c, pitch * i - .102, front + .80, 16.95, .234, 1.863);
      }
    }

    // Covered short-end terraces end one floor below the top apartments.
    for (const s of signs) {
      const x = s * (half - 1.57);
      box(base, x, pitch / 2, front - .31, 3.16, pitch, 3.52);
      for (const z of [3.895, 6.868]) box(stone, s * (half - .223), 7.47, z, .506, 9.26, .485);
      for (let i = 1; i < 5; i++) {
        const y = pitch * i;
        box(stone, x, y + .078, 5.376, 3.22, .26, 3.605);
        panel(glass, x, y + 1.478, 3.668, 2.56, 2.55, 2);
        guard(x, y + .156, 6.994, 2.64);
        stick(iron, point(s * (half - .115), y + 1.16, 4.115), point(s * (half - .115), y + 1.16, 6.61), .075, .066);
        for (let j = 0; j < 11; j++) {
          const z = 4.183 + j * .236, a = s * (half - .114);
          quad(iron, point(a, y + .2, z), point(a, y + 1.16, z), point(a, y + 1.16, z + s * .032), point(a, y + .2, z + s * .032));
        }
      }
      bar(stone, x, pitch * 4 + .283, 7.049, 3.27, .36, .284);
      box(stone, s * (half - .05), pitch * 4 + .281, 5.425, .25, .366, 3.58);
      box(stone, s * (half - .114), pitch * 4 + .667, 5.45, .31, .46, 3.641);
      box(stone, s * (half - .114), pitch * 4 + .907, 5.45, .423, .082, 3.715);
      box(stone, x, pitch * 4 + .667, 7.103, 3.255, .462, .31);
      box(stone, x, pitch * 4 + .907, 7.111, 3.32, .083, .39);
      box(iron, s * (half + .047), 6.089, 3.682, .091, 12.166, .094);
      for (const i of [1, 2, 3]) {
        box(stone, x, pitch * i - .103, 7.047, 3.269, .152, .315);
        box(stone, s * (half - .117), pitch * i - .103, 5.472, .337, .151, 3.509);
        panel(iron, x, pitch * i + 1.461, 3.722, .075, 2.561);
        panel(iron, x, pitch * i + 2.127, 3.727, 2.56, .053);
      }
    }

    // Hipped clay roof with two short lanterns astride the ridge.
    const a = half + .39, b = depth + .23, r = a - 6.04;
    const l = point(-r, ridge, 0), h = point(r, ridge, 0);
    for (const s of signs) {
      const u = point(-a, eaves, b * s), v = point(a, eaves, b * s);
      if (s < 0) quad(tile, v, u, l, h);
      else quad(tile, u, v, h, l);
      tri(tile, point(s * a, eaves, s * b), point(s * a, eaves, -s * b), s < 0 ? l : h);
      stick(tile, u, l, .221, .153);
      stick(tile, v, h, .221, .153);
      box(stone, 0, eaves - .047, b * s, a * 2, .205, .307);
      box(iron, 0, eaves + .081, b * s, a * 2, .071, .204);
      box(stone, a * s, eaves - .043, 0, .279, .209, b * 2);
      box(iron, a * s, eaves + .064, 0, .173, .073, b * 2);
      box(stone, 0, eaves - .278, s * (b - .372), 2 * half + .26, .133, .464);
      box(stone, (half + .096) * s, eaves - .281, 0, .312, .111, b * 2 - .27);
      const c = s * half / 2;
      box(stone, c, 20.16, -.82, 3.47, 2.67, 4.689);
      box(iron, c, 21.499, -.82, 3.72, .178, 4.83);
      box(base, c, 21.68, -.82, 3.81, .183, 4.949);
      for (const j of signs) {
        box(glass, c + .771 * j, 21.811, -.82, 1.307, .104, 4.119);
        for (let n = 0; n < 5; n++) box(iron, c + .771 * j, 21.889, n * .719 - 2.255, 1.354, .064, .071);
      }
      for (let j = 0; j < 5; j++) panel(iron, c, 20.5 + .166 * j, -3.181, 2.96, .083);
      // Low pitched dormers on the canal side. The short gable returns
      // continue into the north pitch so no daylight shows at their base.
      const d = 6.464 * s;
      box(stone, d, 19.077, -4.349, 1.746, 1.312, 3.918);
      const peak = point(d, 20.333, -6.315);
      tri(stone, point(d + .879, 19.714, -6.315), point(d - .879, 19.714, -6.315), peak);
      panel(iron, d, 19.318, -6.326, 1.198, .634);
      for (let j = 0; j < 4; j++) panel(stone, d, 19.074 + j * .162, -6.341, 1.146, .055);
      for (const side of signs) {
        const gable = point(d + side * 1.07, 19.677, -6.531);
        const cap = point(d, 20.398, -6.531);
        const valley = point(d + side * 1.07, 19.677, -1.836);
        const top = point(d, 20.398, -1.836);
        if (side < 0) quad(tile, cap, gable, valley, top);
        else quad(tile, gable, cap, top, valley);
        stick(stone, gable, cap, .132, .128);
      }
      // Flues are paired on the ridge and tied to individual roof boots.
      for (const x of [c + s * 4.3, c - s * 3.25]) {
        box(iron, x, 20.585, 1.452, .573, .313, .672);
        for (const side of signs) {
          box(iron, x + side * .136, 20.96, 1.452, .138, .601, .149);
          box(stone, x + side * .136, 21.253, 1.452, .203, .058, .227);
        }
      }
    }
    stick(tile, l, h, .293, .213);
    box(stone, 0, eaves - .152, 0, a * 2, .205, b * 2);
    for (const u of signs) for (const s of signs) {
      const c = u * half / 2, x = c + s * 6.886;
      box(base, x, .238, depth + 1.047, 9.37, .47, .794);
      box(hedge, x, .695, depth + 1.017, 9.46, .811, .875);
      box(base, c + s * 2.035, .585, depth + 1.229, .557, 1.163, .508);
      box(stone, c + s * 2.035, 1.198, depth + 1.229, .708, .138, .627);
      box(stone, c + s * 2.035, 1.316, depth + 1.229, .498, .125, .452);
      box(hedge, c + s * 2.035, 1.459, depth + 1.229, .605, .208, .568);
      bar(iron, x, 1.174, depth + 1.498, 9.414, .059, .067);
      for (let i = 0; i < 33; i++) {
        const px = x + (i - 16) * .283;
        panel(iron, px, .797, depth + 1.522, .032, .846);
      }
    }
    return k.complete();
  },
};
