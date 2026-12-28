import * as THREE from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { both, entrance, pi, rooms, street, type Hotel } from './space-shanghai-south-stregis-kit';

function canopy(k:Hotel) {
  const { m, box, rod, disc, at, petal }=k;
  const y=8.84;
  box(m.bronze,0,y,3.227,14.58,.548,6.756);
  box(m.frame,0,y-.236,3.245,14.17,.136,6.307);
  box(m.gold,0,y+.282,3.225,14.71,.049,6.852);
  for (const s of both) box(m.bronze,s*6.984,y-.328,3.24,.348,.059,6.38);
  // Stepped chevrons in the soffit and a folded metal valance.
  for(let row=0;row<3;row++) for(let i=0;i<7;i++) {
    const x=(i-3)*1.928, z=.988+row*2.108;
    for(const s of both) {
      rod(m.bronze,[x-.85,y-.343,z+s*.08],[x,y-.343,z+s*.927],.088);
      rod(m.bronze,[x,y-.343,z+s*.927],[x+.85,y-.343,z+s*.08],.088);
    }
    at(x,y-.339,z,pi/4,()=>box(m.gold,0,0,0,.608,.052,.608));
    disc(m.lamp,x,y-.389,z,.07,.061,.07,1,8);
  }
  for(let i=0;i<38;i++) petal(i%2?m.bronze:m.gold,(i-18.5)*.38,y,6.592,.205,.238,.109,0,.13);
  box(m.bronze,0,y-.256,6.628,14.588,.054,.104);
  for(const s of both) for(let i=0;i<17;i++)
    petal(m.bronze,s*7.287,y,.18+i*.387,.096,.24,.196,-.17);
}

function door(k:Hotel) {
  const {m, box, disc, pane, rim, add, at, rod}=k;
  // Fixed side lights and a parked, folded revolving leaf on either side
  // of the axis. The circular vestibule has a continuous walkable opening.
  pane(m.clear,0,6.506,-.166,14.31,6.358);
  // The warm vertical transom sits inside the plane of the glass.
  box(m.frame,0,4.062,-.429,7.139,1.206,.292);
  pane(m.lamp,0,4.063,-.278,6.917,.941);
  for(let i=-15;i<=15;i++)
    box(m.bronze,i*.221,4.069,-.232,.075,.961,.101);
  for(const s of both) {
    pane(m.clear,s*4.61,1.664,-.166,5.075,3.322);
    for(let i=0;i<6;i++) {
      const x=s*(i+.5)*1.186;
      const height=i<2?6.413:9.615;
      box(m.frame,x,9.663-height/2,-.11,.059,height,.108);
    }
    box(m.bronze,s*7.236,4.829,-.148,.23,9.653,.467);
    box(m.gold,s*7.14,4.829,.086,.025,9.637,.073);
    rim(m.gold,s*2.71,1.605,-.035,1.31,3.136,.073,.136);
    for(let j=0;j<4;j++) {
      const x=s*(2.214+j*.297);
      box(m.gold,x,1.584,.03,.027,2.91,.042);
      for(const y of [.55,1.54,2.53]) {
        rod(m.gold,[x-s*.08,y-.265,.051],[x+s*.105,y,.051],.025);
        rod(m.gold,[x+s*.105,y,.051],[x-s*.08,y+.265,.051],.025);
      }
    }
    add(m.clear,new THREE.CylinderGeometry(1.895,1.895,2.99,14,1,true,s*pi/2-.866,1.732),0,1.512,-.571);
    for(const t of [-.866,0,.866]) {
      const x=1.9*Math.sin(t+s*pi/2), z=1.9*Math.cos(t+s*pi/2)-.571;
      disc(m.gold,x,1.506,z,.055,3.001,.055,1,10);
    }
    at(s*1.011,0,-.552,-s*pi/2,()=>{
      pane(m.clear,0,1.428,0,2.251,2.812);
      rim(m.gold,0,1.428,0,2.264,2.83,.047,.063);
      box(m.gold,0,.973,-.035,2.272,.049,.062);
    });
  }
  for(const y of [3.267,6.314,9.5]) box(m.frame,0,y,-.098,14.393,.092,.184);
  disc(m.frame,0,3.135,-.571,2.014,.383,2.014,1,40);
  disc(m.gold,0,3.171,-.571,2.031,.23,2.031,1,40);
  disc(m.lamp,0,2.936,-.571,1.83,.026,1.83,1,32);
  disc(m.bronze,0,.01,-.571,2,.023,2,1,40);
  disc(m.noir,0,.022,-.571,1.92,.012,1.92,1,40);
  box(m.noir,0,.013,1.97,8.755,.036,1.592);
  for (const s of both) {
    disc(m.frame,s*3.486,.082,.813,.22,.164);
    disc(m.gold,s*3.486,.889,.813,.111,1.56,.147);
    disc(m.lamp,s*3.486,1.664,.813,.116,.065);
  }
}

function arrivalWall(k:Hotel) {
  const {m, box, pane}=k;
  // Width of the entrance on the architect's level 01 and north elevation.
  box(m.stone,-9.195,9.65,-.365,3.684,19.714,.786);
  box(m.stone,7.862,9.647,-.365,1.064,19.709,.786);
  box(m.stone,0,10.065,-.298,14.697,.805,.652);
  pane(m.public,0,15.988,-.248,14.712,11.134,0,0,14,3);
  for(let i=0;i<15;i++) box(m.frame,(i-7)*1.046,15.984,-.148,.068,11.102,.206);
  for (const y of [13.98,18.21,21.581]) box(m.bronze,0,y,-.146,14.712,.112,.24);
  for (const s of both) box(m.stone,s*7.889,20.81,-.352,1.012,2.62,.75);
  box(m.stone,-9.718,20.802,-.35,2.625,2.61,.764);
  box(m.stone,-1.316,22.74,-.24,19.431,2.335,.622);
  box(m.vent,-1.32,24.529,-.267,19.428,1.27,.483);
  box(m.stone,-1.318,rooms-.126,-.307,19.432,.242,.695);
}

// A magnolia emerges from a bed of cut bronze ribbons. Section height
// rolls from one side to the other, leaving slots through to the basin.
function blossom(k:Hotel) {
  const {m, disc, add, petal, rod}=k;
  disc(m.frame,0,.091,0,2.809,.17,2.821,.61,42);
  disc(m.spandrel,0,.176,0,2.742,.02,2.742,.596,42);
  for(let i=0;i<27;i++) {
    const t=2*i/26-1, half=2.659*Math.sqrt(1-.977*t*t);
    const shape=new THREE.Shape();
    shape.moveTo(-half,.177);
    for(let j=0;j<=9;j++) {
      const x=(2*j/9-1)*half;
      const ripple=.46+.308*Math.sin(1.48*x+2.65*t)+.18*Math.cos(3.8*t);
      shape.lineTo(x,.223+Math.max(.056,ripple)*(1-.48*t*t));
    }
    shape.lineTo(half,.177);
    shape.closePath();
    const metal=new THREE.ExtrudeGeometry(shape,{depth:.026,steps:1,bevelEnabled:false});
    add(i%4===0?m.gold:m.bronze,metal,0,0,t*1.56);
  }
  rod(m.gold,[-.646,.54,.11],[-.871,.982,.188],.109);
  for(let i=0;i<11;i++) {
    const a=2*pi*i/11, t=i%3===0 ? .478 : .891;
    petal(i%3===0?m.gold:m.bronze,-.86+Math.sin(a)*t*.52,1.27,.19+Math.cos(a)*t*.52,
      .195,.61,.099,0,a,t);
  }
}

function approaches(k:Hotel) {
  const {g, m, box, add, disc, rod, at}=k;
  // Splice the arrival court into the recessed side of the surveyed plot.
  // A single slab keeps the two pavements flush. The angled kerb follows
  // the inside edge of the 6 m road (way 40034282) at the northern corner.
  const kerb:Plan = [
    [53.53,-1.46],[58.18,-1.49],[61.34,-12.14],[64.09,-22.01],[64.13,-26.47],
  ];
  const distance=([x,z]:Point)=>Math.hypot(x-54.2,z+26.4);
  const notch=k.paving.reduce((a,b)=>distance(a)<distance(b)?a:b);
  const next=k.paving[(k.paving.indexOf(notch)+1)%k.paving.length];
  if(next[1]>notch[1]+5) kerb.reverse();
  const points=k.paving.flatMap(p=>p===notch?kerb:[p]);
  g.extrude({points},-.092,street+.087,m.paving);
  at(60.489,street-.011,-17.42,-pi/2,()=>blossom(k));
  function planter(x:number,z:number, w:number,d:number, height:number) {
    box(m.stone,x,.359,z,w,.332,d);
    box(m.noir,x,.54,z,w+.074,.084,d+.074);
    box(m.leaf,x,.709,z,w-.206,.42,d-.23,.19);
    disc(m.walnut,x,height*.41+.48,z,.114,height*.801,.195,1,9);
    for(let i=0;i<6;i++) {
      const a=2*pi*i/6, dx=Math.cos(a), dz=Math.sin(a);
      const h=.91+height*(.66+.047*(i%3));
      rod(m.walnut,[x,height*.438,z],[x+dx,h,z+dz],.123);
      add(m.leaf,new THREE.IcosahedronGeometry(1,x<8 ? 0 : 1).scale(1.204,1.53,1.347),
        x+dx,h+.434,z+dz);
    }
    for(const end of both) for(let i=0;i<4;i++) {
      const atX=x+(i/3-.5)*(w-1.256);
      add(m.leaf,new THREE.IcosahedronGeometry(.702).scale(1,.82,1),
        atX,.913,z+end*(d/2-.75));
    }
  }
  planter(54.841,-5.974,3.719,4.52,6.81);
  planter(57.872,-6.325,2.064,3.118,5.86);
  planter(55.138,-24.417,3.78,3.72,6.181);
  planter(61.768,-24.39,3.182,3.883,6.98);
  // The pavement returns north along the hotel frontage. Keep it clear of
  // both the roadway and BFC's separate north office and shopping footprints.
  for (let i=0;i<5;i++) {
    planter(6.008,-4.813-i*11.817,2.105,6.611,5.8+.362*(i%3));
    if (i<4) {
      const z=-10.48-i*11.817;
      box(m.frame,5.952,.406,z,.757,.433,2.247);
      for (const side of both) box(m.walnut,5.952+.229*side,.651,z,.42,.098,2.31);
    }
  }
}

export function porteCochere(k:Hotel) {
  approaches(k);
  k.at(entrance.x,street,entrance.z,-pi/2,()=>{
    arrivalWall(k);
    canopy(k);
    door(k);
  });
}
