import * as THREE from 'three';
import { bent, both, casework, pi, podium, stamp, type Exhibit, type Frame, type Palette } from './space-shanghai-bund-consulate-gallery-kit';

// A flower on a fired plate is paired with a study on a sheet of paper.
// Use shallow polychrome geometry in place of photograph or atlas textures.
function botanical(f: Frame, m: Palette, species: number) {
  const s = species === 0 ? -1 : 1;
  const main = species === 2 ? m.red : species === 1 ? m.terra : m.rose;
  const light = species === 2 ? m.rose : species === 1 ? m.gilding : m.silk;
  bent(f, m.green, [[-.012 * s, -.072, .001], [.012 * s, -.041, .001],
    [-.004 * s, -.002, .001], [.014 * s, .048, .001]], .0015, 8, 4);
  for (let j = 0; j < 4; j++) {
    const t = j % 2 ? 1 : -1, h = -.053 + j * .022;
    const x = (.008 - .004 * j) * s;
    stamp(f.at(x + .022 * t, h + .009, .0018 + j * .0004), j & 1 ? m.green : m.leaf,
      .021, .007, 8, t * .478);
    f.line(m.gilding, [x, h, .004], [x + .037 * t, h + .017, .004], .0011, .0009);
  }
  const c = f.at(.014 * s, .045, .005);
  const count = [7, 9, 5][species];
  for (let i = 0; i < count; i++) {
    const a = 2 * pi * i / count;
    const x = Math.cos(a), y = Math.sin(a);
    stamp(c.at(.016 * x, .016 * y, .00015 * i), main, .016, .0095, 9, a);
    stamp(c.at(.011 * x, .011 * y, .002 + .00013 * i), light, .011, .004, 8, a + .167);
  }
  stamp(c.at(0, 0, .004), m.gilding, .009, .009, 9);
  stamp(c.at(-.001, .001, .0048), m.terra, .0051, .0051, 9);
  const sprig = f.at(.025, -.024, .0051);
  bent(sprig, m.leaf, [[-.019, -.012, 0], [.013, .008, 0], [.023, .03, 0]], .0013, 5, 4);
  stamp(sprig.at(.022, .032, .001), main, .007, .013, 9, -.379);
}

function plate(f: Frame, m: Palette, species: number) {
  const a = f.at(0, .169, .023);
  const gild = species === 1 ? m.jade : m.cobalt;
  const section = [[.034, -.018], [.062, -.019], [.071, -.008], [.107, -.006],
    [.146, .02], [.152, .028], [.149, .034], [.103, .009], [.057, .009]];
  a.shape(m.china, new THREE.LatheGeometry(section.map(([r, z]) => new THREE.Vector2(r, z)), 36).rotateX(pi / 2));
  stamp(a.at(0, 0, .009), m.china, .0574, .0574, 36);
  a.shape(gild, new THREE.RingGeometry(.121, .138, 36), 0, 0, .029);
  a.shape(m.gilding, new THREE.RingGeometry(.098, .104, 36), 0, 0, .012);
  a.shape(m.gilding, new THREE.RingGeometry(.143, .15, 36), 0, 0, .036);
  for (let j = 0; j < 18; j++) {
    const phi = pi * j / 9;
    stamp(a.at(.129 * Math.cos(phi), .129 * Math.sin(phi), .0302), m.gilding,
      .006, .011, 6, phi + .255);
  }
  botanical(a.at(0, 0, .011), m, species);
  for (const s of both) {
    f.line(m.brass, [.074 * s, .005, -.049], [.074 * s, .004, .104], .013);
    f.line(m.brass, [.074 * s, .005, .082], [.063 * s, .047, .081], .008);
    f.line(m.brass, [.074 * s, .004, -.041], [.025 * s, .197, -.002], .009);
  }
}

function page(f: Frame, m: Palette, species: number) {
  const a = f.at(0, .217, 0);
  a.box(m.timber, 0, 0, -.021, .318, .407, .038);
  a.box(m.gilding, 0, 0, .001, .305, .392, .01);
  a.box(m.paper, 0, 0, .008, .289, .374, .006);
  botanical(a.at(0, .006, .012), m, species);
  for (const x of both) {
    a.box(m.terra, x * .103, .005, .0116, .0012, .272, .001);
    a.box(m.terra, 0, x * .136 + .005, .0116, .207, .0013, .001);
    f.line(m.dark, [x * .095, .003, -.086], [x * .095, .264, -.034], .013);
  }
  f.box(m.brass, 0, .013, -.014, .274, .026, .077);
}

function drawing(f: Frame, m: Palette, pot: boolean) {
  const a = f.at(0, .367, 0);
  a.box(m.dark, 0, 0, 0, .497, .653, .038);
  a.box(m.paper, 0, 0, .019, .475, .627, .013);
  for (const s of both) {
    a.box(m.terra, s * .195, 0, .026, .002, .491, .0014);
    a.box(m.terra, 0, s * .246, .026, .393, .0016, .0014);
    a.box(m.brass, s * .136, -.336, 0, .016, .066, .017);
    a.box(m.brass, s * .136, -.36, 0, .041, .014, .122);
  }
  if (pot) {
    a.line(m.terra, [0, -.223, .027], [0, .21, .027], .0015);
    for (const s of both) {
      const outline: [number, number][] = [[.063, -.183], [.041, -.146], [.075, -.104],
        [.112, -.064], [.113, .051], [.073, .094], [.079, .147], [.091, .167]];
      bent(a, m.ink, outline.map(([x, y]) => [s * x, y, .029]), .0022, 18, 4);
    }
    for (const [y, r] of [[-.183, .064], [-.146, .042], [-.073, .111], [.063, .107], [.167, .092]]) {
      a.line(m.ink, [-r, y, .029], [r, y, .029], .0022);
    }
    bent(a, m.ink, [[.103, .06, .029], [.156, .132, .029], [.169, .214, .029], [.078, .15, .029]], .0032);
  } else {
    // Naturalist study of a small bird, using a layered tail, breast,
    // scalloped wing and one branch drawn with a slight rising curve.
    bent(a, m.terra, [[-.16, -.141, .031], [.047, -.113, .031], [.149, .009, .031]], .0041);
    const body = a.at(0, .025, .035);
    for (const s of both) body.line(m.ink, [.022 * s, -.052, 0], [.022 * s - .014, -.147, 0], .0034);
    for (let k = 0; k < 5; ++k) {
      stamp(body.at(-.092 + k * .009, -.059, .001 + .0006 * k), k % 2 ? m.ink : m.green, .113, .008, 9, .48 + k * .078);
    }
    stamp(body.at(0, 0, .006), m.terra, .093, .057, 15, .719);
    stamp(body.at(.051, .064, .007), m.ink, .042, .039, 13);
    stamp(body.at(.068, .068, .008), m.paper, .0081, .0082, 7);
    stamp(body.at(.068, .068, .009), m.dark, .004, .004, 7);
    body.relief(m.gilding, [[.086, .069], [.137, .051], [.089, .049]], .0091, .0013);
    for (let k = 0; k < 6; k++) stamp(body.at(-.024, .006 - k * .005, .011 + k * .0006),
      k % 2 ? m.ink : m.green, .079 - k * .004, .013, 11, .65 - .045 * k);
  }
}

export function studies(e: Exhibit) {
  const { room, m } = e;
  const plants = casework(room.at(6.804, 0, 11.174, pi / 2), e, {
    width: 3.695, depth: .879, bottom: .986, top: 1.902,
    label: 'BOTANIQUE', fabric: m.ink, tiers: 3, quiet: true,
  });
  for (let i = 0; i < 3; ++i) {
    const group = plants.at((i - 1) * 1.133, 0, 0);
    page(podium(group.at(-.214, 0, -.167, -.17), m, .203, .159), m, i);
    plate(podium(group.at(.156, 0, .084, .212), m, .218, .109, m.ink), m, i);
  }
  const designs = casework(room.at(-6.803, 0, 11.174, -pi / 2), e, {
    width: 2.912, depth: .927, bottom: .913, top: 2.187,
    label: 'DESSINS', fabric: m.celadon, tiers: 2, quiet: true,
  });
  for (const s of both) {
    const a = designs.at(s * .627, 0, -.069, s * .071);
    drawing(podium(a, m, .318, .132, m.ink), m, s > 0);
  }
}
