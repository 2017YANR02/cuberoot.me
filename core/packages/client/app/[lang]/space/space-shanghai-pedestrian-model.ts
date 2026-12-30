import * as THREE from 'three';
import { jackets } from './space-bund-outfit';
import type { MaterialFactory } from './space-shanghai-geometry';

const coats = Object.values(jackets).map(j => new THREE.Color(j.color));
const skin = new THREE.Color(0xb98368), dark = new THREE.Color(0x20252b), denim = new THREE.Color(0x38455a);
const metal = new THREE.Color(0xbbb18f), up = new THREE.Vector3(0, 1, 0);

const sides = [-1,1] as const;
const panels = coats.map(c=>c.clone().lerp(dark,.55));
const shell = metal.clone().lerp(new THREE.Color(0xffffff),.62);
const grip = dark.clone().lerp(metal,.065), visor = denim.clone().lerp(dark,.58);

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
    this.body = batch(new THREE.SphereGeometry(1, 10, 7), walkers * 8 + bikes * 44);
    this.limbs = batch(new THREE.CylinderGeometry(1, 1, 1, 7), walkers * 8 + bikes * 80);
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

  private bicycle(travel: number, color: THREE.Color, detailed: boolean) {
    const spokes=detailed ? 6 : 2;
    for (const z of [-.53, .53]) {
      this.part.position.set(0, .336, z);
      this.part.scale.setScalar(1);
      this.part.rotation.set(travel / .315, 0, 0);
      this.draw(this.wheels, dark);
      for (let i = 0; i < spokes; i++) {
        const angle = travel / .315 + i * Math.PI / spokes;
        const a = .31 * Math.cos(angle), b = .31 * Math.sin(angle);
        this.bar(metal, detailed ? .0025 : .006, 0, .336 + a, z + b, 0, .336 - a, z - b);
      }
    }
    if (detailed) return;
    this.bar(color, .022, 0, .336, -.53, 0, .8, -.11);
    this.bar(color, .022, 0, .336, -.53, 0, .3, 0);
    this.bar(color, .027, 0, .3, 0, 0, .89, -.13);
    this.bar(color, .027, 0, .3, 0, 0, .81, .4);
    this.bar(color, .025, 0, .76, -.08, 0, .81, .4);
    this.bar(metal, .02, 0, .336, .53, 0, 1.08, .36);
    this.bar(dark, .018, -.24, 1.08, .36, .24, 1.08, .36);
  }

  // Round the cloth at the shoulder, elbow and knee instead of exposing tube ends.
  private sleeve(color: THREE.Color, radius: number, x: number, y: number, z: number, a: number, b: number, c: number) {
    this.axis.set(a - x, b - y, c - z);
    this.part.position.set((x + a) / 2, (y + b) / 2, (z + c) / 2);
    this.part.scale.set(radius, this.axis.length() / 2 + radius * .7, radius);
    this.part.quaternion.setFromUnitVectors(up, this.axis.normalize());
    this.draw(this.body, color);
  }

  private roadBike(phase: number, paint: THREE.Color) {
    this.bar(paint, .024, 0,.302,0, 0,.803,.399);
    this.bar(paint, .022, 0,.748,-.102, 0,.827,.392);
    this.bar(paint, .021, 0,.302,0, 0,.818,-.119);
    this.bar(dark, .015, 0,.81,-.117, 0,.893,-.135);
    this.oval(dark, 0,.887,-.138, .084,.032,.145);
    this.bar(paint, .024, 0,.74,.417, 0,.868,.382);
    this.bar(dark, .016, 0,.867,.382, 0,1.007,.346);
    this.bar(metal, .013, 0,1.007,.346, 0,1.062,.436);
    this.bar(dark, .013, -.117,1.062,.436, .117,1.062,.436);
    for (const z of [-.53,.53]) this.bar(metal, .025, -.055,.336,z, .055,.336,z);
    this.bar(dark, .091, -.017,.302,0, .042,.302,0);
    this.bar(metal, .066, .042,.302,0, .048,.302,0);
    this.bar(dark, .054, .048,.302,0, .05,.302,0);
    this.bar(metal, .019, -.066,.302,0, .066,.302,0);
    this.bar(dark, .042, .031,.336,-.53, .046,.336,-.53);
    for (const s of sides) {
      this.bar(paint, .012, s*.05,.336,-.53, 0,.762,-.105);
      this.bar(paint, .015, s*.05,.336,-.53, 0,.302,0);
      this.bar(dark, .014, s*.05,.336,.53, s*.03,.704,.426);
      this.bar(dark, .018, s*.03,.704,.426, 0,.755,.414);
      this.bar(metal, .005, .047,.302+s*.089,0, .047,.336+s*.04,-.53);
      const y=.302+s*.17*Math.cos(phase), z=s*.17*Math.sin(phase);
      this.bar(metal, .013, s*.062,.302,0, s*.062,y,z);
      this.bar(grip, .009, s*.06,y,z, s*.166,y,z);
      this.oval(dark, s*.116,y,z, .061,.014,.045);

      this.bar(dark, .013, s*.114,1.062,.436, s*.189,1.082,.404);
      this.bar(grip, .018, s*.176,1.082,.407, s*.282,1.082,.381);
      this.bar(metal, .008, s*.175,1.072,.419, s*.239,1.055,.453);
      this.bar(dark, .003, s*.173,1.065,.418, s*.114,.914,.485);
      this.bar(dark, .004, s*.114,.914,.485, 0,.797,.409);
    }
  }

  private rider(index: number, phase: number, waiting: boolean) {
    const coat=coats[index], panel=panels[index];
    this.roadBike(phase, panel);
    // Fitted jacket, saddle and collar follow the same seated centreline.
    this.oval(denim, 0,.979,-.119, .158,.112,.128,.23);
    this.oval(panel, 0,1.112,-.055, .161,.194,.119,.475);
    this.oval(coat, 0,1.272,.035, .197,.233,.131,.475);
    this.oval(coat, 0,1.388,.097, .217,.105,.109,.475);
    this.bar(grip, .006, 0,1.074,.05, 0,1.111,.07);
    this.bar(grip, .006, 0,1.111,.07, 0,1.18,.127);
    this.bar(grip, .006, 0,1.18,.127, 0,1.245,.159);
    this.bar(grip, .006, 0,1.245,.159, 0,1.32,.182);
    this.bar(grip, .006, 0,1.32,.182, 0,1.418,.203);
    this.bar(shell, .008, -.055,1.11,-.171, .055,1.11,-.171);
    const pack = index === 1 || index === 3;
    if (pack) {
      this.oval(dark, 0,1.277,-.103, .142,.196,.086,.49);
      this.oval(denim, 0,1.241,-.157, .121,.133,.058,.49);
      this.oval(shell, 0,1.252,-.209, .014,.062,.008,.49);
    }
    this.bar(skin, .058, 0,1.424,.134, 0,1.567,.166);
    this.oval(panel, 0,1.453,.13, .103,.058,.088,.4);
    this.oval(skin, 0,1.593,.179, .087,.121,.1,.04);
    this.oval(skin, 0,1.568,.212, .076,.082,.071,.09);
    this.oval(skin, 0,1.589,.276, .019,.028,.022,.16);
    this.oval(dark, 0,1.63,.131, .098,.103,.092,.08);
    this.oval(visor, 0,1.616,.26, .093,.032,.035,-.1);
    this.oval(dark, 0,1.666,.164, .112,.069,.14,-.1);
    this.oval(shell, 0,1.687,.159, .113,.076,.144,-.08);
    this.oval(grip, 0,1.665,.28, .088,.009,.05,.08);
    for (const s of sides) {
      this.oval(grip, s*.043,1.747,.164, .014,.011,.077,-.09);
      this.oval(skin, s*.087,1.59,.151, .017,.032,.017);
      this.bar(dark, .007, s*.099,1.662,.185, s*.064,1.513,.19);
      this.bar(dark, .006, s*.093,1.617,.258, s*.087,1.617,.155);
      if (pack) {
        const x = s * .11;
        this.bar(dark,.018, s*.081,1.398,-.049, x,1.475,.067);
        this.bar(dark,.018, x,1.475,.067, x,1.464,.146);
        this.bar(dark,.018, x,1.464,.146, x,1.413,.185);
        this.bar(dark,.018, x,1.413,.185, x,1.355,.181);
        this.bar(dark,.018, x,1.355,.181, s*.133,1.26,.131);
        this.bar(dark,.018, s*.133,1.26,.131, s*.182,1.194,.011);
        this.bar(dark,.016, s*.182,1.194,.011, s*.112,1.152,-.148);
      }

      this.sleeve(coat,.07, s*.161,1.41,.104, s*.238,1.141,.19);
      this.oval(panel, s*.233,1.157,.187, .058,.061,.057);
      this.sleeve(coat,.052, s*.235,1.143,.19, s*.226,1.09,.352);
      this.bar(panel,.043, s*.226,1.10,.326, s*.225,1.089,.365);
      this.oval(dark, s*.225,1.096,.396, .042,.042,.052,.1);
      this.oval(skin, s*.225,1.075,.425, .035,.024,.02);

      // The ball of each foot bears on its own pedal. One foot stands on
      // the pavement at a stop while the cranks retain their actual phase.
      const planted = waiting && s === -1, x = s * (planted ? .161 : .116);
      const sole=planted?0:.316+s*.17*Math.cos(phase), toe=planted?-.042:s*.17*Math.sin(phase);
      const y=sole+.08,z=toe-.084,dy=.96-y,dz=z+.13,reach=Math.hypot(dy,dz);
      const bend=Math.sqrt(Math.max(0,.444**2-reach**2/4))/reach;
      const ky=(.96+y)/2+dz*bend,kz=(z-.13)/2+dy*bend;
      this.sleeve(denim,.078,s*.098,.96,-.13,x,ky,kz);
      this.oval(denim, x,ky,kz, .063,.063,.063);
      this.sleeve(denim,.058,x,ky,kz,x,y,z);
      this.bar(grip, .044,x,y+.046,z,x,y,z);
      this.oval(dark, x,sole+.053,toe-.042, .055,.046,.123,-.1);
      this.oval(shell, x,sole+.014,toe-.042, .057,.014,.126);
    }
  }

  actor(position: THREE.Vector3, tangent: THREE.Vector3, bike: boolean, travel: number, seed: number, waiting: boolean, detailed = false) {
    this.pose.position.copy(position);
    this.pose.rotation.set(-Math.asin(tangent.y), Math.atan2(tangent.x, tangent.z), 0, 'YXZ');
    this.pose.updateMatrix();
    const coat = coats[seed % coats.length];
    const phase = travel * (bike ? 2 * Math.PI / 4.1 : 2 * Math.PI / 1.42);
    const hipY = bike ? .96 : .9 + (waiting ? 0 : .024 * Math.cos(2 * phase));
    const hipZ = bike ? -.13 : 0, headZ = bike ? .18 : .03;
    if (bike) {
      this.bicycle(travel, coat, detailed);
      if (detailed) return this.rider(seed % coats.length, phase, waiting);
    }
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
      // Avoid re-uploading unused close-up slots when the street is distant.
      if (mesh !== this.wheels) {
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceColor!.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
        mesh.instanceColor!.addUpdateRange(0, mesh.count * 3);
      }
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
