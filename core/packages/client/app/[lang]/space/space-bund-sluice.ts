import * as THREE from 'three';
import type { Weather } from './space-state';

// The plate is drawn flat below the river in the source file. Rotate the
// authored batches about the SAME local line, not their bounding centres.
// Typhoon is a presentation preset, not a live reading of the waterworks.
export const sluice = {
  name:'Creek mouth flood ',
  x:35.85, y:-6.19, z:-44.15, angle:Math.atan2(-95.3,24.4),
};

export class CreekGate {
  private raised=false;
  private readonly batches:THREE.Object3D[]=[];
  private readonly rotation=new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(Math.cos(sluice.angle),0,Math.sin(sluice.angle)),-Math.PI/2,
  );
  private readonly shift=new THREE.Vector3(sluice.x,sluice.y,sluice.z)
    .sub(new THREE.Vector3(sluice.x,sluice.y,sluice.z).applyQuaternion(this.rotation));

  bind(scene:THREE.Object3D) {
    scene.traverse(o=>{
      if (!o.name.startsWith(sluice.name) || !(o instanceof THREE.Mesh)) return;
      this.batches.push(o);
      this.pose(o);
    });
  }
  weather(weather:Weather) {
    if (this.raised===(weather==='typhoon')) return;
    this.raised=weather==='typhoon';
    for (const o of this.batches) this.pose(o);
  }
  private pose(o:THREE.Object3D) {
    o.visible=this.raised;
    if (this.raised) {
      o.quaternion.copy(this.rotation);
      o.position.copy(this.shift);
    } else {
      o.quaternion.identity();
      o.position.set(0,0,0);
    }
    o.updateMatrix();
  }
}
