import type { Vec3 } from './space-state';
import type { Point } from './space-shanghai-block';
import { hallU, hallV, halves, lobbyDeck, pi, shared, suite, swivel, U, V, type Kit, type Mat } from './space-shanghai-pudong-taikang-kit';

const faceHeight=14.3;
const door=2.97;

// Two cylindrical doors flank the accessible swing doors, which are
// folded inward. The jambs and pull bars leave both thresholds open.
function entrances(k:Kit, side:number, h:number) {
  const {box,m,wall,bar,disk} = k;
  const z=side*hallV, radius=1.68;
  const post=(u:number,v:number,w:number=.059)=>box(m.steel,[u,h+1.475,v],[w,2.95,w]);
  const panel=(x1:number,x2:number)=>wall(m.clear,[x1,z],[x2,z],h,h+door);
  panel(-1.27,1.27);
  for(const s of halves) {
    const u=5.03*s;
    panel(6.71*s,7.365*s);
    panel(3.25*s,3.35*s);
    post(1.283*s,z,.084); post(3.252*s,z,.088);
    for (const x of [1.325,3.206]) {
      const a:Point=[s*x,z],b:Point=[s*x,z-side*.94];
      wall(m.clear,a,b,h+.065,h+2.776);
      post(...b,.048);
      for(const y of [.053,2.767]) {
        box(m.steel,[a[0],h+y,z-side*.47],[.038,.069,.947]);
      }
      const d=z-side*.782;
      bar(m.steel,[a[0]+.067,h+.671,d],[a[0]+.067,h+1.411,d],.034,.034,6);
      for(const y of [.722,1.365]) bar(m.steel,[a[0],h+y,d],[a[0]+.074,h+y,d],.024);
    }
    disk(m.steel,[u,h+2.827,z],radius+.062,.245,20);
    disk(m.porcelain,[u,h+2.703,z],radius-.055,.025,20);
    disk(m.frame,[u,h+1.368,z],.088,2.73,10);
    for(let i=0;i<4;i++) {
      const a=pi/4+pi*i/2;
      const edge=(r:number):Point=>[u+r*Math.cos(a),z+r*Math.sin(a)];
      const p=edge(radius-.065);
      wall(m.clear,edge(.087),p,h+.081,h+2.635);
      post(...p,.052);
      for(const y of [.058,2.639]) {
        bar(m.steel,[u,h+y,z],[p[0],h+y,p[1]],.06);
      }
      bar(m.steel,[u,h+1.085,z],[p[0],h+1.085,p[1]],.028);
      bar(m.light,[u+.426*Math.cos(a),h+2.672,z+.426*Math.sin(a)],
        [u+1.425*Math.cos(a),h+2.672,z+1.425*Math.sin(a)],.048,.041);
    }
    for(const direction of [0,pi]) {
      const rim=(angle:number):Point=>[u+radius*Math.cos(angle),z+radius*Math.sin(angle)];
      for(let i=-4;i<4;i++) {
        const a=rim(direction+pi*i/16),b=rim(direction+pi*(i+1)/16);
        wall(m.clear,a,b,h+.055,h+2.716);
        bar(m.steel,[a[0],h+.038,a[1]],[b[0],h+.038,b[1]],.078,.071);
        if(i===-4 || i===0 || i===3) post(...(i===3?b:a),.051);
      }
    }
  }
  box(m.steel,[0,h+2.919,z],[14.8,.121,.251]);
  box(m.carpet,[0,h+.008,z-side*.226],[14.95,.016,4.685]);
  for(const s of halves) box(m.steel,[0,h+.016,z-side*.226+s*2.294],[14.9,.008,.047]);
}

function foyerScreen(k:Kit, side:number) {
  const {box,wall,m} = k;
  const turn=side*pi/2, w=side%2?hallV:hallU, depth=side%2?hallU:hallV;
  const at=(x:number,y:number,z=0) => swivel([x,y,depth+z],turn);
  const panel=(a:number,b:number,lo:number,hi:number)=>{
    const [x,,z]=at(a,0),[u,,v]=at(b,0);
    wall(m.clear,[x,z],[u,v],lo,hi);
  };
  if(side===0 || side===2) {
    const h=side===0?0:lobbyDeck;
    panel(-w,-7.365,0,faceHeight);
    panel(7.365,w,0,faceHeight);
    if(h>0) panel(-7.365,7.365,0,h);
    panel(-7.365,7.365,h+door,faceHeight);
    entrances(k,side===0?1:-1,h);
  } else panel(-w,w,0,faceHeight);
  for(let i=-16;i<16;i++) {
    const x=i*w/16;
    const inDoor = (side===0||side===2) && Math.abs(i)<5;
    const base=inDoor?(side===2?lobbyDeck:0)+door:0;
    const post=(lo:number,hi:number)=>box(m.frame,at(x,(lo+hi)/2,-.049),[.063,hi-lo,.141],turn);
    post(base,faceHeight);
    if(inDoor && side===2) post(0,lobbyDeck);
    if(!inDoor || side===2) {
      box(m.porcelain,at(x+w/32,1.116,.009),[1.076,.022,.008],turn);
    }
  }
  for (const y of [6.123,10.22]) {
    const rail=(a:number,b:number)=>box(m.frame,at((a+b)/2,y,-.05),[b-a,.094,.115],turn);
    if(side===2 && y>lobbyDeck) {rail(-w,-7.365);rail(7.365,w);}
    else rail(-w,w);
  }
  box(m.steel,at(0,14.113,.023),[w*2,.243,.181],turn);
  if(side!==0) box(m.steel,at(0,.082,-.01),[2*w,.157,.12],turn);
  else for(const s of halves) box(m.steel,at(s*(w+7.35)/2,.082,-.01),[w-7.35,.157,.121],turn);
}

function canopy(k:Kit) {
  const {m,box,span,disk,mark} = k;
  const d=hallV+4.18;
  span(m.porcelain,-14.68,14.68,5.879,5.993,hallV,d);
  for (let i=-10;i<=10;i++) {
    const x=i*1.472;
    box(m.edge,[x,5.877,hallV+2.094],[.097,.245,4.238]);
    if(i%2===0) {
      for(const z of [hallV+1.02,hallV+3.248]) {
        disk(m.steel,[x,5.738,z],.098,.093,8);
        disk(m.light,[x,5.687,z],.072,.026,8);
      }
    }
  }
  box(m.steel,[0,5.887,d+.058],[29.62,.354,.152]);
  box(m.edge,[0,6.054,d+.094],[29.63,.041,.108]);
  box(m.light,[0,5.786,hallV+.091],[29.35,.056,.125]);
  // The address belongs to the side plaque, clear of the transparent doors.
  box(m.frame,[-8.24,1.531,hallV+.056],[.531,.383,.071]);
  mark(m.porcelain,'429',[-8.24,1.571,hallV+.095],.353,.132,0,.012);
  box(m.bronze,[-8.24,1.439,hallV+.096],[.318,.01,.018]);
}

function aprons(k:Kit) {
  const {m,span,box,lathe,disk} = k;
  // The northern service road grazes the surveyed tower outline. Pull
  // the foot of the building in under the cantilever, retaining the drive.
  span(m.paving,-29.81,23.796,-.207,-.001,hallV,28.423);
  span(m.paving,-29.81,23.796,-.207,-.001,-29.71,-hallV);
  span(m.paving,-29.81,-hallU,-.205,-.001,-hallV,hallV);
  span(m.paving,hallU,23.796,-.204,-.001,-hallV,hallV);
  box(m.steel,[-2.44,.001,28.229],[53.44,.012,.114]);
  box(m.frame,[-2.44,.007,28.229],[53.271,.005,.045]);
  for(const s of halves) {
    for(const u of [8.01,10.18,12.35,14.52,16.69]) {
      const x=s*u,z=24.057;
      lathe(m.frame,[x,0,z],[[.212,0],[.235,.038],[.32,.431],[.326,.494],[.282,.502],[.266,.427]],10);
      disk(m.black,[x,.429,z],.276,.027,10);
      lathe(m.leaf,[x,.442,z],[[.114,0],[.409,.135],[.455,.318],[.355,.528],[.14,.604],[0,.628]],10);
    }
    for(const u of [8.8,13.305,17.79,22.278]) {
      const x=u*s;
      disk(m.steel,[x,.386,27.967],.108,.777,8);
      disk(m.light,[x,.676,27.967],.116,.032,8);
    }
  }
  for(const u of [-26.59,-22.43,-18.27,-14.11]) {
    disk(m.steel,[u,.401,-28.758],.112,.803,8);
    disk(m.amber,[u,.722,-28.758],.119,.039,8);
  }
  // The level-two connection is deliberately terminated before the mall
  // parcel. A glazed landing and guard protect the exposed edge.
  span(m.steel,-8.14,8.14,lobbyDeck-.277,lobbyDeck-.003,-27.59,-hallV);
  span(m.paving,-8.122,8.122,lobbyDeck-.059,lobbyDeck,-27.57,-hallV-.03);
  k.wall(m.veil,[-8.071,-27.507],[8.071,-27.507],lobbyDeck+.056,lobbyDeck+1.135);
  box(m.steel,[0,lobbyDeck+1.14,-27.507],[16.197,.073,.081]);
  for (let i=-5;i<=5;i++) box(m.steel,[i*1.61,lobbyDeck+.571,-27.493],[.044,1.152,.071]);
  for (const s of halves) {
    k.wall(m.veil,[s*8.071,-27.514],[s*8.071,-hallV],lobbyDeck+.053,lobbyDeck+1.134);
    box(m.steel,[s*8.071,lobbyDeck+1.14,-25.47],[.083,.075,4.135]);
  }
}

export function taikangArrival(k:Kit) {
  const {box,m,span} = k;
  span(m.marble,-hallU,hallU,-.21,0,-hallV,hallV);
  box(m.frame,[0,14.416,0],[2*U,.232,2*V]);
  for(let i=0;i<4;i++) foyerScreen(k,i);
  canopy(k);
  aprons(k);
}

// The five inner columns per side follow the leasing plan. Use smaller
// steel casings in the offices and limestone courses in the double lobby.
export function perimeter(k:Kit, h:number, height:number, mat:Mat) {
  const {box,m,quad} = k;
  const width=h===0 ? 1.121 : .885;
  for(let side=0;side<4;side++) {
    const w=side%2?V:U,depth=side%2?U:V;
    const p=(x:number,y:number,z:number):Vec3=>swivel([x,y,z],side*pi/2);
    for(const i of [-2,-1,0,1,2]) {
      const u=i*w*3/8, v=depth-1.357;
      if(h===shared && (side!==0 && !(i<0 && side===1) && !(i>0 && side===3))) continue;
      if(h===suite && side<2) continue;
      box(mat,p(u,h+height/2,v),[width,height,width]);
      if(h!==0) continue;
      const f=v-width/2-.002;
      for(let j=1;j<height/.687;j++) {
        const y=j*.687;
        quad(m.walnut,p(u-width/2,y,f),p(u-width/2,y+.012,f),p(u+width/2,y+.012,f),p(u+width/2,y,f));
        quad(m.walnut,p(u+width/2,y,v+width/2+.002),p(u+width/2,y+.012,v+width/2+.002),
          p(u-width/2,y+.012,v+width/2+.002),p(u-width/2,y,v+width/2+.002));
      }
    }
  }
}
