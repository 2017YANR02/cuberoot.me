import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, type Lot, type Point } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';
import { bedding } from './space-shanghai-garden';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// The two site axes follow the old tracks to the river (u), then the
// transverse passage to the auditorium (v). Zero is plaza level throughout.
const azimuth = .5805;
export const upper = 6.4;
export const roof = 12.8;
export type Axis = 'u' | 'v';
export type Opening = [from: number, to: number, sill: number, head: number];
export type Finish = Members;
export const vec = (axis: Axis, t: number, y: number, s: number): Vec3 =>
  axis === 'u' ? [t,y,s] : [s,y,t];

export function museumKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Long Museum West Bund',[-3702,7526],lots,material);
  const { g, finish } = site;
  const batch = (mat: THREE.Material) => new Members(g,mat);
  const sheet = finish('Expanded aluminium',0xf8fcff,.068,.55,.125);
  sheet.userData.spaceShaderKey = 'xuhui-expanded-v1';
  sheet.side = THREE.DoubleSide;
  const green = bedding(finish('Sedum mats',0x617342,.007,.91,.009));
  const m = {
    cast: batch(heritageFinish(finish('Board formed concrete',0xd1d3d1,.026,.746,.123),'granite')),
    ash: batch(heritageFinish(finish('Recessed concrete',0xa6a7a3,.029,.772,.084),'granite')),
    dark: batch(finish('Form joints',0x777a77,.06,.66,.064)),
    screen: batch(sheet),
    glass: batch(regentGlass(finish('Low iron glazing',0x749aa9,.21,.154,.014))),
    frit: batch(finish('Light diffusing blinds',0xd2d9dc,.055,.642,.392)),
    zinc: batch(finish('Aluminium window frames',0x8c989e,.58,.32,.116)),
    steel: batch(finish('Stainless handrails',0xb4babc,.64,.268,.164)),
    black: batch(finish('Graphite',0x262d32,.392,.45,.098)),
    paving: batch(exteriorFinish(finish('River granite',0xb6b6b0,.086,.624,.091),'terrace')),
    floor: batch(heritageFinish(finish('Polished galleries',0x797a77,.1,.382,.137),'granite')),
    step: batch(heritageFinish(finish('Basalt stairs',0x4d5255,.105,.531,.126),'granite')),
    hopper: batch(heritageFinish(finish('Weathered bridge beams',0xafaa9e,.051,.93,.064),'granite')),
    aged: batch(heritageFinish(finish('Coal hopper sides',0x8b8072,.072,.91,.053),'granite')),
    stain: batch(heritageFinish(finish('Cinder deposits',0x665c4f,.103,.923,.032),'granite')),
    rust: batch(heritageFinish(finish('Oxidised flanges',0x865039,.494,.533,.077),'bronze')),
    grass: batch(green),
    wood: batch(heritageFinish(finish('Oiled oak',0xa57850,.023,.602,.133),'wood')),
    boards: batch(heritageFinish(finish('Gallery parquet',0xc79d72,.075,.485,.115),'deck')),
    deck: batch(exteriorFinish(finish('Outdoor decking',0x795f50,.049,.69,.114),'timber')),
    white: batch(finish('Porcelain',0xeee9de,.044,.519,.239)),
    warm: batch(finish('Amber lighting',0xffce87,.04,.325,2.17)),
    lamp: batch(finish('Gallery lamps',0xfff1d8,.092,.204,3.38)),
    bronze: batch(heritageFinish(finish('Satin brass',0xd6a85a,.697,.291,.172),'bronze')),
    red: batch(finish('Vermilion lacquer',0xda4331,.213,.402,.327)),
    cyan: batch(finish('Peacock enamel',0x21968d,.251,.308,.274)),
    ink: batch(finish('Indigo pigment',0x193757,.052,.623,.214)),
  };
  for(const b of [m.frit,m.bronze,m.ink,m.cyan,m.grass])b.material.side=THREE.DoubleSide;
  // Rectangular solids with metre UVs. The first pair of coordinates is
  // always the interval on u, the second on v, the third is the height.
  function box(b: Finish, a:number, c:number, p:number, q:number, y:number, h:number) {
    // A submillimetre reveal separates cast or framed pieces sharing a joint.
    a+=.00045; c-=.00045; p+=.00045; q-=.00045; y+=.00038;
    const nw:Vec3=[a,y,p], ne:Vec3=[c,y,p], se:Vec3=[c,y,q], sw:Vec3=[a,y,q];
    const A:Vec3=[a,h,p], B:Vec3=[c,h,p], C:Vec3=[c,h,q], D:Vec3=[a,h,q];
    b.quad(nw,A,B,ne,a,y,c,h);
    b.quad(ne,B,C,se,p,y,q,h);
    b.quad(se,C,D,sw,c,y,a,h);
    b.quad(sw,D,A,nw,q,y,p,h);
    b.quad(A,D,C,B,a,p,c,q);
    b.quad(sw,nw,ne,se,a,q,c,p);
  }
  function panel(b: Finish, axis: Axis, a:number, c:number, s:number, w:number, y:number, h:number) {
    if (axis==='u') box(b,a,c,s-w/2,s+w/2,y,h);
    else box(b,s-w/2,s+w/2,a,c,y,h);
  }
  function post(b:Finish,u:number,v:number,y:number,h:number,r:number,n=12,tip=r) {
    g.add(new THREE.CylinderGeometry(tip,r,h-y,n),b.material,[u,(y+h)/2,v]);
  }
  // Thin slab negative space stays empty over the double-height galleries.
  function slab(b: Finish,a:number,c:number,p:number,q:number,h:number,depth=.285) {
    box(b,a+.001,c-.001,p+.001,q-.001,h-depth,h);
  }
  function label(b:Finish,text:string,u:number,v:number,y:number,heading:number,w:number,h:number) {
    const face=localFace(u,v,heading);
    const geo=new THREE.ShapeGeometry(font.generateShapes(text,1),3);
    geo.computeBoundingBox();
    const size=geo.boundingBox!.getSize(new THREE.Vector3());
    const center=geo.boundingBox!.getCenter(new THREE.Vector3());
    const xy=geo.getAttribute('position'), ix=geo.index!.array;
    const at=(i:number):Point=>[(xy.getX(i)-center.x)*w/size.x,(xy.getY(i)-center.y)*h/size.y];
    for (let i=0;i<ix.length;i+=3) {
      const a=at(ix[i]), c=at(ix[i+1]), d=at(ix[i+2]);
      const area=(c[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(c[1]-a[1]);
      if (Math.abs(area)<.000001) continue;
      const f=([x,dy]:Point)=>face(x,y+dy);
      b.triangle(f(a),f(c),f(d),...a,...c,...d);
    }
    geo.dispose();
  }
  const railJunctions=new Set<string>();
  function rail(axis:Axis,a:number,c:number,s:number,y:number,spacing=1.88,panes=true) {
    const n=Math.ceil((c-a)/spacing);
    const p=(t:number,h:number)=>vec(axis,t,y+h,s);
    const { steel, glass }=m;
    steel.strut(p(a,1.155),p(c,1.155),.047,6);
    steel.strut(p(a,.113),p(c,.113),.046);
    for (let i=0;i<=n;i++) {
      const t=a+(c-a)*i/n;
      const at=p(t,0).map(v=>v.toFixed(4)).join('/');
      if (!railJunctions.has(at)) steel.strut(p(t,0),p(t,1.149),.043);
      railJunctions.add(at);
      if(i && panes) {
        const v=t-(c-a)/n+.018, w=t-.018;
        glass.quad(p(v,.116),p(v,1.138),p(w,1.138),p(w,.116));
      }
    }
  }
  function group() {
    for (const b of Object.values(m)) b.flush();
    const result=site.group();
    // Bake the corner offset and heading into the meshes once. The group
    // is translation only, as required by the incremental Blender importer.
    const basis=new THREE.Matrix4().makeRotationY(-azimuth).setPosition(-5.5,.21,-69.2);
    for(const mesh of result.children as THREE.Mesh[]) {
      mesh.geometry.applyMatrix4(basis);
      if (mesh.material===sheet) mesh.castShadow=false;
    }
    return result;
  }
  return { m,g,box,panel,post,slab,rail,label,group };
}
export type Museum = ReturnType<typeof museumKit>;
