import * as THREE from 'three';
import { jackets, loadOutfit } from '../space-bund-outfit';
import { driverBody, driverHead, driverLeg } from './driver-body';
import { grip, sleeves, steerGrip } from './driver-grip';
import { specs, type RoadKit } from './kit';
import { stroke } from './t-controls-seat';

const up = new THREE.Vector3(0,1,0);

function arm(kit: RoadKit, root: THREE.Group, side: number, hand: ReturnType<typeof grip>, jacket: number) {
  const tractor = kit.model==='tractor';
  // Keep a 60 mm elbow bend even at maximum reach and seat extension.
  const upperLength = tractor ? .354 : .271, lowerLength = tractor ? .334 : .248;
  const {upper,lower} = sleeves(hand.material,jacket,side<0,lowerLength);
  root.add(hand,upper,lower);
  const grasp = steerGrip(tractor,hand,side);
  const shoulder = new THREE.Vector3(specs[kit.model].eye[0]+side*.175,0,tractor ? .829 : .234);
  const axis = new THREE.Vector3(), pole = new THREE.Vector3(), elbow = new THREE.Vector3();
  const wrist = new THREE.Vector3(), lateral = new THREE.Vector3(), outward = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  function align(part: THREE.Mesh, start: THREE.Vector3) {
    part.position.copy(start);
    axis.subVectors(elbow,start);
    part.scale.y = axis.length();
    axis.normalize();
    // Let the cuff and watch roll with the thumb. The elbow takes only a
    // fraction of the wrist rotation, with its hinge still facing upwards.
    outward.copy(up);
    if (part===lower) outward.applyQuaternion(hand.quaternion).lerp(up,.42);
    lateral.crossVectors(axis,outward).normalize();
    outward.crossVectors(lateral,axis);
    part.quaternion.setFromRotationMatrix(basis.makeBasis(lateral,axis,outward));
  }

  // Solve shoulder and wrist against the same elbow, keeping the pole on the
  // outside of the body. The right elbow must clear the Deere's console.
  kit.animate(hand,p=>{
    if (!p.parked) wrist.copy(grasp(p.steer*specs[kit.model].steeringRatio));
  });
  kit.animate(upper,p=>{
    if (p.parked) return;
    shoulder.y = tractor ? 2.232+stroke(p) : .85;
    axis.subVectors(wrist,shoulder);
    const span = axis.length();
    axis.divideScalar(span);
    const along = (span*span+upperLength*upperLength-lowerLength*lowerLength)/(2*span);
    const bend = Math.sqrt(Math.max(.0036,upperLength*upperLength-along*along));
    pole.set(side*(tractor ? .13 : .23),-1,0);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    elbow.copy(shoulder).addScaledVector(axis,along).addScaledVector(pole,bend);
    align(upper,shoulder);
  });
  kit.animate(lower,p=>{if (!p.parked) align(lower,wrist);});
}

/** A seated version of the player's traveller, local to the vehicle. */
export function buildDriver(kit: RoadKit): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Driver';
  if (!kit.ride) return root;
  const tractor = kit.model==='tractor', [x,y,z] = specs[kit.model].eye;
  const outfit = loadOutfit();
  const material = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.79,emissive:0x0a0908});
  const seat = new THREE.Group(), head = driverHead(material,outfit.glasses);
  const left = driverLeg(tractor,-1,false,material), right = driverLeg(tractor,1,false,material);
  head.position.set(0,y,z);
  // The seat moves under the driver. Heels and pedals stay on the cab floor.
  seat.position.x=left.position.x=right.position.x=x;
  seat.add(driverBody(material,outfit,tractor),head);
  root.add(seat,left,right);
  if (tractor) kit.animate(seat,p=>{seat.position.y=stroke(p);});
  kit.animate(head,p=>{
    head.visible=p.exterior;
    if (p.exterior) head.rotation.y=p.steer*.4;
  });
  kit.animate(right,()=>{
    const {across,brake,accelerator}=kit.pedals;
    // Draw the heel back slightly during the lateral sweep so the shoe
    // clears the raised edge of the adjacent pedal.
    right.position.z=4*across*(1-across)*(tractor ? .012 : .02);
    const weights=right.morphTargetInfluences!;
    weights[0]=brake;
    weights[1]=accelerator;
    weights[2]=across-brake;
  });
  const hand = grip(material,tractor), jacket = jackets[outfit.jacket].color;
  arm(kit,root,-1,hand,jacket);
  arm(kit,root,1,hand.clone(),jacket);
  return root;
}
