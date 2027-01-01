import { LatheGeometry, Vector2 } from 'three';
import { planPoint, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { pujiangGarden } from './space-shanghai-banks31-shiliupu-pujiang-garden';
import { gardenPaths } from './space-shanghai-banks31-shiliupu-pujiang-paths';
import { foot, street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

// The six columns carry two offset lattices. The canopy remains open
// between the ribs, with a clear span from the steps to the garden.
function pavilion(k: Street, f: Face) {
  const { dark, pier, frame } = k;
  const ring = (r: number) => Array.from({ length: 32 }, (_, i) =>
    planPoint(f, r * Math.cos(i * Math.PI / 16), r * Math.sin(i * Math.PI / 16)));
  k.foundation(ring(4.133), .289, dark);
  k.foundation(ring(3.792), .427, k.roof);
  k.foundation(ring(3.46), .577, dark);
  k.foundation(ring(3.177), .709, pier);
  for (let i = 0; i < 6; i++) {
    const g = shift(f, 0, 0, i * Math.PI / 3);
    const at = (y: number) => g(2.668, y);
    pier.strut(at(.692), at(4.537), .374, 12);
    for (const [y, w, h] of [[.721, .627, .155], [.857, .487, .126], [4.273, .529, .152], [4.418, .713, .208]])
      pier.strut(at(y), at(y + h), w, 10);
  }
  const profile = [[2.427, 4.597], [2.427, 4.941], [2.971, 4.941],
    [3.064, 4.866], [3.064, 4.801], [2.948, 4.734], [2.939, 4.583], [2.427, 4.597]];
  k.g.add(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 32), pier.material, f(0, 0));
  const edge = (i: number, offset: number, y: number) => {
    const a = i * Math.PI / 6 + offset;
    const r = 2.817 * Math.cos((y - 4.937) * .766);
    return f(r * Math.cos(a), y, r * Math.sin(a));
  };
  for (let i = 0; i < 12; i++) {
    const h = [4.933, 5.328, 5.751, 6.097, 6.387, 6.617, 6.833];
    dark.chain(h.map(y => edge(i, 0, y)), .092);
    const lattice = [edge(i, 0, 5.038), edge(i, .268, 5.439), edge(i + 1, 0, 5.932),
      edge(i, .269, 6.272), edge(i, 0, 6.625)];
    frame.chain(lattice, .049);
    for (const y of [4.992, 5.961, 6.822]) dark.strut(edge(i, 0, y), edge(i + 1, 0, y), .091);
  }
  const hub = [[.004, 6.775], [.571, 6.775], [.571, 6.899], [.186, 6.984],
    [.214, 7.122], [.143, 7.287], [.007, 7.34]];
  k.g.add(new LatheGeometry(hub.map(([r, h]) => new Vector2(r, h)), 12), frame.material, f(0, 0));
  // Small fixtures flank the dark stone steps.
  for (const x of [-2.641, 2.641]) {
    k.pavingBlock(f, pier, x, 1.082, 2.957, .743, .796);
    box(f, k.roof, x, 1.131, 2.957, .914, .167, .924);
    box(f, k.hedge, x, 1.282, 2.957, .711, .24, .715);
  }
}

function gardenSteps(k: Street, f: Face) {
  const { dark, pier, frame } = k;
  for (let j = 0; j < 3; j++)
    k.pavingBlock(f, dark, 0, .653 - .158 * j, j * .611, 6.08, .626);
  for (const s of [-1, 1]) {
    const x = s * 3.043;
    k.pavingBlock(f, pier, x, 1.083, .452, .776, 2.42);
    box(f, k.roof, x, 1.106, .461, .889, .171, 2.55);
    const g = shift(f, x, .871);
    pier.strut(g(0, .934), g(0, 4.374), .688, 8);
    for (let j = 0; j < 3; j++) box(g, frame, 0, 1.672 + j * .797, .287, .186, .39, .167);
    const profile = [[.184, 4.282], [.527, 4.426], [.705, 4.544], [.703, 4.623], [.338, 4.555]];
    k.g.add(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 16), pier.material, g(0, 0));
  }
}

function inlay(k: Street, f: Face) {
  const rose = k.add(exteriorFinish(k.finish('Rose paving', 0x966e60, .038, .669, .073), 'terrace'));
  const walk = (x: number, d: number) => f(x, foot + .023, d);
  const radius = 3.626;
  const p = (a: number, r: number) => walk(Math.cos(a) * r, Math.sin(a) * r);
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24;
    rose.quad(p(a, radius), p(a, radius - .219), p(b, radius - .219), p(b, radius));
  }
  for (let i = 0; i < 8; i++) {
    const q = (j: number, side: number) => {
      const t = j / 15, a = (i + 1.268 * t) * Math.PI / 4;
      return p(a + side * .176 * Math.sin(.085 + t * 2.884), .231 + 3.172 * t);
    };
    for (let j = 0; j < 15; j++) rose.quad(q(j, -1), q(j, 1), q(j + 1, 1), q(j + 1, -1));
  }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
    if ((i + j) % 2) continue;
    const x = (4.176 + i * 1.013) * s, d = (j - 3) * 1.013;
    rose.quad(walk(x - .5, d + .5), walk(x + .5, d + .5), walk(x + .5, d - .5), walk(x - .5, d - .5));
  }
}

function paved(k: Street) {
  const { f } = k;
  k.island([[-46.694, -68.941], [61.081, -104.567], [64.397, -101.109],
    [111.446, -15.18], [107.193, -12.613], [-7.817, 24.749],
    [-11.496, 21.878], [-23.527, -4.47]]);
  const gate = shift(f, 64.872, -6.861, -.348);
  inlay(k, shift(gate, -.39, 3.632));
  inlay(k, shift(f, -13.76, -28.774, -.32));
  const centre = shift(f, 25.517, -28.44, -.331);
  pavilion(k, centre);
  k.pavingBlock(centre, k.dark, 0, .639, -3.163, 6.08, 2.178);
  gardenSteps(k, shift(centre, 0, -4.452, Math.PI));
  pujiangGarden(k);
  gardenPaths(k);
}

export const pujiangCourt = street('shiliupuPujiangNorth', 'shiliupuPujiangCourt',
  [447024810, 447024816, 447024806, 447024804], [-386.275, 3225.429], paved, [-420, 3254, 0]);
