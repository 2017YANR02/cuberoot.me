import * as THREE from 'three';
import { jackets } from './space-bund-outfit';
import type { MaterialFactory } from './space-shanghai-geometry';

const coats = Object.values(jackets).map(j => new THREE.Color(j.color));
const skin = new THREE.Color(0xb98368), dark = new THREE.Color(0x20252b), denim = new THREE.Color(0x38455a);
const metal = new THREE.Color(0xbbb18f), up = new THREE.Vector3(0, 1, 0);

/** Three batches for the whole neighbourhood. Local +Z follows the path. */
export class PedestrianModels {
  readonly root = new THREE.Group();
  private readonly body: THREE.InstancedMesh;
  private readonly limbs: THREE.InstancedMesh;
  private readonly wheels: THREE.InstancedMesh;
  private readonly pose = new THREE.Object3D();
  private readonly part = new THREE.Object3D();
  private readonly matrix = new THREE.Matrix4();
  private readonly axis = new THREE.Vector3();

  constructor(factory: MaterialFactory, walkers: number, bikes: number) {
    const material = factory(0xffffff, .04, .8);
    const batch = (geometry: THREE.BufferGeometry, count: number) => {
      const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, count));
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(mesh.count * 3), 3).setUsage(THREE.DynamicDrawUsage);
      // The simulation itself limits these to the neighbourhood of the eye.
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      mesh.count = 0;
      this.root.add(mesh);
      return mesh;
    };
    this.body = batch(new THREE.SphereGeometry(1, 10, 7), (walkers + bikes) * 8);
    this.limbs = batch(new THREE.CylinderGeometry(1, 1, 1, 7), walkers * 8 + bikes * 20);
    this.wheels = batch(new THREE.TorusGeometry(.315, .021, 5, 20).rotateY(Math.PI / 2), bikes * 2);
  }

  begin() {
    this.body.count = this.limbs.count = this.wheels.count = 0;
  }

  private draw(mesh: THREE.InstancedMesh, color: THREE.Color) {
    this.part.updateMatrix();
    mesh.setMatrixAt(mesh.count, this.matrix.multiplyMatrices(this.pose.matrix, this.part.matrix));
    mesh.setColorAt(mesh.count++, color);
  }

  private oval(color: THREE.Color, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) {
    this.part.position.set(x, y, z);
    this.part.scale.set(w, h, d);
    this.part.rotation.set(tilt, 0, 0);
    this.draw(this.body, color);
  }

  private bar(color: THREE.Color, radius: number, x: number, y: number, z: number, a: number, b: number, c: number) {
    this.axis.set(a - x, b - y, c - z);
    this.part.position.set((x + a) / 2, (y + b) / 2, (z + c) / 2);
    this.part.scale.set(radius, this.axis.length(), radius);
    this.part.quaternion.setFromUnitVectors(up, this.axis.normalize());
    this.draw(this.limbs, color);
  }

  private bicycle(travel: number, color: THREE.Color) {
    for (const z of [-.53, .53]) {
      this.part.position.set(0, .336, z);
      this.part.scale.setScalar(1);
      this.part.rotation.set(travel / .315, 0, 0);
      this.draw(this.wheels, dark);
      for (let i = 0; i < 2; i++) {
        const angle = travel / .315 + i * Math.PI / 2;
        const a = .31 * Math.cos(angle), b = .31 * Math.sin(angle);
        this.bar(metal, .006, 0, .336 + a, z + b, 0, .336 - a, z - b);
      }
    }
    this.bar(color, .022, 0, .336, -.53, 0, .8, -.11);
    this.bar(color, .022, 0, .336, -.53, 0, .3, 0);
    this.bar(color, .027, 0, .3, 0, 0, .89, -.13);
    this.bar(color, .027, 0, .3, 0, 0, .81, .4);
    this.bar(color, .025, 0, .76, -.08, 0, .81, .4);
    this.bar(metal, .02, 0, .336, .53, 0, 1.08, .36);
    this.bar(dark, .018, -.24, 1.08, .36, .24, 1.08, .36);
  }

  actor(position: THREE.Vector3, tangent: THREE.Vector3, bike: boolean, travel: number, seed: number, waiting: boolean) {
    this.pose.position.copy(position);
    this.pose.rotation.set(-Math.asin(tangent.y), Math.atan2(tangent.x, tangent.z), 0, 'YXZ');
    this.pose.updateMatrix();
    const coat = coats[seed % coats.length];
    const phase = travel * (bike ? 2 * Math.PI / 4.1 : 2 * Math.PI / 1.42);
    const hipY = bike ? .96 : .9 + (waiting ? 0 : .024 * Math.cos(2 * phase));
    const hipZ = bike ? -.13 : 0, headZ = bike ? .18 : .03;
    if (bike) this.bicycle(travel, coat);
    this.oval(coat, 0, hipY + .245, 0, .212, .36, .147, bike ? .43 : 0);
    this.oval(skin, 0, hipY + .674, headZ, .111, .145, .126);
    this.oval(bike ? coat : dark, 0, hipY + .757, headZ - .018, .119, .088, .133);
    for (const side of [-1, 1]) {
      const x = .094 * side, arm = .214 * side;
      const swing = side * Math.sin(phase), lift = side * Math.cos(phase);
      let heelY = bike ? .302 + lift * .17 : .054 + .093 * Math.max(0, lift);
      let heelZ = (bike ? .17 : .29) * swing;
      if (waiting && (!bike || side === -1)) { heelY = .054; heelZ = hipZ; }
      // Solve equal-length upper/lower legs in the sagittal plane.
      const dy = hipY - heelY, dz = heelZ - hipZ, reach = Math.hypot(dy, dz);
      const bend = Math.sqrt(Math.max(0, .444 ** 2 - (reach / 2) ** 2)) / reach;
      const kneeY = (hipY + heelY) / 2 + dz * bend, kneeZ = (hipZ + heelZ) / 2 + dy * bend;
      this.bar(denim, .077, x, hipY, hipZ, x, kneeY, kneeZ);
      this.bar(denim, .06, x, kneeY, kneeZ, x, heelY, heelZ);
      this.oval(dark, x, heelY, heelZ + .034, .065, .053, .126);
      const handY = bike ? 1.08 : hipY - .054, handZ = bike ? .36 : .052 - (waiting ? 0 : swing * .21);
      this.bar(coat, .067, arm * .8, hipY + .46, bike ? .108 : 0, arm, hipY + .19, handZ * .45);
      this.bar(coat, .051, arm, hipY + .19, handZ * .45, arm, handY, handZ);
      this.oval(skin, arm, handY, handZ, .047, .063, .052);
    }
  }

  finish() {
    for (const mesh of [this.body, this.limbs, this.wheels]) if (mesh.count) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  dispose() {
    for (const mesh of [this.body, this.limbs, this.wheels]) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.root.clear();
    this.root.removeFromParent();
  }
}
