import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, panel, planPoint, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { curtain } from './space-shanghai-curtain';
import { regentGlass, reflectivePool } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceAtriumFinish } from './space-bund-peace-atrium-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import type { Vec3 } from './space-state';

// The arch over the main door is (0,0) in plan. Keep the quay bearing
// of the Grand Halls, but set the origin back 96.1 m across Huangpu Rd.
const angle = Math.atan2(-20.6, 31.2);
export const axis = localFace(0, 0, angle);
export const pair = [-1, 1] as const;
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const lobby = .272;
export const level = (n: number) => 14.1 + n * 3.49;
export const terrace = level(29);
export const crown = .272 + 120;
export const radius = 5.4;
export const guestFloor = 20;

export type Mat = THREE.Material;
export type Hotel = ReturnType<typeof workshop>;
export function orient(f: Face, x: number, z: number, heading = 0, base = 0): Face {
  const plane = localFace(x, z, heading);
  return (u, y, out = 0) => f(...plane(u, y + base, out));
}
export const rectPlan = (f: Face, x: number, z: number, w: number, d: number): Plan =>
  [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) => planPoint(f, x + i * w / 2, z + j * d / 2));

// The ground survey has three closed outlines, all overlapping. The
// podium is retained as a perimeter, never as a solid behind the lobby.
export function workshop(lots: Lot, material: MaterialFactory, font: Font) {
  const anchor = planPoint(localFace(-1026.15, 823.5, angle), 104.65, -96.1);
  const { g, finish, outline, group } = block('Hyatt on the Bund', anchor, lots, material);
  const m = {
    shell: exteriorFinish(finish('limestone screens', 0xd5c6af, .063, .65, .073), 'cladding'),
    sill: heritageFinish(finish('pale stone bands', 0xeadfc9, .056, .53, .121), 'trim'),
    pale: finish('silver casements', 0xc5c7bc, .39, .37, .112),
    zinc: finish('blue aluminium', 0x657f88, .28, .34, .114),
    glass: curtain(finish('curved curtain wall', 0x587a8b, .3, .23, .042), 'guestbay'),
    blind: curtain(finish('hotel curtains', 0x465964, .285, .256, .02), 'room'),
    shops: curtain(finish('bronze shopfronts', 0x405054, .28, .249, .027), 'entrance'),
    clear: regentGlass(finish('open view glass', 0x95afb4, .218, .14, .018)),
    deck: heritageFinish(finish('terrace boards', 0x805d43, .019, .725, .155), 'deck'),
    paving: heritageFinish(finish('court paving', 0xb5aa9a, .031, .81, .066), 'paving'),
    bronze: heritageFinish(finish('antique bronze', 0x674b36, .47, .447, .093), 'bronze'),
    gold: heritageFinish(finish('brushed brass', 0xc79b69, .506, .361, .213), 'bronze'),
    charcoal: heritageFinish(finish('polished basalt', 0x2e2827, .089, .41, .157), 'granite'),
    iron: finish('iron reveals', 0x262526, .398, .367, .058),
    glow: finish('champagne coves', 0xffbe66, .071, .34, 3.12),
    opal: finish('opal shades', 0xffebcc, .042, .37, 2.1),
    ivory: regentFinish(finish('pale linen', 0xfff8ee, .007, .794, .518), 'linen'),
    linen: regentFinish(finish('boucle upholstery', 0xe1c8af, .017, .891, .41), 'cloth'),
    rose: regentFinish(finish('rose silk', 0xe8a38c, .019, .827, .389), 'velvet'),
    wool: regentFinish(finish('wool carpeting', 0xb7a184, .014, .93, .297), 'rug'),
    marble: regentFinish(finish('veined stonework', 0xf2eee5, .089, .361, .427), 'calacatta'),
    oak: regentFinish(finish('natural oak', 0xc29266, .022, .553, .309), 'walnut'),
    wood: regentFinish(finish('smoked walnut', 0x673d28, .059, .429, .341), 'walnut'),
    onyx: peaceAtriumFinish(finish('backlit onyx', 0xffc774, .093, .292, .869), 'onyx'),
    leaf: finish('dark foliage', 0x345332, .019, .803, .087),
    sage: finish('leaf tips', 0x728344, .011, .76, .126),
    crimson: regentFinish(finish('red blooms', 0xd21739, .038, .698, .443), 'peony'),
    water: reflectivePool(finish('garden pool', 0x336668, .214, .133, .167)),
  };

  m.leaf.side = THREE.DoubleSide;
  const lamps: Source[] = [];
  const lamp = ([x,y,z]: Vec3, power: number) => lamps.push({ x,y,z,power });
  // Windows use one UV cell per room. Thin ribbons and joint covers
  // share the same contiguous buffers as the larger facade sheets.
  const sheets = new Map<Mat, { xyz: number[]; uv: number[] }>();
  function quad(mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3, u = 0, v = 0, du = 1, dv = 1) {
    let batch = sheets.get(mat);
    if (!batch) { batch = { xyz: [], uv: [] }; sheets.set(mat, batch); }
    batch.xyz.push(...a, ...b, ...c, ...a, ...c, ...d);
    batch.uv.push(u, v, u+du, v, u+du, v+dv, u, v, u+du, v+dv, u, v+dv);
  }
  function face(f: Face, x: number, low: number, high: number, w: number, z: number, mat: Mat,
    u = 0, v = 0, du = 1, dv = 1) {
    const a = x - w / 2, b = x + w / 2;
    quad(mat, f(a,low,z), f(b,low,z), f(b,high,z), f(a,high,z), u,v,du,dv);
  }
  function over(f: Face, x: number, y: number, z: number, w: number, d: number, mat: Mat) {
    const a = x - w / 2, b = x + w / 2, l = z - d / 2, h = z + d / 2;
    quad(mat, f(a,y,h), f(b,y,h), f(b,y,l), f(a,y,l), a,-h,w,d);
  }
  function box(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) {
    panel(g, f, [w,h,d], [x,y,z], mat);
  }
  // Projecting cornices return into the facade. The other three sides
  // are concealed by the wall and by the continuous adjacent sections.
  function ledge(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) {
    face(f,x,y-h/2,y+h/2,w,z+d/2,mat);
    over(f,x,y+h/2,z,w,d,mat);
    over(f,x,y-h/2,z,w,-d,mat);
  }
  function soft(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, r: number, mat: Mat, tilt = 0) {
    const a = f(0,0), b = f(1,0);
    const geo = new RoundedBoxGeometry(w,h,d,1,r);
    geo.rotateX(tilt).rotateY(-Math.atan2(b[2] - a[2], b[0] - a[0]));
    g.add(geo, mat, f(x,y,z));
  }
  function drum(f: Face, x: number, y: number, z: number, r: number, h: number, mat: Mat, top = r, n = 12, open = false) {
    g.add(new THREE.CylinderGeometry(top,r,h,n,1,open), mat, f(x,y,z));
  }
  function oval(f: Face, x: number, y: number, z: number, rx: number, ry: number, rz: number, mat: Mat, detail = 0) {
    const a = f(0,0), b = f(1,0);
    const geo = new THREE.IcosahedronGeometry(1, detail).scale(rx,ry,rz);
    geo.rotateY(-Math.atan2(b[2] - a[2], b[0] - a[0]));
    g.add(geo, mat, f(x,y,z));
  }
  function cap(points: Plan, y: number, mat: Mat, holes: Plan[] = [], ceiling = false) {
    const orientZ = (ring: Plan): Plan => ceiling ? ring.map(([x,z]) => [x,-z]) : ring;
    const geo = new THREE.ShapeGeometry(shanghaiShape({ points: orientZ(points), holes: holes.map(orientZ) }));
    geo.rotateX(ceiling ? Math.PI / 2 : -Math.PI / 2);
    g.add(geo, mat, [0,y,0]);
  }
  function mark(f: Face, text: string, y: number, z: number, w: number, h: number, mat: Mat, d = .042) {
    wordmark(g, f, font, text, [0,y,z], w,h, mat, {weight:0, depth:d, spacing:.096, curveSegments:1});
  }
  function complete() {
    for (const [mat, { xyz, uv }] of sheets) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    const result = group();
    // The existing light baker has three independent voxel grids. Move
    // the suite and VUE into its two fine grids for the bake only. Exact
    // binary offsets retain every original single-precision elevation.
    const scope = new THREE.Group();
    const lit = new Set([m.ivory,m.linen,m.rose,m.wool,m.marble,m.oak,m.wood,m.crimson]);
    const offset = (y: number) => y > 110 ? 74.5 : y > 80 ? 40 : 0;
    const meshes = (result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[])
      .filter(mesh => lit.has(mesh.material));
    for (const mesh of meshes) {
      const { position, uv } = mesh.geometry.attributes;
      for (let i=0;i<position.count;i++) {
        const y = position.getY(i), shift = offset(y), h = y-shift;
        if (h < -2 || h >= 49 || (shift === 74.5 && (h < 37 || h >= 42.655)) ||
            (shift === 40 && h < 42.655) || (!shift && h >= 12))
          throw new Error('Hyatt interior outside bake region: '+mesh.name);
        position.setY(i,h);
        uv.setXY(i,1,0);
      }
      scope.children.push(mesh);
    }
    bakeInterior(scope,lamps.map(p => ({...p,y:p.y-offset(p.y)})));
    for (const mesh of meshes) {
      const p = mesh.geometry.attributes.position;
      for (let i=0;i<p.count;i++) {
        const h = p.getY(i);
        p.setY(i,h+(h >= 42.655 ? 40 : h >= 37 ? 74.5 : 0));
      }
      mesh.geometry.computeBoundingSphere();
    }
    return result;
  }
  return { g,m,outline,lamp,quad,face,over,box,ledge,soft,drum,oval,cap,mark,complete };
}
