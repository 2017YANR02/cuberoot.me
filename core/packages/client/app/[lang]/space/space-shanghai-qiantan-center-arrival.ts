import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { at } from './space-shanghai-qiantan-center-facade';
import { faces, gallery, pi, portal, rounded, side, signs, type Kit } from './space-shanghai-qiantan-center-kit';

const well:Plan=[[-23.62,-12.65],[-19.96,-12.65],[-19.96,-4.16],[-23.62,-4.16]];
const ground:Plan=[[-27.45,-41.25],[27.5,-41.25],[27.5,27.7],[-27.45,27.7]];
const wall=26.36;
const soffit=6.8;

function decks({m,box,plate,surface}:Kit) {
  // Finish up to the hotel paving on three sides. A single continuous
  // slab ties the west and north doors to the four corners of the lobby.
  const inside=rounded(0,0,2*wall,2*wall,wall-22.5,6);
  surface(m.plaza,ground,0,[inside]);
  surface(m.stone,inside,0);
  box(m.plaza,[.025,-.112,-6.775],[54.95,.202,68.95]);
  const deck=rounded(0,0,52.56,52.56,3.78,6);
  plate(m.shell,deck,soffit,gallery-.027,[well]);
  // The paired escalators have a real opening with continuous floor
  // along the lift banks, not just a dark rectangle on this surface.
  const west:Plan=[[-26.36,-22.45],[-2.5,-22.45],[-2.5,22.45],[-26.36,22.45],
    [-26.36,3],[-27.45,3],[-27.45,-3],[-26.36,-3]];
  surface(m.stone,west,gallery,[well]);
  box(m.steel,[-26.817,8.323,0],[1.266,.392,6]);
  box(m.shell,[-26.818,portal+.17,0],[1.264,.34,6]);
  for (const sign of signs) {
    box(m.steel,[-26.814,(gallery+portal)/2,sign*3.056],[1.262,5.6,.114]);
    box(m.shell,[-14.42,(gallery+portal)/2,sign*22.36],[23.84,5.6,.16]);
    box(m.honey,[-20.09,11.32,sign*22.253],[11.48,5.54,.043]);
    box(m.steel,[-26.18,11.34,sign*12.675],[.32,5.6,19.35]);
    box(m.shell,[-26.01,11.34,sign*12.664],[.042,5.6,19.316]);
    for (let i=0;i<6;i++)
      box(m.steel,[-25.973,11.34,sign*(3.27+3.34*i)],[.028,5.53,.032]);
  }
  box(m.shell,[-14.39,portal+.189,0],[23.866,.378,44.8]);
}

function entrance(k:Kit,i:number) {
  const {m,box,quad,disc,spin,rod}=k;
  const turn=pi/2*i;
  const p=(u:number,y:number,d=wall)=>side(i,u,y,d);
  const opening=4.5;
  const head=3.35;
  quad(m.clear,p(-opening,head),p(-opening,soffit),p(opening,soffit),p(opening,head));
  box(m.steel,p(0,head),[9,.117,.31],turn);
  for (const n of [-3,-1.5,0,1.5,3]) box(m.steel,p(n,5.065),[.06,3.43,.135],turn);
  // Two revolving doors flank a clear 2.8 m approach for walking.
  // Fixed leaves slide behind the curved drums. No glass spans the gap.
  for (const sign of signs) {
    const center=sign*2.944;
    const [x,,z]=p(center,0,25.71);
    const radius=1.31;
    disc(m.black,[x,.004,z],radius+.031,.018,22);
    disc(m.steel,[x,3.04,z],radius+.071,.136,22);
    disc(m.lamp,[x,3.029,z],radius-.09,.008,20);
    disc(m.frame,[x,.022,z],.062,3.018,8);
    for (const ring of signs) {
      const t=turn+(ring>0?0:pi);
      const a=t-.902,b=t+.902;
      spin(m.clear,[x,0,z],[[radius,.076],[radius,3.042]],7,1,a,b);
      spin(m.steel,[x,0,z],[[radius+.013,.023],[radius+.013,.085]],7,1,a,b);
      for (const angle of [a,b]) {
        const u=x+radius*Math.cos(angle),v=z+radius*Math.sin(angle);
        rod(m.steel,[u,.044,v],[u,3.05,v],.05,6);
      }
    }
    for (let j=0;j<3;j++) {
      const a=turn+.366+j*pi*2/3;
      const u=x+(radius-.045)*Math.cos(a),v=z+(radius-.045)*Math.sin(a);
      quad(m.clear,[x,.084,z],[x,2.995,z],[u,2.995,v],[u,.084,v]);
      rod(m.steel,[u,.072,v],[u,3.007,v],.038,5);
    }
    box(m.steel,p(1.447*sign,1.665,wall-.05),[.065,3.32,.115],turn);
    for (const [a,b] of [[1.48,1.81],[4.08,4.48]])
      quad(m.clear,p(a*sign,.018),p(a*sign,3.31),p(b*sign,3.31),p(b*sign,.018));
    box(m.steel,p(1.57*sign,1.16,wall+.124),[.033,1.26,.037],turn);
    for (const y of [.56,1.76])
      box(m.steel,p(1.57*sign,y,wall+.064),[.032,.034,.135],turn);
  }
  box(m.black,p(0,.007,23.49),[8.57,.011,1.387],turn);
  for (let j=0;j<9;j++)
    box(m.steel,p(0,.014,22.92+.141*j),[8.49,.004,.019],turn);
}

function lowerGlass(k:Kit) {
  const {m,quad,box,rod}=k;
  for (const i of faces) {
    const doors=i===0||i===3,turn=pi*i/2;
    for (let n=0;n<18;n+=.5) {
      const p=(t:number,y:number,d=wall)=>at(i,t,y,d);
      if (!doors||n<6||n>=9) {
        quad(m.clear,p(n,0),p(n,soffit),p(n+.5,soffit),p(n+.5,0));
        for (const [h,hgt] of [[.091,.138],[3.35,.074],[6.731,.134]]) {
          const a=p(n,h),b=p(n+.5,h);
          box(m.steel,[(a[0]+b[0])/2,h,(a[2]+b[2])/2],
            [Math.hypot(b[0]-a[0],b[2]-a[2]),hgt,.117],Math.atan2(b[2]-a[2],b[0]-a[0]));
        }
      }
      if (!doors||n<=6||n>=9)
        rod(m.steel,p(n,0),p(n,soffit),n%1===0?.115:.055);
    }
    if (doors) entrance(k,i);
    for(const u of [-22.5,-13.5,-4.5,4.5,13.5,22.5]) {
      const col=(Math.abs(u)<5&&doors)?Math.sign(u)*5.12:u;
      const p=(y:number)=>side(i,col,y,24.87);
      box(m.steel,p(3.4),[1.27,soffit,1.51],turn);
      box(m.frame,p(.09),[1.281,.18,1.517],turn);
      box(m.frame,p(6.747),[1.285,.096,1.532],turn);
      for (const s of signs)
        box(m.reveal,side(i,col+s*.589,3.414,24.105),[.044,6.36,.024],turn);
    }
  }
  plateCollar(k);
}

function plateCollar({m,plate,box,text,disc}:Kit) {
  // At the hotel canopy the two soffits differ in level. The return
  // closes that offset without glazing over either pedestrian entrance.
  const edge=rounded(0,0,54.58,54.58,4.79,7);
  const edgeIn=rounded(0,0,52.43,52.43,3.715,6);
  plate(m.reveal,edge,6.8,7.19,[edgeIn]);
  plate(m.clay,rounded(0,0,54.69,54.69,4.845,7),7.178,7.25,[edgeIn]);
  // Slim stainless north brow, a pedestrian threshold below the fins.
  plate(m.reveal,rounded(0,-27.63,15.6,2.83,.55),4.28,4.527);
  plate(m.clay,rounded(0,-27.66,15.72,2.91,.58),4.503,4.811);
  box(m.lamp,[0,4.259,-28.727],[14.38,.037,.046]);
  for(const x of [-6.85,-3.85,0,3.85,6.85]) disc(m.lamp,[x,4.265,-27.542],.07,.019,8);
  text(m.frame,'前滩中心',[0,4.656,-29.121],1.21,.219,pi);
}

function escalators({m,box,quad,rod}:Kit) {
  const count=48;
  const step=.32, high=gallery/count, last=-4.16, first=last-count*step;
  const banks=[-22.641,-20.939];
  for (const x of banks) {
    for (let j=0;j<count;j++) {
      const z=first+step*j, y=high*j;
      const p=(w:number,h:number,d:number):Vec3=>[x+w,h,z+d];
      quad(m.steel,p(-.649,y,0),p(-.649,y+high,0),p(.649,y+high,0),p(.649,y,0));
      quad(m.frame,p(-.649,y+high,0),p(-.649,y+high,step),p(.649,y+high,step),p(.649,y+high,0));
      quad(m.bronze,p(-.648,y+high+.001,0),p(-.648,y+high+.001,.021),
        p(.648,y+high+.001,.021),p(.648,y+high+.001,0));
    }
    // Closed underside, brushed stringers and laminated glass guards.
    for (const s of signs) {
      const u=x+s*.666;
      const a=[u,.143,first] as Vec3,b=[u,gallery,last] as Vec3;
      quad(m.clear,a,[u,1.022,first],[u,gallery+.947,last],b);
      rod(m.black,[u,1.022,first],[u,gallery+.947,last],.074,6);
      rod(m.steel,a,b,.162);
      for(const [z,y,run] of [[first,0,-.712],[last,gallery,.716]]) {
        rod(m.black,[u,y+.947,z+run],[u,y+(run>0?.947:1.022),z],.076,6);
        rod(m.steel,[u,y,z+run],[u,y+.947,z+run],.066);
      }
      const flank: [Vec3,Vec3,Vec3,Vec3]=[[u,0,first],[u,.15,first],[u,gallery,last],[u,gallery-.86,last]];
      if (s<0) flank.reverse();
      quad(m.reveal,...flank);
    }
    quad(m.reveal,[x-.666,0,first],[x+.666,0,first],[x+.666,gallery-.86,last],[x-.666,gallery-.86,last]);
  }
  // Side infills to the finished landings, including the narrow
  // triangular slot between the two escalator trusses.
  for (const x of [-23.438,-21.79,-20.142]) {
    quad(m.steel,[x-.182,.15,first],[x-.182,gallery,last],
      [x+.182,gallery,last],[x+.182,.15,first]);
  }
  const edges=[[well[3],well[0]],[well[0],well[1]],[well[1],well[2]]];
  for (const [[x,z],[u,v]] of edges) {
    const a:Vec3=[x,gallery+1.08,z],b:Vec3=[u,gallery+1.08,v];
    quad(m.clear,[x,gallery,z],a,b,[u,gallery,v]);
    rod(m.steel,a,b,.062);
    const count=Math.ceil(Math.hypot(u-x,v-z)/1.85);
    for (let n=0;n<count;n++) {
      const X=x+(u-x)*n/count,Z=z+(v-z)*n/count;
      rod(m.steel,[X,gallery,Z],[X,gallery+1.08,Z],.042);
    }
  }
  for (const x of banks) box(m.steel,[x,gallery+.008,last+.256],[1.503,.015,.51]);
}

function forecourt({m,box,plate,disc}:Kit) {
  for (const sign of signs) {
    const u=sign*18.25;
    plate(m.reveal,rounded(u,-39.704,12.65,1.62,.77),.002,.369);
    plate(m.leaf,rounded(u,-39.704,12.31,1.38,.67),.342,.652);
    for(const j of [-1,1]) {
      const x=u+3.74*j;
      disc(m.steel,[x,.64,-39.72],.058,1.851,8);
      disc(m.lamp,[x,2.487,-39.72],.212,.288,10);
      disc(m.frame,[x,2.768,-39.72],.261,.068,10);
    }
    for (const j of [0,1,2,3]) {
      const x=sign*(6.95+j*1.63);
      disc(m.steel,[x,0,-32.04],.125,.763,8);
      disc(m.lamp,[x,.644,-32.04],.128,.054,8);
    }
    box(m.steel,[sign*14.122,.006,-29.43],[26.41,.012,.061]);
  }
}

export function centerArrival(k:Kit) {
  decks(k);
  lowerGlass(k);
  escalators(k);
  forecourt(k);
}
