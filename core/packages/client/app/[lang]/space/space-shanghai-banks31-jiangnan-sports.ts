import { DoubleSide } from 'three';
import { front, length, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { tennisCourt, wireNet } from './space-shanghai-tennis';
import type { Vec3 } from './space-state';
import { footing, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { secondHall, sportsAngle, sportsKey, sportsOrigin, tennisHall } from './space-shanghai-banks31-jiangnan-plan';

// The 2022 oblique photographs show two long green halls, the open
// football pitch, the court roofs and the small riverside clubhouse.
// The middle hall is missing from the OSM building layer; its two pink
// rooftop courts are still visible in the imagery above way/793731895.
// https://www.thepaper.cn/newsDetail_forward_21206452
export const sports: ShanghaiSite = {
  key: sportsKey, ways: [1287055056, 1287055057],
  build(lots, material) {
    const k = yard('Expo Huangpu Sports Park', sportsOrigin, lots, material);
    const { plan, build } = k.axes([0, 0], [Math.cos(sportsAngle), Math.sin(sportsAngle)]);
    const { g, box, paint, foundation } = k;
    const wall = paint('Planted facades', 0x507438, .015, .922, .061);
    const lawn = paint('Roof turf', 0x42714e, .012, .855, .092);
    const dark = paint('Blackened steel', 0x273139, .481, .408, .043);
    const glass = paint('Court glass', 0x3a5362, .337, .211, .103, 'glass');
    const cream = paint('Membrane and lines', 0xe9e8dc, .084, .664, .154);
    const paving = paint('Stone forecourt', 0xaba8a1, .063, .742, .082, 'promenade');
    const pink = paint('Pink acrylic', 0xad6980, .012, .818, .123);
    const blue = paint('Blue acrylic', 0x3a719b, .012, .83, .128);
    const ochre = paint('Ochre terracotta', 0xaf7241, .052, .761, .073, 'cladding');
    const metal = paint('Galvanised framing', 0x8e9996, .446, .476, .087);
    const light = paint('Court lights', 0xfff8de, .083, .338, 1.388);
    const wire = paint('Fencing', 0x354044, .123, .709, .094);
    bedding(wall.material);
    wireNet(wire.material);
    const court = (x: number, z: number, base: number, roof = false) =>
      tennisCourt(g, localFace(x, z, roof ? -Math.PI / 2 : 0), base, {
        net: wire.material, posts: dark.material, white: cream.material,
        green: roof ? paving.material : lawn.material, blue: roof ? pink.material : blue.material,
        lamps: light.material, bench: metal.material,
      });

    const apron: Plan = [[-7.1, -4.17], [83.19, -4.32], [83.17, 59.34], [102.07, 79.36],
      [101.33, 130.1], [70.14, 132.76], [-3.18, 129.81]];
    g.extrude({ points: apron }, footing, -.032 - footing, paving.material);
    for (let i = 0; i < 10; i++) box(metal, 82.64, -.013, 31.35 + i * 2.437, 4.287, .027, .485);

    function gym(id: number, footprint: Plan, h: number) {
      const club = id === 1287055057;
      g.extrude({ points: footprint }, footing, h - footing, wall.material);
      sides(footprint, (a, b, i, span) => {
        const f = front(a, b), wide = span > 55, west = i === 3;
        const entries = i === 1 || (!club && (i === 2 || (i === 0 && id !== 1287055056)));
        box(dark, 0, .368, .053, span + .093, .962, .284, f);
        box(paving, 0, .877, .064, span + .11, .163, .304, f);
        for (const side of signs) {
          const x = (span / 2 - .768) * side;
          box(ochre, x, h / 2, .077, 1.738, h, .284, f);
          box(metal, x, h + .107, .131, 1.816, .265, .351, f);
        }
        box(cream, 0, h - .089, .146, span + .111, .258, .421, f);
        box(metal, 0, h + .072, -.11, span + .214, .113, 1.008, f);
        const n = wide ? 16 : 6;
        const pitch = (span - 4.174) / n;
        for (let j = 0; j < n; j++) {
          const u = pitch * (j + .5 - n / 2);
          const central = entries && Math.abs(u) < (wide ? 2 : 1.5) * pitch;
          const w = central ? pitch - .073 : pitch * (west ? .539 : .6);
          const bottom = central ? .188 : 1.267;
          const top = h - (west ? 1.324 : 1.683);
          box(dark, u, (bottom + top) / 2, .021, w + .184, top - bottom + .213, .146, f);
          sheet(glass, f, bottom, top, u - w / 2, u + w / 2, .106, j, 0, j + 1, club ? 2 : 3);
          for (let p = 1; p < 3; p++) box(metal, u, bottom + p * (top - bottom) / 3,
            .154, w + .017, .109, .111, f);
          box(dark, u, (bottom + top) / 2, .141, .073, top - bottom, .128, f);
          if (central) {
            for (const s of signs) box(metal, u + s * .152, 1.306, .287, .059, .782, .136, f);
          } else if (wide && j % 4 === 2) {
            // Removable banners are represented by colour fields alone.
            box(ochre, u + .71 * pitch, h * .608, .206, 1.349, h * .641, .139, f);
            box(cream, u + .71 * pitch, h * .487, .295, .782, .181, .051, f);
          }
        }
        if (!entries) return;
        const width = (wide ? 4 : 2) * pitch + .63;
        box(dark, 0, 3.649, 1.44, width, .322, 2.931, f);
        box(cream, 0, 3.714, 2.951, width + .128, .231, .222, f);
        box(light, 0, 3.46, 2.77, width - .302, .051, .134, f);
        foundation(paving, 0, .186, 1.416, width + .537, 2.871, f);
        foundation(paving, 0, .081, 3.011, width + .91, .437, f);
        for (let j = 0; j <= 4; j++) {
          const u = (width - .39) * (j / 4 - .5);
          dark.strut(f(u, 3.539, 2.783), f(u, 5.116, .147), .098);
        }
      });
    }

    const first = plan(1287055056), last = plan(1287055057);
    if (first.length !== 4 || last.length !== 4 || length(first[0], first[1]) < 76)
      throw new Error('Changed sports hall footprint');
    const h = 11.978;
    gym(1287055056, first, h);
    gym(793731895, tennisHall(), secondHall.h);
    gym(1287055057, last, 8.547);

    // A grid of smaller green courts occupies the north roof. Fit the
    // markings and the low divider nets to its own observed proportions.
    box(lawn, 38.512, h + .091, 12.81, 66.38, .219, 24.12);
    for (const s of signs) {
      const z = 12.8 + s * 5.641;
      for (let i = 0; i < 4; i++) {
        const x = 15.584 + i * 15.409;
        box(lawn, x, h + .249, z, 14.156, .118, 8.942);
        for (const a of signs) {
          box(cream, x + a * 6.685, h + .318, z, .053, .039, 6.098);
          box(cream, x, h + .318, z + a * 3.045, 13.34, .037, .052);
          box(cream, x + a * 1.983, h + .318, z, .051, .041, 6.09);
          box(dark, x, h + 1.072, z + a * 3.143, .096, 1.522, .08);
        }
        const f: Face = localFace(x, z, Math.PI / 2);
        sheet(wire, f, h + 1.089, h + 1.827, -3.114, 3.114, 0, 0, 0, 6.228, .738);
        box(cream, x, h + 1.831, z, .064, .054, 6.36);
      }
    }
    sides(first, (a, b, _i, w) => {
      const f = front(a, b);
      sheet(wire, f, h + .131, h + 3.584, -w / 2, w / 2, -.648, 0, 0, w, 3.453);
      box(dark, 0, h + 3.62, -.648, w, .087, .092, f);
      const n = Math.round(w / 3.502);
      for (let j = 0; j < n; j++) box(dark, w * (j / n - .5), h + 1.824, -.648, .084, 3.655, .083, f);
    });
    box(paving, 3.197, h + 1.507, 12.44, 4.171, 3.124, 14.54);
    box(cream, 3.197, h + 3.108, 12.44, 4.452, .203, 14.9);

    const clubFace = front(last[2], last[3]);
    box(lawn, 0, 8.659, -16.77, 21.98, .307, 31.68, clubFace);
    box(blue, -4.41, 8.92, -6.48, 8.37, .251, 8.946, clubFace);
    for (const s of signs) {
      box(cream, 11.288 * s, 8.82, -16.78, .189, .631, 32.74, clubFace);
      box(dark, 11.291 * s, 9.623, -16.78, .08, .088, 32.871, clubFace);
      for (let i = 0; i < 9; i++) box(dark, 11.291 * s, 9.281, -1 + i * -3.934, .083, .815, .086, clubFace);
    }
    box(paving, 3.71, 9.704, -27.12, 10.472, 2.021, 7.52, clubFace);
    box(metal, 3.71, 10.716, -27.12, 10.668, .157, 7.674, clubFace);
    for (let i = 0; i < 4; i++) box(dark, .236 + 2.329 * i, 11.042, -27.12, 1.71, .567, 3.712, clubFace);

    for (const x of [21.535, 58.619]) court(x, 68.41, secondHall.h + .017, true);
    for (const x of [15.161, 35.377, 55.61]) court(x, 103.791, -.057);
    // One blue court has a high, open-ended white tensile canopy with
    // curved transverse trusses and a clear line over both baselines.
    const roof = (i: number, z: number, dy = 0): Vec3 => {
      const u = i / 6 - 1;
      return [55.61 + u * 9.223, 5.621 + 2.425 * (1 - u * u) + dy, z];
    };
    cream.material.side = DoubleSide;
    for (let i = 0; i < 12; i++) {
      cream.quad(roof(i, 85.119), roof(i, 122.36), roof(i + 1, 122.36), roof(i + 1, 85.119));
      for (const z of [85.122, 94.432, 103.742, 113.052, 122.362]) {
        metal.strut(roof(i, z), roof(i + 1, z), .128);
        metal.strut(roof(i, z, -.37), roof(i + 1, z, -.37), .113);
        metal.strut(roof(i, z, i % 2 ? -.37 : 0), roof(i + 1, z, i % 2 ? 0 : -.37), .074);
      }
    }
    for (const s of signs) {
      const x = 55.61 + s * 9.192;
      for (let i = 0; i <= 4; i++) {
        const z = 85.122 + 9.31 * i;
        box(metal, x, 2.821, z, .173, 5.729, .191);
      }
      box(metal, x, 5.56, 103.757, .194, .184, 37.376);
    }
    return build();
  },
};
