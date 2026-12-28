import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, length, localFace, onFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { street } from './space-bund-bank-china-kit';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// The frontage of no. 23 is the original datum. Across is positive north,
// depth increases inland, and Y here is relative to the banking hall floor.
export const threshold = 9 * .144;
export const climb = 20 * .151;
export const bankingFloor = threshold + climb;
export const eastEnd = 24.18;
export const westEnd = eastEnd + 50;
export const shaft = 5.58;
export const arcade = 5.93;
export const gallery = 3.99;
export const pair = [-1, 1] as const;
export const postAt = (i:number) => eastEnd + 4 + i * 6;
export const row = (n:number) => Array.from({length:n},(_,i)=>i);
export const at = (x:number, y:number, depth:number): Vec3 => [x,y,-depth];
export const across = (d:number, west = false) => localFace(0,-d,west ? Math.PI : 0);
export const side = (x:number) => localFace(x,0,Math.sign(x)*Math.PI/2);
export type Surface = THREE.Material;

export function workshop(lots:Lot, material:MaterialFactory, font:Font) {
  const frontage = lots.get('way/177995050')!.points;
  const anchor = between(frontage[2],frontage[3],.5);
  const heading = Math.atan2(frontage[2][1]-frontage[3][1],frontage[3][0]-frontage[2][0]);
  const c = Math.cos(heading), s = Math.sin(heading);
  const {g,finish,group,outline} = block('Bund 23 Banking Hall',anchor,lots,material);
  const wing = outline(177998983).map(([x,z]): Point => [x*c-z*s,x*s+z*c]);
  const a = wing[5], b = wing[6];
  const south = localFace(a[0],a[1],Math.atan2(b[1]-a[1],b[0]-a[0]));
  const pitch = length(a,b)/24;
  // Only the last eight window bays of the long Dianchi Road elevation are
  // opened in the host. Reference the actual skew line, including the jambs.
  const windows = row(8).map(i => {
    const u=(23.5-i)*pitch;
    const [, ,z]=south(u,0,-.421);
    return {u, depth:-z};
  });
  if (windows[0].depth - 1.24 < eastEnd || windows[7].depth + 1.24 > westEnd)
    throw Error('Bund 23 daylight openings fall outside the hall');

  type Role = Parameters<typeof regentFinish>[1];
  const surface=(name:string,rgb:number,role:Role,metal=.033,rough=.55,light=.48)=>
    regentFinish(finish(name,rgb,metal,rough,light),role);
  const m = {
    pearl:surface('polished pale stone',0xe9dabc,'calacatta',.06,.225,.56),
    chalk:surface('pale travertine walls',0xdec9a5,'calacatta',.051,.417,.54),
    ivory:surface('cream coves',0xf3ead5,'solid',.02,.72,.53),
    smoke:surface('recesses',0x9f8c75,'solid',.022,.72,.39),
    opal:surface('vaulted milk glass',0xfff6e1,'solid',.068,.356,.74),
    black:surface('black marble shafts',0x383832,'calacatta',.129,.21,.518),
    nero:surface('marble skirting',0x201f1d,'calacatta',.133,.238,.527),
    ridge:surface('shaft fillets',0x54524a,'calacatta',.128,.236,.518),
    iron:surface('bronze grilles',0x392e26,'metal',.342,.32,.431),
    copper:surface('aged bronze',0x996644,'metal',.503,.318,.546),
    gold:surface('brass inlays',0xd3a25c,'metal',.622,.251,.641),
    satin:surface('nickel',0xaaa495,'metal',.458,.263,.454),
    timber:surface('red walnut',0x803e23,'walnut',.1,.337,.489),
    oak:surface('dark veneer',0x54271a,'walnut',.073,.294,.472),
    red:surface('vermilion enamel',0xb51a2b,'lacquer',.084,.313,.729),
    leather:surface('oxblood leather',0x753630,'cloth',.041,.38,.51),
    wool:surface('wool and felt',0x59534e,'cloth',.017,.795,.448),
    ink:surface('graphite fittings',0x212427,'solid',.117,.423,.424),
    leaf:surface('ficus greens',0x37552a,'solid',.019,.676,.431),
    sprig:surface('young foliage',0x728848,'solid',.019,.722,.449),
    lamp:surface('opal lanterns',0xffefd3,'shade',.061,.271,.247),
    wick:surface('cove light strips',0xffe2ad,'wick',.03,.29,.163),
    paper:surface('paper white',0xf5f4eb,'linen',.018,.691,.63),
    blue:surface('display glass',0x527483,'solid',.173,.178,.61),
    clear:regentGlass(finish('clear vision glass',0xb1c5c6,.183,.145,.003)),
  };
  m.leaf.side=m.sprig.side=THREE.DoubleSide;
  const batches = new Map<Surface,number[]>();
  const quad = (mat:Surface,a:Vec3,b:Vec3,c:Vec3,d:Vec3) => {
    let positions=batches.get(mat);
    if (!positions) batches.set(mat,positions=[]);
    positions.push(...a,...b,...c,...a,...c,...d);
  };
  const sheet=(f:Face,x:number,y:number,o:number,w:number,h:number,mat:Surface)=>{
    const l=x-w/2, r=x+w/2, b=y-h/2, t=y+h/2;
    quad(mat,f(l,b,o),f(r,b,o),f(r,t,o),f(l,t,o));
  };
  const panel=(f:Face,x:number,y:number,o:number,w:number,h:number,d:number,mat:Surface,back=true)=>{
    const left=x-w/2,right=x+w/2,low=y-h/2,high=y+h/2,rear=o-d/2,front=o+d/2;
    const a=f(left,low,front),b=f(right,low,front),c=f(right,high,front),v=f(left,high,front);
    const e=f(left,low,rear),g=f(right,low,rear),i=f(right,high,rear),j=f(left,high,rear);
    quad(mat,a,b,c,v);
    quad(mat,e,a,v,j);
    quad(mat,b,g,i,c);
    quad(mat,v,c,i,j);
    quad(mat,e,g,b,a);
    if(back)quad(mat,g,e,j,i);
  };
  const base=across(0);
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:Surface)=>
    panel(base,x,y,-z,w,h,d,mat);
  const deck=(x0:number,x1:number,d0:number,d1:number,y:number,mat:Surface,ceiling=false,step=Infinity)=>{
    const nx=Math.max(1,Math.ceil((x1-x0)/step)), nd=Math.max(1,Math.ceil((d1-d0)/step));
    const span=(x1-x0)/nx, pitch=(d1-d0)/nd;
    for(let i=0;i<nx;i++) for(let j=0;j<nd;j++){
      const u=x0+i*span, v=d0+j*pitch;
      const a=at(u,y,v),b=at(u+span,y,v),c=at(u+span,y,v+pitch),d=at(u,y,v+pitch);
      if(ceiling)quad(mat,d,c,b,a);
      else quad(mat,a,b,c,d);
    }
  };
  const round=(x:number,y:number,d:number,r:number,h:number,mat:Surface,top=r,n=12,open=false)=>
    g.add(new THREE.CylinderGeometry(top,r,h,n,1,open),mat,at(x,y,d));
  const disk=(f:Face,x:number,y:number,z:number,r:number,mat:Surface,n=18)=>
    onFace(g,f,new THREE.CircleGeometry(r,n).translate(x,y,z),mat);
  const beam=(a:Vec3,b:Vec3,w:number,mat:Surface,depth=w)=>g.beam(a,b,w,mat,depth);
  // Thin chased marks follow a door, a panel or the intrados of a band.
  const ribbon=(f:Face,line:Point[],z:number,w:number,mat:Surface)=>{
    for(let i=1;i<line.length;i++){
      const [x,y]=line[i-1],[u,v]=line[i],r=Math.hypot(u-x,v-y);
      const dx=(y-v)*w*.5/r,dy=(u-x)*w*.5/r;
      quad(mat,f(x-dx,y-dy,z),f(u-dx,v-dy,z),f(u+dx,v+dy,z),f(x+dx,y+dy,z));
    }
  };
  // Opposed facets of the octagon meet on a mitre. The profile travels
  // from plinth to cap, so a smaller radius also gives a real top bevel.
  const turned=(x:number,d:number,profile:Point[],mat:Surface,n=8)=>{
    const point=(i:number,[r,y]:Point)=>at(x+r*Math.sin((i+.5)*Math.PI*2/n),y,d-r*Math.cos((i+.5)*Math.PI*2/n));
    for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
      quad(mat,point(i,profile[j-1]),point(i+1,profile[j-1]),point(i+1,profile[j]),point(i,profile[j]));
    }
  };
  const label=(f:Face,text:string,x:number,y:number,z:number,w:number,h:number,mat:Surface)=>{
    if([...text].some(v=>!font.data.glyphs[v]))throw Error('Missing lettering in Bund 23: '+text);
    const geo=new THREE.ShapeGeometry(font.generateShapes(text,1),2).center();
    geo.computeBoundingBox();
    const size=geo.boundingBox!.getSize(new THREE.Vector3());
    geo.scale(w/size.x,h/size.y,1).translate(x,y,z);
    const p=geo.attributes.position,indices=geo.index!.array,keep:number[]=[];
    for(let j=0;j<indices.length;j+=3){
      const a=indices[j],b=indices[j+1],c=indices[j+2];
      const area=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getX(c)-p.getX(a))*(p.getY(b)-p.getY(a));
      if(Math.abs(area)>2.e-7)keep.push(a,b,c);
    }
    geo.setIndex(keep);
    onFace(g,f,geo,mat);
  };
  const contacts:Point[]=[];
  const contact=(x:number,d:number)=>contacts.push([x,d]);
  // Regent exposes the two UV channels for diffuse visibility and lamp
  // bounce. Sample this hall's actual bays and cove rails, without a large
  // voxel bake or a runtime light per pendant.
  const complete=()=>{
    for(const [mat,xyz] of batches){
      const part=new THREE.BufferGeometry();
      part.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      part.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(xyz.length/3*2),2));
      part.computeVertexNormals();
      g.add(part,mat);
    }
    batches.clear();
    const result=group();
    const fall=(v:number)=>1/(1+v*v);
    for(const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Surface>[]){
      const geo=mesh.geometry,{position:p,uv,normal:n}=geo.attributes;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),u=Math.abs(x),d=-p.getZ(i),y=p.getY(i);
        let ao=.97, light=.038;
        if(d>=eastEnd-.1){
          const dz=d-postAt(Math.max(0,Math.min(7,Math.round((d-postAt(0))/6))));
          const nearPier=fall((Math.hypot(u-shaft,dz)-.52)*3);
          const wash=fall((u-arcade)*1.06)*fall((y-3.745)*3.12);
          const lamps=fall((u-3.96)*.8)*fall(dz*.668);
          light+=.51*wash+.157*lamps*fall((y-5.3)*.64);
          if(y>7.4)light+=.083*fall((u-3.95)*.563);
          if(y<.045 && n.getY(i)>.8){
            ao-=.42*nearPier+.183*fall((13-u)*2.11);
            for(const [a,b] of contacts)ao-=.454*fall((x-a)*2.37)*fall((d-b)*2.37);
            light+=.061*lamps+.051*fall((u-5.38)*.399);
          }
          if(u>6.1 && y>gallery)light+=.048*fall((u-9)*.35);
        }else{
          light+=.145*fall((y-3.55)*.984)+.064*fall((u-2.87)*1.64);
          if(y<.03&&n.getY(i)>.83)ao-=.23*fall((u-2.99)*3.21);
        }
        uv.setXY(i,Math.max(.285,ao),Math.min(1,light));
      }
      geo.rotateY(heading).translate(0,street+bankingFloor-result.position.y,0);
      geo.computeBoundingSphere();
    }
    return result;
  };
  return {g,m,quad,sheet,panel,box,deck,round,disk,beam,ribbon,turned,label,contact,south,windows,complete};
}
export type Hall = ReturnType<typeof workshop>;
