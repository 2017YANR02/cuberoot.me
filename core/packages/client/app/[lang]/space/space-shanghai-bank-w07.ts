import { ExtrudeGeometry, IcosahedronGeometry, Shape, Vector2, type Material } from 'three';
import {
  between, block, length, localFace, onFace, panel, planPoint, ribbon, type Face, type Plan,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// New Century Garden, middle of the three long east rows. The estate photos
// show a two-storey grey base, narrow end windows and open or glazed loggias.
// https://news.lianjia.com/sh/xiaoqu/5011000013480.html
// https://m.fang.com/xiaoqu/photo/sh/1210019583.html
// https://m.fang.com/zf/sh/3_513303059.html
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107159/219528
// Four roof groups in the centre row. Six storeys based on local listings.
// The pitch, vent sizes and individual balcony enclosures are estimates.
const way = 862246820;
const rise = 2.89, entry = .08, eave = entry + 6 * rise;

export const bankW07: ShanghaiSite = {
  key: 'bankW07',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Shanghai New Century Garden east middle row', [-2147, 8637], lots, material);
    const [sw, nw, ne, se] = outline(way);
    const [x, z] = between(between(nw, ne, .5), between(sw, se, .5), .5);
    const angle = Math.atan2(se[1] - sw[1], se[0] - sw[0]);
    const span = (length(nw, ne) + length(sw, se)) / 2;
    const depth = (length(nw, sw) + length(ne, se)) / 2;
    const center = localFace(x, z, angle);
    const face = (u: number, d: number, turn = 0) =>
      localFace(...planPoint(center, u, d), angle + turn);
    const north = face(0, -depth / 2 + .97, Math.PI);
    const south = face(0, depth / 2 - 1.48);
    const bay = span / 4;
    const render = exteriorFinish(finish('buff stucco', 0xded0b5, .01, .88, .038), 'dash');
    const cream = finish('ivory trim and frames', 0xf2ecdb, .084, .68, .059);
    const plinth = finish('grey dado', 0x92999a, .04, .86, .028);
    const ochre = finish('sandstone returns', 0xc3aa89, .025, .84, .033);
    const slate = exteriorFinish(finish('slate hip tiles', 0x5d5d62, .08, .77, .024), 'tile');
    const recess = finish('recess shadow', 0x3d4549, .08, .8);
    const hedge = bedding(finish('south shrub border', 0x4b693d, .012, .87, .052));
    const lamp = finish('porch and landing lights', 0xffd39f, .035, .56, .74);
    const panes = curtain(finish('apartment window', 0x59727c, .21, .3), 'apartment');
    const line = (f: Face, path: Plan, y: number) => path.map(([u, d]) => f(u, y, d));
    // One continuous window run across the curved returns. Apartment UVs
    // group five panes per household and keep the night curtains in register.
    function strip(f: Face, path: Plan, y: number, h: number, m: Material, suite = 0, row = 0, count = 1) {
      let w = 0;
      for (let i = 1; i < path.length; i++) w += length(path[i - 1], path[i]);
      ribbon(g, line(f, path, y + h), line(f, path, y), m,
        (u, v) => [suite * 5 + count * u / w, row + 1 - v]);
    }
    function flat(f: Face, u: number, d: number, y: number, w: number, h: number, m: Material) {
      strip(f, [[u - w / 2, d], [u + w / 2, d]], y, h, m);
    }
    function window(f: Face, u: number, d: number, y: number, w: number, h: number, suite: number, row: number) {
      const a = u - w / 2 - .056, b = u + w / 2 + .056;
      strip(f, [[a, d + .109], [a, d + .014], [b, d + .014], [b, d + .109]],
        y - .066, h + .132, recess);
      flat(f, u, d + .113, y + h + .021, w + .201, .082, cream);
      strip(f, [[u - w / 2, d + .032], [u + w / 2, d + .032]], y, h, panes, suite, row, 2);
      flat(f, u, d + .048, y, .067, h, cream);
      panel(g, f, [w + .29, .095, .235], [u, y - .076, d + .086], cream);
    }
    const belt = entry + 2 * rise;
    const core = depth - 2.45;
    panel(g, center, [span + .12, belt + .39, core + .12], [0, (belt - .39) / 2, -.255], plinth);
    panel(g, center, [span, eave - belt + .016, core], [0, (eave + belt) / 2 - .008, -.255], render);
    panel(g, center, [span + .35, .155, core + .36], [0, belt, -.255], cream);
    for (let i = 1; i < 6; i++) {
      panel(g, center, [span + .15, .034, core + .15], [0, i * rise / 3, -.255], recess);
    }

    // The bow has an opaque apron. Some owners glazed the outer line,
    // others kept the doors set back.
    function loggia(u: number, suite: number, row: number) {
      const y = entry + row * rise;
      const closed = (row * 3 + suite * 7) % 11 < 7 || !row;
      const bow: Plan = [[u - 1.9, .01], [u - 1.9, 1.03], [u - 1.48, 1.345],
        [u - .66, 1.49], [u + .66, 1.49], [u + 1.48, 1.345], [u + 1.9, 1.03], [u + 1.9, .01]];
      const ledge = bow.map(([a, d]) => planPoint(south, u + (a - u) * 1.025, d * 1.034 - .019));
      g.extrude({ points: ledge }, y - .085, .172, cream);
      if (!row) strip(south, bow, -.38, .378, plinth);
      strip(south, bow, y + .08, .826, row < 2 ? plinth : render);
      strip(south, bow, y + .906, .087, cream);
      const lineOfGlass: Plan = closed ? bow : [[u - 1.76, .086], [u + 1.76, .086]];
      if (!closed) {
        flat(south, u, .073, y + .09, 3.76, rise - .19, recess);
        strip(south, bow, y + 1.12, .05, cream);
        for (const [a, d] of bow.slice(1, 7)) flat(south, a, d + .006, y + .987, .047, .178, cream);
      }
      const base = closed ? .993 : .103;
      strip(south, lineOfGlass, y + base, rise - base - .075, panes, suite, row, 5);
      if (closed) {
        for (const [a, d] of bow.slice(2, 6)) {
          flat(south, a, d + .018, y + .988, .06, rise - 1.065, cream);
        }
      }
    }
    function bedroom(u: number, row: number, suite: number) {
      const y = entry + row * rise + .83;
      const nose: Plan = [[u - 1.16, .008], [u - .84, .453], [u + .84, .453], [u + 1.16, .008]];
      strip(south, nose, y, 1.64, panes, suite, row, 3);
      strip(south, nose, y + 1.64, .112, cream);
      ribbon(g, nose.map(([a]) => south(a, y + 1.752, -.02)), line(south, nose, y + 1.752), cream);
      panel(g, south, [2.41, .125, .574], [u, y - .058, .238], cream);
      for (const a of [-.84, 0, .84]) flat(south, u + a, .475, y, .062, 1.64, cream);
    }
    function condenser(f: Face, u: number, y: number) {
      panel(g, f, [.81, .54, .46], [u, y, .2], cream);
      flat(f, u - .085, .435, y - .19, .5, .38, recess);
      for (const dy of [-.094, .024, .14]) flat(f, u - .085, .443, y + dy, .51, .028, plinth);
    }

    // Transverse triangular pediments have solid cheeks, a recessed panel,
    // two bargeboards and a shallow tiled ridge returned into the main roof.
    function gable(f: Face, u: number, half: number, d: number, base: number, h: number) {
      const section = (width: number, bottom: number, head: number, out: number, run: number, m: Material) => {
        const profile = new Shape([new Vector2(u - width, bottom), new Vector2(u + width, bottom), new Vector2(u, head)]);
        const geo = new ExtrudeGeometry(profile, { depth: run, bevelEnabled: false }).translate(0, 0, out - run);
        onFace(g, f, geo, m);
      };
      section(half, base, base + h, d, 3.37, ochre);
      section(half - .45, base + .065, base + h - .169, d + .058, .095, render);
      for (const sign of [-1, 1]) {
        const a = u + sign * (half + .18);
        g.beam(f(a, base, d - 1.89), f(u, base + h + .095, d - 1.89), .128, slate, 4.22);
        g.beam(f(a, base - .033, d + .222), f(u, base + h + .06, d + .222), .186, cream, .116);
      }
    }
    const gutter = eave + .24;
    const half = span / 2 + .34;
    const rim = depth / 2 - .54;
    panel(g, center, [2 * half, .254, rim * 2], [0, gutter - .126, -.255], cream);
    // Long folded roof and mitred hips, finishing inside the projecting eaves.
    const level = gutter + 1.29;
    const ridge = half - 4.2;
    const roof = (d: number, w: number, y: number) => [center(-w, y, d - .255), center(w, y, d - .255)];
    ribbon(g, roof(-rim, half, gutter), roof(0, ridge, level), slate);
    ribbon(g, roof(0, ridge, level), roof(rim, half, gutter), slate);
    panel(g, center, [ridge * 2 + .06, .132, .193], [0, level, -.255], slate);
    for (const side of [-1, 1]) {
      const end = face(side * span / 2, -.255, -side * Math.PI / 2);
      const shape = new Shape([new Vector2(-rim, 0), new Vector2(rim, 0), new Vector2(0, 1)]);
      const hip = new ExtrudeGeometry(shape, { depth: .074, bevelEnabled: false });
      const positions = hip.getAttribute('position');
      for (let i = 0; i < positions.count; i++) {
        const v = positions.getY(i);
        positions.setXYZ(i, positions.getX(i), gutter + v * 1.29 - positions.getZ(i), .34 - 4.2 * v);
      }
      onFace(g, end, hip, slate);
      for (let row = 0; row < 6; row++) {
        window(end, -.39, row < 2 ? .06 : 0, entry + rise * row + .81, 1.27, 1.61, side + 64, row);
      }
    }
    for (let index = 0; index < 4; index++) {
      const u = (index - 1.5) * bay;
      const v = -u;
      panel(g, south, [8.98, .375, 2.066], [u, eave + .046, .844], cream);
      panel(g, south, [1.37, eave + .38, .468], [u, eave / 2 - .19, .18], ochre);
      gable(south, u, 2.18, 1.8, gutter - .018, 1.34);
      for (const s of [-1, 1]) {
        const suite = 2 * index + (s === 1 ? 1 : 0) + 13;
        const balcony = u + s * 2.47;
        const pier = u + s * 4.53;
        panel(g, center, [.507, 1.175, .65], [u + s * 3.47, level - .16, -1.61], plinth);
        panel(g, center, [.682, .116, .792], [u + s * 3.47, level + .462, -1.61], recess);
        panel(g, south, [.359, eave + .36, 1.075], [pier, eave / 2 - .18, .475], render);
        panel(g, south, [.112, eave + .323, .129], [pier, eave / 2 - .162, 1.036], cream);
        for (let row = 0; row < 6; row++) {
          const y = entry + rise * row;
          const d = row < 2 ? .06 : 0;
          loggia(balcony, suite, row);
          bedroom(u + s * 6.23, row, suite + 12);
          window(north, v + s * 3.21, d, y + 1.08, 1.64, 1.29, suite + 25, row);
          window(north, v + s * 6.799, d, y + .856, 2.248, 1.522, suite + 36, row);
          if ((suite + row * 3) % 7 < 4) condenser(south, u + s * 7.94, y + 1.039);
        }
        for (let j = 0; j < 4; j++) flat(south, u + s * (2.475 + .523 * j), 1.889, eave - .049, .234, .188, ochre);
      }
      // Clip the low planting to the south strip. Leave the northern
      // walkway and the paths between the units clear.
      panel(g, south, [bay - 1.25, .485, 1.526], [u, -.139, 2.549], hedge);
      for (let i = 0; i < 5; i++) {
        const r = .48 + ((i * 7 + 3 * index) % 5) * .076;
        const crown = new IcosahedronGeometry(1).scale(1.943, r, .919).rotateY(-angle);
        g.add(crown, hedge, south(u + (i - 2) * 3.18, .84 * r - .37, 2.492 + .115 * (i % 2)));
      }

      // North access stair, half-landings and a short covered stoop.
      panel(g, north, [3.744, eave + .719, 1.1], [v, eave / 2 - .02, .456], ochre);
      panel(g, north, [2.095, eave + .577, .237], [v, eave / 2 - .095, .97], render);
      for (let i = 0; i < 5; i++) {
        window(north, v, 1.09, 3.104 + i * rise, 1.37, 1.903, index + 78, i);
        if ((i + index) % 3 === 1) flat(north, v, 1.152, 4.761 + i * rise, .635, .093, lamp);
      }
      panel(g, north, [4.22, .263, 1.89], [v, eave + .308, .69], cream);
      gable(north, v, 1.928, 1.524, eave + .431, 1.256);
      panel(g, north, [2.827, .174, 1.52], [v, 2.566, 1.635], cream);
      panel(g, north, [.538, .087, .227], [v, 2.445, 1.698], lamp);
      flat(north, v, 1.104, entry, 1.806, 2.351, recess);
      strip(north, [[v - .771, 1.133], [v + .771, 1.133]], .29, 1.891, panes, index + 86, 0, 2);
      panel(g, north, [.081, 2.25, .067], [v, 1.227, 1.158], cream);
      for (let i = 0; i < 3; i++) {
        const h = .455 - .14 * i;
        panel(g, north, [2.701, h, .603], [v, h / 2 - .375, 1.329 + i * .592], plinth);
      }
    }
    return group();
  },
};
