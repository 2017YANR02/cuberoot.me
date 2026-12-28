import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, localFace, offsetPoint, panel, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { heritageFinish } from './space-bund-heritage-finish';
import { palaceFinish } from './space-bund-palace-finish';
import { bundFlag } from './space-bund-flag';

// South Building survey, reproduced in 悍马《和平饭店南楼抗震加固及改造工程》
// https://m.shhorse.com/Mobile/MArticles/wwjzjgdxal_1_page2.html
// Elevations above the entrance floor, 100 mm above the pavement. The attic
// occupies only the west half. The two reinstated lanterns rise above it.
export const levels = [0, 6.10, 10.35, 14.60, 18.85, 23.10, 28.28];
export const roofY = levels[6], ridgeY = 32.43;
export const axis = 35.4, span = 70.04;
export const north = localFace(-axis, 8.5, 0);
export const both = [-1, 1];
export const series = (count: number) => Array.from({ length: count }, (_, i) => i);
export const shift = (f: Face, x: number, z = 0): Face => (u, y, d = 0) => f(x + u, y, z + d);
export const side = (a: Point, b: Point) => front(planPoint(north, ...b), planPoint(north, ...a));

// The Nanjing Road rail runs east to west. The river return follows the
// original oblique edge rather than forcing a right angle at the street.
export const eastEnd: Point = [-2.78, -17.23];
export const corner: Point = [-5.12, -5.46];
export const river = side(eastEnd, corner);
export const riverWidth = length(eastEnd, corner);
export const eastTower: Plan = [corner, [-6.55,-3.77], [-6.53,-1.13], [-4.43,1.45], [-1.75,1.45], [0,0]];
export const westTower: Plan = [[span,0], [72.02,2.36], [74.95,2.36], [77.04,.06]];
export const shell: Plan = [eastEnd, ...eastTower, ...westTower,
  [77.04,-17.05], [40.33,-17.05], [40.33,-20.41], [30.47,-20.41], [30.47,-17.23]];
export const annex: Plan = [[77.04,.06],[84.10,.16],[84.10,-14.02],[77.04,-14.02]];

export type Mat = THREE.Material;
export type Studio = ReturnType<typeof palaceKit>;
export type Aperture = { x: number; w: number; lo: number; hi: number; rise?: number };
export function arc(x: number, y: number, rx: number, ry: number, n = 12, a = 0, b = Math.PI): Plan {
  return series(n+1).map(i => {
    const u = a+(b-a)*i/n;
    return [x-rx*Math.cos(u), y+ry*Math.sin(u)];
  });
}
export function rect(x: number, w: number, lo: number, hi: number): Plan {
  return [[x-w/2,lo],[x-w/2,hi],[x+w/2,hi],[x+w/2,lo]];
}
export function line({ x, w, lo, hi, rise = 0 }: Aperture, margin = 0, n = 12): Plan {
  if (!rise) return rect(x, w+2*margin, lo-margin, hi+margin);
  return [[x-w/2-margin,lo-margin],...arc(x,hi-rise,w*.5+margin,rise+margin,n),[x+w/2+margin,lo-margin]];
}

export function palaceKit(lots: Lot, material: MaterialFactory, font: Font) {
  const footprint = lots.get('way/177998982')!.points;
  // The straight, 70 m north wall between the two octagonal bays is the
  // longest segment. Anchor there even if the polygon starts on a new node.
  let a = footprint[0], b = footprint[1];
  for (let i=1; i<footprint.length; ++i) {
    if (length(footprint[i-1],footprint[i]) > length(a,b)) [a,b]=[footprint[i-1],footprint[i]];
  }
  if (a[0] < b[0]) [a,b]=[b,a];
  const heading = Math.atan2(b[1]-a[1], b[0]-a[0]);
  const [cx,,cz] = localFace(...a, heading)(axis, 0, -8.5);
  const { g, finish, group } = block('Palace Hotel Peace South', [cx,cz], lots, material);
  g.group.position.y = -.34;
  const paint = (part: string, color: number, type: Parameters<typeof palaceFinish>[1],
    metal = .026, rough = .809, light = .027) => palaceFinish(finish(part,color,metal,rough,light),type);
  const m = {
    ivory: paint('glazed white facing brick',0xe3dad1,'ivory',.028,.647,.027),
    clay: paint('pressed red brick',0xb7745e,'clay'),
    terra: paint('rubbed terracotta',0xae6d56,'terra'),
    ashlar: paint('rusticated granite',0x9d9286,'ashlar'),
    carve: paint('carved sandstone',0xb2a48e,'carve'),
    pale: paint('limestone arrises',0xd6cab3,'carve'),
    rebate: paint('recessed mouldings',0x795c48,'carve',.035,.849,.012),
    iron: heritageFinish(finish('wrought iron',0x322f2c,.494,.388,.034),'bronze'),
    oak: heritageFinish(finish('dark timber sashes',0x4b3225,.153,.459,.035),'wood'),
    brass: heritageFinish(finish('brushed bronze',0xab8553,.512,.323,.252),'bronze'),
    gold: paint('channel letters',0xc89e51,'channel',.519,.276,.037),
    lamp: finish('opal pendants',0xffdd96,.057,.333,2.42),
    sign: finish('white illuminated letters',0xfff8dc,.068,.352,1.58),
    red: finish('enamelled red lightbox',0xcf1325,.121,.482,1.66),
    shadow: finish('vestibule shadows',0x191a1b,.035,.91,.018),
    show: heritageFinish(finish('display recesses',0x614736,.202,.312,.561),'display'),
    clear: regentGlass(finish('shopfront plate glass',0x9fc3cb,.035,.109,.001)),
    glass: [
      heritageFinish(finish('blue panes',0x4b6471,.194,.212,.044),'window'),
      heritageFinish(finish('overcast panes',0x657881,.164,.297,.072),'window'),
      heritageFinish(finish('muslin curtains',0x776658,.152,.367,.475),'window'),
    ],
    green: paint('box and palm leaves',0x507035,'topiary',.023,.864,.014),
    copper: paint('oxidised copper',0x357f7b,'verdigris',.271,.537,.075),
    deck: paint('terrace decking',0xb06950,'deck'),
    slate: heritageFinish(finish('attic slate',0x54545a,.134,.704,.041),'slate'),
    linen: finish('parasol canvas',0xe7d7b8,.033,.894,.15),
  };
  m.green.side = m.linen.side = THREE.DoubleSide;

  // Record a single triangle sheet per material for profiles, punched
  // facings and soffits. Box and lathe parts join these in CityGeometry.
  const patches = new Map<Mat, { xyz: number[]; uv: number[] }>();
  function vertex(p: Vec3, uv: Point, mat: Mat) {
    let batch = patches.get(mat);
    if (!batch) {
      batch = { xyz: [], uv: [] };
      patches.set(mat,batch);
    }
    batch.xyz.push(...p);
    batch.uv.push(...uv);
  }
  function quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, mat: Mat) {
    vertex(a,[0,0],mat); vertex(b,[1,0],mat); vertex(c,[1,1],mat);
    vertex(c,[1,1],mat); vertex(d,[0,1],mat); vertex(a,[0,0],mat);
  }
  function plane(f: Face, x: number, lo: number, hi: number, z: number, w: number, mat: Mat) {
    const l=x-w/2, r=x+w/2;
    quad(f(l,lo,z),f(r,lo,z),f(r,hi,z),f(l,hi,z),mat);
  }
  // Sash bars butt into the jambs. A dentil under the cornice needs an
  // exposed soffit, but no top face. Omit the buried ends and backs.
  function strip(f: Face, x: number, lo: number, hi: number, back: number, z: number, w: number,
    mat: Mat, axis: 'vertical'|'horizontal'|'dentil') {
    const l=x-w/2, r=x+w/2;
    plane(f,x,lo,hi,z,w,mat);
    if (axis!=='horizontal') {
      quad(f(l,lo,back),f(l,lo,z),f(l,hi,z),f(l,hi,back),mat);
      quad(f(r,lo,z),f(r,lo,back),f(r,hi,back),f(r,hi,z),mat);
    }
    if (axis!=='vertical') quad(f(l,lo,back),f(r,lo,back),f(r,lo,z),f(l,lo,z),mat);
    if (axis==='horizontal') quad(f(l,hi,z),f(r,hi,z),f(r,hi,back),f(l,hi,back),mat);
  }
  // Clockwise contours make the outer returns face away from the centre.
  // Invert the order for jambs, arch soffits and letter counters.
  function rim(f: Face, loop: Plan, z: number, back: number, mat: Mat, hole = false) {
    const clockwise = loop.reduce((sum, [x,y], i) => {
      const p=loop[(i+1)%loop.length];
      return sum+x*p[1]-y*p[0];
    },0) < 0;
    for (const [i,p] of loop.entries()) {
      const q=loop[(i+1)%loop.length];
      const A=f(...p,z), B=f(...q,z), C=f(...q,back), D=f(...p,back);
      if (clockwise !== hole) quad(A,B,C,D,mat);
      else quad(B,A,D,C,mat);
    }
  }
  // An open-backed facing needs no hidden cap. Openings and their reveals
  // share the same vertices, including the elliptical heads of the windows.
  function skin(f: Face, boundary: Plan, z: number, mat: Mat, holes: Plan[] = [],
    returns = 0, outer = false, jamb = mat, lamp?: Point) {
    const vectors = (points: Plan) => points.map(p => new THREE.Vector2(...p));
    const indices = THREE.ShapeUtils.triangulateShape(vectors(boundary),holes.map(vectors));
    const points = [boundary,...holes].flat();
    for (const [i,j,k] of indices) {
      const [a,b,c]=[points[i],points[j],points[k]];
      // A triangulator may bridge three collinear glyph points. Reject
      // slivers below the precision of the welded metre mesh before upload.
      const twiceArea=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
      if (Math.abs(twiceArea)<.000008*Math.max(length(a,b),length(b,c),length(c,a))) continue;
      for (const p of [a,b,c]) {
        // The heritage material locates a wall sconce at UV (256,256).
        const uv: Point=lamp?[256+p[0]-lamp[0],256+p[1]-lamp[1]]:p;
        vertex(f(...p,z),uv,mat);
      }
    }
    if (!returns) return;
    if (outer) rim(f,boundary,z,z-returns,mat);
    for (const h of holes) rim(f,h,z,z-returns,jamb,true);
  }
  function box(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) {
    panel(g,f,[w,h,d],[x,y,z],mat);
  }
  function rod(f: Face, p: Vec3, q: Vec3, w: number, mat: Mat, d = w, round = false) {
    g.beam(f(...p),f(...q),w,mat,d,round);
  }
  function drum(f: Face, x: number, z: number, lo: number, hi: number, r: number, mat: Mat,
    top = r, n = 10) {
    g.add(new THREE.CylinderGeometry(top,r,hi-lo,n),mat,f(x,(lo+hi)/2,z));
  }
  function oval(f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat, n = 12) {
    skin(f,arc(x,y,w/2,h/2,n,0,Math.PI*2).slice(0,-1),z,mat);
  }
  // The section follows the entire perimeter with mitred joins. Each
  // pair is (outset, height). This also keeps the small corner bays crisp.
  function course(points: Plan, y: number, section: Plan, mat: Mat, closed = true) {
    const path = closed?[points[points.length-1],...points,points[0]]:points;
    const slice = ([d,h]: Point) => points.map((_,i) => {
      const [x,z] = offsetPoint(path,closed?i+1:i,d);
      return north(x,y+h,z);
    });
    let bottom = slice(section[0]);
    for (const p of section.slice(1)) {
      const top = slice(p);
      for (const i of series(closed?points.length:points.length-1)) {
        const next = (i+1)%points.length;
        quad(bottom[i],bottom[next],top[next],top[i],mat);
      }
      bottom = top;
    }
  }
  // Width is in metres. Use the typeface's spacing, including the thin
  // uprights of the Longines logotype. Only applied signs need real depth.
  function text(f: Face, str: string, x: number, y: number, z: number, w: number, h: number, mat: Mat, depth = 0) {
    for (const c of str) if (!font.data.glyphs[c]) throw new Error('Missing Palace Hotel glyph '+c);
    const shapes = font.generateShapes(str,1);
    const bounds = new THREE.Box2().setFromPoints(shapes.flatMap(s => s.getPoints(4)));
    const size = bounds.getSize(new THREE.Vector2()), centre = bounds.getCenter(new THREE.Vector2());
    function trace(path: THREE.Path) {
      const pts = path.getPoints(h<.28?2:3).map<Point>(p => [x+(p.x-centre.x)*w/size.x, y+(p.y-centre.y)*h/size.y]);
      // Adjacent curve and line commands sometimes end on the same point.
      // Simplify the outline itself so the front and the edge stay welded.
      const loop = pts.filter((p,i) => length(p,pts[(i+1)%pts.length])>.00008);
      for (let i=loop.length-1;i>=0 && loop.length>3;--i) {
        const p=loop[(i+loop.length-1)%loop.length], q=loop[i], r=loop[(i+1)%loop.length];
        const d=Math.abs((p[0]-q[0])*(r[1]-q[1])-(p[1]-q[1])*(r[0]-q[0]));
        if (d<length(p,r)*Math.max(.00007,h*.0017)) loop.splice(i,1);
      }
      return loop;
    }
    for (const s of shapes) skin(f,trace(s),z+depth,mat,s.holes.map(trace),depth,true);
  }
  // The common flag follows the river wind in city coordinates. Rotate
  // only its attachment, so it agrees with the flags on the other roofs.
  const flagMats = new Set<Mat>();
  function flag(foot: Vec3, height: number, fly: number) {
    const pos = new THREE.Vector3(...foot).applyAxisAngle(new THREE.Vector3(0,1,0),-heading);
    bundFlag(g,(...args)=>{
      const mat=finish(...args);
      flagMats.add(mat);
      return mat;
    },pos.toArray(),height,fly);
  }
  function complete() {
    for (const [mat,batch] of patches) {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(batch.xyz,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(batch.uv,2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    const result=group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      if (!flagMats.has(mesh.material)) mesh.geometry.rotateY(-heading);
      mesh.geometry.computeBoundingSphere();
    }
    return result;
  }
  return { g, m, quad, plane, strip, skin, rim, box, rod, drum, oval, course, text, flag, complete };
}
