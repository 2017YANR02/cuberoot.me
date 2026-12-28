import * as THREE from 'three';
import { localFace, onFace, type Face, type Point } from './space-shanghai-block';
import { aperture, arc, pair, seq, type Kit, type Light } from './space-bund-yuanming-kit';

// Shallow window boxes only at the florist. Keep sight of the brickwork
// behind the planting outside festival installations.
function flowers(k: Kit, f: Face, x: number, y: number, z: number, w: number) {
  const { g, m, box } = k;
  const phase = 3.117 * x + .65 * y;
  box(f, x, y - .036, z, w, .178, .278, m.joint);
  box(f, x, y + .023, z, w + .042, .056, .322, m.terra);
  const count = Math.round(11 * w);
  for (const j of seq(count)) {
    const u = x + w * ((j + .5) / count - .5);
    const a = phase + j * 2.397, b = Math.sin(a * 1.37);
    const h = y + .145 + .079 * b, out = z + .059 * Math.sin(a);
    const point = f(u, h - .067, out);
    g.add(new THREE.IcosahedronGeometry(.143, 0).scale(1, 1.17, .94), j % 3 ? m.leaf : m.fern, point);
    for (let i = 0; i < 4; i++) {
      const t = a + i * 1.419, radius = i === 0 ? .225 : .137;
      const dy = i === 0 ? -.237 - .116 * Math.sin(a) : Math.cos(t * 1.28) * .127;
      const q = f(u + Math.sin(t) * radius, h + dy, out + (i === 0 ? .178 : .134 * Math.cos(t)));
      if (i === 0) g.beam(point, q, .018, m.leaf);
      g.add(new THREE.OctahedronGeometry(1).scale(.046, .117, .044).rotateX(.49 * Math.cos(t))
        .rotateZ(.88 * Math.sin(t)), i % 2 ? m.fern : m.leaf, q);
    }
    for (const i of seq(3)) {
      const c = f(u + .055 * Math.sin(i * 2 + a), h + .068 + .055 * Math.cos(a + i * 2), out + .106 + .024 * i);
      const petal = [m.violet, m.rose, m.paint, m.red][(j + Math.floor(phase + 99)) % 4];
      g.add(new THREE.IcosahedronGeometry(.042 + .012 * b).scale(1, .86, .91), petal, c);
    }
  }
}

// Only the narrow display zone in front of the glass is modelled. Its
// floral silhouettes and brass hoops follow the January 2026 shopfront.
function fragrance(k: Kit, f: Face, x: number, y: number, w: number, centre: boolean) {
  const { g, box, m, post } = k;
  const scale = Math.min(w / 1.3, 1);
  const pot = x + (centre ? 0 : .143 * Math.sin(x * 2.7));
  post(f, pot, y + .201, -.201, .089 * scale, .321, m.gold, .143 * scale, 10);
  post(f, pot, y + .373, -.204, .159 * scale, .034, m.gold, .159 * scale, 10);
  if (centre) {
    for (const angle of [0, 1.032]) onFace(g, f,
      new THREE.TorusGeometry(.373, .012, 4, 24).scale(1, 1.047, 1).rotateY(angle)
        .scale(1, 1, .336).translate(pot, y + .765, -.19), m.gold);
  }
  const n = centre ? 8 : 5;
  for (const i of seq(n)) {
    const a = i * 2.35 + x * 3, d = Math.cos(a) * .348 * scale;
    const h = .634 + (centre ? .364 : .569) * (.5 + .49 * Math.sin(a * .793));
    const p = f(pot + d, y + h, -.184 + .036 * Math.sin(a));
    g.beam(f(pot, y + .28, -.195), p, .011, m.gold);
    g.add(new THREE.IcosahedronGeometry(.071).scale(1, 1.26, .689), i % 3 ? m.rose : m.terra, p);
    for (const j of pair) g.add(new THREE.OctahedronGeometry(1).scale(.043, .089, .027).rotateZ(j * .934),
      m.leaf, f(pot + d * .747 + .044 * j, y + .09 + .742 * h, -.166));
  }
  // Group the smaller flacons on stepped plinths alongside the vase.
  if (w < 1) return;
  for (const t of pair) {
    const u = x + t * (w / 2 - .258), step = y + (t > 0 ? .134 : .078);
    box(f, u, (step + y) / 2, -.199, .224, step - y, .171, m.gold);
    for (const i of pair) {
      const h = .119 + .039 * i;
      box(f, u + i * .055, step + h / 2, -.171, .084, h, .083, t * i > 0 ? m.rose : m.paint);
      box(f, u + i * .055, step + h + .021, -.171, .047, .047, .045, m.gold);
    }
  }
}

export function shop(k: Kit, f: Face, hole: Light, beast: boolean, awning: boolean, blooms = false) {
  const { g, m, box, band, label, section } = k;
  const [x, w, sill, spring, rise = 0] = hole;
  const top = spring + rise, h = top - sill;
  // The florist now has a real room behind the original six displays.
  if (!beast) box(f, x, (sill + top) / 2, -.417, w + .071, h + .031, .135, awning ? m.display : m.glass[0]);
  for (const s of pair) box(f, x + s * (w / 2 - .037), (sill + spring) / 2,
    -.21, .081, spring - sill, .168, m.timber);
  band(f, x, sill + .039, w, .083, -.072, m.iron);
  if (rise) {
    const c = arc(x, spring, w / 2, rise, 10);
    section(f, [...c, ...arc(x, spring - .071, w / 2 - .026, rise, 10).reverse()], -.293, .177, m.timber);
  } else {
    box(f, x, spring - .06, -.189, w, .131, .14, m.timber);
    band(f, x, spring + .205, w + .708, .411, .029, m.stone);
    band(f, x, spring + .03, w + .139, .088, .082, m.granite);
  }
  if (beast && w > 1) {
    // Fixed ivory tracery with eight small lights and a depressed arch.
    const base = spring - h * .453;
    const inner = arc(x, base, w / 2 - .11, .271, 14);
    const points: Point[] = [[x - w / 2 + .071, sill], [x - w / 2 + .071, spring - .083],
      [x + w / 2 - .071, spring - .083], [x + w / 2 - .071, sill],
      [x + w / 2 - .11, sill], ...inner.reverse(), [x - w / 2 + .11, sill]];
    const pitch = (w - .237) / 4;
    const panes: Point[][] = seq(8).map(i =>
      aperture([x + (i % 4 - 1.5) * pitch, pitch - .055,
        base + .336 + .178 * Math.floor(i / 4), base + .46 + .178 * Math.floor(i / 4)]));
    section(f, points, -.174, .062, m.paint, panes);
    label(f, 'BEAST', x, (base + .634 + spring - .07) / 2, -.115, .858, .169, m.lit, .012);
  }
  if (beast) {
    const y = sill + .173;
    box(f, x, y, -.176, w - .214, .102, .283, m.stone);
    box(f, x, y + .056, -.153, w - .268, .026, .273, m.gold);
    fragrance(k, f, x, y + .065, w, w > 1 && (rise > 0 || x < 0));
    if (blooms) flowers(k, f, x, sill + .037, .16, w + .21);
  }
  if (awning) {
    // The late-2026 south bakery has two black APOTEK valances and a
    // bronze-edged illuminated case just behind the low sash rail.
    const shelf = sill + .306;
    box(f, x, sill + .193, -.217, w - .177, .245, .219, m.oak);
    box(f, x, shelf, -.194, w - .169, .051, .243, m.gold);
    box(f, x, shelf + .253, -.172, w - .151, .045, .235, m.oak);
    box(f, x, shelf + .229, -.138, w - .194, .016, .088, m.lit);
    for (const s of pair) box(f, x + s * (w / 2 - .11), shelf + .12, -.113, .027, .244, .027, m.gold);
    for (const i of seq(5)) {
      const u = x + (i - 2) * .229, v = -.196 + .021 * Math.sin(3 * i + x);
      const loaf = new THREE.SphereGeometry(1, 8, 5).scale(.099, .068, .079).rotateY(.319 * Math.sin(i + x));
      onFace(g, f, loaf.translate(u, shelf + .08, v), m.crust);
      for (const s of pair) {
        const score = new THREE.BoxGeometry(.009, .012, .064).rotateY(.433).translate(u + s * .031, shelf + .141, v);
        onFace(g, f, score, m.terra);
      }
    }
    onFace(g, f, new THREE.BoxGeometry(w + .177, .075, 1.012)
      .rotateX(.546).translate(x, spring - .206, .401), m.black);
    box(f, x, spring - .519, .824, w + .168, .17, .064, m.black);
    label(f, 'APOTEK', x, spring - .519, .852, .757, .109, m.lit, .011);
    for (const s of pair) g.beam(f(x + s * w / 2, spring - .913, .009),
      f(x + s * w / 2, spring - .519, .788), .024, m.iron);
  }
}

export function topiary(k: Kit, f: Face) {
  const { g, m, post } = k;
  // The florist uses the curved balcony for seasonal displays. Keep two
  // low clusters inside the parapet so the brick vault and rim stay visible.
  for (const i of seq(18)) {
    const a = .42 + .118 * (i % 9), t = 2.394 * i, s = i < 9 ? 1 : -1;
    const x = 1.327 * s * Math.sin(a), z = 1.327 * Math.cos(a) - .114;
    const y = 5.974 + .076 * Math.cos(t) + .16 * a;
    g.add(new THREE.IcosahedronGeometry(.221).scale(1, 1.178, .931), i % 2 ? m.fern : m.leaf, f(x, y, z));
    for (const j of pair) {
      const u = x + .102 * j, h = y + .167 + .053 * Math.sin(t + j);
      g.add(new THREE.IcosahedronGeometry(.072 + .017 * Math.sin(t)), [m.violet, m.rose, m.red, m.paint][i % 4],
        f(u, h, z + .071));
      g.add(new THREE.OctahedronGeometry(1).scale(.054, .176, .049).rotateZ(.633 * Math.sin(j + t)),
        i % 3 ? m.leaf : m.fern, f(u, h + .024, z - .012));
    }
    if (i % 3 === 1) {
      const p = f(x, y, z), q = f(x * 1.295, y - .23, (z + .114) * 1.295 - .114);
      g.beam(p, q, .033, m.leaf);
      g.add(new THREE.IcosahedronGeometry(.115).scale(1, 1.786, 1), m.leaf, q);
      const out = (z + .114) * 1.22 - .114;
      for (const j of pair) {
        const h = y - .041 * j;
        g.add(new THREE.IcosahedronGeometry(.137), j > 0 ? m.fern : m.leaf, f(x * 1.22 + j * .074, h, out));
        g.add(new THREE.IcosahedronGeometry(.063), j > 0 ? m.rose : m.violet,
          f(x * 1.271 + j * .064, h + .087, out + .065));
      }
    }
  }
  for (const s of pair) {
    post(f, s * .622, .634, .405, .138, .357, m.terra, .176, 10);
    post(f, s * .622, .787, .405, .193, .062, m.red, .193, 10);
    post(f, s * .622, .947, .405, .026, .323, m.joint, .021, 8);
    for (const i of seq(9)) {
      const a = i * 2.394;
      g.add(new THREE.IcosahedronGeometry(.114), i % 3 ? m.leaf : m.fern,
        f(s * .622 + .082 * Math.sin(a), 1.016 + .091 * Math.cos(a * .631), .405 + .078 * Math.cos(a)));
    }
    const u = s * 1.807, y = s > 0 ? 3.445 : 3.325;
    const pin = f(s * 1.697, 4.473, .522);
    g.beam(f(s * 1.595, 4.543, .425), pin, .027, m.iron);
    for (const t of pair) g.beam(pin, f(u + t * .198, y + .061, .512), .009, m.iron);
    post(f, u, y, .512, .084, .183, m.terra, .243, 12);
    post(f, u, y + .074, .512, .242, .024, m.iron, .249, 12);
    for (const j of seq(16)) {
      const a = j * 2.381;
      const v = .524 + .171 * Math.sin(a), p = u + .179 * Math.cos(a);
      g.add(new THREE.IcosahedronGeometry(.095), j % 3 ? m.leaf : m.fern, f(p, y + .126, v));
      g.add(new THREE.IcosahedronGeometry(.055), j % 4 ? m.violet : m.paint,
        f(p, y + .201 + .031 * Math.sin(a * 1.38), v));
    }
  }
}

export function pennant(k: Kit, x: number) {
  const { m, g, box, label } = k;
  // Mounted between the two north casements. It is legible from both
  // directions of the pedestrian street and ends short of the lamp line.
  const side = localFace(x, .442, Math.PI / 2);
  g.beam(side(-.458, 7.66), side(.439, 7.948), .049, m.iron, .049, true);
  g.beam(side(-.463, 7.176), side(.398, 7.913), .033, m.iron, .033, true);
  for (const s of pair) {
    const u = s * .326;
    g.beam(side(u, 7.66 + (u + .458) / .897 * .288), side(u, 7.536), .02, m.iron);
  }
  box(side, 0, 6.913, 0, .768, 1.281, .021, m.red);
  box(side, 0, 6.309, 0, .77, .078, .026, m.violet);
  for (const s of pair) {
    const f = localFace(x, .442, s * Math.PI / 2);
    label(f, 'BEAST', 0, 6.981, .01, .582, .126, m.paint, .011);
  }
}
