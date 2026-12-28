import * as THREE from 'three';
import type {Font} from 'three/addons/loaders/FontLoader.js';
import {block, type Lot, type Plan} from './space-shanghai-block';
import {exteriorFinish} from './space-shanghai-finishes';
import type {MaterialFactory} from './space-shanghai-geometry';
import {architecturalGlass, regentGlass} from './space-shanghai-glass';
import {galleryLight} from './space-shanghai-jinmao-light';
import {Members} from './space-shanghai-tower-members';
import type {Vec3} from './space-state';

export const street=.27, gallery=4.50, roof=11.35, floatY=1.014;
export const half=10.85, length=23.85;
export const sides=[-1,1] as const;
export const rect=(x0:number,x1:number,z0:number,z1:number):Plan=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
export const lifted=([x,y,z]:Vec3,h:number):Vec3=>[x,y+h,z];
export const between3=(p:Vec3,q:Vec3,t:number):Vec3=>[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),p[2]+t*(q[2]-p[2])];

/** Z is distance inland from the bridge seam. Pull the four facade corners
 * onto way 967274361. Fade the skew out on the apron so the separate
 * surveyed river edge and ferry stop keep their own orientation. */
export function terminal(lots:Lot,material:MaterialFactory,font:Font) {
  const site=block('Qichang Ferry',[1515.05,756.8],lots,material);
  const {g,finish}=site;
  const ring=site.outline(967274361);
  const [nw,sw,se,ne]=ring;
  if(ring.length!==4 || nw[0]>=ne[0] || nw[1]>=sw[1] || sw[0]>=se[0])
    throw Error('Check the Qichang Ferry outline and bridge junction');
  function fit(geometry:THREE.BufferGeometry) {
    const p=geometry.attributes.position,n=geometry.attributes.normal;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),u=.5+x/(2*half);
      const nx=nw[0]+u*(ne[0]-nw[0]),nz=nw[1]+u*(ne[1]-nw[1]);
      const sx=sw[0]+u*(se[0]-sw[0]),sz=sw[1]+u*(se[1]-sw[1]);
      const v=z/length,f=Math.max(0,1+z/8);
      const ax=(ne[0]-nw[0])/(2*half),az=(ne[1]-nw[1])/(2*half);
      const a=z<0?1+f*(ax-1):ax+v*((se[0]-sw[0])/(2*half)-ax);
      const b=z<0?(f?(nx-x)/8:0):(sx-nx)/length;
      const c=z<0?f*az:az+v*((se[1]-sw[1])/(2*half)-az);
      const d=z<0?1+(f?nz/8:0):(sz-nz)/length;
      p.setXYZ(i,z<0?x+f*(nx-x):nx+v*(sx-nx),p.getY(i),z<0?z+f*nz:nz+v*(sz-nz));
      // Inverse transpose of the local Jacobian, preserving the turned profiles.
      const dx=d*n.getX(i)-c*n.getZ(i),dy=(a*d-b*c)*n.getY(i),dz=a*n.getZ(i)-b*n.getX(i);
      const mag=Math.hypot(dx,dy,dz);
      n.setXYZ(i,dx/mag,dy/mag,dz/mag);
    }
    geometry.computeBoundingSphere();
  }
  const m={
    render:finish('ivory render',0xe0dfd7,.029,.752,.129),
    enamel:finish('white enamel',0xf0f0e9,.123,.368,.267),
    stone:exteriorFinish(finish('granite apron',0xbab3a2,.025,.81,.096),'court'),
    floor:exteriorFinish(finish('terrazzo floor',0xaeaba4,.05,.56,.217),'terrace'),
    wall:finish('sandstone dado',0xb4a184,.071,.625,.181),
    roof:exteriorFinish(finish('bituminous deck',0x4d5256,.04,.811,.068),'tarmac'),
    iron:finish('graphite trusses',0x44525d,.41,.414,.178),
    dark:finish('mullions',0x1e2f39,.321,.42,.107),
    glass:regentGlass(finish('clear glazing',0x99bec8,.082,.151,.001)),
    silver:finish('mirror backing',0xcddee4,.672,.092,.171),
    sheen:architecturalGlass(finish('mirror polish',0xbcd7ec,.421,.073,.001)),
    zinc:finish('galvanised sheet',0x8a9aaa,.434,.4,.167),
    steel:finish('brushed stainless steel',0xc1ccd1,.533,.26,.187),
    rubber:finish('tyre rubber',0x1b1e21,.022,.806,.063),
    oak:finish('timber seat slats',0xc89963,.049,.41,.233),
    orange:finish('orange laminate',0xcb6037,.059,.477,.254),
    teal:finish('green ferry seats',0x227268,.111,.431,.238),
    blue:finish('route blue',0x135496,.167,.392,.374),
    navy:finish('canvas and livery',0x204370,.089,.636,.202),
    ochre:finish('yellow markings',0xeeb33e,.108,.478,.328),
    red:finish('vermilion paint',0xb72c31,.14,.427,.243),
    warm:galleryLight(finish('mirror tracks',0xffebcb,.036,.31,1.21)),
    cool:galleryLight(finish('waiting room lights',0xe1f3ff,.047,.361,1.374)),
    led:galleryLight(finish('message displays',0xff5725,.031,.437,1.283)),
    green:galleryLight(finish('reader indicators',0x48ec9e,.04,.366,.836)),
  };
  type Mat=THREE.Material;
  const batches=new Map<Mat,Members>();
  function batch(mat:Mat) {
    let pieces=batches.get(mat);
    if(!pieces){pieces=new Members(g,mat);batches.set(mat,pieces);}
    return pieces;
  }
  function box(mat:Mat,x:number,y:number,z:number,w:number,h:number,d:number) {
    const b=batch(mat),a=x-w/2,c=x+w/2,lo=y-h/2,hi=y+h/2,r=z-d/2,s=z+d/2;
    b.quad([a,lo,s],[c,lo,s],[c,hi,s],[a,hi,s],0,0,h,w);
    b.quad([c,lo,r],[a,lo,r],[a,hi,r],[c,hi,r],0,0,h,w);
    b.quad([c,lo,s],[c,lo,r],[c,hi,r],[c,hi,s],0,0,h,d);
    b.quad([a,lo,r],[a,lo,s],[a,hi,s],[a,hi,r],0,0,h,d);
    b.quad([a,hi,r],[a,hi,s],[c,hi,s],[c,hi,r],0,0,w,d);
    b.quad([a,lo,s],[a,lo,r],[c,lo,r],[c,lo,s],0,0,w,d);
  }
  function solid(mat:Mat,x0:number,x1:number,y0:number,y1:number,z0:number,z1:number) {
    box(mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0);
  }
  function bar(mat:Mat,a:Vec3,b:Vec3,w:number,d=w,n=4){batch(mat).strut(a,b,w,n,d);}
  function drum(mat:Mat,x:number,y:number,z:number,r:number,h:number,top=r,segments=10) {
    g.add(new THREE.CylinderGeometry(top,r,h,segments),mat,[x,y,z]);
  }
  // Members.strut leaves the cross section open. Close the visible
  // front of a short lens or mirror in its own optical finish.
  function lens(mat:Mat,[x,y,z]:Vec3,w:number,h:number,count:number,side=1) {
    const rim=(i:number):Vec3=>[x+w*.5*Math.cos(i*2*Math.PI/count),y+h*.5*side*Math.sin(i*2*Math.PI/count),z];
    const face=batch(mat);
    for(let i=0;i<count;i++)face.triangle([x,y,z],rim(i),rim(i+1));
  }
  function slab(mat:Mat,points:Plan,top:number,h:number){g.extrude({points},top-h,h,mat);}
  const posts=new Set<string>();
  function fence(path:Vec3[],mat=m.steel,high=1.05,gap=1.85,rails=3) {
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j];
      const count=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/gap));
      bar(mat,lifted(a,high),lifted(b,high),.052,.061);
      for(let r=0;r<rails;r++){
        const h=.204+r*(high-.433)/Math.max(1,rails-1);
        bar(mat,lifted(a,h),lifted(b,h),.029);
      }
      for(let i=0;i<=count;i++){
        const p=between3(a,b,i/count),key=p.map(t=>Math.round(t*1000)).join('/');
        if(posts.has(key))continue;
        posts.add(key);
        bar(mat,p,lifted(p,high),.056);
        box(m.iron,p[0],p[1]+.033,p[2],.098,.066,.098);
      }
    }
  }
  function group() {
    for(const stock of batches.values())stock.flush();
    const result=site.group();
    for(const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[])fit(mesh.geometry);
    return result;
  }
  return {g,m,font,batch,box,bar,slab,solid,drum,lens,fence,group};
}
export type Terminal=ReturnType<typeof terminal>;
