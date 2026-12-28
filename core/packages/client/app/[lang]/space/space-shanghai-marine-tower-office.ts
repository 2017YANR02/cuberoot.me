import { front, length, localFace, type Plan, type Point } from './space-shanghai-block';
import { plant } from './space-shanghai-marine-tower-court';
import { deskClear, office as floor, pair, pi, type Marine } from './space-shanghai-marine-tower-kit';
import { officeFootprint } from './space-shanghai-marine-tower-shaft';

const head=floor+deskClear;
const glassWall=-18.771;
const reception=-6.41;

// Single-sided panels have no hidden faces between the mesh and the frame.
function chair(k:Marine,x:number,z:number,angle:number) {
  const {m,bar}=k;
  const f=localFace(x,z,angle);
  const seat=floor+.476;
  m.metal.strut(f(0,floor+.084),f(0,seat),.075,6);
  for(let j=0;j<5;j++) {
    const u=.292*Math.cos(j*2*pi/5),d=.292*Math.sin(j*2*pi/5);
    m.graphite.strut(f(0,floor+.157),f(u,floor+.073,d),.047);
    bar(m.graphite,f,u,floor+.042,d,.059,.083,.067);
  }
  bar(m.textile,f,0,seat,0,.508,.094,.483);
  bar(m.graphite,f,0,seat+.314,.225,.464,.447,.046);
  for(const s of pair) {
    m.metal.chain([f(s*.237,seat,.117),f(s*.252,seat+.159,.233),f(s*.254,seat+.57,.262)],.038);
    m.mullion.strut(f(s*.276,seat-.043,.026),f(s*.276,seat+.19,.026),.042);
    bar(m.graphite,f,s*.276,seat+.203,0,.065,.046,.296);
  }
  bar(m.metal,f,0,seat+.563,.265,.52,.045,.064);
  bar(m.metal,f,0,seat+.179,.257,.48,.047,.057);
}

function workstation(k:Marine,z:number,row:number) {
  const {m,box}=k;
  const centre=-14.257;
  box(m.timber,centre,floor+.747,z,4.727,.057,1.386);
  box(m.white,centre,floor+.933,z,4.574,.374,.041);
  for(const u of [-2.306,-.764,.764,2.306]) for(const s of pair)
    box(m.white,centre+u,floor+.36,z+s*.585,.074,.717,.079);
  for(const j of [-1,0,1]) {
    const x=centre+1.55*j;
    plant(k,x+.461,floor+.777,z+.148,.366);
    for(const sign of pair) {
      const f=localFace(x,z,sign>0?0:pi);
      const station=sign*Math.sign(j+.24)+row;
      const h=floor+.776;
      box(m.timber,x-.482*sign,floor+.319,z+.347*sign,.405,.622,.581);
      for (const v of [.284,.446]) box(m.bronze,x-.482*sign,floor+v,z+.643*sign,.371,.009,.013);
      const chairZ=z+sign*(1.021+.116*Math.sin(x*6.6+z));
      chair(k,x+.01,chairZ,(sign>0?0:pi)+.138*Math.sin(j*5+row));
      if(station===0) {
        k.bar(m.marble,f,0,h+.011,.393,.312,.018,.256);
        for(let j=0;j<5;j++) k.bar(m.blue,f,-.029,h+.024,.321+j*.022,.167,.008,.008);
        continue;
      }
      k.bar(m.graphite,f,0,h+.014,.218,.246,.024,.181);
      k.bar(m.mullion,f,0,h+.132,.216,.049,.249,.052);
      k.bar(m.graphite,f,0,h+.306,.222,.604,.369,.046);
      k.bar(station===1?m.screen:m.textile,f,0,h+.316,.249,.56,.315,.011);
      k.bar(m.metal,f,0,h+.012,.492,.409,.022,.143);
      for(let j=0;j<4;j++) k.bar(m.mullion,f,0,h+.025,.446+j*.031,.382,.006,.021);
      k.bar(m.graphite,f,.297,h+.016,.506,.054,.036,.093);
    }
  }
}

function partition(k:Marine,a:Point,b:Point,opening:number,width:number) {
  const {m,bar,sheet}=k;
  const w=length(a,b),f=front(a,b);
  const door=opening-w*.5;
  for(const [l,r] of [[-w*.5,door-width/2],[door+width/2,w*.5]]) {
    const x=(r+l)*.5;
    sheet(m.clear,f,x,floor+.066,head,0,r-l);
    bar(m.graphite,f,x,floor+.044,0,r-l,.083,.092);
    bar(m.bronze,f,x,head-.043,0,r-l,.078,.088);
    for(const y of [.871,.943]) bar(m.white,f,x,floor+y,0,r-l,.031,.018);
    const n=Math.ceil((r-l)/1.622);
    for(let j=1;j<n;j++) bar(m.metal,f,l+j*(r-l)/n,floor+1.335,0,.024,2.644,.039);
  }
  for(const u of [door-width/2,door+width/2])
    bar(m.walnut,f,u,floor+deskClear/2,0,.078,deskClear,.135);
  bar(m.walnut,f,door,head-.164,0,width,.331,.129);
  bar(m.lamp,f,door,head-.335,-.031,width-.092,.034,.057);
  // A sliding leaf is parked alongside the clear opening.
  const q=door+width;
  sheet(m.clear,f,q,floor+.074,head-.321,.109,width-.121);
  bar(m.mullion,f,q-width/2+.119,floor+1.09,.169,.032,.424,.047);
}

function meeting(k:Marine) {
  const {m,bar,box}=k;
  const a=.762;
  const f=localFace(-24.351,3.885,a);
  bar(m.timber,f,0,floor+.754,0,5.632,.103,1.526);
  bar(m.walnut,f,0,floor+.69,0,5.62,.033,1.52);
  for(const s of pair) {
    bar(m.walnut,f,s*1.789,floor+.343,0,.324,.686,1.02);
    bar(m.bronze,f,s*1.789,floor+.049,0,.444,.095,1.231);
    for(let i=0;i<4;i++) {
      const u=(i-1.5)*1.292;
      const [x,,z]=f(u,floor,s*1.122);
      chair(k,x,z,a+(s>0?0:pi));
      bar(m.textile,f,u,floor+.814,s*.463,.475,.014,.34);
      bar(m.white,f,u-.038,floor+.825,s*.463,.317,.009,.251);
      bar(m.metal,f,u+.162,floor+.841,s*.466,.019,.013,.199);
      const [cx,,cz]=f(u+.382,floor,s*.388);
      k.drum(m.clear,cx,floor+.892,cz,.041,.174,.031,8);
      k.drum(m.metal,cx,floor+.975,cz,.042,.018,.044,8);
    }
    bar(m.mullion,f,s*1.304,floor+.821,0,.461,.027,.157);
    bar(m.graphite,f,s*1.864,head-.243,0,.014,.496,.014);
  }
  bar(m.bronze,f,0,head-.51,0,4.89,.097,.139);
  bar(m.lamp,f,0,head-.566,0,4.823,.028,.108);
  for(const z of [-2.986,.16,2.962])
    box(m.lamp,-24.473,head-.032,z,7.363,.045,.059);
  box(m.timber,-24.55,floor+1.317,-4.324,8.433,2.639,.094);
  box(m.graphite,-24.55,floor+1.56,-4.232,3.413,1.818,.134);
  box(m.textile,-24.55,floor+1.56,-4.153,3.316,1.731,.027);
  // Elevation traces on the presentation screen echo the little ship below.
  for(let i=0;i<14;i++) {
    const x=-25.97+i*.203;
    const y=floor+1.119+.412*Math.exp(-1.7*(x+23.87)**2);
    const t=floor+1.119+.412*Math.exp(-1.7*(x+.203+23.87)**2);
    m.screen.strut([x,y,-4.122],[x+.203,t,-4.122],.022);
  }
  for(const x of [-25.912,-25.381,-24.85,-24.319,-23.788,-23.257])
    box(m.metal,x,floor+2.172,-4.121,.347,.039,.031);
  plant(k,-29.125,floor,-1.868,1.49);
}

function exhibit(k:Marine) {
  const {m,box,bar,text}=k;
  const x=reception,z=9.32;
  const f=localFace(x,z,pi), keel=floor+.932;
  box(m.walnut,x,floor+.437,z,3.261,.874,.988);
  box(m.bronze,x,floor+.061,z,3.313,.122,1.035);
  box(m.marble,x,floor+.901,z,3.336,.071,1.052);
  text(m.gold,f,'CSSC',[0,floor+.531,.501],1.291,.259,.022);
  // Small presentation model of a container ship, with a flared bow,
  // sheer line, double bridge and a separate red underwater hull.
  const hull:Plan=[[-1.329,.159],[-1.39,0],[-1.329,-.159],[-.962,-.229],[.717,-.229],
    [1.14,-.146],[1.408,0],[1.14,.146],[.717,.229],[-.962,.229]];
  for(let j=0;j<hull.length;j++) {
    const [a,b]=hull[j],[c,d]=hull[(j+1)%hull.length];
    const y=(u:number)=>keel+.313+.1*Math.max(0,u-.72);
    m.enamel.quad(f(.876*a,keel+.063,.735*b),f(.943*a,keel+.152,.928*b),
      f(.943*c,keel+.152,.928*d),f(.876*c,keel+.063,.735*d));
    m.textile.quad(f(.943*a,keel+.152,.928*b),f(a,y(a),b),f(c,y(c),d),f(.943*c,keel+.152,.928*d));
    m.white.triangle(f(0,keel+.318),f(c,y(c),d),f(a,y(a),b));
    m.metal.strut(f(a,y(a),b),f(c,y(c),d),.014);
  }
  for(const s of pair) bar(m.gold,f,s*.635,keel+.031,0,.06,.073,.391);
  for(let j=0;j<6;j++) for(let i=-1;i<=1;i++) {
    const n=(j+3+i)%4;
    const h=.123+(n===1?.077:0);
    const u=-.586+j*.273;
    const cargo=[m.enamel,m.blue,m.bronze,m.textile][n];
    bar(cargo,f,u,keel+.318+h/2,i*.124,.259,h,.115);
    for(let r=-3;r<=3;r++) {
      if(i) m.mullion.strut(f(u+r*.034,keel+.332,i*.182),f(u+r*.034,keel+.301+h,i*.182),.0031);
      else m.mullion.strut(f(u+r*.034,keel+.319+h,-.052),f(u+r*.034,keel+.319+h,.052),.0028);
    }
    if(i) bar(m.white,f,u-.049,keel+.297+h,i*.184,.09,.015,.005);
  }
  for(let j=0;j<3;j++) {
    const w=j===2?.416:.343;
    bar(m.white,f,-.931,keel+.371+j*.083,0,.249,.067,w);
    bar(m.blue,f,-.931,keel+.411+j*.083,0,.247,.016,w-.021);
    for(const s of pair) for(let i=-2;i<=2;i++) {
      bar(m.graphite,f,-.93+i*.047,keel+.377+j*.083,s*(w+.002)/2,.033,.021,.007);
    }
  }
  bar(m.enamel,f,-1.162,keel+.434,0,.13,.241,.112);
  bar(m.graphite,f,-1.162,keel+.574,0,.127,.041,.114);
  m.metal.strut(f(-.947,keel+.583),f(-.947,keel+.799),.023);
  m.metal.strut(f(-1.113,keel+.691),f(-.784,keel+.691),.017);
  bar(m.white,f,-.947,keel+.768,0,.11,.031,.036);
  bar(m.enamel,f,-.947,keel+.811,0,.027,.032,.027);
  // Forward deck handrails, paired mooring bitts and a signal mast.
  const mast=1.141;
  m.metal.strut(f(mast,keel+.351),f(mast,keel+.617),.015);
  m.metal.strut(f(mast-.081,keel+.565),f(mast+.068,keel+.565),.012);
  for(const s of pair) {
    m.mullion.strut(f(mast,keel+.589),f(.972,keel+.351,s*.119),.005);
    m.mullion.strut(f(-.947,keel+.736),f(-.816,keel+.588,s*.184),.005);
    for(const u of [1.058,1.102]) bar(m.graphite,f,u,keel+.374,s*.093,.02,.051,.02);
    for(const [u,d,v,t] of [[.717,.229,1.14,.146],[1.14,.146,1.408,0]]) {
      const y=(a:number)=>keel+.313+.1*(a-.717);
      for(const h of [.029,.056]) m.metal.strut(f(u,y(u)+h,s*d),f(v,y(v)+h,s*t),.005);
      for(let j=0;j<4;j++) {
        const a=u+(v-u)*j/4,b=s*(d+(t-d)*j/4);
        m.metal.strut(f(a,y(a),b),f(a,y(a)+.056,b),.005);
      }
    }
    bar(m.clear,f,0,keel+.438,s*.47,3.155,.875,.009);
    bar(m.clear,f,s*1.579,keel+.438,0,.011,.875,.942);
    for (const d of pair) bar(m.bronze,f,s*1.58,keel+.438,d*.47,.024,.875,.024);
  }
  bar(m.clear,f,0,keel+.876,0,3.166,.008,.951);
  bar(m.lamp,f,0,head-.069,0,3.254,.083,.143);
}

function fitOut(k:Marine) {
  const {m,box}=k;
  // Kiosk, slatted ash wall and planters as seen in the letting photographs.
  for(let i=0;i<28;i++) box(m.timber,reception+(i-13.5)*.134,floor+1.327,4.11,.081,2.654,.11);
  box(m.walnut,reception,floor+1.313,4.22,3.807,2.631,.164);
  box(m.walnut,reception,floor+.511,2.471,3.2,1.022,.632);
  box(m.white,reception+.14,floor+1.028,2.466,2.624,.239,.725);
  box(m.metal,reception,floor+.632,2.151,3.126,.021,.036);
  for (const x of [-1.02,0,1.02]) plant(k,reception+x,floor,1.85,.753,true);
  plant(k,reception+1.697,floor,2.441,1.456);
  box(m.graphite,reception-.816,floor+.781,3.513,.459,.689,.203);
  for(const z of [-2.876,.57,4.661,8.717,12.027]) {
    box(m.lamp,-10.623,head-.025,z,15.615,.046,.064);
    for(const x of [-16.943,-10.121,-4.637]) {
      box(m.metal,x,head-.018,z+.727,.578,.039,.246);
      for(let j=-2;j<=2;j++) box(m.mullion,x,head-.041,z+.727+j*.042,.541,.018,.019);
    }
  }
  // Lift landing on the inner side of the occupied floor.
  for(const x of [-14.116,-10.761,-7.406]) {
    box(m.jade,x,floor+1.231,-4.329,2.08,2.462,.143);
    for(const d of pair) box(m.metal,x+.415*d,floor+1.136,-4.24,.819,2.271,.084);
    box(m.graphite,x,floor+2.374,-4.245,.517,.144,.047);
    box(m.lamp,x,floor+2.371,-4.212,.151,.056,.032);
    box(m.metal,x+1.181,floor+1.232,-4.327,.129,.433,.118);
  }
  box(m.blue,-12.722,floor+2.108,-4.325,.396,.454,.15);
  k.text(m.white,localFace(-12.722,-4.232,0),'9',[0,floor+2.112,0],.236,.286,.025);
  plant(k,-4.34,floor,-3.356,1.562);
  plant(k,-17.704,floor,12.71,1.24);
  plant(k,-3.699,floor,12.656,1.092);
}

export function marineOffice(k:Marine) {
  const {m,slab,box,bar}=k;
  const plan=officeFootprint();
  slab(m.rug,plan,floor-.159,floor);
  slab(m.white,plan,head,head+.124);
  const closure=(a:Point,b:Point)=>{
    const f=front(a,b),w=length(a,b);
    bar(m.white,f,0,floor+deskClear/2,0,w+.036,deskClear,.155);
    bar(m.walnut,f,0,floor+.054,0,w+.036,.105,.191);
  };
  for(let i=2;i<plan.length;i++) closure(plan[i],plan[(i+1)%plan.length]);
  box(m.white,-19.556,floor+deskClear/2,13.675,.504,deskClear,.458);
  box(m.white,-33.518,floor+deskClear/2,.35,.408,deskClear,.284);
  for(const x of [-4.461,-17.872]) box(m.white,x,floor+deskClear/2,13.756,.471,deskClear,.294);
  partition(k,[glassWall,13.838],[glassWall,-4.392],5.84,1.819);
  partition(k,[-10.129,13.817],[-10.129,4.729],2.363,1.566);
  workstation(k,5.727,1);
  workstation(k,9.282,2);
  meeting(k);
  fitOut(k);
  exhibit(k);
}
