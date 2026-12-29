import * as THREE from 'three';
import type { XYZ } from './kit';

// Centre, two section radii, optional tint. The first radius lies along the
// projected width axis. Consecutive sections share normals, including the seam.
type Section = [...XYZ, number, number?, number?];
type Surface = {
  // An opening in a loft can become the first ring of a branch. Sharing
  // the vertices keeps the normals continuous even in the grip morphs.
  opening?: [firstRow: number, lastRow: number, firstSide: number, lastSide: number];
  base?: number[];
  sculpt?: (row: number, angle: number, point: THREE.Vector3, color: THREE.Color) => void;
};
const pi = Math.PI;

export const skin = 0xc58666, shade = 0xab694c, cuff = 0x17212d, stitch = 0xb7c3cb;
export const across: XYZ = [1,0,0], up: XYZ = [0,1,0], forward: XYZ = [0,0,-1];

// Vertices carry the different fabric, trim and skin colours so even the
// fingernails, seams and buttons can stay in the same draw as the hand.
export class DriverMesh {
  private positions: number[] = [];
  private tint: number[] = [];
  private indices: number[] = [];

  loft(color: number, rows: Section[], count=12, width: XYZ=across, axis?: XYZ, surface?: Surface) {
    const start = this.positions.length / 3;
    const {opening,base,sculpt} = surface ?? {};
    const boundary: number[] = [];
    if (opening) {
      const [first,last,left,right] = opening;
      for (let j=left;j<right;j++) boundary.push(start+first*count+j);
      for (let i=first;i<last;i++) boundary.push(start+i*count+right);
      for (let j=right;j>left;j--) boundary.push(start+last*count+j);
      for (let i=last;i>first;i--) boundary.push(start+i*count+left);
    }
    if (base && base.length!==count) throw new Error('Mismatched driver mesh rings');
    const p = rows.map(([x,y,z])=>new THREE.Vector3(x,y,z));
    const normal = new THREE.Vector3(), side = new THREE.Vector3(), depth = new THREE.Vector3();
    const paint = new THREE.Color(), section = new THREE.Color(), point = new THREE.Vector3();
    rows.forEach((row,i)=>{
      if (axis) normal.set(...axis);
      else normal.subVectors(p[Math.min(i+1,p.length-1)],p[Math.max(0,i-1)]).normalize();
      depth.crossVectors(normal,side.set(...width)).normalize();
      side.crossVectors(depth,normal);
      const offset = start+i*count;
      section.setHex(row[5] ?? color);
      for (let j=0;j<count;j++) {
        const angle = j*2*pi/count, a = Math.cos(angle)*row[3], b = Math.sin(angle)*(row[4] ?? row[3]);
        point.copy(p[i]).addScaledVector(side,a).addScaledVector(depth,b);
        paint.copy(section);
        sculpt?.(i,angle,point,paint);
        this.positions.push(point.x,point.y,point.z);
        this.tint.push(paint.r,paint.g,paint.b);
        if (!i && !base) continue;
        if (opening && i>opening[0] && i<=opening[1] && j>=opening[2] && j<opening[3]) continue;
        const left = offset+j, right = offset+(j+1)%count;
        const a0 = !i && base ? base[j] : left-count;
        const a1 = !i && base ? base[(j+1)%count] : right-count;
        this.indices.push(a0,a1,left, a1,right,left);
      }
    });
    const end = start+(p.length-1)*count;
    for (let j=1;j<count-1;j++) {
      if (!base) this.indices.push(start,start+j+1,start+j);
      this.indices.push(end,end+j,end+j+1);
    }
    return boundary;
  }

  oval(color: number, [x,y,z]: XYZ, [w,h,d]: XYZ, sides=12, rings=7) {
    const rows: Section[] = [];
    for (let i=0;i<=rings;i++) {
      const angle = (i/rings-.5)*pi, radius = Math.max(.05,Math.cos(angle));
      rows.push([x,y+Math.sin(angle)*h,z,radius*w,radius*d]);
    }
    this.loft(color,rows,sides,across,up);
  }

  mesh(name: string, material: THREE.Material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(this.tint,3));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name = name;
    return mesh;
  }
}
