import { BoxGeometry, IcosahedronGeometry, type Material } from 'three';
import { between, block, length, localFace, onFace, panel, type Face } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// OSM way 1317174192 outlines the enclosure east of the Qiantan energy centre.
// Esri World Imagery, releases 47568 / 49849 / 12718, tiles 19/214363-4/439056:
// the pale roof occupies only the NW part. Keep the hardstanding open.
// https://www.openstreetmap.org/way/1317174192
// https://www.sohu.com/a/735010918_121123910 (street view, right edge)
// Heights, openings, rail pitch and local lighting are photo estimates.
const way = 1317174192;
const halfTurn = Math.PI, quarter = halfTurn / 2;

export const bankF07: ShanghaiSite = {
  key: 'bankF07',
  ways: [way],
  build(lots, material) {
    const site = block('Qiantan Chuntiao Road east yard', [-2195.7, 11576.05], lots, material);
    const { g, finish } = site;
    const ring = site.outline(way);
    const [sw, nw, ne, se] = ring;
    const angle = Math.atan2(se[1] - sw[1], se[0] - sw[0]);
    const centre = between(sw, ne, .5);
    const axis = localFace(centre[0], centre[1], angle);
    const width = length(sw, se), depth = length(sw, nw);
    const grade = .12;
    const m = {
      paving: finish('Cast concrete', 0xaca89e, .02, .91, .039),
      white: finish('Chalk render', 0xe6e3da, .02, .81, .066),
      sheet: finish('Pale folded metal', 0xc4cbca, .37, .44, .058),
      steel: finish('Graphite rails', 0x333936, .41, .45, .021),
      pane: finish('Blue grey glazing', 0x516572, .31, .24, .095),
      paint: finish('Ochre enamel', 0xe2a03c, .24, .49, .097),
      lamp: finish('Warm diffusers', 0xffddad, .04, .42, 1.28),
      leaf: bedding(finish('Evergreen canopy', 0x627c43, .015, .92, .052)),
      shade: bedding(finish('Low planting', 0x3c5937, .02, .94, .034)),
    };
    const bars = new Members(g, m.steel);
    function face(x: number, z: number, turn = 0) {
      const [u, , v] = axis(x, 0, z);
      const local = localFace(u, v, angle + turn);
      const at: Face = (s, y, d) => local(s, y + grade, d);
      const box = (mat: Material, s: number, y: number, d: number, w: number, h: number, t: number) =>
        panel(g, at, [w, h, t], [s, y, d], mat);
      return { at, box };
    }
    const { at, box } = face(0, 0);

    // The slab goes through the city ground at -1 m. The expansion joints
    // expose its darker surface between the separate concrete pours.
    g.extrude({ points: ring }, -.43, grade + .43, m.steel);
    const dx = (width - .058) / 6, dz = (depth - .058) / 9;
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 9; j++) {
        box(m.paving, (i - 2.5) * dx, .016, (j - 4) * dz, dx - .02, .032, dz - .02);
      }
    }

    // The street photograph shows light masonry piers, a low plinth and
    // fine dark pickets. Share corner piers and split the open bay into
    // two hinged leaves without continuing the plinth through the drive.
    const a = width / 2 - .27, b = depth / 2 - .27;
    function fence(x: number, z: number, yaw: number, span: number, bays: number, drive = false) {
      const f = face(x, z, yaw);
      const step = span / bays;
      for (let i = 0; i < bays; i++) {
        const start = i * step - span / 2;
        const gate = drive && (i === 4 || i === 5);
        if (!(drive && i === 5)) {
          f.box(m.white, start, 1.14, 0, .38, 2.25, .38);
          f.box(m.paving, start, .215, 0, .44, .38, .44);
          f.box(m.sheet, start, 2.294, 0, .43, .065, .43);
        }
        const left = start + (drive && i === 5 ? .022 : .19);
        const right = start + step - (drive && i === 4 ? .022 : .19);
        const mid = (left + right) / 2, w = right - left;
        const foot = gate ? .155 : .512;
        if (gate) {
          for (const s of [left, right]) f.box(m.steel, s, 1.11, 0, .063, 2.01, .09);
          const ends = i === 4 ? [left, right] : [right, left];
          bars.strut(f.at(ends[0], foot, -.04), f.at(ends[1], 2.06, -.04), .047);
        } else {
          f.box(m.white, mid, .221, 0, w, .397, .246);
          f.box(m.paving, mid, .43, 0, w, .051, .29);
        }
        for (const h of [foot, 2.058]) f.box(m.steel, mid, h, 0, w, .065, .079);
        const count = Math.round(w / .175);
        for (let k = 1; k < count; k++) {
          const s = left + k * w / count;
          bars.strut(f.at(s, foot), f.at(s, 2.058), .028);
        }
      }
    }
    fence(0, b, 0, a * 2, 7);
    fence(a, 0, -quarter, b * 2, 10, true);
    fence(0, -b, halfTurn, a * 2, 7);
    fence(-a, 0, quarter, b * 2, 10);

    // The west kerb of Yangsi Road (way 181822329) cuts obliquely across
    // the entrance. Meet the kerb at road level, below the gate threshold.
    const apron: Face = (x, y, z = 0) => {
      const edge = x > 0 ? 16.326 - .078 * z : a + .131;
      const top = x > 0 ? .01 - grade : .031;
      return at(edge, y > 0 ? top : -.43 - grade, z);
    };
    onFace(g, apron, new BoxGeometry(1, 1, 6.84), m.paving);

    // Low white shed. Folded eaves fall towards the back gutter and four
    // translucent strips break the standing seams on the northern slope.
    const cx = -5.23, cz = -7.49, pitch = .043;
    box(m.paving, cx, .16, cz, 12.53, .29, 7.34);
    const shell: Face = (x, y, z = 0) =>
      at(cx + x, y > 0 ? 3.51 + z * Math.tan(pitch) : .29, cz + z);
    onFace(g, shell, new BoxGeometry(12.24, 1, 7.08), m.white);
    function roof(mat: Material, x: number, z: number, lift: number, w: number, h: number, d: number) {
      const geo = new BoxGeometry(w, h, d).rotateX(-pitch).rotateY(-angle);
      g.add(geo, mat, at(cx + x, 3.55 + lift + z * Math.tan(pitch), cz + z));
    }
    roof(m.white, 0, 0, 0, 12.98, .201, 7.72);
    for (let i = -12; i <= 12; i++) roof(m.sheet, i * .51, 0, .12, .046, .046, 7.71);
    for (const x of [-4.59, -1.53, 1.53, 4.59]) {
      roof(m.sheet, x, -1.37, .169, 1.03, .07, 2.21);
      roof(m.pane, x, -1.37, .21, .92, .036, 2.09);
      roof(m.sheet, x, -1.37, .24, .95, .034, .049);
    }
    box(m.sheet, cx, 3.341, cz - 3.84, 13.04, .218, .175);
    for (const s of [-1, 1]) {
      box(m.sheet, cx + s * 5.93, 1.704, cz - 3.623, .114, 3.32, .171);
      box(m.sheet, cx + s * 5.93, 3.243, cz - 3.726, .119, .11, .285);
    }
    function wall(x: number, z: number, yaw: number, span: number, count: number, door: number) {
      const f = face(x, z, yaw);
      const bay = span / count;
      for (let i = 0; i < count; i++) {
        const u = (i + .5) * bay - span / 2;
        f.box(m.sheet, u - bay / 2, 1.882, .027, .093, 3.161, .092);
        if (i === door) {
          f.box(m.steel, u, 1.454, .043, 1.893, 2.48, .102);
          for (const sign of [-1, 1]) {
            const leaf = u + sign * .446;
            f.box(m.sheet, leaf, 1.459, .11, .866, 2.327, .044);
            f.box(m.pane, leaf, 2.202, .14, .668, .531, .038);
            f.box(m.steel, u + sign * .126, 1.276, .192, .034, .37, .092);
          }
          f.box(m.paving, u, .107, .414, 2.263, .16, .84);
          f.box(m.sheet, u, 2.956, .467, 2.31, .108, .968);
          f.box(m.lamp, u, 2.886, .377, 1.21, .047, .091);
        } else {
          const w = bay * .688;
          f.box(m.steel, u, 2.26, .034, w + .094, .954, .113);
          for (const s of [-1, 1]) {
            const lit = i === 1 && s === 1 && yaw === 0;
            f.box(lit ? m.lamp : m.pane, u + s * w / 4, 2.26, .099, w / 2 - .04, .826, .03);
          }
          f.box(m.sheet, u, 1.77, .099, w + .171, .073, .249);
          f.box(m.sheet, u, 2.762, .094, w + .171, .068, .231);
        }
      }
    }
    wall(cx, cz + 3.54, 0, 12.24, 5, 3);
    wall(cx + 6.12, cz, -quarter, 7.08, 3, 1);
    wall(cx, cz - 3.54, halfTurn, 12.24, 5, -1);
    wall(cx - 6.12, cz, quarter, 7.08, 3, -1);

    // The ochre enclosure at the south edge and the small pale housing
    // opposite it remain independent of the shed. No unverified signage.
    function housing(x: number, z: number, yaw: number, paint: Material, bays: number) {
      const f = face(x, z, yaw);
      const w = bays * 1.39;
      f.box(m.paving, 0, .169, 0, w + .44, .298, 2.63);
      f.box(paint, 0, 1.435, 0, w, 2.256, 2.28);
      f.box(m.steel, 0, 2.58, 0, w + .14, .081, 2.425);
      f.box(paint, 0, 2.637, 0, w + .251, .067, 2.493);
      for (let i = 0; i < bays; i++) {
        const u = (i + .5) * 1.39 - w / 2;
        f.box(m.steel, u, 1.426, 1.16, 1.325, 2.042, .053);
        f.box(paint, u, 1.26, 1.192, 1.28, 1.648, .044);
        for (let j = 0; j < 4; j++) f.box(paint, u, 2.13 + j * .084, 1.213, 1.278, .042, .091);
        f.box(m.steel, u + .488, 1.328, 1.23, .051, .23, .056);
        f.box(m.sheet, u, 2.61, -1.237, 1.286, .031, .056);
        f.box(paint, u - .637, 1.438, -1.165, .067, 2.212, .088);
        f.box(m.steel, u, 2.209, -1.158, 1.173, .416, .051);
        for (let j = 0; j < 5; j++) {
          f.box(paint, u, 2.034 + j * .082, -1.207, 1.153, .043, .081);
        }
      }
      for (const sign of [-1, 1]) {
        f.box(paint, sign * (w / 2 + .013), 1.43, 0, .046, 2.21, .092);
        f.box(m.steel, sign * (w / 2 + .014), .427, 0, .04, .089, 2.269);
      }
    }
    housing(-1.55, 15.88, halfTurn, m.paint, 4);
    housing(6.23, -16.39, 0, m.white, 3);

    // Keep the centre low: a recessed grille, expansion joint and narrow
    // concrete margin. No extra building between the gate and the shed.
    box(m.paving, -1.27, .094, 3.11, 6.82, .143, 2.506);
    box(m.steel, -1.27, .174, 3.11, 6.55, .042, 2.21);
    for (let i = 0; i < 39; i++) box(m.sheet, -4.405 + i * .165, .208, 3.11, .055, .041, 2.166);
    for (const z of [2.51, 3.71]) box(m.steel, -1.27, .244, z, 6.55, .041, .069);

    // Small trees and low cover break the hard edge along the south fence.
    for (const [x, z, scale] of [[-9.32, 15.61, 1.05], [7.72, 15.52, .93], [-8.03, -15.77, .87]]) {
      box(m.paving, x, .174, z, 3.67, .316, 3.46);
      box(m.shade, x, .358, z, 3.43, .091, 3.228);
      bars.strut(at(x, .33, z), at(x, 3.06 * scale, z), .223, 7);
      for (let i = 0; i < 6; i++) {
        const theta = x + i * 2.4;
        const u = x + Math.cos(theta) * scale, d = z + Math.sin(theta) * scale;
        const h = (3.1 + .28 * i) * scale;
        bars.strut(at(x, 1.93 * scale, z), at(u, h, d), .094, 5);
        const crown = new IcosahedronGeometry(scale, 1).scale(1.31, 1.47, 1.09).rotateY(theta);
        g.add(crown, i % 3 === 0 ? m.shade : m.leaf, at(u, h, d));
        const shrub = new IcosahedronGeometry(.61).scale(1.2, .78, 1.14).rotateY(theta);
        g.add(shrub, i % 2 ? m.shade : m.leaf, at(u, .594, d));
      }
    }
    bars.flush();
    return site.group();
  },
};
