import { ShapeGeometry } from 'three';
import { between, block, front, length, offsetPoint, panel, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { shanghaiShape } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Hongyi Investment Building, 155 Yincheng Road. Separate west building,
// not the taller Industrial Bank tower or its eastern annex.
// https://www.openstreetmap.org/way/959022795
// https://m.urlou.com/show.php?itemid=3384  seven floors, 4.5 m typical
// https://www.taolouwang.cn/building/2343/  address and storey count
// https://www.blissoffice.com.cn/uploads/images/20190829/1567044157985973.jpg
// https://www.blissoffice.com.cn/uploads/images/20190829/1567044129433906.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214201/439103
// North elevation: 28 modules, unshaded upper corner, recessed entrance.
// Estimate the lobby and screen heights, service court and other elevations.
const way = 959022795;
const lobby = 8.56, pitch = 4.5, roof = lobby + 6 * pitch;
const parapet = roof + 8.94, bays = 28, corner = 20;

export const bankAE02: ShanghaiSite = {
  key: 'bankAE02',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Hongyi Yincheng', [883, 962], lots, material);
    const plan = outline(way);
    if (plan.length !== 4 || Math.abs(length(plan[0], plan[3]) - 41.604) > .01 ||
      Math.abs(length(plan[1], plan[0]) - 40.703) > .01) {
      throw new Error('Check Hongyi facade orientation at the west edge of the bank plaza');
    }
    const pearl = finish('satin silver fins', 0xd8d7ce, .324, .465, .051);
    const zinc = finish('brushed returns', 0x8a969e, .545, .422, .036);
    const shade = finish('shadow joints', 0x1b2934, .213, .47, .015);
    const apron = finish('blue spandrels', 0x364e5a, .294, .321, .022);
    const sea = curtain(finish('teal glazing', 0x254858, .384, .232, .012), 'laminate');
    const slate = curtain(finish('blue vision panels', 0x405e74, .377, .251, .024), 'laminate');
    const silver = curtain(finish('sky and blinds', 0x718998, .335, .268, .032), 'laminate');
    const amber = curtain(finish('lit suites', 0xcab997, .168, .359, 1.172), 'laminate');
    const white = curtain(finish('office lights', 0xacc1c9, .204, .36, .797), 'laminate');
    type Finish = typeof pearl;
    const materials = new Map<Finish, Members>();
    function surface(m: Finish) {
      let mesh = materials.get(m);
      if (!mesh) {
        mesh = new Members(g, m);
        materials.set(m, mesh);
      }
      return mesh;
    }
    const edge = (i: number) => front(plan[(i + 1) % 4], plan[i]);
    const box = (f: Face, x: number, y: number, d: number, w: number, h: number, depth: number, m: Finish) =>
      panel(g, f, [w, h, depth], [x, y, d], m);
    function panelFace(f: Face, a: number, b: number, y: number, top: number, depth: number,
      m: Finish, u = 0, v = 0) {
      surface(m).quad(f(b, y, depth), f(b, top, depth), f(a, top, depth), f(a, y, depth),
        u + 1, v, u, v + 1);
    }
    function shelf(f: Face, a: number, b: number, y: number, d: number, out: number, m: Finish) {
      surface(m).quad(f(a, y, d), f(a, y, out), f(b, y, out), f(b, y, d));
    }

    // Each projecting blade has two narrow folded edges with a satin
    // centre. The glass meets the backs of the blades at the survey line.
    function fin(f: Face, x: number, width: number, low: number, top: number) {
      const a = x - width / 2, b = x + width / 2;
      const trim = .043;
      const p = (u: number, d: number) => [u, d] as const;
      const section = [p(a, 0), p(a, .481), p(a + trim, .537), p(b - trim, .537), p(b, .481), p(b, 0)];
      for (let j = 1; j < section.length; j++) {
        const [s, d] = section[j - 1], [t, e] = section[j];
        surface(j === 3 ? pearl : zinc).quad(f(s, low, d), f(t, low, e), f(t, top, e), f(s, top, d));
      }
    }

    function suite(edgeIndex: number, bay: number, level: number) {
      const unit = Math.floor((bay + edgeIndex) / 4);
      const n = Math.sin(edgeIndex * 5.13 + level * 8.71 + unit * 13.84) * 16453.71;
      const t = n - Math.floor(n);
      const blind = (level * 11 + bay * 7 + edgeIndex * 3) % 29;
      if (blind < 3) return silver;
      if (t < .17) return amber;
      if (t < .304) return white;
      return (level + bay * 5 + unit) % 7 < 5 ? slate : sea;
    }

    // Recessed double doors facing the plaza between the towers. The
    // entrance consumes five modules below the transom, with a thin
    // dark canopy, glazed sidelights and projecting pull handles.
    function entrance(f: Face, a: number, b: number) {
      const centre = (a + b) / 2, span = b - a, d = -1.102;
      const jamb = surface(shade);
      jamb.quad(f(a, -.421), f(a, -.421, d), f(a, 3.571, d), f(a, 3.571));
      jamb.quad(f(b, -.421, d), f(b, -.421), f(b, 3.571), f(b, 3.571, d));
      shelf(f, a, b, 3.571, 0, d, zinc);
      for (let j = 0; j < 6; j++) {
        const u = a + j * span / 6, v = u + span / 6;
        panelFace(f, u, v, -.421, .215, d, shade);
        panelFace(f, u, v, .215, 2.922, d, j < 2 || j > 3 ? sea : slate, j, 0);
        panelFace(f, u, v, 2.922, 3.571, d, white, j, 1);
        box(f, u, 1.821, d + .03, .081, 3.364, .129, zinc);
      }
      box(f, b, 1.822, d + .029, .08, 3.369, .131, zinc);
      box(f, centre, 2.921, d + .053, span - .047, .105, .183, shade);
      for (const hand of [-1, 1]) {
        for (const h of [.799, 1.797]) box(f, centre + hand * .186, h, d + .093, .041, .043, .23, pearl);
        box(f, centre + hand * .186, 1.296, d + .208, .048, 1.159, .06, pearl);
        box(f, centre + hand * (span / 2 - .199), 1.865, 2.559, .154, 3.454, .137, zinc);
      }
      box(f, centre, 3.587, 1.31, span + .518, .217, 3.209, shade);
      box(f, centre, 3.706, 1.321, span + .649, .061, 3.287, zinc);
      for (const x of [-.36, 0, .36]) box(f, centre + x * span, 3.464, 1.592, span * .22, .051, .194, amber);
      for (let j = 0; j < 3; j++) {
        const top = .191 - j * .163, bottom = -.428 - .009 * j;
        box(f, centre, (top + bottom) / 2, 1.044 + j * .168, span + .135 + j * .196,
          top - bottom, 4.471 + .318 * j, zinc);
      }
    }

    for (let i = 0; i < 4; i++) {
      const f = edge(i), width = length(plan[i], plan[(i + 1) % 4]), step = width / bays;
      const end = width / 2;
      const position = (j: number) => j * step - end;
      const doorway = i === 3;
      const clear = (j: number) => (i === 3 && j >= corner) || (i === 0 && j < bays - corner);
      if (doorway) entrance(f, position(11), position(16));
      for (let j = 0; j < bays; j++) {
        const a = position(j), b = position(j + 1), u = i * bays + j;
        const door = doorway && j >= 11 && j < 16;
        const screen = clear(j);
        if (!door) panelFace(f, a, b, -.421, 3.571, 0, sea, u, 0);
        panelFace(f, a, b, 3.571, 3.689, 0, shade);
        panelFace(f, a, b, 3.689, 6.208, 0, door ? white : sea, u, 1);
        panelFace(f, a, b, 6.208, 6.293, 0, shade);
        panelFace(f, a, b, 6.293, lobby, 0, slate, u, 2);

        // Six standard floors above the full-height lobby. Slab bands and
        // glass are adjacent surfaces, without a second wall behind them.
        for (let k = 0; k < 6; k++) {
          const h = lobby + k * pitch;
          panelFace(f, a, b, h, h + .093, 0, shade);
          panelFace(f, a, b, h + .093, h + 1.198, 0, apron);
          panelFace(f, a, b, h + 1.198, h + pitch, 0, suite(i, j, k), u, 3 + k);
        }
        for (let k = 0; k < 2; k++) {
          const h = roof + k * (parapet - roof) / 2;
          panelFace(f, a, b, h, h + .105, 0, shade);
          panelFace(f, a, b, h + .105, h + (parapet - roof) / 2, 0,
            screen ? silver : k ? slate : apron, u, k + 9);
        }
        const shorter = j > 0 && screen && clear(j - 1);
        if (j) fin(f, a, .484, door && j !== 11 ? 3.599 : -.417, shorter ? roof + .071 : parapet + .041);
        if (shorter) box(f, a, (roof + parapet) / 2, .013, .066, parapet - roof, .084, shade);
      }
      // The expansion joints are visible across the pale folded covers
      // at every slab. The unshaded corner has a finer transom halfway up
      // each of the two glazing panels instead.
      for (let j = 0; j < 6; j++) {
        box(f, 0, lobby + pitch * j + .054, .516, width - 2 * step + .416, .049, .063, shade);
      }
      if (i === 0 || i === 3) {
        const x = (i === 3 ? 1 : -1) * (end - (bays - corner) * step / 2);
        for (const level of [.25, .75]) {
          box(f, x, roof + (parapet - roof) * level, .019, step * (bays - corner) - .127, .059, .091, zinc);
        }
      }
      box(f, -end + .083, (parapet - .407) / 2, .052, .172, parapet + .407, .162, zinc);
    }
    // Miter the long roof caps and the return beneath the clear glass.
    const loop = [plan[3], ...plan, plan[0]];
    const rim = (d: number) => plan.map((_, i) => offsetPoint(loop, i + 1, d));
    g.extrude({ points: rim(.631), holes: [rim(-.105)] }, parapet + .007, .178, pearl);
    g.extrude({ points: rim(-.013), holes: [rim(-.304)] }, parapet - .571, .709, shade);
    const bend = [between(plan[3], plan[0], corner / bays), plan[0], between(plan[0], plan[1], 1 - corner / bays)];
    const strip = (d: number, trim = 0) => bend.map((_, i) => {
      const p = offsetPoint(bend, i, d);
      return i === 1 ? p : between(p, offsetPoint(bend, 1, d), trim);
    });
    g.extrude({ points: [...strip(.644), ...strip(-.081).reverse()] }, roof + .041, .183, zinc);
    g.extrude({ points: [...strip(.553, .004), ...strip(-.073, .004).reverse()] }, roof - .091, .154, shade);

    const foot: Plan = plan.map(([x, z]) => [x, -z]);
    g.add(new ShapeGeometry(shanghaiShape({ points: foot })).rotateX(Math.PI / 2), shade, [0, -.421, 0]);
    g.add(new ShapeGeometry(shanghaiShape({ points: plan })).rotateX(-Math.PI / 2), shade, [0, parapet - .465, 0]);
    // The roof photograph shows an inset perimeter walk and an east-west
    // service trench. Leave the plant below the visible top of the screen.
    const south = edge(1);
    const roofBox = (x: number, z: number, w: number, d: number, top: number, m: Finish, low = parapet - .532) => {
      box(south, x, (low + top) / 2, z - 20.354, w, top - low, d, m);
    };
    for (const sign of [-1, 1]) {
      roofBox(0, sign * 17.399, 35.607, .425, parapet - .102, zinc);
      roofBox(sign * 17.769, 0, .448, 34.274, parapet - .121, zinc);
      roofBox(0, sign * 10.722, 27.814, 9.916, parapet - .198, apron);
      for (let j = -5; j <= 5; j++) {
        roofBox(j * 2.597, sign * 10.722, .127, 10.241, parapet - .126, zinc, parapet - .23);
      }
    }
    for (let j = 0; j < 5; j++) {
      const x = -10.88 + j * 5.453;
      roofBox(x, 0, 4.254, 4.703, parapet - .073, zinc);
      for (let k = -2; k <= 2; k++) roofBox(x, k * .764, 3.832, .302, parapet - .028, shade, parapet - .116);
    }
    for (const mesh of materials.values()) mesh.flush();
    return group();
  },
};
