import * as THREE from 'three';
import { furniture } from './space-bund-regent-interiors-furniture';
import { samples } from './space-bund-regent-interiors-kit';
import { type Studio, both, ceiling, pi, print, slabTop, trim } from './space-shanghai-shimao-river-home-kit';
import type { Vec3 } from './space-state';

// Bent, upholstered shells of the wing chair beside the curtain wall.
// The two skins and the lip share stations, including at the wing tips.
function wingChair(k: Studio) {
  const { m, place, add, strip, rod, disc } = k;
  place(3.253, 0, .943, .49, () => {
    for (let i = 0; i < 4; i++) place(0, 0, 0, pi * (.24 + i / 2), () => {
      rod(m.silver, [0, .099, 0], [.382, .027, 0], .042, .025, false);
      disc(m.ink, .375, .014, 0, .025, .028, .02, 1, 8);
    });
    disc(m.silver, 0, .213, 0, .031, .301);
    disc(m.wenge, 0, .337, 0, .181, .048, .15);
    function wing(kind: 'seat' | 'back' | 'head') {
      const n = 18, rows = kind === 'back' ? 7 : 5;
      function at(u: number, v: number, inward: boolean): Vec3 {
        const t = (u - .5) * 2, t2 = t * t, side = inward ? .032 : -.032;
        if (kind === 'seat') return [
          t * (.479 - .105 * v - .022 * t2),
          .397 + .078 * v + (.207 - .057 * v) * t2 + side,
          .392 - .69 * v - .061 * t2,
        ];
        const head = kind === 'head';
        return [
          t * (head ? .419 + .047 * v : .318 + .093 * v),
          (head ? 1.017 + .226 * v : .425 + .579 * v) + (.033 + .045 * v) * t2,
          (head ? -.415 + .015 * v : -.252 - .164 * v) + (.112 + .022 * v) * t2 + side,
        ];
      }
      for (const inward of [true, false]) {
        const geo = new THREE.PlaneGeometry(1, 1, n, rows);
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(.5 + p.getX(i) * (inward ? 1 : -1), .5 + p.getY(i), inward));
        geo.computeVertexNormals();
        add(inward ? m.walnut : m.wenge, geo);
      }
      for (const j of [0, 1]) {
        strip(m.wenge, n, (t, high) => at(j ? t : 1 - t, j, high));
        strip(m.wenge, rows, (t, high) => at(j, j ? 1 - t : t, high));
      }
    }
    wing('seat'); wing('back'); wing('head');
    for (const s of both)
      rod(m.silver, [s*.196,.386,-.274], [s*.194,1.118,-.418], .024, .026, false);
    furniture(k).cushion(m.linen, -.019, .649, -.127, .393, .327, .127, -.306, .123, 12);
  });
}

function seating(k: Studio) {
  const { m, place, box, tube, disc, add } = k;
  const { cushion } = furniture(k);
  slabTop(k, m.pearl, 2.35, .014, 3.505, 3.81, 4.07, .013, .225);
  for (const s of both) trim(k, m.linen, 2.35 + s * 1.784, .015, 3.505, .017, .002, 3.88);
  place(.772, .014, 3.526, -pi / 2, () => {
    trim(k, m.wenge, 0, .064, 0, 3.208, .128, .867);
    box(m.boucle, 0, .19, 0, 3.426, .187, 1.006, .071);
    for (let i = 0; i < 3; i++) {
      const u = 1.01 * (i - 1);
      box(m.boucle, u, .362, .091, 1.006, .218, .902, .085);
      box(m.boucle, u, .607, -.38, 1.008, .524, .251, .089, -.093);
      for (const s of both) {
        trim(k, m.linen, u + s * .245, .473, .085, .004, .004, .756);
        trim(k, m.linen, u + s * .245, .633, -.238, .004, .397, .006);
      }
    }
    for (const s of both)
      box(m.boucle, s * 1.62, .495, -.034, .21, .561, .946, .079);
    cushion(m.piano, .948, .645, -.058, .456, .425, .184, -.172, -.241, 14);
    cushion(m.linen, .658, .63, .075, .415, .387, .14, -.27, .148, 12);
    cushion(m.grey, -.38, .649, -.031, .462, .492, .156, -.33, .326, 12);
    // A dark folded throw runs from the seat to the rug at the far arm.
    const points = [[-.174,.511],[.148,.498],[.503,.508],[.571,.479],[.598,.272],[.615,.066],[.659,.027],[.781,.018]];
    const cloth = new THREE.PlaneGeometry(1, 1, 14, 14);
    const p = cloth.getAttribute('position');
    for (let i = 0; i < p.count; ++i) {
      const u = p.getX(i), v = .5 - p.getY(i), t = v * 7;
      const j = Math.min(6, Math.floor(t)), b = t - j;
      const [z0,y0] = points[j], [z1,y1] = points[j + 1];
      const wave = .018 * Math.sin(24*u + 6*v) + .009 * Math.cos(33*u - 5*v);
      p.setXYZ(i, -.947 + .57 * u + .094 * v, y0 + (y1 - y0) * b + wave * (1 - .67 * v),
        z0 + (z1 - z0) * b + wave);
    }
    cloth.computeVertexNormals();
    add(m.wenge, cloth);
  });
  // The floor lamp remains supported between the curtain and sofa.
  disc(m.shale, .432, .034, 1.391, .236, .068, .236, 1, 20);
  tube(m.piano, [[.432,.06,1.391],[.446,1.42,1.406],[.544,1.986,1.517],
    [1.118,2.28,1.918],[2.086,2.301,2.549],[2.661,2.161,2.981]], .016, 22);
  disc(m.piano, 2.661, 2.13, 2.981, .043, .118);
  k.turn(m.piano, 2.661, 1.788, 2.981, [[.334,0],[.313,.309],[.041,.312]], 1, 26);
  disc(m.glow, 2.661, 1.792, 2.981, .326, .008, .326, 1, 26);
  place(.149, 0, 3.512, -pi / 2, () => print(k, 0, 1.617, 0, 1.066, 1.14));
  wingChair(k);
}

function objects(k: Studio) {
  const { m, place, turn, disc, ball } = k;
  const { books, teaCup } = furniture(k);
  // Three stepped blocks line up with the long axis of the sofa.
  for (const [x,z,w,d,h,mtl] of [
    [2.701,2.76,.821,.684,.273,m.wenge],
    [2.663,3.465,.786,.712,.309,m.shell],
    [2.728,4.183,.82,.689,.323,m.walnut],
  ] as const) {
    trim(k, m.piano, x, .046, z, w - .092, .063, d - .09);
    slabTop(k, mtl, x, h + .014, z, w, d, h - .059, .149);
  }
  place(2.67,.287,2.73,.086, () => books(0,0,0,2));
  teaCup(2.466, .323, 3.307);
  turn(m.wenge, 2.835, .323, 3.604,
    [[.077,0],[.096,.022],[.139,.126],[.144,.183],[.109,.242],[.048,.266],[.047,.284],[.038,.286],[.038,.245]],1,16);
  // A twisted ceramic loop, with a real open centre.
  k.tube(m.satin, samples<Vec3>(23,t => [
    2.748 + .071 * Math.sin(2 * pi * t), .515 + .175 * Math.cos(2 * pi * t),
    4.143 + .049 * Math.sin(4 * pi * t),
  ]).slice(0,23), .021, 30, true);
  disc(m.satin, 2.748, .348, 4.143, .073, .022);
  // Flush black television, smoked-oak credenza and keepsakes.
  place(5.08, 0, 3.005, pi / 2, () => {
    trim(k, m.piano, 0, 1.379, .059, 1.901, 1.092, .102);
    trim(k, m.shale, 0, 1.377, .112, 1.872, 1.052, .006);
    trim(k, m.silver, 0, .839, .117, .038, .006, .005);
    trim(k, m.piano, 0, .058, .221, 3.454, .112, .36);
    trim(k, m.wenge, 0, .244, .231, 3.659, .281, .426);
    for (let i = -2; i <= 2; ++i) trim(k, m.wenge, i * .724, .237, .455, .719, .247, .024);
    print(k, -1.322, .577, .083, .298, .39, true);
    turn(m.walnut, 1.38,.385,.25,[[.064,0],[.096,.095],[.087,.155],[.021,.373],[.022,.448],[.017,.448],[.013,.37]],1,13);
    ball(m.shale, -.975, .453, .291, .105,.071,.07, 10);
    trim(k, m.piano, .028,.414,.287, .938,.059,.126);
    trim(k, m.grey, .028,.412,.354, .892,.029,.009);
  });
}

function dining(k: Studio) {
  const { m, place, disc, rod } = k;
  const { diningChair, teaCup } = furniture(k);
  place(2.269, 0, 7.748, 0, () => {
    slabTop(k, m.shell, 0, .762, 0, 2.57, 1.03, .075, .197);
    for (const s of both) {
      disc(m.wenge, s * .809, .343, 0, .172, .686, .356, .906, 15);
      disc(m.gold, s * .809, .046, 0, .173, .035, .358, 1, 15);
      for (const a of both) diningChair(a * .475, .72 * s, s > 0 ? pi : 0, m.grey);
      diningChair(1.492 * s, 0, s < 0 ? -pi / 2 : pi / 2, m.grey);
      teaCup(.532 * s, .763, .258 * s);
    }
    k.turn(m.aqua, 0,.763,0, [[.077,0],[.133,.09],[.081,.135],[.051,.237],[.048,.261],[.04,.258],[.04,.204]],1,16);
    for (const s of both) {
      rod(m.leaf, [0,.969,0], [.126*s,1.215,.026], .005);
      for (const i of [0,1,2]) k.ball(m.ochre, (.088 + .018*i)*s, 1.182+.024*i, .025*Math.cos(i), .036,.031,.028,6);
    }
    trim(k, m.piano, 0, ceiling - .025, 0, .798, .05, .073);
    for (const s of both)
      trim(k, m.piano, .347 * s, 2.296, 0, .014, .677, .014);
    trim(k, m.gold, 0, 1.987, 0, 1.719, .051, .08);
    for (let i = -7; i <= 7; ++i) {
      const h = .219 + .041 * Math.cos(i * .723);
      disc(m.glow, .108 * i, 1.973, 0, .047, h, .052, 1, 8);
      disc(m.gold, .108 * i, 1.973 - h / 2, 0, .049, .016, .05, 1, 8);
    }
  });
  place(2.269, 0, 9.25, pi, () => print(k, 0, 1.486, 0, 1.94, 1.214, true));
}

export function living(k: Studio) {
  seating(k);
  objects(k);
  dining(k);
}
