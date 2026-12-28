import * as THREE from 'three';
import { corners, localFace, roundedPlan } from './space-shanghai-block';
import { foyer, room, type Hotel, type Fittings } from './space-shanghai-pudong-atour-kit';
import type { Vec3 } from './space-state';

const end = -16.56;
const start = -2.324;
const radius=1.816;
const spring=.356;
const left=5.856;
const high=3.181;

function niche(k:Fittings, x:number, isShelf:boolean) {
  const {m,box,span,add,spot} = k;
  // An open-bottom arch with real reveals. The stone tympanum and each
  // curved inset use matching stations on the circular spring line.
  const sample=(r:number,i:number) =>
    new THREE.Vector2(x-r*Math.cos(Math.PI*i/28),spring+r*Math.sin(Math.PI*i/28));
  const curve=(r:number) => Array.from({length:29},(_,i)=>sample(r,i));
  const part=(mat:THREE.Material,profile:THREE.Vector2[],z:number,d:number) =>
    add(mat,new THREE.ExtrudeGeometry(new THREE.Shape(profile), {depth:d,bevelEnabled:false}),0,0,z);
  part(m.wall,[...curve(radius),new THREE.Vector2(x+radius,2.323),new THREE.Vector2(x-radius,2.323)],-.218,.218);
  for(const [outer,inner,depth,offset,mat] of [
    [radius,radius-.049,.212,.018,m.rose],
    [radius-.047,radius-.085,.058,.046,m.white],
    [radius-.083,radius-.138,.588,-.003,m.rose],
    [radius-.134,radius-.149,.122,-.392,m.warm],
  ] as const) {
    part(mat,[...curve(outer), ...curve(inner).reverse()],offset-depth,depth);
    for(const side of [-1,1]) box(mat,outer-inner,spring+.005,depth-.002,x+side*(outer+inner)/2,spring/2+.0025,offset-depth/2);
  }
  span(isShelf?m.oak:m.plum,x-radius,x+radius,0,2.32,-.689,-.585);
  for(const sign of [-1,1]) box(m.rose,.05,2.16,.399,x+(radius-.011)*sign,1.08,-.412);
  spot(x,1.893,-.237);
  if (!isShelf) {
    // The bench is available for filming. No third-party character statue.
    box(m.rose,2.756,.067,.409,x,.444,-.286,.026);
    box(m.oak,2.749,.022,.402,x,.487,-.286);
    for(const side of [-1,1]) for(const z of [-.423,-.153]) {
      box(m.rose,.025,.413,.025,x+1.269*side,.211,z);
      box(m.midnight,.068,.022,.067,x+1.269*side,.011,z);
    }
    return;
  }
  for(let i=0;i<3;i++) {
    box(m.oak,.915,.573,.397,x+(i-1)*.933,.311,-.363,.013);
    box(m.rose,.196,.023,.026,x+(i-1)*.933,.518,-.157);
  }
  const papers=[m.rose,m.wall,m.citrus,m.grey,m.linen,m.midnight,m.plum];
  for(let i=0;i<4;i++) {
    const y=.613+i*.34;
    const w=2*Math.sqrt((radius-.16)**2-(y+.265-spring)**2)-.081;
    box(m.rose,w,.029,.393,x,y,-.37);
    box(m.warm,w-.03,.011,.027,x,y-.019,-.199);
    for(let j=0;j<10;j++) {
      const t=.17+.092*Math.sin((i+j+7.39)*7.443)**2;
      const u=x+w*((j+.5)/10-.5);
      const jacket=papers[(j+3*i)%papers.length];
      const faceOn=(i+j)%4===0;
      const width=faceOn?.176:.046;
      box(jacket,width,t,.157,u,y+.014+t/2,-.354,0,.077*Math.cos(j+4*i));
      k.pane(i%2?m.midnight:m.wall,width*.706,.018,u,y+t*.73,-.26);
    }
  }
}

function arcade(h:Hotel) {
  const f=room(h,left,foyer,start,-Math.PI/2);
  const {m,span,box,text}=f;
  const first=4.342,second=9.472;
  for(const [a,b] of [[0,first-radius],[first+radius,second-radius],[second+radius,start-end]]) {
    span(m.wall,a,b,0,2.323,-.216,.001);
    span(m.rose,a,b,0,.046,.001,.018);
  }
  niche(f,first,false);
  niche(f,second,true);
  text(m.midnight,'LIGHT',1.801,1.863,.006,.924,.193,.012);
  text(m.midnight,'PARK',1.785,1.612,.006,.841,.189,.012);
  for(const d of [.691,6.89,12.76]) {
    box(m.steel,.192,.095,.022,d,.417,.015);
    box(m.warm,.115,.02,.012,d,.417,.03);
  }
  const k=room(h,left,foyer,end);
  function cornice(r:number) {
    return Array.from({length:13},(_,j)=>{
      const angle=j*Math.PI/24;
      return new THREE.Vector2(.847-r*Math.cos(angle),2.323+r*Math.sin(angle));
    });
  }
  const depth=start-end;
  const profile=[...cornice(.847),new THREE.Vector2(.847,3.215),new THREE.Vector2(-.087,3.215),new THREE.Vector2(-.087,2.323)];
  k.add(m.steel,new THREE.ExtrudeGeometry(new THREE.Shape(profile),{bevelEnabled:false,depth}),0,0,0);
  const trim=new THREE.Shape([...cornice(.849),...cornice(.825).reverse()]);
  for(let i=0;i<9;i++) {
    const z=i*(depth-.045)/8;
    k.add(m.rose,new THREE.ExtrudeGeometry(trim,{bevelEnabled:false,depth:.046}),0,0,z);
  }
  k.box(m.rose,.034,.036,depth,.021,2.333,depth*.5);
  k.box(m.warm,.017,.02,depth,.041,2.329,depth*.5);
  k.box(m.rose,.047,.041,depth,.855,3.153,depth*.5);
}

function entryScreen(h:Hotel) {
  // Frosted fluted screen on a brass dais. The side facing reception is
  // closed, while the three terrazzo guide bands remain clear to its left.
  const {m,box,span,rod,disc,orb,spot}=room(h,0,foyer);
  span(m.wall,9.43,12.84,0,high,-2.461,start);
  span(m.wall,8.763,12.82,0,high,-5.542,-5.366);
  span(m.wall,8.763,8.904,0,high,-5.496,-4.668);
  span(m.tile,8.758,12.78,.423,2.84,-5.368,-5.327);
  for(let i=0;i<=3;i++) {
    box(m.rose,.033,2.421,.065,8.784+i*1.324,1.634,-5.307);
  }
  for(const y of [.426,2.84]) box(m.rose,4.034,.031,.064,10.765,y,-5.309);
  for(let i=0;i<69;i++) {
    const x=8.813+i*.0568;
    box(i%3 ? m.steel:m.grey,.023,1.141+.118*Math.sin(i*2.319),.035,x,1.614,-5.288);
    box(m.glass,.033,1.767,.034,x,1.619,-5.251);
  }
  box(m.warm,3.954,.022,.029,10.773,2.789,-5.258);
  box(m.warm,3.954,.022,.028,10.773,.478,-5.26);
  spot(9.966,2.664,-5.146);
  // Preserve the low plinth and shell chair in the entrance photograph.
  const {g}=h;
  g.extrude({points:[[8.759,-5.376],[12.81,-5.376],[12.81,-2.473],[10.131,-2.473],[8.758,-3.969]]},foyer,.089,m.rose);
  disc(m.steel,.311,.04,9.989,.111,-4.367,20);
  disc(m.steel,.043,.32,9.989,.283,-4.367);
  orb(m.linen,.499,.117,.411,9.989,.482,-4.367,1);
  for(const s of [-1,1]) rod(m.rose,[9.989+.39*s,.463,-4.367],[9.989+.403*s,.888,-4.531],.029,true);
  box(m.linen,.878,.454,.173,9.989,.775,-4.657,.075);
}

function desk(h:Hotel) {
  const {g,m,box,span,disc,rod,orb,flowers,down,spot}=room(h,0,foyer);
  const deskZ=-9.895;
  const lacquer=(w:number,d:number,y:number,t:number,mat:THREE.Material)=>{
    const points=corners(roundedPlan(localFace(9.651,deskZ,0),w*.5,d*.5,4.8,28));
    g.extrude({points},foyer+y,t,mat);
  };
  lacquer(.739,5.162,0,.127,m.midnight);
  lacquer(.743,5.19,.125,.031,m.warm);
  lacquer(.871,5.256,.155,.781,m.wall);
  lacquer(1.054,5.373,.936,.079,m.rose);
  for(let i=0;i<61;i++) {
    const z=deskZ+(i-30)*.0625;
    box(m.rose,.012,.73,.011,9.214+.042*((i-30)/30)**6,.542,z);
  }
  for(const z of [-9.035,-11.038]) {
    box(m.midnight,.204,.024,.334,9.718,1.03,z);
    rod(m.steel,[9.718,1.041,z],[9.713,1.312,z],.031);
    box(m.midnight,.078,.344,.584,9.708,1.354,z,.028);
    box(m.grey,.009,.306,.529,9.751,1.35,z);
    box(m.frame,.143,.061,.107,9.332,1.052,z+.356,.018);
    box(m.glass,.094,.014,.072,9.332,1.086,z+.356);
    box(m.steel,.027,.205,.137,9.411,1.12,z-.379);
    box(m.wall,.012,.149,.101,9.39,1.137,z-.379);
  }
  flowers(9.552,1.016,-7.942,1.33);
  box(m.oak,.443,.023,.617,9.571,1.029,-12.043,.01);
  for(const s of [-1,1]) {
    disc(m.wall,.037,.07,9.506,1.078,-12.046+s*.132,10,.048);
    disc(m.rose,.042,.011,9.506,1.116,-12.046+s*.132,10);
  }
  // Wall screens and delivery robot park behind the curved end of the desk.
  span(m.wall,12.71,12.864,0,high,end,-2.377);
  for(let j=0;j<6;j++) {
    const z=deskZ+(j-2.5)*1.102;
    box(m.tile,.088,2.554,1.091,12.653,1.537,z);
    box(m.rose,.027,2.59,.021,12.597,1.536,z-.545);
  }
  for(const y of [.249,2.826]) box(m.warm,.056,.025,6.592,12.567,y,deskZ);
  for(const z of [-8.002,-9.898,-11.77]) {
    box(m.rose,.119,1.517,.973,12.558,1.649,z);
    box(m.midnight,.035,1.458,.902,12.481,1.648,z);
    for(let j=0;j<4;j++) box(j%2?m.plum:m.steel,.016,.171+j*.024,.339+j*.132,12.456,1.174+j*.294,z,0,0);
  }
  const x=11.879,z=-6.505;
  disc(m.midnight,.235,.119,x,.061,z,16);
  disc(m.wall,.233,.724,x,.477,z,16,.174);
  disc(m.uv,.207,.032,x,.496,z,16);
  orb(m.midnight,.192,.151,.191,x,.851,z,1);
  for(const side of [-1,1]) orb(m.warm,.018,.016,.013,x-.185,.861,z+side*.055);
  // Linear pendants behind the white ceiling raft.
  for(let j=0;j<7;j++) {
    const u=-6.812-j*1.064;
    box(m.steel,3.531,.034,1.037,10.821,3.145,u);
    box(m.midnight,3.532,.117,.108,10.82,3.064,u+.449);
    box(m.white,3.387,.015,.017,10.821,3.002,u+.449);
    if(j%2===1) spot(10.173,2.972,u+.449);
  }
  for(const z of [-6.052,-8.51,-11.16,-13.083]) down(8.73,3.172,z);
}

function back(h:Hotel) {
  const {m,box,span,disc,rod,add,down}=room(h,0,foyer);
  // Round orbital graphic seen down the light gallery. The opening on
  // the right leads through to the room with the suspended light frames.
  span(m.wall,5.72,8.891,0,high,end-.117,end+.014);
  span(m.wall,11.632,12.861,0,high,end-.13,end+.012);
  span(m.wall,8.89,11.633,2.701,high,end-.106,end+.015);
  box(m.rose,2.264,2.701,.118,7.353,1.494,end+.058);
  box(m.steel,1.992,2.498,.029,7.351,1.494,end+.132);
  add(m.midnight,new THREE.CylinderGeometry(.676,.676,.051,36).rotateX(Math.PI/2),7.351,1.499,end+.171);
  add(m.white,new THREE.TorusGeometry(.552,.013,4,36),7.351,1.501,end+.207);
  for (const [angle,offset] of [[.325,0],[-.647,.015],[1.071,-.097]]) {
    const geo=new THREE.TorusGeometry(.514,.008,4,28).scale(.284,1,1).rotateZ(angle);
    add(m.warm,geo,7.351+offset,1.5,end+.225);
  }
  for(const x of [8.939,11.586]) {
    box(m.rose,.096,2.706,.196,x,1.351,end+.026);
    box(m.warm,.019,2.676,.019,x,1.356,end+.132);
  }
  box(m.rose,2.727,.078,.196,10.262,2.672,end+.025);
  down(10.263,3.157,-15.605);
  disc(m.rose,.238,.058,11.951,.042,-15.687,14);
  disc(m.steel,.199,.54,11.951,.341,-15.687,14,.257);
  for(let i=0;i<11;i++) {
    const a=2.44*i;
    const tip:Vec3=[11.951+.319*Math.sin(a),1.351+.35*Math.cos(2*a),-15.687+.321*Math.cos(a)];
    rod(m.leaf,[11.951,.606,-15.687],tip,.014);
    add(i%2 ? m.leaf:m.sage,new THREE.IcosahedronGeometry(1,0).scale(.083,.247,.111).rotateX(.31).rotateY(-a),...tip);
  }
}

export function lobby(h:Hotel) {
  const {m,box,span,down}=room(h,0,foyer);
  span(m.tile,4.984,12.866,-.035,0,end,start);
  span(m.wall,5.003,12.847,high,high+.181,end,start);
  // The actual corridor has pale grey floor bands running inwards from
  // the door. Their inlays sit 2 mm above the shared walking surface.
  for(let j=0;j<4;j++) {
    const x=6.456+j*.466;
    box(m.grey,.132,.004,start-end-.002,x,0,(start+end)/2);
  }
  for(let i=0;i<5;i++) {
    const z=-3.781-i*2.507;
    down(7.49,high,z,.064);
    for(let l=0;l<5;l++) box(m.midnight,.033,.013,.497,7.926+l*.047,high-.004,z);
  }
  span(m.rose,8.987,9.043,3.127,3.186,end,start);
  span(m.warm,8.953,8.98,3.143,3.166,end,start);
  arcade(h);
  entryScreen(h);
  desk(h);
  back(h);
}

