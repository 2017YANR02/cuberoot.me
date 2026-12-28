import { front, localFace, type Plan } from './space-shanghai-block';
import { office, pair, pi, type CdbKit } from './space-shanghai-cdb-tower-kit';
import { areca, chair, downlight, lift, smallPlant, sofa } from './space-shanghai-cdb-tower-fittings';

const ceil = office+3.152;

// Two tapered banks enclose a through passage. Keep the openings to both
// curved window bays, as on the published standard storey.
function officeCore(k:CdbKit) {
  const {m,box,bar,slab}=k;
  for(const s of pair) {
    const shape:Plan = [[1.79*s,-8.11],[8.39*s,-8.11],[16.694*s,0],[8.39*s,8.11],[1.79*s,8.11]];
    slab(m.white,shape,office,ceil);
    for (const z of [-4.69,-1.573,1.573,4.69]) {
      lift(k,1.786*s,office,z,s*pi/2);
      downlight(k,1.116*s,ceil-.022,z,.106);
    }
    for (const t of pair) {
      const f=localFace(s*5.112,t*8.129,t===1?0:pi);
      bar(m.wood,f,0,office+1.572,.046,6.535,3.144,.161);
      bar(m.black,f,0,office+.096,.18,6.559,.177,.128);
      for(let i=-3;i<=3;i++)
        bar(m.bronze,f,i*.897,office+1.59,.141,.021,2.778,.026,false);
      bar(m.strip,f,0,office+2.995,.193,6.358,.045,.068,false);
      const a:[number,number]=[s*8.39,t*8.11], b:[number,number]=[s*16.694,0];
      const wing=s*t>0?front(b,a):front(a,b);
      bar(m.tan,wing,0,office+1.539,.026,11.544,3.053,.093,false);
      bar(m.black,wing,0,office+.063,.075,11.548,.119,.043,false);
      for (let i=-4;i<=4;i++) bar(m.bronze,wing,1.177*i,office+1.534,.089,.021,2.839,.036,false);
    }
  }
  for (const z of [-7.087,-3.544,0,3.544,7.087]) {
    box(m.lamp,0,ceil-.046,z,.459,.071,1.14);
    box(m.silver,0,ceil-.031,z,.527,.065,1.204);
  }
  for (const s of pair) {
    box(m.black,s*1.488,office+.004,0,.044,.009,16.95);
    box(m.flax,s*1.519,office+.005,0,.014,.01,16.99);
  }
}

function boardTable(k:CdbKit) {
  const {m,box,slab,bar}=k;
  const x=-5.605, z=-12.308;
  // A bowed walnut table, individual chairs, recessed cable trays and
  // credenza beneath the display. The central path to the glass stays free.
  const table:Plan=[[-3.1,-.672],[-2.24,-.844],[0,-.936],[2.24,-.844],[3.1,-.672],
    [3.1,.672],[2.24,.844],[0,.936],[-2.24,.844],[-3.1,.672]];
  slab(m.wood,table.map(([u,v])=>[x+u,z+v]),office+.676,office+.772);
  slab(m.bronze,table.map(([u,v])=>[x+u*.989,z+v*.974]),office+.644,office+.679);
  for (const s of pair) {
    box(m.wood,x+1.929*s,office+.334,z,.364,.669,1.184);
    box(m.bronze,x+1.929*s,office+.041,z,.501,.082,1.243);
    box(m.black,x+1.589*s,office+.779,z,1.145,.015,.16);
    box(m.silver,x+1.589*s,office+.791,z,1.035,.013,.091);
    for (const u of [-2.152,-.715,.715,2.152]) {
      const v=1.321-.052*Math.abs(u);
      chair(k,x+u,office,z+s*v,s===1?pi:0,m.seat);
      box(m.flax,x+u,office+.775,z+s*.55,.383,.011,.287);
      box(m.black,x+u+.237,office+.778,z+s*.536,.022,.014,.195);
      k.drum(m.silver,x+u-.293,office+.829,z+s*.362,.051,.123,.044,8);
    }
    chair(k,x+s*3.505,office,z,pi*s/2,m.black);
    box(m.bronze,x+s*1.38,ceil-.156,z,.019,.313,.022);
  }
  smallPlant(k,x,office+.78,z,.704);
  box(m.white,x,ceil-.036,z,6.962,.073,2.751);
  for (const side of pair) {
    box(m.bronze,x,ceil-.079,z+side*1.351,6.948,.029,.034);
    box(m.bronze,x+side*3.453,ceil-.079,z,.033,.028,2.663);
    box(m.lamp,x,ceil-.081,z+side*1.293,6.826,.019,.045);
  }
  box(m.bronze,x,ceil-.338,z,4.649,.096,.181);
  box(m.lamp,x,ceil-.392,z,4.576,.026,.137);
  const f=localFace(-5.212,-8.318,pi);
  bar(m.black,f,0,office+1.895,.071,2.723,1.553,.144);
  bar(m.seat,f,0,office+1.895,.162,2.624,1.472,.047,false);
  bar(m.wood,f,0,office+.379,.367,4.52,.703,.736);
  bar(m.tan,f,0,office+.749,.369,4.573,.051,.754);
  for (let j=-2; j<=2; j++) {
    bar(m.flax,f,.876*j,office+.383,.748,.837,.587,.034,false);
    bar(m.bronze,f,.876*j,office+.59,.777,.268,.03,.048,false);
  }
  smallPlant(k,-7.061,office+.776,-8.684,.977);
}

function windowLounge(k:CdbKit) {
  const {m,box,bar}=k;
  const x=5.844,z=-12.456;
  // A bound, light-coloured area rug marks the window seating group.
  const rug:Plan=[[-2.69,-1.56],[-2.504,-1.78],[2.504,-1.78],[2.69,-1.56],
    [2.69,1.56],[2.504,1.78],[-2.504,1.78],[-2.69,1.56]];
  k.slab(m.flax,rug.map(([u,v])=>[x+u,z+.82+v]),office-.001,office+.012);
  k.batch(m.rug).chain(rug.map(([u,v])=>[x+u*.957,office+.012,z+.82+v*.935]),.041,4,true,.005);
  sofa(k,x,office,-10.119,pi,3,m.flax);
  sofa(k,3.807,office,z+.254,-1.573,1,m.seat);
  sofa(k,7.86,office,z+.277,1.528,1,m.seat);
  box(m.wood,x,office+.389,z+.491,2.078,.091,1.032);
  for (const s of pair) {
    box(m.bronze,x+.771*s,office+.18,z+.49,.047,.351,.883);
    box(m.black,x+.771*s,office+.048,z+.492,.116,.066,.897);
    k.drum(m.white,x+.676*s,office+.492,z+.47,.089,.108,.059,9);
    k.drum(m.black,x+.676*s,office+.549,z+.47,.067,.009,.062,9);
    k.drum(m.flax,x+.676*s,office+.444,z+.47,.134,.024,.139,10);
  }
  smallPlant(k,x-.254,office+.443,z+.602,.712);
  const book=localFace(x+.207,z+.311,-.249);
  bar(m.red,book,0,office+.451,0,.298,.037,.217);
  bar(m.white,book,0,office+.458,0,.301,.014,.22);
  const f=localFace(5.513,-8.319,pi);
  bar(m.flax,f,0,office+1.586,.028,4.293,2.801,.144);
  for (let j=-2;j<=2;j++) {
    bar(m.wood,f,0,office+1.572+j*.606,.216,4.188,.067,.409);
    bar(m.strip,f,0,office+1.528+j*.606,.345,4.018,.022,.045,false);
  }
  for (const s of pair)
    bar(m.wood,f,s*2.106,office+1.583,.213,.109,2.793,.392);
  for(let r=0;r<4;r++) {
    const y=office+.402+r*.606;
    for(let j=0;j<11;j++) {
      const u=-1.84+1.942*(r%2)+j*.099;
      const h=.27+.044*((j+2*r)%5);
      bar([m.wood,m.black,m.tan,m.seat,m.red,m.flax][(2*r+j)%6],
        f,u,y+h/2,.256,.085,h,.246);
    }
    const [u,,v]=f(r%2===1?-1.19:1.17,0,.297);
    smallPlant(k,u,y,v,.791);
  }
  for(const s of pair)areca(k,s*11.664,office,-10.924,1.217,.84+s);
  const lx=x+1.965, lz=-10.153;
  k.drum(m.black,lx,office+.048,lz,.235,.089,.266);
  k.drum(m.bronze,lx,office+.793,lz,.018,1.526,.018,8);
  k.drum(m.flax,lx,office+1.614,lz,.205,.349,.291);
  k.drum(m.lamp,lx,office+1.441,lz,.243,.017,.243);
}

function workroom(k:CdbKit) {
  const {m,bar,box}=k;
  for (const s of pair) {
    const wing=localFace(s*15.511,0,s*pi/2);
    for (const t of pair) {
      const desk=localFace(s*18.963,-t*2.674,t===1?0:pi);
      bar(m.wood,desk,0,office+.736,0,3.413,.084,1.153);
      bar(m.flax,desk,0,office+.909,-.486,3.417,.355,.059);
      for (const j of pair) {
        const u=j*.837;
        bar(m.silver,desk,j*1.472,office+.352,0,.107,.711,.872);
        bar(m.dark,desk,u,office+.926,-.223,.114,.284,.119);
        bar(m.black,desk,u,office+1.158,-.218,.726,.412,.057);
        bar(m.seat,desk,u,office+1.159,-.183,.671,.372,.028,false);
        bar(m.black,desk,u,office+.792,.214,.492,.034,.216);
        const [x,,z]=desk(u,0,.93);
        chair(k,x,office,z,t===1?pi:0,m.black);
      }
      const [x,,z]=desk(0,0,-.091);
      smallPlant(k,x,office+.782,z,.59);
      bar(m.lamp,desk,0,ceil-.062,0,2.519,.116,.343);
      bar(m.grille,desk,0,ceil-.019,-.92,2.4,.031,.113);
    }
    bar(m.white,wing,0,ceil-.09,-4.216,16.18,.178,.337);
    sofa(k,s*4.793,office,10.092,0,3,m.seat);
    box(m.wood,s*4.798,office+.317,11.214,1.43,.124,.591);
    box(m.black,s*4.797,office+.147,11.212,.555,.291,.329);
    smallPlant(k,s*4.931,office+.387,11.214,.658);
    for (const z of [-9.14,-11.38,-13.86]) {
      for (const n of [2.234,5.252,8.255])
        downlight(k,s*n,ceil-.019,z,.093);
    }
    box(m.grille,s*5.523,ceil-.024,-9.569,6.002,.046,.243);
    for(let j=-2;j<=2;j++)
      box(m.white,s*5.523,ceil-.053,-9.569+j*.053,6.009,.018,.022);
    box(m.lamp,s*4.285,ceil-.054,10.983,4.533,.09,.138);
  }
}

export function cdbOffice(k:CdbKit) {
  officeCore(k);
  boardTable(k);
  windowLounge(k);
  workroom(k);
}
