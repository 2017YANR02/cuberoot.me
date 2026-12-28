import type { Material } from 'three';
import type { Face, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { court, depth, ground, half, levels, north, west, type Customs } from './space-shanghai-qichang-customs-kit';

type Profile=(t:number,extra?:number)=>Point;
export function intrados(x:number,y:number,r:number,rise:number):Profile {
  const radius=(r*r+rise*rise)/(2*rise),limit=Math.atan2(r,radius-rise);
  return (t,extra=0)=>{
    const a=(t*2-1)*limit;
    return [x+(radius+extra)*Math.sin(a),y+rise-radius+(radius+extra)*Math.cos(a)];
  };
}

// The underside and both faces share the same voussoir divisions. The
// walking volume below the spring line is left open all the way through.
export function spandrel(k:Customs,f:Face,arc:Profile,top:number,back:number,n:number,fill:Material) {
  const cheek=k.batch(fill),soffit=k.batch(k.m.coat);
  for(let i=0;i<n;i++){
    const [x,a]=arc(i/n),[u,b]=arc((i+1)/n);
    const left=f(x,a),right=f(u,b),l=f(x,a,back),r=f(u,b,back);
    cheek.quad(left,right,f(u,top),f(x,top),a,x,top,u);
    cheek.quad(r,l,f(x,top,back),f(u,top,back),b,-u,top,-x);
    soffit.quad(l,r,right,left,back,x,0,u);
  }
}

export function archBand(k:Customs,f:Face,arc:Profile,mat:Material,section:Point[],n:number,start=0,end=1) {
  const b=k.batch(mat);
  const point=(i:number,j:number)=>{
    const [r,d]=section[j],[x,y]=arc(start+(end-start)*i/n,r);
    return f(x,y,d);
  };
  for(let j=1;j<section.length;j++){
    let inner=point(0,j-1),outer=point(0,j);
    for(let i=1;i<=n;i++){
      const p=point(i,j-1),q=point(i,j);
      b.quad(inner,p,q,outer,section[j-1][0],(i-1)/n,section[j][0],i/n);
      inner=p;outer=q;
    }
  }
}

function voussoir(k:Customs,f:Face,arc:Profile,mat:Material,mid:number,span:number,r0:number,r1:number,projection:number) {
  const l=mid-span/2,r=mid+span/2,s=mid-span*.41,t=mid+span*.41;
  const b=k.batch(mat);
  const v=(u:number,band:number,d:number)=>f(...arc(u,band),d);
  const p=[v(s,r0,projection),v(t,r0,projection),v(r,r1,projection),v(l,r1,projection)];
  const q=[v(s,r0,.008),v(t,r0,.008),v(r,r1,.008),v(l,r1,.008)];
  b.quad(p[0],p[1],p[2],p[3]);
  for(let j=0;j<4;j++)b.quad(q[j],q[(j+1)%4],p[(j+1)%4],p[j]);
}

function moulding(k:Customs,f:Face,arc:Profile,floor:number,n:number) {
  const {m}=k;
  if(!floor){
    archBand(k,f,arc,m.rubbed,[[0,-.003],[0,.047],[.12,.047],[.12,.017],[.267,.017],[.267,-.003]],n);
    archBand(k,f,arc,m.clay,[[.122,.036],[.147,.036],[.147,.017]],n);
    for(let j=0;j<13;j++){
      const main=j===6;
      voussoir(k,f,arc,main||j%3===0?m.key:m.rubbed,(j+.5)/13,.073,
        main?-.025:.117,main?.372:(j%3===0?.322:.274),main?.128:(j%3===0?.102:.067));
    }
  }else{
    archBand(k,f,arc,m.rubbed,[[0,-.002],[0,.021],[.175,.021],[.193,.053],[.221,.053],[.236,.023]],n);
    archBand(k,f,arc,m.clay,[[.215,.041],[.252,.073],[.252,-.002]],n);
    archBand(k,f,arc,m.key,[[.252,.017],[.267,.086],[.29,.086],[.305,.051],[.305,-.002]],n);
    // Dark radial mortar beds in the rubbed brick arch.
    for(let i=1;i<14;i++){
      const t=i/14;
      archBand(k,f,arc,m.clay,[[.012,.0235],[.145,.0235]],1,t-.0024,t+.0024);
    }
  }
}

function mask(k:Customs,f:Face,x:number,sill:number,w:number,spring:number,arc:Profile) {
  const {m,box}=k;
  const a=x-w/2,b=x+w/2;
  box(m.brick,f,a,b,sill-.781,sill,-.476,0,'ends');
  box(m.coping,f,a-.05,b+.05,sill-.072,sill+.018,-.26,.088,'bed');
  const sections=12;
  const fill=k.batch(m.silk);
  for(let i=0;i<sections;i++){
    const [s,y]=arc(i/sections),[t,r]=arc((i+1)/sections);
    fill.quad(f(s,sill,-.208),f(t,sill,-.208),f(t,r,-.208),f(s,y,-.208));
  }
  // Four lights and fanlight glazing are recessed into the last side bay.
  const clear=k.batch(m.glass);
  for(let j=0;j<4;j++){
    const x0=a+w*j/4,x1=a+w*(j+1)/4;
    clear.quad(f(x0,sill,-.151),f(x1,sill,-.151),f(x1,spring,-.151),f(x0,spring,-.151));
    for(let i=1;i<=3;i++){
      const y=sill+i*(spring-sill)/4;
      box(m.wood,f,x0,x1,y-.015,y+.015,-.154,-.121,'bed');
    }
  }
  for(let j=0;j<=4;j++){
    const u=a+w*j/4;
    let top=spring;
    for(let i=0;i<sections;i++){
      const [s,y]=arc(i/sections),[t,r]=arc((i+1)/sections);
      if(s-.001<=u&&u<=t+.001)top=y+(r-y)*(u-s)/(t-s);
    }
    box(m.wood,f,u-.039,u+.039,sill,top,-.171,-.096);
  }
  box(m.wood,f,a,b,spring-.054,spring+.033,-.168,-.099);
  archBand(k,f,arc,m.wood,[[-.054,-.2],[-.054,-.088],[.005,-.088]],sections);
}

function rail(k:Customs,f:Face,a:number,b:number,y:number) {
  const {m,box,strut}=k;
  const z=-.173;
  box(m.granite,f,a-.003,b+.003,y,y+.086,z-.077,z+.078,'ends');
  box(m.wood,f,a-.009,b+.009,y+.887,y+.967,z-.062,z+.065,'ends');
  for(const v of [.152,.719,.825])strut(m.metal,f(a,y+v,z),f(b,y+v,z),.03,4,.045);
  const n=3,w=(b-a)/n;
  for(let j=0;j<=n;j++){
    const u=a+(b-a-.078)*j/n+.039;
    strut(m.metal,f(u,y+.084,z),f(u,y+.899,z),.036);
    box(m.handle,f,u-.026,u+.026,y+.682,y+.742,z-.028,z+.028);
  }
  for(let j=0;j<n;j++){
    const u=a+(j+.5)*w;
    strut(m.metal,f(u,y+.156,z),f(u,y+.889,z),.025);
    // Mirrored scrolls with a spear at their meeting point.
    for(const sign of [-1,1]){
      const p=(x:number,h:number)=>f(u+sign*w*x,y+h,z);
      const path:Vec3[]=[p(0,.69),p(.222,.673),p(.369,.57),p(.412,.413),
        p(.364,.286),p(.209,.218),p(.115,.286),p(.098,.379),p(.182,.445),p(.249,.396)];
      k.batch(m.metal).chain(path,.022,4,false,.028);
      k.batch(m.metal).chain([p(0,.212),p(.093,.479),p(0,.559)],.024);
      strut(m.metal,p(.059,.742),p(.177,.808),.019);
    }
    box(m.handle,f,u-.027,u+.027,y+.472,y+.534,z-.028,z+.027);
  }
}

function pier(k:Customs,f:Face,l:number,r:number,level:number,major:boolean,side:boolean) {
  const {m,box}=k;
  const a=levels[level],b=levels[level+1];
  const x=(l+r)/2,w=(r-l)/2;
  box(m.brick,f,l,r,a,b-.172,-.554,0,'wall');
  const band=(mat:Material,d:number,h:number,e:number,s:number)=>{
    box(mat,f,l-e,r+e,d,d+h,-.569,s,'ends');
    for(const hand of [-1,1]){
      const u=x+hand*(w+e);
      k.batch(mat).quad(f(u,d,hand>0?s:-.569),f(u,d,hand>0?-.569:s),
        f(u,d+h,hand>0?-.569:s),f(u,d+h,hand>0?s:-.569));
    }
  };
  if(!level){
    band(m.granite,court,.609,.032,.05);
    band(m.coping,court+.61,.086,.055,.076);
    band(m.rubbed,a+1.448,.083,.043,.058);
    band(m.key,a+1.531,.069,.072,.087);
  }else{
    const seat=level===2?.813:.419;
    band(m.rubbed,a+.025,seat,.013,.031);
    band(m.clay,a+seat+.025,.052,.038,.062);
    band(m.key,a+seat+.077,.075,.058,.08);
    band(m.rubbed,a+(level===1?2.564:2.51),.074,.049,.072);
  }
  if(!major)return;
  const rafter=level===2?b+.183:b-.064;
  const d=level===0?a+1.621:a+.077;
  box(m.rubbed,f,x-w*.55,x+w*.55,d,rafter,-.003,.078,'bed');
  if(level===0)box(m.key,f,x-.16,x+.16,b-.673,b-.192,.072,.112,'bed');
  else if(level===1)band(m.rubbed,a+2.907,.121,.065,.103);
  if(level!==2&&!side){
    band(m.key,b-.406,.081,.106,.125);
    band(m.rubbed,b-.325,.122,.16,.177);
  }
}

const jambs:Point[]=[[-half,-9.391],[-6.751,-6.268],[-3.555,-2.94],[-.232,.232],
  [2.94,3.555],[6.268,6.751],[9.391,half]];
const returnJambs:Point[]=[[-depth,-depth+.665],[-6.102,-5.578],[-2.914,-2.377],[-.513,.031]];

export function galleries(k:Customs) {
  for(let level=0;level<3;level++){
    const floor=levels[level],ceiling=levels[level+1]-.172;
    for(const [side,f,piers] of [[false,north,jambs],[true,west,returnJambs]] as const){
      for(let j=0;j<piers.length;j++){
        const [a,b]=piers[j];
        if(!side||j>0)pier(k,f,a,b,level,side?j===3:j%2===0,side);
        else k.box(k.m.brick,f,-depth+.554,b,floor,ceiling,-.554,0,'wall');
        if(!j)continue;
        const l=piers[j-1][1],r=a,x=(l+r)/2,w=r-l;
        const spring=floor+[1.596,2.618,2.565][level];
        const rise=[1.045,.561,.751][level]*(w<2.45?.91:1);
        const arc=intrados(x,spring,w/2,rise);
        spandrel(k,f,arc,ceiling,-.554,14,k.m.brick);
        moulding(k,f,arc,level,14);
        if(side&&j===3)mask(k,f,x,floor+.781,w,spring,arc);
        else if(level)rail(k,f,l,r,floor);
      }
    }
  }
  // A shallow intermediate tread allows the whole north walk to remain
  // open without raising the existing carriageway of the compound.
  k.slab(k.m.granite,-half-.051,half+.051,court-.004,ground-.118,-depth-.349,-depth+.037);
}
