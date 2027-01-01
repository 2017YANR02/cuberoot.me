import { DoubleSide } from 'three';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { expoGreenbelt } from './space-shanghai-banks31-jiangnan-expo-greenbelt';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { bollardBases, loungeFeet, loungeSeats, quayAngle, quayOrigin, shadeCentres, shadeZ, wharfKey,
  wharfLights } from './space-shanghai-banks31-jiangnan-quay-plan';
import type { Vec3 } from './space-state';

// Two pairs of small tensile canopies on the broad timber ledge.
// https://mt1.google.com/vt/lyrs=s&x=439062&y=214287&z=19
function shade(k:Landscape) {
  const {box,fill,steel,granite,bark,paving,light}=k;
  const cloth=k.paint('Ivory tensile shade',0xeadbbf,.109,.781,.196);
  cloth.material.side=DoubleSide;
  fill(bark,[[-32.124,-18.647],[17.012,-18.63],[19.961,-7.086],[-28.791,-7.333]],-.023);
  for(let i=0;i<23;i++)box(steel,-27.494+i*2.121,-.017,shadeZ+.743,.041,.016,10.013);
  for(const {x,z,w,d,h} of loungeFeet) {
    box(granite,x,.238,z,w+.136,.547,d+.132);
    steel.strut([x,.481,z],[x,h,z],.137,7);
    steel.strut([x,h-.189,z],[x,h+.116,z],.193,7);
    box(light,x,3.927,z,.167,.364,.169);
  }
  for(const x of shadeCentres)for(const t of signs) {
    const a=x+4.188*t;
    const p=(u:number,v:number):Vec3=>{
      const y=3.796+.407*u*u+.603*v*v+.413*(1-u*u)*(1-v*v);
      return [a+4.188*u*(1-.117*(1-v*v)),y,shadeZ+3.086*v*(1-.203*(1-u*u))];
    };
    for(let i=-5;i<5;i++) {
      const u=i/5,b=u+.2;
      for(let j=-5;j<5;j++) {
        const v=j/5;
        cloth.quad(p(u,v),p(u,v+.2),p(b,v+.2),p(b,v));
      }
      for(const s of signs) {
        steel.strut(p(u,s),p(b,s),.056);
        steel.strut(p(s,u),p(s,b),.056);
      }
    }
    for(const s of signs) {
      const tip:[number,number,number]=[a,4.228,shadeZ];
      for(const v of signs)steel.strut(p(s,v),tip,.063);
    }
    box(steel,a,4.024,shadeZ,.617,.097,.311);
    box(light,a,3.933,shadeZ,.497,.094,.226);
  }
  for(const {x,z,w,d,h} of loungeSeats) {
    for(const s of signs)box(paving,x+s*w*.359,.222,z,.458,.496,d);
    for(let j=-2;j<3;j++)box(bark,x,h-.126,z+j*.141,w,.146,.123);
    box(steel,x,.392,z,w-.212,.148,d-.097);
  }
}

function beds(k:Landscape) {
  const {fill,strip,granite,bark,lawn,steel,shrubs,crown,hedge,box}=k;
  // Planting ribbons stop before service way 730656929. The boardwalk
  // and the lower island in front of L3 remain independently passable.
  const islands:Plan[]=[
    [[-111.307,-17.135],[-88.588,-17.36],[-88.793,-7.419],[-111.58,-7.566]],
    [[-81.327,-17.739],[-44.021,-20.756],[-31.019,-20.43],[-31.491,-11.73],
      [-48.791,-11.28],[-73.173,-7.872],[-79.459,-8.339]],
    [[16.899,-17.664],[28.486,-13.707],[45.379,-11.606],[52.927,-11.994],
      [54.672,-5.541],[21.175,-6.595]],
    [[65.849,-10.262],[78.474,-9.643],[81.896,-3.752],[64.809,-3.958],[62.426,-7.451]],
  ];
  for(const q of islands) {
    fill(lawn,q,.018);
    const edge=q.concat([q[0]]);
    for(let i=0;i<q.length;i++)strip(granite,[edge[i],edge[i+1]],.364,.063);
  }
  shrubs([-109.4,-13.147],[-90.481,-12.931],3.396);
  shrubs([-75.307,-13.028],[-34.852,-16.553],3.691);
  shrubs([23.264,-11.597],[51.823,-9.387],2.33);
  shrubs([65.71,-7.311],[77.823,-6.631],2.017);
  // Narrow parallel raised beds, in two banks either side of a walkway.
  for(let j=0;j<21;j++) {
    const x=84.092+2.664*j;
    for(const s of signs) {
      const z=-6.553+.0516*(x-84.092)+s*2.266;
      const w=2.079,depth=s<0?2.451:2.237;
      box(bark,x,.053,z,w,.227,depth);
      box(lawn,x,.183,z,w-.231,.097,depth-.247);
      for(let i=-1;i<=1;i++)crown(hedge,x,.449+.075*Math.sin(x+i),z+i*.611,.807,.552);
      if(s>0)box(granite,x,.082,z+depth/2+.19,w,.212,.284);
    }
  }
  for(const z of [-5.833,-7.229])strip(steel,[[82.451,z],[139.018,z+2.914]],.071,.011);
  for(const [x,z] of [[-102.261,-20.664],[-83.728,-21.083],[-44.848,-17.169],[73.731,-6.955]])
    k.tree([x,z],4.883,.021);
}

// Preserve the older concrete pier under the promenade. Display the
// surviving strips and mooring hardware without replacing river water.
function oldWharf(k:Landscape) {
  const {fill,strip,box,steel,granite,paving,light}=k;
  const worn=k.paint('Marine concrete',0x726f6a,.164,.739,.068,'promenade');
  fill(worn,[[-217.727,-27.419],[-203.688,-37.546],[-142.073,-39.276],[-101.761,-36.882],
    [-92.64,-21.016],[-112.171,-20.875],[-116.198,-7.116],[-224.328,-7.114]],-.034);
  for(const [a,b,top] of [[-211.323,-196.061,-35.49],[-191.027,-147.272,-38.574],[-134.976,-113.283,-35.003]]) {
    const floor:Plan=[[a,top],[b,top],[b,-15.627],[a,-15.627]];
    fill(steel,floor,-.014);
    strip(paving,[...floor,floor[0]],.768,.018);
    for(let x=a+1.177;x<b-.951;x+=2.687)strip(worn,[[x,top+.451],[x,-16.129]],.157,.009);
    for(const z of [top+1.238,-16.842])strip(granite,[[a+.452,z],[b-.458,z]],.288,.011);
  }
  for(const x of [-193.764,-140.853]) {
    strip(granite,[[x,-43.18],[x,-2.943]],3.942,-.019);
    for(const s of signs)strip(paving,[[x+1.676*s,-38.951],[x+1.676*s,-7.176]],.201,.037);
  }
  for(const {x,z,w,d} of bollardBases) {
    box(granite,x,.168,z,w,.419,d);
    for(const s of signs) {
      const a=x+.426*s;
      steel.strut([a,.338,z],[a,.728,z],.286,7);
      box(steel,a,.72,z,.421,.139,.43);
    }
    box(light,x,.242,-7.533,.674,.108,.048);
  }
}

function poles(k:Landscape) {
  for(const {x,z,w,d,h} of wharfLights) {
    k.box(k.granite,x,.214,z,w,.506,d);
    k.steel.strut([x,.36,z],[x,h,z],.131,7);
    const arm=[x+.193,h+.019,z-.922] as Vec3;
    k.steel.strut([x,h-.151,z],arm,.12);
    k.box(k.steel,arm[0],h,arm[2],.326,.178,.736);
    k.box(k.light,arm[0],h-.117,arm[2],.23,.078,.578);
  }
}

export const expoWharf:ShanghaiSite={
  key:wharfKey,ways:[],requires:[496382750,441870728,441878350],
  build(lots,material,_font,roads) {
    const k=landscape('Old Expo Landing Terrace',quayOrigin,quayAngle,lots,material,roads,true);
    shade(k);
    beds(k);
    oldWharf(k);
    poles(k);
    expoGreenbelt(k);
    return k.build();
  },
};
