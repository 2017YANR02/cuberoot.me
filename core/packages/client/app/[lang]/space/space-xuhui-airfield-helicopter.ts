import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { facade, type Facade } from './space-xuhui-elements';
import { rotorStand, rotorYaw } from './space-xuhui-airfield-layout';
import { ap, heading } from './space-xuhui-airfield-apron';
import { offset, tau } from './space-xuhui-kit';
import { ease, mix, plaza } from './space-xuhui-survey';

// A static light civil helicopter. Keep the hull, windscreen, door seams
// and the three paint bands on the same stations; no panel floats across a
// faceted canopy. The livery is generic, without a third-party logo.
const h=plaza+.027;
const blue='blue',red='carmine',black='rubber',glass='cockpit';
type Station=readonly [number,number,number,number]; // x, lower, upper, half breadth
const stations:Station[]=[
  [-2.715,1.521,1.649,.057],[-2.494,1.304,1.989,.351],[-2.052,.77,2.313,.673],
  [-1.546,.567,2.497,.914],[-.695,.491,2.559,1.033],[.324,.474,2.567,1.08],
  [1.158,.487,2.564,1.072],[1.879,.494,2.446,1.033],[2.527,.531,2.191,.975],
  [3.025,.594,1.93,.862],[3.379,.703,1.631,.654],[3.603,.848,1.39,.433],
  [3.674,.945,1.246,.259],[3.716,1.079,1.114,.074],
];
const bow=(y:number,s:number)=>Math.sign(y)*Math.pow(Math.abs(y),s);
function station(x:number):Station{
  const i=stations.findIndex(v=>v[0]>=x);
  if(i<0)return stations[stations.length-1];
  if(!i)return stations[0];
  const a=stations[i-1],b=stations[i],t=(x-a[0])/(b[0]-a[0]);
  return [x,mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t)];
}
function cabin(f:Facade,x:number,t:number,push=0):Vec3{
  const [,bottom,top,r]=station(x);
  const s=x<2.19?.756:mix(.756,.971,(x-2.19)/1.53);
  return f.at(x,h+.5*(bottom+top)+(.5*(top-bottom)+push)*bow(Math.cos(t),s),-(r+push)*bow(Math.sin(t),s));
}
function hull(p:Plot,f:Facade){
  const a=stations[0][0],b=stations[stations.length-1][0];
  const angle=(x:number)=>mix(1.154-.226*x-.118*Math.sin(x+.546),.024,ease(1.756,3.109,x));
  const edge=(x:number)=>angle(x)+mix(.084,.027,ease(2.031,3.133,x));
  const stripe=(k:string,t0:(x:number)=>number,t1:(x:number)=>number,m:number)=>{
    p.patch(k,64,m,(u,v)=>{
      const x=mix(a,b,u);
      return cabin(f,x,mix(t0(x),t1(x),v));
    });
  };
  stripe(red,x=>-angle(x),angle,12);
  stripe('silver',angle,edge,1);
  stripe(blue,edge,x=>tau-edge(x),27);
  stripe('silver',x=>tau-edge(x),x=>tau-angle(x),1);
  for(const d of [-1,1]){
    const x=d>0?b:a,[,lo,hi]=station(x);
    for(let j=0;j<16;j++){
      p.tri(blue,f.at(x,h+(lo+hi)/2,0),cabin(f,x,d*(j+1)*tau/16),cabin(f,x,d*j*tau/16));
    }
  }
  // Separate upper engine cowl with dark air intake louvres, outlets
  // and bolted inspection bands visible from the drone camera.
  for(const d of [-1,1]){
    const r=(u:number)=>.15+.301*Math.pow(Math.sin(u*Math.PI),.49);
    p.patch(red,24,16,(u,v)=>f.at(mix(-2.038,1.336,u),h+2.449+.165*u+r(u)*Math.cos(v*tau),d*.402-r(u)*Math.sin(v*tau)));
    for(let i=0;i<8;i++){
      const x=.235+i*.105;
      const l=.526-(x-.235)*.13;
      f.beam('ink',[x,h+2.494,d*(l+.286)],[x-.037,h+2.686,d*(l+.298)],.045);
    }
    const rear=(x:number,delta:number):Vec3=>f.at(x,h+2.47+delta,d*.387);
    p.taper('steel',rear(-1.683,.04),rear(-2.209,.095),.498,.332,16);
    p.taper('liner',rear(-2.193,.095),rear(-2.265,.104),.305,.295,12);
    for(let i=0;i<12;i++){
      const pt=(j:number):Vec3=>f.at(-2.263,h+2.574+.147*Math.sin(tau*j/12),d*.387+.147*Math.cos(tau*j/12));
      p.tri(black,rear(-2.263,.104),pt(i),pt(i+1));
    }
    const nose=f.at(1.335,h+2.614,d*.402);
    for(let i=0;i<12;i++){
      const pt=(j:number):Vec3=>f.at(1.336,h+2.614+.157*Math.sin(tau*j/12),d*.402-.157*Math.cos(tau*j/12));
      p.tri(black,nose,pt(i),pt(i+1));
    }
    f.beam(red,[1.312,h+2.473,d*.407],[1.715,h+2.451,d*.394],.132,6);
  }
  f.box(red,-.33,h+2.743,0,1.769,.431,.823);
}
function glazing(p:Plot,f:Facade){
  // Develop side glazing over the fuselage itself. The changing forward
  // rake carries a windscreen around the nose on either side of the post.
  for(const side of [-1,1]){
    const curtain=(u:number,v:number,l:number,r:number,wind:boolean,push:number):Vec3=>{
      const y=side<0?1-v:v;
      const corner=Math.pow(Math.abs(2*y-1),7);
      const x=mix(l+.074*corner+(wind?.183*(1-y):0),r-.079*corner-(wind?.154*y:0),u);
      const top=wind?.017:.657+.076*Math.pow(2*u-1,6);
      const bottom=wind?mix(1.962,1.354,Math.pow(u,1.9)):1.828-.106*Math.pow(2*u-1,6);
      return cabin(f,x,side*mix(top,bottom,y),push);
    };
    const rail=(line:(v:number)=>Vec3,w:number,n:number,k=black)=>{
      let a=line(0);
      for(let j=1;j<=n;j++){
        const b=line(j/n);
        p.beam(k,a,b,w,5);
        a=b;
      }
    };
    for(const [l,r] of [[-1.587,-.523],[-.401,.573],[.71,1.887],[1.955,3.487]]){
      const wind=l>1.94;
      const at=(u:number,v:number)=>curtain(u,v,l,r,wind,.032);
      p.patch(glass,wind?21:10,wind?19:11,at);
      for(const t of [0,1]){
        rail(s=>at(s,t),.042,wind?13:7);
        rail(s=>at(t,s),.043,wind?15:9);
      }
      if(wind){
        rail(s=>curtain(s,side<0?.619:.381,l,r,true,.049),.017,15,'steel');
        rail(s=>curtain(.219+.683*s,side<0?.413-.119*s:.587+.119*s,l,r,true,.061),.026,11);
        rail(s=>curtain(.522+.369*s,side<0?.292-.074*s:.708+.074*s,l,r,true,.066),.025,8);
      } else {
        // Flush external handles and a lower sweep that follows the sill.
        const t=side*1.991;
        p.beam('silver',cabin(f,r-.354,t,.054),cabin(f,r-.091,t,.054),.057,6);
        rail(s=>cabin(f,l-.054,side*mix(.626,2.439,s),.024),.018,9,'liner');
        rail(s=>cabin(f,mix(l-.054,r+.016,s),side*2.439,.024),.019,7,'liner');
      }
    }
    // A latching guide, recessed steps and a small external door mirror.
    rail(s=>cabin(f,mix(-1.896,1.842,s),side*(2.343-.155*s),.027),.034,21,'white-boom');
    rail(s=>cabin(f,mix(-1.871,.673,s),side*(2.383-.106*s),.028),.019,16,'silver');
    const hinge=cabin(f,1.923,side*1.204,.037);
    const tip=f.at(2.157,h+1.791,-side*1.184);
    p.beam(black,hinge,tip,.035,6);
    p.oval(black,tip[0],tip[1],tip[2],.081,.149,.076,9);
    const pane=f.at(2.119,h+1.794,-side*1.185);
    p.oval('silver',pane[0],pane[1],pane[2],.064,.128,.066,8);
    // Side track of the sliding passenger door.
    p.beam(blue,cabin(f,-1.723,side*2.089,.045),cabin(f,-.143,side*2.092,.05),.047,5);
    for(let i=0;i<6;i++){
      const x=-1.137+.495*i;
      p.beam('zinc',cabin(f,x,side*2.321,.033),cabin(f,x,side*2.327,.042),.024);
    }
  }
}

function gear(p:Plot,f:Facade){
  const {beam,box}=f;
  for(const d of [-1,1]){
    const skid:Vec3[]=[[-1.874,.079,d*1.139],[-1.572,.042,d*1.139],[1.905,.042,d*1.139],[2.281,.131,d*1.131],[2.528,.325,d*1.091]];
    for(let j=1;j<skid.length;j++){
      const a=skid[j-1],b=skid[j];
      beam(blue,[a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],.091,9);
    }
    for(const [x,y,z] of skid){
      const [u,t,v]=f.at(x,h+y,z);
      p.oval(blue,u,t,v,.052,.046,.051,6);
    }
    for(const x of [-1.14,1.514]){
      beam(blue,[x,h+.042,d*1.141],[x+.057,h+.758,d*.573],.11,7);
      beam('steel',[x-.089,h+.042,d*1.14],[x+.166,h+.042,d*1.14],.131,6);
      beam('steel',[x,h+.29,d*.969],[x,h+.31,d*1.234],.066,6);
    }
    box('liner',.205,h+.34,d*1.177,2.977,.061,.194);
    for(let i=0;i<2;i++)box('steel',.205,h+.374,d*(1.12+.1*i),2.871,.011,.031);
    const [u,t,v]=f.at(2.924,h+1.144,d*.882);
    p.oval('ivory',u,t,v,.091,.054,.042,8);
  }
  // Pitot probes run out past the chin. Fit the light in a shroud.
  beam('steel',[1.932,h+.544,.341],[2.31,h+.133,.339],.029,6);
  beam('liner',[2.31,h+.133,.339],[2.551,h+.119,.338],.025,6);
  for(const s of [-1,1]){
    beam('steel',[2.843,h+.653,.125*s],[2.963,h+.769,.243*s],.043,6);
  }
  box('ink',2.843,h+.602,0,.278,.206,.341);
  box('ivory',2.996,h+.609,0,.064,.141,.269);
  beam('graphite',[3.064,h+.83,.539],[3.823,h+1.021,.541],.028,5);
  beam('graphite',[3.255,h+.836,-.438],[3.741,h+.751,-.472],.024,5);
}

function tail(p:Plot,f:Facade){
  const {at,beam,box}=f;
  // A raised, tapered boom, twin end plates on the horizontal stabiliser
  // and a swept vertical fin clipped around the tail-rotor shaft.
  p.taper(blue,at(-1.671,h+1.675,0),at(-7.042,h+2.394,0),1.146,.28,23);
  beam(blue,[-1.817,h+2.104,0],[-6.996,h+2.563,0],.206,8);
  for(const d of [-1,1]) {
    beam('silver',[-2.11,h+1.831,d*.529],[-6.527,h+2.41,d*.187],.043);
    beam('white-boom',[-2.45,h+1.64,d*.498],[-4.36,h+1.908,d*.351],.171,4,.052);
    box(blue,-5.261,h+2.153,d*.807,.513,.11,1.473,d*.073);
    beam(blue,[-5.273,h+1.884,d*1.498],[-5.516,h+2.714,d*1.506],.087,4,.424);
    box('mark',-5.466,h+2.728,d*1.506,.321,.076,.086);
  }
  const outline=[[-6.167,2.32],[-6.971,4.011],[-7.372,4.011],[-7.191,2.367],[-7.479,1.345],[-7.213,1.269],[-6.679,2.114]];
  const path=(i:number,s:number):Vec3=>at(outline[i][0],h+outline[i][1],s*.059);
  const root=(s:number)=>at(-6.974,h+2.419,s*.059);
  for(let i=0;i<outline.length;i++) {
    const j=(i+1)%outline.length;
    p.quad(blue,path(i,-1),path(j,-1),path(j,1),path(i,1));
    p.tri(blue,root(1),path(i,1),path(j,1));
    p.tri(blue,root(-1),path(j,-1),path(i,-1));
  }
  box(red,-7.182,h+4.039,0,.401,.074,.14);
  box('mark',-7.252,h+4.102,0,.119,.078,.123);
  beam('steel',[-7.394,h+1.348,0],[-7.506,h+.992,0],.04,6);
  beam('liner',[-6.938,h+2.479,-.248],[-6.938,h+2.479,.41],.263,10);
  beam('silver',[-6.938,h+2.479,.365],[-6.938,h+2.479,.487],.117,8);
  for(let i=0;i<4;i++){
    const t=.294+tau*i/4;
    const q=(r:number,y:number,z:number):Vec3=>[-6.938+Math.cos(t)*r-Math.sin(t)*y,h+2.479+Math.sin(t)*r+Math.cos(t)*y,z];
    beam('steel',q(.067,0,.303),q(.362,0,.331),.058,6);
    for(const [a,b,k] of [[.289,1.036,black],[1.036,1.099,'chalk'],[1.099,1.176,red]] as const){
      const at=(t:number,l:number,z:number)=>f.at(...q(t,l-.03*t,.32+z));
      p.quad(k,at(a,-.068,.015),at(b,-.068,.015),at(b,.068,.015),at(a,.068,.015));
      p.quad(k,at(a,.068,-.015),at(b,.068,-.015),at(b,-.068,-.015),at(a,-.068,-.015));
      for(const side of [-1,1]){
        const e=side*.015;
        p.quad(k,at(a,side*.068,-e),at(a,side*.068,e),at(b,side*.068,e),at(b,side*.068,-e));
      }
    }
  }
}

function mainRotor(p:Plot,f:Facade){
  const {beam,pole,box}=f;
  pole('steel',0,0,h+2.883,h+3.689,.188,10);
  for(const [y,r] of [[3.091,.525],[3.229,.575],[3.621,.526],[3.736,.226]]){
    const [x,,z]=f.at(0,0,0);
    p.lathe('graphite',x,z,[[.031,h+y-.057],[r/2,h+y-.057],[r/2,h+y+.058],[.031,h+y+.058]],14);
  }
  box('steel',0,h+3.773,0,.241,.072,.22);
  for(let i=0;i<4;i++){
    const t=.421+tau*i/4;
    const q=(u:number,v:number,y:number):Vec3=>{
      const [x,z]=offset(0,0,t,u,v);
      return [x,h+y,z];
    };
    beam('silver',q(.151,0,3.622),q(.833,0,3.681),.1,7);
    beam('steel',q(.154,.13,3.217),q(.49,.113,3.666),.039,5);
    beam('graphite',q(.387,0,3.651),q(.525,.154,3.664),.067,5);
    beam(black,q(.619,0,3.681),q(1.073,-.043,3.675),.142,5);
    // Linkage, pitch horn, split lugs and their retaining bolts.
    beam('steel',q(.127,-.061,3.114),q(.178,-.116,3.549),.036,5);
    beam('liner',q(.226,-.064,3.652),q(.456,-.097,3.663),.114,6);
    for(const s of [-1,1]){
      beam('silver',q(.556,s*.059,3.714),q(.737,s*.081,3.721),.063,5);
      beam('steel',q(.741,s*.064,3.591),q(.741,s*.064,3.785),.049,6);
      beam('graphite',q(.741,s*.064,3.767),q(.741,s*.064,3.795),.082,6);
    }
    const point=(r:number,s:number,upper:number)=>{
      const sweep=Math.pow(r/5.858,7),fwd=.035*r-.146*sweep;
      const u=r-.11*s*sweep,v=fwd+s*(.153-.038*sweep);
      return f.at(...q(u,v,3.704-.176*(r/5.858)**2+s*.023+.023*upper));
    };
    for(const [a,b,k] of [[.896,2.703,black],[2.703,4.89,black],[4.89,5.41,black],[5.41,5.584,'chalk'],[5.584,5.858,red]] as const){
      p.quad(k,point(a,-1,1),point(a,1,1),point(b,1,1),point(b,-1,1));
      p.quad(k,point(a,1,-1),point(a,-1,-1),point(b,-1,-1),point(b,1,-1));
      p.quad(k,point(a,1,1),point(a,1,-1),point(b,1,-1),point(b,1,1));
      p.quad(k,point(a,-1,-1),point(a,-1,1),point(b,-1,1),point(b,-1,-1));
    }
    p.quad(red,point(5.858,-1,1),point(5.858,1,1),point(5.858,1,-1),point(5.858,-1,-1));
  }
}

export function helicopter(p:Plot) {
  p.paint(blue,0x1263bf,.261,.239,.014);
  p.paint(red,0xc72e27,.191,.262,.019);
  p.paint(black,0x151d23,.321,.396,.009);
  p.paint(glass,0x486878,.354,.166,.026);
  p.paint('mark',0xff3e2c,.046,.332,2.418);
  p.paint('white-boom',0xf4eeda,.138,.41,.028);
  p.paint('ivory',0xffe9bd,.03,.34,.169);
  const [u,v]=rotorStand;
  const f=facade(p,...ap(u,v),heading+rotorYaw);
  hull(p,f);
  glazing(p,f);
  gear(p,f);
  tail(p,f);
  mainRotor(p,f);
}

