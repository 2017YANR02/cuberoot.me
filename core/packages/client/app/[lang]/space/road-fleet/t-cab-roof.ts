import * as THREE from 'three';
import { outline } from '../cybercab/interior-forms';
import { samples, skin } from '../cybercab/shell-surface';
import { tractorAntennaHeight, type XYZ } from './kit';
import { mount, panel, sides, type CabForms, type Side } from './t-cab-forms';

const {lerp}=THREE.MathUtils;

function canopy(f:CabForms) {
  const {k,ride,box,liner,trim,rod}=f;
  const roof=k.part('roof');
  const across=ride?[-1,-.955,-.8,-.49,0,.49,.8,.955,1]:
    [-1,-.995,-.984,-.958,-.926,-.885,-.81,-.7,-.56,-.39,-.21,0,.21,.39,.56,.7,.81,.885,.926,.958,.984,.995,1];
  const length=ride?[0,.11,.36,.67,.91,1]:[0,.017,.044,.094,.16,.26,.38,.5,.62,.73,.85,.92,.971,.99,1];
  // Shaped corners, a deep black valance, then a shallower green cap.
  // The underside is continuous all the way out to the drip line.
  function roofPoint(u:number,v:number,top:boolean,w:number):XYZ {
    const end=(2*u-1)**6;
    const edge=.139*v**12+.04*v*v;
    const x=v*((top?.9:.887)-.054*end);
    const z=lerp(-.174+edge,1.817-edge,u);
    const crown=.048*(1-v*v)+.038*(1-end);
    const y=top?2.995+crown+w*(.056-.033*v**12-.006*end):lerp(2.874+.022*(1-end),2.996+crown,w);
    return [x,y,z];
  }
  for (const top of [false,true]) {
    panel(roof,top?k.paint:k.black,length,across,(u,v,w)=>roofPoint(u,v,top,w));
  }
  box(roof,liner,[0,2.889,.834],[1.514,.085,1.575],.036);
  box(roof,trim,[0,2.839,.119],[1.404,.084,.21],.035);
  rod(roof,trim,[-.652,2.804,.125],[.652,2.804,.125],.022,.022,ride?8:18);
  box(roof,liner,[0,2.792,.157],[1.223,.015,.073],.006);
  box(roof,trim,[0,2.784,.168],[.13,.009,.026],.004);
  for(const s of sides) {
    const x=s*.508;
    box(roof,trim,[x,2.783,.102],[.212,.027,.097],.012);
    box(roof,k.black,[x,2.769,.102],[.171,.008,.064],.004);
    for(const v of samples(-.07,.07,ride?6:9)) {
      box(roof,liner,[x+v,2.764,.102],[.006,.007,.061]).rotation.y=-s*.155;
    }
  }
  // Closed roof blind and recessed handle, flanked by the overhead radio.
  box(roof,trim,[0,2.841,.649],[.886,.02,.776],.009);
  box(roof,k.black,[0,2.831,.649],[.831,.012,.728],.005);
  box(roof,liner,[0,2.824,.649],[.798,.012,.704],.005);
  box(roof,trim,[0,2.812,.327],[.788,.025,.068],.009);
  box(roof,f.graphite,[0,2.796,.327],[.101,.012,.034],.005);
  const radio=mount(roof,[.635,2.798,.792]);
  radio.rotation.z=-.27;
  box(radio,liner,[0,0,0],[.177,.11,.426],.036);
  box(radio,k.black,[-.09,0,0],[.011,.079,.275],.004);
  box(radio,f.graphite,[-.099,.008,0],[.009,.027,.145],.004);
  for(const v of [-.108,.108]) rod(radio,k.black,[-.095,0,v],[-.112,0,v],.019);
  if(!ride) for(const v of samples(-.067,.067,6)) {
    box(radio,f.silver,[-.099,-.022,v],[.006,.009,.014],.002);
  }
  if (ride) return;
  // Raised press lines in the roof centre with low, tapered ends.
  for(const x of [-.61,-.365,-.12,.12,.365,.61]) {
    panel(roof,k.paint,samples(.15,.9,12),[-1,-.55,.55,1],(u,v,w)=>{
      const [px,py,pz]=roofPoint(u,x+.033*v,true,1);
      return [px,py-.002+w*(.003+.017*(1-.83*v**4)*Math.sin(Math.PI*(u-.15)/.75)),pz];
    });
  }
  for(const s of sides) {
    const x=s*.582;
    box(roof,trim,[x,2.84,1.389],[.23,.043,.238],.019);
    rod(roof,k.black,[x,2.812,1.389],[x,2.827,1.389],.08,.092,22);
    for (const z of [.365,1.112]) {
      box(roof,trim,[s*.665,2.839,z],[.135,.032,.094],.012);
      box(roof,k.black,[s*.665,2.821,z],[.099,.007,.05],.003);
      for(const v of [-.015,0,.015]) box(roof,liner,[s*.665,2.816,z+v],[.083,.006,.004]);
    }
    for (const dx of samples(-.067,.067,10)) {
      const half=Math.sqrt(.075**2-dx**2);
      box(roof,liner,[x+dx,2.81,1.389],[.005,.005,half*2]);
    }
  }
  box(roof,liner,[0,2.839,1.19],[.24,.032,.114],.015);
  box(roof,f.silver,[0,2.821,1.19],[.187,.015,.073],.006);
}

// JD1448 pp. 12, 39. Each oval work light has two stacked pairs of
// reflectors flanked by single cells. Share one insert across the roof.
function roofLight(f:CabForms) {
  const {k,ride,rod}=f;
  const body=new THREE.Group();
  const led=f.white.clone();
  led.emissiveIntensity=0;
  k.animate(k.part('roof'),p=>{led.emissiveIntensity=p.lights?3.6:0;});
  rod(body,k.black,[0,0,-.067],[0,0,0],.056,.063,ride?10:24).scale.x=1.64;
  if(ride) {
    rod(body,f.graphite,[0,0,-.001],[0,0,.008],.05,.046,10).scale.x=1.65;
  } else {
    rod(body,k.alloy,[0,0,-.001],[0,0,.006],.052,.05,24).scale.x=1.65;
    // Carry the old lens perimeter over the cups as a continuous lip.
    const edge=[-.075,-.073,-.068,-.061,...samples(-.052,.052,5),.061,.068,.073,.075];
    for(const s of sides) {
      skin(body,k.alloy,[[1.074,.006],[1,.0156],[.967,.015],[.95,.006]].map(([scale,z])=>
        edge.map(x=>[x*scale,s*scale*.041*Math.sqrt(1-(x/.075)**2),z])),[0,0,1]);
    }
  }
  const segments=ride?6:12;
  const core=new THREE.CircleGeometry(ride?.015:.01,segments,-Math.PI/2);
  const cup=ride?null:new THREE.LatheGeometry([
    new THREE.Vector2(.0175,.006),new THREE.Vector2(.015,.016),new THREE.Vector2(.01,.009),
  ],segments).rotateX(Math.PI/2);
  for(const s of sides) {
    for(const [x,y] of [[.054,0],[.019,.019],[.019,-.019]]) {
      if(cup) {
        const mirror=new THREE.Mesh(cup,k.alloy);
        mirror.position.set(s*x,y,0);
        body.add(mirror);
      }
      const source=new THREE.Mesh(core,led);
      source.position.set(s*x,y,ride?.0088:.009);
      body.add(source);
    }
  }
  return body;
}

function lighting(f:CabForms,s:Side,workLight:THREE.Group) {
  const {k,ride,rod,bulb,beacon}=f;
  const roof=k.part('roof');
  function lamp(p:XYZ,yaw:number,pitch:number,scale=1) {
    const body=workLight.clone();
    body.position.set(...p);
    body.rotation.set(pitch,yaw,0,'YXZ');
    body.scale.setScalar(scale);
    roof.add(body);
  }
  // Six recessed work lights per side including the two outriggers.
  lamp([s*.539,2.961,-.168],Math.PI-s*.066,.13);
  lamp([s*.749,2.944,-.112],Math.PI-s*.48,.227);
  lamp([s*.539,2.961,1.811],s*.066,.16);
  lamp([s*.749,2.944,1.749],s*.48,.25);
  for(const z of [.121,1.53]) lamp([s*.894,2.945,z],s*Math.PI/2,.26,.925);
  const x=.925*s;
  rod(roof,k.black,[s*.784,2.97,-.011],[x,2.97,-.011],.022);
  rod(roof,k.black,[x,2.958,-.011],[x,3.071,-.011],.017,.021);
  rod(roof,k.black,[x,3.051,-.011],[x,3.106,-.011],.077,.073,ride?10:22);
  rod(roof,beacon,[x,3.106,-.011],[x,3.172,-.011],.07,.062,ride?10:22);
  bulb(roof,beacon,[x,3.169,-.011],[.062,.04,.062]);
  if (!ride) {
    rod(roof,k.rubber,[x,3.101,-.011],[x,3.113,-.011],.078,.076,22);
    for(const y of [3.122,3.136,3.15]) {
      const radius=.071-(y-3.11)*.12;
      rod(roof,f.amber,[x,y,-.011],[x,y+.004,-.011],radius,radius,22);
    }
  }
}

function receiver(f:CabForms) {
  const {k,ride,rod,bulb,box}=f;
  const roof=k.part('roof');
  const n=ride?10:28;
  // The navigation receiver sits on a cantilever over the windscreen.
  box(roof,k.black,[0,3.054,-.143],[.201,.044,.28],.017);
  rod(roof,k.black,[0,3.055,-.185],[0,3.094,-.185],.103,.116,n);
  rod(roof,k.paint,[0,3.09,-.185],[0,3.153,-.185],.124,.146,n);
  rod(roof,k.rubber,[0,3.153,-.185],[0,3.163,-.185],.145,.142,n);
  bulb(roof,k.accent,[0,3.162,-.185],[.14,.048,.14]);
  rod(roof,k.black,[.54,3.049,1.398],[.54,3.126,1.398],.033,.019);
  rod(roof,k.black,[.54,3.126,1.398],[.552,tractorAntennaHeight,1.47],.006,.003);
  if (!ride) {
    for(const s of sides) {
      box(roof,k.black,[s*.051,3.12,-.307],[.053,.017,.013],.005);
      rod(roof,k.alloy,[s*.094,3.131,-.275],[s*.099,3.131,-.282],.007,.007,8);
    }
  }
}

// Retain a separate +Z facing optical plane for each rear-view camera.
// ShapeGeometry uses metre coordinates as UVs until we normalise them.
function mirrorGlass(f:CabForms,parent:THREE.Group,side:'left'|'right'|'centre',width:number,height:number) {
  const geom=new THREE.ShapeGeometry(outline(width,height,.016),f.ride?2:5);
  const p=geom.getAttribute('position'), uv=geom.getAttribute('uv');
  for(let i=0;i<p.count;i++) {
    uv.setXY(i,p.getX(i)/width+.5,p.getY(i)/height+.5);
    if(side!=='centre') p.setX(i,p.getX(i)*(.961+.31*p.getY(i)));
  }
  const lens=new THREE.Mesh(geom,f.silver.clone());
  lens.userData.fleetMirror=side;
  lens.position.z=.038;
  parent.add(lens);
  f.k.animate(lens,()=>{});
}

// Long folding arms attach to the back of the tapered housing.
function mirror(f:CabForms,s:Side) {
  const {k,ride,box,rod}=f;
  const mirrors=k.part('mirrors');
  const elbow:XYZ=[s*.931,2.681,-.087];
  const end:XYZ=[s*1.294,2.753,-.201];
  box(mirrors,k.black,[s*.814,2.685,-.018],[.103,.201,.092],.026);
  rod(mirrors,k.black,[s*.795,2.673,-.011],elbow,.052,.05);
  rod(mirrors,k.black,elbow,[s*1.255,2.754,-.299],.051,.031);
  if (!ride) {
    rod(mirrors,k.rubber,[s*.931,2.619,-.087],[s*.931,2.749,-.087],.048);
    rod(mirrors,k.alloy,[s*.931,2.746,-.087],[s*.931,2.76,-.087],.021,.021,6);
    rod(mirrors,k.black,[s*.811,2.618,-.018],[s*1.158,2.708,-.235],.014);
  }
  const pod=mount(mirrors,end);
  pod.rotation.set(.065,-s*.37,s*.104,'YXZ');
  const cover=box(pod,k.paint,[0,0,-.037],[.217,.445,.099],.044);
  const rim=box(pod,k.black,[0,0,.012],[.219,.44,.046],.02);
  // The top is wider and more rounded than the foot.
  for(const shape of [cover,rim]) {
    const p=shape.geometry.getAttribute('position');
    for(let i=0;i<p.count;i++) p.setX(i,p.getX(i)*(.961+.31*p.getY(i)));
    shape.geometry.computeVertexNormals();
  }
  box(pod,k.black,[-s*.074,-.015,-.079],[.054,.302,.045],.018);
  mirrorGlass(f,pod,s<0?'left':'right',.192,.406);
  box(pod,k.rubber,[0,-.079,.04],[.19,.008,.007],.003);
}

export function roofAndMirrors(f:CabForms) {
  canopy(f);
  receiver(f);
  const mirrors=f.k.part('mirrors');
  f.rod(mirrors,f.k.black,[.333,2.826,.084],[.31,2.736,.07],.011);
  const interior=mount(mirrors,[.31,2.728,.07]);
  interior.rotation.set(.105,-.238,0,'YXZ');
  f.box(interior,f.k.black,[0,0,.018],[.233,.12,.037],.017);
  mirrorGlass(f,interior,'centre',.214,.102);
  const workLight=roofLight(f);
  for(const s of sides) {
    lighting(f,s,workLight);
    mirror(f,s);
  }
}
