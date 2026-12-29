import * as THREE from 'three';
import { box, mesh, rod } from '../vessels/kit';
import type { RoadKit } from './kit';
import {
  axisY, beam, bore, collar, crankRadius, crown, cylinders, deck, firingOffsets, first, pitch, pivot, plate,
  retainerY, rockerArm, rockerX, rockerY, seatFace, shaftRadius, springBase, springHeight, tau, turned,
  valvePairs, valveSteps, valveX, valveZ,
  type Finishes, type Section,
} from './t-engine-geometry';

function pistonHead(parent:THREE.Group,k:RoadKit,f:Finishes) {
  const r=bore/2-.0006;
  // Re-entrant combustion bowl and open skirt, with the gudgeon pin visible
  // between the thrust faces. Keep the oil scraper below the compression rings.
  const land:Section=[[0,.021],[.041,.021],[.047,.017],[.049,.017],[r,.02]];
  // Machine the grooves into the crown. The two thin oil rails straddle a
  // recessed drain channel, and none of the three ring gaps line up.
  for(const [index,y] of [.025,.035,.045].entries()) {
    const h=index===0 ? .0026 : .0014;
    land.push([r,y-h],[r-.003,y-h],[r-.003,y+h],[r,y+h]);
    const profile:Section=[[r-.0029,-h],[r+.0003,-h]];
    if(index===0) profile.push([r+.0003,-.0012],[r-.001,-.0012],[r-.001,.0012],[r+.0003,.0012]);
    profile.push([r+.0003,h],[r-.0029,h],[r-.0029,-h]);
    const ring=turned(parent,k.black,[0,y,0],profile,32,false,tau-.023);
    ring.rotation.y=index*tau/3+.46;
  }
  land.push([r,crown-.002],[r-.002,crown],[.028,crown],[.026,crown-.002]);
  turned(parent,k.alloy,[0,0,0],land,32);
  // At 16.7:1 (Deere 6R 185 specifications), nominal clearance is 72 cc.
  // Allow about 17.8 cc over the crown and 5.9 cc for valve recesses,
  // top land, chamfer and nozzle. The remaining 48.3 cc sets the bowl depth.
  const floor=crown-.0216;
  turned(parent,f.steel,[0,0,0],[
    [.026,crown-.002],[.03,floor+.004],[.026,floor],[.018,floor+.001],[0,floor+.01],
  ],32);
  for(const side of [-1,1]) {
    const skirt=turned(parent,k.alloy,[0,0,0],[
      [.047,-.041],[.051,-.041],[r,-.038],[r,.02],[.047,.019],[.047,-.041],
    ],12,false,2.1);
    skirt.rotation.y=side*Math.PI/2-1.05;
    collar(parent,k.alloy,[0,0,side*.0305],.022,.013,.029,16);
    collar(parent,f.steel,[0,0,side*.046],.016,.009,.004,16);
    collar(parent,k.black,[0,0,side*.0485],.014,.012,.0015,16);
  }
  collar(parent,f.steel,[0,0,0],.013,.009,.09,16);
}

// A pin can turn relative to its bearing. Size the flats of the faceted
// bore for the full swept radius plus a small running clearance.
function journalBore(radius:number,steps:number) {
  return (radius+.000045)/Math.cos(Math.PI/steps);
}

function rocker() {
  // Circular shoes maintain contact with the bridge and pushrod as the
  // arm swings. Include short facets across the working arc of each shoe.
  const toe=[-15,-7.5,0,7.5,15,45,90].map(deg=>{
    const a=deg*Math.PI/180;
    return new THREE.Vector2(rockerArm+.006*Math.sin(a),-.006*Math.cos(a));
  });
  const half=[new THREE.Vector2(.009,-.012),new THREE.Vector2(.017,-.004),...toe,
    new THREE.Vector2(.042,.004),new THREE.Vector2(.009,.012)];
  const body=new THREE.Shape([...half,...half.map(p=>new THREE.Vector2(-p.x,p.y)).reverse()]);
  const bearing=new THREE.Path();
  bearing.absarc(0,0,journalBore(shaftRadius,16),0,tau,true);
  body.holes.push(bearing);
  return new THREE.ExtrudeGeometry(body,{depth:.012,bevelEnabled:false,curveSegments:8}).translate(0,0,-.006);
}

// The service cut shows the paired valves, spring seats and rocker motion.
// Timings and the injection fan illustrate the cycle, not ECU calibration.
export function valveTrain(k:RoadKit,f:Finishes,head:THREE.Group) {
  const gear=pivot(head,0,deck,0);
  const ports=cylinders.length*valvePairs.length;
  const instances=(geometry:THREE.BufferGeometry,material:THREE.Material,count:number)=>{
    const part=new THREE.InstancedMesh(geometry,material,count);
    part.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    gear.add(part);
    return part;
  };
  const valves=valvePairs.map(({radius})=>{
    const profile:Section=[[0,.001],[radius,.001],...seatFace(radius),
      [.006,.006],[.0035,.009],[.0035,retainerY],[.013,retainerY],
      [.013,retainerY+.004],[.005,retainerY+.006],[0,retainerY+.006]];
    return instances(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),valveSteps),k.alloy,cylinders.length*2);
  });
  // Take up lash on the approach ramp. The simplified open interval
  // remains one piston stroke, from one dead centre to the next.
  const ramps=valvePairs.map(({lash,travel})=>{
    const contact=Math.sqrt(lash/travel);
    return (Math.SQRT1_2-contact)/(1-contact);
  });
  const helix=Array.from({length:33},(_,i)=>{
    const a=tau*i/8;
    return new THREE.Vector3(.0105*Math.cos(a),springHeight*i/32,.0105*Math.sin(a));
  });
  const coil=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix),32,.0018,4);
  // Dimension the outside of the wire between the seats, including both ends.
  coil.computeBoundingBox();
  const {min,max}=coil.boundingBox!, span=max.y-min.y;
  coil.translate(0,-min.y,0).scale(1,springHeight/span,1);
  const springs=instances(coil,f.steel,ports*2);
  const bridges=instances(new THREE.BoxGeometry(.018,.008,.052),k.alloy,ports);
  const rockers=instances(rocker(),f.steel,ports);
  const pushrods=instances(new THREE.CylinderGeometry(.004,.004,.076,10),k.alloy,ports);
  const moving=[...valves,springs,bridges,rockers,pushrods];
  const m=new THREE.Matrix4();
  const setLift=(phase:number)=>{
    for(let port=0;port<ports;port++) {
      const i=port>>1, z=cylinders[i], pair=port%2;
      const {side,peak,travel,lash}=valvePairs[pair];
      // Exhaust peaks at 270 degrees, intake at 450. The cam runs at
      // half crank speed. At both TDCs the valve discs clear the crown.
      const cam=(phase+firingOffsets[i]-peak)/2;
      const lobe=Math.max(0,(Math.cos(cam)-ramps[pair])/(1-ramps[pair]));
      // The rocker first takes up cold clearance before moving the pair.
      const stroke=travel*lobe*lobe-lash;
      const lift=Math.max(0,stroke);
      for(let j=0;j<2;j++) {
        const station=z+(j ? valveZ : -valveZ);
        valves[pair].setMatrixAt(2*i+j,m.makeTranslation(side*valveX,-lift,station));
        springs.setMatrixAt(2*port+j,m.makeScale(1,1-lift/springHeight,1).setPosition(side*valveX,springBase,station));
      }
      bridges.setMatrixAt(port,m.makeTranslation(side*valveX,retainerY+.010-lift,z));
      rockers.setMatrixAt(port,m.makeRotationZ(side*Math.asin(stroke/rockerArm)).setPosition(side*rockerX,rockerY,z));
      pushrods.setMatrixAt(port,m.makeTranslation(side*(rockerX+rockerArm),rockerY-.044+stroke,z));
    }
    for(const part of moving) part.instanceMatrix.needsUpdate=true;
  };
  setLift(0);
  // The full stroke fits inside these bounds even if first shown paused.
  for(const part of moving) {
    part.computeBoundingBox();
    part.boundingBox!.expandByScalar(.014);
    part.boundingSphere=part.boundingBox!.getBoundingSphere(new THREE.Sphere());
  }
  let lastPhase=0;
  k.animate(gear,p=>{
    if(!head.visible || p.phase===lastPhase) return;
    setLift(p.phase);
    lastPhase=p.phase;
  });

  // Only one nozzle sprays at a time. A single tapered group can move
  // between injectors, including across the 720-degree wrap while paused.
  const jets=pivot(head,0,deck-.003,0);
  for(let i=0;i<6;i++) {
    const a=i*tau/6;
    rod(jets,k.accent,[0,0,0],[.022*Math.cos(a),-.008,.022*Math.sin(a)],.00035,5,.0018);
  }
  const threshold=Math.cos(.14);
  k.animate(jets,p=>{
    jets.visible=false;
    if(!head.visible || (!p.rpm && !p.phase)) return;
    for(let i=0;i<cylinders.length;i++) {
      const pulse=(Math.cos((p.phase+firingOffsets[i]-.07)/2)-threshold)/(1-threshold);
      if(pulse<=0) continue;
      jets.position.z=cylinders[i];
      jets.scale.setScalar(pulse);
      jets.visible=true;
      break;
    }
  });
}

function connectingRod(parent:THREE.Group,k:RoadKit,f:Finishes) {
  // Keep the bevel, split cap and bolts outside both bearing bores.
  const bar:Section=[
    [-.024,.031],[-.015,.054],[-.01,beam-.033],[-.015,beam-.015],
    [.015,beam-.015],[.01,beam-.033],[.015,.054],[.024,.031],
  ];
  mesh(parent,f.steel,plate(bar,.011,.001));
  for(const side of [-1,1]) {
    box(parent,k.alloy,[side*.0125,beam/2+.01,0],[.005,beam-.057,.023],[0,0,side*.037]);
    const x=side*.0365;
    box(parent,f.steel,[x,-.006,0],[.013,.025,.036]);
    box(parent,k.black,[x,-.005,0],[.014,.0012,.037]);
    rod(parent,k.alloy,[x,-.028,0],[x,-.018,0],.009,6);
    rod(parent,k.alloy,[x,.005,0],[x,.01,0],.007,6);
  }
  collar(parent,f.steel,[0,0,0],.04,.029,.042,24);
  collar(parent,k.alloy,[0,0,0],.029,journalBore(.027,24),.045,24);
  collar(parent,k.alloy,[0,beam,0],.02,journalBore(.013,18),.031,18);
}

function flywheel(shaft:THREE.Group,k:RoadKit,f:Finishes) {
  rod(shaft,f.steel,[0,0,-.617],[0,0,-.583],.034,24);
  // Separate the turned hub and rim from the drilled web. Both sides of
  // each lightening hole now expose the same bore when the shaft turns.
  const circle=(r:number)=>Array.from({length:56},(_,i)=>
    new THREE.Vector2(r*Math.cos(tau*i/56),r*Math.sin(tau*i/56)));
  const web=new THREE.Shape(circle(.16));
  web.holes.push(new THREE.Path(circle(.072).reverse()));
  turned(shaft,f.steel,[0,0,-.551],[
    [.017,-.035],[.058,-.035],[.068,-.021],[.072,-.021],[.072,.016],
    [.069,.029],[.017,.029],[.017,-.035],
  ],56,true);
  turned(shaft,f.steel,[0,0,-.551],[
    [.16,-.021],[.165,-.021],[.175,-.035],[.204,-.035],
    [.21,-.03],[.21,.023],[.202,.032],[.162,.032],
    [.16,.016],[.16,-.021],
  ],56,true);
  collar(shaft,k.alloy,[0,0,-.545],.216,.209,.023,56);
  collar(shaft,k.alloy,[0,0,-.518],.201,.166,.004,56);
  collar(shaft,k.alloy,[0,0,-.517],.041,.019,.014,24);
  collar(shaft,f.bronze,[0,0,-.518],.019,.012,.012,24);
  for(let i=0;i<120;i++) {
    const a=tau*i/120;
    box(shaft,f.steel,[.218*Math.cos(a),.218*Math.sin(a),-.545],[.009,.006,.021],[0,0,a]);
  }
  for(let i=0;i<10;i++) {
    const c=Math.cos(i*tau/10),s=Math.sin(i*tau/10);
    rod(shaft,k.alloy,[.056*c,.056*s,-.524],[.056*c,.056*s,-.513],.009,6);
    const hole=new THREE.Path();
    hole.absarc(.125*c,.125*s,.019,0,tau,true);
    web.holes.push(hole);
    rod(shaft,k.alloy,[.056*c,.056*s,-.591],[.056*c,.056*s,-.581],.009,6);
  }
  mesh(shaft,f.steel,new THREE.ExtrudeGeometry(web,{
    depth:.037,bevelEnabled:false,curveSegments:10,
  })).position.z=-.572;
}

export function drive(k:RoadKit,f:Finishes) {
  const shaft=pivot(k.part('crank'),0,axisY,0);
  k.motion(shaft,'crank',1,[0,0,1]);
  if(k.ride) {
    rod(shaft,f.steel,[0,0,-.592],[0,0,-.51],.216,16);
    return;
  }
  const moving=k.part('pistons');
  const counterweight=plate([
    [-.064,-.074],[-.047,-.031],[-.032,.07],[-.024,.083],[0,.093],
    [.024,.083],[.032,.07],[.047,-.031],[.064,-.074],
    [.048,-.086],[.023,-.096],[0,-.099],[-.023,-.096],[-.048,-.086],
  ],.019,.002);
  for(let i=0;i<=6;i++) {
    const z=first+pitch*i;
    rod(shaft,k.alloy,[0,0,z-.026],[0,0,z+.026],.035,24);
  }
  rod(shaft,f.steel,[0,0,-1.556],[0,0,first-.024],.032,20);
  collar(shaft,k.alloy,[0,0,-1.506],.039,.031,.008,24);
  box(shaft,k.alloy,[0,.031,-1.533],[.011,.007,.042]);
  rod(shaft,k.alloy,[0,0,-1.56],[0,0,-1.555],.021,24);
  rod(shaft,f.steel,[0,0,-1.566],[0,0,-1.559],.013,6);
  flywheel(shaft,k,f);
  // Firing TDCs are 120 degrees apart over two revolutions. The web, pin,
  // big end and sliding piston all use the same phase, even when scrubbing.
  for(const [i,z] of cylinders.entries()) {
    const offset=firingOffsets[i];
    const web=pivot(shaft,0,0,z);
    web.rotation.z=offset;
    rod(web,k.alloy,[0,crankRadius,-.026],[0,crankRadius,.026],.027,24);
    for(const side of [-1,1]) {
      mesh(web,f.steel,counterweight).position.z=side*.035;
      rod(web,k.alloy,[0,crankRadius,side*.044],[0,crankRadius,side*.046],.02,16);
      rod(web,k.black,[.012,crankRadius,side*.045],[.012,crankRadius,side*.0463],.004,8);
    }
  }
  // Mirror cylinders share crank angles, but fire a revolution apart.
  // Batch each pair on a single linkage. Its small end is the piston pin,
  // so levelling the crown is the only further transform required.
  for(let i=0;i<cylinders.length/2;i++) {
    const offset=firingOffsets[i];
    const link=pivot(moving,0,axisY,0);
    const piston=pivot(link,0,beam,0);
    for(const z of [cylinders[i],cylinders[cylinders.length-1-i]]) {
      connectingRod(pivot(link,0,0,z),k,f);
      pistonHead(pivot(piston,0,0,z),k,f);
    }
    const setLink=(phase:number)=>{
      const x=-crankRadius*Math.sin(phase+offset);
      link.position.set(x,axisY+crankRadius*Math.cos(phase+offset),0);
      link.rotation.z=Math.asin(x/beam);
    };
    setLink(0);
    piston.rotation.z=-link.rotation.z;
    k.animate(link,p=>setLink(p.phase));
    k.animate(piston,()=>{piston.rotation.z=-link.rotation.z;});
  }
}
