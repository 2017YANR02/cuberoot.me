import type { Material } from 'three';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { block, length, localFace, type Face, type Lot, type Point, type Plan } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const anchor: Point = [1535, 912];
export const paving = .078;
export const sill = .618;
export const gallery = 4.218;
export const plate = 7.825;
export const yard = localFace(-anchor[0], -anchor[1], 0);

export function workshop(lots: Lot, material: MaterialFactory) {
  const site = block('Qichangzhan garden villas', anchor, lots, material);
  const { finish, g } = site, civic = civicFinishes(finish);
  const m = {
    dry: exteriorFinish(finish('Coarse pebbledash', 0x8d7e6e,.022,.931,.034),'dash'),
    washed: exteriorFinish(finish('Washed aggregate', 0xa2927e,.024,.902,.028),'dash'),
    brick: exteriorFinish(finish('Exposed red brick',0xa3583e,.028,.836,.027),'brick'),
    clay: civic('red-clay-tile'), ridge: civic('ridge-tile'),
    ecru: finish('Lime plaster',0xd3b996,.027,.85,.039),
    pale: civic('cream-stone'), step: civic('grey-stone'),
    glass: finish('Leadlight',0x50636b,.374,.248,.082),
    dark: finish('Shadowed recess',0x241e1c,.038,.8,.03),
    oak: finish('Stained oak',0x4b3229,.071,.571,.054),
    leaf: finish('Chestnut shutters',0x644538,.04,.619,.05),
    iron: civic('cast-iron'), brass: finish('Old brass',0xc99a54,.54,.325,.132),
    light: finish('Porch lantern',0xffdeb4,.071,.376,1.67),
    paving: civic('pale-pavers'), lawn: civic('park-grass'), privet: civic('boxwood'),
    trunk: civic('bark'), sprays: civic('camphor-leaves'), red: civic('flowering-perennials'),
  };

  // Small flat members share a builder. Index-free corners keep the hard
  // crease along every pitched tile course and shutter blade.
  const pools = new Map<Material, { pos:number[]; uv:number[] }>();
  function triangle(mat: Material, a: Vec3, b: Vec3, c: Vec3) {
    let p = pools.get(mat);
    if (!p) { p = { pos:[], uv:[] }; pools.set(mat,p); }
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2];
    const span=Math.hypot(dx,dy,dz);
    const u=(dx*ex+dy*ey+dz*ez)/span;
    const v=Math.hypot(dy*ez-dz*ey,dz*ex-dx*ez,dx*ey-dy*ex)/span;
    if (!(v>1e-6)) throw new Error('Collapsed face on '+mat.name);
    p.pos.push(...a,...b,...c);
    p.uv.push(0,0,span,0,u,v);
  }
  function quad(mat:Material,a:Vec3,b:Vec3,c:Vec3,d:Vec3) {
    triangle(mat,a,b,d);
    triangle(mat,b,c,d);
  }
  function panel(f:Face,mat:Material,left:number,right:number,lo:number,hi:number,d=0) {
    quad(mat,f(left,lo,d),f(right,lo,d),f(right,hi,d),f(left,hi,d));
  }
  function deck(f:Face,mat:Material,left:number,right:number,back:number,front:number,y:number) {
    quad(mat,f(left,y,back),f(left,y,front),f(right,y,front),f(right,y,back));
  }
  function box(f:Face,mat:Material,left:number,right:number,lo:number,hi:number,back:number,front:number) {
    const a=f(left,lo,front),b=f(right,lo,front),c=f(right,hi,front),d=f(left,hi,front);
    const e=f(left,lo,back),h=f(right,lo,back),i=f(right,hi,back),j=f(left,hi,back);
    quad(mat,a,b,c,d);
    quad(mat,h,e,j,i);
    quad(mat,e,a,d,j);
    quad(mat,b,h,i,c);
    quad(mat,d,c,i,j);
    quad(mat,e,h,b,a);
  }
  function assemble() {
    for (const [m,{pos,uv}] of pools) {
      const geo = new BufferGeometry();
      geo.setAttribute('position',new Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,m);
    }
    pools.clear();
    return site.group();
  }
  return {...site,m,triangle,quad,box,deck,panel,assemble};
}
export type Works=ReturnType<typeof workshop>;

export const interpolate=(a:Vec3,b:Vec3,t:number):Vec3=>[
  a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t,
];
export const raise=([x,y,z]:Vec3,h:number):Vec3=>[x,y+h,z];

// Looking inwards, u increases to the observer's right, d outwards.
export function facade(f:Face,a:Point,b:Point) {
  const w=length(a,b), c=(b[0]-a[0])/w, s=(b[1]-a[1])/w;
  const face:Face=(u,y,d=0)=>f(a[0]+u*c-d*s,y,a[1]+u*s+d*c);
  return {w,face};
}

export type House = ReturnType<typeof plots>[number];
export function plots(site: Works) {
  // The southern frontage is the datum for each block. Preserve both
  // re-entrant corners of the middle house and the south house's T plan.
  return ([967274424,967274425,967274426] as const).map((id,index)=>{
    const boundary=site.outline(id);
    const sw=[1,5,3][index], a=boundary[sw], b=boundary[sw+1];
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]), c=Math.cos(angle), s=Math.sin(angle);
    const f=localFace(...a,angle);
    const w=length(a,b);
    const p:Plan=boundary.map(([x,z])=>[(x-a[0])*c+(z-a[1])*s,-(x-a[0])*s+(z-a[1])*c]);
    if (p.length!==[6,10,8][index] || Math.abs(w-[12.14,13.94,14.43][index])>.06 ||
        Math.abs(p[0][1]+[12.44,13.18,11.98][index])>.15) {
      throw new Error('Realign the Qichangzhan house to way/'+id);
    }
    const east=p[sw+2], wing=p[sw+3], tip=p[p.length-1];
    const north=p[0][1];
    const partition=[3.02,3.43,p[0][0]][index];
    const gap=[5.95,7.16,7.26][index];
    const west=index===2 ? p[2][1] : index===1 ? p[4][1] : wing[1];
    return {id,index,f,p,w,east,wing,tip,north,west,partition,gap,
      skin:index===0?site.m.dry:site.m.washed,
      ridge:[10.91,11.28,11.04][index]};
  });
}
