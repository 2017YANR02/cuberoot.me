import * as THREE from 'three';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { type Face, type Plan, onFace, ribbon } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { shanghaiStreetMaterial } from './space-shanghai-streets';

type Finish = (name: string, ...options: Parameters<MaterialFactory>) => THREE.Material;

export function paving(finish: Finish, name = 'forecourt paving') {
  const m = shanghaiStreetMaterial((...args) => finish(name, ...args), true, true);
  m.userData.spaceShaderKey = 'pudong-bund-street-true-true';
  return m;
}

// Bring an apron down to ground at the kerb. UVs give the existing street
// shader a row of small, warm pools of light underneath each canopy.
export function apron(g: CityGeometry, face: Face, m: THREE.Material, left: number, right: number,
  near: number, far: number, top: number, pitch = 14, lightRow = 0, spread = 4) {
  const h = top + .38;
  const geo = new THREE.BoxGeometry(right - left, h, far - near)
    .translate((left + right) / 2, top - h / 2, (near + far) / 2);
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
  for (let k = 0; k < pos.count; k++) {
    uv.setXY(k, pos.getX(k) / pitch, (pos.getZ(k) - lightRow) / spread);
  }
  onFace(g, face, geo, m);
}

export function pavedLot(g: CityGeometry, points: [number, number][], m: THREE.Material, top = -.04,
  lights?: Face, pitch = 14) {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: top + .39, bevelEnabled: false, steps: 1 });
  geo.rotateX(-Math.PI / 2).translate(0, -.39, 0);
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
  const [x,,z] = lights?.(0, 0) ?? [0,0,0];
  const [ax,,az] = lights?.(1, 0) ?? [1,0,0];
  const c = ax - x, s = az - z;
  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i) - x, dz = pos.getZ(i) - z;
    uv.setXY(i, (dx*c + dz*s)/pitch, (dz*c - dx*s)/5.2);
  }
  g.add(geo, m);
}

// Use one pair of offsets per station. Independent rectangles on a tight
// bend leave triangular holes between successive outside edges.
export function path(g: CityGeometry, points: Plan, width: number, y: number, surface: THREE.Material,
  options: { closed?: boolean; pitch?: number; curb?: THREE.Material; rail?: number } = {}) {
  const { closed = false, pitch = 11, curb, rail = .13 } = options;
  const line = new THREE.CatmullRomCurve3(points.map(([x,z]) => new THREE.Vector3(x,0,z)), closed);
  const n = Math.max(points.length*3, Math.ceil(line.getLength()/1.5));
  const stations = line.getSpacedPoints(n).map((p,i) => {
    const v = line.getTangentAt(i/n);
    return (u: number, h: number): Vec3 => [p.x-v.z*u,h,p.z+v.x*u];
  });
  const side = (d: number,h: number) => stations.map(f => f(d,h));
  ribbon(g,side(-width/2,y),side(width/2,y),surface,(s,v) => [s/pitch,v*2-1]);
  if (!curb) return;
  for (const sign of [-1,1]) {
    const d = sign*width/2;
    const rim = side(d,y+rail), outside = side(d+sign*.17,y+rail);
    const pair = (a: Vec3[], b: Vec3[]) => sign > 0 ? ribbon(g,a,b,curb) : ribbon(g,b,a,curb);
    pair(side(d,y-.2),rim);
    pair(rim,outside);
    pair(outside,side(d+sign*.17,y-.2));
  }
}
