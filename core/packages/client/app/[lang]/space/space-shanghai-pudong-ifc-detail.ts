import * as THREE from 'three';
import { between, block, front, length, onFace, panel, type Face, type Plan } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import { arcadePlan, origin } from './space-shanghai-ifc-arcade-plan';
import { ifcDoors } from './space-shanghai-ifc-arcade-portals';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Shanghai IFC public gardens and courts: https://pcparch.com/work/shanghai-ifc
// The r2 forecourt study used world-space boxes. Fit the planting and metalwork
// to the mall's existing paved aprons instead. Sizes and counts are estimates.
export const ifcDetail: ShanghaiSite = {
  key: 'ifcDetail',
  ways: [],
  requires: [526005642, 164968677],
  build(lots, material) {
    const { g, outline, finish, group } = block('Shanghai IFC mall entrance gardens', origin, lots, material);
    const { west, east } = arcadePlan(outline(526005642));
    const westGrade = .096, eastGrade = .086;
    const stone = finish('limestone', 0xcac3b0, .039, .671, .162);
    const recess = finish('recesses', 0x423627, .393, .452, .078);
    const leaves = finish('boxwood', 0x3f6a43, .012, .88, .03);
    const steel = finish('brushed steel', 0xadaeaa, .632, .24, .146);
    const warm = finish('marker lights', 0xffd19e, .057, .324, .758);

    function bed(face: Face, grade: number, u: number, d: number, width: number, depth: number) {
      panel(g, face, [width - .16, .11, depth - .16], [u, grade + .044, d], recess);
      panel(g, face, [width, .29, depth], [u, grade + .23, d], stone);
      panel(g, face, [width - .21, .045, depth - .21], [u, grade + .39, d], recess);
      const count = Math.round(width / .56), pitch = (width - .32) / count;
      for (let i = 0; i < count; i++) {
        const x = u + (i + .5 - count / 2) * pitch;
        const shrub = new THREE.IcosahedronGeometry(1)
          .scale(pitch * .91, .31 + .035 * (i % 3), (depth - .22) * .55)
          .translate(x, grade + .53, d);
        onFace(g, face, shrub, leaves);
      }
    }

    // Leave a joint at the bend of the west facade. The cross ties sit
    // just below the longitudinal bars, including across the open bay.
    function drain(face: Face, grade: number, halfSpan: number, d: number) {
      for (const side of [-1, 1]) {
        const span = halfSpan - .004, u = side * (halfSpan - span / 2);
        panel(g, face, [span, .017, .139], [u, grade - .006, d], recess);
        for (let i = -2; i <= 2; i++) {
          panel(g, face, [span, .014, .016], [u, grade + .001, d + i * .031], steel);
        }
        for (let x = .36; x < halfSpan; x += .72) {
          panel(g, face, [.032, .011, .12], [side * x, grade, d], steel);
        }
      }
    }

    for (const side of [-1, 1]) {
      bed(west, westGrade, side * 12.65, 5.1, 3.52, 1.42);
      // Service road 964446773 curves close to the east doors. Keep the
      // narrower beds at the jambs and retain the existing kerb bollards.
      bed(east, eastGrade, side * 9.33, 1.15, 1.92, 1.03);
      for (const u of [4.3, 7.25]) {
        const at = (h: number) => west(side * u, westGrade + h, 7.23);
        g.add(new THREE.CylinderGeometry(.086, .105, .76, 12), steel, at(.37));
        g.add(new THREE.CylinderGeometry(.078, .078, .069, 12), warm, at(.78));
        g.add(new THREE.CylinderGeometry(.084, .087, .042, 12), steel, at(.832));
      }
    }
    drain(west, westGrade, ifcDoors.west.pitch * 2.5, 6.02);
    drain(east, eastGrade, ifcDoors.east.pitch * 3, .71);
    return group();
  },
};

// The architect's close view shows the silver verticals continuing over
// both black bands. Keep the five blades, head rails and deeper stiffeners
// in ifcNorth / ifcSouth. Only the four river-facing facets are in scope.
// https://pcparch.com/work/shanghai-ifc
function serviceScreens(ring: Plan, north: boolean, metal: Members) {
  // Section of tower() through the existing double plant floors. Only
  // these five corners are needed, in the same frame as the mall.
  const section = (y: number) => {
    const t = (y - 10) / ((north ? 245.87 : 237.12) - 10);
    const [, , p2, p3, p4, p5, p6, p7, p8] = ring;
    return north ? [
      between(p4, between(p5, p6, .141), .175 * t), between(p5, p6, .141 * (1 - t)),
      p6, between(p7, p8, .562 * (1 - t)), p8,
    ] : [
      p2, p3, between(p4, p5, .533 * (1 - t)), p5, between(between(p6, p5, .13), p5, .213 * t),
    ];
  };
  const divisions = north ? [12, 9, 14, 10] : [16, 14, 8, 16];
  for (const [lo, hi] of [[97.38, 107.32], [177.72, 187.44]]) {
    for (const row of [.25, .75]) {
      const y = lo + (hi - lo) * row, points = section(y);
      for (let i = 0; i < 4; i++) {
        const a = points[i], b = points[i + 1], w = length(a, b), face = front(b, a);
        const n = divisions[i], margin = w > 13 ? 2 : 1;
        const stiffened = i % 2 === (north ? 0 : 1);
        for (let j = margin; j <= n - margin; j++) {
          if (stiffened && (j % 3 === 0 || j === n - 1)) continue;
          // Folded channels seat on the old 498.5 mm blade tips.
          const u = (j / n - .5) * w, width = j === margin || j === n - margin ? .058 : .038;
          const foot = y - 1.864, head = y + 1.864;
          const rib = (x: number, d: number) => [face(u + x, foot, d), face(u + x, head, d)] as const;
          const edges = [rib(-width, .37), rib(-width, .554), rib(width, .554), rib(width, .37)];
          for (let k = 1; k < edges.length; k++)
            metal.quad(edges[k - 1][0], edges[k][0], edges[k][1], edges[k - 1][1]);
          metal.quad(edges[0][1], edges[1][1], edges[2][1], edges[3][1]);
          metal.quad(edges[3][0], edges[2][0], edges[1][0], edges[0][0]);
        }
      }
    }
  }
}

function galleryFinishes({ g, finish }: ReturnType<typeof block>) {
  const fabric = finish('cafe canvas', 0x906240, .041, .886, .094);
  fabric.side = THREE.DoubleSide;
  return {
    steel: new Members(g, finish('brushed aluminium', 0xb5bcc1, .546, .272, .166)),
    pale: new Members(g, finish('enamel trusses', 0xe5dfcd, .192, .415, .462)),
    shade: new Members(g, finish('terrace bronze', 0x49372d, .287, .502, .056)),
    warm: new Members(g, finish('railing lamps', 0xffdb9f, .046, .311, 1.47)),
    clear: new Members(g, architecturalGlass(finish('inclined glass', 0x93b8ba, .36, .165, .001))),
    fabric: new Members(g, fabric),
    green: new Members(g, plantMaterial(finish('potted privet', 0x597744, .014, .882, .043))),
  };
}
type GalleryFinishes = ReturnType<typeof galleryFinishes>;

// The terrace is on L4, below the existing L5 garden. The night view has
// a centre pane, twelve on either side and a distinct fold under the truss.
// https://www.ricardolight.com/ifc-mall-shanghai-zh
// https://www.mortons.com/location/mortons-the-steakhouse-shanghai/
function galleryFront(ring: Plan, { steel, pale, shade, warm, clear }: GalleryFinishes) {
  const { west } = arcadePlan(ring);
  const [x, z] = ring[3];
  // Circular fit through the sill centre and stations +/-21.5 m along
  // the original faceted plan. The rear of the deck follows the old wall.
  const r = 52.047, a = 1.068516;
  const arc: Face = (u, y, d = 0) => [
    x + (r - d) * Math.cos(a + u / r) - r * Math.cos(a), y,
    z + (r - d) * Math.sin(a + u / r) - r * Math.sin(a),
  ];
  const width = 41.72, bays = 25;
  const bay = (i: number) => width * (i / bays - .5);
  // Hold the fold at the existing L3 steel band. A lower projecting
  // chord cuts across the shop sign in the elevated IFC preset.
  const sillAt = (u: number) => arc(u * 44.84 / width, 11.733, 6.733);
  const lines = (i: number) => {
    const u = bay(i);
    const sill = sillAt(u), head = arc(u, 16.98, 4.65);
    const pane = (t: number): Vec3 => [
      sill[0] + t * (head[0] - sill[0]), sill[1] + t * (head[1] - sill[1]),
      sill[2] + t * (head[2] - sill[2]),
    ];
    return {
      sill, head, pane, tape: arc(u, 16.937, 4.534), edge: arc(u, 17.214, 4.65),
      rear: west(u, 17.214, -.135), soffit: west(u, 16.851, -.135),
      rail: arc(u, 17.264, 4.547), top: arc(u, 19.365, 4.547),
    };
  };
  let last = lines(0);
  for (let i = 0; i <= bays; i++) {
    const q = lines(i);
    steel.strut(q.sill, q.head, .093, 4, .176);
    shade.strut(arc(bay(i), 17.207, 4.547), q.top, .039);
    // Saddle clamps across the two intermediate tension wires.
    for (const t of [.436, .531]) {
      const [px, py, pz] = q.pane(t), angle = a + bay(i) / r;
      const clip = (s: number): Vec3 => [px - s * Math.sin(angle), py, pz + s * Math.cos(angle)];
      shade.strut(clip(-.162), clip(.162), .082, 4, .052);
    }
    if (i) {
      clear.quad(last.sill, q.sill, q.head, last.head);
      steel.strut(last.sill, q.sill, .183, 4, .197);
      steel.strut(last.head, q.head, .124);
      for (const t of [.436, .531]) steel.strut(last.pane(t), q.pane(t), .026);
      // Terrace floor, folded fascia and recessed strip under the nosing.
      pale.quad(last.rear, last.edge, q.edge, q.rear);
      pale.quad(last.soffit, q.soffit, q.head, last.head);
      pale.quad(last.head, q.head, q.edge, last.edge);
      warm.strut(last.tape, q.tape, .061, 4, .095);
      clear.quad(last.rail, q.rail, q.top, last.top);
      shade.strut(last.rail, q.rail, .09, 4, .115);
      steel.strut(last.top, q.top, .062);
    }
    last = q;
  }
  for (const i of [0, bays]) {
    const q = lines(i), back = west(bay(i), 11.733, .049);
    clear.quad(q.sill, back, q.soffit, q.head);
    if (i) pale.quad(q.edge, q.head, q.soffit, q.rear);
    else pale.quad(q.rear, q.soffit, q.head, q.edge);
    pale.strut(q.head, q.soffit, .226);
    steel.strut(q.sill, back, .175);
  }
  // Four V pairs behind the inclined glazing. Return their lower chords
  // to the original L3 spandrel, above the existing mark and entry roof.
  for (let i = 0; i < 4; i++) {
    const u = width * ((i + .5) / 4 - .5);
    const joint = arc(u, 11.72, 3.488);
    for (const side of [-1, 1])
      pale.strut(joint, arc(u + side * width / 8, 16.961, 3.898), .578, 4, .68);
    pale.strut(west(u, 11.733, -.052), joint, .627, 4, .464);
    steel.strut(joint, sillAt(u), .204, 4, .258);
    pale.strut(arc(u - width / 8, 11.72, 3.488), arc(u + width / 8, 11.72, 3.488), .341);
  }
  return arc;
}

// Staggered parasol crowns, side arms, planters and lamps seen through
// the tall balustrade. The terrace photo shows the actual two-tier profile.
// https://www.sohu.com/a/251008782_552335
function cafeTerrace(arc: Face, { shade, fabric, warm, green }: GalleryFinishes) {
  const pitch = 41.72 / 25, floor = 17.214;
  for (let i = 0; i <= 12; i++) {
    const u = 2 * pitch * (i - 6);
    const post = (y: number) => arc(u, floor + y, 4.307);
    shade.strut(post(-.014), post(.729), .094);
    warm.strut(post(.693), post(.984), .162, 8);
    shade.strut(post(.974), post(1.038), .192, 8);
    const pot = (y: number) => arc(u, floor + y, 3.883);
    shade.strut(pot(-.014), pot(.412), .416, 8);
    const h = .41 + .077 * Math.cos(i * 3.75);
    // Small radial branch cards, using the same atlas as the roof garden.
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4 + i, d = .18 - .02 * j;
      const leaf = (x: number, y: number) => arc(
        u + d * Math.cos(a) - x * Math.sin(a), floor + .315 + y * (h + .035 * j),
        3.883 + d * Math.sin(a) + x * Math.cos(a),
      );
      green.quad(leaf(-.204, 0), leaf(-.299, 1), leaf(.299, 1), leaf(.204, 0), .002, .995, .445, .005);
    }
    if (i === 12) continue;
    const at = (x: number, y: number, d = 0) => arc(u + pitch + x, floor + y, 3.272 + d);
    const hand = i < 6 ? -1 : 1;
    shade.chain([at(hand, -.01, -.373), at(hand, 1.91, -.373),
      at(hand * .81, 2.268, -.27), at(0, 2.558)], .071);
    shade.strut(at(hand, 1.617, -.373), at(hand * .788, 2.274, -.27), .039);
    // The vent cover is raised above the main roof on a short centre pin.
    shade.strut(at(0, 2.307), at(0, 2.64), .093);
    const rib = (k: number, radius: number, y: number) => {
      const angle = (k + .5) * Math.PI / 4;
      return at(1.41 * radius * Math.cos(angle), y, .985 * radius * Math.sin(angle));
    };
    for (let k = 0; k < 8; k++) {
      fabric.quad(rib(k, 1, 2.096), rib(k + 1, 1, 2.096), rib(k + 1, .286, 2.41), rib(k, .286, 2.41));
      fabric.triangle(rib(k, .37, 2.494), rib(k + 1, .37, 2.494), at(0, 2.614));
      if (k % 2 === 0) shade.strut(at(0, 2.41), rib(k, .326, 2.393), .031);
    }
    shade.strut(at(0, -.01), at(0, .731), .093, 8);
    fabric.quad(at(-.423, .72, -.367), at(-.423, .72, .367),
      at(.423, .72, .367), at(.423, .72, -.367));
  }
}

export const ifcFacadeDetail: ShanghaiSite = {
  key: 'ifcFacadeDetail', ways: [], requires: [423304682, 164968674, 526005642],
  build(lots, material) {
    const site = block('Shanghai IFC western screens and L4 terrace', origin, lots, material);
    const finish = galleryFinishes(site);
    serviceScreens(site.outline(423304682), true, finish.steel);
    serviceScreens(site.outline(164968674), false, finish.steel);
    const arc = galleryFront(site.outline(526005642), finish);
    cafeTerrace(arc, finish);
    for (const members of Object.values(finish)) members.flush();
    return site.group();
  },
};
