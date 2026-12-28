import { localFace, type Face, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { axis, band, core, deg, faceAt, polar, TAU, trim } from './space-shanghai-pearl-base-kit';
import { level as y, roof, shell, type FlightKit } from './space-shanghai-pearl-orbit-kit';

const step=5*deg, opening=260*deg, end=295*deg;
const facades=72;
const ceilingEdge=21.61, shoulder=102.72;

export function hall(k:FlightKit) {
  const {m}=k;
  // The 90 m shell provides the return from 280 to 295 degrees at y=98.
  // Leave it untouched: the void over the four runs must remain open.
  band(m.floor,[[shell,y],[19.9,y]],facades);
  band(m.floor,[[19.9,y],[15.4,y]],65,end,TAU+opening);
  band(m.floor,[[15.4,y],[3.18,y]],facades);
  band(m.liner,[[3.18,roof],[ceilingEdge,roof],[shell,shoulder],[shell,y]],facades);
  trim(m.enamel,shell-.137,shell+.012,y-.008,y+.251);
  trim(m.steel,shell-.166,shell+.008,y+.236,y+.291);
  trim(m.louvre,shell-.185,shell+.018,shoulder-.672,shoulder-.123);
  trim(m.steel,shell-.21,shell+.016,shoulder-.154,shoulder-.107);
  band(m.white,[[shell-.215,shoulder-.16],[shell-.215,shoulder-.208]],facades);
  trim(m.rim,ceilingEdge-.5,ceilingEdge-.028,roof-.177,roof+.031);
  band(m.aqua,[[ceilingEdge-.451,roof-.188],[ceilingEdge-.41,roof-.188]],facades);
  for(const i of [0,1,2]) {
    const centre=core(i);
    trim(m.rim,4.395,4.615,y+.007,y+.219,32,0,TAU,centre);
    trim(m.steel,4.437,4.563,y+.212,y+.314,32,0,TAU,centre);
    trim(m.enamel,4.371,4.772,roof-.816,roof+.008,32,0,TAU,centre);
    band(m.steel,[[4.782,roof-.736],[4.782,roof-.584]],32,0,TAU,centre);
    band(m.white,[[4.585,roof-.823],[4.771,roof-.823]],32,0,TAU,centre);
    trim(m.rim,4.44,4.547,y+3.485,y+3.818,32,0,TAU,centre);
    band(m.blue,[[4.558,y+3.581],[4.558,y+3.622]],32,0,TAU,centre);
  }
  trim(m.rim,3.221,3.557,y+.006,y+.279,32);
  trim(m.enamel,3.218,3.643,roof-.591,roof+.007,32);
  for(let i=0;i<facades;++i) {
    // A wide recess every fourth bay shortens the runs of exterior
    // liner. The dim zone behind the dome has no illuminated panels.
    if(i>=30&&i<=38)continue;
    const a=(i+.5)*step;
    if(i%4===0) rib(k,a);
    else {
      const p=i*step+.0019,q=(i+1)*step-.0019;
      band(m.rim,[[shell-.052,y+3.903],[shell-.053,y+.301]],1,p,q);
      if(i%4===2) service(k,a);
      else {
        band(m.steel,[[shell-.069,y+3.87],[shell-.069,y+3.689]],1,p,q);
        band(m.enamel,[[shell-.081,y+.942],[shell-.081,y+.306]],1,p,q);
      }
    }
  }
  for(const r of [14.298,14.436,21.357]) {
    const mat=r===14.436?m.blue:m.steel;
    // Stop the inlays at the enclosure on the west side.
    const cut=r>20?17.5:26;
    band(mat,[[r+.032,y+.003],[r,y+.003]],61,(171.692+cut)*deg,(531.692-cut)*deg);
  }
  for(const a of [12.5,52.5,132.5,212.5,252.5,302.5,352.5]) {
    const t=a*deg, f=faceAt(t,14.449);
    k.box(m.rim,f,[.336,.076,.913],[0,roof-.029,0]);
    k.spot(polar(t,14.449,roof-.063),.121);
  }
  lift(k);
}

function rib({m,box,spot}:FlightKit,a:number) {
  const f=faceAt(a,shell-.03);
  const outline:Point[]=[[.096,-.267],[.932,-.267],[1.151,-.134],[3.139,-.134],
    [3.44,-.334],[4.616,-.334],[6.327,-1.238],[6.327,-2.245]];
  // A folded edge, with its mounting flange following the slanted ceiling.
  const path=(u:number,d:number):Vec3[]=>outline.map(([h,t])=>f(u,y+h,t+d));
  for(const u of [-.231,.231]) m.silver.chain(path(u,0),.076);
  const a0=path(-.224,0), a1=path(.224,0);
  for(let i=1;i<a0.length;++i)m.enamel.quad(a0[i-1],a0[i],a1[i],a1[i-1]);
  box(m.enamel,f,[.76,.614,.291],[0,y+.316,-.161]);
  box(m.steel,f,[.61,1.318,.235],[0,y+4.043,-.166]);
  box(m.white,f,[.137,1.026,.04],[0,y+4.082,-.351]);
  box(m.rim,f,[.513,.231,1.116],[0,y+6.434,-1.711]);
  spot(f(0,y+6.308,-1.711),.163);
}

function service({m,box}:FlightKit,a:number) {
  const f=faceAt(a,shell-.139,true);
  box(m.louvre,f,[1.614,.91,.064],[0,y+2.962,-.009]);
  box(m.enamel,f,[1.62,1.718,.11],[0,y+1.303,.008]);
  box(m.rubber,f,[1.658,.226,.092],[0,y+2.338,.012]);
  for(const sign of [-1,1]) {
    box(m.steel,f,[.061,3.101,.119],[.824*sign,y+1.95,.039]);
    box(m.steel,f,[.144,.509,.082],[.624*sign,y+1.526,.077]);
    box(m.rim,f,[.061,.369,.04],[.624*sign,y+1.526,.118]);
  }
  for(let j=0;j<3;++j)box(j===2?m.aqua:m.steel,f,[.054,.039,.025],[.484+j*.104,y+2.34,.06]);
}

function lift({m,box,sign,pin}:FlightKit) {
  // Same landing normal and door centre as on the 90 m deck.
  const f=faceAt(axis+TAU/3,4.59,false,core(0));
  box(m.rim,f,[2.708,3.031,.451],[0,y+1.515,-.171]);
  for(const side of [-1,1]) {
    box(m.steel,f,[.804,2.259,.052],[side*.408,y+1.137,.077]);
    box(m.silver,f,[.121,2.435,.157],[side*.918,y+1.216,.112]);
    box(m.plate,f,[.257,2.691,.103],[side*1.151,y+1.338,.048]);
    box(m.aqua,f,[.037,2.355,.021],[side*1.03,y+1.315,.108]);
  }
  box(m.silver,f,[1.771,.144,.15],[0,y+2.353,.104]);
  box(m.lens,f,[1.809,.278,.103],[0,y+2.591,.062]);
  sign(f,'98M',[0,y+2.601,.123],.395,.135);
  box(m.rubber,f,[.132,.375,.043],[1.167,y+1.178,.114]);
  for(const i of [-1,1])pin(i>0?m.steel:m.white,f(1.167,y+1.178+.078*i,.129),
    f(1.167,y+1.178+.078*i,.143),.038);
  box(m.silver,f,[1.821,.022,.211],[0,y+.011,.142]);
}

// Sweep a chamfered clear opening with separate returns instead of a
// painted outline. One physical frame, visible in both directions.
function frame(mat:Members,f:Face,c:number,w:number,h:number,bevel:number,thickness:number,depth:number) {
  const path=(d:number,out:number):Vec3[]=>{
    const width=w+d, height=h+d, v=bevel+.586*d;
    return [[-width,0],[-width,height-v],[-width+v,height],[width-v,height],[width,height-v],[width,0]]
      .map(([u,r])=>f(c+u,y+r,out));
  };
  const a=path(0,-depth), b=path(0,depth), d=path(thickness,-depth), e=path(thickness,depth);
  for(let i=1;i<a.length;++i) {
    mat.quad(a[i-1],a[i],b[i],b[i-1]);
    mat.quad(d[i-1],e[i-1],e[i],d[i]);
    mat.quad(a[i-1],d[i-1],d[i],a[i]);
    mat.quad(b[i-1],b[i],e[i],e[i-1]);
  }
}

export function hatch({m,box,sign,pin}:FlightKit) {
  const heading=314*deg, centre=18.017;
  const face=localFace(0,0,heading);
  frame(m.steel,face,centre,2.102,3.748,.741,.148,.393);
  frame(m.aqua,face,centre,2.253,3.899,.828,.048,.365);
  frame(m.rim,face,centre,2.304,3.95,.859,.204,.417);
  frame(m.enamel,face,centre,2.514,4.16,.981,.343,.345);
  for(const side of [-1,1]) {
    const u=centre+side*2.655;
    box(m.rim,face,[.518,1.61,.997],[u,y+.807,0]);
    box(m.enamel,face,[.478,.945,1.137],[u,y+.472,0]);
    box(m.steel,face,[.765,.196,1.352],[u,y+.095,0]);
    box(m.liner,face,[.419,2.117,.761],[u,y+2.187,0]);
    for(const s of [-1,1]) {
      box(m.silver,face,[.312,1.299,.091],[u,y+2.236,.407*s]);
      box(m.lens,face,[.267,.44,.126],[u,y+1.891,.432*s]);
      for(let j=0;j<3;++j) {
        box(j===0?m.blue:m.aqua,face,[.134-.023*j,.025,.033],[u,y+1.971-.067*j,.494*s]);
      }
      for(const h of [.302,.742,2.734,3.188]) {
        const d=h<1 ? .5685 : h<3 ? .4525 : .3805;
        pin(m.steel,face(u,y+h,(d-.004)*s),face(u,y+h,(d+.014)*s),.027,8);
      }
    }
  }
  box(m.rim,face,[2.128,.569,.884],[centre,y+4.184,0]);
  box(m.steel,face,[2.29,.083,.891],[centre,y+4.483,0]);
  for(const s of [-1,1]) {
    const f=localFace(Math.cos(heading)*centre,Math.sin(heading)*centre,heading+(s<0?Math.PI:0));
    sign(f,'98M',[0,y+4.18,.451],.952,.316);
  }
  for(const d of [-.594,.594])box(m.silver,face,[4.701,.012,.076],[centre,y+.005,d]);
  box(m.white,face,[2.371,.042,.128],[centre,y+3.728,0]);
}
