import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { at, deck } from './space-bund-nissin-kit';
import { block, front, length, localFace, type Face, type Lot, type Plan } from './space-shanghai-block';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const signs = [-1, 1] as const;
export const sequence = (n: number) => Array.from({length:n}, (_,i) => i);
export const flat = localFace(0,0,0);
export type Dining = ReturnType<typeof diningKit>;
export type M = THREE.Material;

// Metres in the roof pavilion. Look along -Z at the water. X increases
// towards Guangdong Road. The origin bisects the first two river bays.
export const room = {
  left:-3.121, right:3.104, rear:6.242,
  lights:[1.4171,4.2973], sideHalf:.7574926,
  half:1.482396, bay:1.572,
  tableX:-.979, tableZ:3.146,
};
export function diningKit(lots: Lot, material: MaterialFactory) {
  const site=block('Nissin Gulf 5',[-1209.25,1882.75],lots,material);
  const {g,finish}=site;
  const p=site.outline(178408821);
  const datum=at(front(p[4],p[1]),-length(p[4],p[1])/2);
  const bearing=Math.atan2(p[4][1]-p[1][1],p[4][0]-p[1][0])+pi/2;
  const origin=datum(47.911-.196,deck+.074,-16.588);

  const inside=(name:string,role:PeaceInteriorRole,colour:number,rough=.61,metal=.029) =>
    peaceInteriorFinish(finish(name,colour,metal,rough,.076),role);
  const m={
    plaster:inside('Eggshell coffer','plaster',0xf4e9da,.78),
    marble:inside('Statuario walls','marble',0xe1dfdc,.269,.074),
    dark:inside('Slate inlay','nero',0x34333b,.271,.077),
    rose:inside('Rosso dining stone','nero',0x764936,.218,.108),
    walnut:inside('Smoked walnut','walnut',0x5a3426,.442),
    black:inside('Burnished bronze','brass',0x30272a,.355,.41),
    brass:inside('Champagne fittings','brass',0xd3a361,.247,.592),
    pewter:inside('Silver service','brass',0xbfc3ca,.187,.694),
    tan:inside('Camel upholstery','silk',0xd5ab85,.692),
    leather:inside('Bottle green leather','silk',0x224640,.353),
    drape:inside('Oyster drapery','silk',0xd9c9b7,.857),
    linen:inside('Vanilla linen','silk',0xf6e4c9,.827),
    blue:inside('Folded napkins','silk',0x33474b,.733),
    white:inside('Porcelain','plaster',0xf8f5eb,.194,.036),
    celadon:inside('Celadon glaze','plaster',0x81a89c,.214,.096),
    green:inside('Sprigs','plaster',0x57743e,.788),
    vermilion:inside('Persimmon','plaster',0xc14e23,.482),
    glow:inside('Cove filament','wick',0xffbd6c,.317),
    opal:inside('Porcelain diffusers','opal',0xffe5b5,.407),
    glass:regentGlass(finish('Crystal and door panes',0xc1d6da,.088,.115,.005)),
  };

  // Preserve smooth normals on the rolled edges of the upholstery.
  function attach(f:Face, geo:THREE.BufferGeometry, a:Vec3, mat:M) {
    const p=f(0,0),q=f(1,0);
    geo.rotateY(-Math.atan2(q[2]-p[2],q[0]-p[0]));
    g.add(geo,mat,f(...a));
  }
  function box(f:Face, mat:M, a:Vec3, size:Vec3, round=0, tip=0, tilt=0) {
    const geo=round ? new RoundedBoxGeometry(...size,1,round) : new THREE.BoxGeometry(...size);
    if (tip) geo.rotateX(tip);
    if (tilt) geo.rotateZ(tilt);
    attach(f,geo,a,mat);
  }
  function disc(mat:M, a:Vec3, radius:number, h:number, n=16, top=radius, open=false) {
    g.add(new THREE.CylinderGeometry(top,radius,h,n,1,open),mat,a);
  }
  function turn(mat:M, a:Vec3, shape:Plan, n=16) {
    g.add(new THREE.LatheGeometry(shape.map(([x,y])=>new THREE.Vector2(x,y)),n),mat,a);
  }
  function tube(mat:M, path:Vec3[], r:number, steps=path.length*2, round=6, closed=false) {
    const curve=new THREE.CatmullRomCurve3(path.map(v=>new THREE.Vector3(...v)),closed);
    g.add(new THREE.TubeGeometry(curve,steps,r,round,closed),mat);
  }
  function ellipse(mat:M, a:Vec3, size:Vec3, detail=0, angle=0, tip=0) {
    g.add(new THREE.IcosahedronGeometry(1,detail).scale(...size).rotateX(tip).rotateY(-angle),mat,a);
  }
  function plane(f:Face, mat:M, a:Vec3, w:number, h:number, pitch=.32) {
    attach(f,new THREE.PlaneGeometry(w,h,Math.ceil(w/pitch),Math.ceil(h/pitch)),a,mat);
  }

  const contacts: [Vec3,number,number][]=[];
  const fixtures: [Vec3,number][]=[];
  function shadow(a:Vec3, rx:number, rz=rx) {contacts.push([a,rx,rz]);}
  function lamp(a:Vec3, power:number) {fixtures.push([a,power]);}
  function complete() {
    const result=site.group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,M>[]) {
      const geo=mesh.geometry;
      if (!mesh.material.transparent) {
        const {position:p,normal:n,uv}=geo.attributes;
        // A pair of independently lit openings, with contact shadows under
        // the furniture. Preserve the raw pane UVs for the skyline shader.
        for (let i=0;i<p.count;i++) {
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
          const terrace=Math.exp(-.42*Math.max(0,z))*(.168-.076*nz);
          const north=Math.exp(-.57*Math.max(0,x-room.left))*(.154-.049*nx);
          let sky=.606+terrace+north+.069*ny-.162*Math.exp(-Math.abs(y)*4.7);
          if (ny>.71 && y<.036) for (const [[a,b,c],rx,rz] of contacts) {
            if (Math.abs(y-b)>.045) continue;
            const d=(x-a)**2/(rx*rx)+(z-c)**2/(rz*rz);
            sky*=1-.647/(1+d*d*1.27);
          }
          let light=0;
          for (const [[a,b,c],power] of fixtures) {
            const u=a-x,v=b-y,w=c-z;
            const dot=u*nx+v*ny+w*nz;
            if (dot<=0) continue;
            const d=u*u+v*v+w*w;
            if (d<13) light+=power*(1-d/13)*dot/Math.pow(.178+d,1.5);
          }
          uv.setXY(i,Math.min(1,sky),Math.min(.72,light/(1+light)));
        }
      }
      geo.rotateY(-bearing).translate(...origin);
      geo.computeBoundingSphere();
    }
    return result;
  }
  return {g,m,box,disc,turn,tube,ellipse,attach,plane,shadow,lamp,complete};
}
