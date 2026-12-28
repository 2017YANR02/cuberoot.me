import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, onFace, panel, removeCollinearCaps, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Unnamed rectangle north of Wangjiang Station 15, beside the greenway.
// https://www.openstreetmap.org/way/865188846
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214318/439038
// https://www.gooood.cn/river-view-service-stations-east-bund-pudong-shanghai-china-atelier-z.htm
// The oblique view of station 15 shows low buildings among the trees.
// The rusty brown rectangle between the trees and the station in the
// orthophoto has the surveyed long axis. The crown is partly obscured.
// One level, shallow pitch, six bays, openings and light use are estimates.
// Do not assign the name of either the station or the adjacent utility.

type Mat = THREE.Material;
type Bay = 'pane' | 'warm' | 'vent' | 'door' | 'wide';
const both = [-1, 1] as const;
const way = 865188846;

export const bankAC05: ShanghaiSite = {
  key: 'bankAC05',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Houtan brown roof by the greenway', [-3348, 8607], lots, material);
    g.group.position.y = -1.002;
    const [a, b, c, d] = outline(way);
    // Reserve the perimeter for the drip, service threshold and drain.
    const span = (length(a, b) + length(d, c)) / 2;
    const depth = (length(a, d) + length(b, c)) / 2;
    const west = span * .5 - 1.023, side = depth * .5 - 1.219;
    const south = front(c, d);
    const local: Face = (u, y, z = 0) => south(u, y, z - depth / 2);
    const facade = (s: number): Face => (u, y, z = 0) => local(s * u, y, s * (side + z));
    const cross = (s: number, x: number): Face => (u, y, z = 0) => local(x + s * z, y, -s * u);
    const cut = cross(1, 0);
    const plaster = heritageFinish(finish('warm lime render', 0xcac6b8, .03, .84, .123), 'trim');
    const base = heritageFinish(finish('darkened concrete', 0x797e7a, .035, .828, .092), 'granite');
    const clay = exteriorFinish(finish('rust brown roof', 0x945538, .071, .766, .084), 'tile');
    const cap = exteriorFinish(finish('baked clay ridges', 0xb1734f, .063, .734, .115), 'tile');
    const steel = exteriorFinish(finish('painted steel', 0x476465, .277, .466, .113), 'aluminium');
    const shadow = finish('deep reveals', 0x283338, .334, .478, .064);
    const pane = heritageFinish(finish('shaded windows', 0x516976, .28, .204, .062), 'window');
    const lit = heritageFinish(finish('lit lower panes', 0xc1a983, .12, .267, .71), 'window');
    const lamp = finish('shielded doorway light', 0xffdeaa, .1, .408, 1.217);
    const box = (f: Face, m: Mat, x: number, y: number, z: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [x, y, z], m);
    function mould(f: Face, m: Mat, outline: Plan, z: number, thickness: number, holes: Plan[] = []) {
      const vertices = (path: Plan) => path.map(([x, y]) => new THREE.Vector2(x, y));
      const shape = new THREE.Shape(vertices(outline));
      shape.holes = holes.map(h => new THREE.Path(vertices(h)));
      const geom = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
      removeCollinearCaps(geom);
      onFace(g, f, geom.translate(0, 0, z), m);
    }

    const eaves = 3.677, peak = 4.812, halfRoof = side + .564, tip = west + .411;
    const slope = (peak - eaves) / halfRoof, bearing = peak - slope * side;
    box(local, base, 0, .025, 0, west * 2 + .376, .235, side * 2 + .38);
    box(local, base, 0, .196, 0, west * 2 + .111, .157, side * 2 + .117);
    // A dark lower course anchors the pale walls. The doors land on stepped
    // concrete inside the plot, away from the public cycle route.
    function elevation(f: Face, half: number, bays: Bay[], gable = false) {
      const pitch = half * 2 / bays.length;
      const wall: Plan = [[-half, .181], [half, .181], [half, bearing - .117]];
      if (gable) wall.push([0, peak - .121]);
      wall.push([-half, bearing - .117]);
      const holes: Plan[] = [];
      bays.forEach((kind, i) => {
        const x = (i + .5) * pitch - half;
        const entrance = kind === 'wide' || kind === 'door';
        const vent = kind === 'vent';
        const w = entrance ? kind === 'wide' ? 2.446 : 1.548 : vent ? 1.495 : 1.934;
        const low = entrance ? .285 : vent ? 1.61 : 1.038, high = entrance ? 3.017 : 2.97;
        const h = high - low, y = (low + high) / 2;
        holes.push([[x - w / 2, low], [x - w / 2, high], [x + w / 2, high], [x + w / 2, low]]);
        for (const s of both) {
          box(f, steel, x + s * w / 2, y, -.117, .096, h + .053, .178);
          box(f, steel, x, y + s * h / 2, -.115, w - .064, .077, .166);
        }
        if (entrance) {
          const head = high - .436;
          box(f, shadow, x, y, -.218, w + .024, h + .015, .049);
          box(f, kind === 'wide' ? pane : lit, x, (high + head) / 2, -.163, w, high - head, .065);
          box(f, steel, x, head, -.092, w, .089, .149);
          for (const s of both) {
            const u = x + s * w / 4;
            box(f, steel, u, (head + low) / 2, -.153, w / 2 - .018, head - low, .109);
            box(f, steel, u, high - .2, -.094, .049, .45, .111);
            for (const k of [.588, 1.061, 2.297])
              box(f, steel, u, k, -.08, w / 2 - .059, .087, .066);
            box(f, shadow, x + s * .103, 1.318, -.052, .044, .336, .128);
            box(f, base, x + s * (w / 2 + .065), y, .019, .158, h + .172, .139);
            box(f, shadow, x + s * w * .413, 3.365, .023, .104, .118, .101);
            for (const y of [.729, 2.068])
              box(f, shadow, x + s * (w / 2 - .093), y, -.082, .056, .187, .063);
            for (const y of [.684, .773, .862, .951])
              box(f, shadow, u, y, -.097, w * .37, .032, .044);
            g.beam(f(x + s * w * .413, 3.365, .045), f(x + s * w * .413, 3.178, .628), .051, steel);
          }
          box(f, base, x, .085, .504, w + .66, .201, .766);
          box(f, plaster, x, .213, .126, w + .461, .163, .643);
          box(f, shadow, x, 3.165, .324, w + .53, .106, .784);
          box(f, steel, x, 3.217, .346, w + .562, .061, .814);
          box(f, lamp, x, 3.103, .305, w * .62, .052, .124);
        } else if (vent) {
          box(f, shadow, x, y, -.193, w, h, .086);
          // Tilt the individual blades into the reveals. A centre brace
          // reaches the sill and stiffens the long blades at mid-span.
          for (let n = 0; n < 10; n++) {
            const geo = new THREE.BoxGeometry(w, .047, .135);
            geo.rotateX(.514).translate(x, low + (n + .5) * h / 10, -.073);
            onFace(g, f, geo, steel);
          }
          box(f, shadow, x, y, -.022, .051, h, .128);
        } else {
          const transom = high - .514;
          box(f, kind === 'warm' ? lit : pane, x, (low + transom) / 2, -.204, w + .01, transom - low, .055);
          box(f, pane, x, (transom + high) / 2, -.196, w + .016, high - transom, .059);
          box(f, steel, x, transom, -.084, w, .08, .173);
          for (const s of [-1, 0, 1])
            box(f, steel, x + s * w / 4, y, -.115, s === 0 ? .068 : .039, h + .012, .15);
          box(f, steel, x, (low + transom) / 2, -.109, w, .043, .138);
          // Steel casements sit slightly in front of the fixed upper lights.
          for (const s of both) {
            box(f, shadow, x + s * .047, (low + transom) / 2, -.064, .036, transom - low, .069);
            box(f, steel, x + s * w * .248, low + .089, -.091, w * .416, .041, .14);
            box(f, base, x + s * w * .376, low - .12, .037, .14, .138, .151);
          }
        }
        if (!entrance) {
          box(f, base, x, low - .041, -.028, w + .256, .105, .383);
          box(f, plaster, x, high + .085, .019, w + .334, .17, .183);
          box(f, shadow, x, high + .017, .093, w + .282, .029, .055);
        }
        if (i) {
          box(f, plaster, x - pitch / 2, 1.937, .041, .228, 3.468, .166);
          box(f, base, x - pitch / 2, .323, .071, .277, .356, .157);
        }
      });
      mould(f, plaster, wall, -.247, .247, holes);
      box(f, base, 0, 3.505, .016, half * 2 + .042, .148, .207);
      box(f, plaster, 0, 3.611, .055, half * 2 + .087, .109, .236);
    }
    elevation(facade(1), west, ['warm', 'pane', 'door', 'pane', 'vent', 'pane']);
    elevation(facade(-1), west, ['pane', 'vent', 'warm', 'pane', 'wide', 'pane']);
    for (const s of both) {
      const gable = cross(s, s * west);
      elevation(gable, side, s > 0 ? ['pane', 'vent'] : ['vent', 'warm'], true);
      box(gable, shadow, 0, 4.013, .018, 1.354, .443, .099);
      for (let i = -1; i <= 1; i++) box(gable, steel, 0, 4.01 + i * .117, .082, 1.318, .061, .113);
      for (const t of both) {
        box(local, base, t * west, 1.912, s * side, .262, 3.523, .249);
        const f = facade(s), x = t * (west - .242);
        g.beam(f(x, .119, .122), f(x, 3.381, .122), .111, steel, .111, true);
        g.beam(f(x, 3.351, .121), f(x, 3.606, .562), .113, steel, .113, true);
        for (const k of [.481, 3.15]) box(f, shadow, x, k, .083, .161, .051, .218);
      }
    }

    // A continuous pitched skin covers both gables. The lighter edges
    // and shallow rolls preserve the direction of the roof at river scale.
    const roofBand = (m: Mat, z: number, length: number, low: number, high: number) =>
      mould(cut, m, [[-halfRoof, eaves + low], [0, peak + low], [halfRoof, eaves + low],
        [halfRoof, eaves + high], [0, peak + high], [-halfRoof, eaves + high]], z, length);
    roofBand(clay, -tip, tip * 2, -.183, 0);
    box(local, cap, 0, peak + .037, 0, tip * 2 + .1, .172, .269);
    for (const s of both) {
      roofBand(cap, s * tip - .071, .142, -.204, .079);
      const f = facade(s);
      box(f, base, 0, eaves - .148, .476, tip * 2, .172, .179);
      box(f, steel, 0, eaves - .116, .579, tip * 2 + .033, .112, .131);
      for (let k = -6; k <= 6; k++) {
        const x = west * k / 6;
        box(f, shadow, x, eaves - .177, .344, .089, .096, .486);
        box(f, steel, x, eaves - .144, .623, .076, .147, .117);
      }
      for (let i = 1; i < 57; i++) {
        const x = tip * (i / 28.5 - 1);
        g.beam(local(x, peak, 0), local(x, eaves, s * halfRoof), .052, cap);
      }
    }
    return group();
  },
};
