import * as THREE from 'three';
import { tau, turn } from '../cybercab/drive-machining';
import { block, place, strip } from '../cybercab/interior-forms';
import { specs, type RoadKit, type XYZ } from './kit';
import { type Axle, type Node, lower, upper, rack, tower, sides, mount, movingCopies, pin, rail } from './u9-frame-forms';

const footX=.667, ballY=.212, elbowX=.506;
// Both uprights share their offsets from the wheel centre. The half-shafts
// and control arms span the difference between the two axle tracks.
const ballInset=.087;

// Double transverse arms up front and independent links at the back:
// https://www.yangwangauto.com/car-u9-detail?forcePlat=h5
// DiSus-X hardware and the U9X's independently valved compression/rebound:
// https://ehfcv.com/all-electric-supercar-yangwang-u9-tech-demo/
// https://media.byd.com/focus-technique-de-la-yangwang-u9-a-la-yangwang-u9-xtreme-detentrice-du-record-mondial-de-vitesse/?lang=fra
export function runningGear(k: RoadKit) {
  const arms = k.part('arms'), dampers = k.part('dampers'), shafts = k.part('shafts');
  const ride = k.ride ? movingGear(k,arms,shafts) : undefined;
  for (const axle of specs.u9x.axles) {
    if (!k.ride && axle.z < 0) steeringRack(k,arms,axle.z-rack.span);
    for (const side of sides) {
      const {pivot,carrier} = swivel(k,arms,axle,side);
      ride?.follow(pivot);
      upright(k,arms,axle,side,pivot,carrier,ride);
      strut(k,dampers,axle,side,ride && pivot);
      halfShaft(k,shafts,axle,side,pivot,ride);
    }
  }
}

// In the trial the body pitches and rolls above the road frame. Express
// wheel poses in that sprung frame once, without undoing the vehicle's yaw
// or the road gradient. The street car already shares a frame with its tyres.
function movingGear(k: RoadKit, arms: Node, shafts: Node) {
  const road = arms.parent;
  const relative = new THREE.Matrix4(), rotation = new THREE.Quaternion();
  const current = new THREE.Matrix4(), previous = new THREE.Matrix4();
  k.animate(arms,()=>{
    if (arms.parent===road) return;
    current.identity();
    for (let node=arms.parent; node && node!==road; node=node.parent) {
      if (node.matrixAutoUpdate) node.updateMatrix();
      current.premultiply(node.matrix);
    }
    if (current.equals(previous)) return;
    previous.copy(current);
    relative.copy(current).invert();
    rotation.setFromRotationMatrix(relative);
  });
  const corners = sides.length * specs.u9x.axles.length;
  return {
    arms: movingCopies(rail(arms,k.black,[0,0,0],[1,0,0],1,.68,.69),4*corners),
    shafts: movingCopies(pin(shafts,k.black,[0,0,0],[1,0,0],.024,8,.019),corners),
    cups: movingCopies(place(shafts,k.alloy,cvCup(10),[0,0,0]),corners),
    follow(pivot: Node) {
      const centre = pivot.position.clone();
      k.animate(pivot,()=>{
        if (arms.parent===road) return;
        pivot.position.copy(centre).applyMatrix4(relative);
        // Steering has already reset the front quaternion for this pose.
        if (centre.z<0) pivot.quaternion.premultiply(rotation);
        else pivot.quaternion.copy(rotation);
      });
    },
  };
}

// Work in the same local frame as the wheel, even in exploded view. Only
// the outboard joint turns. The inner joint stays on the fixed cradle.
function swivel(k: RoadKit, g: Node, axle: Axle, s: number) {
  const pivot = mount(g,[s*axle.x,axle.radius,axle.z]);
  if (axle.z<0) k.motion(pivot,'steer');
  const carrier = mount(pivot,[-s*axle.x,-axle.radius,0]);
  return { pivot, carrier };
}

// Aim local +X at an offset on the steering knuckle. The game pivots the
// wheel about the tyre centre, so a short amount of plunge is required.
function link(k: RoadKit, g: Node, pivot: Node, a: XYZ, b: XYZ,
  batch?: ReturnType<typeof movingCopies>, width=1) {
  const node = mount(g,a);
  const offset = new THREE.Vector3(...b).sub(pivot.position);
  const length = Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  const draw = batch?.([length,width,width]);
  const delta = new THREE.Vector3(), previous = new THREE.Vector3();
  const update = () => {
    // The shared steer motion has already applied the inside/outside angle.
    const {x,y,z}=delta.copy(offset).applyQuaternion(pivot.quaternion)
      .add(pivot.position).sub(node.position);
    if (previous.equals(delta)) return;
    previous.copy(delta);
    node.rotation.set(0,Math.atan2(-z,x),Math.atan2(y,Math.hypot(x,z)),'YXZ');
    node.scale.x = delta.length()/length;
    draw?.(node);
  };
  update();
  if (k.ride || pivot.position.z<0) k.animate(node,update);
  return { node, length };
}

function upright(k: RoadKit, g: Node, axle: Axle, s: number, pivot: Node, carrier: Node,
  ride?: ReturnType<typeof movingGear>) {
  const { z, radius:y } = axle;
  const front=z<0, end=Math.sign(z);
  const x=s*(axle.x-.09);
  const bore = .0465;
  const bearing = turn([[-.018,bore],[-.018,.061],[-.009,.069],[.012,.069],
    [.0228,.058],[.0228,bore],[-.018,bore]],k.ride ? 9 : 32);
  // The low-detail race and its cast fork can share one rigid draw.
  place(carrier,k.alloy,k.ride ? bearing.toNonIndexed() : bearing,[x,y,0]).rotation.y = s<0 ? Math.PI : 0;
  if (!k.ride) {
    const seal = turn([[-.002,.0455],[-.002,.057],[.002,.057],[.002,.0455],[-.002,.0455]],32);
    place(carrier,k.rubber,seal,[x-s*.018,y,0]);
    for (let i=0; i<4; i++) {
      const a=tau*(i+.5)/4, h=y+.055*Math.sin(a), dz=.055*Math.cos(a);
      pin(carrier,k.black,[x-s*.022,h,dz],[x-s*.013,h,dz],.007,6);
    }
  }
  for (const tier of sides) {
    const top = tier>0, root = top ? upper : lower;
    const h = top ? (front ? .462 : .524) : ballY, tipX=s*(axle.x-(top ? .079 : ballInset));
    const spread = front ? 0 : top ? .041 : .05;
    const dz = front && top ? .009 : 0;
    for (const d of sides) {
      const out=dz+d*spread;
      const tip: XYZ = [tipX,h,out];
      // A fork wraps round the bearing. On the rear carrier each link has
      // its own boss, instead of the shared front ball joint.
      rail(carrier,k.alloy,[x,y+tier*.05,d*.041],tip,.029,.03,.76);
      if (!k.ride && (!front || d===1)) {
        pin(carrier,k.alloy,[tipX,h-.017,out],[tipX,h+.017,out],.024,14,.022);
        pin(carrier,k.rubber,[tipX,h-.011*tier,out],[tipX,h-.029*tier,out],.02,12,.013);
        pin(carrier,k.black,[tipX,h+.016*tier,out],[tipX,h+.024*tier,out],.011,6);
      }
      const start: XYZ = [s*root.x,root.y,z+d*root.span];
      const target: XYZ = [tipX,h,z+out];
      // The upper fork clears the tilted damper on rebound. The lower
      // forgings sweep under the gearcase away from the tyre shoulder.
      const bend: XYZ = front ? (top ? [s*.539,.515,z+d*.089] : [s*elbowX,.187,z+d*.071]) : start;
      const w=top ? .023 : .04;
      if (bend!==start) {
        rail(g,k.ride ? k.black : k.alloy,start,bend,w*1.22,w*.67,.81);
        if (!k.ride && !top) pin(g,k.alloy,[bend[0],.175,bend[2]],[bend[0],.201,bend[2]],.022);
      }
      const {node,length:l} = link(k,g,pivot,bend,target,ride?.arms,w);
      if (k.ride) continue;
      rail(node,k.alloy,[0,0,0],[l,0,0],w,w*.68,.69);
      rail(node,k.black,[.036,w*.33,0],[l-.033,w*.235,0],w*.35,.003,.73);
      for (const p of sides) {
        rail(node,k.alloy,[.021,w*.32,p*w*.334],[l-.017,w*.214,p*w*.24],.005,.006,.78);
      }
      const [px,py,pz]=start;
      const r=top ? .02 : .03;
      pin(g,k.alloy,[px,py,pz-r*.9],[px,py,pz+r*.9],r,16);
      pin(g,k.rubber,[px,py,pz-r],[px,py,pz+r],r*.74,14);
      pin(g,k.black,[px,py,pz-r-.006],[px,py,pz+r+.006],r*.4,6);
    }
    if (!top && !k.ride) bridge(k,g,s,z);
  }
  if (k.ride) return;
  const reach=end*(front ? .115 : .123);
  const tip: XYZ = [x-s*.008,front ? .437 : rack.y,reach];
  rail(carrier,k.alloy,[x,y-.01,end*.058],tip,.032,.028,.84);
  pin(carrier,k.rubber,[tip[0],tip[1]-.014,reach],[tip[0],tip[1]+.014,reach],.019,12,.015);
  const root: XYZ = [s*(front ? rack.x : .545),rack.y,z+end*rack.span];
  if (!front) rail(g,k.alloy,[s*.49,.326,z+.199],root,.045,.052);
  const {node,length:l} = link(k,g,pivot,root,[tip[0],tip[1],z+reach]);
  pin(node,k.alloy,[0,0,0],[l,0,0],.01);
  pin(node,k.black,[l*.52,0,0],[l*.80,0,0],.013,8);
  for (const t of [.49,.81]) pin(node,k.alloy,[l*t,0,0],[l*t+.009,0,0],.015,6);
}

function steeringRack(k: RoadKit, g: Node, z: number) {
  const y=rack.y;
  pin(g,k.alloy,[-.332,y,z],[.332,y,z],.027,16);
  pin(g,k.black,[-.21,y,z],[.02,y,z],.036,16);
  for (const s of sides) {
    pin(g,k.black,[s*.298,y,z],[s*.34,y,z],.035,14);
    pin(g,k.alloy,[s*.332,y,z],[s*rack.x,y,z],.012,12);
    const profile: [number,number][] = [[0,.013],[0,.022]];
    for (let i=0; i<6; i++) profile.push([i*.011+.004,.027-i*.001],[i*.011+.009,.015]);
    profile.push([.07,.015],[.07,.013],[0,.013]);
    place(g,k.rubber,turn(profile,14),[s*.337,y,z]).rotation.y = s<0 ? Math.PI : 0;
    pin(g,k.alloy,[s*.406,y,z],[s*rack.x,y,z],.017,10);
    rail(g,k.alloy,[s*.319,y,z],[s*.472,.234,z+.027],.034,.025);
  }
}

function cvCup(segments: number) {
  return turn([[-.018,0],[-.018,.017],[-.012,.03],[0,.039],[.006,.041],
    [.018,.041],[.025,.023],[.0528,.023],[.0528,0]],segments);
}

function halfShaft(k: RoadKit, g: Node, axle: Axle, s: number, upright: Node,
  ride?: ReturnType<typeof movingGear>) {
  const { z, radius:y }=axle, cvX=axle.x-.109;
  const corner=(z<0?'f':'r')+(s<0?'l':'r');
  if (ride) {
    // The shaft bends at the CV centre, before the bearing. Only its
    // short splined end is coaxial with the wheel throughout steering.
    link(k,g,upright,[s*.595,y,z],[s*cvX,y,z],ride.shafts);
    const stub=mount(g,[s*cvX,y,z]), draw=ride.cups([1,1,1]);
    const offset=stub.position.clone().sub(upright.position);
    const mirror=new THREE.Quaternion(0,1,0,0);
    stub.userData.driveCorner=corner;
    k.motion(stub,'gear');
    k.animate(stub,()=>{
      stub.position.copy(offset).applyQuaternion(upright.quaternion).add(upright.position);
      stub.quaternion.premultiply(upright.quaternion);
      if (s<0) stub.quaternion.multiply(mirror);
      draw(stub);
    });
    return;
  }
  const {pivot,carrier} = swivel(k,g,axle,s);
  const inner=mount(g,[s*.595,y,z]);
  inner.userData.driveCorner=corner;
  k.motion(inner,'gear');
  pin(inner,k.alloy,[0,0,0],[s*.02,0,0],.029,20,.035);
  for (let i=0; i<6; i++) {
    const a=tau*i/6, dy=.028*Math.cos(a), dz=.028*Math.sin(a);
    pin(inner,k.black,[s*.017,dy,dz],[s*.023,dy,dz],.0045,6);
  }
  const {node,length:l} = link(k,g,pivot,[s*.61,y,z],[s*cvX,y,z]);
  const spin = mount(node,[0,0,0]);
  spin.userData.driveCorner=inner.userData.driveCorner;
  k.motion(spin,'gear',s);
  pin(spin,k.alloy,[0,0,0],[l,0,0],.013,18);
  // Both boots have a large clamped end, decreasing radii at the folds
  // and a narrow collar around the exposed centre of the shaft.
  for (const end of sides) {
    const boot=mount(spin,[end<0 ? .004 : l,0,0]);
    if (end>0) boot.rotation.y=Math.PI;
    // Only the polished plunge shaft can extend. Keep both gaiters at
    // their moulded length through the sharpest inside-wheel turn.
    if (z<0) k.animate(boot,()=>{ boot.scale.x=1/node.scale.x; });
    const profile: [number,number][] = [[0,.013],[0,.033],[.009,.033]];
    for (let i=0; i<5; i++) {
      const x=.009+i*.007, r=.033-i*.0032;
      profile.push([x+.002,r-.006],[x+.005,r]);
    }
    profile.push([.045,.016],[.052,.016],[.052,.013],[0,.013]);
    place(boot,k.rubber,turn(profile,18),[0,0,0]);
    pin(boot,k.alloy,[.003,0,0],[.006,0,0],.0337,20);
    pin(boot,k.alloy,[.046,0,0],[.05,0,0],.0167,16);
    block(boot,k.black,[.004,.034,0],[.006,.005,.01]);
  }
  const stub=mount(carrier,[s*cvX,y,0]);
  stub.userData.driveCorner=inner.userData.driveCorner;
  k.motion(stub,'gear');
  place(stub,k.alloy,cvCup(20),[0,0,0]).rotation.y=s<0 ? Math.PI : 0;
  for (let i=0; i<12; i++) {
    const a=tau*i/12;
    block(stub,k.black,[s*.04,.023*Math.cos(a),.023*Math.sin(a)],[.024,.0023,.004]).rotation.x=a;
  }
}

function bridge(k: RoadKit, g: Node, s: number, z: number) {
  // The two rear links are 194 mm apart at the fork. The front landing
  // tapers upwards at both ends to clear the barrel at full steering lock.
  const x=s*footX;
  if (z>0) rail(g,k.alloy,[x,.205,z-.114],[x,.205,z+.114],.031,.024);
  else for (const d of sides) {
    rail(g,k.alloy,[x,.205,z],[s*.676,.212,z+d*.065],.031,.024,.55);
  }
}

function strut(k: RoadKit, parent: Node, axle: Axle, s: number, pivot?: Node) {
  const {z}=axle;
  const g = pivot ? mount(parent,[0,0,0]) : parent;
  const shoe: XYZ = [s*footX,ballY,z];
  const foot: XYZ = [s*.626,.441,z];
  const top: XYZ = [s*tower.x,tower.y,z];
  for (const d of sides) {
    const lower: XYZ = [s*.646,.302,z+d*.064];
    const upper: XYZ = [s*.635,.406,z+d*.064];
    rail(g,k.alloy,shoe,lower,.027,.03,.81);
    rail(g,k.alloy,lower,upper,.022,.026);
    rail(g,k.alloy,upper,foot,.022,.026,1.31);
  }
  const axis=new THREE.Vector3(...top).sub(new THREE.Vector3(...foot));
  const h=axis.length();
  const body=mount(g,foot);
  body.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
  const sleeve=(m: THREE.Material,a: number,b: number,r: number,r2=r) =>
    pin(body,m,[0,a,0],[0,b,0],r,k.ride ? 8 : 18,r2);
  sleeve(k.black,0,.042,.027);
  sleeve(k.black,.042,.047,.027,.019);
  sleeve(k.black,.047,.112,.019);
  if (pivot) {
    bridge(k,g,s,z);
    const piston = mount(body,[0,.112,0]);
    pin(piston,k.alloy,[0,0,0],[0,h-.112,0],.012,8);
    const joint = new THREE.Vector3(-s*ballInset,ballY-axle.radius,0);
    const start = z<0 ? elbowX : lower.x;
    const leverage = (footX-start)/(axle.x-ballInset-start);
    const base = new THREE.Vector3(...shoe), head = new THREE.Vector3(...top);
    const fork = new THREE.Vector3(...foot).sub(base);
    const along = fork.dot(axis), eccentricity = fork.lengthSq()-along*along;
    const at = new THREE.Vector3(), delta = new THREE.Vector3(), rest = new THREE.Vector3();
    let previous = 0;
    k.animate(g,()=>{
      // Sample the lower arm between its supported end and the ball joint.
      const travel = at.copy(joint).applyQuaternion(pivot.quaternion).y + pivot.position.y - ballY;
      if (travel===previous) return;
      previous=travel;
      at.copy(base).y += travel*leverage;
      delta.copy(head).sub(at);
      // The fork and barrel form one rigid, offset casting. Only the exposed
      // piston changes length, and the tower eye stays fixed on the chassis.
      const length = Math.sqrt(delta.lengthSq()-eccentricity)-along;
      rest.copy(fork).addScaledVector(axis,length);
      g.quaternion.setFromUnitVectors(rest.normalize(),delta.normalize());
      g.position.copy(at).sub(rest.copy(base).applyQuaternion(g.quaternion));
      piston.scale.y=(length-.112)/(h-.112);
    });
    k.animate(piston,()=>{});
    return;
  }
  sleeve(k.alloy,.112,h,.012);
  pin(g,k.black,[s*footX,ballY,z-.026],[s*footX,ballY,z+.026],.022,16);
  pin(g,k.alloy,[s*footX,ballY,z-.031],[s*footX,ballY,z+.031],.011,6);
  sleeve(k.alloy,.002,.013,.03,.028);
  sleeve(k.accent,.014,.02,.0275);
  sleeve(k.alloy,.099,.107,.019,.048);
  sleeve(k.black,.107,.111,.048);
  sleeve(k.alloy,.111,.121,.028,.019);
  sleeve(k.rubber,h-.048,h-.034,.022,.026);
  sleeve(k.black,h-.034,h-.027,.042);
  sleeve(k.alloy,h-.027,h-.019,.042,.03);
  sleeve(k.rubber,h-.019,h+.006,.029);
  sleeve(k.alloy,h+.006,h+.011,.018);
  pin(body,k.black,[0,h+.011,0],[0,h+.019,0],.011,6);
  const helix: XYZ[]=[];
  for (let n=0; n<=96; n++) {
    const t=n/96, a=4.5*tau*t;
    const height=.116+(h-.155)*(t-.45*Math.sin(tau*t)/tau);
    helix.push([.036*Math.cos(a),height,.036*Math.sin(a)]);
  }
  strip(body,k.black,helix,.005);
  hydraulics(k,g,body,z,s);
}

function hydraulics(k: RoadKit, g: Node, body: Node, z: number, s: number) {
  const end=Math.sign(z), y=.448, at=end*1.143, x=s*.422;
  // One hydraulic unit per corner sits between the bulkhead and e-drive.
  pin(g,k.black,[s*.343,y,at],[s*.459,y,at],.047,18);
  pin(g,k.alloy,[s*.457,y,at],[s*.473,y,at],.048,18,.041);
  block(g,k.alloy,[x,y+.056,at],[.115,.051,.089],.007);
  rail(g,k.alloy,[s*.438,y,at],[s*.44,.211,at],.033,.046);
  for (const d of sides) {
    const h=.028;
    pin(body,k.alloy,[0,h,d*.021],[0,h,d*.033],.011,10);
    pin(body,k.black,[0,h,d*.032],[0,h,d*.049],.013,14);
    pin(body,k.accent,[0,h,d*.041],[0,h,d*.045],.0135,12);
    pin(body,k.alloy,[0,h,d*.049],[0,h,d*.056],.009,6);
    const outlet = new THREE.Vector3(0,h,d*.056).applyQuaternion(body.quaternion).add(body.position);
    const socket = at+d*.024;
    pin(g,k.black,[x,y+.081,socket],[x,y+.099,socket],.013,6);
    pin(g,k.alloy,[x,y+.098,socket],[x,y+.106,socket],.01,10);
    // Rise outboard of the web, then feed the pair through the centre
    // service opening, above the corresponding high-voltage inverter.
    const points: XYZ[] = [outlet.toArray(),[s*.579,.475,z+d*.066],[s*.531,.485,z+d*.059],
      [s*.516,.513,z+d*.046],[s*.514,.567,z+d*.033],[s*.508,.593,z+d*.025],
      [s*.49,.603,z+d*.015],[s*.449,.625,z+d*.023],
      [s*(.412+d*.019),.624,z-end*.145],[x,.598,socket],[x,.55,socket]];
    const line = new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    place(g,k.rubber,new THREE.TubeGeometry(line,42,.0045,6),[0,0,0]);
  }
}
