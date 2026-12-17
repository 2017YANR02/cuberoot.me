import { Quaternion, ShapeUtils, Vector2, Vector3 } from 'three';
import type { SpeedPart } from '../speedAssembly';
import { boss, printDial, radial } from '../nxn/gan16';
import { GRAPHITE, Mold, STEEL, turn, Z } from '../nxn/speedMold';
import { crossRecess, resin } from '../speedTuning';
import type { FactoryHardware } from '../turnFeel';

const tau = Math.PI * 2;
type Insert = (m: Mold, name: string, channel?: 'travel' | 'tension', clear?: boolean) => void;

// Seen through the open hood, the GAN has a blue six-sided nut, a short
// slotted shaft and a separate clear compression ring with moulded catches.
function gan(add: Insert) {
  const seat = new Mold();
  turn(seat, Z, resin.transparent, [[-1.02, 3.5], [-1.02, 5.39], [-.74, 5.64],
    [-.14, 5.64], [.05, 5.36], [.05, 4.27], [-.15, 4.06], [-1.02, 3.5]], 12, undefined, .98);
  for (let k = 0; k < 6; k++) {
    const a = k * tau / 6;
    const tab = [[-.21, 4.58], [-.11, 5.38], [.11, 5.38], [.21, 4.58]];
    boss(seat, resin.transparent, tab.map(([d, r]) => radial(a + d, r)),
      [[-.15, 0, 0], [.38, 0, 0], [.48, -.071, 1.32]]);
  }
  add(seat, 'compression-ring', 'tension', true);
  const nut = new Mold();
  turn(nut, Z, resin.powderBlue, [[-1.12, 1.72], [-1.12, 3.42], [-.61, 3.63],
    [.16, 3.63], [.37, 3.42], [.37, 2.03], [.22, 1.86], [-1.12, 1.72]], 6, undefined, 1);
  turn(nut, Z, resin.blue, [[-.77, 1.74], [.11, 1.74], [.23, 1.6], [.23, 0]], 6);
  add(nut, 'travel-ring', 'travel');
  const post = new Mold();
  turn(post, Z, STEEL, [[.24, 1.18], [.35, 1.18], [.47, 1.06], [.47, 0]], 18, undefined, .92);
  const outline = [[-1.51, -.51], [-1.51, .51], [1.51, .51], [1.51, -.51]];
  boss(post, STEEL, outline.map(([x, y]) => new Vector3(x, y, 0).applyAxisAngle(Z, -.41)),
    [[.34, 0, 0], [.92, 0, 0], [1.02, -.085, 1.34]]);
  add(post, 'shaft-socket');
}

// Wingy V2, rear of the spindle cover in the number 3 position. The
// opposed round windows reveal the coloured disc below a white insert.
function windowedCap(m: Mold) {
  const circle = (r: number, y: number, n: number) =>
    Array.from({ length: n }, (_, i) => new Vector2(r * Math.sin(tau * i / n), y + r * Math.cos(tau * i / n)));
  const outer = circle(4.73, 0, 72);
  const holes = [circle(1.97, 0, 36), circle(.77, 3.62, 24), circle(.77, -3.62, 24)];
  const points = [outer, ...holes].flat();
  const vertices = points.map(v => m.vertex(new Vector3(v.x, v.y, .51), Z, resin.white, .99));
  for (const [i, j, k] of ShapeUtils.triangulateShape(outer, holes)) m.triangle(vertices[i], vertices[j], vertices[k]);
  for (const [i, outline] of [outer, ...holes].entries()) {
    const centerY = i === 2 ? 3.62 : i === 3 ? -3.62 : 0;
    const normals = outline.map(v => new Vector3(v.x, v.y - centerY, 0).setLength(i ? -1 : 1));
    const row = (z: number, t: number) => outline.map((v, k) =>
      m.vertex(new Vector3(v.x, v.y, z), normals[k].clone().lerp(Z, t).normalize(), resin.white, .82));
    m.link(row(.13, 0), row(.51, .54));
  }
}

function wingy(add: Insert) {
  const colors = [resin.powderBlue, resin.lime, resin.lemon, resin.amber, resin.rose];
  const rim = new Mold();
  turn(rim, Z, resin.ivory, [[-.97, 4.61], [-.97, 6.01], [-.73, 6.15],
    [-.14, 6.15], [0, 5.98], [0, 4.61], [-.97, 4.61]], 60, undefined, 1);
  const disc = new Mold();
  turn(disc, Z, resin.white, [[-.9, 1.75], [-.9, 4.68], [.06, 4.68], [.06, 1.75]], 48, undefined, .95);
  for (let k = 0; k < 10; k++) {
    const color = colors[k % 5], label = String(k % 5 + 1);
    const a = -k * tau / 10;
    const triangle = [radial(a, 5.99), radial(a + .219, 4.68), radial(a - .219, 4.68)];
    boss(rim, color, triangle, [[-.012, 0, 0], [.039, 0, 1.54]]);
    printDial(rim, GRAPHITE, label, a, 5.4, .063, .78);
    const b = k * tau / 10;
    turn(disc, Z, color, [[.055, .84], [.085, .84], [.085, 0]], 20, radial(b, 3.62), .97);
    printDial(disc, GRAPHITE, label, b, 3.62, .099, .94);
  }
  add(rim, 'travel-ring', 'travel');
  add(disc, 'compression-ring', 'tension');
  const cap = new Mold();
  windowedCap(cap);
  turn(cap, Z, GRAPHITE, [[-.75, 0], [-.75, 2.03], [.18, 2.03], [.28, 1.83], [.28, 0]], 32);
  add(cap, 'fixed-index');
}

export function skewbDial(hw: FactoryHardware, axis: Vector3): SpeedPart[] {
  const q = new Quaternion().setFromUnitVectors(Z, axis);
  const center = axis.clone().multiplyScalar(34.16), parts: SpeedPart[] = [];
  const isGan = hw.id === 'skewb-gan', isWingy = hw.id === 'skewb-wingy-v2';
  // Match the adjuster's diameter to the three socket centres in the
  // open-hood photographs, keeping the axial travel of each ring intact.
  const scale = isGan ? 1.21 : isWingy ? 1.17 : 1.11;
  const mount = (g: SpeedPart['geometry']) => g.scale(scale, scale, 1)
    .applyQuaternion(q).translate(center.x, center.y, center.z);
  const add: Insert = (m, name, channel, clear) => {
    parts.push({ name, clear, geometry: mount(m.build()),
      adjust: channel ? { channel, axis, center, lift: channel === 'travel' ? .012 : -.012 } : undefined });
  };
  if (isGan) gan(add);
  if (isWingy) wingy(add);
  if (isGan) return parts;
  if (!isWingy) {
    const ring = new Mold(), rs = hw.id === 'skewb-rs';
    const color = rs ? resin.sapphire : resin.indigo;
    turn(ring, Z, color, [[-1.21, 3.86], [-1.21, 5.41], [-.91, 5.62],
      [.02, 5.62], [.19, 5.41], [.19, 4.06], [.04, 3.86], [-1.21, 3.86]], 48, undefined, .95);
    for (let k = 0; k < 3; k++) {
      const a = k * tau / 3;
      const rim = [[-.22, 4.88], [-.17, 5.74], [.17, 5.74], [.22, 4.88]];
      boss(ring, rs ? resin.sapphire : resin.purple, rim.map(([d, r]) => radial(a + d, r)),
        [[-.54, 0, 0], [.31, 0, 0], [.41, -.071, 1.42]]);
    }
    add(ring, 'compression-ring', 'tension', rs);
  }
  const geometry = mount(crossRecess(isWingy ? 1.17 : 3.77).translate(0, 0, isWingy ? .42 : .27));
  parts.push({ name: 'screw', geometry, adjust: hw.controls.screw ? { channel: 'screw', axis, center, lift: -.16 } : undefined });
  return parts;
}
