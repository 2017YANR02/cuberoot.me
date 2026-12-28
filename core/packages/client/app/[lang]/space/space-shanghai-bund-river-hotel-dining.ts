import * as THREE from 'three';
import { front, onFace, sides, type Face } from './space-shanghai-block';
import { dining, offset, pair, pi, type RiverHotel } from './space-shanghai-bund-river-hotel-kit';
import { flower, painting, turn } from './space-shanghai-bund-river-hotel-decor';
import { table } from './space-shanghai-bund-river-hotel-tables';

const y=dining+.023, ceiling=dining+3.346;

function vitrine(k: RiverHotel, f: Face,x: number) {
  const {box,disc,globe,m,light}=k;
  // Inset display cases alternate with crystal wall lights on the
  // black piers, leaving a clear view below the panorama transom.
  box(f,[.767,.838,.071],[x,y+1.277,-.523],m.nero);
  for(const s of pair) {
    box(f,[.033,.867,.222],[x+s*.361,y+1.277,-.619],m.gold);
    box(f,[.747,.031,.229],[x,y+1.277+s*.411,-.619],m.gold);
  }
  box(f,[.694,.766,.011],[x,y+1.277,-.723],m.clear);
  for(const s of pair) {
    disc(f(x+.163*s,y+1.017,-.622),.053,.255,m.silver,8,.071);
    disc(f(x+.163*s,y+1.184,-.622),.024,.164,m.silver,6);
    globe(f(x+.163*s,y+1.29,-.622),.044,m.gold);
  }
  disc(f(x,y+2.081,-.587),.014,.524,m.gold,6);
  disc(f(x,y+2.284,-.623),.046,.21,m.gold,8,.153);
  globe(f(x,y+2.371,-.65),.121,m.bulb,[1,1.289,1],1);
  light(f(x,y+2.348,-.829));
}

function bays(k: RiverHotel) {
  const {m,box,lantern}=k;
  sides(lantern,(a,b,side,span)=>{
    if(side<1 || side>3) return;
    const f=front(a,b),n=side===2?3:2,pitch=span/n;
    for(let i=0;i<=n;i++) {
      const t=i===0?1:i===n?-1:0;
      const width=.266*pitch*(t?.56:1), x=(i-n/2)*pitch+t*width/2;
      box(f,[width,3.373,.139],[x,y+1.681,-.432],m.nero);
      if(!t) vitrine(k,f,x);
    }
    box(f,[span,.224,.168],[0,y+.112,-.395],m.nero);
    box(f,[span,.038,.227],[0,y+.241,-.374],m.gold);
    box(f,[span,.126,.18],[0,ceiling-.077,-.391],m.nero);
    for(let i=0;i<n;i++){
      const x=(i+.5-n/2)*pitch;
      for (const d of pair) {
        box(f,[.049,3.237,.061],[x+d*pitch*.207,y+1.632,-.242],m.nero);
        box(f,[.084,3.218,.139],[x+d*pitch*.357,y+1.667,-.286],m.nero);
      }
      for (const v of [.797,2.691]) box(f,[pitch*.73,.041,.066],[x,y+v,-.246],m.nero);
    }
  });
}

function giltPanel(k: RiverHotel,f: Face,w: number,d: number,style: number) {
  const {g,m,box}=k;
  box(f,[w,.048,d],[0,ceiling-.033,0],m.nero);
  box(f,[w-.149,.029,d-.149],[0,ceiling-.076,0],style===0?m.silver:style===1?m.blue:m.wood);
  for(const s of pair) {
    box(f,[.057,.092,d-.109],[s*(w/2-.077),ceiling-.069,0],m.gold);
    box(f,[w-.118,.088,.054],[0,ceiling-.067,s*(d/2-.084)],m.gold);
  }
  if(style===0) {
    box(f,[.043,.033,d-.176],[0,ceiling-.104,0],m.nero);
    return;
  }
  // In place of a bitmap mural, low-relief flecks suggest the painted
  // panels surrounded by gilt and silver mirror in the dining room.
  const colors=style===1?[m.blue,m.gold,m.silver,m.nero,m.ivory]:[m.teak,m.ivory,m.red,m.nero,m.wood];
  const [u,,v]=f(0,ceiling,0);
  for(let i=0;i<18;i++) {
    const a=i*2.317+u*.64+v*1.128,r=.332*Math.sqrt((i+.14)/18);
    const x=r*w*Math.cos(a),z=r*d*Math.sin(a);
    const spot=new THREE.CircleGeometry(.102,6).scale(w*1.126,d*.59,1);
    onFace(g,f,spot.rotateZ(a).rotateX(pi/2).translate(x,ceiling-.092-i*.00064,z),colors[i%5]);
  }
}

function lightCanopy(k: RiverHotel,f: Face) {
  const {m,g,disc,globe,light}=k;
  const drop=ceiling-.819;
  disc(f(0,ceiling-.044,0),.082,.081,m.wood,8);
  disc(f(0,ceiling-.351,0),.012,.61,m.gold,8);
  disc(f(0,drop+.117,0),.763,.073,m.wood,24,.824);
  disc(f(0,drop+.057,0),.64,.063,m.gold,24,.762);
  disc(f(0,drop,0),.214,.072,m.wood,18,.609);
  globe(f(0,drop-.074,0),.209,m.bulb,[1,.923,1],1);
  for(let i=0;i<12;i++) {
    const a=i*pi/6,x=Math.cos(a),z=Math.sin(a);
    if(i%3===0)g.beam(f(0,ceiling-.164,0),f(.721*x,drop+.154,.721*z),.017,m.gold);
    globe(f(.652*x,drop+.029,.652*z),.043,m.gold);
  }
  light(f(0,drop-.172,0));
}

function interior(k: RiverHotel,f: Face) {
  const {m,box,disc}=k;
  // Back wall and short return allow the arrival camera to stand clear
  // of the service credenza and proceed to either window bay.
  box(f,[7.971,3.411,.176],[-1.521,y+1.687,-7.923],m.nero);
  box(f,[7.132,3.411,.172],[7.608,y+1.687,-7.922],m.nero);
  box(f,[1.636,.784,.196],[3.252,y+2.981,-7.923],m.nero);
  for (const x of [2.43,4.044]) box(f,[.071,2.655,.217],[x,y+1.314,-7.92],m.gold);
  box(f,[.196,3.416,3.501],[11.069,y+1.672,-6.272],m.nero);
  box(f,[7.681,3.385,.153],[3.293,y+1.676,-10.85],m.wood);
  for(const x of [-.506,7.083]) box(f,[.161,3.341,3.143],[x,y+1.676,-9.366],m.wood);
  for(const x of [1.146,5.528]) {
    disc(f(x,ceiling-.073,-9.413),.131,.087,m.bulb,10);
    k.light(f(x,ceiling-.194,-9.413));
    painting(k,f,[x,y+1.581,-10.76],1.267,1.424,x<2);
  }
  for(let i=0;i<26;i++) {
    const x=-5.221+.277*i;
    box(f,[.032,3.219,.047],[x,y+1.639,-7.813],m.gold);
  }
  box(f,[3.287,.812,.652],[-1.473,y+.439,-7.402],m.wood);
  box(f,[3.453,.087,.763],[-1.473,y+.869,-7.411],m.nero);
  for(const d of pair) {
    const x=-1.473+d*.912;
    box(f,[1.419,.725,.023],[x,y+.418,-7.067],m.teak);
    box(f,[.069,.083,.046],[x,y+.511,-7.04],m.gold);
    disc(f(x,y+.933,-7.35),.157,.051,m.silver,12);
    globeCloche(k,turn(f,x,-7.35,0));
  }
  flower(k,f,[-1.464,y+.918,-7.463],.264,true);
  for(const x of [-3.767,-1.429,.886]) painting(k,f,[x,y+1.986,-7.753],1.448,1.357,x>-.6);
  // Beaded screen by the service side of the chamfer.
  box(f,[4.76,.042,.046],[8.528,ceiling-.056,-7.341],m.bulb);
  for(let i=0;i<33;i++) {
    const x=6.243+.141*i;
    box(f,[.016,3.206,.021],[x,y+1.635,-7.341+.043*Math.sin(i*.647)],i%4?m.silver:m.gold);
  }
  box(f,[.803,1.143,1.359],[10.521,y+.58,-6.123],m.wood);
  box(f,[.843,.065,1.428],[10.53,y+1.151,-6.123],m.gold);
  flower(k,f,[10.503,y+1.184,-6.126],.357,true);
  for(const x of [2.945,8.19]) lightCanopy(k,turn(f,x,-5.934,0));
  // The gilded ceiling stops at the chamfer. The outer bays use a
  // mirrored return; they are narrow enough to stay inside the envelope.
  for(let i=0;i<5;i++) for(let j=0;j<2;j++) {
    giltPanel(k,turn(f,-4.251+i*2.106,-1.592-j*2.18,0),2.068,2.114,(i+2*j)%3);
  }
  for(let i=0;i<2;i++)giltPanel(k,turn(f,6.854+i*1.56,-2.792-i*1.25,-.675),1.98,1.876,i);
  for (const x of [-4.836,-2.259,.444,5.897]) {
    disc(f(x,ceiling-.03,-6.324),.077,.057,m.bulb,8);
    k.light(f(x,ceiling-.11,-6.324));
  }
}

function globeCloche(k: RiverHotel,f: Face) {
  const {m,g}=k;
  const dome=new THREE.SphereGeometry(.136,10,4,0,2*pi,0,pi/2);
  g.add(dome,m.silver,f(0,y+.944,0));
  k.globe(f(0,y+1.08,0),.035,m.gold);
}

export function daIvo(k: RiverHotel) {
  const {g,m,lantern}=k;
  const f=front(lantern[2],lantern[3]);
  g.extrude({points:offset(lantern,-.216)},dining-.012,.026,m.wood);
  // A clipped grid carries the soft shadows of the tables, including
  // the two on the chamfer, onto the same continuous wooden surface.
  const finish=new THREE.PlaneGeometry(16.26,7.64,32,16);
  const p=finish.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i)+2.794, z=p.getY(i)-4.131;
    const end=Math.min(-.311,4.039-.802*x);
    const t=(z+7.951)/7.64;
    p.setXYZ(i,x,y,end+(-7.951-end)*t);
  }
  onFace(g,f,finish,m.wood);
  g.extrude({points:offset(lantern,-.211)},ceiling,.103,m.nero);
  bays(k);
  interior(k,f);
  for(let i=-1;i<=1;i++) table(k,turn(f,i*3.69,-1.581,pi/2));
  table(k,turn(f,-4.003,-5.611,0));
  table(k,turn(f,.162,-4.436,-.031),true);
  table(k,turn(f,6.124,-2.433,pi/2-.675));
  table(k,turn(f,7.961,-5.174,pi/2-.675));
}
