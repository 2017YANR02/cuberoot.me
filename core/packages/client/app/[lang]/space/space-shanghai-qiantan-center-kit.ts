import { ShapeGeometry, type Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { block, localFace, wordmark, type Lot, type Plan, type Point } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';
import { curtain } from './space-shanghai-curtain';
import { regentGlass } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { heritageFinish } from './space-bund-heritage-finish';
import { outlineLight } from './space-shanghai-outline-light';

// East wing of 25-02. The hotel uses the same survey axes. The corners
// of the site opening are [-27.45,-27.45] and [27.50,27.70] in this frame.
export const angle = Math.atan2(-45.3,255.1);
export const grade = .21;
export const roof = 263.15;
export const parapet = 280;
export const podium = 24.2;
export const gallery = 8.54;
export const portal = gallery+5.6;
export const signs = [-1,1] as const;
export const faces = [0,1,2,3] as const;
export const pi = Math.PI;
const c = Math.cos(angle), s = Math.sin(angle);
export const origin: Point = [-2213.2 + 203.8*c - 21.25*s, 11140.5 + 203.8*s + 21.25*c];

// Side zero faces the shops to the north. Clockwise stations run east
// along that face. Positive depth is outward on every side.
export function side(i: number, u: number, y: number, d: number): Vec3 {
  if (i===0) return [u,y,-d];
  if (i===1) return [d,y,u];
  if (i===2) return [-u,y,d];
  return [-d,y,-u];
}

export function rounded(x: number, z: number, w: number, d: number, r: number, segments=5): Plan {
  const ring: Plan = [];
  for (const i of faces) {
    const sx=i===0||i===3?1:-1, sz=i<2?1:-1;
    for (let j=0;j<=segments;j++) {
      const a=pi*.5*(i+j/segments);
      ring.push([x+sx*(w/2-r)+r*Math.cos(a),z+sz*(d/2-r)+r*Math.sin(a)]);
    }
  }
  return ring;
}

export function centerKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Qiantan Center',origin,lots,material);
  const {g,finish} = site;
  const m = {
    pane: curtain(finish('Pale blue office glass',0x3b6078,.34,.206,.001),'bluecap'),
    lobby: curtain(finish('Conference levels',0x365366,.341,.184,.001),'entrance'),
    clear: regentGlass(finish('Clear insulated glass',0xa5c1ca,.23,.165,.001)),
    vent: exteriorFinish(finish('Refuge louvres',0x3b5260,.265,.468,.019),'louvre'),
    clay: exteriorFinish(finish('Porcelain aluminium',0xe9e8df,.283,.394,.104),'aluminium'),
    reveal: finish('Recessed returns',0xb3c1c7,.375,.301,.086),
    steel: finish('Brushed stainless steel',0xabb2b4,.582,.258,.125),
    frame: finish('Dark anodised framing',0x374755,.454,.323,.049),
    night: outlineLight(finish('Crown light band',0xfff0cf,.038,.418,.82)),
    lamp: finish('Opal downlights',0xffeed3,.035,.352,1.56),
    amber: finish('Wall grazers',0xffc174,.081,.321,1.15),
    red: finish('Obstruction beacons',0xca3a2b,.08,.279,1.23),
    plaza: exteriorFinish(finish('Bush hammered paving',0xbdbbb4,.064,.72,.078),'promenade'),
    stone: exteriorFinish(finish('Pale terrazzo',0xe5e0d4,.101,.285,.214),'marble'),
    black: finish('Dark granite',0x353331,.155,.211,.059),
    shell: finish('Ivory solid surface',0xf7f4e9,.084,.337,.233),
    veneer: heritageFinish(finish('Walnut panels',0x965231,.095,.445,.178),'wood'),
    honey: heritageFinish(finish('Maple lining',0xd29b63,.106,.447,.212),'wood'),
    bronze: finish('Satin bronze',0xb0834a,.541,.29,.198),
    fabric: finish('Ochre fabric',0xca782f,.039,.792,.161),
    rug: exteriorFinish(finish('Boucle carpet',0x947863,.023,.943,.099),'terrace'),
    leaf: finish('Sweet olive foliage',0x4b6933,.027,.744,.082),
    tip: finish('Sedge tips',0x859345,.018,.747,.115),
    branch: finish('Bark',0x614937,.034,.82,.046),
  };
  m.night.opacity=.49;
  const sets=new Map<Material,Members>();
  function batch(mat: Material) {
    let out=sets.get(mat);
    if (!out) { out=new Members(g,mat); sets.set(mat,out); }
    return out;
  }
  const xyz = ([x,y,z]:Vec3):Vec3 => [x*c-z*s,y+grade,x*s+z*c];
  const plan = (ring:Plan):Plan => ring.map(([x,z])=>[x*c-z*s,x*s+z*c]);
  function quad(mat:Material, a:Vec3, b:Vec3, d:Vec3, e:Vec3, u=0, v=0, end=1, top=1) {
    batch(mat).quad(xyz(a),xyz(b),xyz(d),xyz(e),u,v,end,top);
  }
  function tri(mat:Material,a:Vec3,b:Vec3,d:Vec3) {
    batch(mat).triangle(xyz(a),xyz(b),xyz(d));
  }
  function box(mat:Material,[x,y,z]:Vec3,[w,h,depth]:Vec3,rot=0) {
    const ca=Math.cos(rot),sa=Math.sin(rot);
    const p=(i:number,j:number,l:number):Vec3=>[x+.5*(ca*w*i-sa*depth*l),y+j*h*.5,z+.5*(sa*w*i+ca*depth*l)];
    const a=p(-1,-1,-1),b=p(1,-1,-1),d=p(1,-1,1),e=p(-1,-1,1);
    const aa=p(-1,1,-1),bb=p(1,1,-1),dd=p(1,1,1),ee=p(-1,1,1);
    quad(mat,a,aa,bb,b,0,0,w,h); quad(mat,d,dd,ee,e,0,0,w,h);
    quad(mat,b,bb,dd,d,0,0,depth,h); quad(mat,e,ee,aa,a,0,0,depth,h);
    quad(mat,aa,ee,dd,bb,0,0,w,depth); quad(mat,e,a,b,d,0,0,w,depth);
  }
  const plate=(mat:Material,points:Plan,lo:number,hi:number,holes:Plan[]=[]) =>
    g.extrude({points:plan(points),holes:holes.map(plan)},lo+grade,hi-lo,mat);
  function surface(mat:Material,points:Plan,h:number,holes:Plan[]=[]) {
    const shape=shanghaiShape({points:plan(points),holes:holes.map(plan)});
    g.add(new ShapeGeometry(shape).rotateX(-pi/2),mat,[0,grade+h,0]);
  }
  const rod=(mat:Material,a:Vec3,b:Vec3,w:number,n=4,d=w)=>batch(mat).strut(xyz(a),xyz(b),w,n,d);
  // Swept elliptical sections. Profile points run from the underside
  // towards the outer lip, returning along the inside of an open planter.
  function spin(mat: Material, [x,y,z]:Vec3, profile:Plan, n=20, stretch=1, start=0, end=pi*2) {
    const at=([r,h]:Point,t:number):Vec3=>[x+r*Math.cos(t),y+h,z+r*stretch*Math.sin(t)];
    for (let j=1;j<profile.length;j++) {
      const p=profile[j-1],q=profile[j];
      for (let i=0;i<n;i++) {
        const a=start+(end-start)*i/n, b=start+(end-start)*(i+1)/n;
        if (!p[0]) tri(mat,at(p,a),at(q,a),at(q,b));
        else if (!q[0]) tri(mat,at(p,a),at(q,a),at(p,b));
        else quad(mat,at(p,a),at(q,a),at(q,b),at(p,b),a*p[0],p[1],b*p[0],q[1]);
      }
    }
  }
  function disc(mat: Material, at:Vec3, r:number, h:number, n=18, stretch=1) {
    spin(mat,at,[[0,0],[r,0],[r,h],[0,h]],n,stretch);
  }
  function text(mat:Material, label:string, [x,y,z]:Vec3, width:number,height:number,turn:number) {
    const [u,h,v]=xyz([x,y,z]);
    wordmark(g,localFace(u,v,angle+turn),font,label,[0,h,0],width,height,mat,
      {weight:0,depth:.019,curveSegments:2,spacing:.077});
  }
  function group() {
    for (const part of sets.values()) part.flush();
    return site.group();
  }
  return {m,quad,tri,box,plate,surface,rod,spin,disc,text,group};
}
export type Kit=ReturnType<typeof centerKit>;
