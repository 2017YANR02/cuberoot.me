import * as THREE from 'three';
import { guestFloor } from './space-shanghai-pudong-atour-bedroom';
import { guestX, guestZ, room, type Hotel, type Fittings } from './space-shanghai-pudong-atour-kit';

function mirror(k:Fittings,x:number,y:number,z:number,r:number) {
  const {add,m}=k;
  add(m.steel,new THREE.CylinderGeometry(r,r,.052,36).rotateX(Math.PI/2),x,y,z);
  add(m.rose,new THREE.TorusGeometry(r,.013,5,36),x,y,z+.027);
  add(m.warm,new THREE.TorusGeometry(r-.026,.009,4,36),x,y,z+.032);
  add(m.glass,new THREE.CircleGeometry(r-.04,32),x,y,z+.038);
}

function basin(k:Fittings) {
  const {add,m,box,disc,rod,orb}=k;
  const top=new THREE.Shape();
  top.moveTo(-.572,-.017);
  top.lineTo(.572,-.017);
  top.absarc(.572,-.311,.294,Math.PI/2,-Math.PI/2,true);
  top.lineTo(-.572,-.605);
  top.absarc(-.572,-.311,.294,-Math.PI/2,Math.PI/2,true);
  const drain=new THREE.Path();
  drain.absellipse(0,-.346,.253,.158,0,Math.PI*2,false,0);
  top.holes.push(drain);
  const counter=new THREE.ExtrudeGeometry(top,{depth:.119,bevelEnabled:false,curveSegments:16});
  add(m.wall,counter.rotateX(-Math.PI/2),0,.769,0);
  // Recessed ceramic bowl and waste, as distinct from the under-shelf.
  const bowl=[new THREE.Vector2(1.012,0),new THREE.Vector2(.936,-.033),new THREE.Vector2(.749,-.095),new THREE.Vector2(.319,-.127),new THREE.Vector2(.095,-.129)];
  add(m.linen,new THREE.LatheGeometry(bowl,28).scale(.253,1,.158),0,.886,.346);
  disc(m.steel,.034,.008,0,.758,.346,16);
  for(const y of [.065,.548,.741]) {
    const path=new THREE.Shape();
    path.moveTo(-.599,-.037);
    path.lineTo(.599,-.037);
    path.absarc(.599,-.311,.274,Math.PI/2,-Math.PI/2,true);
    path.lineTo(-.599,-.585);
    path.absarc(-.599,-.311,.274,-Math.PI/2,Math.PI/2,true);
    const hole=new THREE.Path();
    hole.absellipse(0,-.315,.848,.244,0,Math.PI*2,false,0);
    if(y<.14) path.holes.push(hole);
    add(y>.3&&y<.7 ? m.midnight:m.rose,new THREE.ExtrudeGeometry(path,{depth:.023,bevelEnabled:false,curveSegments:12}).rotateX(-Math.PI/2),0,y,0);
  }
  for(const x of [-.636,.636]) for(const z of [.045,.531]) box(m.rose,.021,.684,.023,x,.416,z);
  box(m.midnight,.511,.681,.39,0,.401,.231,.038);
  box(m.rose,.497,.023,.041,0,.082,.439);
  box(m.steel,.053,.182,.051,-.064,.983,.123);
  rod(m.frame,[-.065,1.063,.126],[-.053,1.038,.282],.038);
  box(m.frame,.026,.012,.079,-.069,1.083,.156);
  // Black kettle with a bent handle, two bottles and a pump dispenser.
  disc(m.midnight,.088,.027,.608,.905,.314);
  disc(m.frame,.082,.159,.608,.996,.314,14,.064);
  disc(m.midnight,.065,.018,.608,1.078,.314,12,.041);
  rod(m.frame,[.554,1.026,.314],[.457,1.09,.314],.027,true);
  for(const y of [.964,1.057]) rod(m.rose,[.653,y,.315],[.73,y,.315],.014,true);
  rod(m.rose,[.73,.964,.315],[.73,1.057,.315],.014,true);
  for(const x of [.292,.393]) {
    disc(m.glass,.039,.166,x,.972,.191,12,.033);
    disc(m.wall,.028,.023,x,1.067,.191);
    disc(x>.32?m.citrus:m.steel,.037,.062,x,.976,.191);
  }
  box(m.linen,.073,.138,.063,-.304,.96,.212,.02);
  box(m.steel,.059,.015,.017,-.281,1.046,.209);
  box(m.tile,.142,.073,.112,-.463,.926,.21,.017);
  box(m.linen,.083,.058,.013,-.465,.983,.211);
  disc(m.grey,.059,.106,-.665,.944,.278,12,.049);
  for(let i=0;i<5;i++) {
    const angle=i*2.49;
    const x=-.665+.073*Math.sin(angle),z=.278+.073*Math.cos(angle);
    rod(m.leaf,[-.665,.959,.278],[x,1.181,z],.006);
    orb(i%2?m.sage:m.leaf,.034,.075,.029,x,1.123+.034*Math.sin(angle),z);
  }
  for(const x of [-.53,-.406,.319,.456,.595]) {
    add(m.linen,new THREE.CylinderGeometry(.057,.058,.278,12).rotateX(Math.PI/2),x,.633,.324);
    add(m.textile,new THREE.TorusGeometry(.033,.004,4,12),x,.633,.466);
  }
  box(m.midnight,.202,.288,.197,-.463,.212,.28,.038);
  box(m.steel,.189,.017,.186,-.463,.354,.28,.006);
  disc(m.midnight,.098,.021,.455,.097,.272,12);
  for(let j=0;j<8;j++) {
    const a=j*Math.PI/4;
    rod(m.frame,[.455+.092*Math.cos(a),.1,.272+.092*Math.sin(a)],
      [.455+.126*Math.cos(a),.406,.272+.126*Math.sin(a)],.007);
  }
  add(m.frame,new THREE.TorusGeometry(.126,.006,4,16).rotateX(Math.PI/2),.455,.403,.272);
}

function vanity(h:Hotel) {
  const k=room(h,guestX+.118,guestFloor,guestZ-5.411,-Math.PI/2);
  const {m,box,rod,disc,add,spot}=k;
  box(m.grey,2.142,2.692,.037,.033,1.346,-.006);
  for(const y of [1.044,1.909]) box(m.tile,2.145,.004,.004,.031,y,.014);
  box(m.rose,.023,2.656,.029,-1.031,1.329,.018);
  mirror(k,.044,1.571,.049,.381);
  for(const x of [-.573,.659]) {
    add(m.rose,new THREE.CylinderGeometry(.092,.092,.027,16).rotateX(Math.PI/2),x,1.637,.04);
    add(m.warm,new THREE.SphereGeometry(.069,12,6).scale(1,1,.65),x,1.637,.07);
    spot(x,1.627,.164);
  }
  basin(k);
  // Magnifying mirror, hair dryer and coiled lead on the side wall.
  const wall=room(h,guestX+.598,guestFloor,guestZ-6.49);
  mirror(wall,.009,1.636,.177,.11);
  wall.rod(m.frame,[.003,1.588,.051],[-.119,1.588,.121],.017);
  wall.rod(m.frame,[-.119,1.588,.121],[.007,1.588,.154],.016);
  wall.box(m.steel,.243,.12,.031,.032,1.399,.013);
  for(const x of [-.028,.056]) wall.box(m.midnight,.058,.061,.014,x,1.401,.036);
  wall.box(m.frame,.073,.076,.094,-.043,1.237,.045,.019);
  wall.add(m.steel,new THREE.CylinderGeometry(.047,.055,.204,12).rotateZ(Math.PI/2),.009,1.247,.107);
  wall.rod(m.midnight,[.063,1.246,.114],[.026,1.106,.112],.042,true);
  for(let i=0;i<3;i++) wall.add(m.midnight,new THREE.TorusGeometry(.048+i*.007,.005,4,16),.021,1.033,.104+i*.009);
  disc(m.steel,.021,.018,.114,1.079,.074,8);
  rod(m.steel,[.124,1.072,.058],[.124,1.073,.124],.011);
}

function wetRoom(h:Hotel) {
  const k=room(h,guestX,guestFloor,guestZ);
  const {m,box,span,disc,rod,pane,add,down}=k;
  span(m.tile,2.107,3.812,0,.019,-6.516,-4.079);
  span(m.grey,2.075,3.811,.019,2.693,-6.523,-6.457);
  span(m.tile,3.738,3.816,.01,2.691,-6.501,-4.062);
  for(let i=0;i<4;i++) box(m.grey,.006,.005,2.397,3.736,.571+i*.57,-5.268);
  // Rounded privacy screen with the open entry on its long return.
  span(m.wall,2.318,3.793,.002,2.689,-4.115,-4.061);
  span(m.wall,2.086,2.144,.002,2.69,-4.586,-4.293);
  span(m.wall,2.086,2.144,.002,2.69,-6.512,-5.606);
  const corner=(mat:THREE.Material,y:number,r:number,height:number) => {
    const q=new THREE.CylinderGeometry(r,r,height,12,1,true,-Math.PI/2,Math.PI/2);
    add(mat,q,2.318,y,-4.293);
  };
  corner(m.wall,1.346,.232,2.69);
  const lining=new THREE.CylinderGeometry(.18,.18,2.688,12,1,true,0,-Math.PI/2);
  lining.computeVertexNormals();
  add(m.tile,lining,2.318,1.346,-4.293);
  for(const y of [.038,2.658]) {
    corner(m.rose,y,.237,.049);
    box(m.rose,1.48,.049,.064,3.058,y,-4.089);
    box(m.rose,.064,.049,.296,2.115,y,-4.438);
    box(m.rose,.064,.049,.903,2.115,y,-6.056);
  }
  for(const z of [-4.584,-5.607,-6.451]) box(m.rose,.062,2.68,.046,2.116,1.343,z);
  box(m.rose,.047,2.689,.071,2.526,1.345,-4.087);
  // Rain shower, diverter, hand spray, tiled drain and bottle shelf.
  down(2.95,2.69,-5.931,.057);
  down(2.741,2.69,-4.681,.056);
  rod(m.steel,[3.729,2.184,-5.963],[3.217,2.184,-5.963],.03,true);
  disc(m.steel,.151,.023,3.212,2.162,-5.963,16);
  disc(m.grey,.139,.007,3.212,2.146,-5.963,16);
  rod(m.steel,[3.691,1.029,-5.963],[3.691,2.184,-5.963],.023,true);
  box(m.steel,.081,.057,.274,3.649,1.083,-5.962,.017);
  rod(m.steel,[3.671,1.281,-5.772],[3.534,1.592,-5.772],.025,true);
  add(m.steel,new THREE.CylinderGeometry(.063,.062,.024,14).rotateZ(.884),3.518,1.632,-5.778);
  const pipe=new THREE.CatmullRomCurve3([[3.667,1.301,-5.772],[3.508,.715,-5.738],[3.545,.591,-5.906],[3.629,1.055,-5.979]].map(p=>new THREE.Vector3(...p)));
  add(m.steel,new THREE.TubeGeometry(pipe,14,.009,5),0,0,0);
  box(m.grey,.527,.011,.093,3.24,.025,-6.272);
  for(let j=0;j<7;j++) box(m.midnight,.025,.009,.066,3.046+j*.064,.031,-6.274);
  box(m.steel,.439,.036,.18,2.576,1.128,-6.374);
  for(let j=0;j<3;j++) {
    const x=2.441+j*.136;
    disc(j===2?m.citrus:m.midnight,.044,.183,x,1.236,-6.366,10);
    box(m.rose,.044,.064,.009,x,1.248,-6.321);
    box(m.steel,.017,.041,.017,x,1.347,-6.366);
    box(m.frame,.014,.013,.053,x,1.366,-6.342);
  }
  pane(m.glass,.804,1.982,3.303,1.016,-5.302);
  box(m.steel,.018,2.017,.021,2.901,1.031,-5.302);
  box(m.rose,.851,.013,.028,3.322,2.028,-5.302);
  // Smart toilet and towel rail beside the shower screen.
  add(m.wall,new THREE.CylinderGeometry(.21,.169,.371,16).scale(1.5,1,1),3.383,.211,-4.689);
  box(m.linen,.664,.082,.399,3.373,.436,-4.687,.035);
  box(m.tile,.19,.199,.389,3.608,.402,-4.686,.035);
  box(m.steel,.087,.137,.026,3.532,.447,-4.483);
  box(m.steel,.024,.21,.112,3.716,1.001,-4.674);
  rod(m.steel,[2.482,1.57,-4.187],[3.326,1.57,-4.187],.024,true);
  for(const x of [2.483,3.326]) rod(m.steel,[x,1.571,-4.118],[x,1.571,-4.189],.019);
  for(const x of [2.748,3.035]) {
    box(m.linen,.232,.52,.063,x,1.331,-4.211,.019);
    box(m.textile,.218,.016,.009,x,1.133,-4.246);
  }
}

export function bathroom(h:Hotel) {
  vanity(h);
  wetRoom(h);
}

