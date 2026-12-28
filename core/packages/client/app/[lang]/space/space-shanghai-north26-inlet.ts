import { block, localFace, planPoint, roundedPlan, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// West court of Huishan East Marina. The site views and Binjiang night
// panorama support the curved office and pale bands. Use the two original
// stay axes and the existing door and roof sections. All fittings are
// estimated. Leave the forecourt, lower river wing and marina untouched.
// https://mydesignplus.cn/Work_detail.asp?Comid=650&ID=519
// https://www.archina.com/index.php?a=show&g=works&id=7750&m=index

// Turn a profile around a local axis. The ferrules are open only inside
// the existing rod. Pins and bolt heads have capped outer ends.
type Axis = (along: number, u: number, v: number) => Vec3;
function turned(m: Members, axis: Axis, profile: Point[], sides: number, caps = true) {
  const rings = profile.map(([along, r]) => Array.from({ length: sides }, (_, i) => {
    const angle = i * Math.PI * 2 / sides;
    return axis(along, r * Math.cos(angle), r * Math.sin(angle));
  }));
  for (let j = 1; j < rings.length; j++) {
    const a = rings[j - 1], b = rings[j];
    for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides;
      m.quad(a[i], a[k], b[k], b[i]);
    }
  }
  if (caps) {
    const a = rings[0], b = rings[rings.length - 1];
    for (let i = 1; i < sides - 1; i++) {
      m.triangle(a[0], a[i + 1], a[i]);
      m.triangle(b[0], b[i], b[i + 1]);
    }
  }
}

function clevis(at: Face, x: number, upper: boolean, silver: Members, bronze: Members) {
  // Intersect the existing 105 mm stay with the slab underside or the
  // canopy top. The local height and inward direction reverse together.
  const rise = 6.45 - 4.64, run = 4.45 - 1.34, span = Math.hypot(rise, run);
  const y = upper ? 6.72 - .344 : 4.609 + .148 / 2, sign = upper ? -1 : 1;
  const d = 4.45 - (y - 4.64) * run / rise;
  const anchor = (u: number, h: number, back: number) => at(x + u, y + h * sign, d - back * sign);
  solid(bronze, at, [x, y + .018 * sign, d - .058 * sign], [.39, .046, .555]);
  for (const side of [-1, 1]) {
    const cheek = (u: number) => [
      anchor(u, .031, -.132), anchor(u, .031, .246), anchor(u, .132, .338),
      anchor(u, .184, .335), anchor(u, .226, .295), anchor(u, .226, .227),
    ];
    const a = cheek(.074 * side - .014), b = cheek(.074 * side + .014);
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length;
      silver.quad(a[j], a[k], b[k], b[j]);
      if (j > 0 && k) {
        silver.triangle(a[0], a[k], a[j]);
        silver.triangle(b[0], b[j], b[k]);
      }
    }
    for (const z of [-.127, .244]) {
      turned(silver, (t, u, v) => anchor(side * .145 + u, t, z + v),
        [[.038, .022], [.057, .022]], 6);
    }
  }
  const h = .154, back = h * run / rise;
  turned(bronze, (t, u, v) => at(x + t, y + h * sign + u, d - back * sign + v),
    [[-.12, .045], [-.093, .045], [-.088, .033], [.088, .033], [.093, .045], [.12, .045]], 10);
  turned(silver, (t, u, v) => anchor(u, (rise * t - run * v) / span, (run * t + rise * v) / span),
    [[.415, .04], [.415, .071], [.615, .071], [.642, .061], [.642, .04]], 10, false);
}

function entrance(at: Face, silver: Members, bronze: Members, gasket: Members) {
  for (const x of [-4.61, 4.61]) {
    clevis(at, x, true, silver, bronze);
    clevis(at, x, false, silver, bronze);
  }
  // Stop inside the seven existing uprights and below the original
  // head plate. The threshold stays within the 232 mm frame depth.
  for (let j = -3; j < 3; j++) {
    const l = 1.31 * j + .0515, r = 1.31 * (j + 1) - .0515;
    function strip(m: Members, y: number, d: number, h: number, out: number) {
      m.quad(at(l, y, d), at(r, y, d), at(r, h, out), at(l, h, out));
    }
    strip(gasket, .487, .201, .513, .201);
    strip(silver, .513, .201, .568, .201);
    strip(bronze, .568, .201, .603, .007);
    strip(gasket, 3.598, .007, 3.598, .21);
    strip(bronze, 3.598, .21, 3.657, .21);
    strip(silver, 3.657, .21, 3.686, .269);
    for (const side of [-1, 1]) {
      const x = side < 0 ? l : r;
      solid(gasket, at, [x - side * .016, 2.098, .062], [.036, 3.012, .113]);
    }
  }
}

function coping(axis: Face, silver: Members, bronze: Members) {
  // Reuse the 36 original arc-length divisions and the 410 mm parapet.
  // A single shallow cover falls inwards. Fold both edges back into stone.
  const h = 6.72 + 12 * 4.32 + 1.088;
  const rim = (d: number, level: number) =>
    roundedPlan(axis, 27.3 + d, 16.48 + d, 4.48, 36).map(([x, z]): Vec3 => [x, h + level, z]);
  const edges = [rim(-.013, -.054), rim(.055, -.054), rim(.055, .099),
    rim(-.455, .052), rim(-.455, -.063), rim(-.393, -.063)];
  for (let j = 1; j < edges.length; j++) {
    const a = edges[j - 1], b = edges[j], m = j === 2 || j === 3 ? silver : bronze;
    for (let i = 0; i < a.length; i++) {
      const k = (i + 1) % a.length;
      m.quad(a[i], b[i], b[k], a[k]);
    }
  }
}

export const inlet26: ShanghaiSite = {
  // Like huishanInletCourt and bankN04, the surveyed block has no
  // individual way in the local lot table. The basin has its own owner.
  key: 'north26Inlet',
  ways: [],
  requires: [],
  build(lots, material) {
    const { g, finish, group } = block('Huishan curved office fittings', [820, 115], lots, material);
    const silver = new Members(g, finish('brushed aluminium', 0xb2c0c2, .55, .34, .062));
    const bronze = new Members(g, finish('bronze hardware', 0x695c53, .44, .37, .042));
    const gasket = new Members(g, finish('glazing seals', 0x273039, .21, .51, .017));
    const axis = localFace(21, -29.2, .265);
    const [x, z] = planPoint(axis, 0, 15.23);
    entrance(localFace(x, z, .265), silver, bronze, gasket);
    coping(axis, silver, bronze);
    for (const m of [silver, bronze, gasket]) m.flush();
    return group();
  },
};
