import * as THREE from 'three';
import { block, type Lot, type Plan, type Point } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import type { Vec3 } from './space-state';

// Wutopia's plans have the meeting room at the foot of the sheet, facing
// the river. Work in those axes (u north, v east), then bake the quarter
// turn into local mesh data. The scene group is a translation only.
export const survey: Point = [-3808, 7627.45]; // OSM way/1376876640
export const G = .21, P = G + 6.10, L = G + 12.20, R = G + 18.00;
export const pi = Math.PI, tau = 2*pi, deg = pi/180;
export const mix = (a:number,b:number,f:number) => a+(b-a)*f;
export const sat = (x:number) => Math.min(1,Math.max(0,x));
export const field = (n:number) => Array.from({length:n},(_,i)=>i);
export const axis = (a:number,r:number):Point => [Math.cos(a)*r, Math.sin(a)*r];
export const polar = (a:number,r:number,y:number):Vec3 => [Math.cos(a)*r,y,Math.sin(a)*r];
export const ring = (n:number, shape:(a:number)=>number):Plan => field(n).map(i=>axis(i*tau/n,shape(i*tau/n)));
export const ellipse = (u:number,v:number,a:number,b:number,n=32):Plan =>
  field(n).map(i=>[u+Math.cos(i*tau/n)*a,v+Math.sin(i*tau/n)*b]);
export const rect = (u:number,v:number,a:number,b:number):Plan =>
  [[u-a,v-b],[u+a,v-b],[u+a,v+b],[u-a,v+b]];
export const roofLine = (a:number) => 19.55 - 1.20*Math.sin(2*a)**2;
export const skirt = (a:number) => 24.34 - 1.33*Math.sin(2*a)**2;
export const edge = (flight:number,a:number) => roofLine(a) + [10.15,6.77,3.55,0][flight];

export function orbitKit(lots:Lot,material:MaterialFactory,inside=false) {
  const {g,finish,group} = block(inside?'West Bund Orbit interior':'West Bund Orbit',survey,lots,material);
  const m = {
    grc:heritageFinish(finish('fluted ivory GRC',0xe9ddc9,.08,.54,.153),'granite'),
    lip:finish('rolled porcelain edge',0xfff2df,.125,.372,.255),
    groove:finish('taupe rebates',0xb9a692,.19,.56,.079),
    bronze:heritageFinish(finish('dark bronzed steel',0x504238,.51,.39,.049),'bronze'),
    brass:heritageFinish(finish('champagne metal',0xb69068,.55,.276,.124),'trim'),
    silver:finish('anodised nickel',0xb7b8b4,.68,.26,.061),
    steel:finish('oxided columns',0x242328,.51,.355,.029),
    dark:finish('theatre black',0x191b20,.23,.731,.019),
    slate:heritageFinish(finish('honed basalt',0x54575c,.097,.593,.071),'granite'),
    paver:exteriorFinish(finish('grey granite flags',0x8b8b8a,.072,.544,.071),'terrace'),
    glass:regentGlass(finish('low iron curtain',0x91a9b2,.263,.186,.019)),
    warm:regentFinish(finish('warm white slot',0xffdfb5,.12,.31,1.36),'wick'),
    light:regentFinish(finish('opal lens',0xfff6e7,.053,.26,1.74),'wick'),
    pearl:heritageFinish(finish('pearl stone',0xeee9de,.046,.494,.21),'granite'),
    plaster:finish('gallery plaster',0xf1eee9,.012,.667,.233),
    terrazzo:exteriorFinish(finish('ground terrazzo',0xd6d3cb,.184,.34,.152),'marble'),
    mist:heritageFinish(finish('shell terrazzo',0xb8b7b3,.106,.433,.165),'granite'),
    travertine:regentFinish(finish('veined ivory limestone',0xc1a684,.097,.445,.107),'calacatta'),
    walnut:heritageFinish(finish('ribbon walnut',0x8c5134,.126,.356,.114),'wood'),
    fabric:regentFinish(finish('carmine wool',0xa34c27,.012,.92,.113),'rug'),
    hide:regentFinish(finish('sand leather',0xe4d7bf,.037,.691,.163),'linen'),
    scrim:regentFinish(finish('backlit scrim',0xf7efd7,.031,.692,.643),'linen'),
    jade:heritageFinish(finish('polished green stone',0x54756e,.13,.233,.081),'granite'),
    moss:finish('evergreen',0x455f34,.02,.901,.014),
    grass:finish('green pupil',0x81a74e,.014,.912,.027),
    blue:finish('opal blue sky discs',0x91c4e2,.251,.235,.47),
  };
  m.grass.userData.spaceShaderKey='xuhui-turf-v1';
  const batches=new Map<THREE.Material,Members>();
  function batch(mat:THREE.Material) {
    let b=batches.get(mat);
    if(!b){ b=new Members(g,mat); batches.set(mat,b); }
    return b;
  }
  function plate(points:Plan,y:number,mat:THREE.Material,down=false,holes:Plan[]=[]){
    const geo=new THREE.ShapeGeometry(shanghaiShape({points,holes})).rotateX(-pi/2);
    if(down){geo.index!.array.reverse();geo.computeVertexNormals();}
    g.add(geo,mat,[0,y,0]);
  }
  function drum(u:number,v:number,bottom:number,top:number,r:number,mat:THREE.Material,n=16,upper=r) {
    g.add(new THREE.CylinderGeometry(upper,r,top-bottom,n),mat,[u,(bottom+top)/2,v]);
  }
  function box(u:number,y:number,v:number,w:number,h:number,d:number,mat:THREE.Material,yaw=0){
    g.add(new THREE.BoxGeometry(w,h,d).rotateY(-yaw),mat,[u,y,v]);
  }
  // For increasing azimuth, the second curve is above the first on an
  // outward wall, or inboard of it on a walkable deck. Preserve the
  // winding at both reflected stairways. U is developed length in metres.
  function strip(mat:THREE.Material,n:number,at:(f:number)=>[Vec3,Vec3],flip=false) {
    const b=batch(mat);
    let [p,q]=at(0), u=0;
    for(let i=1;i<=n;i++) {
      const [r,s]=at(i/n);
      const next=u+Math.hypot(r[0]-p[0],r[1]-p[1],r[2]-p[2]);
      const w=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]);
      if(flip)b.quad(q,p,r,s,u,0,next,w);
      else b.quad(p,q,s,r,u,0,next,w);
      p=r; q=s; u=next;
    }
  }
  function band(mat:THREE.Material,y:number,inner:number,outer:number,n=64,u=0,v=0,down=false) {
    strip(mat,n,t=>{
      const a=t*tau;
      return [[u+outer*Math.cos(a),y,v+outer*Math.sin(a)],[u+inner*Math.cos(a),y,v+inner*Math.sin(a)]];
    },down);
  }
  function complete(){
    for(const b of batches.values()) b.flush();
    const result=group();
    for(const mesh of result.children as THREE.Mesh[]) {
      mesh.geometry.rotateY(pi/2);
      mesh.geometry.computeBoundingBox();
    }
    return result;
  }
  return {g,m,batch,strip,plate,band,box,drum,complete};
}
export type OrbitKit = ReturnType<typeof orbitKit>;
