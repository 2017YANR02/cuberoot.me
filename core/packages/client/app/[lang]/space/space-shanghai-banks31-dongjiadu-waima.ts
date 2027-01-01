import {
  aprons, grade, lundaBeds, lundaWay, waimaAngle, waimaKey, waimaOrigin,
} from './space-shanghai-banks31-dongjiadu-waima-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { between, length, localFace, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, post, rounded, top } from './space-shanghai-raffles-one-kit';

function curb(k: Landscape, path: Plan) {
  const line = k.parallel(path, -.133);
  k.strip(k.paving, line, .232, grade + .022);
  k.strip(k.steel, line, .053, grade + .029, -.163);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    const n = Math.max(1, Math.round(length(a, b) / 2.161));
    for (let j = 1; j < n; j++) {
      const [u, v] = between(a, b, j / n);
      const f = localFace(u, v, Math.atan2(b[1] - a[1], b[0] - a[0]));
      top(k.granite, -.02, .02, -.117, .117, grade + .031, f);
    }
  }
}

function treePit(k: Landscape, [x, z]: Point, height: number) {
  if (!k.clear([x, z], 1.446)) return;
  const f = localFace(x, z, 0);
  loft(k.granite, f, 0, 0, rounded(2.141, 1.791, .323, 2), [[-.084, .978], [.114, 1]]);
  loft(k.steel, f, 0, 0, ellipse(1.609, 1.565, 12), [[.102, .931], [.137, 1]]);
  for (let i = 0; i < 10; i++) {
    const t = localFace(x, z, Math.PI * i / 5);
    top(k.granite, -.046, .046, .364, .713, .148, t);
  }
  k.tree([x, z], height, .124);
  k.crown(k.hedge, x, .396, z, .661, .482);
}

// Large granite squares laid across the car court. Keep the ramp mouth
// clear of the parking strip on Huiguan Wharf Street and of the side door.
function south(k: Landscape) {
  const { granite, paving, steel } = k;
  const path = aprons[0];
  curb(k, path.slice(6));
  k.strip(paving, path.slice(-2), 3.007, grade, -1.987);
  const cross: Plan = [[-5.477, -69.972], [-4.329, -11.128], [-6.04, -7.43]];
  k.strip(paving, cross, 2.13, grade, -1.196);
  const court: Plan = [[-34.371, -33.216], [-13.352, -33.178],
    [-11.692, -29.477], [-11.954, -13.878], [-34.251, -14.241]];
  k.fill(paving, court, grade);
  for (let j = 0; j < 6; j++) {
    const u = -33.118 + j * 3.987;
    top(granite, u - .056, u + .056, -32.386, -14.582, grade + .018);
  }
  for (let j = 0; j < 5; j++) {
    const v = -31.654 + j * 4.073;
    top(granite, -33.899, -12.805, v - .056, v + .056, grade + .018);
  }
  for (const v of [-19.226, -27.423]) {
    const f = localFace(-17.228, v, 0);
    top(steel, -.271, .271, -.351, .351, grade + .032, f);
    for (let i = -2; i <= 2; i++)
      top(granite, -.254, .254, i * .131 - .019, i * .131 + .019, grade + .04, f);
  }
  for (let i = 0; i < 6; i++) {
    const v = -34.729 + 3.083 * i;
    top(paving, -11.285, -7.003, v, v + .082, grade);
    if (i < 5) box(steel, -10.882, .069, v + 1.549, .161, .158, 1.617);
  }
  // The entrance landing on the glass building is already part of its
  // own host. Leave the dark step and the two planted boxes uncovered.
  k.strip(paving, [[-38.293, -11.622], [-37.842, -5.839]], .303, grade);
  k.strip(paving, [[-65.726, -13.864], [-65.726, -7.142]], .303, grade);
  for (const p of [[-66.929, -9.435], [-34.884, -10.21], [-16.52, -8.192],
    [-8.601, -57.202]] as Plan) treePit(k, p, 5.817);
}

function north(k: Landscape) {
  const { granite, paving } = k;
  const main = aprons[1], corner = aprons[2];
  curb(k, main.slice(2));
  curb(k, corner.slice(1));
  k.strip(paving, main.slice(3, 5), 3.69, grade, -2.387);
  k.strip(paving, corner.slice(3, 5), 3.745, grade, -2.367);
  // Midlines of the two existing entrances.
  for (const [u, near, far, half] of [[47.983, -11.221, -4.688, 6.843],
    [105.578, -11.729, -4.701, 4.597]]) {
    top(paving, u - half, u + half, near, far, grade + .014);
    for (const s of [-1, 1]) {
      top(granite, u + s * half - .191, u + s * half + .191, near, far, grade + .029);
      top(granite, u + s * half * .681 - .049, u + s * half * .681 + .049, near, far, grade + .029);
    }
  }
  for (const p of [[15.911, -7.92], [24.833, -7.981], [32.881, -7.794],
    [97.226, -9.687], [114.411, -9.814]] as Plan) treePit(k, p, 6.435);
  const garden: Plan = [[11.74, -26.376], [28.6, -26.376], [28.6, -11.625],
    [25.6, -9.835], [13.455, -9.857], [11.74, -12.548]];
  k.fill(k.lawn, garden, grade);
  k.strip(granite, [...garden, garden[0]], .255, grade + .021);
  k.shrubs([12.865, -13.13], [12.865, -25.21], 1.159);
  k.shrubs([14.74, -11.188], [25.182, -11.188], 1.181);
  k.alley([14.659, -22.514], [26.876, -22.586], 2, 7.514);
  k.tree([24.331, -14.812], 6.135);
}

// Three bare masts, the square stone pylon and a hedge wrap around
// Lunda's angled window bay. Keep the service alley to the west open.
function cornerBed(k: Landscape) {
  const { granite, paving, steel, light } = k;
  for (const outline of lundaBeds) {
    k.pad(steel, outline, .415);
    k.strip(granite, [...outline, outline[0]], .162, .437);
  }
  k.shrubs([36.218, -9.392], [41.117, -9.527], 1.04);
  k.shrubs([56.081, -9.273], [72.631, -9.355], .902);
  k.shrubs([83.084, -15.643], [83.042, -24.84], .89);
  k.shrubs([78.317, -18.477], [74.928, -13.192], 1.361);
  for (const [u, v, h] of [[38.33, -9.672, 3.473], [58.142, -10.891, 3.919],
    [62.09, -10.858, 4.277], [66.882, -11.772, 3.751], [82.148, -18.878, 3.67],
    [82.672, -22.928, 3.916]]) k.tree([u, v], h, .35);
  const f = localFace(77.596, -12.037, -.489);
  box(granite, 0, .666, 0, 4.696, .686, 1.063, f);
  for (let i = -1; i <= 1; i++) {
    const u = i * 1.501, y = i ? 10.312 : 11.195;
    post(paving, u, .994, 0, .193, .351, 8, .112, f);
    post(paving, u, (y + 1.074) / 2, 0, .075, y - 1.074, 6, .053, f);
    post(steel, u, y, 0, .101, .164, 6, .093, f);
  }
  const g = localFace(71.449, -9.871, -.318);
  box(granite, 0, .611, 0, 1.337, .68, 1.338, g);
  box(paving, 0, 3.314, 0, 1.196, 4.796, 1.196, g);
  for (const y of [.983, 4.65, 5.541]) box(steel, 0, y, 0, 1.259, .098, 1.254, g);
  box(granite, 0, 5.047, 0, 1.22, .773, 1.221, g);
  box(light, 0, 5.626, 0, 1.249, .045, 1.249, g);
  const pole = localFace(60.719, -4.161, .059);
  post(steel, 0, 3.433, 0, .128, 6.836, 7, .081, pole);
  for (const s of [-1, 1]) {
    steel.chain([pole(0, 5.929), pole(.646 * s, 6.334), pole(1.319 * s, 6.543), pole(1.867 * s, 6.557)], .064);
    box(steel, s * 1.817, 6.553, 0, .525, .101, .254, pole);
    box(light, s * 1.818, 6.493, 0, .476, .037, .176, pole);
  }
}

export const waimaFront: ShanghaiSite = {
  key: waimaKey, ways: [], requires: [lundaWay, 1286966215, 298132748, 369549487],
  build(lots, material, _font, roads) {
    const k = landscape('Waima Road west pavement', waimaOrigin, waimaAngle, lots, material, roads);
    // The backing surface lies under the existing asphalt, not under the
    // pedestrian crossing. Three dressed aprons stop at the junctions.
    k.pad(k.granite, [[-69.82, -6.414], [-69.82, -.609], [120.181, -.124],
      [120.181, -62.812], [86.382, -64.211], [-6.861, -69.918], [-28.731, -35.713],
      [-61.772, -17.614]], -.088);
    for (const path of aprons) k.pad(k.granite, path, -.019);
    south(k);
    north(k);
    cornerBed(k);
    return k.build();
  },
};
