import type { Vector3 } from 'three';
import { centerMechanism, cornerRod, edgeRod, ganCornerFoot, ganEdgeFoot, GES, maglevPole, printDial, radial } from './gan16';
import { keyEnd, octants, socketBall, spindles } from './gan17Ball';
import type { HardwareMold } from './hardwareMold';
import { axes, type Mold, type Profile, turn, Z } from './speedMold';

export const gan17Shell = 100;
const shell = gan17Shell, nickel = 101, head = 102, amber = 103, bore = 104;

// GAN17 MagDrive: 17.5 mm hub with eight corner attractors and twelve
// edge repulsors. The 20 magnets sit behind the outside bearing surface.
// Sizes of the pressed sleeves are estimates from the manufacturer's views.
function core(m: Mold, rods = shell) {
  const edges = axes.flatMap((a, i) => [-1, 1].flatMap(s => [-1, 1].map(t =>
    a.clone().multiplyScalar(s).addScaledVector(axes[(i + 1) % 3], t).normalize())));
  for (const axis of [...octants, ...edges]) {
    const r = axis.x && axis.y && axis.z ? 1.48 : 1.28;
    turn(m, axis, nickel, [[5.9, 0], [5.9, r - .08], [5.98, r], [8.42, r],
      [8.51, r - .07], [8.54, r - .22], [8.54, 0]], 24);
  }
  for (const axis of [...octants, ...edges]) {
    const r = axis.x && axis.y && axis.z ? 1.48 : 1.28;
    turn(m, axis, shell, [[5.26, 0], [5.26, r + .12], [5.44, r + .27],
      [7.87, r + .29], [8.14, r + .4], [8.52, r + .4], [8.62, r + .31],
      [8.62, r + .14], [8.54, r + .05], [8.31, r + .05]], 24);
  }
  const axle: Profile = [[0, 2.17], [7.82, 2.17], [8.02, 2.3], [8.29, 2.3],
    [8.42, 2.15], [8.56, 1.92], [9.23, 1.92], [9.41, 1.61], [16.67, 1.61]];
  // Four shallow locking bands above each long cylindrical land.
  for (let i = 0; i < 4; i++) {
    const h = 16.88 + i * .84;
    axle.push([h, 1.4], [h + .18, 1.57], [h + .29, 1.63],
      [h + .49, 1.63], [h + .67, 1.4]);
  }
  axle.push([20.33, 1.34], [22.16, 1.34], [22.24, 1.25]);
  for (const axis of spindles) {
    turn(m, axis, rods, axle, 28);
    keyEnd(m, axis, rods);
  }
  socketBall(m, 8.75, shell, shell, true);
}

function cornerInsert(m: Mold, axis: Vector3) {
  // The extra three magnets face the wing pads of the adjacent edge rails.
  // Keep the magnets with the foot when the central rod is extracted.
  for (const normal of axes) {
    const out = axis.clone().projectOnPlane(normal).normalize();
    maglevPole(m, out, normal.clone().multiplyScalar(5.12), 13.56, .89, true);
  }
  // The white end cap is visible even on the blue and green rods.
  turn(m, axis, GES.tabs, [[8.855, 0], [8.855, 1.36], [8.875, 1.51], [8.93, 1.63], [8.97, 1.63]], 32);
  return cornerRod(m, axis);
}

// Top view in the GAN17 manual, p.2, and the uncovered MagDrive in
// GAN's Umbra close-up. The three tool slots sit halfway between sixes.
// The numbered insert, sleeve and underlying step cam turn together.
function magDriveDial(m: Mold) {
  const { travel, sleeve, innerInk } = GES;
  turn(m, Z, sleeve, [[23.91,2.12], [23.91,5.17], [24.04,5.36],
    [24.56,5.36], [24.6,5.28], [24.6,4.63], [24.68,4.53],
    [24.68,2.12], [23.91,2.12]], 72);
  // A notched lip with closed sides. Each column runs from the bottom
  // of the groove up the outside, over the chamfer and into the recess.
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    let prev: number[] = [];
    for (let j = 0; j <= 32; j++) {
      const theta = a + (j - 16) * .061;
      const row = [[5.36,24.54,0],[5.36,25.28,0],[5.27,25.38,1.57],
        [4.78,25.38,1.57],[4.68,25.27,3.14],[4.68,24.54,3.14]].map(([r,z,t]) =>
        m.vertex(radial(theta,r,z), radial(theta,Math.cos(t),Math.sin(t)),sleeve,.93));
      if (prev.length) m.link(prev,row,[false,false,false,false,false,true]);
      if (!j || j === 32) {
        const n = radial(theta + Math.PI/2, j ? 1 : -1);
        const side = [[5.36,24.54],[5.36,25.28],[5.27,25.38],[4.78,25.38],
          [4.68,25.27],[4.68,24.54]].map(([r,z]) => m.vertex(radial(theta,r,z),n,sleeve,.63));
        for (let k = 1; k < side.length - 1; k++) m.triangle(side[0],side[k],side[k+1]);
      }
      prev = row;
    }
  }
  turn(m, Z, travel, [[24.62,1.99],[24.62,4.52],[24.73,4.61],[25.48,4.61],
    [25.59,4.48],[25.59,2.2],[25.44,2.04],[24.62,2.04]],72);
  for (const r of [2.67,4.26]) {
    turn(m,Z,innerInk,[[25.601,r+.048],[25.601,r-.048]],72);
  }
  for (let i = 0; i < 18; i++) {
    printDial(m,innerInk,String(6-i%6), i*Math.PI/9,3.48,25.62,1.05);
  }
  // Two opposing flats clear the spindle key. The hollow end of the
  // shaft is visible within the recess even when the cover is off.
  let last: number[] = [];
  for (const [r,h,slope] of [[2.2,25.59,1.57],[1.7,25.59,1.57],[1.6,25.48,3.14],
    [1.6,24.53,3.14],[1.77,24.42,-1.57],[2.12,24.42,-1.57]]) {
    const row = Array.from({length:48},(_,i) => {
      const t = i*Math.PI/24;
      const p = radial(t,r,h);
      if (r < 2.) p.x = Math.max(-1.2,Math.min(1.2,p.x));
      return m.vertex(p,radial(t,Math.cos(slope),Math.sin(slope)),travel,r>=2. ? .97 : .66);
    });
    if (last.length) m.link(last,row);
    last = row;
  }
  turn(m,Z,head,[[23.66,0],[23.66,1.23],[24.72,1.23],[24.88,1.1],
    [24.88,.91],[24.76,.82],[23.84,.82]],32);
  turn(m,Z,bore,[[23.85,.83],[23.85,0]],32);
}

export const gan17: HardwareMold = {
  palette: {
    [shell]: [0xd5e2f0, 'clear'],
    [nickel]: [0x9d9ca2, 'metal'],
    [head]: [0x514e4b, 'metal'],
    [bore]: [0x1d1920, 'plastic'],
    [GES.sleeve]: [0xefefe7, 'plastic'],
  },
  core,
  center(m) {
    centerMechanism(m, 'keyed');
    magDriveDial(m);
  },
  cornerFoot(m) { ganCornerFoot(m, cornerInsert, true); },
  edgeFoot(m) { ganEdgeFoot(m, edgeRod, 'gan17'); },
  ganCenter: true,
  ganRods: true,
  pose(kind, _settings, spread, gap, move) {
    if (kind === 'center') {
      const lift = 17.7 * Math.max(0, (spread - .32) / .68) + gap * .85;
      move(head, lift);
      move(bore, lift);
    }
  },
};

// Winter edition. The six amber axles are distinct from the smoked ball
// and the twenty pole faces remain exposed through its sockets.
export const gan17Umbra: HardwareMold = {
  ...gan17,
  core: m => core(m, amber),
  palette: {
    ...gan17.palette,
    [shell]: [0x372d28, 'clear'],
    [amber]: [0xffb21c, 'plastic'],
    [head]: [0xe1942c, 'metal'],
    [GES.ramp]: [0xffa51d, 'plastic'],
    [GES.sleeve]: [0xffaa24, 'plastic'],
    [GES.travel]: [0xc3ccf4, 'plastic'],
    [GES.tension]: [0xe0e1ed, 'plastic'],
    [GES.outerInk]: [0x171936, 'ink'],
    [GES.innerInk]: [0x2a274d, 'ink'],
  },
};
