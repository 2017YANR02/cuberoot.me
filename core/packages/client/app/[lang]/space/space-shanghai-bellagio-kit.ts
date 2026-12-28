import * as THREE from 'three';
import { block, localFace, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import type { Vec3 } from './space-state';

// North Suzhou Road, Shanghai. The polygon includes the red brick hospital
// wing, the setbacks along the river and the octagonal corner of the podium.
// Use the long Tiantong Road axis for the interior grid. Rotate vertices once,
// at the end, to leave the object origin and all the shared city axes intact.
const heading = -.133;
export const ground = .24;
export const gallery = 5.36;
export const lago = 22.68;
export const king = 35.2;
export const levels = [ground, gallery, 10.04, 14.31, 18.5, lago, 27.1, 31.15, king, 39.25, 43.46];
export const axis = -1.2;
export const spire: Point = [54.36, 28.93];

export function hotel(lots: Lot, material: MaterialFactory) {
  const { g, outline, finish, group } = block('Bellagio Shanghai', [-1597, 712], lots, material);
  const ring: Plan = outline(744266710).map(([x,z]) => [
    x*Math.cos(heading)+z*Math.sin(heading), z*Math.cos(heading)-x*Math.sin(heading),
  ]);
  const interior = (name: string, role: PeaceInteriorRole, color: number, metal: number, rough: number, glow = .094) =>
    peaceInteriorFinish(finish(name, color, metal, rough, glow), role);
  const m = {
    stone: heritageFinish(finish('champagne ashlar',0xd0b999,.05,.66,.065),'ashlar'),
    trim: heritageFinish(finish('ivory coping',0xe0cfb6,.05,.54,.106),'trim'),
    pier: heritageFinish(finish('granite pilasters',0xc7aa83,.047,.62,.118),'column'),
    brick: heritageFinish(finish('hospital brick',0xaa5c42,.018,.81,.059),'brick'),
    iron: heritageFinish(finish('patinated bronze',0x382e2b,.59,.38,.032),'bronze'),
    night: heritageFinish(finish('drawn curtains',0x303c48,.321,.24,.009),'window'),
    lit: heritageFinish(finish('occupied rooms',0x51483e,.241,.25,.36),'window'),
    glass: regentGlass(finish('plate glass',0xb7cfda,.09,.118,.001)),
    pool: reflectivePool(finish('fountain basin',0x1e4654,.19,.158,.019)),
    pavers: heritageFinish(finish('porphyry',0x736a63,.049,.598,.047),'paving'),
    leaf: finish('clipped box',0x355132,.025,.85,.131),
    amber: finish('grazing lights',0xffc375,.15,.26,2.47),
    violet: finish('crown lighting',0xdc79ce,.13,.253,1.91),
    chrome: interior('faceted steel','brass',0x869ec1,.81,.147,.13),
    mint: finish('enamel script',0x44b98d,.26,.26,2.4),
    black: interior('Nero Portoro','nero',0x231e24,.213,.16,.047),
    marble: interior('veined marble','marble',0xf3eadb,.096,.235,.106),
    gold: interior('polished champagne','brass',0xd6a562,.684,.235,.164),
    ivory: interior('ceiling plaster','plaster',0xf1dfc2,.043,.681),
    lamp: interior('crystal pendants','wick',0xffecc9,.073,.231,.51),
    walnut: interior('dark walnut','walnut',0x583c30,.053,.31,.079),
    emerald: interior('green velvet','silk',0x007263,.031,.69,.102),
    orange: interior('saffron upholstery','silk',0xd88834,.059,.64,.13),
    flax: interior('ecru silk','silk',0xd0bbaa,.012,.735,.11),
    wine: interior('garnet silk','silk',0x93304d,.043,.604,.118),
    blue: interior('midnight lacquer','plaster',0x122854,.197,.29,.216),
    azure: interior('sapphire mosaic','opal',0x205da6,.153,.244,.419),
    aqua: interior('turquoise mosaic','opal',0x42abce,.17,.255,.395),
  };

  // On these existing interior finishes UVMap stores sky and lamp factors.
  // Use the same convention for all rooms, with falloff from the actual
  // fittings. No point lights or textures need to load with the mesh.
  const lamps: Vec3[] = [];
  const build = () => {
    const result = group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const geo = mesh.geometry;
      if (String(mesh.material.userData.spaceShaderKey).startsWith('bund-peace-interior-')) {
        const { position: p, normal: n, uv } = geo.attributes;
        for (let i=0; i<p.count; i++) {
          const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
          let exposure=0;
          for (const source of lamps) {
            const dx=source[0]-x, dy=source[1]-y, dz=source[2]-z;
            const d=dx*dx+dy*dy+dz*dz;
            if (d>38) continue;
            const facing=n.getX(i)*dx+n.getY(i)*dy+n.getZ(i)*dz;
            exposure+=Math.max(0,facing)*(1-d/38)/Math.pow(.52+d,1.5);
          }
          // The steel sculpture in the court catches the sky and ground
          // lights on different faces, even when the sun has gone down.
          const sky=.763*n.getX(i)+.432*n.getY(i)+.476*n.getZ(i);
          const shade=mesh.material===m.chrome && x>66
            ? .271+.896*Math.abs(sky)+.146*n.getY(i)
            : .85+.104*n.getY(i)-.17*Math.exp(-Math.abs(y-ground)*3);
          uv.setXY(i,shade,Math.min(.75,exposure*.29));
        }
      }
      geo.rotateY(-heading);
    }
    return result;
  };
  return { g, ring, m, lamps, build };
}
export type Hotel = ReturnType<typeof hotel>;

// Elevation sheets use normalized pane UVs for the shared heritage shaders.
// Only the rear face of opaque glass is omitted. Recesses, sills, frames,
// pilasters and floor plates have true depth.
export function pane(g: CityGeometry, face: Face, width: number, height: number, at: Vec3, m: THREE.Material) {
  onFace(g,face,new THREE.PlaneGeometry(width,height).translate(...at),m);
}

export function disc(g: CityGeometry, at: Vec3, radius: number, h: number, m: THREE.Material, sides=12, top=radius) {
  g.add(new THREE.CylinderGeometry(top,radius,h,sides),m,at);
}

export function rim(g: CityGeometry, at: Vec3, radius: number, width: number, m: THREE.Material, sides=24) {
  g.add(new THREE.TorusGeometry(radius,width,4,sides).rotateX(Math.PI/2),m,at);
}

export function octagon([x,z]: Point, half: number): Plan {
  const d=half*(Math.SQRT2-1);
  return [[x-d,z-half],[x+d,z-half],[x+half,z-d],[x+half,z+d],[x+d,z+half],[x-d,z+half],[x-half,z+d],[x-half,z-d]];
}

export function planter({g,m}: Hotel, x:number, y:number, z:number, r:number) {
  disc(g,[x,y+r*.61,z],r*.72,r*1.22,m.iron,8,r);
  disc(g,[x,y+r*1.23,z],r*1.03,r*.084,m.gold,8);
  g.add(new THREE.IcosahedronGeometry(r*.98,0).scale(1,1.24,.96),m.leaf,[x,y+r*2.09,z]);
}

export function diningChair({g,m}:Hotel, at:Vec3, angle:number, color: THREE.Material) {
  const [x,y,z]=at, face=localFace(x,z,angle);
  panel(g,face,[.496,.102,.469],[0,y+.436,0],color);
  const back=new THREE.BoxGeometry(.499,.516,.095).rotateX(.14).translate(0,y+.718,.248);
  onFace(g,face,back,color);
  if (color===m.blue) panel(g,face,[.507,.048,.099],[0,y+.959,.284],m.trim);
  const frame=color===m.blue?m.trim:m.iron;
  for (const s of [-1,1]) {
    for (const d of [-1,1]) {
      g.beam(face(.217*s,y+.007,.198*d),face(.182*s,y+.395,.168*d),.031,frame,.037);
    }
    panel(g,face,[.043,.046,.454],[s*.238,y+.638,.002],m.gold);
    panel(g,face,[.032,.181,.032],[s*.235,y+.551,-.187],frame);
  }
}
