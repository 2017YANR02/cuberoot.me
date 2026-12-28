import { CylinderGeometry, SphereGeometry } from 'three';
import { block, front, length, offsetPoint, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Northwest slab at Wuzhou Road and East Yuhang Road. The 93 m height,
// 31 levels and three projecting north cores come from the surveyed plan:
// https://www.openstreetmap.org/way/612173025
// East Hanyang Road Lane 309, seven slabs and south-facing living rooms:
// https://m.fang.com/xiaoqu/strategy/sh/1210021031.html
// See the paired bows, white balconies, narrow upper lights and silver
// caps in the Lane 309 photos on https://sh.jiwu.com/loupan/155746.html
// and https://www.fang.com/xiaoqu/sh-1210021031/
// Relief and fixtures are estimates. The estate-wide address does not
// identify a particular stair number.
export const bankA10: ShanghaiSite = {
  key: 'bankA10',
  ways: [612173025],
  build(lots, material) {
    const { g, outline, finish, group } = block('Mingjiang Qixingcheng west tower', [-915, -37], lots, material);
    const plan = outline(612173025);
    const loop = [plan[plan.length - 1], ...plan, plan[0]];
    const offset = (d: number) => plan.map((_, i) => offsetPoint(loop, i + 1, d));
    const granite = exteriorFinish(finish('granite base', 0x88786b, .075, .56, .102), 'ashlar');
    const plaster = finish('ivory render', 0xe1d7c5, .024, .77, .073);
    const sand = finish('sandstone piers', 0xbca487, .051, .68, .091);
    const light = finish('pale sill courses', 0xf2ecdd, .047, .53, .115);
    const bronze = finish('bronze joinery', 0x413d39, .45, .35, .059);
    const silver = finish('silver domes and rail caps', 0xb8c0bf, .49, .346, .142);
    const windows = curtain(finish('apartment casements', 0x476070, .285, .265, .026), 'apartment');
    const teal = curtain(finish('upper teal glazing', 0x348090, .31, .235, .071), 'laminate');
    const lamp = finish('porch lighting', 0xffd597, .15, .28, 2.81);
    type Finish = typeof plaster;
    const batches = new Map<Finish, Members>();
    function batch(mat: Finish) {
      let b = batches.get(mat);
      if (!b) { b = new Members(g, mat); batches.set(mat, b); }
      return b;
    }
    const first = 4.1, rise = 2.82, count = 30, roof = first + count * rise;
    // The source ring runs clockwise. Each face therefore starts at the
    // current vertex when read from the pavement, with +z facing outside.
    const sides = plan.map((a, i) => {
      const b = plan[(i + 1) % plan.length];
      return { f: front(b, a), width: length(a, b) };
    });
    function face(f: Face, mat: Finish, l: number, r: number, low: number, high: number,
      z = 0, u = 0, du = 1, v = 0, dv = 1) {
      batch(mat).quad(f(r, low, z), f(r, high, z), f(l, high, z), f(l, low, z),
        u + du, v, u, v + dv);
    }
    function shelf(f: Face, mat: Finish, l: number, r: number, y: number, inner: number, outer: number) {
      batch(mat).quad(f(l, y, outer), f(r, y, outer), f(r, y, inner), f(l, y, inner));
    }
    function cheek(f: Face, mat: Finish, x: number, lo: number, hi: number, near: number, far: number) {
      batch(mat).quad(f(x, lo, near), f(x, hi, near), f(x, hi, far), f(x, lo, far));
    }
    function box(f: Face, mat: Finish, x: number, y: number, z: number, w: number, h: number, d: number) {
      panel(g, f, [w, h, d], [x, y, z], mat);
    }

    // The granite footing continues below the terrain at world Y -1.002.
    // Use the full stepped outline for both courses instead of spanning the
    // courts with a rectangular podium.
    g.extrude({ points: offset(.124) }, -.461, .659, granite);
    g.extrude({ points: offset(.282) }, first - .213, .293, light);
    g.extrude({ points: offset(.197) }, roof - .176, .26, sand);
    g.extrude({ points: offset(.354) }, roof + .073, .173, light);
    g.extrude({ points: offset(.024), holes: [offset(-.307)] }, roof + .224, .795, plaster);
    g.extrude({ points: offset(.12), holes: [offset(-.368)] }, roof + .991, .132, light);

    // Deep north portals sit in the ends of the three lift projections.
    // Only the low apron protrudes into the setback along East Yuhang Road.
    const cores = [13, 9, 5];
    function portal(f: Face, w: number, address: number) {
      const a = 1.622;
      for (const s of [-1, 1]) {
        face(f, granite, s < 0 ? -w / 2 : a, s < 0 ? -a : w / 2, .155, first);
        cheek(f, granite, a * s, .16, 3.36, s < 0 ? -.94 : 0, s < 0 ? 0 : -.94);
        box(f, sand, s * 1.805, 1.87, .142, .37, 3.43, .398);
        box(f, bronze, s * 1.815, 2.109, .381, .174, .815, .137);
        box(f, lamp, s * 1.815, 2.126, .445, .132, .624, .049);
        box(f, bronze, s * .841, 1.506, -.871, .071, 2.68, .173);
        box(f, bronze, s * .121, 1.364, -.721, .043, .568, .054);
        for (const y of [1.117, 1.611]) box(f, bronze, s * .121, y, -.826, .038, .039, .235);
      }
      face(f, granite, -a, a, 3.326, first);
      face(f, teal, -a, a, .152, 3.36, -.935, address, 4);
      box(f, bronze, 0, 1.505, -.893, .071, 2.705, .161);
      box(f, bronze, 0, 2.835, -.864, 3.307, .134, .178);
      box(f, bronze, 0, 3.397, .656, 4.346, .173, 3.335);
      box(f, light, 0, 3.521, .672, 4.515, .142, 3.424);
      for (const z of [.375, 1.897]) box(f, lamp, 0, 3.308, z, 3.728, .041, .106);
      box(f, granite, 0, -.104, 1.027, 4.147, .588, 2.216);
      box(f, sand, 0, -.178, 2.298, 4.287, .547, .432);
    }
    function groundBays(f: Face, l: number, r: number, n: number, address: number) {
      const step = (r - l) / n;
      face(f, granite, l, r, .166, .918);
      face(f, granite, l, r, 3.332, first);
      for (let j = 0; j < n; j++) {
        const x = l + step * (j + .5);
        const a = x - step * .342, b = x + step * .342;
        face(f, granite, x - step / 2, a, .918, 3.332);
        face(f, granite, b, x + step / 2, .918, 3.332);
        face(f, windows, a, b, .918, 3.332, -.265, address + j * 4, 4);
        cheek(f, granite, a, .918, 3.332, -.265, 0);
        cheek(f, granite, b, .918, 3.332, 0, -.265);
        shelf(f, granite, a, b, 3.332, 0, -.265);
        box(f, light, x, .894, -.061, b - a + .211, .132, .486);
        box(f, bronze, x, 2.12, -.222, .08, 2.448, .143);
      }
    }

    // At garden level the rounded first-floor bays shelter the recessed
    // doors. The granite strips on either side follow the bedroom axes.
    const radius = 4.608;
    function gardenDoor(f: Face, x: number, pitch: number, i: number) {
      const a = x - radius, b = x + radius, z = -.963;
      groundBays(f, x - pitch / 2, a, 2, 75 + i * 24);
      groundBays(f, b, x + pitch / 2, 2, 85 + i * 24);
      cheek(f, granite, a, .16, first, z, 0);
      cheek(f, granite, b, .16, first, 0, z);
      face(f, sand, a, x - 1.284, .164, first, z);
      face(f, sand, x + 1.284, b, .164, first, z);
      face(f, sand, x - 1.284, x + 1.284, 3.12, first, z);
      face(f, teal, x - 1.284, x + 1.284, .175, 3.12, z, i * 10, 4);
      for (const s of [-1, 1]) {
        box(f, sand, x + s * 3.895, 2.05, .222, .55, 3.79, .665);
        box(f, bronze, x + s * 1.281, 1.677, z + .047, .108, 3.049, .164);
        box(f, bronze, x + s * .104, 1.354, z + .101, .058, .65, .211);
      }
      box(f, bronze, x, 2.809, z + .056, 2.629, .087, .164);
      box(f, bronze, x, 1.483, z + .036, .082, 2.66, .142);
      box(f, lamp, x, 3.88, -.169, 2.863, .069, .114);
      box(f, granite, x, -.127, .718, 9.294, .611, 1.503);
    }
    // The south elevation reads as three pairs of bowed balconies.
    // A full-height spine and the two cheeks carry the arcs. Separate
    // lower and upper surfaces keep the soffits visible from the garden.
    const high = first + 21 * rise, podium = first + 2 * rise;
    function bow(f: Face, x: number, r: number, address: number) {
      const start = x - r, end = x + r;
      face(f, windows, start, end, first, roof, -.552, address, 10, 0, count);
      cheek(f, plaster, start, first, roof, -.552, .712);
      cheek(f, plaster, end, first, roof, .712, -.552);
      box(f, light, x, (first + roof) / 2, .437, .179, roof - first, 2.012);
      for (const side of [-1, 1])
        box(f, plaster, x + side * r, (first + roof) / 2, .329, .185, roof - first, .826);
      const arc = (t: number) => .69 + .652 * (1 - t * t);
      for (let j = 0; j < 4; j++) {
        const t = j / 2 - 1, a = x + r * t, b = a + r / 2;
        const za = arc(t), zb = arc(t + .5);
        function band(mat: Finish, y: number, h: number) {
          batch(mat).quad(f(a, y, za), f(b, y, zb), f(b, y + h, zb), f(a, y + h, za));
        }
        function slab(y: number) {
          const lo = y - .127, hi = y + .13;
          batch(light).quad(f(a, hi, za), f(b, hi, zb), f(b, hi, -.557), f(a, hi, -.557));
          batch(plaster).quad(f(a, lo, -.557), f(b, lo, -.557), f(b, lo, zb), f(a, lo, za));
          band(light, lo, hi - lo);
        }
        for (let k = 0; k < count; k++) {
          const y = first + k * rise;
          slab(y);
          if (k < 2 || k === count - 1) {
            band(k < 2 ? sand : light, y + .13, .872);
            batch(windows).quad(f(b, y + 1.002, zb), f(b, y + rise - .127, zb),
              f(a, y + rise - .127, za), f(a, y + 1.002, za), address + j * 2 + 2, k, address + j * 2, k + 1);
          } else {
            band(bronze, y + .13, .854);
            band(silver, y + .984, .074);
          }
        }
        slab(roof);
      }
      // Silver lenticular crown set behind the front roof parapet.
      const centre = f(x, 0, -3.61);
      const at = (y: number): [number, number, number] => [centre[0], y, centre[2]];
      g.add(new CylinderGeometry(3.203, 3.232, 1.53, 16), plaster, at(roof + .972));
      g.add(new CylinderGeometry(3.369, 3.369, .218, 16), light, at(roof + 1.711));
      const dome = new SphereGeometry(1, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2);
      g.add(dome.scale(3.219, 1.785, 3.219), silver, at(roof + 1.804));
      g.add(new CylinderGeometry(.532, .61, .616, 12), bronze, at(92.523));
      g.add(new CylinderGeometry(.637, .637, .195, 12), silver, at(92.9025));
    }

    // Punched corner casements have glazed cheeks and a deep white sill.
    // The top nine storeys switch to narrow blue-green vertical lights.
    function bay(f: Face, x: number, width: number, address: number, tall: boolean) {
      const half = width * .328, a = x - half, b = x + half;
      const up = tall ? high : roof;
      const tint = (l: number, r: number) => {
        face(f, granite, l, r, first, podium);
        face(f, plaster, l, r, podium, roof);
      };
      tint(x - width / 2, a);
      tint(b, x + width / 2);
      const floors = tall ? 21 : count;
      face(f, windows, a, b, first, up, .451, address, 3, 0, floors);
      for (const s of [-1, 1]) {
        const edge = x + s * half;
        const z = s > 0 ? 0 : .451;
        batch(windows).quad(f(edge, first, z), f(edge, up, z),
          f(edge, up, .451 - z), f(edge, first, .451 - z),
          address + 1, 0, address + 2, floors);
        box(f, bronze, edge, (first + up) / 2, .449, .066, up - first, .097);
      }
      if (tall) {
        face(f, teal, a, b, high, roof, -.079, address, 2, 21, 9);
        box(f, bronze, x, (high + roof) / 2, -.05, .074, roof - high, .106);
        cheek(f, plaster, a, high, roof, -.079, 0);
        cheek(f, plaster, b, high, roof, 0, -.079);
      }
      for (let k = 0; k < count; k++) {
        const y = first + k * rise;
        if (k >= floors) {
          face(f, bronze, a, b, y, y + .178, -.041);
        } else {
          face(f, k < 2 ? sand : plaster, a, b, y, y + .625, .474);
          face(f, light, a - .078, b + .078, y + .625, y + .794, .567);
          shelf(f, light, a - .078, b + .078, y + .794, -.014, .567);
          shelf(f, sand, a - .078, b + .078, y + .625, .567, .421);
          cheek(f, light, a - .078, y + .625, y + .794, .567, -.014);
          cheek(f, light, b + .078, y + .625, y + .794, -.014, .567);
        }
      }
      shelf(f, light, a, b, up, -.013, .477);
    }

    function garden(f: Face, w: number) {
      const pitch = w / 3, width = (pitch / 2 - radius) / 2;
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * pitch;
        gardenDoor(f, x, pitch, i);
        bow(f, x, radius, 51 * i + 15);
        for (const s of [-1, 1]) {
          const u = x + s * (radius + width / 2);
          bay(f, u, width, 51 * i + 18 * s + 81, true);
          bay(f, u + s * width, width, 51 * i + 18 * s + 86, i + s < 0 || i + s > 2);
        }
      }
    }

    // On both end walls, a broad window and two narrow slits are grouped
    // near the north edge. Keep the broad blank wall facing the garden.
    function rear(f: Face, i: number, w: number) {
      const flank = i === 0 || i === 2;
      const n = [3, 0, 3, 1, 0, 1, 0, 3, 0, 2, 0, 3, 0, 2, 0, 2][i];
      const pier = (l: number, r: number) => {
        face(f, granite, l, r, first, podium);
        face(f, plaster, l, r, podium, first + 6 * rise);
        face(f, sand, l, r, first + 6 * rise, first + 15 * rise);
        face(f, plaster, l, r, first + 15 * rise, roof);
      };
      let last = -w / 2;
      for (let j = 0; j < n; j++) {
        const axis = i === 2 ? 2 - j : j;
        const x = flank ? (i === 0 ? 1 : -1) * w * ([-.324, -.167, -.036][axis]) : w * ((j + .5) / n - .5);
        const width = flank ? axis ? .516 : 1.944 : cores.includes(i) ? 1.546 : 2.31;
        const a = x - width / 2, b = x + width / 2;
        pier(last, a);
        last = b;
        const address = 300 + i * 15 + 4 * j;
        face(f, windows, a, b, first, roof, -.197, address, width < 1 ? 1 : 3, 0, count);
        cheek(f, sand, a, first, roof, -.197, 0);
        cheek(f, sand, b, first, roof, 0, -.197);
        for (let k = 0; k < count; k++) {
          const y = first + k * rise;
          face(f, k < 2 ? granite : k >= 6 && k < 15 ? sand : plaster, a, b,
            k === 0 ? first : y - .444, y + (flank ? .952 : .73));
          shelf(f, light, a, b, y + (flank ? .952 : .73), -.197, 0);
        }
      }
      pier(last, w / 2);
      if (flank) box(f, light, 0, high, .103, w + .066, .288, .419);
    }
    for (const [i, { f, width }] of sides.entries()) {
      if (i === 1) garden(f, width);
      else {
        if (cores.includes(i)) portal(f, width, 25 * i);
        else if (width < 6) face(f, granite, -width / 2, width / 2, .17, first);
        else groundBays(f, -width / 2, width / 2, Math.round(width / 3.72), 100 + i * 10);
        rear(f, i, width);
      }
    }

    // Air intakes in the three roof housings follow the lift projections.
    for (const i of cores) {
      const { f, width } = sides[i];
      const w = width - 1.076;
      box(f, plaster, 0, roof + 1.597, -3.018, w, 2.801, 4.847);
      box(f, light, 0, roof + 3.014, -3.018, w + .364, .233, 5.211);
      box(f, bronze, 0, roof + 2.056, -.587, w * .661, 1.282, .157);
      for (let j = -3; j <= 3; j++) box(f, silver, 0, roof + 2.056 + .164 * j, -.501, w * .679, .049, .122);
    }
    for (const bin of batches.values()) bin.flush();
    return group();
  },
};
