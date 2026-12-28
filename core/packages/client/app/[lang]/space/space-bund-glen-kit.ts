import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { block, counterclockwise, front, offsetPoint, onFace, planPoint, removeCollinearCaps, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';

export type Mat = THREE.Material;
export type Mould = [height: number, projection: number, surface: Mat][];
export const pair = [-1, 1];
export const grade = .21; // block() places the origin .65 m below world zero.
export const at = (f: Face, x: number, z = 0): Face => (u, y, d = 0) => f(x + u, y, z + d);
export const series = (n: number, a: number, b: number) => Array.from({length:n}, (_,i) => a + (b-a)*i/(n-1));
export const betweenWalls = (f: Face, a: Point, b: Point) => front(planPoint(f,...b),planPoint(f,...a));

// Counterclockwise as seen from the street. The same samples define the hole,
// the bevel and the glazing, keeping the arch reveal watertight.
export function opening(x: number, bottom: number, width: number, h: number, r = 0): Plan {
  const a = width / 2, spring = bottom + h - r;
  const loop: Plan = [[x-a, bottom], [x+a, bottom]];
  if (r) {
    for (const t of series(17,0,Math.PI)) loop.push([x+a*Math.cos(t), spring+r*Math.sin(t)]);
  } else loop.push([x+a,spring],[x-a,spring]);
  return loop;
}

export function glenKit(lots: Lot, material: MaterialFactory, font: Font) {
  const {g, finish, group, outline} = block('Glen Line', [-1281.8,1177.45],lots,material);
  const stone = heritageFinish(finish('washed stone',0xbba68d,.015,.91,.06),'ashlar');
  const granite = heritageFinish(finish('cut granite',0xc4b8a8,.016,.95,.055),'granite');
  const patina = heritageFinish(finish('weathered blocks',0xb6a691,.018,.92,.051),'granite');
  const dressed = heritageFinish(finish('window surrounds',0xcbb79a,.019,.79,.071),'trim');
  const bead = heritageFinish(finish('fillets',0xe0d1b9,.015,.76,.09),'trim');
  const shade = heritageFinish(finish('rebates',0x927e69,.025,.89,.042),'trim');
  const joint = finish('mortar shadows',0x524538,.028,.93,.032);
  const shaft = heritageFinish(finish('shafts',0xd2c3b2,.027,.74,.09),'column');
  const wood = heritageFinish(finish('bronze doors',0x844e36,.31,.49,.076),'bronze');
  const bronze = heritageFinish(finish('door beads',0xb77950,.49,.37,.083),'bronze');
  const iron = heritageFinish(finish('window iron',0x302e2b,.46,.49,.021),'bronze');
  const metal = finish('parapet fittings',0x817c71,.42,.56,.038);
  const letters = finish('lit lettering',0xae795d,.42,.31,2.55);
  const brass = finish('brass plates',0xd7ab68,.57,.32,.27);
  const lamp = finish('lamp lenses',0xffe1b4,.055,.28,2.42);
  const glass = [
    heritageFinish(finish('cool glazing',0x354858,.127,.249,.021),'window'),
    heritageFinish(finish('shaded glazing',0x252c35,.12,.281,.019),'window'),
    heritageFinish(finish('blinds',0x68675f,.131,.35,.052),'window'),
    heritageFinish(finish('lit offices',0x4b4e50,.112,.331,.46),'window'),
  ];
  const lobby = heritageFinish(finish('transoms',0x382f2b,.122,.367,.305),'display');
  const stoneFloor = heritageFinish(finish('entrance paving',0xc1b6ab,.023,.66,.066),'paving');
  const roof = heritageFinish(finish('roofing',0x605c57,.18,.74,.023),'slate');
  const sky = heritageFinish(finish('skylights',0x63858b,.19,.313,.047),'window');
  const yew = finish('clipped pines',0x2f422a,.01,.95,.146);
  const foliage = finish('pine tips',0x5e6b33,.024,.85,.208);

  // Facets that do not need separate objects (e.g. hundreds of panes, mitred
  // copings and rustication reveals) are buffered once per material.
  const patches = new Map<Mat,{positions: number[];uvs: number[]}>();
  function tri(m: Mat, a: Vec3, b: Vec3, c: Vec3, uv?: number[]) {
    let batch = patches.get(m);
    if (!batch) { batch = {positions:[],uvs:[]}; patches.set(m,batch); }
    batch.positions.push(...a,...b,...c);
    if (uv) { batch.uvs.push(...uv); return; }
    const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
    const ex=c[0]-a[0], ey=c[1]-a[1], ez=c[2]-a[2];
    const nx=Math.abs(dy*ez-dz*ey), ny=Math.abs(dz*ex-dx*ez), nz=Math.abs(dx*ey-dy*ex);
    const i=nx>nz ? 2 : 0, j=ny>nx && ny>nz ? (i===2 ? 0 : 2) : 1;
    batch.uvs.push(a[i],a[j],b[i],b[j],c[i],c[j]);
  }
  function quad(m: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
    tri(m,a,b,c); tri(m,a,c,d);
  }
  function rect(f: Face, x: number, y: number, w: number, h: number, out: number, m: Mat) {
    const a=f(x-w/2,y-h/2,out), b=f(x+w/2,y-h/2,out), c=f(x+w/2,y+h/2,out), d=f(x-w/2,y+h/2,out);
    tri(m,a,b,c,[0,0,1,0,1,1]); tri(m,a,c,d,[0,0,1,1,0,1]);
  }
  // The shared finish accepts signed offsets from a local wall light at
  // (256,256), in metres. Use the reveal itself, without a second light card.
  function litQuad(m: Mat, a: Vec3,b: Vec3,c: Vec3,d: Vec3, left:number, right:number, y:number, falloff=1) {
    const height=(p:Vec3)=>256+(p[1]-y)*(p[1]<y ? falloff : 1);
    const l=256+left*falloff, r=256+right*falloff;
    tri(m,a,b,c,[l,height(a),r,height(b),r,height(c)]);
    tri(m,a,c,d,[l,height(a),r,height(c),l,height(d)]);
  }
  function lampWall(f: Face, x: number, y: number, w: number, h: number, lamp: Point, m: Mat, out=0, falloff=1) {
    const l=x-w/2, r=x+w/2, b=y-h/2, t=y+h/2;
    litQuad(m,f(l,b,out),f(r,b,out),f(r,t,out),f(l,t,out),l-lamp[0],r-lamp[0],lamp[1],falloff);
  }
  function fill(f: Face, plan: Plan, z: number, m: Mat, holes: Plan[] = []) {
    if (!holes.length && plan.length===4) {
      const [[a,b],[c,d],[e,h],[i,j]]=plan;
      if (a===i && b===d && c===e && h===j && c>a && h>b) return rect(f,(a+c)/2,(b+h)/2,c-a,h-b,z,m);
    }
    const points = (p: Plan) => p.map(([x,y]) => new THREE.Vector2(x,y));
    const indices = THREE.ShapeUtils.triangulateShape(points(plan),holes.map(points));
    const verts = [...plan,...holes.flat()].map(([x,y])=>f(x,y,z));
    for (const [a,b,c] of indices) tri(m,verts[a],verts[b],verts[c]);
  }
  function surround(f: Face, outer: Plan, d0: number, inner: Plan, d1: number, m: Mat, closed = true) {
    for (let i=0;i<outer.length-(closed ? 0 : 1);i++) {
      const j=(i+1)%outer.length;
      quad(m,f(...outer[i],d0),f(...outer[j],d0),f(...inner[j],d1),f(...inner[i],d1));
    }
  }
  function raised(f: Face, plan: Plan, back: number, out: number, m: Mat) {
    const loop=counterclockwise(plan);
    fill(f,loop,out,m);
    surround(f,loop,back,loop,out,m); // reverse the reveal for an applied carving
  }
  function panel(f: Face, x: number, y: number, w: number, h: number, out: number, depth: number, m: Mat) {
    const plan=opening(x,y-h/2,w,h);
    rect(f,x,y,w,h,out,m);
    surround(f,plan,out-depth,plan,out,m);
  }
  // Free-standing stones can also be seen from the roof side of the railing.
  function solid(f: Face, x: number, y: number, w: number, h: number, out: number, depth: number, m: Mat) {
    panel(f,x,y,w,h,out,depth,m);
    const d=out-depth;
    quad(m,f(x-w/2,y-h/2,d),f(x-w/2,y+h/2,d),f(x+w/2,y+h/2,d),f(x+w/2,y-h/2,d));
  }
  function fillet(f: Face, x: number, y: number, w: number, h: number, z: number, t: number, m: Mat) {
    const outer=opening(x,y-h/2,w,h), inner=opening(x,y-h/2+t,w-t*2,h-t*2);
    surround(f,outer,z,inner,z,m);
    surround(f,outer,z-t*.64,outer,z,m);
    surround(f,inner,z,inner,z-t*.63,m);
  }
  function roundel(f: Face,x:number,y:number,r:number,out:number,m:Mat,sides=12) {
    const loop=Array.from({length:sides},(_,i):Point=>[x+r*Math.cos(i*2*Math.PI/sides),y+r*Math.sin(i*2*Math.PI/sides)]);
    raised(f,loop,out-r*.205,out,m);
  }
  // A continuous edge may turn a corner, cross a three-sided bay window
  // and return along a wing. Offsetting the plan preserves its mitres.
  function profile(plan: Plan, sections: Mould, closed = false, lamp?:Point) {
    const ring=closed ? counterclockwise(plan) : plan;
    const spine=closed ? [ring[ring.length-1],...ring,ring[0]] : ring;
    const cache=new Map<number,Plan>();
    // Signed arc length lets one beam wrap across the turned corner stones.
    const offset=lamp ? [-lamp[0]] : [];
    if(lamp) for(let i=1;i<ring.length;i++) {
      const [x,z]=ring[i], [u,v]=ring[i-1];
      offset.push(offset[i-1]+Math.hypot(x-u,z-v));
    }
    function row([height,projection]: Mould[number]): Vec3[] {
      let path=cache.get(projection);
      if (!path) {
        path=ring.map((_,i)=>offsetPoint(spine,i+Number(closed),-projection));
        cache.set(projection,path);
      }
      return path.map(([x,z])=>[x,height,z]);
    }
    let a=row(sections[0]);
    for (const section of sections.slice(1)) {
      const b=row(section);
      for(let i=0;i<ring.length-(closed?0:1);i++) {
        const j=(i+1)%ring.length;
        if(lamp) litQuad(section[2],a[j],a[i],b[i],b[j],offset[j],offset[i],lamp[1],1.54);
        else quad(section[2],a[i],b[i],b[j],a[j]);
      }
      a=b;
    }
  }
  function shelf(f: Face, x: number, width: number, sections: Mould) {
    profile([planPoint(f,x+width/2),planPoint(f,x-width/2)],sections);
    const section: Plan = sections.map(([y,out])=>[out,y]);
    const side = (s:number):Face => (d,y,w=0)=>f(x+s*(width/2+w),y,-s*d);
    for(const s of pair) fill(side(s),section.map(([out,y])=>[-s*out,y]),0,sections[1][2]);
  }
  function inscription(f: Face, text: string, u: number, y: number, d: number, width: number, h: number, m: Mat, thick=0) {
    const shapes=font.generateShapes(text,1);
    const geo=thick ? new THREE.ExtrudeGeometry(shapes,{depth:thick,bevelEnabled:false,curveSegments:2}) : new THREE.ShapeGeometry(shapes,2);
    if (geo instanceof THREE.ExtrudeGeometry) removeCollinearCaps(geo);
    geo.computeBoundingBox();
    const b=geo.boundingBox!, extent=b.getSize(new THREE.Vector3()), c=b.getCenter(new THREE.Vector3());
    geo.translate(-c.x,-c.y,0).scale(width/extent.x,h/extent.y,1).translate(u,y,d);
    onFace(g,f,geo,m);
  }
  function result() {
    for (const [m,{positions,uvs}] of patches) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
      geo.computeVertexNormals();
      g.add(geo,m);
    }
    return group();
  }
  return {g, finish, outline, result, tri,quad,rect,lampWall,fill,surround,raised,panel,solid,fillet,roundel,profile,shelf,inscription,
    stone,granite,patina,dressed,bead,shade,joint,shaft,wood,bronze,iron,metal,letters,brass,lamp,glass,lobby,stoneFloor,roof,sky,yew,foliage};
}

export type GlenKit = ReturnType<typeof glenKit>;
