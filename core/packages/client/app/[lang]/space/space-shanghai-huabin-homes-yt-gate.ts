import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { block, Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import {
  yingtaiBooth, yingtaiGate, yingtaiGateGrade, yingtaiGrate, yingtaiLaneOffset,
  yingtaiPiers, yingtaiSpeedBump, yingtaiWing, type yingtaiSchoolBump,
} from './space-shanghai-huabin-homes-yt-court-plan';
import type { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import type { Members } from './space-shanghai-tower-members';

type Finishes = Record<'stone'|'warm'|'fascia'|'pane'|'bronze'|'steel'|'lamp'|'yellow'|'paint'|'red',Members>;
type Group = ReturnType<typeof block>['g'];

// The little guardhouse has a single horizontal window in each gable.
// The centre strip descends from the ridge into the hanging lantern.
function booth(f:Face,m:Finishes) {
  const {width,length}=yingtaiBooth;
  const pitch=.514;
  box(f,m.stone,0,.474,0,width,.967,length);
  box(f,m.bronze,0,.169,0,width+.027,.177,length+.025);
  box(f,m.pane,0,1.663,0,width-.105,1.556,length-.072);
  box(f,m.stone,0,2.507,0,width,.169,length);
  for (const s of [-1,1]) {
    const end:Face=(u,y,d=0)=>f(s*u,y,s*(length/2+d));
    const roof:Face=(x,y,d)=>f(x,y-pitch*s*x,d);
    box(roof,m.fascia,.662*s,3.171,0,1.324,.11,5.052);
    box(roof,m.warm,1.333*s,3.163,0,.046,.123,5.127);
    for (const v of [-1.011,-.127,.96]) box(f,m.bronze,.928*s,1.67,v,.058,1.506,.087);
    for (const y of [1.111,2.134]) box(f,m.bronze,.93*s,y,0,.047,.062,4.02);
    m.fascia.triangle(end(-1,2.527),end(1,2.527),end(0,3.133));
    box(end,m.bronze,0,1.184,-.018,1.515,.236,.132);
    box(end,m.stone,0,1.088,.047,1.47,.301,.044);
    box(end,m.bronze,0,2.404,.007,1.328,.061,.121);
    for (const j of [-1,1]) {
      box(end,m.stone,.807*j,1.786,-.151,.345,1.742,.31);
      box(end,m.bronze,.613*j,1.856,.016,.057,1.175,.138);
      box(end,m.stone,.397*j,2.604,.082,.466,.352,.187);
      m.warm.strut(end(0,3.227,.379),end(1.338*j,2.539,.379),.049);
      m.steel.strut(end(.877*j,2.491,.197),end(.987*j,2.66,.376),.044);
    }
    box(end,m.stone,0,2.603,.118,.295,.912,.242);
    box(end,m.steel,0,2.051,.143,.215,.258,.195);
    box(end,m.lamp,0,2.042,.163,.165,.196,.201);
  }
  box(f,m.warm,0,3.213,0,.107,.079,5.152);
}

// Keep both barriers upright. The photographed alternating stripes
// remain visible both above the arms and on the low drive housings.
function arms(f:Face,m:Finishes) {
  for (const s of [-1,1]) {
    const x=s*.758,z=-2.474;
    box(f,m.yellow,x,.509,z,.393,1.025,.383);
    box(f,m.warm,x,1.043,z,.424,.076,.426);
    for (let i=0;i<5;i++) {
      const y=.031+i*.171;
      m.steel.quad(f(x+.153,y,z-.204),f(x-.153,y+.166,z-.204),
        f(x-.153,y+.241,z-.204),f(x+.153,y+.075,z-.204));
    }
    box(f,m.steel,s*.936,.877,z,.226,.237,.224);
    box(f,m.yellow,s*1.018,2.103,z,.092,2.502,.127);
    for (let i=0;i<6;i++) box(f,m.steel,s*1.018,1.145+i*.382,z,.101,.198,.14);
  }
}

// Each bar spans the grate from lip to lip. The steel and bronze tops
// meet at the same height. Only the outer ends need vertical faces.
function drain(f:Face,m:Finishes,x:number) {
  const {v,depth,width,rise}=yingtaiGrate;
  const inner=depth/2-.039, pitch=(width-.041)/31;
  for (const s of [-1,1]) box(f,m.steel,x,0,v+s*(inner+.0195),width,rise*2,.039);
  const top=(material:Members,l:number,r:number)=>material.quad(
    f(l,rise,v+inner),f(r,rise,v+inner),f(r,rise,v-inner),f(l,rise,v-inner));
  for (let i=0;i<32;i++) {
    const l=x-width/2+i*pitch;
    // The 2015 arrows cross the drain. Colour the two central bars and
    // leave the gaps visible instead of floating paint over the grate.
    top(i===15 || i===16 ? m.paint : m.bronze,l,l+.041);
    if (i<31) top(m.steel,l+.041,l+pitch);
  }
  for (const s of [-1,1]) {
    const side=x+s*width/2, a=v-s*inner, b=v+s*inner;
    m.steel.quad(f(side,-rise,a),f(side,rise,a),f(side,rise,b),f(side,-rise,b));
  }
}

// Use the same skin over the sloping entrance and the level drive.
// No buried bottom or contact faces between neighbouring rubber strips.
export function yingtaiBump(f:Face,m:Finishes,x:number,{width,depth,v,count,rise}:typeof yingtaiSchoolBump) {
  const left=x-width*count/2, a=v-depth/2, b=v+depth/2, low=-.006;
  for (let i=0;i<count;i++) {
    const l=left+width*i, r=left+width*(i+1), strip=i%2 ? m.yellow : m.steel;
    strip.quad(f(l,rise,b),f(r,rise,b),f(r,rise,a),f(l,rise,a));
    strip.quad(f(l,low,a),f(l,rise,a),f(r,rise,a),f(r,low,a));
    strip.quad(f(r,low,b),f(r,rise,b),f(l,rise,b),f(l,low,b));
  }
  const right=left+width*count;
  m.steel.quad(f(left,low,b),f(left,rise,b),f(left,rise,a),f(left,low,a));
  m.steel.quad(f(right,low,a),f(right,rise,a),f(right,rise,b),f(right,low,b));
}

function traffic(at:Face,m:Finishes) {
  const ramp:Face=(x,y,v=0)=>at(x,yingtaiGateGrade(v)+y,v);
  const {inset,width,count}=yingtaiSpeedBump;
  for (const s of [-1,1]) {
    yingtaiBump(ramp,m,yingtaiGate+s*(inset+width*count/2),yingtaiSpeedBump);
    const x=yingtaiGate+s*yingtaiLaneOffset;
    const mark=(u:number,d:number)=>ramp(x-s*u,.012,yingtaiGrate.v-s*d);
    const lip=yingtaiGrate.depth/2;
    m.paint.quad(mark(-.098,-lip),mark(.098,-lip),mark(.098,-1.289),mark(-.098,-1.289));
    m.paint.triangle(mark(.349,lip),mark(-.349,lip),mark(0,1.043));
    drain(ramp,m,x);
  }
}

function signpost(at:Face,m:Finishes,g:Group,font:Font,x:number,exit:boolean) {
  const v=yingtaiWing.sign;
  const face:Face=(u,y,d=0)=>at(x-u,y+1.208,v-d);
  m.steel.strut(at(x,-.782,v),face(0,.052),.108,6);
  const sign:Face=(u,y,d=0)=>face(u,y,d+.088);
  const edge=(i:number,d=0,r=.344)=>sign(r*Math.cos(i*Math.PI/12),r*Math.sin(i*Math.PI/12),d);
  if (!exit) box(face,m.paint,0,-.417,.071,.797,1.587,.079);
  const middle=exit ? 0 : .278;
  for (let i=0;i<24;i++) {
    const l=edge(i,.066,middle),r=edge(i+1,.066,middle);
    if (exit) {
      m.red.triangle(l,edge(i,.066),edge(i+1,.066));
      m.steel.triangle(sign(0,0),edge(i+1),edge(i));
      m.steel.quad(edge(i,.066),edge(i),edge(i+1),edge(i+1,.066));
    } else {
      m.red.quad(l,edge(i,.066),edge(i+1,.066),r);
      m.paint.triangle(sign(0,0,.066),l,r);
    }
  }
  if (exit) box(sign,m.paint,0,0,.071,.505,.098,.022);
  else {
    printSign(g,sign,font,'5',[0,0,.077],.281,.389,m.steel.material);
    m.yellow.triangle(sign(-.31,-1.141,.044),sign(.31,-1.141,.044),sign(0,-.621,.044));
    box(sign,m.steel,0,-.997,.046,.047,.191,.018);
    box(sign,m.steel,0,-1.092,.046,.056,.039,.018);
  }
}

function wing(at:Face,m:Finishes,x:number) {
  const {v,width,depth,end}=yingtaiWing;
  box(at,m.stone,x,.771,v,width,3.074,depth);
  box(at,m.bronze,x,2.32,v,width+.126,.149,depth+.116);
  box(at,m.warm,x,2.415,v,width+.172,.097,depth+.182);
  const z=v-depth/2-.143;
  box(at,m.steel,x,1.928,z,.32,1.017,.308);
  box(at,m.lamp,x,1.93,z-.02,.244,.689,.317);
  for (const u of [-.08,0,.08]) box(at,m.steel,x+u,1.926,z-.185,.019,.716,.027);
  const a=v+depth/2;
  for (const d of [a,(a+end)/2,end]) box(at,m.bronze,x,-.197,d,.136,1.238,.136);
  for (const y of [-.464,.338]) box(at,m.warm,x,y,(a+end)/2,.077,.067,end-a+.076);
  for (let i=0;i<22;i++) box(at,m.bronze,x,-.065,a+(i+.5)*(end-a)/22,.036,.798,.036);
}

export function yingtaiEntrance(at:Face,m:Finishes,g:Group,font:Font,trees:ReturnType<typeof neighboringTrees>) {
  const f:Face = (x,y,d=0)=>at(yingtaiGate+x,y+yingtaiBooth.base,d+yingtaiBooth.v);
  booth(f,m);
  arms(f,m);
  traffic(at,m);
  yingtaiPiers.forEach((x,i) => {
    wing(at,m,x);
    signpost(at,m,g,font,x,i===1);
  });
  for (const [x,v,r,h] of [[0,23.48,.539,.635],[.369,24.129,.526,.547],[-.361,24.122,.543,.594],[0,24.912,.463,.521]]) {
    const [a,b,c]=at(yingtaiGate+x,yingtaiBooth.base,v);
    trees.plants.bush(a,b,c,r,h,v<23.7);
  }
}
