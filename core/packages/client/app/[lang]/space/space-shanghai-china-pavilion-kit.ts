import * as THREE from 'three';
import { block, localFace, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish } from './space-bund-peace-arcade-finish';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass, reflectivePool } from './space-shanghai-glass';
import { bedding } from './space-shanghai-garden';
import type { Vec3 } from './space-state';

// Axes follow the long north edge of OSM way/206382288. The map outlines
// the overhanging roof. Its fallback 12 m height belongs to neither hall.
export const south = localFace(0, 0, 0);
export const west = localFace(0, 0, Math.PI / 2);
export const north = localFace(0, 0, Math.PI);
export const east = localFace(0, 0, -Math.PI / 2);
export const faces = [south, west, north, east];
export const levels = [33.3, 41.4, 49.5];
export const piers = [-25.8, 25.8];
export const signs = [-1, 1];
export type Paint = THREE.Material;

export function rectangle(x0: number, x1: number, z0: number, z1: number): Plan {
  return [[x0,z0], [x1,z0], [x1,z1], [x0,z1]];
}

// Square central void shared by the 33 m slab and the lower canopy.
export const wellRadius=8.1;
export const wellCut=rectangle(-wellRadius,wellRadius,-wellRadius,wellRadius);

export function pavilion(lots: Lot, material: MaterialFactory) {
  const { g, finish, group, outline } = block('China Art Museum', [-873, 7449], lots, material);
  const ridge = outline(206382288).filter(([,z])=>z<0).sort(([a],[b])=>a-b);
  const [x0,z0]=ridge[0], [x1,z1]=ridge[ridge.length-1];
  const heading = Math.atan2(z1-z0,x1-x0);
  const enamel = (label: string, color: number, light: number) =>
    heritageFinish(finish(label, color, .103, .473, light), 'trim');
  const m = {
    // The four different exterior reds compensate for self-shading.
    reds: [
      enamel('vermilion core panels', 0xff4729, .186),
      enamel('persimmon lower brackets', 0xff3422, .206),
      enamel('cinnabar upper brackets', 0xfa2629, .228),
      enamel('lacquered roof edge', 0xef1b2d, .236),
    ],
    underside: finish('shaded returns', 0xa9202b, .11, .46, .135),
    seal: finish('gilt grille edges', 0xf2ae66, .37, .34, .86),
    ink: finish('ink enamel', 0x242326, .09, .62, .08),
    ruby: finish('red handrails', 0xcc1826, .08, .52, .22),
    steel: finish('graphite framing', 0x35424a, .46, .44, .071),
    silver: finish('brushed alloy', 0xb5bcc0, .55, .31, .105),
    bronze: heritageFinish(finish('etched bronze', 0xac7744, .34, .385, .17), 'bronze'),
    screen: exteriorFinish(finish('pale vent blades', 0xd5d6cc, .19, .51, .201), 'louvre'),
    pool: reflectivePool(finish('shallow pools', 0x32545b, .28, .18, .025)),
    glass: regentGlass(finish('low iron laminated glass', 0xa5c7ce, .17, .15, .001)),
    chinaBlue: finish('blue green pigment', 0x397b85, .035, .76, .404),
    shade: finish('recessed linings', 0x253239, .16, .45, .059),
    granite: exteriorFinish(finish('Huaxia granite', 0xc7c4bc, .04, .76, .127), 'terrace'),
    flags: exteriorFinish(finish('plaza stone', 0x8a8a85, .04, .71, .096), 'terrace'),
    tile: exteriorFinish(finish('gallery terrazzo', 0xaeadac, .072, .523, .295), 'terrace'),
    ribs: exteriorFinish(finish('silver cladding', 0xb2b6b7, .39, .42, .135), 'aluminium'),
    walls: heritageFinish(finish('bone white walls', 0xeae5db, .012, .84, .247), 'trim'),
    paper: heritageFinish(finish('mounting silk', 0xfff0d8, .019, .75, .483), 'trim'),
    lamp: peaceInteriorFinish(finish('gallery diffusers', 0xfff4e1, .04, .37, 1.36), 'wick'),
    led: finish('amber coves', 0xffcd82, .105, .31, 2.15),
    wood: heritageFinish(finish('walnut wood', 0x965b39, .035, .59, .136), 'wood'),
    leaves: bedding(finish('evergreen', 0x365f35, .02, .83, .058)),
    sage: bedding(finish('garden turf', 0x849548, .012, .85, .063)),
  };

  // Keep the sloping panes, slats, escutcheons, stairs and artwork in the
  // same material batches as the solid structure. UV lengths are metres.
  const batches = new Map<Paint, { xyz: number[]; uv: number[] }>();
  const quad = (material: Paint, a: Vec3, b: Vec3, c: Vec3, d: Vec3) => {
    let p = batches.get(material);
    if (!p) { p = {xyz:[], uv:[]}; batches.set(material,p); }
    const u = Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
    const v = Math.hypot(a[0]-d[0],a[1]-d[1],a[2]-d[2]);
    p.xyz.push(...a,...b,...c, ...a,...c,...d);
    p.uv.push(0,0, u,0, u,v, 0,0, u,v, 0,v);
  };
  const plane = (f: Face, a: number, b: number, y0: number, y1: number, out: number, paint: Paint) =>
    quad(paint, f(a,y0,out), f(b,y0,out), f(b,y1,out), f(a,y1,out));
  const floor = (x0: number, x1: number, z0: number, z1: number, y: number, paint: Paint) =>
    quad(paint,[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]);
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, paint: Paint) =>
    g.box([x1-x0,y1-y0,z1-z0],[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],paint);
  const build = () => {
    for (const [material, {xyz, uv}] of batches) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      g.add(geo,material);
    }
    const result = group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry, Paint>[]) {
      const geo = mesh.geometry;
      if ([m.flags,m.granite,m.tile].includes(mesh.material)) {
        const {position:p, uv} = geo.attributes;
        for (let i=0; i<p.count; i++) uv.setXY(i,p.getX(i),p.getZ(i));
      }
      // Project datum 0 is at the top of the west approach paving.
      geo.translate(0,.24,0).rotateY(-heading);
    }
    return result;
  };
  return {g,m,quad,plane,floor,box,build};
}
export type Pavilion = ReturnType<typeof pavilion>;
