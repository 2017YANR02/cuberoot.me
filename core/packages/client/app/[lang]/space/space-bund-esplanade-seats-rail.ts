import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { block, Plan, Point } from './space-shanghai-block';
import { CityGeometry } from './space-shanghai-geometry';
import { bundLampPiers, bundRailX, bundServicePier } from './space-bund-promenade-grade';
import { heritageFinish } from './space-bund-heritage-finish';
import labels from './space-shanghai-inscriptions.json';
import type { Vec3 } from './space-state';

type Finish = ReturnType<typeof block>['finish'];
type Kit = ReturnType<typeof coatings>;

function coatings(finish: Finish) {
  return {
    shell: finish('powder coat', 0x303235, .33, .44, .052),
    door: finish('cabinet doors', 0x202225, .21, .52, .058),
    blue: finish('recyclables', 0x3449a2, .072, .53, .069),
    black: finish('residual waste', 0x3a3b3e, .053, .57, .059),
    brushed: heritageFinish(finish('stainless inserts', 0xa8acb0, .52, .35, .073), 'bronze'),
    white: finish('printed key', 0xe5e5da, .02, .68, .105),
    red: finish('safety lettering', 0xbe2026, .017, .62, .125),
    buoy: finish('lifebuoy', 0xee3026, .021, .519, .123),
    band: finish('reflective bands', 0xcbd1cd, .31, .37, .228),
    line: finish('throw line', 0xc81c29, .012, .82, .113),
    cord: finish('grab line', 0xebe4cf, .014, .79, .098),
  };
}

function print(g: CityGeometry, font: Font, text: string, at: Vec3, width: number,
  height: number, color: THREE.Material, segments = 2) {
  // Printed vinyl. Keep the native spacing and the individual counters
  // without the deep bevel used for illuminated shop signs.
  const ink = new THREE.ShapeGeometry(font.generateShapes(text, 1), segments);
  ink.computeBoundingBox();
  const bounds = ink.boundingBox!;
  const size = bounds.getSize(new THREE.Vector3());
  ink.translate(-(bounds.min.x + bounds.max.x) / 2, -(bounds.min.y + bounds.max.y) / 2, 0);
  ink.scale(width / size.x, height / size.y, 1);
  // Very shallow ears along a curved glyph can turn inside-out when
  // placed 400 m from the origin. Omit ears thinner than 0.05 mm here.
  const p = ink.getAttribute('position'), indices = ink.index!.array;
  const keep: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    const x = p.getX(b) - p.getX(a), y = p.getY(b) - p.getY(a);
    const u = p.getX(c) - p.getX(a), v = p.getY(c) - p.getY(a);
    const edge = Math.max(Math.hypot(x, y), Math.hypot(u, v), Math.hypot(x - u, y - v));
    if (x * v - y * u > .00005 * edge) keep.push(a, b, c);
  }
  ink.setIndex(keep);
  g.add(ink, color, at);
}

function roundRect(x: number, y: number, w: number, h: number, r: number) {
  const a = x - w / 2, b = x + w / 2, c = y - h / 2, d = y + h / 2;
  const s = new THREE.Shape();
  s.moveTo(a + r, c);
  s.lineTo(b - r, c); s.quadraticCurveTo(b, c, b, c + r);
  s.lineTo(b, d - r); s.quadraticCurveTo(b, d, b - r, d);
  s.lineTo(a + r, d); s.quadraticCurveTo(a, d, a, d - r);
  s.lineTo(a, c + r); s.quadraticCurveTo(a, c, a + r, c);
  return s;
}

// Huangpu's black dual-stream bin, with separate round and square inlets
// for recyclables. The three apertures are open through the curved housing.
function wasteBin(font: Font, m: Kit) {
  const g = new CityGeometry();
  const cut = (path: THREE.Shape, front: number, depth: number, finish: THREE.Material, curveSegments = 4) =>
    g.add(new THREE.ExtrudeGeometry(path, { depth, curveSegments, bevelEnabled: false }),
      finish, [0, 0, front - depth]);
  const disc = (r: number) => new THREE.Shape(Array.from({length: 24}, (_, i) => {
    const angle = i * Math.PI / 12;
    return new THREE.Vector2(-.373 + r * Math.cos(angle), .845 + r * Math.sin(angle));
  }));
  const box = roundRect(0, .538, 1.018, 1.048, .078);
  const opening = roundRect(-.183, .845, .144, .145, .023);
  box.holes.push(disc(.073), opening, roundRect(.225, .845, .251, .2, .021));
  // Two pierced faceplates and a hollow folded shell expose a drop
  // into the liners. Each stream has its own rim below the sill.
  cut(box, .197, .022, m.shell);
  cut(box, -.18, .022, m.shell);
  const shell = roundRect(0, .538, 1.011, 1.041, .074);
  shell.holes.push(roundRect(0, .538, .983, 1.013, .061));
  cut(shell, .178, .362, m.shell);
  g.box([.069, .396, .358], [0, .851, -.003], m.black);
  for (const side of [-1, 1]) {
    const x = side * .257;
    g.box([.436, .612, .345], [x, .351, -.002], m.door);
    const liner = side < 0 ? m.blue : m.black;
    for (const d of [-.154, .15]) g.box([.437, .078, .013], [x, .693, d], liner);
    for (const u of [-.211, .211]) g.box([.012, .073, .298], [x + u, .691, -.002], liner);
  }
  g.box([.857, .024, .346], [0, .012, 0], m.door);
  const roundTrim = disc(.093);
  roundTrim.holes.push(disc(.072));
  cut(roundTrim, .206, .016, m.blue);
  const edging = roundRect(-.183, .845, .183, .184, .039);
  edging.holes.push(roundRect(-.183, .845, .142, .143, .024));
  cut(edging, .206, .016, m.blue);
  cut(roundRect(0, .895, .082, .116, .009), .208, .018, m.brushed);
  g.box([.063, .066, .009], [0, .91, .211], m.door);
  g.box([.066, .009, .029], [0, .875, .217], m.brushed);
  for (const x of [-.017, 0, .017]) g.box([.009, .003, .007], [x, .859, .21], m.black);
  print(g, font, labels.bundAshtray, [0, .802, .202], .119, .032, m.red);

  // Inks and symbols share the shell's local XY plane.
  function patch(x: number, y: number, w: number, h: number, z: number, material: THREE.Material) {
    g.add(new THREE.PlaneGeometry(w, h), material, [x, y, z]);
  }
  function mark(x: number, y: number, contour: Plan, angle = 0) {
    const path = new THREE.Shape(contour.map(([u, v]) => new THREE.Vector2(u, v)));
    g.add(new THREE.ShapeGeometry(path).scale(.001, .001, 1).rotateZ(angle), m.white, [x, y, .218]);
  }
  for (const side of [-1, 1]) {
    const x = side * .238;
    const recycle = side < 0, ink = recycle ? m.blue : m.black;
    g.box([.47, .611, .014], [x, .391, .201], m.door);
    patch(x, .642, .461, .102, .211, ink);
    patch(x + .045, .639, .258, .003, .215, m.white);
    print(g, font, recycle ? labels.bundRecycling : labels.bundResidualWaste,
      [x + .045, .665, .215], recycle ? .166 : .137, .029, m.white);
    print(g, font, recycle ? labels.bundRecyclingEn : labels.bundResidualWasteEn,
      [x + .045, .613, .215], .178, .012, m.white, 1);
    const logo = x - .157;
    if (recycle) {
      for (let i = 0; i < 3; ++i)
        mark(logo, .643, [[-13,-17], [-13,-24], [-32,-24], [-37,-16], [-26,3],
          [-31,6], [-18,7], [-12,-5], [-18,-2], [-27,-17]], i * Math.PI * 2 / 3);
    } else {
      mark(logo, .645, [[-38,-13], [-8,29], [-2,21], [-26,-13]]);
      mark(logo, .645, [[-3,32], [9,32], [39,-12], [27,-12]]);
      mark(logo, .645, [[-31,-18], [31,-18], [25,-26], [4,-26], [4,-36], [-4,-36], [-4,-26], [-25,-26]]);
    }
  }
  g.add(new THREE.CylinderGeometry(.014, .014, .009, 10).rotateX(Math.PI / 2),
    m.brushed, [.452, .635, .213]);
  patch(.452, .635, .0035, .013, .219, m.door);

  // Examples on the lower panels, drawn as small screen-printed symbols.
  // Carton, cans, bottles, glass and wrapping on the blue half.
  for (const [x, y] of [[-.392,.489],[-.239,.489],[-.106,.489],[-.239,.316],[-.106,.316]])
    patch(x, y, .116, .112, .212, m.blue);
  mark(-.39, .49, [[-36,-25], [-36,21], [-7,32], [34,18], [34,-23], [5,-34]]);
  patch(-.387, .481, .005, .05, .22, m.blue);
  patch(-.39, .502, .065, .004, .22, m.blue);
  const bottle: Plan = [[-12,-32], [-12,8], [-5,18], [-5,31], [5,31], [5,18],
    [12,8], [12,-32]];
  mark(-.253, .49, bottle);
  mark(-.219, .49, bottle, -.13);
  patch(-.124, .489, .028, .055, .218, m.white);
  patch(-.093, .487, .024, .051, .218, m.white);
  patch(-.109, .502, .062, .005, .22, m.blue);
  mark(-.24, .316, [[-34,27], [34,27], [30,5], [4,-9], [4,-24], [22,-28], [22,-32], [-22,-32],
    [-22,-28], [-4,-24], [-4,-9], [-30,5]]);
  mark(-.104, .316, [[-34,18], [-10,33], [33,14], [33,-20], [10,-32], [-34,-16]]);
  patch(-.103, .313, .061, .008, .22, m.blue);
  // Tissue box, single-use tableware, shopping bag and food wrapping.
  patch(.11, .48, .079, .042, .218, m.white);
  mark(.11, .516, [[-23,-9], [-31,7], [3,20], [22,12], [10,-9]]);
  mark(.337, .487, [[-42,6], [25,6], [13,-20], [-30,-20]]);
  patch(.373, .49, .006, .071, .218, m.white);
  patch(.361, .49, .005, .071, .218, m.white);
  mark(.11, .316, [[-31,-35], [-31,31], [-18,31], [-18,8], [18,8], [18,31], [31,31], [31,-35]]);
  mark(.337, .316, [[-41,-14], [-27,-8], [-14,-18], [21,-18], [33,-7], [41,-11],
    [41,11], [28,7], [17,18], [-20,18], [-28,8], [-41,16]], .48);
  return g.finish();
}

// Local Y follows the lean of the railing, Z faces the pedestrian. The
// outer rope is slack between four eyes. The red line hangs in a tied hank.
function lifebuoy(font: Font, m: Kit) {
  const g = new CityGeometry();
  const centre: Vec3 = [0, .535, .125];
  const quarter = Math.PI / 2;
  const rope = (path: Vec3[], radius: number, n: number, material: THREE.Material, closed = false) => {
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)), closed);
    g.add(new THREE.TubeGeometry(curve, n, radius, 5, closed), material, centre);
  };
  for (let i = 0; i < 4; ++i) {
    const angle = quarter * i;
    // Split the actual skin at each tape edge. No second coplanar torus.
    g.add(new THREE.TorusGeometry(.317, .069, 12, 2, .218).rotateZ(angle - .109), m.band, centre);
    g.add(new THREE.TorusGeometry(.317, .069, 12, 12, quarter - .218).rotateZ(angle + .109), m.buoy, centre);
    const path: Vec3[] = [];
    for (let k = 0; k <= 6; ++k) {
      const t = k / 6, a = angle + quarter * (t - .5), slack = Math.sin(t * Math.PI);
      // The lower loop skims the coping instead of cutting through it.
      const r = .318 + (i === 3 ? .067 : .098) * slack;
      path.push([r * Math.cos(a), r * Math.sin(a) - (i === 3 ? 0 : .053) * slack, .058 + .028 * slack]);
    }
    rope(path, .0068, 11, m.cord);
    const [x, y] = path[0];
    g.add(new THREE.BoxGeometry(.038, .022, .024).rotateZ(angle - quarter / 2), m.red,
      [x, y + centre[1], .194]);
  }
  for (let i = 0; i < 6; ++i) {
    const dx = .009 * (i - 2.5);
    const z = .11 + .015 * Math.cos(i * 1.57);
    rope([[-.211+dx,.317,z],[-.26+dx,.297,z],[-.269+dx,.266,z],[-.252+dx,.016,z],[-.235+dx,-.192-i*.01,z],
      [-.159+dx,-.185-i*.01,z],[-.177+dx,.015,z],[-.153+dx,.265,z],[-.174+dx,.307,z]],
      .0074, 32, i % 2 ? m.red : m.line, true);
  }
  // A lashing takes the weight of the coiled line at the upper left eye.
  rope([[-.255,.265,.044],[-.255,.273,.133],[-.207,.285,.149],[-.166,.282,.126],
    [-.181,.263,.044],[-.217,.242,.037]], .009, 16, m.cord, true);
  for (let i = 0; i < 3; ++i) {
    const y = .023 + .013 * i;
    rope([[-.277,y,.112],[-.217,y+.006,.15],[-.15,y,.12],[-.213,y-.006,.072]], .0075, 10, m.line, true);
  }
  // Two dark straps cradle the ring below the upper bar.
  for (const x of [-.109, .109]) {
    rope([[x,.296,-.148], [x,.363,-.148], [x,.377,-.122], [x,.35,-.092],
      [x,.36,-.053], [x,.356,.061], [x,.292,.082], [x,.254,.032]], .011, 12, m.shell);
  }
  g.box([.363, .243, .009], [-.54, .561, .032], m.white);
  print(g, font, labels.bundLifesaving, [-.54, .637, .04], .30, .052, m.red);
  print(g, font, labels.bundLifesavingNotice, [-.54, .574, .04], .30, .052, m.red);
  print(g, font, labels.bundLifesavingEn, [-.54, .516, .04], .285, .021, m.red, 1);
  print(g, font, labels.bundLifesavingNoticeEn, [-.54, .479, .04], .282, .021, m.red, 1);
  for (const x of [-.707, -.373]) {
    g.box([.015, .196, .028], [x, .495, .017], m.brushed);
    for (const y of [.582, .46])
      g.add(new THREE.CylinderGeometry(.005, .005, .038, 6).rotateX(Math.PI / 2), m.brushed, [x,y,.022]);
  }
  return g.finish();
}

export function railFixtures(g: CityGeometry, anchor: Point, finish: Finish, font: Font) {
  const kit = coatings(finish);
  // Construct the lettering and curved housings just once. Re-batch
  // the transformed copies into the site's direct material children.
  function place(model: THREE.Group, points: number[], buoy: boolean) {
    const parts = model.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[];
    for (const i of points) {
      const pier = bundLampPiers[i];
      let { x, z, angle } = pier;
      let tilt = 0;
      if (buoy) {
        z += .194 * (bundLampPiers[i + 1].z - z);
        x = bundRailX(z) - .31;
        angle = Math.atan2(1, bundRailX(z + .5) - bundRailX(z - .5));
        tilt = Math.atan2(.555 * Math.sin(angle), .94);
      } else {
        x -= .712 * Math.sin(angle);
        z += .712 * Math.cos(angle);
      }
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, -angle, 0, 'YXZ'));
      const pos: Vec3 = [x - anchor[0], buoy ? .195 : 0, z - anchor[1]];
      for (const part of parts) g.add(part.geometry.clone(), part.material, pos, q);
    }
    for (const part of parts) part.geometry.dispose();
  }
  // Leave the service doors accessible. A buoy and its sign
  // hang on the adjacent straight railing in the 2022 maintenance photo.
  const service = bundLampPiers.indexOf(bundServicePier);
  const bins = [6, 9, 12, 15, 18, 20, 23, 26, 29, 32, 35, 38, 41, 44, 47, 50, 52];
  place(wasteBin(font, kit), bins.filter(i => i !== service), false);
  place(lifebuoy(font, kit), [6, 13, service, 28, 36, 44, 51], true);
}
