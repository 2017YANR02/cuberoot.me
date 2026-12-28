import * as THREE from 'three';
import { type Terrace, pi, sides } from './space-shanghai-bund06-kit';

type Seat = 'ivory' | 'rattan' | 'leather';

// The slatted terrace chairs, leather tub chairs and larger shared table
// have different joinery. Each setting is measured from the diner's edge.
function chair(k: Terrace, style: Seat, x: number, z: number, heading: number) {
  const { place, rod, m, box, solid, strip, tube } = k;
  place(x, 0, z, heading, () => {
    const woven = style === 'rattan', inside = style === 'leather';
    const skin = inside ? m.ochre : woven ? m.walnut : m.silk;
    const legs = inside ? m.wenge : woven ? m.smoke : m.silk;
    for (const a of sides) for (const b of sides) {
      const footX = .218 * a, footZ = .208 * b;
      rod(legs, [footX, .006, footZ], [.164 * a, .413, .168 * b], inside ? .037 : .026, .036, !inside);
      k.disc(inside ? m.gold : m.smoke, footX, .007, footZ, .017, .014, .017, 1, 6);
    }
    solid(legs, 0, .388, 0, .356, .038, .33);
    box(inside || woven ? m.ochre : m.silk, 0, .442, 0, .478, inside ? .105 : .077, .442, .034);
    const depth = inside ? .051 : .022;
    const arc = (u: number, high: boolean, offset = 0): [number, number, number] => {
      const a = (u - .5) * (inside ? 3.32 : 2.64), c = Math.cos(a);
      return [(.248 + offset) * Math.sin(a), high ? .703 + .177 * c : .421 + .026 * c,
        -.029 - (.236 + offset) * c - (high ? .049 : 0)];
    };
    // Outside, concave side, cap and lower edge are separate ribbons.
    if (!woven) {
      strip(skin, 11, (u, high) => arc(1 - u, high, depth / 2));
      strip(skin, 11, (u, high) => arc(u, high, -depth / 2));
      strip(skin, 11, (u, outer) => arc(u, true, outer ? depth / 2 : -depth / 2));
      strip(skin, 11, (u, outer) => arc(1 - u, false, outer ? depth / 2 : -depth / 2));
      for (const s of sides) {
        strip(skin, 1, (u, high) => arc(s < 0 ? 0 : 1, high, s * depth * (u - .5)));
      }
      if (inside) {
        const edge = Array.from({ length: 11 }, (_, i) => arc(i / 10, true, -.024));
        tube(m.walnut, edge, .004, 13);
      }
    } else {
      for (const high of [false, true]) {
        tube(skin, Array.from({ length: 10 }, (_, i) => arc(i / 9, high)), .014, 12);
      }
      for (let i = 0; i <= 12; ++i) {
        const a = arc(i / 12, false), b = arc(i / 12, true);
        rod(i % 4 ? skin : m.smoke, a, b, .012, .017, false);
      }
      tube(m.walnut, Array.from({ length: 10 }, (_, i) => {
        const a = arc(i / 9, false), b = arc(i / 9, true);
        return [a[0], .54 * a[1] + .46 * b[1], (a[2] + b[2]) / 2];
      }), .007, 11);
    }
  });
}

function service(k: Terrace, x: number, z: number, heading: number, interior: boolean, number: number) {
  const { m, solid, place, turn, disc, add } = k;
  place(x, .761, z, heading, () => {
    // Porcelain plate, turned foot, low well and outward-rolled rim.
    disc(m.satin, 0, .005, .197, .09, .01, .09, 1, 16);
    turn(m.satin, 0, 0, .197,
      [[.086, .002], [.121, .018], [.136, .022], [.137, .026], [.119, .024], [.084, .009]], 1, 18);
    const cloth = interior || number % 4 === 0 ? m.petal : m.silk;
    place(0, .012, .197, .051 * Math.cos(number * 8), () => {
      const path = new THREE.Shape().moveTo(-.051, 0).lineTo(.058, 0)
        .lineTo(.037, .014).lineTo(.031, .012).lineTo(-.006, .025)
        .lineTo(-.023, .016).lineTo(-.042, .014).closePath();
      add(cloth, new THREE.ExtrudeGeometry(path, { depth: .173, bevelEnabled: false }), 0, .001, -.0865);
      solid(m.bronze, 0, .023, 0, .085, .005, .019, 0, -.045);
    });
    // Cutlery is offset from the folded linen. One blade and four tines.
    for (const s of sides) solid(m.silver, s * .164, .005, .147, .011, .008, .117);
    solid(m.silver, -.16, .006, .24, .018, .004, .094);
    solid(m.silver, .164, .007, .216, .023, .004, .029);
    for (let q = -1.5; q <= 1.5; ++q) solid(m.silver, .164 + q * .006, .009, .245, .0028, .003, .035);
    k.wineGlass(-.193, .001, .312, interior && number % 3 === 1);
    if (interior || number % 2) {
      disc(m.crystal, .194, .003, .303, .027, .006, .027, 1.07, 10);
      turn(m.glass, .194, 0, .303, [[.029, .005], [.033, .086], [.032, .089]], 1, 10);
    }
  });
}

export function board(k: Terrace, x: number, z: number, angle: number, pairs: number, style: Seat, seed: number) {
  const { m, solid, place, box, rod, disc } = k;
  const w = pairs > 1 ? 1.013 : .808, d = (pairs > 1 ? .799 : .84) * pairs;
  const inside = style === 'leather';
  place(x, 0, z, angle, () => {
    box(inside ? m.walnut : m.oak, 0, .733, 0, w, .056, d, .014);
    solid(m.wenge, 0, .694, 0, w - .078, .029, d - .078);
    if (pairs > 1) {
      for (const s of sides) {
        const p = s * (d / 2 - .368);
        for (const t of sides) rod(m.smoke, [.315 * t, .021, p], [.386 * t, .696, p], .054, .078, false);
        solid(m.smoke, 0, .033, p, .701, .066, .088);
        solid(m.bronze, 0, .065, p, .541, .007, .07);
      }
      solid(m.smoke, 0, .604, 0, .069, .135, d - .684);
    } else {
      disc(m.smoke, 0, .017, 0, .257, .034, .257, .968, 16);
      disc(m.smoke, 0, .365, 0, .057, .664, .057, .78, 10);
      disc(m.bronze, 0, .052, 0, .067, .024, .067, 1, 10);
      disc(m.smoke, 0, .674, 0, .162, .044, .162, 1, 10);
    }
    for (let i = 0; i < pairs; ++i) for (const s of sides) {
      const n = seed + 2 * i + (s > 0 ? 1 : 0), turn = s * pi / 2;
      const u = (i + .5 - pairs / 2) * d / pairs;
      chair(k, style, s * (w / 2 + .218 + .038 * Math.sin(n * 21)), u, turn + .082 * Math.cos(n * 13));
      service(k, s * w / 2, u, turn, inside, n);
    }
    k.lamp(0, .761, pairs > 1 ? -.283 : .063);
    if (inside || pairs > 1) k.bottle(.037, .761, pairs > 1 ? .242 : -.249, .273, m.tea, m.satin);
    if (pairs > 1) {
      for (const s of sides) {
        const along = (d * .5 - .264) * s;
        k.lamp(0, .761, along);
        k.disc(m.plaster, 0, .831, along - s * .162, .058, .14, .058, .739, 12);
        k.herb(0, .896, along - s * .162, .096, 9, seed + s);
      }
    }
  });
}

export function stool(k: Terrace, x: number, z: number, heading: number) {
  const { m, place, box, rod, solid } = k;
  place(x, 0, z, heading, () => {
    box(m.walnut, 0, .735, 0, .423, .061, .395, .021);
    for (const s of sides) {
      for (const t of sides) rod(m.smoke, [.211 * s, .003, .201 * t], [.151 * s, .721, .153 * t], .028);
      solid(m.bronze, 0, .262, .181 * s, .379, .024, .027);
      solid(m.smoke, .189 * s, .244, 0, .022, .023, .377);
      rod(m.smoke, [.166 * s, .704, -.152], [.177 * s, .962, -.209], .025);
    }
    box(m.walnut, 0, .913, -.206, .413, .129, .037, .015, -.195);
  });
}
