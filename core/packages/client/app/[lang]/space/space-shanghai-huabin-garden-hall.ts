import { localFace } from './space-shanghai-block';
import { paving } from './space-shanghai-huabin-garden-paths';
import { gardenHall as hall, hallPaving, hallPoint, hallReturn, hallStair } from './space-shanghai-huabin-garden-plan';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

// The 2018 vertical and oblique views agree on the peach-tiled roof,
// blue joints, paired rooflights and dogleg west wing. The shadowed
// walls and partially hidden steps are proportional reconstructions.
const grade=paving-.024, roof=grade+3.94;
const front=localFace(...hall.centre,hall.yaw);
const boxAt=(p: Plot, f: typeof front, yaw: number)=>
  (key: string,u: number,y: number,v: number,w: number,h: number,d: number)=>
    p.box(key,...f(u,y,v),w,h,d,yaw);

export function gardenHall(p: Plot) {
  p.surface('hall-wall','concrete',0x956553,.04,.78,.021);
  p.surface('hall-glass','glazing',0x547785,.35,.26,.12,true);
  const box=boxAt(p,front,hall.yaw);
  const { width:w, depth:d }=hall;
  for (let i=0;i<hallPaving.length;i++) p.slab('flags',hallPaving[i],grade-.179,grade-.002*i);
  box('hall-wall',0,grade+1.83,0,w,4,d);
  box('seat',0,grade+.137,0,w+.12,.29,d+.118);
  box('rose',0,roof-.069,0,w+.34,.138,d+.34);
  for (const side of [-1,1]) {
    box('blue',0,roof+.07,side*(d/2+.09),w+.4,.173,.15);
    // Windows open toward the garden. The last two bays on the west
    // end meet the L-shaped wing and its stairs.
    for (let j=-4;j<=6;j++) {
      const u=j*3.91, v=side*(d/2+.052), entrance=j===0 && side===1;
      const bottom=entrance ? .016 : .893;
      box('mat',u,grade+1.792,v,2.67,2.368,.133);
      box('hall-glass',u,grade+(bottom+2.85)/2,v+side*.078,2.47,2.85-bottom,.091);
      box('curb',u,grade+(bottom+2.85)/2,v+side*.139,.063,2.85-bottom,.083);
      box('curb',u,grade+2.375,v+side*.14,2.47,.064,.083);
      box('curb',u,grade+2.973,v+side*.245,2.91,.137,.739);
      if (entrance) box('seat',u,grade+3.12,v+side*.85,3.89,.212,2.1);
    }
  }
  box('blue',0,roof+.007,0,w,.014,.136);
  for (let i=-6;i<=6;i++) box('blue',i*4.06,roof+.007,0,.141,.014,d);
  // The smaller central volume carries a set of triangular rooflights.
  const high=roof+3.27;
  box('hall-wall',-3.1,roof+1.63,2.41,8.82,3.26,5.79);
  box('seat',-3.1,high-.015,2.41,9.04,.132,6.07);
  for (let j=0;j<3;j++) box('hall-glass',-5.88+j*2.78,roof+1.731,-.504,.494,.697,.066);
  for (let j=0;j<2;j++) for (let k=0;k<2;k++) {
    const u=-6.87+j*4.05,v=-.106+k*2.68;
    const corners=[front(u,high+.19,v),front(u,high+.19,v+2.21),
      front(u+3.47,high+.19,v+2.21),front(u+3.47,high+.19,v)];
    triangles(p,corners);
  }
  // The free-standing light near the east end is rotated on the grid.
  const at=localFace(...hallPoint(15.87,-.43),-.193);
  const edges=[at(-2.88,roof+.11,-2.88),at(-2.88,roof+.11,2.88),
    at(2.88,roof+.11,2.88),at(2.88,roof+.11,-2.88)];
  const apex=at(0,roof+1.076);
  for (let i=0;i<4;i++) {
    const a=edges[i], b=edges[(i+1)%4];
    p.tri('hall-glass',a,b,apex);
    p.beam('seat',a,b,.146);
    p.beam('seat',a,apex,.095);
  }
  westWing(p);
}

function triangles(p: Plot, corners: Vec3[]) {
  const [a,b,c,d]=corners;
  p.tri('hall-glass',a,b,c);
  p.tri('hall-glass',a,c,d);
  for (let i=0;i<4;i++) p.beam('curb',corners[i],corners[(i+1)%4],.138);
  p.beam('curb',a,c,.186);
}

function westWing(p: Plot) {
  p.slab('hall-wall',hallReturn,grade-.14,roof+.474);
  p.slab('seat',hallReturn,roof+.47,roof+.634);
  p.line('curb',hallReturn,roof+.722,.133,.165,true);
  const back=localFace(...hall.west,hall.returnYaw);
  const box=boxAt(p,back,hall.returnYaw);
  for (let i=-2;i<=2;i++) {
    box('mat',i*4.08,grade+2.18,-7.481,1.874,1.26,.119);
    box('hall-glass',i*4.08,grade+2.18,-7.554,1.724,1.112,.047);
    box('curb',i*4.08,grade+2.86,-7.69,2.122,.126,.664);
  }
  for (let i=0;i<3;i++) {
    const u=-1.63+3.58*i;
    triangles(p,[back(u,roof+.76,-6.24),back(u,roof+.76,-3.53),
      back(u+3.17,roof+.76,-3.53),back(u+3.17,roof+.76,-6.24)]);
  }
  const steps=localFace(...hallStair,hall.yaw);
  const tread=boxAt(p,steps,hall.yaw);
  for (let i=0;i<21;i++) {
    const h=3.94*(i+1)/21;
    tread('curb',-2.84+i*.284,grade-.064+h/2,0,.285,h+.128,5.86);
  }
  for (const side of [-1,1]) {
    const v=side*2.845;
    p.beam('seat',steps(-2.911,grade+.981,v),steps(2.966,roof+.91,v),.093);
    for (let j=0;j<=5;j++) {
      const h=grade+.18+j*.75;
      p.beam('seat',steps(-2.84+j*1.139,h-.14,v),steps(-2.84+j*1.139,h+.91,v),.073);
    }
  }
}
