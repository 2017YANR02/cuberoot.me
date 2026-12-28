import * as THREE from 'three';
import { both, each, relocate, type Mat, type Workshop } from './space-bund-consulate-craft';
import { onFace, type Face, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

// All profiles start in the original Huangpu Road frame. The workshop bakes
// its bearing once after the masonry, timber and copper have been batched.
export function carving(shop: Workshop) {
  const { g, m, box, slab } = shop;
  const oak = shop.paint('oak', 'sash beads', 0x905942, .117, .54, .051);
  const fired = shop.paint('cupola', 'dormer nosings', 0xac5441, .137, .523, .059);

  // A round moulding with a free path. Its two ends enter the backing stone
  // or another moulding. The bends are sampled more finely than the section.
  function roll(f: Face, points: Vec3[], radius: number, mat: Mat, spans = 2 * points.length) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...f(...p))));
    g.add(new THREE.TubeGeometry(path, spans, radius, 5), mat);
  }

  function oval(f: Face, x: number, h: number, d: number, w: number, r: number, t: number, mat: Mat) {
    const ring = new THREE.TorusGeometry(w, t, 5, 12).scale(1, r / w, 1);
    onFace(g, f, ring.translate(x, h, d), mat);
  }

  // A folded leaf. A central arris catches the light even when the relief
  // is very shallow. The tips and root turn back into the adjoining stone.
  function leaf(f: Face, x: number, h: number, d: number, angle: number,
    half: number, reach: number, rise: number, mat: Mat) {
    const geo = new THREE.OctahedronGeometry(1);
    const p = geo.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const a = p.getY(i);
      p.setXYZ(i, p.getX(i) * half, (a + 1) * reach / 2, p.getZ(i) * rise - a * a * rise * .31);
    }
    onFace(g, f, geo.rotateZ(angle).translate(x, h, d), mat);
  }

  // The blank escutcheons sit in the existing rectangular spandrel fields.
  // The stepped lower point, volutes and bead drops stand out at an oblique
  // angle in the district's photograph of the south bow windows.
  function escutcheon(f: Face, x: number, y: number, z: number, scale = 1) {
    const at: Face = (u, h, d = 0) => f(x + u * scale, y + h * scale, z + d * scale);
    const shield: Point[] = [[-.132, .146], [-.083, .168], [0, .146], [.083, .168], [.132, .146],
      [.121, -.073], [.098, -.127], [.042, -.162], [0, -.197], [-.042, -.162], [-.098, -.127], [-.121, -.073]];
    slab(at, shield, .035, .095, m.stone);
    slab(at, shield.map(([a, b]) => [a * .891, b * .886]), .123, .027, m.light);
    for (const s of both) {
      const flank: Point[] = [[.068, .186], [.129, .262], [.203, .278], [.258, .216], [.249, .138],
        [.211, .088], [.215, -.091], [.244, -.154], [.213, -.228], [.167, -.261], [.121, -.19],
        [.091, -.182], [.136, -.105], [.152, .079]];
      slab(at, flank.map(([a, b]) => [s * a, b]), .024, .087, m.stone);
      const curl: Vec3[] = [[.183, .191, .092], [.199, .212, .124], [.185, .237, .136],
        [.15, .249, .14], [.119, .212, .146], [.142, .164, .144], [.192, .123, .136],
        [.194, .009, .121], [.182, -.086, .127], [.15, -.158, .136], [.166, -.199, .124],
        [.201, -.187, .125], [.197, -.159, .094]];
      roll(at, curl.map(([a, b, c]) => [s * a, b, c]), .023 * scale, m.light);
      leaf(at, .14 * s, .148, .121, .79 * s, .038, .155, .036, m.light);
      leaf(at, .154 * s, -.132, .109, (Math.PI - .634) * s, .029, .133, .034, m.light);
      oval(at, .184 * s, -.242, .111, .033, .041, .012, m.light);
    }
    box(at, 0, .167, .085, .184, .093, .097, m.stone);
    for (const i of [-1, 0, 1]) leaf(at, 0, .156, .131, i * .626, .027, .103, .032, m.light);
    leaf(at, 0, -.151, .114, Math.PI, .043, .106, .044, m.stone);
  }

  // Existing arches have a narrow key and two continuous rings. Extend the
  // key to the underside of the string course and articulate the radial cuts
  // across the rings. The arched opening itself remains unchanged.
  function arch(f: Face, x: number, radius: number, top: number, rise: number, tongue: number) {
    const head = relocate(f, x, -.004);
    const foot = .097 + .039 * radius, width = foot + .058;
    const outline: Point[] = [[-width, tongue], [width, tongue], [foot, top - .043], [-foot, top - .043]];
    slab(head, outline, .106, .105, m.stone);
    slab(head, [[-width + .015, tongue - .025], [width - .015, tongue - .025],
      [foot - .012, top - .023], [-foot + .012, top - .023]], .203, .021, m.light);
    box(head, 0, tongue - .014, .188, 2 * width + .034, .051, .103, m.stone);
    const cuts = radius > 1 ? 5 : 3;
    for (const s of both) {
      for (const k of each(cuts)) {
        const theta = Math.PI * (k + .98) / (2 * cuts + 1.74);
        const point = (offset: number, d: number): Vec3 =>
          [s * (radius + offset) * Math.sin(theta), top - rise + (rise + offset) * Math.cos(theta), d];
        shop.rod(head, point(.004, .098), point(.113, .098), .012, m.gray, .012);
        shop.rod(head, point(.113, .126), point(.166, .126), .012, m.gray, .012);
      }
    }
  }

  // Each new cheek is a changing square section around an existing straight
  // baluster. The ends disappear into its foot and cap. Keep the stone gaps
  // open all the way through, including on the five tangents of each bow.
  const profile = [[.073, .302], [.081, .335], [.082, .361], [.074, .407], [.064, .473],
    [.065, .524], [.073, .573], [.081, .611], [.074, .634]];
  const cheek = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(Math.SQRT2 * r, h)),
    4, Math.PI / 4).toNonIndexed();
  const points = cheek.getAttribute('position');
  for (let i = 0; i < points.count; i++) {
    const t = (points.getY(i) - .302) / .332;
    points.setZ(i, 1.117 * points.getZ(i) + .021 * Math.sin(t * Math.PI) * Math.sin(t * Math.PI * 2));
  }
  function balusters(f: Face, span: number, h: number, d: number, count: number) {
    for (const i of each(count)) {
      const u = span * ((i + .5) / count - .5);
      onFace(g, f, cheek.clone().translate(u, h, d), m.stone);
    }
  }
  return { ...shop, oak, fired, roll, oval, leaf, escutcheon, arch, balusters };
}

export type Carving = ReturnType<typeof carving>;
