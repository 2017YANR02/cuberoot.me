import type { Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Local metres above the Houtan block datum. The host owns both batches
// and binds the shared branch texture. Only the lane trees need pruning.
export function houtanCrown(bark: Members, leaves: Members, face: Face,
  [u, base, v]: Vec3, h: number, r: number, i: number, verge?: (u: number) => number) {
  const root = face(u, base, v), fork = face(u + .17 * Math.cos(i), 2.731, v + .13 * Math.sin(i));
  bark.strut(root, fork, .171, 5);
  for (let j = 0; j < 5; j++) {
    const angle = i * 2.31 + j * 2.399, spread = r * (.46 - j * .065);
    const x = u + Math.cos(angle) * spread, reach = v + Math.sin(angle) * spread;
    const z = verge ? Math.min(verge(x) - .62, reach) : reach;
    const y = 3.26 + (h - 3.26) * (.32 + j * .112);
    bark.strut(fork, face(x, y, z), .079, 3);
    // Vary the roll as well as the azimuth. This shows individual
    // leaf tips at eye height instead of the edges of flat fans.
    for (let k = 0; k < 8; k++) {
      const t = angle + k * 2.4, cs = Math.cos(t), sn = Math.sin(t);
      const vertical = -.698 + .226 * k + .046 * Math.sin(i + t);
      const radial = Math.sqrt(1 - vertical * vertical), roll = angle * 1.72 + k * 1.214;
      const across = Math.cos(roll), tilt = Math.sin(roll);
      const radius = r * (.585 + .08 * Math.cos(k + i));
      const shoot = (w: number, a: number) => {
        const width = w * radius * .461;
        const run = a * radius * radial - width * tilt * vertical;
        const at = x + cs * run - sn * width * across;
        const depth = z + sn * run + cs * width * across;
        // Raise the low outer branches before they reach the road.
        const line = y + a * radius * vertical + width * tilt * radial;
        const height = verge ? Math.max(line, 4.604 + .872 * (depth - verge(at)) + .078 * Math.cos(t * 2.37)) : line;
        return face(at, height, depth);
      };
      leaves.quad(shoot(-1, -.114), shoot(-1, 1), shoot(1, 1), shoot(1, -.114), .002, .995, .445, .005);
    }
  }
}
