import type { Face } from './space-shanghai-block';
import { leaf, type Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

// The two young trees facing the lane have exposed forks. The street
// photograph also shows a wrapping below the fork and four timber props.
export function forecourtTree(plot: Plot, plants: Plants, f: Face, x: number, z: number) {
  const turn = x > 0 ? .93 : -.42;
  const at = (r: number, y: number, a: number) => f(x + r * Math.cos(a), y, z + r * Math.sin(a));
  const stem = (y: number) => at((y - .58) * .036, y, turn);
  const fork = x > 0 ? 2.29 : 2.12;
  const bark = 'bark-ridge';
  plot.taper(bark, stem(.525), stem(fork), .209, .143, 9);
  for (let i = 0; i < 26; i++) {
    const y = .636 + i * .044, diameter = .225 - .00184 * i;
    plot.taper('binding', stem(y), stem(y + .033), diameter, diameter - .011, 9);
  }
  const [u, y, v] = stem(1.82);
  for (let i = 0; i < 4; i++) {
    const a = (i + .5) * Math.PI / 2;
    plot.taper(bark, at(.659, .539, a), [u + .072 * Math.cos(a), y, v + .072 * Math.sin(a)], .063, .049, 5);
  }
  plot.taper('binding', stem(1.776), stem(1.841), .221, .228, 9);

  const height = x > 0 ? 5.36 : 4.98;
  const crown = at(.176, height - .282, turn);
  plot.taper(bark, stem(fork), crown, .148, .022, 7);
  for (let i = 0; i < 9; i++) {
    const a = turn + 2.4 * i, t = i / 9;
    const reach = (1.23 - .53 * t) * (.84 + .28 * plot.random());
    const h = height - 1.557 + 1.424 * t + .486 * plot.random();
    const root = stem(fork + t * 1.514);
    const elbow = at(reach * .617, h - .762, a);
    plot.taper(bark, root, elbow, .079 - .031 * t, .044, 6);
    for (const side of [-1, 1]) {
      const theta = a + side * .293;
      const tip = at(reach, h + side * .149, theta);
      plot.taper(bark, elbow, tip, .043, .014, 5);
      for (let k = 0; k < 3; k++) {
        const yaw = a + k * 2.1;
        plants.spray(leaf.plane, 'tree', tip[0], tip[1] - .497, tip[2],
          .879 + plot.random() * .374, .819 + plot.random() * .416, yaw, .231, .242 * side);
      }
    }
  }
  for (let n = 0; n < 10; n++) {
    const a = n * Math.PI / 5;
    plants.tuft(leaf.blade, ...at(.407, .55, a), .386, .265, 3, .168);
  }
}
