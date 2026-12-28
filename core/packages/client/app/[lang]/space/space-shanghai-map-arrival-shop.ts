import * as THREE from 'three';
import { localFace, onFace } from './space-shanghai-block';
import { at, ceiling, lobbyFloor as floor, type ArrivalKit } from './space-shanghai-map-arrival-kit';
import { teaRoom } from './space-shanghai-map-arrival-tea';

// Museum shop, viewed from the public stair. The glazing, main aisle,
// parallel light slots and white plinths follow the museum's shop photos.
function shopFront(k:ArrivalKit) {
  const {m,pane,box,slab,track,label}=k;
  const d=17.234,soffit=5.088;
  slab(m.plaster,18.625,66.249,.312,17.354,soffit,6.299);
  slab(m.plaster,66.109,66.651,.318,8.312,floor,soffit+.026);
  slab(m.plaster,64.704,65.133,8.011,21.592,floor,ceiling);
  slab(m.plaster,65.112,66.149,8.012,8.276,floor,soffit+.027);
  for(const [a,b] of [[18.635,44.371],[49.571,64.714]]) {
    const n=Math.round((b-a)/1.44);
    pane(a,d,b,d,floor,soffit);
    for(let i=0;i<=n;i++) box(m.shadow,a+(b-a)*i/n,d,2.611,.046,.098,4.963);
    for(const h of [.195,5.042]) box(m.steel,(a+b)/2,d,h,b-a,.092,.087);
  }
  // The pocket doors are retracted. A clear aisle leads to the street.
  pane(44.358,d,49.584,d,3.178,soffit);
  box(m.steel,46.971,d,3.181,5.262,.158,.107);
  for (const u of [44.374,49.565]) box(m.steel,u,d+.045,1.68,.074,.089,3.077);
  for(const s of [-1,1]) {
    const u=46.971+s*2.74;
    box(m.dark,u,d+.021,3.741,.359,.096,.707);
    box(m.steel,u,d+.102,1.433,.038,.051,.839);
  }
  box(m.white,46.971,d+.054,3.743,5.191,.111,.707);
  label('MAP Shop',46.971,d+.113,3.733,Math.PI,2.756,.339);
  for(let j=0;j<27;j++) {
    const u=19.289+1.72*j;
    track(u,.676,u,16.874,soffit,6,j%4===1?.249:.163);
    if (j%2===1) track(u+.709,.691,u+.709,16.852,soffit,0,.039);
  }
}

function merchandise(k:ArrivalKit) {
  const {m,g,box,slab,drum,bar}=k;
  const paint=[m.teal,m.khaki,m.red,m.orange,m.blue,m.amber,m.shadow];
  // Four low drawer islands, unobstructed through the middle.
  for (const [j,[u,d,w,l]] of [[42.039,5.798,1.38,3.707],[42.039,11.511,1.38,4.271],
    [50.372,5.652,1.512,3.531],[50.372,11.429,1.512,4.472]].entries()) {
    box(m.shadow,u,d,.181,w-.156,l-.133,.089);
    box(m.white,u,d,.394,w,l,.358);
    box(m.grey,u,d,.578,w-.023,l-.026,.029);
    box(m.white,u,d,.728,w,l,.273);
    box(m.page,u,d,.875,w+.022,l+.049,.042);
    box(m.warm,u,d,.851,w-.078,l+.079,.026);
    for(let i=0;i<6;i++) {
      const z=d+(i-2.5)*l*.152,ink=paint[(i+3*j)%7],x=u+w*.254;
      const h=.089+[.03,.084,.061][i%3];
      // Closed linen-bound catalogues have contrasting spines and a small
      // printed field. The book stands in the second row lean back.
      box(ink,x,z,.899+h/2,.367,.277,h);
      box(m.page,x+.011,z-.012,.901+h/2,.353,.264,h-.022);
      box(m.page,x-.038,z,.902+h,.144,.098,.008);
      if(j<2) {
        const book=new THREE.BoxGeometry(.061,.381,.278).rotateZ(.236);
        g.add(book,ink,at(u-.243,z,1.089));
        box(m.white,u-.251,z,.939,.177,.289,.082);
        bar(m.steel,at(u-.16,z,.917),at(u-.305,z,1.12),.029,.023);
      } else if(i%2===0) {
        box(m.white,u-.264,z,.961,.43,.331,.131);
        drum(ink,u-.264,z,1.118,.069,.197,.103,10);
        drum(m.bronze,u-.264,z,1.224,.041,.031,.056,10);
        drum(ink,u-.264,z,1.244,.05,.027,.042,10);
      } else {
        drum(ink,u-.264,z,.954,.128,.112,.089,12);
        drum(m.page,u-.264,z,1.012,.101,.017,.107,12);
      }
      box(m.white,u-.56,z,.927,.073,.121,.063);
      box(m.shadow,u-.56,z,.961,.016,.069,.004);
    }
  }
  // Long lighted display on the café side, with a return facing the tea room.
  slab(m.white,38.971,39.32,3.411,12.841,floor,2.626);
  for(const y of [.533,1.022,1.511,2,2.489]) {
    box(m.white,39.449,8.131,y,.53,9.475,.066);
    box(m.warm,39.664,8.131,y-.039,.065,9.373,.021);
    if(y>2.2) continue;
    const r=Math.round((y-.53)/.489);
    for(let j=0;j<22;j++) {
      const d=3.779+j*.414,ink=paint[(r*5+j*4)%7],h=.16+.036*((j+3*r)%5);
      if((j+r)%4===0) {
        drum(ink,39.487,d,y+.127,.094,.189,.083,8);
        drum(m.page,39.487,d,y+.216,.084,.016,.078,8);
      } else {
        box(ink,39.479,d,y+.034+h/2,.199,.277,h);
        box(m.page,39.581,d,y+.034+h*.61,.009,.128,.087);
      }
    }
  }
  // The blue chair and black geometric objects are inside an open,
  // illuminated display frame in the museum's own photograph.
  const x=43.741,z=14.887;
  box(m.white,x,z,.213,1.678,1.677,.155);
  box(m.white,x,z,2.972,1.683,1.686,.078);
  for (const s of [-1,1]) {
    for(const t of [-1,1]) box(m.white,x+s*.804,z+t*.803,1.613,.071,.072,2.662);
    box(m.warm,x+s*.698,z,2.926,.043,1.372,.024);
    box(m.warm,x,z+s*.689,2.926,1.379,.043,.024);
  }
  box(m.blue,x,z,.719,.461,.464,.073);
  for (const s of [-1,1]) for(const t of [-1,1])
    box(m.blue,x+s*.192,z+t*.199,.505,.058,.056,.44);
  box(m.blue,x,z+.209,.944,.46,.06,.454);
  for (const y of [1.374,2.026]) box(m.dark,x,z,y,1.121,.993,.026);
  for(const s of [-1,1]) for(const t of [-1,1]) {
    const u=x+s*.499,d=z+t*.441;
    bar(m.steel,at(u,d,1.367),at(u,d,2.94),.012);
  }
  g.add(new THREE.ConeGeometry(.25,.353,16),m.recess,at(x,z,1.563));
  g.add(new THREE.IcosahedronGeometry(.214,1),m.dark,at(x,z,2.247));
  // Window mullion brace and low display beneath it.
  bar(m.white,at(48.358,.547,floor),at(49.807,.547,5.075),.236,.258);
  box(m.white,51.743,1.479,.541,3.506,.824,.812);
  for(let i=0;i<8;i++) {
    const x=50.284+i*.414;
    box(paint[(i+1)%7],x,1.415,1.098,.272,.092,.305);
    box(m.page,x,1.463,1.114,.202,.016,.208);
  }
}

function coffeeCounter(k:ArrivalKit) {
  const {m,g,slab,box,drum,label,bar}=k;
  const counter=25.918;
  // Two intersecting blue ribbons make a genuine triangular opening.
  // They do not carry any of the exhibition-specific artwork.
  // Looking from the visitor aisle, panel-local +X runs towards +d.
  const blade=(points:number[][],u:number,depth:number,mat:THREE.Material)=>{
    const shape=new THREE.Shape(points.map(([d,y])=>new THREE.Vector2(d,y)));
    const mesh=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
    onFace(g,localFace(u,0,-Math.PI/2),mesh,mat);
  };
  blade([[3.447,floor],[4.895,floor],[11.482,4.687],[10.279,4.937],[7.376,3.917]],23.714,.817,m.blue);
  blade([[4.713,4.236],[6.164,4.882],[12.697,floor],[11.396,floor],[7.081,2.977]],23.641,.588,m.blue);
  blade([[4.96,.279],[10.344,4.447],[10.998,4.64]],24.532,.013,m.teal);
  bar(m.steel,at(24.548,4.907,.171),at(24.548,11.482,4.684),.029,.037);
  slab(m.shadow,24.303,25.806,4.876,11.666,floor,.239);
  slab(m.grey,24.218,counter,4.794,11.709,.229,1.161);
  slab(m.steel,24.138,counter+.051,4.767,11.759,1.154,1.219);
  label('MANNER COFFEE',counter+.003,8.352,.732,-Math.PI/2,4.611,.321,m.bulbs,.027);
  // Espresso machine, twin grinders, cup stacks and a lit pastry case.
  box(m.steel,25.188,8.849,1.286,.711,1.37,.133);
  box(m.dark,25.015,8.849,1.513,.314,1.328,.496);
  box(m.steel,25.182,8.849,1.718,.682,1.387,.233);
  for(let i=0;i<3;i++) {
    const d=8.406+i*.427;
    drum(m.dark,25.348,d,1.565,.067,.133,.064);
    bar(m.dark,at(25.344,d,1.547),at(25.574,d+.043,1.536),.036,.036,true);
    drum(m.white,25.34,d,1.417,.065,.119,.049);
    for(let j=0;j<=2;j++) drum(m.page,25.231,d,1.895+.031*j,.064,.127,.045,10);
  }
  for(const d of [7.313,7.817]) {
    box(m.dark,25.083,d,1.451,.33,.269,.469);
    drum(m.steel,25.104,d,1.677,.123,.062);
    drum(m.walnut,25.104,d,1.855,.13,.297,.072);
    drum(m.dark,25.104,d,2.015,.143,.022);
  }
  slab(m.bronze,24.869,25.744,5.783,6.987,1.218,1.297);
  for (const u of [24.91,25.682]) for(const d of [5.801,6.942])
    box(m.bronze,u,d,1.483,.041,.038,.397);
  k.pane(25.682,5.8,25.682,6.94,1.293,1.677);
  box(m.warm,25.319,6.378,1.682,.791,1.197,.04);
  for (let j=0;j<4;j++) drum(j%2?m.amber:m.khaki,25.367,6.012+j*.247,1.361,.092,.13,.115,9);
  for (let i=0;i<8;i++) drum(m.page,25.479,10.326,1.294+i*.026,.069,.148,.045,12);
  box(m.shadow,25.506,10.923,1.341,.245,.25,.242);
  box(m.dark,25.516,10.931,1.534,.112,.417,.267);
  // A pair of pins carries the sign from the cut edge of the folded panel.
  for(const d of [5.341,5.59]) bar(m.steel,at(24.18,d,3.947),at(24.598,d,3.947),.027);
  for(const s of [-1,1]) bar(m.bulbs,at(24.598,5.35,3.028),at(24.598,5.35+s*.49,3.947),.044);
  box(m.bulbs,24.598,5.35,3.948,.043,1.04,.043);
  box(m.blue,24.643,5.35,3.581,.115,.975,.294);
  label('MANNER',24.701,5.35,3.58,-Math.PI/2,.863,.163,m.bulbs,.014);
}

function stoneTables(k:ArrivalKit) {
  const {g,m,box,drum}=k;
  // Uneven polygonal edges distinguish the black stone tables from the
  // round steel tables by the window. Each stool has its own hewn profile.
  for(const [u,d,angle] of [[30.117,8.529,-.088],[34.937,13.302,.173]]) {
    const pos=(x:number,z:number):[number,number]=>[u+x*Math.cos(angle)-z*Math.sin(angle),-(d+x*Math.sin(angle)+z*Math.cos(angle))];
    const top=[[-2.076,-.326],[-1.862,-.663],[-.699,-.882],[1.032,-.761],[1.873,-.49],
      [2.033,.14],[1.584,.629],[.59,.797],[-.817,.642],[-1.802,.554]].map(([x,z])=>pos(x,z));
    g.extrude({points:top},.771,.115,m.basalt);
    g.extrude({points:top.map(([x,z])=>[u+.651*(x-u),-d+.641*(z+d)])},floor,.64,m.recess);
    for(let i=0;i<10;i++) {
      const a=i*Math.PI*.2,x=2.476*Math.cos(a),z=1.212*Math.sin(a);
      const ring=Array.from({length:8},(_,j)=>{
        const b=.785398*j+.278*i,r=.322+.039*Math.sin(i*4.14+j*5.317);
        return pos(x+Math.cos(b)*r,z+Math.sin(b)*r);
      });
      g.extrude({points:ring},floor,.451+i%3*.007,m.grey);
    }
    for (const s of [-1,1]) {
      const [x,z]=pos(s*.771,s*.376);
      drum(m.page,x,-z,.963,.073,.156,.049,16);
      drum(m.walnut,x,-z,1.042,.065,.007,.065,16);
      drum(m.khaki,x,-z,1.047,.041,.006,.041,14);
      box(m.blue,x+.237,-z,.9,.177,.266,.026);
    }
  }
  for(const u of [31.389,34.017,36.644]) {
    const d=2.461;
    drum(m.steel,u,d,.182,.246,.092,.279,16);
    drum(m.steel,u,d,.529,.047,.664,.052,10);
    drum(m.steel,u,d,.874,.432,.048,.432,24);
    drum(m.grey,u,d,.903,.428,.014,.428,24);
    for(const s of [-1,1]) {
      const x=u+s*.681;
      drum(m.shadow,x,d,.372,.055,.469,.093,10);
      drum(m.recess,x,d,.617,.251,.071,.21,14);
      drum(m.steel,x,d,.165,.216,.053,.224,12);
    }
  }
}

export function museumStore(k:ArrivalKit) {
  shopFront(k);
  merchandise(k);
  coffeeCounter(k);
  stoneTables(k);
  teaRoom(k);
}
