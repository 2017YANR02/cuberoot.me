import * as THREE from 'three';
import { axles, reductionRatio, type CabKit, type XYZ } from './kit';
import { gear, hairpin, pitch, tau, turn } from './drive-machining';

// The US certification (TTSLV00.0L1A pp. 2–3) lists a single three-phase
// permanent-magnet motor and front regeneration. The internal dimensions,
// tooth counts and winding layout below illustrate the power path.
const front=axles[0];
const motorY=.432, motorZ=-1.24, motorX=-.2;
const polePairs=4, slotCount=polePairs*6;
const inputTeeth=18, intermediateTeeth=54, pinionTeeth=18;
const outputTeeth=Math.round(reductionRatio*inputTeeth*pinionTeeth/intermediateTeeth);
const sides=[-1,1] as const;

function mesh(parent:THREE.Group,geometry:THREE.BufferGeometry,material:THREE.Material,x=0,y=0,z=0) {
  const object=new THREE.Mesh(geometry,material);
  object.position.set(x,y,z);
  parent.add(object);
  return object;
}

function group(parent:THREE.Group,x:number,y:number,z:number) {
  const part=new THREE.Group();
  part.position.set(x,y,z);
  parent.add(part);
  return part;
}

function box(parent:THREE.Group,material:THREE.Material,size:XYZ,x:number,y:number,z:number) {
  return mesh(parent,new THREE.BoxGeometry(...size),material,x,y,z);
}

function radial(parent:THREE.Group,material:THREE.Material,size:XYZ,x:number,r:number,angle:number) {
  const b=box(parent,material,size,x,r*Math.cos(angle),r*Math.sin(angle));
  b.rotation.x=angle;
  return b;
}

// Short sleeves, shims, ball races and machine-finished edges.
function ring(parent:THREE.Group,material:THREE.Material,x:number,inner:number,outer:number,width:number,n=32) {
  const h=width/2;
  const section=turn([[-h,inner],[-h,outer],[h,outer],[h,inner],[-h,inner]],n);
  return mesh(parent,section,material,x);
}

function metals(k:CabKit) {
  const finish=(color:number,metalness:number,roughness:number) =>
    new THREE.MeshStandardMaterial({color,metalness,roughness});
  return {
    casting:finish(0x87959e,.71,.41), steel:finish(0x455563,.79,.31),
    polished:finish(0xd9e2e7,.85,.23), enamel:finish(0xc75721,.64,.24),
    copper:finish(0xf59b51,.76,.29), ceramic:finish(0xe0d9c5,.19,.46),
    magneticA:finish(0x3a87aa,.48,.29), magneticB:finish(0xc7513b,.45,.3),
    black:k.black, rubber:k.rubber, alloy:k.alloy,
  };
}
type Metals=ReturnType<typeof metals>;

function bolts(parent:THREE.Group,m:Metals,x:number,r:number,count:number,radius=.004,
  start=0,span=tau,side=1) {
  const head=new THREE.CylinderGeometry(radius,radius,.004,6).rotateZ(-Math.PI/2);
  const recess=new THREE.CylinderGeometry(radius*.47,radius*.47,.0007,6).rotateZ(-Math.PI/2);
  for (let i=0;i<count;i++) {
    const a=start+span*i/count, y=r*Math.cos(a), z=r*Math.sin(a);
    mesh(parent,head,m.polished,x,y,z).rotation.x=a;
    mesh(parent,recess,m.steel,x+side*.0021,y,z).rotation.x=a;
  }
}

function bearing(parent:THREE.Group,m:Metals,x:number,side:number) {
  ring(parent,m.steel,x,.015,.032,.013);
  ring(parent,m.polished,x,.015,.019,.016);
  ring(parent,m.polished,x,.028,.033,.016);
  const ball=new THREE.SphereGeometry(.00365,8,5);
  for (let i=0;i<12;i++) {
    const a=tau*i/12;
    mesh(parent,ball,m.alloy,x+side*.005,.0237*Math.cos(a),.0237*Math.sin(a));
  }
}

function stator(k:CabKit,m:Metals) {
  const s=group(k.part('motor'),motorX,motorY,motorZ);
  const slot=tau/slotCount, first=1.5*slot, span=16*slot;
  // The core and outer shell have different cut planes. This exposes the
  // enamelled bars, tooth shoes and cooling jacket from the same view.
  mesh(s,turn([[-.112,.098],[-.112,.109],[.112,.109],[.112,.098],[-.112,.098]],
    48,first,span),m.steel);
  const casingStart=first+3*slot, casingSpan=span-5*slot;
  mesh(s,turn([[-.148,.107],[-.148,.119],[-.136,.123],[-.131,.123],[-.127,.116],
    [.127,.116],[.131,.123],[.136,.123],[.148,.119],[.148,.107],[-.148,.107]],
    36,casingStart,casingSpan),m.casting);
  for (const angle of [casingStart,casingStart+casingSpan])
    radial(s,m.polished,[.291,.011,.0014],0,.1125,angle);
  for (const angle of [first,first+span])
    radial(s,m.casting,[.224,.011,.001],0,.1035,angle);
  for (let i=0;i<=16;i++) {
    const a=casingStart+casingSpan*i/16;
    radial(s,m.casting,[.264,.009,.004],0,.12,a);
  }
  const laminations=turn([[-.0006,.1088],[-.0006,.1096],[.0006,.1096],[.0006,.1088]],36,first,span);
  for (let i=-10;i<=10;i++) mesh(s,laminations,m.black,i*.0105);

  const loop=hairpin();
  // A+, C-, B+, A-, C+, B-. Opposite sides of a coil have opposite
  // polarity. Six shared materials suffice for all four pole pairs.
  const winding=Array.from({length:6},(_,i)=>({
    material:m.copper.clone(), phase:polePairs*(first+(i+.5)*slot),
  }));
  for (let i=0;i<16;i++) {
    const a=first+(i+.5)*slot;
    radial(s,m.steel,[.224,.034,.007],0,.083,a);
    radial(s,m.casting,[.224,.006,.015],0,.064,a);
    for (let j=0;j<5;j++) {
      const r=.071+j*.00595;
      mesh(s,loop,j%2 ? m.enamel : winding[i%6].material,0,r*Math.cos(a),r*Math.sin(a)).rotation.x=a;
    }
  }
  for (const side of sides) {
    // A radial cut through both aluminum end bells gives a clear line of
    // sight to the rotor and leaves the bearing pockets attached.
    const x=side*.139;
    mesh(s,turn([[-.006,.031],[-.006,.112],[.006,.112],[.006,.031],[-.006,.031]],42,first,span),m.casting,x);
    for (let i=0;i<=8;i++) {
      const a=first+span*i/8;
      radial(s,m.alloy,[.006,.074,.0054],x+side*.008,.074,a);
      radial(s,m.casting,[.028,.017,.014],x,.112,a);
    }
    bolts(s,m,x+side*.016,.111,9,.005,first,span*9/8,side);
    bearing(s,m,side*.15,side);
    ring(s,m.casting,side*.143,.032,.039,.017);
  }

  // Three insulated feedthroughs meet the inverter at y=.56 m.
  box(s,m.steel,[.134,.015,.047],.048,.113,0);
  for (let i=0;i<3;i++) {
    const x=.003+.045*i;
    mesh(s,new THREE.CylinderGeometry(.014,.014,.009,16),m.ceramic,x,.1235,0);
    mesh(s,new THREE.CylinderGeometry(.007,.007,.007,16),m.copper,x,.1245,0);
    const a=.42+.12*i;
    const cable=new THREE.CatmullRomCurve3([
      new THREE.Vector3(x,.113,0),new THREE.Vector3(x,.111,.022),
      new THREE.Vector3(x,.111*Math.cos(a),.111*Math.sin(a)),
    ]);
    mesh(s,new THREE.TubeGeometry(cable,7,.0045,8),m.enamel);
  }

  // Educational overlay only. The current vector is phase-locked to the
  // rotating magnetic poles, so it reverses correctly under reverse drive.
  const positive=new THREE.Color(0xff801a), negative=new THREE.Color(0x39aaff);
  let active=false;
  return (wheelAngleRadians:number,enabled:boolean,regenerating=false) => {
    if (!active && !enabled) return;
    active=enabled;
    const angle=wheelAngleRadians*reductionRatio*polePairs;
    for (const {material,phase} of winding) {
      // Under regeneration the wheels continue in the same direction.
      // Reverse torque by reversing the torque-producing current instead.
      const current=enabled ? Math.cos(angle-phase)*(regenerating?-1:1) : 0;
      material.emissive.copy(current>0 ? positive : negative).multiplyScalar(.69*Math.abs(current));
    }
  };
}

function rotor(k:CabKit,m:Metals) {
  const r=group(k.part('rotor'),motorX,motorY,motorZ);
  k.motion(r,'rotor',reductionRatio);
  mesh(r,turn([[-.179,0],[-.179,.011],[-.174,.015],[-.125,.015],[-.119,.02],[.119,.02],
    [.125,.015],[.201,.015],[.201,0]],36),m.polished);
  mesh(r,turn([[-.114,.018],[-.114,.054],[-.11,.058],[.11,.058],[.114,.054],
    [.114,.018],[-.114,.018]],64),m.steel);
  // The two packet faces expose a V-shaped pair of magnets per pole.
  for (let i=0;i<2*polePairs;i++) {
    const theta=i*Math.PI/polePairs;
    for (const side of sides) {
      for (const wing of sides) {
        const a=theta+wing*.2, x=side*.1144;
        const magnet=i%2 ? m.magneticA : m.magneticB;
        radial(r,m.black,[.001,.008,.0168],x,.043,a).rotation.x+=wing*.53;
        radial(r,magnet,[.0012,.006,.015],x+side*.0005,.043,a).rotation.x+=wing*.53;
      }
      radial(r,m.casting,[.103,.0014,.027],side*.055,.0568,theta+side*.023);
      radial(r,m.black,[.104,.001,.002],side*.055,.0579,theta+side*.023);
    }
  }
  for (let i=-2;i<=2;i++) ring(r,m.black,i*.035,.0579,.0586,.001,48);
  for (const side of sides) {
    ring(r,m.alloy,side*.115,.019,.033,.005);
    bolts(r,m,side*.119,.026,8,.003,0,tau,side);
    ring(r,m.steel,side*.122,.015,.021,.005);
  }
  for (let i=0;i<12;i++) radial(r,m.casting,[.015,.0018,.002],.192,.015,tau*i/12);
}

// The direction of the intermediate shaft is determined by the intersection
// of both centre-distance circles. This keeps both tooth engagements exact.
function layShaft() {
  const a=pitch(inputTeeth)+pitch(intermediateTeeth);
  const b=pitch(pinionTeeth)+pitch(outputTeeth);
  const dy=front.radius-motorY, dz=front.z-motorZ, d=Math.hypot(dy,dz);
  const u=(d*d+a*a-b*b)/(2*d), v=Math.sqrt(a*a-u*u);
  return {y:motorY+(u*dy+v*dz)/d,z:motorZ+(u*dz-v*dy)/d};
}

function reduction(k:CabKit,m:Metals) {
  const g=k.part('gears'), b=layShaft();
  const a1=Math.atan2(b.z-motorZ,b.y-motorY);
  const a2=Math.atan2(front.z-b.z,front.radius-b.y);
  const input=group(g,0,motorY,motorZ);
  const counter=group(g,0,b.y,b.z);
  const output=group(g,0,front.radius,front.z);
  k.motion(input,'rotor',reductionRatio);
  k.motion(counter,'gear',-reductionRatio*inputTeeth/intermediateTeeth);
  k.motion(output,'output',1);
  // A tooth on the driving wheel faces the centre of a gap on its mate.
  mesh(input,gear(inputTeeth,.033,.014,a1),m.polished,.018);
  mesh(counter,gear(intermediateTeeth,.029,.022,a1+Math.PI+Math.PI/intermediateTeeth),m.alloy,.018);
  mesh(counter,gear(pinionTeeth,.034,.014,a2),m.polished,.089);
  mesh(output,gear(outputTeeth,.03,.041,a2+Math.PI+Math.PI/outputTeeth),m.alloy,.089);
  ring(input,m.steel,.028,0,.014,.064);
  ring(counter,m.steel,.061,0,.014,.158);
  ring(counter,m.casting,.018,.013,.024,.036);
  ring(counter,m.polished,.053,.013,.017,.031);
  ring(output,m.steel,.089,.036,.045,.036);
  bolts(output,m,.1055,.0455,8,.004);
  bolts(output,m,.072,.0455,8,.004,0,tau,-1);

  // Both gear envelopes share a tangent along the bottom of the oil sump.
  // Two independent cylinders here would cut into one another's teeth.
  const c={y:front.radius,z:front.z};
  const tangent=a2+tau-Math.acos((.087-.105)/Math.hypot(c.y-b.y,c.z-b.z));
  const lip=group(g,.106,0,0);
  const web=(base:THREE.Group,from:typeof b,to:typeof b,width:number,thickness:number) => {
    const dy=to.y-from.y, dz=to.z-from.z;
    const bar=box(base,m.casting,[width,Math.hypot(dy,dz),thickness],0,(from.y+to.y)/2,(from.z+to.z)/2);
    bar.rotation.x=Math.atan2(dz,dy);
  };
  const foot=(axis:typeof b,r:number) => ({
    y:axis.y+r*Math.cos(tangent), z:axis.z+r*Math.sin(tangent),
  });
  web(lip,foot(b,.084),foot(c,.102),.274,.006);
  for (const [y,z,r,start,end] of [
    [b.y,b.z,.087,1.97,tangent],[c.y,c.z,.105,tangent,4.31],
  ]) {
    const base=group(lip,0,y,z);
    const h=.137, span=end-start;
    mesh(base,turn([[-h,r-.006],[-h,r+.003],[-h+.007,r+.003],[-h+.007,r],
      [h-.007,r],[h-.007,r+.003],[h,r+.003],[h,r-.006],[-h,r-.006]],20,start,span),m.casting);
    for (let i=0;i<5;i++) radial(base,m.alloy,[2*h,.006,.004],0,r,start+i*span/4);
    for (const side of sides) bolts(base,m,side*(h+.0015),r-.001,5,.004,start,span*1.25,side);
  }
  for (const [x,y,z,side] of [[.052,motorY,motorZ,1],[-.022,b.y,b.z,-1],[.129,b.y,b.z,1]]) {
    const race=group(g,x,y,z);
    bearing(race,m,0,side);
    ring(race,m.casting,0,.033,.037,.016);
    const support=group(g,x,0,0);
    if (x===.052) {
      // Route around the intermediate shaft rather than through its collar.
      const elbow={y:b.y,z:b.z+.066};
      web(support,{y:y-.027,z:z+.022},elbow,.01,.015);
      web(support,elbow,{y:b.y-.055,z:b.z+.061},.01,.015);
    } else web(support,foot(b,.035),foot(b,.084),.01,.018);
  }
  for (const x of [-.021,.243]) {
    const end=group(g,x,c.y,c.z);
    ring(end,m.casting,0,.015,.026,.016);
    ring(end,m.steel,0,.014,.019,.019);
    const footEnd=foot(c,.102);
    web(group(g,x,0,0),foot(c,.023),footEnd,.012,.018);
  }
  differential(output,m);
}

function differential(output:THREE.Group,m:Metals) {
  const carrier=group(output,.159,0,0);
  for (const side of sides) {
    ring(carrier,m.casting,.054*side,.023,.048,.013);
    ring(carrier,m.polished,.062*side,.017,.027,.009);
    ring(carrier,m.steel,.068*side,.015,.022,.006);
    ring(carrier,m.steel,.025*side,0,.016,.048);
  }
  // Open carrier. In straight-line motion the spider gears simply orbit
  // with the differential cage, and both outboard shafts run at wheel speed.
  for (let i=0;i<4;i++) {
    const a=i*Math.PI/2;
    const bevel=group(carrier,0,0,0);
    bevel.rotation.z=a;
    ring(bevel,m.steel,.026,.007,.019,.015,24);
    mesh(bevel,new THREE.CylinderGeometry(.031,.017,.014,20).rotateZ(-Math.PI/2),m.alloy,.024);
    for (let j=0;j<12;j++) {
      const theta=tau*j/12+(i%2)*Math.PI/12;
      const tooth=group(bevel,0,0,0);
      tooth.rotation.x=theta;
      box(tooth,m.polished,[.018,.0035,.005],.024,.024,0).rotation.z=Math.PI/4;
    }
    radial(carrier,m.casting,[.098,.01,.012],0,.043,a+Math.PI/4);
  }
  mesh(carrier,new THREE.CylinderGeometry(.007,.007,.097,16),m.steel);
}

function halfShafts(k:CabKit,m:Metals) {
  const axle=group(k.part('shafts'),0,front.radius,front.z);
  k.motion(axle,'axle',1);
  // The left shaft passes below the motor. Separate splined joints align
  // with the differential side gears and the two front wheel bearings.
  ring(axle,m.steel,-.151,0,.014,.478);
  ring(axle,m.steel,.253,0,.014,.052);
  for (const side of sides) {
    const end=group(axle,0,0,0);
    if (side===-1) end.rotation.y=Math.PI;
    const start=side===-1 ? .385 : .262;
    mesh(end,turn([[start,0],[start,.022],[start+.008,.038],[start+.048,.038],[start+.049,.015],
      [.584,.015],[.584,.038],[.607,.044],[.628,.045],[.64,.033],[.642,.023],[.665,.023],[.665,0]],24),m.casting);
    ring(end,m.polished,start+.024,.0378,.039,.011,24);
    // Flexible concertina CV boots with retaining clamps on both ends.
    for (const [x,d] of [[start+.046,1],[.595,-1]]) {
      const boot=group(end,x,0,0);
      if (d<0) boot.rotation.y=Math.PI;
      const section:[number,number][]=[[0,.014],[0,.041],[.008,.041]];
      for (let i=0;i<5;i++) {
        const u=.008+i*.013, r=.038-i*.0037;
        section.push([u+.003,r-.004],[u+.007,r+.005],[u+.01,r+.005]);
      }
      section.push([.075,.019],[.085,.019],[.085,.014]);
      mesh(boot,turn(section,24),m.rubber);
      ring(boot,m.polished,.004,.0408,.042,.005,24);
      ring(boot,m.polished,.08,.0189,.02,.005,24);
    }
    for (let i=0;i<16;i++) radial(end,m.steel,[.021,.002,.003],.654,.023,tau*i/16);
    ring(end,m.black,.656,.023,.025,.003,24);
  }
}

export function buildDrive(k:CabKit) {
  if (k.ride) return;
  const m=metals(k);
  const field=stator(k,m);
  rotor(k,m);
  reduction(k,m);
  halfShafts(k,m);
  return field;
}
