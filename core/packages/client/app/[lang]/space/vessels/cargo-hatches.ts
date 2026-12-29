import * as THREE from 'three';
import { deck as deckY, sides } from './antonis-fittings';
import { type Bay, noiseGenerator, Plating } from './cargo-geometry';
import { box, mesh, rod, type ShipKit, type XYZ } from './kit';

// Two opposed panels running on fore and aft transverse ramps, modelled
// after MacGregor's Panamax arrangement. Only the rolling stroke is shown.
// https://www.macgregor.com/globalassets/picturepark/imported-assets/31032.pdf
const trackY = deckY + 1.385;
const wheelR = .225;
const panelY = trackY + .30;
const railZ = (b:Bay) => b.halfLength + .43;
const travel = (b:Bay) => b.halfWidth + .19;

function coaming(kit:ShipKit, frame:THREE.Group, b:Bay) {
  const { z, halfWidth:w, halfLength:l } = b;
  const iron = kit.paint(0x7a3b32, .71, .22);
  const edges = kit.paint(0x9a5846, .74, .19);
  const seal = kit.paint(0x302d29, .72, .06);
  const knees = new Plating();
  for (const side of sides) {
    const x = side * (w + .10);
    box(frame, iron, [x, deckY + .68, z], [.20, 1.36, 2 * l + .4]);
    box(frame, edges, [x, deckY + 1.36, z], [.36, .08, 2 * l + .4]);
    box(frame, seal, [x, deckY + 1.42, z], [.135, .046, 2 * l + .37]);
    box(frame, iron, [0, deckY + .68, z + side * (l + .1)], [2 * w, 1.36, .2]);
    box(frame, seal, [0, deckY + 1.4, z + side * (l + .1)], [2 * w, .086, .15]);

    for (let i = -4; i <= 4; i++) {
      const station = z + i * (l - .56) / 4;
      const profiles = sides.map(d => {
        const pos = station + d * .05;
        const foot = x + side * .1;
        const outline:XYZ[] = [
          [foot, deckY, pos], [foot + side * .8, deckY, pos],
          [foot + side * .19, deckY + 1.3, pos], [foot, deckY + 1.3, pos],
        ];
        return side > 0 ? outline : outline.reverse();
      });
      knees.loft(profiles);
      box(frame, edges, [x + side * .59, deckY + .65, station], [.06, 1.43, .17], [0, 0, side * .44]);
    }
  }
  mesh(frame, iron, knees.geometry());
}

function transverseRamps(kit:ShipKit, frame:THREE.Group, b:Bay) {
  const { halfWidth:w } = b;
  const reach = 2 * w + .42;
  const railWidth = .25; // Flush stops leave the panel's end stiffeners clear.
  const primer = kit.paint(0x874538, .74, .2);
  const track = kit.paint(0x818481, .32, .61);
  const stop = kit.paint(0xf1b446, .6, .17);
  for (const end of sides) {
    const z = b.z + end * railZ(b);
    box(frame, primer, [0, trackY - .265, z], [reach * 2, .36, .13]);
    box(frame, primer, [0, trackY - .47, z], [reach * 2, .055, .31]);
    box(frame, track, [0, trackY - .045, z], [reach * 2, .09, railWidth]);
    for (const side of sides) {
      box(frame, stop, [side * (reach - .085), trackY + .13, z], [.16, .26, railWidth]);
      for (const x of [w + .5, w + 2.7, reach - .4]) {
        box(frame, primer, [side * x, deckY + .45, z], [.23, .9, .23]);
        box(frame, primer, [side * x, deckY + .065, z], [.53, .13, .47]);
      }
      // Chain drive and return along the outside face of each ramp.
      const at = side * (reach - .47);
      box(frame, track, [side * (reach - .55) / 2, trackY - .21, z + end * .184], [reach - .53, .055, .06]);
      rod(frame, primer, [at, trackY - .26, z], [at, trackY - .26, z + end * .31], .2, 8);
      box(frame, stop, [at, trackY - .26, z + end * .35], [.16, .16, .09]);
    }
  }
}

// Painted deck identifiers. The marks move with the starboard half.
function stencil(panel:THREE.Group, paint:THREE.Material, b:Bay) {
  const x = b.halfWidth - 1.31;
  const z = b.z - b.halfLength + 1.66;
  const segments = ['bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc'];
  const strokes = [
    [0, -.78], [.44, -.39], [.44, .39], [0, .78], [-.44, .39], [-.44, -.39], [0, 0],
  ];
  for (const letter of segments[b.number - 1]) {
    const [dx, dz] = strokes[letter.charCodeAt(0) - 97];
    box(panel, paint, [x + dx, panelY + .327, z + dz], dx ? [.14, .014, .71] : [.82, .014, .14]);
  }
}

function panelWheels(kit:ShipKit, panel:THREE.Group, b:Bay, side:number) {
  const iron = kit.paint(0x423a35, .71, .22);
  const rim = kit.paint(0xb79868, .69, .25);
  for (const end of sides) {
    for (const x of [.55, b.halfWidth - .26]) {
      const wheel = new THREE.Group();
      wheel.position.set(side * x, trackY + wheelR, b.z + end * railZ(b));
      panel.add(wheel);
      rod(wheel, iron, [0, 0, -.22], [0, 0, .22], .089, 6);
      rod(wheel, iron, [0, 0, -.10], [0, 0, .10], wheelR, 10);
      rod(wheel, rim, [0, 0, end * .10], [0, 0, end * .13], .143, 8);
      // Only two highlighted rollers need their own draw calls. The hubs
      // on the others are rotationally symmetric and batch into the cover.
      if (!kit.ride && b.number === 4 && end > 0 && x > 1) {
        box(wheel, iron, [0, 0, .14], [.27, .042, .02]);
        kit.motion(wheel, 'open', -side * travel(b) / wheelR, [0, 0, 1]);
      }
    }
  }
}

// Slightly different oxide primer, worn edges and runoff near each welded
// plate. Bake colour into the vertices to keep each moving leaf in one batch.
function coverSkin(w:number, l:number, seed:number) {
  const skin = new THREE.BoxGeometry(w + .022, .08, 2 * l + .06, 6, 1, 14);
  const points = skin.attributes.position;
  const color = new THREE.BufferAttribute(new Float32Array(points.count * 3), 3);
  const noise = noiseGenerator(seed);
  for (let i = 0; i < points.count; i++) {
    const edge = Math.abs(points.getX(i)) > w / 2 || Math.abs(points.getZ(i)) > l;
    const warmth = noise();
    const value = (edge ? .75 : .94) + .16 * noise();
    color.setXYZ(i, value, value * (.90 + warmth * .16), value * (.86 + warmth * .2));
  }
  skin.setAttribute('color', color);
  return skin;
}

function rollingPanel(kit:ShipKit, frame:THREE.Group, b:Bay, side:number) {
  const panel = new THREE.Group();
  frame.add(panel);
  if (!kit.ride) kit.motion(panel, 'slide', travel(b), [side, 0, 0]);
  const w = b.halfWidth + .27;
  const l = b.halfLength + .23;
  const x = side * (w / 2 + .018);
  const tint = [0xaa6050, 0xae6453, 0xa45a4c][b.number % 3];
  const plate = kit.paint(tint, .73, .2);
  const framePaint = kit.paint(0x834337, .74, .2);
  const rubber = kit.paint(0x3b302a, .76, .16);
  const white = kit.paint(0xede3c7, .72, .09);
  box(panel, framePaint, [x, panelY, b.z], [w, .48, 2 * l]);
  if (kit.ride) box(panel, plate, [x, panelY + .28, b.z], [w + .022, .08, 2 * l + .06]);
  else mesh(panel, plate, coverSkin(w, l, b.number * 3 + side)).position.set(x, panelY + .28, b.z);
  box(panel, rubber, [side * .021, panelY, b.z], [.042, .47, 2 * l]);
  box(panel, rubber, [side * .056, panelY + .313, b.z], [.10, .032, 2 * l]);
  for (const end of sides) {
    box(panel, framePaint, [x, panelY + .318, b.z + end * (l - .1)], [w - .11, .03, .064]);
    for (let i = 0; i < 6; i++) {
      box(panel, plate, [side * (.21 + i * (w - .42) / 5), panelY, b.z + end * (l + .024)], [.082, .46, .05]);
    }
  }
  // The broad top is welded steel with faint butt seams and a raised rim.
  for (let i = -3; i <= 3; i++) {
    box(panel, framePaint, [x, panelY + .32, b.z + l * i / 4], [w - .09, .012, .028]);
  }
  for (let i = -4; i <= 4; i++) {
    box(panel, plate, [side * (w + .044), panelY, b.z + (l - .29) * i / 4], [.055, .47, .087]);
  }
  box(panel, framePaint, [side * (w - .07), panelY + .32, b.z], [.08, .032, 2 * l]);
  if (side === 1) stencil(panel, white, b);
  panelWheels(kit, panel, b, side);
}

export function buildHatch(kit:ShipKit, b:Bay) {
  const n = b.number;
  // Lift directly above the opening to keep No. 7 clear of the aft house.
  const frame = kit.part(`cargo-hatch-${n}`, 'cargo', `${n} 号横滚舱盖`, `Side-rolling hatch ${n}`, [0, 14, 0]);
  if (!kit.detail) {
    const beam = 2 * b.halfWidth + .43;
    const length = 2 * b.halfLength + .47;
    box(frame, kit.paint(0x733c33), [0, deckY + .72, b.z], [beam, 1.44, length]);
    box(frame, kit.paint(0xa95d4f), [0, panelY + .03, b.z], [beam + .2, .58, length + .12]);
    box(frame, kit.paint(0x513730), [0, panelY + .322, b.z], [.11, .015, length]);
    return;
  }
  coaming(kit, frame, b);
  transverseRamps(kit, frame, b);
  for (const side of sides) rollingPanel(kit, frame, b, side);
}
