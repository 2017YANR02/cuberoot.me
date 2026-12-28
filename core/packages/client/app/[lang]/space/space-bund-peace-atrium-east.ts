import * as THREE from 'three';
import { type Face, localFace, onFace } from './space-shanghai-block';
import { type AtriumKit, type Mat, both, ground, room, turn } from './space-bund-peace-atrium-kit';
import { eastStairs as west, pavement, sconce } from './space-bund-peace-atrium-galleries';
import { flowers } from './space-bund-peace-atrium-dove';
import type { Vec3 } from './space-state';

const east = 73.82;
const spring = 5.41;
const radius = 3.25;
const landing = 3.394;
const top = west+1.038;
const foot = top+5.487;

// Coffers follow the barrel, including their four moulded reveals. The top
// of the plaster stays below the original 8.71 m projecting beam at the gate.
function barrel(k: AtriumKit) {
  const {m,quad,pendant,light}=k;
  const p = (x: number,a: number,r: number): Vec3 => [x,spring+r*Math.sin(a),r*Math.cos(a)];
  const panel = (a: number,b: number,u: number,v: number,r: number,mat: Mat,row=0) =>
    quad(mat,p(a,u,r),p(a,v,r),p(b,v,r),p(b,u,r),1,1,0,row);
  const courses=10, sides=12;
  for(let i=0;i<courses;i++) {
    const a = west+(east-west)*i/courses;
    const b = west+(east-west)*(i+1)/courses;
    const crest = i===5 || i===8;
    for(let j=0; j<sides; j++) {
      const u=Math.PI*j/sides, v=Math.PI*(j+1)/sides;
      const ring = (x: number,y: number,r: number) => [
        p(a+x,u+y,r),p(a+x,v-y,r),p(b-x,v-y,r),p(b-x,u+y,r)];
      const lip = (outer: Vec3[],inner: Vec3[], mat: Mat) => {
        for (let q=0;q<4;q++) quad(mat,outer[q],outer[(q+1)%4],inner[(q+1)%4],inner[q]);
      };
      const outside=ring(0,0,3.153), rim=ring(.277,.026,3.153);
      const gilt=ring(.303,.031,3.186), inner=ring(.441,.063,3.224);
      const field=ring(.469,.068,3.247);
      lip(outside,rim,m.plaster);
      lip(rim,gilt,m.rose);
      lip(gilt,inner,m.stone);
      lip(inner,field,m.rose);
      panel(a+.469,b-.469,u+.068,v-.068,3.247,crest?m.moulding:m.plaster,8);
      if(!i || j===0 && i===9) continue;
      const lo = p(a-.043,u,3.139), hi = p(a-.043,v,3.139);
      const l2 = p(a+.043,u,3.139), h2 = p(a+.043,v,3.139);
      quad(m.moulding,lo,hi,h2,l2,4,1,0,2);
      for(const s of both) panel(a+.059*s-.021,a+.059*s+.021,u,v,3.142,m.rose);
    }
  }
  for(const x of [64.95,70.24]) pendant(x,8.632,0,1.038,2.527);
  for(const side of both) for(let j=0;j<9;j++) {
    light([west+1.07+1.967*j,5.501,side*2.946],.207);
  }
}

function landingWindow(k: AtriumKit, f: Face) {
  const {m,box,tri,quad,g,light} = k;
  const y0=5.63;
  box(f,m.iron,0,4.879,.185,2.839,1.557,.102);
  box(f,m.opal,0,5.025,.242,2.563,1.237,.038);
  for(let j=-3; j<=3; j++) box(f,m.bronze,j*.395,5.027,.296,.051,1.241,.048);
  for(const x of [-1.386,1.386]) box(f,m.nero,x,4.798,.211,.174,1.686,.27);
  for(const y of [4.747,5.191,5.568]) box(f,m.bronze,0,y,.291,2.625,.043,.034);
  const n=22;
  for(let i=0;i<n;i++) {
    const point = (j: number,r: number,z: number) => f(Math.cos(j*Math.PI/n)*r,y0+Math.sin(j*Math.PI/n)*r,z);
    const ring = (a: number,b: number,z: number,mat: Mat) =>
      quad(mat,point(i,a,z),point(i,b,z),point(i+1,b,z),point(i+1,a,z));
    tri(m.opal,f(0,y0,.289),point(i,1.191,.289),point(i+1,1.191,.289),[0,0],[1,0],[1,1]);
    ring(1.19,1.303,.29,m.bronze);
    ring(1.302,1.497,.299,m.nero);
    ring(1.495,1.856,.302,m.stone);
    ring(1.852,1.944,.315,m.brass);
    ring(1.941,2.139,.32,m.grey);
    if(i%2===0) g.beam(point(i,.153,.318),point(i,1.194,.318),.032,m.bronze);
  }
  light(f(0,5.437,.458),.439);
}

// The original bifurcated stair flanks a lower passage. Leave the centre
// unobstructed through the full depth of the flight, including the landing.
function stair(k: AtriumKit) {
  const {m,box,quad,tri,stripe,plane,g} = k;
  const f = localFace(west,0,-Math.PI/2);
  const back = localFace(west,0,Math.PI/2);
  const gate = 1.226;
  const clear = 2.801;
  // Fill up to the curved barrel rather than a rectangular gable intruding
  // into the adjacent floor. The rear face closes the gallery as well.
  for (const s of both) box(f,m.stone,s*(radius+gate)/2,1.467,.172,radius-gate,2.928,.344);
  box(f,m.stone,0,(clear+spring)/2,.171,6.515,spring-clear,.342);
  for(let j=0; j<24; j++) {
    const a = j*Math.PI/24,b = (j+1)*Math.PI/24;
    tri(m.plaster,f(0,spring,.169),f(Math.cos(a)*radius,spring+Math.sin(a)*radius,.169),
      f(Math.cos(b)*radius,spring+Math.sin(b)*radius,.169),[.5,0],[1,1],[0,1]);
  }
  for(const s of both) {
    const u=s*gate;
    const corners=[f(u,clear-.245,.003),f(u,clear,.003),f(u-s*.248,clear,.003)];
    const upper=corners.map(([x,y,z]):Vec3=>[x+.37,y,z]);
    for(const pts of [corners,upper]) {
      const a=pts===corners ? -s : s;
      tri(m.stone,pts[0],pts[a>0?1:2],pts[a>0?2:1],[0,0],[0,1],[1,1]);
    }
    quad(m.iron,corners[0],corners[2],upper[2],upper[0]);
    for(const dir of [f,back]) {
      const z=dir===f ? .376 : .018;
      box(dir,m.bronze,u,1.299,z,.085,2.551,.094);
      g.beam(dir(u,clear-.253,z),dir(u-.264*s,clear,z),.085,m.bronze);
      box(dir,m.stone,u+.167*s,1.516,z,.208,2.974,.142);
    }
    box(back,m.grey,s*2.103,2.222,.015,1.173,3.454,.099);
    stripe(back,m.moulding,s*2.102,2.223,.075,.913,3.146,6,6,true);
  }
  box(f,m.bronze,0,clear,.372,1.956,.076,.101);
  box(back,m.bronze,0,clear,.026,1.956,.076,.101);
  box(back,m.stone,0,3.313,.054,3.018,.613,.118);
  stripe(back,m.moulding,0,3.299,.127,2.568,.293,12,10);
  // The arched glazing and sill are proud of the solid wall behind the
  // landing. Two mitred surrounds continue under the stone balcony.
  landingWindow(k,(u,y,z=0)=>f(u,y,z+.172));
  for (const [offset,z,w,mat] of [
    [.082,.463,.122,m.nero],[.157,.487,.046,m.brass],[.241,.512,.097,m.grey],
  ] as const) {
    for (const s of both) {
      box(f,mat,s*(gate+offset),1.321,z,w,2.574,.085);
      g.beam(f(s*(gate+offset),clear-.256+offset*.414,z),
        f(s*(gate-.25+offset*.414),clear+offset,z),w,mat,.082);
    }
    box(f,mat,0,clear+offset,z,2*(gate-.24+offset*.414),w,.085);
  }
  box(f,m.floor,0,landing-.17,.674,6.419,.34,.728);
  box(f,m.stone,0,3.794,1.124,3.019,1.478,.375);
  box(f,m.grey,0,4.544,1.127,3.102,.122,.412);
  plane(f,m.rose,0,3.824,1.323,2.841,1.281);
  plane(f,m.stone,0,3.823,1.328,2.739,1.155);
  for(const s of both) {
    // Clipped corners of the moulded panel beneath the landing window.
    box(f,m.brass,s*1.314,3.844,1.339,.034,.696,.036);
    box(f,m.brass,0,3.844+s*.46,1.339,2.404,.034,.036);
    box(f,m.grey,s*1.465,3.823,1.329,.097,1.269,.054);
    for(const side of both) {
      g.beam(f(s*1.314,3.844+side*.348,1.339),f(s*1.202,3.844+side*.46,1.339),.034,m.brass);
      g.beam(f(s*1.429,3.844+side*.487,1.352),f(s*1.294,3.844+side*.615,1.352),.042,m.rose);
    }
    box(f,m.stone,0,3.823+s*.624,1.352,2.786,.048,.081);
    box(f,m.grey,0,3.823+s*.669,1.339,2.848,.043,.058);
    box(f,m.nero,s*1.229,.216,.719,.076,.344,.638);
  }
  // The bevelled stone stringers sit on either side of the central aisle.
  for(const s of both) {
    const side: Face=(u,y,z=0)=>room(foot-s*u,y,s*(1.502+z));
    const run=foot-top;
    const shape = new THREE.Shape([
      new THREE.Vector2(0,ground),new THREE.Vector2(s*run,ground),
      new THREE.Vector2(s*run,landing+.149),new THREE.Vector2(0,ground+.221),
    ]);
    // The local x coordinate runs down the slope on one side only.
    const inner: Face=(u,y,z=0)=>room(foot-s*u,y,s*(1.491-z));
    onFace(g,inner,new THREE.ExtrudeGeometry(shape,{depth:.204,bevelEnabled:false}),m.stone);
    const n=19, start=1.442, edge=3.217;
    for(let i=0;i<n;i++) {
      const x=foot-run*i/n,x0=foot-run*(i+1)/n;
      const h=ground+(landing-ground)*(i+1)/n;
      const h0=ground+(landing-ground)*i/n;
      const tread = (low: number,high: number,mat: Mat) => {
        const l=s<0?-high:low, r=s<0?-low:high;
        quad(mat,[x,h,r],[x,h,l],[x0,h,l],[x0,h,r],1,1,0,2*i-63);
        quad(mat,[x,h0,r],[x,h0,l],[x,h,l],[x,h,r],1,1,0,2*i-64);
      };
      tread(start,start+.043,m.brass);
      tread(start+.043,edge-.098,m.runner);
      tread(edge-.098,edge+.04,m.stone);
      box(room,m.bronze,x-.015,h+.002,s*2.316,.031,.014,1.697);
    }
    const rail = (d: number,h: number) => {
      const end=ground+.215+h, begin=landing+.14+h;
      return [side(0,end,d),side(s*run,begin,d)] as const;
    };
    const [a,b]=rail(-.067,.064),[c,d]=rail(-.067,.807);
    const [e,j]=rail(-.071,.864);
    g.beam(a,b,.079,m.iron);
    g.beam(c,d,.092,m.iron);
    g.beam(e,j,.081,m.walnut);
    const at=(t:number,r:number):Vec3=>[foot-run*t,ground+.215+(landing-ground-.075)*t+r,s*1.419];
    for(let q=0;q<10;q++) {
      const right=q/10, left=(q+1)/10;
      g.beam(at(right,.059),at(right,.828),.046,m.bronze);
      for (const d of both) {
        g.beam(at((right+left)/2,.439+.275*d),at(right+.007,.439),.022,m.iron);
        g.beam(at((right+left)/2,.439+.275*d),at(left-.007,.439),.022,m.iron);
      }
    }
    const [wallA,wallB]=rail(1.596,.774);
    g.beam(wallA,wallB,.079,m.walnut);
    for(let i=0;i<5;i++) {
      const t=(i+.2)/5;
      const x=foot-run*t,y=ground+.215+(landing-ground-.075)*t+.774;
      g.beam([x,y,s*3.098],[x,y-.114,s*3.145],.036,m.brass);
      box(room,m.bronze,x,y-.137,s*3.144,.084,.168,.071);
    }
    box(room,m.bronze,foot,.644,s*1.423,.101,1.197,.11);
    k.ball(m.bronze,[foot,1.261,s*1.423],.097,.105,.093);
  }
}

function consoleTable(k: AtriumKit,f: Face,x: number) {
  const {m,box,drum,ball,g,light} = k;
  box(f,m.nero,x,.919,.259,2.453,.093,.548);
  box(f,m.brass,x,.866,.268,2.417,.018,.515);
  for (const s of both) for(const d of both) {
    g.beam(f(x+s*1.111,.864,.259+d*.211),f(x+s*1.079,ground,.259+d*.182),.052,m.iron);
  }
  const u=x+.567;
  drum(m.brass,f(u,.993,.277),.141,.053,.153);
  ball(m.stone,f(u,1.186,.275),.156,.193,.156,14);
  drum(m.brass,f(u,1.397,.276),.047,.189,.032);
  drum(m.opal,f(u,1.589,.276),.254,.339,.19,16);
  drum(m.brass,f(u,1.764,.276),.195,.017,.189);
  drum(m.bronze,f(u,1.419,.276),.259,.018,.256);
  light(f(u,1.588,.279),.345);
  // Small bronze deer flanking the marble lamp.
  const a=x-.617;
  box(f,m.iron,a,.992,.296,.294,.052,.154);
  ball(m.bronze,f(a,1.257,.301),.122,.073,.061);
  for(const s of both) for(const d of both) {
    g.beam(f(a+.075*s,1.239,.314+d*.037),f(a+.098*s,1.012,.321+d*.046),.019,m.bronze);
  }
  g.beam(f(a+.084,1.288,.299),f(a+.148,1.451,.292),.057,m.bronze);
  ball(m.bronze,f(a+.164,1.452,.297),.058,.05,.036);
  for(const d of both) {
    g.beam(f(a+.129,1.461,.299),f(a+.104,1.588,.3+d*.074),.014,m.brass);
    g.beam(f(a+.115,1.547,.299+d*.047),f(a+.178,1.593,.31+d*.083),.011,m.brass);
  }
}

function sidePanels(k: AtriumKit) {
  const {m,box,plane,stripe,quad} = k;
  const centre=(east+west)/2, length=east-west;
  for(const s of both) {
    const f: Face = (u,y,z=0)=>room(centre-s*u,y,s*(radius-z));
    plane(f,m.stone,0,2.727,.002,length,5.446,.766);
    box(f,m.nero,0,.213,.038,length,.348,.094);
    box(f,m.iron,0,5.126,.104,length,.512,.227);
    stripe(f,m.moulding,0,5.122,.223,length,.312,33,10);
    box(f,m.bronze,0,4.887,.088,length,.048,.222);
    box(f,m.rose,0,5.363,.145,length,.083,.283);
    box(f,m.wick,0,5.408,.178,length,.024,.125);
    const lo=(v: number,h: number) => f(-s*(v-centre),h,.026);
    const xs=[west+.22,top,foot+.197,64.184,68.81,71.92,east-.18];
    for (let j=0;j<xs.length-1;j++) {
      const a=xs[j],b=xs[j+1],x=-s*((a+b)/2-centre);
      box(f,m.grey,x,2.641,.022,b-a-.174,4.16,.056);
      plane(f,m.stone,x,2.641,.054,b-a-.29,4.061,.853);
      box(f,m.rose,-s*(a-centre),2.598,.076,.117,4.624,.157);
    }
    // A marble dado climbs with the stairs. The panel edges stop at the
    // polished string rather than running behind the whole flight of steps.
    const width=(foot-top)/4;
    for(let j=0;j<4;j++) {
      const a=top+j*width+.071,b=a+width-.142;
      const height=(v:number)=>.294+(landing-ground)*(foot-v)/(foot-top);
      const at=(v:number,h:number,d=.069)=>f(-s*(v-centre),h,d);
      for(const v of [a,b]) {
        const y=height(v);
        box(f,m.rose,-s*(v-centre),(4.657+y)/2,.082,.044,4.657-y,.049);
        box(f,m.bronze,-s*(v-centre),4.624,.102,.074,.111,.041);
      }
      k.g.beam(at(a,height(a)),at(b,height(b)),.041,m.grey);
      k.g.beam(at(a,4.612),at(b,4.612),.032,m.rose);
      k.g.beam(at(a,height(a)+.154),at(b,height(b)+.154),.02,m.brass);
    }
    const x=-s*(66.484-centre);
    for(const side of both) {
      box(f,m.bronze,x+side*1.527,2.437,.087,.032,3.181,.091);
      box(f,m.bronze,x,2.437+side*1.59,.087,3.094,.032,.091);
      sconce(k,f,x+side*1.909,2.621,.101);
    }
    for(let j=0;j<16;j++) {
      const at=(i:number,r:number)=>f(x+r*Math.cos(i*Math.PI/16),2.488+r*Math.sin(i*Math.PI/16),.107);
      quad(m.grey,at(j,1.023),at(j,1.121),at(j+1,1.121),at(j+1,1.023));
    }
    stripe(f,m.moulding,x,2.506,.119,.653,.653,1,8);
    consoleTable(k,f,x);
    for(const d of [62.891,70.785]) {
      const u=-s*(d-centre);
      box(f,m.iron,u,.599,.195,1.022,1.079,.391);
      stripe(f,m.moulding,u,.653,.4,.883,.758,7,4);
      box(f,m.nero,u,1.149,.195,1.059,.06,.441);
    }
    // The corridor wall widens by five centimetres at the stair jamb.
    quad(m.stone,lo(west,0),lo(west,spring),f(s*length/2,spring,.194),f(s*length/2,0,.194));
  }
}

function centrepiece(k: AtriumKit) {
  const {m,quad,drum,light}=k;
  const x=66.538;
  const point=(u:number,v:number):Vec3=>[u,.056,v];
  quad(m.runner,point(62.013,-1.818),point(62.013,1.818),point(71.326,1.818),point(71.326,-1.818),1,2);
  drum(m.nero,[x,.145,0],.608,.188,.627,8,turn/2);
  drum(m.brass,[x,.25,0],.577,.038,.54,8,turn/2);
  drum(m.walnut,[x,.636,0],.484,.766,.69,12);
  drum(m.bronze,[x,1.011,0],.739,.124,.931,24);
  drum(m.nero,[x,1.103,0],.94,.121,.94,24);
  flowers(k,x,1.165,0,.943,45);
  drum(m.onyx,[x,2.715,0],.391,3.05,.07,8,turn/2);
  drum(m.brass,[x,4.371,0],.076,.278,.014,8,turn/2);
  for(const s of both) light([x,2.231,s*.45],.362);
}

export function eastEntrance(k: AtriumKit) {
  // The inlay turns inward along the stringers and meets the violet rug.
  const apron=1.552;
  pavement(k,room,west,foot,apron);
  for(const s of both) {
    const a=s<0 ? -radius : apron,b=s<0 ? -apron : radius;
    k.quad(k.m.floor,[west,ground,b],[foot,ground,b],[foot,ground,a],[west,ground,a]);
  }
  pavement(k,room,foot,east,radius);
  barrel(k);
  stair(k);
  sidePanels(k);
  centrepiece(k);
}
