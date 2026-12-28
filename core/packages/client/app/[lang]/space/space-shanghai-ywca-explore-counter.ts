import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both, east, type Bakery } from './space-shanghai-ywca-explore-kit';

// Rolled pastry has tapered ends, a curved spine and raised laminations.
// The larger batards have a longer, straighter crown and diagonal cuts.
function pastry(k:Bakery, at:Vec3, turn:number, long=false) {
  const {m,frame,quad}=k, [x,h,v]=at;
  const place=frame(x,v,turn);
  const p=(i:number,j:number)=>{
    const u=i/5-1, a=j*Math.PI/3;
    const r=long?.058*Math.sqrt(1.037-u*u):.046*(1-.857*Math.pow(Math.abs(u),1.36))*(i%2?.84:1);
    const t=(long?.008:.067)*u*u;
    return place((long?.211:.104)*u, h+r*(.931+Math.cos(a)), t+1.193*r*Math.sin(a));
  };
  for (let i=0;i<10;i++) for (let j=0;j<6;j++) {
    const cut=long ? (j===0&&i%3===1)||(j===5&&i%3===2) : i%2===1;
    quad(cut?m.crumb:m.crust,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1));
  }
  for (const i of [0,10]) {
    const cap=(j:number)=>p(i,i===0?j:6-j);
    quad(m.crumb,cap(0),cap(1),cap(2),cap(3));
    quad(m.crumb,cap(0),cap(3),cap(4),cap(5));
  }
}

function showcase(k:Bakery,x:number,v:number,w:number,angle:number,small=false) {
  const {m,frame,box,quad,shaft}=k;
  const f=frame(x,v,angle), top=small?1.356:1.442;
  const panel=(x:number,y:number,t:number,sx:number,sy:number,sz:number,mat:THREE.Material)=>
    box(mat,f(x,y,t),[sx,sy,sz],angle);
  panel(0,.12,0,w-.068,.237,.632,m.night);
  panel(0,.516,0,w-.024,.646,.726,m.ply);
  panel(0,.811,0,w+.02,.062,.787,m.walnut);
  panel(0,.171,-.368,w-.017,.044,.043,m.walnut);
  const sections=small?2:4;
  for(let j=0; j<=sections;j++) {
    const u=(w-.121)*(j/sections-.5);
    panel(u,.502,-.372,.021,.595,.028,m.walnut);
    panel(u,(top+.839)/2,-.362,.033,top-.811,.035,m.brass);
    panel(u,(top+.839)/2,.302,.033,top-.811,.035,m.brass);
    panel(u,top-.019,0,.046,.041,.732,m.walnut);
    if (j>0&&j<sections) continue;
    quad(m.glass,f(u,.839,-.357),f(u,.839,.337),f(u,top,.337),f(u,top,-.357));
  }
  const t=w*.5-.059;
  quad(m.glass,f(-t,.842,-.364),f(t,.842,-.364),f(t,top,-.364),f(-t,top,-.364));
  quad(m.glass,f(-t,top,-.364),f(t,top,-.364),f(t,top,.337),f(-t,top,.337));
  for (const d of [-.369,.329]) panel(0,top-.011,d,w-.041,.043,.049,m.walnut);
  for(let j=0; j<2;j++) {
    const h=.861+j*(small?.239:.294);
    if(j) panel(0,h-.021,-.006,w-.073,.035,.711,m.ply);
    panel(0,h-.014,-.359,w-.054,.035,.045,m.brass);
    panel(0,(j?top:h+(small?.239:.294))-.052,-.298,w-.135,.021,.017,m.bulb);
    for(let a=0;a<sections;a++) {
      const pitch=(w-.131)/sections;
      const u=(a+.5-sections*.5)*pitch;
      panel(u,h+.011,-.03,pitch-.052,.028,.52,m.steel);
      panel(u,h+.073,-.308,.132,.074,.023,m.linen);
      panel(u,h+.085,-.321,.106,.008,.006,m.night);
      if (!j&&a%2===1) {
        for (const s of both) pastry(k,f(u+s*.197,h+.03,-.072),angle+.277*s,true);
      } else if (j&&a%2===0) {
        for (const s of both) {
          pastry(k,f(u+s*.17,h+.03,-.137),angle-.143*s);
          pastry(k,f(u+s*.125,h+.03,.074),angle+.165*s);
        }
      } else {
        for (let n=-1;n<=1;n++) {
          shaft(m.crumb,f(u+n*.191,h+.063,-.092),.078,.076,.058,8);
          shaft(m.enamel,f(u+n*.191,h+.106,-.092),.061,.018,.064,8);
          k.put(new THREE.SphereGeometry(.031,6,4),m.blush,f(u+n*.191,h+.134,-.092));
        }
      }
    }
  }
}

function gelato(k: Bakery) {
  const {m,box,shaft,disk,put,lettering}=k;
  const x=2.699;
  // The street-facing ledge meets the raised sash in the eastern bay.
  box(m.steel,[x,.529,.634],[1.965,1.052,.692]);
  box(m.walnut,[x,1.049,.354],[1.948,.06,1.084]);
  box(m.steel,[x,1.107,.34],[1.93,.061,1.045]);
  box(m.black,[x,2.103,.089],[2.008,.072,.116]);
  box(m.steel,[x,2.269,.071],[.904,.236,.094]);
  lettering(m.night,[x,2.265,.019],'Luneurs',.695,.134);
  for (const s of both) {
    box(m.black,[x+.387*s,2.256,.082],[.052,.306,.124]);
    box(m.steel,[x+.932*s,1.628,.089],[.041,.982,.047]);
  }
  for (let i=0;i<4;i++) shaft(m.linen,[x+.606+i*.068,1.256,.461],.044,.241,.033,8);
  box(m.black,[x-.671,1.237,.472],[.326,.194,.121]);
  lettering(m.linen,[x-.671,1.245,.409],'ICE CREAM',.269,.047);

  // Stainless pozzetti. A few lids are off for service, with rolled rims
  // and hand-scooped gelato beneath the low glass guard.
  const v=2.382;
  box(m.black,[x,.093,v],[2.191,.186,.696]);
  box(m.steel,[x,.567,v],[2.288,.844,.769]);
  box(m.silver,[x,.974,v],[2.33,.065,.812]);
  for (const s of both) {
    box(m.black,[x+s*1.139,.555,v],[.042,.821,.797]);
    box(m.steel,[x+s*.45,.564,v+.401],[.059,.238,.055]);
    box(m.brass,[x+s*.45,.658,v+.393],[.077,.055,.082]);
  }
  box(m.steel,[x,.554,v+.431],[1.027,.223,.029]);
  lettering(m.black,[x,.556,v+.451],'Luneurs',.752,.154,Math.PI);
  for (let j=0;j<2;j++) for (let i=0;i<5;i++) {
    const a=x+(i-2)*.414, b=v+(j-.5)*.356, id=i+5*j;
    shaft(m.black,[a,1.022,b],.15,.036,.148,12);
    shaft(m.steel,[a,1.042,b],.136,.015,.132,12);
    if (id===1||id===4||id===8) {
      const lid=new THREE.SphereGeometry(1,10,4,0,2*Math.PI,0,east);
      put(lid.scale(.13,.038,.13),m.steel,[a,1.048,b]);
      shaft(m.black,[a,1.095,b],.024,.036);
      continue;
    }
    const flavour=[m.blush,m.crumb,m.walnut,m.linen,m.ochre,m.crust][id%6];
    disk(flavour,[a,1.05,b],.122,12);
    for (const s of both) {
      const scoop=new THREE.SphereGeometry(1,7,4,0,2*Math.PI,0,east);
      put(scoop.scale(.059,.032,.097),flavour,[a+s*.047,1.052,b],s*.283);
    }
  }
  k.quad(m.glass,[x-1.11,1.013,v+.385],[x+1.11,1.013,v+.385],[x+1.11,1.344,v+.385],[x-1.11,1.344,v+.385]);
  k.quad(m.glass,[x-1.11,1.344,v+.385],[x+1.11,1.344,v+.385],[x+1.11,1.344,v-.085],[x-1.11,1.344,v-.085]);
  for (const s of both) box(m.steel,[x+s*1.097,1.179,v+.381],[.037,.385,.046]);
  box(m.black,[x,1.353,v+.378],[2.255,.027,.037]);
  box(m.bulb,[x,1.334,v+.343],[2.147,.016,.022]);
}

function till(k: Bakery) {
  const {m,box,shaft,rod,lettering,put}=k;
  const x=-2.319,v=8.733;
  box(m.night,[x,.096,v],[.697,.186,1.859]);
  box(m.steel,[x,.547,v],[.718,.77,1.862]);
  box(m.ply,[x,.922,v],[.808,.059,1.909]);
  for (const v0 of [8.137,8.718,9.299]) {
    box(m.walnut,[x+.368,.509,v0],[.047,.612,.526]);
    box(m.ply,[x+.417,.704,v0],[.071,.048,.173]);
  }
  box(m.black,[x,.966,v],[.259,.034,.235]);
  rod(m.steel,[x,.963,v],[x,1.146,v],.058);
  put(new THREE.BoxGeometry(.39,.269,.038).rotateX(-.16),m.black,[x,1.218,v],east);
  put(new THREE.BoxGeometry(.369,.251,.029).rotateX(-.16),m.silver,[x+.01,1.218,v],east);
  for (let i=0;i<3;i++) shaft(m.linen,[x,1.097,v+.39+i*.139],.052,.298,.041,8);
  box(m.brass,[x+.016,1.002,v-.565],[.216,.096,.277]);
  box(m.night,[x+.018,1.05,v-.565],[.194,.014,.264]);
  // The hanging menu has only headings visible from the aisle.
  for (const [j,title] of ['COFFEE','FRESH JUICE','MILKSHAKE','ICE CREAM'].entries()) {
    const z=3.978+j*1.42;
    box(m.black,[-2.811,2.625,z],[.064,.589,1.276]);
    box(m.linen,[-2.769,2.617,z],[.028,.534,1.235]);
    lettering(m.night,[-2.751,2.75,z],title,title.length*.075,.091,east);
    for (const s of both) {
      rod(m.black,[-2.818,2.914,z+.421*s],[-2.818,3.877,z+.421*s],.017);
      for (let i=0;i<3;i++) {
        box(m.slate,[-2.751,2.602-i*.072,z+.292*s],[.015,.012,.353+i*.023]);
      }
    }
  }
}

export function counters(k: Bakery) {
  showcase(k,-2.699,1.072,1.857,0,true);
  showcase(k,-2.317,5.528,4.461,east);
  gelato(k);
  till(k);
  const { m, box }=k;
  box(m.walnut,[-2.344,.469,2.313],[.66,.938,1.681]);
  box(m.ply,[-2.344,.951,2.313],[.7,.049,1.723]);
  for(const v of [1.944,2.449,2.838]) pastry(k,[-2.343,.975,v],-.187,true);
}
