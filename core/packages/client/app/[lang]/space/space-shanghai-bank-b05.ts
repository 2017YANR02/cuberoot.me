import { IcosahedronGeometry, PlaneGeometry, type Material } from 'three';
import { between, block, front, length, onFace, panel, planPoint, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// North Bund Subdistrict Office, 100 Xinjian Road. The public service
// centre at number 195 is a different building.
// https://www.shhk.gov.cn/bmff/004001/004001009/004001009002/20180526/eeea67a1-dfe2-4877-a44f-96fa321b37c2.html
// https://www.openstreetmap.org/way/1004817060
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.49416,31.25334,121.49580,31.25474&bboxSR=4326&imageSR=3857&size=610,610&format=jpg&f=image
// The aerial shows a long dark roof grid, a rounded court entrance, a
// red-brown low link and a green cross wing with fins on the south side.
// OSM has no height. Estimate the two parapets from roof displacement
// against the flats to the east. Floor pitches and the fenestration are
// inferred, as are the screens and the distribution of lit offices.
export const bankB05: ShanghaiSite = {
  key: 'bankB05', ways: [1004817060],
  build(lots, material) {
    const { g, outline, finish, group } = block('North Bund Subdistrict Office', [-392, -71], lots, material);
    const p = outline(1004817060);
    const frame = finish('graphite reveals', 0x28353d, .32, .46, .022);
    const wall = finish('pale stone', 0xd9d7ce, .035, .78, .039);
    const alloy = finish('satin aluminium', 0x9aabb2, .48, .37, .054);
    const glass = finish('blue grey glass', 0x4a6572, .33, .21, .034);
    const blind = finish('drawn blinds', 0x81929a, .19, .39, .1);
    const lit = finish('occupied offices', 0xe4c598, .09, .37, 1.04);
    const roof = finish('dark roof panels', 0x353c42, .21, .49, .017);
    const tile = finish('red link roof', 0x814b40, .077, .73, .035);
    const sedum = finish('planted roof', 0x657345, .014, .91, .022);

    // Cut the L on the surveyed returns. The four pieces share their
    // vertices on the roof steps and have a single ground footprint.
    const a = between(p[6], p[7], .058);
    const b = between(p[2], p[3], .344), c = between(p[5], p[4], .236);
    const j = between(p[1], p[2], .115), k = between(c, b, .368);
    const longWing = [p[0], p[1], a, p[7]];
    const crossWing = [b, p[3], p[4], c];
    const neck = [j, k, c, p[5], p[6], a, p[1]];
    const floor = (i: number) => i === 0 ? 0 : 4.14 + (i - 1) * 3.58;
    const high = floor(6), low = floor(4), joint = floor(3);
    g.extrude({ points: p }, 0, floor(1), frame);
    for (const [points, height] of [[longWing, high], [crossWing, low], [neck, joint]] as const) {
      g.extrude({ points }, floor(1) - .021, height - floor(1) + .021, frame);
      g.extrude({ points }, height - .024, .105, roof);
    }

    function box(f: Face, x: number, y: number, d: number, w: number, h: number, depth: number, m: Material) {
      panel(g, f, [w, h, depth], [x, y, d], m);
    }

    // Points in this particular OSM way run clockwise in the XZ plane.
    // Work from the southwest forecourt towards the two street ends.
    function elevation(start: Point, end: Point, bays: number, first: number, last: number,
      style: 'court' | 'end' | 'rear' | 'fins' | 'link') {
      const f = front(end, start), w = length(start, end), pitch = w / bays;
      const post = style === 'end' ? .78 : style === 'rear' ? .43 : .29;
      const bottom = floor(first), top = floor(last);
      for (let i = 0; i <= bays; i++) {
        const outer = i === 0 || i === bays;
        const x = (i - bays / 2) * pitch + (outer ? (i ? -1 : 1) * post * .24 : 0);
        box(f, x, (top + bottom) / 2, .087, outer ? post * .54 : post, top - bottom, .215, wall);
        if (style === 'court' && !outer) {
          box(f, x, (top + 4) / 2, .201, .094, top - 4, .106, alloy);
        }
      }
      for (let i = first; i < last; i++) {
        const base = floor(i), head = floor(i + 1);
        const lo = base + (i ? .733 : .482), hi = head - .551;
        const door = style === 'court' && i === 0;
        const sill = (x: number, width: number) => {
          box(f, x, (base + lo) / 2, .049, width, lo - base, .142, i ? wall : roof);
          box(f, x, lo - .042, .104, width + .013, .091, .301, alloy);
        };
        if (door) for (const s of [-1, 1]) sill(s * (w / 4 + pitch / 2), w / 2 - pitch);
        else sill(0, w);
        box(f, 0, hi + .254, .059, w, .512, .158, style === 'rear' ? alloy : wall);
        box(f, 0, hi - .454, .024, w - post, .062, .097, frame);
        box(f, 0, head - .057, .129, w + .028, .099, .337, alloy);
        for (let col = 0; col < bays; col++) {
          const x = (col + .5 - bays / 2) * pitch;
          if (door && Math.abs(x) < pitch) continue;
          const seed = Math.abs(Math.sin((i + 1) * 31.797 + (col + 1) * 83.012 + w * 13.87) * 43758.545) % 1;
          const pane = seed < .13 ? lit : seed < .45 ? blind : glass;
          const width = pitch - post - .073;
          // A single skin sits behind the metal bar. The opaque graphite
          // backing is 18 mm behind the glass, inside the stone reveals.
          onFace(g, f, new PlaneGeometry(width, hi - lo - .052).translate(x, (lo + hi) / 2, .018), pane);
          box(f, x + (col % 2 ? -.143 : .143) * width, (lo + hi) / 2, .038, .063, hi - lo, .105, alloy);
          if (pane === lit || (pane === blind && style === 'court')) {
            const drop = (.125 + .79 * seed) * (hi - lo);
            box(f, x, hi - .489 - drop / 2, .019, width - .028, drop, .044, blind);
            box(f, x, hi - .489 - drop, .044, width - .025, .043, .052, frame);
          }
          if (style === 'fins' && i) {
            // The south face has a run of oblique white blades. Each one
            // dives into its own floor band and leaves the glass visible.
            const u = x - pitch * .5;
            const blade = [[-.095, -.03], [.095, -.03], [.737, .928], [.527, .958]];
            g.extrude({ points: blade.map(([du, d]) => planPoint(f, u + du, d)) },
              base + .014, head - base - .04, wall);
          }
        }
      }
      if (last > 1) {
        box(f, 0, top + .201, -.069, w, .436, .244, wall);
        box(f, 0, top + .452, -.058, w + .064, .084, .369, alloy);
      }
    }
    elevation(p[0], p[1], 14, 0, 6, 'court');
    elevation(p[1], p[2], 7, 0, 1, 'link');
    elevation(p[2], b, 2, 0, 1, 'link');
    elevation(b, p[3], 4, 0, 4, 'end');
    elevation(p[3], p[4], 10, 0, 4, 'fins');
    elevation(p[4], c, 4, 0, 4, 'end');
    elevation(c, p[5], 1, 0, 3, 'rear');
    elevation(p[5], p[6], 1, 0, 3, 'rear');
    elevation(p[6], a, 1, 0, 3, 'rear');
    elevation(a, p[7], 14, 0, 6, 'rear');
    elevation(p[7], p[0], 4, 0, 6, 'end');
    elevation(p[1], a, 4, 3, 6, 'end');
    elevation(j, k, 2, 1, 3, 'link');
    elevation(c, k, 4, 3, 4, 'rear');
    elevation(k, b, 6, 1, 4, 'rear');

    const forecourt = front(p[1], p[0]), bay = length(p[0], p[1]) / 14;
    // The triangular paved court stops at the row of trees in the aerial,
    // well short of Xinjian Road. Only mark the inner parking spaces.
    const apron = [[-23.28, -.016], [23.3, -.016], [23.241, 25.56], [14.6, 25.56],
      [-9.95, 14.37], [-20.63, 8.19], [-23.28, 4.06]];
    g.extrude({ points: apron.map(([u, d]) => planPoint(forecourt, u, d)) }, 0, .033, wall);
    for (let i = 0; i <= 5; i++) {
      box(forecourt, 6.33 + 2.61 * i, .036, 12.72, .103, .012, 5.073, alloy);
      if (i < 5) {
        box(forecourt, 7.635 + 2.61 * i, .087, 10.85, 1.404, .118, .141, roof);
      }
    }
    box(forecourt, 12.855, .038, 10.221, 13.144, .016, .107, alloy);
    for (const side of [-1, 1]) {
      box(forecourt, side * 12.93, .031, .609, 16.87, .044, .187, roof);
      for (let i = 0; i < 36; i++) {
        box(forecourt, side * (4.68 + .468 * i), .052, .609, .048, .017, .175, alloy);
      }
    }
    // Rounded entrance canopy and low threshold flanked by two posts.
    box(forecourt, 0, .033, .875, 2 * bay, .066, 1.82, alloy);
    for (const side of [-1, 1]) {
      const centre = side * bay / 2;
      for (const leaf of [-1, 1]) {
        const x = centre + leaf * bay * .219;
        box(forecourt, x, 1.39, .039, bay * .421, 2.64, .091, glass);
        box(forecourt, x, 2.694, .092, bay * .433, .09, .053, alloy);
        box(forecourt, x, .171, .096, bay * .434, .174, .047, alloy);
        box(forecourt, centre + leaf * .128, 1.24, .159, .044, .725, .044, alloy);
        for (const h of [.95, 1.54]) box(forecourt, centre + leaf * .128, h, .113, .042, .042, .092, alloy);
      }
      box(forecourt, centre, 3.074, .012, bay - .33, .671, .084, lit);
      box(forecourt, side * 3.876, 1.758, 1.797, .206, 3.516, .227, alloy);
      box(forecourt, side * 3.876, .249, 1.797, .382, .498, .403, roof);
      for (const u of [1.02, 2.66]) {
        box(forecourt, side * u, 3.456, 1.557, .384, .087, .314, frame);
        box(forecourt, side * u, 3.413, 1.557, .298, .043, .233, lit);
      }
    }
    const arc = (i: number, r: number) => {
      const t = Math.PI * i / 20;
      return planPoint(forecourt, r * Math.cos(t), -.046 + r * .772 * Math.sin(t));
    };
    const canopy = (r: number) => Array.from({ length: 21 }, (_, i) => arc(i, r));
    g.extrude({ points: canopy(5.04) }, 3.46, .126, alloy);
    g.extrude({ points: canopy(4.964) }, 3.572, .124, glass);
    for (let i = 1; i < 20; i += 2) {
      const [x, z] = arc(i, 4.927);
      g.beam(forecourt(0, 3.697), [x, 3.697, z], .054, alloy);
    }

    // Keep the low link red only on its exposed run. Its upper edge
    // follows the higher connector between the two wings.
    const link = front(p[2], j), run = length(p[2], j);
    g.extrude({ points: [j, p[2], b, k] }, floor(1) - .041, .178, tile);
    for (let t = -10; t <= 10; t++) box(link, t * run / 21, 4.285, -3.58, .062, .081, 7.12, tile);
    box(link, 0, 4.217, .085, run + .02, .163, .204, roof);

    const south = front(p[4], p[3]);
    box(south, 0, low + .118, -6.747, 34.79, .195, 12.482, alloy);
    box(south, 0, low + .23, -7.618, 34.02, .119, 8.464, sedum);
    for (let i = -4; i <= 4; i++) {
      box(south, i * 3.392, low + .287, -7.62, .064, .084, 8.545, roof);
    }
    for (let i = 0; i < 10; i++) {
      for (let t = 0; t < 4; t++) {
        const h = .164 + .073 * Math.sin(i * 2.41 + t * 1.89);
        const cushion = new IcosahedronGeometry(1, 0).scale(1.72, h, 1.244);
        g.add(cushion, sedum, south((i - 4.5) * 3.392, low + .269, -4.562 - t * 2.047));
      }
    }
    // Dark segmented roof field with a separate north service bay and
    // access gap at the lower end. No panel extends above the parapet.
    for (let i = 0; i < 8; i++) {
      box(forecourt, i * 3.591 - 13.07, high + .175, -6.839, 3.538, .214, 11.685, roof);
    }
    for (let i = -6; i <= 6; i++) {
      box(forecourt, -.496, high + .281, -6.839 + i * .931, 28.748, .046, .046, alloy);
    }
    for (let i = 0; i <= 8; i++) {
      box(forecourt, i * 3.591 - 14.866, high + .191, -6.843, .088, .264, 11.818, frame);
    }
    for (const u of [-18.74, 18.61]) {
      const h = u < 0 ? 1.728 : 1.146;
      box(forecourt, u, high + h / 2, -7.291, 5.657, h, 8.225, roof);
      box(forecourt, u, high + h + .064, -7.291, 5.922, .164, 8.471, alloy);
      for (let n = -6; n <= 6; n++) {
        box(forecourt, u, high + h + .15, -7.29 + n * .504, 4.632, .107, .252, frame);
      }
      for (let i = 0; i < 5; i++) {
        box(forecourt, u, high + .242 + i * .187, -3.166, 5.243, .066, .132, alloy);
      }
    }
    return group();
  },
};
