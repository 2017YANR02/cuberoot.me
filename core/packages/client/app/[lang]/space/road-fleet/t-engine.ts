import * as THREE from 'three';
import { box, mesh, ring, rod } from '../vessels/kit';
import type { RoadKit } from './kit';
import { induction } from './t-engine-air';
import { cooling } from './t-engine-cooling';
import { drive, valveTrain } from './t-engine-drive';
import {
  axisY, bore, collar, cylinders, deck, finishes, first, middle, pipe, pitch, plate, rockerX, rockerY,
  seatFace, seatRadius, shaftRadius, tau, turned, valvePairs, valveSteps, valveX, valveZ,
  type Finishes, type Section,
} from './t-engine-geometry';

function cutaway(block:THREE.Group,k:RoadKit,f:Finishes) {
  // A continuous deck machined with six through-bores. Leave the left side of
  // the water jacket and the crankcase open in the workshop model.
  const face=new THREE.Shape();
  face.moveTo(-.136,-.443);
  face.lineTo(.136,-.443);
  face.lineTo(.136,.443);
  face.lineTo(-.136,.443);
  face.closePath();
  for(const z of cylinders) {
    const hole=new THREE.Path();
    hole.absarc(0,middle-z,bore/2,0,tau,true);
    face.holes.push(hole);
  }
  const gasket=mesh(block,f.steel,new THREE.ExtrudeGeometry(face,{
    depth:.012,bevelEnabled:false,curveSegments:16,
  }));
  gasket.rotation.x=-Math.PI/2;
  gasket.position.set(0,deck-.012,middle);
  for(const z of cylinders) {
    const r=bore/2;
    turned(block,k.alloy,[0,deck-.012,z],[
      [r,-.208],[.059,-.208],[.061,-.202],[.061,-.02],[.065,-.017],[.065,0],[r,0],[r,-.208],
    ],18,false,Math.PI);
    for(const sign of [-1,1]) {
      box(block,f.bronze,[0,deck-.116,z+sign*.057],[.002,.208,.0075]);
      rod(block,f.steel,[sign*.076,deck-.016,z],[sign*.076,deck+.0004,z],.006,8);
    }
    collar(block,k.alloy,[0,deck-.004,z],.064,r,.009,32,false);
    collar(block,f.steel,[0,deck-.215,z],.062,r,.012,28,false);
    for(const x of [-.106,.106]) {
      for(const dz of [-.044,.044]) {
        rod(block,k.alloy,[x,deck-.004,z+dz],[x,deck+.0003,z+dz],.012,12);
        rod(block,k.black,[x,deck-.004,z+dz],[x,deck+.0006,z+dz],.008,12);
      }
      box(block,k.black,[x,deck,z],[.012,.0007,.034]);
    }
  }
  const flange=plate([[-.141,.94],[-.119,.975],[-.117,1.078],[-.14,1.122],
    [-.151,1.122],[-.154,1.101],[-.146,1.065],[-.146,.99],[-.154,.957],[-.154,.94]],.029,.002);
  for(let j=0;j<=6;j++) {
    const z=first+j*pitch;
    mesh(block,k.paint,flange).position.z=z;
    for(const y of [.955,1.098]) {
      rod(block,k.alloy,[-.165,y,z],[-.15,y,z],.011,6);
      rod(block,k.black,[-.166,y,z],[-.164,y,z],.005,6);
    }
    for(const y of [1.157,1.315]) {
      rod(block,f.green,[-.152,y,z],[-.118,y,z],.019,12);
      rod(block,f.steel,[-.16,y,z],[-.15,y,z],.012,6);
    }
    collar(block,f.green,[0,axisY,z],.057,.036,.034,20);
    for(const side of [-1,1]) {
      const x=side*.13;
      box(block,k.paint,[x,1.119,z],[.026,.452,.019]);
      box(block,k.paint,[side*.091,axisY,z],[.095,.057,.026]);
      box(block,f.green,[x,.967,z],[.043,.114,.032]);
      rod(block,f.steel,[x,.894,z],[x,.927,z],.012,6);
      box(block,f.green,[x,1.31,z],[.036,.075,.036]);
      rod(block,k.alloy,[x,1.327,z],[x,1.34,z],.011,6);
    }
  }
  for(const x of [-.131,.131]) {
    box(block,k.paint,[x,1.131,middle],[.027,.018,.886]);
    box(block,k.paint,[x,1.335,middle],[.034,.021,.886]);
  }
}

function starter(block:THREE.Group,k:RoadKit,f:Finishes) {
  // Starter motor and smaller solenoid alongside the ring gear.
  const x=.224,y=.951;
  rod(block,k.black,[x,y,-.931],[x,y,-.675],.065,24);
  rod(block,f.steel,[x,y,-.68],[x,y,-.597],.071,24,.043);
  rod(block,f.steel,[x,y,-.95],[x,y,-.923],.061,24,.068);
  rod(block,f.steel,[x,1.035,-.884],[x,1.035,-.692],.037,16);
  for(const z of [-.918,-.7]) {
    collar(block,k.alloy,[x,y,z],.068,.064,.011,24);
    box(block,f.green,[.158,y,z],[.093,.09,.04]);
  }
  for(const side of [-1,1]) {
    rod(block,k.alloy,[x+.046,y+side*.046,-.94],[x+.046,y+side*.046,-.665],.005,8);
    rod(block,f.bronze,[x+side*.017,1.035,-.897],[x+side*.017,1.035,-.879],.008,6);
  }
  pipe(block,k.black,[[x,1.035,-.892],[.243,1.032,-1.017],[.233,1.052,-1.25],
    [.204,1.103,-1.335],[.204,1.201,-1.399]],.01,true,f.bronze);
}

function crankcase(k:RoadKit,f:Finishes) {
  const block=k.part('block');
  const pan=plate([
    [-.145,.906],[-.141,.862],[-.108,.798],[-.088,.785],
    [.088,.785],[.108,.798],[.141,.862],[.145,.906],
  ],.876,.005);
  mesh(block,f.green,pan).position.z=middle;
  box(block,k.paint,[0,.907,middle],[.324,.022,.895]);
  box(block,k.black,[0,.896,middle],[.315,.004,.887]);
  if(k.ride) {
    box(block,k.paint,[0,1.135,middle],[.285,.442,.886]);
  } else {
    cutaway(block,k,f);
    starter(block,k,f);
    box(block,k.paint,[.127,1.124,middle],[.023,.418,.867]);
    for(const z of [-1.475,-.602]) {
      box(block,k.paint,[0,1.24,z],[.27,.198,.018]);
      collar(block,k.paint,[0,axisY,z],.114,.036,.015,24);
      const sign=z<middle ? -1 : 1;
      collar(block,f.steel,[0,axisY,z+sign*.008],.059,.036,.006,20);
      for(let j=0;j<8;j++) {
        const x=.093*Math.cos(tau*j/8),y=axisY+.093*Math.sin(tau*j/8);
        rod(block,k.alloy,[x,y,z+sign*.007],[x,y,z+sign*.014],.008,6);
      }
    }
    for(const x of [-.092,-.046,0,.046,.092]) box(block,k.paint,[x,.792,middle],[.011,.032,.832]);
    for(let i=0;i<=12;i++) {
      const z=first+i*pitch/2;
      for(const x of [-.151,.151]) rod(block,k.alloy,[x,.916,z],[x,.926,z],.008,6);
    }
    rod(block,f.bronze,[0,.77,-.69],[0,.79,-.69],.017,6);
  }
  for(const side of [-1,1]) {
    box(block,k.paint,[side*.194,.855,-.627],[.161,.05,.059],[0,0,-side*.43]);
    box(block,f.green,[side*.244,.797,-.622],[.09,.064,.08]);
    box(block,k.paint,[side*.188,.814,-1.564],[.069,.054,.349],[-.139,-side*.389,0]);
    if(!k.ride) for(const z of [-1.71,-.62]) {
      rod(block,f.steel,[side*.244,.792,z],[side*.244,.85,z],.012,8);
      rod(block,k.alloy,[side*.244,.848,z],[side*.244,.86,z],.018,6);
    }
    if(!k.ride) for(const z of cylinders) {
      box(block,k.paint,[side*.131,.851,z],[.019,.095,.019],[0,0,-side*.47]);
      if(side>0) for(const y of [1.061,1.223]) {
        rod(block,f.green,[.136,y,z],[.154,y,z],.035,16);
        rod(block,f.steel,[.153,y,z],[.156,y,z],.029,16);
      }
    }
  }
  // Twin spin-on filters and the service dipstick on the accessory end.
  box(block,k.paint,[-.199,1.09,-1.38],[.148,.065,.242]);
  for(const z of [-1.439,-1.321]) {
    rod(block,f.steel,[-.233,1.044,z],[-.233,1.083,z],.056,12);
    rod(block,k.black,[-.233,.887,z],[-.233,1.05,z],.052,k.ride ? 10 : 24);
    if(!k.ride) {
      rod(block,k.alloy,[-.233,.907,z],[-.233,.954,z],.0525,24);
      rod(block,k.accent,[-.233,.961,z],[-.233,.966,z],.0525,24);
      rod(block,k.black,[-.233,.878,z],[-.233,.888,z],.021,6);
    }
  }
  pipe(block,f.steel,[[.138,.936,-.737],[.192,.99,-.725],[.199,1.126,-.734],[.22,1.184,-.72]],.008,!k.ride);
  ring(block,k.accent,[.22,1.207,-.72],.024,.007,[0,Math.PI/2,0],k.ride ? 8 : 20);
}

function ports(k:RoadKit,f:Finishes,head:THREE.Group,z:number,{side,radius}:typeof valvePairs[number]) {
  const x=.14*side;
  rod(head,f.green,[x,1.406,z],[x*1.035,1.406,z],.034,16);
  rod(head,k.black,[x,1.406,z],[x*1.039,1.406,z],.026,16);
  for(const dz of [-.042,.042]) {
    rod(head,f.steel,[x,1.405,z+dz],[x*1.027,1.405,z+dz],.009,6);
    rod(head,k.black,[x,1.405,z+dz],[x*1.03,1.405,z+dz],.005,6);
  }
  for(const dz of [-valveZ,valveZ]) {
    // Match the valve's taper and polygon phase. The outer wall is already
    // the machined bore of the casting, so only the exposed faces are drawn.
    const [lip,throat]=seatFace(radius);
    turned(head,k.black,[side*valveX,deck,z+dz],[
      [seatRadius,.005],[throat[0],.005],throat,lip,[radius+.00025,0],[seatRadius,0],
    ],valveSteps);
    collar(head,f.bronze,[side*valveX,deck+.09,z+dz],.007,.004,.016,8,false);
  }
}

function cylinderHead(k:RoadKit,f:Finishes) {
  const head=k.part('head');
  const outline:Section=[
    [-.117,1.481],[-.113,1.526],[-.081,1.56],[.083,1.56],[.112,1.535],[.118,1.481],
  ];
  if(k.ride) {
    box(head,k.paint,[0,deck+.054,middle],[.281,.107,.882]);
    box(head,f.green,[0,deck+.108,middle],[.299,.018,.9]);
    box(head,k.rubber,[0,deck+.12,middle],[.262,.008,.878]);
    mesh(head,k.black,plate(outline,.851,.006)).position.z=middle;
  } else {
    // Remove the side walls between cast ribs, retaining the cover roof,
    // shaft supports and both end sections around the moving rocker gear.
    const base=new THREE.Shape();
    base.moveTo(-.14,-.441);
    base.lineTo(.14,-.441);
    base.lineTo(.14,.441);
    base.lineTo(-.14,.441);
    base.closePath();
    for(const z of cylinders) for(const x of [-valveX,valveX]) for(const dz of [-valveZ,valveZ]) {
      const seat=new THREE.Path();
      seat.absarc(x,middle-z-dz,seatRadius,0,tau,true);
      base.holes.push(seat);
    }
    const casting=mesh(head,k.paint,new THREE.ExtrudeGeometry(base,{depth:.0825,bevelEnabled:false,curveSegments:valveSteps/2}));
    casting.rotation.x=-Math.PI/2;
    casting.position.set(0,deck,middle);
    box(head,f.green,[0,deck+.0825,middle],[.299,.003,.9]);
    mesh(head,k.black,plate([[-.098,1.538],[-.081,1.56],[.083,1.56],[.101,1.538]],.85,.004)).position.z=middle;
    const rib=plate(outline,.013,.002);
    for(let i=0;i<=cylinders.length;i++) {
      const z=first+i*pitch;
      box(head,k.paint,[0,deck+.104,z],[.281,.044,.016]);
      mesh(head,k.black,rib).position.z=z;
      if(i===1 || i===5) {
        collar(head,f.bronze,[-.158,1.513,z],.021,.018,.014,16);
        box(head,f.steel,[-.125,1.513,z],[.038,.012,.013]);
      }
    }
    for(const x of [-rockerX,rockerX])
      rod(head,f.bronze,[x,deck+rockerY,first],[x,deck+rockerY,first+cylinders.length*pitch],shaftRadius,16);
    valveTrain(k,f,head);
  }
  for(const x of [-.069,-.044,.044,.069]) box(head,f.steel,[x,1.566,middle],[.009,.006,.813]);
  rod(head,k.black,[0,1.561,-.753],[0,1.584,-.753],.045,16);
  rod(head,k.accent,[0,1.582,-.753],[0,1.595,-.753],.041,16);
  box(head,k.accent,[0,1.597,-.753],[.016,.014,.071],[0,.45,0]);
  // High-pressure common rail, six formed feed lines and injector unions.
  rod(head,f.steel,[-.158,1.513,-1.451],[-.158,1.513,-.63],.018,16);
  for(const z of cylinders) {
    box(head,k.black,[0,1.5655,z],[.193,.013,.019]);
    if(k.ride) {
      rod(head,k.alloy,[-.167,1.513,z],[-.087,1.519,z],.01,8);
      continue;
    }
    rod(head,f.bronze,[-.158,1.524,z],[-.158,1.54,z],.013,6);
    pipe(head,k.alloy,[[-.158,1.538,z],[-.148,1.56,z-.018],[-.115,1.562,z-.027],
      [-.087,1.529,z-.026],[-.023,1.526,z-.026],[0,1.526,z]],.004,true);
    turned(head,f.bronze,[0,deck,z],[[0,-.003],[.002,-.003],[.005,0],[.007,.002],
      [.007,.108],[.009,.11],[.009,.155],[.006,.16],[0,.16]],12);
    rod(head,f.steel,[0,deck+.155,z],[0,deck+.175,z],.009,6);
    for(const pair of valvePairs) {
      ports(k,f,head,z,pair);
      const {side}=pair;
      rod(head,k.rubber,[side*.079,1.56,z],[side*.079,1.574,z],.016,14);
      rod(head,k.alloy,[side*.079,1.573,z],[side*.079,1.581,z],.009,6);
      const x=side*.128;
      for(const dz of [-.049,.049]) {
        rod(head,f.green,[x,deck+.082,z+dz],[x,1.47,z+dz],.015,8);
        rod(head,f.steel,[x,1.467,z+dz],[x,1.491,z+dz],.011,6);
        rod(head,k.black,[x,1.489,z+dz],[x,1.492,z+dz],.005,6);
      }
    }
  }
  if(!k.ride) {
    for(const z of [-1.412,-.66]) {
      ring(head,f.steel,[.082,1.585,z],.026,.006);
      box(head,f.steel,[.082,1.564,z],[.058,.02,.015]);
    }
    pipe(head,f.steel,[[-.158,1.513,-1.448],[-.176,1.491,-1.49],
      [-.16,1.325,-1.502],[-.205,1.244,-1.471],[-.205,1.109,-1.425]],.009,true,f.bronze);
  }
}

export function build(k:RoadKit):void {
  const f=finishes();
  crankcase(k,f);
  drive(k,f);
  cylinderHead(k,f);
  induction(k,f);
  cooling(k,f);
}
