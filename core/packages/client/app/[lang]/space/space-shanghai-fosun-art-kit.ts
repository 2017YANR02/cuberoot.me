import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, length, offsetPoint, ribbon, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import type { Vec3 } from './space-state';

// The N5 plan is rotated relative to the street grid. +x points northeast
// towards Lujiazui. +z points southeast. Heights are measured from the plaza.
export const level = { foyer: .025, stage: 8.85, gallery: 17.05, terrace: 22.45, roof: 27.95 };
export const stair: Plan = [[-5.65,-12.96],[4.85,-12.96],[4.85,-9.04],[-5.65,-9.04]];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const rect = (x: number, z: number, a: number, b: number): Plan =>
  [[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b]];

export function inset(plan: Plan, d: number) {
  return plan.map((p,i) => offsetPoint([plan[(i+plan.length-1)%plan.length], p, plan[(i+1)%plan.length]], 1, d));
}

// Circular fillets preserve the tangents of the two oblique river faces.
// Keep identical sample counts on paired returns, including inside bends.
export function fillet(plan: Plan, radius: number, steps = 6): Plan {
  return plan.flatMap(([x,z],i) => {
    const unit = (j: number): Point => {
      const p = plan[(i+j+plan.length)%plan.length], d = length(plan[i],p);
      return [(p[0]-x)/d,(p[1]-z)/d];
    };
    const [a,b] = unit(-1), [c,d] = unit(1);
    const sin = Math.abs(a*d-b*c), k = radius/sin;
    const cx = x+(a+c)*k, cz = z+(b+d)*k;
    const cut = k*(1+a*c+b*d);
    const start = Math.atan2(z+b*cut-cz,x+a*cut-cx);
    const turn = Math.atan2(b*c-a*d,-a*c-b*d);
    return range(steps+1).map((n): Point => {
      const t = start+turn*n/steps;
      return [cx+radius*Math.cos(t),cz+radius*Math.sin(t)];
    });
  });
}

// The mapped chamfers are short samples of the curved corners. Intersect
// the two long river edges and retain the lot's three straight land edges.
function envelope(outline: Plan): Plan {
  const local = outline.map(([x,z]): Point => [(x-z)*Math.SQRT1_2,(x+z)*Math.SQRT1_2]);
  const edge = (i: number) => {
    const [x,z] = local[i], [a,b] = local[i+1];
    const slope = (b-z)/(a-x);
    return { slope, intercept: z-slope*x };
  };
  const l = (local[11][0]+local[12][0])/2, r = (local[5][0]+local[6][0])/2;
  const back = (local[8][1]+local[9][1])/2;
  const a = edge(1), b = edge(3), tip = (b.intercept-a.intercept)/(a.slope-b.slope);
  return [[l,back],[r,back],[r,b.intercept+r*b.slope],[tip,a.intercept+tip*a.slope],[l,a.intercept+l*a.slope]];
}

export function fosunKit(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, finish, group, outline } = block('Fosun Foundation Shanghai', [-526,2731], lots, material);
  const footprint = envelope(outline(520214798));
  const plan = (d: number) => fillet(inset(footprint,d),Math.max(2.1,4.6-d*.34));
  const metal = (name: string, color: number, glow: number) =>
    heritageFinish(finish(name,color,.52,.34,glow),'bronze');
  const m = {
    sleeves: [
      heritageFinish(finish('outboard woven sleeves',0xe4b486,.54,.298,.038),'granite'),
      heritageFinish(finish('middle woven sleeves',0xd69862,.52,.31,.03),'granite'),
      heritageFinish(finish('inboard woven sleeves',0xbf885f,.51,.32,.023),'granite'),
    ],
    coupler: heritageFinish(finish('damper collars',0x6c5240,.43,.25,.095),'trim'),
    cinnabar: finish('cinnabar paint',0xa32621,.27,.35,.235),
    lacquer: heritageFinish(finish('vermilion cut ends',0xe04434,.17,.35,.378),'trim'),
    bronze: heritageFinish(finish('spun spandrels',0xc69b7f,.554,.261,.061),'trim'),
    gold: heritageFinish(finish('anodised trim',0xe5b881,.49,.242,.23),'trim'),
    dark: metal('shadow reveals',0x332721,.032),
    black: metal('lacquer and steel',0x35312f,.047),
    facing: heritageFinish(finish('smoked cladding',0x49413b,.335,.235,.128),'granite'),
    cane: heritageFinish(finish('woven patio chairs',0x95663f,.082,.531,.17),'wood'),
    glass: regentGlass(finish('clear folding wall',0x99b1ba,.22,.1,.002)),
    stone: exteriorFinish(finish('travertine',0xc6bdb0,.06,.45,.174),'terrace'),
    marble: exteriorFinish(finish('polished lobby floor',0xbfb3a2,.152,.334,.148),'marble'),
    flags: exteriorFinish(finish('terrace paving',0x76747b,.09,.6,.089),'terrace'),
    ivory: heritageFinish(finish('gallery lining',0xeceae3,.026,.64,.274),'granite'),
    walnut: heritageFinish(finish('walnut fittings',0x855335,.067,.47,.173),'wood'),
    seat: finish('linen upholstery',0xd9cbb5,.018,.85,.16),
    light: regentFinish(finish('warm cove lighting',0xffdc99,.071,.24,2.36),'wick'),
    white: regentFinish(finish('track lighting',0xfff4df,.066,.26,2.26),'wick'),
    red: finish('coral LEDs',0xeb4131,.075,.36,2.67),
    blue: finish('blue LEDs',0x5165ed,.051,.36,3.38),
    green: finish('jade LEDs',0x2bd481,.064,.34,2.85),
    teal: finish('glazed ceramic',0x1e7779,.23,.24,.19),
  };
  m.coupler.side = THREE.DoubleSide;
  m.cane.side = THREE.DoubleSide;
  function plate(points: Plan, y: number, mat: THREE.Material, down = false, hole = false) {
    const shape = shanghaiShape({points, holes: hole ? [stair] : []});
    const geo = new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2);
    if (down) {
      geo.index!.array.reverse();
      geo.computeVertexNormals();
    }
    g.add(geo,mat,[0,y,0]);
  }
  function strip(a: Plan, b: Plan, y: number, mat: THREE.Material, y2 = y) {
    const at = (p: Plan, h: number) => [...p,p[0]].map(([x,z]): Vec3 => [x,h,z]);
    ribbon(g,at(a,y),at(b,y2),mat);
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) {
    g.box([w,h,d],[x,y,z],mat);
  }
  function post(x: number, y: number, z: number, r: number, h: number, mat: THREE.Material, n = 12) {
    g.add(new THREE.CylinderGeometry(r,r,h,n),mat,[x,y,z]);
  }
  // Glass is a single, double-sided skin. There is no lower pane across
  // the central doorway. A continuous high light spans the opening.
  function glazing(face: Face, span: number, base: number, top: number, bays: number, opening = 0, door = 3.06) {
    const half = span/2, edge = opening/2;
    const pane = (x: number, w: number, low: number, high: number) => {
      const panel = new THREE.PlaneGeometry(w,high-low);
      const a = face(-1,0), b = face(1,0);
      panel.rotateY(Math.atan2(a[2]-b[2],b[0]-a[0]));
      g.add(panel,m.glass,face(x,(low+high)/2));
    };
    for (const side of [-1,1]) {
      const width = half-edge;
      pane(side*(edge+width/2),width,base,top);
      const count = Math.max(1,Math.round(width*bays/span));
      for (let i = side < 0 || edge ? 0 : 1; i<=count; i++) {
        const x = side*(edge+width*i/count);
        g.beam(face(x,base),face(x,top),i ? .069 : .117,m.black);
      }
      g.beam(face(side*edge,base+.075),face(side*half,base+.075),.127,m.dark);
    }
    if (opening) pane(0,opening,base+door,top);
    for (const y of [base+door,top-.057]) g.beam(face(-half,y),face(half,y),.104,m.black);
  }
  function complete() {
    const result = group();
    const basis = new THREE.Matrix4().makeRotationY(Math.PI/4).setPosition(0,.21,0);
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.applyMatrix4(basis);
    return result;
  }
  return { g,m,font,plan,plate,strip,box,post,glazing,complete };
}
export type FosunKit = ReturnType<typeof fosunKit>;
