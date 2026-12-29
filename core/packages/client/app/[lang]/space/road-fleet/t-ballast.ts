// Quicke Q-Bloq Multi-Attach JD 900 (11257026-12), rear three-point mounting.
// https://quicke.com/q-bloq-multi-attach-jd-900-green-11257026-12
// https://dealer.quicke.com/media/Quicke/documents/Broschuere_Quicke_Weights_EN.pdf#page=4
// Nominal 900 kg, 978 x 474 x 1016 mm before projecting lower pins.
// The carrier recess, bracket, rear markers and fasteners are visual estimates.
import * as THREE from 'three';
import { block } from '../cybercab/interior-forms';
import { box, mesh, ring, rod } from '../vessels/kit';
import { rearBallastKg } from './drive';
import type { RoadKit } from './kit';
import { casting, crossPin, pivot, sides } from './t-trans-cast';
import { hitchPoints } from './t-trans-hitch';

// Local origin is halfway between the draft balls. The recess on the
// tractor side leaves the lips that pick up a Deere front carrier.
function iron(k: RoadKit, body: THREE.Group) {
  const { paint, black, alloy, ride } = k;
  const edge = ride ? 0 : .01;
  casting(body, paint, 0, .714, [
    [-.02, -.142], [-.02, -.107], [.187, -.107], [.218, -.076], [.218, .176],
    [.187, .207], [.025, .207], [.025, .185], [-.004, .185], [-.032, .204],
    [-.032, .254], [.014, .277], [.208, .277], [.303, .262], [.354, .241],
    [.37, .224], [.374, .207], [.374, -.115], [.365, -.139], [.343, -.164], [.009, -.164],
  ], edge);
  // Three runners leave two open, longitudinal pallet-fork channels.
  for (const x of [-.363, 0, .363]) {
    casting(body, paint, x, x ? .12 : .18, [
      [.106, -.15], [.106, -.222], [.137, -.26 + edge], [.326, -.26 + edge],
      [.353, -.214], [.353, -.15],
    ], edge);
  }
  for (const s of sides) {
    // Relieve the corners ahead of the cheek so the lower hooks clear
    // the casting throughout their travel. Recess the transverse tie bolt.
    casting(body, paint, s * .417, ride ? .144 : .128, [
      [.186, -.155], [.186, .201], [.203, .233], [.302, .219],
      [.324, .203], [.334, .178], [.334, -.113], [.307, -.155],
    ], edge, [[.253, .109, .045]]);
    rod(body, black, [s * .357, .109, .253], [s * .462, .109, .253], .034, ride ? 10 : 20);
    rod(body, alloy, [s * .462, .109, .253], [s * .475, .109, .253], .023, 6);
    if (!ride) ring(body, paint, [s * .48, .109, .253], .058, .009, [0, Math.PI / 2, 0], 24);
  }
}

function bracket(k: RoadKit, frame: THREE.Group, mast: number, halfSpan: number) {
  const { ride, paint, black, alloy } = k;
  const edge = ride ? 0 : .003;
  block(frame, black, [0, .3, .099], [.266, .048, .216], ride ? 0 : .008);
  for (const s of sides) {
    // A separate through-bored cheek carries each lower pin. Its nose
    // sits inboard of the spherical coupler, leaving the retainer exposed.
    casting(frame, paint, s * (halfSpan - .088), .057, [
      [-.049, -.028], [-.024, -.053], [.082, -.053], [.186, -.113],
      [.224, -.078], [.224, .104], [.184, .104], [.061, .051],
      [-.025, .051], [-.049, .027],
    ], edge, [[0, 0, .02 + edge]]);
    // Keep the 97 mm gap clear of the top hook's transverse latch bolt
    // even as the centre link swings down between the two plates.
    casting(frame, black, s * .058, .019, [
      [-.007, .317], [-.058, mast - .035], [-.058, mast + .112],
      [-.026, mast + .155], [.029, mast + .155], [.06, mast + .115],
      [.086, mast - .062], [.198, .317],
    ], edge, [[0, mast, .016 + edge], [0, mast + .094, .018 + edge]]);
    if (ride) continue;
    casting(frame, black, s * .076, .018, [
      [.025, .319], [.081, .487], [.181, .319],
    ], .002);
    for (const z of [.029, .164]) {
      rod(frame, alloy, [s * .103, .324, z], [s * .103, .328, z], .019, 16);
      rod(frame, alloy, [s * .103, .328, z], [s * .103, .34, z], .014, 6);
    }
  }
}

function pin(k: RoadKit, parent: THREE.Group, x: number, y: number, side: number) {
  const lower = x !== 0, r = lower ? .017 : .014, half = lower ? .061 : .086;
  const g = pivot(parent, [x, y, 0], lower ? 'Draft pin' : 'Top link pin');
  // Head on the inboard end, spring locking ring on the exposed shank.
  const head = lower ? -.128 : -half;
  crossPin(k, g, side * (head + half) / 2, 0, 0, r, half - head, -side);
  if (k.ride) return;
  const end = side * (half - .009);
  rod(g, k.accent, [end, -.026, 0], [end, .026, 0], .0045, 10);
  ring(g, k.accent, [end + side * .023, 0, 0], .027, .0026, [0, 0, 0], 18);
}

function markings(k: RoadKit, body: THREE.Group) {
  const { ride, alloy, black } = k;
  const red = new THREE.MeshStandardMaterial({ color: 0xd82018, roughness: .18, metalness: .28 });
  const face = ride ? .374 : .384;
  for (const s of sides) {
    const x = s * .27;
    block(body, black, [x, .095, face + .004], [.114, .053, .012], ride ? 0 : .005);
    block(body, red, [x, .095, face + .012], [.103, .043, .008], ride ? 0 : .003);
    if (ride) continue;
    for (let i = -4; i <= 4; ++i) {
      box(body, red, [x + i * .01, .095, face + .016], [.004, .034, .003], [0, .55, -.17]);
    }
  }
  // Fill the space between the reflectors without covering the fork slots.
  block(body, k.paint, [0, .095, face], [.408, .182, .012], ride ? 0 : .005);
  block(body, black, [0, .095, face + .015], [.388, .159, .02], ride ? 0 : .006);
  if (!ride) {
    for (const s of sides) for (const h of sides) {
      const x = s * .173, y = .095 + h * .058;
      rod(body, alloy, [x, y, face + .025], [x, y, face + .029], .005, 8);
    }
  }
  if (typeof document === 'undefined') return;
  const sheet = document.createElement('canvas');
  sheet.width = 512;
  sheet.height = 192;
  const ctx = sheet.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = black.color.getStyle();
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = k.accent.color.getStyle();
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.fillText('Q-BLOQ', 256, 38);
  ctx.fillStyle = alloy.color.getStyle();
  ctx.font = 'bold 142px Arial, sans-serif';
  ctx.fillText(`${rearBallastKg} kg`, 256, 154, 480);
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const plate = new THREE.MeshStandardMaterial({ map, roughness: .46 });
  mesh(body, plate, new THREE.PlaneGeometry(.32, .12)).position.set(0, .095, face + .026);
}

export function build(k: RoadKit) {
  const carrier = pivot(k.part('ballast'), [0, 0, 0], 'Q-Bloq Multi-Attach JD 900');
  const body = pivot(carrier, [0, 0, 0], 'Cast counterweight');
  const frame = pivot(carrier, [0, 0, 0], 'Three-point bracket');
  const rest = hitchPoints(0);
  const mast = Math.hypot(rest.upperY - rest.lowerY, rest.upperZ - rest.lowerZ);
  iron(k, body);
  markings(k, body);
  bracket(k, frame, mast, rest.lowerX);
  for (const s of sides) pin(k, carrier, s * rest.lowerX, 0, s);
  pin(k, carrier, 0, mast, 1);

  // Only the carrier moves. All three pin centres stay on the actual ball
  // axes, including the small change in implement pitch near full lift.
  const place = (points: ReturnType<typeof hitchPoints>) => {
    carrier.position.set(0, points.lowerY, points.lowerZ);
    carrier.rotation.x = Math.atan2(points.upperZ - points.lowerZ, points.upperY - points.lowerY);
  };
  place(rest);
  let last = 0;
  k.animate(carrier, ({ lift }) => {
    if (lift === last) return;
    last = lift;
    place(hitchPoints(lift));
  });
}
