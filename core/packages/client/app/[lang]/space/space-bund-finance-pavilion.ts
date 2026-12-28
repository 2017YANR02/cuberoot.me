import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, offsetPoint, ribbon, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { financeAngle, financeOrigin, financeTiers, terraceY } from './space-bund-river-stairs-grade';
import { bundPlazaY } from './space-bund-promenade-grade';
import { heritageFinish } from './space-bund-heritage-finish';
import { plantMaterial } from './space-shanghai-planting';
import { regentGlass } from './space-shanghai-glass';
import labels from './space-shanghai-inscriptions.json';
import { financeTitle } from './space-bund-finance-title';
import { displayFrame, displayRatio, financeFinish } from './space-bund-finance-finish';

type Material = THREE.Material;
type Finish = ReturnType<typeof block>['finish'];
type Kit = ReturnType<typeof finishes>;
const pi = Math.PI, eastLevel = terraceY - bundPlazaY, railTop = 1.89 - bundPlazaY;
const up = new THREE.Vector3(0, 1, 0);
const turn = (a: number) => new THREE.Quaternion().setFromAxisAngle(up, a);
const west = (a: number, r: number, y: number, side = 0): Vec3 =>
  [-r * Math.cos(a) + side * Math.sin(a), y, r * Math.sin(a) + side * Math.cos(a)];
function arc(radius: number, y: number, n = 88, half = pi / 2) {
  return Array.from({ length: n + 1 }, (_, i) => west((i * 2 / n - 1) * half, radius, y));
}
function finishes(finish: Finish) {
  return {
    stone: heritageFinish(finish('terrace paving', 0xb9b8b1, .026, .808, .073), 'paving'),
    radial: financeFinish(finish('radial setts', 0xb3b2ad, .025, .73, .067), 'court'),
    copper: heritageFinish(finish('etched copper', 0x987357, .53, .425, .094), 'bronze'),
    lantern: financeFinish(finish('illuminated shaft', 0xa96a38, .55, .394, .046), 'shaft'),
    champagne: heritageFinish(finish('champagne soffit', 0xc3b09c, .52, .41, .156), 'bronze'),
    bronze: finish('anodised rails', 0x735643, .57, .341, .13),
    silver: finish('glass channels', 0xb2afa6, .59, .35, .104),
    glass: financeFinish(finish('fritted opal screen', 0x9baeb2, .33, .26, .193), 'opal'),
    clear: regentGlass(finish('protective glazing', 0xabc3cf, .15, .152, .001)),
    handrail: finish('glass handrail light', 0xffe1c2, .052, .45, .66),
    letters: finish('illuminated lettering', 0xbea475, .42, .39, 1.75),
    lit: finish('grazing strip', 0xffdfb1, .05, .41, 1.4),
    cool: finish('refrigerated cabinets', 0xe2f0f6, .08, .42, .826),
    shutter: finish('vent channels', 0x282b2b, .53, .526, .026),
    screen: financeFinish(finish('curved LED frieze', 0x565c60, .34, .327, .062), 'screen'),
    navy: finish('blue enamel', 0x415f74, .36, .35, .17),
    olive: finish('olive enamel', 0x596531, .02, .81, .23),
    leaves: plantMaterial(finish('court planting', 0x6a7e43, .01, .88, .007)),
  };
}

// Curved glazing and twisted metal skins need a continuous reflection.
// Share normals within a sheet, keeping a sharp crease at its boundaries.
function sheet(g: CityGeometry, a: Vec3[], b: Vec3[], material: Material, reverse = false, across = 1, width = 1) {
  const xyz: number[] = [], uv: number[] = [], index: number[] = [];
  const stride = across + 1;
  let d = 0;
  for (let i = 0; i < a.length; i++) {
    const from = new THREE.Vector3(...a[i]), to = new THREE.Vector3(...b[i]);
    if (i) d += from.distanceTo(new THREE.Vector3(...a[i - 1]));
    for (let j = 0; j <= across; j++) {
      xyz.push(...from.clone().lerp(to, j / across).toArray());
      uv.push(d / width, j / across);
      if (!i || !j) continue;
      const r = i * stride + j, p = r - stride;
      if (reverse) index.push(p - 1, r - 1, p, p, r - 1, r);
      else index.push(p - 1, p, r - 1, p, r, r - 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  g.add(geo, material);
}

// ECADI 2025. Work in the same shaft-centred grid as the flanking stairs.
// The west canopy hangs from curved steel fins, widening from the existing
// air shaft to the half circle of the public display.
function serviceCourt(g: CityGeometry, m: Kit) {
  const canopy = new THREE.Shape();
  canopy.moveTo(-2.656, .003);
  canopy.lineTo(-3.195, .003);
  canopy.lineTo(-3.195, 1.526);
  canopy.bezierCurveTo(-3.205, 2.219, -4.134, 2.265, -6.625, 2.358);
  canopy.lineTo(-6.625, 2.405);
  canopy.lineTo(-2.656, 2.405);
  canopy.closePath();
  const rib = new THREE.ExtrudeGeometry(canopy, { depth: .089, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, -.0445);
  const count = 12;
  for (let i = 0; i <= count; i++) {
    const a = (i / count - .5) * pi;
    // The two end fins terminate flush with the rear partition.
    g.add(rib.clone(), m.champagne, [i === 0 || i === count ? -.047 : 0, 0, 0], turn(a));
    g.add(new THREE.BoxGeometry(2.742, .019, .047), m.lit, west(a, 4.598, .023), turn(a));
    if (i < count) g.add(new THREE.CylinderGeometry(.057, .045, .027, 12), m.cool, west(a + .5 * pi / count, 4.531, 2.389));
  }
  rib.dispose();
  g.add(new THREE.CylinderGeometry(2.864, 2.864, 2.483, 72), m.bronze, [0, 1.221, 0]);
  ribbon(g, arc(6.669, 2.402), arc(2.859, 2.402), m.champagne);

  // Recessed beverage bays with a dark frame, lit glass, shelf rails
  // and a service door in the centre. No advertising artwork is used.
  for (let i = 1; i <= count; i++) {
    const a = ((i - .5) / count - .5) * pi, q = turn(a);
    const box = (r: number, u: number, y: number, d: number, w: number, h: number, mat: Material) =>
      g.add(new THREE.BoxGeometry(d, h, w), mat, west(a, r, y, u), q);
    box(2.936, 0, 1.094, .218, .684, 2.188, m.shutter);
    if (i === 6 || i === 7 || i === 1 || i === 12) {
      box(3.048, 0, 1.073, .045, .642, 2.083, m.copper);
      box(3.085, 0, 1.395, .03, .46, 1.162, m.navy);
      box(3.12, i % 2 ? -.275 : .275, 1.076, .05, .024, .405, m.silver);
      for (let j = 0; j < 6; ++j) box(3.081, 0, .113 + j * .052, .019, .429, .023, m.shutter);
      continue;
    }
    box(3.056, -.036, 1.217, .045, .469, 1.541, m.cool);
    const front = new THREE.PlaneGeometry(.47, 1.55).rotateY(-pi / 2);
    g.add(front, m.clear, west(a, 3.159, 1.218, -.036), q);
    box(3.076, -.036, 2.045, .051, .479, .052, m.silver);
    box(3.064, .259, 1.328, .041, .069, .227, m.navy);
    box(3.09, .259, 1.421, .014, .054, .029, m.cool);
    box(3.082, 0, .236, .039, .546, .143, m.bronze);
    box(3.104, 0, .264, .014, .454, .038, m.shutter);
    for (let row = 0; row < 6; row++) {
      const y = .508 + row * .247;
      box(3.111, -.036, y, .08, .491, .024, m.silver);
      const bottle = (row + i) % 3 !== 0;
      for (let col = 0; col < 5; col++) {
        const mat = [m.navy, m.bronze, m.silver, m.olive][(row * 3 + (col >> 1) + i) % 4];
        const profile = bottle ? [[.034, 0], [.034, .113], [.016, .142], [.016, .171]]
          : [[.033, 0], [.033, .119], [.028, .127]];
        // Only the front semicircle projects from the backlit shelf.
        const item = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 4, pi, pi);
        g.add(item, mat, west(a, 3.078, y + .012, -.207 + .086 * col), q);
      }
    }
  }
}

function display(g: CityGeometry, m: Kit) {
  const { radius: panel, base, height, lower, upper } = displayFrame;
  const glass = 6.644, top = base + height;
  const sill = base + lower, lintel = top - upper;
  const band = (r: number, y: number, h: number, material: Material) =>
    ribbon(g, arc(r, y + h), arc(r, y), material);
  band(glass, base, lower - .026, m.champagne);
  band(glass, sill - .026, .026, m.lit);
  band(glass, top - .086, .086, m.silver);
  band(glass, lintel, upper - .086, m.lit);
  ribbon(g, arc(panel, sill), arc(glass, sill), m.champagne);
  ribbon(g, arc(glass, lintel), arc(panel, lintel), m.champagne);
  const length = 176 * panel * Math.sin(pi / 176);
  sheet(g, arc(panel, sill), arc(panel, lintel), m.screen, true, 1, length);
  sheet(g, arc(glass - .013, lintel), arc(glass - .013, sill), m.clear);
  for (let i = 0; i <= 14; ++i) {
    const a = pi * (i / 14 - .5);
    g.add(new THREE.BoxGeometry(.025, lintel - sill, .022), m.silver, west(a, glass, (sill + lintel) / 2), turn(a));
  }

  // Canted crown around the central ventilation grille. The asymmetrical
  // returns taper into the lower glass wall on the river side.
  const inner = 3.609;
  const cap = (x: number) => top - .327 - x * .086;
  const circle = (r: number, high: boolean, offset = 0) =>
    arc(r, 0, 128, pi).map(([x,,z]): Vec3 => [x, high ? cap(x) + offset : 2.42, z]);
  const inset = arc(inner, 0).map(([x,,z]): Vec3 => [x, cap(x), z]);
  sheet(g, inset, arc(glass, top), m.champagne, false, 4);
  sheet(g, circle(inner, true), circle(inner, false), m.lantern);
  ribbon(g, circle(inner + .013, true), circle(inner + .013, true, -.065), m.lit);
  ribbon(g, circle(2.725, true), circle(inner, true), m.silver);
  ribbon(g, circle(2.738, true, .008), circle(2.814, true, .008), m.lit);
  ribbon(g, circle(2.725, true, -.227), circle(2.725, true), m.shutter);
  const lid = new THREE.CylinderGeometry(2.733, 2.733, .074, 64);
  const p = lid.getAttribute('position');
  for (let i = 0; i < p.count; ++i) p.setY(i, p.getY(i) + cap(p.getX(i)) - .254);
  lid.computeVertexNormals();
  g.add(lid, m.shutter);
  for (let i = -17; i <= 17; ++i) {
    const x = i * .15;
    g.add(new THREE.BoxGeometry(.082, .083, 2 * Math.sqrt(2.717 ** 2 - x * x)), m.bronze, [x, cap(x) - .12, 0]);
  }
  for (const s of [-1, 1]) {
    // The northern return reaches the exit screen. The southern scroll
    // turns in a tighter arc to meet the stair.
    const controls = s < 0 ? {
      front: [[0, glass], [1.486, 6.521], [2.041, 6.574], [2.512, 7.059],
        [2.488, 7.893], [1.608, 8.882], [.464, 9.904], [-1.496, 11.031]],
      rear: [[0, 5.607], [1.414, 5.45], [2.831, 5.012], [4.001, 4.581],
        [5.469, 5.144], [6.532, 7.267], [4.271, 10.015], [.017, 12.184]],
    } : {
      front: [[0, glass], [1.512, 6.424], [3.011, 5.961], [4.144, 5.427],
        [4.694, 5.328], [4.991, 5.628], [4.575, 6.548], [2.231, 8.161]],
      rear: [[0, 5.607], [1.524, 5.383], [2.78, 4.807], [4.038, 3.996],
        [4.923, 3.929], [5.769, 4.524], [5.942, 6.114], [3.549, 7.806]],
    };
    const sweep = (guide: number[][]) => new THREE.CatmullRomCurve3(
      guide.map(([x, z]) => new THREE.Vector3(x, 0, s * z))).getPoints(42);
    const a = sweep(controls.front), b = sweep(controls.rear);
    const shoulder = (top - cap(0)) * (glass - Math.abs(b[0].z)) / (glass - inner);
    const edge = (line: THREE.Vector3[], lift: number, inward = 0): Vec3[] => line.map(({x,z}, i) => {
      const t = i / (line.length - 1), u = THREE.MathUtils.smoothstep(t, .024, .982);
      const y = THREE.MathUtils.lerp(top, railTop, u)
        - (line === b ? shoulder * (1 - THREE.MathUtils.smoothstep(t, 0, .38)) : 0);
      return [x, y + lift, z - s * inward * Math.max(0, 1 - 2.065 * t) ** 2];
    });
    const pair = (left: Vec3[], right: Vec3[], mat: Material) =>
      ribbon(g, s > 0 ? left : right, s > 0 ? right : left, mat);
    const floor = (line: THREE.Vector3[], h: number, inward = 0): Vec3[] =>
      edge(line, 0, inward).map(([x,,z]) => [x, h, z]);
    pair(edge(a, 0), edge(a, -.051), m.silver);
    pair(edge(a, -.051), edge(a, -.087), m.lit);
    sheet(g, edge(a, -.087), floor(a, 2.077), m.glass, s < 0);
    // The deep metal soffit dies into a flush, opalescent return.
    const joint = (a.length - 1) / 2;
    const soffit = (h: number, offset = 0) => floor(a, h, offset).slice(0, joint + 1);
    pair(soffit(2.077), soffit(1.97, .949), m.champagne);
    pair(soffit(1.97, .949), soffit(1.799, 2.948), m.champagne);
    pair(soffit(1.799, 2.948), soffit(1.48, 3.449), m.champagne);
    pair(soffit(1.48, 3.449), soffit(0, 3.449), m.champagne);
    sheet(g, floor(a, 2.077).slice(joint), floor(a, 0).slice(joint), m.glass, s < 0);
    sheet(g, floor(b, 0), edge(b, -.062), m.lantern, s < 0);
    pair(edge(b, -.062), edge(b, 0), m.lit);
    sheet(g, edge(b, 0), edge(a, 0), m.champagne, s < 0, 6);
    // The LED and glass occupy different radii. Close the reveal at
    // the ends of the half-cylinder down to the radial support fins.
    const returnEdge: Vec3[] = [[0, top, s * glass], edge(b, 0)[0]];
    pair(returnEdge.map(([x,,z]) => [x, 2.401, z]), returnEdge, m.silver);
    // The narrow return between the back of the display and the shaft
    // is seen from the river terrace, with its normal facing east.
    const shaft: Vec3[] = [[.009, cap(0), s * (inner - .022)], [.009, top - shoulder, s * 5.614]];
    pair(shaft.map(([x,,z]) => [x, -.011, z]), shaft, m.lantern);
    const underside: Vec3[] = [[0, 0, s * 3.195], [0, 1.48, s * 3.195], [0, 1.799, s * 3.696],
      [0, 1.97, s * 5.695], [0, 2.077, s * glass], [0, 2.401, s * glass]];
    pair(underside.map(([x,y]) => [x, y, s * 2.858]), underside, m.champagne);
    const last = a.length - 1;
    sheet(g, [edge(b, 0)[last], edge(a, 0)[last]], [floor(b, 0)[last], floor(a, 0)[last]], m.glass, s > 0);
  }
}

function eastSteps(g: CityGeometry, m: Kit) {
  // Follow the two inner returns under the fan of treads. This landing
  // closes the gaps beside each flight at the change in curvature.
  g.extrude({ points: [[.008, -3.155], [1.5, -4.445], [3, -5.09], [4.18, -4.76],
    [5.60, -5.382], [6.14, -6.32], [7.49, -5.48], [8.146, -3.796], [8.412, -.502],
    [7.495, 3.404], [5.954, 5.924], [5.584, 4.636], [4.916, 4.175], [4.161, 4.162],
    [2.66, 5.021], [1.68, 4.52], [.008, 3.155]] }, -.02, 1.103, m.lantern);
  const sweep = .742, segments = 40;
  const arcStep = (r: number, h: number) =>
    arc(r, h, segments, sweep).map(([x,y,z]): Vec3 => [-x, y, z]);
  const base = 3.48, rows = 8, depth = .584;
  for (let i = 0; i < rows; ++i) {
    const r = base + i * depth, h = 1.935 - i * .113;
    // The east floor screen shows a continuous detail of the same
    // composition across eight physically stepped rows. Map it from
    // above, preserving the pearl's diameter as the rows fan out.
    const length = 2 * segments * (r + depth) * Math.sin(sweep / segments);
    ribbon(g, arcStep(r + depth, h), arcStep(r, h), m.screen, (d, t) => {
      const v = (i + 1 - t) / rows;
      const z = (base + v * rows * depth) * Math.sin((2 * d / length - 1) * sweep);
      return [.5 - z / (displayRatio * depth * rows), 1 - v];
    });
    ribbon(g, arcStep(r + depth, h - .041), arcStep(r + depth, h), m.lit);
    ribbon(g, arcStep(r + depth, i === rows - 1 ? -.01 : h - .113),
      arcStep(r + depth, h - .041), m.copper);
    for (const s of [-1, 1]) {
      const a = s * sweep;
      const points = [r, r + depth].map(d => [Math.cos(a) * d, Math.sin(a) * d] as Point);
      const side = (y: number) => points.map(([x,z]): Vec3 => [x,y,z]);
      ribbon(g, side(s > 0 ? h : 0), side(s > 0 ? 0 : h), m.copper);
    }
  }
  g.add(new THREE.CylinderGeometry(3.601, 3.601, 2.462, 64, 1, true, 0, pi), m.lantern, [0, 1.209, 0]);
}

function glassWall(g: CityGeometry, m: Kit, font: Font) {
  const { north, south, recess, head, foot } = financeTiers;
  const beginning: Point = [foot, north[1]], end: Point = [head, south[0]];
  const curve = (plan: Plan, count: number): Plan => {
    const spline = new THREE.CatmullRomCurve3(plan.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    return spline.getSpacedPoints(count).map(p => [p.x, p.z]);
  };
  const northWing = curve([[-11.59, -8.761], [-9.619, -10.33], [-6.84, -12.06], [-4.96, -12.84], beginning], 18);
  const eastArc = curve([beginning, [-1.726, -12.973], [head, -12.905], [1.584, -12.439], [3.874, -10.578], [7.031, -7.292],
    [8.711, -3.881], [9.043, -.52], [8.041, 3.528], [5.043, 7.133], end], 64);
  const outline = [...northWing.slice(0, -1), ...eastArc];
  const endPost: Vec3 = [head, railTop / 2, south[0] + .006];
  g.add(new THREE.BoxGeometry(.108, railTop, .164), m.silver, endPost);
  g.add(new THREE.BoxGeometry(.121, .179, .181), m.silver, [head, railTop - .09, south[0] + .015]);
  const profile = (off: number, y: number, line = outline): Vec3[] =>
    line.map((_, i) => {
      const [x, z] = offsetPoint(line, i, off);
      return [x, y, z];
    });
  // The curved apron closes the rectangular cut left by the two flights.
  ribbon(g, eastArc.map(([,z]) => [recess, eastLevel, z]), profile(0, eastLevel, eastArc), m.stone);
  sheet(g, profile(-.043, railTop), profile(-.043, -.02), m.glass, true);
  sheet(g, profile(.212, railTop), profile(.212, -.02), m.glass);
  ribbon(g, profile(.226, railTop), profile(-.057, railTop), m.silver);
  for (const i of [0, outline.length - 1]) {
    const p = profile(.212, railTop)[i], q = profile(-.043, railTop)[i];
    const cap = i ? [p,q] : [q,p];
    ribbon(g, cap, cap.map(([x,,z]) => [x, -.018, z]), m.silver);
  }
  for (const [start, stop, mat] of [[railTop - .203, railTop - .063, m.handrail], [railTop - .063, railTop, m.silver],
    [.005, .077, m.bronze]] as const) {
    ribbon(g, profile(-.054, start), profile(-.054, stop), mat);
    ribbon(g, profile(.222, stop), profile(.222, start), mat);
  }
  for (let i = 0; i < outline.length; i += 4) {
    if (i === 12) continue; // Keep the square's title on a single pane.
    const point = profile(.217, 0)[i];
    g.beam(point, [point[0], railTop - .204, point[2]], .012, m.silver);
  }
  // The dark handrail follows the grade of the north stair. Short
  // brackets land in the metal channels behind the laminated panels.
  const rail = (t: number, drop = 0, inset = 0): Vec3 =>
    [foot + (head - foot) * t, .863 + eastLevel * t - drop, north[1] - .149 + .082 * t + inset];
  g.beam(rail(0), rail(1), .048, m.bronze, .048, true);
  for (let i = 0; i <= 4; ++i) {
    const t = i / 4;
    g.beam(rail(t), rail(t, .072), .028, m.silver, .028, true);
    g.beam(rail(t, .072), rail(t, .072, .152), .03, m.silver, .03, true);
  }
  // Each face carries its own inscription. Reverse the direction along
  // the curve for the text facing north, keeping the line spacing level.
  const wall = profile(.235, 0), back = profile(-.073, 0);
  const at = (wall: Vec3[], u: number): Vec3 => {
    const i = Math.floor(u);
    const v = u - i, a = wall[i], b = wall[i + 1];
    return [a[0] + (b[0] - a[0]) * v, 0, a[2] + (b[2] - a[2]) * v];
  };
  const word = (text: string, u: number, y: number, width: number, height: number, outer = false) => {
    const geo = financeTitle(font, text, width, height), p = geo.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [x,,z] = at(outer ? back : wall, u + p.getX(i) / (outer ? -.514 : .493));
      p.setXYZ(i, x, y + p.getY(i), z);
    }
    geo.computeVertexNormals();
    g.add(geo, outer ? m.letters : m.bronze);
  };
  word(labels.bundFinancialSquare, 12, 1.699, 2.25, .279);
  word('THE BUND', 12.62, 1.344, 1.58, .206);
  word('FINANCIAL SQUARE', 12.62, 1.163, 1.57, .103);
  word(labels.bundFinancialSquareTop, 14.21, 1.77, 3.39, .27, true);
  word(labels.bundFinancialSquareMiddle, 10.38, 1.31, 3.39, .27, true);
  word(labels.bundFinancialSquareBottom, 6.32, .845, 3.39, .27, true);

  // The small planters belong to the exhibition wall, independent of
  // the large vertical garden above the river terrace.
  for (let i = 2; i <= 15; i += 3) {
    const [x,,z] = profile(.584, 0)[i], [a,,b] = wall[i + 1], [c,,d] = wall[i - 1];
    const q = turn(-Math.atan2(b - d, a - c));
    g.add(new THREE.BoxGeometry(1.33, .348, .513), m.copper, [x, .174, z], q);
    g.add(new THREE.BoxGeometry(1.36, .048, .532), m.bronze, [x, .352, z], q);
    g.add(new THREE.BoxGeometry(1.302, .014, .471), m.shutter, [x, .376, z], q);
    for (let j = 0; j < 5; j++) {
      const centre = new THREE.Vector3(.243 * (j - 2), .375, .037 * Math.sin(i + j)).applyQuaternion(q);
      const radius = .157 + .031 * Math.sin(17 * j + i);
      const foliage = new THREE.IcosahedronGeometry(radius, 0);
      foliage.scale(.93, .73, .66).rotateY(i + j);
      g.add(foliage, m.olive, [x + centre.x, .409, z + centre.z]);
      // Low shrubs reuse the scene's embedded branch atlas. Overlapping
      // shoots lean out from each crown with a different height and pitch.
      const xyz: number[] = [], normals: number[] = [], uv: number[] = [];
      for (let k = 0; k < 25; k++) {
        const t = k * 2.4 + j * 1.566 + i;
        const extent = radius * (1.13 + .63 * Math.sin(k * 6.85 + i));
        const high = radius * (1.816 + .46 * Math.sin(k * 7.981 + j) - .24 * extent / radius);
        const direction = new THREE.Vector3(Math.cos(t), .72, Math.sin(t)).normalize();
        const axis = new THREE.Vector3(-Math.sin(t), .215 * Math.cos(k), Math.cos(t));
        for (const [side, top] of [[1,0], [-1,0], [1,1], [1,1], [-1,0], [-1,1]]) {
          const pos = centre.clone().addScaledVector(direction, extent * (.37 + .63 * top));
          pos.y = .344 + top * high;
          xyz.push(...pos.addScaledVector(axis, .248 * high * side).toArray());
          normals.push(...direction.toArray());
          uv.push(side < 0 ? .002 : .445, top ? .005 : .995);
        }
      }
      const crown = new THREE.BufferGeometry();
      crown.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      crown.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      crown.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.add(crown, m.leaves, [x, 0, z]);
    }
  }
}

function floor(g: CityGeometry, m: Kit) {
  const edge: Plan = [[-3.625, -12.747], [-7.824, -10.822], [-11.64, -8.647],
    [-12.506, -5.835], [-12.367, -1.472], [-10.632, 2.436], [-7.32, 5.58],
    [-3.746, 7.39], [0, 7.858], [3.685, 6.775], [7.235, 2.294],
    [7.727, -3.813], [3.433, -9.331], [.086, -11.918]];
  const plan = new THREE.CatmullRomCurve3(edge.map(([x,z]) => new THREE.Vector3(x, 0, z)), true);
  const ring: Plan = plan.getSpacedPoints(92).slice(0, -1).map(p => [p.x, p.z]);
  g.extrude({ points: ring }, -.008, .021, m.radial);
}

export function financePavilion(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, group, finish } = block('Bund Financial Square pavilion', financeOrigin, lots, material);
  g.group.position.y = bundPlazaY;
  const m = finishes(finish);
  floor(g, m);
  serviceCourt(g, m);
  display(g, m);
  eastSteps(g, m);
  glassWall(g, m, font);
  const result = group();
  for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(financeAngle);
  return result;
}
