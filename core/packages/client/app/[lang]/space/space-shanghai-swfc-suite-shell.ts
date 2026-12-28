import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { parkWindows, swfcDepth } from './space-shanghai-swfc-suite-windows';
import { plain, sheet, spots } from './space-shanghai-swfc-suite-detail';

const height = 3.1;
export const back = 10.865;

// Match the existing two chords of the sloped facade, including the 2.1 m
// intermediate joint. The aluminium grid is part of the old tower.
function facade(k: Studio, raised: number) {
  const { m, rod, place } = k;
  const { left, right, courses } = parkWindows.suite;
  const offset = courses[0] + raised;
  const z = courses.map(h => swfcDepth(courses[0]) - swfcDepth(h));
  const x = right - left;
  const at = (y: number) => {
    const i = y + offset < courses[1] ? 0 : 1;
    return z[i] + (z[i+1] - z[i]) * (y + offset - courses[i]) / (courses[i+1] - courses[i]);
  };
  for (let n = 0; n < 2; n++) {
    const a = courses[n] - offset, b = courses[n+1] - offset;
    // One continuous clear pane per light. Do not close the room with an
    // additional plane inside the glass, which would double the reflection.
    for (let i = 0; i < 10; ++i) {
      sheet(k, m.glass, 1, 1, (u, v) => [(i+u) * 1.2, b+(a-b)*v, z[n+1]+(z[n]-z[n+1])*v]);
      if (n === 0) {
        const mid = i * 1.2 + .6;
        plain(k, m.shale, mid, .181, .155, 1.197, .88, .067);
        k.add(m.plaster,new THREE.BoxGeometry(1.198,.66,.295,3,2,1),mid,.297,.313);
      } else {
        plain(k, m.shale, i * 1.2 + .6, 3.437, .614, 1.197, .991, .149);
      }
    }
    for (let i = 0; i <= 10; ++i) {
      const u = i * 1.2;
      const low = Math.max(.61, a), high = Math.min(3.035,b);
      rod(m.walnut, [u,low,at(low)+.097], [u,high,at(high)+.097], .082, .127, false);
      rod(m.silver, [u,low,at(low)+.16], [u,high,at(high)+.16], .037, .008, false);
    }
  }
  plain(k, m.wenge, x/2, .029, .469, x, .061, .021);
  plain(k, m.satin, x/2, .647, .321, x, .053, .365);
  plain(k, m.silver, x/2, .828, .524, x, .029, .031);
  for (let i = 0; i <= 10; i++) {
    plain(k, m.silver, i*1.2, .696, .524, .029, .255, .025);
    plain(k, m.silver, i*1.2, .586, .491, .033, .042, .051);
  }
  // Tapered plaster returns at the party walls, TV partition and daybed.
  // Their inside faces start just behind the old glass at each height.
  for (const [u,w,end] of [[.066,.132,.941],[4.8,.284,.812],[6,.214,.731],
    [9.6,.203,1.083],[11.934,.132,.883]]) {
    for (const s of both) sheet(k, m.plaster, 3, 12, (t, v) => {
      const y = height * (1-v), outside = at(y)+.026;
      return [u+s*w/2, y, outside + (end-outside)*(s < 0 ? t : 1-t)];
    });
    sheet(k, m.plaster, 1, 11, (t,v) => [u+w*(t-.5), height*(1-v), end]);
    sheet(k, m.smoke, 1, 8, (t,v) => [u+w*(.5-t), height*(1-v), at(height*(1-v))+.026]);
  }
  // Retracted Roman blinds stack in shallow pleats. The centre of each
  // panel sags slightly between lift cords, independently of its neighbours.
  for (const [a,b,drop] of [[.129,2.397,.355],[2.404,4.68,.372],[4.943,5.89,.314],
    [6.108,8.395,.369],[8.405,9.49,.342],[9.71,11.87,.43]]) {
    place(a, height, .676, 0, () => {
      plain(k, m.smoke, (b-a)/2, -.033, -.028, b-a, .055, .093);
      const waves = Math.round((b-a) / .56);
      for (let i=0; i<5; ++i) {
        const step = drop * .096 * i;
        k.tone(.75+.061*i, () => sheet(k, m.washed, waves*(i<4?4:6), 4, (u,v) => {
          const bow = (.5-.5*Math.cos(2*pi*waves*u)) * (.009 + .009*v);
          return [u*(b-a), -(v*(drop-step)+bow), -.112 + .033*i +
            .023*Math.sin(v*pi) + .029*Math.sin(pi*Math.max(0,v-.63)/.37)];
        }));
      }
    });
  }
}

export function suiteShell(k: Studio, raised: number) {
  const { m, add, place } = k;
  const floor = (mat: THREE.Material, x0: number, z0: number, x1: number, z1: number) => {
    const w = x1 - x0, d = z1 - z0;
    add(mat, new THREE.PlaneGeometry(w,d,Math.ceil(w/.22),Math.ceil(d/.22)).rotateX(-pi/2),
      (x0+x1)/2, 0, (z0+z1)/2);
  };
  // No hidden second floor under the carpet. Every finish meets at Y=0.
  plain(k, m.wenge, 6, -.139, (back+.18)/2, 12, .187, back-.18);
  floor(m.rug, 0, .315, 6.01, 6.15);
  floor(m.rug, 6.01, .315, 12, 7.15);
  floor(m.washed, 0, 6.15, 6.01, 8.9);
  floor(m.walnut, 0, 8.9, 6.01, back);
  floor(m.walnut, 6.01, 7.15, 12, back);
  for (const [a,b,v] of [[0,6.01,6.15],[6.01,12,7.15],[0,6.01,8.9]]) {
    plain(k, m.bronze, (a+b)/2, .001, v, b-a, .003, .02);
  }
  for (let i=1; i<10; ++i) plain(k,m.grey,i*.6,.0007,7.52,.004,.0016,2.73);
  for (let j=1; j<5; ++j) plain(k,m.grey,3,.0009,6.15+.55*j,5.87,.0019,.004);
  add(m.plaster, new THREE.PlaneGeometry(12, back-.55, 36, 31).rotateX(pi/2), 6,height,(back+.55)/2);
  plain(k,m.wenge,6,3.242,5.815,12,.263,10.1);
  // A gridded interior face keeps the wall-wash illumination smooth without
  // spending the same detail on the invisible reverse of every perimeter.
  function wall(x: number, z: number, yaw: number, w: number, mat: THREE.Material,
    depth = .12, baseboard = true) {
    place(x,0,z,yaw,() => {
      const cols = Math.max(1, Math.ceil(w/.32));
      add(mat,new THREE.PlaneGeometry(w,height,cols,12),0,height/2,0);
      plain(k,m.smoke,0,height/2,-depth/2-.004,w,height,depth);
      if (baseboard) plain(k,m.wenge,0,.049,.012,w,.099,.025);
    });
  }
  wall(.128,3.476,-pi/2,5.418,m.plaster);
  wall(.128,7.522,-pi/2,2.749,m.washed);
  wall(.128,9.836,-pi/2,1.887,m.walnut);
  wall(11.876,4.052,pi/2,6.536,m.plaster);
  wall(11.876,8.946,pi/2,3.593,m.walnut);
  wall(6,10.742,pi,11.77,m.walnut);
  // Start and stop the party walls on jambs. All internal openings are
  // clear from the finish floor to the head of the dark pocket frames.
  function divider(x: number, z: number, w: number, d: number, mat: THREE.Material) {
    add(mat, new THREE.BoxGeometry(w,height,d,Math.max(1,Math.ceil(w/.35)),9,Math.max(1,Math.ceil(d/.35))),
      x, height/2, z);
  }
  divider(6,2.555,.196,3.803,m.wenge);
  divider(2.325,6.15,4.536,.135,m.washed);
  divider(5.934,6.15,.246,.135,m.wenge);
  divider(6,7.196,.164,1.989,m.walnut);
  divider(6,10.094,.164,1.359,m.walnut);
  divider(6.974,7.15,1.842,.144,m.walnut);
  divider(10.769,7.15,2.336,.144,m.plaster);
  divider(1.279,8.9,2.412,.114,m.washed);
  divider(2.48,9.038,.12,.38,m.walnut);
  divider(2.48,10.562,.12,.416,m.walnut);
  divider(3.329,8.9,1.783,.116,m.walnut);
  divider(10.906,8.04,2.024,.153,m.walnut);
  divider(9.901,8.23,.133,.418,m.walnut);
  divider(9.901,10.097,.133,1.354,m.walnut);
  function casing(x: number, z: number, yaw: number, w: number) {
    place(x,0,z,yaw,() => {
      plain(k,m.wenge,0,2.858,0,w,.485,.136);
      plain(k,m.bronze,0,2.603,0,w,.029,.183);
      for (const s of both) {
        plain(k,m.wenge,w*.5*s,1.547,0,.043,3.095,.179);
        plain(k,m.bronze,w*.5*s,1.308,.09,.012,2.611,.007);
      }
    });
  }
  casing(6,5.28,pi/2,1.681);
  casing(5.206,6.15,0,1.228);
  casing(6,8.801,pi/2,1.236);
  casing(2.48,9.788,pi/2,1.13);
  casing(8.746,7.15,0,1.704);
  casing(9.901,8.933,pi/2,.996);
  facade(k, raised);
  // Negative return-air slots above the passages and over the long desks.
  for (const [x,z,w] of [[3,5.937,5.44],[8.885,6.86,5.336],[3.24,8.649,4.623],[8.766,10.507,4.436]]) {
    plain(k,m.wenge,x,3.095,z,w,.011,.041);
    plain(k,m.silver,x,3.089,z,w,.008,.009);
  }
  spots(k, height, [
    [1.155,2.376],[1.155,3.045],[4.885,1.903],[4.885,2.717],[4.885,3.513],
    [1.582,5.53],[2.252,5.53],[4.484,4.83],[5.08,5.42],
    [6.913,1.302],[6.913,2.871],[6.913,3.484],[8.43,2.655],[8.43,3.215],
    [10.81,1.711],[11.138,4.873],[11.138,5.657],[7.356,6.267],[8.749,6.638],
    [.677,7.345],[1.511,8.41],[3.57,7.471],[4.92,7.484],[5.18,9.41],[3.412,9.635],
    [1.52,9.764],[8.537,9.36],[7.184,9.858],[10.966,7.654],[10.879,9.598],
  ]);
}
