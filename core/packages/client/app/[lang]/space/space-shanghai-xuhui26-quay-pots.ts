import { BufferAttribute, Mesh, type BufferGeometry } from 'three';
import { block, localFace, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bearing, grade, origin } from './space-shanghai-long-shore-survey';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { ring, tau } from './space-xuhui-kit';

// The two groups of round tree tubs between the conveyor and the river.
// Counts and location: Tian Fangfang, https://oss.gooood.cn/uploads/2019/04/11-gooood-idea-48.jpg
// Rolled silver skin, inset base and exposed feet:
// https://www.thepaper.cn/newsDetail_forward_12262555
// https://imagepphcloud.thepaper.cn/pph/image/126/757/112.jpg
// Use the ten-sided cores from quayTrees. No new soil or foliage.
const sides = 10, radius = .618, angle = tau/sides;
const directions = ring(0,0,1,sides);
type Section = [radius: number, height: number];

// The supporting core and its stone rim have radii .589 and .637.
// Taper the sleeve between them, fold in over the .538 m soil bed
// and tuck the lower edge back over the recessed plinth.
const profile: Section[] = [
  [.600,grade-.006],[.600,.282],[radius,.289],
  [.653,1.071],[.537,1.067],[.528,1.048],
];

function wrap(steel: Members, u: number, v: number) {
  const p = ([x,z]: Point, [r,h]: Section): Vec3 => [u+r*x,h,v+r*z];
  for (let i=0; i<sides; i++) {
    const a = directions[i], b = directions[(i+1)%sides];
    for (let j=1; j<profile.length; j++) {
      const lo = profile[j-1], hi = profile[j];
      steel.quad(p(a,lo),p(a,hi),p(b,hi),p(b,lo),i*angle*radius,lo[1],(i+1)*angle*radius,hi[1]);
    }
  }
  // Inferred foot spacing. The lower ends seat in the paving, the
  // upper ends turn in under the skirt. Do not add a second base disc.
  for (const side of [1,4,8]) {
    const at = localFace(u,v,(side+.5)*angle-Math.PI/2);
    const a = at(-.041,grade-.005,.59), b = at(.041,grade-.005,.59);
    const c = at(.035,.293,.57), d = at(-.035,.293,.57);
    steel.quad(a,b,c,d);
    steel.triangle(a,d,at(-.041,grade-.005,.565));
    steel.triangle(b,at(.041,grade-.005,.565),c);
  }
}

function millFinish(geo: BufferGeometry) {
  const p = geo.getAttribute('position'), n = geo.getAttribute('normal'), uv = geo.getAttribute('uv');
  const tint = new BufferAttribute(new Uint8Array(3*p.count),3,true);
  for (let i=0; i<p.count; i++) {
    const y = p.getY(i), ny = n.getY(i);
    let value: number;
    if (ny<-.001 && ny>-.5) {
      // Shade the sleeve as one cylinder, retaining the turned edges.
      const theta = uv.getX(i)/radius;
      n.setXYZ(i,Math.cos(theta),0,Math.sin(theta));
      value = .83+.17*Math.min(1,y);
    } else if (ny>.9) value = y>1.069 ? .97 : .39;
    else if (ny<=.001) value = ny<-.5 ? .19 : .109;
    else value = .36;
    tint.setXYZ(i,value,value,value);
  }
  geo.setAttribute('color',tint);
  geo.rotateY(-bearing);
}

export const xuhuiQuayPots: ShanghaiSite = {
  key: 'xuhuiQuayPots', ways: [], requires: ['relation/9653742'],
  build(lots, material) {
    const { g, finish, group } = block('Beipiao quay planters',origin,lots,material);
    const steel = new Members(g,finish('Brushed sleeves',0xceccc6,.383,.425,.026));
    steel.material.userData.spaceShaderKey = 'xuhui-steel-v1';
    steel.material.vertexColors = true;
    for (const [v0,rows] of [[12,6],[70.56,5]]) {
      for (let i=0; i<4; i++) for (let j=0; j<rows; j++)
        wrap(steel,118.55+i*3.73,v0+j*4.29);
    }
    steel.flush(millFinish);
    const result = group();
    // The original tubs and trees already cast their shadows.
    for (const mesh of result.children) if (mesh instanceof Mesh) mesh.castShadow = false;
    return result;
  },
};
