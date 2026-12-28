import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { floors, rockMuseumKit, type Mat } from './space-bund-rock-museum-kit';
import { heritageFinish } from './space-bund-heritage-finish';
import { localFace, type Face, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// Keep the museum's skewed cadastral axes and its 210 mm pavement datum.
// Positive plan depth is east. All furniture heights start at its finish.
export const slab = floors[5];
export const carpet = slab + .012;
export const deck = 22.083;
export const face = (x: number, depth: number, heading = 0, base = carpet): Face => {
  const plane = localFace(x, -depth, heading);
  return (u, y, out) => plane(u, y + base, out);
};

export function libraryKit(lots: Lot, material: MaterialFactory, font: Font) {
  const k = rockMuseumKit(lots, material, font);
  const title = 'Rockbund Art Museum Library';
  k.g.group.name = title;
  // The same finishes are used for structural returns and the head of the
  // existing stair. Give the fit-out separate mesh names in the export.
  for (const m of Object.values(k.m)) m.name = m.name.replace('Rockbund Art Museum', title);
  function surface(role: string, color: number, metal: number, rough: number, light: number) {
    const mat = material(color, metal, rough, light);
    mat.name = title + ' ' + role;
    return mat;
  }
  const voile = surface('pleated voile', 0xfffdf7, .01, .8, .27);
  voile.transparent = true;
  voile.opacity = .48;
  voile.depthWrite = false;
  voile.side = THREE.DoubleSide;
  const m = {
    ...k.m, voile,
    wool: heritageFinish(surface('ultramarine wool', 0x0d4197, .012, .96, .125), 'granite'),
    metal: heritageFinish(surface('galvanized plate', 0xb5c2c7, .53, .43, .101), 'granite'),
    shadow: heritageFinish(surface('steel returns', 0x758896, .51, .475, .091), 'bronze'),
    tube: heritageFinish(surface('polished tube', 0xc6c9cb, .72, .258, .123), 'bronze'),
    steel: heritageFinish(surface('powder coated terrace', 0x849b9e, .37, .52, .071), 'bronze'),
    seat: surface('ebonized seating', 0x202633, .106, .36, .092),
    white: surface('ivory laminate', 0xf7f3e9, .028, .42, .185),
    leaf: surface('uncoated paper', 0xe5d6bc, .01, .8, .148),
    navy: surface('indigo bookcloth', 0x324576, .013, .7, .14),
    garnet: surface('red bookcloth', 0xac3146, .025, .58, .142),
    ochre: surface('ochre bookcloth', 0xd6a249, .021, .61, .154),
    moss: surface('sage bookcloth', 0x71907a, .021, .7, .151),
    plum: surface('plum bookcloth', 0x7d526e, .031, .53, .162),
  };
  // Batch small folded surfaces directly. No object or material per volume.
  const groups = new Map<Mat, { p: number[], uv: number[] }>();
  function quad(mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
    let buf = groups.get(mat);
    if (!buf) { buf = { p: [], uv: [] }; groups.set(mat, buf); }
    const w = Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
    const h = Math.hypot(a[0]-d[0], a[1]-d[1], a[2]-d[2]);
    buf.p.push(...a,...b,...c,...a,...c,...d);
    buf.uv.push(0,0,w,0,w,h,0,0,w,h,0,h);
  }
  function finish() {
    for (const [mat, {p,uv}] of groups) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      k.g.add(geo, mat);
    }
    groups.clear();
    const group = k.complete();
    for (const mesh of group.children as THREE.Mesh[]) {
      if (mesh.material === voile) mesh.castShadow = false;
    }
    return group;
  }
  return { ...k, m, quad, finish };
}
export type Library = ReturnType<typeof libraryKit>;
