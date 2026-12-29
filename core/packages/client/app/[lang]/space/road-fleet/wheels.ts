import * as THREE from 'three';
import { tau, turn } from '../cybercab/drive-machining';
import { specs, type PartId, type RoadKit } from './kit';
import { add, hub, plate, press, rim } from './wheels-metal';
import { tire, type Axle } from './wheels-tires';
import { bindTireSpray } from './tire-spray';
import { sweepWheel } from './wheel-sweep';

// A single, deterministic wear pattern for the four carbon-ceramic rotors.
// Both faces share concentric pad tracks. The drill walls sample a dark texel.
function ceramicFinish(ride: boolean) {
  const m = new THREE.MeshStandardMaterial({ color: 0x969598, metalness: .48, roughness: .42 });
  if (ride) return m;
  const n = 256, pixels = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot(i % n - 127.5, Math.floor(i / n) - 127.5);
    const grain = Math.sin(2.52 * r) + Math.cos(1.74 * r) + 1.5 * Math.sin(i * i * .3547);
    const shade = r > 132 ? 22 : r > 125 || r < 76 ? 146 : 194 + 11 * grain;
    pixels.set([shade, shade, shade, 255], 4 * i);
  }
  const texture = new THREE.DataTexture(pixels, n, n);
  texture.generateMipmaps = true;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  m.map = texture;
  return m;
}

// Paired friction rings, with the drillings on a shallow spiral running
// between cooling vanes. Ring dimensions and casting details are estimates.
function ceramic(k: RoadKit, a: Axle, friction: THREE.Material) {
  const group = new THREE.Group(), r = a.z < 0 ? .201 : .191;
  if (k.ride) {
    add(group, turn([[0, r], [.034, r], [.034, .068]], 28), friction, 'Ceramic disc');
    return group;
  }
  const holes: Parameters<typeof plate>[4] = [];
  const vane = new THREE.BoxGeometry(.013, r - .121, .0038);
  const head = turn([[.041, .0065], [.046, .0065], [.047, .0055],
    [.047, .003], [.043, .003], [.043, 0]], 6);
  for (let i = 0; i < 24; i++) {
    const phi = i * tau / 24;
    const blade = add(group, vane, k.black, 'Ventilation vane');
    blade.rotation.x = phi + .19;
    const mid = (r + .114) / 2;
    blade.position.set(.017, mid * Math.cos(phi), mid * Math.sin(phi));
    for (let j = 0; j < 3; j++) {
      const y = .128 + (r - .143) * j / 2;
      const t = phi + .089 + .04 * j;
      holes.push([y * Math.cos(t), y * Math.sin(t), .00315, 6]);
    }
    if (!(i % 2)) {
      add(group, head, k.alloy, 'Floating pin').position.set(0, .098 * Math.cos(phi), .098 * Math.sin(phi));
    }
  }
  const ring = plate(0, .011, r, .113, holes);
  const { position, normal, uv } = ring.attributes;
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(normal.getX(i)) < .5) uv.setXY(i, 0, 0);
    else uv.setXY(i, .5 + position.getY(i) / (2 * r), .5 + position.getZ(i) / (2 * r));
  }
  add(group, ring, friction, 'Inboard friction ring');
  add(group, ring, friction, 'Outboard friction ring').position.x = .023;
  add(group, turn([[.003, .073], [.003, .1135], [.033, .1135],
    [.042, .105], [.042, .090], [.0518, .080], [.0518, .0702],
    [.021, .0702], [.003, .073]], 48), k.black, 'Aluminium bell');
  return group;
}

// Partial rings have visible end faces, notably the two cut edges of the
// inspection window in the oil housing.
function sector(from: number, to: number, inner: number, outer: number, start: number, span: number, n: number) {
  const shape = new THREE.Shape();
  shape.moveTo(inner * Math.cos(start), inner * Math.sin(start));
  for (let i = 0; i <= n; i++) {
    const a = start + span * i / n;
    shape.lineTo(outer * Math.cos(a), outer * Math.sin(a));
  }
  for (let i = n; i > 0; i--) {
    const a = start + span * i / n;
    shape.lineTo(inner * Math.cos(a), inner * Math.sin(a));
  }
  shape.closePath();
  return press(shape, from, to);
}

// Cast cheeks are fixed to the upright and straddle the spinning disc.
// The bridges cross the outside of the disc, leaving the pad slot clear.
function caliper(k: RoadKit, a: Axle) {
  const group = new THREE.Group(), front = a.z < 0;
  const r = front ? .201 : .191, span = front ? .53 : .462;
  const shape = new THREE.Shape();
  const outline = [
    [-1, -.031], [-.96, .003], [-.78, .014], [-.38, .019],
    [.38, .019], [.78, .014], [.96, .003], [1, -.031],
    [.84, -.056], [.48, -.062], [.30, -.052], [-.30, -.052],
    [-.48, -.062], [-.84, -.056],
  ];
  for (const [i, [t, dr]] of outline.entries()) {
    const y = (r + dr) * Math.cos(t * span), z = (r + dr) * Math.sin(t * span);
    if (i) shape.lineTo(y, z);
    else shape.moveTo(y, z);
  }
  shape.closePath();
  if (k.ride) {
    // Even the driving mesh must leave the rotating disc (x = 0..34 mm)
    // clear. The two cheeks and the bridge still share one material batch.
    add(group, press(shape, -.018, -.002), k.accent, 'Inner caliper');
    add(group, press(shape, .036, .082), k.accent, 'Outer caliper');
    add(group, sector(-.012, .054, r + .005, r + .016, -.16, .32, 4), k.accent, 'Pad bridge');
    return group;
  }
  add(group, press(shape, .042, .080, .003), k.accent, 'Outer caliper');
  add(group, press(shape, -.040, -.008, .003), k.accent, 'Inner caliper');
  const support = new THREE.Shape();
  support.moveTo(.061, -.018);
  support.lineTo(.134, -.063); support.lineTo(.156, -.058);
  support.lineTo(.159, -.033); support.lineTo(.118, 0);
  support.lineTo(.159, .033); support.lineTo(.156, .058);
  support.lineTo(.134, .063); support.lineTo(.061, .018);
  support.closePath();
  add(group, press(support, -.072, -.038, .002), k.black, 'Caliper bracket');
  for (const angle of [-.65, 0, .65]) {
    add(group, sector(-.026, .066, r + .005, r + .017,
      (angle - .16) * span, .32 * span, 5), k.accent, 'Pad bridge');
  }
  for (const x of [-.0088, .0344]) {
    const pad = sector(x, x + .0084, r - .057, r - .008, -.76 * span, 1.52 * span, 16);
    add(group, pad, k.black, 'Brake pad').userData.padTravel = -Math.sign(x) * .0004;
  }
  const bolt = turn([[.079, .005], [.083, .005], [.083, 0]], 6);
  for (const angle of [-.76, .76]) {
    add(group, bolt, k.black, 'Bridge screw').position.set(0,
      (r - .017) * Math.cos(angle * span), (r - .017) * Math.sin(angle * span));
    const boltHead = add(group, bolt, k.alloy, 'Bracket bolt');
    boltHead.rotation.y = Math.PI;
    boltHead.position.set(.0075, .144, angle * .056);
  }
  add(group, sector(.0799, .0805, r - .035, r - .027,
    -span * .39, .78 * span, 12), k.black, 'Caliper relief');
  for (const offset of [-.041, -.024]) {
    add(group, sector(.079, .082, r + offset, r + offset + .003,
      -span * .47, .94 * span, 12), k.accent, 'Cast stiffening rib');
  }
  return group;
}

// Shallow oil notches make the moving plates legible through the window.
// Keep the centre continuous where the lining meets its splined carrier.
function wetDisc(bore: number, outer: number, thickness: number) {
  const profile = new THREE.Shape();
  for (let i = 0; i < 12; i++) {
    for (const [offset, cut] of [[0, 0], [.05, .007], [.12, .007], [.17, 0], [.585, 0]]) {
      const angle = (i + offset) * tau / 12;
      const y = (outer - cut) * Math.cos(angle), z = (outer - cut) * Math.sin(angle);
      if (i || offset) profile.lineTo(y, z);
      else profile.moveTo(y, z);
    }
  }
  profile.closePath();
  // Match the carrier facets so its corners clear the bore throughout.
  const hole = new THREE.Path();
  hole.moveTo(bore, 0);
  for (let i = 1; i < 36; i++) {
    const angle = tau * i / 36;
    hole.lineTo(bore * Math.cos(angle), bore * Math.sin(angle));
  }
  hole.closePath();
  profile.holes.push(hole);
  return press(profile, 0, thickness);
}

// A flanged 6R with TLS Plus front brakes. A sector of the oil housing
// is cut away only on the inspection model to show the interleaved stack.
function wetBrakes(k: RoadKit, a: Axle) {
  const rotor = new THREE.Group(), carrier = new THREE.Group();
  const bore = a.z < 0 ? .102 : .126, outer = bore + .063;
  if (k.ride) {
    add(carrier, turn([[-.214, outer], [-.077, outer], [-.070, bore * .76]], 16), k.paint, 'Brake housing');
    return { rotor, carrier };
  }
  // At half a facet of rotation a carrier corner faces the middle of a
  // stationary flat. Keep the full running clearance there, too.
  const sides = 36, opening = bore / Math.cos(Math.PI / sides);
  const end = turn([[-.214, opening], [-.214, outer + .016], [-.198, outer + .016],
    [-.192, outer + .010], [-.192, opening], [-.214, opening]], sides);
  add(carrier, end, k.paint, 'Brake housing flange');
  add(carrier, end, k.paint, 'Pressure plate cover').position.x = .122;
  add(carrier, sector(-.193, -.091, outer + .002, outer + .014,
    .78, tau - 1.56, 32), k.paint, 'Oil housing cutaway');
  const count = 6, lining = .009, steel = .006;
  // Distribute the oil film through all interfaces, including both covers.
  const start = -.192, finish = -.092;
  const clearance = (finish - start - count * (lining + steel)) / (2 * count + 1);
  const driver = wetDisc(bore, outer, lining);
  const seat = a.z < 0 ? .0433 : .0525;
  add(rotor, turn([[-.205, seat], [-.205, bore - .009], [-.195, bore - .0003],
    [-.082, bore - .0003], [-.071, bore - .009], [-.071, seat], [-.205, seat]],
    sides), k.alloy, 'Splined disc carrier');
  const separator = turn([[0, bore + .011], [0, outer + .002], [steel, outer + .002],
    [steel, bore + .011], [0, bore + .011]], 32);
  for (let j = 0; j < count; j++) {
    const at = start + clearance + j * (lining + steel + 2 * clearance);
    const disc = add(rotor, driver, k.black, 'Friction disc');
    const plate = add(carrier, separator, k.alloy, 'Stationary separator');
    disc.position.x = at;
    plate.position.x = at + lining + clearance;
    // Each interface takes up only its own oil film, seating the stack
    // against the inner flange without the discs passing through each other.
    disc.userData.padTravel = -(2*j+1)*clearance;
    plate.userData.padTravel = -(2*j+2)*clearance;
  }
  const stroke = finish-start-count*(lining+steel);
  const piston = add(carrier, turn([[-stroke,bore+.013],[-stroke,outer], [0,outer],[0,bore+.013],
    [-stroke,bore+.013]],sides), k.alloy, 'Brake piston');
  piston.position.x = finish;
  piston.userData.piston = true;
  return { rotor, carrier };
}

function bindBrake(k: RoadKit, group: THREE.Group) {
  for (const pad of group.children) {
    const travel = pad.userData.padTravel, rest = pad.position.x;
    if (travel) k.animate(pad, p => {
      pad.position.x = rest + travel * (k.ride ? Number(p.brake) : k.pedals.brake);
    });
    if (pad.userData.piston) k.animate(pad, () => {
      pad.visible = k.pedals.brake > .001;
      pad.scale.x = Math.max(.001, k.pedals.brake);
    });
  }
}

// Keep each removable part in its own steering frame. Rolling happens
// before mirroring the wheel face, so forward travel has one sign for all
// four wheels. A stationary caliper steers but never spins with the rotor.
function install(k: RoadKit, a: Axle, id: PartId, rolling: THREE.Group, fixed?: THREE.Group) {
  const front = a.z < 0;
  for (const side of [-1, 1]) {
    const corner = new THREE.Group();
    corner.userData.corner = (front ? 'f' : 'r') + (side < 0 ? 'l' : 'r');
    corner.name = (front ? 'Front ' : 'Rear ') + (side < 0 ? 'left' : 'right');
    corner.position.set(side * a.x, a.radius, a.z);
    k.part(id).add(corner);
    if (front) k.motion(corner, 'steer');
    if (rolling.children.length) {
      const spin = new THREE.Group();
      corner.add(spin); // Expose the corner before binding its rolling motion.
      k.motion(spin, front ? 'frontWheel' : 'rearWheel');
      const pieces = side < 0 ? rolling.clone() : rolling;
      const directional = k.model === 'tractor' && (id === 'frontTires' || id === 'rearTires');
      if (side < 0 && !directional) pieces.rotation.y = Math.PI;
      if (k.ride && (directional || (k.model === 'u9x' && (id === 'frontRims' || id === 'rearRims')))) {
        sweepWheel(k, a, spin, pieces, corner.userData.corner, side);
      }
      if (id==='brakes' && !k.ride) bindBrake(k, pieces);
      spin.add(pieces);
    }
    if (fixed) {
      const block = side < 0 ? fixed.clone() : fixed;
      if (side < 0) block.rotation.y = Math.PI;
      if (k.model === 'u9x') block.rotateX(side * (front ? 1.43 : -1.43));
      bindBrake(k, block);
      corner.add(block);
    }
  }
}

export function build(k: RoadKit): void {
  const farm = k.model === 'tractor';
  const wheelFinish = farm ? k.accent : new THREE.MeshStandardMaterial({
    color: 0x424652, metalness: .76, roughness: .26,
  });
  const friction = farm ? k.black : ceramicFinish(k.ride);
  const axles = specs[k.model].axles;
  const frontTire = tire(k, axles[0]);
  for (const a of axles) {
    const front = a.z < 0;
    install(k, a, front ? 'frontTires' : 'rearTires', front ? frontTire : farm ? tire(k, a) : frontTire.clone());
    if (!front && k.ride) bindTireSpray(k, a);
    install(k, a, front ? 'frontRims' : 'rearRims', rim(k, a, wheelFinish));
    install(k, a, 'hubs', hub(k, a));
    const brake = farm ? wetBrakes(k, a) : { rotor: ceramic(k, a, friction), carrier: caliper(k, a) };
    install(k, a, 'brakes', brake.rotor, brake.carrier);
  }
}
