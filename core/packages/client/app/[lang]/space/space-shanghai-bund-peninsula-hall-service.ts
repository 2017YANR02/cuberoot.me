import * as THREE from 'three';
import { pi, sides, type Frame, type Hall } from './space-shanghai-bund-peninsula-hall-kit';

function teaService(h: Hall, f: Frame) {
  const { m } = h;
  const loop = (x: number, y: number, z: number, r: number, section: number) =>
    f.add(m.steel, new THREE.TorusGeometry(r, section, 5, 14), x, y, z);
  // The silver cradle is continuous from its foot to the carrying ring.
  for (const s of sides) {
    f.bar(m.steel, [s * .185, .008, 0], [s * .185, .33, 0], .008);
    f.bar(m.steel, [s * .185, .33, 0], [s * .091, .474, 0], .008);
    f.bar(m.steel, [s * .091, .474, 0], [0, .495, 0], .008);
    f.bar(m.steel, [s * .185, .011, 0], [s * .185, .011, .107], .011);
    f.bar(m.steel, [s * .185, .011, 0], [s * .185, .011, -.107], .011);
  }
  loop(0, .547, 0, .051, .006);
  for (let k = 0; k < 3; k++) {
    const y = .052 + k * .148, r = .161 - k * .012;
    f.box(m.steel, 0, y - .013, 0, .378, .01, .015);
    f.disc(m.china, 0, y, 0, r * .78, .018, r, 16);
    f.add(m.rim, new THREE.RingGeometry(.843 * r, r, 16).rotateX(-pi / 2), 0, y + .01, 0);
  }
  for (let i = 0; i < 6; i++) {
    const g = f.at(0, 0, 0, i * pi / 3);
    g.box(m.china, 0, .073, .082, .057, .021, .092);
    g.box(i % 2 ? m.rim : m.blush, 0, .087, .082, .054, .01, .088);
    g.box(m.china, 0, .103, .082, .057, .021, .092);
    g.disc(m.biscuit, 0, .234, .081, .033, .048, .03, 8);
    g.oval(m.china, 0, .26, .081, .027, .012, .028);
    const colour = [m.red, m.blush, m.biscuit][i % 3];
    g.disc(i % 2 ? colour : m.ash, 0, .375, .068, .027, .034, .028, 8);
    g.oval(colour, 0, .399, .068, .028, .022, .027, 1);
    g.oval(m.china, .011, .421, .067, .011, .009, .011);
  }
  const pot = f.at(.287, .002, .105, -.42);
  pot.turn(m.steel, 0, 0, 0, [[.05, 0], [.071, .01], [.084, .047], [.081, .106], [.059, .128],
    [.062, .138], [.057, .148], [.019, .166]], 14);
  pot.oval(m.steel, 0, .177, 0, .016, .019, .016, 1);
  pot.bar(m.steel, [-.062, .058, 0], [-.119, .086, 0], .036);
  pot.bar(m.steel, [-.118, .085, 0], [-.153, .149, 0], .024);
  pot.bar(m.steel, [-.154, .148, 0], [-.175, .156, 0], .021);
  pot.add(m.steel, new THREE.TorusGeometry(.054, .009, 5, 11).scale(.816, 1, 1), .092, .08, 0);
  const jug = f.at(.451, 0, .056);
  jug.disc(m.steel, 0, .048, 0, .041, .093, .035, 10);
  loop(.49, .049, .056, .026, .005);
  f.disc(m.biscuit, -.273, .039, -.131, .039, .069, .034, 8);
  f.disc(m.steel, -.273, .079, -.131, .037, .016, .037, 8);
  f.disc(m.red, -.393, .039, -.118, .039, .069, .034, 8);
  f.disc(m.steel, -.393, .079, -.118, .037, .016, .037, 8);
}

function cup(h: Hall, f: Frame, detail: boolean) {
  const { m } = h;
  const n = detail ? 14 : 8;
  f.add(m.rim, new THREE.CircleGeometry(.092, n).rotateX(-pi / 2), 0, .005, 0);
  if (detail) {
    f.disc(m.china, 0, .007, 0, .061, .008, .081, n);
    f.turn(m.china, 0, .009, 0, [[.03, 0], [.036, .01], [.052, .041], [.057, .066], [.052, .066], [.05, .046]], n);
    f.add(m.rim, new THREE.TorusGeometry(.024, .005, 4, 10).scale(.927, 1, 1), .061, .048, 0);
    f.disc(m.rim, 0, .066, 0, .056, .006, .057, n, true);
  } else f.disc(m.china, 0, .035, 0, .029, .063, .055, n, true);
  f.add(m.ash, new THREE.CircleGeometry(.052, n).rotateX(-pi / 2), 0, detail ? .062 : .0667, 0);
}

function chair(h: Hall, f: Frame, arms: boolean) {
  const { m } = h;
  h.contact(f, .416, .62);
  for (const j of sides) for (const s of sides) {
    f.bar(m.ash, [s * .246, 0, j * .231], [s * .218, .42, j * .184], .041, .048);
  }
  f.box(m.weave, 0, .438, 0, .536, .112, .493);
  const back = new THREE.BoxGeometry(.547, .473, .081, 4, 1, 1);
  const p = back.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setXYZ(i, x * (1 + y * .186), y - x * x * .146, p.getZ(i) + x * x * .688 - y * .198);
  }
  back.computeVertexNormals();
  f.add(m.weave, back, 0, .663, -.249);
  if (arms) for (const s of sides) {
    f.box(m.ash, s * .262, .639, .003, .036, .032, .462);
    f.box(m.ash, s * .262, .558, .178, .033, .159, .033);
  }
}

function table(h: Hall, f: Frame, style: number, four: boolean, detail: boolean) {
  const { m } = h;
  h.contact(f, .64, .51);
  f.box(m.ink, 0, .032, 0, .639, .065, .522);
  f.box(m.ash, 0, .382, 0, .152, .647, .154);
  f.box(m.ash, 0, .72, 0, 1.144, .086, .897);
  f.box(m.gold, 0, .742, 0, 1.151, .013, .902);
  const top = f.at(0, .764, 0);
  for (const j of sides) {
    const p = top.at(0, 0, 0, j === 1 ? 0 : pi);
    p.tile(m.curtain, -.087, .002, .297, .486, .258);
    p.tile(m.china, -.102, .004, .296, .156, .219);
    for (const s of sides) p.tile(m.steel, -.092 + .178 * s, .005, .292, .016, .184);
    cup(h, p.at(.193, .003, .292, -.37), detail);
    chair(h, f.at((style % 4 - 1.5) * .086 * j, 0, j * .747, (j > 0 ? pi : 0) + j * .122), style % 3 === 0);
    if (four) chair(h, f.at(j * .888, 0, .031, j * pi / 2), true);
  }
  if (detail) teaService(h, top.at(-.04, 0, -.01, -.42));
  else {
    top.disc(m.steel, 0, .071, 0, .034, .141, .051, 7);
    top.oval(style % 3 ? m.red : m.blush, 0, .179, 0, .094, .068, .075);
    top.oval(m.leaf, .043, .15, 0, .066, .04, .071);
  }
}

// Concentric jacquard loops on the rug and a segmented piano-key inlay
// separate the dining islands from the polished black public circulation.
function carpet(h: Hall) {
  const { main, m, cx } = h;
  const f = main.at(cx, .014, -22.57);
  f.tile(m.rug, 0, 0, 0, 10.48, 15.528, .428);
  for (const s of sides) {
    const length = 15.872;
    f.tile(m.bronze, s * 5.193, .005, 0, .24, length);
    f.tile(m.bronze, 0, .005, s * 7.816, 10.146, .24);
    for (const d of [-1, 1]) {
      f.tile(m.gilt, s * 5.193 + d * .113, .009, 0, .024, length);
      f.tile(m.gilt, 0, .009, s * 7.816 + d * .113, 10.143, .024);
    }
    for (let j = -14; j <= 14; j++) {
      const t = f.at(s * 5.193, .008, j * .546);
      t.add(m.curtain, new THREE.RingGeometry(.062, .095, 8).rotateX(-pi / 2).scale(2.291, 1, 1).rotateY(pi / 2));
    }
    for (let j = -9; j <= 9; j++)
      f.add(m.curtain, new THREE.RingGeometry(.062, .095, 8).rotateX(-pi / 2).scale(2.291, 1, 1), j * .531, .008, s * 7.816);
    // Dark marble under the six pilasters and the two lateral runs.
    for (const d of [-1, 1]) f.tile(m.gold, 5.986 * s + .805 * d, -.005, 0, .048, 16.727);
    for (let j = -3; j <= 3; j++) {
      const t = f.at(s * 5.986, -.003, 2.33 * j);
      for (const d of [-1, 1]) {
        t.at(0, 0, 0, d * .598).tile(m.gilt, 0, d * .001, 0, .028, 2.752);
      }
    }
  }
}

export function afternoonTea(h: Hall) {
  const { main, cx } = h;
  carpet(h);
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const z = -16.494 - i * 3.938;
      const detailed = s === 1 && i === 0;
      const four = i === 1 || i === 3;
      table(h, main.at(cx + s * (four ? 1.821 : 2.002), .014, z, s * (i % 2 ? .044 : -.073)), i, four, detailed);
      table(h, main.at(cx + s * 4.057, .014, z - .291, s * .11), i + 1, false, false);
    }
    for (const [i, z] of [-19.692, -24.145, -26.947].entries())
      table(h, main.at(cx + s * 8.326, 0, z, s * (.24 + i * .057)), i + 3, false, false);
    table(h, main.at(cx + s * 3.744, 0, -32.461, s * pi / 2), 2, false, false);
  }
}
