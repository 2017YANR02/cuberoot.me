import * as THREE from 'three';
import { block, length, localFace, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';

export const {PI,sin,cos}=Math;
export const signs=[-1,1] as const;
export type Mat=THREE.Material;
export type Kit=ReturnType<typeof galleryKit>;
export const floor=9.145, top=4.287, pitch=5.08;
export const front=1.968, back=8.986, corridor=9.158, limit=11.863;
export const main=7.484, flank=7.611, end=12.591;
export const middle=(front+back)/2;
export const flat=localFace(0,0,0);
export const ground:Face=(x,y,h=0)=>[x,h,-y];
export const lid:Face=(x,y,h=0)=>[x,top-h,y];
export const east=(x:number,d:number)=>localFace(x,d,0);
export const west=(x:number,d:number)=>localFace(x,d,PI);
export const side=(x:number,d:number,s=Math.sign(x))=>localFace(x,d,s*PI/2);

export function galleryKit(lots:Lot,material:MaterialFactory) {
  const site=block('Bund 27 Boardroom',[-1287.7,1232.95],lots,material);
  const plan=site.outline(177930855);
  if(plan.length!==14 || Math.abs(length(plan[10],plan[11])-47.233145)>.002)
    throw new Error('Recheck Bund 27 colonnade spacing');
  const heading=Math.atan2(plan[10][1]-plan[11][1],plan[10][0]-plan[11][0]);
  const {finish,g}=site;
  const tone=(name:string,c:number,role:Parameters<typeof regentFinish>[1],r=.48,m=.042,p=.332)=>
    regentFinish(finish(name,c,m,r,p),role);
  const m={
    timber:tone('Teak',0x844528,'walnut',.387),
    grain:tone('Figured panels',0x9c5d37,'walnut',.346),
    shadow:tone('Dark fillets',0x42241b,'walnut',.372,.067,.254),
    polish:tone('Polished oak',0xad713e,'walnut',.312,.072,.365),
    oak:tone('Parquet',0x985732,'walnut',.306,.053,.334),
    walnut:tone('Ebony chair legs',0x492421,'walnut',.261),
    gold:tone('Gilt bronze',0xd8a55a,'metal',.276,.543,.461),
    base:tone('Oxidised brass',0x815e36,'metal',.355,.428,.297),
    silver:tone('Table silver',0xd8ccba,'metal',.204,.64,.502),
    soot:tone('Cold grate',0x211c1b,'soot',.693,.137,.182),
    noir:tone('Fireplace borders',0x292625,'calacatta',.25,.125,.274),
    marble:tone('White marble',0xefe0c9,'calacatta',.24,.129,.411),
    plaster:tone('Lime and chalk',0xf4ecdc,'solid',.8,.023,.412),
    coving:tone('Cast ornament',0xdccab1,'solid',.586,.027,.363),
    floor:tone('Ivory mosaic',0xeae0ca,'tile',.348,.041,.349),
    chair:tone('Pewter velvet',0x75696a,'velvet',.784,.014,.278),
    hide:tone('Claret leather',0x642c2b,'cloth',.398),
    cloth:tone('Damask linen',0xfff6e6,'linen',.72,.012,.451),
    china:tone('Table porcelain',0xfff7ec,'solid',.219,.124,.568),
    rose:tone('Old roses',0xa61c26,'solid',.691,.011,.372),
    leaf:tone('Bottle green',0x334533,'solid',.436,.041,.261),
    bulb:tone('Candle bulbs',0xffe1aa,'shade',.27,.051,1.264),
    prism:tone('Faceted pendants',0xffe9c1,'crystal',.132,.241,.789),
    frost:tone('Etched screens',0xcacabc,'frost',.462,.078,.472),
    clear:regentGlass(finish('River glass',0xcbdcdf,.107,.181,.055)),
  };
  // Build triangles by finish. This keeps the numerous small prism drops,
  // mosaic pieces and chair parts in a single batch for each material.
  const sheets=new Map<Mat,number[]>();
  function tri(mat:Mat,a:Vec3,b:Vec3,c:Vec3) {
    let buf=sheets.get(mat);if(!buf){buf=[];sheets.set(mat,buf);}
    buf.push(...a,...b,...c);
  }
  function quad(mat:Mat,a:Vec3,b:Vec3,c:Vec3,d:Vec3) {
    tri(mat,a,b,c);tri(mat,a,c,d);
  }
  function rect(f:Face,x:number,y:number,z:number,w:number,h:number,mat:Mat,pitch=Infinity){
    const nx=Math.ceil(w/pitch)||1,ny=Math.ceil(h/pitch)||1;
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
      const l=x+(i/nx-.5)*w,b=y+(j/ny-.5)*h,r=l+w/nx,t=b+h/ny;
      quad(mat,f(l,b,z),f(r,b,z),f(r,t,z),f(l,t,z));
    }
  }
  // Origin on the backing surface, thickness grows towards the observer.
  function trim(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat,both=false) {
    const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,u=z+d;
    quad(mat,f(l,b,u),f(r,b,u),f(r,t,u),f(l,t,u));
    quad(mat,f(l,b,z),f(l,b,u),f(l,t,u),f(l,t,z));
    quad(mat,f(r,b,u),f(r,b,z),f(r,t,z),f(r,t,u));
    quad(mat,f(l,t,u),f(r,t,u),f(r,t,z),f(l,t,z));
    quad(mat,f(l,b,z),f(r,b,z),f(r,b,u),f(l,b,u));
    if(both)quad(mat,f(r,b,z),f(l,b,z),f(l,t,z),f(r,t,z));
  }
  function frame(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,t:number,mat:Mat) {
    // A section of ogee moulding has two pitched surfaces meeting at the
    // bead. Miter them into one another rather than burying square ends.
    const p=(i:number,inset:number,depth:number)=>
      f(x+(i===0||i===3?-1:1)*(w/2-inset),y+(i<2?-1:1)*(h/2-inset),z+depth);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad(mat,p(i,0,0),p(j,0,0),p(j,t*.41,d),p(i,t*.41,d));
      quad(mat,p(i,t*.41,d),p(j,t*.41,d),p(j,t,0),p(i,t,0));
    }
  }
  function lathe(f:Face,x:number,z:number,path:Plan,mat:Mat,n=10,phase=0) {
    const point=(a:number,[r,h]:[number,number])=>f(x+cos(a)*r,h,z+sin(a)*r);
    for(let i=0;i<n;i++) {
      const a=phase+i*2*PI/n,b=a+2*PI/n;
      for(let j=1;j<path.length;j++){
        const lo=path[j-1],hi=path[j];
        const p=point(a,lo),q=point(a,hi),r=point(b,hi),s=point(b,lo);
        if(hi[0])tri(mat,p,q,r);
        if(lo[0])tri(mat,p,r,s);
      }
    }
  }
  // Sweep a small polygon along a spatial path. Local frames follow the
  // tangent to avoid opening a crack in a bent handle or chandelier arm.
  function rail(nodes:Vec3[],radius:number,mat:Mat,n=4) {
    const points=nodes.map(v=>new THREE.Vector3(...v));
    let up=new THREE.Vector3(0,1,0),previous:Vec3[]=[];
    for(let i=0;i<points.length;i++) {
      const d=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize();
      if(Math.abs(d.dot(up))>.986)up.set(Math.abs(d.x)<.92?1:0,0,Math.abs(d.x)<.92?0:1);
      const u=new THREE.Vector3().crossVectors(d,up).normalize(),v=new THREE.Vector3().crossVectors(d,u);
      // Reproject the previous reference vector onto the new section.
      up=v.clone().negate();
      const ring:Vec3[]=[];
      for(let j=0;j<n;j++) {
        const a=(j+.5)*2*PI/n;
        ring.push(points[i].clone().addScaledVector(u,radius*cos(a)).addScaledVector(v,radius*sin(a)).toArray());
      }
      if(i)for(let j=0;j<n;j++){
        const k=(j+1)%n;
        quad(mat,previous[j],previous[k],ring[k],ring[j]);
      }
      previous=ring;
    }
  }
  const sources:Source[]=[];
  function group(){
    for(const [mat,data] of sheets){
      const geo=new THREE.BufferGeometry(),uv=new Float32Array(data.length*2/3);
      geo.setAttribute('position',new THREE.Float32BufferAttribute(data,3));
      for(let i=0;i<uv.length;i+=2)uv[i]=1;
      geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    sheets.clear();
    const out=site.group();
    // Bake in room coordinates, then raise the vertices above the 9.111 m
    // stone course. The unrotated parent keeps the original map transform.
    bakeInterior(out,sources);
    for(const child of out.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      child.geometry.rotateY(-heading).translate(0,floor,0);
      child.geometry.computeBoundingSphere();
    }
    return out;
  }
  return {m,tri,quad,rect,trim,frame,lathe,rail,sources,group};
}
