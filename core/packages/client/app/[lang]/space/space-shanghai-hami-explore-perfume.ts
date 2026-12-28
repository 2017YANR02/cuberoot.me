import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { spray, stock } from './space-shanghai-hami-explore-craft';

// Olivier-toned leaves and separated orchid petals, arranged around
// tapering branches. No textured planes cross the sampling tables.
export function flowers(k: Studio, x: number, y: number, z: number, scale: number) {
  const { m, turn } = k;
  const s = scale, h = .291 * s;
  turn(m.piano, x, y, z, [[.082*s,0],[.117*s,h*.23],[.131*s,h*.42],
    [.097*s,h*.68],[.071*s,h*.92],[.078*s,h],[.063*s,h],[.057*s,h*.837]], 1, 12);
  k.disc(m.wenge, x, y + h * .82, z, .064 * s, .012, .064 * s, 1, 10);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.39996, reach = s * (.226 + .159 * Math.sin(i * 2.23));
    const px = x + reach * Math.cos(a), pz = z + reach * Math.sin(a);
    const py = y + h + s * (.343 + .128 * Math.cos(i * 1.81));
    spray(k, [x, y + .79 * h, z], [px, py, pz], .103 * s, a, i % 3 === 0);
    if (i % 3 === 0) spray(k, [px, py, pz], [px + .137*s, py + .359*s, pz - .047*s], .063*s, a, true);
    if (i % 2 === 1) k.place(px, py - .018 * s, pz, a, () => {
      for (let j = 0; j < 5; ++j) {
        const angle = j * (pi * 2 / 5);
        const petal = new THREE.IcosahedronGeometry(1).scale(.049*s, .077*s, .026*s);
        petal.translate(0,.052*s,0).rotateX(.33).rotateZ(angle);
        k.add(m.silk, petal);
      }
      k.add(m.gold, new THREE.IcosahedronGeometry(.018 * s), 0, 0, .025 * s);
    });
  }
}

function bottle(k: Studio, x: number, y: number, z: number, i: number) {
  const { m, disc } = k;
  const cap = [m.piano, m.olive, m.grey, m.silk, m.washed, m.gold, m.silk, m.washed][i % 8];
  disc(m.crystal, x, y + .048, z, .041, .096, .041, .96, 10);
  disc(m.washed, x, y + .107, z, .019, .024, .019, .96, 8);
  const plug = new THREE.IcosahedronGeometry(1).scale(.044, .041, .044);
  k.add(cap, plug, x, y + .141, z);
  stock(k, m.silk, x, y + .048, z + .039, .052, .053, .004);
  stock(k, m.walnut, x, y + .054, z + .0416, .025, .003, .001);
}

// Two shallow arcs of stone blocks carry the different notes. Open ends
// face one another across the narrow part of the original round table.
// https://ak-d.tripcdn.com/images/1mi3n12000dc15m17F177_W_640_0_R5_Q80.jpg?proc=source%2Ftrip
function arc(k: Studio, r: number, y: number, height: number, span: number) {
  const { m } = k;
  const start = pi / 2 - span;
  const form = new THREE.Shape();
  form.absarc(0, 0, r, start, pi / 2 + span, false);
  form.absarc(0, 0, r - .148, pi / 2 + span, start, true);
  form.closePath();
  const geo = new THREE.ExtrudeGeometry(form, { depth: height, bevelEnabled: false, curveSegments: 12 });
  k.add(m.smoke, geo.rotateX(-pi / 2).rotateY(pi), 0, y, 0);
}

export function trialTable(k: Studio) {
  const { m, place } = k;
  place(-.087, 0, -5.157, .056, () => {
    const h = .857;
    for (let i = 0; i < 6; ++i) {
      const angle = pi * i / 3;
      place(0, 0, 0, angle, () => {
        stock(k, m.piano, 0, .409, .725, .033, .819, .032);
        k.rod(m.piano, [0,.125,.725], [.626,.779,.365], .014, .013, false);
        k.rod(m.piano, [0,.14,.725], [0,.14,.118], .021, .018, false);
      });
    }
    k.disc(m.piano, 0, .814, 0, .884, .035, .884, 1, 39);
    k.disc(m.wenge, 0, h - .019, 0, 1.083, .038, 1.083, 1, 53);
    flowers(k, -.012, h, .014, 1.112);
    for (const side of both) place(0, 0, 0, side < 0 ? pi : 0, () => {
      const span = side > 0 ? 1.174 : 1.063;
      arc(k, .718, h, .127, span);
      arc(k, .879, h, .058, span);
      for (let i = 0; i < 10; ++i) {
        const a = span * (i - 4.5) / 5;
        place(0, h, 0, a, () => {
          bottle(k, 0, .127, .649, i + (side > 0 ? 0 : 3));
          k.turn(m.silk, 0, .058, .765, [[.03,0],[.033,.023],[.024,.074],[.014,.092],[.004,.099]], 1, 7);
          stock(k, m.silk, 0, .059, .839, .085, .002, .052);
          stock(k, m.piano, 0, .013, .915, .087, .026, .063);
          stock(k, m.plaster, 0, .029, .919, .082, .006, .061);
        });
      }
    });
  });
}

// One paired row of clear bell covers, white scent stones and coloured
// jars. Open-bottom glass is supported on a separate foot, with no glass
// on the walking line and no opaque box hidden under the tabletop.
// https://ak-d.tripcdn.com/images/1mi3r12000dc15yuzA3EB_W_640_0_R5_Q80.jpg?proc=source%2Ftrip
function cloches(k: Studio) {
  const { m, turn, disc } = k;
  for (let i = 0; i < 8; ++i) {
    const x = (i - 3.5) * .285;
    const notes = [m.olive, m.ochre, m.ruby, m.piano, m.washed, m.shell, m.olive, m.walnut];
    disc(m.washed, x, .008, .406, .09, .016, .09, 1, 12);
    turn(m.silk, x, .016, .406, [[.046,0],[.041,.053],[.028,.102],[.011,.116],[.003,.12]], .93, 8);
    turn(m.glass, x, .016, .406, [[.088,0],[.083,.054],[.066,.128],[.035,.183],[.011,.192],[.003,.194]], 1, 11);
    stock(k, m.silk, x, .001, .548, .107, .002, .074);
    const z = .174;
    disc(m.piano, x, .095, z, .092, .017, .092, 1, 10);
    disc(notes[i], x, .172, z, .078, .138, .078, 1, 10);
    stock(k, m.silk, x, .181, z + .079, .084, .098, .006);
    for (const y of [.209, .163, .155]) stock(k, m.grey, x, y, z + .083, .051, .0035, .0018);
    turn(m.glass, x, .102, z, [[.094,0],[.093,.157],[.082,.184],[.057,.208],[.022,.216],[.003,.219]], 1, 10);
    k.add(m.crystal, new THREE.IcosahedronGeometry(.031), x, .333, z);
  }
}

export function island(k: Studio) {
  const { m, place } = k;
  place(-.154, 0, -9.876, pi / 2, () => {
    stock(k, m.wenge, 0, .079, 0, 3.161, .161, 1.076);
    stock(k, m.washed, 0, .484, 0, 3.308, .708, 1.208, .392);
    stock(k, m.piano, 0, .835, 0, 3.416, .032, 1.367);
    stock(k, m.plaster, 0, .872, 0, 3.398, .045, 1.354, .281);
    for (const s of both) {
      for (let i = -1; i <= 1; i++) stock(k, m.walnut, i * .844, .49, s * .605, .006, .644, .004);
      stock(k, m.walnut, 0, .591, s * .606, 3.293, .006, .004);
    }
    stock(k, m.smoke, -.284, .914, 0, 2.429, .041, 1.191, .233);
    stock(k, m.smoke, -.284, .977, 0, 2.429, .088, .572, .236);
    stock(k, m.piano, -.284, 1.127, 0, 2.392, .258, .046, .42);
    place(-.284, .9345, 0, 0, () => cloches(k));
    place(-.284, 1.021, 0, pi, () => {
      for (let i = 0; i < 8; ++i) {
        const x = (i - 3.5) * .285;
        bottle(k, x, 0, .163, i + 4);
        stock(k, m.silk, x, -.083, .417, .168, .008, .093);
      }
    });
    flowers(k, 1.402, .8945, .021, .986);
    const fabric = new THREE.PlaneGeometry(.23, 1, 5, 14);
    const p = fabric.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i) + .5;
      p.setXYZ(i, 1.372 + u + .043 * Math.sin(v * 5.9),
        .903 + .308 * v ** 2 + .02 * Math.sin(11 * v + u * 33) * v, .617 - .583 * v);
    }
    fabric.computeVertexNormals();
    k.add(m.ruby, fabric);
  });
}
