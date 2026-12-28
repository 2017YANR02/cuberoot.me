import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  block, localFace, panel, planPoint, ribbon, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { lift, member } from './space-shanghai-walkway';
import { Members } from './space-shanghai-tower-members';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

type Material = THREE.Material;
export const anchor: Point = [-350, 2700];
export const landing = .21, pontoon = 1.42, cabin = 1.58;
export const sides = [-1, 1] as const;
export const quayFrames = [
  { base: [-740,2360], tangent: .75, edge: 38.2, width: 9.2 },
  { base: [-740,2360], tangent: .75, edge: 40.7, width: 9.2 },
  { base: [-251.9,2789.1], tangent: .644, edge: 39.8, width: 10.8 },
] as const;

// Stations in metres on two straight berth axes. The second and third values
// are signed offsets to way/71118583 at the two ends of the shore hinge.
// Sampled 2.67 m on either side of each axis, inside the 6.3 m rail slots.
// All three quays share Y=.21 at the bank, measured above the block origin.
const hinges = [
  [[55,5.506,5.282], [92.5,1.079,.144], [137.5,2.305,1.802],
   [182.5,4.337,5.001], [227.5,2.322,2.624]],
  [[337.5,8.318,6.181], [382.5,.801,1.218], [427.5,2.513,3.388],
   [472.5,-2.094,-1.409], [517.5,-6.447,-7.886], [562.5,-1.375,-2.130], [607.5,-1.799,-2.116]],
  [[90,2.877,2.970], [156,6.084,6.364], [222,4.957,4.629],
   [288,.902,.574], [354,-2.757,-3]],
] as const;

export function berths() {
  return quayFrames.flatMap(({base, tangent, edge, width}, zone) => {
    const heading = Math.acos(tangent);
    const baseline = localFace(base[0]-anchor[0], base[1]-anchor[1], heading);
    return hinges[zone].map(([station, left, right], index) => {
      // +u is upstream (SE), +d landward (SW), d=0 is the boarding face.
      const frame: Face = (u,y,d=0) => baseline(station+u,y,d-edge);
      const size = zone===2 ? 66 : zone===0 && index===0 ? 30 : 45;
      return { frame, zone, index, size, width, left:edge-left, right:edge-right };
    });
  });
}

export type Berth = ReturnType<typeof berths>[number];

export function portKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Shiliupu river terminal', anchor, lots, material);
  const { g, finish } = site;
  const m = {
    shell: exteriorFinish(finish('Porcelain enamel',0xe8e7df,.18,.37,.142),'aluminium'),
    silver: finish('Aluminium sheet',0xb6bcc1,.43,.36,.129),
    steel: finish('Brushed handrails',0x87969d,.56,.32,.1),
    slate: finish('Gunmetal',0x334954,.35,.41,.091),
    tyre: finish('Rubber',0x202731,.07,.79,.051),
    navy: finish('Marine blue',0x153155,.33,.39,.133),
    paint: finish('Safety orange',0xd95128,.11,.45,.27),
    green: finish('Exit indicator',0x48dda6,.094,.31,1.44),
    pool: finish('Azure light',0x659cfa,.072,.29,2.1),
    white: finish('Cool light',0xe7f4ff,.055,.36,2.27),
    honey: finish('Lantern glow',0xffbe73,.062,.32,2.04),
    linen: finish('Warm ceiling',0xede4cf,.039,.64,.34),
    brass: finish('Gilt',0xd99a3d,.46,.32,.375),
    red: finish('Cinnabar',0x9c3024,.1,.45,.31),
    blue: finish('Cobalt fabric',0x365e91,.04,.65,.238),
    obsidian: finish('Bridge windows',0x204555,.39,.15,.183),
    clear: regentGlass(finish('Panoramic windows',0xb2d4df,.18,.125,.001)),
    glass: architecturalGlass(finish('Laminated canopy',0x79abbc,.18,.15,.001)),
    timber: exteriorFinish(finish('Decking',0x9c7256,.045,.62,.181),'timber'),
    oak: exteriorFinish(finish('Dining tables',0xb88d63,.086,.48,.283),'timber'),
    paving: exteriorFinish(finish('Ticket hall floor',0xb5aca0,.058,.68,.201),'court'),
    stone: exteriorFinish(finish('Sandstone',0xb2a491,.045,.64,.166),'cladding'),
    nonslip: exteriorFinish(finish('Grip plates',0x8a9394,.16,.72,.12),'square'),
  };

  function box(f: Face, mat: Material, u: number, y: number, d: number, w: number, h: number, l: number) {
    panel(g,f,[w,h,l],[u,y,d],mat);
  }
  function drum(f: Face, mat: Material, u: number, y: number, d: number, r: number, h: number,
    base = r, segments = 8) {
    g.add(new THREE.CylinderGeometry(r,base,h,segments),mat,f(u,y,d));
  }
  function slab(f: Face, mat: Material, plan: Plan, top: number, depth: number) {
    g.extrude({points:plan.map(([u,d])=>planPoint(f,u,d))},top-depth,depth,mat);
  }
  function pane(f: Face, mat: Material, a: Point, b: Point, base: number, top: number) {
    const at = (p: Point, y: number) => f(p[0],y,p[1]);
    ribbon(g,[at(a,base),at(b,base)],[at(a,top),at(b,top)],mat);
  }
  function sign(f: Face, mat: Material, text: string, at: Vec3, w: number, h: number) {
    // The small berth boards are printed on enamel. No hidden backs,
    // bevels or individual wall returns are needed for these numerals.
    const geo = new THREE.ShapeGeometry(font.generateShapes(text,1),2);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    const [x,,z] = f(0,0), [a,,b] = f(1,0);
    geo.center().scale(w/size.x,h/size.y,1).rotateY(-Math.atan2(b-z,a-x));
    g.add(geo,mat,f(...at));
  }
  function line(a: Vec3, b: Vec3, mat: Material, w: number, h = w) {
    member(g,mat,a,b,w,h);
  }
  // Tube ends embedded in crossing members have no hidden end caps. Flush
  // into the same material batches as the larger closed plates and castings.
  const tubes = new Map<Material,Members>();
  function rod(a: Vec3, b: Vec3, mat: Material, w: number, h = w) {
    let batch=tubes.get(mat);
    if (!batch) {
      batch=new Members(g,mat);
      tubes.set(mat,batch);
    }
    batch.strut(a,b,w,4,h);
  }
  function group() {
    for (const batch of tubes.values()) batch.flush();
    return site.group();
  }
  // Long runs use independent stanchions and a low toe plate. One section
  // can slope with the hull. The same profile turns around its stern.
  function rail(a: Vec3, b: Vec3, h = 1.1, pitch = 2.55, cap = m.steel, screen?: Material, last = true) {
    const n = Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/pitch));
    line(lift(a,h),lift(b,h),cap,.071,.062);
    rod(lift(a,.145),lift(b,.145),m.steel,.045,.067);
    if (screen) ribbon(g,[lift(a,.145),lift(b,.145)],[lift(a,h),lift(b,h)],screen);
    else for (const dy of [.43,.71]) rod(lift(a,h*dy),lift(b,h*dy),m.steel,.029);
    for (let j=0; j<n+Number(last); ++j) {
      const p: Vec3 = [a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,a[2]+(b[2]-a[2])*j/n];
      rod(p,lift(p,h-.015),m.steel,.062);
    }
  }
  function ring(f: Face, u: number, y: number, d: number) {
    const p=f(u,y,d), q=f(u+1,y,d);
    const yaw = -Math.atan2(q[2]-p[2],q[0]-p[0]);
    g.add(new THREE.TorusGeometry(.298,.071,5,16).rotateY(yaw),m.paint,p);
    for (const side of sides) {
      box(f,m.linen,u+side*.298,y,d,.136,.115,.144);
      box(f,m.linen,u,y+side*.298,d,.115,.136,.144);
    }
  }
  return { ...site, group, m, box, drum, slab, pane, line, rod, sign, rail, ring };
}

export type Port = ReturnType<typeof portKit>;
