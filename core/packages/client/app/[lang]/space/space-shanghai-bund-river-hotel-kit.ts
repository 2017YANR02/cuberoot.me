import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  block, front, localFace, offsetPoint, onFace, panel, planPoint, type Face, type Lot, type Plan,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const pair = [-1, 1] as const;
export const street = .21;
export const reception = street + 5 * .156;
export const base = 14.86;
export const tier = 3.2;
export const attic = base + 14 * tier;
export const dining = 68.09;
export const sampleRow = 10;
export const suite = base + tier * sampleRow;
export const height = street + 76.5;
export const roomWidth = 1.81;
export const map = localFace(0,0,0);
export const north = localFace(0,0,pi);

type Mat = THREE.Material;
export function offset(pts: Plan, d: number): Plan {
  const closed = [pts[pts.length-1], ...pts, pts[0]];
  return pts.map((_,i) => offsetPoint(closed,i+1,-d));
}

// The door, at the middle of the three large glazed bays, is the origin of
// the fit-out grid. Keep the site anchor in the original city coordinates.
export function riverHotel(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('MaxX by Steigenberger Shanghai on the Bund',[-1018,2199],lots,material);
  const {g, finish} = site;
  const way = site.outline(446933545);
  const [a,b] = [way[0], way[11]];
  const bearing = Math.atan2(b[1]-a[1],b[0]-a[0]);
  const c=Math.cos(bearing), s=Math.sin(bearing);
  const x0=a[0]+19.18*c, z0=a[1]+19.18*s;
  const lot: Plan=way.map(([x,z])=>[(x-x0)*c+(z-z0)*s,(z-z0)*c-(x-x0)*s]);
  const podium = [lot[0],...lot.slice(1).reverse()];
  const river = front(lot[10],lot[9]);
  const riverWidth = Math.hypot(lot[9][0]-lot[10][0],lot[9][1]-lot[10][1]);
  // The modern photograph shows a one-light return between the two-bay
  // chamfer and the four-bay river front. The service wing stops below it.
  const sill = planPoint(river,riverWidth/2,-1.74);
  const upper: Plan = [lot[0],lot[11],sill,...podium.slice(2,9),[-18.075,lot[4][1]]];
  const lantern: Plan = [
    [-17.47,1.66],[14.86,1.66],[21.38,5.08],[25.84,15.28],
    [18.52,18.45],[10.62,18.45],[9.07,15.58],[-16.79,15.58],
  ];
  const inside = (name: string, role: PeaceInteriorRole, color: number, metal=.04, rough=.55) =>
    peaceInteriorFinish(finish(name,color,metal,rough,.083),role);
  const m = {
    stone: heritageFinish(finish('Warm limestone courses',0xd3c6b4,.024,.73,.039),'ashlar'),
    rust: heritageFinish(finish('Rusticated granite',0xbaa99b,.032,.72,.075),'ashlar'),
    trim: heritageFinish(finish('Honed window trim',0xdacdb9,.044,.55,.081),'trim'),
    pier: heritageFinish(finish('Grazed pilasters',0xd3bda1,.031,.57,.11),'column'),
    zinc: heritageFinish(finish('Recessed zinc lining',0x5c554f,.25,.57,.023),'granite'),
    iron: heritageFinish(finish('Black bronze',0x302a29,.47,.29,.029),'bronze'),
    paver: heritageFinish(finish('Grey street flags',0xa59e94,.038,.67,.032),'paving'),
    night: heritageFinish(finish('Smoked bedroom panes',0x25384c,.283,.244,.007),'window'),
    lit: heritageFinish(finish('Lit bedroom panes',0x514235,.242,.243,.46),'window'),
    display: heritageFinish(finish('Shop glazing',0x493733,.173,.249,.48),'display'),
    clear: regentGlass(finish('Clear vision glass',0xc3d4da,.073,.12,.005)),
    edge: finish('Cove and eave strip',0xffd99b,.065,.32,1.81),
    sign: finish('Pearl channel letters',0xf9f8f0,.03,.28,2.81),
    ivory: inside('Cream plaster','plaster',0xffefda),
    marble: inside('Veined travertine','marble',0xe8dcca,.082,.278),
    nero: inside('Dark inlays','nero',0x252424,.092,.24),
    gold: inside('Brushed brass','brass',0xcda16a,.59,.257),
    silver: inside('Silvered panels','brass',0x9cacae,.74,.151),
    wood: inside('Walnut joinery','walnut',0x663b26,.052,.385),
    teak: inside('Honey teak','walnut',0xad734a,.07,.416),
    parquet: inside('Parquet blocks','walnut',0x995a32,.073,.397),
    bulb: inside('Opaline globes','wick',0xffedcb,.076,.221),
    silk: inside('Ivory bedlinen','silk',0xfffbf2,.028,.81),
    drape: inside('Biscuit upholstery','silk',0xb59d88,.025,.81),
    teal: inside('Peacock velvet','silk',0x145357,.035,.71),
    red: inside('Crimson lacquer','plaster',0xa42820,.144,.381),
    blue: inside('Slate enamel','plaster',0x26385b,.188,.318),
    fern: inside('Foliage','plaster',0x436538,.024,.852),
  };

  function box(f: Face, size: Vec3, at: Vec3, mat: Mat) {
    panel(g,f,size,at,mat);
  }
  function flat(f: Face, w: number, h: number, at: Vec3, mat: Mat) {
    onFace(g,f,new THREE.PlaneGeometry(w,h).translate(...at),mat);
  }
  // Repetitive relief strips have no inaccessible back or buried ends.
  // Depth is measured inward from the finished face.
  function lip(f: Face, w: number, h: number, depth: number, [u,y,v]: Vec3, mat: Mat,
    shape: 'full' | 'sill' | 'pier' = 'full') {
    const geo = new THREE.BoxGeometry(w,h,depth);
    const ids = geo.index!.array;
    const keep = shape==='pier' ? [0,1,4] : shape==='sill' ? [2,3,4] : [0,1,2,3,4];
    geo.setIndex(keep.flatMap(i=>[...ids.slice(i*6,i*6+6)]));
    onFace(g,f,geo.translate(u,y,v-depth/2),mat);
  }
  function round(f: Face, size: Vec3, at: Vec3, mat: Mat, r=.041, lean=0) {
    const geo = new RoundedBoxGeometry(...size,1,r);
    if (lean) geo.rotateX(lean);
    // Preserve the upholstery's rounded normals at each seam.
    const pos = f(...at), right=f(at[0]+1,at[1],at[2]);
    g.add(geo.rotateY(-Math.atan2(right[2]-pos[2],right[0]-pos[0])),mat,pos);
  }
  function disc(at: Vec3, r: number, h: number, mat: Mat, n=12, top=r) {
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,at);
  }
  function globe(at: Vec3, r: number, mat: Mat, stretch: Vec3=[1,1,1], detail=0) {
    g.add(new THREE.IcosahedronGeometry(r,detail).scale(...stretch),mat,at);
  }
  // A floor slab has a tessellated wearing surface to carry baked lamp pools.
  function slab(f: Face, w: number, d: number, [x,y,z]: Vec3, mat: Mat, pitch=.58) {
    const slab = new THREE.BoxGeometry(w,.164,d);
    const ids = slab.index!.array;
    slab.setIndex([...ids.slice(0,12),...ids.slice(18)]);
    onFace(g,f,slab.translate(x,y-.082,z),mat);
    const mesh = new THREE.PlaneGeometry(w,d,Math.ceil(w/pitch),Math.ceil(d/pitch));
    onFace(g,f,mesh.rotateX(-pi/2).translate(x,y,z),mat);
  }
  const lamps: Vec3[] = [];
  const shadows: [number,number,number,number,number][] = [];
  function shadow([x,y,z]: Vec3, rx: number, rz=rx) { shadows.push([x,y,z,rx,rz]); }
  function light(at: Vec3) { lamps.push(at); }
  const run=river(0,0,0),along=river(0,0,1);
  function build() {
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const geo = mesh.geometry;
      if (mesh.material.userData.spaceShaderKey?.startsWith('bund-peace-interior-')) {
        // The shared shader takes sky and fixture exposure from UVMap.
        // Compute both in the fit-out grid before baking the map alignment.
        const {position:p,normal:n,uv} = geo.attributes;
        for (let i=0; i<p.count; i++) {
          const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
          const floor = y>60 ? dining : y>22 ? suite : y>4.28 ? 4.5 : reception;
          const up=n.getY(i), dist=Math.abs(y-floor);
          let glow=0, shade=1;
          for (const [a,b,d] of lamps) {
            if (Math.abs(b-y)>3.51 || Math.abs(a-x)>4.88 || Math.abs(d-z)>4.88) continue;
            const dx=a-x, dy=b-y, dz=d-z, l=dx*dx+dy*dy+dz*dz;
            const dot=dx*n.getX(i)+dy*up+dz*n.getZ(i);
            if (dot>0 && l<25) glow+=dot*(1-l/25)/Math.pow(.39+l,1.5);
          }
          if (up>.92 && dist<.067) {
            for (const [a,b,d,u,v] of shadows) {
              if (Math.abs(y-b)>.111) continue;
              const radius=(x-a)**2/(u*u)+(z-d)**2/(v*v);
              shade=Math.min(shade,1-.852/(1+.71*radius*radius));
            }
          }
          // The internal gallery receives its light from the ceiling and
          // display cases. Guest rooms open directly onto the river.
          const depth=(run[0]-x)*(along[0]-run[0])+(run[2]-z)*(along[2]-run[2]);
          const sky=floor===suite ? (depth>9.91?.149:.517+.305*Math.exp(-.31*depth)) : .664;
          const exposure=sky*(1+.151*up-.375*Math.exp(-dist*4.12));
          uv.setXY(i,shade*exposure,Math.min(.71,(floor===suite?.459:.371)*glow));
        }
      }
      geo.rotateY(-bearing).translate(x0,0,z0);
    }
    return result;
  }
  return {g,m,font,lot,podium,upper,lantern,river,riverWidth,box,flat,lip,disc,globe,round,slab,light,shadow,build};
}
export type RiverHotel = ReturnType<typeof riverHotel>;

