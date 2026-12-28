import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { block, counterclockwise, localFace, onFace, panel, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const pair = [-1, 1] as const;
export const river = localFace(0, 0, 0);
export const street = .218, entry = .51, lobby = 6.13;
export const tier = 3.7, third = 10.25, room = third + tier * 2;
export const attic = third + tier * 7, terrace = attic + tier;
export const roofTop = .21 + 52.43;
export const bay = 5, roomX = bay;

type Lamp = [x: number, y: number, z: number, flux: number];
type Foot = [x: number, y: number, z: number, a: number, b: number, blur: number];

export function fifteenKit(lots: Lot, material: MaterialFactory, font: Font) {
  // The two returns are oblique. Align the fit-out to the 86.86 m river
  // edge, with +x toward Jinling Road and +z facing the Huangpu.
  const site = block('Bund 15 UrCove Shanghai', [-960.65, 2233.3], lots, material);
  const { g, finish } = site;
  const way = site.outline(446933520);
  const bearing = Math.atan2(way[4][1] - way[5][1], way[4][0] - way[5][0]);
  const c = Math.cos(bearing), s = Math.sin(bearing);
  const outline: Plan = way.map(([x,z]) => [x*c + z*s, z*c - x*s]);
  // The south side shares a boundary with way/1198569401. The stone
  // return and its projecting sills both stay inside that joint.
  const plan: Plan = [
    [outline[0][0]+.54,outline[0][1]+.49], outline[1], outline[2], outline[3],
    [43.28,0],[-42.84,0],
  ];

  const batch = (m: THREE.Material) => new Members(g,m);
  const inner = (name: string, role: PeaceInteriorRole, color: number, metal=.03, rough=.56) =>
    batch(peaceInteriorFinish(finish(name,color,metal,rough,.064),role));
  const m = {
    stone: batch(heritageFinish(finish('Pearl coursed stone',0xc7bdb0,.035,.74,.056),'ashlar')),
    base: batch(heritageFinish(finish('Bush hammered plinth',0xa89f93,.035,.72,.052),'ashlar')),
    trim: batch(heritageFinish(finish('Sandstone mouldings',0xe2d5c0,.042,.594,.121),'trim')),
    pier: batch(heritageFinish(finish('Fluted piers',0xdac6a9,.038,.602,.152),'column')),
    slate: batch(heritageFinish(finish('Warm grey zinc',0x6d6963,.266,.475,.044),'granite')),
    frame: batch(heritageFinish(finish('Blackened bronze',0x2e2927,.548,.29,.016),'bronze')),
    patina: batch(heritageFinish(finish('Roof metalwork',0x4e615d,.5,.4,.031),'bronze')),
    smoke: batch(heritageFinish(finish('Smoked office glass',0x304050,.33,.205,.013),'window')),
    lit: batch(heritageFinish(finish('Lit office glass',0x584936,.2,.263,.52),'window')),
    shop: batch(heritageFinish(finish('Bank and pavilion lights',0x574434,.238,.245,.641),'display')),
    glass: batch(regentGlass(finish('River view glazing',0xb4c7d4,.091,.125,.005))),
    pavers: batch(heritageFinish(finish('Grey footway',0xa09a92,.028,.725,.042),'paving')),
    line: batch(finish('Amber grazers',0xffd28c,.073,.346,1.83)),
    neon: batch(finish('Porcelain signage',0xfff5dd,.085,.32,2.58)),
    ivory: inner('Warm lime plaster','plaster',0xf3ede2),
    marble: inner('Cream travertine','marble',0xd6cbbc,.05,.267),
    dark: inner('Polished charcoal','nero',0x292827,.21,.216),
    brass: inner('Champagne brass','brass',0xd0a468,.56,.259),
    wood: inner('Dark walnut','walnut',0x663e27,.035,.414),
    oak: inner('White oak','walnut',0xc29769,.047,.47),
    linen: inner('White bedding','silk',0xfffcf4,.02,.836),
    textile: inner('Linen curtains','silk',0xc1b09c,.03,.756),
    ink: inner('Indigo upholstery','silk',0x264352,.03,.79),
    clay: inner('Vermilion leather','silk',0xa54834,.028,.653),
    leaves: inner('Kentia palm','plaster',0x456444,.01,.78),
    globe: inner('Milky lamps','wick',0xffe9bc,.068,.277),
    red: batch(finish('Red enamel',0xd02d23,.15,.347,.35)),
    silver: batch(finish('Silvered glass',0xbbcccf,.43,.21,.26)),
  };
  m.leaves.material.side = THREE.DoubleSide;
  const lights: Lamp[] = [];
  const feet: Foot[] = [];
  function box(a: Members, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
    if (angle) g.add(new THREE.BoxGeometry(w,h,d).rotateY(-angle),a.material,[x,y,z]);
    else g.box([w,h,d],[x,y,z],a.material);
  }
  function span(a: Members, l: number, r: number, b: number, t: number, back: number, face: number) {
    box(a, (l+r)/2,(b+t)/2,(back+face)/2,r-l,t-b,face-back);
  }
  function rect(a: Members, f: Face, u: number, y: number, out: number, w: number, h: number, d: number) {
    panel(g,f,[w,h,d],[u,y,out],a.material);
  }
  function pane(a: Members, f: Face, x: number, y: number, out: number, w: number, h: number) {
    const l=x-w/2, r=x+w/2, b=y-h/2, t=y+h/2;
    a.quad(f(r,b,out),f(r,t,out),f(l,t,out),f(l,b,out));
  }
  // A continuous relief only needs the front and two exposed returns.
  function relief(a: Members, f: Face, x: number, y: number, out: number, w: number, h: number, d: number,
    mode: 'pier'|'sill'|'all' = 'all') {
    const l=x-w/2, r=x+w/2, b=y-h/2, t=y+h/2, z=out-d;
    pane(a,f,x,y,out,w,h);
    if (mode!=='sill') {
      a.quad(f(l,b,out),f(l,t,out),f(l,t,z),f(l,b,z));
      a.quad(f(r,b,z),f(r,t,z),f(r,t,out),f(r,b,out));
    }
    if (mode!=='pier') {
      a.quad(f(l,t,z),f(l,t,out),f(r,t,out),f(r,t,z));
      a.quad(f(l,b,out),f(l,b,z),f(r,b,z),f(r,b,out));
    }
  }
  function drum(a: Members, x: number, y: number, z: number, r: number, h: number, top=r, n=12) {
    g.add(new THREE.CylinderGeometry(top,r,h,n),a.material,[x,y,z]);
  }
  function soft(a: Members, x: number, y: number, z: number, w: number, h: number, d: number,
    r=.04, heading=0, lean=0) {
    const pad=new RoundedBoxGeometry(w,h,d,1,Math.min(r,.48*Math.min(w,h,d)));
    g.add(pad.rotateX(lean).rotateY(-heading),a.material,[x,y,z]);
  }
  function oval(a: Members, x: number, y: number, z: number, w: number, h: number, d: number, n=10) {
    g.add(new THREE.SphereGeometry(1,n,6).scale(w/2,h/2,d/2),a.material,[x,y,z]);
  }
  function slab(a: Members, points: Plan, base: number, h: number) {
    g.extrude({points:counterclockwise(points)},base,h,a.material);
  }
  function print(a: Members, f: Face, text: string, at: Vec3, w: number, h: number, depth=0) {
    if (depth) {
      wordmark(g,f,font,text,at,w,h,a.material,{depth,weight:0,curveSegments:2,spacing:.039});
      return;
    }
    const ink=new THREE.ShapeGeometry(font.generateShapes(text,1),2);
    ink.computeBoundingBox();
    const bounds=ink.boundingBox!, size=bounds.getSize(new THREE.Vector3());
    ink.translate(-(bounds.min.x+bounds.max.x)/2,-(bounds.min.y+bounds.max.y)/2,0);
    ink.scale(w/size.x,h/size.y,1);
    // Tiny straight runs in the typeface can turn into zero-area caps
    // when a few-centimetre letter is welded at metre precision. Remove
    // them in the plane of the actual sign, before rotating or batching.
    const pos=ink.attributes.position, ids=ink.index!.array;
    const keep: number[]=[];
    for (let i=0;i<ids.length;i+=3) {
      const a=ids[i], b=ids[i+1], c=ids[i+2];
      const area=(pos.getX(b)-pos.getX(a))*(pos.getY(c)-pos.getY(a))-
        (pos.getY(b)-pos.getY(a))*(pos.getX(c)-pos.getX(a));
      if (Math.abs(area)>2e-8) keep.push(a,b,c);
    }
    ink.setIndex(keep);
    onFace(g,f,ink.translate(...at),a.material);
  }
  // Subdivide only the walking face. The UV pair on the interior finishes
  // stores both the lamp contribution and broad contact shadows.
  function floor(a: Members, l: number, r: number, back: number, front: number, top: number, h=.16, step=.39) {
    const w=r-l, d=front-back;
    const panel=new THREE.BoxGeometry(w,h,d);
    const ids=panel.index!.array;
    panel.setIndex([...ids.slice(0,12),...ids.slice(18)]);
    g.add(panel,a.material,[(l+r)/2,top-h/2,(front+back)/2]);
    const surface=new THREE.PlaneGeometry(w,d,Math.ceil(w/step),Math.ceil(d/step));
    g.add(surface.rotateX(-pi/2),a.material,[(l+r)/2,top,(front+back)/2]);
  }
  function build() {
    for (const part of Object.values(m)) part.flush();
    const result=site.group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const geo=mesh.geometry;
      if (mesh.material.userData.spaceShaderKey?.startsWith('bund-peace-interior-')) {
        const {position:p,normal:n,uv}=geo.attributes;
        for (let i=0;i<p.count;i++) {
          const x=p.getX(i), y=p.getY(i), z=p.getZ(i), ny=n.getY(i);
          let shadow=0, bounce=0;
          if (ny>.95) for (const [u,v,w,a,b,spread] of feet) {
            if (Math.abs(y-v)>.051) continue;
            const dx=Math.max(0,Math.abs(u-x)-a), dz=Math.max(0,Math.abs(w-z)-b);
            shadow=Math.max(shadow,.629/(1+(dx*dx+dz*dz)/(spread*spread)));
          }
          for (const [u,v,w,power] of lights) {
            if (Math.abs(y-v)>3.82) continue;
            const dx=u-x, dy=v-y, dz=w-z, d=dx*dx+dy*dy+dz*dz;
            if (d>22) continue;
            const incidence=dx*n.getX(i)+dy*ny+dz*n.getZ(i);
            bounce+=power*Math.max(0,incidence)*(1-d/22)/Math.pow(d+.38,1.5);
          }
          const height=Math.min(Math.abs(y-entry),Math.abs(y-lobby),Math.abs(y-room));
          const ambient=.818+.084*ny-.171*Math.exp(-height*4);
          uv.setXY(i,ambient*(1-shadow),Math.min(.73,bounce+.056));
        }
      }
      geo.rotateY(-bearing);
    }
    return result;
  }
  return {g,m,plan,lights,feet,box,span,rect,pane,relief,drum,soft,oval,slab,print,floor,build};
}
export type Fifteen = ReturnType<typeof fifteenKit>;
