import * as THREE from 'three';
import type { XYZ } from './kit';

export const steel = 0x8b9ba4, white = 0xe0e3df, ink = 0x202f41, blue = 0x0872b6, orange = 0xf15c20;
const slate = 0x41525d, glass = 0x315369;

// One instanced draw per spatial cluster, including tilted canopy struts,
// seat backs, timing tripods and lane reflectors. No work in the frame loop.
export class Structure {
  private matrices: THREE.Matrix4[] = [];
  private colors: number[] = [];

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number,
      tilt = 0, yaw = 0) {
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, tilt));
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(x,y,z), rotation, new THREE.Vector3(w,h,d));
    this.matrices.push(matrix);
    this.colors.push(color);
  }

  beam(a: XYZ, b: XYZ, width: number, color: number, depth = width) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const axis = end.clone().sub(start), length = axis.length();
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), axis.normalize());
    this.matrices.push(new THREE.Matrix4().compose(start.lerp(end,.5), turn,
      new THREE.Vector3(width,length,depth)));
    this.colors.push(color);
  }

  mesh(name: string) {
    const material = new THREE.MeshStandardMaterial({roughness: .63, metalness: .16});
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, this.matrices.length);
    const tint = new THREE.Color();
    this.matrices.forEach((matrix, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tint.setHex(this.colors[i]));
    });
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

export function grandstand(s: Structure) {
  const roof = -37;
  // The cantilever rises over the racing side. Its steel spine is exposed
  // beneath the lighter roof skin and anchored to the rear buttresses.
  s.box(-26.1,8.25,roof,11.9,.17,81,white,.133);
  s.box(-20.2,8.89,roof,.18,.43,81,blue);
  s.box(-31.4,3.62,roof,.26,7.26,79.6,slate);
  s.box(-21.4,.54,roof,.35,1.15,80,ink);
  for (let j=0; j<=10; j++) {
    const z = roof + 40 - 8*j;
    s.box(-30.84,3.56,z,.39,7.2,.4,white);
    s.beam([-30.85,5.8,z],[-20.21,8.83,z],.23,ink);
    s.beam([-30.85,7.44,z],[-20.21,8.83,z],.14,steel);
    s.beam([-34.2,0,z],[-30.85,7.1,z],.25,slate);
    s.beam([-30.9,3.9,z],[-26.8,6.94,z],.22,white);
    for (let k=0;k<7;k++) {
      const x = -30.8+1.39*k;
      s.beam([x,7.43+k*.182,z],[x+1.39,6.21+k*.394,z],.075,steel);
    }
    s.box(-21.46,1.44,z,.05,1.15,.05,steel);
  }
  s.box(-21.46,2.01,roof,.064,.064,80,steel);

  // Seat banks have individual backs, with regular stepped access aisles.
  for (let row=0; row<10; row++) {
    const x=-22.05-row*.866, y=1.11+row*.379;
    s.box(x,y-.19,roof,.87,.38,80,steel);
    for (let bay=0;bay<10;bay++) {
      const z = roof+36-8*bay;
      const coat = [blue,0x113968,0x476ea0,0xc8d2d8][(bay+Math.floor(row/3))%4];
      s.box(x,y+.24,z,.54,.12,6.92,ink);
      for (let seat=0;seat<12;seat++) {
        s.box(x-.22,y+.41,z+seat*.577-3.17,.125,.48,.502,coat,.15);
      }
    }
  }
}

export function timingHouse(s: Structure) {
  const z = -31;
  // Set-back pit bays, recessed door leaves, a balcony and two bands of
  // outward-leaning tinted glass behind a projecting white cornice.
  s.box(28,2,z,10,4.1,64,slate);
  for (let i=0;i<10;i++) {
    const c = z+28.8-6.4*i;
    s.box(22.91,1.87,c,.21,3.56,5.82,ink);
    // Raised shutters expose the dark bay and tool cabinet behind the jamb.
    const lift = i===2 || i===7 ? 2.55 : i===3 ? 1.26 : 0;
    s.box(22.78,1.66+lift/2,c,.09,3.22-lift,5.37,steel);
    for (let j=0;j<6;j++) {
      const y = .4+j*.47;
      if (y>lift) s.box(22.71,y,c,.056,.035,5.38,slate);
    }
    if (lift>2) {
      s.box(22.37,.79,c-1.45,.82,1.58,1.77,blue);
      s.box(22.36,1.61,c-1.45,.89,.09,1.84,white);
    } else if (!lift) {
      for (const dz of [-1.56,0,1.56]) s.box(22.7,2.05,c+dz,.09,.36,1.31,glass);
    }
    s.box(22.67,3.58,c,.07,.17,5.32,i%3 ? blue : orange);
    s.box(22.49,1.96,c-3.07,1.05,3.91,.28,white);
  }
  s.box(26.8,4.15,z,13.4,.45,66,white);
  s.box(20.13,4.15,z,.15,.19,66,blue);
  s.box(20.45,4.79,z,.058,.05,65.2,steel);
  s.box(20.45,5.33,z,.069,.065,65.2,ink);
  for (let n=0;n<=32;n++) s.box(20.45,4.84,z+32-2*n,.05,1,.07,steel);
  for (let i=0;i<2;i++) {
    const y = 4.4+3.27*i;
    const w = i ? 21 : 46;
    s.box(27.8,y+1.48,z,9.9,3,w,ink);
    s.box(22.48,y+1.51,z,.21,3.12,w,glass,.16);
    s.box(27.24,y+3.16,z,12.75,.34,w+1.56,white);
    s.box(20.85,y+2.96,z,.21,.21,w+1.43,slate);
    for (let n=-Math.floor(w/4);n<=w/4;n++) {
      s.box(22.31,y+1.51,z+2*n,.12,3.11,.092,steel,.16);
    }
    for (const side of [-1,1]) s.box(22.65,y+1.5,z+side*w/2,1.55,3.12,.16,white);
  }
  for (let n=0;n<3;n++) {
    const h=4.66-n*.88, d=z+5-5*n;
    s.box(27,11+h/2,d,.112,h,.112,ink);
    s.box(27,11+h,d,.16,.18,.16,orange);
    s.box(27.3,10.61,d,2.38,1.2,1.5,steel);
  }
}

export function gantry(s: Structure, z: number) {
  for (const side of [-1,1]) {
    s.box(side*17.68,1.3,z,1.77,2.64,2.67,ink);
    s.box(side*17.68,1.9,z,1.8,.48,2.71,blue);
    for (const dz of [-.86,.86]) {
      s.beam([side*17.68,1.9,z+dz],[side*16.8,8.79,z+dz],.56,white);
      s.beam([side*17.68,5.68,z+dz],[side*14,7.24,z+dz],.39,slate);
    }
    s.box(side*17.37,5.5,z,1.02,5.86,.38,blue,.122*side);
    s.box(side*16.83,6.3,z,1.39,3.94,1.33,ink);
  }
  for (const y of [7.02,8.93]) {
    for (const dz of [-.94,.94]) s.box(0,y,z+dz,35,.19,.19,white);
  }
  for (let i=0;i<18;i++) {
    const x=-17.1+1.9*i;
    s.beam([x,7.02,z-.9],[x+1.9,8.93,z-.9],.142,steel);
    s.box(x,7.02,z,.12,.14,1.98,steel);
    s.box(x,8.93,z,.12,.14,1.98,steel);
  }
  s.box(0,7.97,z+.8,34.8,1.8,.48,ink);
  s.box(0,7.97,z-.81,34.8,1.78,.38,slate);
  s.box(0,6.93,z+.95,34.9,.14,.21,blue);
}

export function startSignals(parent: THREE.Group, s: Structure, z: number) {
  const lens = new THREE.CylinderGeometry(.266,.27,.052,24).rotateX(Math.PI/2);
  const lights = new THREE.InstancedMesh(lens,
    new THREE.MeshBasicMaterial({color:0x20ff90, toneMapped:false}),5);
  lights.name = 'Launch signals';
  for (let i=0;i<5;i++) {
    const x=(i-2)*.88;
    s.box(x,6.44,z+.67,.754,.86,.6,0x121822);
    s.box(x,6.78,z+1.13,.744,.087,.44,ink);
    lights.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,6.39,z+.994));
  }
  parent.add(lights);
}
