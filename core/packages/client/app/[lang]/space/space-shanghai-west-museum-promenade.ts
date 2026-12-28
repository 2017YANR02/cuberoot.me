import { BoxGeometry, ExtrudeGeometry, IcosahedronGeometry, Shape, Vector2 } from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { apron, at, cut, lower, north, northCorner, onNorthWall, piano, plan, westA, westB } from './space-shanghai-west-museum-plan';
import { edge, flight, type Studio } from './space-shanghai-west-museum-kit';

function tree(k: Studio,u:number,v:number,y:number,h:number,i:number) {
  const {g,m,column,box}=k;
  const spread=h*.293;
  box(m.shadow,plan,u-.82,u+.82,v-.82,v+.82,y-.09,y+.027);
  box(m.green,plan,u-.736,u+.736,v-.736,v+.736,y+.013,y+.042);
  column(m.bark,[u,v],y+.017,y+h*.65,h*.024,h*.011,8);
  for(let j=0;j<5;j++) {
    const t=2.4*j+i*3.2, x=u+Math.cos(t)*spread*.679, z=v+Math.sin(t)*spread*.679;
    const b=y+h*(.608+.074*(j%3));
    g.beam([u,y+h*(.369+.04*j),v],[x,b,z],.12,m.bark,.126);
    const geo=new IcosahedronGeometry(1,0);
    const p=geo.getAttribute('position');
    for(let r=0;r<p.count;r++){
      const a=p.getX(r),b=p.getY(r),c=p.getZ(r);
      const d=.93+.105*Math.cos(a*3.41+b*5.89+c*9.11+i+j);
      p.setXYZ(r,a*d,b*d,c*d);
    }
    geo.computeVertexNormals();
    geo.scale(spread*.81,spread*1.063,spread*.796).rotateY(t);
    g.add(geo,j%3===0?m.green:m.fern,[x,b+.133,z]);
  }
  g.add(new IcosahedronGeometry(spread*.87,1).scale(1,.87,.89).rotateY(i),m.fern,[u,y+h*.878,v]);
}

function street(k: Studio) {
  const {box,m,slab}=k;
  const square: Plan = [
    [-69.92,-14.1],[-57,-20],[-45,-24],[-27,-29.75],[-8,-33.76],[5,-33.52],
    [39.6,-27.18],[43,-18],[44,27],[33,50],[22,58],[1,50],[-23,44.5],[-47,31],[-70,19],
  ];
  slab(m.stone,square,-.645,-.019,[cut]);
  // Keep both faces of the Longteng gate and the northern end window free.
  for(const [i,x] of [46.3,39.31,32.32,25.33,18.34,11.35,4.36].entries()) {
    const [u,v]=at(north,x,-18.52);
    tree(k,u,v,-.019,5.66+(i*67%13)*.182,i);
    if(i%2===1) {
      for (let n=0;n<5;n++) box(m.oak,north,x-1.52,x+1.52,-16.991+.121*n,-16.886+.121*n,.391,.465);
      for (const s of [-1,1]) box(m.ink,north,x+s*1.07-.092,x+s*1.07+.092,-16.93,-16.46,-.023,.392);
    }
  }
  for(const [i,[x,z]] of [[15,26.1],[20.83,28.84],[25.11,25.09]].entries())
    tree(k,x,z,-.019,5.57+i*.7,18+i);
  // Threshold and the joints of the door mat extend only as far as the
  // exterior apron, never across the door opening or down into the stair.
  const gate=edge(westA,westB).f;
  box(m.shadow,gate,1.62,6.88,.07,2.357,-.053,.004);
  for(let i=0;i<14;i++) box(m.silver,gate,1.76,6.74,.18+i*.151,.217+i*.151,.001,.01);
  for(const x of [-22.71,-20.1,-17.49,-14.88]) {
    k.column(m.silver,[x,41.8],-.067,.645,.082,.083,10);
    k.column(m.light,[x,41.8],.62,.683,.083,.08,10);
    k.column(m.ink,[x,41.8],.679,.712,.087,.087,10);
  }
}

function ramps(k: Studio) {
  const {box,m,g}=k;
  // The adjacent flights go in opposite directions, to +6 on the café
  // roof or to -6 under the gallery. Neither depends on a sloped collider.
  for (const upper of [true,false]) {
    const start=upper?-47.8:-28.94, dir=upper?1:-1;
    const rise=upper?0:lower, width=upper?6.02:4.32, v=upper?-18.47:-12.716;
    const run=upper?6.5:5.46, landing=upper?2.25:1.66;
    for (let j=0;j<3;j++) {
      const x=start+dir*j*(run+landing), y=rise+j*2, end=x+dir*run;
      flight(k,[x,v],[end,v],width,y,y+2,12,true);
      if (j<2) box(m.stone,plan,end,end+dir*landing,v-width/2,v+width/2,y+1.65,y+2);
      for(const sign of [-1,1]) {
        const z=v+sign*(width/2+.097), a=Math.atan2(2,dir*run);
        g.add(new BoxGeometry(Math.hypot(run,2),1.718,.234).rotateZ(a),m.white,
          [(x+end)/2,y+1.249,z]);
        g.add(new BoxGeometry(Math.hypot(run,2)+.021,.064,.296).rotateZ(a),m.edge,
          [(x+end)/2,y+2.152,z]);
        const rail=z-sign*.23;
        g.beam([x,y+1.014,rail],[end,y+3.014,rail],.057,m.silver,.057,true);
        for(let n=1;n<5;n++){
          const t=n/5, a=x+dir*run*t;
          box(m.silver,plan,a-.025,a+.025,z,rail,y+.98+t*2,y+1.02+t*2);
        }
        if(j===2)continue;
        box(m.white,plan,end-.018*dir,end+dir*(landing+.018),z-.115,z+.115,y+1.455,y+3.13);
        box(m.edge,plan,end,end+dir*landing,z-.144,z+.144,y+3.119,y+3.18);
        g.beam([end,y+3.014,rail],[end+dir*landing,y+3.014,rail],.057,m.silver,.057,true);
      }
    }
  }
  // In section BB the white side of the stair descends to the court.
  box(m.concrete,plan,-48.68,-33.22,-15.246,-14.928,lower,.011);
  box(m.concrete,plan,-48.792,-48.514,-15.22,onNorthWall(-48.65),lower,-.029);
  k.slab(m.concrete,[[-48.68,-10.41],[-28.957,-10.41],[-28.957,onNorthWall(-28.957)],
    [-48.68,onNorthWall(-48.68)]],lower,-.12);
  k.guard([-28.96,-10.41],[-28.96,onNorthWall(-28.96)],-.12);
  const profile = new Shape([[-47.8,-.26],[-47.8,-.099],[-41.3,1.901],[-39.05,1.901],
    [-32.55,3.901],[-30.3,3.901],[-23.8,5.901],[-23.8,-.26]].map(([x,y])=>new Vector2(x,y)));
  g.add(new ExtrudeGeometry(profile,{bevelEnabled:false,depth:6.447}),m.white,[0,0,-21.52]);
}

function lowerGarden(k: Studio) {
  const {box,slab,wall,m}=k;
  const court: Plan = [[-48.78,-15],[-11.4,-15],northCorner,[-48.78,onNorthWall(-48.78)]];
  slab(m.stone,court,lower-.422,lower-.015);
  for(const [i,[x,v,h]] of [[-24.46,-7.08,5.28],[-18.41,-5.977,6.13],[-24.716,-13.061,5.48],[-16.52,-12.43,6.3]].entries())
    tree(k,x,v,lower-.015,h,23+i);
  for (let n=0;n<4;n++)box(m.oak,plan,-23.41,-19.175,-5.33+.156*n,-5.19+.156*n,lower+.386,lower+.461);
  for(const u of [-23.016,-20.018])box(m.ink,plan,u-.083,u+.083,-5.293,-4.873,lower-.02,lower+.387);
  // Under the café, the courtyard-facing restaurant opens towards the trees.
  const room: Plan=[[-33.342,-21.13],[11.54,-23.493],[11.54,-15],[-33.342,-15]];
  slab(m.honed,room,lower-.308,lower);
  wall(m.concrete,room[0],room[1],.319,lower,-.073);
  wall(m.concrete,room[1],room[2],.37,lower,-.069);
  wall(m.concrete,room[3],room[0],.353,lower,-.068);
  k.screen([-33.33,-15],[-11.4,-15],lower,-.399,9,[11.23,14.75],m.ink);
  k.portal(m.white,[-11.4,-15],[11.5,-15],.27,lower,-.379,6.34,10.37,3.21);
  // Enclose the cut behind the restaurant, along the foot of the stairs.
  box(m.concrete,plan,-33.54,-33.024,-15.26,-14.87,lower,-.037);
}

function terrace(k: Studio) {
  const {box,slab,m,screen}=k;
  const a: Point=[-23.8,apron(-23.8)], b: Point=[11.5,apron(11.5)];
  const deck: Plan=[a,b,[11.5,-15],[-23.8,-15]];
  slab(m.stone,deck,5.558,piano);
  const {f,w}=edge(a,b);
  box(m.white,f,0,w,-.067,.21,5.197,7.087);
  box(m.edge,f,-.02,w+.02,-.097,.241,7.079,7.143);
  box(m.shadow,f,.01,w-.01,.246,.381,5.993,6.012);
  for(let i=0;i<20;i++){
    const u=.87+i*(w-1.74)/19;
    box(m.silver,f,u-.076,u+.076,.193,.222,6.113,6.258);
    box(m.light,f,u-.048,u+.048,.219,.226,6.136,6.218);
  }
  for(const [x,z0,z1] of [[11.46,apron(11.5),-22.165],[-23.779,apron(-23.8),-21.46],
    [-23.778,-15.47,-15]]) {
    box(m.white,plan,x-.12,x+.12,z0,z1,5.381,7.081);
    box(m.edge,plan,x-.15,x+.15,z0,z1,7.078,7.133);
  }
  box(m.white,plan,-23.8,-11.362,-15.207,-14.935,5.414,7.091);
  box(m.edge,plan,-23.81,-11.385,-15.227,-14.913,7.09,7.132);
  const p: Point=[-23.8,apron(-23.8)+.68], q: Point=[11.5,apron(11.5)+.68];
  const floor: Plan=[[-33.47,-21.35],p,q,[11.5,-15],[-33.47,-15]];
  slab(m.honed,floor,-.404,0);
  screen(p,q,0,5.578,15,[22.099,25.964],m.ink);
  screen(q,[11.5,-22.2],0,5.558,2);
  screen([-23.8,-15],[-11.4,-15],0,5.589,5,undefined,m.edge,true);
  box(m.white,plan,-23.86,-23.581,p[1],-15,0,5.592);
  // East bar, recessed in the third wing with a terrace entry.
  screen([11.5,-22.21],[11.5,-15],piano,12.991,3,[1.526,4.38],m.ink);
  box(m.white,plan,11.502,11.87,-22.217,-15.001,0,5.59);
  box(m.white,plan,11.491,11.887,-22.201,-15,lower,-.028);
  box(m.white,plan,11.46,38.384,-15.3,-14.968,lower,5.553);
  box(m.white,plan,11.52,38.416,16.941,17.282,lower,.018);
  box(m.white,plan,11.578,38.406,-15.219,-14.862,6,14.14);
  box(m.white,plan,16.282,38.38,-9.869,-9.499,piano,14.173);
  for(const u of [-16.16,-11.63,-7.1,-2.57,1.96,6.49,10.62]){
    box(m.silver,plan,u-.073,u+.073,-20.792,-16.23,5.464,5.591);
    box(m.light,plan,u-.047,u+.047,-20.718,-16.293,5.449,5.478);
  }
}

export function promenade(k: Studio) {
  street(k);
  lowerGarden(k);
  terrace(k);
  ramps(k);
}
