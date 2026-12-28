import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { block, localFace, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import { outlineLight } from './space-shanghai-outline-light';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import type { MaterialFactory } from './space-shanghai-geometry';

export const pi = Math.PI;
export const sides2 = [-1, 1] as const;
export const grade = .215, lobby = .355;
export const ceiling = lobby + 17.5;
export const floor5 = 18.55, congress = 23.05, floor7 = 29.25, pitch = 4.5;
export const level = (n: number) => floor7 + (n - 7) * pitch;
export const residence = level(42);
export const firstStep = level(34), secondStep = level(53), roof = 300;
export const anchor: Point = [-126.4, 4010.6];
export const south: Face = localFace(0, 27, 0);
export const east: Face = localFace(27, 0, -pi/2);

// The projecting pairs of corners alternate at the two shoulder levels.
// The short inward returns carry glass, copings and service rails as well.
const opposing = (run: Plan): Plan => [...run, ...run.map<Point>(([x,z]) => [-x,-z])];
export const lower = opposing([[-27,-27],[9,-27],[9,-25.5],[25.5,-25.5],[25.5,-9],[27,-9]]);
// The published 38/40-45F plate is asymmetric. Its northward and
// southward returns span different numbers of 1.5 m facade modules.
export const middle: Plan = [
  [-22.5,-22.5],[-15,-22.5],[-15,-25.5],[25.5,-25.5],[25.5,10.5],[22.5,10.5],
  [22.5,22.5],[9,22.5],[9,25.5],[-25.5,25.5],[-25.5,-10.5],[-22.5,-10.5],
];
export const upper = opposing([[-22.5,-22.5],[22.5,-22.5]]);

export function dongKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Greenland Bund Centre Tower 1', anchor, lots, material);
  const { g, finish } = site;
  const [p,q] = site.outline(1286965538);
  const bearing = Math.atan2(q[1]-p[1],q[0]-p[0]);
  const batch = (m: THREE.Material) => new Members(g,m);
  const m = {
    blue: batch(curtain(finish('Silver blue glass',0x648192,.39,.164,.001),'bluecap')),
    dark: batch(curtain(finish('Inset glass',0x365061,.36,.161,.001),'laminate')),
    room: batch(curtain(finish('Hotel bays',0x547187,.42,.17,.001),'guestbay')),
    clear: batch(regentGlass(finish('Clear vision glass',0xa9c5cd,.145,.157,.001))),
    grey: batch(exteriorFinish(finish('Metal returns',0x81888e,.36,.367,.075),'aluminium')),
    strut: batch(finish('Pale blade caps',0xc4c8c5,.49,.291,.134)),
    mullion: batch(finish('Dark frame',0x26343b,.42,.327,.078)),
    louvre: batch(exteriorFinish(finish('Air grilles',0x45525c,.41,.428,.037),'louvre')),
    bronze: batch(heritageFinish(finish('Bronze',0x8a6844,.48,.327,.211),'bronze')),
    brass: batch(finish('Brushed brass',0xd8af74,.55,.284,.273)),
    pave: batch(heritageFinish(finish('Court slabs',0xb2aea5,.046,.76,.083),'paving')),
    floor: batch(heritageFinish(finish('Flamed granite',0xaca7a1,.104,.325,.263),'granite')),
    ivory: batch(regentFinish(finish('Veined stone',0xe1dacf,.063,.376,.332),'calacatta')),
    slate: batch(regentFinish(finish('Basalt',0x484347,.091,.288,.292),'soot')),
    wood: batch(regentFinish(finish('Walnut',0x775139,.067,.386,.365),'walnut')),
    paint: batch(regentFinish(finish('Plaster',0xf2ebe1,.07,.652,.435),'solid')),
    linen: batch(regentFinish(finish('Upholstery',0xdecdb8,.024,.741,.39),'linen')),
    rug: batch(regentFinish(finish('Woven carpet',0x685f71,.018,.91,.345),'cloth')),
    rust: batch(regentFinish(finish('Crimson silk',0xa83230,.065,.57,.36),'velvet')),
    foliage: batch(finish('Greenery',0x496442,.04,.74,.208)),
    strip: batch(finish('Cove lighting',0xffcc8f,.093,.348,1.21)),
    lamp: batch(finish('White diffusers',0xfff1d9,.062,.386,1.95)),
    night: batch(outlineLight(finish('Grazing light',0xffc77c,.04,.45,1.54))),
    marker: batch(finish('Aviation beacons',0xf13725,.1,.26,2.75)),
  };
  m.foliage.material.side = m.rust.material.side = THREE.DoubleSide;
  m.night.material.opacity = .66;
  function sheet(b: Members,f: Face,l: number,r: number,bottom: number,top: number,d=0,
    u=0,v=0,nx=1,ny=1) {
    b.quad(f(r,bottom,d),f(r,top,d),f(l,top,d),f(l,bottom,d),u,v,u+nx,v+ny);
  }
  // A folded sheet has three visible sides. Internal caps can be omitted on
  // long facade sections. Free-standing furniture uses all six sides.
  function bar(b: Members,f: Face,x: number,y: number,z: number,w: number,h: number,d: number,
    back=true, ends=true) {
    const l=x-w/2,r=x+w/2,lo=y-h/2,hi=y+h/2,a=z+d/2,c=z-d/2;
    const lb=f(l,lo,a),lt=f(l,hi,a),rb=f(r,lo,a),rt=f(r,hi,a);
    const j=f(l,lo,c),k=f(l,hi,c),s=f(r,lo,c),t=f(r,hi,c);
    b.quad(rb,rt,lt,lb,0,0,w,h);
    b.quad(lb,lt,k,j,0,0,d,h);
    b.quad(s,t,rt,rb,0,0,d,h);
    if (back) b.quad(j,k,t,s,0,0,w,h);
    if (ends) {
      b.quad(lt,rt,t,k,0,0,w,d);
      b.quad(j,s,rb,lb,0,0,w,d);
    }
  }
  const main: Face = (x,y,z=0) => [x,y,z];
  const box = (b: Members,x: number,y: number,z: number,w: number,h: number,d: number) =>
    bar(b,main,x,y,z,w,h,d);
  function drum(b: Members, at: Vec3, r: number,h: number,r2=r,segments=12) {
    g.add(new THREE.CylinderGeometry(r,r2,h,segments),b.material,at);
  }
  function slab(b: Members,points: Plan,h: number,thickness: number,holes?: Plan[]) {
    g.extrude({points,holes},h-thickness,thickness,b.material);
  }
  function label(b: Members,f: Face,value: string,at: Vec3,w: number,h: number,depth=.025) {
    wordmark(g,f,font,value,at,w,h,b.material,{depth,weight:0,curveSegments:2,spacing:.041});
  }
  function complete() {
    for (const b of Object.values(m)) b.flush();
    const group=site.group();
    for (const child of group.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      // Regent surfaces reserve both UV channels for room visibility and
      // indirect warmth. Bake them before rotating the local metre grid.
      const mat=child.material, geo=child.geometry;
      if (mat!==m.clear.material && mat.userData.spaceShaderKey?.startsWith('bund-regent-')) {
        const {position:p,normal:n,uv}=geo.attributes;
        for(let i=0;i<p.count;i++) {
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
          const deck=y>150?residence:y>22?congress:lobby;
          const daylight=deck===congress?x-19:deck===residence?Math.max(x,-z)-17:Math.max(x,z)-17;
          const contact=1-Math.min(1,Math.abs(y-deck)*2.8);
          const levelLight=.723+Math.max(0,Math.min(.216,daylight*.024+.091));
          const ambient=.062+.079*Math.max(0,n.getY(i))+.052/(1+Math.abs(z-16));
          uv.setXY(i,levelLight-.162*contact*(1-Math.max(0,n.getY(i))),ambient);
        }
      }
      geo.rotateY(-bearing);
    }
    return group;
  }
  return {g,m,sheet,bar,box,slab,drum,label,complete};
}
export type DongKit = ReturnType<typeof dongKit>;
