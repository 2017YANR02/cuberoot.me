import { length, localFace, offsetPoint, type Face } from './space-shanghai-block';
import { level, pair, seq, terrace, workshop, type Hotel, type Mat } from './space-shanghai-bund-hyatt-kit';
import { wingPlan, type Wing } from './space-shanghai-bund-hyatt-towers';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Huangpu Road 199. Reuse the two original tower surveys and keep the
// projecting bays, occupied round ends, balcony doors and sign unobstructed.
// https://www.shhk.gov.cn/xwzx/002008/002008040/20241024/c1d877bd-2c7e-47ae-9125-03b44b0eeb43.html
const plantFloor = 12;

// The four flat zinc courses in the base export form the backs of the
// ventilation blades. Miter the projecting edges through the rounded tip.
function vents({ m, quad }: Hotel, wing: Wing, tip: boolean) {
  const path = tip ? wing.arc : wing.bank;
  const spans = path.length - (tip ? 1 : 3);
  const open = (i: number) => i >= 0 && i < spans && (!tip || i % 4 !== 2);
  const edge = path.map((_, i) => offsetPoint(path, i, wing.side * .216));
  const root = path.map((_, i) => offsetPoint(path, i, wing.side * .019));
  for (let j = 0; j < spans; j++) {
    if (!open(j)) continue;
    const left = wing.west ? j + 1 : j, right = wing.west ? j : j + 1;
    for (const k of seq(4)) {
      const y = level(plantFloor) + .37 + k * .761;
      const section = (i: number): Vec3[] => [
        [root[i][0], y + .321, root[i][1]],
        [edge[i][0], y + .17, edge[i][1]],
        [edge[i][0], y + .086, edge[i][1]],
        [root[i][0], y + .04, root[i][1]],
      ];
      const a = section(left), b = section(right);
      quad(m.pale, a[1], b[1], b[0], a[0]);
      quad(m.gold, a[2], b[2], b[1], a[1]);
      quad(m.zinc, a[3], b[3], b[2], a[2]);
      if (!open(j + wing.side)) quad(m.zinc, b[0], b[1], b[2], b[3]);
      if (!open(j - wing.side)) quad(m.zinc, a[3], a[2], a[1], a[0]);
    }
  }
}

// iGuzzini, incontroluce 18, pp. 34–35. Individual Glim Cube units with
// four orthogonal satin tubes. A static, subdued phase of that installation
// is estimated here. No extra point lights or animated building texture.
function fixture({ face, quad, m }: Hotel, f: Face, wall: Face, floor: number, light: Mat) {
  const y = level(floor) + .028;
  face(f, 0, y - .055, y + .055, .11, .246, m.zinc);
  // The hub sits on the projecting mullion. Seat each horizontal tube on
  // its own chord of the wall, not the tangent that carries the hub.
  for (const sign of pair) {
    for (const vertical of [false, true]) {
      const p = (r: number, t: number, d: number) => vertical
        ? f(-sign * t, y + sign * r, d)
        : f(sign * r, y + sign * t, d);
      const end = (t: number, ridge: number) => vertical
        ? p(.591, t, .154 + ridge)
        : wall(sign * .662, y + sign * t, .034 + ridge);
      quad(m.pale, p(.055, -.055, .246), p(.055, -.055, .175), p(.055, .055, .175), p(.055, .055, .246));
      const a = p(.049, -.036, .192), b = p(.049, 0, .233), c = p(.049, .036, .192);
      const d = end(-.023, 0), e = end(0, .022), g = end(.023, 0);
      quad(light, a, d, e, b);
      quad(light, b, e, g, c);
      quad(m.zinc, c, g, d, a);
    }
  }
}

function casements(site: Hotel, wing: Wing, light: Mat) {
  const { m, quad } = site;
  const lo = level(0), hi = terrace;
  for (let j = 2; j < wing.bank.length - 3; j += 2) {
    const a = wing.bank[j], before = wing.bank[j - 1], after = wing.bank[j + 1];
    const f = localFace(a[0], a[1], Math.atan2(wing.side * (after[1] - before[1]), wing.side * (after[0] - before[0])));
    const inFace = wing.outside(before, a), outFace = wing.outside(a, after);
    const left = wing.side * length(before, a) / 2, right = -wing.side * length(a, after) / 2;
    const wall: Face = (x, y, d) => x * wing.side < 0 ? inFace(x + left, y, d) : outFace(x + right, y, d);
    const strip = (x: number, d: number, x1: number, d1: number, mat: Mat) => {
      quad(mat, f(x, lo, d), f(x1, lo, d1), f(x1, hi, d1), f(x, hi, d));
    };
    strip(-.044, .045, -.069, .179, m.zinc);
    strip(-.069, .179, .069, .179, m.pale);
    strip(.069, .179, .044, .045, m.zinc);
    for (const sign of pair) {
      const y = sign > 0 ? hi : lo;
      quad(m.zinc, f(-sign * .069, y, .179), f(sign * .069, y, .179), f(sign * .044, y, .045), f(-sign * .044, y, .045));
    }
    // Leave the louvred floor and the stepped-back loggia free.
    const phase = wing.west ? wing.bank.length - 1 - j : j;
    const attach = (n: number) => fixture(site, f, wall, n, (n + phase) % 5 < 3 ? light : m.pale);
    for (let n = 1; n < plantFloor; n += 2) attach(n);
    for (let n = plantFloor + 2; n < 29; n += 2) attach(n);
  }
}

export const hyatt26: ShanghaiSite = {
  key: 'north26Hyatt', ways: [], requires: [189037696, 446937834, 446937836],
  build(lots, material, font) {
    const site = workshop(lots, material, font);
    const light = material(0xaccad3, .14, .4, .68);
    light.name = 'Hyatt | satin light guides';
    site.m.pale.name = 'Hyatt | aluminium mullion faces';
    site.m.zinc.name = 'Hyatt | folded reveals';
    site.m.gold.name = 'Hyatt | brass blade returns';
    for (const side of pair) {
      const wing = wingPlan(site, side);
      vents(site, wing, false);
      vents(site, wing, true);
      casements(site, wing, light);
    }
    const group = site.complete();
    group.name = 'Hyatt on the Bund | ventilated river elevations';
    return group;
  },
};
