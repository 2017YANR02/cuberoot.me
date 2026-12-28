import * as THREE from 'three';
import { between, block, front, length, onFace, panel, removeCollinearCaps, scaled, wordmark, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Former Broadway Theatre, 57 Huoshan Road. OSM node 11773670368 is
// inside way 1267704257, 3.75 m behind its short southeast elevation.
// https://www.shhk.gov.cn/xwzx/002008/002008045/002008045003/20230105/194d8d8a-ec49-4315-8004-5af42d3d9809.html
// https://www.sohu.com/a/397234991_556717 (2020 shopfront and marquee)
// Heights from the photographed proportions and 18.89 m frontage. The
// service elevations and plant on the former roof garden are estimates.
export const bankC04: ShanghaiSite = {
  key: 'bankC04',
  ways: [1267704257],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('Huoshan Road Broadway Theatre', [603.7, -203.2], lots, material);
    g.group.position.y = -1.002;
    const [a, b, c, d] = outline(1267704257);
    const face = front(d, a), width = length(d, a), depth = length(a, b);
    const half = width / 2, pitch = (width - .68) / 3;
    const brick = exteriorFinish(finish('red brick', 0x904535, .02, .83, .115), 'brick');
    const stone = finish('cream cast stone', 0xdecdb2, .04, .63, .257);
    const gold = finish('ochre relief', 0xc68b4e, .21, .49, .332);
    const iron = finish('blackened steel', 0x252523, .38, .38, .043);
    const timber = finish('mahogany fascia', 0x72402e, .036, .63, .168);
    const zinc = finish('grey coping', 0x807b71, .27, .47, .085);
    const glass = curtain(finish('upper lights', 0x34434a, .4, .24, .049), 'laminate');
    const shop = curtain(finish('display windows', 0x647a73, .33, .24, .083), 'entrance');
    const light = finish('marquee lamps', 0xffdda1, .02, .31, 1.29);
    const gilding = new Members(g, gold), tracery = new Members(g, stone);
    const sides = [-1, 1];

    // Cast lines have a peaked section. Sink the two outer edges into
    // the backing, with shared mitres all the way around a closed figure.
    function ridge(points: Plan, surface: number, w: number, closed = false) {
      const n = points.length;
      const strips = points.map(([x, y], i) => {
        const p = points[i - 1] ?? points[closed ? n - 1 : i];
        const q = points[i + 1] ?? points[closed ? 0 : i];
        const r = .5 * w / length(p, q);
        const u = (p[1] - q[1]) * r, v = (q[0] - p[0]) * r;
        return [face(x - u, y - v, surface - .006), face(x, y, surface + .027), face(x + u, y + v, surface - .006)];
      });
      for (let i = 1; i <= (closed ? n : n - 1); i++) {
        const p = strips[i - 1], q = strips[i % n];
        tracery.quad(p[0], q[0], q[1], p[1]);
        tracery.quad(p[1], q[1], q[2], p[2]);
      }
      if (!closed) {
        const p = strips[0], q = strips[n - 1];
        tracery.triangle(p[0], p[1], p[2]);
        tracery.triangle(q[2], q[1], q[0]);
      }
    }
    function box(m: THREE.Material, x: number, w: number, lo: number, hi: number,
      rear: number, out: number, f: Face = face) {
      const y = (lo + hi) / 2, z = (out + rear) / 2;
      if (m !== glass && m !== shop) return panel(g, f, [w, hi - lo, out - rear], [x, y, z], m);
      // One whole shader cell per real window. Offset the UVs by bay
      // and storey to vary the blinds and occupied rooms at night.
      const pane = new THREE.BoxGeometry(w, hi - lo, out - rear);
      const uv = pane.getAttribute('uv');
      const bay = Math.round(x) + (f === face ? 10 : 38), floor = Math.floor(y / 3.5);
      for (let i = 0; i < uv.count; i++) uv.setXY(i, bay + uv.getX(i), floor + uv.getY(i));
      onFace(g, f, pane.translate(x, y, z), m);
    }
    function relief(m: THREE.Material, contour: Plan, rear: number, out: number) {
      const shape = new THREE.Shape(contour.map(([x, y]) => new THREE.Vector2(x, y)));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: out - rear, bevelEnabled: false });
      removeCollinearCaps(geo);
      onFace(g, face, geo.translate(0, 0, rear), m);
    }

    // Set the doors behind the street line. Keep the actual four OSM
    // corners at the foot, including the slight skew at the stage end.
    g.extrude({ points: [a, b, c, d] }, -.081, .254, zinc);
    const shell = [between(a, b, 1.49 / depth), b, c, between(d, c, 1.49 / depth)];
    g.extrude({ points: scaled(shell, .998) }, .138, 14.109, brick);
    box(brick, 0, width - .04, 3.89, 13.21, -1.57, -.266);
    box(stone, 0, width - .03, 12.981, 16.618, -1.714, -.135);
    box(zinc, 0, width - .026, -.042, .203, -.244, 2.218);
    box(zinc, 0, width - .08, -.059, .19, 1.985, 2.273);
    const reveal = 2.66;
    for (const s of sides) {
      const x = s * (half + reveal) / 2;
      box(s < 0 ? brick : stone, x, half - reveal, .15, 4.076, -1.575, -.068);
      box(zinc, s * (half - .365), .714, .133, 4.209, -.158, .18);
      box(iron, s * (reveal + .077), .19, .195, 3.972, -1.564, .038);
    }

    // The shallow flight leads to the recessed paired doors. Glazing
    // behind the transom stays dark except for the two narrow sidelights.
    for (let i = 0; i < 4; i++)
      box(zinc, 0, 5.318 - .015 * i, .169 + i * .151, .347 + i * .151, -1.548 - i * .022, .451 - i * .344);
    box(iron, 0, 5.311, .759, 3.96, -1.56, -1.33);
    for (let i = -2; i <= 2; i++) {
      const x = i * 1.024;
      box(Math.abs(i) === 2 ? shop : glass, x, .944, .924, 3.585, -1.356, -1.269);
      box(timber, x, .96, 3.033, 3.154, -1.296, -1.236);
      if (Math.abs(i) === 1) {
        const pull = x - Math.sign(i) * .356;
        for (const y of [1.489, 2.361]) box(gold, pull, .045, y - .022, y + .022, -1.283, -1.146);
        box(gold, pull, .052, 1.329, 2.516, -1.159, -1.12);
      }
    }
    // The two different tenancies shown in the street photograph.
    box(iron, -5.865, 6.337, .206, 4.043, -.11, .036);
    box(timber, -6.545, 3.185, .437, 2.693, .029, .114);
    box(stone, -6.545, 2.973, .54, 2.592, .106, .129);
    box(timber, -6.545, 2.96, .583, .692, .12, .141);
    for (let i = -5; i <= 5; i++) {
      const h = [.557, .279, .432, .753, .556, .362][Math.abs(i)];
      box(gold, -6.545 + .237 * i, .201, .674, .673 + h, .121, .137);
    }
    box(timber, -3.94, 1.169, .198, 2.769, .028, .091);
    for (let i = -3; i <= 3; i++) box(zinc, -3.94 + i * .132, .027, .317, 2.664, .08, .122);
    for (const y of [.437, 1.485, 2.528]) box(zinc, -3.94, .97, y, y + .036, .089, .133);
    wordmark(g, face, font, 'DRUNK FISH BAR', [-5.822, 3.311, .025], 3.232, .272, stone,
      { depth: .044, weight: 0, curveSegments: 2 });
    for (let i = -2; i <= 2; i++) {
      const x = 5.851 + i * 1.067;
      box(shop, x, 1.028, .232, 3.063, -.084, .046);
      box(zinc, x, 1.037, .241, .37, .032, .074);
      box(light, x, .973, 2.921, 2.969, .032, .068);
    }
    box(iron, 5.851, 5.707, 3.025, 3.92, -.093, .135);
    for (const y of [3.088, 3.654]) box(brick, 5.851, 5.684, y, y + .173, .126, .156);
    box(stone, 5.851, 1.644, 3.032, 3.862, .147, .195);
    wordmark(g, face, font, 'mart', [5.851, 3.397, .181], 1.037, .281, iron,
      { depth: .041, weight: 0, curveSegments: 1 });

    // Timber boarding and the dark segmental fan above the marquee.
    const nose = 1.755;
    box(iron, 0, width - .07, 3.918, 6.136, -.361, nose);
    for (let i = 0; i < 21; i++) {
      const h = 4.014 + i * .097;
      box(timber, 0, width - .164, h, h + .085, nose - .018, nose + .036);
    }
    for (const y of [3.932, 6.052]) box(stone, 0, width - .026, y, y + .095, nose - .117, nose + .062);
    for (const s of sides) box(zinc, s * (half - .057), .081, 3.936, 6.142, -.329, nose + .051);
    for (let i = -5; i <= 5; i++) {
      const x = i * 1.634;
      box(light, x, 1.357, 3.891, 3.927, .918, 1.036);
      box(gold, x, .049, 3.88, 3.925, -.142, 1.681);
    }
    const arch: Plan = [];
    for (let i = -20; i <= 20; i++) {
      const x = i * .226;
      arch.push([x, 8.012 - .092 * x * x]);
    }
    relief(iron, arch, 1.522, 1.783);
    // Trace the mirrored scrolls in low relief on the curved head.
    for (const s of sides) {
      for (const [x, y, r, sweep] of [[1.83, 6.67, .47, 1], [1.236, 7.411, .378, -1], [3.22, 6.458, .254, -1]]) {
        const path: Plan = [];
        for (let i = 0; i <= 20; i++) {
          const t = i / 20, a = sweep * t * 7.3 + Math.PI;
          const radius = r * (1 - t * .85);
          path.push([s * (x + radius * 1.392 * Math.cos(a)), y + radius * Math.sin(a)]);
        }
        ridge(path, 1.783, .073);
      }
      for (const flip of sides) {
        const line: Plan = [];
        for (let j = 0; j <= 18; j++) {
          const t = j / 18;
          line.push([s * (t * 3.84 + .024), 7.136 - .812 * t + flip * .487 * Math.sin(2 * Math.PI * t) * (1 - t)]);
        }
        ridge(line, 1.783, .093);
      }
      for (const [x, y, r] of [[.376, 7.421, .37], [.448, 6.606, .35], [2.692, 6.645, .249]]) {
        for (const sign of sides) {
          relief(stone, [[s * x, y], [s * (x + r * .33), y + sign * r * .72],
            [s * (x + r), y + sign * r], [s * (x + r * .74), y + sign * r * .33]], 1.774, 1.812);
        }
      }
    }
    relief(stone, [[0, 6.859], [.391, 7.136], [0, 7.432], [-.391, 7.136]], 1.763, 1.824);
    for (const side of sides) {
      for (const [x, y, a] of [[.24, 7.65, .63], [.22, 6.667, -.48], [1.499, 7.017, .25], [2.43, 6.669, -.23]]) {
        const leaf: Plan = [[0, 0], [.177, .104], [.329, .064], [.476, 0], [.268, -.101], [.143, -.082]];
        relief(stone, leaf.map(([u, v]) => [side * (x + u * Math.cos(a) - v * Math.sin(a)),
          y + u * Math.sin(a) + v * Math.cos(a)]), 1.77, 1.818);
      }
    }

    // Three triplets of chamfered lights. Each has a sunken, lozenge-
    // patterned panel below it and a gilded capital shared with its neighbour.
    for (let bay = -1; bay <= 1; bay++) {
      const mid = bay * pitch;
      box(brick, mid, pitch - .584, 6.11, 12.918, -.344, -.045);
      box(stone, mid, 3.877, 6.093, 12.281, -.127, .02);
      box(zinc, mid, 3.52, 6.191, 12.064, .012, .047);
      for (const s of sides) box(stone, mid + s * 1.855, .192, 6.103, 12.283, -.041, .159);
      box(stone, mid, 3.93, 12.105, 12.326, -.061, .189);
      for (let j = -1; j <= 1; j++) {
        const x = mid + j * 1.04;
        box(glass, x, .809, 9.052, 11.771, .013, .074);
        for (const h of [9.479, 9.978, 10.477, 10.976, 11.475])
          box(iron, x, .798, h, h + .042, .06, .107);
        box(iron, x, .035, 9.087, 11.783, .057, .116);
        for (const s of sides) {
          relief(gold, [[x + s * .401, 11.139], [x + s * .146, 11.633],
            [x + s * .126, 11.812], [x + s * .408, 11.812]], .043, .122);
        }
        box(stone, x, .989, 8.975, 9.141, .016, .207);
        box(stone, x, .971, 6.293, 6.453, .016, .174);
        box(gold, x, .456, 6.457, 8.96, .037, .073);
        for (const s of sides) box(stone, x + s * .292, .075, 6.404, 9.022, .027, .139);
        for (let k = 0; k < 4; k++) {
          const h = 6.796 + .601 * k;
          const diamond: Plan = [[x, h - .226], [x + .183, h - .073], [x + .183, h + .073],
            [x, h + .226], [x - .183, h + .073], [x - .183, h - .073]];
          ridge(diamond, .073, .071, true);
        }
      }
      for (const j of [-1.5, -.5, .5, 1.5]) {
        const x = mid + j * 1.04;
        box(stone, x, .248, 6.109, 11.871, .024, .184);
        box(stone, x, .096, 6.151, 11.611, .171, .245);
        for (const h of [11.033, 11.117, 11.831]) box(gold, x, .341, h, h + .064, .115, .268);
        for (const dir of [-1, 0, 1])
          gilding.strut(face(x + dir * .036, 11.156, .197), face(x + dir * .133, 11.827, .213), .071, 4, .094);
      }
    }

    // Folded fan frieze and narrow fins above the upper cornice.
    for (const h of [12.805, 13.391, 13.566, 13.99, 15.076, 16.532]) {
      box(stone, 0, width - .192, h, h + .133, -.31, .131);
      box(zinc, 0, width - .324, h - .032, h + .007, -.282, .112);
    }
    box(gold, 0, width - .218, 12.912, 13.41, -.286, -.067);
    for (let i = 0; i < 19; i++) {
      const x = (i - 9) * width / 20;
      for (let j = -3; j <= 3; j++) {
        const u = x + j * .142;
        const foot = face(x + j * .012, 12.93, -.071);
        const crest = face(u, 13.405, .012);
        tracery.triangle(foot, face(u + .055, 13.39, -.074), crest);
        tracery.triangle(foot, crest, face(u - .055, 13.39, -.074));
      }
    }
    for (let i = -32; i <= 32; i++) {
      const x = i * .279;
      if (Math.abs(x) <= 1.65) continue;
      relief(gold, [[x - .096, 14.062], [x - .044, 14.337], [x - .061, 15.108],
        [x + .061, 15.108], [x + .044, 14.337], [x + .096, 14.062]], -.159, .063);
    }
    for (const j of [-1.5, -.5, .5, 1.5]) {
      const x = j * pitch, top = Math.abs(j) < 1 ? 18.009 : 17.172;
      box(stone, x, .671, 3.969, top - .117, -.372, .219);
      box(stone, x, .349, 4.126, top, .173, .304);
      for (const s of sides) box(stone, x + s * .216, .084, 4.214, top - .061, .184, .281);
      box(iron, x, .401, top - .023, top + .043, .022, .328);
    }
    // Stepped centre tablet and its long bevel-ended recessed cartouche.
    relief(stone, [[-1.742, 14.069], [-1.742, 17.295], [-1.559, 17.295], [-1.559, 17.714],
      [-1.276, 17.714], [-1.276, 18.122], [-.842, 18.122], [-.842, 18.49],
      [.842, 18.49], [.842, 18.122], [1.276, 18.122], [1.276, 17.714], [1.559, 17.714],
      [1.559, 17.295], [1.742, 17.295], [1.742, 14.069]], -1.189, .187);
    for (const s of sides) {
      box(stone, s * 1.416, .182, 14.082, 17.733, .144, .266);
      box(stone, s * .921, .202, 14.078, 18.123, .116, .322);
    }
    const tablet: Plan = [[-.273, 14.956], [-.273, 16.981], [0, 17.197], [.273, 16.981],
      [.273, 14.956], [0, 14.778]];
    ridge(tablet, .187, .129, true);

    // Leave long blank wall runs beside the auditorium. Front stairs
    // and rear service rooms have smaller steel-framed openings.
    for (const [side, elevation] of [front(a, b), front(c, d)].entries()) {
      const sign = side ? -1 : 1;
      for (const q of [3.278, 6.804, depth - 6.871, depth - 3.12]) {
        const x = sign * (depth / 2 - q);
        for (const y of [2.054, 6.334, 10.876]) {
          box(iron, x, 1.29, y, y + 1.914, -.047, .041, elevation);
          box(glass, x, 1.148, y + .071, y + 1.827, .025, .061, elevation);
          box(iron, x, .043, y + .059, y + 1.872, .051, .093, elevation);
          for (const h of [.644, 1.225]) box(iron, x, 1.161, y + h, y + h + .044, .048, .088, elevation);
          box(stone, x, 1.418, y - .117, y + .014, -.038, .189, elevation);
        }
      }
      for (const q of [2.051, 8.008, 15.382, 22.759, 30.121, 36.541]) {
        const x = sign * (depth / 2 - q);
        box(brick, x, .44, .134, 14.279, -.094, .101, elevation);
        box(zinc, x, .521, .108, .721, -.063, .125, elevation);
      }
      const x = sign * (depth / 2 - 2.348);
      box(zinc, x, .112, .194, 14.32, -.016, .139, elevation);
      for (let j = 0; j < 6; j++) box(iron, x, .16, .747 + 2.54 * j, .809 + 2.54 * j, -.029, .152, elevation);
    }
    const back = front(b, c);
    for (const s of sides) {
      box(iron, s * 5.533, 2.538, .159, 3.36, -.043, .085, back);
      for (const j of sides) box(zinc, s * 5.533 + j * .608, 1.182, .218, 3.205, .066, .109, back);
      box(zinc, s * 5.533, 3.007, 3.379, 3.539, -.094, .853, back);
      for (const h of [7.785, 10.927]) {
        box(iron, s * 5.533, 2.887, h, h + 1.383, -.071, .024, back);
        for (let j = 0; j < 9; j++)
          box(zinc, s * 5.533, 2.797, h + .107 + j * .145, h + .177 + j * .145, .013, .121, back);
      }
    }
    // Flat roof, parapet, recessed stair head and screened ventilation.
    box(zinc, -.027, width - .104, 14.207, 14.335, -depth + .042, -1.629);
    for (const s of sides) {
      box(brick, s * (half - .231) - .031, .339, 14.196, 15.295, -depth + .061, -1.661);
      box(stone, s * (half - .231) - .031, .404, 15.261, 15.384, -depth + .027, -1.649);
    }
    box(brick, -.034, width - .714, 14.216, 15.291, -depth + .089, -depth + .429);
    box(stone, -.034, width - .833, 15.239, 15.392, -depth + .036, -depth + .481);
    box(brick, -5.673, 4.275, 14.287, 17.049, -8.891, -4.357);
    box(zinc, -5.673, 4.491, 17.01, 17.199, -8.988, -4.26);
    box(iron, -5.634, 1.382, 14.316, 16.575, -4.403, -4.297);
    for (const x of [-4.274, 0, 4.274]) {
      box(zinc, x, 3.385, 14.271, 14.608, -33.094, -29.079);
      box(iron, x, 3.183, 14.559, 15.846, -32.986, -29.201);
      for (let j = 0; j < 9; j++) box(zinc, x, 3.121, 14.593 + j * .145, 14.683 + j * .145, -29.262, -29.118);
      for (let j = 0; j < 2; j++) {
        const z = -30.217 - j * 1.713;
        g.add(new THREE.CylinderGeometry(.743, .804, .179, 20), zinc, face(x, 15.912, z));
        g.add(new THREE.CylinderGeometry(.637, .64, .055, 20), iron, face(x, 15.99, z));
        for (let k = -3; k <= 3; k++) box(zinc, x, 1.37, 16.008, 16.044, z + k * .141, z + k * .141 + .038);
      }
    }
    gilding.flush();
    tracery.flush();
    return group();
  },
};
