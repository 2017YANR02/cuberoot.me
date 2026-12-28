import type { Vec3 } from './space-state';
import { localFace } from './space-shanghai-block';
import { upper as y, climb, absolutePlan, lift, mid, type SkyKit } from './space-shanghai-sh-tower-skybox-kit';
import { spectrum, crest, frameAt } from './space-shanghai-sh-tower-skybox-film';

export const landing = [
  [7.395, y, -1.467], [9.603, y, -1.467], [9.603, y, .656],
  climb(.901, y, 0), climb(-.901, y, 0), [7.395, y, 1.467],
] as Vec3[];

// Steel transfer beneath the elevated rear lobby. Bearing legs stop at the
// existing 121F slab. The dining room rests on the two old crown chords.
function structure(k: SkyKit) {
  const {box, pen, m} = k;
  for (const z of [-1.147, 1.147]) {
    const foot: Vec3 = [7.648, .012, z], head = lift(foot, y - .425);
    const post = pen(m.iron);
    post.strut(foot, head, .31, 12);
    for (const dx of [-1.673, 1.14])
      post.strut(lift(head, -1.61), [foot[0] + dx, y - .401, z], .178, 8);
    box([.554, .084, .524], lift(foot, .031), m.iron);
    box([.431, .081, .414], lift(head, -.001), m.iron);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a: Vec3 = [foot[0] + sx * .211, .082, z + sz * .19];
      pen(m.frame).strut(a, lift(a, .046), .051, 6);
    }
    for (const h of [.139, .253, 2.401, 2.53, 3.781]) {
      const c: Vec3 = [foot[0], h, z];
      pen(m.soot).strut(c, lift(c, .042), .337, 12);
    }
    box([5.129, .332, .054], [6.893, y - .236, z], m.iron);
    for (const h of [.091, .413]) box([5.109, .044, .194], [6.895, y - h, z], m.iron);
  }
  for (let i = 0; i < 48; i++) {
    const x = 4.063 + .109 * i;
    box([.049, .084, 2.659], [x, y - .457, 0], m.iron);
  }
  box([3.441, .176, 2.917], [5.726, y - .103, 0], m.iron);
  box([3.447, .02, 2.84], [5.72, y - .01, 0], m.stone);
  for (const x of [4.723, 5.405, 6.087, 6.769])
    box([.005, .0012, 2.752], [x, y + .0002, 0], m.taupe);
  for (const s of [-1, 1]) box([3.16, .0013, .004], [5.729, y + .00035, .452*s], m.taupe);
  const plan = landing.map(absolutePlan);
  k.g.extrude({ points: plan }, y - .164, .164, m.stone);
  k.g.extrude({ points: plan }, y + 2.427, .125, m.frame);
}

// Blue-to-vermillion fascia and the two rows of louvred return panels as
// seen from the service walk beneath the bridge.
function sides(k: SkyKit) {
  const { m, box, pen, text } = k;
  box([3.331, .128, 2.941], [5.761, y + 2.493, 0], m.stone);
  for (const s of [-1, 1]) {
    const f = localFace(5.746, s * 1.453, s === 1 ? 0 : Math.PI);
    for (let j = 0; j < 3; j++) {
      const x = 4.081 + 1.1 * j;
      const wall = localFace(x + .55, s * 1.453, s === 1 ? 0 : Math.PI);
      spectrum(k, wall, 1.099, y - .543, y - .543, .618, j % 2 === 0 ? 6 : 4, .024);
      box([1.104, .62, .046], [0, y - .234, 0], m.iron, wall);
      pen(m.glass).quad(wall(-.55, y + .071), wall(.55, y + .071), wall(.55, y + 1.241), wall(-.55, y + 1.241));
      for (const b of [0, 1]) pen(m.frame).strut(wall(.544 * (b * 2 - 1), y + .067),
        wall(.544 * (b * 2 - 1), y + 1.236), .017, 4, .065);
    }
    text(f, 'SHANGHAI TOWER', [0, y - .233, .03], 2.362, .157, m.linen);
    box([3.296, 1.293, .094], [0, y + 1.848, -.028], m.stone, f);
    for (let i = 0; i < 17; i++) box([3.208, .055, .036], [0, y + 1.271 + i * .069, .038], m.frame, f);
    for (const h of [.074, 1.212, 2.453]) box([3.304, .069, .126], [0, y + h, -.014], m.frame, f);
    for (const u of [-1.618, 1.618]) box([.084, 2.516, .147], [u, y + 1.207, -.018], m.frame, f);
    for (let i = 0; i < 5; i++) {
      const x = 5.486 + i * .206;
      pen(m.fascia[(i * 3 + 1) % 8]).strut([x, y + .111, s * 1.431], [x, y + 1.176, s * 1.431], .018);
    }
    box([2.916, .028, .033], [5.711, y + 2.428, s * 1.361], m.spot);
  }
  for (const x of [4.626, 5.737, 6.856]) k.light([x, y + 2.43, 0]);
  // The rear service counter is visible through the open threshold in
  // the press photograph. Preserve the uninterrupted central lane.
  for (const s of [-1, 1]) {
    const z = 1.153 * s;
    box([1.201, .813, .432], [4.816, y + .431, z], m.taupe);
    box([1.242, .064, .486], [4.814, y + .854, z], m.linen);
    box([1.158, .03, .371], [4.813, y + .014, z], m.soot);
    for (const x of [4.525, 5.111]) {
      box([.572, .748, .023], [x, y + .423, s * .927], m.stone);
      box([.183, .016, .029], [x, y + .728, s * .904], m.silver);
    }
    box([.286, .151, .211], [4.461, y + .96, 1.226*s], m.taupe);
    box([.202, .009, .043], [4.461, y + 1.037, 1.226*s], m.soot);
  }
}

function lookout(k: SkyKit) {
  const { m, box, pen } = k;
  for (let i = 0; i < 5; i++) {
    if (i === 3) continue;
    const a = landing[i], b = landing[i+1], width = Math.hypot(a[0] - b[0], a[2] - b[2]);
    const f = frameAt(a, b);
    pen(m.glass).quad(a, b, lift(b, 2.448), lift(a, 2.448));
    pen(m.frame).strut(a, lift(a, 2.45), .078);
    pen(m.frame).strut(lift(a, 1.032), lift(b, 1.032), .059, 8);
    box([width + .016, .22, .096], [0, y - .068, 0], m.frame, f);
    box([width + .021, .145, .094], [0, y + 2.382, 0], m.frame, f);
    if (i === 0 || i === 1) {
      spectrum(k, f, width - .023, y + .049, y + .049, .852, 2 * i + 4, -.009);
      for (let j = 0; j < 7; j++) {
        const x = (-.436 + .142*j) * width;
        pen(m.fascia[(3 * j + 2) % 8]).strut(f(x, y + 1.069), f(x, y + 2.298), .016);
      }
    }
  }
  const f = frameAt(landing[0], landing[1]);
  crest(k, f, y + 1.707, .018, .453);
  pen(m.frame).strut(landing[5], lift(landing[5], 2.442), .08);
  k.light([8.548, y + 2.429, -.363]);
  k.light(mid(lift(landing[4], 2.425), lift(landing[2], 2.425), .52), .052);
}

export function bridge(k: SkyKit) {
  structure(k);
  sides(k);
  lookout(k);
}
