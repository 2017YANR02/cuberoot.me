import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Face, type Lot } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { wireNet } from './space-shanghai-tennis';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The 18-bay roof in the AJN drawings is the OSM outline, not the
// conditioned enclosure. X runs from the main door to the outdoor stair,
// positive Z towards the river. Heights here start at the gallery floor.
export const bay = 6.08, west = -8 * bay, east = 7 * bay, half = 7.6;
export const mezz = 4.95, roofDeck = 14.52, eave = 13.72;
export const atRoof = (z: number) => 12 - .575 * Math.abs(z);
export const both = [-1, 1] as const;
export const raise = ([x,y,z]:Vec3, d:number):Vec3 => [x,y+d,z];

// The adjacent train garden uses exactly this site datum and the same
// glazing and lettering conventions, in a separate set of material batches.
export function startAssembly(name:string, lots:Lot, material:MaterialFactory, font:Font) {
  const site = block(name, [-3178.025,7089.675], lots, material);
  const {g,finish} = site;
  const [ne,nw,sw,se] = site.outline(1271909276);
  const angle = Math.atan2(ne[1]-nw[1]+se[1]-sw[1],ne[0]-nw[0]+se[0]-sw[0]);
  const part = (m:THREE.Material) => new Members(g,m);

  function box(p:Members, x:number, y:number, z:number, w:number, h:number, d:number) {
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,n=z-d/2,s=z+d/2;
    p.quad([l,b,n],[l,t,n],[r,t,n],[r,b,n],l,b,r,t);
    p.quad([r,b,s],[r,t,s],[l,t,s],[l,b,s],r,b,l,t);
    p.quad([l,b,s],[l,t,s],[l,t,n],[l,b,n],s,b,n,t);
    p.quad([r,b,n],[r,t,n],[r,t,s],[r,b,s],n,b,s,t);
    p.quad([l,t,n],[l,t,s],[r,t,s],[r,t,n],l,n,r,s);
    p.quad([r,b,n],[r,b,s],[l,b,s],[l,b,n],r,n,l,s);
  }
  // Keep a small return at each landing. Float32 world coordinates are
  // at kilometre scale, and the walking surface must cross every seam.
  function slab(p:Members,l:number,r:number,n:number,s:number,y:number,h=.18) {
    box(p,(l+r)/2,y-h/2,(n+s)/2,r-l+.002,h,s-n+.002);
  }
  // Sign faces are extruded before baking the building yaw. Only drop
  // zero-area samples from outline corners, never a full character.
  function sign(p:Members,face:Face,text:string,u:number,y:number,z:number,w:number,h:number,depth=.035) {
    const geo = new THREE.ExtrudeGeometry(font.generateShapes(text,1),{depth:1,bevelEnabled:false,curveSegments:3});
    geo.computeBoundingBox();
    const centre=geo.boundingBox!.getCenter(new THREE.Vector3());
    const size=geo.boundingBox!.getSize(new THREE.Vector3());
    const pos=geo.getAttribute('position'), tri=new THREE.Triangle();
    for(let i=0;i<pos.count;i+=3) {
      const at=(j:number):Vec3=>face(u+(pos.getX(j)-centre.x)*w/size.x,
        y+(pos.getY(j)-centre.y)*h/size.y,z+pos.getZ(j)*depth);
      const a=at(i),b=at(i+1),c=at(i+2);
      tri.a.set(...a); tri.b.set(...b); tri.c.set(...c);
      if(tri.getArea()>2e-7) p.triangle(a,b,c);
    }
    geo.dispose();
  }
  function group(parts:Record<string,Members>,net:Members) {
    for(const p of Object.values(parts)) p.flush();
    const result=site.group();
    for (const child of result.children as THREE.Mesh[]) {
      child.geometry.translate(0,.21,0).rotateY(-angle);
      if(child.material===net.material) child.castShadow=false;
    }
    return result;
  }
  return {finish,part,box,slab,sign,group};
}

export function startKit(lots:Lot, material:MaterialFactory, font:Font) {
  const base=startAssembly('West Bund Start Museum',lots,material,font);
  const {finish,part,box,slab,sign}=base;
  const m = {
    aluminium: part(finish('Anodised roof sheets',0xbac1c7,.39,.46,.103)),
    steel: part(finish('Exposed steel',0x737c86,.46,.42,.102)),
    silver: part(finish('Brushed aluminium',0xc9ccca,.49,.358,.161)),
    iron: part(finish('Box girders',0x42484e,.375,.45,.107)),
    shadow: part(finish('Black trunking',0x22272a,.272,.523,.08)),
    shutter: part(exteriorFinish(finish('Ribbed shutters',0x686b6d,.315,.446,.089),'louvre')),
    glass: part(regentGlass(finish('Low iron glass',0xa2bdc4,.237,.139,.001))),
    net: part(wireNet(finish('Welded mesh',0xc9d0d3,.341,.422,.154))),
    concrete: part(exteriorFinish(finish('Polished concrete',0x88898b,.115,.369,.188),'tarmac')),
    paving: part(exteriorFinish(finish('Stone forecourt',0xb3b0aa,.054,.722,.085),'terrace')),
    planks: part(exteriorFinish(finish('Eaves walkway',0x806955,.06,.692,.111),'timber')),
    wall: part(finish('Gallery plaster',0xe9e6df,.034,.803,.388)),
    deck: part(finish('Deck plates',0xafb4b4,.23,.591,.127)),
    white: part(finish('Opal luminaires',0xfff5e4,.049,.313,1.716)),
    warm: part(finish('Track spots',0xffdeab,.062,.27,2.24)),
    oak: part(finish('Ash joinery',0xb28860,.037,.623,.215)),
    brass: part(finish('Cast bronze',0x987449,.59,.348,.207)),
    paper: part(finish('Cotton paper',0xf1e7ce,.038,.762,.424)),
    cinnabar: part(finish('Vermilion',0xc94730,.032,.689,.373)),
    ochre: part(finish('Gold ochre',0xdfa435,.057,.556,.348)),
    indigo: part(finish('Indigo',0x1f3a64,.044,.583,.394)),
    jade: part(finish('Malachite',0x227d79,.045,.667,.414)),
    blue: part(finish('Cobalt',0x295db8,.098,.437,.342)),
  };
  for (const p of [m.aluminium,m.glass,m.steel,m.iron,m.silver,m.paper,m.cinnabar,
    m.ochre,m.indigo,m.jade,m.blue,m.brass,m.wall,m.shadow,m.warm,m.white,m.oak]) {
    p.material.side = THREE.DoubleSide;
  }

  // Adjacent rails share one corner post, including the stair landings.
  const postsAt=new Set<string>();
  function guard(a:Vec3,b:Vec3,height=1.107,spacing=1.415) {
    const len=Math.hypot(b[0]-a[0],b[2]-a[2]), posts=Math.ceil(len/spacing);
    const bottom=.103,top=height-.041;
    m.net.quad(raise(a,bottom),raise(a,top),raise(b,top),raise(b,bottom),0,bottom,len,top);
    m.silver.strut(raise(a,height-.019),raise(b,height-.019),.052,4,.042);
    m.steel.strut(raise(a,.073),raise(b,.073),.048,4,.078);
    for(let j=0;j<=posts;j++) {
      const u=j/posts;
      const at:Vec3=[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1]),a[2]+u*(b[2]-a[2])];
      const key=at.map(v=>Math.round(v*10000)).join(',');
      if(postsAt.has(key)) continue;
      postsAt.add(key);
      m.silver.strut(at,raise(at,height-.023),.037);
    }
  }
  // Locally lit apertures only. Indoor light cones are assigned separately
  // to a few of these downlights in the shared Shanghai light registry.
  function spotlight(p:Vec3,aim:Vec3,size=.116) {
    const base=new THREE.Vector3(...p);
    const direction=new THREE.Vector3(...aim).sub(base).normalize();
    const head=base.clone().addScaledVector(direction,size*1.46);
    m.shadow.strut(p,head.toArray(),size,8);
    const a=direction.clone().cross(new THREE.Vector3(1,0,0)).normalize().multiplyScalar(size*.392);
    const b=direction.clone().cross(a);
    const end=head.addScaledVector(direction,.004).toArray();
    const rim=(i:number):Vec3=>head.clone().addScaledVector(a,Math.cos(Math.PI*i/4))
      .addScaledVector(b,Math.sin(Math.PI*i/4)).toArray();
    for(let i=0;i<8;i++) m.warm.triangle(end,rim(i),rim(i+1));
  }

  return {m,box,slab,guard,sign,spotlight,group:()=>base.group(m,m.net)};
}
export type Start = ReturnType<typeof startKit>;
