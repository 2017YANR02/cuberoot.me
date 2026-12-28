import * as THREE from 'three';
import { front, length, localFace, type Face, type Plan } from './space-shanghai-block';
import { at, foot, gallery, origin, run, side, type Site } from './space-shanghai-bund-jardine-street-kit';
import { arch } from './space-shanghai-bund-jardine-street-shell';

const lower=foot+.018;
const voidPlan:Plan=[[13.12,3.44],[25.94,3.44],[25.94,5.52],[28.25,5.52],[28.25,3.44],
  [33.71,3.44],[33.71,14.12],[13.12,14.12]];

// Close the edge with black scrollwork, as in the Shanghai Huangpu images.
// A continuous coloured coping and a low clear screen close the spaces
// between the metal sections without extending through the stair landing.
function balustrade(site: Site) {
  const {m,box,sheet,strip} = site;
  for(const i of run(voidPlan.length)) {
    if(i===3)continue;
    const a=voidPlan[i],b=voidPlan[(i+1)%voidPlan.length],w=length(a,b),f=front(b,a);
    const n=Math.max(1,Math.round(w/1.67)), bay=w/n;
    box(f,0,gallery-.301,.031,w-.006,.602,.117,m.marble);
    box(f,0,gallery-.614,.046,w-.008,.059,.098,m.bronze);
    box(f,0,gallery-.642,.021,w-.098,.029,.046,m.ice);
    box(f,0,gallery+.048,-.033,w-.009,.096,.114,m.dark);
    box(f,0,gallery+.981,-.033,w-.01,.057,.082,m.dark);
    box(f,0,gallery+1.048,-.033,w-.005,.083,.112,m.oak);
    sheet(f,0,gallery+.549,-.079,w-.014,.911,m.glass);
    for(const j of run(n)){
      const p=at(f,(j+.5)*bay-w/2,-.032);
      box(p,-bay/2,gallery+.527,0,.043,.942,.047,m.dark);
      box(p,-bay/2,gallery+.871,0,.082,.112,.083,m.brass);
      box(p,0,gallery+.489,0,.033,.777,.037,m.dark);
      for(const s of side) {
        const scroll=(offset:number,d:number)=>run(13).map(k=>{
          const t=k/12,theta=t*Math.PI*2.102-.34,rad=.366-.278*t;
          return p(s*bay*(.239-.541*(rad+offset)*Math.cos(theta)),gallery+.558+(rad+offset)*Math.sin(theta),d);
        });
        strip(scroll(.013*s,.021),scroll(-.013*s,.021),m.dark);
        strip(scroll(-.014*s,.008),scroll(.014*s,.008),m.bronze);
        const terminal=scroll(0,.018)[12];
        site.globe(terminal,.031,.068,m.brass,6);
      }
    }
  }
}

// Curved marble stair between the two public floors. The published account
// confirms the stair; tread count, curvature and landing are fitted here to
// the surveyed depth, not presented as a measured construction drawing.
function stair(site: Site) {
  const {g,m,strip,box} = site;
  const n=27, pitch=(gallery-lower)/n;
  const p=(step:number,r:number,y:number):[number,number,number]=>[
    28.25+Math.sin(step*Math.PI/n)*r,y,8.78+Math.cos(step*Math.PI/n)*r];
  for(const i of run(n)) {
    const h=lower+(i+1)*pitch,lo=lower+i*pitch;
    const line=(u:number,y:number)=>[p(u,3.364,y),p(u,5.206,y)];
    const a=line(i,h),b=line(i+1,h);
    strip(b,a,m.marble);
    strip(a,line(i,lo),m.trim);
    strip(line(i+.131,h+.003),line(i+.069,h+.003),m.brass);
    strip(line(i,lo-.326),line(i+1,h-.326),m.reveal);
    for(const r of [3.364,5.206]){
      const inner=r<4;
      const top=[p(i,r,h),p(i+1,r,h)];
      const base=[p(i,r,lo-.326),p(i+1,r,h-.326)];
      strip(inner?base:top,inner?top:base,m.trim);
      const start=p(i,r,lo+1.048),end=p(i+1,r,h+1.048);
      g.beam(start,end,.082,m.oak,.093);
      g.beam(p(i,r,lo+.294),p(i+1,r,h+.294),.046,m.bronze);
      g.beam(p(i+.482,r,h-.046),p(i+.482,r,h+.991),.039,m.dark);
      g.beam(p(i+.482,r,h+.711),p(i+.482,r,h+.824),.063,m.brass);
      if(i%2===0) {
        g.beam(p(i,r,lo+.345),p(i+1,r,h+.881),.024,m.dark);
        g.beam(p(i,r,lo+.881),p(i+1,r,h+.345),.024,m.dark);
      }
    }
  }
  for(const r of [3.364,5.206])for(const i of [0,n]){
    const y=i===0?lower:gallery;
    site.cyl(p(i,r,y+.543),.061,1.093,m.bronze,10,.083);
    site.globe(p(i,r,y+1.133),.087,.154,m.brass);
  }
  const cap=localFace(28.25,4.495,Math.PI/2);
  box(cap,0,gallery-.175,-.025,1.857,.342,.08,m.trim);
}

function chandelier(site: Site,x:number,z:number) {
  const {g,m,cyl,globe}=site;
  cyl([x,9.18,z],.421,.143,m.brass,18);
  cyl([x,8.082,z],.031,2.175,m.bronze,8);
  for(const [radius,y,n] of [[1.262,7.463,20],[.83,7.066,15],[.473,6.72,9]]) {
    g.add(new THREE.TorusGeometry(radius,.038,5,n).rotateX(-Math.PI/2),m.brass,[x,y,z]);
    for(const j of run(n)) {
      const t=Math.PI*2*j/n, a=x+Math.cos(t)*radius,b=z+Math.sin(t)*radius;
      const drop=.338+.073*Math.cos(t*5);
      if(j%3===0)g.beam([x,7.922,z],[a,y,b],.023,m.brass);
      cyl([a,y-.063,b],.047,.139,m.lamp,6);
      cyl([a,y-.125-drop*.36,b],.056,.72*drop,m.ice,5,.035);
      g.add(new THREE.OctahedronGeometry(.076).scale(.76,1.49,.76),m.ice,[a,y-.137-drop,b]);
    }
  }
  globe([x,6.994,z],.269,.529,m.lamp,10);
}

function lights(site: Site) {
  const {m,box,cyl} = site;
  for(const x of [14.34,19.142,23.942,28.742,33.542]){
    for(const z of [1.668,15.889]) {
      cyl([x,gallery-.374,z],.138,.149,m.brass,10);
      cyl([x,gallery-.454,z],.097,.021,m.lamp,10);
      cyl([x,9.293,z],.112,.067,m.ice,10);
    }
  }
  for(const x of [18.432,28.416]){
    for(const s of side) {
      box(origin,x+s*4.632,9.189,8.798,.185,.26,9.263,m.trim);
      box(origin,x+s*4.538,9.23,8.798,.054,.072,9.051,m.ice);
      box(origin,x,9.185,8.798+s*4.555,9.081,.241,.167,m.trim);
      box(origin,x,9.258,8.798+s*4.454,9.026,.068,.031,m.ice);
    }
    for(const s of side) for(const t of side) {
      const p:[number,number,number]=[x+s*3.842,9.282,8.798+t*3.754];
      cyl(p,.122,.081,m.brass,10);
      cyl([p[0],9.232,p[2]],.074,.029,m.lamp,10);
    }
  }
  chandelier(site,18.432,8.798);
  chandelier(site,28.416,8.798);
}

function display(site: Site, f: Face, w: number, j: number, h: number) {
  const {m,box,sheet,cyl} = site;
  box(f,0,h+1.892,-.655,w-.011,3.791,.11,j%3?m.plaster:m.liner);
  const r=Math.min(.947,w*.318);
  if(j%3===0) {
    arch(site, f, w, h, h+3.82, h+2.274, r, .879, .54, m.marble,m.trim);
    sheet(f,0,h+1.802,-.171,2*r+.005,3.227,m.glass);
    box(f,0,h+.267,-.198,2*r-.018,.517,.604,m.trim);
    box(f,0,h+2.992,-.304,r*1.378,.036,.083,m.lamp);
    const p=f(0,h+.781,-.365);
    cyl(p,.281,.513,m.brass,12,.332);
    cyl([p[0],h+1.056,p[2]],.319,.049,m.marble);
    site.globe([p[0],h+1.443,p[2]],.249,.731,m.silk,10);
    for(const s of side)site.globe(f(s*.217,h+1.662,-.349),.084,.186,m.ice);
  } else {
    const panel=w*.781;
    for(const s of side) {
      box(f,s*(panel+w)*.25,h+1.891,-.213,(w-panel)*.5-.009,3.769,.479,m.marble);
      box(f,s*(panel*.5-.042),h+1.589,-.094,.047,3.256,.086,m.brass);
    }
    box(f,0,h+3.464,-.176,panel+.009,.721,.518,m.trim);
    box(f,0,h+3.065,-.267,panel-.087,.033,.146,m.ice);
    sheet(f,0,h+1.523,-.073,panel-.061,3.012,m.glass);
    box(f,0,h+.236,-.304,panel,.372,.526,m.reveal);
    for(const k of [-1,0,1]) {
      const u=k*panel*.284,high=.822+.22*(k+1);
      box(f,u,h+high*.5,-.326,panel*.218,high,.371,k?m.oak:m.bronze);
      box(f,u,h+high,-.317,panel*.227,.047,.397,m.ash);
      box(f,u,h+high+.179,-.322,panel*.151,.316,.176,j%2?m.liner:m.silk);
      box(f,u,h+high+.256,-.223,panel*.163,.028,.026,m.brass);
      box(f,u,h+high+.165,-.204,.063,.068,.019,m.ice);
    }
  }
  // Warm diamond-patterned sconces between the shop windows.
  const lamp=at(f,-w/2+.113);
  box(lamp,0,h+2.54,.059,.247,.485,.135,m.bronze);
  box(lamp,0,h+2.554,.153,.198,.358,.08,m.lamp);
  for(const s of side)site.g.beam(lamp(-.11*s,h+2.398,.201),lamp(.11*s,h+2.71,.201),.023,m.brass);
}

// Shallow bays follow the upper walk. Behind the glass is a lined reveal,
// not a second set of invented tenant rooms.
function upperBay(site: Site, p: Face, w:number, j:number) {
  const {m,box,sheet}=site;
  const span=w-.006;
  box(p,0,6.931,-.259,span,3.871,.344,m.marble);
  box(p,0,9.033,-.044,w-.003,.613,.148,m.trim);
  box(p,0,8.805,.047,w-.082,.039,.154,m.ice);
  box(p,0,5.193,.013,span,.307,.221,m.trim);
  box(p,0,5.353,.027,span,.035,.228,m.brass);
  const width=Math.min(w-.823,j%3?2.122:2.447);
  const blind=j%4===1;
  for(const a of side){
    box(p,a*(width/2+.041),6.856,.024,.113,3.089,.24,m.bronze);
    box(p,a*(width/2+.067),6.887,.149,.024,3.026,.013,m.brass);
    const mid=width*.25*a;
    box(p,mid,6.83,-.048,width*.5-.018,2.966,.083,blind?m.silk:m.liner);
    box(p,mid,8.209,.033,width*.5-.021,.067,.183,m.brass);
    if(!blind) {
      box(p,mid,8.107,.024,width*.5-.11,.029,.082,m.ice);
      for(const t of side) sheet(p,mid+t*.191,6.781,.023,.314,2.31,t<0?m.oak:m.bronze);
      sheet(p,mid,6.808,.098,width*.5-.038,2.81,m.glass);
    } else {
      box(p,mid,6.816,.025,.718,2.202,.026,m.bronze);
      box(p,mid,6.818,.046,.685,2.169,.043,m.ash);
      for(const t of side)box(p,mid+t*.12,6.818,.085,.081,1.138,.056,t<0?m.liner:m.boards);
    }
    box(p,a*.049,6.834,.095,.041,2.991,.053,m.bronze);
  }
  box(p,0,8.382,.062,width+.312,.129,.231,m.trim);
  box(p,0,8.446,.093,width+.385,.046,.211,m.brass);
  box(p,0,7.983,.109,width,.045,.049,m.bronze);
  box(p,0,5.467,.088,width,.182,.114,m.bronze);
  box(p,0,6.841,.096,.061,3.031,.127,m.brass);
}

export function concourse(site: Site) {
  const {g,m,box,cyl}=site;
  const perimeter:Plan=[[9.22,.251],[37.356,.251],[37.356,17.718],[9.22,17.718]];
  g.extrude({points:perimeter},.207,lower-.207,m.marble);
  g.extrude({points:perimeter,holes:[voidPlan]},gallery-.308,.308,m.marble);
  g.extrude({points:perimeter},9.321,.238,m.plaster);
  // The western public double-height hall only. Keep the rest of the
  // south block closed behind displays, with no speculative upper suites.
  for(const [f,w,n] of [
    [localFace(23.36,1.012,0),26.657,8],
    [localFace(23.36,16.923,Math.PI),26.657,8],
    [localFace(36.643,8.984,Math.PI/2),15.781,5],
  ] as const) {
    for(const j of run(n)) {
      const p=at(f,w*((j+.5)/n-.5));
      display(site,p,w/n,j,lower);
      box(p,0,4.386,-.053,w/n-.003,.702,.201,m.trim);
      box(p,0,4.061,.037,w/n-.012,.056,.114,m.brass);
      upperBay(site,p,w/n,j);
    }
  }
  for(const z of [1.016,16.934]) for(const x of [9.758,36.718]) {
    const w=x<10?.614:.286;
    box(origin,x,4.793,z,w,9.086,.396,m.trim);
    for(const h of [.507,4.488,5.253,8.911])
      box(origin,x,h,z,w+.081,.142,.465,m.marble);
    for(const h of [.609,4.414,5.338,8.837])
      box(origin,x,h,z,w+.102,.046,.479,m.brass);
  }
  const west=localFace(9.463,11.521,-Math.PI/2);
  box(west,0,2.436,-.065,10.838,4.408,.221,m.plaster);
  box(west,2.648,6.969,-.153,16.804,4.712,.455,m.trim);
  box(west,8.188,4.093,-.041,5.622,1.046,.243,m.marble);
  box(west,7.811,6.798,.123,4.022,3.322,.147,m.brass);
  box(west,7.811,6.798,.183,3.932,3.239,.113,m.liner);
  for(const j of run(7)) {
    const u=7.811+(j-3)*.503;
    const h=1.318+.124*(3-Math.abs(j));
    box(west,u,6.768,.238,.336,h,.076,m.silk);
    box(west,u,6.784,.281,.047,h-.191,.028,m.ash);
  }
  box(west,7.811,8.447,.228,4.241,.117,.49,m.bronze);
  box(west,7.811,8.374,.383,4.104,.035,.097,m.ice);
  for(const h of [1.304,5.977]) for(const j of run(4)) {
    const p=at(west,(j-1.5)*2.382);
    box(p,0,h+.725,.093,1.82,2.344,.176,m.brass);
    box(p,0,h+.722,.193,1.716,2.235,.092,m.liner);
    for(const s of side)box(p,s*.34,h+.729,.255,.396,1.64,.067,s===1?m.silk:m.ash);
  }
  for(const x of [12.079,34.927])for(const z of [2.851,14.881]){
    box(origin,x,4.792,z,.471,9.086,.471,m.plaster);
    for(const y of [.394,4.558,5.306,9.124])box(origin,x,y,z,.616,.281,.616,m.trim);
    for(const y of [.587,4.351,5.478,8.913])box(origin,x,y,z,.601,.053,.601,m.brass);
  }
  for(const r of [1.737,1.843,2.031]){
    g.add(new THREE.RingGeometry(r-.034,r,36).rotateX(-Math.PI/2),m.brass,[18.432,lower+.007,8.798]);
  }
  for(const j of run(12)) {
    const t=j*Math.PI/6;
    const p=localFace(18.432+1.203*Math.cos(t),8.798+1.203*Math.sin(t),t);
    box(p,0,lower+.004,0,.571,.009,.085,j%2?m.bronze:m.silk);
  }
  for(const s of side) {
    box(origin,23.371,lower+.003,8.968+s*6.432,24.174,.009,.062,m.bronze);
    box(origin,23.371+s*12.071,lower+.003,8.968,.067,.009,12.769,m.bronze);
    for(const j of run(3)) {
      const z=7.339+1.371*j;
      const x=18.432+s*(4.316-.231*Math.abs(j-1));
      cyl([x,.454,z],.457,.387,m.boards,14);
      cyl([x,.674,z],.456,.09,m.liner,14);
      cyl([x,.29,z],.471,.072,m.brass,14);
    }
  }
  stair(site);
  balustrade(site);
  lights(site);
}
