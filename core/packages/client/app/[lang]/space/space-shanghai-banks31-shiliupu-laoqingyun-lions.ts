import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';

type Ring = [height: number, width: number, depth: number, forward: number];

// Horizontal stone courses from the haunches through the chest.
// Shifting each course forward gives the seated lion its curved back.
function carved(m: Members, f: Face, x: number, rows: Ring[], sides: number) {
  const p = (i: number, j: number) => {
    const [h, w, d, z] = rows[j];
    const angle = i * 2 * Math.PI / sides;
    return f(x + w * Math.cos(angle), h, z + d * Math.sin(angle));
  };
  for (let i = 0; i < sides; i++) {
    m.triangle(p(0, 0), p(i, 1), p(i + 1, 1));
    const top = rows.length - 1;
    for (let j = 1; j < top - 1; j++) m.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j));
    m.triangle(p(i, top - 1), p(0, top), p(i + 1, top - 1));
  }
}

function chip(m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number,
  sides = 6) {
  carved(m, f, x, [[y - h, 0, 0, z], [y - h * .369, w * .917, d, z],
    [y + h * .371, w, d * .913, z], [y + h, 0, 0, z]], sides);
}

function lion(k: Street, granite: Members, shadow: Members, f: Face, paw: number) {
  k.pavingBlock(f, k.roof, 0, .246, -.021, .553, .716);
  box(f, granite, 0, .297, 0, .622, .129, .776);
  box(f, shadow, 0, .366, 0, .589, .042, .747);
  carved(granite, f, 0, [
    [.362, 0, 0, -.097], [.421, .183, .179, -.096], [.522, .201, .217, -.091],
    [.631, .184, .23, -.028], [.734, .22, .216, .045], [.821, .198, .178, .073],
    [.909, .135, .136, .072], [.97, 0, 0, .094],
  ], 10);
  chip(granite, f, 0, 1.049, .074, .214, .227, .211, 10);
  chip(shadow, f, 0, .971, .271, .103, .051, .035);
  chip(granite, f, 0, .944, .282, .092, .039, .058);
  chip(granite, f, 0, 1.052, .3, .073, .053, .046);
  chip(shadow, f, 0, .67, .241, .05, .066, .044);
  chip(granite, f, 0, .671, .273, .042, .053, .024);
  for (const s of [-1, 1]) {
    const x = s * .148, lift = s === paw ? .06 : 0;
    chip(granite, f, x, .49, -.11, .108, .152, .176);
    chip(granite, f, x, .513 + lift, .147, .064, .16, .071);
    chip(granite, f, x, .43 + lift, .199, .084, .069, .125);
    for (let j = -1; j <= 1; j++) chip(granite, f, x + j * .048, .409 + lift, .309, .028, .033, .039, 5);
    chip(granite, f, x, .412, -.223, .108, .057, .113);
    chip(granite, f, .202 * s, 1.157, .046, .072, .075, .073);
    chip(shadow, f, .202 * s, 1.162, .106, .042, .041, .035, 5);
    for (let j = 0; j < 5; j++) chip(granite, f, s * (.197 - .014 * j),
      .791 + .107 * j, .044 - j * .023, .072, .083, .092);
    chip(granite, f, .082 * s, 1.084, .231, .079, .068, .054);
    chip(shadow, f, .078 * s, 1.077, .274, .042, .03, .031);
    chip(granite, f, .053 * s, 1.003, .269, .076, .043, .054);
    granite.chain([f(.014 * s, 1.134, .282), f(.069 * s, 1.171, .237),
      f(.159 * s, 1.119, .205)], .049, 5);
    granite.chain([f(.212 * s, .841, .154), f(.114 * s, .749, .226),
      f(0, .773, .264)], .047, 5);
    granite.strut(f(.044 * s, 1.118, .268), f(.106 * s, 1.227, .158), .037);
  }
  chip(granite, f, paw * .148, .436, .198, .091, .088, .092, 8);
  chip(granite, f, 0, 1.243, .028, .096, .071, .104, 7);
}

export function stoneLions(k: Street, f: Face) {
  const granite = k.add(k.finish('Old carved granite', 0x756f67, .037, .836, .108));
  const shadow = k.add(k.finish('Cut granite', 0x504b46, .021, .882, .061));
  for (const s of [-1, 1]) lion(k, granite, shadow, shift(f, s * 1.177, 1.198, -.097 * s), -s);
}
