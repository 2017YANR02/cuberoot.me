import * as THREE from 'three';
import { dining, east, grade, lobby, north, roof, sides, south, terrace, type Expo } from './space-shanghai-expo-center-kit';
import type { Vec3 } from './space-state';

// The Silver Hall is a 7,200 m² clear floor with operable partitions.
// Show the partitions pocketed and the retractable platform at the west.
function silverHall(k: Expo) {
  const {m,slab,box,pane}=k;
  const lo=-151.4, hi=-17.4, half=26.866;
  const top=lobby+17;
  slab(m.lining,lo,hi,-half,half,top+.66,.66);
  for (const s of sides) {
    const z=s*half;
    box(m.lining,(lo+hi)/2,10.335,z,hi-lo,17.106,.332);
    box(m.oak,(lo+hi)/2,4.356,z-.28*s,hi-lo,5.126,.345);
    for(let j=0;j<27;j++){
      const x=lo+(j+.5)*(hi-lo)/27,space=j%3===1;
      if (space) {
        box(m.metal,x,3.741,z-.519*s,3.217,3.855,.175);
        for(const a of sides) {
          box(m.walnut,x+a*.729,3.608,z-.619*s,1.406,3.58,.103);
          m.silver.strut([x+a*.161,2.611,z-.798*s],[x+a*.161,3.479,z-.798*s],.054);
        }
      }
      for(const y of [7.317,12.762,17.921]) {
        m.mesh.quad([x-2.366,y-.287,z-.284*s],[x+2.366,y-.287,z-.284*s],
          [x+2.366,y+.287,z-.284*s],[x-2.366,y+.287,z-.284*s]);
        m.white.quad([x-1.472,y-.408,z-.352*s],[x+1.472,y-.408,z-.352*s],
          [x+1.472,y-.309,z-.352*s],[x-1.472,y-.309,z-.352*s]);
      }
      m.silver.strut([x-2.444,lobby,z-.492*s],[x-2.444,top,z-.492*s],.143);
    }
  }
  for (let j=0;j<=20;j++) {
    const x=lo+(.36+j)*(hi-lo)/20.71;
    m.metal.strut([x,top-.327,-half],[x,top-.327,half],.334,4,.685);
    for(let i=0;i<8;i++){
      const z=(i-3.5)*6.597;
      m.white.quad([x-.109,top-.797,z-2.234],[x+.109,top-.797,z-2.234],
        [x+.109,top-.797,z+2.234],[x-.109,top-.797,z+2.234]);
    }
    if (j%5===0) {
      m.silver.strut([x,top-1.058,-half],[x,top-1.058,half],.251);
      for(let i=0;i<14;i++) {
        const z=-half+2*half*i/14;
        m.silver.strut([x,top-(i%2?.971:.41),z],[x,top-(i%2?.41:.971),z+2*half/14],.139);
      }
    }
  }
  for (let i=-4;i<=4;i++) {
    const z=i*5.911;
    m.metal.strut([lo,top-.411,z],[hi,top-.411,z],.17,4,.474);
    m.metal.strut([lo,lobby+.006,z],[hi,lobby+.006,z],.021);
  }
  box(m.louvre,lo,lobby+8.515,0,.744,17.042,2*half);
  const y=lobby+1.116;
  slab(m.oak,lo+.351,lo+9.031,-17.85,17.85,y,1.137);
  box(m.metal,lo+1.198,9.92,0,.951,13.888,32.492);
  box(m.recess,lo+1.693,10.153,0,.046,12.526,30.326);
  // Standby projection. Three pale wave traces align with the folds of
  // the absorbent panels, and the left and right speaker clusters hang
  // from a common rail above the platform.
  m.metal.strut([lo+4.561,17.095,-17.466],[lo+4.561,17.095,17.466],.431);
  for(const s of sides) {
    m.metal.strut([lo+4.561,17.101,16.79*s],[lo+4.561,top,16.79*s],.141);
    m.metal.strut([lo+4.561,12.172,16.79*s],[lo+4.561,17.102,16.79*s],.114);
    m.warm.strut([lo+1.79,3.901,15.459*s],[lo+1.79,16.481,15.459*s],.132);
  }
  pane(m.blue,east,-14.621,14.621,4.357,15.955,lo+1.734);
  for (const [i,ink] of [m.shell,m.silver,m.bronze].entries()) {
    const arc=(j:number,h:number):Vec3=>{
      const z=(j-18)*.81;
      const y=8.71+i*.932+1.453*Math.sin(z*.19+.76*i);
      return [lo+1.87+i*.06,y+h,z];
    };
    for(let j=0;j<36;j++) ink.quad(arc(j,0),arc(j,.29),arc(j+1,.29),arc(j+1,0));
  }
  for (const s of sides) {
    for(let j=0;j<7;j++){
      const x=lo+9.03+.358*j,top=y-j*.159;
      k.tread(m.oak,x,x+.358,s*14.577-1.311,s*14.577+1.311,top,top-lobby+.106);
    }
    for (let j=0;j<8;j++) {
      box(m.metal,lo+4.561,6.5+j*.776,s*16.791,1.281,.619,.842);
    }
    for(const x of [lo+44.65,lo+89.315]) {
      m.louvre.strut([x,lobby,s*26.241],[x,top,s*26.241],.908,4,1.249);
      m.bronze.strut([x,lobby+.009,s*26.014],[x,lobby+.009,s*.014],.034);
    }
  }
  // Passage between the lift core and the sliding partitions.
  slab(m.lining,hi,-7.22,-half,half,lobby+6.913,.446);
  box(m.lining,hi,13.582,0,.44,10.936,2*half);
  for (const [a,b] of [[-half,-15.17],[-11.072,11.072],[15.17,half]]) {
    box(m.stone,hi,4.987,(a+b)/2,.378,6.644,b-a);
    for(let z=a+.635;z<b;z+=1.122) {
      m.silver.strut([hi-.244,lobby,z],[hi-.244,8.192,z],.087);
    }
  }
  for (const s of sides) {
    const z=13.12*s;
    m.white.strut([hi,8.239,z],[-7.634,8.239,z],.223);
    for(const a of sides) {
      box(m.stone,-12.339,4.871,z+a*2.139,9.894,6.446,.198);
      box(m.walnut,hi-.267,4.97,z+a*1.826,.555,6.326,.368);
    }
    box(m.oak,hi-.263,7.154,z,.556,2.314,3.286);
    box(m.silver,hi-.547,5.928,z,.183,.121,3.316);
  }
  box(m.stone,-12.46,5.729,-29.203,9.891,7.881,5.911);
  box(m.stone,-12.46,5.741,29.203,9.893,7.878,5.906);
  pane(m.windows,east,-41.979,-27.978,10.406,28.136,-7.071,11,5,7,4);
}

// A second room looks north above the ballrooms. The public level plan
// locates the long 7F dining room behind the western river-facing glass.
function riverRoom(k:Expo) {
  const {m,box,drum,slab,pane,sign}=k;
  slab(m.floor,-121,-24,-48.854,-38.413,dining,.42);
  slab(m.shell,-121,-24,-48.823,-38.413,dining+4.596,.391);
  pane(m.glass,north,24,121,dining,dining+4.211,48.864);
  for (let i=0;i<=43;i++) {
    const x=-121+i*97/43;
    m.metal.strut([x,dining,-48.801],[x,dining+4.211,-48.801],.103,4,.181);
    if (i%4===0) {
      box(m.stone,x+.07,dining+2.101,-47.93,.45,4.25,.572);
      box(m.bronze,x+.07,dining+.122,-47.93,.49,.236,.61);
    }
  }
  box(m.oak,-72.495,dining+2.14,-38.331,97.11,4.302,.267);
  for (const x of [-120.761,-24.142]) box(m.walnut,x,dining+2.098,-43.716,.315,4.227,10.442);
  for (let i=0;i<19;i++) {
    const x=-117.419+i*4.947;
    box(m.walnut,x,dining+2.067,-38.653,.215,4.437,.337);
    box(m.bronze,x+.1,dining+2.102,-38.871,.037,4.144,.093);
    m.warm.strut([x,dining+4.13,-48.133],[x,dining+4.13,-38.822],.092);
    const z=-44.129;
    if(i===9)continue;
    drum(m.walnut,x,dining+.371,z,.159,.742,.43,8);
    drum(m.fabric,x,dining+.731,z,1.119,.119,1.131);
    drum(m.silver,x,dining+.816,z,.619,.054,.619);
    drum(m.bronze,x,dining+.963,z,.056,.271,.119,8);
    m.bronze.strut([x,dining+2.862,z],[x,dining+4.217,z],.035);
    drum(m.bronze,x,dining+2.764,z,.409,.171,.498,10);
    drum(m.white,x,dining+2.664,z,.395,.061,.41,10);
    for (let j=0;j<8;j++) {
      const t=j*Math.PI*.25+.172;
      const p=(r:number,y:number,d:number):Vec3=>[x+r*Math.cos(t)-d*Math.sin(t),dining+y,z+r*Math.sin(t)+d*Math.cos(t)];
      m.walnut.quad(p(1.57,0,-.236),p(1.57,.563,-.236),p(1.57,.563,.236),p(1.57,0,.236));
      m.walnut.quad(p(1.238,.014,-.17),p(1.238,.479,-.17),p(1.238,.479,.17),p(1.238,.014,.17));
      for (const s of sides) {
        const d=s*.236;
        m.walnut.quad(p(1.232,.498,d),p(1.625,.496,d),p(1.625,.414,d),p(1.232,.414,d));
      }
      m.fabric.quad(p(1.199,.507,-.244),p(1.622,.507,-.244),p(1.622,.507,.244),p(1.199,.507,.244));
      m.red.quad(p(1.569,.351,-.26),p(1.667,1.041,-.213),p(1.667,1.041,.213),p(1.569,.351,.26));
      m.white.quad(p(.746,.793,-.118),p(1.016,.793,-.118),p(1.016,.793,.118),p(.746,.793,.118));
    }
  }
  box(m.walnut,-72.942,dining+.485,-39.239,7.015,.956,1.208);
  box(m.floor,-72.942,dining+1.011,-39.239,7.095,.101,1.297);
  sign(m.bronze,north,'RIVER VIEW HALL',72.943,dining+2.508,38.503,4.396,.373);
  pane(m.windows,north,7,24,dining,roof-.4,48.868,8,2,9,6);
  pane(m.windows,north,24,121,dining+4.211,roof-.4,48.861,44,1,17,4);
  for(const y of [dining,dining+4.211,roof-.342]) {
    box(m.metal,-64,y,-48.975,114,.236,.51);
    m.silver.strut([-121,y+.092,-49.245],[-7,y+.092,-49.245],.087);
  }
}

function roofGarden(k:Expo) {
  const {m,box,slab,pane}=k;
  // Low folded roofs round two planted courts on the 5F extension.
  for (const [x0,x1,z0,z1] of [[-167,-159,-45,39],[-158.99,-131,-45,-34],
    [-158.99,-131,26,39],[-158.99,-131,-8,2],[-131,-121.42,-45,39]]) {
    const y=terrace+4.364;
    const mid=(z0+z1)/2;
    pane(m.windows,south,x0,x1,terrace,y,z1,Math.round((x1-x0)/1.726));
    pane(m.windows,north,-x1,-x0,terrace,y,-z0,Math.round((x1-x0)/1.726));
    for(const [u,v] of [[x0+.031,mid],[x1-.04,mid]]) {
      m.metal.quad([u,terrace,z0],[u,y,z0],[u,y,z1],[u,terrace,z1]);
      m.metal.triangle([u,y,z0],[u,y,z1],[u,y+.891,v]);
    }
    for(const z of [z0,z1]) {
      m.metal.quad([x0,y,z],[x1,y,z],[x1,y+.887,mid],[x0,y+.887,mid]);
      for(let u=x0+.58;u<x1;u+=2.185) m.silver.strut([u,y+.032,z],[u,y+.902,mid],.061);
    }
  }
  for(const z of [-21.45,14.121]){
    slab(m.shoots,-156.68,-132.615,z-10.99,z+10.94,terrace+.172,.17);
    box(m.metal,-147.153,terrace+.36,z,6.413,.689,10.243);
    box(m.clear,-147.154,terrace+.741,z,5.925,.141,9.839);
    for(const s of sides) box(m.leaf,-143.449,terrace+.461,z+8.052*s,15.991,.648,2.17);
  }
}

export function expoWest(k: Expo) {
  silverHall(k);
  riverRoom(k);
  roofGarden(k);
}

// Roof helipad, maintenance well over the theatre and four photovoltaic
// fields. The airfield ring lies just below the street-facing parapet.
export function expoRoof(k:Expo) {
  const {m,slab,box,drum,g}=k;
  const y=37.728;
  slab(m.lining,-121,-7,-48.94,42.49,y,.53);
  slab(m.lining,52,173.32,-44.6,43.702,y,.464);
  for (const [a,b,n,s] of [[-121,-7,-48.947,42.461],[52,173.32,-44.514,43.598],[-7,52,-43.498,42.542]]) {
    if(a!==-7)slab(m.mesh,a+.356,b-.356,n+.417,s-.422,y+.171,.173);
    for (const z of [n,s]){
      box(m.metal,(a+b)/2,38.56,z,b-a-.015,1.977,.222);
      box(m.silver,(a+b)/2,roof-.095,z,b-a-.031,.175,.521);
    }
  }
  for (const x of [-120.945,173.241]){
    const mid=x>0?-.419:-3.313;
    box(m.metal,x,38.651,mid,.221,2.046,x>0?88.044:91.395);
    box(m.silver,x,roof-.081,mid,.445,.153,x>0?88.132:91.439);
  }
  slab(m.lining,158,173.27,-44.518,43.563,39.579,1.162);
  for(const x of [-103.9,-80.15,-56.4,-32.65]) {
    box(m.metal,x,38.041,-3.12,22.497,.266,51.672);
    for(let j=0;j<15;j++) {
      const z=-27.224+j*3.441;
      m.pv.quad([x-10.996,38.592,z-1.621],[x+10.996,38.592,z-1.621],
        [x+10.996,38.205,z+1.621],[x-10.996,38.205,z+1.621]);
      for (let i=-3;i<=3;i++) {
        const u=x+i*3.625;
        m.silver.quad([u-.025,38.608,z-1.62],[u+.025,38.608,z-1.62],
          [u+.025,38.223,z+1.62],[u-.025,38.223,z+1.62]);
      }
    }
  }
  for(const [x,z,w,d] of [[-64,32.7,91,12.74],[-67,-39.83,79,9.508],[124,34.711,49,8.983],
    [126,-36.512,51,9.785],[73,-2,29,36.757]]) {
    box(m.louvre,x,38.67,z,w,1.632,d);
    box(m.metal,x,39.462,z,w+.249,.315,d+.171);
    for (const s of sides) box(m.silver,x,39.603,z+s*d*.5,w+.607,.185,.27);
    const n=Math.floor(w/8);
    for (let i=0;i<n;i++) {
      const u=x+w*((i+.5)/n-.5);
      g.add(new THREE.CircleGeometry(1.874,12).rotateX(-Math.PI/2),m.recess.material,[u,39.632,z]);
      for(let j=0;j<5;j++) {
        const a=j*1.257;
        const at=(t:number,r:number):Vec3=>[u+r*Math.cos(a+t),39.69,z+r*Math.sin(a+t)];
        m.metal.triangle(at(0,0),at(0,1.708),at(.626,1.647));
      }
    }
  }
  const cx=124,cz=-3.114;
  drum(m.metal,cx,38.29,cz,16.513,.822,16.645,56);
  drum(m.leaf,cx,38.753,cz,15.941,.138,15.954,56);
  for(const [inner,outer,part] of [[13.53,14.582,m.shell],[7.611,8.287,m.bronze]] as const){
    g.add(new THREE.RingGeometry(inner,outer,56).rotateX(-Math.PI/2),part.material,[cx,38.838,cz]);
  }
  for(const s of sides)box(m.shell,cx+s*2.613,38.853,cz,1.411,.058,10.174);
  box(m.shell,cx,38.858,cz,3.811,.055,1.464);
  for(let j=0;j<16;j++) {
    const a=j*Math.PI/8;
    box(m.warm,cx+15.672*Math.cos(a),38.943,cz+15.672*Math.sin(a),.33,.313,.315);
  }
  // Solid returns below the room and upper plant boxes. Keep them clear
  // of the public gallery and of the glass window to its north.
  box(m.louvre,-64,29.861,-37.598,113.447,14.379,1.438);
  box(m.metal,94.13,29.39,29.784,114.7,16.334,.601);
  box(m.metal,93.931,29.431,-29.819,115.323,16.412,.688);
  slab(m.lining,33,156,-43.636,-26.532,10.81,.408);
  slab(m.lining,-171,-7,-49.87,-27.221,10.777,.401);
  slab(m.stone,-171,-151.405,-49.625,44.995,lobby,lobby+.411);
  slab(m.stone,-151.405,-7,-49.615,-26.866,lobby,lobby+.408);
  slab(m.stone,-151.405,-7,26.866,44.988,lobby,lobby+.411);
  slab(m.floor,-151.405,-7,-26.866,26.866,lobby,lobby+.407);
  slab(m.floor,-7,33,-43.47,38,lobby,lobby+.408);
  slab(m.floor,33,156,-43.733,-25.02,lobby,lobby+.407);
  slab(m.floor,33,156,25.02,38,lobby,lobby+.415);
  slab(m.stone,52,156,38,40.714,lobby,lobby+.41);
  slab(m.stone,33,52,38,38.114,lobby,lobby+.407);
  slab(m.felt,33,156,-25.02,25.02,lobby-.015,lobby+.413);
  for(const x of [-171.161,156.039]) {
    box(m.stone,x,1.021,x<0?-.037:-1.441,.281,1.813,x<0?91.022:84.491);
  }
  for (const z of [-49.732,-43.629]) {
    const left=z===-49.732?-171:33,right=z===-49.732?-7:156;
    box(m.stone,(left+right)/2,(grade+lobby)/2,z,right-left,lobby-grade,.392);
  }
}
