import { localFace, type Face } from './space-shanghai-block';
import { at, both, each, face, north, rect, stoop, terrace, type Mat, type Studio } from './space-bund-red-hall-craft';
import { bedJoints, windowWall } from './space-bund-red-hall-windows';

export const court=-.441;
const quay=.314;
const west=-41.8, east=22.8;
const rampLeft=-41.8, rampRight=-35.12;
const breakLine=11.637;
const arrival=-33.2;

function rail(yard:Studio,f:Face,start:number,end:number,y:number,z:number) {
  const {m,box}=yard;
  const w=end-start,x=(start+end)/2,n=Math.ceil(w/1.769);
  box(f,x,y+.086,z,w,.173,.208,m.trim);
  for(const h of [.231,.481,.719,.981])box(f,x,y+h,z,w,h>.91?.059:.031,.047,m.rail);
  box(f,x,y+1.032,z,w+.033,.053,.088,m.gutter);
  for(const j of each(n+1)){
    const dx=start+j*w/n;
    box(f,dx,y+.562,z,.069,.955,.076,m.rail);
    box(f,dx,y+.186,z,.117,.09,.126,m.gutter);
    if(j%3===1)box(f,dx,y+.936,z,.084,.057,.091,m.brass);
  }
}

function podium(yard:Studio) {
  const {m,box}=yard;
  // Each slab ends exactly at the staircase. At 22.8 the neighbouring
  // platform uses the same finished height. Keep that edge unobstructed.
  const slab=(a:number,b:number,start:number,end:number)=>{
    const depth=end-start;
    const x=(a+b)/2,z=(start+end)/2;
    box(face,x,1.692,z,b-a,5.013,depth,m.ochre);
    box(face,x,4.291,z,b-a,.198,depth,m.paving);
  };
  slab(west,east,breakLine,29.5);
  slab(west,-36.8,29.5,35);
  slab(-29.6,east,29.5,35);
  for(const [a,b] of [[west,-36.8],[-29.6,east]]){
    const w=b-a,x=(a+b)/2;
    rail(yard,face,a+.152,b-.137,terrace,34.782);
    const n=Math.round(w/1.38);
    for(const i of each(n)){
      const u=a+(i+.5)*w/n;
      box(face,u,2.314,34.962,w/n-.018,3.501,.182,m.ochre);
      for(const edge of both)box(face,u+edge*(w/n-.053)/2,2.313,35.055,.026,3.502,.019,m.carve);
    }
    for(const [y,h,d,mat] of [[.521,.366,.169,m.trim],[4.031,.19,.192,m.trim],
      [4.169,.044,.148,m.gold],[4.264,.147,.249,m.carve]] as const)
      box(face,x,y,35.033,w,h,d,mat);
  }
  const outer=localFace(west,0,Math.PI/2);
  rail(yard,outer,breakLine,34.768,terrace,-.176);
  const back=localFace(0,breakLine,Math.PI);
  rail(yard,back,19.319,35.12,terrace,-.154);
  // Green return alongside the plinth, with a stone coping and narrow fins.
  box(back,27.011,1.578,.041,15.991,3.756,.155,m.hedge);
  box(back,27.006,3.853,.074,16.063,.768,.239,m.light);
  for(const j of each(11))box(back,19.329+1.536*j,1.571,.119,.038,3.751,.116,m.rail);
  for(const s of both) {
    const p=s*19.641;
    box(face,p,terrace+.007,23.292,.267,.018,21.584,m.trim);
    box(face,p-s*.244,terrace+.005,24.069,.059,.013,20.241,m.trim);
  }
  for(const z of [15.821,31.337]){
    box(face,0,terrace+.006,z,39.263,.018,.189,m.trim);
    box(face,0,terrace+.006,z+.206,39.015,.019,.047,m.trim);
  }
  for(const x of [-5.571,5.571])box(face,x,terrace+.006,23.648,.152,.017,15.029,m.trim);
}

// Face points down the stair. End riser meets the receiving floor, so
// visitors can step up at every frame rate without a proxy ramp.
function flights(yard:Studio,f:Face,top:number,bottom:number,w:number,first:number,
  second:number,tread:number,pause:number,edge:boolean) {
  const {box,m,rod}=yard;
  const count=first+second,h=(top-bottom)/count;
  const line=(i:number)=>i*tread+(i>=first?pause:0);
  const start=first*tread;
  function step(z:number,d:number,finish:number,nose:boolean) {
    const y=Math.max(finish,bottom+.021);
    box(f,0,(y+bottom-.15)/2,z+d/2,w,y-bottom+.15,d,m.paving);
    if(nose) {
      box(f,0,y-.043,z+d,w+.006,.073,.048,m.greyEdge);
      box(f,0,y-.013,z+d-.063,w-.114,.033,.033,m.trim);
    }
  }
  for(const i of each(count))step(line(i),tread,top-(i+1)*h,i<count-1);
  if(pause)step(start,pause,top-first*h,false);
  if(!edge)return;
  const segment=(z0:number,y0:number,z1:number,y1:number)=>{
    for(const s of both) {
      const x=s*(w/2-.224);
      rod(f,[x,y0+.066,z0],[x,y1+.066,z1],.194,m.trim,.307);
      const n=Math.ceil((z1-z0)/1.566);
      for(let j=0;j<n;j++){
        const v=j/n;
        box(f,x,y0+(y1-y0)*v+.501,z0+(z1-z0)*v,.056,1.017,.067,m.rail);
      }
      for(const [dy,d,mat] of [[.358,.033,m.rail],[.691,.031,m.rail],[.986,.061,m.gutter]] as const)
        rod(f,[x,y0+dy,z0],[x,y1+dy,z1],d,mat,d);
      rod(f,[x,y0+1.021,z0],[x,y1+1.021,z1],.034,m.brass,.052);
    }
  };
  const middle=top-first*h;
  segment(0,top,start,middle);
  if(second){
    segment(start,middle,start+pause,middle);
    segment(start+pause,middle,line(count),bottom);
  }
  for(const s of both){
    const x=s*(w/2-.224);
    box(f,x,bottom+.491,line(count),.071,1.038,.071,m.rail);
    for(const i of each(count)){
      const y=top-(i+1)*h,z=line(i);
      if(i%3!==1)continue;
      box(f,x,y+.065,z+.117,.232,.135,.169,m.gutter);
      box(f,x-s*.114,y+.069,z+.117,.029,.038,.136,m.gold);
    }
  }
}

// The Regent's banquet wing turns away from the quay at the end of
// the ramp. Bridge the wedge between its service apron and the floodwall
// with a low garden and five short steps onto the public embankment.
function westApron(yard:Studio) {
  const {m,box,g}=yard;
  const base=-.515;
  g.extrude({points:[[-42.614,-47.803],[-41.682,-47.803],
    [-41.687,-37.768],[-41.896,-37.756]]},-.767,.252,m.paving);
  g.extrude({points:[[-60.557,22.956],[-50.214,24.229],[-42.116,11.922],
    [-41.979,8.51],[-41.739,8.51],[-41.739,26.014],[-59.263,26.014]]},-.767,.252,m.paving);
  const bank:[number,number][]=[[-42.024,12.269],[-41.772,12.06],[-41.772,35.051],
    [-42.221,35.051],[-42.288,26.012],[-49.163,26.012],[-49.163,23.573]];
  g.extrude({points:bank},base-.041,.851,m.trim);
  g.extrude({points:[[-42.232,12.798],[-42.072,12.715],[-42.078,25.849],
    [-49.017,25.861],[-49.012,23.643]]},.284,.163,m.ochre);
  flights(yard,localFace(-53.379,26.012,Math.PI),.302,base,6.788,5,0,.357,0,true);
  const f=localFace(west,0,Math.PI/2);
  for(const j of each(17)) {
    const z=12.25+1.331*j;
    box(f,z,2.115,.029,.037,3.831,.099,m.carve);
    if(j%3===0){
      box(f,z,2.774,.103,.212,.423,.164,m.gutter);
      box(f,z,2.583,.179,.163,.046,.171,m.gold);
    }
  }
  box(f,23.326,3.973,.069,23.278,.284,.176,m.trim);
  box(f,23.332,4.116,.073,23.29,.032,.12,m.gold);
  box(f,23.318,4.211,.056,23.285,.167,.251,m.carve);
}

function ramp(yard:Studio) {
  const {m,box,skin,rod}=yard;
  const length=breakLine+40;
  const height=(z:number)=>court+(terrace-court)*(z+40)/length;
  const left=localFace(rampLeft,0,Math.PI/2);
  skin(left,[[-40,court-.124],[-40,court],[breakLine,terrace],[breakLine,court-.124]],
    rampLeft-rampRight,0,m.trim);
  for(const x of [rampLeft+.143,rampRight-.143]) {
    for(let i=0;i<=27;i++){
      const z=-40+length*i/27,y=height(z);
      box(face,x,y+.472,z,.081,1.055,.088,m.rail);
      if(i%3===0) {
        box(face,x,y+.931,z,.199,.207,.199,m.gutter);
        box(face,x,y+.956,z,.207,.06,.207,m.gold);
      }
    }
    for(const [level,d,mat] of [[.111,.22,m.ochre],[.543,.039,m.gutter],[.991,.066,m.rail]] as const)
      rod(face,[x,court+level,-40],[x,terrace+level,breakLine],d,mat);
    const inset=x< -39?.237:-.237;
    rod(face,[x+inset,court+.009,-40],[x+inset,terrace+.009,breakLine],.033,m.light);
  }
  const f=localFace(rampRight,0,-Math.PI/2);
  for(const i of each(21)) {
    const z=-38.271+2.434*i;
    box(f,-z,(height(z)+court)/2,.034,.079,height(z)-court,.101,m.ochre);
  }
}

function plinth(yard:Studio) {
  const {m,box}=yard;
  const windows=each(11).map(j=>({
    x:(j-5)*3.124,bottom:j===5?court+.009:1.362,top:4.084,w:j===5?2.148:1.18,
    kind:j===5?'door' as const:'basement' as const,paint:m.window[j===5?1:0],
  }));
  windowWall(yard,north,rect(0,-.653,5.341,37.768),windows,m.white,-.319);
  bedJoints(yard,north,37.768,windows);
  // The former upper doorway remains behind a small guarded ledge.
  rail(yard,north,-1.231,1.231,stoop+.019,.705);
  for(const s of both) {
    const f=localFace(-s*1.211,-12.126,s*Math.PI/2);
    rail(yard,f,-.331,.319,stoop+.017,0);
    box(north,s*1.18,.486,.046,.234,1.851,.153,m.greyEdge);
    box(north,s*1.181,2.791,.085,.237,2.813,.279,m.white);
    box(north,s*1.391,2.483,.161,.208,.589,.269,m.rail);
    box(north,s*1.391,2.486,.189,.217,.329,.241,m.gold);
  }
  box(north,0,4.224,.131,2.722,.282,.356,m.light);
  box(north,0,4.386,.321,3.044,.103,1.034,m.trim);
}

export function grounds(yard:Studio) {
  const {m,box}=yard;
  const floor=(x0:number,x1:number,z0:number,z1:number,mat:Mat)=>
    box(face,(x0+x1)/2,court-.167,(z0+z1)/2,x1-x0,.334,z1-z0,mat);
  floor(west,east,-48,-38.5,m.path);
  floor(west,east,-38.5,breakLine,m.paving);
  for(const z of [-47.848,-47.137,-45.646])box(face,-9.5,court+.004,z,64.6,.017,.119,m.trim);
  for(const x of [-34.343,-23.63])box(face,x,court+.004,-16.756,.189,.018,55.331,m.trim);
  for(const z of [-22.536,-16.659])box(face,-10.273,court+.007,z,35.739,.022,.123,m.trim);
  for(const z of [-16.994,-22.824])box(face,-10.273,court+.007,z,35.739,.021,.051,m.trim);
  for(const x of [-34.886,-20.951,21.946])box(face,x,court+.015,-47.882,1.072,.061,.302,m.greyEdge);
  plinth(yard);
  podium(yard);
  ramp(yard);
  westApron(yard);
  flights(yard,localFace(arrival,29.5,0),terrace,quay,7.2,13,13,.32,1.48,true);
  flights(yard,localFace(20.926,breakLine,Math.PI),terrace,court,3.157,15,14,.343,1.561,true);
  // Wide central run to the three portal bays, with a shallow landing.
  box(face,0,(stoop+terrace)/2,11.975,10.848,stoop-terrace,.769,m.carve);
  flights(yard,at(face,0,12.354),stoop,terrace,10.848,9,0,.353,0,false);
  for(const s of both){
    box(face,s*12.153,4.781,11.855,13.439,.818,.402,m.light);
    box(face,s*12.153,5.225,11.892,13.472,.081,.471,m.carve);
  }
}
