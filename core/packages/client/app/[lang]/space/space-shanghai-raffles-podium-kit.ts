import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, localFace, offsetPoint, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { displaySurface } from './space-shanghai-advert';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { wireNet } from './space-shanghai-tennis';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Along Dongdaming Road, then south across it. The local axes are baked
// into the meshes once, leaving the authored group in the city's frame.
const anchor: Point = [340,-144];
const yaw = .34;
const c = Math.cos(yaw), s = Math.sin(yaw);
export const floor = .21, second = floor + 9, third = floor + 15, park = floor + 24;
export const steps = [floor,second,third,park];
export const at = localFace(0,0,0);
export const vertex = ([x,z]:Point, y:number): Vec3 => [x,y,z];
export const turn = (f:Face,u:number,v:number,delta=0): Face => {
  const [x,z]=planPoint(f,u,v),[a,b]=planPoint(f,u+1,v);
  return localFace(x,z,Math.atan2(b-z,a-x)+delta);
};
export const run = (a:Point,b:Point) => front(b,a);
export function route(plan:Plan,out:number) {
  const pts=[plan.at(-1)!,...plan,plan[0]];
  return plan.map((_,i)=>offsetPoint(pts,i+1,out));
}

function survey(lots: Lot) {
  function ring(id:string, expected:number) {
    const lot=lots.get(id);
    if (!lot || lot.points.length!==expected+1 || lot.holes?.length) throw Error('Review Raffles plan '+id);
    return lot.points.slice(0,-1).map(([x,z]):Point=>{
      const u=x-anchor[0], v=z-anchor[1];
      return [u*c-v*s,u*s+v*c];
    });
  }
  const p=ring('relation/19215203',37);
  const west=ring('relation/19215204',9), east=ring('way/730914401',10);
  if (length(p[9],west[8])+length(p[10],west[0])+length(p[21],east[9])+
      length(p[22],east[0])+length(p[23],east[1])+length(p[24],east[2])>.001) {
    throw Error('Review Raffles party walls');
  }
  // The west ring touches the exterior. Splicing it into the outline
  // removes the false floor across the west office and the open forecourt.
  // Both existing towers have fins proud of the mapped edge.
  const w=route(west,.56), e=route(east,-.56);
  const office=[w[8],w[7],w[6],w[5],w[4],w[3],w[2],w[1]];
  const eastWall=[e[9],e[0],e[1],e[2]];
  const southWest:Point=[-58.4,64.21];
  const entry=run(p[20],eastWall[0]);
  const inset=[planPoint(entry,-5.2),planPoint(entry,-5.2,-5.35),
    planPoint(entry,3.56,-5.35),planPoint(entry,3.56)];
  const south=[southWest,...p.slice(16,21),...inset];
  const shell=[...p.slice(0,9),...office,...south,...eastWall,...p.slice(25)];
  // The northern bus loop passes under floors 2 and 3. Its mapped roads
  // stay at city level. The ground slab stops before either carriageway.
  // Set the break from the actual lintel line. The west wall returns
  // straight to the corner, avoiding a fold at the angled service entrance.
  const lintel=run(p[36],p[0]);
  const terminal:Plan=[p[36],planPoint(lintel,-51.29,-.834),[60.5,-59.34],
    [50.3,-51.69],[-35.4,-47.8],[-48.08,-55.6],p[0]];
  const plinth=[...shell,...terminal.slice(1,-1)];
  return {p,w,e,office,eastWall,south,inset,terminal,shell,plinth};
}

export function podiumKit(lots:Lot,material:MaterialFactory,font:Font) {
  const {g,finish,group}=block('Raffles City The Bund podium',anchor,lots,material);
  const m={
    limestone:exteriorFinish(finish('Honed limestone',0xe2cfb5,.075,.67,.148),'cladding'),
    paving:exteriorFinish(finish('Silver granite',0xbab6ae,.065,.65,.084),'terrace'),
    pavingDark:finish('Granite bands',0x756f68,.071,.61,.086),
    travertine:exteriorFinish(finish('Gallery marble',0xd6ccbf,.09,.308,.182),'marble'),
    ivory:regentFinish(finish('Pearl soffits',0xf4f3ec,.06,.485,.43),'solid'),
    glass:curtain(finish('Ice blue crystal',0x6796ae,.274,.164,.007),'entrance'),
    vitrine:curtain(finish('Warm display',0xa28776,.264,.218,.004),'entrance'),
    dining:curtain(finish('Restaurant bays',0x435565,.318,.197,.004),'gallery'),
    canvas:regentFinish(finish('Tent canvas',0xf9ebd3,.022,.832,.249),'cloth'),
    charcoal:curtain(finish('Slate shadow boxes',0x253f51,.317,.146,.002),'laminate'),
    clear:architecturalGlass(finish('Clear float',0xa4cbd3,.267,.157,.013)),
    guard:regentGlass(finish('Laminated rails',0xc5e5e2,.204,.148,.014)),
    steel:exteriorFinish(finish('Satin mullions',0xadbec6,.52,.283,.127),'aluminium'),
    bronze:finish('Champagne bronze',0xc69256,.492,.322,.298),
    graphite:finish('Powder coat',0x272b32,.245,.421,.046),
    louvre:exteriorFinish(finish('Vent panels',0x464f53,.332,.51,.069),'louvre'),
    brick:exteriorFinish(finish('Kiln brick',0xbc6943,.04,.73,.15),'brick'),
    timber:exteriorFinish(finish('Ash boards',0xb98557,.05,.528,.175),'timber'),
    walnut:finish('Coffee oak',0x5c3826,.056,.553,.17),
    leaves:bedding(finish('Foliage',0x44713c,.028,.827,.089)),
    net:wireNet(finish('Sports net',0xdce8ee,.13,.623,.134)),
    pitch:finish('Sports turf',0x479652,.027,.848,.189),
    turf:bedding(finish('Garden lawn',0x84a94d,.036,.858,.143)),
    opal:regentFinish(finish('Opal lamps',0xfff5dd,.068,.282,1.124),'shade'),
    honey:finish('Amber grazers',0xffb761,.078,.29,1.482),
    mint:finish('Park green',0x00b691,.082,.281,.964),
    red:finish('Scarlet',0xec4132,.143,.402,.681),
    poster:displaySurface(finish('Retail artwork',0xd5c6b5,.09,.42,.006)),
  };
  for(const paint of [m.glass,m.charcoal,m.vitrine,m.dining,m.canvas]) paint.side=THREE.DoubleSide;
  const batches=new Map<THREE.Material, Members>();
  function mesh(m:THREE.Material) {
    let batch=batches.get(m);
    if (!batch) {batch=new Members(g,m);batches.set(m,batch);}
    return batch;
  }
  function face(f:Face,x0:number,x1:number,low:number,high:number,v:number,paint:THREE.Material,
    panes=1,levels=1,offset=0) {
    mesh(paint).quad(f(x0,high,v),f(x0,low,v),f(x1,low,v),f(x1,high,v),offset,levels,offset+panes,0);
  }
  function box(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,paint:THREE.Material) {
    const u=x-w/2, r=x+w/2, l=y-h/2, t=y+h/2, back=z-d/2, a=z+d/2;
    const A=f(u,l,a),B=f(r,l,a),C=f(r,t,a),D=f(u,t,a);
    const E=f(u,l,back),F=f(r,l,back),G=f(r,t,back),H=f(u,t,back);
    const b=mesh(paint);
    b.quad(D,A,B,C,0,1,1,0);b.quad(G,F,E,H);
    b.quad(H,E,A,D);b.quad(C,B,F,G);
    b.quad(H,D,C,G);b.quad(A,E,F,B);
  }
  // Three exposed faces. Both ends and backs of these continuous vertical
  // profiles run into the sill, spandrel or glazing system.
  function fin(f:Face,x:number,low:number,high:number,back:number,depth:number,w:number,paint:THREE.Material) {
    const l=x-w/2,r=x+w/2,z=back+depth,b=mesh(paint);
    face(f,l,r,low,high,z,paint);
    b.quad(f(l,high,back),f(l,low,back),f(l,low,z),f(l,high,z));
    b.quad(f(r,high,z),f(r,low,z),f(r,low,back),f(r,high,back));
  }
  function drum(p:Vec3,r:number,h:number,paint:THREE.Material,n=12,foot=r) {
    g.add(new THREE.CylinderGeometry(r,foot,h,n),paint,p);
  }
  function oval(p:Vec3,a:number,b:number,d:number,paint:THREE.Material,n=0) {
    g.add(new THREE.IcosahedronGeometry(1,n).scale(a,b,d),paint,p);
  }
  // Thin screen-printed lettering on the glass. The same family of
  // silhouettes serves the lit fascia signs, without per-letter meshes.
  function text(f:Face,word:string,x:number,y:number,z:number,w:number,h:number,paint:THREE.Material) {
    const shape=new THREE.ShapeGeometry(font.generateShapes(word,1),1);
    shape.computeBoundingBox();
    const b=shape.boundingBox!,size=b.getSize(new THREE.Vector3());
    const pos=shape.getAttribute('position'), idx=shape.index!, ink=mesh(paint);
    const point=(j:number)=>f(x+w*((pos.getX(j)-b.min.x)/size.x-.5),y+h*((pos.getY(j)-b.min.y)/size.y-.5),z);
    for(let i=0;i<idx.count;i+=3) {
      const a=point(idx.getX(i)),b=point(idx.getX(i+1)),d=point(idx.getX(i+2));
      // Collinear samples in small printed strokes may collapse at city precision.
      const dx=(b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1]);
      const dz=(b[2]-a[2])*(d[1]-a[1])-(d[2]-a[2])*(b[1]-a[1]);
      if(Math.hypot(dx,dz)>3e-6)ink.triangle(a,b,d);
    }
    shape.dispose();
  }
  function done() {
    for(const b of batches.values()) b.flush();
    const result=group();
    for(const child of result.children as THREE.Mesh[]) {
      child.geometry.rotateY(yaw);
      if(child.material===m.ivory||child.material===m.canvas) {
        // In the interior finish UV encodes sky visibility and cove spill.
        const uv=child.geometry.getAttribute('uv');
        for(let i=0;i<uv.count;i++)uv.setXY(i,.965,.31);
      }
    }
    return result;
  }
  return {g,m,mesh,face,box,fin,drum,oval,text,done,...survey(lots)};
}
export type Podium=ReturnType<typeof podiumKit>;
