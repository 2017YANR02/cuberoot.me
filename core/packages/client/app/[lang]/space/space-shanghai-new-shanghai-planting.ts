import * as THREE from 'three';
import { signs, tau, type Kit } from './space-shanghai-new-shanghai-kit';
import type { Vec3 } from './space-state';

// Leaves share a folded midrib. Size and azimuth are deterministic so that
// remeshing for the web and for Blender gives the same contact shadows.
export function foliage({ m }: Kit, x: number, y: number, z: number, scale: number, count = 19) {
  for (let i = 0; i < count; i++) {
    const a = i*2.398 + x + z, c = Math.cos(a), s = Math.sin(a);
    const r = .53 - i/count*.304, h = .243 + i/count*.452;
    const p = (d: number, height: number, u = 0): Vec3 =>
      [x + scale*(c*d-s*u), y + scale*height, z + scale*(s*d+c*u)];
    for (const side of signs) {
      const edge = p(.69*r,h*.826,.073*side);
      m.leaf.triangle(p(0,0), edge, p(r*.615,h));
      (i%3 ? m.leaf : m.lime).triangle(p(r*.615,h), edge, p(r,h*(.51+.4*i/count)));
    }
  }
}

export function planter(k: Kit, x: number, y: number, z: number, size: number) {
  const { drum, m } = k;
  drum(m.white,x,y+.151*size,z,.206*size,.302*size,.154*size,10);
  drum(m.ink,x,y+.295*size,z,.194*size,.031*size,.191*size,10);
  foliage(k,x,y+.302*size,z,size*.793,14);
}

export function indoorTree(k: Kit, x: number, y: number, z: number) {
  const { m, g, box } = k;
  box(m.stone,x,y+.168,z,1.915,.336,1.915);
  box(m.black,x,y+.343,z,1.73,.026,1.73);
  m.walnut.strut([x,y+.332,z],[x+.075,y+2.74,z],.159,8);
  for (let j = 0; j < 8; j++) {
    const a = j*tau/8;
    foliage(k,x+.58*Math.cos(a),y+.351,z+.58*Math.sin(a),.93,12);
  }
  for (let i = 0; i < 12; i++) {
    const a = i*2.398, r = .728 - .034*i, h = 1.966 + .157*i;
    const px=x+Math.cos(a)*r, pz=z+Math.sin(a)*r;
    m.walnut.strut([x+.03,y+h*.636,z],[px,y+h,pz],.056);
    const canopy = new THREE.IcosahedronGeometry(.624,0).scale(.979,1.191,1.049);
    g.add(canopy, i%4 ? m.leaf.material : m.lime.material, [px,y+h,pz]);
    foliage(k,px,y+h-.157,pz,1.679,12);
  }
}

export function flowerUrn(k: Kit, x: number, y: number, z: number) {
  const { drum, m } = k;
  drum(m.brass,x,y+.593,z,.858,1.178,.565,18);
  for (let i = 0; i < 3; i++) {
    const r=.61+i*.122;
    drum(m.brass,x,y+.11+i*.475,z,r+.031,.068,r,18);
  }
  drum(m.leaf,x,y+1.21,z,.728,.14,.839,16);
  for (let j = 0; j < 18; j++) {
    const a = j*2.4, d = .203 + j*.033;
    const u = x+d*Math.cos(a), v = z+d*Math.sin(a), h = y + 1.467 - d*.227;
    if (j%3 === 1) foliage(k,u,h-.174,v,.62,9);
    drum(j%3 === 2 ? m.brass : m.red, u, h, v, .156, .19, .074, 6);
  }
}
