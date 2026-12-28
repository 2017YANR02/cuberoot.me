import * as THREE from 'three';
import { ribbon, type Face, type Point } from './space-shanghai-block';
import names from './space-shanghai-inscriptions.json';
import { bay, pair, seq, wings, type Kit } from './space-bund-hami-kit';

// South and north respectively. The later shop signs supersede both the
// earlier cafe seating and the interim ROCKBUND window covers.
// https://finance.ifeng.com/c/8cqllep2iGe
// https://sghexport.shobserver.com/html/baijiahao/2024/05/03/1313031.html
// https://spur.hpplus.jp/culture/topics/2024-07-01-l2P7JA/
// https://www.trip.com/moments/detail/shanghai-2-134480530/
export function shopfronts(k: Kit, display: number, door: number, sill: number) {
  const { street: f, g, m, box, pane, solid, frame, label, reveal } = k;
  for (const s of pair) {
    const south = s < 0, brand = south ? 'Songmont' : 'to summer';
    const name = south ? names.bundSongmont : names.bundToSummer;
    const cloth = south ? m.green : m.plum;
    const x = s * wings, u = s * bay;
    const edge = (a: number, b: number, d = 0) => f(x + d, b, -a);
    const z = -.287, threshold = .548;
    // Sink the linings into the stone by 12 mm so their exposed faces
    // begin behind the front jambs, including from oblique street views.
    const lining = .024;
    reveal(f, x, threshold, 4.051, door + lining, -.015, 1.746, m.shade);
    box(f, x, threshold - .099, -.78, door, .212, 1.922, m.granite);
    // Four recessed treads widen gradually towards the pavement.
    for (const i of seq(4)) {
      const level = (i + 1) * threshold / 4, w = 3.945 - .49 * i;
      const nose = .879 - .189 * i, depth = i === 3 ? .389 : .208;
      const base = -.195 + i * .023;
      box(f, x, (level + base) / 2, nose - depth / 2, w, level - base, depth, m.granite);
      box(f, x, level - .034, nose, w - .021, .06, .032, m.shade);
      for (const s of pair) box(f, x + s * w / 6, level - .059, nose + .004, .006, .121, .03, m.joint);
    }
    box(f, x, .231, .037, 2.484, .631, .13, m.granite);
    // The two vestibules now lead into the fitted rooms at 149 Yuanmingyuan Road.
    box(f, x, 3.886, -1.035, door, .061, .707, m.oak);
    for (const dx of [-.407,.407]) {
      g.add(new THREE.CylinderGeometry(.065, .062, .042, 8), m.lamp, f(x + dx, 3.843, -1.127));
    }
    frame(f, x, 2.294, z, door, 3.501, .052, .117, m.iron);
    box(f, x, 3.328, z, door, .081, .107, m.iron);
    pane(f, x, 3.687, z - .032, door - .069, .632, m.glass[1]);
    for (const side of pair) {
      // The open glazed leaves sit across the uppermost tread. Their
      // slender pull bars are visible from the centre doorway as well.
      const leaf: Face = (a, y, d = 0) => f(x + side * .773 + .137 * a + side * .99057 * d,
        y, -.016 - side * .99057 * a + .137 * d);
      frame(leaf, 0, 1.934, 0, .822, 2.751, .042, .056, m.iron);
      pane(leaf, 0, 1.934, 0, .781, 2.694, m.clear);
      for (const dir of pair) {
        const handle = -side * .359;
        for (const y of [1.354, 2.383]) box(leaf, handle, y, .061 * dir, .039, .037, .099, m.iron);
        box(leaf, handle, 1.87, .114 * dir, .038, 1.064, .041, m.iron);
      }
      box(f, x + side * .822, 1.927, -1.284, .142, 2.765, .891, south ? m.lobby : m.oak);
    }
    if (south) {
      box(f, x - .498, .843, -1.232, .371, .573, .371, m.trim);
      box(f, x - .498, 1.151, -1.232, .403, .051, .403, m.ivory);
      box(f, x, .606, -1.531, door, .092, .411, m.oak);
      box(f, x, 3.124, -1.577, door, .213, .377, m.oak);
      box(f, x, 3.012, -1.557, door - .178, .014, .185, m.lamp);
    } else {
      // Keep the little illuminated display just left of the entrance,
      // beyond the return of the stone door lining. Leave the aisle open.
      const inset: Face = (u, y, out = 0) => f(u - 1.04, y, out - 1.764);
      fragranceCabinet({ ...k, street: inset }, x);
    }
    const plaque = s * 10.853;
    box(f, plaque, 2.804, .075, .449, .704, .081, m.bronze);
    frame(f, plaque, 2.804, .109, .442, .693, .019, .029, m.brass);
    label(f, brand, [plaque, south ? 2.836 : 2.742, .116], .343, .053, m.ivory, .039, .006);
    label(f, name, [plaque, south ? 2.738 : 2.852, .116], south ? .258 : .284, south ? .059 : .112, m.ivory, .089, .006);
    reveal(f, u, sill + .038, 4.048, display + lining, -.015, 1.231, m.shade);
    frame(f, u, 2.679, -.132, display, 2.703, .064, .093, m.iron);
    pane(f, u, 2.679, -.137, display - .102, 2.601, m.clear);
    pane(f, u, 2.692, -1.236, display + lining, 2.748, south ? m.lobby : m.shop);
    box(f, u, 3.979, -.666, display - .125, .047, 1.011, m.oak);
    for (const dx of [-.958,0,.958]) {
      box(f, u + dx, 3.946, -.806, .746, .024, .077, m.lamp);
    }
    box(f, u, sill + .071, -.773, display - .032, .084, .946, m.shade);

    for (const [centre, w] of [[x, door + .354], [u, display + .309]]) {
      // Black metal awning, shallow sloping cloth and a sewn valance.
      const profile: Point[] = [[-.037,4.091],[-.877,3.761],[-.877,3.541],[-.843,3.541],[-.836,3.727],[-.037,4.047]];
      const section: Face = (a, y, d = 0) => edge(a, y, d + centre - x);
      solid(section, profile, -w / 2, w, m.canvas);
      box(f, centre, 4.046, .034, w + .049, .117, .151, m.iron);
      for (const t of pair) {
        const dx = t * (w / 2 - .037);
        g.beam(f(centre + dx, 3.24, .013), f(centre + dx, 3.617, .843), .026, m.iron, .026, true);
        g.beam(f(centre + dx, 3.965, .039), f(centre + dx, 3.671, .835), .018, m.iron);
      }
      if (south) {
        label(f, brand, [centre - .288, 3.645, .878], .671, .119, m.ivory);
        label(f, name, [centre + .379, 3.646, .878], .514, .106, m.ivory, .158);
      } else {
        label(f, brand, [centre, 3.644, .878], .817, .116, m.ivory, .026);
      }
    }
    // The double-sided blade hangs from a diagonal pole, turned only
    // slightly into the street. Opposite faces have independent type.
    const blade: Face = (a, y, out = 0) => f(x + .206 * a - s * .97855 * out, y, 1.096 + s * .97855 * a + .206 * out);
    const socket = x - s * .217;
    box(f, socket, 4.532, .089, .216, .312, .145, m.joint);
    for (const dx of pair) for (const dy of pair) {
      k.disc(f, socket + dx * .073, 4.532 + dy * .119, .165, .014, .014, .022, m.iron, 6);
    }
    g.beam(f(socket, 4.529, .137), blade(.662 * s, 6.105), .038, m.iron, .038, true);
    g.beam(blade(-.714 * s, 4.769), blade(-.591 * s, 4.891), .049, m.joint, .049, true);
    const corners: Point[] = [[-.598*s,4.114],[.598*s,4.506],[.598*s,6.036],[-.598*s,4.891]];
    solid(blade, corners, -.011, .022, cloth);
    for (const [j, p] of corners.entries()) k.bar(blade, p, corners[(j+1)%4], 0, .021, .032, cloth);
    for (const t of pair) {
      const face: Face = (a, y, out = 0) => blade(a * t, y + .474 * a * s * t, out * t);
      label(face, south ? brand : name, [0, 4.913, .011], south ? .878 : .52, south ? .148 : .218, m.ivory, .06);
      label(face, south ? name : brand, [0, 4.673, .011], south ? .668 : .657, south ? .141 : .091, m.ivory, .129);
    }
  }
  vitrines(k);
}

// Cabinet seen through the open north door. Its paired shelves carry
// small opal-topped bottles against a lit back, beside the vertical sign.
function fragranceCabinet(k: Kit, x: number) {
  const { street: f, m, g, box, pane, frame, label } = k;
  const u = x - .334;
  for (const s of pair) box(f, x + .577 * s, .721, -1.496, .046, .362, .049, m.iron);
  box(f, x, 1.677, -1.495, 1.446, 1.853, .287, m.plaster);
  box(f, x + .051, 1.693, -1.354, .038, 1.868, .119, m.trim);
  label(f, names.bundToSummer, [x + .382, 1.776, -1.348], .218, .094, m.iron);
  label(f, 'to summer', [x + .382, 1.689, -1.348], .227, .034, m.iron);
  box(f, u, 1.073, -1.242, .756, .629, .317, m.iron);
  box(f, u, 1.834, -1.334, .769, 1.181, .062, m.lobby);
  frame(f, u, 1.865, -1.226, .775, 1.162, .038, .29, m.iron);
  pane(f, u, 1.857, -1.098, .721, 1.099, m.clear);
  for (const y of [1.384, 1.897]) {
    box(f, u, y, -1.202, .733, .024, .259, m.iron);
    box(f, u, y + .465, -1.241, .691, .011, .07, m.lamp);
    for (const j of seq(7)) {
      const pos = u + (j - 3) * .096, h = j === 3 ? .172 : .144;
      g.add(new THREE.CylinderGeometry(.034, .038, h, 7), m.plaster, f(pos, y + .012 + h / 2, -1.214));
      g.add(new THREE.SphereGeometry(.043, 7, 5), m.ivory, f(pos, y + .044 + h, -1.214));
      box(f, pos, y + h * .5, -1.177, .027, .037, .004, m.brass);
    }
  }
}

function vitrines(k: Kit) {
  const { street: f, m, g, box, solid, bar, label } = k;
  // The south display has a suspended, folded curtain of gold strands
  // behind two small forms. Keep it shallow and visible through real glass.
  const turn = new THREE.CatmullRomCurve3([
    [0, 3.946, -.924], [.087, 3.217, -.996], [.004, 2.516, -.814],
    [-.086, 2.212, -.762], [-.254, 2.147, -.707], [-.641, 2.152, -.671],
  ].map(v => new THREE.Vector3(...v))).getPoints(15);
  for (const i of seq(51)) {
    const x = -bay + (i - 16) * .044;
    const rise = .596 * THREE.MathUtils.smoothstep(i, 30, 48);
    const path = (d: number) => turn.map((p, j) => {
      const t = j / (turn.length - 1);
      return f(x + p.x + d, p.y + rise * Math.sin(t * Math.PI / 2), p.z + .076 * Math.sin(i * .068 - t * 1.37));
    });
    ribbon(g, path(.005), path(-.005), i % 3 ? m.brass : m.ivory);
  }
  for (const s of pair) {
    const left = s < 0, x = -bay + s * .534, base = left ? 2.382 : 1.821;
    if (left) {
      box(f, x - .229, base - .047, -.501, 1.462, .09, .458, m.ivory);
      for (const t of pair) box(f, x - .229 + t * .713, base + .77, -.531, .009, 1.596, .011, m.brass);
      solid(f, [[x-.154,base+.224],[x,base+.132],[x+.154,base+.224],[x+.128,base+.042],
        [x+.078,base],[x-.078,base],[x-.133,base+.042]], -.566, .161, m.iron);
      for (const i of seq(12)) {
        const at = (j: number): Point => [x + .123 * Math.cos(j * Math.PI / 12), base + .192 + .221 * Math.sin(j * Math.PI / 12)];
        bar(f, at(i), at(i + 1), -.461 + .002 * (i % 2), .012, .017, m.iron);
      }
    } else {
      box(f, x, 1.607, -.529, .587, .426, .498, m.ivory);
      solid(f, [[x-.204,base],[x+.204,base],[x+.181,base+.221],[x+.123,base+.238],
        [x-.136,base+.231],[x-.168,base+.206]], -.614, .21, m.oak);
      solid(f, [[x-.182,base+.199],[x+.173,base+.213],[x+.159,base+.109],
        [x-.137,base+.105]], -.423, .042, m.iron);
      box(f, x, base + .126, -.381, .052, .031, .011, m.brass);
    }
  }
  box(f, bay, 2.639, -.691, 2.847, 2.411, .211, m.plaster);
  label(f, names.bundToSummer, [bay, 2.788, -.583], .476, .199, m.bronze, .07);
  label(f, 'to summer', [bay, 2.603, -.584], .479, .062, m.bronze);
}
