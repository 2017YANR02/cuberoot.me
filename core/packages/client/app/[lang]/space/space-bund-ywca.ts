import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { bundFlag } from './space-bund-flag';
import { bayWidth, bayX, crown, ledge, pierCap, shoulder, streetBay, tablet } from './space-bund-ywca-bays';
import { courtyardGallery, returnWall } from './space-bund-ywca-court';
import { signs, ywcaKit, type Ywca } from './space-bund-ywca-kit';
import { portal, sconce } from './space-bund-ywca-portal';
import { bakery, shopfronts } from './space-bund-ywca-shops';
import { between, corners, front as facade, length, offsetPoint, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';

// Poy Gum Lee's YWCA National Association Building, 133 Yuanmingyuan Road.
// Bay and setback ratios follow David Chipperfield Architects' ROCKBUND
// east elevation and the restored frontage, including the later roof storey.
const centreZ=-.156, terraceZ=-1.391, topZ=-8.56;

function inset(plan: Plan, d: number): Plan {
  const ring=[plan[plan.length-1],...plan,plan[0]];
  return plan.map((_,i)=>offsetPoint(ring,i+1,d));
}

function parapet(k: Ywca,a: Point,b: Point,bottom: number,top: number) {
  const w=length(a,b), f=k.side(a,b), {m,box}=k;
  box(f,0,(top+bottom)/2,0,w,top-bottom,.354,m.brick);
  box(f,0,top-.04,.034,w+.013,.112,.412,m.stone);
}

function streetWall(k: Ywca) {
  const {m,g,box,street,plane,plan}=k, center=plane(0,centreZ), terrace=plane(0,terraceZ);
  function pier(f: Face,a: number,b: number,bottom: number,top: number,lamp?:number) {
    const cx=(a+b)/2;
    box(f,cx,(bottom+top)/2,0,b-a,top-bottom,.402,m.brick);
    if (lamp!==undefined) {
      sconce(k,f,lamp,3.03,.016);
      k.quad(m.brick,f(a,1.033,.005),f(b,1.033,.005),f(b,4.278,.005),f(a,4.278,.005),
        [256+1.44*(a-lamp),253.455,256+1.44*(b-lamp),257.602]);
    }
    pierCap(k,f,cx,top,b-a);
  }
  for (const s of signs) {
    const end=s<0 ? -plan[1][0] : plan[0][0];
    // Brick fins project past the ashlar reveals. Short returns lead to
    // the terrace between the two higher side pavilions.
    for (const [l,r,lamp] of [[shoulder,10.26,9.57],[13.62,end,14.311]]) {
      pier(street,s<0?-r:l,s<0?-l:r,-.052,crown[5],s*lamp);
    }
    streetBay(k,street,s*bayX[3],3,1,5);
    const reveal=plane(s*shoulder,terraceZ/2,s*Math.PI/2);
    box(reveal,0,10.995,-.003,-terraceZ,22.115,.427,m.brick);
    box(reveal,0,crown[5]-.317,.037,-terraceZ,.634,.347,m.stone);
    for (const direction of signs) pierCap(k,reveal,direction*.348,crown[5],.691);
    for (const f of [center,terrace]) {
      const high=f===terrace, floor=high?5:4, low=high?ledge[4]-.181:-.043;
      for (let j=0;j<3;j++) {
        const l=bayX[j]+bayWidth[j]/2, r=j===2?shoulder:bayX[j+1]-bayWidth[j+1]/2;
        pier(f,s<0?-r:l,s<0?-l:r,low,crown[floor],!high&&j===1 ? s*(l+r)/2 : undefined);
      }
      for (const i of [1,2]) streetBay(k,f,s*bayX[i],i,high?5:1,floor);
    }
  }
  streetBay(k,center,0,0,1,4);
  streetBay(k,terrace,0,0,5,5);
  tablet(k,center);
  portal(k,center);
  shopfronts(k,center);

  // A single mast stands on the raised centre tablet, not on the roof.
  box(center,0,19.229,-.042,.416,.193,.433,m.stone);
  bundFlag(g,k.finish,center(0,19.292,-.225),8.13,1.827,.044);
}

function lowerTerrace(k: Ywca) {
  // Recess above the five central bays. A shallow canopy stops either
  // side of the flag tablet, behind the ornamental parapet.
  const {box,m,plane,g,quad}=k;
  const wall=plane(0,terraceZ), y=ledge[4];
  for (const s of signs) {
    const x=s*4.995, l=x-3.217, r=x+3.217;
    box(wall,x,20.583,.312,6.442,.067,.369,m.frame);
    box(wall,x,20.561,.329,6.452,.067,.049,m.pipe);
    for (const u of [l,x,r]) g.beam(wall(u,20.303,.029),wall(u,20.558,.315),.023,m.pipe);
    box(wall,s*6.441,y+.27,.717,2.031,.542,.467,m.pipe);
    box(wall,s*6.441,y+.551,.739,2.066,.047,.502,m.frame);
    for (let i=0;i<18;i++) {
      const u=s*6.44+.947*Math.sin(i*2.41), z=.456+.15*Math.sin(i*1.465);
      const t=y+.874+.163*Math.sin(i*4.363);
      quad(i%3 ? m.leaf : m.shoot,wall(u-.061,y+.53,z),wall(u+.082,y+.53,z),
        wall(u+.109,t-.064,z+.139),wall(u+.042,t+.056,z+.18));
    }
  }
  for (let j=-5;j<=5;j++) box(wall,j*1.658,y+.594,.865,.041,1.194,.043,m.pipe);
  box(wall,0,y+1.202,.887,16.645,.061,.066,m.pipe);
}

function downpipes(k: Ywca,a: Point,b: Point,bays: number) {
  const {g,box,m,side}=k, f=side(a,b), w=length(a,b);
  const edge=w/2-.518;
  for (const x of [-edge,(w-.66)/(2*bays),edge]) {
    const top=ledge[6]+.256;
    g.beam(f(x,.057,.081),f(x,top,.081),.117,m.pipe,.117,true);
    box(f,x,top,.177,.248,.342,.255,m.frame);
    box(f,x,top+.167,.198,.293,.058,.314,m.pipe);
    for (const h of ledge.slice(0,7)) box(f,x,h-.385,.158,.149,.067,.186,m.bronze);
  }
}

function upperRooms(k: Ywca) {
  const {m,box,side,solid,plane,strip}=k;
  // The ninth floor is set well back. The narrower stair head on its
  // eastern edge has small punched lights, unlike the office floors.
  function room(l: number,r: number,front: number,rear: number,first: number,last: number,
    n: number,cream=false) {
    const plan:Plan=[[r,front],[l,front],[l,rear],[r,rear]];
    solid(inset(plan,.326),ledge[first-1]-.071,ledge[last],m.roof);
    for (let i=0;i<4;i++) {
      const a=plan[i],b=plan[(i+1)%4], w=length(a,b);
      const count=i%2===0?n:Math.max(1,Math.round(w/4.2));
      if (w<3.1) parapet(k,a,b,ledge[first-1]-.022,crown[last]);
      else returnWall(k,a,b,count,first,last,cream?'upper':'rear');
    }
  }
  room(-11.328,14.657,-23.133,-33.01,7,7,6);
  room(-8.926,14.338,-25.024,-32.738,8,8,6,true);
  room(2.33,14.816,-16.912,-23.256,7,7,3);
  const stair:Plan=[[6.953,-10.642],[-2.237,-10.642],[-2.237,-16.315],[6.953,-16.315]];
  solid(inset(stair,.37),24.367,31.976,m.roof);
  for (let i=0;i<4;i++) {
    const a=stair[i],b=stair[(i+1)%4],f=side(a,b), w=length(a,b);
    const lights=i%2===0 ? [[-2.482,1.132],[.816,1.061],[2.331,1.098]] : [[.127,1.485]];
    for (let j=0;j<=lights.length;j++) {
      const l=j===0 ? -w/2 : lights[j-1][0]+lights[j-1][1]/2;
      const r=j===lights.length ? w/2 : lights[j][0]-lights[j][1]/2;
      box(f,(l+r)/2,28.236,0,r-l,7.66,.415,m.brick);
      if (j===lights.length) break;
      const [x,p]=lights[j];
      if (i%2===1) {
        box(f,x,28.261,-.218,p,7.549,.18,m.glass[3]);
        for (const y of [24.566,27.648,28.102,30.412,31.004]) strip(f,x,y,-.148,p,.074,.103,m.frame);
        continue;
      }
      for (const [low,high] of [[24.385,25.658],[27.35,29.691],[30.522,32.03]]) {
        box(f,x,(low+high)/2,-.031,p,high-low,.356,m.stone);
        strip(f,x,high-.116,.013,p,.071,.128,m.relief);
        strip(f,x,low+.042,-.008,p,.069,.053,m.base);
      }
      for (const [bottom,top] of [[25.658,27.35],[29.691,30.522]]) {
        strip(f,x,(bottom+top)/2,-.226,p+.008,top-bottom+.01,0,m.glass[1]);
        if (!j) strip(f,x,(bottom+top)/2,-.138,.049,top-bottom,.089,m.frame);
        strip(f,x,top-.164,-.163,p,.036,.089,m.frame);
      }
    }
    box(f,0,32.036,.067,w+.018,.132,.537,m.relief);
    box(f,0,32.112,.079,w+.027,.037,.551,m.pipe);
  }
  // Screened plant sits on the inner portion of the rear roof.
  const screen=plane(2.45,-27.498);
  box(screen,0,31.658,0,6.522,.534,2.786,m.base);
  box(screen,0,31.984,.026,6.587,.143,2.843,m.pipe);
  for (let i=0;i<4;i++) {
    const x=-2.362+i*1.577;
    box(screen,x,32.066,-.267,1.47,.338,2.214,m.base);
    for (const s of signs) {
      const center=screen(x,32.242,-1.369+s*.56);
      k.g.add(new THREE.CylinderGeometry(.439,.439,.065,12),m.frame,center);
      for (let j=-2;j<=2;j++) {
        const u=x+.147*j;
        box(screen,u,32.288,-.948+s*.56,.042,.048,.846,m.pipe);
      }
    }
  }
  for (const s of signs) {
    box(screen,s*3.591,31.579,-.213,.286,.292,3.35,m.pipe);
    box(screen,s*3.694,31.586,-.172,.038,.326,3.42,m.bronze);
    box(screen,s*3.518,31.586,-.172,.041,.331,3.42,m.base);
    for (const u of [-1,0,1]) box(screen,s*3.581,31.575,-1.86+u*1.42,.349,.362,.052,m.frame);
    box(screen,s*4.889,31.566,-3.271,2.81,.244,.341,m.pipe);
    for (let j=0;j<3;j++) box(screen,s*(4.689+j*.757),31.589,-3.204,.064,.326,.436,m.base);
  }
  const access=plane(-6.925,-28.38);
  box(access,0,31.537,0,1.446,.262,2.151,m.stone);
  box(access,0,31.711,.046,1.502,.119,2.226,m.pipe);
  for (let j=-2;j<=2;j++) box(access,j*.254,31.791,.023,.024,.069,2.177,m.frame);
}

export function ywcaBund(lots: Lot, material: MaterialFactory, font: Font) {
  const k=ywcaKit(lots,material,font);
  const {plan,solid,m}=k;
  const [a,b,c,d,e,f,g,h,i]=plan;
  const south=between(b,c,topZ/c[1]), north=between(a,i,topZ/i[1]);
  const front:Plan=[a,[shoulder,0],[shoulder,centreZ],[-shoulder,centreZ],[-shoulder,0],b];
  const full:Plan=[...front,c,f,g,h,i];
  const level5:Plan=[...front,c,d,e,f,g,h,i];
  const level6:Plan=[a,[shoulder,0],[shoulder,terraceZ],[-shoulder,terraceZ],[-shoulder,0],b,c,d,e,f,g,h,i];
  const level7:Plan=[north,south,c,d,e,f,g,h,i];
  // The south lane opens to the old hall, with the bakery visible
  // through its west wall. Keep the office lobby backing and north wing.
  const southDoor=facade(c,f);
  const recess:Plan=[[4.15,15.55],[-4.17,15.55],[-4.17,10.82],[-8.19,10.82],[-8.19,4.06],[-4.48,4.06]];
  solid([[13.81,-3.426],[1.961,-3.426],[1.961,-4.591],[-1.961,-4.591],[-1.961,-13.27],
    ...recess.map(([u,v])=>planPoint(southDoor,u,-v)),[-11.428,-22.456],[-13.313,-22.667],
    [-13.26,-32.924],[14.363,-32.868]],-.162,4.03,m.shade);
  // The preserved glazed roof fits inside the U-shaped open courtyard.
  const roofLight:Plan=[[-2.55,3.42],[2.55,3.42],[2.55,12.72],[-2.55,12.72]];
  const at=(p:Point)=>planPoint(k.street,...p);
  k.g.extrude({points:corners(inset(full,.157)).map(at),
    holes:[roofLight.map(([u,v])=>at(planPoint(southDoor,u,-v)))]},4.024,ledge[0]-4.024,m.roof);
  for (const [ring,first,last] of [[level5,1,4],[level6,5,5],[level7,6,6]] as const) {
    solid(inset(ring,.452),ledge[first-1]-.018,ledge[last]-.092,m.shade);
    solid(inset(ring,.147),ledge[last]-.127,ledge[last],m.roof);
  }
  streetWall(k);
  lowerTerrace(k);
  returnWall(k,b,c,3,0,5,'cafe',ledge[5]);
  parapet(k,b,south,ledge[5]-.009,crown[5]);
  returnWall(k,south,c,1,6,6);
  bakery(k,k.side(c,f),length(c,f));
  returnWall(k,c,d,4,1,6,'yard');
  returnWall(k,d,e,2,1,6,'yard');
  returnWall(k,e,f,4,1,6,'yard');
  courtyardGallery(k,d,e);
  returnWall(k,f,g,3,0,6,'lane');
  const rearBays=7;
  returnWall(k,g,h,rearBays,0,6);
  downpipes(k,g,h,rearBays);
  const gap=between(h,i,.647);
  parapet(k,h,gap,-.078,crown[6]);
  returnWall(k,gap,i,2,0,6);
  parapet(k,i,north,-.079,crown[6]);
  parapet(k,north,a,-.081,crown[5]);
  returnWall(k,north,south,7,6,6,'terrace');
  upperRooms(k);
  return k.result();
}
