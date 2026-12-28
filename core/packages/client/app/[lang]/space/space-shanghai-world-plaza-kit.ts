import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, planPoint, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { Members } from './space-shanghai-tower-members';
import { exteriorFinish } from './space-shanghai-finishes';
import { curtain } from './space-shanghai-curtain';
import { regentGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import { bedding } from './space-shanghai-garden';

export const grade = .21;
export const pair = [-1, 1] as const;
export const quarter = Math.PI / 2;
export const road = -.41;
export const heading = road + Math.PI / 4;
export const streetRadius = 32.74;
export const annexLevel = 10.74;
export const pitch = 3.8;
export const level = (floor: number) => 26.05 + (floor - 6) * pitch;
export const office = level(32);
export type Paint = THREE.Material;
export const flat = (f: Face, points: Plan) => points.map(([x,z]) => planPoint(f,x,z));
export const radial = (a: number, r = streetRadius): Point => [r*Math.sin(a), r*Math.cos(a)];

export function plazaKit(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, finish, group } = block('Shanghai World Plaza', [1088,2116.6], lots, material);
  const inside = (name: string, color: number, style: Parameters<typeof regentFinish>[1], light: number,
    roughness = .43, metal = .06) => regentFinish(finish(name,color,metal,roughness,light),style);
  const m = {
    stone: exteriorFinish(finish('rose granite',0xac8170,.096,.46,.106),'cladding'),
    pier: heritageFinish(finish('polished red granite',0x815849,.09,.34,.086),'granite'),
    band: exteriorFinish(finish('champagne spandrels',0xc0967c,.32,.337,.115),'cladding'),
    spine: exteriorFinish(finish('uplighted pilasters',0x976f5b,.225,.357,.364),'cladding'),
    smoke: curtain(finish('smoky grey offices',0x343740,.41,.156,.001),'crease'),
    glass: curtain(finish('recessed glass stacks',0x253646,.45,.151,.001),'laminate'),
    retail: curtain(finish('blue shopfronts',0x34606a,.37,.174,.001),'entrance'),
    hotel: curtain(finish('drawn curtains',0x607880,.39,.201,.001),'guestbay'),
    clear: regentGlass(finish('lobby and office glazing',0x9db9c2,.198,.148,.001)),
    crown: finish('sloping roof glass',0x426071,.46,.161,.114),
    roof: exteriorFinish(finish('service louvres',0x414044,.218,.516,.049),'louvre'),
    dark: finish('dark bronze',0x382c2a,.35,.337,.126),
    metal: finish('satin stainless steel',0xb8b9b6,.562,.268,.198),
    brass: heritageFinish(finish('gilded relief',0xedbd65,.493,.25,.731),'bronze'),
    trim: finish('warm light',0xffd49b,.09,.34,1.94),
    white: finish('cold cathode',0xd1ebff,.071,.23,2.49),
    red: finish('ruby',0xbb2434,.141,.39,1.138),
    paving: heritageFinish(finish('flamed pavers',0xb39685,.055,.701,.084),'paving'),
    jade: inside('verde marble',0x26413d,'calacatta',.449,.18,.133),
    marble: inside('ivory marble',0xf2eadb,'rose',.665,.239,.081),
    cream: inside('honed limestone',0xf7f0df,'solid',.609),
    ash: inside('oak veneer',0xd1a270,'walnut',.53),
    walnut: inside('sapele',0x744734,'walnut',.483),
    linen: inside('woven upholstery',0xc3b7a7,'linen',.504,.761),
    carpet: inside('pewter carpet',0x807870,'rug',.41,.89),
    ink: inside('graphite',0x252527,'soot',.36,.327,.158),
    diffuser: inside('opal diffusers',0xfff1d6,'shade',1.21,.373),
    leaf: bedding(finish('fronds',0x47703a,.032,.732,.169)),
  };
  m.leaf.side = THREE.DoubleSide;
  const queues = new Map<Paint, Members>();
  function batch(paint: Paint) {
    let q = queues.get(paint);
    if (!q) { q = new Members(g,paint); queues.set(paint,q); }
    return q;
  }
  // For the shafts and the annex, draft against the building axes. The
  // entrance is centred on the south arc, oblique to both of these grids.
  function at(x0 = 0, z0 = 0, angle = 0): Frame {
    const f = localFace(x0,z0,angle);
    const point = (x: number, z: number) => planPoint(f,x,z);
    const sub = (x: number, z: number, yaw = 0): Frame => at(...point(x,z),angle+yaw);
    function box(mat: Paint, x: number, y: number, z: number, w: number, h: number, d: number) {
      const at = batch(mat), l = x-w/2, r = x+w/2, b = y-h/2, t = y+h/2, p = z+d/2, q = z-d/2;
      const a=f(l,b,p), c=f(r,b,p), e=f(r,t,p), j=f(l,t,p);
      const k=f(l,b,q), n=f(r,b,q), s=f(r,t,q), v=f(l,t,q);
      at.quad(c,e,j,a); at.quad(n,s,e,c); at.quad(a,j,v,k);
      at.quad(k,v,s,n); at.quad(j,e,s,v); at.quad(k,n,c,a);
    }
    function bar(mat: Paint, a: Vec3, b: Vec3, width: number, count = 4, depth = width) {
      batch(mat).strut(f(...a),f(...b),width,count,depth);
    }
    function slab(mat: Paint, points: Plan, lo: number, hi: number, holes?: Plan[]) {
      g.extrude({points:flat(f,points),holes:holes?.map(h=>flat(f,h))},lo,hi-lo,mat);
    }
    function pane(mat: Paint, l: number, r: number, lo: number, hi: number, z: number,
      cells = 1, rows = 1, u = 0, v = 0) {
      batch(mat).quad(f(r,lo,z),f(r,hi,z),f(l,hi,z),f(l,lo,z),u,v,u+cells,v+rows);
    }
    function quad(mat: Paint, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
      batch(mat).quad(f(...a),f(...b),f(...c),f(...d));
    }
    function drum(mat: Paint, x: number, y: number, z: number, r: number, h: number, top=r, n=12) {
      g.add(new THREE.CylinderGeometry(top,r,h,n).rotateY(-angle),mat,f(x,y,z));
    }
    function text(mat: Paint, msg: string, x: number, y: number, z: number, w: number, h: number, depth=.031) {
      wordmark(g,f,font,msg,[x,y,z],w,h,mat,{depth,weight:0,spacing:.038,curveSegments:2});
    }
    // A solid relief cut in the local elevation plane, with a real edge
    // visible beyond the lettering, lift reveals and folded wall plaques.
    function relief(mat: Paint, shape: Plan, z: number, depth: number) {
      const path = new THREE.Shape(shape.map(([x,y]) => new THREE.Vector2(x,y)));
      const geo = new THREE.ExtrudeGeometry(path,{depth,bevelEnabled:false});
      g.add(geo.rotateY(-angle),mat,f(0,0,z));
    }
    return {f,point,sub,box,bar,slab,pane,quad,drum,text,relief};
  }
  function complete() {
    for (const row of queues.values()) row.flush();
    const result = group();
    for (const child of result.children as THREE.Mesh<THREE.BufferGeometry,Paint>[]) {
      if (child.material === m.clear || !child.material.userData.spaceShaderKey?.startsWith('bund-regent-')) continue;
      // Interior shader UVs store unblocked sky and bounced light. Keep the
      // floor contact on the correct storey, including the third-floor suite.
      const { position:p, normal:n, uv } = child.geometry.attributes;
      for (let i=0;i<p.count;i++) {
        const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
        const floor = y>100 ? office : x>32 && y>9 ? annexLevel : grade;
        const proximity = Math.max(0,1-Math.abs(y-floor)*2.8);
        const face = Math.max(n.getY(i),0);
        const lit = y>100 ? Math.hypot(x,z)/21 : x>31 ? .58 : Math.max(0,z-6)/24;
        uv.setXY(i,.719+Math.min(1,lit)*.208+.064*face-.176*proximity*(1-face),
          .091+.092*face+.119*Math.max(0,Math.min(1,lit)));
      }
    }
    return result;
  }
  return {m,g,at,batch,complete};
}

export type Plaza = ReturnType<typeof plazaKit>;
export interface Frame {
  f: Face;
  point(x: number,z: number): Point;
  sub(x: number,z: number,yaw?: number): Frame;
  box(mat: Paint,x: number,y: number,z: number,w: number,h: number,d: number): void;
  bar(mat: Paint,a: Vec3,b: Vec3,width: number,count?: number,depth?: number): void;
  slab(mat: Paint,points: Plan,lo: number,hi: number,holes?: Plan[]): void;
  pane(mat: Paint,l: number,r: number,lo: number,hi: number,z: number,cells?: number,rows?: number,u?: number,v?: number): void;
  quad(mat: Paint,a: Vec3,b: Vec3,c: Vec3,d: Vec3): void;
  drum(mat: Paint,x: number,y: number,z: number,r: number,h: number,top?: number,n?: number): void;
  text(mat: Paint,msg: string,x: number,y: number,z: number,w: number,h: number,depth?: number): void;
  relief(mat: Paint,shape: Plan,z: number,depth: number): void;
}
