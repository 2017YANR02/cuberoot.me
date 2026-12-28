import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { shelf, spray, stock } from './space-shanghai-hami-explore-craft';
import { flowers, island, trialTable } from './space-shanghai-hami-explore-perfume';

// To Summer, S0102. The literary launch installation combined books, a
// freestanding fragrance cabinet, a writing desk and a domestic vanity.
// https://socialbeta.com/article/109436
// https://sghexport.shobserver.com/html/baijiahao/2024/05/03/1313031.html
// https://hk.trip.com/moments/detail/shanghai-2-120258713/
function tableLamp(k: Studio, x: number, y: number, z: number) {
  const { m, disc, turn } = k;
  disc(m.bronze, x, y + .016, z, .065, .031, .065, .926, 12);
  turn(m.bronze, x, y, z, [[.043,.026],[.05,.05],[.024,.081],[.043,.131],[.013,.151],[.011,.259]], 1, 11);
  turn(m.glow, x, y, z, [[.112,.231],[.118,.238],[.067,.345],[.059,.354],[.056,.354],[.059,.339],[.111,.23]], 1, 16);
  disc(m.silk, x, y + .352, z, .058, .008, .059, 1, 13);
  k.add(m.gold, new THREE.IcosahedronGeometry(.013), x, y + .361, z);
}

function entryCabinet(k: Studio) {
  const { m, place, disc } = k;
  // The original shell supplies the enamel cabinet and bottle rows. These
  // hinges, displays and feet share the repositioned cabinet's own datum.
  place(1.46, 2.0485, -3.259, 0, () => {
    for (const s of both) {
      place(s * .722, -.911, .132, -s * .527, () => {
        stock(k, m.silk, 0, 0, .141, .028, 1.814, .312, .443);
        for (const y of [-.903,.903]) stock(k, m.bronze, 0, y, .143, .033, .014, .316);
      });
      stock(k, m.bronze, s * .713, -.912, .137, .024, 1.833, .02);
    }
    tableLamp(k, .457, 0, .004);
    disc(m.washed, -.415, .089, .003, .064, .178, .061, .53, 11);
    for (const s of both) spray(k, [-.415,.117,0], [-.37+.273*s,.51+.134*s,-.041], .066, s * 2, true);
  });
  place(3.858, 0, -2.381, .074, () => {
    disc(m.wenge, 0, .026, 0, .191, .052, .191, 1, 14);
    for (const y of [.119,.511]) k.ring(m.bronze, 0, y, 0, .166, .009, .166, false, 12);
    for (let i = 0; i < 8; ++i) place(0, 0, 0, i * pi / 4, () =>
      stock(k, m.bronze, 0, .282, .163, .012, .466, .012));
    for (const s of both) {
      const x = s * .069;
      k.rod(m.walnut, [x,.036,0], [x,.888,0], .019);
      disc(s < 0 ? m.wenge : m.washed, x, .399, 0, .012, .677, .012, 5.24, 8);
      k.tube(m.walnut, [[x,.878,0],[x,.973,0],[x+.071*s,1.003,0],[x+.118*s,.975,0],[x+.114*s,.924,0]], .013, 9);
      disc(m.bronze, x, .639, 0, .058, .04, .058, 1, 9);
    }
  });
}

function bookRow(k: Studio, x: number, y: number, z: number, count: number, seed: number) {
  const { m } = k;
  const binding = [m.washed,m.silk,m.walnut,m.olive,m.wenge,m.grey,m.shell];
  let edge = x;
  for (let j = 0; j < count; j++) {
    const h = .232 + .051 * Math.sin(j * 2.97 + seed), t = .034 + .012 * Math.cos(j * 5.2 - seed);
    const u = edge + t / 2, a = .011 * Math.cos(j * 11 + seed);
    stock(k, binding[(j * 5 + seed) % binding.length], u, y + h / 2, z + a, t, h, .165);
    stock(k, m.silk, u, y + h, z + a - .003, t - .005, .002, .148);
    if ((j + seed) % 3 !== 0) stock(k, m.gold, u, y + .767 * h, z + a + .0836, t - .003, .009, .003);
    edge += t + .0021;
  }
}

function stack(k: Studio, x: number, y: number, z: number, n: number) {
  for (let i = 0; i < n; ++i) k.place(x, y + .028 * i, z, .145 * Math.sin(i * 11.2 + x), () => {
    const cover = [k.m.walnut, k.m.olive, k.m.washed, k.m.piano][i % 4];
    stock(k, cover, 0, .014, 0, .257, .028, .182);
    stock(k, k.m.silk, .008, .014, .091, .235, .019, .003);
  });
}

// A few large titles use the scene font. The thin pages do not carry
// imitation paragraphs, and none of the source photographs are embedded.
function coverTitle(k: Studio, font: Font, text: string, x: number, y: number, z: number, width: number) {
  const letters = new THREE.ShapeGeometry(font.generateShapes(text, 1), 3);
  letters.computeBoundingBox();
  const bounds = letters.boundingBox!, scale = width / (bounds.max.x - bounds.min.x);
  const c = bounds.getCenter(new THREE.Vector3());
  letters.translate(-c.x, -c.y, 0).scale(scale, scale, 1);
  // A few straight runs in the small capitals have collinear control
  // points. Omit the zero-width slivers before welding at scene scale.
  const p = letters.attributes.position, ix = letters.index!.array;
  const faces: number[] = [];
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i], b = ix[i + 1], c = ix[i + 2];
    const u = p.getX(b) - p.getX(a), v = p.getY(b) - p.getY(a);
    const w = p.getX(c) - p.getX(a), t = p.getY(c) - p.getY(a);
    if (Math.abs(u * t - v * w) > .000004 * Math.hypot(u, v, w, t)) faces.push(a, b, c);
  }
  letters.setIndex(faces);
  k.add(k.m.piano, letters, x, y, z);
}

function writingDesk(k: Studio) {
  const { m } = k;
  k.place(-.087, 0, -7.136, pi, () => {
    for (const s of both) {
      stock(k, m.piano, .932 * s, 1.818, -.243, .031, 3.633, .032);
      stock(k, m.wenge, .927 * s, .389, .316, .053, .793, .048);
      stock(k, m.walnut, .922 * s, .989, -.096, .029, .405, .353);
      stock(k, m.piano, .931 * s, 1.357, -.135, .023, .289, .245);
    }
    stock(k, m.walnut, 0, 1.007, -.224, 1.86, .454, .041, .274);
    stock(k, m.walnut, 0, .795, 0, 2.021, .057, .78, .234);
    for (const s of both) {
      stock(k, m.wenge, s * .428, .724, .189, .841, .091, .361);
      stock(k, m.walnut, s * .428, .725, .372, .832, .079, .023);
      stock(k, m.bronze, s * .428, .74, .392, .128, .012, .021);
    }
    stock(k, m.wenge, 0, 1.203, -.131, 2.064, .032, .397, .31);
    stock(k, m.wenge, 0, 1.503, -.134, 2.061, .026, .371, .31);
    stack(k, .706, 1.516, -.114, 3);
    stack(k, -.603, 1.219, -.142, 2);
    stack(k, .213, .8235, .172, 1);
    flowers(k, -.02, 1.516, -.167, .743);
    stock(k, m.silk, .614, 1.293, -.119, .472, .148, .312);
    stock(k, m.washed, .614, 1.361, -.118, .485, .025, .323);
    for (const s of both) {
      const open = new THREE.PlaneGeometry(.137, .203, 8, 2);
      const p = open.attributes.position;
      for (let i = 0; i < p.count; ++i) {
        const u = p.getX(i) / .137 + .5;
        p.setXYZ(i, p.getX(i) + s * .069, .013 + .018 * Math.sin(u * pi), -p.getY(i));
      }
      open.computeVertexNormals();
      k.add(m.silk, open, -.181, .824, .107);
      stock(k, m.washed, -.181 + s * .068, .829, .107, .14, .011, .21);
    }
    k.place(-.634, .8235, .161, -.139, () => {
      stock(k, m.washed, 0, .006, 0, .353, .012, .223);
      stock(k, m.silk, -.039, .014, .026, .223, .004, .164);
      stock(k, m.walnut, -.011, .022, .049, .185, .009, .013);
      stock(k, m.gold, .088, .022, .049, .023, .006, .006);
    });
    stock(k, m.washed, .554, .831, .108, .128, .016, .093);
    k.turn(m.olive, .554, .839, .108, [[.028,0],[.032,.024],[.019,.056],[.042,.068],[.041,.087],[.009,.105]], 1, 11);
    k.ball(m.olive, .554, .943, .107, .037, .042, .037, 6);
  });
}

function counter(k: Studio) {
  const { m, place } = k;
  place(-3.233, 0, -6.171, -pi / 2, () => {
    stock(k, m.walnut, 0, 1.409, -1.141, 4.131, 2.892, .146, .422);
    stock(k, m.plaster, 0, 3.014, .191, 4.391, 1.216, .24, .41);
    for (const s of both) {
      stock(k, m.walnut, s * 2.032, 1.257, -.474, .095, 2.543, 1.303, .41);
      stock(k, m.plaster, s * 2.111, 1.244, .186, .153, 2.551, .237, .41);
      stock(k, m.wenge, s * 2.001, 1.212, .314, .021, 2.403, .015);
    }
    stock(k, m.wenge, 0, 2.394, .289, 4.04, .019, .056);
    for (const y of [.918,1.431,1.965]) shelf(k, .498, y, -.933, 2.291, .297);
    for (let j = -1; j <= 1; j++) {
      stock(k, m.washed, .481 + .526 * j, 1.578, -.931, .238, .271, .191);
      stock(k, m.gold, .481 + .526 * j, 1.563, -.833, .038, .017, .007);
    }
    stack(k, 1.322, 1.976, -.924, 2);
    bookRow(k, -.529, 1.976, -.918, 7, 12);
    stack(k, .099, 1.976, -.892, 3);
    // A hooked ladder runs on a rod, clear of the sales counter.
    for (const s of both) {
      const x = -1.166 + s * .247;
      k.tube(m.piano, [[x,.011,-.443],[x,1.594,-.847],[x,1.858,-.913],[x,1.917,-1.019],[x,1.82,-1.066]], .017, 10);
    }
    for (let i = 0; i < 6; i++) {
      const y = .239 + i * .262;
      stock(k, m.wenge, -1.166, y, -.437 - .246 * y, .515, .043, .167);
    }
    stack(k, -1.17, 1.3085, -.752, 4);
    stock(k, m.piano, 0, .049, .001, 3.035, .1, .462);
    stock(k, m.plaster, 0, .545, .02, 3.179, .924, .612, .297);
    stock(k, m.washed, 0, .105, .021, 3.202, .039, .659);
    for (const x of [-1.548, -.71, .694, 1.548]) stock(k, m.washed, x, .574, .332, .031, .883, .017);
    stock(k, m.shell, 0, 1.017, .013, 3.246, .03, .677, .278);
    for (const s of both) {
      stock(k, m.bronze, s * .963, 1.035, .002, .582, .009, .394);
      stock(k, m.smoke, s * .963, 1.041, .003, .558, .007, .379);
    }
    k.place(.909, 1.0445, -.021, .116, () => {
      stock(k, m.walnut, 0, .009, 0, .262, .018, .188);
      stock(k, m.silk, .009, .0195, .001, .239, .004, .179);
      stock(k, m.bronze, .033, .027, .019, .151, .009, .01);
    });
  });
}

// The Rockbund location dedicated a section to hand and body care using
// Jingmai teas. The precise shelf position and staging are estimates.
// https://sghexport.shobserver.com/html/baijiahao/2024/05/03/1313031.html
function alpine(k: Studio, font: Font) {
  const {m, disc} = k;
  const colours = [m.smoke, m.olive, m.washed];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .626;
    stock(k, m.walnut, x, 1.405, .149, .49, .026, .248);
    for (const side of both) {
      const u = x + .098 * side;
      disc(colours[i], u, 1.506, .153, .052, .176, .052, .954, 10);
      disc(m.piano, u, 1.602, .153, .026, .025, .026, .925, 8);
      stock(k, m.silk, u, 1.519, .203, .069, .089, .007);
      stock(k, m.walnut, u, 1.533, .207, .041, .004, .002);
      stock(k, m.piano, u, 1.624, .154, .014, .03, .016);
      stock(k, m.piano, u + .019 * side, 1.643, .154, .074, .011, .021);
    }
    const u = .06 + i * .231;
    disc(colours[i], u, .919, .349, .077, .07, .077, .97, 12);
    disc(m.piano, u, .965, .349, .078, .024, .078, .974, 12);
    stock(k, m.silk, u, .922, .424, .087, .038, .005);
  }
  stock(k, m.washed, .286, 1.058, .133, .578, .35, .041);
  coverTitle(k, font, 'ALPINE BOTANICS', .286, 1.142, .155, .396);
}

function cases(k: Studio, font: Font) {
  const { m } = k;
  for (let i = 0; i < 3; ++i) k.place(4.301, 0, -4.428 - i * 2.89, pi / 2, () => {
    stock(k, m.silk, 0, 1.611, -.049, 2.848, 3.219, .096, .37);
    stock(k, m.wenge, 0, .458, .263, 2.826, .811, .526, .411);
    stock(k, m.piano, 0, .863, .267, 2.848, .042, .547, .336);
    for (const x of [-1.423,-.717,0,.718,1.423]) stock(k, m.piano, x, .459, .527, .013, .793, .011);
    for (const x of [-1.428, 1.427]) stock(k, m.piano, x, 1.727, .051, .025, 3.472, .034);
    for (const y of [1.381,1.924,2.62]) shelf(k, 0, y, .139, 2.823, .315);
    if (i !== 1) {
      bookRow(k, -.841, 1.392, .177, 11, i + 6);
      stack(k, .88, 1.392, .16, i + 3);
      for (const x of [-1.1, -.602, .388, .824]) {
        stock(k, m.washed, x, 2.079, .142, .22, .289, .118);
        stock(k, m.gold, x, 2.117, .203, .039, .013, .006);
      }
      for (let j = 0; j < 4; j++) {
        const x = -.476 + .227 * j;
        stock(k, m.silk, x, 1.02, .296, .187, .276, .031);
        if (i === 0 && j < 2) coverTitle(k, font, 'NOSEPAPER', x, 1.128, .314, .173);
      }
    } else {
      bookRow(k, -.337, 1.935, .121, 17, 7);
      alpine(k, font);
      k.turn(m.silk, .886, .884, .363, [[.057,0],[.091,.081],[.069,.119],[.066,.151]], 1, 12);
      k.turn(m.silk, .886, .884, .363, [[.066,.151],[.061,.149],[.063,.105]], 1, 12);
      stock(k, m.plaster, -.509, 1.071, .189, .381, .379, .116);
      coverTitle(k, font, '149', -.509, 1.069, .249, .183);
    }
  });
}

function dressingTable(k: Studio) {
  const { m } = k;
  k.place(-3.788, 0, -9.953, -pi / 2, () => {
    stock(k, m.walnut, 0, .768, 0, 2.315, .066, .697, .283);
    for (const s of both) {
      stock(k, m.wenge, .876 * s, .386, 0, .363, .747, .536);
      for (const y of [.143, .394, .641]) {
        stock(k, m.walnut, .876 * s, y, .288, .349, .223, .044);
        stock(k, m.bronze, .876 * s, y, .334, .112, .013, .052);
      }
      stock(k, m.bronze, s * .436, 1.136, -.142, .024, .663, .027);
    }
    k.ring(m.bronze, 0, 1.419, -.153, .428, .017, .547, true, 33);
    k.add(m.vanity, new THREE.CircleGeometry(.421, 39).scale(1,1.282,1), 0, 1.419, -.153);
    k.add(m.wenge, new THREE.CircleGeometry(.422, 39).scale(1,1.285,1).rotateY(pi), 0, 1.419, -.16);
    tableLamp(k, .784, .801, -.026);
    k.place(-.742, .801, .028, -.183, () => {
      stock(k, m.bronze, 0, .018, 0, .306, .034, .128);
      k.add(m.walnut, new THREE.CylinderGeometry(.14,.14,.089,22).rotateX(pi / 2), 0,.16,0);
      k.add(m.silk, new THREE.CircleGeometry(.121,25), 0,.16,.046);
      k.ring(m.bronze, 0,.16,.05,.124,.006,.124,true,22);
      for (let i = 0; i < 12; ++i) {
        const a = i * pi / 6;
        stock(k, m.walnut, -.101 * Math.sin(a), .16 + .101 * Math.cos(a), .048, .005, .013, .003, 0,0,a);
      }
      k.rod(m.piano, [0,.16,.053], [.073,.194,.053], .006, .005, false);
      k.rod(m.piano, [0,.16,.059], [-.042,.198,.059], .007, .006, false);
    });
    for (const s of both) for (const t of both) stock(k, m.wenge, .163 * s, .214, .811 + t * .131, .041, .43, .043);
    k.box(m.washed, 0, .443, .812, .528, .116, .461, .043);
    k.box(m.walnut, 0, .662, 1.028, .506, .491, .058, .023, .086);
  });
}

export function toSummer(k: Studio, font: Font) {
  entryCabinet(k);
  trialTable(k);
  writingDesk(k);
  island(k);
  counter(k);
  cases(k, font);
  dressingTable(k);
  const { m } = k;
  // The display is a fabric screen, not an opening in the rear facade.
  stock(k, m.silk, 1.323, 1.674, -12.371, 4.341, 2.906, .061, .344);
  for (const x of [-.848,1.321,3.494]) stock(k, m.piano, x, 1.683, -12.321, .026, 2.916, .042);
  for (const y of [.218,3.13]) stock(k, m.piano, 1.326, y, -12.338, 4.369, .032, .065);
  for (const y of [.681,1.119,1.559,2.014,2.437]) shelf(k, -2.787, y, -12.327, 2.729, .379);
  for (const [i, y] of [.692,1.13,1.57,2.025].entries()) {
    bookRow(k, -3.845, y, -12.281, 15 + i, i + 4);
    stack(k, -2.234, y, -12.298, 2 + i);
  }
}
