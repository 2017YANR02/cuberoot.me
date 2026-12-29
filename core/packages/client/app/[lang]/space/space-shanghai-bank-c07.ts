import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, onFace, panel, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// West side of the north entrance of Jinyang Li, Lane 74 Huimin Road.
// https://www.openstreetmap.org/way/1371845600 (residential, no height tag)
// https://www.sohu.com/a/208203636_556717 (2017 name tablet and casement)
// https://finance.sina.com.cn/jjxw/2024-10-29/doc-incuehuh2232674.shtml
// https://www.shhk.gov.cn/xwzx/002006/20190508/7199b7c0-1af5-4569-b321-b3e6f25eeab3.html
// Window pitches, rear entrances and roof profile estimated from the two
// occupied storeys and the surveyed widths. No shop identity is inferred.
export const bankC07: ShanghaiSite = {
  key: 'bankC07', ways: [1371845600],
  build(lots, material) {
    const { g, finish, outline, group } = block('Jinyang Li, Huimin Road west range', [798, -83], lots, material);
    g.group.position.y = -1.002;
    const plan = outline(1371845600);
    const [a, b] = plan;
    if (plan.length !== 5 || Math.abs(length(a, b) - 22.44) > .1) throw Error('Check the Huimin Road corner survey');
    const width = length(a, b);
    const base = front(b, a);
    const axis: Face = (u, y, d = 0) => base(u - width / 2, y, d);
    const pt = (u: number, d: number) => planPoint(axis, u, d);
    const shift = pt(0, 1.21);
    // Two chords of way/136014462 curve round this house. The six metre
    // carriageway overlaps the old outline by 24 cm at the kink. Set the
    // lower wall back, retaining the two different angles and the overhang.
    const ring = plan.map(([x, z], i): Point => i < 2 ? [x, z] : [x + shift[0] - a[0], z + shift[1] - a[1]]);
    const brick = heritageFinish(finish('red brick dressings', 0xac583f, .015, .84, .068), 'brick');
    const wall = heritageFinish(finish('limewashed render', 0xd7cec0, .02, .84, .058), 'trim');
    const grey = heritageFinish(finish('stone window stools', 0x908b80, .03, .8, .067), 'granite');
    const tile = heritageFinish(finish('fired roof tiles', 0x584a44, .035, .72, .045), 'slate');
    const wood = heritageFinish(finish('oxblood boarding', 0x683b38, .024, .68, .064), 'wood');
    const iron = finish('wrought iron', 0x27262a, .39, .48, .037);
    const teal = finish('painted shutters', 0x385659, .04, .65, .085);
    const pane = heritageFinish(finish('shaded casements', 0x475763, .13, .26, .047), 'window');
    const lit = heritageFinish(finish('warm drapes', 0x998773, .1, .28, .62), 'window');
    const pair = [-1, 1] as const;
    const box = (f: Face, mat: THREE.Material, x: number, y: number, d: number, w: number, h: number, l: number) =>
      panel(g, f, [w, h, l], [x, y, d], mat);
    const sheet = (f: Face, mat: THREE.Material, x: number, y: number, d: number, w: number, h: number) =>
      onFace(g, f, new THREE.PlaneGeometry(w, h).translate(x, y, d), mat);
    const panelShape = (f: Face, mat: THREE.Material, points: Plan, d: number, thickness: number) => {
      const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
      const geom = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
      onFace(g, f, geom.translate(0, 0, d), mat);
    };
    const span = (f: Face, mat: THREE.Material, x: number, y: number, d: number, w: number, h: number, t: number) => {
      for (const s of pair) {
        box(f, mat, x + s * (w - t) / 2, y, d, t, h, t);
        box(f, mat, x, y + s * (h - t) / 2, d, w - 2 * t, t, t);
      }
    };

    // Each irregular elevation has a single perforated face. Return the
    // plaster into the opening so that the glass sits behind the lining.
    type Opening = { x: number; w: number; low: number; high: number; panes: number; warm?: boolean };
    function elevation(f: Face, w: number, low: number, high: number, out: number,
      mat: THREE.Material, openings: Opening[]) {
      const path = (x: number, width: number, bottom: number, top: number) => [
        new THREE.Vector2(x - width / 2, bottom), new THREE.Vector2(x + width / 2, bottom),
        new THREE.Vector2(x + width / 2, top), new THREE.Vector2(x - width / 2, top),
      ];
      const shape = new THREE.Shape(path(0, w, low, high));
      for (const o of openings) {
        const { x, low: l, high: h, panes: n } = o;
        const cy = (h + l) / 2, height = h - l;
        shape.holes.push(new THREE.Path(path(x, o.w, l, h).reverse()));
        if (n === 0) {
          // Paired timber doors with a fixed fanlight and dressed jambs.
          const spring = h - .49;
          box(f, wood, x, (l + spring) / 2, out - .159, o.w + .018, spring - l, .061);
          sheet(f, pane, x, h - .244, out - .137, o.w, .495);
          span(f, grey, x, cy, out + .032, o.w + .296, height + .29, .156);
          box(f, iron, x, cy, out - .095, .048, height, .079);
          box(f, wood, x, spring, out - .106, o.w, .081, .106);
          for (const s of pair) {
            const u = x + s * o.w / 4;
            for (const t of [.61, 1.65]) span(f, iron, u, l + t, out - .111, o.w * .389, .837, .042);
            box(f, wood, u, h - .248, out - .096, .053, .478, .097);
            box(f, grey, x + s * .105, l + 1.15, out - .084, .044, .223, .114);
          }
          box(f, grey, x, l - .039, out - .005, o.w + .45, .086, .44);
          box(f, wall, x, h + .158, out + .061, o.w + .53, .126, .248);
          continue;
        }
        sheet(f, o.warm ? lit : pane, x, cy, out - .147, o.w, height);
        span(f, wood, x, cy, out - .117, o.w + .03, height + .024, .079);
        for (let j = 1; j < n; j++) {
          box(f, wood, x + (j / n - .5) * o.w, cy, out - .113, j % 2 ? .054 : .083, height - .087, .071);
        }
        for (const t of [.34,.71]) box(f, wood, x, l + height * t, out - .11, o.w - .08, .037, .063);
        box(f, grey, x, l - .04, out - .016, o.w + .24, .108, .315);
        if (mat !== wood) {
          box(f, brick, x, h + .095, out + .012, o.w + .34, .202, .096);
          box(f, grey, x, h + .086, out + .061, .18, .242, .064);
        }
      }
      const skin = new THREE.ExtrudeGeometry(shape, {depth: .191, bevelEnabled: false});
      onFace(g, f, skin.translate(0, 0, out - .191), mat);
    }

    const slab = (scale: number) => ({ points: ring.map(([x, z]): Point => [x * scale, z * scale]) });
    g.extrude(slab(1.006), -.067, .225, grey);
    g.extrude(slab(.996), 3.392, .138, grey);
    g.extrude(slab(1.004), 7.03, .154, tile);
    const face = (i: number) => front(ring[(i + 1) % 5], ring[i]);
    const size = (i: number) => length(ring[i], ring[(i + 1) % 5]);
    for (const i of [0, 1, 4]) {
      const f = face(i), w = size(i), n = i === 0 ? 6 : 3;
      const windows: Opening[] = [];
      for (let j = 0; j < n; j++) {
        const x = w * ((j + .5) / n - .5);
        const door = i === 0 ? j % 2 === 0 : j === 1;
        windows.push({ x, w: door ? 1.38 : 1.57, low: door ? .198 : 1, high: 2.94,
          panes: door ? 0 : 3, warm: j === 3 });
        windows.push({ x, w: i === 0 ? 2.004 : 1.37, low: 4.32, high: 6.34,
          panes: i === 0 ? 4 : 2, warm: (j + i) % 3 === 1 });
      }
      elevation(f, w, .143, 7.09, 0, i === 0 ? brick : wall, windows);
      for (const y of [3.421, 6.952]) box(f, grey, 0, y, .034, w, .107, .148);
      box(f, tile, 0, .21, .022, w, .127, .084);
    }

    // Street-level shop bays are closed. A shallow painted tailoring
    // window recalls the 2024 wall art without treating it as a real shop.
    function paintedBay(f: Face, x: number) {
      box(f, brick, x, 1.77, .016, 3.28, 3.225, .053);
      const arch: Plan = [[x - 1.26,.29],[x + 1.26,.29]];
      for (let j = 0; j <= 16; j++) arch.push([x + 1.26 * Math.cos(j * Math.PI / 16), 2.527 + .569 * Math.sin(j * Math.PI / 16)]);
      panelShape(f, wall, arch, .039, .01);
      box(f, teal, x, 1.588, .052, 2.43, 1.705, .012);
      for (const s of pair) {
        box(f, wood, x + s * .939, 1.579, .06, .466, 1.71, .012);
        for (let j = 0; j < 11; j++) box(f, brick, x + s * .939, .853 + j * .146, .067, .36, .092, .009);
        box(f, iron, x + s * .568, .934, .073, .04, .321, .012);
      }
      box(f, wall, x, 1.55, .063, 1.265, 1.56, .016);
      box(f, iron, x, 1.124, .073, 1.671, .079, .011);
      panelShape(f, iron, [[x-.44,1.21],[x-.44,1.51],[x+.428,1.51],[x+.428,1.137],
        [x+.138,1.137],[x+.125,1.384],[x-.35,1.384],[x-.365,1.21]], .069, .018);
      box(f, iron, x - .404, 1.218, .075, .017, .102, .016);
      box(f, iron, x - .073, 1.565, .074, .048, .122, .015);
      box(f, brick, x - .073, 1.577, .08, .089, .061, .021);
      onFace(g, f, new THREE.TorusGeometry(.103, .018, 5, 14).translate(x+.481,1.441,.078), iron);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI / 5;
        g.beam(f(x + .96 * Math.cos(a), 2.527 + .406 * Math.sin(a), .049),
          f(x + 1.11 * Math.cos(a), 2.527 + .502 * Math.sin(a), .049), .023, wood);
      }
      box(f, grey, x, 3.339, .068, 3.433, .105, .174);
    }

    function drain(f: Face, x: number) {
      const line = (y: number, d: number, y2: number, d2: number) =>
        g.beam(f(x, y, d), f(x, y2, d2), .101, iron, .101, true);
      line(.117, .097, 3.181, .097);
      line(3.15, .097, 3.454, .567);
      line(3.416, .567, 7.126, .567);
      for (const y of [.37, 1.72, 2.968, 3.84, 5.41, 6.714]) {
        const d = y < 3 ? .097 : .567;
        box(f, iron, x, y, d - .06, .159, .057, .149);
        g.beam(f(x, y - .031, d), f(x, y + .032, d), .126, grey, .126, true);
      }
    }
    function condenser(f: Face, x: number, y: number) {
      for (const s of pair) {
        box(f, iron, x + s * .315, y - .296, .204, .042, .047, .452);
        g.beam(f(x + s * .315, y - .482, -.012), f(x + s * .315, y - .29, .359), .036, iron);
      }
      box(f, wall, x, y, .221, .866, .557, .344);
      onFace(g, f, new THREE.CylinderGeometry(.224, .224, .033, 20)
        .rotateX(Math.PI / 2).translate(x - .119, y, .399), iron);
      for (let j = -6; j <= 6; j++) {
        box(f, grey, x - .119, y + j * .032, .416, 2 * Math.sqrt(.049 - (j * .032) ** 2), .013, .014);
      }
      box(f, grey, x + .228, y, .396, .012, .553, .023);
      box(f, teal, x + .327, y + .163, .395, .128, .052, .019);
      g.beam(f(x - .428, y, .176), f(x - .578, y, .176), .036, wall, .036, true);
      g.beam(f(x - .571, y, .176), f(x - .571, 3.417, .176), .036, wall, .036, true);
    }

    for (const i of [2, 3]) {
      const f = face(i), w = size(i), pitch = w / 3;
      const lower: Opening[] = [], upper: Opening[] = [];
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * pitch;
        if (i === 2 && !j) paintedBay(f, x + .272);
        else if (j === 1) lower.push({ x, w: 1.51, low: .195, high: 2.91, panes: 0 });
        else lower.push({ x, w: 2.408, low: 1.327, high: 2.785, panes: 4, warm: i === 3 && j === 2 });
        upper.push({ x: x + (i === 2 && !j ? .375 : 0), w: j === 1 ? 2.744 : 2.192, low: 4.293,
          high: 6.529, panes: j === 1 ? 5 : 4, warm: (i + j) % 2 === 0 });
      }
      elevation(f, w, .14, 3.455, 0, wall, lower);
      // The weatherboarded upper floor overhangs the curve of the road.
      const start = i === 2 ? .54 : .077;
      const end = i === 2 ? .077 : .018;
      const middle = (start - end) / 2, run = w - start - end;
      const loft: Face = (x, y, d) => f(x + middle, y, d);
      elevation(loft, run, 3.476, 7.121, .468, wood, upper.map(o => ({ ...o, x: o.x - middle })));
      for (const s of pair) box(loft, wood, s * (run - .067) / 2, 5.29, .206, .134, 3.64, .541);
      for (const [y, h, d, mat] of [[3.487,.194,.534,tile],[6.99,.186,.582,wood],[7.142,.141,.674,tile]] as const) {
        box(loft, mat, 0, y, d / 2 - .023, run + .054, h, d + .101);
      }
      const studs = Math.floor(run / .182);
      for (let j = 1; j < studs; j++) {
        const x = run * (j / studs - .5);
        for (const [h, rise] of [[3.848,.561],[6.767,.282]]) sheet(loft, tile, x, h, .478, .021, rise);
      }
      for (let j = 0; j < 10; j++) {
        const x = run * ((j + .5) / 10 - .5);
        g.beam(loft(x, 3.13, -.022), loft(x, 3.444, .46), .092, wood);
      }
      box(f, wall, 0, 5.351, -.067, w, 3.682, .095);
      drain(f, i === 2 ? w / 2 - .148 : w / 2 - .294);
      if (i === 2) {
        drain(f, -w / 2 + .621);
        condenser(f, 1.862, 2.568);
      }
    }

    // The arch straddles the service lane. Its eastern spring dies into
    // the existing wall opposite (way/1371845611). Only the western jamb
    // bears on this parcel. Keep the mapped passage open under the arch.
    const x0 = width + 1.958;
    const gate: Face = (x, y, d = 0) => axis(x0 - x, y, -14.765 - d);
    const radius = 1.965, spring = 3.187, rise = 1.534, archN = 22;
    const voussoir = (i: number, h: number): Point => {
      const a = Math.PI * i / archN;
      return [(radius + h) * Math.cos(a), spring + (rise + h) * Math.sin(a)];
    };
    const soffit: Plan = Array.from({ length: archN + 1 }, (_, i) => voussoir(i, 0));
    panelShape(gate, wall, [...soffit, [-2.047,spring], [-2.047,5.817], [2.493,5.817], [2.493,spring]], -1.907, 1.913);
    box(gate, brick, 2.233, 1.585, -.498, .555, 3.214, 1.377);
    box(gate, grey, 2.233, .186, -.132, .594, .42, .723);
    box(gate, wall, 2.222, 1.621, .194, .333, 2.387, .034);
    for (const s of pair) {
      box(gate, grey, s * 2.085, 3.105, -.833, .528, .169, 2.158);
      box(gate, brick, s * 2.128, 3.225, -.13, .576, .117, .804);
      box(gate, brick, s * 2.113, 5.604, .031, .459, 4.691, .357);
      for (let i = 0; i < 16; i++) box(gate, wall, s * 2.113, 3.489 + i * .284, .214, .464, .022, .026);
    }
    for (let i = 0; i < archN; i++) {
      const a = i + .024, b = i + .976, h = i === 10 || i === 11 ? .398 : .319;
      panelShape(gate, brick, [voussoir(a,-.015), voussoir(a,h), voussoir(b,h), voussoir(b,-.015)], -.114, .285);
      panelShape(gate, grey, [voussoir(i,.303), voussoir(i,.361), voussoir(i+1,.361), voussoir(i+1,.303)], -.01, .094);
    }
    box(gate, wall, 0, 5.434, .019, 2.362, .78, .116);
    span(gate, wood, 0, 5.434, .071, 2.385, .788, .053);
    // The local sign font lacks 晋 and 阳. Trace the three short block
    // inscriptions as metal strokes, preserving the 2017 left-to-right order.
    const glyphs = [
      [[0,1,10,1],[3.5,1,3.5,5],[6.5,1,6.5,5],[.8,2.1,2.2,4.2],[9.3,2.1,7.9,4.2],[0,5,10,5],
        [1.7,6.5,8.3,6.5],[1.7,6.3,1.7,10.7],[8.3,6.3,8.3,10.7],[1.7,8.5,8.3,8.5],[1.7,10.5,8.3,10.5]],
      [[.8,1,.8,11],[.7,1,3.8,1],[3.8,1,2.3,4.8],[2.3,4.8,3.8,6.8],[3.8,6.8,3.5,8.3],[3.5,8.3,1.9,8.3],
        [5.4,1.5,9.8,1.5],[5.4,1.2,5.4,10.5],[9.8,1.2,9.8,10.5],[5.4,5.7,9.8,5.7],[5.4,10.1,9.8,10.1]],
      [[1.3,1,8.7,1],[1.3,.8,1.3,6.4],[8.7,.8,8.7,6.4],[1.3,3.5,8.7,3.5],[1.3,6.1,8.7,6.1],
        [5,1,5,10.5],[.6,8.4,9.4,8.4],[0,10.6,10,10.6]],
    ];
    glyphs.forEach((strokes, j) => {
      const at = (x: number, y: number) => gate((j - 1) * .681 + (x - 5) * .046, 5.692 - y * .046, .091);
      for (const [x, y, u, v] of strokes) g.beam(at(x, y), at(u, v), .05, iron);
    });
    elevation(gate, 4.103, 5.813, 7.951, .001, wall, [{ x: 0, low: 5.993, high: 7.581, w: 1.571, panes: 3 }]);
    // A narrow timber outer casement swings out at the right-hand hinge.
    const angle = -1.07;
    const casement: Face = (x, y, d = 0) => gate(.754 + Math.cos(angle) * x - Math.sin(angle) * d, y,
      .032 + Math.sin(angle) * x + Math.cos(angle) * d);
    span(casement, wood, -.241, 6.786, 0, .504, 1.508, .056);
    for (const y of [6.53, 7.104]) box(casement, wood, -.241, y, 0, .397, .037, .051);
    for (const y of [6.185, 7.376]) box(gate, iron, .75, y, -.019, .074, .127, .196);
    sheet(casement, pane, -.241, 6.786, 0, .411, 1.439);
    box(gate, wall, 0, 6.878, -1.789, 4.109, 2.147, .251);
    for (const s of pair) box(gate, brick, s * 1.992, 6.878, -.892, .152, 2.144, 1.73);
    box(gate, grey, 0, 7.984, -.83, 4.801, .188, 2.419);
    box(gate, tile, 0, 8.112, -.854, 4.877, .11, 2.513);

    // Two slopes over the rectangular rear range. The front wedge has a
    // shallow lead-lined return following the bend in the street.
    const ridge = -4.49, riseY = 2.43, half = 4.681;
    const slope = Math.atan2(riseY, half), run = Math.hypot(riseY, half);
    for (const s of pair) {
      const pitch = s * slope;
      const roof = new THREE.BoxGeometry(width + .305, .169, run + .054).rotateX(pitch);
      onFace(g, axis, roof.translate(width / 2, 8.326, ridge + s * half / 2), tile);
      for (let j = 1; j < 15; j++) {
        const t = j / 15;
        box(axis, tile, width / 2, 9.645 - riseY * t, ridge + s * half * t, width + .338, .063, .085);
      }
      box(axis, iron, width / 2, 7.169, ridge + s * half, width + .327, .13, .112);
    }
    for (const s of pair) {
      const end: Face = (x, y, d = 0) => axis(s < 0 ? -d : width + d, y, ridge - s * x);
      panelShape(end, brick, [[-4.61,7.147],[4.61,7.147],[0,9.563]], -.164, .189);
      for (const side of pair) {
        g.beam(end(0,9.626,.089), end(side * half,7.172,.089), .156, grey);
      }
      box(end, iron, 0, 8.069, .04, .833, .708, .084);
      for (let j = 0; j < 5; j++) box(end, wood, 0, 7.831 + .118 * j, .103, .859, .055, .081);
    }
    box(axis, grey, width / 2, 9.59, ridge, width + .396, .168, .264);
    return group();
  },
};
