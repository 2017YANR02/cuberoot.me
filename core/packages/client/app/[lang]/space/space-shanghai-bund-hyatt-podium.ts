import { between, front, length, offsetPoint, planPoint, type Plan, type Point } from './space-shanghai-block';
import { axis, level, lobby, orient, pair, seq, type Hotel } from './space-shanghai-bund-hyatt-kit';

// The porte cochère and the street elevation are concentric with the
// motor court. Its flanks turn out into the circular Tea Room and the
// east restaurant. Keep the four non-rectangular service corners at rear.
const lobe = (side:number, i:number):Point => {
  const t=2.52*i/18;
  return [side*(44.4+10.6*Math.cos(t)),20.2+10.6*Math.sin(t)];
};
const [edge,depth]=lobe(1,18), r=(edge*edge+depth*depth)/(2*depth);
export const courtEnd = 44;
export const recess = (x:number) => r-Math.sqrt(r*r-x*x);
const frontAt = (x:number) => planPoint(axis,x,recess(x));

export function podium(s: Hotel) {
  const { m,outline,box,face,cap }=s;
  const lot=outline(189037696);
  const wing = (side:number):Plan => [
    ...seq(19).map(i=>planPoint(axis,...lobe(side,i))),
    ...seq(10).map(i=>frontAt(side*(edge+(16-edge)*(i+1)/10))),
  ];
  const east=wing(1),west=wing(-1).reverse();
  const rear=[lot[10],lot[11],lot[0],lot[1]];
  const ring=[...west,...rear,...east];
  const top=level(0);
  cap([...ring,planPoint(axis,16,-courtEnd),planPoint(axis,-16,-courtEnd)],top,m.paving);
  for (let i=0;i<ring.length-1;i++) {
    const a=ring[i], b=ring[i+1], d=length(a,b);
    const f=front(a,b), n=Math.ceil(d/4.532), w=d/n;
    const street = i>=28 && i<=32;
    const rounded = i>=10 && i<28 || i>=33 && i<51;
    const dark = street && i!==30;
    for (const k of seq(n)) {
      const x=w*(k-(n-1)/2);
      face(f,x,-.32,lobby+.421,w,.003,m.charcoal);
      for (const [low,hi] of [[lobby+.421,4.99],[5.876,9.372]]) {
        const base=low<2;
        const blind=dark && (i===29 || k%3===1);
        face(f,x,low,hi,w,0,blind ? m.shell : m.shops,i*23+k*2,base?0:1,rounded?1:2,1);
        if (!blind) {
          face(f,x,hi-.822,hi-.749,w,.025,m.bronze);
          face(f,x+w*.5,low,hi,.137,.129,m.bronze);
        }
      }
      if ((!rounded && k%2===0) || rounded && i%3===1) {
        box(f,x-w/2,5.234,.116,rounded?.288:.517,10.312,.49,m.shell);
        box(f,x-w/2,1.017,.129,rounded?.32:.56,1.57,.512,m.charcoal);
        face(f,x-w/2,2.68,4.142,.126,.382,m.glow);
      }
    }
    face(f,0,4.99,5.876,d,.003,m.shell);
    face(f,0,9.372,top,d,0,m.shell);
    face(f,0,10.29,10.814,d,.019,m.bronze);
    for (const y of [5.641,9.572,13.849]) {
      s.ledge(f,0,y,.141,d+.09,.178,.52,m.sill);
      face(f,0,y-.144,y-.098,d,.102,m.glow);
    }
    if (rounded) for (const y of [11.3,12.794]) face(f,0,y,y+.092,d,.025,m.pale);
  }
  for (const sign of pair) {
    const wall=orient(axis,sign*16,(recess(16)-courtEnd)/2,-sign*Math.PI/2);
    face(wall,0,10.597,top,courtEnd+recess(16),0,m.shell);
  }
  for (const sign of pair) {
    const plant=orient(axis,sign*37,-37.3,sign*.124);
    box(plant,0,top+.643,0,13.372,1.49,7.49,m.pale);
    for (const j of seq(3)) {
      const x=(j-1)*4.17;
      s.drum(plant,x,top+1.422,0,1.591,.127,m.iron,1.591,16);
      for(const k of seq(5)) box(plant,x,top+1.51,(k-2)*.489,3.316,.057,.073,m.zinc);
    }
  }
}

function portal(s: Hotel) {
  const {m,box,face,drum,mark}=s;
  for (const i of seq(16)) {
    const x=16-i*2;
    const a=frontAt(x), b=frontAt(x-2), f=front(a,b), w=length(a,b);
    const open=i===7 || i===8;
    if (!open) {
      face(f,0,lobby,4.36,w,0,m.clear);
      box(f,w/2,lobby+2.066,0,.114,4.132,.234,m.pale);
    }
    face(f,0,4.36,10.99,w,0,m.clear);
    box(f,w/2,7.77,.002,.115,6.886,.273,m.pale);
    for(const y of [4.409,6.348,8.537,10.786]) box(f,0,y,.019,w+.01,.105,.232,m.pale);
    // Black fabric sun screens suspended behind the tall glazed entrance.
    if (i>0 && i<15) face(f,0,4.77,10.406,-w+.246,-.312,m.iron);
  }
  for (const sign of pair) {
    box(axis,sign*2.083,2.367,.008,.239,4.274,.519,m.bronze);
    const leaf=orient(axis,sign*2.043,-.138,sign*1.452);
    box(leaf,sign*-.879,1.907,0,1.758,3.229,.072,m.clear);
    for (const x of [0,-1.726]) box(leaf,x*sign,1.916,0,.092,3.285,.084,m.gold);
    for (const y of [.397,3.486]) box(leaf,sign*-.849,y,0,1.744,.112,.109,m.bronze);
    box(leaf,sign*-1.479,1.559,.139,.051,1.231,.062,m.gold);
    for (const y of [1.003,2.107]) box(leaf,sign*-1.479,y,.096,.049,.044,.113,m.gold);
    const x=sign*4.126, z=.604;
    drum(axis,x,3.642,z,1.849,.238,m.bronze,1.849,32);
    drum(axis,x,3.516,z,1.799,.028,m.opal,1.799,32);
    drum(axis,x,1.867,z,.094,3.164,m.bronze);
    for (const k of seq(3)) {
      const pane=orient(axis,x,z,k*Math.PI*2/3+.313);
      face(pane,.896,lobby,3.497,1.638,0,m.clear);
      box(pane,1.68,1.871,0,.081,3.181,.073,m.bronze);
      box(pane,.864,.426,0,1.61,.215,.061,m.bronze);
    }
    for(const d of pair) {
      for(const k of seq(5)) {
        const point=(i:number) => planPoint(axis,x+1.755*d*Math.cos((i-2.5)*.261),z+1.755*Math.sin((i-2.5)*.261));
        const a=point(k),b=point(k+1);
        face(front(a,b),0,lobby,3.55,length(a,b),0,m.clear);
      }
    }
    box(axis,sign*6.226,2.337,.547,.438,4.271,.79,m.bronze);
    box(axis,sign*6.228,2.399,.954,.154,2.912,.056,m.glow);
  }
  box(axis,0,4.031,.497,12.478,.993,1.137,m.bronze);
  box(axis,0,3.553,.517,12.62,.087,1.208,m.gold);
  mark(axis,'HYATT ON THE BUND',4.045,1.08,7.118,.462,m.opal);
}

function canopy(s: Hotel) {
  const { m,box,quad,drum,face }=s;
  const h=7.329;
  const xAt=(i:number)=>(i-7)*2.174;
  const at=(x:number,j:number,y:number) => axis(x,h+y,recess(x)+.052+(25.694-.0112*x*x-recess(x))*j/10);
  for(const i of seq(14)) {
    const a=xAt(i), b=xAt(i+1);
    for (const j of seq(10)) {
      quad(m.clear,at(a,j+1,0),at(b,j+1,0),at(b,j,0),at(a,j,0));
      if (i===0 || i===13) quad(m.clear,at(a,j+1,-.149),at(b,j+1,-.149),at(b,j,-.149),at(a,j,-.149));
    }
    const p=at(a,10,0),q=at(b,10,0);
    const start: Point=[q[0],q[2]], end: Point=[p[0],p[2]],f=front(start,end);
    const width=length(start,end);
    box(f,0,h-.097,0,width+.021,.53,.374,m.pale);
    face(f,0,h-.251,h-.147,width,.204,m.glow);
  }
  for(const i of seq(15)) {
    const x=xAt(i),d=25.694-.0112*x*x-recess(x);
    box(axis,x,h-.111,recess(x)+.052+d*.5,.137,.244,d+.151,m.zinc);
    for(const k of [2,5,8])if (i%2===1) {
      const z=recess(x)+.052+d*k/10;
      drum(axis,x,h-.514,z,.173,.196,m.opal,.117,8);
    }
  }
  for(const i of seq(11)) {
    const height=i%5===0?.412:.211;
    for(const j of seq(4)) {
      const a=xAt(j*3.5),b=xAt((j+1)*3.5);
      s.g.beam(at(a,i,-.249),at(b,i,-.249),.155,m.pale,height);
    }
  }
  for(const sign of pair) {
    const x=sign*11.84;
    box(axis,x,6.821,13.229,.521,.653,22.38,m.pale);
    box(axis,x,6.477,13.246,.276,.069,22.369,m.glow);
    for(const z of [4.29,23.973]) {
      drum(axis,x,3.443,z,.272,6.459,m.pale,.302,16);
      drum(axis,x,.793,z,.383,1.21,m.charcoal,.383,16);
      drum(axis,x,1.421,z,.355,.056,m.gold,.355,16);
      for(const d of pair) s.g.beam(axis(x,5.173,z),axis(x+d*1.96,6.964,z),.179,m.pale,.183,true);
    }
  }
}

// Huangpu Road (47270944) bends towards the western driveway. Keep
// the frontage on the north lip of its carriageway, including the two
// kerb cuts where the arrival loop (189037698) returns to the street.
function driveway(s: Hotel) {
  const { m,quad,box }=s;
  const lip=(x:number) => 40.254-2.422+(x+20.264)*(x< -20.264 ? .03567 : .04692);
  const u=[-60,-56.908,-44,-32,-22.577,-20.264,-17.76,-6,6,18.259,20.765,23.014,36,48,60];
  for (let i=1;i<u.length;i++) {
    const a=u[i-1],b=u[i],p=lip(a),q=lip(b);
    quad(m.paving,axis(a,.173,p),axis(b,.173,q),axis(b,.173,35.625),axis(a,.173,35.625));
    const kerb=front(planPoint(axis,b,q),planPoint(axis,a,p));
    const slot=i===5 || i===6 || i===10 || i===11;
    box(kerb,0,.073,0,Math.hypot(a-b,p-q),slot?.185:.262,.185,m.sill);
  }
  const corners: Plan=[[-20.19,37.696],[-19.66,20.282],[-7.791,7.387],[8.13,7.594],[20.018,24.071],[20.661,39.634]];
  const road: Plan=[corners[0]];
  for(const i of [1,2,3,4]) {
    const a=between(corners[i],corners[i-1],.24),b=between(corners[i],corners[i+1],.24);
    for(const k of seq(6)) {
      const t=k/5;
      road.push(between(between(a,corners[i],t),between(corners[i],b,t),t));
    }
  }
  road.push(corners.at(-1)!);
  const curve=road.map(([x,z])=>planPoint(axis,x,z));
  const vertex=(i:number,d:number,h:number): [number,number,number]=>{
    const [x,z]=offsetPoint(curve,i,-d);
    return [x,h,z];
  };
  for(const d of pair) for(let i=1;i<curve.length;i++) {
    const a=d*2.146-.124,b=d*2.146+.124;
    quad(m.charcoal,vertex(i-1,a,.18),vertex(i,a,.18),vertex(i,b,.18),vertex(i-1,b,.18));
    const c=d*2.146-.021,e=d*2.146+.021;
    quad(m.gold,vertex(i-1,c,.193),vertex(i,c,.193),vertex(i,e,.193),vertex(i-1,e,.193));
  }
}

function arrival(s: Hotel) {
  const {m,over,box,oval,drum,mark}=s;
  // The two branches of OSM service way 189037698 run on either
  // side of the island. Paving is kept below the entrance threshold.
  for (const i of seq(12)) for(const j of seq(4)) {
    const x=(i-5.5)*10, z=4.125+9*j;
    over(axis,x,.173,z,10,9,m.paving);
  }
  driveway(s);
  for(const sign of pair) {
    const row=orient(axis,sign*7.23,22.4);
    for(const i of seq(8)) {
      const z=i*2.619+5.88;
      over(axis,sign*23.941,.184,z,1.123,2.58,m.shell);
    }
    for (const [x,z] of [[6.837,4.682],[8.824,4.991],[10.473,5.761]]) {
      drum(axis,sign*x,.712,z,.111,1.101,m.pale,.091,10);
      drum(axis,sign*x,1.193,z,.104,.073,m.glow,.104,10);
    }
    for (const x of [22.21,41.31]) {
      const at=orient(row,sign*x,10.566);
      box(at,0,.52,0,6.717,.692,2.34,m.charcoal);
      box(at,0,.869,0,6.94,.12,2.527,m.sill);
      for (const k of seq(11)) {
        oval(at,(k-5)*.563,1.147,.069*Math.sin(k),.758,.519+.071*Math.sin(4*k),.863,k%3?m.leaf:m.sage);
      }
      for (const z of [-1.34,1.34]) box(at,0,.739,z,6.712,.047,.075,m.glow);
    }
    for (const z of [15.414,26.596]) {
      const x=sign*30.726;
      drum(axis,x,.618,z,1.108,.88,m.bronze,1.374,16);
      drum(axis,x,1.529,z,.127,1.337,m.bronze,.096);
      oval(axis,x,2.577,z,1.446,1.017,1.442,m.leaf,1);
      for(const k of seq(6)) oval(axis,x+Math.cos(k)*.795,2.891,z+Math.sin(k)*.781,.583,.648,.583,m.sage);
    }
  }
  box(axis,0,.618,23.976,16.91,.91,5.378,m.charcoal);
  box(axis,0,1.068,23.976,17.131,.106,5.512,m.pale);
  box(axis,0,1.077,25.518,13.338,1.671,.662,m.bronze);
  box(axis,0,1.872,25.518,13.52,.131,.831,m.gold);
  mark(orient(axis,0,25.91),'HYATT ON THE BUND',1.329,0,9.36,.541,m.opal);
  for(const k of seq(19)) {
    const x=(k-9)*.842;
    oval(axis,x,1.41,24.481,.866,.546,.764,k%4?m.sage:m.leaf);
    for(const j of [0,1]) oval(axis,x+.365*j,1.698+.156*Math.sin(k),23.17+j,.53,.836,.781,m.leaf);
  }
}

export function forecourt(s: Hotel) {
  portal(s);
  canopy(s);
  arrival(s);
}
