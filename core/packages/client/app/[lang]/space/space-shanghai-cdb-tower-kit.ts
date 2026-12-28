import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { block, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import { bedding } from './space-shanghai-garden';

// The two rings of OSM relation 5496035 meet along the office tower.
// Their shared edge is internal. The north-east entrance and the standard
// floor plan are easier to draw square to the bow, with -Z towards the street.
export const street = .21, lobby = .69, hall = 1.14, gallery = 5.53;
export const base = 26.5, pitch = 4, office = base + 30 * pitch;
export const pair = [-1, 1] as const;
export const frontX = -3;
export const pi = Math.PI;
export const xyz = (p: Point, y: number): Vec3 => [p[0], y, p[1]];
export type Paint = THREE.Material;

export function cdbKit(lots: Lot, material: MaterialFactory) {
  const site = block('China Development Bank Tower', [666, 1603], lots, material);
  const { g, finish } = site;
  const m = {
    granite: exteriorFinish(finish('grey granite', 0xb6b1a8, .08, .52, .046), 'cladding'),
    ivory: exteriorFinish(finish('pale returns', 0xd9d6ca, .07, .42, .068), 'cladding'),
    grey: exteriorFinish(finish('sign wall', 0x959494, .115, .4, .056), 'aluminium'),
    silver: finish('anodised rails', 0xabb3b5, .53, .28, .092),
    dark: finish('shadow channels', 0x253038, .38, .32, .073),
    grille: exteriorFinish(finish('air intake', 0x48535b, .43, .47, .031), 'louvre'),
    curtain: curtain(finish('silver blue curtain', 0x7197b5, .425, .156, .001), 'crease'),
    coating: curtain(finish('reflective outer lite', 0x688fac, .439, .173, .001), 'pleat'),
    slot: curtain(finish('slot windows', 0x304758, .42, .204, .001), 'laminate'),
    retail: curtain(finish('shop glazing', 0x4a5c67, .32, .219, .001), 'entrance'),
    clear: regentGlass(finish('vision glass', 0x9cbcca, .16, .133, .001)),
    gold: heritageFinish(finish('cast brass', 0xf3c268, .51, .27, .63), 'bronze'),
    bronze: heritageFinish(finish('bronze frames', 0x94704a, .46, .28, .14), 'bronze'),
    strip: finish('warm reveals', 0xffd098, .095, .35, 1.35),
    lamp: finish('opal diffusers', 0xffecce, .045, .36, 2.24),
    paving: heritageFinish(finish('forecourt paving', 0x988f84, .03, .78, .073), 'paving'),
    red: finish('vermilion', 0xc42622, .02, .56, .31),
    leaf: bedding(finish('greenery', 0x56783c, .04, .84, .149)),
    palm: bedding(finish('palm fronds', 0x335537, .01, .73, .17)),
    floor: heritageFinish(finish('polished stone', 0xa9a7a2, .118, .331, .286), 'granite'),
    tan: regentFinish(finish('honey marble', 0xc4a284, .066, .31, .32), 'rose'),
    white: regentFinish(finish('plaster', 0xeeeae0, .04, .72, .42), 'solid'),
    black: regentFinish(finish('basalt', 0x373236, .115, .254, .26), 'soot'),
    wood: regentFinish(finish('walnut', 0x905f3b, .081, .39, .35), 'walnut'),
    rug: regentFinish(finish('carpet', 0x6a6b69, .02, .9, .303), 'cloth'),
    seat: regentFinish(finish('petrol blue', 0x25434f, .021, .78, .38), 'velvet'),
    flax: regentFinish(finish('linen', 0xc6b49a, .017, .78, .41), 'linen'),
  };
  m.palm.side = m.red.side = m.gold.side = THREE.DoubleSide;
  const batches = new Map<Paint, Members>();
  function batch(mat: Paint) {
    let value = batches.get(mat);
    if (!value) {
      value = new Members(g, mat);
      batches.set(mat, value);
    }
    return value;
  }
  // One pane always spans one integral UV cell on the curtain wall.
  function sheet(mat: Paint, a: Point, b: Point, lo: number, hi: number,
    u = 0, v = 0, du = 1, dv = 1) {
    batch(mat).quad(xyz(a, lo), xyz(a, hi), xyz(b, hi), xyz(b, lo), u, v, u+du, v+dv);
  }
  function pane(mat: Paint, f: Face, u: number, lo: number, out: number, w: number, h: number,
    col = 0, floor = 0, cells = 1, rows = 1) {
    const a = u+w/2, b = u-w/2;
    batch(mat).quad(f(a,lo,out),f(a,lo+h,out),f(b,lo+h,out),f(b,lo,out),
      col,floor,col+cells,floor+rows);
  }
  // A panel can be left open behind fixed stonework. Repeated jambs and
  // sills are appended directly to the material batch, without internal caps.
  function bar(mat: Paint, f: Face, u: number, y: number, out: number, w: number, h: number, d: number,
    back = true, ends = true) {
    const l = u-w/2, r = u+w/2, b = y-h/2, t = y+h/2, p = out+d/2, q = out-d/2;
    const a = f(l,b,p), c = f(r,b,p), e = f(r,t,p), j = f(l,t,p);
    const k = f(l,b,q), n = f(r,b,q), s = f(r,t,q), v = f(l,t,q);
    const mesh = batch(mat);
    mesh.quad(c,e,j,a);
    mesh.quad(n,s,e,c);
    mesh.quad(a,j,v,k);
    if (back) mesh.quad(k,v,s,n);
    if (ends) {
      mesh.quad(j,e,s,v);
      mesh.quad(k,n,c,a);
    }
  }
  const rect: Face = (x, y, z=0) => [x,y,z];
  function box(mat: Paint, x: number, y: number, z: number, w: number, h: number, d: number) {
    bar(mat, rect, x, y, z, w, h, d);
  }
  function slab(mat: Paint, points: Plan, bottom: number, top: number, holes?: Plan[]) {
    g.extrude({points, holes}, bottom, top-bottom, mat);
  }
  function drum(mat: Paint, x: number, y: number, z: number, radius: number, height: number,
    baseRadius = radius, count = 16) {
    g.add(new THREE.CylinderGeometry(radius, baseRadius, height, count), mat, [x,y,z]);
  }
  function complete() {
    for (const pieces of batches.values()) pieces.flush();
    const group = site.group();
    for (const child of group.children as THREE.Mesh<THREE.BufferGeometry, Paint>[]) {
      const { geometry: geo, material: mat } = child;
      if (mat.userData.spaceShaderKey?.startsWith('bund-regent-') && mat !== m.clear) {
        // Interior finishes use UVs for sky visibility and warm return.
        const { position: p, normal: n, uv } = geo.attributes;
        for (let i=0; i<p.count; i++) {
          const y=p.getY(i), x=p.getX(i), z=p.getZ(i);
          const upper = y > 100;
          const foot = upper ? office : y >= gallery ? gallery : z < -19 ? lobby : hall;
          const contact = Math.min(1,Math.abs(y-foot)*2.6);
          const facing = Math.max(0,n.getY(i));
          const bounce = upper ? Math.abs(z+9.7) : Math.abs(Math.abs(x-frontX)-6.2);
          uv.setXY(i,.82 + .137*facing - .18*(1-contact)*(1-facing), .044+.068*facing+.143/(1+bounce*bounce));
        }
      }
      // The city and Blender both expect metre geometry and a translation-only parent.
      geo.rotateY(-14*pi/180);
    }
    return group;
  }
  return { g, m, batch, sheet, pane, bar, box, slab, drum, complete };
}
export type CdbKit = ReturnType<typeof cdbKit>;
