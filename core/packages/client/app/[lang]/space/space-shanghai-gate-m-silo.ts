import { CylinderGeometry, Mesh } from 'three';
import { front, type Plan, type Point } from './space-shanghai-block';
import { gateFinish } from './space-shanghai-gate-m-finish';
import { factoryGrade as grade, hotelWay } from './space-shanghai-gate-m-plan';
import { centres, deck, feet, radius, rise, roof, siloCourt, siloHeading, siloLocal, siloOrigin,
  stair, stairFeet, steps, terrace, upperPavilion } from './space-shanghai-gate-m-silo-plan';
import { siloYard } from './space-shanghai-gate-m-silo-yard';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { makeMediaPort, type MediaPortKit } from './space-shanghai-media-port-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// GATE M #12, Shanghai Cement Factory. Sheets 052–057 and built views
// 038–046 determine the six retained drums, escape stair, gallery and
// folded roof. No climbing holds on the exterior. The gym is inside.
// https://www.mvrdv.com/projects/847/gate-m-west-bund-dream-center
// https://www.gooood.cn/gate-m-west-bund-dream-center-by-mvrdv.htm
// https://www.xuhui.gov.cn/gzfw_tpdt/20250506/556391.html
function siloKit(k:MediaPortKit){
  const {finish,batch}=k;
  const cast=batch(gateFinish(finish('Shuttered cement',0xcdbca6,.019,.824,.062),'silo'));
  const pier=batch(gateFinish(finish('Hopper concrete',0xb4a58e,.025,.788,.042),'hopper'));
  const lip=batch(gateFinish(finish('Worn cap',0xcdbea8,.035,.771,.123),'board'));
  const red=batch(gateFinish(finish('Vermilion casing',0xe94c23,.208,.324,.232),'enamel'));
  const underside=batch(finish('Folded returns',0xa72c19,.08,.44,.159));
  const apricot=batch(gateFinish(finish('Amber safety screen',0xe7712f,.32,.21,.372),'screen'),true);
  const light=batch(finish('Tread lighting',0xffac53,.148,.389,2.1));
  const shadow=batch(finish('Recessed gaskets',0x443e36,.13,.696,.048));
  const zinc=batch(gateFinish(finish('Folding grey roof',0x675f58,.29,.576,.046),'seam'));
  const seat=batch(finish('Planted roof',0x617234,.039,.998,.021));
  const box=(mat:Members,a:number,b:number,lo:number,hi:number,y:number,h:number)=>{
    k.g.box([b-a,h-y,hi-lo],[(a+b)/2,(y+h)/2,(lo+hi)/2],mat.material);
  };
  return {...k,cast,pier,lip,red,underside,apricot,light,shadow,zinc,seat,box,
    finishes:[cast,pier,lip,red,underside,apricot,light,shadow,zinc,seat]};
}
export type SiloKit=ReturnType<typeof siloKit>;

function undercroft(k:SiloKit) {
  const {m,box,pier,lip,shadow}=k;
  const {a,b,lo,hi}=deck;
  box(pier,a,b,lo,hi,terrace-.91,terrace-.171);
  box(m.granite,a,b,lo,hi,terrace-.171,terrace);
  box(m.rib,a,b,hi,hi+.116,terrace-1.18,terrace);
  box(m.rib,a-.11,a,lo,hi,terrace-1.18,terrace);
  box(m.rib,b,b+.085,lo,stair.end,terrace-1.18,terrace);
  for(const y of [terrace-.785,terrace-.39]){
    m.base.strut([a,y,hi+.117],[b,y,hi+.117],.019);
    m.base.strut([a-.111,y,lo],[a-.111,y,hi],.019);
  }
  k.barrier([[11.42,lo],[b,lo],[b,stair.end]],terrace);
  k.barrier([[b,hi],[a,hi],[a,lo],[-11.42,lo]],terrace);
  // The paired beams and the interstitial piers are open below the
  // old hopper bottoms. Keep the dim through-passage visible end to end.
  for(const [u,v] of feet){
    box(pier,u-.468,u+.468,v-.468,v+.468,grade-.025,terrace-.87);
    box(lip,u-.478,u+.478,v-.478,v+.478,grade,grade+.54);
    for(const side of [-1,1]){
      const w=v+side*.59;
      box(shadow,u-.135,u+.135,w-.093,w+.093,grade+.001,grade+.037);
      box(m.light,u-.094,u+.094,w-.061,w+.061,grade+.036,grade+.063);
    }
  }
  box(m.dark,-8.53,-2.86,-3.78,3.78,grade,terrace-.9);
  for(const x of centres){
    for(const v of [-5.73,5.73]){
      k.g.add(new CylinderGeometry(5.42,2.88,3.14,36),pier.material,[x,5.865,v]);
      k.drum(shadow,[x,v],4.171,4.305,2.89,32);
      k.drum(lip,[x,v],3.812,4.225,2.61,32);
      k.drum(pier,[x,v],3.689,3.814,.773,16);
    }
    for(const dx of [-4.59,0,4.59]){
      box(pier,x+dx-.238,x+dx+.238,lo+.025,hi,6.18,terrace-.898);
    }
    for(const side of [-1,1]){
      const u=x+side*2.281;
      box(pier,u-1.59,u+1.59,8.11,10.43,4.286,6.318);
      box(lip,u-.461,u+.461,10.419,10.58,4.845,5.738);
      box(shadow,u-.217,u+.217,10.578,10.614,5.04,5.533);
    }
  }
  for(const v of [-11.12,-5.75,0,5.75,11.12]){
    box(pier,-16.49,16.49,v-.33,v+.33,3.74,4.224);
    box(lip,-18.95,18.95,v-.27,v+.27,6.58,terrace-.908);
    for(const u of [-14.3,-5.73,5.73,14.3])m.light.strut([u-.56,3.726,v],[u+.56,3.726,v],.057);
  }
}

function silos(k:SiloKit) {
  const {m,lip,cast,pier,box}=k;
  for(const u of centres)for(const side of [-1,1]){
    const v=side*5.73,centre:Point=[u,v];
    k.drum(cast,centre,terrace+.249,roof-.326,radius,80);
    k.drum(lip,centre,terrace-.012,terrace+.254,radius+.078,80);
    k.drum(pier,centre,roof-.334,roof-.192,radius+.109,80);
    k.drum(m.granite,centre,roof-.192,roof,radius+.038,80);
    // Only the exposed outer half circles have black upstands and rails.
    const arc=(a:number,y:number,r:number):Vec3=>[u+r*Math.cos(a),y,v+side*r*Math.sin(a)];
    const count=30,start=0,end=Math.PI;
    for(let j=0;j<count;j++){
      const l=start+(end-start)*j/count,r=start+(end-start)*(j+1)/count;
      const pt=(t:number,y:number)=>arc(t,roof+y,radius-.092);
      const a=side>0?l:r,b=side>0?r:l;
      const x=pt((l+r)*.5,0)[0];
      if(side<0&&((x> -8.7&&x< -7.2)||(x>3.21&&x<7.44)))continue;
      m.dark.quad(pt(a,-.033),pt(a,.362),pt(b,.362),pt(b,-.033));
      m.glass.quad(pt(a,.35),pt(a,1.278),pt(b,1.278),pt(b,.35));
      m.dark.strut(pt(a,.345),pt(b,.345),.081);
      m.sill.strut(pt(a,1.28),pt(b,1.28),.044);
      if(j%2===0)m.dark.strut(pt(l,0),pt(l,1.28),.049);
    }
    for(const t of [Math.PI/4,Math.PI/2,3*Math.PI/4]){
      const p=(y:number)=>arc(t,y,radius+.006);
      for(const h of [11.37,16.45,21.74,26.39])k.pier.strut(p(h),p(h+.16),.111);
    }
  }
  box(pier,-11.46,11.46,-5.73,5.73,terrace+.011,roof-.028);
  box(m.granite,-11.46,11.46,-5.73,5.73,roof-.028,roof+.004);
}

function crown(k:SiloKit){
  const {m,box,red,underside,light}=k;
  const top=roof+3.18;
  // Translucent polycarbonate spans the T of orange slats above the two
  // belvederes (Xuhui, May 2025). Only the steel casts stripe shadows.
  const sheet=top-.012;
  m.glass.quad([-21.04,sheet,-4.6],[-21.04,sheet,4.6],[21.04,sheet,4.6],[21.04,sheet,-4.6]);
  m.glass.quad([3.36,sheet,deck.lo],[3.36,sheet,-4.6],[7.15,sheet,-4.6],[7.15,sheet,deck.lo]);
  for(const side of [-1,1]){
    const a=side<0?-21.14:12.18,b=side<0?-12.18:21.14;
    box(red,a,b,-4.79,4.79,roof-1.53,roof+.031);
    const end=side*21.12,inset=side*11.94;
    const glass:Plan=[[inset,-4.66],[end,-4.66],[end,4.66],[inset,4.66]];
    k.barrier(glass,roof+.032);
    for(let i=1;i<7;i++){
      const v=-4.78+9.56*i/7;
      underside.strut([end,roof-1.5,v],[end,roof+.007,v],.027);
    }
    for(const v of [-4.69,4.69]){
      box(red,Math.min(0,end),Math.max(0,end),v-.105,v+.105,top-.971,top);
      for(const u of [3.04,8.81,14.9,20.25]){
        red.strut([u*side,roof,v],[u*side,top-.86,v],.197);
      }
    }
    box(red,end-.095,end+.095,-4.79,4.79,top-.971,top);
  }
  for(let j=-35;j<=35;j++){
    const x=j*.589;
    red.strut([x,top-.25,-4.616],[x,top-.25,4.616],.124,4,.449);
    if(j%7===0)light.strut([x,top-.494,-3.19],[x,top-.494,3.19],.034);
  }
  // A short enclosed stair head at the southern end, with its own doors.
  box(m.rib,-16.54,-3.053,-3.37,3.37,roof+.014,top-.56);
  box(m.sill,-16.61,-2.99,-3.44,3.44,top-.56,top-.484);
  for(const u of [-11.1,-7.63]) {
    box(m.dark,u-.655,u+.655,3.37,3.412,roof+.021,roof+2.256);
    box(red,u-.59,u+.59,3.412,3.439,roof+.042,roof+2.2);
    m.sill.strut([u+.42,roof+.827,3.49],[u+.42,roof+1.288,3.49],.056);
  }
  box(m.dark,-8.56,-7.36,-3.452,-3.37,roof+.021,roof+2.256);
  box(red,-8.499,-7.421,-3.467,-3.452,roof+.042,roof+2.2);
  const west=deck.lo;
  box(red,3.22,7.38,west,-4.007,roof-1.506,roof+.03);
  for(const x of [3.27,7.24]){
    box(red,x-.096,x+.096,west,-4.687,top-.983,top);
    for(const v of [-5.99,-10.92,-16.83])red.strut([x,roof,v],[x,top-.973,v],.177);
  }
  k.barrier([[3.34,-7.21],[3.34,west],[7.24,west]],roof+.03);
  for(let j=0;j<20;j++){
    const v=-5.12-j*.607;
    red.strut([3.33,top-.226,v],[7.24,top-.226,v],.141,4,.391);
  }
  // Windowed lift shaft. A recess runs between two orange cheeks.
  const head=top+.128;
  box(red,7.38,11.43,west+.19,-13.54,grade,head);
  for(const a of [7.38,10.08])box(red,a,a+1.35,west,west+.19,grade,head);
  box(underside,8.73,10.08,west+.132,west+.19,grade,head);
  for(let j=0;j<21;j++){
    const y=grade+j*1.482;
    if(j===0)continue;
    k.strip(m.glass,(u,h,d=0)=>[-u,h,west+.04-d],-10.08,-8.73,y-1.477,y);
    red.strut([8.714,y,west+.038],[10.087,y,west+.038],.063);
    if(j%3===1)light.strut([9.143,y-.474,west+.103],[9.651,y-.474,west+.103],.064);
  }
  box(red,8.73,10.08,west,west+.19,grade+20*1.482,head);
  box(m.sill,7.331,11.481,west-.043,-13.482,head,head+.072);
  for(const y of [grade,terrace,roof]){
    const u=y===roof?7.28:11.43;
    box(underside,u,u+.097,-16.304,-14.486,y,y+2.376);
    for(const v of [-16.24,-15.388])box(m.sill,u-.02,u+.115,v,v+.835,y+.034,y+2.28);
    light.strut([u+.049,y+2.35,-16.191],[u+.049,y+2.35,-14.578],.162,4,.066);
  }
}

function galleryStair(k:SiloKit){
  const {m,red,box,light,underside,apricot}=k;
  const {a,b,start,end,n}=stair;
  const lo=deck.lo,hi=deck.hi,mid=(a+b)/2;
  for(const [x,v] of stairFeet){
    const lower=v<0;
    (lower?red:m.base).strut([x,grade,v],[x,lower?4.721:terrace-1.383,v],.417);
  }
  // Weather hood folds up over a pair of escalators, with an open slot
  // above a translucent waist-high screen. The two landings stay level.
  function flight(l:number,r:number,y:number,h:number,landing:boolean) {
    const at=(u:number,v:number,dy:number):Vec3=>[u,y+(h-y)*(v-l)/(r-l)+dy,v];
    const cover=(p:Members,w:number,d:number,bottom:number,top:number)=>{
      p.quad(at(w,l,top),at(w,r,top),at(d,r,top),at(d,l,top));
      p.quad(at(w,l,bottom),at(d,l,bottom),at(d,r,bottom),at(w,r,bottom));
      for(const u of [w,d]){
        const left=u===d?l:r,right=u===d?r:l;
        p.quad(at(u,left,bottom),at(u,left,top),at(u,right,top),at(u,right,bottom));
      }
    };
    cover(red,a,b,2.913,4.493);
    if(l>=start)cover(underside,a+.026,b-.026,-1.421,-.073);
    for(const u of [a,b]){
      const left=u===b?l:r,right=u===b?r:l;
      const edge=(v:number,dy:number)=>at(u,v,dy);
      if(l>=start)red.quad(edge(left,-1.48),edge(left,.052),edge(right,.052),edge(right,-1.48));
      if(u===a&&(l===end||l===lo))continue;
      apricot.quad(edge(left,0),edge(left,1.114),edge(right,1.114),edge(right,0));
      red.strut(edge(l,1.131),edge(r,1.131),.058);
      light.strut(at(u===a?a+.18:b-.18,l,.115),at(u===a?a+.18:b-.18,r,.115),.069);
      const count=Math.ceil((r-l)/1.548);
      for(let i=0;i<count;i++){
        const v=l+(r-l)*i/count;
        red.strut(edge(v,.033),edge(v,2.969),.134);
      }
    }
    for(const u of [a+.51,b-.51]){
      light.strut(at(u,l,2.876),at(u,r,2.876),.075);
    }
    if(landing)box(red,a,b,l,r,y-.124,y+.007);
  }
  flight(lo,lo+3.638,grade,grade,true);
  flight(lo+3.638,start,grade,grade,true);
  flight(start,end,grade,terrace,false);
  flight(end,hi,terrace,terrace,true);
  box(red,11.44,a,lo,lo+3.638,grade+2.913,grade+4.493);
  for(const [v,y] of [[hi,terrace],[lo,grade]]){
    box(red,a,b,v-.053,v+.053,y+2.89,y+4.493);
    if(v===hi)box(red,a,b,v-.078,v+.078,y-1.486,y+.032);
    k.apricot.quad([a,y,v],[b,y,v],[b,y+1.109,v],[a,y+1.109,v]);
    for(let j=0;j<=3;j++){
      const x=a+(b-a)*j/3;
      red.strut([x,y,v],[x,y+2.96,v],.147);
    }
  }
  for(let i=0;i<n;i++) {
    const y=rise(i),t=rise(i+1),l=steps(i),r=steps(i+1);
    m.base.quad([a,y,l],[a,t,l],[b,t,l],[b,y,l]);
    m.sill.quad([a,t,l],[a,t,r],[b,t,r],[b,t,l]);
    for(const q of [a+.285,mid+.245]){
      m.copper.strut([q,t+.008,l+.018],[q+1.825,t+.008,l+.018],.027);
    }
  }
  for(const u of [a+.26,mid,b-.26]){
    for(const dy of [.141,1.04]){
      m.dark.strut([u,grade+dy,start],[u,terrace+dy,end],.126);
    }
    m.glass.quad([u,grade,start],[u,terrace,end],[u,terrace+1.04,end],[u,grade+1.04,start]);
  }
}

// The west wing rises to the silo junction along a diagonal crease. The
// opposite corners have different falls (sheets 052, 053 and 055).
function pavilion(k:SiloKit) {
  const {a,b,lo,hi}=upperPavilion;
  const {m,box,zinc}=k;
  const polygon:Plan=[[a,lo],[b,lo],[b,hi],[a,hi]];
  const heights=[19.34,16.26,20.16,19.87];
  const eave=6.289;
  const base:Plan=[[-11.23,-35.56],[11.37,-35.56],[11.37,-12.44],[-11.23,-12.44]];
  box(m.dark,a,b,lo,hi,eave-.344,eave);
  box(m.vent,-11.23,11.37,hi,-12.44,eave-.216,17.7);
  box(m.sill,-11.31,11.46,hi,-12.38,17.7,17.982);
  for(let i=0;i<4;i++){
    const j=(i+1)%4,p=polygon[i],q=polygon[j],f=front(p,q);
    const len=Math.hypot(q[0]-p[0],q[1]-p[1]),half=len/2,n=Math.round(len/1.396);
    const top=(x:number)=>heights[j]+(heights[i]-heights[j])*(x/len+.5);
    const baseFace=front(base[i],base[j]);
    const w=Math.hypot(base[i][0]-base[j][0],base[i][1]-base[j][1])*.5;
    k.strip(m.shop,baseFace,-w,w,grade,eave-.324,0,n,0,n,1);
    for(let t=0;t<=n;t++){
      const x=-w+2*w*t/n;
      m.dark.strut(baseFace(x,grade,.055),baseFace(x,eave-.32,.055),.139,4,.097);
      if(t%5===2){
        m.sill.strut(baseFace(x+.14,grade+.689,.13),baseFace(x+.14,grade+1.89,.13),.061,6);
        m.light.strut(baseFace(x-.185,3.54,.124),baseFace(x+.327,3.54,.124),.058);
      }
    }
    m.dark.strut(baseFace(-w,3.31,.044),baseFace(w,3.31,.044),.128);
    for(let t=0;t<n;t++){
      const l=-half+t*len/n,r=-half+(t+1)*len/n;
      const p0=top(l),p1=top(r);
      m.office.quad(f(r,eave),f(r,p1),f(l,p0),f(l,eave),i*21+t+1,0,i*21+t,8.64);
      m.dark.strut(f(l,eave,.039),f(l,p0,.039),.099,4,.063);
      if(t%7===2||t%7===3){
        const y=t%7===2?10.768:14.83;
        k.strip(m.vent,f,l,r,y,y+.86,.065);
        m.sill.strut(f(l,y+.862,.079),f(r,y+.862,.079),.055);
      }
    }
    for(const y of [7.27,10.76,11.769,13.37,14.845]){
      m.dark.strut(f(-half,y,.031),f(half,y,.031),.089,4,.083);
    }
    m.dark.strut(f(-half,top(-half),0),f(half,top(half),0),.291,4,.249);
  }
  const corner=(i:number):Vec3=>[polygon[i][0],heights[i],polygon[i][1]];
  zinc.triangle(corner(0),corner(2),corner(1));
  zinc.triangle(corner(0),corner(3),corner(2));
  m.base.strut(corner(0),corner(2),.121);
  box(m.base,-8.67,-.82,-28.41,-17.63,19.147,20.391);
  box(m.dark,-8.63,-.86,-28.36,-17.69,20.391,20.419);
  for(let i=0;i<29;i++){
    const z=-28.261+i*.367;
    m.sill.strut([-8.67,20.49,z],[-.82,20.49,z],.126,4,.167);
  }
  // White return stair visible between the roof slopes and the west row.
  const lower=17.982;
  for(let j=0;j<=6;j++){
    const x=j%2?-3.85:-7.95,t=j%2?-7.95:-3.85,v=j%2?-12.2:-13.57;
    const y=lower+(roof-lower)*j/6,h=lower+(roof-lower)*(j+1)/6;
    box(m.sill,x-.756,x+.756,-14.298,-11.57,y-.161,y);
    box(m.rib,x-.765,x+.765,-14.32,-14.216,y-.16,y+1.054);
    const side=x+(j%2?.705:-.705);
    box(m.rib,side-.052,side+.052,-14.216,-11.551,y-.16,y+1.054);
    if(j===6)break;
    for(const z of [v-.57,v+.57]){
      m.rib.strut([x,y+.493,z],[t,h+.493,z],.106,4,1.276);
    }
    m.base.strut([x,y,v],[t,h,v],1.14,4,.219);
    for(let i=0;i<10;i++){
      const l=x+(t-x)*i/10,r=x+(t-x)*(i+1)/10,top=y+(h-y)*(i+1)/10;
      box(m.sill,Math.min(l,r),Math.max(l,r),v-.552,v+.552,top-.186,top);
    }
  }
  box(m.sill,-8.688,-7.216,-11.57,-3.419,roof-.202,roof+.017);
  for(const u of [-8.624,-7.282])box(m.rib,u-.064,u+.064,-11.57,-4.638,roof-.193,roof+1.047);
  for(const x of [-8.55,-3.27])for(const z of [-14.25,-11.85]){
    m.dark.strut([x,lower,z],[x,roof,z],.114);
  }
}

export const gateSilo:ShanghaiSite={
  key:'westBundSilo',ways:[],requires:[hotelWay],
  build(lots,material,font){
    const k=siloKit(makeMediaPort('Gate M silos',lots,material,true));
    k.slab(k.m.granite,siloCourt.map(siloLocal),-.301,grade);
    undercroft(k);
    silos(k);
    crown(k);
    pavilion(k);
    galleryStair(k);
    siloYard(k,material,font);
    for(const part of k.finishes)part.flush();
    const group=k.complete();
    for(const mesh of group.children)if(mesh instanceof Mesh){
      mesh.geometry.rotateY(-siloHeading).translate(siloOrigin[0],0,siloOrigin[1]);
      if(mesh.material===k.apricot.material||mesh.material===k.m.glass.material)mesh.castShadow=false;
    }
    return group;
  },
};
