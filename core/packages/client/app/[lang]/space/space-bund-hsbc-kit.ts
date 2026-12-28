import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { hsbcFinish } from './space-bund-hsbc-finish';
import type { block, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

export type Stonework = ReturnType<typeof hsbcKit>;
export const sides = [-1, 1];
export const arches = [-6.2, 0, 6.2];
export const spring = 3.8;
export const tau = Math.PI * 2;

type Role = Parameters<typeof heritageFinish>[1];
type Mat = THREE.Material;

// All sections are drawn as if standing on the Bund. Right is north, positive
// depth heads towards the river, and elevations match the old GLB's world Y.
function palette(site: ReturnType<typeof block>) {
  const { finish } = site;
  const surface = (name:string, color:number, role:Role, metal=.035, rough=.8, light=.055) =>
    heritageFinish(finish(name,color,metal,rough,light),role);
  const bronze=(name:string, color:number, metal:number, rough:number, casting=false) =>
    hsbcFinish(finish(name,color,metal,rough,.073),casting ? 'casting' : 'grille');
  return {
    granite: surface('dressed granite',0xc3b9a9,'granite'),
    cornice: surface('pale mouldings',0xd2c8b6,'trim'),
    course: surface('rusticated returns',0xbcb3a3,'ashlar'),
    shadow: surface('undercut stone',0x958978,'granite',.018,.9,.035),
    post: surface('turned stone',0xc9bfab,'column',.021,.76),
    floor: surface('landing pavers',0xb4ae9f,'paving',.038,.83,.075),
    riser: surface('step edges',0xc4bbae,'granite',.034,.69,.092),
    black: finish('patinated iron',0x292b2a,.57,.385,.093),
    dark: finish('bronze recesses',0x1b1b19,.32,.46,.088),
    bronze: bronze('cast scrolls',0x544939,.54,.395),
    high: bronze('burnished relief',0x897254,.609,.368),
    gate: bronze('door stiles',0x383631,.466,.454),
    lion: bronze('lion patina',0x414641,.552,.451,true),
    ridge: bronze('combed bronze',0x484945,.59,.395,true),
    wear: bronze('worn bronze',0x695544,.643,.341,true),
    sunk: finish('open jaw',0x0f0d0b,.107,.8,.083),
    brass: finish('raised brass',0xe7c27a,.55,.309,.44),
    glass: hsbcFinish(finish('fanlight glazing',0x1e2929,.273,.555,.165),'glass'),
    sheer: surface('sheers behind sashes',0x74807e,'window',.189,.31,.234),
    amber: hsbcFinish(finish('entrance glazing',0x272825,.247,.566,.642),'glass'),
    lantern: finish('opaline lanterns',0xb9c7ae,.093,.385,2.3),
    ruby: finish('star glass',0x881a19,.197,.297,.674),
    bulb: finish('warm filaments',0xeda94e,.035,.374,2.061),
  };
}

export function hsbcKit(site: ReturnType<typeof block>, font: Font) {
  return hsbcFittings(site.g,palette(site),font);
}

export function hsbcFittings(g: ReturnType<typeof block>['g'], m:ReturnType<typeof palette>, font:Font) {
  const box = (x:number, y:number, z:number, w:number, h:number, d:number, mat:Mat) =>
    g.box([w,h,d],[x,y,z],mat);
  // End faces of bars meeting another rail are fully enclosed.
  const rail = (a:Vec3, b:Vec3, w:number, mat:Mat) => {
    const from=new THREE.Vector3(...a), to=new THREE.Vector3(...b);
    const normal=to.clone().sub(from), span=normal.length();
    const bar=new THREE.BoxGeometry(w,span+w*.36,w);
    const idx=Array.from(bar.index!.array);
    bar.setIndex([...idx.slice(0,12),...idx.slice(24)]);
    g.add(bar,mat,from.add(to).multiplyScalar(.5).toArray(),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),normal.normalize()));
  };
  const slab = (x:number, y0:number, y1:number, z0:number, z1:number, w:number, mat:Mat) =>
    box(x,(y0+y1)/2,(z0+z1)/2,w,y1-y0,z1-z0,mat);
  // Surface-mounted studs are open at the back. The tapered shank
  // disappears into the masonry or the bronze stile behind the head.
  const disc = (x:number, y:number, z:number, r:number, d:number, mat:Mat, n=10, head=r) => {
    const geo=new THREE.CylinderGeometry(head,r,d,n);
    geo.setIndex(new THREE.BufferAttribute(geo.index!.array.slice(0,n*9),1));
    g.add(geo.rotateX(Math.PI/2),mat,[x,y,z]);
  };
  // Profile from the outside edge towards the hub. pi/2 is three o'clock
  // on the turned part, so a half revolution traces the head of the arch.
  const rim = (x:number, y:number, z:number, profile:Point[], mat:Mat, n=32, half=false) => {
    const section = profile.map(pair => new THREE.Vector2(...pair));
    g.add(new THREE.LatheGeometry(section,n,Math.PI/2,half ? Math.PI : tau).rotateX(Math.PI/2),mat,[x,y,z]);
  };
  const frame = (x:number, y:number, z:number, w:number, h:number, strip:number, depth:number, mat:Mat) => {
    for (const s of sides) {
      box(x+s*(w-strip)/2,y,z,strip,h,depth,mat);
      box(x,y+s*(h-strip)/2,z,w-2*strip-.003,strip,depth-.002,mat);
    }
  };
  // Flush lettering on the small enamel plaques. The deep channel
  // letters on the main sign are preserved in the original model.
  const inscription = (text:string, at:Vec3, w:number, h:number, mat:Mat) => {
    const geo = new THREE.ShapeGeometry(font.generateShapes(text,1),h<.064 ? 1 : 2);
    geo.center();
    const size=geo.boundingBox!.getSize(new THREE.Vector3());
    geo.scale(w/size.x,h/size.y,1);
    // At small cap heights a Bézier contour can yield an almost
    // collinear triangle. Discard it before the GLB's 10 µm weld.
    const p=geo.getAttribute('position'), idx=geo.index!.array;
    const indices:number[]=[];
    for (let i=0; i<idx.length; i+=3) {
      const a=idx[i], b=idx[i+1], c=idx[i+2];
      const area=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
      if (area>3e-9) indices.push(a,b,c);
    }
    geo.setIndex(indices);
    g.add(geo,mat,at);
  };
  return {g,m,font,box,rail,slab,disc,rim,frame,inscription};
}
