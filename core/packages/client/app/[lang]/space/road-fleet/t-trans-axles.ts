import * as THREE from 'three';
import { turn } from '../cybercab/drive-machining';
import { ball, box, mesh, rod } from '../vessels/kit';
import { specs, type RoadKit, type XYZ } from './kit';
import { boltCircle, casting, crossPin, hose, pivot, sides, tau } from './t-trans-cast';

const [front, rear] = specs.tractor.axles;
const rackY = -.221, rackZ = -.184;

export function fullFrame(k: RoadKit) {
  const frame = k.part('frame');
  // The cab carries the plungers. The lower sleeves stay with the frame
  // while the trial's isolated cab pitches and rolls (Deere JD1448 p.40).
  const caps = k.ride ? k.part('cab') : frame;
  const n = k.ride ? 7 : 16;
  const mount = turn([[0, 0], [0, .078], [.049, .078], [.049, .059], [.01, .059], [.01, 0]], n);
  mount.rotateZ(Math.PI / 2);
  box(frame, k.paint, [0, .655, -2.088], [.732, .182, .076]);
  for (const z of [-1.71, -.62]) {
    box(frame, k.paint, [0, .67, z], [.572, .102, .125]);
    for (const s of sides) box(frame, k.rubber, [s * .244, .742, z], [.119, .046, .121]);
  }
  for (const s of sides) {
    const x = s * .302;
    // Raised webs directly over the dropped front differential.
    casting(frame, k.paint, x, .108, [
      [-2.126, .582], [-2.083, .56], [-1.647, .56], [-1.524, .652], [-1.266, .652],
      [-1.128, .56], [.975, .56], [1.293, .655], [1.311, .768], [1.172, .831],
      [.945, .752], [-2.102, .752], [-2.126, .713],
    ], k.ride ? 0 : .003);
    box(frame, k.paint, [x, .743, -.613], [.123, .024, 2.977]);
    for (const z of [-.05, 1.55]) {
      // Keep the front pair on the rail, inside the saddle tanks.
      const mountX = z < 0 ? x : s * .4;
      const cap: XYZ = [mountX, 1.068, z];
      rod(frame, k.paint, [x, z < 0 ? .681 : .901, z - .13], cap, .074, n, .058);
      rod(frame, k.paint, [x, z < 0 ? .711 : .925, z + .132], cap, .047, n, .039);
      rod(frame, k.paint, [mountX, 1.059, z], [mountX, 1.099, z], .092, n);
      mesh(frame, k.rubber, mount).position.set(mountX, 1.099, z);
      rod(caps, k.alloy, [mountX, 1.13, z], [mountX, 1.163, z], .05, n);
      rod(caps, k.alloy, [mountX, 1.163, z], [mountX, 1.18, z], .083, n);
    }
    if (k.ride) continue;
    for (const [from, to] of [[-2.071, -1.669], [-1.137, .965]]) {
      box(frame, k.paint, [x, .571, (from + to) / 2], [.123, .025, to - from]);
      for (let z = from + .054; z < to; z += .175) {
        for (const y of [.613, .695]) {
          rod(frame, k.black, [s * .355, y, z], [s * .359, y, z], .019, 12);
          rod(frame, k.alloy, [s * .359, y, z], [s * .369, y, z], .014, 6);
        }
      }
    }
    for (const z of [-1.71, -.62, .02, .954]) {
      casting(frame, k.paint, s * .308, .116, [
        [z - .058, .578], [z + .067, .578], [z + .089, .726], [z - .094, .726],
      ], .003, [[z, .651, .036]]);
    }
  }
  box(frame, k.paint, [0, .916, 1.55], [.84, .136, .13]);
}

function rearAxle(k: RoadKit, g: THREE.Group) {
  const { radius: y, z } = rear, n = k.ride ? 10 : 28;
  ball(g, k.paint, [0, .873, z], [.348, .294, .37], k.ride ? 10 : 32);
  rod(g, k.paint, [0, .879, 1.114], [0, .879, 1.261], .244, n, .279);
  rod(g, k.paint, [0, .863, 1.52], [0, .863, 1.717], .272, n, .247);
  for (const s of sides) {
    const shaft = pivot(g, [0, y, z], 'Rear axle shaft');
    shaft.userData.driveCorner = s < 0 ? 'rl' : 'rr';
    k.motion(shaft, 'rearWheel');
    const at = (x: number): XYZ => [s * x, y, z];
    rod(g, k.paint, at(.253), at(.33), .253, n);
    rod(g, k.paint, at(.33), at(.602), .231, n, .144);
    rod(g, k.paint, at(.593), at(.687), .161, n, .147);
    rod(g, k.black, at(.685), at(.702), .125, n);
    boltCircle(k, g, at(.33), .236, 14, 'x', s);
    boltCircle(k, g, at(.687), .131, 10, 'x', s, .009);
    rod(shaft, k.alloy, [s * .665, 0, 0], [s * .874, 0, 0], .048, n);
    if (k.ride) continue;
    rod(shaft, k.black, [s * .695, 0, 0], [s * .705, 0, 0], .092, n);
    for (let i = 0; i < 8; i++) {
      const a = tau * i / 8;
      const lug = pivot(g, [0, y, z], 'Final drive reinforcement');
      lug.rotation.x = a;
      rod(lug, k.paint, [s * .324, .228, 0], [s * .61, .139, 0], .023, 6, .014);
      box(shaft, k.alloy, [s * .785, Math.sin(a) * .048, Math.cos(a) * .048], [.175, .009, .006], [-a, 0, 0]);
    }
    rod(g, k.black, at(.57), at(.579), .16, n);
  }
  if (!k.ride) {
    // Keyed pinion nose and oil seal are visible with the gearbox removed.
    rod(g, k.paint, [0, .844, 1.112], [0, .844, 1.086], .114, 32);
    rod(g, k.black, [0, .844, 1.086], [0, .844, 1.076], .074, 24);
    rod(g, k.alloy, [0, .844, 1.076], [0, .844, 1.069], .061, 24);
    rod(g, k.black, [0, .844, 1.069], [0, .844, 1.068], .054, 24);
    boltCircle(k, g, [0, .844, 1.086], .095, 8, 'z', -1, .01);
    boltCircle(k, g, [0, .879, 1.114], .217, 14, 'z', -1);
    boltCircle(k, g, [0, .863, 1.717], .206, 12);
    rod(g, k.black, [0, .601, z], [0, .589, z], .029, 6);
  }
}

function steering(k: RoadKit, g: THREE.Group, s: number) {
  const { x, radius: y, z } = front;
  const n = k.ride ? 8 : 18;
  const upright = pivot(g, [s * x, y, z], 'Steering knuckle');
  k.motion(upright, 'steer');
  const offset = .236;
  const axle = pivot(upright, [0, 0, 0], 'Front axle shaft');
  axle.userData.driveCorner = s < 0 ? 'fl' : 'fr';
  k.motion(axle, 'frontWheel');
  rod(axle, k.alloy, [-s * .249, 0, 0], [-s * .046, 0, 0], .043, n);
  rod(upright, k.paint, [-s * offset, -.104, 0], [-s * offset, .104, 0], .057, n);
  rod(upright, k.paint, [-s * .242, -.059, 0], [-s * .266, rackY, rackZ], .029, n);
  ball(upright, k.ride ? k.paint : k.black, [-s * .266, rackY, rackZ], [.04, .04, .04], k.ride ? 6 : 14);
  if (!k.ride) {
    for (const end of sides) {
      rod(upright, k.alloy, [-s * offset, end * .104, 0], [-s * offset, end * .115, 0], .039, 6);
    }
    rod(axle, k.black, [-s * .222, 0, 0], [-s * .213, 0, 0], .068, n);
  }
  // The wheel pivots about its centre in the shared steering model. Follow
  // its inboard pickup, including the small plunge of the CV shaft at lock.
  function slider(anchor: number, dx: number, dy: number, dz: number, r: number, halfShaft: boolean) {
    const link = pivot(g, [s * anchor, y + dy, z + dz], halfShaft ? 'CV shaft' : 'Steering ram');
    rod(link, k.alloy, [0, 0, 0], [s, 0, 0], r, n);
    if (halfShaft && !k.ride) {
      for (let j = 0; j < 5; j++) {
        rod(link, k.rubber, [s * (.48 + j * .08), 0, 0], [s * (.53 + j * .08), 0, 0], .05 + j * .004, n);
      }
    }
    function align(yaw: number) {
      const c = Math.cos(yaw), t = Math.sin(yaw);
      const span = x - anchor - dx * c + s * dz * t;
      const drift = dx * t + s * dz * (c - 1);
      link.scale.x = Math.hypot(span, drift);
      link.rotation.y = -Math.atan2(drift, span);
    }
    align(0);
    // Read this side's Ackermann angle after the upright's steering update.
    k.animate(link, () => align(upright.rotation.y));
  }
  slider(.48, offset, 0, 0, .047, true);
  slider(.353, .266, rackY, rackZ, .023, false);
}

function frontAxle(k: RoadKit, g: THREE.Group) {
  const { radius: y, z } = front, n = k.ride ? 8 : 20;
  ball(g, k.paint, [0, .553, z], [.212, .17, .188], k.ride ? 9 : 28);
  rod(g, k.paint, [0, .55, z + .079], [0, .55, z + .22], .126, n, .097);
  rod(g, k.paint, [-.359, y + rackY, z + rackZ], [.359, y + rackY, z + rackZ], .039, n);
  rod(g, k.paint, [-.311, .652, z + .092], [.377, .502, z + .089], .029, n);
  for (const s of sides) {
    rod(g, k.paint, [s * .144, .548, z], [s * .388, .535, z], .102, n, .075);
    rod(g, k.paint, [s * .381, .527, z], [s * .466, y, z], .08, n, .09);
    ball(g, k.paint, [s * .469, y, z], [.084, .103, .1], k.ride ? 7 : 18);
    rod(g, k.paint, [s * .377, .521, z + .027], [s * .279, .575, -.537], .043, n, .036);
    crossPin(k, g, s * .295, .566, -.548, .033, .137, s);
    // TLS struts, upper brackets and nitrogen accumulators.
    rod(g, k.paint, [s * .41, .569, z - .046], [s * .411, .855, z - .102], .057, n);
    rod(g, k.alloy, [s * .411, .85, z - .101], [s * .412, .966, z - .124], .036, n);
    casting(g, k.paint, s * .373, .061, [
      [z - .243, .672], [z - .192, .967], [z - .138, 1.009], [z - .078, .996], [z - .013, .686],
    ], k.ride ? 0 : .004);
    crossPin(k, g, s * .398, .959, z - .124, .03, .121, s);
    steering(k, g, s);
    rod(g, k.paint, [s * .256, y + rackY, z + rackZ], [s * .256, .542, z], .032, n);
    if (k.ride) continue;
    rod(g, k.black, [s * .328, y + rackY, z + rackZ], [s * .359, y + rackY, z + rackZ], .042, n);
    rod(g, k.black, [s * .411, .843, z - .1], [s * .411, .868, z - .105], .061, n);
    rod(g, k.black, [s * .403, .614, z + .185], [s * .403, .801, z + .185], .051, n);
    ball(g, k.black, [s * .403, .801, z + .185], [.051, .047, .051], 14);
    rod(g, k.paint, [s * .403, .689, z + .185], [s * .403, .717, z + .185], .055, 16);
    hose(g, k.rubber, .011, [[s * .403, .614, z + .185], [s * .446, .536, z + .146],
      [s * .473, .605, z + .063], [s * .452, .652, z - .052]]);
    for (const l of [-.035, .035]) {
      hose(g, k.rubber, .008, [[s * (.294 + l), y + rackY, z + rackZ], [s * (.261 + l), .484, z - .23],
        [s * (.219 + l), .522, z - .11], [s * (.178 + l), .511, z + .353], [s * (.19 + l), .63, -.495]]);
    }
    rod(g, k.paint, [s * .183, .549, z], [s * .209, .549, z], .124, n);
    boltCircle(k, g, [s * .209, .549, z], .108, 9, 'x', s, .01);
  }
}

export function axles(k: RoadKit) {
  const g = k.part('axles');
  rearAxle(k, g);
  frontAxle(k, g);
}
