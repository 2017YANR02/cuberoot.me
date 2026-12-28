import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, length, localFace, panel, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pair = [-1, 1] as const;
export const lobby = .29, boarding = 5.75, roof = 10.04;
export const escalator = { start: -5.94, end: 3.98, pitch: 1.64, width: 1.49, gap: 1.794, count: 32 };
// Shared by both the curtain wall and the two mitred boarding tubes.
export const throatHalfWidth = [0,1.799,1.455] as const;
export const boxPlan = (x0: number, x1: number, z0: number, z1: number): Plan =>
  [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];

function edge(a: Point, b: Point) {
  const mid = between(a,b,.5);
  const face = localFace(mid[0],mid[1],Math.atan2(b[1]-a[1],b[0]-a[0]));
  return { a,b,mid,face,width:length(a,b) };
}
export type Edge = ReturnType<typeof edge>;

// The OSM footprint joins the boarding pavilion, the short glazed arm
// and the parked long bridge into a single ring. Preserve their junctions.
// Positive x runs along the skylight, positive z points to the gangways.
function survey(ring: Plan) {
  // The two long edges identify where the mapped ring leaves the hall.
  // A changed ring must be resurveyed before it can carry the two tubes.
  if (ring.length!==24 || length(ring[10],ring[11])<40 || length(ring[14],ring[15])<20)
    throw new Error('Check boarding bridge junctions on Shanghai way 656626143');
  const [a,b,d] = [ring[10],ring[14],ring[17]];
  const arm = (start: Point, end: Point) => {
    const angle = Math.atan2(end[1]-start[1],end[0]-start[0]);
    return { face: localFace(start[0],start[1],angle), span: length(start,end), angle };
  };
  const main = arm(between(a,b,.5),ring[12]);
  const east = arm(between(b,d,.5),between(ring[15],ring[16],.5));
  const shell = [...ring.slice(0,11),b,...ring.slice(17)];
  const cuts = [.42,.41,.55,.53,.74,.74,1.79,1.24,.94,1.89,0,0,0,.71,.83,1.49,1.44,1.77,2.14];
  const rounded = shell.map((p,i) => {
    const trim = (j: number) => {
      const q = shell[(i+j+shell.length)%shell.length];
      return between(p,q,cuts[i]/length(p,q));
    };
    return { p, a:trim(-1), b:trim(1) };
  });
  const portals = [edge(rounded[4].b,rounded[5].a),edge(a,b),edge(b,d)];
  const contour:Plan = [], panels:Edge[] = [];
  const openings = new Map<number,number>();
  // Exterior normals on this survey point to the left of the clockwise ring.
  for (const [i,{p,a,b}] of rounded.entries()) {
    const n = cuts[i] ? Math.ceil(cuts[i]*2.8)+1 : 0;
    for (let j=0; j<n; j++) {
      const t = j/n;
      contour.push(between(between(a,p,t),between(p,b,t),t));
    }
    contour.push(b);
    const entrance = i===4 ? 0 : i===10 ? 1 : i===11 ? 2 : -1;
    if (entrance!==-1) openings.set(contour.length-1,entrance);
  }
  for (let i=0; i<contour.length; i++) panels.push(edge(contour[i],contour[(i+1)%contour.length]));
  return { main,east,portals,contour,panels,openings };
}

export function pierKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('North Bund Boarding Pavilion 2',[-319.8,429.4],lots,material);
  const { g,finish } = site;
  const bearing = -70.2*Math.PI/180, c = Math.cos(bearing), s = Math.sin(bearing);
  const map = survey(site.outline(656626143).map(([x,z]) => [c*x+s*z,c*z-s*x]));
  const m = {
    skin: architecturalGlass(finish('blue insulating glass',0x719cae,.31,.172,.009)),
    clear: regentGlass(finish('gangway glazing',0xa2c0c7,.13,.123,.005)),
    frame: finish('mullions',0x2a3946,.437,.283,.076),
    alloy: finish('aluminium cassettes',0xb0bbc0,.383,.352,.121),
    chrome: finish('machined fittings',0xc6d0d4,.705,.229,.185),
    steel: finish('galvanised steel',0x657681,.532,.329,.114),
    white: finish('painted gantry',0xe2e2da,.25,.399,.153),
    roof: exteriorFinish(finish('bitumen roof',0x42484d,.113,.711,.038),'tarmac'),
    boot: finish('accordion bellows',0x383f47,.175,.604,.066),
    black: finish('rubber gaskets',0x19212a,.18,.519,.039),
    deck: finish('gangway tread',0x556a75,.08,.683,.196),
    stone: exteriorFinish(finish('doorstep granite',0xb2aea4,.051,.665,.102),'court'),
    floor: exteriorFinish(finish('lobby terrazzo',0xd6d2c3,.076,.426,.233),'terrace'),
    ocean: finish('blue carpet',0x396783,.041,.816,.243),
    ink: finish('marine blue',0x19314c,.085,.627,.257),
    green: finish('enamel columns',0x207c72,.212,.346,.296),
    oak: exteriorFinish(finish('timber',0x966546,.075,.442,.193),'timber'),
    plaster: finish('ceiling baffles',0xf0ede4,.063,.701,.302),
    red: finish('red canvas',0xa8243c,.053,.697,.182),
    gold: finish('safety yellow',0xf3bc50,.179,.475,.302),
    leaves: bedding(finish('foliage',0x619448,.032,.718,.115)),
    warm: galleryLight(finish('warm white globes',0xffdda6,.043,.376,1.264)),
    light: galleryLight(finish('opal diffusers',0xe3f6ff,.09,.312,1.412)),
    go: galleryLight(finish('teal wayfinding',0x70efc5,.12,.324,1.141)),
  };
  const records = new Map<THREE.Material,Members>();
  function stock(mat: THREE.Material) {
    let batch = records.get(mat);
    if (!batch) { batch = new Members(g,mat); records.set(mat,batch); }
    return batch;
  }
  function rod(a: Vec3,b: Vec3,w: number,mat: THREE.Material,n=4,d=w) {
    stock(mat).strut(a,b,w,n,d);
  }
  function box(face: Face, size: Vec3, at: Vec3, mat: THREE.Material) {
    panel(g,face,size,at,mat);
  }
  function disk(p: Vec3,r: number,h: number,mat: THREE.Material,n=16,top=r) {
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,p);
  }
  function slab(points: Plan, level: number, h: number,mat: THREE.Material,holes?: Plan[]) {
    g.extrude({points,holes},level-h,h,mat);
  }
  function glass(f: Face, a:number,b:number,y:number,h:number,z=0,mat=m.clear) {
    stock(mat).quad(f(a,y,z),f(b,y,z),f(b,y+h,z),f(a,y+h,z),0,0,h,b-a);
  }
  function rail(a:Vec3,b:Vec3,hand=m.chrome,h=1.063) {
    const point = (t:number,rise:number): Vec3 =>
      [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+rise,a[2]+(b[2]-a[2])*t];
    const w = Math.hypot(b[0]-a[0],b[2]-a[2]);
    stock(m.clear).quad(point(0,.074),point(0,h-.05),point(1,h-.05),point(1,.074),0,0,w,h);
    rod(point(0,.074),point(1,.074),.071,m.steel);
    rod(point(0,h),point(1,h),.065,hand,8);
    const count=Math.max(1,Math.ceil(w/1.478));
    for(let i=0;i<=count;i++){
      const t=(.032+(w-.064)*i/count)/w;
      rod(point(t,.018),point(t,h),.039,m.chrome);
    }
  }
  function plate(f: Face, x0:number,x1:number,z0:number,z1:number,y:number,h:number,mat:THREE.Material) {
    slab(boxPlan(x0,x1,z0,z1).map(([x,z])=>planPoint(f,x,z)),y,h,mat);
  }
  function group() {
    for (const b of records.values()) b.flush();
    const result = site.group();
    for(const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-bearing);
    return result;
  }
  return {g,m,font,map,stock,rod,box,disk,slab,glass,rail,plate,group};
}
export type Pier = ReturnType<typeof pierKit>;
