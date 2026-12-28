import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { block, localFace, wordmark, type Lot, type Point, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { heritageFinish } from './space-bund-heritage-finish';

// No. 429 North Nanquan Road. The survey fixes the centre and bearing.
// u runs north along the entry frontage, v east towards the arrival court.
// All levels below are measured up from the pedestrian entrance.
export const origin: Point = [1267.025,2250.325];
export const heading = Math.atan2(-9.45,47.35)-Math.PI/2;
const grade = .21;
export const rise = 4.5;
export const firstPlate = 17;
export const lobbyDeck = 7.32;
export const top = 193.5;
export const service = [13,25]; // Two inferred plant bands in the stack.
export const level = (i: number) => firstPlate+i*rise;
export const shared = level(5); // Level 9 in the letting schedule, which skips 4.
export const suite = level(34); // Level 40, one below the uppermost occupied plate.
export const U = 24.28, V = 23.94;
export const hallU = 23.56, hallV = 23.41;
export const coreU = 14.62, coreV = 9.62;
export const halves = [-1,1] as const;
export const pi = Math.PI;
export type Mat = THREE.Material;

export function swivel([u,h,v]:Vec3, turn:number):Vec3 {
  const c = Math.cos(turn), s = Math.sin(turn);
  return [u*c-v*s,h,u*s+v*c];
}

export function kit(lots:Lot, material:MaterialFactory, font:Font) {
  const site = block('Taikang Insurance Tower',origin,lots,material);
  const {g,finish} = site;
  const align = localFace(0,0,heading);
  const pt = (u:number, h:number, v:number) => align(u,h+grade,v);
  const at = ([u,h,v]:Vec3) => pt(u,h,v);
  // Catch a moved lot before the model can be placed over the shared drive.
  const footprint = site.outline(899205735);
  if (footprint.length !== 4 || footprint.some(([x,z]) => {
    const u = x*Math.cos(heading)+z*Math.sin(heading);
    const v = z*Math.cos(heading)-x*Math.sin(heading);
    return Math.abs(Math.abs(u)-24.5)>.18 || Math.abs(Math.abs(v)-24.13)>.18;
  })) throw Error('Review Pudong Financial Plaza T1 footprint');

  const m = {
    skin: curtain(finish('Solar glass',0x527789,.416,.178,.002),'bluecap'),
    clear: regentGlass(finish('Low iron glass',0xafd3dc,.244,.13,.006)),
    veil: architecturalGlass(finish('Laminated screens',0x6b9999,.265,.171,.008)),
    vent: exteriorFinish(finish('Plant screens',0x586874,.341,.429,.045),'louvre'),
    fin: exteriorFinish(finish('Twisted shades',0xc8d2d5,.371,.292,.059),'aluminium'),
    edge: finish('Aluminium edges',0xdfe6e6,.407,.259,.115),
    steel: finish('Satin stainless steel',0x9ba7ac,.633,.235,.074),
    frame: finish('Manganese frames',0x2a3743,.424,.338,.049),
    bronze: finish('Champagne metal',0xb29364,.569,.284,.138),
    paving: exteriorFinish(finish('Apron granite',0x9c9d99,.049,.635,.073),'promenade'),
    travertine: exteriorFinish(finish('Honey travertine',0xd5bda0,.099,.392,.145),'ashlar'),
    marble: exteriorFinish(finish('Polished marble',0xe0d1bc,.159,.225,.119),'marble'),
    black: finish('Obsidian',0x22222b,.263,.252,.057),
    porcelain: finish('Porcelain',0xf4f0e8,.075,.365,.213),
    celadon: finish('Celadon',0x67b3a9,.241,.152,.194),
    oak: heritageFinish(finish('White oak',0xc8a37f,.088,.507,.147),'wood'),
    walnut: heritageFinish(finish('Walnut',0x876248,.081,.433,.114),'wood'),
    deep: finish('Ink blue',0x1c3960,.147,.439,.139),
    jade: finish('Malachite',0x167764,.153,.453,.131),
    blue: finish('Mineral blue',0x648192,.065,.597,.167),
    carpet: exteriorFinish(finish('Wool tiles',0x848486,.042,.804,.142),'terrace'),
    leaf: finish('Foliage',0x53713e,.036,.651,.103),
    light: finish('White strip lights',0xfff3db,.058,.372,1.26),
    amber: finish('Warm lamps',0xffcf8b,.055,.289,1.38),
    red: finish('Beacon and blossoms',0xb33231,.088,.369,.39),
  };
  // A thin shade leaf and the freestanding glass panes have two visible sides.
  m.fin.side = m.leaf.side = THREE.DoubleSide;
  const batches = new Map<Mat,Members>();
  function batch(mat:Mat) {
    let part = batches.get(mat);
    if (!part) { part = new Members(g,mat); batches.set(mat,part); }
    return part;
  }

  // Quad vertices follow the perimeter. By default the second vertex
  // advances V, the fourth advances U. Store dimensions in metres.
  function quad(mat:Mat,a:Vec3,b:Vec3,c:Vec3,d:Vec3,
    w=Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]),
    h=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])) {
    batch(mat).quad(at(a),at(b),at(c),at(d),0,0,w,h);
  }
  function triangle(mat:Mat,a:Vec3,b:Vec3,c:Vec3) {
    batch(mat).triangle(at(a),at(b),at(c));
  }
  function wall(mat:Mat,[x0,z0]:Point,[x1,z1]:Point,bottom:number,ceiling:number,
    panes=Math.hypot(x1-x0,z1-z0), start=0, levels=ceiling-bottom, base=0) {
    batch(mat).quad(pt(x1,bottom,z1),pt(x1,ceiling,z1),pt(x0,ceiling,z0),pt(x0,bottom,z0),
      start+panes,base,start,base+levels);
  }
  function box(mat:Mat,[u,y,v]:Vec3,[w,h,d]:Vec3,angle=0) {
    const c = Math.cos(angle), s = Math.sin(angle), out = batch(mat);
    const p = (x:number,z:number) => pt(u+x*c-z*s,y-h/2,v+x*s+z*c);
    const a=p(-w/2,-d/2), b=p(w/2,-d/2), e=p(-w/2,d/2), f=p(w/2,d/2);
    const up = ([x,lo,z]:Vec3):Vec3 => [x,lo+h,z];
    const aa=up(a),bb=up(b),ee=up(e),ff=up(f);
    out.quad(a,aa,bb,b,0,0,w,h);
    out.quad(b,bb,ff,f,0,0,d,h);
    out.quad(f,ff,ee,e,0,0,w,h);
    out.quad(e,ee,aa,a,0,0,d,h);
    out.quad(aa,ee,ff,bb,0,0,w,d);
    out.quad(e,a,b,f,0,0,w,d);
  }
  function span(mat:Mat, u0:number,u1:number, y0:number,y1:number, v0:number,v1:number) {
    box(mat,[(u0+u1)/2,(y0+y1)/2,(v0+v1)/2],[Math.abs(u1-u0),Math.abs(y1-y0),Math.abs(v1-v0)]);
  }
  function bar(mat:Mat, a:Vec3,b:Vec3,w:number,d=w,n=4) {
    batch(mat).strut(at(a),at(b),w,n,d);
  }
  function slab(mat:Mat, plan:Plan, bottom:number, height:number) {
    const points = plan.map(([u,v]):Point=>{const [x,,z]=pt(u,0,v);return [x,z];});
    g.extrude({points},bottom+grade,height,mat);
  }
  // Revolved sections support tapered legs, pendants and glazed fittings.
  // A zero pole uses a fan, avoiding coincident triangles at the axis.
  function lathe(mat:Mat,[u,y,v]:Vec3,profile:Plan,facets=8,ratio=1) {
    const out = batch(mat);
    const vertex = ([r,h]:Point,i:number) => pt(u+r*Math.cos(2*pi*i/facets),y+h,v+r*ratio*Math.sin(2*pi*i/facets));
    for(let j=1;j<profile.length;j++) {
      const a=profile[j-1],b=profile[j];
      for(let i=0;i<facets;i++) {
        if (!a[0]) out.triangle(vertex(a,i),vertex(b,i),vertex(b,i+1));
        else if (!b[0]) out.triangle(vertex(a,i),vertex(b,i),vertex(a,i+1));
        else out.quad(vertex(a,i),vertex(b,i),vertex(b,i+1),vertex(a,i+1));
      }
    }
  }
  function disk(mat:Mat, centre:Vec3, r:number,h:number, n=10,ratio=1) {
    lathe(mat,centre,[[0,-h/2],[r,-h/2],[r,h/2],[0,h/2]],n,ratio);
  }
  function mark(mat:Mat,text:string,[u,h,v]:Vec3,width:number,height:number,angle=0,depth=.023) {
    const [x,y,z] = pt(u,h,v);
    wordmark(g,localFace(x,z,heading+angle),font,text,[0,y,0],width,height,mat,
      {depth,curveSegments:2,weight:0,spacing:.065});
  }
  function complete() {
    for (const piece of batches.values()) piece.flush();
    return site.group();
  }
  return {m,quad,triangle,wall,box,span,bar,slab,lathe,disk,mark,complete};
}
export type Kit = ReturnType<typeof kit>;
