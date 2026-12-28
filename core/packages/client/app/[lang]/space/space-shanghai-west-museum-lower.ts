import { ExtrudeGeometry, Shape, Vector2 } from 'three';
import { at, lower, north, plan } from './space-shanghai-west-museum-plan';
import { type Studio } from './space-shanghai-west-museum-kit';

// Kvadrat describes black Field in the auditorium and Box, white panels
// and hinged ceiling elements in the studio. The 232-seat layout is an
// estimate for a lecture set-up, with two aisles between three banks.
function auditorium(k: Studio) {
  const {m,box,g}=k;
  const profile = new Shape([[-.254,.355],[.135,.355],[.276,.932],[.203,.945],
    [.078,.464],[-.254,.464]].map(([z,h])=>new Vector2(z,h)));
  const seat = new ExtrudeGeometry(profile,{bevelEnabled:false,depth:.478}).rotateY(-Math.PI/2);
  const rowDepth=1.148;
  for(let row=0;row<8;row++) {
    const v=-1.73+row*rowDepth, y=lower+row*.156;
    if(row) {
      // Build the tread from the same pitch as its neighbours. A slot at
      // changing elevations would leave no support beneath the aisle.
      box(m.field,plan,17.47,37.48,v-rowDepth/2,v+rowDepth/2+.004,lower-.033,y);
      for (const u of [23.545,30.867])
        box(m.light,plan,u-.441,u+.441,v-.561,v-.53,y-.004,y+.004);
    }
    for(const [left,num] of [[18.194,9],[24.392,11],[31.712,9]]) {
      const right=left+(num-1)*.563;
      box(m.ink,plan,left-.23,right+.23,v-.143,v+.117,y+.247,y+.364);
      for(const u of [left+.138,(left+right)*.5,right-.138]) {
        box(m.silver,plan,u-.113,u+.113,v-.105,v+.072,y-.008,y+.258);
      }
      for(let n=0;n<num;n++) g.add(seat.clone(),m.field,[left+.239+.563*n,y,v]);
    }
  }
  seat.dispose();
  // A steel rail runs along the back edge of the raised seating deck.
  for(let j=0;j<=12;j++) {
    const u=17.55+j*1.654;
    box(m.ink,plan,u-.036,u+.036,6.77,6.832,lower+1.066,lower+2.16);
  }
  for(const h of [1.532,2.149]) box(m.silver,plan,17.51,37.439,6.764,6.834,lower+h,lower+h+.052);
  // Recessed screen, low stage and slits in the upholstered returns.
  box(m.walnut,plan,17.44,37.62,-14.71,-9.046,lower-.047,lower+.531);
  for(let j=0;j<3;j++) {
    box(m.walnut,plan,24.91,30.22,-9.062,-7.796-j*.417,lower-.017,lower+.177*(j+1));
  }
  box(m.ink,plan,19.65,35.41,-14.831,-14.563,lower+.962,2.55);
  box(m.sky,plan,19.98,35.08,-14.567,-14.472,lower+1.191,2.32);
  for(const [x,sign] of [[16.677,1],[38.136,-1]]) {
    for(let j=0;j<13;j++) {
      const v=-14.81+j*2.423;
      if(sign===1 && v<10.51 && v+2.41>6.16) continue;
      box(m.field,plan,x,x+sign*.071,v,v+2.391,lower+.046,-.038);
      box(m.ink,plan,x+sign*.069,x+sign*.142,v+.112,v+.174,lower+.237,-.62);
    }
  }
  // Frosted clerestory above the absorptive lining on the outer wall.
  for(let j=0;j<13;j++) {
    const v=-14.81+j*2.423;
    box(m.ice,plan,38.152,38.342,v,v+2.391,.089,5.176);
    box(m.ink,plan,38.096,38.191,v-.039,v+.014,-.048,5.36);
  }
  box(m.field,plan,16.57,38.22,16.386,16.978,lower-.009,5.598);
  for(let i=0;i<9;i++) {
    const v=-13.45+3.426*i;
    box(m.field,plan,16.56,38.32,v,v+3.378,5.361,5.621);
    box(m.ink,plan,17,37.92,v-.118,v+.086,5.088,5.41);
    for(const u of [19.36,23.93,31.147,35.704])
      box(m.light,plan,u-.6,u+.6,v-.09,v+.058,5.046,5.146);
  }
  for(const sign of [-1,1]){
    const x=27.46+sign*9.123;
    box(m.ink,plan,x-.36,x+.36,-11.56,-10.71,-2.649,.872);
    g.beam([x,.85,-11.13],[x,5.581,-11.13],.05,m.ink);
    for(let i=0;i<6;i++) box(m.field,plan,x-.304,x+.304,-10.716,-10.627,-2.537+i*.551,-2.061+i*.551);
  }
}

function blackBox(k: Studio) {
  const {box,m,portal}=k;
  const y=lower;
  box(m.field,plan,-6.192,-5.856,-9.92,9.943,y,-.351);
  box(m.field,plan,-6.161,6.112,-9.945,-9.61,y,-.356);
  box(m.field,plan,-6.167,6.125,9.586,9.949,y,-.363);
  portal(m.field,[6.056,-9.943],[6.056,9.936],.323,y,-.368,1.592,4.398,3.33);
  for(let j=0;j<10;j++){
    const v=-9.57+j*1.912;
    box(m.ink,plan,-5.858,-5.831,v,v+.031,y,-.475);
    if (j>2) box(m.ink,plan,5.86,5.918,v,v+.03,y,-.472);
    box(m.field,plan,-5.91,5.941,v,v+1.877,-.594,-.376);
  }
  for(const sign of [-1,1]){
    box(m.light,plan,5.58*sign,5.623*sign,-9.3,9.3,-.633,-.592);
    box(m.ink,plan,sign*1.8-1.36,sign*1.8+1.36,-.638,-.24,y,y+.348);
    box(m.field,plan,sign*1.8-1.408,sign*1.8+1.408,-.749,-.137,y+.344,y+.491);
  }
  box(m.ink,plan,-4.8,4.8,9.341,9.63,y+.71,-1.02);
  box(m.concrete,plan,-4.664,4.664,9.298,9.348,y+.874,-1.186);
  for(let j=0;j<7;j++){
    const x=-3.47+j*1.047;
    const h=Math.sin(j*1.786)*.548;
    box(j%2?m.print:m.sea,plan,x-.133,x+.148,9.261,9.317,-3.891+h,-2.243-h*.376);
  }
}

function education(k: Studio) {
  const {box,column,m,g}=k;
  const y=lower;
  for (const s of [-1,1]) {
    const v=s*12.954;
    for(let i=0;i<11;i++) {
      const u=5.716+i*2.622;
      box(m.white,north,u,u+2.601,v,v+s*.17,y+.126,-.084);
      box(m.ice,north,u+.011,u+2.588,v+s*.013,v+s*.137,.087,5.15);
    }
  }
  for(let j=0;j<9;j++) {
    const x=6.086+3.14*j;
    box(m.white,north,x,x+3.109,-12.922,12.914,5.271,5.618);
    for (const t of [-1,1])
      box(m.sky,north,x+.44,x+2.75,t*.461,t*11.975,5.247,5.304);
  }
  // The central worktables face the daylight wall. Keep a broad, continuous
  // passage along the core and beside the entrance to the workshop.
  for(const [ix,u] of [11.48,18.646,25.812].entries())for(const v of [-5.971,3.334]){
    box(m.oak,north,u-1.389,u+1.389,v-.69,v+.69,y+.646,y+.722);
    for(const t of [-1,1]) {
      box(m.white,north,u+t*1.087-.071,u+t*1.087+.071,v-.526,v+.526,y,y+.653);
      for(let a=0;a<2;a++) {
        const p=at(north,u-.697+1.394*a,v+1.08*t);
        column(m.oak,p,y,y+.384,.21,.113,7);
        column([m.blue,m.rust,m.ochre][(ix+a)%3],p,y+.373,y+.433,.246,.242,8);
      }
      box(m.print,north,u-.34+t*.672,u+.34+t*.672,v-.22,v+.239,y+.718,y+.763);
    }
    column(m.silver,at(north,u,v),y+.722,y+.922,.11,.12,8);
    for(let i=0;i<4;i++)g.beam(north(u,y+.86,v),north(u-.11+.074*i,y+1.052+.018*i,v+.043*(i%2)),.027,i%2?m.rust:m.blue,.027);
  }
  for(let i=0;i<6;i++) {
    const x=7.65+i*4.88;
    box(m.edge,north,x-.741,x+.741,-11.33,-10.1,y,y+.13);
    box(m.oak,north,x-.907,x+.907,-11.41,-9.93,y+.128,y+.93);
    box(m.white,north,x-.974,x+.974,-11.5,-9.83,y+.9,y+.964);
    for(const s of [-1,1])
      box(i%2?m.sea:m.ochre,north,x+s*.487-.371,x+s*.487+.371,-10.021,-9.892,y+.266,y+.782);
  }
}

export function lowerRooms(k: Studio) {
  auditorium(k);
  blackBox(k);
  education(k);
}
