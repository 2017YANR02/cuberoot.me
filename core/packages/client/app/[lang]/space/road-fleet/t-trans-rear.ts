import * as THREE from 'three';
import { ball, box, rod } from '../vessels/kit';
import type { RoadKit } from './kit';
import { boltCircle, casting, hose, pivot, sides, tau } from './t-trans-cast';

// Split banks leave a slot for the centre link to swing through. The visible
// plumbing, colour and valve arrangement are an illustrative equipment fit.
export function hydraulics(k: RoadKit) {
  const g = k.part('hydraulics'), n = k.ride ? 7 : 16;
  const supplyCap = new THREE.MeshStandardMaterial({ color: 0xb42117, roughness: .57 });
  for (const s of sides) {
    const x = s * .167;
    box(g, k.paint, [x, 1.269, 1.836], [.143, .354, .13]);
    // Trailer supply and service couplings on outboard brackets. Leave the
    // complete middle open for the top link even with the tool raised.
    const port = s * .318;
    box(g, k.paint, [s * .249, 1.456, 1.847], [.228, .04, .097]);
    box(g, k.black, [port, 1.496, 1.832], [.091, .083, .044]);
    rod(g, k.alloy, [port, 1.502, 1.846], [port, 1.502, 1.913], .038, n);
    rod(g, s > 0 ? supplyCap : k.accent, [port, 1.502, 1.913], [port, 1.502, 1.935], .041, n);
    if (!k.ride) {
      box(g, k.black, [port, 1.541, 1.906], [.043, .013, .049]);
      rod(g, k.alloy, [port - .033, 1.54, 1.925], [port + .033, 1.54, 1.925], .007, 10);
      hose(g, k.rubber, .013, [[port, 1.49, 1.822], [s * .366, 1.513, 1.8],
        [s * .404, 1.469, 1.789], [s * .414, 1.352, 1.781], [s * .366, 1.208, 1.753],
        [s * .281, 1.143, 1.693]]);
    }
    for (let row = 0; row < 3; row++) {
      const y = 1.243 + row * .081;
      box(g, k.black, [x, y, 1.921], [.152, .075, .079]);
      for (const h of sides) {
        const outlet = x + h * .037;
        rod(g, k.alloy, [outlet, y, 1.954], [outlet, y, 1.99], .028, n);
        rod(g, k.black, [outlet, y, 1.985], [outlet, y, 2.008], .022, n);
        box(g, row === 0 ? k.accent : row === 1 ? k.paint : k.alloy,
          [outlet, y + .025, 1.987], [.044, .011, .043], [.23, 0, 0]);
        if (!k.ride) {
          rod(g, k.alloy, [outlet, y, 2.008], [outlet, y, 2.009], .014, n);
          rod(g, k.black, [outlet, y, 2.009], [outlet, y, 2.01], .01, 12);
        }
      }
      if (k.ride) continue;
      const ox = x + s * .086;
      rod(g, k.alloy, [x, y, 1.855], [ox, y, 1.855], .022, 6);
      // Stagger the loops in depth, keeping them inboard of the rising
      // rockers and above the rockshaft bearing at the valve block.
      hose(g, k.rubber, .012, [[ox, y, 1.855], [ox + s * .039, y - .007, 1.831],
        [ox + s * (.039 + row * .012), y - .059, 1.792 - row * .012],
        [ox + s * (.029 + row * .013), 1.188, 1.751 - row * .015],
        [s * (.191 + .028 * row), 1.128, 1.66]]);
      rod(g, k.black, [ox, y - .021, 1.885], [ox, y + .022, 1.974], .009, 8);
      ball(g, k.paint, [ox, y + .022, 1.974], [.012, .015, .02], 8);
    }
    rod(g, k.black, [x, 1.134, 1.881], [x, 1.134, 1.988], .046, n);
    rod(g, k.alloy, [x, 1.134, 1.984], [x, 1.134, 1.994], .038, n);
    rod(g, k.black, [x, 1.134, 1.994], [x, 1.134, 1.998], .031, n);
    if (k.ride) {
      hose(g, k.black, .016, [[x, 1.409, 1.815], [s * .249, 1.428, 1.825],
        [s * .284, 1.376, 1.811], [s * .26, 1.222, 1.779], [s * .214, 1.057, 1.689]], true);
      continue;
    }
    // Auxiliary socket with recessed contacts and a sprung weather cover.
    for (let i = 0; i < 7; i++) {
      const a = i * tau / 7;
      const px = x + Math.cos(a) * .022, py = 1.134 + Math.sin(a) * .022;
      rod(g, k.alloy, [px, py, 1.998], [px, py, 2.004], .004, 8);
    }
    box(g, k.black, [x, 1.171, 2.011], [.076, .009, .049], [.08, 0, 0]);
    hose(g, k.rubber, .016, [[x, 1.409, 1.815], [x + s * .069, 1.458, 1.809],
      [s * .26, 1.414, 1.793], [s * .259, 1.217, 1.77], [s * .216, 1.016, 1.709]]);
  }
}

export function powerTakeOff(k: RoadKit) {
  const g = k.part('pto'), y = .751, n = k.ride ? 10 : 28;
  rod(g, k.paint, [0, y, 1.566], [0, y, 1.803], .177, n, .138);
  rod(g, k.paint, [0, y, 1.797], [0, y, 1.836], .152, n);
  boltCircle(k, g, [0, y, 1.836], .125, 10);
  rod(g, k.black, [0, y, 1.834], [0, y, 1.868], .093, n);
  rod(g, k.accent, [0, y, 1.863], [0, y, 1.899], .066, n, .055);
  const stub = pivot(g, [0, y, 1.893], '1000 rpm PTO');
  k.motion(stub, 'pto', 1, [0, 0, -1]);
  rod(stub, k.alloy, [0, 0, 0], [0, 0, .153], .0155, n);
  rod(stub, k.black, [0, 0, .015], [0, 0, .044], .02, n);
  for (let j = 0; j < (k.ride ? 6 : 21); j++) {
    const a = j * tau / (k.ride ? 6 : 21);
    box(stub, k.alloy, [Math.cos(a) * .016, Math.sin(a) * .016, .099],
      [.003, .0024, .105], [0, 0, a]);
  }
  if (!k.ride) {
    // Independent wet clutch and input quill normally inside the rear axle.
    // Removing the axle housing exposes the connection to the transmission.
    rod(stub, k.alloy, [0, 0, -.778], [0, 0, -.323], .031, 20);
    for (let i = 0; i < 10; i++) {
      const a = i * tau / 10;
      box(stub, k.alloy, [.031 * Math.cos(a), .031 * Math.sin(a), -.733], [.007, .009, .087], [0, 0, a]);
    }
    for (let j = 0; j < 9; j++) {
      const z = -.582 + j * .02;
      rod(stub, j % 2 ? k.black : k.alloy, [0, 0, z], [0, 0, z + .017], j % 2 ? .093 : .087, 24);
    }
    rod(stub, k.black, [0, 0, -.607], [0, 0, -.582], .099, 28);
    rod(stub, k.paint, [0, 0, -.409], [0, 0, -.319], .098, 28, .14);
    boltCircle(k, stub, [0, 0, -.607], .073, 8, 'z', -1, .009);
    rod(stub, k.black, [0, 0, .153], [0, 0, .154], .005, 12);
    for (let i = 0; i < 4; i++) {
      const a = i * tau / 4;
      box(stub, k.alloy, [Math.cos(a) * .02, Math.sin(a) * .02, .033], [.004, .006, .017], [0, 0, a]);
    }
  }
  // Folded master shield above the shaft, adjustable hitch rails on its sides.
  box(g, k.paint, [0, .899, 1.95], [.346, .023, .276], [.065, 0, 0]);
  box(g, k.paint, [0, .875, 2.082], [.348, .04, .013], [.2, 0, 0]);
  for (const s of sides) {
    casting(g, k.paint, s * .167, .016,
      [[1.776, .774], [1.868, .764], [2.083, .844], [2.083, .892], [1.782, .918]], k.ride ? 0 : .002);
    const bores: [number, number, number][] = [];
    if (!k.ride) for (let j = 0; j < 8; j++) bores.push([1.867, .521 + .057 * j, .016]);
    casting(g, k.paint, s * .206, .052,
      [[1.655, .614], [1.751, .466], [1.921, .466], [1.921, .987], [1.666, .974]], k.ride ? 0 : .003, bores);
    box(g, k.alloy, [s * .207, .748, 1.927], [.015, .459, .014]);
    if (!k.ride) {
      for (let i = 0; i < 5; i++) {
        box(g, k.paint, [s * .099, .922 - i * .0024, 1.861 + i * .037], [.098, .013, .013], [.06, 0, 0]);
      }
    }
  }
  // Low drawbar with K80 ball and keeper.
  box(g, k.paint, [0, .532, 1.806], [.423, .093, .155]);
  box(g, k.black, [0, .503, 1.967], [.14, .064, .543]);
  rod(g, k.black, [0, .471, 2.231], [0, .535, 2.231], .071, n);
  rod(g, k.alloy, [0, .535, 2.231], [0, .581, 2.231], .028, n);
  ball(g, k.alloy, [0, .584, 2.231], [.04, .04, .04], k.ride ? 8 : 24);
  if (!k.ride) {
    box(g, k.black, [0, .57, 2.141], [.077, .081, .044]);
    box(g, k.paint, [0, .644, 2.18], [.072, .031, .135], [-.209, 0, 0]);
    rod(g, k.alloy, [-.058, .606, 2.133], [.058, .606, 2.133], .016, 12);
  }
}
