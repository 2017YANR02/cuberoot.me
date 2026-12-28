import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  block, front, localFace, onFace, panel, planPoint, wordmark, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const signs = [-1, 1] as const;
export const ground = .245, frontZ = -2.2;
export const podium = 6.08, storey = 3.13;
export const lowRoof = podium + storey * 7, highRoof = lowRoof + storey;
export const door = -2.35, halfGate = 4.3, pair = 6.6;
export const westJoint = door - halfGate - 6 * pair, eastJoint = door + halfGate + 6 * pair;
export const tiantong = localFace(0, frontZ, 0);
export const guestRow = 4, guestFloor = podium + storey * guestRow;
export const guestBay = 5;
export const bayX = (i: number) => door + Math.sign(i) * (halfGate + (Math.abs(i) - .5) * pair);
export const guestX = bayX(guestBay);

// Metres relative to the midpoint of the long Tiantong street wall. Both
// ends are rounded in the district photos, more coarsely in way/130396592.
// The front is set behind the two 11 m street beds to retain the footway.
function curve(cx: number, cz: number, radius: number, from: number, to: number) {
  const at = (a: number, out = 0): Point =>
    [cx + Math.sin(a) * (radius + out), cz + Math.cos(a) * (radius + out)];
  const mid = (from + to) / 2;
  const point: Face = (u, y, out = 0) => {
    const [x,z] = at(mid + u / radius, out);
    return [x,y,z];
  };
  const path = (a: number, b: number, n: number, out = 0): Plan =>
    Array.from({ length:n+1 }, (_,i) => at(a+(b-a)*i/n,out));
  const chord = (a: number, b: number) => front(at(b),at(a));
  const arc = (out=0) => path(to,from,16,out);
  return { radius, from, to, mid, at, point, path, chord, arc };
}
export const bow = curve(45.65,frontZ-10.4,10.4,0,1.23);
export const round = curve(-56.1,-9.67,9.22,-pi/2,.19);
export const east = localFace(...bow.at(bow.to),-bow.to);
export const eastLength = 22.2;
export const nose = localFace(...bow.at(bow.mid),-bow.mid);
export const lobby = localFace(door, frontZ, 0);
export const bedroom = localFace(guestX, frontZ, 0);

type Mat = THREE.Material;
export function newAsiaKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Golden Tulip New Asia Hotel, The Bund Shanghai',[-1767.45,721.45],lots,material);
  const {g,finish} = site;
  const way = site.outline(130396592);
  const angle = Math.atan2(way[6][1]-way[7][1],way[6][0]-way[7][0]);
  const c = Math.cos(angle), s = Math.sin(angle);
  const back = (i: number, dx: number, dz: number): Point => {
    const [x,z] = way[i];
    return [x*c+z*s+dx,z*c-x*s+dz];
  };
  // Keep a reveal to the shared party line with way/744268772. The
  // northward return fits inside the same parcel as the rounded bow.
  const rear: Plan = [
    round.at(round.from),back(13,.19,.24),back(14,.23,.24),back(0,.25,.21),
    back(1,-.21,.24),back(2,-1.15,.13),planPoint(east,eastLength),
  ];
  const outline: Plan = [...rear.slice(1),...bow.arc(),[westJoint,frontZ],...round.arc()];
  const upper: Plan = [
    rear[1],rear[2],[eastJoint,rear[2][1]],[eastJoint,frontZ],[westJoint,frontZ],...round.arc(),
  ];
  const inside = (name: string, role: PeaceInteriorRole, colour: number, metal = .035, rough = .58) =>
    peaceInteriorFinish(finish(name,colour,metal,rough,.09),role);
  const m = {
    brick: heritageFinish(finish('Fired umber brick',0x9a5c48,.025,.79,.079),'brick'),
    old: heritageFinish(finish('Weathered north return',0x814c3d,.021,.86,.048),'brick'),
    base: heritageFinish(finish('Bush hammered ashlar',0xc5bcb3,.037,.73,.087),'ashlar'),
    cap: heritageFinish(finish('Pale cast spandrels',0xe1d7c9,.046,.56,.095),'trim'),
    iron: heritageFinish(finish('Patinated steel',0x3a2e29,.46,.38,.022),'bronze'),
    roof: heritageFinish(finish('Zinc flashings',0x726c69,.32,.56,.03),'granite'),
    paver: heritageFinish(finish('Street flags',0xa8a198,.031,.79,.032),'paving'),
    night: heritageFinish(finish('Curtained windows',0x303338,.32,.25,.012),'window'),
    lit: heritageFinish(finish('Occupied rooms',0x55473c,.23,.28,.455),'window'),
    display: heritageFinish(finish('The Taste windows',0x675441,.16,.26,.69),'display'),
    glass: regentGlass(finish('Clear lobby and room panes',0xa7c5d7,.082,.125,.002)),
    silver: finish('Silvered mirrors',0xabb9bf,.48,.243,.181),
    fascia: finish('Gilt bow fascia',0xab8d64,.43,.38,.34),
    neon: finish('Milk glass letters',0xfff4d7,.045,.32,2.2),
    cobalt: finish('Cobalt shop enamel',0x183c85,.149,.31,.33),
    rust: finish('Vermilion trim',0xb53e2c,.24,.39,.24),
    cream: inside('Fluted ivory plaster','plaster',0xf4e9d9),
    onyx: inside('Black marble','nero',0x272327,.091,.26),
    brass: inside('Satin brass','brass',0xc99f61,.61,.28),
    marble: inside('Veined marble','marble',0xf1eadf,.084,.26),
    wood: inside('Dark walnut','walnut',0x583c30,.049,.39),
    lamp: inside('Lamp glass','wick',0xffe4ab,.043,.22),
    shade: inside('Woven diffusers','opal',0xf8d592,.049,.31),
    linen: inside('Ivory linen','silk',0xfffafa,.021,.79),
    blue: inside('Blue grey velvet','silk',0x93a9c1,.026,.81),
    flax: inside('Mushroom damask','silk',0xb4a49c,.011,.8),
    ochre: inside('Ochre leather','silk',0xdca952,.056,.46),
    leaves: inside('Jade foliage','plaster',0x426343,.022,.78),
  };

  // Short contact shadows under the furniture can use the same UVMap as
  // the light falloff. Register the actual support footprints so changes
  // to the furniture move its shade too. Nothing is sampled at run time.
  type Contact = {x:number; z:number; u:number; v:number; a:number; b:number; blur:number};
  const contacts: Contact[][] = [[],[]];
  function footprint(f: Face, [w,h,d]: Vec3, at: Vec3) {
    const upstairs=at[1]>12, floor=upstairs?guestFloor:ground;
    const base=at[1]-h/2-floor;
    if (base>.356 || base+h<.16 || h<.085 || base<-.066) return;
    const [x,,z]=f(...at), [u,,v]=f(at[0]+1,at[1],at[2]);
    contacts[Number(upstairs)].push({x,z,u:u-x,v:v-z,a:w/2,b:d/2,blur:.14+.12*Math.min(1.12,h)});
  }
  function contactShade(x: number, z: number, upstairs: boolean) {
    let shade=0;
    for (const o of contacts[Number(upstairs)]) {
      const dx=x-o.x,dz=z-o.z;
      const u=Math.max(0,Math.abs(dx*o.u+dz*o.v)-o.a);
      if (u>1) continue;
      const v=Math.max(0,Math.abs(dz*o.u-dx*o.v)-o.b);
      const d=(u*u+v*v)/(o.blur*o.blur);
      shade=Math.max(shade,.701/(1+d));
    }
    return 1-shade;
  }
  function box(f: Face, size: Vec3, at: Vec3, mat: Mat) {
    if (mat.userData.spaceShaderKey?.startsWith('bund-peace-interior-')) {
      const [w,h,d]=size;
      footprint(f,size,at);
      const top=at[1]+h/2;
      const floor=top>12?guestFloor:ground;
      if (w*d>8 && Math.abs(top-floor)<.055) {
        // Subdivide only the top of a walkable slab. The sides and the
        // underside stay flat and add no vertices to the lighting grid.
        const slab=new THREE.BoxGeometry(w,h,d);
        const ix=slab.index!.array;
        slab.setIndex([...ix.slice(0,12),...ix.slice(18)]);
        onFace(g,f,slab.translate(...at),mat);
        const step=top>12?.28:.484;
        const surface=new THREE.PlaneGeometry(w,d,Math.ceil(w/step),Math.ceil(d/step));
        onFace(g,f,surface.rotateX(-pi/2).translate(at[0],top,at[2]),mat);
        return;
      }
    }
    panel(g,f,size,at,mat);
  }
  function pane(f: Face, w: number, h: number, at: Vec3, mat: Mat) {
    onFace(g,f,new THREE.PlaneGeometry(w,h).translate(...at),mat);
  }
  // Omit hidden faces from repetitive masonry. Front and jamb UVs stay
  // normalized for the heritage shader, including on the curved returns.
  function relief(f: Face, w: number, h: number, at: Vec3, depth: number, mat: Mat,
    edges: 'jamb' | 'sill' | 'all' = 'all') {
    const geo = new THREE.BoxGeometry(w,h,depth);
    const index = geo.index!.array;
    const ix = edges==='jamb' ? [0,1,4] : edges==='sill' ? [2,3,4] : [0,1,2,3,4];
    geo.setIndex(ix.flatMap(i=>Array.from(index.slice(i*6,i*6+6))));
    onFace(g,f,geo.translate(at[0],at[1],at[2]-depth/2),mat);
  }
  function soft(f: Face, size: Vec3, at: Vec3, mat: Mat, radius=.047, lean=0) {
    const geo = new RoundedBoxGeometry(...size,1,radius);
    if (lean) geo.rotateX(lean);
    footprint(f,size,at);
    const a=f(...at),b=f(at[0]+1,at[1],at[2]);
    g.add(geo.rotateY(-Math.atan2(b[2]-a[2],b[0]-a[0])),mat,a);
  }
  function cylinder(at: Vec3, r: number, h: number, mat: Mat, count=16, top=r) {
    footprint(localFace(0,0,0),[r*1.65,h,r*1.65],at);
    g.add(new THREE.CylinderGeometry(top,r,h,count),mat,at);
  }
  function sign(f: Face, text: string, at: Vec3, w: number, h: number, mat = m.neon, depth=.05) {
    wordmark(g,f,font,text,at,w,h,mat,{depth,weight:0,curveSegments:2,spacing:.036});
  }
  // A shared open G stroke for the channel signs. The return stroke
  // folds back into the ring on the upper right.
  function monogram(f: Face, u: number, y: number, out: number, size: number) {
    const path: Point[] = [[.48,.44],[-.1,.44]];
    for (let i=1; i<=10; i++) path.push([-.1-.44*Math.sin(pi*i/10),.44*Math.cos(pi*i/10)]);
    path.push([.48,-.44],[.06,-.025],[-.088,-.17]);
    const p = ([x,h]: Point) => f(u+x*size,y+h*size,out);
    path.forEach((a,i)=>{ if (i) g.beam(p(path[i-1]),p(a),.095*size,m.neon,.08*size); });
    g.beam(p([.48,.44]),p([.19,.15]),.095*size,m.neon,.08*size);
  }

  const lamps: Vec3[] = [];
  function build() {
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const geo = mesh.geometry;
      if (mesh.material.userData.spaceShaderKey?.startsWith('bund-peace-interior-')) {
        // These finishes carry exposure and lamp bounce in UVMap. Limit
        // bounce to the occupied floor so the lobby cannot light a suite.
        const {position:p,normal:n,uv} = geo.attributes;
        for (let i=0;i<p.count;i++) {
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
          let light=0;
          for (const [a,b,c] of lamps) {
            const dy=b-y;
            if (Math.abs(dy)>5) continue;
            const dx=a-x,dz=c-z,d2=dx*dx+dy*dy+dz*dz;
            if (d2>=28) continue;
            const dot=dx*n.getX(i)+dy*n.getY(i)+dz*n.getZ(i);
            light+=Math.max(0,dot)*(1-d2/28)/Math.pow(.45+d2,1.5);
          }
          const floor=y>12?guestFloor:ground;
          const upward=n.getY(i), dist=Math.abs(y-floor);
          const shade=dist<.058 && upward>.953 ? contactShade(x,z,y>12):1;
          const sky=.731+.102*upward-.213*Math.exp(-dist*3.72);
          uv.setXY(i,sky*shade,Math.min(.62,.379*light));
        }
      }
      geo.rotateY(-angle);
    }
    return result;
  }
  return {g,m,rear,outline,upper,box,pane,relief,soft,cylinder,sign,monogram,lamps,build};
}
export type NewAsia = ReturnType<typeof newAsiaKit>;
