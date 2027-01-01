import {
  brickEast, brickFifth, brickFloor, brickFourth, brickStep, brickWest, courseY,
  courtFace, eastDoor, recessEast, recessWest, returnEast, southFace, stairFace,
  storey, streetFace, westDoor, windowCentres,
} from './space-shanghai-banks31-nanmatou-brick-plan';
import type { stations } from './space-shanghai-banks31-nanmatou-gardens';

type Frame=ReturnType<typeof stations>;
type Tile=(m:string,x:number,y:number,z:number,w:number,h:number,d:number)=>void;
function longFace({box}:Frame,v:number,side=1):Tile {
  return (m,x,y,z,w,h,d)=>box(m,x,v+side*z,y,w,d,h);
}
function endFace({box}:Frame,u:number,side=1):Tile {
  return (m,x,y,z,w,h,d)=>box(m,u+side*z,x,y,d,w,h);
}

function window(f:Tile,x:number,level:number,w:number,tall=false) {
  const base=level===0?brickFloor+.513:courseY+(level-1)*storey+.641;
  const h=tall?2.396:level===0?2.021:2.057;
  const mid=base+h/2;
  f('mullion',x,mid,.014,w+.151,h+.156,.13);
  f((Math.round(x*3)+level)%5?'blue-pane':'dark-pane',x,mid,.09,w-.038,h-.022,.047);
  f('mullion',x,mid,.129,.063,h,.084);
  f('mullion',x,base+h-.486,.141,w,.065,.087);
  if((Math.round(2*x)+level)%9===4) f('honey',x,base+h-.249,.127,w-.159,.329,.035);
  if(!tall||level===0) f('sill',x,base-.125,.111,w+.284,.128,.249);
  if(level===0) f('sill',x,base+h+.109,.097,w+.391,.167,.301);
  else if(tall) f('sill',x,base+h+.097,.046,w+.187,.111,.181);
}

function door(f:Tile,x:number,w:number) {
  const mid=brickFloor+1.438;
  f('mullion',x,mid,.041,w,2.913,.16);
  for(const side of [-1,1]) {
    const u=x+side*w/4;
    f('dark-pane',u,mid,.129,w/2-.113,2.741,.065);
    f('mullion',u,1.643,.181,w/2,.072,.079);
    f('brass',x+side*.131,.599,.229,.038,.915,.069);
    for(const y of [.207,.983]) f('brass',x+side*.131,y,.193,.044,.05,.107);
    f('sill',u,.814,.165,w/2-.114,.038,.019);
    f('honey',u,1.96,.171,w/2-.279,.266,.018);
  }
}

function band(f:Tile,a:number,b:number,y:number,depth=.176) {
  const u=(a+b)/2,width=b-a;
  f('sill',u,y,.063,width,.336,depth);
  f('shell',u,y+.179,.107,width+.043,.106,depth+.106);
  f('shell',u,y-.168,.094,width+.052,.064,depth+.067);
}

function upright(f:Tile,x:number) {
  f('sill',x,(courseY+brickFourth)/2,.041,1.862,10.376,.097);
  for(const side of [-1,1])
    f('shell',x+side*.861,(courseY+brickFourth)/2,.131,.119,10.443,.176);
  const raised:Tile=(m,u,y,v,w,h,d)=>f(m,u,y,v+.104,w,h,d);
  for(let i=1;i<=3;i++) window(raised,x,i,1.148,true);
}

// Six bays on the river wing, three limestone surrounds and a deeper
// opening at the stair are visible together from the elevated path.
function bridgeElevation(frame:Frame) {
  const west=longFace(frame,southFace),east=longFace(frame,courtFace);
  const left=windowCentres(brickWest+.164,brickStep-.169,6);
  for(const x of left) for(const i of [1,2,3]) window(west,x,i,1.229);
  for(const x of [left[0],left[1],left[4],left[5]]) window(west,x,0,1.164);
  door(west,westDoor,2.862);
  for(const x of windowCentres(brickStep+.282,recessWest-.28,3)) {
    upright(west,x);
    window(west,x,0,1.206);
    window(west,x,4,1.237);
  }
  band(west,brickWest,recessWest,courseY);
  band(west,brickWest,recessWest,brickFourth);

  const stair=longFace(frame,stairFace),centre=(recessWest+recessEast)/2;
  stair('mullion',centre,7.76,.103,2.397,10.124,.265);
  for(const dir of [-1,1])
    stair('dark-pane',centre+dir*.555,7.762,.245,1.018,9.878,.056);
  for(let i=1;i<7;i++)
    stair('mullion',centre,2.793+i*1.487,.277,2.26,.067,.063);
  door(stair,centre,2.403);
  band(stair,recessWest,recessEast,courseY);
  const bridge=longFace(frame,southFace);
  bridge('mullion',centre,brickFourth+1.684,.047,2.316,2.198,.088);
  for(let k=0;k<12;k++) bridge('slate',centre,brickFourth+.729+.167*k,.099,2.257,.068,.071);
  band(bridge,recessWest,recessEast,brickFourth);
  band(bridge,brickStep,recessEast,brickFifth-.069);

  const right=windowCentres(recessEast+.085,returnEast-.074,6);
  for(const [j,x] of right.entries()) {
    if(j!==2&&j!==3) window(east,x,0,1.212);
    for(const i of [1,2,3,4]) window(east,x,i,1.246);
  }
  door(east,eastDoor,3.06);
  for(const y of [courseY,brickFourth,brickFifth-.069]) band(east,recessEast,returnEast,y);
}

function riverAndEnds(frame:Frame) {
  const west=endFace(frame,brickWest,-1);
  for(const v of windowCentres(4.303,southFace-.155,4))
    for(const i of [0,1,2,3]) window(west,v,i,1.212);
  for(const y of [courseY,brickFourth]) band(west,4.171,southFace,y);
  for(const [u,a,b] of [[brickEast,streetFace,9.477],[returnEast,9.477,courtFace]]) {
    const east=endFace(frame,u);
    for(const v of windowCentres(a+.074,b-.089,2))
      for(const i of [0,1,2,3,4]) window(east,v,i,1.287);
    for(const y of [courseY,brickFourth,brickFifth-.069]) band(east,a,b,y);
  }
}

function parkElevation(frame:Frame) {
  const bays=[
    [brickWest,13.744,4.171,4,3],[13.744,brickStep,3.334,2,3],
    [21.122,brickEast,streetFace,10,4],
  ];
  for(const [a,b,v,count,levels] of bays) {
    const f=longFace(frame,v,-1);
    for(const [j,x] of windowCentres(a+.064,b-.069,count).entries()) {
      for(let i=1;i<=levels;i++) window(f,x,i,1.166);
      if(j===2||j===8) door(f,x,2.137);
      else window(f,x,0,1.103);
    }
    for(const y of [courseY,brickFourth]) band(f,a,b,y,.131);
    if(levels===4) band(f,a,b,brickFifth-.069,.137);
  }
}

export function brickWindows(frame:Frame) {
  bridgeElevation(frame);
  riverAndEnds(frame);
  parkElevation(frame);
}
