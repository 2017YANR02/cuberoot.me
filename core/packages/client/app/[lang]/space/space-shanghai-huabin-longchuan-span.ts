import { DoubleSide, type Mesh } from 'three';
import { block, type Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { huabinAsphalt } from './space-shanghai-huabin-garden-paths';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { bridgeBanks, bridgeTop, longchuanSection as q, longchuanSpanKey, longchuanSpanOrigin, longchuanSpanYaw, type Bank } from './space-shanghai-huabin-longchuan-span-plan';

const half=q.length/2;
const face:Face=(x,y,v=0)=>[x,y,v+x*q.skew];
const along=(dir:Bank,x:number,v:number):Face=>(u,y,d=0)=>face(dir*(x-d),y,v+u*dir);
// The same cycle surface crosses the bridge, the at-grade sections
// and the side street. Keep its grain and night response continuous.
export function longchuanAsphalt(finish:ReturnType<typeof block>['finish']){
  const material=finish('Fine blacktop',...huabinAsphalt);
  material.userData.spaceShaderKey='xuhui-asphalt-v1';
  return material;
}
function finishes({g,finish}:ReturnType<typeof block>) {
  const city=civicFinishes(finish);
  const slab=new Members(g,city('light-concrete'));
  const stone=new Members(g,city('fine-granite'));
  const paving=new Members(g,city('pale-pavers'));
  const steel=new Members(g,finish('Steel coping',0xc0c4c7,.242,.391,.034));
  const asphalt=new Members(g,longchuanAsphalt(finish));
  const white=new Members(g,finish('Lane paint',0xece4d3,.047,.899,.032));
  const ochre=new Members(g,finish('Median paint',0xe1b13b,.059,.785,.04));
  const dark=new Members(g,finish('Ironwork',0x2d3642,.274,.438,.034));
  const relief=new Members(g,finish('Pale stone',0xdbd9ce,.014,.878,.068));
  relief.material.side=DoubleSide;
  return {slab,stone,paving,steel,asphalt,white,ochre,dark,relief};
}
type Trim=ReturnType<typeof finishes>;

// One octagonal pierced opening. The central one contains a stone wheel.
// Normals alternate on the reveals as the panels face the road and river.
function aperture(m:Trim,f:Face,centre:number,width:number,middle:boolean) {
  const h=.233,r=middle?.291:.131,s=middle?.156:.144;
  const pt=(k:number,outer:boolean,d:number):Vec3=>{
    const a=k*Math.PI/4,co=Math.cos(a),si=Math.sin(a),den=Math.max(Math.abs(co),Math.abs(si));
    return f(centre+(outer?width*co/den:r*co),.717+(outer?h*si/den:s*si),d);
  };
  for(let i=0;i<8;i++) {
    const a=pt(i,true,.067),b=pt(i+1,true,.067),p=pt(i,false,.067),r=pt(i+1,false,.067);
    const c=pt(i,true,-.067),d=pt(i+1,true,-.067),u=pt(i,false,-.067),v=pt(i+1,false,-.067);
    m.relief.quad(a,b,r,p);
    m.relief.quad(d,c,u,v);
    m.stone.quad(p,r,v,u);
    if(!middle)continue;
    const spoke=(k:number,outer:boolean,y:number)=>{
      const a=k*Math.PI/4,r=outer?.167:.073;
      return f(r*Math.cos(a),.717+r*Math.sin(a),y);
    };
    m.relief.quad(spoke(i,true,.072),spoke(i+1,true,.072),spoke(i+1,false,.072),spoke(i,false,.072));
    m.relief.quad(spoke(i+1,true,-.072),spoke(i,true,-.072),spoke(i,false,-.072),spoke(i+1,false,-.072));
    m.stone.quad(spoke(i,true,.072),spoke(i,true,-.072),spoke(i+1,true,-.072),spoke(i+1,true,.072));
    m.stone.quad(spoke(i,false,.072),spoke(i+1,false,.072),spoke(i+1,false,-.072),spoke(i,false,-.072));
  }
}

function parapet(m:Trim,dir:Bank) {
  const count=12,pitch=q.length/count;
  const f=along(dir,q.post,0);
  box(f,m.stone,0,.244,0,q.length+.39,.168,.476);
  box(f,m.relief,0,.429,0,q.length,.112,.195);
  box(f,m.relief,0,.988,0,q.length,.079,.193);
  m.steel.strut(f(-half,1.145),f(half,1.145),.109,8);
  for(let i=0;i<=count;i++){
    const u=-half+pitch*i;
    box(f,m.relief,u,.769,0,.228,.932,.258);
    box(f,m.stone,u,1.252,0,.264,.076,.291);
    box(f,m.relief,u,1.321,0,.198,.091,.207);
    if(i===count)continue;
    const p=along(dir,q.post,(u+pitch/2)*dir),w=(pitch/2-.497)*.5;
    aperture(m,p,0,.397,true);
    for(const sign of [-1,1])aperture(m,p,sign*(.397+w),w,false);
    for(const y of [.351,1.054])box(p,m.relief,0,y,0,.336,.077,.152);
  }
}

// Small black separators along the cycle lanes, rising in a shallow arc.
function lowFence(m:Trim,dir:Bank) {
  const n=11,p=q.length/n,f=along(dir,q.fence,0);
  m.dark.strut(f(-half,.144),f(half,.144),.047);
  for(let i=0;i<=n;i++){
    const u=-half+i*p;
    box(f,m.dark,u,.077,0,.343,.122,.264);
    m.dark.strut(f(u,.113),f(u,.487),.078,6);
    box(f,m.dark,u,.505,0,.112,.076,.112);
    if(i===n)continue;
    for(const side of [-1,1])m.dark.strut(f(u+p/2,.549),f(u+(side<0?0:p),.421),.042);
    for(let k=1;k<10;k++) {
      const a=u+p*k/10;
      m.dark.strut(f(a,.144),f(a,.549-Math.abs(k-5)*.0256),.029);
    }
  }
}

function walk(m:Trim,dir:Bank) {
  const ticks=[-q.end,-half-.48,half+.48,q.end];
  const left=dir<0?-q.rim:q.curb,right=dir<0?-q.curb:q.rim;
  for(let i=0;i<ticks.length-1;i++) {
    const a=ticks[i],b=ticks[i+1],h=bridgeTop(a),k=bridgeTop(b);
    m.paving.quad(face(left,h,a),face(left,k,b),face(right,k,b),face(right,h,a));
    m.stone.quad(face(left,h,a),face(left,-.036,a),face(left,-.036,b),face(left,k,b));
    m.stone.quad(face(right,h,a),face(right,k,b),face(right,-.036,b),face(right,-.036,a));
    if(i===1) {
      const l=dir*q.curb,r=dir*(q.curb+.224);
      m.stone.quad(face(Math.min(l,r),h+.002,a),face(Math.min(l,r),k+.002,b),
        face(Math.max(l,r),k+.002,b),face(Math.max(l,r),h+.002,a));
    }
  }
}
export const longchuanSpan:ShanghaiSite={
  key:longchuanSpanKey,ways:[],requires:[163798693],
  build(lots,material) {
    const site=block('Longchuan North Road over Zhangjiatang',longchuanSpanOrigin,lots,material);
    const m=finishes(site);
    box(face,m.slab,0,-.278,0,q.rim*2,.488,q.end*2);
    box(face,m.asphalt,0,-.024,0,q.curb*2,.029,q.end*2);
    for(const dir of bridgeBanks) {
      const lane=q.curb-q.shoulder;
      box(face,m.asphalt,dir*(q.curb-lane/2),q.road-.018,0,lane,.036,2*q.end);
      walk(m,dir);
      parapet(m,dir);
      lowFence(m,dir);
      box(face,m.ochre,.163*dir,.013,0,.116,.012,2*q.end);
      box(face,m.white,dir*6.48,.019,0,.122,.01,2*q.end);
      for(const u of [-12.392,-4.107,4.186,12.486])
        box(face,m.white,dir*3.501,.023,u,.124,.012,4.248);
    }
    for(const batch of Object.values(m))batch.flush();
    const g=site.group();
    for(const m of g.children as Mesh[])m.geometry.rotateY(longchuanSpanYaw);
    return g;
  },
};
