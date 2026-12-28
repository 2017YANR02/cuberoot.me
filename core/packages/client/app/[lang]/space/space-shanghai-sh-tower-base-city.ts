import * as THREE from 'three';
import { panel, type Face } from './space-shanghai-block';
import { section } from './space-shanghai-tower-layout';
import { displayFace, exhibit, legend, plate, type Finish, type Gallery } from './space-shanghai-sh-tower-base-kit';
import jinmao from './space-shanghai-jinmao-tiers.json';

// A flat graphic built from the local landmark cross-sections. Its width and
// vertical scale are independently adjusted for the panoramic LED display.
// This is linework on the exhibit itself, never a second surrounding city.
type Landmark = 'tower'|'jinmao'|'swfc'|'pearl';
export function profile(k:Gallery, f:Face, name:Landmark, x:number, y:number, height:number, d:number, ink:Finish) {
  const q=k.q, scale=height/({tower:632,jinmao:420.5,swfc:492,pearl:468}[name]);
  const p=(u:number,v:number,z=0)=>f(x+u*scale,y+v*scale,d+z);
  const slab=(lo:number,hi:number,w:number,z=0,tone:Finish=ink)=>{
    q[tone].quad(p(-w,lo,z),p(w,lo,z),p(w,hi,z),p(-w,hi,z));
  };
  if(name==='tower') {
    let left=0,right=0;
    for(let j=0;j<=20;j++) {
      const ys=632*j/20;
      const line=section(ys).map(([a,b])=>.23*a+.973*b);
      const a=Math.min(...line),b=Math.max(...line);
      if(j) {
        q[ink].quad(p(left,ys-31.6),p(right,ys-31.6),p(b,ys),p(a,ys));
        const u=(j-1)/20,v=j/20;
        const s=left+(right-left)*(.25+.404*u),t=a+(b-a)*(.25+.404*v);
        q.gold.quad(p(s,ys-31.6,.002),p(s+5,ys-31.6,.002),p(t+5,ys,.002),p(t,ys,.002));
      }
      left=a;right=b;
    }
  } else if(name==='swfc') {
    q[ink].quad(p(-42,0),p(42,0),p(31,434),p(-31,434));
    for(const sign of [-1,1]) {
      const a=sign===-1?-31:13.86,b=sign===-1?-13.86:31;
      const c=sign===-1?-29:20,e=sign===-1?-20:29;
      q[ink].quad(p(a,434),p(b,434),p(e,474),p(c,474));
    }
    slab(474,492,29);
    q.gold.triangle(p(-42,0,.003),p(-37,0,.003),p(31,416,.003));
  } else if(name==='jinmao') {
    slab(0,347,15);
    for(const tier of jinmao.tiers) {
      const [a,b]=tier.y;
      const span=Math.max(...tier.base.map(([u,v])=>Math.abs(.23*u+.973*v)));
      slab(a,b,span,.001);
      slab(b-2,b,span+1.6,.003,'gold');
    }
    slab(346,381,9,.004);
    slab(379,420.5,2.21,.005);
  } else {
    slab(0,355,12);
    slab(355,468,2.65);
    for(const side of [-1,1]) {
      q[ink].quad(p(side*39-3,0),p(side*39+3,0),p(side*6+3,116),p(side*6-3,116));
    }
    for(const [h,r] of [[93,25],[279,22.5],[350,8.3]]) {
      for(let j=0;j<16;j++) {
        const v=(a:number)=>p(Math.cos(a)*r,h+Math.sin(a)*r,.0018);
        q[ink].triangle(p(0,h,.0018),v(j*Math.PI/8),v((j+1)*Math.PI/8));
      }
    }
  }
}

function skyline(k:Gallery) {
  const {g,q,m}=k, f=exhibit(12.231,-1,.132);
  panel(g,f,[9.173,2.89,.26],[0,1.928,.062],m.ink);
  for(const [i,tone] of (['indigo','blue','milk','pink','indigo'] as Finish[]).entries()) {
    const ys=[.885,1.204,1.637,2.174,2.573,2.972];
    plate(q[tone],f,-4.336,ys[i],4.336,ys[i+1],.203);
  }
  const screenX=(x:number,z:number)=>(.23*(x-77)+.973*(z-1600))*.00562;
  // Restrict the background to actual mapped footprints in this view.
  // Project all vertices of each parcel instead of inventing equal bays.
  const ref=[
    135635393,164957792,164968674,164968799,164970992,165170316,166602811,
    375966620,423304682,446935273,446935274,447130387,447130389,113520430,
    135840678,164901925,164971463,164972436,166126953,166126958,499430061,
    499430063,525709287,1274074066,
  ];
  for(const [i,id] of ref.entries()) {
    const parcel=k.lots.get('way/'+id);
    if(!parcel?.height)continue;
    const u=parcel.points.map(([x,z])=>screenX(x,z));
    const l=Math.min(...u),r=Math.max(...u);
    if(l< -4.3||r>4.3)continue;
    const h=1.213+parcel.height*.002385,d=.208+i*.00132;
    plate(i%3?q.indigo:q.silver,f,l,1.21,r,h,d);
    plate(q.gold,f,l,1.214,l+.006,h,d+.00076);
    for(let j=0;j<6;j++){
      const y=1.218+(h-1.23)*(j+1)/7;
      plate(j%3?q.pink:q.milk,f,l+.01,y,r-.01,y+.006,d+.0007);
    }
  }
  for(const [name,x,z,h] of [['pearl',-365,1281,468],['jinmao',218,1796,420.5],
    ['swfc',371,1871,492],['tower',206.4,1986.6,632]] as [Landmark,number,number,number][]) {
    profile(k,f,name,screenX(x,z),1.21,h*.002385,.249,'felt');
  }
  for(let i=0;i<4;i++){
    const path=Array.from({length:60},(_,j)=>f(-4.325+8.65*j/59,1.006+i*.037+.036*Math.cos(j*.19+i*.71),.221));
    q[i===2?'milk':'blue'].chain(path,.009);
  }
  legend(k,f,'2026',3.694,2.714,.209,.586,.152,'light');
}

// Two early 1934 records precede the modern group. These display cards
// enlarge the two small Art Deco elevations to the same local scale.
function earlyHeights(k:Gallery) {
  const {g,q,m}=k;
  for(const [i,top] of [76.7,83.8].entries()){
    const f=displayFace(i?37.23:35.55,.134,1.797);
    panel(g,f,[1.797,.839,.102],[0,1.592,.031],m.felt);
    const ys=i?[0,48,57,64,70,76,top]:[0,13,36,43,50,57,63,70,top];
    const widths=i?[43,34,28,22,18,11]:[60,56,53,49,46,36,24,11];
    for(const [j,w] of widths.entries()) {
      const lo=1.247+ys[j]*.00824,hi=1.247+ys[j+1]*.00824;
      const l=-.463-w*.00412,r=-.463+w*.00412;
      plate(i?q.brick:q.alabaster,f,l,lo,r,hi,.112);
      plate(q.gold,f,l-.011,hi-.009,r+.011,hi,.123);
      for(let x=l+.027;x<r-.011;x+=i?.045:.058)plate(q.ink,f,x,lo+.006,x+.012,hi-.013,.132);
    }
    legend(k,f,top+' m',.287,1.692,.138,.69,.144,'yellow');
    legend(k,f,'1934',.287,1.486,.138,.401,.094);
  }
}

// The scale line shows the three supertall profiles again here, compared at
// one height scale rather than projected against their measured footprints.
function construction(k:Gallery) {
  const {g,m,q}=k;
  const models:[Landmark,number][]=[['jinmao',420.5],['swfc',492],['tower',632]];
  for (const [i,[tower,h]] of models.entries()){
    const f=displayFace(40.4+i*3.34,.112,3.189);
    panel(g,f,[3.189,.843,.084],[0,1.594,.032],m.ink);
    for(let j=0;j<5;j++){
      const y=1.236+j*.172;
      plate(q.silver,f,-1.477,y,1.478,y+.006,.086);
    }
    profile(k,f,tower,-.744,1.237,h*.00112,.104,'milk');
    legend(k,f,tower==='jinmao'?'420.5 m':tower==='swfc'?'492 m':'632 m',.433,1.713,.132,.692,.139,'yellow');
    legend(k,f,tower==='jinmao'?'JIN MAO':tower==='swfc'?'SWFC':'SHANGHAI TOWER',.453,1.511,.135,
      tower==='tower'?1.182:.65,.079,'milk');
    for(let j=0;j<13;j++)plate(q.light,f,-1.381,1.246+j*.054,-1.381+(j%3?.043:.086),1.253+j*.054,.105);
  }
  for(let i=0;i<5;i++){
    const f=displayFace(50.548+i*3.449,.096,3.584);
    panel(g,f,[3.584,.864,.079],[0,1.589,.015],m.felt);
    for(const u of [-1.701,1.701])panel(g,f,[.019,.841,.091],[u,1.589,.076],m.gold);
    for(const y of [1.213,1.983])panel(g,f,[3.492,.019,.149],[0,y,.11],m.alabaster);
    if(i===0) {
      // Folded curtain-wall samples with stand-off brackets.
      for(let j=0;j<7;j++) {
        const u=(j-3)*.404;
        q.indigo.quad(f(u-.19,1.259,.163),f(u+.147,1.259,.14),f(u+.19,1.923,.149),f(u-.174,1.923,.191));
        q.silver.strut(f(u-.161,1.233,.172),f(u-.127,1.948,.199),.028);
        for(const y of [1.31,1.86])q.silver.strut(f(u,y,.072),f(u,y,.18),.043,6);
      }
    }else if(i===1){
      const cable=Array.from({length:13},(_,j)=>f((j-6)*.234,1.759+.169*Math.cos(j*Math.PI/6),.183));
      q.gold.chain(cable,.014,6);
      for(const [j,p] of cable.entries())q.silver.strut(p,f((j-6)*.234,1.242,.166),.011);
      q.alabaster.strut(f(-1.469,1.266,.179),f(1.469,1.266,.179),.039);
    }else if(i===2){
      // Cutaway disc and alternating pole pairs in the damper section.
      const pos=(j:number,r:number,d:number)=>f(-.692+Math.cos(j*Math.PI/12)*r,1.603+Math.sin(j*Math.PI/12)*r,d);
      for(let j=0;j<24;j++){
        q.gold.quad(pos(j,.172,.19),pos(j,.341,.19),pos(j+1,.341,.19),pos(j+1,.172,.19));
        q[j%2?'red':'blue'].quad(pos(j,.074,.185),pos(j,.162,.185),pos(j+.95,.162,.185),pos(j+.95,.074,.185));
      }
      for(let j=0;j<5;j++)panel(g,f,[.852,.054,.132],[.616,1.324+j*.13,.12],j%2?m.silver:m.gold);
    }else{
      for(let j=0;j<5;j++) {
        const u=(j-2)*.631;
        if(i===3){
          panel(g,f,[.409,.536,.042],[u,1.612,.094],m.gold);
          plate(q.white,f,u-.177,1.373,u+.177,1.855,.12);
          for(let r=0;r<4;r++)plate(q.silver,f,u-.107,1.469+r*.043,u+.107,1.477+r*.043,.123);
          plate(q.gold,f,u-.05,1.741,u+.05,1.783,.124);
        }else{
          panel(g,f,[.351,.103,.283],[u,1.289,.181],m.ink);
          const attrib=j%2?m.gold:m.silver;
          g.add(new THREE.CylinderGeometry(.088,.071,.218,8),attrib,f(u,1.436,.192));
          g.add(new THREE.CylinderGeometry(.139,.052,.239,12,1,true),attrib,f(u,1.646,.192));
          g.add(new THREE.TorusGeometry(.127,.013,5,12).rotateX(Math.PI/2),m.gold,f(u,1.755,.192));
        }
      }
    }
    for(let j=-1;j<=1;j++){
      const u=1.124*j;
      plate(q.case,f,u-.551,1.23,u+.551,1.97,.365);
    }
  }
}
export function galleryCity(k:Gallery) {
  skyline(k);
  earlyHeights(k);
  construction(k);
}
