// Deere 6R brochure JD1448 (TLS, rear linkage, AutoPowr and PTO).
// Cutaway gearing illustrates a power split. Ratios, pickups and casing
// sections are visual estimates, not service dimensions.
import * as THREE from 'three';
import { box, mesh, rod } from '../vessels/kit';
import { specs, type RoadKit, type VehiclePose } from './kit';
import { axles, fullFrame } from './t-trans-axles';
import { boltCircle, casting, hose, pivot, sides, tau } from './t-trans-cast';
import { hitch } from './t-trans-hitch';
import { hydraulics, powerTakeOff } from './t-trans-rear';

function propeller(k: RoadKit) {
  const g = k.part('prop');
  const shaft = pivot(g, [0, .55, 0], 'MFWD propeller shaft');
  k.animate(shaft,p=>{
    const travel=p.wheels?(p.wheels.fl+p.wheels.fr)*.5:p.metres;
    shaft.rotation.z=-travel*6.2/specs.tractor.axles[0].radius;
  });
  const n = k.ride ? 8 : 20;
  rod(shaft, k.black, [0, 0, -1.091], [0, 0, .093], .042, n);
  rod(shaft, k.paint, [0, 0, -.677], [0, 0, -.422], .052, n);
  for (const s of sides) {
    const z = s < 0 ? -1.167 : .169;
    rod(shaft, k.paint, [0, 0, z], [0, 0, z - s * .031], .079, n);
    rod(shaft, k.alloy, [0, 0, z - s * .031], [0, 0, z - s * .112], .032, n);
    if (k.ride) continue;
    boltCircle(k, shaft, [0, 0, z - s * .031], .065, 6, 'z', -s, .009);
    for (const h of sides) {
      rod(shaft, k.paint, [h * .044, 0, z - s * .028], [h * .044, 0, z - s * .07], .021, 12);
      rod(shaft, k.black, [0, h * .04, z - s * .117], [0, h * .04, z - s * .07], .019, 12);
    }
    rod(shaft, k.alloy, [-.066, 0, z - s * .07], [.066, 0, z - s * .07], .015, 12);
    rod(shaft, k.alloy, [0, -.062, z - s * .07], [0, .062, z - s * .07], .015, 12);
    rod(shaft, k.alloy, [0, 0, z - s * .123], [0, 0, z - s * .134], .045, n);
  }
  if (!k.ride) {
    for (let i = 0; i < 6; i++) {
      const z = -.425 + i * .019;
      rod(shaft, k.rubber, [0, 0, z], [0, 0, z + .011], .052, n, .046);
    }
  }
}

function gear(parent: THREE.Group, material: THREE.Material, count: number, unit: number,
  z: number, width: number, bore: number, internal = false) {
  const shape = new THREE.Shape();
  const teeth = internal ? new THREE.Path() : shape;
  // Clearance at tip and root. The ring cuts inward from the pitch circle.
  for (let i = 0; i < count; i++) {
    for (const [offset, size] of [[-.345, -2], [-.145, 1.48], [.145, 1.48], [.345, -2]]) {
      const a = (i + offset) * tau / count;
      const r = unit * (count + (internal ? -size : size));
      if (!i && offset === -.345) teeth.moveTo(r * Math.cos(a), r * Math.sin(a));
      else teeth.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
  }
  teeth.closePath();
  if (internal) {
    shape.absarc(0, 0, unit * (count + 5), 0, tau, false);
    shape.holes.push(teeth);
  } else {
    const hole = new THREE.Path();
    hole.absarc(0, 0, bore, 0, tau, true);
    shape.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 12 });
  mesh(parent, material, geo).position.z = z;
}

const inputY = 1.026, mainY = .844;

function cutaway(k: RoadKit, g: THREE.Group) {
  const input = pivot(g, [0, inputY, 0], 'Input shaft and hydraulic unit');
  k.motion(input, 'crank', 1, [0, 0, 1]);
  rod(input, k.alloy, [0, 0, -.51], [0, 0, .471], .031, 20);
  rod(input, k.black, [0, 0, -.508], [0, 0, -.49], .169, 36);
  rod(input, k.alloy, [0, 0, -.509], [0, 0, -.506], .092, 28);
  boltCircle(k, input, [0, 0, -.509], .066, 8, 'z', -1, .008);
  const pitch = (inputY - mainY) / (16 + 26);
  gear(input, k.alloy, 16, pitch, .151, .065, .03);
  for (let i = 0; i < 9; i++) {
    const a = i * tau / 9, x = .051 * Math.cos(a), y = .051 * Math.sin(a);
    rod(input, k.alloy, [x, y, .254], [x, y, .435], .011, 10);
    rod(input, k.black, [x, y, .287], [x, y, .379], .016, 10);
  }
  for (const z of [.236, .416]) {
    rod(input, k.alloy, [0, 0, z], [0, 0, z + .022], .073, 22);
    boltCircle(k, input, [0, 0, z + .022], .061, 9, 'z', 1, .007);
  }

  const sun = pivot(g, [0, mainY, 0], 'Mechanical input');
  k.motion(sun, 'crank', -16 / 26, [0, 0, 1]);
  rod(sun, k.alloy, [0, 0, .078], [0, 0, .733], .035, 20);
  gear(sun, k.alloy, 26, pitch, .151, .065, .034);
  for (let j = 0; j < 10; j++) {
    const z = .249 + j * .018;
    rod(sun, j % 2 ? k.black : k.alloy, [0, 0, z], [0, 0, z + .014], j % 2 ? .101 : .095, 24);
  }
  rod(sun, k.black, [0, 0, .432], [0, 0, .515], .07, 24);
  const unit = .0036;
  gear(sun, k.alloy, 18, unit, .552, .116, .034);

  // Willis relation: the carrier follows road speed, the sun follows the
  // engine and the hydraulic path makes up the speed difference at the ring.
  const carrier = pivot(g, [0, mainY, 0], 'Planet carrier');
  const ring = pivot(g, [0, mainY, 0], 'Hydrostatic ring gear');
  const output = (p: VehiclePose) => -(p.wheels?(p.wheels.rl+p.wheels.rr)*.5:p.metres) * 8 / specs.tractor.axles[1].radius;
  const relative = (p: VehiclePose) => output(p) + p.phase * 16 / 26;
  k.animate(carrier, p => { carrier.rotation.z = output(p); });
  k.animate(ring, p => { ring.rotation.z = output(p) + relative(p) * 18 / 42; });
  gear(ring, k.black, 42, unit, .637, .032, 0, true);
  for (let i = 0; i < 3; i++) {
    const a = i * tau / 3, x = unit * 30 * Math.cos(a), y = unit * 30 * Math.sin(a);
    const planet = pivot(carrier, [x, y, 0], 'Planet pinion');
    planet.rotation.z = Math.PI / 12;
    k.animate(planet, p => { planet.rotation.z = Math.PI / 12 + relative(p) * 18 / 12; });
    gear(planet, k.alloy, 12, unit, .565, .103, .014);
    rod(carrier, k.black, [x, y, .551], [x, y, .718], .014, 14);
    rod(carrier, k.alloy, [x, y, .682], [0, 0, .682], .027, 10);
    rod(carrier, k.black, [x, y, .704], [x, y, .72], .021, 6);
  }
  rod(carrier, k.black, [0, 0, .678], [0, 0, 1.182], .055, 24);
  for (const z of [.714, .947]) {
    rod(carrier, k.alloy, [0, 0, z], [0, 0, z + .014], .126, 28);
    boltCircle(k, carrier, [0, 0, z + .014], .105, 10);
  }
  for (let j = 0; j < 8; j++) {
    const z = .749 + j * .023;
    rod(carrier, j % 2 ? k.black : k.alloy, [0, 0, z], [0, 0, z + .018], j % 2 ? .126 : .116, 28);
  }
}

function transmission(k: RoadKit) {
  const g = k.part('cvT'), n = k.ride ? 10 : 28;
  rod(g, k.paint, [0, inputY, -.49], [0, inputY, -.473], .226, n);
  rod(g, k.paint, [0, inputY, -.473], [0, inputY, -.262], .217, n, .117);
  rod(g, k.paint, [0, inputY, -.262], [0, inputY, .113], .112, n);
  boltCircle(k, g, [0, inputY, -.473], .208, 14);
  for (const z of [-.244, -.205, -.166]) {
    rod(g, k.paint, [0, inputY, z], [0, inputY, z + .018], .125, n);
  }
  rod(g, k.paint, [0, .883, .046], [0, .883, .12], .259, n);
  rod(g, k.paint, [0, .883, .972], [0, .883, 1.13], .259, n, .219);
  rod(g, k.paint, [0, .55, .167], [0, .55, .382], .094, n, .116);
  rod(g, k.paint, [0, .548, .287], [0, .783, .324], .121, n, .158);
  if (k.ride) {
    rod(g, k.paint, [0, .883, .119], [0, .883, .978], .243, n);
    return;
  }
  const bellLip = new THREE.Shape();
  bellLip.absarc(0, 0, .226, 0, tau, false);
  const opening = new THREE.Path();
  opening.absarc(0, 0, .181, 0, tau, true);
  bellLip.holes.push(opening);
  mesh(g, k.paint, new THREE.ExtrudeGeometry(bellLip, { depth: .019, bevelEnabled: false, curveSegments: 18 }))
    .position.set(0, inputY, -.509);
  for (let j = 0; j < 10; j++) {
    const a = tau * j / 10;
    rod(g, k.paint, [.207 * Math.cos(a), inputY + .207 * Math.sin(a), -.473],
      [.108 * Math.cos(a), inputY + .108 * Math.sin(a), -.26], .018, 7, .012);
  }
  // Open on the right for inspection. The left cheek, sump, bulkheads and
  // stepped rails retain the external outline around the moving components.
  casting(g, k.paint, -.226, .047, [
    [.075, .749], [.18, .673], [.92, .678], [1.021, .76],
    [1.013, 1.021], [.908, 1.101], [.162, 1.107], [.097, 1.031],
  ], .007);
  for (const s of sides) {
    box(g, k.paint, [s * .155, .675, .535], [.077, .069, .915], [0, 0, s * .44]);
    box(g, k.paint, [s * .152, 1.082, .538], [.092, .051, .93], [0, 0, -s * .41]);
    // Feed and return stay with the gearbox when the rear linkage is removed.
    // Both ferrules seat in this housing, including on its cutaway side.
    for (const h of sides) {
      const z = .667 + h * .026, y = 1.014 + h * .026, offset = s * (.319 + h * .015);
      rod(g, k.alloy, [s * .16, 1.082, z], [s * .228, 1.082, z], .018, 6);
      rod(g, k.alloy, [s * .155, y, 1.05], [s * .242, y, 1.05], .018, 6);
      hose(g, h === 1 ? k.rubber : k.alloy, .011, [[s * .222, 1.082, z], [s * .27, 1.082, z],
        [offset, 1.015, z + .066], [offset, .926 + h * .02, .899], [offset, y, 1.037], [s * .236, y, 1.05]]);
    }
    for (let i = 0; i < 7; i++) {
      const z = .16 + i * .126;
      rod(g, k.alloy, [s * .176, .665, z], [s * .195, .665, z], .011, 6);
      rod(g, k.alloy, [s * .171, 1.099, z], [s * .188, 1.099, z], .009, 6);
    }
  }
  box(g, k.paint, [0, .644, .54], [.278, .051, .919]);
  box(g, k.paint, [0, 1.124, .54], [.252, .031, .911]);
  for (let j = 0; j < 9; j++) {
    box(g, k.paint, [-.253, .88, .155 + j * .097], [.019, .416, .021]);
    box(g, k.paint, [0, .613, .151 + j * .098], [.274, .021, .018]);
  }
  for (const z of [.343, .477]) {
    rod(g, k.black, [-.227, .955, z], [-.316, .955, z], .057, 16);
    rod(g, k.alloy, [-.307, .955, z], [-.322, .955, z], .047, 16);
    hose(g, k.rubber, .013, [[-.318, .955, z], [-.336, .998, z], [-.315, 1.067, z + .065], [-.228, 1.075, z + .12]]);
  }
  boltCircle(k, g, [0, .883, .046], .236, 14, 'z', -1);
  boltCircle(k, g, [0, .883, .972], .236, 14, 'z', -1);
  cutaway(k, g);
}

export function build(k: RoadKit): void {
  fullFrame(k);
  axles(k);
  propeller(k);
  transmission(k);
  powerTakeOff(k);
  hydraulics(k);
  hitch(k);
}
