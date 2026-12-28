import type { BufferGeometry, Material, Mesh } from 'three';
import { block, type Face, type Lot, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const origin:Point = [1536.825,840.25];
export const half=10.06, depth=9.13, court=.217, ground=.455;
export const levels = [ground,3.955,8.175,12.295] as const;

// u goes left to right as seen by a person standing outside.
// Every jamb, leaf, return and railing uses the same local metric frame.
export const north:Face=(u,y,s=0)=>[-u,y,-depth-s];
export const west:Face=(u,y,s=0)=>[-half-s,y,u];
export const east:Face=(u,y,s=0)=>[half+s,y,-u];
export const south:Face=(u,y,s=0)=>[u,y,depth+s];
export const xyz:Face=(x,y,z=0)=>[x,y,z];
export const offset=(face:Face,z:number):Face=>(u,y,s=0)=>face(u,y,s+z);
export const faces=[north,west,south,east];

// The building moved before Expo 2010. The four corners here are the
// present footprint, with its 10 cm difference between north and south.
export function surveyed(lots:Lot,material:MaterialFactory) {
  const site=block('Qichang Customs',origin,lots,material);
  const {g,finish}=site;
  const outline=site.outline(967274421);
  const [nw,sw,se,ne]=outline;
  if(outline.length!==4 || nw[0]>=ne[0] || nw[1]>=sw[1] || se[0]<=sw[0])
    throw Error('Review post-relocation customs outline 967274421');
  const civic=civicFinishes(finish);
  const m={
    brick:exteriorFinish(finish('English bond',0xc58462,.036,.827,.102),'brick'),
    coat:exteriorFinish(finish('Portico brick',0xab674d,.035,.869,.172),'brick'),
    rubbed:finish('Rubbed brick',0xd69978,.044,.781,.132),
    key:finish('Dressed quoin',0xe8b697,.04,.733,.159),
    clay:finish('Fired clay edge',0x9c5944,.047,.78,.142),
    joint:finish('Deep joints',0x613b32,.05,.721,.082),
    granite:finish('Bush hammered base',0x918d81,.057,.765,.092),
    coping:finish('Green sandstone',0x948869,.049,.676,.113),
    stone:civic('cream-stone'),
    flags:civic('pale-pavers'),
    inset:finish('Dark granite band',0x585550,.118,.443,.102),
    plaster:finish('Lime ceiling',0xeee0ca,.043,.78,.218),
    roof:finish('Slate grey sheet',0x59646a,.413,.493,.094),
    metal:finish('Cast iron',0x2b2828,.428,.43,.118),
    handle:finish('Aged brass',0xc4995c,.418,.33,.225),
    wood:exteriorFinish(finish('Dark hardwood',0x583327,.052,.601,.132),'timber'),
    blade:exteriorFinish(finish('Shutter slats',0x432520,.061,.628,.118),'louvre'),
    shade:finish('Shutter recess',0x241e1b,.055,.737,.094),
    glass:regentGlass(finish('Leaded panes',0x9eb7c6,.107,.121,.001)),
    silk:finish('Blue grey screen',0x625e58,.176,.41,.232),
    opal:galleryLight(finish('Opal shades',0xffdb9e,.045,.271,1.485)),
    grass:civic('park-grass'),
    hedge:civic('boxwood'),
    red:civic('carmine-begonia'),
    leaf:civic('camphor-leaves'),
  };
  const stock=new Map<Material,Members>();
  function batch(mat:Material) {
    let b=stock.get(mat);
    if(!b){b=new Members(g,mat);stock.set(mat,b);}
    return b;
  }
  // Closed trim for exposed furniture. A bedded moulding omits its back,
  // and an infill panel meeting a pier can omit the coincident end faces.
  function box(mat:Material,f:Face,x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,
               mode:'all'|'bed'|'ends'|'wall'|'skin'='all') {
    const b=batch(mat);
    const a=f(x0,y0,z1),c=f(x1,y0,z1),d=f(x1,y1,z1),e=f(x0,y1,z1);
    b.quad(a,c,d,e,y0,x0,y1,x1);
    if(mode==='skin')return;
    const h=f(x0,y0,z0),i=f(x1,y0,z0),j=f(x1,y1,z0),k=f(x0,y1,z0);
    if(mode!=='bed')b.quad(i,h,k,j,y0,-x1,y1,-x0);
    if(mode!=='ends'){
      b.quad(h,a,e,k,y0,z0,y1,z1);
      b.quad(c,i,j,d,y0,-z1,y1,-z0);
    }
    if(mode==='wall')return;
    b.quad(k,e,d,j,x0,z0,x1,z1);
    b.quad(a,h,i,c,x0,-z1,x1,-z0);
  }
  function slab(mat:Material,x0:number,x1:number,y0:number,y1:number,z0:number,z1:number) {
    box(mat,xyz,x0,x1,y0,y1,z0,z1);
  }
  function strut(mat:Material,a:Vec3,b:Vec3,w:number,n=4,d=w){batch(mat).strut(a,b,w,n,d);}
  function turn(mat:Material,x:number,z:number,section:Point[],n=10) {
    const b=batch(mat);
    function p(i:number,j:number):Vec3 {
      const [radius,h]=section[j],a=i*2*Math.PI/n;
      return [x+radius*Math.cos(a),h,z+radius*Math.sin(a)];
    }
    for(let j=1;j<section.length;j++){
      for(let i=0;i<n;i++){
        const a=p(i,j-1),c=p(i,j),d=p(i+1,j),e=p(i+1,j-1);
        if(section[j-1][0]===0)b.triangle(a,c,d);
        else if(section[j][0]===0)b.triangle(a,c,e);
        else b.quad(a,c,d,e,i/n,section[j-1][1],(i+1)/n,section[j][1]);
      }
    }
  }
  function fit(geometry:BufferGeometry) {
    const p=geometry.attributes.position,n=geometry.attributes.normal;
    const w=half*2,d=depth*2;
    for(let i=0;i<p.count;i++){
      const u=.5+p.getX(i)/w,v=.5+p.getZ(i)/d;
      const nx=nw[0]+u*(ne[0]-nw[0]),nz=nw[1]+u*(ne[1]-nw[1]);
      const sx=sw[0]+u*(se[0]-sw[0]),sz=sw[1]+u*(se[1]-sw[1]);
      p.setXYZ(i,nx+(sx-nx)*v,p.getY(i),nz+(sz-nz)*v);
      const ax=((ne[0]-nw[0])*(1-v)+(se[0]-sw[0])*v)/w,az=((ne[1]-nw[1])*(1-v)+(se[1]-sw[1])*v)/w;
      const bx=(sx-nx)/d,bz=(sz-nz)/d;
      const x=bz*n.getX(i)-az*n.getZ(i),y=(ax*bz-az*bx)*n.getY(i),z=ax*n.getZ(i)-bx*n.getX(i);
      const q=Math.hypot(x,y,z);
      n.setXYZ(i,x/q,y/q,z/q);
    }
    geometry.computeBoundingSphere();
  }
  function group(){
    for(const b of stock.values())b.flush();
    const root=site.group();
    for(const mesh of root.children as Mesh<BufferGeometry,Material>[])fit(mesh.geometry);
    return root;
  }
  return {g,m,batch,box,slab,strut,turn,group};
}
export type Customs=ReturnType<typeof surveyed>;
