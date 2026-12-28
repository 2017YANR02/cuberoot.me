import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pi, both, type Hotel, type Mat } from './space-shanghai-conference-lobby-kit';
import type { Vec3 } from './space-state';

// Upholstery returns into the arms as one continuous welt. The higher wing
// chairs, low settees and smaller dining chairs share this curved section.
export function chair(k: Hotel, x: number, z: number, angle: number, mat: Mat,
    style: 'wing' | 'love' | 'dining' | 'round' | 'linen' = 'round', accent?: Mat, y = 0) {
  const { m, place, add, strip, box, bar } = k;
  const love = style === 'love', small = style === 'dining' || style === 'linen';
  const a = love ? .917 : small ? .306 : .458;
  const b = small ? .29 : .432;
  const n = small ? 7 : love ? 14 : 11;
  const low = small ? .419 : .369;
  const half = (small ? .356 : style === 'wing' ? .532 : .598) * pi;
  k.mark(x, z, a * 1.45);
  place(x, y, z, angle, () => {
    if (style === 'linen') {
      add(mat, new THREE.CylinderGeometry(.285,.331,.424,10,1,true).scale(.91,1,.97),0,.212,0);
    } else if (small || style === 'wing') {
      for (const i of both) for (const j of both) {
        bar(m.walnut, [i*a*.64, 0, j*b*.65], [i*a*.54, low, j*b*.56], small ? .035 : .045);
      }
    } else {
      add(m.wenge, new THREE.CylinderGeometry(a*.92,a*.86,.129,n,1,true).scale(1,1,b/a),0,.0645,0);
      add(mat, new THREE.CylinderGeometry(a*.967,a*.95,.239,n,1,true).scale(1,1,b/a),0,.239,0);
    }
    const seat = small ? .285 : a * .978;
    add(mat, new THREE.CylinderGeometry(seat*.963,seat,.123,n+2).scale(1,1,b/a),0,low+.012,.012);
    const foot = small ? low - .042 : style === 'wing' ? low - .05 : .133;
    function edge(t: number, outer: boolean, top: boolean): Vec3 {
      const r = (2*t-1) * half, wing = Math.cos(r);
      const h = small ? .632 + .264 * wing : style === 'wing' ? .682 + .416 * Math.max(0,wing)
        : .617 + .237 * wing;
      const turn = outer ? .019 : -.071;
      return [(a+turn) * Math.sin(r), top ? h + (outer ? .011 : 0) : foot,
        -Math.cos(r) * (b + turn) - (top ? .047 : 0)];
    }
    strip(mat, n, (t, high) => edge(t, false, high));
    strip(mat, n, (t, high) => edge(1-t, true, high));
    strip(mat, n, (t, high) => edge(t, high, true));
    for (const end of [0,1]) strip(mat, 1, (t, high) => edge(end, t === end, high));
    if (accent) {
      const pillow = new RoundedBoxGeometry(.421,.339,.171,1,.072).rotateZ(love ? -.14 : .094).rotateX(-.24);
      add(accent, pillow, love ? a*.457 : 0, .602, -.142);
    }
    if (love) {
      box(m.walnut, 0, .107, 0, .97,.097,.38);
      if (accent) add(m.boucle, new RoundedBoxGeometry(.372,.293,.147,1,.063).rotateZ(.171).rotateX(-.29),-.444,.592,-.162);
    }
  });
}

export function table(k: Hotel, x: number, z: number, angle: number, w: number, d: number, h: number, round = false) {
  const { m, place, box, cylinder } = k;
  k.mark(x,z,Math.min(w,d)*.597,.394);
  place(x,0,z,angle,()=>{
    if (round) {
      cylinder(m.piano,0,.032,0,w*.266,.064,w*.242,12);
      cylinder(m.gold,0,h*.5,0,.046,h-.046,.035,8,true);
      cylinder(m.walnut,0,h-.022,0,w*.5,.044,w*.5,16);
    } else {
      box(m.piano,0,.034,0,w*.44,.068,d*.498);
      box(m.piano,0,h*.5,0,.079,h-.078,.079);
      box(m.gold,0,h-.059,0,w*.894,.032,d*.88);
      box(m.walnut,0,h-.02,0,w,.04,d);
    }
  });
}

export function tea(k: Hotel, x: number, y: number, z: number) {
  const { m, cylinder, add } = k;
  cylinder(m.satin,x,y+.009,z,.078,.016,.082,11);
  cylinder(m.satin,x,y+.049,z,.032,.071,.047,10,true);
  cylinder(m.walnut,x,y+.08,z,.042,.004,.042,10);
  add(m.satin,new THREE.TorusGeometry(.021,.006,4,8).scale(1.13,1,1),x+.049,y+.054,z);
}

export function blossom(k: Hotel, x: number, y: number, z: number, size = 1) {
  const { m, place, turn, bar, orb } = k;
  place(x, y, z, 0, () => {
    turn(m.piano,0,0,0,[[.087*size,0],[.142*size,.257*size],[.121*size,.33*size],[.085*size,.352*size]],1,12);
    for (let j=0; j<8; j++) {
      const a=j*2.4,r=(.136+.147*Math.cos(j*2.16)**2)*size;
      const p=Math.sin(a)*r, q=Math.cos(a)*r, h=(.682+.162*Math.cos(1.12*j))*size;
      bar(m.garnet,[0,.268*size,0],[p,h,q],.012*size);
      for (const s of [.711,.942]) {
        orb(m.garnet,p*s+(s-.8)*size*.149,h*s,q*s,.066*size,.087*size,.065*size);
      }
    }
  });
}

export function palm(k: Hotel, x: number, z: number, size = 1) {
  const { m, place, turn, cylinder, bar, strip } = k;
  k.mark(x,z,.784*size,.57);
  place(x,0,z,0,()=>{
    turn(m.wenge,0,0,0,[[.251*size,.0],[.334*size,.046*size],[.36*size,.441*size],[.392*size,.706*size]],1,16);
    cylinder(m.gold,0,.706*size,0,.394*size,.046,.393*size,16,true);
    cylinder(m.walnut,0,.711*size,0,.369*size,.019,.369*size,16);
    for (let j=0;j<13;j++) {
      const a=j*2.399, sx=Math.sin(a),sz=Math.cos(a);
      const reach=(.499+.489*Math.sin(j*3.87)**2)*size;
      const h=(1.148+.683*Math.cos(j*4.186)**2)*size;
      const stem:Vec3=[.35*reach*sx,h,.35*reach*sz];
      bar(m.leaf,[sx*.097*size,.692*size,sz*.097*size],stem,.019*size);
      // Two folded lobes meet at the raised midrib.
      for (const s of both) {
        strip(j%3===0 ? m.olive : m.leaf,6,(u,edge) => {
          const v=s>0 ? u : 1-u;
          const d=reach*(.334+v*.843);
          const width=(.016+Math.sin(v*pi)*.144)*size*(edge?s:0);
          return [d*sx+sz*width, h+(.887*v+.353*Math.sin(v*pi))*size-.697*Math.abs(width), d*sz-sx*width];
        });
      }
    }
  });
}
