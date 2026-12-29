import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, corners, length, localFace, planPoint, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { regentGlass, reflectivePool } from './space-shanghai-glass';
import { curtain } from './space-shanghai-curtain';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { Vec3 } from './space-state';

export type Hotel = ReturnType<typeof hotelKit>;
type Mat = THREE.Material;
export const TAU = 2 * Math.PI;
export const both = [-1, 1] as const;
export const seq = (n: number) => Array.from({length:n}, (_,i) => i);
export const pavement = .212;
export const piano = 5.24;
export const guestBase = 22.06;
export const pitch = 3.47;
export const guest = guestBase + (18 - 6) * pitch;
export const guestBay = 4;
export const width = 4.8;
export const roomDepth = 9.64;
export const head = 106.72;
export const portico = -6.25;
export const elbow = 7.18;
export const wingDepth = 18.85;
export const northDepth = 22.34;
export const wingAngle = 40.5 * Math.PI / 180;
export const bearing = (a: Point,b: Point) => Math.atan2(b[1]-a[1],b[0]-a[0]);

// Compose the axes in geometry space. Only the survey translation is
// carried by the exported group, so the walking index uses the same metres.
export function frame(f: Face,x: number,z: number,a=0,base=0): Face {
  const [u,y,v] = f(x,base,z);
  const [s,,t] = f(x+1,0,z);
  const face = localFace(u,v,Math.atan2(t-v,s-u)+a);
  return (i,h,j) => face(i,h+y,j);
}
export function polygon(f: Face,p: Plan): Plan {
  return p.map(([x,z])=>planPoint(f,x,z));
}

function hotelShell(lots: Lot,material: MaterialFactory) {
  const site=block('InterContinental Shanghai Expo',[134.1,5828.65],lots,material);
  const {g,finish}=site;
  const p=site.outline(204303344);
  if(p.length!==12 || Math.abs(length(p[8],p[9])-45.124)>.08 ||
    Math.abs(length(p[11],p[0])-50.05)>.08 || Math.abs(p[11][0]+22.2)>.06) {
    throw Error('Review Expo Village tower and arrival court against the new survey');
  }

  // ECADI, Architectural Design Data vol. 5, hotel study 53, p.119.
  // The drawing uses a different north arrow from the riverfront grid.
  // Xueye drop-off and the ten-bay north face have independent baselines.
  const N=localFace(...p[9],bearing(p[9],p[8]));
  const W=frame(N,0,elbow,Math.PI-wingAngle);
  const n=length(p[8],p[9]);
  const hit=(northDepth-elbow-wingDepth*Math.cos(wingAngle))/Math.sin(wingAngle);
  const west=7*width;
  const tower:Plan=[p[9],p[8],planPoint(N,n,northDepth),planPoint(W,hit,-wingDepth),
    planPoint(W,west,-wingDepth),planPoint(W,west),planPoint(W,0)];
  const surfaces={
    skin:()=>curtain(finish('river guest glass',0x445968,.31,.214,.019),'room'),
    night:()=>finish('blackened steel',0x242225,.35,.312,.119),
    stone:()=>heritageFinish(finish('ivory limestone',0xd9cfc1,.082,.63,.069),'ashlar'),
  };
  const batches=new Map<Mat,Members>();
  const batch=(mat:Mat)=>{
    let builder=batches.get(mat);
    if(!builder) batches.set(mat,builder=new Members(g,mat));
    return builder;
  };
  // Unit UV coordinates describe one glazing bay. Integer offsets keep
  // the room numbers stable on each side of a real window or open door.
  function pane(f:Face,a:number,b:number,bottom:number,top:number,z:number,mat:Mat,u=0,v=0,w=1,h=1) {
    batch(mat).quad(f(a,top,z),f(a,bottom,z),f(b,bottom,z),f(b,top,z),u,v+h,u+w,v);
  }
  function deck(f:Face,x0:number,x1:number,z0:number,z1:number,y:number,mat:Mat) {
    batch(mat).quad(f(x0,y,z0),f(x0,y,z1),f(x1,y,z1),f(x1,y,z0));
  }
  function assemble(){
    batches.forEach(builder=>builder.flush());
    return site.group();
  }
  return {site,p,N,W,n,hit,west,tower,surfaces,batch,pane,deck,assemble};
}

// The progressive tower layer uses the survey without creating the
// lobby, room, furniture or fountain materials a second time.
export function hotelTowerKit(lots: Lot,material: MaterialFactory) {
  const {tower,surfaces,batch,pane,deck,assemble}=hotelShell(lots,material);
  const m={skin:surfaces.skin(),night:surfaces.night(),stone:surfaces.stone()};
  return {tower,m,batch,pane,deck,complete:assemble};
}

export function hotelKit(lots: Lot,material: MaterialFactory,font: Font) {
  const {site,p,N,W,n,hit,west,tower,surfaces,batch,pane,deck,assemble}=hotelShell(lots,material);
  const {g,finish}=site;
  const L=localFace(0,0,bearing(p[11],p[0]));
  const R=frame(W,(guestBay+.5)*width,0,0,guest);
  const A=frame(L,0,0,0,pavement);
  // The mapped notch omits the banquet wing. Its far edge follows the
  // eastern lift/stair core in the ground and upper banquet plans.
  const podium:Plan=[p[9],p[8],...polygon(N,[[n,74.2],[8.08,74.2],[8.08,67.55]]),
    ...polygon(L,[[20.32,portico],[-22.24,portico],[-22.24,-43.8]]),tower[6]];

  const m={
    skin:surfaces.skin(),
    bay:curtain(finish('garden and meeting glass',0x364857,.333,.223,.023),'guestbay'),
    clear:regentGlass(finish('clear viewing panes',0xa9c1c7,.217,.15,.008)),
    storm:finish('enamel spandrels',0x33424e,.41,.31,.067),
    zinc:finish('extruded mullions',0x747f87,.58,.321,.124),
    night:surfaces.night(),
    stone:surfaces.stone(),
    granite:heritageFinish(finish('court paving',0xb7ada1,.062,.649,.108),'paving'),
    leaf:finish('clipped evergreen',0x446536,.027,.814,.14),
    brass:heritageFinish(finish('champagne trim',0xc29b62,.497,.325,.223),'bronze'),
    chrome:finish('polished nickel',0xc3c9ca,.722,.177,.207),
    glow:finish('opal petals',0xffe9c4,.06,.441,1.611),
    gold:finish('concealed amber light',0xffbd64,.102,.345,1.534),
    chalk:regentFinish(finish('plaster reveals',0xede2d4,.028,.748,.494),'solid'),
    marble:regentFinish(finish('polished cream marble',0xe8d6bf,.056,.313,.515),'calacatta'),
    taupe:regentFinish(finish('taupe marble columns',0x97867a,.083,.336,.482),'calacatta'),
    wood:regentFinish(finish('smoked walnut',0x5a3424,.046,.395,.395),'walnut'),
    pear:regentFinish(finish('pearwood veneer',0xb56b3e,.051,.438,.464),'oak'),
    linen:regentFinish(finish('woven upholstery',0xbda58c,.03,.745,.518),'cloth'),
    wool:regentFinish(finish('woven field',0xd7bf9a,.03,.863,.505),'rug'),
    white:regentFinish(finish('linen and china',0xfffcf4,.02,.683,.598),'bed'),
    red:regentFinish(finish('vermilion silk',0xab2634,.036,.565,.533),'velvet'),
    blue:regentFinish(finish('Huangpu runner',0x345898,.041,.772,.511),'cloth'),
    rust:regentFinish(finish('burnt orange upholstery',0xa04b28,.063,.611,.506),'cloth'),
    mirror:regentFinish(finish('smoked mirrors',0x8f9fa2,.592,.152,.394),'mirror'),
    pool:reflectivePool(finish('fountain basin',0x455f61,.238,.19,.296)),
  };

  m.chrome.side=THREE.DoubleSide;
  m.leaf.side=THREE.DoubleSide;
  const lamps: Array<[Vec3,number]>=[];
  const bounce=(at:Vec3,power=.12)=>lamps.push([at,power]);
  function bar(a:Vec3,b:Vec3,d:number,mat:Mat,count=4) {
    batch(mat).strut(a,b,d,count);
  }

  function box(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat,open?:'x'|'y'|'z') {
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h/2,s=y-h/2;
    if(open!=='z'){
      pane(f,a,b,s,t,e,mat);
      pane(f,b,a,s,t,c,mat);
    }
    if(open!=='y'){
      deck(f,a,b,c,e,t,mat);
      deck(f,a,b,e,c,s,mat);
    }
    if(open!=='x'){
      batch(mat).quad(f(a,s,c),f(a,s,e),f(a,t,e),f(a,t,c));
      batch(mat).quad(f(b,s,e),f(b,s,c),f(b,t,c),f(b,t,e));
    }
  }
  function slab(points:Plan,y:number,h:number,mat:Mat) {
    g.extrude({points:corners(points)},y,h,mat);
  }

  function oval(f:Face,x:number,y:number,z:number,rx:number,ry:number,rz:number,mat:Mat,steps=10,rings=6,tilt=0) {
    const a=bearing(planPoint(f,0),planPoint(f,1));
    const geo=new THREE.SphereGeometry(1,steps,rings).scale(rx,ry,rz);
    if(tilt) geo.rotateZ(tilt);
    g.add(geo.rotateY(-a),mat,f(x,y,z));
  }
  // Closed discs and annuli share a single profile. At the poles, fan
  // triangles avoid the coincident vertices of a zero-radius quad ring.
  function turn(f:Face,x:number,z:number,profile:Point[],mat:Mat,steps=14,aspect=1,start=0,sweep=TAU) {
    const q=batch(mat);
    const ring=profile.map(([r,y])=>seq(steps+1).map(i=>{
      const a=start+sweep*i/steps;
      return f(x+r*Math.cos(a),y,z+aspect*r*Math.sin(a));
    }));
    for(let j=1;j<ring.length;j++) for(let i=0;i<steps;i++) {
      const a=ring[j-1][i],b=ring[j][i],c=ring[j][i+1],d=ring[j-1][i+1];
      if(profile[j][0]) q.triangle(a,b,c);
      if(profile[j-1][0]) q.triangle(a,c,d);
    }
  }
  function drum(f:Face,x:number,y:number,z:number,r:number,h:number,mat:Mat,steps=12,aspect=1) {
    const b=y-h/2,t=y+h/2;
    turn(f,x,z,[[0,b],[r,b],[r,t],[0,t]],mat,steps,aspect);
  }

  function soft(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,r:number,mat:Mat,quality=3) {
    const radius=Math.min(r,w*.48,d*.48), edge=Math.min(radius*.69,h*.30);
    const loop=(shrink:number,dy:number)=>{
      const path:Vec3[]=[];
      for(let corner=0;corner<4;corner++) for(let step=0;step<=quality;step++){
        const a=Math.PI/2*(corner+step/quality);
        const dx=(corner===0||corner===3?1:-1)*(w/2-radius);
        const dz=(corner<2?1:-1)*(d/2-radius);
        path.push(f(x+dx+(radius-shrink)*Math.cos(a),y+dy,z+dz+(radius-shrink)*Math.sin(a)));
      }
      return path;
    };
    const bands=[loop(edge,-h/2),loop(0,-h/2+edge),loop(0,h/2-edge),loop(edge,h/2)];
    const b=batch(mat);
    for(let i=0;i<bands[0].length;i++){
      const j=(i+1)%bands[0].length;
      for(let k=1;k<bands.length;k++) b.quad(bands[k-1][i],bands[k][i],bands[k][j],bands[k-1][j]);
      b.triangle(f(x,y-h/2,z),bands[0][i],bands[0][j]);
      b.triangle(f(x,y+h/2,z),bands[3][j],bands[3][i]);
    }
  }
  function label(f:Face,text:string,at:Vec3,w:number,h:number,mat:Mat,depth=.035) {
    wordmark(g,f,font,text,at,w,h,mat,{weight:0,depth,curveSegments:3,spacing:.039});
  }

  function complete() {
    const result=assemble();
    // The existing room shader reads diffuse visibility and local light
    // from UV. Shade just the two public spaces, without a city lightmap.
    for(const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const key=mesh.material.userData.spaceShaderKey ?? '';
      if(!key.startsWith('bund-regent-') || mesh.material.transparent) continue;
      const {position:p,normal,uv}=mesh.geometry.attributes;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
        const floor=y>guest-1 ? guest : y>=piano+pavement ? piano+pavement : pavement;
        const contact=Math.min(1,Math.abs(y-floor)*2.8);
        let amount=0;
        for(const [[u,v,w],power] of lamps){
          const dy=v-y;
          if(Math.abs(dy)>2.6) continue;
          const dx=u-x,dz=w-z,d2=dx*dx+dy*dy+dz*dz;
          if(d2>6.76)continue;
          const face=Math.max(0,dx*nx+dy*ny+dz*nz);
          amount+=power*face*(1-d2/6.76)/Math.pow(.08+d2,1.5);
        }
        uv.setXY(i,.93-.36*(1-contact)*(1-Math.abs(ny)),Math.min(.72,amount/(1+amount)));
      }
    }
    return result;
  }

  return {g,m,L,N,W,R,A,n,hit,west,podium,tower,batch,bounce,bar,pane,deck,box,slab,oval,turn,drum,soft,label,complete};
}
