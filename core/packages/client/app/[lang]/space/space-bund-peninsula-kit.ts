import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, onFace, panel, type Face, type Lot, type Plan } from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';
import { waitanyuanFinish } from './space-bund-waitanyuan-finish';
import { peninsulaFinish } from './space-bund-peninsula-finish';
import type { Vec3 } from './space-state';

export type Mat = THREE.Material;
export type Hotel = ReturnType<typeof hotelKit>;
export const either = [-1, 1];
export const offset = (f: Face, x: number, d = 0): Face => (u, y, z = 0) => f(u + x, y, z + d);

// The survey outlines stay in their original order. Local (0,0,0) sits at
// the courtyard grade, with the river to the east and Beijing Road south.
export function hotelKit(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, outline, finish, group } = block('The Peninsula Shanghai', [-1360, 1120], lots, material);
  g.group.position.y = -.44;
  const m = {
    stone: peninsulaFinish(finish('rose granite cladding', 0xc7b4a1, .036, .77, .045), 'wall'),
    reveals: heritageFinish(finish('recessed granite', 0x97836f, .054, .75, .035), 'granite'),
    base: heritageFinish(finish('polished plinth', 0x544942, .084, .382, .032), 'granite'),
    trim: heritageFinish(finish('fluted cornices', 0xd9c8b2, .068, .61, .08), 'trim'),
    shaft: heritageFinish(finish('projecting piers', 0xcab49a, .032, .79, .056), 'column'),
    metal: heritageFinish(finish('patinated mullions', 0x453a32, .48, .383, .046), 'bronze'),
    brass: heritageFinish(finish('burnished bronze', 0xab7842, .52, .34, .092), 'bronze'),
    dark: finish('ironwork', 0x272527, .42, .461, .03),
    glass: [
      heritageFinish(finish('river glass', 0x324649, .247, .245, .032), 'window'),
      heritageFinish(finish('pearl blinds', 0x787975, .14, .34, .073), 'window'),
      heritageFinish(finish('drawn curtains', 0x515450, .15, .293, .41), 'window'),
      heritageFinish(finish('lamplit windows', 0x626561, .158, .31, .61), 'window'),
    ],
    shop: peninsulaFinish(finish('shopfronts', 0x3f4b4b, .182, .244, .382), 'arcade'),
    opal: finish('opal lanterns', 0xffdfa0, .033, .46, 2.65),
    light: finish('amber cornice lights', 0xf7c985, .13, .44, 1.18),
    roof: heritageFinish(finish('flat roof gravel', 0xb0a397, .02, .88, .018), 'granite'),
    paving: peninsulaFinish(finish('courtyard setts', 0xab9d8a, .027, .82, .037), 'court'),
    awning: finish('green serge', 0x103d35, .019, .824, .093),
    red: finish('terrace crimson', 0xb5283c, .024, .84, .15),
    leaf: waitanyuanFinish(finish('topiary', 0x233f2a, .019, .874, .086), 'bed'),
    shoot: waitanyuanFinish(finish('box and bamboo tips', 0x4a6e33, .01, .878, .1), 'bed'),
    water: peninsulaFinish(finish('fountain water', 0x284541, .594, .102, .151), 'water'),
    pad: finish('landing surface', 0x536952, .016, .86, .041),
    wood: heritageFinish(finish('terrace decking', 0x846247, .024, .753, .048), 'deck'),
    sign: finish('backlit lettering', 0x63442c, .42, .367, 5.28),
  };

  // Build the recessed glazing as sheets with proper reveals. Hidden faces
  // behind every pane and spandrel would nearly double the hotel geometry.
  const sheets = new Map<Mat, number[]>();
  function quad(mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
    const p = sheets.get(mat) ?? [];
    p.push(...a, ...b, ...c, ...a, ...c, ...d);
    sheets.set(mat, p);
  }
  function rect(f: Face, x: number, low: number, high: number, w: number, z: number, mat: Mat) {
    const a = x - w / 2, b = x + w / 2;
    quad(mat, f(a, low, z), f(b, low, z), f(b, high, z), f(a, high, z));
  }
  function box(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) {
    panel(g, f, [w, h, d], [x, y, z], mat);
  }
  function cap(plan: Plan, y: number, mat: Mat, holes?: Plan[]) {
    g.add(new THREE.ShapeGeometry(shanghaiShape({ points: plan, holes })).rotateX(-Math.PI / 2), mat, [0, y, 0]);
  }
  function drum(x: number, z: number, low: number, high: number, r: number, mat: Mat, rTop = r, n = 12,
    underside = false) {
    const geo = new THREE.CylinderGeometry(rTop, r, high - low, n);
    // Bases of fountains, shafts and lamps sit inside the surface below.
    // Keep the bottom cap on pendants and projecting table tops.
    const bottom = geo.groups.find(group => group.materialIndex === 2);
    if (bottom && geo.index && !underside) {
      geo.setIndex(new THREE.BufferAttribute(geo.index.array.slice(0, bottom.start), 1));
    }
    g.add(geo, mat, [x, (high + low) / 2, z]);
  }
  function oval(at: Vec3, w: number, h: number, d: number, mat: Mat, detail = 0) {
    const geo = new THREE.IcosahedronGeometry(1, detail);
    if (!detail) geo.setAttribute('normal', geo.getAttribute('position').clone());
    g.add(geo.scale(w, h, d), mat, at);
  }
  function rebate(f: Face, x: number, lo: number, hi: number, w: number, front: number, back: number,
    bevel: number, mat: Mat) {
    const a = x - w / 2, b = x + w / 2;
    const outer = [f(a, lo, front), f(b, lo, front), f(b, hi, front), f(a, hi, front)];
    const inner = [f(a + bevel, lo + bevel, back), f(b - bevel, lo + bevel, back),
      f(b - bevel, hi - bevel, back), f(a + bevel, hi - bevel, back)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(mat, outer[i], outer[j], inner[j], inner[i]);
    }
  }
  // Small decals are flush type on canvas. Roof and canopy lettering
  // has real returns. Both are cut from the same local Bund sign font.
  function inscription(f: Face, text: string, y: number, w: number, h: number, z: number, mat: Mat, depth = 0) {
    for (const ch of text) if (!font.data.glyphs[ch]) throw new Error('Missing Peninsula sign glyph ' + ch);
    // A quadratic segment in a small wordmark may have a collinear midpoint.
    // Drop that sample before cap triangulation and before rounding to metres.
    const contour = (path: THREE.Path) => {
      const ring = path.getPoints(2);
      if (ring[0].distanceToSquared(ring[ring.length - 1]) < 1e-12) ring.pop();
      return ring.filter((p, i) => {
        const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length];
        return Math.abs((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) > 1e-8;
      });
    };
    const shapes = font.generateShapes(text, 1).map(shape => {
      const clean = new THREE.Shape(contour(shape));
      clean.holes = shape.holes.map(path => new THREE.Path(contour(path)));
      return clean;
    });
    const geo = depth
      ? new THREE.ExtrudeGeometry(shapes, { bevelEnabled: false, depth, curveSegments: 2 })
      : new THREE.ShapeGeometry(shapes, 2);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w / size.x, h / size.y, 1).translate(0, y, z + depth / 2);
    onFace(g, f, geo, mat);
  }
  function complete() {
    for (const [mat, xyz] of sheets) {
      const geo = new THREE.BufferGeometry();
      const uv = new Float32Array(xyz.length / 3 * 2);
      for (let i = 0; i < uv.length; i += 12) uv.set([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], i);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      g.add(geo, mat);
    }
    return group();
  }
  return { g, outline, finish, complete, m, quad, rect, box, cap, drum, oval, rebate, inscription };
}
