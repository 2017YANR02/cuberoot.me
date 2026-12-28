import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  block, corners, counterclockwise, length, localFace, onFace, panel, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { architecturalGlass } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { QuayLight } from './space-bund-quay-light';
import { riverFinish } from './space-bund-river-finish';
import { Plot } from './space-xuhui-plot';
import { Plants } from './space-xuhui-botany';
import { anchor, c, centre, s, survey } from './space-shanghai-bund-riverside-south-survey';

export function makeQuay(lots: Lot, material: MaterialFactory, font: Font) {
  const title='Shiliupu South';
  const site=block(title,anchor,lots,material);
  const { g, finish }=site;
  const batch=(paint:THREE.Material)=>new Members(g,paint);
  const strip=finish('Wave pickets',0x81898b,.59,.36,.09);
  strip.side=THREE.DoubleSide;
  const m={
    walk:batch(riverFinish(finish('Riverside granite',0xb6b2a7,.04,.84,.081),'esplanade')),
    tile:batch(exteriorFinish(finish('Pale flags',0xc5c1b6,.04,.76,.138),'terrace')),
    granite:batch(riverFinish(finish('Floodwall',0x998f82,.044,.81,.054),'granite')),
    ash:batch(exteriorFinish(finish('Stone coping',0xd3cabb,.05,.76,.122),'cladding')),
    slate:batch(finish('Bluestone',0x646c70,.13,.61,.108)),
    iron:batch(finish('Bronze frames',0x313b42,.47,.39,.103)),
    stainless:batch(finish('Stainless steel',0xa6afb0,.61,.31,.144)),
    wave:batch(strip),
    zinc:batch(finish('Titanium zinc',0xacb7bd,.45,.45,.305)),
    edge:batch(finish('Porcelain edges',0xe9e8dc,.22,.41,.348)),
    brick:batch(exteriorFinish(finish('Terracotta',0xb7633b,.025,.64,.137),'brick')),
    glass:batch(architecturalGlass(finish('Quay glazing',0x78acba,.21,.22,.005))),
    oak:batch(exteriorFinish(finish('Slatted wood',0x985532,.058,.62,.196),'timber')),
    brass:batch(finish('Brushed brass',0xbd884f,.43,.4,.239)),
    leaf:batch(bedding(finish('Perennial beds',0x5c7939,.01,.87,.069))),
    blue:batch(finish('Ferry enamel',0x123f87,.27,.39,.246)),
    red:batch(finish('Life rings',0xe04a21,.041,.59,.267)),
    amber:batch(finish('Recessed amber',0xffb362,.05,.5,1.7)),
    warm:batch(finish('Terminal opal',0xffe3b6,.06,.51,2.39)),
    white:batch(finish('Cool lettering',0xe4f4ff,.1,.44,1.8)),
  };
  const light=new QuayLight();
  const grove=new Plot(material,font,0,0,title+' plants');
  grove.surface('bark-ridge','bark',0x63513d,.016,.89,.023);
  const plants=new Plants(grove);

  const box=(b:Members, u:number,y:number,v:number, w:number,h:number,d:number, a=0) => {
    if (!a) g.box([w,h,d],[u,y,v],b.material);
    else panel(g,localFace(u,v,a),[w,h,d],[0,y,0],b.material);
  };
  // Panels facing the street read in increasing station. Reverse the
  // baseline (and preserve the glyphs) to read them from the river.
  function sign(b:Members,text:string,a:Point,d:Point,y:number,h:number) {
    const face=localFace((a[0]+d[0])*.5,(a[1]+d[1])*.5,Math.atan2(d[1]-a[1],d[0]-a[0]));
    const letters=new THREE.ShapeGeometry(font.generateShapes(text,1),2);
    // Flat text has no extrusion to cull collinear curve samples. Remove
    // the zero-area wedges in font units before rotating into city space.
    const points=letters.getAttribute('position'), ids=letters.index!.array, kept:number[]=[];
    for (let i=0;i<ids.length;i+=3) {
      const p=ids[i],b=ids[i+1],c=ids[i+2];
      const x=points.getX(p),z=points.getY(p);
      const area=(points.getX(b)-x)*(points.getY(c)-z)-(points.getX(c)-x)*(points.getY(b)-z);
      if (Math.abs(area)>2e-6) kept.push(p,b,c);
    }
    letters.setIndex(kept);
    letters.computeBoundingBox();
    const size=letters.boundingBox!.getSize(new THREE.Vector3());
    letters.center().scale(length(a,d)/size.x,h/size.y,1).translate(0,y,0);
    onFace(g,face,letters,b.material);
  }
  function wall(b:Members,a:Point,d:Point,y:number,top:number) {
    b.quad([a[0],y,a[1]],[a[0],top,a[1]],[d[0],top,d[1]],[d[0],y,d[1]],0,y,length(a,d),top);
  }
  function slab(b:Members, outline:Plan, y:number, bottom?:number|'ceiling') {
    const pts=counterclockwise(corners(outline));
    const vectors=pts.map(([x,z])=>new THREE.Vector2(x,z));
    const faces=THREE.ShapeUtils.triangulateShape(vectors,[]);
    for (const [i,j,k] of faces) {
      const [x,z]=pts[i],[u,v]=pts[j],[r,t]=pts[k];
      if (bottom!=='ceiling') b.triangle([x,y,z],[r,y,t],[u,y,v],x,z,r,t,u,v);
      if (bottom!==undefined) {
        const h=bottom==='ceiling'?y:bottom;
        b.triangle([x,h,z],[u,h,v],[r,h,t],x,z,u,v,r,t);
      }
    }
    if (typeof bottom==='number') pts.forEach((a,i)=>wall(b,a,pts[(i+1)%pts.length],bottom,y));
  }
  function endGroup() {
    Object.values(m).forEach(b=>b.flush());
    plants.flush();
    const result=site.group().add(...grove.finish().children.slice());
    // Reuse the quay light bake for actual lantern pools and plant shade.
    light.bake(result,m.walk.material,4.12);
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      mesh.geometry.translate(-centre,0,0).rotateY(-Math.atan2(s,c));
      mesh.geometry.computeBoundingSphere();
    }
    return result;
  }
  const ferryPlan=site.outline(850733206).map(([x,z])=>survey([anchor[0]+x,anchor[1]+z]));
  return {g,m,box,sign,wall,slab,light,plants,grove,endGroup,ferryPlan};
}

export type Quay=ReturnType<typeof makeQuay>;
