import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { front, length, panel, type Face, type Plan } from './space-shanghai-block';
import well from './space-shanghai-tower-well.json';
import { escalator } from './space-shanghai-tower-fittings';
import { b1, base, halfWidth, landing, legend, plate, portal, rise, roof, startZ, surface, type Gallery } from './space-shanghai-sh-tower-base-kit';

// The original stair schedule contains two rests between flights. Its
// individual treads stop short at those intervals. Use the actual nosings
// at both ends to fill only the missing landings and the exposed riser.
function stairRests({q}:Gallery) {
  const steps=well.treads as Vec3[][][];
  for(let i=1;i<steps.length;i++) {
    const [a,b]=steps[i-1][1], [c,d]=steps[i][0];
    const gap=Math.hypot(c[0]-a[0],c[2]-a[2]);
    if(gap<.01)continue;
    const p:Vec3=[c[0],a[1],c[2]], r:Vec3=[d[0],b[1],d[2]];
    q.alabaster.quad(a,p,r,b);
    q.alabaster.quad(p,c,d,r);
    q.alabaster.quad(a,[a[0],b1,a[2]],[c[0],b1,c[2]],p);
    q.alabaster.quad(r,[d[0],b1,d[2]],[b[0],b1,b[2]],b);
    q.silver.strut([p[0],p[1]-.016,p[2]],[r[0],r[1]-.016,r[2]],.037);
  }
}

function vestibule(k:Gallery) {
  const {g,m,q}=k;
  const a=portal[0], b=portal[portal.length-1];
  const points:Plan=[...portal,[-72,b[1]],[-72,a[1]]];
  g.extrude({points},b1-.172,.172,m.floor);
  g.extrude({points},b1+3.391,.078,m.silver);
  for(let i=1;i<portal.length;i++) {
    const from=portal[i-1], to=portal[i], width=length(from,to);
    const edge=front(to,from);
    // Replace the five full-height opaque bays above the original light strip.
    panel(g,edge,[width+.02,3.895,.254],[0,-1.9475,-.126],m.alabaster);
    panel(g,edge,[width+.016,.556,.093],[0,b1+3.14,.08],m.ink);
    panel(g,edge,[width+.009,.074,.224],[0,b1+2.855,.038],m.silver);
    q.light.strut(edge(-width/2,b1+2.811,.046),edge(width/2,b1+2.811,.046),.031);
  }
  // Tangent lettering follows the existing curved perimeter.
  const cuts=[0];
  for(let i=1;i<portal.length;i++)cuts.push(cuts[i-1]+length(portal[i-1],portal[i]));
  const f:Face=(u,h,d=0)=>{
    const s=u+cuts[cuts.length-1]*.5;
    let i=1;
    while(i<cuts.length-1&&cuts[i]<s)i++;
    return front(portal[i],portal[i-1])(s-(cuts[i]+cuts[i-1])*.5,b1+h,d);
  };
  legend(k,f,'TOP OF SHANGHAI',-.15,3.132,.149,2.783,.194);
  legend(k,f,'B1',1.85,3.128,.151,.34,.213,'yellow');
  for(const [p,side] of [[a,-1],[b,1]] as const) {
    const middle=(p[0]-72)*.5;
    g.box([-72-p[0],3.4,.116],base(middle,1.7,p[1]+side*.058),m.ink);
    const width=halfWidth-Math.abs(startZ-p[1]);
    g.box([.12,roof,width+.04],base(-71.949,roof/2,p[1]+side*width/2),m.felt);
    g.box([.24,2.873,.118],base(p[0]+.139,1.437,p[1]-side*.071),m.silver);
  }
  g.box([.127,roof-3.43,4.998],base(-71.94,(roof+3.43)*.5,startZ),m.felt);
  const door=surface(-73.41,startZ,Math.PI/2);
  for(const side of [-1,1]) {
    panel(g,door,[.952,2.69,.034],[1.92*side,1.376,.02],m.case);
    for(const h of [.121,1.053,2.682])panel(g,door,[.978,.041,.065],[1.921*side,h,.024],m.silver);
    for(const u of [1.436,2.404])panel(g,door,[.048,2.73,.063],[u*side,1.38,.024],m.silver);
    panel(g,door,[.052,.728,.047],[1.531*side,1.177,.147],m.gold);
    for(const h of [.825,1.52]) panel(g,door,[.037,.034,.117],[1.531*side,h,.089],m.gold);
  }
  panel(g,door,[4.945,.596,.188],[0,3.114,.015],m.silver);
  panel(g,door,[4.965,.129,.275],[0,2.785,.026],m.ink);
  for(const x of [-73.21,-72.73])g.box([.026,.012,4.935],base(x,.005,startZ),m.silver);

  // Three lanes stay clear through the metal-detector arches. At one side
  // the bag conveyor has an actual tunnel with short rubber curtains.
  const entry=surface(-67.72,startZ,Math.PI/2);
  for(const u of [-2.08,-.664,.664,2.08]){
    panel(g,entry,[.288,.949,1.521],[u,.475,0],m.silver);
    panel(g,entry,[.29,.056,1.48],[u,.957,0],m.ink);
    panel(g,entry,[.201,.014,.303],[u,.99,.421],m.indigo);
    panel(g,entry,[.123,.017,.1],[u,.995,.423],m.milk);
    panel(g,entry,[.237,.119,.023],[u,.779,.767],m.ink);
    for(const side of [-1,1]) q.jade.strut(entry(u+.055*side,.746,.786),entry(u,.807,.786),.018);
    panel(g,entry,[.128,2.277,.384],[u,1.142,-1.544],m.alabaster);
    panel(g,entry,[.049,1.659,.022],[u,1.346,-1.343],m.ink);
    panel(g,entry,[.031,.298,.024],[u,2.056,-1.34],m.jade);
  }
  panel(g,entry,[4.29,.23,.395],[0,2.368,-1.544],m.white);
  for(const u of [-1.37,0,1.37])panel(g,entry,[.68,.054,.052],[u,2.246,-1.543],m.milk);
  const belt=surface(-67.39,startZ+3.068,Math.PI/2);
  panel(g,belt,[1.216,.753,1.812],[0,.413,0],m.stone);
  panel(g,belt,[1.037,.064,3.221],[0,.814,0],m.ink);
  for(const side of [-1,1]) {
    panel(g,belt,[.153,.883,1.815],[side*.541,1.288,0],m.white);
    panel(g,belt,[.055,.152,3.22],[side*.536,.81,0],m.silver);
    for(let i=0;i<9;i++)panel(g,belt,[.094,.646,.027],[(i-4)*.103,1.399,.665*side],m.ink);
    for(let i=0;i<7;i++)q.silver.strut(belt(-.491,.86,side*(.991+i*.092)),belt(.491,.86,side*(.991+i*.092)),.063,8);
  }
  panel(g,belt,[1.241,.184,1.812],[0,1.812,0],m.ink);
  panel(g,belt,[1.221,.119,1.814],[0,1.894,0],m.silver);
}

const [upperX,z0]=landing;
const high=-29.61, low=-18.17, lowWall=-15.34, end=-2.233;
export const flight = { high, low, z0, end, lanes:[-.801,.801] };
const stairLevel=(x:number)=>Math.min(0, Math.max(-rise, (high-x)*rise/(low-high)));

// The leaves sit in the sloping ceiling reveal above the B1 to B2 machines.
// Separate bronze lobes form cutouts through which the amber liner is visible.
function planeTrees({q}:Gallery) {
  const leaf:Plan=[[-.09,-.34],[-.34,-.12],[-.267,-.083],[-.492,.106],[-.237,.088],[-.239,.222],
    [-.116,.18],[0,.491],[.108,.179],[.259,.254],[.228,.095],[.48,.131],[.256,-.085],[.339,-.146],[.103,-.338]];
  const coords=leaf.map(p=>new THREE.Vector2(...p));
  const tris=THREE.ShapeUtils.triangulateShape(coords,[]);
  for(let i=0;i<16;i++){
    for(let j=-1;j<=1;j++){
      const x=high+.266+i*.708+.108*j*j, z=z0+j*1.106+.096*Math.sin(i*1.34+j);
      const a=i*2.387+j*1.693;
      const size=.681+(i%3)*.076+.057*j;
      const f=(u:number,v:number,d=0):Vec3=>{
        const h=x+(u*Math.cos(a)-v*Math.sin(a))*size;
        return base(h,stairLevel(h)+3.648-d,z+(u*Math.sin(a)+v*Math.cos(a))*size);
      };
      const ink=(i+j)%3===0?q.alabaster:q.gold;
      for(const [p,r,s] of tris)ink.triangle(f(...leaf[p]),f(...leaf[r]),f(...leaf[s]));
      for (const k of [1,3,7,11,13]) {
        const [u,v]=leaf[k];
        q.bark.quad(f(-.019,-.235,.006),f(u*.91-.007,v*.91,.006),f(u*.91+.007,v*.91,.006),f(.019,-.235,.006));
      }
      q.gold.strut(f(0,-.399),f(0,-.17),.025);
      q.silver.strut(f(0,-.187),f(0,-.187,-.26),.016);
    }
  }
}

function descent(k:Gallery) {
  const {q,g,m}=k;
  const unit={g,seal:m.ink,trim:m.silver,glass:m.case,light:m.light,bronze:m.gold};
  const a=high-upperX,b=lowWall-low;
  g.box([a,.21,halfWidth*2],base(upperX+a/2,-.105,z0),m.floor);
  g.box([a,.156,halfWidth*2],base(upperX+a/2,3.985,z0),m.felt);
  g.box([.139,roof-3.881,halfWidth*2],base(upperX+.08,(roof+3.881)*.5,z0),m.felt);
  g.box([b,.15,4.19],base(low+b/2,-rise-.075,z0),m.floor);
  g.box([b,.15,4.19],base(low+b/2,-rise+3.981,z0),m.felt);
  for(const side of [-1,1]) {
    g.box([a,.1+3.904,.213],base(upperX+a/2,1.96,z0+side*halfWidth),m.mortar);
    g.box([.271,3.949,2.123],base(high-.099,1.951,z0+side*3.113),m.white);
    g.box([.295,3.44,.052],base(high-.12,1.74,z0+side*2.092),m.gold);
    g.box([b,.108+3.9,.174],base(low+b*.5,-rise+1.926,z0+side*2.08),m.white);
    const y=side*2.079;
    const line=(x:number,h:number,z:number)=>base(x,stairLevel(x)+h,z0+z);
    const x=side<0?high:low,z=side<0?low:high;
    q.white.quad(line(x,-.856,y),line(z,-.856,y),line(z,3.95,y),line(x,3.95,y));
    for(const h of [.16,.86,1.34,3.07,3.72]){
      const mat=h===.86||h===3.72?q.light:q.gold;
      mat.strut(line(high,h,y*.983),line(low,h,y*.983),.052);
    }
    for(let i=1;i<12;i++){
      const x=high+(low-high)*i/12;
      q.silver.strut(line(x,-.104,y*.993),line(x,3.919,y*.993),.019);
    }
    // Solid skirts and a header close the complete section down to the pans.
    const edge=side*1.52;
    q.ink.quad(line(x,-.104,edge),line(z,-.104,edge),line(z,-.104,y),line(x,-.104,y));
    q.silver.strut(line(high,.07,side*1.624),line(low,.07,side*1.624),.273,4,.331);
  }
  q.light.quad(base(high,3.91,z0-2.103),base(low,3.91-rise,z0-2.103),
    base(low,3.91-rise,z0+2.103),base(high,3.91,z0+2.103));
  for(const t of flight.lanes) {
    const path=(z:number,height:number)=>[base(low+1.17,-rise+height,z),base(low,-rise+height,z),
      base(high,height,z),base(high-1.142,height,z)];
    escalator(unit,[path(z0+t,0),path(z0+t+.688,.98),path(z0+t-.688,.98)],32,true);
    for(const [x,h] of [[high,0],[low,-rise]]) {
      g.box([.021,.014,1.174],base(x,h+.005,z0+t),m.yellow);
      for(let i=0;i<7;i++)g.box([.024,.011,1.179],base(x+(x===high?-1:1)*(.07+i*.049),h+.005,z0+t),m.silver);
    }
  }
  q.ink.strut(base(high,-.24,z0),base(low,-rise-.24,z0),.244,4,.427);
  planeTrees(k);
}

function liftBank(k:Gallery) {
  const {g,q,m}=k, w=end-lowWall, z=z0;
  const lobby=(h:number)=>base(lowWall+w/2,h-rise,z);
  g.box([w,.19,10],lobby(-.095),m.floor);
  g.box([w,.184,10],lobby(3.994),m.ink);
  for(const side of [-1,1]) {
    g.box([.18,3.97,2.95],base(lowWall-.086,1.96-rise,z+side*3.546),m.felt);
    g.box([w,3.97,.136],base(lowWall+w/2,1.969-rise,z+side*4.991),m.felt);
    for(const h of [.14,3.61])g.box([w,.078,.119],base(lowWall+w/2,h-rise,z+side*4.887),m.gold);
    g.box([w,.04,.103],base(lowWall+w/2,3.575-rise,z+side*4.817),m.light);
    for(let i=0;i<=8;i++){
      const x=lowWall+(i+.5)*w/9;
      g.box([.026,3.412,.089],base(x,1.879-rise,z+side*4.916),m.silver);
    }
  }
  for(let i=-2;i<=2;i++) {
    g.box([w-.677,.078,.088],base(lowWall+w/2,3.857-rise,z+i*1.766),m.milk);
  }
  const wall=surface(end,z,Math.PI/2,-rise);
  for(const u of [-3.26,0,3.26]) {
    const f:Face=(x,y,d)=>wall(x+u,y,d);
    panel(g,f,[3.26,1.405,.328],[0,3.231,.126],m.mortar);
    for(const side of [-1,1]){
      panel(g,f,[.714,2.528,.292],[side*1.273,1.264,.129],m.mortar);
      panel(g,f,[.158,2.538,.423],[side*.856,1.269,.102],m.silver);
      panel(g,f,[.033,2.58,.044],[side*.951,1.29,.304],m.light);
      if(u!==0)panel(g,f,[.775,2.423,.057],[side*.392,1.215,.012],m.silver);
    }
    panel(g,f,[1.718,.122,.454],[0,2.492,.088],m.silver);
    panel(g,f,[1.181,.248,.062],[0,2.86,.306],m.ink);
    legend(k,f,'118',.088,2.856,.345,.283,.131);
    q.light.triangle(f(-.249,2.811,.349),f(-.119,2.811,.349),f(-.184,2.916,.349));
    panel(g,f,[.143,.351,.056],[1.226,1.145,.292],m.silver);
    panel(g,f,[.081,.091,.026],[1.226,1.17,.334],m.ink);
    q.milk.triangle(f(1.193,1.148,.352),f(1.259,1.148,.352),f(1.226,1.195,.352));
    panel(g,f,[1.611,.017,.351],[0,.009,.174],m.silver);
  }
  for(const side of [-1,1])panel(g,wall,[.176,3.949,.212],[4.96*side,1.96,.157],m.ink);
  // One car is at its B2 stop. Its static interior is reachable from the
  // landing, with the display on the rear bulkhead and a half-height rail.
  panel(g,wall,[2.516,.179,2.657],[0,-.084,-1.328],m.floor);
  panel(g,wall,[2.537,.117,2.664],[0,2.491,-1.328],m.milk);
  panel(g,wall,[2.548,2.537,.072],[0,1.243,-2.653],m.ink);
  for(const side of [-1,1]){
    panel(g,wall,[.092,2.51,2.633],[1.257*side,1.244,-1.32],m.silver);
    panel(g,wall,[.481,2.477,.091],[1.01*side,1.236,-.095],m.silver);
    q.gold.strut(wall(1.117*side,.875,-2.594),wall(1.117*side,.875,-.155),.048,8);
    for(const d of [-.295,-1.421,-2.461])q.gold.strut(wall(1.117*side,.875,d),wall(1.216*side,.875,d),.036);
  }
  panel(g,wall,[1.668,1.013,.072],[0,1.549,-2.563],m.felt);
  plate(q.indigo,wall,-.773,1.085,.773,2.016,-2.522);
  plate(q.blue,wall,-.773,1.127,.773,1.982,-2.514);
  legend(k,wall,'B2',-.346,1.551,-2.498,.399,.237);
  legend(k,wall,'118 F',-.349,1.264,-2.498,.41,.09);
  for(let i=0;i<19;i++){
    const x=.376+.029*Math.sin(i*.12), y=1.179+i*.038;
    plate(q.milk,wall,x-.077+i*.0018,y,x+.076-i*.0013,y+.031,-2.495);
  }
  q.gold.strut(wall(-1.126,.875,-2.515),wall(1.126,.875,-2.515),.048,8);
}

export function galleryArrival(k:Gallery) {
  stairRests(k);
  vestibule(k);
  descent(k);
  liftBank(k);
}
