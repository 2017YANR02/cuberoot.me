import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import { move, pair, seq } from './space-bund-indochine-kit';
import { columns, type HallKit } from './space-shanghai-bund-29-hall-kit';

// The surviving east casing was the reference for the restored west
// doorway. The west leaves, their basic panels and the original arch are
// already in the bank. Fit mouldings over them without adding new leaves.
function doorcase(k: HallKit, f: Face, east: boolean) {
  const { box, arch, m, place, course }=k;
  const jamb=east?1.292:1.645, casing=east ? .224 : .368, xscale=east ? .856 : 1;
  const spring=east?3.924:3.649;
  if (east) {
    box(f,0,3.86,-.231,2.997,.375,.476,m.mahogany);
    box(f,0,2.892,.008,2.344,.168,.192,m.teak);
    k.pane(f,0,3.346,-.089,2.124,.748,m.lowIron);
    for (const x of [-.957,-.49,0,.49,.957]) box(f,x,3.333,-.064,.047,.767,.073,m.mahogany);
    box(f,0,3.403,-.068,2.126,.044,.061,m.teak);
    // A solid curved backing joins the projected portal to the return
    // over the vestibule. The opening below remains clear for walking.
    const arc=seq(21).map(i=>[1.21*Math.cos(i*Math.PI/20),spring+1.21*Math.sin(i*Math.PI/20)] as [number,number]);
    k.relief(f,arc,-.89,.976,m.teak);
    for (const sign of pair) {
      box(f,jamb*sign,2.037,-.084,.459,3.398,.394,m.mahogany);
      box(f,jamb*sign,3.628,.114,.495,.177,.275,m.teak);
    }
  } else {
    for (const s of pair) {
      for (const y of [1.022,1.936,2.962])
        k.field(f,s*.668,y,.2355,.985,.748,.05,.023,m.mahogany);
      // Long escutcheons around the two existing brass pulls.
      for (const y of [1.345,1.873])
        place(f,new THREE.OctahedronGeometry(1).scale(.066,.093,.043),[s*.157,y,.314],m.brass);
      box(f,.226*s,1.701,.349,.202,.038,.059,m.brass);
      box(f,1.405*s,1.987,.185,.071,3.078,.093,m.mahogany);
    }
    box(f,0,1.998,.179,.043,3.119,.077,m.mahogany);
  }
  for (const s of pair) {
    const u=s*jamb;
    for (const [y,w,h,z] of [[.435,.544,.168,.231],[.58,.477,.115,.189],[1.047,.438,.849,.156],[1.513,.48,.076,.178]]) {
      box(f,u,y,casing-z/2+.037,w,h,z,m.mahogany);
    }
    const front=east ? .138 : .387;
    box(f,u,2.546,front-.036,.404,2.019,.101,m.mahogany);
    for (const n of seq(7)) {
      const x=u+(n-3)*.05;
      place(f,new THREE.CylinderGeometry(.014,.014,1.912,6,1,true),[x,2.546,front+.017],m.teak);
    }
    const h=east?3.595:3.552;
    box(f,u,h,front+.039,.539,.211,.12,m.mahogany);
    k.volutes(f,u,h,front+.104,.21,.082,m.teak,m.sapwood);
  }
  const top=east?3.969:4.113;
  const projection=east ? .169 : .431;
  course(f,0,top-.445,projection,4.012*xscale,[
    [0,-.202],[0,.042],[.046,.119],[.101,.099],[.137,.035],[.271,.032],
    [.308,.059],[.325,.118],[.393,.153],[.414,.218],[.466,.225],[.472,-.219],
  ],m.mahogany);
  box(f,0,top-.185,projection+.061,3.965*xscale,.108,.084,m.sapwood);
  const teeth=east?32:36;
  for (const i of seq(teeth)) box(f,((i+.5)/teeth-.5)*3.853*xscale,top-.181,
    projection+.11,.062,.069,.054,m.teak);
  for (const [r,width,z,d,mat] of [
    [1.367,.056,.061,.206,m.mahogany],[1.314,.042,.074,.14,m.sapwood],
    [1.233,.087,.121,.131,m.teak],[1.001,.052,.124,.126,m.mahogany],
    [.963,.037,.157,.051,m.teak],[.91,.046,.115,.089,m.mahogany],
  ] as const) arch(f,0,spring,z,r*xscale,width,d,mat,18);
}

function returns(k: HallKit, f: Face, east: boolean) {
  const { box, m }=k;
  const front=east ? .115 : .119;
  for (const s of pair) {
    if (east) {
      box(f,s*5.826,.954,.047,8.671,1.245,.136,m.mahogany);
      box(f,s*5.841,1.569,.089,8.674,.113,.188,m.teak);
    }
    box(f,s*6.011,.407,front-.016,8.334,.132,.124,m.mahogany);
    box(f,s*6.017,.511,front+.016,8.312,.055,.071,m.teak);
    box(f,s*6.019,1.49,front+.009,8.339,.037,.066,m.sapwood);
    for (const j of seq(8)) k.field(f,s*(2.398+j*1.031),1.01,front,.836,.666,.049,.033,m.mahogany);
    if (!east) {
      const x=s*3.111;
      k.field(f,x,3.017,.219,1.491,.91,.034,.017,m.bronze);
      box(f,x,2.528,.168,.194,.045,.096,m.bronze);
      box(f,x+s*.049,2.525,.221,.023,.013,.012,m.opal);
    }
  }
  for (const [y,h,z] of [[7.407,.074,.112],[7.487,.094,.173],[7.56,.066,.232]])
    box(f,0,y,z/2-.018,20.421,h,z,m.flutes);
}

function capitals(k: HallKit, f: Face) {
  const { m, box, lathe }=k;
  for (const side of pair) for (const z of columns) {
    const x=side*3.875;
    box(f,x,.391,z,.923,.131,.917,m.marble);
    box(f,x,.491,z,.824,.071,.809,m.pale);
    box(f,x,1.365,z,.805,.077,.784,m.pale);
    lathe(f,x,0,z,[
      [.379,1.517],[.397,1.543],[.397,1.576],[.377,1.601],
      [.331,1.619],[.329,1.644],[.317,1.676],[.305,1.707],[.283,1.71],
    ],m.pale,16);
    lathe(f,x,0,z,[
      [.231,6.731],[.259,6.752],[.26,6.793],[.25,6.827],[.291,6.876],[.304,6.904],
    ],m.flutes,16);
    for (const s of pair) {
      const face=move(f,x,z,s===1?0:Math.PI);
      k.volutes(face,0,7.11,s===1?.419:.298,.308,.126,m.cream,m.flutes);
      for (const i of seq(5)) {
        k.place(face,new THREE.OctahedronGeometry(1).scale(.038,.067,.046),
          [(i-2)*.08,7.012,.291-.004*(i-2)**2],m.flutes);
      }
    }
  }
}

export function casings(k: HallKit, f: Face) {
  const west=move(f,0,-27.864);
  doorcase(k,west,false);
  doorcase(k,move(f,0,-5.911,Math.PI),true);
  returns(k,west,false);
  returns(k,move(f,0,-5.118,Math.PI),true);
  capitals(k,f);
}
