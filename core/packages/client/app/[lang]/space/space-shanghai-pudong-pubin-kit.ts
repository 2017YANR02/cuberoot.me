import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, length, localFace, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';
import type { MaterialFactory } from './space-shanghai-geometry';
import { exteriorFinish } from './space-shanghai-finishes';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';
import { plantMaterial, tree } from './space-shanghai-planting';
import type { Vec3 } from './space-state';

export type Pubin = ReturnType<typeof pubinSite>;
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const both = [-1,1] as const;
export const pi = Math.PI;
export const apron = .21;
export const floor = .53;
export const storey = 4.04;
export const level = (i: number) => floor + storey*i;
export const mainRoof = 17.47;
export const upperRoof = 21.72;
export const door = 4;
export const frontZ = 23.64;
export const endX = 32.07;
// One rectangular opening from the public galleries to the skylight.
export const well:Plan=[[-2.78,-3.493],[10.78,-3.493],[10.78,7.911],[-2.78,7.911]];
export const straight: Face = (x,y,z=0) => [x,y,z];
export const east = localFace(0, frontZ, 0);
export const west = localFace(0, -frontZ, pi);
export const north = localFace(endX, 0, -pi/2);
export const south = localFace(-endX, 0, pi/2);
export const arc = (x: number, z: number, r: number, a: number, b: number, n: number): Plan =>
  seq(n+1).map(i => [x+r*Math.cos(a+(b-a)*i/n), z+r*Math.sin(a+(b-a)*i/n)]);
export function pill(x: number, z: number, width: number, depth: number, radius: number): Plan {
  const u=width/2-radius, v=depth/2-radius;
  return seq(4).flatMap(i => arc(x+(i===1||i===2?-u:u),z+(i<2?v:-v),radius,i*pi/2,(i+1)*pi/2,4));
}
export function outline(x:number, z:number, bevel:number):Plan {
  return [[-x+bevel,-z],[x-bevel,-z],[x,-z+bevel],[x,z-bevel],[x-bevel,z],[-x+bevel,z],[-x,z-bevel],[-x,-z+bevel]];
}

export function pubinSite(lots: Lot, material: MaterialFactory, font: Font) {
  const site=block('Shanghai Pubin Children\'s Hospital',[1813.7,829.2],lots,material);
  const { outline: parcel, g, finish }=site;
  const base=parcel(967274377);
  // Local +X runs towards the river. The porte cochere faces east, on
  // the long side of the U drive, not south towards Binjiang Avenue.
  const bearing=Math.atan2(base[0][1]-base[1][1],base[0][0]-base[1][0]);
  const c=Math.cos(bearing),s=Math.sin(bearing);
  if(base.length!==4 || base.some(([x,z],i) =>
    Math.abs(c*x+s*z-(i===1||i===2?-endX:endX))>.12 ||
    Math.abs(c*z-s*x-(i<2?-frontZ:frontZ))>.12)) {
    throw Error('Review the Pubin hospital survey and the retained service drive');
  }
  const batch=(m: THREE.Material) => new Members(g,m);
  const m={
    sand:batch(exteriorFinish(finish('Cream stone',0xe5cda6,.036,.74,.067),'cladding')),
    light:batch(finish('Pale arch keys',0xffefce,.035,.57,.115)),
    shadow:batch(finish('Deep reveals',0x3b3842,.165,.54,.042)),
    zinc:batch(finish('Nickel rails',0x989497,.61,.34,.086)),
    blue:batch(finish('Enamel uprights',0x247fc0,.21,.32,.28)),
    roof:batch(exteriorFinish(finish('Violet shingle',0x7954a5,.094,.75,.139),'tile')),
    flag:batch(finish('Ruby glass',0xc13d57,.31,.24,.256)),
    amber:batch(finish('Amber glass',0xed993c,.19,.28,.254)),
    mint:batch(finish('Turquoise glass',0x34b6be,.21,.27,.217)),
    lime:batch(finish('Apple green',0x94be5b,.055,.53,.218)),
    glass:batch(heritageFinish(finish('Smoke blue casements',0x50657e,.286,.234,.157),'window')),
    clear:batch(regentGlass(finish('Entry and guards',0xb9d6e2,.173,.123,.001))),
    path:batch(exteriorFinish(finish('Granite approach',0xaea392,.025,.71,.068),'court')),
    grey:batch(finish('Sill and roof',0x766c6b,.15,.67,.06)),
    leaves:batch(plantMaterial(finish('Privet leaves',0x768f4d,.016,.83,.02))),
    green:batch(finish('Box and fronds',0x427d5a,.011,.71,.096)),
    white:batch(regentFinish(finish('Ivory soffits',0xfaf6ef,.045,.58,.64),'solid')),
    marble:batch(regentFinish(finish('Cream terrazzo',0xe4d4be,.075,.342,.68),'calacatta')),
    wood:batch(regentFinish(finish('Tangerine maple',0xd97b42,.05,.44,.51),'walnut')),
    maple:batch(regentFinish(finish('Honey veneer',0xefa967,.026,.459,.52),'walnut')),
    plum:batch(regentFinish(finish('Heather upholstery',0xc47aad,.02,.73,.47),'cloth')),
    leaf:batch(regentFinish(finish('Pear upholstery',0x92ce82,.02,.69,.51),'cloth')),
    pool:batch(regentFinish(finish('Sky enamel',0x4db2e6,.04,.49,.55),'solid')),
    glow:batch(regentFinish(finish('Soft white luminaires',0xfff0d2,.06,.27,1.2),'shade')),
    gold:batch(finish('Warm cove',0xffcd85,.118,.34,1.78)),
  };

  // All small members are batched by finish. Quads use the convention
  // left bottom, right bottom, right top, left top for a +Z normal.
  function pane(mat: Members,f: Face,a:number,b:number,lo:number,hi:number,d:number) {
    mat.quad(f(a,lo,d),f(b,lo,d),f(b,hi,d),f(a,hi,d));
  }
  function box(mat: Members,x:number,y:number,z:number,w:number,h:number,d:number,f:Face=straight) {
    const u=x-w/2,v=x+w/2,t=y+h/2,b=y-h/2,q=z-d/2,r=z+d/2;
    const a0=f(u,b,q),a1=f(v,b,q),a2=f(v,b,r),a3=f(u,b,r);
    const c0=f(u,t,q),c1=f(v,t,q),c2=f(v,t,r),c3=f(u,t,r);
    mat.quad(a3,a2,c2,c3); mat.quad(a1,a0,c0,c1);
    mat.quad(a0,a3,c3,c0); mat.quad(a2,a1,c1,c2);
    mat.quad(c3,c2,c1,c0); mat.quad(a0,a1,a2,a3);
  }
  // Flush trim is cut as a face with a slender reveal, independent of
  // sealed interior volumes and hidden contact faces.
  function trim(mat:Members,x:number,y:number,z:number,w:number,h:number,d:number,f:Face=straight) {
    const a=x-w/2,b=x+w/2,lo=y-h/2,hi=y+h/2,back=z-d/2,out=z+d/2;
    pane(mat,f,a,b,lo,hi,out);
    if(h>w){
      mat.quad(f(a,lo,back),f(a,lo,out),f(a,hi,out),f(a,hi,back));
      mat.quad(f(b,lo,out),f(b,lo,back),f(b,hi,back),f(b,hi,out));
    }else{
      mat.quad(f(a,hi,out),f(b,hi,out),f(b,hi,back),f(a,hi,back));
      mat.quad(f(a,lo,back),f(b,lo,back),f(b,lo,out),f(a,lo,out));
    }
  }
  function plate(mat:Members,points:Plan,lo:number,hi:number,holes?:Plan[]) {
    g.extrude({points,holes},lo,hi-lo,mat.material);
  }
  function pie(mat:Members,x:number,z:number,inner:number,outer:number,a:number,b:number,lo:number,hi:number,n=18) {
    plate(mat,[...arc(x,z,outer,a,b,n),...arc(x,z,inner,b,a,n)],lo,hi);
  }
  function drum(mat:Members,x:number,z:number,lo:number,hi:number,r:number,top=r,n=20,open=false) {
    g.add(new THREE.CylinderGeometry(top,r,hi-lo,n,1,open),mat.material,[x,(hi+lo)/2,z]);
  }
  function ball(mat: Members, p:Vec3, size:Vec3, roll=0, n=8) {
    g.add(new THREE.SphereGeometry(1,n,Math.max(4,Math.floor(n*.6))).scale(...size).rotateZ(roll), mat.material,p);
  }
  function sign(mat:Members, f:Face, text:string, at:Vec3, w:number, h:number, depth=.021) {
    if(w/text.length>.23 || text==='1616'){
      wordmark(g,f,font,text,at,w,h,mat.material,{weight:0,spacing:.044,curveSegments:2,depth});
      return;
    }
    // Small painted captions on the board keep the shape of the shared
    // lettering without hidden backs or submillimetre extrusion walls.
    const geo=new THREE.ShapeGeometry(font.generateShapes(text,1),2);
    geo.computeBoundingBox();
    const bounds=geo.boundingBox!;
    const {position:p}=geo.attributes,ix=geo.index!.array;
    const u=(j:number)=>(p.getX(j)-bounds.min.x)/(bounds.max.x-bounds.min.x)-.5;
    const v=(j:number)=>(p.getY(j)-bounds.min.y)/(bounds.max.y-bounds.min.y)-.5;
    const vertex=(j:number)=>f(at[0]+u(j)*w,at[1]+v(j)*h,at[2]+.001);
    for(let j=0;j<ix.length;j+=3) {
      const a=ix[j],b=ix[j+1],c=ix[j+2];
      if(Math.abs((u(b)-u(a))*(v(c)-v(a))-(u(c)-u(a))*(v(b)-v(a)))>1e-7)
        mat.triangle(vertex(a),vertex(b),vertex(c));
    }
    geo.dispose();
  }
  function plant(x:number,z:number,h:number,r:number,y=apron) {
    tree(g,[x,y,z],h,r,m.grey.material,m.leaves.material);
  }
  const lights: Vec3[]=[];
  const contacts: [Point,number][]=[];
  function lamp(x:number,y:number,z:number,r=.125) {
    drum(m.zinc,x,z,y-.029,y+.009,r,r,9,true);
    drum(m.glow,x,z,y-.038,y-.024,r*.815,r*.815,8,true);
    for(const i of seq(8)){
      const p=(j:number): Vec3=>[x+r*.815*Math.sin(j*pi/4),y-.038,z+r*.815*Math.cos(j*pi/4)];
      m.glow.triangle([x,y-.038,z],p(i+1),p(i));
    }
    lights.push([x,y-.07,z]);
  }
  function contact(x:number,z:number,r:number) {
    contacts.push([[x,z],r]);
  }
  function build() {
    for(const batch of Object.values(m))batch.flush();
    const result=site.group();
    for(const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const {position:p,normal,uv}=mesh.geometry.attributes;
      const shader=mesh.material.userData.spaceShaderKey;
      // Interior finish UVs hold occlusion and light from fixed coves.
      // Keep independent glass, foliage and facade texture coordinates.
      if(typeof shader==='string' && shader.startsWith('bund-regent-') && mesh.material!==m.clear.material){
        for(let i=0;i<p.count;i++) {
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
          const ny=normal.getY(i);
          const foot=Math.abs(y-floor-storey*Math.round((y-floor)/storey));
          let occlusion=.962-.202*Math.max(0,-ny)-.179*(1-Math.abs(ny))*Math.max(0,1-foot/.32);
          let bounce=.046+.047*Math.max(0,-ny);
          if(ny>.8 && Math.abs(y-floor)<.03){
            let shadow=0;
            for(const [q,r] of contacts)shadow=Math.max(shadow,1/(1+12*Math.max(0,length(q,[x,z])-r)**2));
            occlusion*=1-.6*shadow;
          }
          for(const [u,t,v] of lights) {
            const dx=u-x,dy=t-y,dz=v-z;
            if(Math.abs(dx)>2.75 || Math.abs(dz)>2.75 || Math.abs(dy)>3.76) continue;
            const dot=normal.getX(i)*dx+ny*dy+normal.getZ(i)*dz;
            if(dot>0)bounce+=.17*dot/(.16+dx*dx+dy*dy+dz*dz);
          }
          uv.setXY(i,occlusion,Math.min(.49,bounce));
        }
      }
      mesh.geometry.rotateY(-bearing);
    }
    return result;
  }
  return {m,box,trim,plate,pie,drum,ball,pane,plant,sign,lamp,lights,contact,build,font};
}
