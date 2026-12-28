import * as THREE from 'three';
import { shanghaiShape, type CityGeometry } from './space-shanghai-geometry';
import type { Plan } from './space-shanghai-block';
import { atrium, cx, cz, entry, floor, glassBase, glassHead, hotelPoint, throat } from './space-shanghai-conference-lobby-plan';

// Preserve the UVs and the untouched triangles of the six original blocks.
// At each of the three storey joints there are two caps with opposite winding.
// Clip both against the same shaft. Only two side walls need surgery on 1F.
type Sample = [u: number, height: number, d: number, x: number, z: number, s: number, t: number];
type Boundary = [axis: 0 | 1 | 2, edge: number, sign: number];
const court: Boundary[] = [[0, atrium.left, 1], [0, atrium.right, -1],
  [2, atrium.far, 1], [2, atrium.near, -1]];
const door: Boundary[] = [[0, entry - throat, 1], [0, entry + throat, -1], [1, floor - .012, 1], [1, 5.275, -1]];
const panes: Boundary[] = [[1, glassBase, 1], [1, glassHead, -1]];

function outside(triangle: Sample[], bounds: Boundary[]) {
  let inside = triangle;
  const pieces: Sample[][] = [];
  for (const [channel, edge, sign] of bounds) {
    const cut: Sample[] = [], keep: Sample[] = [];
    inside.forEach((a, i) => {
      const b = inside[(i + 1) % inside.length];
      const u = (a[channel] - edge) * sign, v = (b[channel] - edge) * sign;
      if (u <= 0) keep.push(a);
      if (u >= 0) cut.push(a);
      if (u * v < 0) {
        const t = u / (u - v);
        const point = a.map((x, j) => x + t * (b[j] - x)) as Sample;
        keep.push(point);
        cut.push(point);
      }
    });
    if (cut.length < 3) return [triangle];
    if (keep.length >= 3) pieces.push(keep);
    inside = cut;
  }
  return pieces;
}

export function hotelLobbyShell(g: CityGeometry, stone: THREE.Material, points: Plan, base: number, top: number) {
  const shell = new THREE.ExtrudeGeometry(shanghaiShape({ points }), { depth: top - base, bevelEnabled: false });
  shell.rotateX(-Math.PI / 2);
  const { position: p, normal, uv } = shell.attributes;
  const xyz: number[] = [], normals: number[] = [], coordinates: number[] = [];
  const read = (i: number): Sample => {
    const x = p.getX(i), z = p.getZ(i), [u, d] = hotelPoint(x, z);
    return [u, p.getY(i) + base, d, x, z, uv.getX(i), uv.getY(i)];
  };
  for (let i = 0; i < p.count; i += 3) {
    const tri = [read(i), read(i + 1), read(i + 2)];
    let clip: Boundary[] | undefined;
    if (Math.abs(normal.getY(i)) > .99) {
      if ([5.66, 7.52, 17.13].some(y => Math.abs(y - tri[0][1]) < .001)) clip = court;
    } else if (base === 0) {
      if (tri.every(a => Math.abs(a[2] + 8.7) < .001)) clip = door;
      // The inner wall of the west rotunda follows the 16.95 m chord ring.
      // Intersect only the glazing between its two first-floor stone jambs.
      if (tri.every(([u,,d]) => Math.abs(Math.hypot(u - cx, d - cz) - 16.95) < .001 && u < cx - .02)) clip = panes;
    }
    for (const poly of clip ? outside(tri, clip) : [tri]) {
      for (let j = 1; j + 1 < poly.length; ++j) {
        for (const [ ,y,,x,z,s,t] of [poly[0], poly[j], poly[j + 1]]) {
          xyz.push(x, y - base, z);
          normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
          coordinates.push(s, t);
        }
      }
    }
  }
  shell.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(coordinates, 2));
  g.add(geo, stone, [0, base, 0]);
}
