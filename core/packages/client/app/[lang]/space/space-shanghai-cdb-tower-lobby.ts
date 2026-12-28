import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, localFace, wordmark, type Face, type Plan } from './space-shanghai-block';
import { frontX, gallery, hall, lobby, pair, pi, type CdbKit } from './space-shanghai-cdb-tower-kit';
import { areca, downlight, lift, smallPlant, sofa } from './space-shanghai-cdb-tower-fittings';
import { doorZ, portal } from './space-shanghai-cdb-tower-podium';

const rear = -10.24, bridge = -19.18, step = -20.2;
const width = 27.8, ceiling = 9.394;
const stairX = -12.94;
const xmin = frontX-width/2, xmax = frontX+width/2;

function guard(k:CdbKit,f:Face,width:number) {
  const {m,bar,batch,pane}=k;
  pane(m.clear,f,0,gallery+.101,0,width,.987);
  bar(m.silver,f,0,gallery+.098,0,width,.135,.094);
  bar(m.bronze,f,0,gallery+1.103,0,width,.061,.09);
  const n=Math.ceil(width/1.62);
  for(let j=0;j<=n;j++) {
    const x=width*(j/n-.5);
    batch(m.silver).strut(f(x,gallery),f(x,gallery+1.092),.043);
  }
}

function stoneJoints(k:CdbKit, y:number, a:number, b:number, left=xmin+.17) {
  const line=k.batch(k.m.grey);
  const seam=.008;
  // The front corners of the floor turn in under the entrance glazing.
  for(let i=-11;i<=11;i++) {
    const x=frontX+i*1.21;
    if(x<left)continue;
    const start=Math.abs(i)===11 ? Math.max(a,-31.734) : a;
    const t=y+.0021;
    line.quad([x,t,start],[x,t,b],[x+seam,t,b],[x+seam,t,start]);
  }
  for (let z=b-1.21;z>a;z-=1.21) {
    const inset=z< -31.13?.58:.17;
    const lo=Math.max(left,xmin+inset),hi=xmax-inset;
    const t=y+.0029;
    line.quad([lo,t,z],[lo,t,z+seam],[hi,t,z+seam],[hi,t,z]);
  }
}

// Coats of marble, metal edge strips and reflected light trace the
// double-height bay between the stone beams and along the escalator.
function atriumFinishes(k:CdbKit) {
  const {box,m,bar}=k;
  stoneJoints(k,lobby,doorZ,step);
  stoneJoints(k,hall,bridge,rear);
  stoneJoints(k,gallery,bridge,rear);
  stoneJoints(k,gallery,-30.884,bridge,3.448);
  for(const side of pair) {
    const x=frontX+side*5.016,z=-25.548;
    box(m.white,x,9.274,z,.31,.233,6.799);
    box(m.strip,x-side*.17,9.217,z,.039,.051,6.734);
    box(m.bronze,x,9.149,z,.307,.029,6.782);
    box(m.white,frontX,9.276,z+side*3.239,9.744,.227,.332);
    box(m.strip,frontX,9.222,z+side*3.057,9.678,.046,.043);
    box(m.bronze,frontX,9.15,z+side*3.239,9.697,.028,.326);
    for (const u of [-3.388,-1.699,0,1.699,3.388])
      downlight(k,frontX+u,9.365,z+side*2.472,.14);
    const f=localFace(frontX+side*(width/2-.17),-14.69,side*pi/2);
    for(const y of [hall,gallery]) {
      bar(m.black,f,0,y+.116,.04,8.695,.225,.114);
      bar(m.bronze,f,0,y+.241,.066,8.637,.028,.084,false);
      for(let j=-3;j<=3;j++)
        k.pane(m.bronze,f,j*1.178,y+.279,.015,.017,3.434);
      bar(m.strip,f,0,y+3.541,.051,8.704,.063,.094,false);
    }
  }
  const f=localFace(xmin+.17,-25.2,-pi/2);
  for(let j=-4;j<=4;j++) {
    const u=j*1.241;
    bar(m.bronze,f,u,5.084,.037,.047,8.459,.093,false);
    for (const y of [2.106,3.567,5.029,6.487,7.943])
      k.pane(m.bronze,f,u+.616,y,.026,1.207,.018);
  }
  bar(m.bronze,f,0,8.672,.142,11.122,.366,.351,false);
  bar(m.strip,f,0,8.493,.264,11.09,.049,.157,false);
  for(let j=-4;j<=4;j++) {
    const u=j*1.241;
    bar(m.wood,f,u,8.703,.346,1.141,.236,.064,false);
    for(let n=-1;n<=1;n++)
      k.pane(m.dark,f,u,8.677+n*.062,.388,1.065,.022);
  }
  // Bronze ribs behind the upper landing offset the long diagonal rail.
  for (let j=0;j<=22;j++) {
    const u=-2.65+j*.307, h=2.182-u*.302;
    bar(m.bronze,f,u,8.466-h*.5,.126,.058,h,.124);
    if(j%6===3) bar(m.strip,f,u,8.39-h*.5,.211,.038,h-.231,.051,false);
  }
}

function arrivals(k:CdbKit) {
  const {m,box,slab}=k;
  const lobbyPlan:Plan=[[xmin,-31.16],[frontX-portal,doorZ],[frontX+portal,doorZ],
    [xmax,-31.16],[xmax,step],[xmin,step]];
  slab(m.floor,lobbyPlan,.438,lobby);
  const h=(hall-lobby)/3, d=(bridge-step)/3;
  for (let i=0;i<3;i++) {
    const z=step+(i+.5)*d;
    box(m.floor,frontX,lobby+.5*(i+1)*h,z,width,(i+1)*h,d-.0005);
    box(m.black,frontX,lobby+(i+1)*h+.003,z-.099,width-.08,.009,.021);
  }
  box(m.floor,frontX,(hall+.439)/2,(bridge+rear)/2,width,hall-.439,rear-bridge);
  for (const s of pair) {
    const x=frontX+s*width/2;
    box(m.tan,x,(ceiling+lobby)/2,-20.70,.327,ceiling-lobby,21.12);
    const f=front([x,-31.16],[frontX+s*portal,doorZ]);
    k.bar(m.tan,f,0,(ceiling+lobby)/2,0,2.075,ceiling-lobby,.297);
    box(m.black,frontX+6.06*s,lobby+.004,-26.472,.189,.011,12.44);
    box(m.black,frontX+6.062*s,hall+.004,-14.745,.185,.012,8.833);
    box(m.bronze,frontX+6.249*s,lobby+.004,-26.47,.038,.01,12.42);
    box(m.black,x-.19*s,lobby+.116,-25.635,.124,.234,10.855);
  }
  for (const z of [-22.361,-30.17]) box(m.black,frontX,lobby+.009,z,width-.45,.013,.249);
  box(m.black,frontX,hall+.01,-16.913,width-.45,.015,.214);
  box(m.rug,frontX,lobby+.017,-26.461,2.7,.021,12.47);
  box(m.rug,frontX,lobby+.024,-31.537,22.559,.016,2.191);
  for (const z of [-31.88,-30.514]) {
    for(let n=0;n<6;n++)box(m.black,frontX,lobby+.035,z+.021*n,22.48,.008,.009);
  }
  for (const s of pair) {
    for (const z of [-21.248,-29.853]) {
      const x=frontX+s*6.323;
      // The paired cut-back pilasters continue through the gallery.
      const w=.497, b=.363;
      const oct:Plan=[[w,b],[b,w],[-b,w],[-w,b],[-w,-b],[-b,-w],[b,-w],[w,-b]];
      slab(m.tan,oct.map(([u,v])=>[u+x,v+z]),lobby,ceiling);
      slab(m.bronze,oct.map(([u,v])=>[u*1.055+x,v*1.055+z]),lobby-.001,lobby+.177);
      box(m.floor,x,lobby+4.357,z,.288,8.696,1.052);
      box(m.bronze,x-.17,lobby+4.361,z,.016,8.704,1.03);
    }
    areca(k,frontX+s*5.376,lobby,-21.816,1.606,s*1.216);
  }
  // A clipped atrium deck with a clear landing at the upper comb plate.
  box(m.floor,frontX,gallery-.219,(rear+bridge)/2,width,.438,rear-bridge);
  box(m.tan,frontX,gallery-.363,bridge-.051,width-.17,.773,.232);
  box(m.strip,frontX,gallery-.756,bridge-.133,width-.371,.057,.095);
  box(m.white,frontX,4.984,-14.689,width-.354,.202,8.778);
  guard(k,localFace((-11.96+3.2)/2,bridge+.145,pi),15.16);
  guard(k,localFace((-16.81-13.93)/2,bridge+.145,pi),2.88);
  const spur=3.322;
  box(m.floor,(xmax+spur)/2,gallery-.218,-25.044,xmax-spur,.436,11.728);
  box(m.tan,spur-.019,gallery-.368,-25.047,.239,.769,11.729);
  box(m.strip,spur-.123,gallery-.757,-25.058,.061,.061,11.66);
  box(m.tan,(xmax+spur)/2,gallery-.366,-30.975,xmax-spur,.764,.173);
  guard(k,localFace(spur+.09,-25.049,pi/2),11.725);
  guard(k,localFace((xmax+spur)/2,-30.859,pi),xmax-spur-.144);
  box(m.white,frontX,ceiling+.103,-21.447,width+.152,.223,22.573);
  for(const s of pair) {
    const x=frontX+s*6.332;
    box(m.tan,x,9.169,-22.063,.667,.443,20.078);
    box(m.strip,x-s*.351,9.043,-22.066,.052,.061,19.909);
    for(const z of [-22.79,-25.541,-28.293])downlight(k,frontX+s*5.445,9.362,z,.159);
  }
  for (const z of [-21.264,-29.847]) {
    box(m.tan,frontX,9.127,z,12.024,.519,.618);
    box(m.bronze,frontX,8.889,z+.331,12.018,.044,.053);
  }
  for (let i=0;i<9;i++) {
    const x=frontX+(i-4)*2.655;
    for (const z of [-12.746,-16.196]) {
      downlight(k,x,4.859,z);
      downlight(k,x,9.364,z);
    }
  }
}

function escalator(k:CdbKit) {
  const {m,box,batch}=k;
  const count=26, depth=.362, rise=(gallery-lobby)/count;
  const start=bridge-count*depth;
  for(let j=1;j<=count;j++) {
    const z=start+depth*(j-.5), h=lobby+j*rise;
    box(m.grille,stairX,h-.112,z,1.462,.224,depth-.0006);
    box(m.gold,stairX,h+.002,z-.149,1.409,.012,.045);
  }
  for(const s of pair) {
    const x=stairX+.784*s, lo=lobby+.096, hi=gallery+.017;
    const lowZ=start-.135, highZ=bridge+.166;
    batch(m.clear).quad([x,lo,lowZ],[x,lo+.951,lowZ],[x,hi+.942,highZ],[x,hi,highZ]);
    batch(m.silver).strut([x,lo,lowZ],[x,hi,highZ],.139,4,.172);
    const hand=batch(m.black);
    hand.strut([x,lo+.962,lowZ],[x,hi+.952,highZ],.094,6);
    for(const [z,y,d] of [[lowZ,lo,-1],[highZ,hi,1]]) {
      const railZ=z+d*.378;
      hand.strut([x,y+.957,z],[x,y+.957,railZ],.095,6);
      hand.strut([x,y+.957,railZ],[x,y+.819,railZ+d*.089],.096,6);
      hand.strut([x,y+.819,railZ+d*.089],[x,y+.172,railZ+d*.089],.091,6);
      box(m.silver,x,y+.123,railZ,.127,.264,.461);
    }
  }
  batch(m.silver).strut([stairX,lobby-.114,start],[stairX,gallery-.189,bridge],1.671,4,.213);
  box(m.grille,stairX,lobby+.006,start-.481,1.608,.027,.957);
  box(m.grille,stairX,gallery+.006,bridge+.583,1.608,.027,1.164);
}

function reception(k:CdbKit) {
  const {m,box,bar,drum}=k;
  box(m.tan,frontX,5.25,rear+.083,width-.063,8.47,.266);
  for(const side of pair) {
    for(const x of [frontX+5.98*side, frontX+9.82*side]) {
      lift(k,x,hall,rear-.041,pi);
      box(m.wood,x,gallery+1.739,rear-.104,3.02,3.42,.205);
      for(let i=-2;i<=2;i++)box(m.bronze,x+.556*i,gallery+1.75,rear-.227,.037,3.45,.065);
    }
    sofa(k,frontX+7.81*side,gallery,-12.077,pi,3,m.flax);
    box(m.wood,frontX+side*7.795,gallery+.335,-13.487,1.682,.087,.639);
    box(m.bronze,frontX+side*7.795,gallery+.148,-13.487,.69,.3,.419);
    smallPlant(k,frontX+side*8.189,gallery+.38,-13.483,.71);
  }
  box(m.wood,frontX,hall+1.808,rear-.132,8.254,3.62,.202);
  for(let j=-9; j<=9; j++)box(m.bronze,frontX+.413*j,hall+1.803,rear-.253,.024,3.52,.037);
  box(m.strip,frontX,hall+3.494,rear-.35,8.274,.091,.12);
  // A three-facet stone desk facing the split-level arrival hall.
  const desk:Plan=[[frontX-3.93,-12.996],[frontX-2.795,-13.751],[frontX+2.795,-13.751],[frontX+3.93,-12.996]];
  for(let i=1; i<desk.length;i++) {
    const a=desk[i-1], b=desk[i], f=front(a,b), w=Math.hypot(a[0]-b[0],a[1]-b[1]);
    bar(m.black,f,0,hall+.577,-.419,w,1.153,.837);
    bar(m.floor,f,0,hall+.653,.013,w-.04,.836,.14);
    bar(m.gold,f,0,hall+.982,.093,w-.094,.031,.037,false);
    bar(m.strip,f,0,hall+.218,.044,w-.058,.042,.079,false);
    bar(m.wood,f,0,hall+1.154,-.354,w+.042,.092,.972);
  }
  for (const s of pair) {
    const x=frontX+1.477*s;
    box(m.black,x,hall+1.251,-13.317,.212,.162,.167);
    box(m.dark,x,hall+1.47,-13.317,.673,.354,.061);
    box(m.silver,x,hall+1.471,-13.351,.121,.019,.017);
    box(m.flax,x+.525,hall+1.209,-13.686,.296,.019,.178);
  }
  smallPlant(k,frontX,hall+1.205,-13.617,.868);
  const wall=localFace(frontX,rear-.293,pi);
  const y=hall+2.419;
  const clock=k.batch(m.flax);
  for(let n=0;n<24;n++) {
    const t=n*pi/12;
    const at=(a:number,r:number,d:number)=>wall(r*Math.cos(a),y+r*Math.sin(a),d);
    clock.triangle(wall(0,y,.113),at(t,.463,.113),at(t+pi/12,.463,.113));
    k.batch(m.bronze).strut(at(t,.47,.109),at(t+pi/12,.47,.109),.038);
    if (n%2===0)k.batch(m.dark).strut(at(t,.368,.123),at(t,.427,.123),.018);
  }
  k.batch(m.dark).strut(wall(0,y,.14),wall(-.203,y+.125,.14),.033);
  k.batch(m.dark).strut(wall(0,y,.137),wall(.227,y+.237,.137),.024);
  for (const s of pair) {
    const x=frontX+3.812*s;
    drum(m.dark,x,4.225,-13.448,.013,1.265,.013,6);
    drum(m.bronze,x,3.675,-13.448,.189,.183,.252,12);
    drum(m.lamp,x,3.561,-13.448,.193,.076,.196,12);
  }
}

function library(k:CdbKit,font:Font) {
  const {m,bar}=k;
  // Public book-lending cabinet next to the steps.
  const f=localFace(-10.718,-20.81,pi);
  bar(m.seat,f,0,lobby+1.059,0,1.528,2.118,.564);
  bar(m.black,f,-.207,lobby+1.111,.29,.94,1.476,.034,false);
  bar(m.gold,f,0,lobby+1.921,.294,1.323,.025,.051,false);
  wordmark(k.g,f,font,'BOOK',[0,lobby+2.018,.281],.576,.114,m.white,
    {depth:.011,weight:0,curveSegments:2,spacing:.089});
  for(let row=0;row<4;row++) {
    const y=lobby+.428+row*.352;
    bar(m.silver,f,-.213,y,.348,.875,.04,.148,false);
    for(let j=0;j<9;j++)bar([m.flax,m.wood,m.red,m.seat,m.tan][(row*3+j)%5],
      f,-.571+j*.089,y+.156,.344,.076,.224+.014*((j+row)%5),.091,false);
  }
  bar(m.dark,f,.466,lobby+1.334,.299,.347,.435,.078,false);
  bar(m.white,f,.466,lobby+1.359,.344,.266,.276,.02,false);
  bar(m.bronze,f,.481,lobby+.789,.304,.264,.036,.063,false);
  k.pane(m.clear,f,-.211,lobby+.355,.428,.946,1.491);
}

function coffeeCounter(k:CdbKit) {
  const {m,bar,drum,box}=k;
  const face=localFace(10.644,-25.449,pi/2);
  bar(m.wood,face,0,2.59,.094,8.878,3.78,.256);
  for(let j=-17;j<=17;j++)
    bar(m.tan,face,j*.248,2.52,.251,.058,3.501,.123,false);
  bar(m.black,face,0,1.28,1.382,6.517,1.155,.81);
  bar(m.wood,face,0,1.852,1.383,6.693,.108,.944);
  bar(m.strip,face,0,1.707,1.788,6.411,.057,.05,false);
  for (let j=-1;j<=1;j++) {
    bar(m.black,face,j*1.653,3.301,.411,1.599,.86,.11,false);
    for(let line=0;line<5;line++) {
      const w=.763+((3*line+2*j+4)%5)*.081;
      bar(line===0?m.gold:m.flax,face,j*1.653-.143,3.571-.129*line,.475,w,.023,.026,false);
      bar(m.white,face,j*1.653+.552,3.571-.129*line,.475,.134,.024,.026,false);
    }
    const z=-25.449+j*1.643;
    drum(m.dark,8.746,4.311,z,.018,1.622,.018,6);
    drum(m.bronze,8.746,3.758,z,.084,.26,.26,10);
    drum(m.lamp,8.746,3.62,z,.216,.043,.216,10);
    box(m.wood,6.241,lobby+.528,z,1.337,.071,.596);
    box(m.black,6.241,lobby+.25,z,.41,.513,.329);
    smallPlant(k,6.663,lobby+.569,z,.442);
  }
  for (let j=0;j<2;j++) {
    const z=-26.879+j*3.092;
    box(m.bronze,9.189,2.104,z,.414,.414,.92);
    box(m.black,9.151,2.347,z,.523,.098,.979);
    for(const s of pair)drum(m.silver,9.149,2.467,z+s*.256,.118,.16,.096,9);
  }
  // Pair of shelves, stacked cups and a glazed counter display.
  for(const s of pair) {
    const u=s*3.14;
    bar(m.wood,face,u,2.46,.431,1.759,.079,.437);
    for(let n=0; n<4; n++) {
      const [x,,z]=face(u+(n-1.5)*.36,0,.449);
      drum(n%2===0?m.flax:m.dark,x,2.722,z,.119,.452,.126,8);
      drum(m.bronze,x,2.967,z,.124,.051,.124,8);
    }
    const z=-25.449+2.81*s;
    for(let j=0;j<3;j++) drum(m.white,9.147,1.991+j*.056,z,.096,.164,.057,8);
    for(let j=0;j<10;j++)bar(m.bronze,face,s*(.964+.193*j),1.295,1.799,.049,.637,.089,false);
  }
  bar(m.silver,face,0,1.931,1.526,1.346,.058,.597);
  bar(m.black,face,0,2.183,1.254,1.344,.536,.057);
  bar(m.silver,face,0,2.191,1.527,1.324,.026,.553);
  bar(m.dark,face,0,2.462,1.527,1.356,.032,.598);
  for(const side of pair)
    bar(m.silver,face,side*.657,2.197,1.765,.032,.521,.044);
  for(let j=-2;j<=2;j++) {
    for(const row of [0,1]) {
      const [x,,z]=face(j*.243,0,1.546);
      drum(row?m.flax:m.tan,x,2.02+row*.24,z,.094,.125,.103,8);
      drum(row?m.wood:m.flax,x,2.09+row*.24,z,.079,.038,.094,8);
    }
  }
  k.pane(m.clear,face,0,1.948,1.786,1.318,.496);
  for (let i=0;i<3;i++) {
    const z=-27.092+i*1.643;
    sofa(k,5.193,lobby,z,-pi/2,1,m.seat);
    sofa(k,7.161,lobby,z,pi/2,1,m.flax);
    downlight(k,5.44,5.08,z);
  }
}

function gallerySeats(k:CdbKit) {
  const {box,m,bar}=k;
  const face=localFace(xmax-.166,-25.071,pi/2);
  bar(m.black,face,0,gallery+.083,.015,11.41,.171,.13);
  for(let j=-4;j<=4;j++)bar(m.bronze,face,j*1.276,gallery+1.99,.036,.021,3.681,.084,false);
  for(const s of pair) {
    const z=-25.071+s*2.674;
    bar(m.wood,face,s*2.674,gallery+1.92,.128,3.993,3.393,.195);
    for (const t of pair)bar(m.strip,face,s*2.674+t*1.892,gallery+1.96,.249,.041,3.11,.061,false);
    sofa(k,9.591,gallery,z,pi/2,3,m.seat);
    box(m.wood,8.235,gallery+.343,z,.773,.079,1.564);
    box(m.black,8.236,gallery+.165,z,.492,.316,1.01);
    smallPlant(k,8.333,gallery+.383,z-.33,.667);
    for (const dx of [6.041,8.643])downlight(k,dx,9.361,z);
  }
  areca(k,9.514,gallery,-25.069,1.28,.241);
}

export function cdbLobby(k:CdbKit,font:Font) {
  arrivals(k);
  atriumFinishes(k);
  escalator(k);
  reception(k);
  library(k,font);
  coffeeCounter(k);
  gallerySeats(k);
}
