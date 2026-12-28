import * as THREE from 'three';
import { between, block, front, length, offsetPoint, panel, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// No. 16 Yaolong Road. OSM records 'Shanghai Beiying' but has no height.
// https://www.openstreetmap.org/way/700036315
// The address is also used by the park operator. Leave the walls unsigned.
// https://www.shdcjt.com/disclosure/zbcg/index/cb7365c5a1de418e8a4a6cdaf5ea5ed0.pdf
// Two pale roofs, square west wing, long east wing and north-east plant:
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214316/439039
// Paired upper windows on the east part of the south wall and darker
// continuous glazing on the west: https://mt1.google.com/vt/lyrs=s&x=439039&y=214316&z=19
// Height of each level, north openings, doors and light distribution inferred.
const way = 700036315;
const grade = .356;
const levels = [grade, 4.211, 7.854, 11.462];
const pair = [-1, 1] as const;

export const bankAC02: ShanghaiSite = {
  key: 'bankAC02', ways: [way],
  build(lots, material) {
    const { g, group, outline, finish } = block('Yaolong 16', [-3288, 8475], lots, material);
    g.group.position.y = -1.002;
    const plan = outline(way);
    const [a, b, c, d, e, f, h] = plan;
    const span = length(b, c), across = front(c, b);
    const south: Face = (x, y, out = 0) => across(x - span / 2, y, out);
    const sw = between(b, c, 17.806 / span), se = between(b, c, 19.328 / span);
    const nw = between(a, h, .991), ne = between(h, f, .315);
    const west: Plan = [a, b, sw, nw], east: Plan = [se, c, d, e, f, ne];
    const shell = new Members(g, exteriorFinish(finish('warm grey stucco', 0xbeb1a5, .036, .784, .058), 'dash'));
    const stone = new Members(g, exteriorFinish(finish('basalt courses', 0x756e67, .074, .772, .042), 'ashlar'));
    const roof = new Members(g, exteriorFinish(finish('white membrane', 0xe7e4d6, .062, .749, .091), 'terrace'));
    const zinc = new Members(g, finish('aluminium flashings', 0xbfc7c4, .55, .415, .09));
    const frame = new Members(g, finish('dark anodised frames', 0x293941, .512, .367, .053));
    const glass = new Members(g, regentGlass(finish('reflecting glazing', 0x7ba6b7, .28, .184, .006)));
    const shade = new Members(g, finish('shadowed rooms', 0x243742, .078, .614, .036));
    const warm = new Members(g, finish('amber light', 0xe7ba85, .102, .522, .846));
    const cool = new Members(g, finish('blue grey blinds', 0x8197a1, .091, .666, .211));
    const box = (face: Face, mat: Members, x: number, y: number, z: number, w: number, t: number, l: number) =>
      panel(g, face, [w, t, l], [x, y, z], mat.material);
    function sheet(face: Face, mat: Members, l: number, r: number, lo: number, hi: number, z: number) {
      mat.quad(face(l, hi, z), face(l, lo, z), face(r, lo, z), face(r, hi, z), l, hi, r, lo);
    }

    // Actual returns, sill and soffit between each wall aperture and blind.
    // Transparent outer lights share the same reflection model as the hall.
    function window(face: Face, x: number, w: number, lo: number, hi: number, seed: number, entry = false) {
      const l = x - w / 2, r = x + w / 2, low = entry ? grade : lo;
      const z = entry ? -.843 : -.178, p = (seed * 31 + 7) % 23;
      const depth = entry ? 1.473 : p < 8 ? .498 : .824;
      const back = p < 8 || entry ? warm : p < 14 ? cool : shade;
      sheet(face, back, l, r, low, hi, -depth);
      shade.quad(face(l, hi), face(l, low), face(l, low, -depth), face(l, hi, -depth));
      shade.quad(face(r, hi, -depth), face(r, low, -depth), face(r, low), face(r, hi));
      shade.quad(face(l, hi), face(l, hi, -depth), face(r, hi, -depth), face(r, hi));
      if (!entry) {
        stone.quad(face(l, low, -depth), face(l, low), face(r, low), face(r, low, -depth));
        zinc.strut(face(l - .059, low - .021, -.022), face(r + .059, low - .021, -.022), .203, 4, .077);
      }
      sheet(face, glass, l, r, low, hi, z);
      for (const s of pair) {
        const u = x + s * (w / 2 - .024);
        frame.strut(face(u, low, z + .017), face(u, hi, z + .017), .059, 4, .109);
      }
      frame.strut(face(l, hi - .021, z + .013), face(r, hi - .021, z + .013), .086, 4, .058);
      sheet(face, frame, l, r, low, low + .05, z + .039);
      frame.strut(face(l, hi - .469, z), face(r, hi - .469, z), .072, 4, .051);
      if (w > 1.37) frame.strut(face(x, low, z), face(x, hi, z), .065, 4, .109);
      if (entry) {
        for (const s of pair) {
          const u = x + s * .157;
          frame.strut(face(u, 1.141, z + .096), face(u, 1.946, z + .096), .037);
          for (const y of [1.158, 1.921]) zinc.strut(face(u, y, z), face(u, y, z + .1), .033);
        }
      } else if (p % 3 === 2) {
        const hem = hi - .513 - p * .041;
        sheet(face, cool, l, r, hem, hi, -.334);
        frame.strut(face(l, hem, -.334), face(r, hem, -.334), .046);
      } else if (p < 7) {
        sheet(face, stone, l, l + .316 * w, low, low + .651, -.436);
      }
    }

    function elevation(ring: Plan, i: number, n: number, offset: number, paired = false, door = -1) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const face = front(b, a), w = length(a, b), pitch = (w - 1.038) / n;
      for (let row = 0; row < 3; row++) {
        const mat = row === 0 ? stone : shell, bottom = levels[row], top = levels[row + 1];
        const lo = bottom + (row ? .891 : .773), hi = top - .637;
        let last = -w / 2;
        for (let j = 0; j < n; j++) {
          const centre = (j - (n - 1) / 2) * pitch, entry = row === 0 && j === door;
          const twins = paired && row > 0;
          const size = twins ? pitch * .286 : entry ? Math.min(2.578, pitch - .236)
            : Math.min(pitch * (offset === 0 ? .874 : .683), 2.395);
          for (const s of twins ? pair : [0]) {
            const x = centre + s * pitch * .199, l = x - size / 2, r = x + size / 2;
            sheet(face, mat, last, l, bottom, top, 0);
            if (!entry) sheet(face, mat, l, r, bottom, lo, 0);
            sheet(face, mat, l, r, hi, top, 0);
            window(face, x, size, lo, hi, offset + j * 5 + row * 13 + s, entry);
            last = r;
          }
          if (entry) {
            box(face, frame, centre, hi + .097, .921, pitch + .492, .173, 1.973);
            box(face, zinc, centre, hi + .187, .954, pitch + .576, .067, 2.008);
            box(face, warm, centre, hi + .012, 1.661, pitch - .12, .052, .098);
            for (const s of pair) {
              const u = centre + s * (size / 2 + .123);
              g.beam(face(u, hi + .838, -.01), face(u, hi + .195, 1.689), .044, frame.material);
            }
            for (let k = 0; k < 3; k++) {
              const height = grade * (k + 1) / 3;
              box(face, stone, centre, height / 2 - .055, 1.236 - k * .481, pitch + .411, height + .11, .481);
            }
          }
        }
        sheet(face, mat, last, w / 2, bottom, top, 0);
      }
    }

    // Mitred rings keep the flashings continuous around the oblique return.
    function course(ring: Plan, mat: Members, base: number, h: number, out: number, inside: number) {
      const path = [ring[ring.length - 1], ...ring, ring[0]];
      const edge = (d: number) => ring.map((_, i) => offsetPoint(path, i + 1, d));
      g.extrude({ points: edge(out), holes: [edge(-inside)] }, base, h, mat.material);
    }
    g.extrude({ points: plan }, -.139, grade + .139, stone.material);
    course(plan, frame, grade - .128, .117, .071, .092);
    for (const y of [4.173, 7.845]) course(plan, zinc, y - .047, .095, .069, .091);
    elevation(west, 0, 3, 98);
    elevation(west, 1, 8, 0);
    elevation(west, 3, 5, 33);
    elevation(east, 0, 6, 64, true, 5);
    elevation(east, 1, 4, 51);
    elevation(east, 2, 4, 38);
    elevation(east, 3, 2, 25);
    elevation(east, 4, 1, 94);

    // The slot between the two roofs is set back on the long elevation.
    const join: Plan = [sw, se, ne, h, nw];
    const lowRoof = 10.723;
    g.extrude({ points: join }, grade, lowRoof - grade, shade.material);
    for (const y of [2.21, 5.833, 9.104]) {
      box(south, cool, 18.567, y, .021, 1.31, 2.57, .078);
      box(south, frame, 18.567, y, .057, .069, 2.629, .134);
    }
    function cap(ring: Plan, top: number, joint: number) {
      g.extrude({ points: ring }, levels[3], top - levels[3] + .093, roof.material);
      const a = ring[joint], b = ring[(joint + 1) % ring.length];
      const face = front(b, a), w = length(a, b);
      sheet(face, stone, -w / 2, w / 2, lowRoof, levels[3], 0);
      course(ring, shell, top + .074, .354, .021, .189);
      course(ring, zinc, top + .401, .081, .061, .226);
      course(ring, frame, top - .103, .072, .092, .041);
    }
    cap(west, 11.915, 2);
    cap(east, 11.681, 5);

    // Small raised plant box visible only at the east end. Leave the
    // rest of both bright roof fields clear as in the aerial.
    box(south, stone, 40.948, 11.901, -11.987, 2.771, .297, 2.631);
    box(south, zinc, 40.948, 12.445, -11.987, 2.353, .864, 2.133);
    box(south, frame, 40.948, 12.481, -10.924, 1.979, .618, .034);
    for (let i = 0; i < 6; i++) box(south, zinc, 40.948, 12.227 + i * .098, -10.899, 2.021, .034, .066);
    for (const x of [40.381, 41.515]) {
      g.add(new THREE.CylinderGeometry(.427, .427, .096, 16), frame.material, south(x, 12.894, -12.016));
      for (let k = -2; k <= 2; k++) box(south, zinc, x, 12.936, -12.016 + k * .125, .834 - k * k * .036, .023, .024);
    }
    for (const part of [shell, stone, roof, zinc, frame, glass, shade, warm, cool]) part.flush();
    return group();
  },
};
