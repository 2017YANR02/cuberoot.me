import * as THREE from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { eastJamb } from './space-shanghai-bund-peninsula-hall-entry';
import { gallery, pi, sides, type Frame, type Hall } from './space-shanghai-bund-peninsula-hall-kit';

// A piano, cello and two music desks stand behind the bowed parapet.
// Leave the walking strip between the instruments and the balustrade free.
function grand(h: Hall, f: Frame) {
  const { m } = h;
  const path = new THREE.Path();
  path.moveTo(-.729, .033);
  path.lineTo(-.729, -1.646);
  path.bezierCurveTo(-.729, -2.269, .232, -2.195, .286, -1.576);
  path.bezierCurveTo(.38, -.902, .729, -1.154, .729, -.784);
  path.lineTo(.729, .033);
  const contour: Plan = path.getPoints(6).map(p => [p.x, p.y]);
  f.slab(m.ink, contour, .641, .296);
  f.slab(m.gilt, contour.map(([x, z]) => [.936 * x, .943 * z - .051]), .935, .016);
  f.box(m.ink, 0, .674, .166, 1.452, .113, .369);
  for (const [x, z] of [[-.608, .106], [.608, .106], [-.311, -1.766]]) {
    f.disc(m.gold, x, .066, z, .049, .122, .052, 8);
    f.disc(m.ink, x, .369, z, .046, .511, .077, 8);
    f.disc(m.gold, x, .146, z, .051, .047, .051, 8);
  }
  for (const s of sides) {
    f.box(m.ink, .662 * s, .765, .179, .113, .175, .347);
    f.box(m.ink, .097 * s, .395, .174, .046, .458, .082);
  }
  f.box(m.ink, 0, .151, .178, .241, .072, .116);
  for (let i = -1; i <= 1; i++) f.box(m.gold, i * .064, .135, .253, .039, .015, .146);
  // The keyboard starts on A and ends on C. White keys have fine gaps
  // against the lacquer bed, and the black keys project a little above.
  for (let i = 0; i < 52; i++) {
    const x = (i - 25.5) * .0231;
    f.tile(m.china, x, .744, .211, .02215, .194);
    f.sheet(m.china, x, .733, .308, .02215, .022);
    if (i < 51 && [0, 2, 3, 5, 6].includes(i % 7)) f.box(m.ink, x + .0114, .757, .169, .014, .031, .11);
  }
  f.box(m.ink, 0, .841, .063, 1.215, .194, .078);
  f.box(m.gold, 0, .914, .106, 1.209, .012, .015);
  f.add(m.gilt, new THREE.RingGeometry(.014, .026, 4).scale(1.76, 1, 1), 0, .832, .109);
  for (let j = 0; j < 28; j++) {
    const x = -.61 + .043 * j;
    const end = x < .15 ? -1.694 : -.82;
    f.bar(j % 5 ? m.gold : m.bronze, [x, .96, -.073], [x - .045, .96, end], .006);
  }
  f.bar(m.bronze, [-.634, .977, -1.203], [.641, .977, -.299], .031);
  const lid = new THREE.Shape(contour.map(([x, z]) => new THREE.Vector2(x, -z)));
  const raised = new THREE.ExtrudeGeometry(lid, { depth: .046, bevelEnabled: false });
  raised.rotateX(-pi / 2).translate(.729, 0, 0).rotateZ(.403);
  f.add(m.ink, raised, -.729, .968, 0);
  f.bar(m.ink, [.592, .967, -.77], [.451, 1.48, -.69], .029);
  f.box(m.ink, 0, .453, .839, .762, .086, .376);
  f.box(m.ash, 0, .407, .839, .667, .076, .342);
  for (const s of sides) for (const j of sides)
    f.box(m.ink, .293 * s, .202, .839 + .136 * j, .043, .407, .042);
}

function strings(h: Hall, f: Frame) {
  const { m } = h;
  const body: Plan = [[.016, .193], [.113, .208], [.187, .26], [.211, .342], [.191, .425],
    [.126, .49], [.101, .558], [.112, .621], [.16, .683], [.165, .751], [.122, .824], [.031, .884]];
  const shape = new THREE.Shape([...body, ...body.slice().reverse().map(([x, y]) => [-x, y])]
    .map(([x, y]) => new THREE.Vector2(x, y)));
  f.add(m.ash, new THREE.ExtrudeGeometry(shape, { depth: .13, bevelEnabled: false }), 0, 0, -.065);
  f.box(m.steel, 0, .111, 0, .012, .222, .012);
  f.box(m.ash, 0, 1.107, .026, .061, .543, .072);
  f.box(m.ink, 0, .889, .071, .076, .736, .027);
  f.oval(m.ash, 0, 1.392, .045, .046, .084, .061, 1);
  f.box(m.gilt, 0, .458, .105, .147, .018, .092);
  for (const s of sides) {
    for (const y of [1.263, 1.328]) f.disc(m.ink, s * .059, y, .054, .017, .034, .025, 8);
    for (const j of [1, 3]) f.bar(m.steel, [s * j * .008, .272, .118], [s * j * .005, 1.293, .095], .003);
    f.bar(m.ink, [s * .074, .416, .067], [s * .089, .571, .067], .012);
    f.bar(m.ink, [s * .138, .438, -.107], [s * .228, .013, -.169], .026);
    f.bar(m.ink, [s * .154, .244, -.125], [s * .146, .266, .123], .032);
  }
  f.bar(m.ink, [-.136, .449, -.106], [.136, .449, -.106], .028);
  f.bar(m.ash, [.201, .24, .127], [.319, .982, -.058], .013);

  for (const s of sides) {
    const desk = f.at(.843 * s, 0, -.341, s * .214);
    desk.disc(m.ink, 0, .502, 0, .012, 1, .012, 8);
    for (let i = 0; i < 3; i++)
      desk.at(0, 0, 0, i * 2 * pi / 3).bar(m.ink, [0, .182, 0], [0, .012, .21], .019);
    desk.add(m.ink, new THREE.BoxGeometry(.468, .321, .014).rotateX(-.37), 0, 1.107, 0);
    desk.box(m.ink, 0, .962, .067, .47, .022, .059);
  }
}

function screen(h: Hall, f: Frame, w: number) {
  const { m } = h;
  for (const y of [.052, 1.066]) f.box(m.ink, 0, y, 0, w + .018, .045, .063);
  f.box(m.gold, 0, 1.109, 0, w + .011, .038, .069);
  f.box(m.ink, -w / 2, .557, 0, .042, 1.123, .054);
  for (const s of sides) {
    f.box(m.ink, s * .056, .557, 0, .024, .988, .026);
    for (let i = 0; i < 6; i++) {
      const x = s * (w / 2 - .039);
      const a = -.078 * s;
      const b = .161 * i + .104;
      f.bar(i % 2 ? m.ink : m.bronze, [-a, .358, 0], [x, b, 0], .018);
    }
  }
}

export function minstrelGallery(h: Hall) {
  const { main, m, west, cx } = h;
  const count = 12, centre = (eastJamb + west) / 2;
  const edge: Plan = Array.from({ length: count + 1 }, (_, i): Point => {
    const u = 2 * i / count - 1;
    return [centre + (eastJamb - west) * u / 2, -12.031 - .878 * Math.cos(u * pi / 2)];
  });
  main.slab(m.cream, [...edge, [eastJamb, -3.002], [west, -3.002]], gallery - .768, .768);
  // The thin marble floor follows the same chords as the parapet.
  for (let i = 0; i < count; i++) {
    const [a, b] = edge[i], [c, d] = edge[i + 1];
    const length = Math.hypot(c - a, d - b);
    const f = main.at((a+c)/2, gallery, (b+d)/2, Math.atan2(d - b, c - a));
    screen(h, f.at(0, 0, .071), length);
    f.box(m.mould, 0, -.246, .011, length + .007, .537, .092);
    f.box(m.cream, 0, -.582, -.016, length + .012, .327, .106);
    for (let j = 0; j < 4; j++) f.box(m.gilt, 0, -.513 - j * .058, -.076, length - .13, .026, .031);
    for (let j = 0; j < 3; j++) f.box(m.column, 0, -.115 - j * .097, -.061, length, .047, .074);
    if (i % 3 === 0) {
      f.box(m.mould, -length / 2, .085, .019, .23, 2.064, .236);
      f.box(m.gold, -length / 2, .076, -.112, .044, 2.042, .039);
    }
  }
  main.box(m.cream, eastJamb - .078, gallery + .568, -12.012, .221, 1.125, .223);
  main.box(m.mould, west + .131, gallery + .558, -12.016, .243, 1.144, .258);
  main.box(m.ash, centre, gallery + .107, -3.043, eastJamb - west, .217, .086);
  main.tile(m.rug, cx + .291, gallery + .009, -8.943, 10.186, 4.037, .51);
  for (const s of sides) {
    main.tile(m.gold, cx + .291, gallery + .015, -8.943 + 2.038 * s, 10.291, .037);
    main.tile(m.gold, cx + .291 + 5.126 * s, gallery + .015, -8.943, .049, 4.046);
    main.box(m.mould, centre, gallery + 3.939, -3.041 + Math.min(0, s * .146), eastJamb - west, .111, .113);
    const p = main.at(s === 1 ? eastJamb - .024 : west + .019, gallery, -6.616, s * pi / 2);
    p.box(m.ash, 0, .126, 0, 7.27, .247, .092);
    p.box(m.mould, 0, 4.094, .09, 7.428, .234, .197);
    for (let k = -1; k <= 1; k++) {
      const f = p.at(k * 2.307, 2.084, .069);
      f.box(m.gilt, 0, 0, 0, 1.887, 3.151, .102);
      f.sheet(m.curtain, 0, 0, .059, 1.814, 3.091);
      f.box(m.bronze, 0, -.053, .154, .326, 1.317, .211);
      f.box(m.opal, 0, 0, .281, .24, 1.149, .123);
      h.lamps.push(f.point(0, 0, .451));
    }
  }
  grand(h, main.at(cx - .539, gallery + .009, -8.693, pi / 2));
  strings(h, main.at(cx + 3.019, gallery + .009, -9.733, pi - .67));
}
