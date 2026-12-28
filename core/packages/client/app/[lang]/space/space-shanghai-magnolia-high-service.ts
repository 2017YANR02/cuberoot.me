import * as THREE from 'three';
import { ribbon, type Point } from './space-shanghai-block';
import { both, type Sky } from './space-shanghai-magnolia-high-kit';
import type { Vec3 } from './space-state';

// The two east-window place settings are dimensioned for close inspection.
// Turned lips and saucers leave a real opening at the top of each cup.
function turned({ g }: Sky, p: Vec3, profile: Point[], mat: THREE.Material, n = 16) {
  g.add(new THREE.LatheGeometry(profile.map(v => new THREE.Vector2(...v)), n), mat, p);
}

export function latte(k: Sky, [x,y,z]: Vec3, withSpoon = false) {
  const { g, m, rod } = k;
  turned(k, [x,y,z], [[.021,.001],[.065,.004],[.079,.014],[.077,.017],[.05,.009],[.02,.008]],m.porcelain);
  turned(k, [x,y,z], [[.026,.007],[.028,.016],[.044,.035],[.052,.059],[.053,.075],
    [.05,.076],[.049,.064]], m.porcelain,20);
  g.add(new THREE.TorusGeometry(.021,.0043,5,12,Math.PI*1.24).rotateZ(-Math.PI*.60),
    m.porcelain,[x+.048,y+.048,z]);
  rod(x,z,y+.065,y+.07,.0497,m.cream,20);
  // White milk is drawn as a small frond tapering into the centre of the crema.
  for (const side of both) for (let i=0;i<4;i++) {
    const a: Vec3[] = [], b: Vec3[] = [];
    for (let j=0;j<=4;j++) {
      const t = j/4, w = (.00031 + .00338*Math.sin(t*Math.PI)) * (1 - .08*i);
      const u = x + side * (.001 + t * (.022 - i*.0033));
      const v = z - .023 + .0101*i + .014*t*t;
      a.push([u,y+.0709,v-w*side]);
      b.push([u,y+.0709,v+w*side]);
    }
    ribbon(g,a,b,m.porcelain);
  }
  if (!withSpoon) return;
  g.box([.049,.0026,.117],[x-.101,y+.0011,z-.01],m.porcelain);
  g.add(new THREE.BoxGeometry(.008,.0035,.09).rotateY(-.132),m.brass,[x-.101,y+.0043,z-.023]);
  g.add(new THREE.SphereGeometry(.014,8,4).scale(.788,.24,1.22),m.brass,[x-.107,y+.005,z+.029]);
}

export function cake(k: Sky, [x,y,z]: Vec3, blue: boolean, sliced = false) {
  const { g, m, rod, pebble } = k;
  const icing = blue ? m.blue : m.coral;
  if (sliced) {
    turned(k, [x,y,z], [[.039,.001],[.087,.008],[.096,.015],[.094,.019],[.067,.009],[.034,.009]],m.porcelain);
    const triangle: Point[] = [[x-.067,z+.042],[x-.067,z-.038],[x-.061,z-.045],[x+.08,z-.001],[x-.061,z+.049]];
    g.extrude({ points: triangle }, y+.008, .006, m.brass);
    const slice: Point[] = [[x-.057,z+.037],[x-.061,z+.01],[x-.059,z-.037],[x+.066,z-.001]];
    g.extrude({ points: slice }, y+.013, .044, m.cream);
    const band = slice.map(([a,b]): Point => [x+(a-x)*1.014,z+(b-z)*1.015]);
    for (let j=0;j<4;j++) g.extrude({ points: band }, y+.016+j*.01,.0067,icing);
    g.extrude({ points: band }, y+.055,.009,icing);
    for (let i=0;i<5;i++) {
      const a=i*Math.PI*.4;
      pebble([x-.032+.009*Math.cos(a),y+.066,z+.009*Math.sin(a)],[.006,.004,.006],m.porcelain,6,3);
    }
    pebble([x-.032,y+.067,z],[.005,.005,.005],m.cream,6,3);
  } else {
    rod(x,z,y,y+.003,.064,m.brass,10);
    rod(x,z,y+.003,y+.035,.049,m.cream,12,.051);
    rod(x,z,y+.034,y+.049,.052,icing,12,.044);
    pebble([x+.01,y+.053,z],[.015,.011,.015],m.porcelain,6,3);
  }
}

export function flowers(k: Sky, [x,y,z]: Vec3, detailed = false) {
  const { m, rod, pebble, line } = k;
  rod(x,z,y,y+.105,.032,m.peacock,9,.021);
  for (const s of both) {
    const top: Vec3 = [x+s*.028,y+.218+s*.029,z+s*.034];
    line([x,y+.096,z],top,.004,m.leaf);
    const tone = s>0?m.coral:m.cream;
    if (!detailed) pebble(top,[.032,.027,.03],tone,7,4);
    else {
      pebble(top,[.021,.022,.022],tone,8,4);
      for (let i=0;i<13;i++) {
        const a=i*2.39996, r=.027-i*.0012;
        const at: Vec3 = [top[0]+r*Math.cos(a),top[1]+i*.0024-.011,top[2]+r*Math.sin(a)];
        pebble(at,[.011,.014,.012],s>0&&i%3?m.coral:m.porcelain,6,3);
      }
    }
    pebble([x+s*.027,y+.151,z+s*.021],[.022,.008,.014],m.olive,6,3);
  }
}

export function planter(k: Sky, x: number, z: number, scale = 1, floor = .004) {
  const { g, m, rod } = k;
  const p = (u: number,y: number,v: number): Vec3 => [x+u*scale,floor+y*scale,z+v*scale];
  rod(x,z,floor,floor+.526*scale,.201*scale,m.grey,12,.257*scale);
  rod(x,z,floor+.522*scale,floor+.556*scale,.265*scale,m.column,12,.265*scale,true);
  rod(x,z,floor+.523*scale,floor+.548*scale,.254*scale,m.coffee,12);
  // Doubly curved blades, folded on the central vein. Each row emerges at
  // a different angle from the pot and curls down towards the gallery.
  for (let i=0;i<11;i++) {
    const az = i*2.39996 + x, c=Math.cos(az), s=Math.sin(az);
    const h = .836 + i * .064, span=.632 - .047*i;
    const base=p(c*.19*span, h, s*.19*span);
    g.beam(p(c*.052,.544,s*.052),base,.014*scale,m.olive);
    const seams: Vec3[] = [], left: Vec3[] = [], right: Vec3[] = [];
    for (let j=0;j<=5;j++) {
      const t = j / 5, w=.103*Math.sin(Math.PI*t) + .004;
      const reach = span*(.19+.93*t);
      const y=h+(.056*i-.155)*t+.196*Math.sin(t*Math.PI*.896);
      seams.push(p(c*reach,y,s*reach));
      left.push(p(c*reach-s*w,y+w*.361,s*reach+c*w));
      right.push(p(c*reach+s*w,y+w*.236,s*reach-c*w));
    }
    ribbon(g,left,seams,i%3?m.leaf:m.olive);
    ribbon(g,seams,right,i%3?m.olive:m.leaf);
  }
}
