import type { Vec3 } from './space-state';
import { endWall, rise, sides, type Stage } from './space-shanghai-mifa-stage-kit';

function riverDoor(k:Stage) {
  const { box,span,quad,beam,m }=k;
  // The centre slider is parked. Two fixed leaves and the upper transom
  // stay transparent. A real gap through the east wall leads to the landing.
  const d=endWall-.264, t=rise+2.546;
  for(const x of [-5.62,-1.879,1.879,5.62]) {
    const w=Math.abs(x)>5?.16:.183;
    box(m.iron,x,(rise+5.895)/2,d,w,5.895-rise,.273);
    box(m.metal,x+w*.32,(rise+5.89)/2,d+.139,.016,5.89-rise,.014);
  }
  for(const h of [t,5.837]) box(m.iron,0,h,d,11.393,.139,.203);
  for (let i=0;i<3;i++) {
    const x=(i-1)*3.749;
    quad(m.glass,[x-1.86,t+.069,d],[x+1.86,t+.069,d],[x+1.86,5.774,d],[x-1.86,5.774,d]);
  }
  for(const side of sides) {
    const x=side*3.749;
    quad(m.glass,[x-1.84,rise,d],[x+1.84,rise,d],[x+1.84,t-.067,d],[x-1.84,t-.067,d]);
    box(m.iron,x,rise+.058,d,3.73,.111,.155);
    for(const s of [2.035,3.606,5.361]) {
      box(m.graphite,side*s,(rise+t-.078)/2,d+.129,.063,t-rise-.078,.085);
    }
    box(m.metal,side*2.035,rise+1.08,d+.239,.028,.709,.036);
    for (const y of [.76,1.39]) box(m.metal,side*2.035,rise+y,d+.193,.03,.035,.12);
  }
  // Flush guide rails. They can be crossed from either side without a step.
  for(const z of [d-.073,d+.061,d+.154]) box(m.metal,0,rise+.005,z,11.21,.01,.021);
  const outer=-15.461;
  span(m.graphite,-5.693,5.693,rise-.206,rise,outer,-11.004);
  box(m.iron,0,rise-.159,outer-.018,11.49,.178,.083);
  for(const s of [-5.55,-3.72,-1.86,0,1.86,3.72,5.55]) {
    box(m.iron,s,rise+.551,outer+.096,.049,1.102,.049);
    beam(m.graphite,[s,rise-.231,outer+.24],[s,rise-1.074,endWall-.55],.084,.137);
  }
  for(const h of [.181,.52,1.089]) {
    box(m.iron,0,rise+h,outer+.096,11.157,h===1.089?.057:.029,.042);
    for(const side of sides) box(m.iron,side*5.55,rise+h,outer+1.722,.038,h===1.089?.052:.03,3.272);
  }
  for(const side of sides) {
    for(const z of [outer+1.702,outer+3.251]) box(m.iron,side*5.55,rise+.549,z,.054,1.101,.048);
  }
}

function masking(k:Stage) {
  const { m,box,quad }=k;
  // Open black traveller and three scalloped folds above the motor door.
  // The folds are projected into the depth of the stage, not a flat decal.
  const swag=(t:number,high:boolean):Vec3=>[
    -5.825+t*11.65,
    high?7.01:5.617-.676*Math.abs(Math.sin(3*Math.PI*t))-.058*Math.sin(19*Math.PI*t),
    -10.668+.074*Math.sin(84*Math.PI*t)+(high ? 0:.151*Math.cos(6*Math.PI*t)),
  ];
  for(let i=0;i<96;i++) {
    const a=i/96,b=(i+1)/96;
    quad(m.cloth,swag(a,false),swag(b,false),swag(b,true),swag(a,true));
  }
  for(const side of sides) {
    for (const [z,start,width,high,folds] of [
      [-10.678,5.783,1.842,7.028,11],
      [-8.712,8.93,1.641,8.404,8],
      [-5.358,8.99,1.55,8.5,8],
      [-.644,8.667,2.242,10.49,12],
    ]) {
      const edge=(t:number,top:boolean):Vec3=>[
        side*(start+width*t+(top?0:.067*Math.sin(9*t))),
        top?high:rise+.023+.01*Math.cos(19*t),
        z+.092*Math.cos(2*Math.PI*t*folds)+.013*Math.sin(38*t)+(top?0:.038*t),
      ];
      const n=folds*4;
      for(let i=0;i<n;i++) quad(m.cloth,edge(i/n,false),edge((i+1)/n,false),edge((i+1)/n,true),edge(i/n,true));
      box(m.iron,side*(start+width/2),high,z,width+.051,.095,.14);
    }
  }
  for (const [z,y] of [[-.66,7.771],[-4.417,7.32],[-8.43,7.02]]) {
    const edge=(t:number,top:boolean):Vec3=>[-9.38+18.76*t,top?y+1.91:y-.021*Math.cos(23*t),z+.067*Math.sin(Math.PI*65*t)];
    for(let i=0;i<132;i++) quad(m.cloth,edge(i/132,false),edge((i+1)/132,false),edge((i+1)/132,true),edge(i/132,true));
    box(m.iron,0,y+1.949,z,19,.094,.138);
  }
}

export function stageDeck(k:Stage) {
  const { m,box,span }=k;
  // Raised state of the 21 × 11 m lifting platform. The apron is open,
  // with a small removable stair slightly to house right in the photos.
  span(m.deck,-10.5,10.5,.023,rise,-11,0);
  box(m.shadow,0,.393,.018,20.999,.783,.047);
  box(m.graphite,0,rise-.061,.012,21,.111,.039);
  for(let i=-2;i<=2;i++) {
    box(m.iron,i*3.458,rise+.001,-5.49,.01,.002,10.95);
    box(m.iron,i*3.458,.389,.047,.012,.744,.016);
  }
  for(const d of [-3.68,-7.345]) box(m.iron,0,rise+.001,d,20.998,.002,.011);
  for(let i=1;i<=4;i++) {
    const d=(4.5-i)*.334+.048;
    box(m.graphite,3.153,i*.09,d,1.716,i*.18,.331);
    box(m.iron,3.153,i*.18-.019,d,1.753,.039,.337);
    box(m.metal,3.153,i*.18+.003,d+.132,1.636,.006,.029);
  }
  for(const side of sides) {
    box(m.iron,side*11.48,.452,-5.598,1.948,.896,11.111);
    box(m.shadow,side*11.396,5.598,-.447,2.121,9.386,.444);
    for(const x of [9.575,10.448]) box(m.iron,side*x,8.045,-.42,.176,13.995,.229);
    // Hanging line array. Close to the stage lip the boxes tilt down.
    for(let j=0;j<8;j++) {
      const x=side*9.628, y=7.645-.316*j, d=.258-.008*j*j;
      box(m.shadow,x,y,d,.76,.307,.537);
      box(m.iron,x,y,d+.275,.69,.268,.027);
      box(m.graphite,x,y-.112,d+.292,.649,.013,.011);
    }
    for (const x of [9.385,9.873]) box(m.metal,side*x,8.963,.209,.014,2.356,.014);
  }
  riverDoor(k);
  masking(k);
}
