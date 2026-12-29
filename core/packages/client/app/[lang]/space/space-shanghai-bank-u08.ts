import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, length, localFace, offsetPoint, panel, type Face, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { shanghaiShape } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Southwest block of Changqing School's temporary Huoshan Road campus.
// https://www.openstreetmap.org/way/496407714 gives the six corners but no height.
// https://www.shhk.gov.cn/hkjy/zfxx/001023/20240614/a2e9f011-0c99-4dd0-af7f-b801a15cac02.html
// The 2025-04-18 World Imagery view at 121.505951 E, 31.256427 N shows a
// dark roof, pale service boxes, four apparent window rows and a 3 + 6 bay
// court elevation. Use the campus photos for white render, dark sash and AC.
// https://www.jfdaily.com/sgh/detail?id=1758999
// Vantor WV03, Esri World Imagery source 5307770, 0.31 m resolution.
// Storey heights, doors, the far elevations and service details are estimated.
// The adjoining track and blue court belong to a different site.
const way = 496407714;
export const bankU08: ShanghaiSite = {
  key: 'bankU08', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Changqing Huoshan court wing', [652, -337], lots, material);
    const plan = outline(way);
    if (plan.length !== 6 || Math.abs(length(plan[1], plan[2]) - 2.41) > .07 ||
        Math.abs(length(plan[4], plan[5]) - 27.26) > .1) throw Error('Check the stepped school court frontage');
    const wall = new Members(g, exteriorFinish(finish('whitewashed render', 0xe8e8e1, .034, .836, .058), 'dash'));
    const trim = new Members(g, finish('precast trim', 0xf3f1ea, .076, .589, .098));
    const concrete = new Members(g, finish('grey plinth', 0x9a9e9c, .056, .79, .054));
    const frame = new Members(g, finish('steel frames', 0x26313b, .398, .345, .019));
    const metal = new Members(g, finish('aluminium flashings', 0xafb8bb, .523, .398, .078));
    const felt = new Members(g, finish('roof membrane', 0x363a40, .088, .896, .024));
    const blue = new Members(g, heritageFinish(finish('cool window recesses', 0x314d62, .338, .227, .017), 'window'));
    const shade = new Members(g, heritageFinish(finish('daylight blinds', 0x677b89, .203, .327, .048), 'window'));
    const light = new Members(g, heritageFinish(finish('evening hall lights', 0x809198, .175, .318, .678), 'window'));
    const h = [0, 3.66, 7.096, 10.532, 13.968];
    const roof = h[4], grade = -.352;
    const edges = plan.map(([x, z], i) => {
      const b = plan[(i + 1) % plan.length];
      return { f: localFace(x, z, Math.atan2(b[1] - z, b[0] - x)), w: length(plan[i], b) };
    });
    const box = (m: Members, f: Face, u: number, y: number, d: number, w: number, height: number, depth: number) =>
      panel(g, f, [w, height, depth], [u, y, d], m.material);
    function front(m: Members, f: Face, l: number, r: number, b: number, t: number, d = 0) {
      // Give each opening its own upright UV rectangle for the room shader.
      const a = f(l, b, d), c = f(r, t, d);
      m.triangle(a, f(r, b, d), c, 0, 0, 1, 0, 1, 1);
      m.triangle(a, c, f(l, t, d), 0, 0, 1, 1, 0, 1);
    }
    const loop = [plan[5], ...plan, plan[0]];
    const ring = (out: number, y: number) => plan.map((_, i): Vec3 => {
      const [x, z] = offsetPoint(loop, i + 1, out);
      return [x, y, z];
    });
    function moulding(m: Members, profile: Point[]) {
      let lower = ring(...profile[0]);
      for (const [d, y] of profile.slice(1)) {
        const upper = ring(d, y);
        for (let i = 0; i < plan.length; i++) {
          const j = (i + 1) % plan.length;
          m.quad(lower[i], lower[j], upper[j], upper[i]);
        }
        lower = upper;
      }
    }
    // All six bare-earth probes are near -1.002 in world coordinates.
    // Follow both sides of the short return down past this surface.
    moulding(concrete, [[.062, grade - .092], [.062, -.009], [0, 0]]);
    for (let i = 1; i < 4; i++) {
      const y = h[i];
      moulding(trim, [[-.027, y - .093], [.068, y - .073], [.068, y + .049], [-.018, y + .078]]);
    }
    moulding(wall, [[0, roof], [0, roof + .558], [-.207, roof + .558], [-.207, roof - .055]]);
    moulding(metal, [[-.044, roof + .526], [.099, roof + .573], [.099, roof + .658],
      [-.261, roof + .649], [-.261, roof + .567], [-.151, roof + .535]]);
    g.add(new THREE.ShapeGeometry(shanghaiShape({ points: plan })).rotateX(-Math.PI / 2), felt.material, [0, roof, 0]);

    function doors(f: Face, x: number, w: number, t: number, d: number) {
      const l = x - w / 2, r = x + w / 2;
      const bar = 2.161;
      front(light, f, l, r, bar + .057, t, d);
      front(frame, f, l, r, bar - .025, bar + .057, d);
      for (const s of [-1, 1]) {
        const c = x + s * w / 4, u = c - w / 4, v = c + w / 4;
        front(blue, f, u, v, .081, bar - .025, d);
        box(frame, f, c, .276, d + .012, w / 2 - .012, .408, .066);
        box(metal, f, c, .566, d + .022, w / 2 - .026, .08, .053);
        const handle = x + s * .135;
        metal.strut(f(handle, .795, d + .115), f(handle, 1.537, d + .115), .032, 8);
        for (const y of [.869, 1.441]) {
          metal.strut(f(handle, y, d - .018), f(handle, y, d + .125), .026, 6);
        }
      }
      box(frame, f, x, 1.105, d + .017, .104, 2.154, .074);
      box(concrete, f, x, -.162, .178, w + .808, .405, .97);
      box(concrete, f, x, -.276, .815, w + 1.076, .268, .423);
      box(trim, f, x, 2.937, .598, w + 1.075, .157, 1.496);
      box(metal, f, x, 2.958, 1.344, w + 1.096, .091, .078);
      for (const s of [-1, 1]) {
        const u = x + s * (w / 2 + .129);
        frame.strut(f(u, 3.536, -.021), f(u, 2.988, 1.178), .038, 6);
      }
      box(light, f, x, 2.852, .612, w * .744, .038, .167);
    }

    // Rooms have a real 21 cm reveal. Curtain and glass are behind the
    // plaster, with the frame, opening light and projecting drip in front.
    function opening(i: number, row: number, j: number, count: number, width: number) {
      const { f, w } = edges[i];
      const pitch = w / count, a = j * pitch, b = (j + 1) * pitch, x = (a + b) / 2;
      const door = row === 0 && ((i === 0 && j === 1) || (i === 3 && j === 0));
      const narrow = i === 3 || i === 5;
      const half = door ? 1.075 : width / 2;
      const l = x - half, r = x + half, y = h[row], top = h[row + 1];
      const sill = door ? y : y + (narrow ? .887 : .811);
      const lintel = door ? 2.716 : top - (narrow ? .737 : .627);
      front(wall, f, a, l, y, top);
      front(wall, f, r, b, y, top);
      if (!door) front(wall, f, l, r, y, sill);
      front(wall, f, l, r, lintel, top);
      const d = -.212;
      concrete.quad(f(l, sill), f(l, sill, d), f(l, lintel, d), f(l, lintel));
      concrete.quad(f(r, sill, d), f(r, sill), f(r, lintel), f(r, lintel, d));
      concrete.quad(f(l, lintel), f(l, lintel, d), f(r, lintel, d), f(r, lintel));
      trim.quad(f(l, sill), f(r, sill), f(r, sill, d), f(l, sill, d));
      const p = l + .067, q = r - .067, bottom = sill + .081, head = lintel - .073;
      front(frame, f, l, p, sill, lintel, d);
      front(frame, f, q, r, sill, lintel, d);
      front(frame, f, p, q, sill, bottom, d);
      front(frame, f, p, q, head, lintel, d);
      if (door) {
        doors(f, x, q - p, head, d);
        return;
      }
      const afterHours = (i === 0 && row === 1) || (i === 2 && row === 2 && j >= 3) ||
        (i === 4 && (row === 0 || row === 2 && j < 3)) || (i === 3 && row === 1);
      const pane = afterHours ? light : (i + row * 2 + j) % 4 === 0 ? shade : blue;
      front(pane, f, p, q, bottom, head, d);
      const leaves = narrow ? 2 : 3;
      for (let k = 1; k < leaves; k++) {
        const u = p + (q - p) * k / leaves;
        frame.strut(f(u, sill - .008, d + .016), f(u, lintel + .009, d + .016), .044);
      }
      const bar = head - .475;
      frame.strut(f(l - .009, bar, d + .026), f(r + .009, bar, d + .026), .063);
      box(trim, f, x, sill - .044, .029, width + .173, .096, .231);
      // The central upper sash is top-hinged. Its foot stays behind the
      // plane of the plaster even where the light is propped open.
      if (!narrow && (i * 7 + row * 5 + j) % 3 === 1) {
        const left = p + (q - p) / 3, right = q - (q - p) / 3;
        const a = f(left, bar + .027, -.053), b = f(right, bar + .027, -.053);
        const c = f(right, head - .007, d + .022), e = f(left, head - .007, d + .022);
        frame.chain([a, b, c, e], .038, 4, true);
        const m = afterHours ? light : shade;
        m.triangle(a, b, c, 0, 0, 1, 0, 1, 1);
        m.triangle(a, c, e, 0, 0, 1, 1, 0, 1);
      }
    }
    const grid = [[0, 3, 1.822], [2, 6, 2.113], [3, 2, 1.031], [4, 9, 1.806], [5, 2, .879]];
    for (const [i, count, width] of grid) {
      for (let row = 0; row < 4; row++) {
        for (let j = 0; j < count; j++) opening(i, row, j, count, width);
      }
    }
    front(wall, edges[1].f, 0, edges[1].w, 0, roof);

    // The external condensers are concentrated under selected windows,
    // clear of the door hoods. A round dark intake sits in each white case.
    function condenser(f: Face, u: number, y: number) {
      box(metal, f, u, y + .112, .211, 1.012, .069, .543);
      box(trim, f, u, y + .406, .215, .873, .549, .391);
      const x = u - .071, at = (j: number) => {
        const a = j * Math.PI / 6;
        return f(x + .209 * Math.cos(a), y + .415 + .209 * Math.sin(a), .416);
      };
      const centre = f(x, y + .415, .406);
      for (let j = 0; j < 12; j++) frame.triangle(centre, at(j), at(j + 1));
      for (const s of [-1, 0, 1]) {
        metal.strut(f(x - .198, y + .415 + s * .102, .422), f(x + .198, y + .415 + s * .102, .422), .016);
      }
    }
    for (const [i, row, j] of [[0, 2, 2], [0, 3, 0], [2, 1, 0], [2, 1, 1], [2, 1, 4], [2, 1, 5],
      [2, 2, 2], [2, 2, 5], [2, 3, 0], [2, 3, 2], [4, 1, 3], [4, 1, 7], [4, 2, 3], [4, 3, 1]]) {
      const { f, w } = edges[i];
      condenser(f, (j + .5) * w / (i === 0 ? 3 : i === 2 ? 6 : 9), h[row]);
    }
    for (const i of [0, 2, 4]) {
      const { f, w } = edges[i];
      for (const u of [.219, w - .237]) {
        metal.strut(f(u, grade - .072, .117), f(u, roof + .228, .117), .098, 8);
        box(metal, f, u, roof + .228, .084, .193, .196, .267);
        box(frame, f, u, roof + .307, .106, .168, .051, .195);
        box(concrete, f, u, grade + .251, .083, .183, .528, .237);
        for (const y of h) box(metal, f, u, y + .253, .064, .132, .079, .207);
      }
    }

    // The light rectangular patch west of the roof centre is divided
    // into four strips in the aerial. Low ductwork runs to a smaller vent.
    const at = edges[2].f;
    box(concrete, at, -.893, roof + .131, -5.38, 3.495, .291, 3.987);
    box(metal, at, -.893, roof + .302, -5.38, 3.429, .101, 3.921);
    for (let i = 0; i < 4; i++) {
      const d = -6.847 + i * .978;
      box(trim, at, -.893, roof + .415, d, 3.343, .148, .849);
      for (const sign of [-1, 1]) {
        box(metal, at, -.893 + sign * 1.54, roof + .482, d, .077, .048, .879);
      }
    }
    box(concrete, at, 4.647, roof + .205, -4.224, 1.956, .46, 2.371);
    box(frame, at, 4.647, roof + .681, -4.224, 1.813, .564, 2.128);
    box(metal, at, 4.647, roof + 1.009, -4.224, 2.142, .154, 2.54);
    for (let j = 0; j < 5; j++) {
      box(metal, at, 4.647, roof + .497 + .096 * j, -3.131, 1.774, .044, .139);
    }
    box(metal, at, 2.247, roof + .184, -4.093, 2.923, .217, .513);
    for (const u of [1.235, 2.267, 3.364]) {
      box(concrete, at, u, roof + .053, -4.093, .209, .127, .794);
      box(frame, at, u, roof + .259, -4.093, .047, .088, .538);
    }
    for (const d of [-5.229, -4.964]) {
      metal.chain([at(.703, roof + .216, d), at(1.519, roof + .216, d),
        at(1.519, roof + .419, d), at(3.809, roof + .419, d)], .078, 8);
    }
    for (const m of [wall, trim, concrete, frame, metal, felt, blue, shade, light]) m.flush();
    return group();
  },
};
