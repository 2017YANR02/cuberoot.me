import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { tankPlot } from './space-shanghai-xuhui26-tank';
import type { Vec3 } from './space-state';
import { tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { deg, drums, mix, polar3, tankWays } from './space-xuhui-survey';

// OPEN's single operable roof light and the old ribbed gallery stay open.
// Three radial access runs and the gallery in the axon and built view:
// https://www.openarch.com/sites/default/files/pdf/2019-12/2019_07_AJ.pdf#page=4
// https://www.gooood.cn/tank-shanghai-china-by-open-architecture.htm
// Fold depths and brackets are estimates fitted to the existing shell,
// parked cover and runners in space-xuhui-roofs and west-oil-craft.
const { x, z, eave, rise, r } = drums[2];
const crown = eave + rise;
const radius = (r * r + rise * rise) / (2 * rise);
const skin = (s: number) => crown - radius + Math.sqrt(radius * radius - s * s);
const guideAngle = 27 * deg;

function curb(p: Plot) {
  // The original 96-sided cap has top and bottom faces but no inner
  // return. Join those exact edges without narrowing the clear aperture.
  p.lathe('zinc', x, z, [[1.26, crown + .202], [1.26, crown + .118]], 96);
  // Clip the outer edge against the inside faces of the guide posts.
  // The apron can then turn down onto the roof without open sector ends.
  for (const fold of [false, true]) {
    p.patch('zinc', 80, 1, (u, v) => {
      const angle = tau * u;
      const outer = 1.51 / Math.max(1.51 / 1.84, Math.abs(Math.sin(angle + guideAngle)));
      const top = skin(outer) + .032;
      return fold
        ? polar3(x, z, outer, angle, mix(top - .044, top, v))
        : polar3(x, z, mix(outer, 1.486, v), angle, mix(top, crown + .068, v));
    });
  }
}

// Bed the four sides of each shoe into the triangulated shell. Its
// underside is entirely concealed, even in the outermost, steepest bay.
function shoe(p: Plot, at: Face, u: number, v: number, w: number, d: number) {
  const corner = (a: number, b: number) => at(a, skin(Math.hypot(a, b)) + .035, b);
  const plate = [corner(u - w, v - d), corner(u - w, v + d),
    corner(u + w, v + d), corner(u + w, v - d)] as const;
  const lower = plate.map(([a, h, b]): Vec3 => [a, h - .047, b]);
  p.quad('zinc', ...plate);
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4;
    p.quad('zinc', plate[j], lower[j], lower[k], plate[k]);
  }
}

function railSeats(p: Plot) {
  const at = localFace(x, z, guideAngle);
  for (const side of [-1, 1]) {
    const u = side * 1.58;
    for (let i = 0; i < 7; i++) {
      const v = i - 1.45;
      const foot = skin(Math.hypot(u, v));
      // Offset the sole outwards to clear the apron. The longer posts
      // beneath the parked shutter need deeper outboard knees.
      shoe(p, at, u + side * .033, v, .095, .134);
      p.box('chalk', ...at(u + side * .046, crown + .14, v), .245, .032, .244, guideAngle);
      p.beam('zinc', at(u + side * .043, (foot + crown + .088) / 2, v),
        at(u + side * .142, crown + .133, v), .117, 4, .025);
      p.box('zinc', ...at(u + side * .114, crown + .166, v), .039, .021, .039, guideAngle + Math.PI / 4);
    }
  }
}

function accessShoes(p: Plot) {
  // The struts in tankRoof start 15 mm above the theoretical sphere.
  const station = (i: number) => mix(2.28, r - .42, i / 12);
  for (const angle of [33, 148, 265]) {
    const at = localFace(x, z, -angle * deg);
    for (const u of [-.285, .285]) {
      for (let i = 0; i < 12; i += 2) shoe(p, at, u, station(i), .076, .109);
      // Members leaves the ends of the two hollow side rails open.
      // Recess each plate 1 mm along the chord with a 0.5 mm overlap
      // around the section to absorb the GLB origin's sub-mm rounding.
      for (const i of [0, 12]) {
        const v = station(i), w = station(i === 0 ? 1 : 11);
        const slope = (skin(w) - skin(v)) / (w - v);
        const direction = i === 0 ? 1 : -1, scale = Math.hypot(1, slope);
        const h = .0465 / scale, dx = direction * .0225, inset = direction * .001 / scale;
        const end = (a: number, b: number) => at(u + a, skin(v) + .13 + b + inset * slope, v + inset - b * slope);
        p.quad('zinc', end(-dx, -h), end(-dx, h), end(dx, h), end(dx, -h));
      }
    }
  }
}

function trimmers(p: Plot) {
  // 12 main ribs out of 60 have deeper lower flanges. Follow the chord
  // of their first bay, not the tangent to the curved outer sheet.
  const soffit = (s: number) => skin(s) - .178 - .134 - .0095;
  const slope = (soffit(2.79) - soffit(1.61)) / (2.79 - 1.61);
  const lip = crown - .571;
  p.lathe('zinc', x, z, [[1.556, lip], [1.576, lip - .024], [1.69, lip - .024],
    [1.713, lip + .037], [1.638, lip + .053]], 60);
  const high = (s: number) => soffit(1.61) + (s - 1.61) * slope + .003;
  for (let i = 0; i < 12; i++) {
    const at = localFace(x, z, -i * tau / 12);
    const web = (u: number): [Vec3, Vec3, Vec3, Vec3] => [
      at(u, lip + .013, 1.701), at(u, high(1.701), 1.701),
      at(u, high(2.28), 2.28), at(u, high(2.28) - .026, 2.28),
    ];
    const [a, b, c, d] = web(.023), [e, f, g, h] = web(-.023);
    p.quad('chalk', a, b, c, d);
    p.quad('chalk', h, g, f, e);
    p.quad('zinc', d, c, g, h);
    p.quad('zinc', e, f, b, a);
    p.quad('chalk', a, d, h, e);
  }
}

export const xuhuiThirdOculus: ShanghaiSite = {
  key: 'xuhuiThirdOculus', ways: [], requires: tankWays,
  build: tankPlot('TANK 3 oculus flashing and rib seats', [x, z], p => {
    curb(p);
    railSeats(p);
    accessShoes(p);
    trimmers(p);
  }),
};
