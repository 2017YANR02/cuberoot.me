import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, localFace, planPoint, wordmark, type Lot, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { curtain } from './space-shanghai-curtain';
import { plantMaterial } from './space-shanghai-planting';
import { exteriorFinish } from './space-shanghai-finishes';
import { Members } from './space-shanghai-tower-members';
import { heritageFinish } from './space-bund-heritage-finish';

// Midpoint and bearing of the two circles fitted to OSM 165592617/610.
// In the lease drawing u runs south along the lift banks, v faces the park.
const heading = 1.667779956;
export const pitch = 3.9;
export const bridgeBase = 28.2;
export const trussDepth = 5.35;
export const interval = 3 * pitch + trussDepth;
export const office = bridgeBase + 5 * interval + trussDepth + pitch;
export const grade = .21;
export const foyer = grade + 7 * .153;
export const axis = 14.17;
export const pi = Math.PI;
export const ends = [-1, 1] as const;
type Material = THREE.Material;

export function insuranceKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('China Insurance Building', [563.7351,1664.8986], lots, material);
  const { g, finish } = site;
  const m = {
    window: curtain(finish('Blue ribbon windows',0x608793,.401,.197,.001),'laminate'),
    cap: curtain(finish('Crown frit',0x3c6377,.42,.207,.001),'crease'),
    retail: curtain(finish('Banking hall glass',0x445e69,.39,.19,.001),'entrance'),
    pane: curtain(finish('Outer low emissivity glass',0x376472,.415,.213,.001),'pleat'),
    guard: architecturalGlass(finish('Laminated canopy',0x62a9b1,.26,.157,.001)),
    clear: regentGlass(finish('Clear glazing',0x8fb3b4,.27,.145,.001)),
    stone: exteriorFinish(finish('Light granite piers',0xc1b9ad,.127,.561,.075),'ashlar'),
    white: exteriorFinish(finish('White spandrels',0xe6e4db,.219,.395,.079),'aluminium'),
    steel: finish('Brushed steel',0xacb7bb,.523,.322,.083),
    rim: finish('Pale canopy cladding',0xd8dedd,.417,.315,.148),
    vent: exteriorFinish(finish('Plant louvres',0x666e70,.351,.524,.022),'louvre'),
    shadow: finish('Shadow recesses',0x20313b,.286,.353,.02),
    brass: finish('Bronze trim',0xcf9d4e,.571,.261,.164),
    light: finish('Alabaster lamps',0xffce7e,.077,.323,1.67),
    cool: finish('Linear lighting',0xf7f4e8,.087,.403,1.22),
    black: finish('Polished dark stone',0x333334,.235,.196,.083),
    marble: exteriorFinish(finish('Pale marble',0xe3ded4,.094,.26,.113),'marble'),
    ground: exteriorFinish(finish('Granite pavers',0xaaa49a,.026,.682,.083),'promenade'),
    paint: finish('Warm white plaster',0xf3eee3,.031,.534,.235),
    wood: heritageFinish(finish('Maple',0xc6a582,.076,.471,.127),'wood'),
    fabric: finish('Blue upholstery',0x274660,.062,.637,.112),
    carpet: exteriorFinish(finish('Carpet tiles',0x888682,.021,.869,.132),'terrace'),
    hedge: finish('Garden beds',0x345438,.024,.774,.083),
    leaf: finish('Plant tips',0x688754,.012,.763,.136),
    branch: plantMaterial(finish('Fine foliage',0xffffff,.014,.849,.037)),
    marker: finish('Aviation markers',0xe33a2c,.123,.298,1.38),
  };
  const point = localFace(0,0,heading);
  const xy = (u: number, v: number) => planPoint(point,u,v);
  const face = (u: number, v: number, turn = 0) => localFace(...xy(u,v),heading + turn);
  const batches = new Map<Material, Members>();
  function parts(mat: Material) {
    let b = batches.get(mat);
    if (!b) { b = new Members(g, mat); batches.set(mat,b); }
    return b;
  }
  // Emit directly into the material batch. Metre UVs run along the
  // worktops and frames without allocating a geometry per desk fitting.
  function box(mat: Material, [w,h,d]: Vec3, [u,y,v]: Vec3, turn = 0) {
    const f=face(u,v,turn);
    const a=f(-w/2,y-h/2,-d/2), b=f(w/2,y-h/2,-d/2);
    const c=f(w/2,y-h/2,d/2), e=f(-w/2,y-h/2,d/2);
    const aa=f(-w/2,y+h/2,-d/2), bb=f(w/2,y+h/2,-d/2);
    const cc=f(w/2,y+h/2,d/2), ee=f(-w/2,y+h/2,d/2);
    const batch=parts(mat);
    batch.quad(a,aa,bb,b,0,0,w,h);
    batch.quad(c,cc,ee,e,0,0,w,h);
    batch.quad(b,bb,cc,c,0,0,d,h);
    batch.quad(e,ee,aa,a,0,0,d,h);
    batch.quad(aa,ee,cc,bb,0,0,w,d);
    batch.quad(e,a,b,c,0,0,w,d);
  }
  const slab = (mat: Material, plan: Plan, lo: number, hi: number) =>
    g.extrude({ points: plan.map(([u,v]) => xy(u,v)) },lo,hi-lo,mat);
  const bar = (mat: Material, a: Vec3, b: Vec3, width: number, depth = width, sides = 4) =>
    parts(mat).strut(point(...a),point(...b),width,sides,depth);
  const column = (mat: Material, u: number, v: number, lo: number, hi: number,
    radius: number, top = radius, n = 12) =>
    g.add(new THREE.CylinderGeometry(top,radius,hi-lo,n),mat,point(u,(lo+hi)/2,v));
  function glass(mat: Material, a: Point, b: Point, lo: number, hi: number, n = 1, level = 0, start = 0, rows = 1) {
    const p = (q: Point, h: number) => point(q[0],h,q[1]);
    parts(mat).quad(p(b,lo),p(b,hi),p(a,hi),p(a,lo),start+n,level,start,level+rows);
  }
  // Sweep a radial section from outer foot to lip and back. The section
  // may be open where it meets glass, omitting thousands of buried faces.
  function ring(mat: Material, u: number, v: number, profile: Plan,
    count: number, start = 0, end = pi * 2) {
    const out = parts(mat);
    const arc = (a: number, [r,h]: Point) => point(u+r*Math.cos(a),h,v+r*Math.sin(a));
    for (let i=0; i<count; i++) {
      const a = start + (end-start)*i/count, b = start + (end-start)*(i+1)/count;
      for (let j=1; j<profile.length; j++) {
        const p = profile[j-1], q = profile[j];
        const h = Math.hypot(q[1]-p[1],q[0]-p[0]);
        out.quad(arc(a,p),arc(a,q),arc(b,q),arc(b,p),i,0,i+1,h);
      }
    }
  }
  function band(mat: Material, u: number, v: number, y: number,
    r: number, width: number, height: number, n: number, start = 0, end = 2*pi) {
    const lo = y-height/2, hi = y+height/2;
    ring(mat,u,v,[[r-width,lo],[r,lo],[r,hi],[r-width,hi],[r-width,lo]],n,start,end);
  }
  const label = (mat: Material, text: string, at: Vec3, width: number, height: number, turn=0, depth=.032) =>
    wordmark(g,face(at[0],at[2],turn),font,text,[0,at[1],0],width,height,mat,
      { depth,weight:0,curveSegments:2,spacing:.057 });
  const build = () => {
    for (const batch of batches.values()) batch.flush();
    return site.group();
  };
  return { g, m, point, xy, face, parts, box, slab, bar, column, glass, ring, band, label, build };
}
export type Kit = ReturnType<typeof insuranceKit>;

