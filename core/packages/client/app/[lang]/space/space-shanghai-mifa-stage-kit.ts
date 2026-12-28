import * as THREE from 'three';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';

// Front of the stage in SH1862 local Blender XYZ. The signs matter here:
// looking from the audience, +s is south, +h is up and +d runs back west.
// The existing shipyard is slightly off due east. Rotate the vertices only.
export const apron = -75.60, axis = 13.20, stalls = 5.44;
export const endWall = -87.175 - apron, entry = -44 - apron;
export const rise = .90, galleryY = 7.46;
export const sides = [-1, 1] as const;
const angle = Math.PI - 3.14059812383;
const sin = Math.sin(angle), cos = Math.cos(angle);
const anchor: Point = [1031.18531 - apron*cos + axis*sin, 753.48724 + apron*sin + axis*cos];

type Mat = THREE.Material;
type Sheet = { xyz: Float32Array; uv: Float32Array; count: number };
export type Stage = ReturnType<typeof theatre>;

export function theatre(lots: Lot, material: MaterialFactory) {
  const { g, finish, group } = block('MIFA 1862 Theatre', anchor, lots, material);
  const m = {
    iron: finish('rolled black steel', 0x292932, .57, .47, .22),
    graphite: finish('graphite grilles', 0x544f50, .39, .53, .26),
    metal: finish('rail edges', 0x938d83, .56, .37, .32),
    shadow: finish('acoustic wells', 0x14151b, .08, .83, .12),
    plaster: finish('lower acoustic lining', 0x666264, .04, .83, .32),
    pier: heritageFinish(finish('weathered piers', 0x99928e, .04, .8, .21), 'granite'),
    brick: heritageFinish(finish('retained brick', 0x725045, .03, .82, .18), 'brick'),
    oxide: heritageFinish(finish('oxide ducting', 0x9f6849, .35, .69, .42), 'bronze'),
    russet: heritageFinish(finish('old pipe seams', 0x674235, .38, .7, .28), 'bronze'),
    cap: heritageFinish(finish('weathered blank flanges', 0xb18a69, .25, .67, .4), 'granite'),
    floor: regentFinish(finish('charcoal carpet', 0x706c6d, .02, .91, .32), 'linen'),
    pad: regentFinish(finish('seat backs', 0x353337, .02, .9, .24), 'velvet'),
    seat: regentFinish(finish('folding chair upholstery', 0x434147, .02, .89, .29), 'cloth'),
    stencil: finish('painted seat numbers', 0xdcd8cf, .08, .63, .41),
    deck: heritageFinish(finish('oiled stage deck', 0x554e4a, .1, .43, .32), 'wood'),
    cloth: regentFinish(finish('black masking wool', 0x1e1c22, .02, .98, .19), 'velvet'),
    glass: regentGlass(finish('sliding acoustic glass', 0x9db3bc, .08, .12)),
    lens: regentFinish(finish('working lights', 0xfff5e8, .08, .3, 1.74), 'shade'),
    guide: finish('aisle guides', 0xffdeb4, .05, .52, 1.26),
    mark: finish('exit beacons', 0x93c7a9, .04, .56, .83),
  };
  m.cloth.side = THREE.DoubleSide;

  // Stream the many small chair panels and curved fabric folds directly
  // into the material batches instead of allocating a geometry per glyph.
  const sheets = new Map<Mat, Sheet>();
  const flush = (mat: Mat, pool: Sheet) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pool.xyz.subarray(0, pool.count*3), 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(pool.uv.subarray(0, pool.count*2), 2));
    geometry.computeVertexNormals();
    g.add(geometry, mat);
  };
  const triangle = (mat: Mat, a: Vec3, b: Vec3, c: Vec3) => {
    let pool = sheets.get(mat);
    if (!pool || pool.count===6144) {
      if (pool) flush(mat, pool);
      pool = { xyz: new Float32Array(6144*3), uv: new Float32Array(6144*2), count: 0 };
      sheets.set(mat, pool);
    }
    const start = pool.count*3;
    pool.xyz.set(a,start); pool.xyz.set(b,start+3); pool.xyz.set(c,start+6);
    const u = Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
    const v = ((c[0]-a[0])*(b[0]-a[0]) + (c[1]-a[1])*(b[1]-a[1]) + (c[2]-a[2])*(b[2]-a[2])) / u;
    const h = Math.hypot(c[0]-a[0], c[1]-a[1], c[2]-a[2]);
    const first = pool.count*2;
    pool.uv[first+2]=u; pool.uv[first+4]=v; pool.uv[first+5]=Math.sqrt(Math.max(0, h*h-v*v));
    pool.count+=3;
  };
  const quad = (mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3) => {
    triangle(mat, a, b, c); triangle(mat, a, c, d);
  };
  const box = (mat: Mat, s: number, h: number, d: number, w: number, height: number, depth: number) =>
    g.box([w,height,depth],[s,h,d],mat);
  const span = (mat: Mat, l: number, r: number, low: number, top: number, near: number, far: number) =>
    box(mat,(l+r)/2,(low+top)/2,(near+far)/2, r-l, top-low, far-near);
  const beam = (mat: Mat, a: Vec3, b: Vec3, w: number, depth = w) => g.beam(a,b,w,mat,depth);
  const tube = (mat: Mat, a: Vec3, b: Vec3, r: number, n=10, endRadius=r, open=false) => {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b);
    const dir = q.clone().sub(p);
    const geo = new THREE.CylinderGeometry(endRadius,r,dir.length(),n,1,open);
    g.add(geo, mat, p.lerp(q,.5).toArray(), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()));
  };
  const build = () => {
    for (const [mat, pool] of sheets) flush(mat,pool);
    sheets.clear();
    const result = group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry, Mat>[]) {
      const geo = mesh.geometry;
      const { position: p, normal, uv } = geo.attributes;
      // Existing interior shaders use UV0 for occlusion and lamp return.
      // Keep the folds darker in their valleys and the upper seat edges
      // brighter. No room-wide voxel bake or extra lights at runtime.
      if (mesh.material.userData.spaceShaderKey?.startsWith('bund-regent-') && mesh.material !== m.glass) {
        for (let i=0; i<p.count; i++) {
          const s=p.getX(i), h=p.getY(i), d=p.getZ(i), up=normal.getY(i);
          const dark = mesh.material===m.cloth ? .19*Math.abs(normal.getX(i)) : 0;
          const wall = Math.min(1, Math.max(0, (Math.abs(s)-10.28)*.44));
          const sky = Math.min(1, .785+.18*up-dark-.19*wall);
          const light = .046*Math.max(0,up+.16) + .049*Math.exp(-.047*(d-3)**2) + .061*wall*Math.max(0,1-Math.abs(h-galleryY));
          uv.setXY(i, sky, light);
        }
      }
      geo.rotateY(angle-Math.PI/2).translate(0,3 + stalls - result.position.y,0);
    }
    return result;
  };
  return { g, m, box, span, beam, tube, triangle, quad, build };
}
