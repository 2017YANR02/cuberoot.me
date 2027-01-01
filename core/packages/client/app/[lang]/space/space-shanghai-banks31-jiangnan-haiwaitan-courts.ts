import { DoubleSide } from 'three';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { commercial, type Commercial } from './space-shanghai-banks31-jiangnan-haiwaitan-kit';
import { courtAt, courtPiers, courtRoofKey, courts, officeA, officeB, upperLinks, type Court } from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { footing } from './space-shanghai-banks31-jiangnan-kit';

function frame(c:Court) {
  const step=Math.PI*2/c.n/4;
  const at=(i:number,r:number,y:number):Vec3=>{
    const [x,z]=courtAt(c,c.angle+i*step,r);
    return [x,y,z];
  };
  // Inner and outer edge vertices are shared between all spans.
  // A ring only needs the exposed faces, with no radial caps.
  function band(m:Members,i:number,inset:number,width:number,y:number,h:number) {
    const a=c.r+inset,b=a+width,l=y-h/2,t=y+h/2;
    const o=at(i,a,l),p=at(i,a,t),q=at(i+1,a,t),r=at(i+1,a,l);
    const e=at(i,b,l),f=at(i,b,t),g=at(i+1,b,t),j=at(i+1,b,l);
    m.quad(o,r,q,p);
    m.quad(e,f,g,j);
    m.quad(p,q,g,f);
    m.quad(o,e,j,r);
  }
  function seam(m:Members,i:number,inset:number,y:number,h:number) {
    const r=c.r+inset,a=y-h/2,b=y+h/2;
    m.quad(at(i,r,a),at(i+1,r,a),at(i+1,r,b),at(i,r,b));
  }
  return {at,band,seam};
}

// Two open balcony levels wrap the public event floor. Their continuous
// glazed rails sit inside the line of the plated columns.
// https://news.winshang.com/member/FCK/2018/6/28/20186289483690866x.jpg
function gallery(k:Commercial,c:Court,clear:Members,links:typeof upperLinks[number]) {
  const {at,band,seam}=frame(c);
  const {dark,steel,ivory,light}=k;
  for(let i=0;i<c.n*4;i++) {
    const connected=links.some(({start,end})=>(i>=start?i:i+4*c.n)<end);
    for(const y of [5.164,9.797]) {
      band(steel,i,-1.427,3.377,y,.361);
      band(dark,i,-1.487,.228,y-.137,.17);
      seam(ivory,i,-1.471,y+.102,.187);
      seam(light,i,-1.497,y-.022,.048);
      for(const side of [-1.404,1.863]) {
        if(side>0&&connected)continue;
        const r=c.r+side;
        clear.quad(at(i,r,y+.242),at(i,r,y+1.449),at(i+1,r,y+1.449),at(i+1,r,y+.242));
        band(dark,i,side-.061,.122,y+1.474,.088);
        steel.strut(at(i,r,y+.145),at(i,r,y+1.464),.071);
        if(side<0)steel.strut(at(i+.5,r,y+.175),at(i+.5,r,y+1.469),.055);
      }
      if(i%4===0) {
        dark.strut(at(i,c.r-1.39,y-.341),at(i,c.r+1.937,y-.341),.283,4,.419);
        for(const delta of [-1.242,1.693])
          steel.strut(at(i,c.r,y-1.622),at(i,c.r+delta,y-.368),.152,6);
      }
    }
    band(dark,i,-1.294,3.191,14.468,.463);
    band(steel,i,-1.372,.181,14.733,.243);
    seam(light,i,-1.393,14.592,.079);
    band(ivory,i,-1.169,2.293,c.top-.144,.223);
    band(steel,i,-1.203,.233,c.top-.447,.448);
    if(i%2===0) {
      for(const r of [c.r-1,c.r+.716]) {
        steel.strut(at(i,r,14.664),at(i,r,c.top-.214),.106);
        steel.strut(at(i,r,14.675),at(i+2,r,c.top-.156),.083);
      }
    }
  }
}

function skylights(k:Commercial,c:Court,clear:Members,canvas:Members) {
  const {at}=frame(c);
  const {ivory,steel,dark,light}=k;
  const rim=c.r-1.032,flat=c.top-.166;
  const hub:Vec3=[c.x,flat+(c.cloth?2.723:1.893),c.z];
  // A tapered slot converges near the NW edge of the white tensile
  // canopy. The smaller northern court has a full glazed lantern.
  const edge=(i:number)=>{
    const angle=c.angle+i*Math.PI/2/c.n;
    const q=Math.max(0,Math.cos(angle+Math.PI*.556));
    return rim*(.367+.163*q+.444*q**10);
  };
  function panel(i:number,t:number):Vec3 {
    const r=edge(i)+(rim-edge(i))*t;
    const seam=i%4===0?.273:.097;
    const y=flat+(1-(r/rim)**2)*2.519-.676*Math.sin(Math.PI*t)+seam*Math.sin(Math.PI*t);
    return at(i,r,y);
  }
  for(let i=0;i<c.n*4;i++) {
    if(c.cloth) {
      const a=panel(i,0),b=panel(i+1,0);
      clear.triangle(hub,b,a);
      steel.strut(a,b,.136,6);
      if(i%2===0)steel.strut(hub,a,.057);
      for(let j=0;j<4;j++) {
        const p=panel(i,j/4),q=panel(i,(j+1)/4);
        canvas.quad(p,panel(i+1,j/4),panel(i+1,(j+1)/4),q);
        if(i%2===0)ivory.strut(p,q,i%4===0?.134:.062);
      }
    } else {
      const a=at(i,rim,flat),b=at(i+1,rim,flat);
      clear.triangle(hub,b,a);
      steel.strut(hub,a,.111);
      if(i%4===0)dark.strut(at(i,rim,flat-.491),hub,.079);
      for(const t of [.245,.493,.747]) {
        const y=hub[1]+(flat-hub[1])*t;
        steel.strut(at(i,rim*t,y),at(i+1,rim*t,y),.089);
      }
    }
    for(const level of [flat-.879,flat-.187])
      steel.strut(at(i,rim,level),at(i+1,rim,level),.162,6);
    steel.strut(at(i,rim,flat-(i%2?.879:.187)),at(i+1,rim,flat-(i%2?.187:.879)),.092);
    if(i%2===0) {
      light.strut(at(i,rim-.114,flat-.85),at(i+1,rim-.114,flat-.85),.064);
      steel.strut(at(i,rim,flat-.879),at(i,rim,flat),.162);
    }
  }
  k.post(steel,c.x,c.z,hub[1]-.227,hub[1]+.115,.463);
}

export const binfenCourts:ShanghaiSite={
  key:courtRoofKey,ways:[],requires:[officeA,officeB],
  build(lots,material) {
    const k=commercial('Huangpu Binfen courts',[-9.63,-110],lots,material);
    const clear=k.paint('Safety glass',0xa0b5b5,.414,.173,.017);
    architecturalGlass(clear.material);
    const cloth=k.paint('Tension fabric',0xe8e4d8,.018,.638,.231);
    cloth.material.side=DoubleSide;
    for(const {x,z,h} of courtPiers) {
      k.post(k.steel,x,z,footing,h-.132,.343,.329,10);
      k.post(k.dark,x,z,footing,.536,.444,.401,10);
      k.post(k.brass,x,z,.487,.603,.409,.412,10);
      k.post(k.ivory,x,z,h-1.048,h,.368,.843,10);
    }
    for(const [index,court] of courts.entries()) {
      gallery(k,court,clear,upperLinks[index]);
      skylights(k,court,clear,cloth);
    }
    return k.build();
  },
};
