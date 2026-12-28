import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Plan } from './space-shanghai-block';
import { aisle, ceiling, gallery, pi, rim, sides, type Frame, type Hall } from './space-shanghai-bund-peninsula-hall-kit';

function seat(h: Hall, f: Frame) {
  const { m } = h;
  h.contact(f, .469);
  for (const s of sides) for (const j of sides) {
    f.bar(m.ink, [s * .356, .009, j * .33], [s * .31, .264, j * .29], .045);
  }
  f.add(m.red, new RoundedBoxGeometry(.795, .236, .743, 1, .096), 0, .311, 0);
  f.add(m.red, new RoundedBoxGeometry(.712, .561, .139, 1, .066).rotateX(-.231), 0, .59, -.313);
  for (const s of sides) {
    f.add(m.red, new RoundedBoxGeometry(.154, .312, .752, 1, .074).rotateX(.19), s * .368, .424, -.021);
  }
}

function hearth(h: Hall) {
  const { main, m } = h;
  const f = main.at(-35.98, 0, -8.363, pi);
  f.box(m.black, 0, 2.392, .146, 5.011, 4.768, .307);
  f.box(m.black, 0, .934, .319, 3.148, 1.869, .539);
  f.box(m.black, 0, 1.726, .473, 3.402, .281, .501);
  f.sheet(m.ink, 0, .843, .612, 2.256, 1.175);
  rim(f.at(0, .843, .647), m.bronze, 2.357, 1.259, .063, .067);
  for (let i = -6; i <= 6; i++) {
    const x = i * .139;
    f.oval(m.ash, x, .343, .673, .159, .088, .103);
    f.oval(i % 3 ? m.opal : m.biscuit, x, .422, .686, .076, .087 + .091 * Math.abs(Math.sin(i * 4.34)), .064);
  }
  f.sheet(m.jade, 0, 3.237, .315, 2.798, 2.561);
  rim(f.at(0, 3.238, .339), m.bronze, 2.936, 2.703, .078, .077);
  for (const s of sides) {
    const vase = f.at(s * 1.164, 1.866, .488);
    vase.turn(m.red, 0, 0, 0, [[.119, 0], [.147, .076], [.169, .623], [.141, .727], [.08, .764],
      [.081, .791], [.119, .799], [.085, .862], [.026, .888]], 12);
    vase.oval(m.red, 0, .904, 0, .039, .07, .039);
    const group = f.at(s * 2.884, 0, .957);
    group.disc(m.black, 0, .532, 0, .338, .048, .327, 16);
    group.disc(m.gold, 0, .244, 0, .091, .522, .056, 10);
    group.disc(m.ash, 0, .043, 0, .256, .084, .215, 12);
    for (const j of sides) seat(h, group.at(.822 * j, 0, .163, j * .412));
  }
  f.turn(m.gilt, 0, 1.856, .495, [[.199, 0], [.282, .084], [.383, .333], [.391, .441], [.283, .486]], 16);
  for (let j = 0; j < 34; j++) {
    const a = j * 2.399, t = Math.sqrt(j / 34), x = .663 * t * Math.cos(a);
    const y = 2.614 - .247 * t * t, z = .556 + .219 * t * Math.sin(a);
    f.oval(j % 3 ? m.china : m.lime, x, y, z, .154, .152, .106);
  }
  h.lamps.push(f.point(0, .512, .894));
}

function desk(h: Hall) {
  const { main, m } = h;
  const f = main.at(-35.983, 0, -17.99);
  f.box(m.black, 0, .511, 0, 6.166, 1.02, .757);
  f.box(m.black, 0, 1.061, 0, 6.373, .115, .889);
  f.box(m.gold, 0, .972, .383, 5.807, .046, .037);
  for (let j = -2; j <= 2; j++) {
    const panel = f.at(1.051 * j, .543, .392);
    panel.sheet(m.bronze, 0, 0, 0, 1.022, .757);
    rim(panel.at(0, 0, .018), m.gold, 1.015, .756, .042, .068);
    for (const s of sides) {
      for (let k = 0; k < 3; k++) {
        const r = .112 + .093 * k;
        const arc = new THREE.RingGeometry(r - .033, r, 13, 1, .21, 1.742 * pi);
        arc.rotateZ(s > 0 ? 0 : pi);
        panel.add(m.gilt, arc.scale(.686, 1, 1), s * .234, 0, .037);
      }
      panel.bar(m.gold, [s * .421, -.316, .051], [-s * .421, .316, .051], .034);
    }
  }
  for (const s of sides) {
    const desk = f.at(s * 1.312, 1.12, 0);
    desk.box(m.ink, 0, .018, -.139, .322, .037, .164);
    desk.box(m.ink, 0, .113, -.14, .061, .206, .062);
    desk.add(m.bronze, new THREE.BoxGeometry(.489, .323, .047).rotateX(.118), 0, .251, -.132);
    desk.tile(m.ash, .03, .012, .256, .754, .306);
    desk.tile(m.china, .03, .017, .25, .264, .164);
    desk.box(m.gold, .244, .026, .256, .016, .014, .137);
    const niche = f.at(s * 1.614, 2.408, -1.243);
    niche.sheet(m.curtain, 0, 0, 0, 2.874, 4.384);
    rim(niche.at(0, 0, .047), m.gold, 2.899, 4.437, .041, .064);
    for (const k of sides) niche.bar(m.mould, [k * 1.402, -2.179, .035], [-k * 1.402, 2.179, .035], .024);
  }
  const vase = f.at(2.817, 1.117, .095);
  vase.turn(m.gilt, 0, 0, 0, [[.085, 0], [.127, .065], [.099, .179], [.131, .212]], 12);
  for (let k = 0; k < 13; k++) {
    const x = .173 * Math.sin(2.4 * k), z = .157 * Math.cos(2.4 * k);
    vase.bar(m.leaf, [0, .146, 0], [x, .411, z], .023);
    vase.oval(k % 2 ? m.blush : m.red, x, .389 + x * .315, z, .082, .079, .083);
  }
}

function brassChandelier(h: Hall) {
  const { main, m } = h;
  const f = main.at(-35.864, 0, aisle);
  f.disc(m.gold, 0, 6.171, 0, .093, 5.049, .057, 12);
  for (const y of [4.493, 4.862, 6.975, 8.484]) f.disc(m.bronze, 0, y, 0, .128, .047, .133, 14);
  f.disc(m.gold, 0, 3.667, 0, .426, .174, .479, 28);
  f.turn(m.opal, 0, 3.627, 0, [[.032, -.159], [.244, -.131], [.361, -.094], [.411, .01]], 24);
  for (let i = 0; i < 24; i++) {
    const a = f.at(0, 3.67, 0, i * pi / 12);
    const r = i % 2 ? 1.21 : 1.502;
    const height = i % 2 ? .979 : .704;
    for (let k = 0; k < 5; k++) {
      const sample = (t: number): [number, number, number] =>
        [.377 + (r - .377) * Math.sin(t * pi / 2), -.055 - .124 * Math.sin(2.8 * t) + height * t * t, 0];
      a.bar(m.gold, sample(k / 5), sample((k + 1) / 5), .056, .068);
    }
    a.disc(m.bronze, r, height - .072, 0, .037, .172, .043, 8);
    a.disc(m.gold, r, height + .015, 0, .044, .118, .126, 8);
    a.disc(m.opal, r, height + .211, 0, .136, .325, .093, 10);
    if (i % 4 === 0) h.lamps.push(a.point(r, height + .176, 0));
  }
}

export function reception(h: Hall) {
  const { main, m, west } = h;
  const x0 = -42, x1 = -30.965, north = -19.376, south = -8.144;
  const notch = -10.291;
  const outer: Plan = [[x0, north], [west, north], [west, notch], [x1, notch], [x1, south], [x0, south]];
  const opening: Plan = [[-40.32, -16.436], [-40.32, -11.943], [-31.422, -11.943], [-31.422, -16.436]];
  main.slab(m.cream, outer, gallery - .377, .377, [opening]);
  main.tile(m.black, (x0 + x1) / 2, 0, aisle, x1 - x0, south - north, .509);
  main.tile(m.black, (west + x1) / 2, 0, (north + notch) / 2, west - x1, notch - north, .466);
  main.tile(m.cream, (x0 + x1) / 2, 8.704, aisle, x1 - x0, south - north, .996, true);
  main.tile(m.cream, (west + x1) / 2, 8.704, (north + notch) / 2, west - x1, notch - north, 1, true);
  // A door at mezzanine level leads south around the atrium to the musicians.
  main.box(m.mould, west - .101, (ceiling + 8.702) / 2, -10.872, .197, ceiling - 8.702, 1.275);
  main.box(m.mould, west - .119, 4.367, -10.872, .209, 1.116, 1.189);
  const door = main.at(west - .112, gallery, -10.91, pi / 2);
  door.box(m.cream, 0, 3.148, 0, 1.16, .921, .204);
  for (const s of sides) {
    door.box(m.ash, s * .517, 1.382, 0, .096, 2.784, .302);
    door.box(m.gold, s * .484, 1.37, 0, .029, 2.738, .338);
    const light = door.at(0, 2.768, .122 * s, s === 1 ? 0 : pi);
    light.sheet(m.honey, 0, .236, 0, 1.032, .448);
    rim(light.at(0, .235, .014), m.bronze, 1.162, .568, .066, .076);
    for (let k = -3; k <= 3; k++)
      light.bar(m.gold, [0, .01, .025], [.163 * k, .463, .025], .022);
    light.box(m.ash, 0, .546, .019, 1.212, .097, .121);
  }
  for (const x of [-38.66, -33.24]) {
    for (const s of sides) {
      const shade = main.at(x, gallery + 1.93, s === 1 ? south - .075 : north + .075, s === 1 ? pi : 0);
      shade.box(m.bronze, 0, 0, .025, .295, 1.354, .073);
      shade.box(m.opal, 0, 0, .115, .198, 1.142, .153);
      for (const j of sides) shade.box(m.gold, 0, j * .579, .122, .243, .063, .186);
      h.lamps.push(shade.point(0, 0, .37));
    }
  }
  for (const [x, z, w] of [[(x0 + west) / 2, north, west - x0], [(x0 + x1) / 2, south, x1 - x0],
    [(west + x1) / 2, notch, west - x1]]) main.box(m.cream, x, 4.352, z, w, 8.745, .132);
  main.box(m.cream, x1, 4.352, (south + notch) / 2, .141, 8.731, south - notch);
  for (let j = 0; j < 4; j++) {
    const [a, b] = opening[j], [c, d] = opening[(j + 1) % 4];
    const w = Math.hypot(c - a, d - b);
    const f = main.at((a+c)/2, gallery, (b+d)/2, Math.atan2(d - b, c - a));
    f.box(m.mould, 0, .469, .062, w + .063, .946, .184);
    f.box(m.gold, 0, .978, .063, w + .068, .072, .249);
    for (const y of [-.317, -.087]) f.box(m.column, 0, y, 0, w, .077, .193);
    const n = Math.round(w / 1.223);
    for (let k = 0; k < n; k++) {
      const x = w * ((k + .5) / n - .5);
      rim(f.at(x, .459, -.039), m.column, w / n - .181, .653, .036, .054);
    }
  }
  for (const s of sides) {
    const f = main.at(-35.959, 0, aisle + s * 2.772, s < 0 ? 0 : pi);
    f.tile(m.gold, 0, .008, 0, 10.308, .127);
    for (let k = -33; k <= 33; k++) f.tile(k % 2 ? m.black : m.china, .153 * k, .013, 0, .073, .083);
    main.tile(m.gold, -35.959 + s * 5.177, .008, aisle, .088, 5.634);
    for (const x of [-40.649, -31.207]) {
      main.box(m.column, x, 2.374, aisle + 3.1 * s, .432, 4.756, .661);
      for (let j = -2; j <= 2; j++) main.box(m.mould, x + .083 * j, 2.297, aisle + 2.764 * s, .038, 4.418, .043);
    }
  }
  main.box(m.opal, -35.863, 8.662, aisle, 6.597, .104, 2.638);
  brassChandelier(h);
  hearth(h);
  desk(h);
}
