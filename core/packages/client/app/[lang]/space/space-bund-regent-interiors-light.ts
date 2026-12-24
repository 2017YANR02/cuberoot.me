import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Authoring only. Narrow contact shadows and lamp bounce are baked before
// Blender import. Store them in the two channels carried by UVMap so moving
// through the city does not require hundreds of dynamic lights or a lightmap.
export type Source = { x: number; y: number; z: number; power: number };

const rays = Array.from({ length: 42 }, (_, i) => {
  const y = 2 * (i + .5) / 42 - 1, r = Math.sqrt(1 - y * y);
  return [Math.cos(2.399963 * i) * r, y, Math.sin(2.399963 * i) * r];
});

class Visibility {
  private cells: Uint8Array;
  private width: number;
  private plane: number;
  private lamps = new Map<number,Source[]>();
  private step: number[];
  private origin: THREE.Vector3;

  constructor(bounds: THREE.Box3, private scale: number, sources: Source[]) {
    const size = bounds.getSize(new THREE.Vector3());
    this.origin = bounds.min;
    this.width = Math.ceil(size.x / scale);
    this.plane = this.width * Math.ceil(size.y / scale);
    this.cells = new Uint8Array(this.plane * Math.ceil(size.z / scale));
    this.step = [1, 1.8, 2.7, 3.7, 4.8, 6, 7.5, 9, 11, 13, 16, 19, 23, 28, 34].filter(r => scale * r < 1.5);
    for (const source of sources) {
      if (source.y < bounds.min.y || source.y > bounds.max.y) continue;
      for (let i = -1; i <= 1; ++i) for (let j = -1; j <= 1; ++j) {
        const key = Math.floor(source.x/2) + i + 100 * (Math.floor(source.z/2) + j);
        const list = this.lamps.get(key) ?? [];
        list.push(source);
        this.lamps.set(key, list);
      }
    }
  }

  // Sweep each triangle and walk the resulting rows at a
  // sub-cell pitch. This handles both the spiral and its very thin trims.
  mark(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, a: number, b: number, c: number) {
    const k = 1 / this.scale;
    const x = (p.getX(a)-this.origin.x)*k, y = (p.getY(a)-this.origin.y)*k, z = (p.getZ(a)-this.origin.z)*k;
    const u = (p.getX(b)-p.getX(a))*k, v = (p.getY(b)-p.getY(a))*k, w = (p.getZ(b)-p.getZ(a))*k;
    const r = (p.getX(c)-p.getX(a))*k, s = (p.getY(c)-p.getY(a))*k, t = (p.getZ(c)-p.getZ(a))*k;
    const span = Math.max(1, Math.ceil(1.35 * Math.max(Math.abs(u-r), Math.abs(v-s), Math.abs(w-t))));
    const rows = Math.max(1, Math.ceil(1.35 * Math.max(Math.abs(u), Math.abs(v), Math.abs(w), Math.abs(r), Math.abs(s), Math.abs(t))));
    for (let i = 0; i <= rows; ++i) {
      const f = i/rows, across = Math.max(1, Math.ceil(f*span));
      const x0 = x + u*f, y0 = y + v*f, z0 = z + w*f;
      for (let j = 0; j <= across; ++j) {
        const h = f*j/across;
        this.cells[Math.floor(x0+(r-u)*h) + this.width*Math.floor(y0+(s-v)*h) + this.plane*Math.floor(z0+(t-w)*h)] = 1;
      }
    }
  }

  shade(geometry: THREE.BufferGeometry, i: number) {
    const { position: p, normal: n, uv } = geometry.attributes;
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const x = (px-this.origin.x)/this.scale + nx*.93;
    const y = (py-this.origin.y)/this.scale + ny*.93;
    const z = (pz-this.origin.z)/this.scale + nz*.93;
    let hidden = 0, weight = 0;
    for (const ray of rays) {
      const dx = ray[0], dy = ray[1], dz = ray[2];
      const cosine = dx*nx + dy*ny + dz*nz;
      if (cosine <= .04) continue;
      weight += cosine;
      for (const r of this.step) {
        if (this.cells[Math.floor(x+dx*r)+this.width*Math.floor(y+dy*r)+this.plane*Math.floor(z+dz*r)]) {
          hidden += cosine / (1 + r*this.scale*2.1);
          break;
        }
      }
    }
    const sky = Math.max(.112, 1 - 1.35 * hidden / weight);
    let light = 0;
    const list = this.lamps.get(Math.floor(px/2)+100*Math.floor(pz/2));
    if (list) for (const lamp of list) {
      const dx = lamp.x-px, dy = lamp.y-py, dz = lamp.z-pz;
      const d2 = dx*dx+dy*dy+dz*dz;
      const incidence = dx*nx + dy*ny + dz*nz;
      if (incidence <= 0 || d2 >= 4) continue;
      light += lamp.power * incidence * (1 - d2/4) / ((.039 + d2) * Math.sqrt(d2));
    }
    uv.setXY(i, sky*uv.getX(i), 1 - 1/(1 + light));
  }
}

export function bakeInterior(group: THREE.Group, sources: Source[]) {
  const objects = (group.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[])
    .filter(mesh => !mesh.material.transparent && !/-(wick|shade)-v1$/.test(mesh.material.userData.spaceShaderKey));
  for (const mesh of objects) {
    const previous = mesh.geometry;
    mesh.geometry = mergeVertices(previous, 1e-5);
    previous.dispose();
  }
  for (const [low,high,pitch] of [[-2,12,.068],[37,42.655,.031],[42.655,49,.048]]) {
    // Only allocate cells near actual geometry. Pad by the longest ray to
    // keep the linear cell index from wrapping at floor and bay boundaries.
    const bounds = new THREE.Box3(), v = new THREE.Vector3();
    for (const { geometry } of objects) {
      const p = geometry.attributes.position;
      for (let i = 0; i < p.count; ++i) {
        const y = p.getY(i);
        if (y >= low && y < high) bounds.expandByPoint(v.fromBufferAttribute(p,i));
      }
    }
    if (bounds.isEmpty()) continue;
    const region = new Visibility(bounds.expandByScalar(1.6), pitch, sources);
    for (const { geometry } of objects) {
      const p = geometry.attributes.position;
      const index = geometry.index!.array;
      for (let i = 0; i < index.length; i+=3) {
        const y = p.getY(index[i]);
        if (y >= low && y < high) region.mark(p, index[i], index[i+1], index[i+2]);
      }
    }
    for (const { geometry } of objects) {
      const p = geometry.attributes.position;
      for (let i = 0; i < p.count; ++i) {
        const y = p.getY(i);
        if (y >= low && y < high) region.shade(geometry, i);
      }
    }
  }
}
