import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, planPoint, type Face, type Lot, type Point, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { shanghaiShape, type CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import plan from './space-shanghai-map-plan.json';

// Keep the original Pearl window and the projection of the rooflight as
// datums. The inclined public stair belongs to the east facade grid.
const p = plan.outline as Plan;
const facade = front(p[13], p[12]);
export const eastLength = Math.hypot(p[13][0]-p[12][0], p[13][1]-p[12][1]);
export const east: Face = (u, y, out=0) => facade(u-eastLength/2, y, out);
export const ed = (u:number, d:number): Point => planPoint(east,u,-d);
const [nw,,se] = plan.centralSkylight as Plan;
export const cx = (nw[0]+se[0])/2;
export const cz = (nw[1]+se[1])/2;
export const west = cx-8.5, north = cz-8.5, south = cz+8.5, eastX = cx+8.5;
export const floors = [.136, 6.64, 12.957, 19.55] as const;
export const soffits = [6.34, 12.549, 19.25, 26.901] as const;
export const rect = (l:number,n:number,r:number,s:number): Plan => [[l,n],[l,s],[r,s],[r,n]];
export const pi = Math.PI;

function both(m:THREE.Material) {
  m.side = THREE.DoubleSide;
  return m;
}

export function galleryKit(lots:Lot, material:MaterialFactory, font:Font) {
  const site = block('MAP Gallery X and exhibition floors',[-680,1464],lots,material);
  const {finish} = site;
  const glass = both(finish('interior glazing',0xadcad5,.12,.151,.067));
  glass.transparent = true;
  glass.opacity = .185;
  glass.depthWrite = false;
  const fluid = both(finish('aqua vitrine',0x5eacbe,.161,.207,.243));
  fluid.transparent = true;
  fluid.opacity = .345;
  fluid.depthWrite = false;
  const m = {
    white: finish('gallery plaster',0xf5f1e9,.049,.754,.396),
    hall: exteriorFinish(finish('gallery floor',0xc8c7c3,.13,.493,.154),'promenade'),
    cool: finish('lightwell walls',0xdfe7ef,.027,.799,.351),
    silver: finish('satin rail',0x9fa4a6,.544,.274,.144),
    steel: both(finish('steel net and rigging',0x646c74,.46,.43,.087)),
    dark: finish('track and rubber',0x222327,.24,.518,.034),
    lamp: finish('gallery spots',0xfff3dd,.068,.26,1.129),
    sky: finish('rooflight diffuser',0xe1f1ff,.053,.368,.895),
    glass, fluid,
    red: finish('library lacquer',0xb11629,.226,.291,.206),
    midnight: both(finish('ribbed canvas',0x16203a,.08,.658,.151)),
    indigo: both(finish('blue lining',0x273e6a,.086,.564,.217)),
    azure: both(finish('sea dye',0x1c5795,.091,.589,.301)),
    cyan: both(finish('sea edge',0x61aeb8,.108,.636,.303)),
    sand: both(finish('raw linen',0xd0b791,.061,.719,.316)),
    amber: both(finish('amber stitching',0xd3a258,.303,.463,.353)),
    saffron: both(finish('yellow pigment',0xf4bf3e,.044,.621,.317)),
    coral: both(finish('orange membrane',0xe76f38,.038,.566,.348)),
    berry: both(finish('crimson pigment',0xae3358,.051,.606,.341)),
    mint: both(finish('green pigment',0x368074,.091,.632,.305)),
    ivory: both(finish('cotton',0xeae4d6,.049,.705,.316)),
    slate: finish('gallery benches',0x576474,.103,.674,.188),
  };
  return {...site, m, font};
}
export type Kit = ReturnType<typeof galleryKit>;

// Indexed strips preserve the continuous normals on folded linen, fins
// and handrails. Their layout is procedural, with no external textures.
export function surface(g:CityGeometry, m:THREE.Material, columns:number, rows:number,
  point:(u:number,v:number)=>Vec3) {
  const a:number[] = [], uv:number[] = [], index:number[] = [];
  for(let j=0;j<=rows;j++) for(let i=0;i<=columns;i++) {
    const u=i/columns, v=j/rows;
    a.push(...point(u,v));
    uv.push(u,v);
    if(i&&j) {
      const d=j*(columns+1)+i, b=d-columns-1;
      index.push(b-1,b,d-1,d-1,b,d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  g.add(geo,m);
}

export function fabric(g:CityGeometry, m:THREE.Material, points:Plan, y:number, holes:Plan[] = []) {
  const mesh = new THREE.ShapeGeometry(shanghaiShape({points,holes}));
  g.add(mesh.rotateX(-pi/2),m,[0,y,0]);
}

// Sectioned solid with one real top face for walking, including opening
// edges. Split the batches without laying a second finish over the slab.
export function plate(k:Kit, points:Plan, holes:Plan[], y:number, under:number) {
  const geo = new THREE.ExtrudeGeometry(shanghaiShape({points,holes}),{
    depth:y-under,bevelEnabled:false,steps:1,
  });
  const top:number[] = [], lower:number[] = [];
  const n=geo.getAttribute('normal');
  for(let i=0;i<n.count;i+=3) (n.getZ(i)>.9 ? top : lower).push(i,i+1,i+2);
  geo.rotateX(-pi/2);
  k.g.add(geo.clone().setIndex(top),k.m.hall,[0,under,0]);
  k.g.add(geo.setIndex(lower),k.m.white,[0,under,0]);
}

export function pinspot(k:Kit, x:number, y:number, z:number, r=.078) {
  const {g,m}=k;
  g.add(new THREE.CylinderGeometry(r,r,.092,6,1,true),m.dark,[x,y-.046,z]);
  g.add(new THREE.CircleGeometry(r*.83,6).rotateX(pi/2),m.lamp,[x,y-.093,z]);
}

export function tracks(k:Kit, y:number, a:Point, b:Point, count:number, width=.31) {
  const {g,m}=k;
  const dx=b[0]-a[0], dz=b[1]-a[1];
  const span=Math.hypot(dx,dz), vx=-dz/span, vz=dx/span;
  const offset=width/2+.107;
  const bar=(d:number,w:number,drop:number)=>{
    const x=vx*d,z=vz*d;
    // A square profile would make broad tracks hang too far below the slab.
    g.add(new THREE.BoxGeometry(span,2*drop+.004,w).rotateY(-Math.atan2(dz,dx)),m.dark,
      [(a[0]+b[0])/2+x,y-drop,(a[1]+b[1])/2+z]);
  };
  bar(0,width,.024);
  if(width>=.24) bar(offset,.022,.018);
  for(let i=0;i<count;i++) {
    const u=(i+.5)/count;
    pinspot(k,a[0]+dx*u,y-.035,a[1]+dz*u,Math.min(.086,width*.373));
  }
}
