import * as THREE from 'three';
import { axles, type CabKit } from './kit';

// Keep the same tyre shoulders, stagger and pivots on the road. Only the
// workshop needs individual tread blocks, backing ribs and brake internals.
export function streetWheels(k:CabKit) {
  const wheels=k.part('tires');
  for (const axle of axles) {
    const {radius:r,x,z,width}=axle;
    const front=z<0, rim=front ? .275 : .326, h=width/2;
    const profile=[[rim-.015,-h],[r-.035,-h],[r-.011,-h+.014],[r,-h+.035],
      [r,h-.035],[r-.011,h-.014],[r-.034,h],[rim,h+.002],[rim-.015,h],[rim-.015,-h]];
    const rubber=new THREE.LatheGeometry(profile.map(([rad,offset])=>new THREE.Vector2(rad,offset)),48);
    rubber.rotateZ(-Math.PI/2);
    const disc=new THREE.CylinderGeometry(rim-.012,rim,.032,48).rotateZ(-Math.PI/2);
    const hub=new THREE.CylinderGeometry(.052,.055,.009,24).rotateZ(-Math.PI/2);
    const slot=new THREE.BoxGeometry(.005,.104,.017);
    for (const sign of [-1,1]) {
      const corner=new THREE.Group(), spin=new THREE.Group();
      corner.position.set(x*sign,r,z);
      wheels.add(corner);corner.add(spin);
      if (front) k.motion(corner,'steer');
      k.motion(spin,'wheel',r);
      spin.add(new THREE.Mesh(rubber,k.rubber));
      const cover=new THREE.Mesh(disc,k.paint), cap=new THREE.Mesh(hub,k.black);
      cover.position.x=sign*(h-.011); cap.position.x=sign*(h+.007);
      spin.add(cover,cap);
      for (let i=0;i<12;i++) {
        const a=i*Math.PI/6, d=rim-.075;
        const slit=new THREE.Mesh(slot,k.black);
        slit.rotation.x=a+.23*sign;
        slit.position.set(sign*(h+.005),Math.cos(a)*d,Math.sin(a)*d);
        spin.add(slit);
      }
    }
  }
}
