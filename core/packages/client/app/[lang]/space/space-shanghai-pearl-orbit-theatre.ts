import type { Face } from './space-shanghai-block';
import { axis, faceAt } from './space-shanghai-pearl-base-kit';
import { level as y, type FlightKit } from './space-shanghai-pearl-orbit-kit';
import { arms, chair } from './space-shanghai-pearl-orbit-seats';

// A visitor's account of the dome and cantilevered motion seats:
// https://in.trip.com/moments/detail/shanghai-2-154166923?locale=en-IN
// Fit the static installation into the free sector between the west tubes.
const angle = axis+Math.PI, f = faceAt(angle,0);
const rear=9.286,back=21.017,width=5.791,high=104.073;
const sill=10.129,head=12.732;

function room({m,box,spot}:FlightKit) {
  const h=high-y,mid=(y+high)/2;
  for(const w of [rear,back]) box(m.liner,f,[2*width+.126,h,.126],[0,mid,w]);
  box(m.louvre,f,[2*width+.248,.117,back-rear+.126],[0,high,(back+rear)/2]);
  box(m.rim,f,[11.552,.011,back-rear-.121],[0,y+.005,(rear+back)/2]);
  for(const side of [-1,1]) {
    const u=side*width;
    box(m.rim,f,[.141,h,sill-rear],[u,mid,(sill+rear)/2]);
    box(m.rim,f,[.141,h,back-head],[u,mid,(head+back)/2]);
    box(m.liner,f,[.137,h-2.612,head-sill],[u,mid+1.306,(head+sill)/2]);
    for(const a of [sill,head]){
      box(m.steel,f,[.39,2.677,.141],[u,y+1.324,a]);
      box(m.aqua,f,[.027,2.053,.053],[u+side*.196,y+1.382,a]);
    }
    box(m.enamel,f,[.411,.31,2.776],[u,y+2.703,(sill+head)/2]);
    box(m.white,f,[.277,.033,2.117],[u,y+2.537,(sill+head)/2]);
    box(m.silver,f,[.421,.019,2.561],[u,y+.009,(sill+head)/2]);
    for(const h of [.141,2.97,4.811])box(m.steel,f,[.205,.146,back-head-.168],
      [u,y+h,(head+back)/2]);
    for(const w of [13.196,15.023,17.373,19.493]){
      box(m.louvre,f,[.133,2.44,1.397],[u-side*.061,y+1.561,w]);
      box(m.rubber,f,[.147,2.423,.32],[u-side*.067,y+1.56,w-.718]);
      box(m.seat,f,[.165,1.962,1.631],[u-side*.074,y+4.047,w]);
    }
    for(const w of [11.318,14.54]) {
      const U=side*3.682;
      box(m.rim,f,[.517,.203,.476],[U,high-.143,w]);
      spot(f(U,high-.243,w),.143);
    }
    const bar=side*5.589;
    box(m.blue,f,[.041,.192,3.17],[bar,y+.206,14.521]);
    box(m.rim,f,[.187,.217,3.441],[bar+side*.085,y+.206,14.446]);
    // Side service door outlines stop at the existing theatre wall.
    for(const w of [13.28,17.326,20.162]) {
      box(m.steel,f,[.165,3.593,.119],[u+side*.088,y+1.782,w]);
    }
    box(m.rim,f,[.109,.287,6.973],[u+side*.103,y+3.437,16.727]);
    box(m.blue,f,[.024,.053,6.946],[u+side*.166,y+3.446,16.727]);
  }
  for(let i=-4;i<=4;++i) {
    const u=i*1.173;
    box(m.louvre,f,[1.142,2.571,.102],[u,y+1.644,rear+.086]);
    box(m.rim,f,[.051,.321,.152],[u,y+.277,rear+.159]);
    box(m.amber,f,[.026,.135,.051],[u,y+.269,rear+.234]);
  }
  for(const w of [10.321,12.481])box(m.steel,f,[10.827,.014,.027],[0,y+.011,w]);
  // Projector in a recessed high booth, deliberately clear of the heads
  // of both the rear aisle and the parked chair row.
  box(m.rim,f,[2.413,1.361,1.678],[0,high-.706,10.181]);
  box(m.louvre,f,[1.842,.857,.131],[0,high-.693,11.033]);
  box(m.lens,f,[.624,.614,.139],[.387,high-.693,11.068]);
}

function screen(k:FlightKit) {
  const {m,pin}=k;
  const h=y+2.958,w=16.684;
  const lens=f(.387,high-.693,11.127);
  pin(m.steel,lens,f(.387,high-.738,11.306),.239,18,.2);
  pin(m.lens,f(.387,high-.728,11.287),f(.387,high-.745,11.342),.173,16);
  const edge=(a:number,v:number,r=0)=>f((5.178+r)*Math.sin(a)*Math.cos(v),
    h+(2.595+r)*Math.sin(v),w+(4.039+r)*Math.cos(a)*Math.cos(v));
  const half=Math.PI/2,n=42,rows=22;
  for(let j=0;j<n;++j) {
    const a=-half+j*Math.PI/n,b=-half+(j+1)*Math.PI/n;
    for(let i=0;i<rows;++i){
      const v=-half+Math.PI*i/rows,t=-half+Math.PI*(i+1)/rows;
      if(i===0) m.screen.triangle(edge(a,v),edge(a,t),edge(b,t));
      else if(i===rows-1) m.screen.triangle(edge(a,v),edge(a,t),edge(b,v));
      else m.screen.quad(edge(a,v),edge(a,t),edge(b,t),edge(b,v));
    }
  }
  // Three fixed rims. The dark screen contains no exhibition image.
  for(const side of [-1,1]) {
    const a=side*half;
    for(let i=0;i<44;++i){
      const v=-half+Math.PI*i/44,t=-half+Math.PI*(i+1)/44;
      const [lo,hi]=side>0?[v,t]:[t,v];
      m.rim.quad(edge(a,lo),edge(a,hi),edge(a,hi,.143),edge(a,lo,.143));
      m.blue.quad(edge(a,lo,.143),edge(a,hi,.143),edge(a,hi,.169),edge(a,lo,.169));
      m.steel.strut(edge(a,v,.202),edge(a,t,.202),.067,6);
    }
  }
  for(const u of [-5.374,5.374]) {
    k.box(m.rim,f,[.154,h-y+.033,.331],[u,(h+y)/2,w+.107]);
  }
  k.box(m.rim,f,[1.21,.201,.412],[0,y+.098,w+.117]);
  // A barrier separates the seating from the low lip of the screen.
  for(const u of [-5.47,-3.646,-1.822,0,1.822,3.646,5.47]) {
    k.box(m.steel,f,[.049,.861,.062],[u,y+.437,15.994]);
    k.box(m.rubber,f,[.113,.063,.151],[u,y+.041,15.994]);
  }
  m.rim.strut(f(-5.672,y+.862,15.994),f(5.672,y+.862,15.994),.054,8);
  m.glass.quad(f(-5.61,y+.112,15.994),f(5.61,y+.112,15.994),
    f(5.61,y+.84,15.994),f(-5.61,y+.84,15.994));
}

function barrier({m,pin}:FlightKit,face:Face) {
  const at=(u:number,h:number)=>face(u,y+h,12.467);
  for(let j=-4;j<=4;++j) {
    const u=j*1.262;
    pin(m.rim,at(u,.017),at(u,.113),.129,8,.075);
    m.steel.strut(at(u,.081),at(u,1.052),.048,8);
    pin(m.rim,at(u,.942),at(u,1.078),.059,10);
    if(j>-4)m.blue.strut(at(u-1.251,.989),at(u-.011,.989),.016,4,.066);
  }
}

export function theatre(k:FlightKit) {
  room(k);
  screen(k);
  arms(k,f);
  for(const side of [-1,1]) {
    for(let i=0;i<4;++i)chair(k,f,side*(.724+i*.958),14.102);
  }
  barrier(k,f);
}
