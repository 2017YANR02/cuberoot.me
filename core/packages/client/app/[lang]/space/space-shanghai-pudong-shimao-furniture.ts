import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { office as y, pi, range, sides, type Frame, type Tower } from './space-shanghai-pudong-shimao-kit';
import { rounded } from './space-shanghai-pudong-shimao-interiors';

export function chair(k: Tower, f: Frame, leather=false) {
  const {m}=k;
  const base=leather?m.steel:m.frame, fabric=leather?m.ivory:m.dark;
  // Local positive z is the back of the chair.
  f.floor(fabric,rounded(0,0,.502,.468,.079,2),y+.414,y+.481);
  f.round(base,0,y+.253,0,.046,.345,.033,7);
  for(let i=0;i<5;i++) {
    const t=f.sub(0,0,i*2*pi/5);
    t.rod(base,[0,y+.137,0],[.296,y+.064,0],.042,4);
    t.box(m.dark,.29,y+.04,0,.066,.078,.051);
  }
  const high=leather?1.027:.912;
  for(const s of sides) {
    f.rod(base,[s*.209,y+.461,.16],[s*.237,y+.675,.157],.023,4);
    f.box(fabric,s*.236,y+.679,.024,.044,.041,.314);
  }
  const points=range(7).map(i=>{
    const x=(i-3)/3;
    return [f.f(.211*x,y+.463,.233-.079*x*x),f.f(.228*x,y+high,.322-.083*x*x),
      f.f(.211*x,y+.463,.195-.079*x*x),f.f(.228*x,y+high,.282-.083*x*x)];
  });
  for(let i=0;i<6;i++) {
    const a=points[i],b=points[i+1];
    fabric.quad(b[0],b[1],a[1],a[0]);
    fabric.quad(a[2],a[3],b[3],b[2]);
    fabric.quad(a[1],b[1],b[3],a[3]);
  }
  const a=points[0],b=points[6];
  fabric.quad(a[0],a[1],a[3],a[2]);
  fabric.quad(b[2],b[3],b[1],b[0]);
}

function teaSeat(k: Tower,f: Frame) {
  const {m}=k;
  const rail: Vec3[]=[], top: Vec3[]=[];
  f.floor(m.walnut,rounded(0,0,.48,.464,.074,2),y+.416,y+.467);
  f.floor(m.oak,rounded(0,-.008,.415,.392,.058,2),y+.463,y+.476);
  for(const s of sides) {
    for(const t of sides) f.rod(m.walnut,[.222*s,y,.217*t],[.199*s,y+.424,.186*t],.041,5);
    f.rod(m.walnut,[-.211,y+.204,.213*s],[.211,y+.204,.213*s],.023,5);
    f.rod(m.walnut,[.21*s,y+.216,-.215],[.21*s,y+.216,.215],.023,5);
    f.rod(m.walnut,[.209*s,y+.428,.193],[.217*s,y+.838,.169],.035,6);
    f.rod(m.walnut,[.199*s,y+.428,-.16],[.246*s,y+.699,-.116],.034,6);
  }
  for(let j=0;j<=10;j++) {
    const a=-.57+j*(pi+1.14)/10;
    rail.push(f.f(.281*Math.cos(a),y+.769+.114*Math.sin(a),.243*Math.sin(a)+.014));
    top.push(f.f(.247*Math.cos(a),y+.745+.113*Math.sin(a),.216*Math.sin(a)+.014));
  }
  m.walnut.chain(rail,.048,6);
  m.oak.chain(top,.013,4);
  f.box(m.walnut,0,y+.647,.226,.139,.384,.028);
  f.box(m.bronze,0,y+.806,.244,.083,.011,.012);
}

function teaSet(k: Tower,f: Frame) {
  const {m}=k, top=y+.804;
  f.floor(m.walnut,rounded(0,0,.68,.435,.047,2),top,top+.038);
  for(let i=0;i<10;i++) f.box(m.dark,-.272+i*.06,top+.041,0,.007,.009,.357);
  f.round(m.white,-.125,top+.097,-.067,.066,.114,.098,13);
  f.round(m.ivory,-.125,top+.161,-.067,.092,.025,.053,12);
  f.round(m.bronze,-.125,top+.189,-.067,.024,.032,.018,9);
  f.rod(m.white,[-.058,top+.083,-.064],[.018,top+.172,-.061],.042,7);
  m.ivory.chain(range(8).map(i=>f.f(-.201-.067*Math.sin(i*pi/7),
    top+.108+.053*Math.cos(i*pi/7),-.067)),.017,5);
  for(const [x,z] of [[-.213,.113],[.017,.093],[.161,.114],[.219,-.091]]) {
    f.round(m.ivory,x,top+.048,z,.062,.011,.069);
    f.round(m.white,x,top+.074,z,.031,.049,.047);
    f.round(m.walnut,x,top+.099,z,.041,.003,.042);
  }
  f.round(m.bronze,.81,top+.035,.044,.064,.071,.055);
  f.round(m.gold,.81,top+.08,.044,.06,.023,.033);
  f.round(m.bronze,.81,top+.116,.044,.013,.051);
}

export function teaTable(k: Tower,f: Frame) {
  const {m}=k;
  // A variable-width timber slab, kept flat on top for the tea service.
  const top: Plan=[];
  for(let i=0;i<=12;i++) top.push([-1.317+i*.219,-.469+.032*Math.sin(i*.918)]);
  for(let i=12;i>=0;i--) top.push([-1.317+i*.219,.461+.024*Math.sin(1.261*i)-.018*Math.cos(i*.384)]);
  f.floor(m.walnut,top,y+.703,y+.805);
  for(const x of [-.927,.927]) {
    f.box(m.frame,x,y+.388,0,.056,.704,.63);
    f.box(m.walnut,x,y+.037,0,.144,.076,.729);
  }
  f.box(m.walnut,0,y+.376,0,1.893,.104,.073);
  for(const s of sides) for (const t of sides)
    teaSeat(k,f.sub(s*.581,t*.864,(t>0?0:pi)-s*t*.067));
  teaSet(k,f.sub(-.245,0));
}

export function desks(k: Tower,f: Frame) {
  const {m}=k;
  for(const s of sides) {
    const t=f.sub(0,0,s===1?0:pi);
    t.box(m.oak,0,y+.728,.379,4.245,.062,.702);
    t.box(m.steel,0,y+.634,.333,4.115,.09,.07);
    for (const x of [-2.02,2.02]) t.rod(m.white,[x,y,.711],[x*.962,y+.712,.56],.069,4);
    t.box(m.frame,0,y+.568,.036,3.814,.093,.098);
    for(const i of [-1,0,1]) {
      const seat=t.sub(i*1.424,0);
      if(s===1) seat.box(m.ivory,0,y+.919,0,1.376,.374,.035);
      seat.box(m.steel,0,y+.761,.245,.228,.027,.158);
      seat.box(m.steel,0,y+.876,.219,.052,.245,.045);
      seat.box(m.frame,0,y+1.131,.191,.566,.369,.042);
      seat.box(m.dark,0,y+1.136,.217,.517,.303,.014);
      seat.box(m.frame,0,y+.768,.528,.411,.026,.146);
      seat.box(m.ivory,.273,y+.774,.54,.069,.028,.105);
      chair(k,seat.sub(.04,1.133,.111*(i+s)));
    }
  }
}

export function executiveDesk(k: Tower, f: Frame) {
  const {m}=k;
  f.floor(m.oak,rounded(0,0,2.171,.893,.067,3),y+.715,y+.761);
  for(const s of sides) {
    for(const t of sides) f.rod(m.frame,[s*.955,y,t*.381],[s*.937,y+.719,t*.116],.064,4);
    f.rod(m.frame,[s*.94,y+.662,-.319],[s*.94,y+.662,.319],.047,4);
    chair(k,f.sub(s*.513,-.861,pi+.14*s));
  }
  chair(k,f.sub(.094,1.008,.044),true);
  f.box(m.steel,.168,y+.769,.073,.414,.019,.287);
  f.box(m.mat,.168,y+.781,.093,.308,.012,.132);
  const a=f.f(-.042,y+.768,-.065),b=f.f(.378,y+.768,-.065);
  const c=f.f(.378,y+1.061,-.133),d=f.f(-.042,y+1.061,-.133);
  const back=[a,b,c,d].map(([x,h,z]):Vec3=>{
    const p=f.f(0,0,-.014), q=f.f(0,0,0);
    return [x+p[0]-q[0],h,z+p[2]-q[2]];
  });
  m.frame.quad(b,c,d,a);
  m.bevel.quad(back[0],back[3],back[2],back[1]);
  const lid=[a,b,c,d];
  for(let i=0;i<4;i++) m.bevel.quad(lid[i],lid[(i+1)%4],back[(i+1)%4],back[i]);
  f.round(m.frame,.783,y+.784,-.134,.116,.048);
  f.rod(m.frame,[.784,y+.79,-.132],[.851,y+1.219,-.088],.024);
  f.rod(m.frame,[.852,y+1.217,-.088],[.534,y+1.283,.041],.026);
  f.round(m.frame,.529,y+1.25,.047,.13,.129,.071);
  f.round(m.light,.529,y+1.182,.047,.103,.019);
  f.box(m.walnut,-.725,y+.798,.061,.276,.076,.186);
  for(let j=0;j<6;j++) {
    const x=-.805+(j%3)*.081,z=j<3?.025:.103;
    f.round(m.ivory,x,y+.878,z,.033,.096,.029,6);
  }
}
