import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, length, localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const ground = .21;
// Group origins are at -0.65 m, while the visual ground plane is -1 m.
// Carry structural walls and steps 61 mm through the plane, even if the
// neighbouring plaza has not yet entered the streaming radius.
export const footing = -.411;
export const signs = [-1, 1] as const;

// Work in the local survey frame, keeping the short edges of the site close
// to zero. The authoring pipeline expects the yaw baked into vertex data.
export function yard(name: string, anchor: Point, lots: Lot, material: MaterialFactory) {
  const { g, finish, outline, group } = block(name, anchor, lots, material);
  const batches: Members[] = [];
  function paint(label: string, color: number, metal: number, rough: number, light: number,
    finishName?: Parameters<typeof exteriorFinish>[1] | 'glass') {
    const m = finish(label, color, metal, rough, light);
    if (finishName === 'glass') curtain(m, 'entrance');
    else if (finishName) exteriorFinish(m, finishName);
    const batch = new Members(g, m);
    batches.push(batch);
    return batch;
  }
  function axes(origin: Point, end: Point, alongZ = false) {
    if (length(origin, end) < .1) throw new Error(name + ' lost its survey edge');
    const angle = Math.atan2(end[1] - origin[1], end[0] - origin[0]) - (alongZ ? Math.PI / 2 : 0);
    const inverse = localFace(0, 0, -angle);
    function plan(way: number) {
      return outline(way).map(([x, z]): Point => {
        const [u, , v] = inverse(x - origin[0], 0, z - origin[1]);
        return [u, v];
      });
    }
    function build() {
      for (const batch of batches) batch.flush();
      const result = group();
      for (const mesh of result.children as THREE.Mesh[]) {
        // The receiver sees the real open weave. A shadow pass renders
        // the whole panel as a solid wall, so let the metal frame cast.
        const material=mesh.material;
        if (!Array.isArray(material) && material.userData.spaceShaderKey==='pudong-netting-v1')
          mesh.castShadow=false;
        mesh.geometry.rotateY(-angle).translate(origin[0], 0, origin[1]);
      }
      return result;
    }
    return { plan, build };
  }

  // A closed box, batched at source. The thin reveals and window rails need
  // end caps when seen from the courtyards or from across the Huangpu.
  function box(m: Members, x: number, y: number, z: number, w: number, h: number, d: number,
    face: Face = axis) {
    const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2;
    const n = z - d / 2, s = z + d / 2;
    const a = face(l, b, n), e = face(l, t, n), c = face(r, b, n), f = face(r, t, n);
    const i = face(l, b, s), j = face(l, t, s), k = face(r, b, s), p = face(r, t, s);
    m.quad(a, e, f, c);
    m.quad(k, p, j, i);
    m.quad(i, j, e, a);
    m.quad(c, f, p, k);
    m.quad(e, j, p, f);
    m.quad(i, a, c, k);
  }
  function post(m: Members, x: number, z: number, low: number, high: number, r: number,
    top = r, count = 12) {
    g.add(new THREE.CylinderGeometry(top, r, high - low, count), m.material, [x, (low + high) / 2, z]);
  }
  function foundation(m: Members, x: number, top: number, z: number, w: number, d: number, face: Face = axis) {
    box(m, x, (footing + top) / 2, z, w, top - footing, d, face);
  }
  return { g, outline, paint, axes, box, post, foundation };
}

export type Yard = ReturnType<typeof yard>;
export const axis: Face = (x, y, z = 0) => [x, y, z];

// Fine lattice on a facade. A batten is a ribbon on its support plane,
// so line width and depth bias are independent of the viewing distance.
export function lattice(m: Members, a: Vec3, b: Vec3, width: number, normal: Vec3) {
  const along = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a));
  const side = along.cross(new THREE.Vector3(...normal)).setLength(width / 2);
  const point = ([x, y, z]: Vec3, s: number): Vec3 => [x + side.x * s, y + side.y * s, z + side.z * s];
  m.quad(point(a, -1), point(a, 1), point(b, 1), point(b, -1));
}

// A ship's flare and a circular curtain cannot take planar lettering.
// Keep the city font but project each ink vertex onto the underlying face.
export function curvedSign(m: Members, face: Face, font: Font, text: string, x: number,
  y: number, w: number, h: number, slant = 0) {
  const ink = new THREE.ShapeGeometry(font.generateShapes(text, 1), 2);
  ink.computeBoundingBox();
  const bounds = ink.boundingBox!, size = bounds.getSize(new THREE.Vector3());
  const centre = bounds.getCenter(new THREE.Vector3());
  const p = ink.getAttribute('position'), index = ink.index!.array;
  const point = (i: number) => {
    const v = (p.getY(i) - centre.y) * h / size.y;
    return face(x + (p.getX(i) - centre.x) * w / size.x + v * slant, y + v);
  };
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2];
    const dx = p.getX(b) - p.getX(a), dy = p.getY(b) - p.getY(a);
    const u = p.getX(c) - p.getX(a), v = p.getY(c) - p.getY(a);
    if (dx * v - dy * u > .00004 * Math.max(Math.hypot(dx, dy), Math.hypot(u, v), Math.hypot(dx - u, dy - v)))
      m.triangle(point(a), point(b), point(c));
  }
  ink.dispose();
}
