import * as THREE from 'three';
import { box, mesh, ring, rod, type ShipKit, type XYZ } from './kit';
import { deckTop, halfBeam, hullX, section, type HullKind, type Section } from './hull-lines';
import { plate } from './hull-plate';
import { markings } from './hull-marks';
import { antonisBowName } from './lettering';

// Internal frames and girders are schematic. Leave the shaft alleys and
// the space above the inner bottom clear for the engine and hopper tanks.
export function bottomStructure(kit: ShipKit, kind: HullKind) {
  const star = kind === 'star';
  const steel = kit.paint(star ? 0x829097 : 0x947361, .67, .28);
  const face = kit.paint(star ? 0xa8b1b3 : 0x6a5043, .58, .38);
  const centre = kit.part('centre-girder', 'hull', '中底桁与纵骨', 'Centre girder and longitudinals',
    [0, star ? -1.8 : -6.3, 0]);
  const frames = kit.part('web-frames', 'hull', '强肋骨与肋板', 'Web frames and floors',
    [0, star ? -.9 : -3.1, 0]);
  const b = star ? .095 : .22, h = star ? .32 : 1.22;
  for (const sign of [0, -1, 1]) {
    const x = sign * (star ? 2.044 : 6.344);
    const a = star ? -16 : -85, z = star ? 14.8 : 81;
    const height = sign ? .7 * h : h;
    const bottom = star ? -1.485 : -9.12;
    box(centre, steel, [x, bottom + height / 2, (a + z) / 2], [b, height, z - a]);
    box(centre, face, [x, bottom + height, (a + z) / 2], [b * 2.4, .36 * b, z - a]);
  }
  const count = star ? 15 : 24;
  for (let i = 0; i <= count; i++) {
    const z = star ? -18.3 + i * 2.31 : -94 + i * 7.6;
    const s = section(kind, z), y = s[5], span = s[4] * .965;
    box(frames, steel, [0, y + .397 * h, z], [2 * span, .544 * h, b]);
    box(frames, face, [0, y + .67 * h, z], [2 * span, b * .38, b * 1.76]);
    for (const side of [-1, 1]) {
      const top = deckTop(kind);
      const rib = [y + .38 * h, y * .87, y * .62, y * .27, 0, top * .25, top * .5, top * .75, top - b];
      const ledge = rib.map((level, j): XYZ[] => {
        const x = j === 0 ? span : halfBeam(kind, s, level) - .963 * b;
        return [[side * x, level, z - b / 2], [side * x, level, z + b / 2],
          [side * (x - 1.64 * b), level, z + b / 2], [side * (x - 1.64 * b), level, z - b / 2],
          [side * x, level, z - b / 2]];
      });
      plate(frames, steel, ledge, side > 0);
    }
  }
}

export function bilgeKeels(kit: ShipKit) {
  // A pair of bilge keels follows the turn of the bilge, with tapered
  // ends. Keep the outer edge within the maximum moulded breadth.
  const fins = kit.part('bilge-keels', 'hull', '舭龙骨', 'Bilge keels', [0, -12, 0]);
  for (const side of [-1, 1]) {
    const y = -8.24;
    const fin = [-58, -54, -52, 41, 44, 47].map((z, i): XYZ[] => {
      const reach = [.04, .49, .74, .74, .45, .04][i];
      const x = hullX('antonis', z, y) - .086;
      return [[side * x, y, z], [side * (x + reach), y - .6 * reach, z]];
    });
    const red = kit.paint(0x7b3024, .72, .17);
    plate(fins, red, fin);
    plate(fins, red, fin, true);
    for (let i = 1; i < fin.length; i++) rod(fins, red, fin[i - 1][1], fin[i][1], .053, 6);
  }
}

// A local frame at the hawse keeps the lip and flukes against the flared
// bow. Local X points out of the plating, Y up, and Z along its tangent.
function stockless(kit: ShipKit, side: number) {
  const base = kit.part(side < 0 ? 'port-anchor' : 'starboard-anchor', 'equipment',
    side < 0 ? '左舷无杆锚' : '右舷无杆锚',
    side < 0 ? 'Port stockless anchor' : 'Starboard stockless anchor', [side * 21, -1.5, -6]);
  const center = new THREE.Group();
  const z = -104, y = 6.3;
  const x = (dz = 0, dy = 0) => hullX('antonis', z + dz, y + dy);
  const normal = new THREE.Vector3(side, (x(0, -.1) - x(0, .1)) * 5, (x(-.1) - x(.1)) * 5).normalize();
  const along = new THREE.Vector3().crossVectors(normal, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(along, normal);
  center.position.set(side * x(), y, z);
  center.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(normal, up, along));
  base.add(center);
  const black = kit.paint(0x101a21, .69, .37), iron = kit.paint(0x35404a, .43, .66);
  const wear = kit.paint(0x736a5b, .55, .49);
  if (!kit.ride) {
    // The inboard end meets the chain stopper drawn on the forecastle.
    const turn: XYZ = [side * (x() - .58), y + .45, z];
    rod(base, iron, [side * (x() - .139), y, z], turn, .371, 12);
    rod(base, iron, turn, [side * (hullX('antonis', z) - 1), deckTop('antonis') - .062, z], .371, 12);
  }
  rod(center, black, [-.02, 0, 0], [.091, 0, 0], .689, 20);
  ring(center, iron, [.102, 0, 0], .694, .118, [0, Math.PI / 2, 0], 24);
  ring(center, wear, [.194, 0, 0], .485, .045, [0, Math.PI / 2, 0]);
  rod(center, iron, [.115, .08, 0], [.485, -2.45, 0], .164, 8, .264);
  rod(center, black, [.494, -2.401, -1.222], [.494, -2.401, 1.222], .269, 8);
  box(center, iron, [.511, -2.412, 0], [.645, .584, .764]);
  for (const hand of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(hand * .714, -2.554);
    shape.lineTo(hand * 1.331, -2.628);
    shape.lineTo(hand * 1.602, -2.203);
    shape.lineTo(hand * 1.231, -.761);
    shape.lineTo(hand * .691, -1.987);
    shape.closePath();
    const fluke = new THREE.ExtrudeGeometry(shape, {
      depth: .276, bevelEnabled: true, bevelThickness: .055, bevelSize: .05, bevelSegments: 1,
    });
    fluke.rotateY(Math.PI / 2).translate(.215, 0, 0);
    mesh(center, iron, fluke);
    rod(center, wear, [.501, -2.102, hand * 1.177], [.499, -1.107, hand * 1.222], .06, 6, .022);
  }
}

function strakes(kit: ShipKit, group: THREE.Group, side: number, lines: Section[]) {
  const rubber = kit.paint(0x19242c, .8, .04);
  const black = kit.paint(0x34434b, .39, .31);
  const blue = kit.lamp(0x62cfff, 1.47);
  const run = lines.filter(r => r[0] >= -15 && r[0] <= 24.071);
  for (const y of kit.detail ? [1.101, .55] : [1.101]) {
    const r = y > 1 ? .097 : .053;
    const rail = run.map(s => {
      const x = halfBeam('star', s, y);
      return [[-.034, -r], [.07, -r], [.126, -r * .43], [.126, r * .43], [.07, r], [-.034, r]]
        .map(([dx, dy]): XYZ => [side * (x + dx), y + dy, s[0]]);
    });
    plate(group, y > 1 ? rubber : black, rail, side < 0);
    if (!kit.detail || y > 1) continue;
    plate(group, blue, rail.map(row => row.slice(2, 4).map(([x, h, z]): XYZ =>
      [x + side * .005, h, z])), side < 0);
  }
  if (!kit.detail) return;
  for (let i = 0; i < 10; i++) {
    const z = 20.324 - i * 3.491;
    const x = hullX('star', z, .739);
    rod(group, black, [side * (x - .042), .739, z], [side * (x + .072), .739, z], .082);
    rod(group, blue, [side * (x + .071), .739, z], [side * (x + .09), .739, z], .054);
  }
}

export function finishSide(kit: ShipKit, group: THREE.Group, kind: HullKind, side: number, lines: Section[]) {
  if (kind === 'star') strakes(kit, group, side, lines);
  else antonisBowName(kit, group, side);
  if (!kit.detail) return;
  if (kind === 'antonis') stockless(kit, side);
  markings(kit, group, kind, side);
}
