import * as THREE from 'three';
import { between, block, front, length, onFace, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Specialized, 1888 Puming Road, Dongjiang Sports Park. The opening report
// records the S roof, glazed walls, sign and road bikes on display.
// https://m.fx361.com/news/2023/0530/21944996.html
// Keep the map's 6.4 m solid. Eave sweep, window spacing and the display
// layout are estimates, with the door at the end of footway 1120280730.
const shop = 1120279870;

function eaves(plan: Plan, top: number, roof: Members, dark: Members, light: Members) {
  // Trace the mapped clockwise perimeter, subdividing the long edges.
  // Each ring shares the same stations, including the asymmetric corners.
  const rim = plan.flatMap((a, i) => {
    const b = plan[(i + 1) % plan.length];
    const n = Math.ceil(length(a, b) / 2.2);
    return Array.from({ length: n }, (_, j) => between(a, b, j / n));
  });
  const at = ([x, z]: Point, k: number, drop = 0): Vec3 =>
    [x * k, top + .975 + .63 * Math.sin(z * k * .15) + .09 * Math.sin(x * k * .17) - drop, z * k];
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length];
    let k = .25;
    roof.triangle(at(a, 0), at(a, k), at(b, k));
    for (const r of [.5, .75, 1, 1.066]) {
      roof.quad(at(a, k), at(a, r), at(b, r), at(b, k));
      k = r;
    }
    roof.quad(at(a, k, .21), at(b, k, .21), at(b, k), at(a, k));
    dark.quad(at(a, k, .21), at(a, 1, .21), at(b, 1, .21), at(b, k, .21));
    dark.quad([a[0], top - .07, a[1]], [b[0], top - .07, b[1]], at(b, 1, .21), at(a, 1, .21));
    light.strut(at(a, 1.054, .213), at(b, 1.054, .213), .036);
  });
}

// Two shallow display stands behind the outer glass. Keep the tyres round
// at eye level, with the frame, front fork and crank proud of the spokes.
function cycle(f: Face, x: number, steel: Members, light: Members, dark: Members) {
  const point = (u: number, y: number, d = .14) => f(x + u, y + .78, d);
  const line = (m: Members, a: Point, b: Point, w: number, d = .14) =>
    m.strut(point(...a, d), point(...b, d), w);
  function wheel(u: number, y: number, r: number, w: number, d: number, m: Members, n: number) {
    const polar = (i: number, radius: number) => {
      const a = i * 2 * Math.PI / n;
      return point(u + radius * Math.cos(a), y + radius * Math.sin(a), d);
    };
    for (let i = 0; i < n; ++i) {
      m.quad(polar(i, r), polar(i + 1, r), polar(i + 1, r - w), polar(i, r - w));
      if (r > .2 && i % 2 === 0) {
        steel.triangle(point(u, y, d - .006), polar(i, r - w), polar(i + .135, r - w));
      }
    }
  }
  for (const u of [-.51, .51]) {
    wheel(u, .352, .35, .036, .121, steel, 24);
    wheel(u, .352, .367, .022, .117, dark, 24);
    steel.strut(point(u, -.049, .108), point(u, .352, .108), .022);
    steel.strut(point(u, .352, .093), point(u, .352, .175), .047);
  }
  const hub: Point = [-.51, .352], crank: Point = [-.084, .283];
  const seat: Point = [-.248, .884], head: Point = [.362, .858];
  for (const a of [hub, head, seat]) line(light, crank, a, a === head ? .062 : .044);
  line(light, hub, [-.217, .76], .024);
  line(light, seat, head, .034);
  line(light, [.51, .352], [.335, .949], .037);
  line(steel, seat, [-.281, 1.013], .032);
  line(steel, [-.39, 1.014], [-.167, 1.019], .048);
  line(steel, [.33, .938], [.503, .96], .036);
  line(steel, [.503, .96], [.532, .831], .035);
  line(steel, [.532, .831], [.438, .767], .035);
  wheel(...crank, .105, .023, .175, steel, 12);
  line(steel, crank, [.022, .153], .032, .179);
  line(steel, [-.004, .153], [.077, .153], .024, .181);
  line(steel, [-.98, -.035], [.98, -.035], .052, .124);
  for (const u of [-.8, .8]) steel.strut(point(u, -.035, -.01), point(u, -.035, .158), .047);
}

export const nanpuFinish: ShanghaiSite = {
  key: 'nanpuFinish', ways: [], requires: [shop],
  build(lots, material, font) {
    const site = block('Nanpu east bank cycle flagship', [475.5, 5063.3], lots, material);
    const { finish, g } = site;
    const plan = site.outline(shop);
    const top = lots.get('way/' + shop)!.height!;
    const steel = new Members(g, finish('folded aluminium', 0xd7d9d6, .43, .37, .137));
    const dark = new Members(g, finish('graphite reveals', 0x23323b, .29, .41, .095));
    const glass = new Members(g, architecturalGlass(finish('showroom glass', 0x9bbac8, .13, .16)));
    const light = new Members(g, finish('opal lettering', 0xffedd3, .09, .33, .83));
    eaves(plan, top, steel, dark, light);
    plan.forEach((a, i) => {
      const b = plan[(i + 1) % plan.length], f = front(b, a), w = length(a, b);
      const entry = i === 1, window = i === 2;
      const bays = entry ? 2 : window ? 3 : Math.ceil(w / 2.33);
      const step = w / bays;
      const left = -w / 2, right = w / 2;
      // Only the bike display needs a deep cavity. Return its north end
      // to the shallow entrance jamb at the mapped end of the footpath.
      const gap = window ? .236 : .064;
      const start = window ? left + .191 : left;
      dark.quad(f(left, .053, .017), f(right, .053, .017), f(right, top, .017), f(left, top, .017));
      glass.quad(f(start, .126, gap), f(right, .126, gap), f(right, top - .099, gap), f(start, top - .099, gap));
      if (window) {
        steel.quad(f(left, .055, .064), f(start, .055, gap), f(start, top - .077, gap), f(left, top - .077, .064));
      }
      for (const h of [.14, 3.46, top - .081]) {
        panel(g, f, [right - start, h === .14 ? .22 : .097, gap + .048],
          [(start + right) / 2, h, gap / 2], dark.material);
      }
      for (let j = 0; j <= bays; j++) {
        const u = j === 0 ? start : left + step * j;
        panel(g, f, [j === 0 || j === bays ? .089 : .052, top - .175, gap + .035],
          [u, top / 2 + .066, gap / 2], steel.material);
      }
      if (entry) {
        for (const side of [-1, 1]) {
          const x = side * .152;
          panel(g, f, [.038, 1.008, .055], [x, 1.324, gap + .094], steel.material);
          for (const y of [.921, 1.727]) panel(g, f, [.047, .048, .125], [x, y, gap + .051], steel.material);
        }
      }
      if (window) {
        for (const u of [-step, step]) cycle(f, u, steel, light, dark);
        panel(g, f, [w - .131, 1.174, .132], [0, 4.967, gap + .061], dark.material);
        const letters = new THREE.ExtrudeGeometry(font.generateShapes('SPECIALIZED', 1),
          { depth: .038, curveSegments: 2, bevelEnabled: false });
        // Back caps are entirely embedded in the fascia.
        const normals = letters.getAttribute('normal');
        const exposed: number[] = [];
        for (let j = 0; j < normals.count; j += 3) {
          if (normals.getZ(j) > -.99) exposed.push(j, j + 1, j + 2);
        }
        letters.setIndex(exposed);
        letters.computeBoundingBox();
        const size = letters.boundingBox!.getSize(new THREE.Vector3());
        letters.center().scale(6.474 / size.x, .692 / size.y, 1);
        letters.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, .248, 0, 0, 0));
        letters.translate(0, 4.967, gap + .127);
        onFace(g, f, letters, light.material);
      }
    });
    for (const batch of [steel, dark, glass, light]) batch.flush();
    return site.group();
  },
};
