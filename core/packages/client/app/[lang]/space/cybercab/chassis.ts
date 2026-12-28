import * as THREE from 'three';
import { axles, type CabKit, type XYZ } from './kit';
import { block, mould, outline, place, strip } from './interior-forms';
import { tau, turn } from './drive-machining';

// Struts and modular brake-by-wire follow the engineering team's Cybercab tour
// https://www.longcut.ai/v/tesla-cybercab-deep-dive-inside-the-engineering-with-lars-mo-UIrK8oStl-0
// Explorable mechanical reconstruction. Suspension attachment points, disc
// drilling and actuator packaging are illustrative, not service dimensions.
type Axle = typeof axles[number];
type Parent = THREE.Object3D;
type Material = THREE.Material;
type Finish = ReturnType<typeof finishes>;
const up = new THREE.Vector3(0,1,0);
const sides = [-1,1] as const;
const hub = .679;

function finishes(k:CabKit) {
  const metal = (color:number, roughness:number, metalness:number) =>
    new THREE.MeshStandardMaterial({color,roughness,metalness});
  return {
    alloy:k.alloy, rubber:k.rubber, black:k.black,
    casting:metal(0x85919b,.41,.71),
    rail:metal(0x485059,.39,.72),
    steel:metal(0xc7cacf,.27,.81),
    dark:metal(0x242b34,.32,.68),
    caliper:metal(0xaf8252,.30,.71),
  };
}

function joint(parent:Parent,position:XYZ) {
  const g=new THREE.Group();
  g.position.set(...position);
  parent.add(g);
  return g;
}

function rod(parent:Parent,m:Material,a:XYZ,b:XYZ,r:number,n=12,r2=r) {
  const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const mesh=place(parent,m,new THREE.CylinderGeometry(r2,r,v.length(),n),
    [(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]);
  mesh.quaternion.setFromUnitVectors(up,v.normalize());
  return mesh;
}

function hole(shape:THREE.Shape,x:number,y:number,r:number) {
  const path=new THREE.Path();
  path.absarc(x,y,r,0,tau,true);
  shape.holes.push(path);
}

function annulus(r:number,inner:number) {
  const shape=new THREE.Shape();
  for(let i=0;i<64;i++) {
    const a=tau*i/64;
    if (i) shape.lineTo(r*Math.cos(a),r*Math.sin(a));
    else shape.moveTo(r,0);
  }
  shape.closePath();
  const bore=new THREE.Path();
  for(let i=0;i<48;i++) {
    const a=-tau*i/48;
    if (i) bore.lineTo(inner*Math.cos(a),inner*Math.sin(a));
    else bore.moveTo(inner,0);
  }
  bore.closePath();
  shape.holes.push(bore);
  return shape;
}

// Two independently machined friction faces. The perforations continue
// through both plates and open into the vent gap between the radial vanes.
function frictionFace(r:number) {
  const shape=annulus(r,.087);
  for(let i=0;i<12;i++) for(let j=0;j<3;j++) {
    const a=tau*i/12+(j-1)*.071, radius=.100+j*(r-.114)/2;
    hole(shape,-Math.sin(a)*radius,Math.cos(a)*radius,.0032);
  }
  return new THREE.ExtrudeGeometry(shape,{depth:.007,curveSegments:4,bevelEnabled:false})
    .translate(0,0,-.0035).rotateY(Math.PI/2);
}

function brakeDisc(g:Parent,f:Finish,r:number,face:THREE.BufferGeometry) {
  for(const sign of sides) {
    place(g,f.steel,face,[sign*.0095,0,0]);
    for(const track of [.092,r-.005]) {
      const ring=place(g,f.casting,new THREE.RingGeometry(track-.00065,track+.00065,64),[sign*.01312,0,0]);
      ring.rotation.y=sign*Math.PI/2;
    }
  }
  for(let i=0;i<24;i++) {
    const a=tau*(i+.5)/24, span=r-.092;
    const y=.087+span/2;
    block(g,f.rail,[0,y*Math.cos(a),y*Math.sin(a)],[.012,span,.003]).rotation.x=a;
  }
  // Stepped bell, flat wheel mounting face at x=.704 and centring spigot.
  place(g,f.rail,turn([
    [-.016,.058],[-.014,.084],[-.012,.0875],[.013,.0875],[.016,.076],
    [.016,.069],[.018,.065],[.018,.032],[.034,.032],
    [.035,.031],[.035,.020],[-.016,.020],[-.016,.058],
  ],48),[0,0,0]);
  const flange=annulus(.065,.0321);
  for(let i=0;i<5;i++) {
    const a=i*tau/5, y=.052*Math.cos(a), z=.052*Math.sin(a);
    hole(flange,-z,y,.0083);
    rod(g,f.black,[.018,y,z],[.0185,y,z],.008,12);
    rod(g,f.alloy,[.0185,y,z],[.024,y,z],.0058,6);
  }
  mould(g,f.casting,flange,[.025,0,0],.007,0).rotation.y=Math.PI/2;
  rod(g,f.dark,[-.016,0,0],[.032,0,0],.020,16);
  rod(g,f.steel,[.032,0,0],[.035,0,0],.014,6);
}

// The pad carrier and electric clamp stay on the knuckle as the hub turns.
// Each local assembly is oriented with +X outwards and the disc at x=0.
function caliper(g:Parent,f:Finish,r:number) {
  const arc=(m:Material,x:number,depth:number,inner:number,outer:number,angle:number,bevel:number)=>{
    const shape=new THREE.Shape();
    shape.absarc(0,0,outer,Math.PI/2-angle,Math.PI/2+angle,false);
    shape.absarc(0,0,inner,Math.PI/2+angle,Math.PI/2-angle,true);
    shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{
      depth:depth-2*bevel,curveSegments:6,bevelEnabled:!!bevel,
      bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,
    }).translate(0,0,bevel-depth/2).rotateY(Math.PI/2);
    place(g,m,geometry,[x,0,0]);
  };
  for(const s of sides) {
    arc(f.dark,s*.017,.006,.092,r-.004,.376,0);
    arc(f.caliper,s*.032,.024,r-.050,r+.020,.434,.004);
    // A fixed carrier spans the bearing and the ears of the caliper.
    const lug:XYZ=[-.053,r-.032,s*.042];
    rod(g,f.casting,[-.061,.061,s*.027],lug,.013,8,.011);
    rod(g,f.rail,[-.066,lug[1],lug[2]],[-.040,lug[1],lug[2]],.011);
    rod(g,f.steel,[-.070,lug[1],lug[2]],[-.066,lug[1],lug[2]],.008,6);
    const a=s*.289;
    const bridge=joint(g,[0,0,0]);
    bridge.rotation.x=a;
    block(bridge,f.caliper,[0,r+.015,0],[.068,.025,.034],.005);
    rod(bridge,f.steel,[-.046,r+.011,0],[.046,r+.011,0],.008);
    rod(bridge,f.dark,[.046,r+.011,0],[.048,r+.011,0],.0045,6);
  }
  block(g,f.dark,[.044,r-.011,0],[.004,.016,.056],.0018);
  block(g,f.alloy,[.0463,r-.011,0],[.001,.002,.039]);
  // Short local actuator and wiring, with no hydraulic line crossing the car.
  const y=r-.016;
  rod(g,f.rail,[-.051,y,0],[-.041,y,0],.032,16);
  rod(g,f.dark,[-.086,y,0],[-.051,y,0],.026,16);
  rod(g,f.alloy,[-.090,y,0],[-.086,y,0],.018,16);
  block(g,f.black,[-.073,y,-.029],[.017,.019,.021],.003);
  strip(g,f.rubber,[[-.073,y,-.037],[-.077,y-.011,-.048],[-.081,.089,-.055],
    [-.078,.056,-.039],[-.074,.051,-.025]],.0038);
}

function brakes(k:CabKit,f:Finish,axle:Axle) {
  const front=axle.z<0, r=front?.158:.148;
  const face=frictionFace(r);
  for(const side of sides) {
    const corner=joint(k.part('brakes'),[side*axle.x,axle.radius,axle.z]);
    corner.userData.wheelCorner=(front?'front':'rear')+(side>0?'Right':'Left');
    if (front) k.motion(corner,'steer');
    const rotor=joint(corner,[0,0,0]);
    k.motion(rotor,'wheel',axle.radius);
    const centre:XYZ=[side*(hub-axle.x),0,0];
    const disc=joint(rotor,centre);
    const fixed=joint(corner,centre);
    if(side<0) { disc.rotation.y=Math.PI; fixed.rotation.y=Math.PI; }
    const clamp=joint(fixed,[0,0,0]);
    clamp.rotation.x=side*(front?1.36:-1.36);
    brakeDisc(disc,f,r,face);
    caliper(clamp,f,r);
  }
}

function strut(g:Parent,f:Finish,base:XYZ,top:XYZ) {
  const direction=new THREE.Vector3(...top).sub(new THREE.Vector3(...base));
  const h=direction.length();
  const leg=joint(g,base);
  leg.quaternion.setFromUnitVectors(up,direction.normalize());
  const sleeve=(m:Material,y:number,d:number,r:number,r2=r)=>
    rod(leg,m,[0,y,0],[0,y+d,0],r,16,r2);
  sleeve(f.rail,0,h*.48,.025);
  sleeve(f.steel,h*.48,h*.46,.012);
  sleeve(f.caliper,h*.17,.015,.0255);
  sleeve(f.dark,h*.27,.017,.032,.067);
  sleeve(f.rail,h*.27+.017,.005,.068);
  sleeve(f.dark,h-.053,.01,.061,.056);
  sleeve(f.rubber,h-.043,.023,.048);
  sleeve(f.steel,h-.020,.02,.029,.018);
  // The first and last turns close up against the upper and lower perches.
  const spring:XYZ[]=[];
  const bottom=h*.27+.029, rise=h-.060-bottom;
  for(let i=0;i<=88;i++) {
    const t=i/88, angle=tau*5.5*t;
    const y=bottom+rise*(t-.78*Math.sin(tau*t)/tau);
    const r=.053-.006*t;
    spring.push([r*Math.cos(angle),y,r*Math.sin(angle)]);
  }
  strip(leg,f.dark,spring,.0065);
  for(let j=0;j<7;j++) sleeve(f.rubber,h*.54+.0105*j,.0085,.021,.018);
}

function suspension(g:Parent,f:Finish,side:number,{z,radius:y}:Axle) {
  const front=z<0;
  // A flared annular upright clears the CV boot, leaving the hub axis open.
  const bearing=joint(g,[side*.618,y,z]);
  if(side<0) bearing.rotation.y=Math.PI;
  place(bearing,f.casting,turn([
    [-.031,.057],[-.031,.063],[-.026,.069],[.018,.071],[.032,.061],
    [.032,.057],[-.031,.057],
  ],28),[0,0,0]);
  place(bearing,f.dark,turn([
    [.032,.054],[.032,.061],[.045,.056],[.045,.034],[.038,.034],[.038,.054],[.032,.054],
  ],24),[0,0,0]);
  if (!front) rod(g,f.steel,[side*.584,y,z],[side*.664,y,z],.047,20);
  const knuckle:XYZ=[side*.612,y-.116,z-(front?.022:0)];
  rod(g,f.casting,[side*.619,y-.055,z],knuckle,.035,10,.022);
  rod(g,f.dark,knuckle,[knuckle[0],knuckle[1]-.024,knuckle[2]],.024,14,.019);
  const lower:XYZ=[side*.604,y+.054,z-(front?.033:0)];
  const top:XYZ=[side*.49,y+.301,z-(front?.057:0)];
  strut(g,f,lower,top);
  rod(g,f.casting,lower,[side*.618,y+.052,z],.035,12);
  rod(g,f.steel,[side*.576,lower[1]+.012,lower[2]],[side*.633,lower[1]+.012,lower[2]],.009,6);
  for(const end of sides) {
    const b=z+end*.168;
    const inner:XYZ=[side*.445,.218,b];
    // Tapered wishbone with through-bolted rubber bushings.
    rod(g,f.casting,inner,knuckle,.022,8,.015);
    const collar=(m:Material,r:number,half:number,n:number)=>
      rod(g,m,[inner[0],inner[1],b-half],[inner[0],inner[1],b+half],r,n);
    collar(f.rail,.033,.029,14);
    collar(f.rubber,.026,.033,14);
    collar(f.alloy,.013,.038,6);
    const link:XYZ=[side*.545,.230+(front?0:.032),z+end*.068];
    rod(g,f.casting,link,[side*.552,.228+(front?0:.032),z],.013,8);
  }
  // Toe links on the rear uprights and rack ends at the front.
  const tie:XYZ=[side*.590,y-.02,z+(front?-.103:.103)];
  rod(g,f.casting,[side*.61,y-.002,z+(front?-.054:.054)],tie,.018,10,.014);
  rod(g,f.steel,tie,[side*.44,front?.295:.32,z+(front?-.273:.197)],.009);
  rod(g,f.dark,[tie[0],tie[1]-.015,tie[2]],[tie[0],tie[1]+.015,tie[2]],.016);
}

function steering(g:Parent,f:Finish) {
  const z=axles[0].z-.273;
  rod(g,f.casting,[-.339,.295,z],[.339,.295,z],.021,16);
  rod(g,f.dark,[-.18,.295,z],[-.015,.295,z],.033,16);
  for(const s of sides) {
    const band=(m:Material,a:number,b:number,r:number,r2=r)=>
      rod(g,m,[s*a,.295,z],[s*b,.295,z],r,12,r2);
    band(f.rail,.265,.292,.034);
    band(f.steel,.339,.449,.013);
    for(let j=0;j<7;j++) {
      const a=.334+.014*j;
      band(f.rubber,a,a+.012,.023-j*.001,.017-j*.0004);
    }
    band(f.casting,.429,.452,.019);
  }
}

function casting(g:Parent,f:Finish,side:number,{z,radius:y}:Axle) {
  const end=z<0?-1:1;
  const x=side*.451;
  const height=y+.301, towerZ=z-(z<0?.057:0);
  // Front and rear subframes carry the suspension towers either side of
  // the power unit. The upper ribs bridge the opening over each driveshaft.
  const offset=z-towerZ;
  const web=new THREE.Shape();
  web.moveTo(-.192,.274);
  web.lineTo(-.109,.274);
  web.absarc(0,y,.109,Math.PI,0,true);
  web.lineTo(.109,.274);
  web.lineTo(.192,.274);
  web.lineTo(.192,y-.035);
  web.lineTo(offset+.078,height-.029);
  web.lineTo(offset-.078,height-.029);
  web.lineTo(-.192,y-.035);
  web.closePath();
  hole(web,offset*.65,y+.191,.046);
  for(const d of sides) hole(web,offset*.45+d*.079,y+.133,.0155);
  mould(g,f.casting,web,[x+.009,0,z],.018,.002).rotation.y=Math.PI/2;
  for(const direction of sides) {
    const station=z+direction*.168;
    block(g,f.casting,[x,.276,station],[.073,.077,.099],.008);
    const root:XYZ=[x,.286,station];
    const crown:XYZ=[side*.49,height-.028,towerZ+direction*.054];
    rod(g,f.casting,root,crown,.029,8,.042);
    rod(g,f.alloy,[x-side*.025,.288,station],[side*.464,height-.027,crown[2]],.008,8);
    rod(g,f.rail,[x,.305,station],[x,.311,z+direction*.256],.028,8);
    block(g,f.rail,[x,.237,station],[.066,.036,.058],.004);
  }
  rod(g,f.casting,[side*.49,height-.037,towerZ],[side*.49,height-.009,towerZ],.086,24,.074);
  rod(g,f.rubber,[side*.49,height-.010,towerZ],[side*.49,height+.001,towerZ],.041,18);
  for(let j=0;j<3;j++) {
    const a=tau*j/3;
    const u=side*.49+Math.cos(a)*.061,v=towerZ+Math.sin(a)*.061;
    rod(g,f.dark,[u,height-.010,v],[u,height+.002,v],.009,6);
  }
  // Split cast arms converge on the side sill. Keep the battery service
  // flange accessible along both sides of the central tray.
  const node:XYZ=[side*.698,.274,end*.849];
  rod(g,f.rail,node,[x,.285,z-end*.168],.049,8,.046);
  rod(g,f.casting,node,[x,.296,end*.964],.033,8);
  rod(g,f.alloy,[side*.675,.304,end*.868],[x,.317,z-end*.168],.012,8);
  const railX=side*.526;
  rod(g,f.rail,[x,.304,z+end*.168],[railX,.307,end*1.771],.046,8,.039);
  block(g,f.casting,[railX,.309,end*1.903],[.071,.083,.314],.006);
  for(let j=0;j<4;j++) {
    block(g,f.rail,[railX,.309,end*(1.80+j*.064)],[.076,.088,.011],.002);
  }
  block(g,f.rail,[railX,.313,end*2.047],[.12,.120,.016],.004);
  for(const d of sides) {
    rod(g,f.steel,[railX+d*.047,.346,end*2.025],[railX+d*.047,.346,end*2.049],.009,6);
  }
}

function frame(g:Parent,f:Finish) {
  for(const s of sides) {
    // Boxed rockers with a lower flange, bolt pads and two pressed ribs.
    block(g,f.rail,[s*.703,.247,-.014],[.098,.141,1.774],.008);
    block(g,f.casting,[s*.704,.174,-.014],[.116,.014,1.774],.004);
    for(const d of sides) {
      block(g,f.dark,[s*.752,.246+d*.029,-.014],[.006,.016,1.641],.002);
      block(g,f.alloy,[s*.701+d*.026,.317,-.014],[.011,.005,1.719]);
    }
    for(const station of [-.71,-.235,.235,.71]) {
      const z=station-.0175;
      block(g,f.casting,[s*.703,.212,z],[.106,.065,.073],.007);
      rod(g,f.dark,[s*.755,.197,z],[s*.764,.197,z],.013,6);
      rod(g,f.steel,[s*.705,.166,z],[s*.705,.155,z],.016,6);
    }
    for(const axle of axles) casting(g,f,s,axle);
    // Twin crash beams leave a high-voltage cable slot underneath the rear.
    block(g,f.rail,[0,.316,s*.961],[.96,.073,.088],.008);
    const beam=outline(1.206,.094,.009);
    for(let j=-4;j<=4;j++) hole(beam,j*.116,0,.015);
    mould(g,f.casting,beam,[0,.315,s*2.088+.035],.07,.002);
    for(const dy of [-.031,.031]) {
      block(g,f.rail,[0,.315+dy,s*2.124],[1.169,.011,.006],.002);
    }
  }
  for(const z of [-.594,-.034,.552]) {
    block(g,f.casting,[0,.294,z],[1.331,.01,.092],.003);
    for(const d of sides) block(g,f.rail,[0,.298,z+d*.027],[1.322,.002,.009]);
  }
}

export function buildChassis(k:CabKit) {
  if(k.ride) return;
  const f=finishes(k);
  frame(k.part('chassis'),f);
  const links=k.part('suspension');
  steering(links,f);
  for(const axle of axles) {
    for(const s of sides) suspension(links,f,s,axle);
    brakes(k,f,axle);
  }
}
