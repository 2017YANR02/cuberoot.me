import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { garden, guestX, guestZ, room, roomDepth, roomHeight, roomWidth,
  type Fittings, type Hotel } from './space-shanghai-pudong-atour-kit';

export const guestFloor=garden+.032;
const bed=-2.692;

// The advertised Jimu king room has the vanity outside the frosted pod,
// a freestanding clothes rail and a full-height opening onto a terrace.
function shell(h:Hotel,k:Fittings) {
  const {m,span,box,pane,down,rod}=k, d=roomDepth, w=roomWidth;
  span(m.oak,0,w,-.032,0,-d,0);
  for(let i=1;i<16;i++) {
    const x=i*w/16;
    box(m.grey,.003,.002,d-.023,x,.0004,-d/2);
    for(let j=0;j<4;j++) box(m.grey,.241,.002,.003,x-.122,.0004,-.39-.501*(i%3)-j*1.598);
  }
  span(m.wall,0,.093,0,roomHeight,-d,-.042);
  span(m.wall,w-.089,w,0,roomHeight,-d,-.042);
  span(m.wall,-.001,w+.001,roomHeight,roomHeight+.118,-d,.007);
  for(const x of [.094,w-.094]) box(m.grey,.018,.058,d-.134,x,.029,-d/2);
  // Front spandrel, window cheeks and projecting glass canopy. The door
  // itself is open towards the garden on its real hinge, not a glass wall.
  span(m.stucco,0,.543,0,2.391,-.269,0);
  span(m.stucco,3.105,w,0,2.391,-.269,0);
  span(m.stucco,0,w,2.39,3.068,-.277,.004);
  span(m.wall,.073,.546,0,2.697,-.337,-.267);
  span(m.wall,3.101,w-.074,0,2.696,-.343,-.267);
  span(m.wall,.542,3.112,2.394,2.698,-.345,-.271);
  for(const [a,b] of [[.545,1.467],[2.479,3.101]]) {
    pane(m.glass,b-a-.032,2.309,(a+b)/2,1.19,-.117);
    box(m.frame,b-a,.083,.105,(a+b)/2,1.084,-.113);
    for(const x of [a,b]) box(m.frame,.056,2.396,.123,x,1.197,-.114);
  }
  box(m.frame,2.591,.067,.133,1.824,2.358,-.109);
  box(m.steel,2.576,.022,.143,1.823,.011,-.103);
  const open=room(h,guestX+1.474,guestFloor,guestZ+.396,Math.PI/2);
  open.pane(m.glass,.931,2.212,0,1.171,0);
  for(const x of [-.467,.467]) open.box(m.frame,.041,2.286,.052,x,1.173,0);
  for(const y of [.058,1.084,2.283]) open.box(m.frame,.909,.049,.061,0,y,0);
  for(const z of [-.057,.057]) {
    open.box(m.steel,.166,.023,.019,.353,1.103,z);
    open.box(m.steel,.024,.104,.087,.426,1.07,z/2);
  }
  for(const x of [.426,1.659,3.217]) {
    box(m.steel,.078,.08,.764,x,2.461,.375);
    rod(m.steel,[x,2.779,.013],[x,2.51,.664],.014,true);
  }
  box(m.glass,3.309,.024,.777,1.828,2.519,.386);
  box(m.steel,3.321,.042,.043,1.827,2.496,.762);
  box(m.steel,3.074,.022,.047,1.853,2.621,-.377);
  box(m.white,2.844,.013,.023,1.857,2.624,-.284);
  // Knitted folds drawn back against the window returns. A single-sided
  // skin faces the room and a second hangs towards the exterior.
  for (const side of [-1,1]) for (let layer=0;layer<2;layer++) {
    const width=layer?.354:.436;
    const curtain=new THREE.PlaneGeometry(width,2.548,21,4);
    const p=curtain.getAttribute('position');
    for(let i=0;i<p.count;i++) {
      const y=p.getY(i), x=p.getX(i),u=x/width+.5;
      const phase=u*10*Math.PI+Math.sin(2.2*y+1.6*layer)*.36;
      p.setXYZ(i,x*(1+.057*Math.cos(2*y))+.011*Math.sin(y*3),y+.009*Math.sin(phase),.036*Math.cos(phase));
    }
    curtain.computeVertexNormals();
    k.add(layer?m.linen:m.textile,curtain,1.839+side*(1.309-layer*.106),1.33,-.443+layer*.106,layer?0:Math.PI);
  }
  for(const [x,z] of [[1.157,-.871],[2.889,-1.693],[1.211,-3.077],[2.978,-3.93],[1.172,-5.055]]) down(x,roomHeight,z,.045);
  box(m.tile,1.438,.027,.403,1.166,roomHeight-.017,-5.943);
  for(let j=0;j<6;j++) box(m.midnight,1.314,.008,.011,1.161,roomHeight-.033,-6.043+j*.041);
  // A short enclosed third-floor corridor. Other accommodation is closed.
  span(m.midnight,0,1.037,0,2.71,-d-.144,-d);
  span(m.midnight,2.06,w,0,2.71,-d-.144,-d);
  span(m.midnight,1.036,2.062,2.177,2.711,-d-.144,-d);
  span(m.textile,-1.328,4.06,-.032,0,-8.432,-d);
  span(m.wall,-1.411,4.145,2.572,2.702,-8.482,-d-.133);
  span(m.wall,-1.412,-1.326,0,2.668,-8.454,-d+.012);
  span(m.tile,4.062,4.149,0,2.686,-8.465,-d+.012);
  span(m.wall,-1.398,4.075,0,2.637,-8.53,-8.431);
  span(m.wall,-1.328,0,0,2.689,-d-.146,-d);
  span(m.wall,w,4.113,0,2.69,-d-.152,-d);
  for(const x of [.009,3.139]) {
    box(m.rose,1.026,2.204,.065,x,1.102,-8.399);
    box(m.frame,.938,2.129,.036,x,1.064,-8.353);
    box(m.steel,.159,.023,.041,x+.323,1.036,-8.309);
    box(m.warm,.036,.688,.019,x-.588,1.53,-8.404);
  }
  down(1.594,2.569,-7.489);
  // Entry door leaf parked against the outside jamb.
  box(m.frame,.063,2.137,.957,1.018,1.082,-7.128);
  box(m.steel,.054,.177,.071,1.076,1.097,-7.474);
  box(m.steel,.027,.025,.143,1.12,1.078,-7.439);
  box(m.rose,.082,2.172,.177,2.067,1.086,-6.587);
  box(m.rose,.082,2.176,.176,1.027,1.088,-6.588);
  box(m.warm,.056,.153,.016,2.241,1.487,-6.676);
}

// Rounded fall over the foot and both sides, with the small extra fullness
// at the corners of a tucked duvet. The linen never dips through the floor.
function bedding(k:Fittings) {
  const {m,box,add,rod,disc,spot}=k;
  box(m.midnight,1.871,.183,1.657,2.728,.094,bed,.037);
  box(m.grey,2.068,.149,1.849,2.686,.218,bed,.037);
  box(m.linen,2.012,.279,1.802,2.693,.424,bed,.083);
  const quilt=new THREE.PlaneGeometry(1,1,25,28);
  const p=quilt.getAttribute('position');
  for(let i=0;i<p.count;i++) {
    const u=p.getX(i)+.5,v=-p.getY(i)*2.639;
    const along=2.192*u-.429;
    const q=Math.max(0,Math.abs(v)-.883);
    const fold=Math.max(0,-along);
    const fall=(s:number)=>.104*(1-Math.cos(Math.min(Math.PI/2,s/.104)))+Math.max(0,s-.16336);
    const drop=(s:number)=>.104*Math.sin(Math.min(Math.PI/2,s/.104))+.044*s;
    const ripple=.007*Math.sin(17*u+2.87*v)+.005*Math.cos(12.47*v+1.2*u);
    const x=1.675+Math.max(0,along)-drop(fold)+ripple*fold;
    const z=Math.sign(v)*(Math.min(Math.abs(v),.883)+drop(q)+.021*q*Math.sin(27*u));
    const hem=.024*Math.exp(-Math.pow((u-.958)/.044,2));
    p.setXYZ(i,x,.621+hem+ripple-Math.max(fall(q),fall(fold)),bed+z);
  }
  quilt.computeVertexNormals();
  add(m.linen,quilt,0,0,0);
  box(m.linen,.124,.067,1.781,3.383,.655,bed,.028);
  for(const s of [-1,1]) {
    const z=bed+s*.438;
    box(m.linen,.472,.139,.827,3.413,.657,z,.057);
    const pillow=new RoundedBoxGeometry(.25,.496,.809,2,.103);
    const cloth=pillow.getAttribute('position');
    for(let i=0;i<cloth.count;i++) {
      const t=cloth.getY(i),v=cloth.getZ(i),u=cloth.getX(i);
      const swell=1+.188*(1-(t/.25)**2)*(1-(v/.41)**2);
      cloth.setXYZ(i,u*swell,t+.014*Math.sin(8*v),v);
    }
    pillow.computeVertexNormals();
    add(m.linen,pillow.rotateZ(.284),3.399,.846,z);
    const a=bed+s*1.089;
    box(m.midnight,.033,.113,.233,3.714,.663,a);
    for(let j=0;j<3;j++) box(m.steel,.012,.051,.04,3.691,.659,a-.074+j*.07);
    rod(m.midnight,[3.733,1.144,a],[3.546,1.153,a],.021,true);
    rod(m.midnight,[3.546,1.153,a],[3.377,1.093,a-s*.097],.019,true);
    rod(m.midnight,[3.377,1.093,a-s*.097],[3.302,1.055,a-s*.153],.046,true);
    disc(m.warm,.021,.022,3.305,1.036,a-s*.147,8);
    spot(3.263,1.012,a-s*.158);
  }
  box(m.wall,.172,.006,.117,1.989,.631,bed+.144,0,.153);
  box(m.plum,.098,.002,.014,1.994,.636,bed+.139,0,.153);
}

function headboard(h:Hotel,k:Fittings) {
  const {m,box,rod,add,disc,spot}=k;
  for(const [a,b] of [[-4.054,-1.573],[-1.561,-.349]]) {
    for(const y of [.573,1.019]) box(m.textile,.127,.436,b-a,3.736,y,(a+b)/2,.029);
    box(m.rose,.026,.019,b-a-.021,3.674,.787,(a+b)/2);
  }
  const plaque=room(h,guestX+3.762,guestFloor,guestZ+bed,Math.PI/2);
  plaque.box(m.midnight,1.807,.245,.063,0,1.626,0,.026);
  plaque.text(m.steel,'YOUR MOVE',0,1.625,.034,.69,.073,.006);
  // Telephone, rail controls and the open shelf for two pairs of slippers.
  for(const y of [.062,.454]) box(m.grey,.472,.043,.308,3.497,y,-3.849,.014);
  for(const z of [-3.99,-3.717]) box(m.oak,.448,.424,.025,3.497,.255,z);
  for(const z of [-3.918,-3.804]) box(m.tile,.246,.055,.095,3.46,.104,z,.022);
  box(m.midnight,.172,.039,.113,3.451,.501,-3.83,.014);
  box(m.wall,.119,.012,.07,3.471,.526,-3.816);
  box(m.midnight,.046,.039,.169,3.391,.531,-3.841,.019);
  box(m.oak,.611,.343,1.095,3.428,.184,-.935,.031);
  box(m.textile,.637,.134,1.108,3.415,.421,-.935,.046);
  box(m.midnight,.021,.102,.101,3.117,.273,-.863);
  k.table(2.728,0,-1.024,.345,m.plum);
  k.flowers(2.782,.733,-.91,.746);
  disc(m.tile,.116,.023,2.593,.749,-1.111,12);
  for(let i=0;i<4;i++) k.orb(i===1?m.sage:m.citrus,.042,.044,.042,2.598+.055*Math.cos(i*1.58),.802,-1.105+.055*Math.sin(i*1.58),1);
  const lampX=3.322, lampZ=-1.226;
  disc(m.midnight,.064,.029,lampX,2.672,lampZ);
  rod(m.midnight,[lampX,2.652,lampZ],[lampX,1.649,lampZ],.012,true);
  for(let i=0;i<3;i++) add(m.rose,new THREE.TorusGeometry(.147+.009*i,.009,4,24).rotateY(i*.441-.987),lampX,1.664,lampZ);
  k.orb(m.warm,.077,.078,.077,lampX,1.66,lampZ,2);
  spot(lampX,1.64,lampZ);
}

function entertainment(h:Hotel,k:Fittings) {
  const {m,box,rod,add}=k;
  const f=room(h,guestX+.128,guestFloor,guestZ+bed,-Math.PI/2);
  f.box(m.midnight,1.369,.841,.119,0,1.339,.041,.046);
  f.box(m.frame,1.276,.749,.016,0,1.341,.109,.007);
  f.pane(m.glass,1.254,.723,0,1.34,.122);
  f.box(m.warm,.014,.007,.007,.503,.954,.113);
  f.box(m.oak,.728,.026,.193,.194,.677,.094,.011);
  f.box(m.midnight,.188,.015,.042,.141,.702,.145,.005);
  // Small fridge below the pale luggage bench, in front of the clothes rail.
  box(m.midnight,.447,.411,.467,.387,.213,-1.527,.029);
  box(m.frame,.022,.373,.414,.621,.211,-1.525,.01);
  box(m.steel,.026,.021,.194,.638,.321,-1.525);
  box(m.textile,.536,.103,1.074,.365,.475,-1.17,.044);
  for(const x of [.156,.554]) for(const z of [-.677,-1.643]) rod(m.frame,[x,.007,z],[x,.438,z],.024,true);
  for(const z of [-.706,-1.584]) {
    rod(m.midnight,[.258,.512,z],[.258,1.978,z],.027,true);
    rod(m.midnight,[.258,1.976,z],[.493,1.976,z],.027,true);
  }
  rod(m.midnight,[.493,1.975,-.706],[.493,1.975,-1.584],.024,true);
  for(const z of [-1.322,-1.208,-1.078]) {
    add(m.midnight,new THREE.TorusGeometry(.038,.006,4,12,Math.PI*1.7),.492,1.961,z);
    const a=.425;
    rod(m.frame,[a,1.904,z],[a+.181,1.791,z],.013);
    rod(m.frame,[a,1.904,z],[a-.181,1.791,z],.013);
    rod(m.frame,[a-.181,1.791,z],[a+.181,1.791,z],.011);
    rod(m.frame,[a,1.902,z],[.475,1.939,z],.011);
  }
}

export function bedroom(h:Hotel) {
  const k=room(h,guestX,guestFloor,guestZ);
  shell(h,k);
  headboard(h,k);
  bedding(k);
  entertainment(h,k);
}

