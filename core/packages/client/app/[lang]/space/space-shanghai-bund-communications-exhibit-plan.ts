import type { Face, Plan, Point } from './space-shanghai-block';
import { along, both, frame, lanePlan } from './space-shanghai-bund-communications-hall-kit';
import { end, height, left, pier, right, side, turn, width, type Mat, type Museum } from './space-shanghai-bund-communications-exhibit-kit';

// Measured against the existing portal. A clear strip behind the opening
// screen connects the end gallery back to the other side of the same room.
export const exhibitPlan:Plan=[
  [left,9.138],[-3.84,9.138],[-3.84,8.336],[3.84,8.336],[3.84,9.138],
  [right,9.138],[right,turn],[-1.693,turn],lanePlan(width,0),lanePlan(width,end),
  lanePlan(-width,end),lanePlan(-width,0),[left,18.46],
];

function landing(k:Museum) {
  const {street,entry:f,slab,box,sheet,round,m}=k;
  // The first-floor sign sits just in front of the straight landing. Cap
  // its curved edge under the existing bowed rail and the central posts.
  const arc=(i:number,t:number):Point=>[.2115*i,5.93+.183*(i/10)**2+t];
  const rim=(t:number):Plan=>[
    ...Array.from({length:21},(_,i)=>arc(i-10,t)),[2.115,6.124],[-2.115,6.124],
  ];
  slab(street,rim(-.064),3.043,.14,m.maple);
  slab(street,rim(-.071),3.082,.029,m.bronze);
  slab(street,rim(-.073),3.149,.019,m.gold);
  for(const s of both) {
    box(f,s*1.13,-.019,7.194,.113,2.254,2.319,m.steel);
    const liner=frame(f,s*1.071,7.204,-s*side);
    for(const u of [-.536,.536]) {
      sheet(liner,u,.106,0,1.061,2.021,m.bronze);
      sheet(liner,u,.134,-.003,1.007,1.966,m.warm);
    }
    box(f,s*1.059,.001,7.206,.051,.102,2.266,m.bronze);
    box(f,s*1.05,.825,7.268,.043,.058,2.102,m.gold);
    box(f,s*1.044,2.109,7.194,.059,.074,2.295,m.bronze);
    box(f,s*2.455,-.029,8.264,2.786,height+.05,.144,m.warm);
    box(f,s*3.901,-.024,8.743,.122,height+.024,.822,m.warm);
    box(f,s*1.126,.002,8.351,.148,2.234,.087,m.steel);
    box(f,s*1.103,.012,8.404,.051,2.198,.024,m.gold);
  }
  box(f,0,2.181,8.289,2.131,height-2.18,.094,m.warm);
  box(f,0,2.149,8.351,2.256,.077,.087,m.steel);
  for(const d of [6.61,7.824]) {
    round(f,0,2.171,d,.058,.019,m.steel);
    round(f,0,2.167,d,.039,.011,m.opal);
  }
}

export function partitions(k:Museum) {
  const {entry:f,lane:l,slab,box,sheet,tile,m}=k;
  landing(k);
  slab(f,exhibitPlan,-.038,.038,m.ivory);
  slab(f,exhibitPlan,height,.085,m.white);
  // A continuous skirt follows the public side of each perimeter wall.
  function edge(wall:Face,len:number,mat:Mat,rail:Mat=m.zinc) {
    box(wall,0,-.011,.059,len+.012,height+.036,.118,mat);
    box(wall,0,-.002,-.011,len,.065,.024,rail);
  }
  function link(a:Point,b:Point,mat:Mat) {
    const segment=along(f,a,b);
    edge(segment.face,segment.width,mat);
  }
  link([left,9.138],[left,18.46],m.red);
  link([left,18.46],lanePlan(-width,0),m.red);
  link(lanePlan(width,0),[-1.693,turn],m.orange);
  link([-1.693,turn],[right,turn],m.warm);
  edge(frame(f,(left-3.84)/2,9.138,Math.PI),-left-3.84,m.red,m.bronze);
  edge(frame(f,(right+3.84)/2,9.138,Math.PI),right-3.84,m.grey);
  edge(frame(f,right,(9.138+turn)/2,-side),turn-9.138,m.orange,m.bronze);
  for(const s of both) {
    const inner=frame(f,s*3.84,13.378,-s*side);
    edge(inner,2.994,m.warm,m.bronze);
    sheet(frame(f,s*3.962,13.378,s*side),0,.012,0,2.995,height-.01,s<0?m.red:m.grey);
    box(f,s*3.902,2.339,10.512,.124,height-2.338,2.756,m.warm);
    for(const d of [9.176,11.861]) {
      box(f,s*3.866,0,d,.198,2.371,.091,m.steel);
      box(f,s*3.761,.042,d,.021,2.236,.039,m.gold);
    }
    box(f,s*3.872,2.307,10.513,.202,.062,2.73,m.steel);
    box(f,s*3.754,2.319,10.513,.036,.021,2.709,m.gold);
  }
  box(f,-.999,-.011,14.915,9.92,height+.02,.15,m.grey);
  sheet(f,-4.947,0,14.837,1.978,height,m.red);
  box(f,-5.944,-.009,16.19,.138,height+.023,2.714,m.red);
  sheet(frame(f,-5.871,16.213,side),0,.005,0,2.666,height-.005,m.grey);
  box(f,-5.861,-.012,11.994,3.836,height+.032,.142,m.red);
  box(f,-7.797,.005,11.994,.042,height-.004,.159,m.gold);
  slab(f,[[-6.013,turn],[-5.875,turn],lanePlan(pier,0),lanePlan(-pier,0)],-.004,height+.012,m.grey);

  // The bay at the middle of each long wall is reserved for the suspended
  // paintings, with red bromeliads below. The doors at the two ends are
  // staggered and remain physically open on the walk mesh.
  box(l,0,-.001,9.846,2*pier,height+.019,19.693,m.grey);
  for(const s of both) {
    const blue=s<0?m.blue:m.orange;
    const inner=frame(l,s*pier,0,s*side);
    const outer=frame(l,s*width,0,-s*side);
    edge(frame(l,s*width,end/2,-s*side),end,m.grey,s<0?m.blue:m.orange);
    for(const [a,b] of [[0,8.42],[11.72,19.61]]) {
      sheet(inner,s*(a+b)/2,0,-.003,b-a,height,blue);
      sheet(outer,-s*(a+b)/2,.001,-.005,b-a,height-.001,a>10?m.blue:blue);
      box(l,s*(pier+.009),0,(a+b)/2,.026,.058,b-a,m.steel);
    }
    for(const d of [8.42,11.72,19.61]) {
      const x=s*(d===11.72?2.24:3.92);
      box(l,x,-.004,d,2.6,height+.012,.144,d===11.72?m.grey:blue);
      if(d===11.72) sheet(frame(l,x,d+.076,Math.PI),0,.001,0,2.6,height-.001,blue);
      if(d===8.42) sheet(frame(l,x,d+.076,Math.PI),0,.001,0,2.6,height-.001,m.grey);
    }
  }
  edge(frame(l,0,end),width*2,m.grey,m.zinc);
  // Flush movement joints. Their joints sit on the floor's positive face.
  for(let j=1;j<=20;j++) tile(l,0,.0016,1.2*j,2*width,.005,m.grey);
  for(let i=-4;i<=4;i++) tile(l,i*1.2,.0018,end/2,.004,end,m.grey);
  for(let j=1;j<=7;j++) tile(f,(left+right)/2,.0016,9.138+j*1.025,right-left,.004,m.grey);
  for(let i=-8;i<=7;i++) tile(f,i*1.2,.0018,(turn+9.138)/2,.005,turn-9.138,m.grey);
}
