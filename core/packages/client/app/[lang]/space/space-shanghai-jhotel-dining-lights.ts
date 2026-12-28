import * as THREE from 'three';
import type { Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import { ceiling, net, xyz } from './space-shanghai-jhotel-dining-plan';

// Width follows the aisle around the glass dining room. The undulating
// fringe is made of separate cut pendants. Its lower edge and radial
// folds have different periods, as on the hotel's layered silk-skirt light.
function ribbon(t: number, u: number, drop: number): Vec3 {
  const a = 120.62 + 100.57*t;
  const corner = Math.exp(-(((a - 139.3)/20.78)**2));
  // In the west bays the inner crown posts turn towards the aisle.
  // Taper onto the inside of their luminous collars, clear of both walls.
  const narrow = THREE.MathUtils.smoothstep(a, 164, 185);
  const width = THREE.MathUtils.lerp(.887 + .413*corner + .142*Math.cos(27*t) + .102*Math.sin(52*t), .244, narrow);
  const centre = 20.743 + 3.587*corner + .329*Math.sin(34.2*t) + .086*Math.sin(75.5*t);
  const r = THREE.MathUtils.lerp(centre - .632*Math.exp(-(((a-122)/4.3)**2)), 20.077 + .042*Math.cos(54*t), narrow);
  const s = .618*u + .351*t;
  const depth = .471 + .173*Math.sin(44*t + 2.7*u) + .079*Math.cos(101*t - 1.3*u)
    + .24*(1-u*u) + .073*Math.sin(9*s);
  return xyz(a + drop*.169*Math.cos(48*t - 1.81*u), r + u*width + drop*(.097-.06*narrow)*Math.sin(77*t+2.3*u),
    ceiling + .006 - drop*depth);
}

export function crystalSkirt(k: Studio) {
  const { m } = k;
  const flutes: number[][] = [[],[],[]];
  const planes = 7, count = 253;
  // Overlapping scallops hang at different heights between the rods.
  for (let i=0; i<3; i++) {
    net(k, m.crystal, 88, 2, (t,v) => {
      const depth = .446 + .159*Math.sin(Math.PI*v) + .106*Math.cos(t*34+2.6*i);
      return ribbon(t, (i+1.08*v-.04)*2/3-1, depth);
    }, true);
  }
  for (let row=0; row<planes; row++) {
    const u = 2*row/(planes-1) - 1;
    // Each narrow rail is the bright underside of a ceiling mount.
    net(k, m.glow, 81, 1, (t,v) => ribbon(t, u + .087*(v-.5), .032), true);
    for (let i=0; i<count; i++) {
      const t = (i+.5+.246*Math.cos(row*Math.PI))/count;
      const tip = .945+.081*Math.sin(i*1.79+row*3.1);
      const upper=ribbon(t,u,0), lower=ribbon(t,u,tip);
      const top: Vec3[]=[], bottom: Vec3[]=[];
      for (let j=0; j<3; j++) {
        const angle=2*Math.PI*j/3 + .473*row + i*.11;
        const x=Math.cos(angle), z=Math.sin(angle);
        top.push([upper[0]+.031*x,upper[1],upper[2]+.031*z]);
        bottom.push([lower[0]+.033*x,lower[1]+.008*j,lower[2]+.033*z]);
      }
      for (let j=0; j<3; j++) {
        const next = (j+1)%3;
        const faces = flutes[(i*7 + row*2 + j)%3];
        faces.push(...top[j],...top[next],...bottom[j],...bottom[j],...top[next],...bottom[next]);
      }
      flutes[1].push(...bottom[0],...bottom[1],...bottom[2]);
    }
  }
  flutes.forEach((pos,i)=>{
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    mesh.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length*2/3),2));
    mesh.computeVertexNormals();
    k.add([m.crystal,m.glow,m.silver][i], mesh);
  });
}
