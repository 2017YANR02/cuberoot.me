import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { ceiling, grid, pair, type Kit } from './space-shanghai-bund03-kit';

// The two column rows are offset from the main east rhythm. Use a 560 mm
// section except at the 600 mm end columns (SGA plan p.22).
function posts({ m, box }: Kit) {
  function column(x: number, z: number, width: number, bare = false) {
    const finish = bare ? m.bone : m.chalk;
    box(finish, x, ceiling / 2, z, width, ceiling, width);
    box(m.bone, x, .213, z, width + .063, .429, width + .063);
    box(finish, x, .438, z, width + .042, .032, width + .042);
    box(m.bone, x, 4.089, z, width + .147, .205, width + .147);
    box(m.chalk, x, 4.262, z, width + .225, .147, width + .225);
    for (const s of pair) {
      box(m.steel, x + s * .115, .226, z + width / 2 + .032, .108, .119, .013);
      box(m.iron, x + s * .115, .227, z + width / 2 + .041, .069, .061, .014);
    }
    if (!bare) return;
    for (let j = 0; j < 5; ++j)
      box(m.bone, x, .76 + .674 * j, z, width + .024, .023, width + .024);
    for (const s of pair) for (const t of pair) {
      box(m.bone,x+s*(width*.5-.01),2.245,z+t*(width*.5-.01),.052,3.584,.056);
    }
  }
  for (const x of [grid[0],grid[1],grid[3],grid[5]]) {
    column(x,4.789,.56,x===grid[1]);
    column(x,9.426,.56,x===grid[5]);
  }
  column(27.54,4.789,.6);
  column(31.76,8.46,.6,true);
  column(31.76,14.12,.56);
  column(31.76,19.692,.56);
}

// Service steel, seams and S-cleats run through the low structural bays.
// No pipe or rail may pass above the opening of the east atrium.
function services({ m, box, g, rod }: Kit) {
  for (const [x, lo, hi] of [[6.12,.84,23.485], [8.427,.84,13.94],[11.607,.84,13.94],
    [17.967,.84,13.94],[24.327,.84,13.94],[27.54,.84,23.48],[31.76,1.45,23.48],
    [35.12,3.59,23.48]]) {
    const z = (lo + hi) / 2;
    box(m.bone,x,4.237,z,.219,.294,hi-lo);
    box(m.chalk,x,4.091,z,.312,.054,hi-lo-.017);
  }
  for (const [z, l, r] of [[4.789,4.4,36.917],[9.426,4.4,37.59],[13.856,4.4,37.32],
    [19.692,25.097,38.812],[20.12,4.4,24.81]]) {
    box(m.chalk,(l+r)/2,4.229,z,r-l,.314,.158);
    box(m.bone,(l+r)/2,4.064,z,r-l+.047,.048,.24);
  }
  for (const [z, x, width] of [[3.612,20.437,30.77],[11.85,20.827,31.66],[22.562,21.67,33.721]]) {
    box(m.steel,x,3.934,z,width,.275,.591);
    for (const s of pair) {
      const v = z + .329*s;
      rod(m.white,[x-width/2,3.944,v],[x+width/2,3.944,v],.029,7);
      box(m.bone,x,3.8,z+s*.292,width-.017,.034,.041);
    }
    const count = Math.round(width / 2.281);
    for (let j=0;j<count;++j) {
      const u = x + (j+.5-count/2)*width/count;
      box(m.bone,u,3.934,z,.026,.3,.613);
      if (j%2) continue;
      box(m.iron,u,3.764,z,.721,.061,.328);
      for(let s=0;s<7;++s) box(m.steel,u,3.73,z+.041*(s-3),.694,.026,.019);
      for(const sign of pair) {
        const v = z+sign*.383;
        g.beam([u,3.771,v],[u,4.372,v],.015,m.iron);
      }
      box(m.iron,u,3.796,z,.043,.034,.778);
    }
  }
  for(const [x,lo,hi] of [[5.431,.92,23.35],[9.594,.79,13.873],[15.83,.79,13.873],
    [22.415,.79,13.873],[29.312,.79,23.35],[34.04,3.245,23.35]]) {
    rod(m.iron,[x,3.647,lo],[x,3.647,hi],.024);
    rod(m.steel,[x+.097,3.647,lo],[x+.097,3.647,hi],.042);
    for(let z=lo+.57;z<hi-.08;z+=3.865) {
      box(m.steel,x+.039,3.592,z,.28,.038,.051);
      rod(m.steel,[x+.039,3.611,z],[x+.039,ceiling,z],.009,4);
      box(m.brass,x-.007,3.586,z,.068,.036,.149);
    }
  }
}

export function spot({ m, box, rod, g }: Kit, x: number, z: number, target: Vec3, y = 3.415) {
  const at: Vec3 = [x, y, z];
  const f = new THREE.Vector3(...target).sub(new THREE.Vector3(...at)).normalize();
  const point = (t: number): Vec3 => [x + f.x*t,y + f.y*t,z + f.z*t];
  box(m.black,x,y+.137,z,.078,.153,.051);
  rod(m.iron, point(-.049),point(.192),.084,9,.077);
  rod(m.black,point(.192),point(.216),.08,9);
  const aim = (s: number) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),f.clone().multiplyScalar(s));
  g.add(new THREE.CircleGeometry(.065,10),m.lamp,point(.213),aim(1));
  g.add(new THREE.CircleGeometry(.084,9),m.iron,point(-.049),aim(-1));
}

function lightGrid(k: Kit) {
  const { m, box, rod } = k;
  const pipes = [
    [2.321,4.41,32.57], [6.27,4.41,36.37], [10.946,4.41,36.374],
    [15.483,25.25,37.85], [17.761,4.41,7.77], [21.727,4.41,38.663],
  ] as const;
  for (const [z, a, b] of pipes) {
    const mid = (a+b)/2, steps = Math.max(1,Math.round((b-a)/3.22));
    box(m.black,mid,3.625,z,b-a,.075,.061);
    for(let j=0;j<steps;j++) {
      const x = a + (b-a)*(j+.5)/steps;
      rod(m.iron,[x,3.651,z],[x,4.361,z],.012,4);
      if (j%3!==1) {
        box(m.white,x,3.582,z,1.397,.068,.12);
        box(m.shade,x,3.543,z,1.35,.017,.098);
      }
      const u=x+(b-a)*.312/steps;
      const aim = z>20 ? 23.47 : z>12 ? 14.74 : z>8 ? 13.678 : z>5 ? 4.832 : 1.047;
      const focus: Vec3 = z===10.946 && j===3 ? [16.035,1.492,11.654] : [u-.58,1.54,aim];
      spot(k,u,z,focus);
    }
  }
  for(const [x, z, w] of [[6.066,12.75,20.987],[27.993,12.02,19.414],[33.463,12.994,18.917]]) {
    box(m.iron,x,3.59,z,.057,.071,w);
    for(let j=0;j<5;++j) {
      const v=z+(j-2)*w/5;
      rod(m.steel,[x,3.617,v],[x,ceiling,v],.011,5);
      spot(k,x,v,[x<7?4.404:x<30?25.01:31.52,1.571,v-.194],3.38);
    }
  }
}

export function hallServices(k: Kit) {
  posts(k);
  services(k);
  lightGrid(k);
}
