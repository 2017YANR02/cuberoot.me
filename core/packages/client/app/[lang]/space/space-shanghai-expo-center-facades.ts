import { Mesh } from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { east, expoKit, grade, lobby, north, roof, sides, south, terrace, west, type Expo } from './space-shanghai-expo-center-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Both sets of fittings use the exact pitch and cut lines of the base skin.
const foldedWalls = [
  [-121,52,42.156,54,30.305,roof-.15,3],
  [52,173.29,42.914,38,14.445,roof-.15,7],
] as const;
const crest = (x:number,d:number) => x+d-d*.204;
const shadeFaces = [
  [south,-171,-7,45.1,80],[west,-49,45,171,46],
] as const;
const shadeHeight = (i:number) => 10.462+(28.126-10.462)*i/8;

// South: a pleated upper block bridges over the glazed entrance and
// steps down above the eastern entrance hall. Each return is woven metal
// at a different incidence to its glass. No flat backing across the foyer.
function pleats(k: Expo, a: number, b: number, z: number, count: number, base: number, top: number, rows: number) {
  const {m, box} = k, d = (b-a)/count;
  for (let j=0; j<count; j++) {
    const x = a+j*d, end=x+d, fold=crest(x,d);
    const at = (u:number,y:number): Vec3 => [u,y,z + (u===fold ? .802 : 0)];
    m.folded.quad(at(fold,base),at(fold,top),at(x,top),at(x,base), j*2+1.995,.01,j*2+.005,rows-.01);
    m.mesh.quad(at(end,base),at(end,top),at(fold,top),at(fold,base));
    m.metal.strut([x,base,z],[x,top,z],.114,4,.177);
    m.silver.strut([fold,base,z+.82],[fold,top,z+.82],.105,4,.144);
    for (const y of [base,top]) {
      m.metal.triangle(at(x,y),at(fold,y),at(end,y));
    }
    // Narrow silver caps fasten the angled glass to each transom.
    for (let r=1; r<rows; r++) {
      const y=base+(top-base)*r/rows;
      m.silver.quad([fold-.135,y-.055,z+.78],[fold-.135,y+.055,z+.78],
        [fold+.098,y+.055,z+.715],[fold+.098,y-.055,z+.715]);
    }
  }
  box(m.metal,(a+b)/2,base-.108,z-.262,b-a,.21,1.53);
  box(m.silver,(a+b)/2,top+.048,z-.092,b-a,.093,1.424);
}

// Doors on the service wings are recessed. The public Gate 2, between
// them, has separate meshes for the leaves on each side of each opening.
function plinth(k: Expo, a: number, b: number, z: number, h: number, doors: number[]) {
  const {m,box,pane}=k;
  const top = 8.61;
  let last = a;
  for (const [i,c] of [...doors,b+5.2].entries()) {
    const end=c-5.2;
    const cuts=Math.max(1,Math.round((end-last)/2.55));
    const pitch=(end-last)/cuts;
    for (let j=0;j<cuts;j++) {
      const x=last+j*pitch;
      box(m.stone,x+pitch*.5,(grade+top)*.5,z-.39,pitch-.572,top-grade,.78);
      pane(m.windows,south,x-.283,x+.284,grade,top,z-.516,1,2,j,2);
      for (const dx of [-.292,.292]) m.silver.strut([x+dx,grade,z-.041],[x+dx,top,z-.041],.062,4,.18);
    }
    if (i===doors.length) break;
    box(m.stone,c,(h+top)*.5,z-.46,10.397,h-top,.92);
    const front=z-1.214;
    pane(m.windows,south,c-5.4,c+5.004,.164,top,front,7,2,i*7,1);
    box(m.metal,c,5.26,z+1.135,10.8,.26,4.98);
    box(m.silver,c,5.21,z+3.624,10.919,.157,.15);
    for (const side of sides) {
      const x=c+side*5.08;
      box(m.stone,x,4.387,z-.745,.45,8.447,1.403);
      m.metal.strut([x,7.63,z-.04],[x,5.31,z+3.45],.081);
      box(m.warm,c+side*2.46,5.116,z+2.857,4.14,.052,.097);
    }
    box(m.silver,c,3.37,front+.1,10.18,.142,.175);
    for (let j=-3;j<=3;j++) {
      const x=c+1.571*j;
      m.metal.strut([x,grade,front+.11],[x,top,front+.11],.119);
      if (Math.abs(j)<3) m.silver.strut([x+.175,1.05,front+.23],[x+.175,2.07,front+.23],.066);
    }
    last=c+5.2;
  }
  // Horizontal lintels above the narrow punched windows.
  for (const [i,x] of [a,...doors].entries()) {
    const l=x+(i?5.2:0),r=i===doors.length?b:doors[i]-5.2;
    box(m.stone,(l+r)/2,(h+top)/2,z-.449,r-l-.004,h-top,.901);
  }
  box(m.metal,(a+b)/2,h+.106,z-.519,b-a,.212,1.12);
}

function westWing(k: Expo) {
  const {m,pane,slab,box}=k;
  plinth(k,-171,-7,45,10.26,[-135.5,-108.5,-81.5,-54.5,-27.5]);
  // Horizontal sunshades wrap the low, west end. The upper strip is
  // detached visually from this block by its setback and a dark clerestory.
  for (const [f,l,r,d,n] of shadeFaces) {
    const y0=shadeHeight(0), y1=shadeHeight(8);
    pane(m.windows,f,l,r,y0,y1,d-.588,n,6,13,0);
    for (let j=0;j<=n;j++) {
      const u=l+(r-l)*j/n;
      m.silver.strut(f(u,y0,d-.508),f(u,y1,d-.508),j%4?.083:.193);
    }
    for (let j=0; j<=8;j++) {
      const y=shadeHeight(j);
      m.mesh.strut(f(l,y,d-.132), f(r,y,d-.132), 1.046,4,.43);
      m.silver.strut(f(l,y+.214,d+.385), f(r,y+.214,d+.385), .166,4,.097);
      if (j%2===0) m.warm.strut(f(l,y-.197,d-.417), f(r,y-.197,d-.417),.045);
    }
  }
  box(m.metal,-89,28.38,44.824,164,.32,1.702);
  pane(m.windows,west,-49.87,45,.168,10.461,170.94,38,2);
  for (let j=0;j<39;j++) {
    const z=-49.61+j*2.48;
    box(m.stone,-170.85,5.242,z,.643,10.148,1.071);
  }
  // Terrace screen at the short end, with a clear vertical gap behind it.
  box(m.metal,-170.84,28.277,-2.264,1.572,.389,95.735);
  slab(m.lining,-171.3,-7,42.36,45.39,28.51,.355);
  slab(m.lining,-171,-7,-50.24,-48.22,28.51,.34);
  slab(m.metal,-171,-168.72,-48.22,42.36,28.51,.322);
  slab(m.lining,-168.9,-121,-49.38,43,terrace,.803);
  pane(m.windows,west,-47.92,41.8,terrace,roof-.416,121,62,4);
  for (let j=0;j<=35;j++) {
    const z=-47.76+2.543*j;
    m.metal.strut([-121.174,terrace,z],[-121.174,roof-.443,z],.129);
  }
  pane(m.windows,south,-121,-7,27.827,30.236,41.702,48,1);
  box(m.stone,-170.875,5.137,44.761,.662,10.241,.598);
  box(m.metal,-64,29.683,41.73,114,.171,.211);
  for (const x of [-121,-7]) {
    const face=x===-7?east:west;
    pane(m.windows,face,x===-7?-45:41.68,x===-7?-41.68:45,10.32,28.348,Math.abs(x),2,5);
  }
  // Stepped-back bulk, behind the fins, wraps the upper banquet floor.
  slab(m.lining,-121,-6.992,-49.11,42.8,30.234,.366);
  box(m.metal,-63.917,29.995,42.047,114.166,.294,2.529);
}

function eastWing(k: Expo) {
  const {m,box,slab,pane,sign}=k;
  plinth(k,52,156,40.64,11.848,[66,84,121,139]);
  pane(m.windows,south,52,156,12.053,14.308,40.27,52,1);
  // The stone base ends well before the east prow. The great window
  // behind the boxing has real reveals and a sheltered terrace outside it.
  pane(m.windows,east,-40.65,42.16,grade,14.174,155.972,45,3);
  for (let j=0; j<=30; j++) {
    const z=-42.002+2.741*j;
    box(m.metal,156.122,7.115,z,.424,13.998,.169);
    if (j%3===0) box(m.stone,156.211,6.074,z,.664,11.769,1.861);
  }
  // Leave the full 22 m clear height over the Red Hall. Only the
  // surrounding foyers and the east end share this intermediate slab.
  slab(m.lining,52,104.8,-44.592,-26.53,14.629,.641);
  slab(m.lining,52,104.8,26.53,43.701,14.629,.641);
  slab(m.lining,104.8,173.28,-44.592,43.701,14.629,.641);
  slab(m.metal,156,173.32,-44.613,43.756,14.022,.209);
  for (const z of [-44.558,43.492]) {
    box(m.metal,165.058,26.789,z<0?z:42.712,16.43,25.419,.36);
    box(m.silver,173.267,26.876,z,.185,25.397,.438);
    box(m.warm,173.356,26.688,z,.017,24.391,.052);
  }
  pane(m.windows,north,-173.217,-158.162,14.212,39.49,44.812,8,6,81,3);
  for(let i=0;i<5;i++) {
    const x=159.618+i*3;
    m.silver.strut([x,14.1,-44.919],[x,39.498,-44.919],.136,4,.24);
  }
  // The east wall of the Shanghai Hall has pivoting, 14 m high panels.
  for (let j=0;j<14;j++) {
    const z=(j-6.5)*2.844;
    m.oak.quad([149.65,17.204,z-1.22],[149.65,31.204,z-1.22],
      [150.83,31.204,z+1.22],[150.83,17.204,z+1.22]);
    m.bronze.strut([150.84,17.194,z+1.22],[150.84,31.254,z+1.22],.093);
  }
  box(m.shell,149.92,32.156,0,1.82,1.906,40.141);
  box(m.metal,149.81,17.241,0,1.94,.235,40.146);
  box(m.recess,147.576,25.896,0,1,22.534,44.56);
  pane(m.clear,east,-42.877,44.257,14.631,39.125,158.248);
  for (let j=0;j<=34;j++) {
    const z=-44.273+j*2.555;
    m.metal.strut([158.32,14.62,z],[158.32,39.16,z],.109,4,.217);
    if (j%5===0) m.silver.strut([157.919,14.608,z],[157.919,39.22,z],.244);
  }
  for (let j=1;j<8;j++) {
    const y=14.631+j*3.06;
    m.metal.strut([158.29,y,-44.39],[158.29,y,43.39],.101);
  }
  for (const z of [-31.937,31.289]) {
    box(m.louvre,150.41,26.901,z,4.457,24.3,23.171);
    for (const y of [17.203,22.06,26.916,31.778,36.63]) {
      box(m.metal,154.173,y,z,7.469,.491,23.322);
      box(m.warm,156.652,y+.36,z,.139,.087,22.703);
    }
  }
  for (let j=0;j<11;j++) {
    const z=-40+j*8;
    m.warm.strut([159,37.217,z],[171.902,37.217,z],.12);
  }
  // Small fixed wall sign next to the main entrance on the stone plinth.
  sign(m.white,south,'世博中心',56.55,10.212,40.685,6.085,1.206);
  sign(m.silver,south,'EXPO CENTER',56.55,9.217,40.688,5.993,.446);
}

function publicScreen(k:Expo, f:Face, half:number, y:number, top:number, cols:number, doorCols:number[], glass=k.m.glass) {
  const {m,pane}=k, h=y+3.373;
  const dx=half*2/cols;
  pane(glass,f,-half,half,h,top);
  for (let i=0;i<=cols;i++) {
    const u=-half+i*dx;
    m.metal.strut(f(u,y,-.096),f(u,top,-.096),i%3===0?.175:.081,4,.22);
    if (i%3===0) m.silver.strut(f(u,h,-.325),f(u,top,-.325),.145,4,.281);
    if (i===cols) break;
    const open=doorCols.includes(i);
    if (!open) pane(glass,f,u,u+dx,y,h);
    for (const sign of sides) {
      // The sliding leaves stand back from the through path.
      const end=u+dx*(sign===1?1:0);
      const stile=end+(open?.252:dx*.5-.052)*(-sign);
      const reveal = open ? -.248 : .017;
      if (open) pane(m.glass,f,Math.min(end,stile),Math.max(end,stile),y,h,reveal);
      m.silver.strut(f(stile,y,reveal), f(stile,h,reveal),.089);
      for (const level of [y+.126,y+1.43,h-.116]) {
        const t=level===y+1.43?.023:.073;
        if(open) m.silver.strut(f(stile,level,reveal),f(end,level,reveal),2*t,4,.088);
        else pane(m.silver,f,Math.min(stile,end),Math.max(stile,end),level-t,level+t,reveal+.03);
      }
      if (open || doorCols.includes(i+sign)) {
        const u1=stile-sign*.166;
        m.bronze.strut(f(u1,y+.75,.127), f(u1,y+1.873,.127),.051,6);
        for (const v of [y+.804,y+1.819]) m.bronze.strut(f(u1,v,reveal),f(u1,v,.138),.042);
      }
    }
  }
  const rows=Math.ceil((top-h)/2.58);
  for(let i=0;i<=rows;i++){
    const v=h+(top-h)*i/rows;
    m.metal.strut(f(-half,v,-.053),f(half,v,-.053),i===0?.244:.077,4,.121);
  }
}

function gate(k:Expo) {
  const {m,box,slab,sign,pane}=k;
  // Shibo Avenue: the projected steel roof stops before the service lane.
  slab(m.stone,-7,52,38,43.556,lobby,2.226);
  const glass=localFace(22.5,38,0);
  publicScreen(k,glass,29.5,lobby,8.981,21,[4,7,10,13,16],m.clear);
  // Above the recessed entrance the translucent wall lines up with the
  // full-height folded screen. The deep soffit is visible from the steps.
  slab(m.lining,-7,52,37.974,42.197,9.221,.312);
  pane(m.clear,south,-7,52,9.195,29.959,42.092);
  pane(m.clear,south,-7,52,9.215,29.953,41.712);
  for(let j=0;j<=21;j++){
    const x=-7+j*59/21;
    m.metal.strut([x,9.136,42.10],[x,29.973,42.10],.158,4,.309);
    m.silver.strut([x,9.142,41.716],[x,29.968,41.716],.076,4,.247);
  }
  for(let j=1;j<8;j++){
    const y=9.171+j*2.589;
    m.metal.strut([-7,y,41.958],[52,y,41.958],.153,4,.061);
  }
  pane(m.clear,east,-42.09,-37.877,9.191,29.935,-7.004);
  // The inner line of the wind lobby has the same clear through bays.
  publicScreen(k,localFace(22.5,34.34,0),29.5,lobby,5.63,21,[4,7,10,13,16]);
  slab(m.lining,-7,52,34.165,38.23,5.893,.266);
  slab(m.metal,-1.48,41.45,37.821,46.581,8.937,.41);
  slab(m.lining,-1.24,41.23,38.61,46.37,8.588,.097);
  for (let j=0;j<14;j++) {
    const x=-1.17+j*3.247;
    m.silver.strut([x,8.968,38.064],[x,8.968,46.563],.116);
    m.white.strut([x,8.489,38.323],[x,8.489,46.263],.083);
    if(j%3===0) m.metal.strut([x,9.06,45.853],[x,12.161,42.119],.092,6);
  }
  for(const u of [-59*6/21,0,59*6/21]) {
    box(m.metal,u+22.5,4.591,38.082,2.336,1.475,.188);
    sign(m.white,glass,'2',u,4.591,.193,.623,1.041);
  }
  for (let j=0;j<10;j++) {
    const y=lobby-(j+1)*.16, z=43.556+.478*j;
    k.tread(m.stone,-6.99,51.991,z,z+.478,y,y+.409);
    box(m.silver,22.5,y+.003,z+.398,58.739,.005,.038);
  }
  for (const x of [-6.43,1.39,17.91,27.11,43.61,51.41]) {
    for (const i of [0,4,8]) {
      const y=lobby-(i+1)*.16, z=43.726+.478*i;
      m.metal.strut([x,y,z],[x,y+1.033,z],.069);
    }
    m.silver.chain([[x,lobby+.927,42.97],[x,lobby+.927,43.535],[x,grade+.927,48.332],[x,grade+.927,48.873]],.094,6);
  }
  slab(m.court,-171,156,48.336,50.021,grade,.62);
  for(const [a,b,z] of [[-171,-7,44.96],[52,156,40.62]]) slab(m.court,a,b,z,48.336,grade,.618);
  // Gate 4 to the park has its own threshold below the north balcony.
  publicScreen(k,localFace(13,-43.47,Math.PI),20,lobby,6.14,13,[3,6,9]);
  for(let i=0;i<10;i++) {
    const y=lobby-(i+1)*.16, z=-43.47-.412*i;
    k.tread(m.stone,-6.998,32.998,z-.412,z,y,y+.447);
  }
  slab(m.court,-7,33,-57.04,-47.59,grade,.607);
  for(const s of sides) {
    const x=13+19.496*s;
    m.metal.strut([x,lobby+.932,-43.338],[x,grade+.947,-47.593],.085,6);
    for (const j of [0,3,6,9]) {
      const y=lobby-(j+1)*.16,z=-43.633-.412*j;
      m.metal.strut([x,y,z],[x,y+.991,z],.086);
    }
  }
  box(m.metal,13,5.689,-43.632,2.256,1.507,.124);
  sign(m.white,north,'4',-13,5.613,43.701,.654,.972);
  pane(m.glass,north,-33,7,6.115,29.929,43.48);
  for(let j=0;j<=16;j++) {
    const x=-7+2.5*j;
    m.metal.strut([x,6.096,-43.343],[x,29.943,-43.343],.112);
  }
  for(let j=0;j<=8;j++) {
    const y=6.275+j*2.91;
    m.metal.strut([-7,y,-43.384],[33,y,-43.384],.125);
  }
}

function riverWall(k:Expo) {
  const {m,box,pane}=k;
  // The bend in the OSM north line is the joint between exhibition
  // and meeting wings. The glazed promenade is open all along these bays.
  for (const [a,b,z,high] of [[-171,-7,-49.895,28.42],[33,156,-43.81,14.1]]) {
    const n=Math.round((b-a)/2.55);
    pane(m.glass,north,-b,-a,grade,10.78,-z);
    for(let i=0;i<=n;i++) {
      const x=a+(b-a)*i/n;
      m.metal.strut([x,grade,z+.071],[x,10.81,z+.071],.099,4,.176);
      if (i%4===0) {
        m.silver.strut([x,grade,z+.588],[x,10.804,z+.588],.333);
        for (const y of [3.45,8.739]) m.silver.strut([x,y,z+.141],[x,y,z+.675],.129);
      }
    }
    for(const y of [1.79,4.372,6.39,8.743,10.79]) {
      box(m.metal,(a+b)/2,y,z+.064,b-a,y===6.39?.391:.083,.273);
    }
    pane(m.windows,north,-b,-a,10.784,high,-z,n*2,Math.round((high-10.784)/3.414),4,1);
    if (a<0) {
      for (let j=0;j<9;j++) {
        const y=10.796+(high-10.796)*j/8;
        box(m.metal,(a+b)/2,y,z-.218,b-a,.251,.589);
        m.silver.strut([a,y+.123,z-.513],[b,y+.123,z-.513],.082);
      }
    }
  }
  // Recess under the western river room, then the long glass header.
  pane(m.windows,north,7,121,28.286,32.305,48.86,59,1,9,2);
  pane(m.windows,north,-33,7,29.924,roof-.036,43.49,22,3,4,6);
  pane(m.windows,north,-158.102,-33,14.173,roof-.03,44.29,77,6,2,7);
  for (const [a,b,z,start] of [[-7,33,-43.59,29.92],[33,158.12,-44.49,14.13]]) {
    const n=Math.round((b-a)/3.115);
    for (let i=0;i<=n;i++) {
      const x=a+(b-a)*i/n;
      m.silver.strut([x,start,z],[x,roof-.136,z],.143,4,.266);
      if (i%3===1) m.warm.strut([x,start+.192,z-.153],[x,start+1.568,z-.153],.063);
    }
    const rows=b===33?2:6;
    for (let i=0;i<rows;i++) {
      const y=start+(roof-start)*i/rows;
      box(m.metal,(a+b)/2,y,z-.117,b-a,.211,.583);
      m.silver.strut([a,y+.093,z-.42],[b,y+.093,z-.42],.09);
    }
  }
  box(m.metal,-7.011,20.238,-46.427,.233,38.512,6.93);
  box(m.lining,33.013,22.11,-43.675,.247,33.38,1.655);
  box(m.metal,0.938,roof-.102,-43.56,15.884,.195,.329);
  box(m.stone,-171.006,5.15,-49.66,.491,10.183,.442);
}

export function expoFacades(k:Expo) {
  westWing(k);
  eastWing(k);
  gate(k);
  riverWall(k);
  for (const [a,b,z,n,base,top,rows] of foldedWalls) pleats(k,a,b,z,n,base,top,rows);
  const {m,slab,box,pane}=k;
  slab(m.lining,-7,52,30.541,42.934,30.41,.521);
  box(m.metal,52.003,22.304,40.679,.226,15.788,5.146);
  box(m.lining,51.972,12.557,39.614,.255,4.023,3.372);
  pane(m.windows,east,41.976,43.809,.196,14.064,155.956,1,3);
  box(m.stone,155.983,6.339,-43.728,.461,12.548,.436);
  box(m.stone,51.77,6.632,39.3,.476,13.891,3.562);
  box(m.metal,52.003,34.948,42.619,.234,9.217,.921);
  box(m.stone,-7.214,5.196,41.231,.421,10.254,7.522);
}

// The static scheme lights the returns of the vertical pleats and the
// horizontal sunshades in two shades of white. These are reflecting folds
// under metal lips, not a second curtain wall or a grid of point lights.
// https://mixinfo.id-china.com.cn/a-2449-1.html
// https://mixinfo.id-china.com.cn/a-2449-2.html
// https://www.eepw.com.cn/article/169210.htm
function pleatReveals({m}:Expo,cool:Members) {
  for (const [a,b,z,count,base,top,rows] of foldedWalls) {
    const d=(b-a)/count;
    for (let j=0;j<count;j++) {
      const x=crest(a+j*d,d);
      const at=(u:number,v:number)=>(h:number):Vec3=>[x+u,h,z+v];
      // Meet the two outside corners of the existing 144 x 105 mm cap.
      // Spreading the reflected light over both flanks of the fold keeps
      // it legible from either end of Shibo Avenue at a gentler intensity.
      const a0=at(-.072,.8725),b0=at(.072,.8725);
      const left=at(-.184,.898),right=at(.184,.898),tip=at(-.07,1.102);
      const low=base+.074,high=top-.101;
      m.silver.quad(a0(low),a0(high),left(high),left(low));
      m.silver.quad(right(low),right(high),b0(high),b0(low));
      m.metal.quad(right(low),right(high),left(high),left(low));
      m.silver.triangle(left(high),tip(high),right(high));
      m.silver.triangle(right(low),tip(low),left(low));
      for (let row=0;row<rows;row++) {
        // Break the wash over each transom to expose the dark channel.
        const y0=Math.max(low,base+(top-base)*row/rows+.052);
        const y1=Math.min(high,base+(top-base)*(row+1)/rows-.052);
        cool.quad(right(y0),right(y1),tip(y1),tip(y0));
        cool.quad(tip(y0),tip(y1),left(y1),left(y0));
      }
    }
  }
}

function shadeReveals({m}:Expo) {
  for (const [f,l,r,d] of shadeFaces) {
    // Eight open tiers. The ninth blade backs onto the solid parapet.
    for (let i=0;i<8;i++) {
      const y=shadeHeight(i);
      const upper=(u:number)=>f(u,y+.1655,d+.449);
      const lip=(u:number)=>f(u,y-.105,d+.405);
      const back=(u:number)=>f(u,y-.146,d+.391);
      m.silver.quad(lip(l),lip(r),back(r),back(l));
      const spans=Math.round((r-l)/20);
      for (let j=0;j<spans;j++) {
        const left=l+(r-l)*j/spans+.026,right=l+(r-l)*(j+1)/spans-.026;
        m.white.quad(upper(left),lip(left),lip(right),upper(right));
      }
    }
  }
}

function eastDrip({m}:Expo,cool:Members) {
  // The underside projects only as far as the upper end trim. Pick up
  // the 34 structural bays behind the 15 m deep sheltered terrace.
  const edge=(x:number,y:number)=>(z:number):Vec3=>[x,y,z];
  const start=-44.273,end=start+34*2.555;
  const cap=edge(173.319,13.97),top=edge(173.444,13.902);
  const foot=edge(173.392,13.65),back=edge(173.3,13.813);
  m.silver.quad(cap(start),cap(end),top(end),top(start));
  m.metal.quad(foot(start),foot(end),back(end),back(start));
  for(let i=0;i<34;i++) {
    const z=start+i*2.555;
    cool.quad(top(z+.072),top(z+2.483),foot(z+2.483),foot(z+.072));
  }
}

export const expoCenterFacadeDetails:ShanghaiSite = {
  key:'expoCenterFacadeDetails',
  ways:[],
  requires:[301872135],
  build(lots,material,font) {
    const k=expoKit(lots,material,font);
    const {g,m}=k;
    // Match the translated Float32 anchor of the baked facade even
    // where the local metal edges meet at sub-millimetre tolerances.
    const p=g.group.position;
    p.set(Math.fround(p.x),Math.fround(p.y),Math.fround(p.z));
    g.group.name='Shanghai Expo Center facade fittings';
    const cool=new Members(g,material(0xd7e7f7,.14,.34,.82));
    cool.material.name='Expo Center cool pleat and terrace returns';
    cool.material.side=m.white.material.side;
    m.silver.material.name='Expo Center anodised lighting hoods';
    m.metal.material.name='Expo Center shadow channels';
    m.white.material.name='Expo Center west louvre reflectors';
    pleatReveals(k,cool);
    shadeReveals(k);
    eastDrip(k,cool);
    cool.flush();
    const group=k.group();
    // The original blades already cast the full shade behind these insets.
    for (const part of group.children) {
      if (part instanceof Mesh && part.material===m.white.material) part.castShadow=false;
    }
    return group;
  },
};
