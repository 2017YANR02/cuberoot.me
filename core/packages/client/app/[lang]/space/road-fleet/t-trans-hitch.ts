import * as THREE from 'three';
import { turn } from '../cybercab/drive-machining';
import { box, mesh, rod } from '../vessels/kit';
import type { RoadKit, XYZ } from './kit';
import { boltCircle, casting, crossPin, hose, pivot, sides, tau } from './t-trans-cast';

const lowerY = .575, lowerZ = 1.55, lowerLength = 1.025;
// Keep the rocker bosses behind the cab floor lip (1.724 m, underside 1.175 m).
const rockY = 1.07, rockZ = 1.786, rockerLength = .412;
const dropLength = .548, dropStation = .581;
const draftX = .27, hookX = .47, draftSlope = (hookX - draftX) / lowerLength;
const rockerX = draftX + draftSlope * dropStation;
const swayX = .518, swayStation = .722;
const upperY = 1.085, upperZ = 1.927, upperLength = .654;
// Outboard rams straddle the rockers. Moving the base pin above the draft
// links also leaves room for the sway limiters when the hooks are raised.
const ramX = .526, ramY = .789, ramZ = 1.7, lugStation = .24;
const barrelLength = .31, feedOffset = .076;

// The bore stays circular when the side of a forged link is sheared. Leave
// running clearance at the flats of the 16-sided hole, including its bevel.
function bore(z: number, radius: number, bevel = 0, y = 0): [number, number, number] {
  return [z, y, radius / Math.cos(Math.PI / 16) + bevel + .001];
}

// Turned sleeves share the indexed material batch with the other rods.
function sleeve(group: THREE.Group, material: THREE.Material, at: XYZ, length: number,
  outer: number, shaft: number, n: number, longitudinal = false) {
  const inner = shaft / Math.cos(Math.PI / n) + .001, h = length / 2;
  const body = mesh(group, material, turn([[-h, inner], [-h, outer], [h, outer], [h, inner], [-h, inner]], n));
  if (longitudinal) body.rotation.y = -Math.PI / 2;
  body.position.set(...at);
}

// Intersection of two rigid links in the side elevation. Select the upper
// branch of the triangle so neither rocker nor mast flips at full travel.
function pinnedAngle(dy: number, dz: number, arm: number, link: number) {
  const distance = Math.hypot(dy, dz);
  const cosine = (distance * distance + arm * arm - link * link) / (2 * distance * arm);
  return Math.atan2(dy, dz) + Math.acos(THREE.MathUtils.clamp(cosine, -1, 1));
}

function solve(lift: number) {
  const lower = -.26 + .72 * THREE.MathUtils.clamp(lift, 0, 1);
  const sin = Math.sin(lower), cos = Math.cos(lower);
  const dropY = lowerY + dropStation * sin, dropZ = lowerZ + dropStation * cos;
  const rocker = pinnedAngle(dropY - rockY, dropZ - rockZ, rockerLength, dropLength);
  const rs = Math.sin(rocker), rc = Math.cos(rocker);
  const tie = Math.atan2(rockY + rockerLength * rs - dropY, rockZ + rockerLength * rc - dropZ);
  const lugY = rockY + lugStation * rs, lugZ = rockZ + lugStation * rc;
  const cylinder = Math.atan2(lugY - ramY, lugZ - ramZ);
  // The free upper link follows a nominal 598 mm implement mast between the hooks.
  const eyeY = lowerY + lowerLength * sin, eyeZ = lowerZ + lowerLength * cos;
  const upper = pinnedAngle(eyeY - upperY, eyeZ - upperZ, upperLength, .598);
  return { lower, dropY, dropZ, rocker, tie, lugY, lugZ, cylinder, upper, eyeY, eyeZ };
}

// Coupler centres in vehicle space, independent of workshop part offsets.
export function hitchPoints(lift: number) {
  const { eyeY, eyeZ, upper } = solve(lift);
  return {
    lowerX: hookX, lowerY: eyeY, lowerZ: eyeZ,
    upperY: upperY + upperLength * Math.sin(upper),
    upperZ: upperZ + upperLength * Math.cos(upper),
  };
}

function quickHook(k: RoadKit, group: THREE.Group, x: number, z: number, top = false) {
  const hook = pivot(group, [x, 0, z], 'Quick coupler');
  if (top) {
    hook.rotation.z = Math.PI;
    hook.scale.setScalar(.84);
  }
  const jaw: [number, number][] = [
    [-.141, .047], [-.139, -.042], [-.07, -.073], [.002, -.087], [.052, -.076],
    [.089, -.035], [.094, .045], [.078, .089], [.055, .086], [.046, .042],
  ];
  const n = k.ride ? 7 : 18;
  for (let i = 0; i <= n; i++) {
    const a = .48 - (Math.PI + .96) * i / n;
    jaw.push([.049 * Math.cos(a), .049 * Math.sin(a)]);
  }
  jaw.push([-.058, .061], [-.082, .073]);
  casting(hook, k.paint, 0, .074, jaw, k.ride ? 0 : .003);
  box(hook, k.black, [0, .056, -.067], [.043, .022, .105], [.19, 0, 0]);
  rod(hook, k.accent, [-.034, .071, -.112], [.034, .071, -.112], .012, k.ride ? 6 : 12);
  if (k.ride) {
    rod(hook, k.alloy, [-.042, 0, 0], [.042, 0, 0], .047, 10);
    return;
  }
  crossPin(k, hook, 0, .045, -.088, .011, .079, Math.sign(x) || 1);
  const seat: [number, number][] = [];
  for (let i = 0; i < 24; i++) seat.push([Math.cos(i * tau / 24) * .045, Math.sin(i * tau / 24) * .045]);
  casting(hook, k.alloy, 0, .085, seat, .002, [[0, 0, .02]]);
  for (const s of sides) {
    rod(hook, k.alloy, [s * .025, .071, -.11], [s * .025, .104, -.155], .005, 8);
    rod(hook, k.alloy, [s * .025, .104, -.155], [0, .104, -.155], .005, 8);
  }
}

function lowerAssembly(k: RoadKit, base: THREE.Group, arms: THREE.Group, s: number) {
  const x = s * draftX, sx = s * swayX;
  const shear = new THREE.Matrix4().makeShear(0, 0, 0, 0, s * draftSlope, 0);
  const bevel = k.ride ? 0 : .004;
  // Shear the forging itself so the embedded pins keep their transverse axes.
  const bar = casting(arms, k.paint, x, .065, [
    [-.052, -.028], [-.024, -.058], [.18, -.047], [.56, -.068], [.746, -.054],
    [.904, -.036], [.914, .042], [.662, .072], [.56, .082], [.193, .043], [-.026, .055], [-.052, .03],
  ], bevel, [bore(0, .032, bevel), bore(dropStation, .023, bevel), bore(swayStation, .019, bevel)]);
  bar.geometry.applyMatrix4(shear);
  quickHook(k, arms, s * hookX, lowerLength);
  crossPin(k, arms, x, 0, 0, .032, .19, s);
  crossPin(k, arms, s * rockerX, 0, dropStation, .023, .156, s);

  // Put the sway limiter outboard of the entire lower clevis and its retainer.
  // Both fixed pivots share an axis, so the locked limiter has constant length.
  rod(arms, k.black, [sx, 0, .031], [sx, 0, .453], .036, k.ride ? 7 : 14);
  rod(arms, k.alloy, [sx, 0, .453], [sx, 0, swayStation - .024], .021, k.ride ? 7 : 14);
  for (const station of [0, swayStation]) {
    const r = station ? .019 : .024;
    casting(arms, k.paint, sx, .051, [
      [station - .04, -.02], [station - .018, -.038], [station + .022, -.038],
      [station + .042, -.016], [station + .042, .016], [station + .021, .038],
      [station - .018, .038], [station - .04, .02],
    ], bevel, [bore(station, r, bevel)]);
    const inboard = station ? draftX + draftSlope * station - .046 : .394;
    const face = swayX + .029;
    crossPin(k, arms, s * (face + inboard) / 2, 0, station, r, face - inboard, s);
  }
  rod(base, k.paint, [s * .35, .679, 1.447], [s * .402, .679, 1.447], .046, k.ride ? 8 : 20);
  casting(base, k.paint, s * .436, .076, [
    [1.322, .803], [1.4, .829], [1.61, .627], [1.605, .542], [1.521, .526], [1.328, .716],
  ], bevel, [bore(lowerZ, .024, bevel, lowerY)]);
  for (const sign of sides) {
    const bracketX = x + sign * .07;
    casting(base, k.paint, bracketX, .03, [
      [1.276, .708], [1.334, .814], [1.606, .681], [1.628, .566], [1.576, .506], [1.495, .507],
    ], bevel, [bore(lowerZ, .032, bevel, lowerY)]);
  }
  if (k.ride) return;
  for (const sign of sides) {
    // End the rib ahead of the fork's sweep.
    const rib = casting(arms, k.paint, x + sign * .036, .009, [
      [.109, -.019], [.459, -.047], [.488, -.035], [.452, -.016], [.18, .003],
    ], .001);
    rib.geometry.applyMatrix4(shear);
  }
  rod(arms, k.paint, [sx, 0, .387], [sx, 0, .464], .042, 14);
  rod(arms, k.alloy, [sx, .029, .355], [sx, .068, .355], .009, 6);
  rod(arms, k.accent, [sx, .068, .345], [sx, .068, .424], .009, 8);
  for (const t of [.49, .52, .55, .58]) {
    rod(arms, k.black, [sx, 0, t], [sx, 0, t + .006], .022, 12);
  }
}

function liftingGear(k: RoadKit, rocker: THREE.Group, tie: THREE.Group, barrel: THREE.Group,
  piston: THREE.Group, s: number) {
  const x = s * rockerX, cx = s * ramX;
  const n = k.ride ? 8 : 18;
  const bevel = k.ride ? 0 : .003;
  casting(rocker, k.paint, x, .078, [
    [-.056, .059], [-.08, 0], [-.047, -.069], [.125, -.054], [.26, -.073],
    [.446, -.041], [.468, .008], [.43, .057], [.318, .055], [.164, .083], [.012, .094],
  ], bevel, [bore(0, .048, bevel), bore(lugStation, .023, bevel), bore(rockerLength, .022, bevel)]);
  // The shaft enters its inboard bush, but the head must stay inboard
  // of the cylinder collar as it rotates past the bearing at full lift.
  crossPin(k, rocker, s * .367, 0, 0, .048, .136, s);
  crossPin(k, rocker, x, 0, rockerLength, .022, .155, s);
  crossPin(k, rocker, (x + cx) / 2, 0, lugStation, .023, ramX - rockerX + .092, s);
  sleeve(rocker, k.paint, [s * .453, 0, lugStation], .064, .043, .023, n);
  // Forged forks straddle the two moving arms. Each bridge joins both
  // cheeks to the adjuster clear of the rocker at the top of the stroke.
  for (const upper of [false, true]) {
    const end = upper ? dropLength : 0, dir = upper ? -1 : 1;
    const half = upper ? .055 : .064, length = upper ? .17 : .184;
    const bridge = end + dir * (length - .016);
    rod(tie, k.paint, [x - half, 0, bridge], [x + half, 0, bridge], .023, n);
    for (const sign of sides) {
      casting(tie, k.paint, x + sign * half, .022, [
        [end - dir * .043, -.014], [end - dir * .027, -.036], [end, -.043],
        [end + dir * .057, -.032], [end + dir * length, -.021], [end + dir * length, .021],
        [end + dir * .057, .032], [end, .043], [end - dir * .027, .036], [end - dir * .043, .014],
      ], bevel, [bore(end, upper ? .022 : .023, bevel)]);
    }
  }
  rod(tie, k.paint, [x, 0, .146], [x, 0, .34], .044, n);
  rod(tie, k.alloy, [x, 0, .34], [x, 0, .412], .024, n);
  rod(tie, k.black, [x, 0, .32], [x, 0, .352], .047, 6);
  // Both eyes share the pins with the hitch but the ram comes away as a
  // separate part. The piston head remains inside the bore at full extension.
  sleeve(barrel, k.paint, [cx, 0, 0], .094, .053, .027, n);
  const tube = (material: THREE.Material, a: number, b: number, r: number, inner: number) =>
    sleeve(barrel, material, [cx, 0, (a + b) / 2], b - a, r, inner, n, true);
  tube(k.paint, .039, barrelLength - .04, .061, .045);
  tube(k.black, barrelLength - .04, barrelLength - (k.ride ? 0 : .007), .063, .034);
  rod(piston, k.alloy, [cx, 0, -.286], [cx, 0, -.035], .034, n);
  rod(piston, k.alloy, [cx, 0, -.286], [cx, 0, -.266], .045, n);
  sleeve(piston, k.ride ? k.alloy : k.paint, [cx, 0, 0], .064, .052, .023, n);
  if (k.ride) return;
  rod(rocker, k.paint, [x, .043, .063], [x, .031, .33], .023, 14, .016);
  rod(tie, k.black, [x, 0, .229], [x + s * .08, 0, .229], .012, 10);
  rod(tie, k.paint, [x + s * .08, 0, .22], [x + s * .08, 0, .303], .015, 8);
  for (let j = 0; j < 7; j++) {
    const z = .355 + .006 * j;
    rod(tie, k.black, [x, 0, z], [x, 0, z + .002], .025, 14);
  }
  for (const z of [.049, barrelLength - .069]) tube(k.paint, z, z + .025, .066, .054);
  tube(k.alloy, barrelLength - .007, barrelLength, .049, .034);
  const feedX = cx - s * feedOffset;
  rod(barrel, k.alloy, [cx - s * .053, 0, .072], [feedX, 0, .072], .017, 6);
  // Feed the cylinder through a swivel at its fixed base pin.
  sleeve(barrel, k.alloy, [feedX, 0, 0], .024, .039, .027, n);
  rod(barrel, k.alloy, [feedX, 0, .032], [feedX, 0, .072], .012, 12);
}

export function hitch(k: RoadKit) {
  const base = k.part('hitch'), hyd = k.part('hydraulics');
  const arms = pivot(base, [0, lowerY, lowerZ], 'Draft links');
  const rocker = pivot(base, [0, rockY, rockZ], 'Rockshaft');
  const tie = pivot(base, [0, 0, 0], 'Levelling rods');
  const barrel = pivot(hyd, [0, ramY, ramZ], 'Lift cylinders');
  const piston = pivot(hyd, [0, 0, 0], 'Lift pistons');
  const top = pivot(base, [0, upperY, upperZ], 'Centre link');
  const n = k.ride ? 8 : 20;
  // The transverse housing is stationary. Only the shaft ends and lift
  // arms turn outside its bearings, alongside the valve banks above it.
  rod(base, k.paint, [-.285, rockY, rockZ], [.285, rockY, rockZ], .079, n);
  for (const s of sides) {
    lowerAssembly(k, base, arms, s);
    // Carry the fixed ram pin on a cheek extending from the axle housing.
    casting(base, k.paint, s * .41, .045, [
      [1.428, .749], [1.425, .854], [1.606, .845], [1.712, .834], [1.749, .811], [1.744, .759], [1.699, .737],
    ], k.ride ? 0 : .004, [bore(ramZ, .027, k.ride ? 0 : .004, ramY)]);
    crossPin(k, hyd, s * .478, ramY, ramZ, .027, .194, s);
    liftingGear(k, rocker, tie, barrel, piston, s);
    rod(base, k.paint, [s * .164, rockY, rockZ], [s * .295, rockY, rockZ], .097, n);
    sleeve(base, k.paint, [s * .3085, rockY, rockZ], .027, .097, .048, n);
    casting(base, k.paint, s * .059, .035, [
      [1.59, 1.129], [1.952, 1.151], [1.993, 1.091], [1.969, 1.014], [1.733, .952], [1.565, 1.019],
    ], k.ride ? 0 : .004, [bore(upperZ, .025, k.ride ? 0 : .004, upperY)]);
    casting(base, k.paint, s * .256, .055, [
      [1.362, 1.039], [1.663, 1.137], [1.756, 1.079], [1.75, .815], [1.67, .795], [1.48, .682],
    ], k.ride ? 0 : .005);
    if (!k.ride) {
      boltCircle(k, base, [s * .322, rockY, rockZ], .083, 8, 'x', s, .008);
      hose(hyd, k.rubber, .012, [[s * .38, ramY, ramZ], [s * .341, ramY, ramZ], [s * .314, .883, 1.71],
        [s * .215, .873, 1.66], [s * .203, 1.08, 1.618], [s * .167, 1.213, 1.818]]);
    }
  }
  crossPin(k, top, 0, 0, 0, .025, .172, 1);
  sleeve(top, k.paint, [0, 0, 0], .073, .043, .025, n);
  rod(top, k.paint, [0, 0, .032], [0, 0, .12], .037, n);
  rod(top, k.paint, [0, 0, .105], [0, 0, .433], .056, n);
  rod(top, k.black, [0, 0, .412], [0, 0, .458], .058, n);
  rod(top, k.alloy, [0, 0, .458], [0, 0, .568], .029, n);
  quickHook(k, top, 0, upperLength, true);
  if (!k.ride) {
    for (const z of [.137, .376]) {
      rod(top, k.alloy, [0, 0, z], [0, .079, z], .015, 6);
      rod(top, k.black, [0, 0, z - .01], [0, 0, z + .01], .058, n);
    }
    hose(top, k.alloy, .008, [[0, .077, .137], [0, .086, .163], [0, .086, .35], [0, .077, .376]]);
  }

  // Keep disassembled hydraulics and hitch independently pickable, while
  // computing a single shared solution only when the driver's lift changes.
  let last = 0, pose = solve(last);
  const bind = (group: THREE.Group, apply: (q: ReturnType<typeof solve>) => void) => {
    apply(pose);
    k.animate(group, p => {
      if (last !== p.lift) {
        last = p.lift;
        pose = solve(last);
      }
      apply(pose);
    });
  };
  bind(arms, q => { arms.rotation.x = -q.lower; });
  bind(rocker, q => { rocker.rotation.x = -q.rocker; });
  bind(tie, q => { tie.position.set(0, q.dropY, q.dropZ); tie.rotation.x = -q.tie; });
  bind(barrel, q => { barrel.rotation.x = -q.cylinder; });
  bind(piston, q => { piston.position.set(0, q.lugY, q.lugZ); piston.rotation.x = -q.cylinder; });
  bind(top, q => { top.rotation.x = -q.upper; });
}
