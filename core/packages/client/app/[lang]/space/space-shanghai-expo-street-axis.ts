import { publicKit, type Gallery } from './space-shanghai-expo-axis-gallery';
import { drum, grade, promenade, rect } from './space-shanghai-expo-axis-kit';
import { doors } from './space-shanghai-expo-axis-plates';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// The projecting English fascia and lights along the approach are visible in
// https://goshopshanghai.com/river-mall-and-expo-axis-2387.html
// https://touch.travel.qunar.com/comment/6088897
// Use the two signed pairs of side entrances from frontage(). The sign
// sections, door fittings and lamp spacing are scaled to those bays.
function fascia({ m, label }: Gallery, hand: number, z: number) {
  const y = promenade - .602;
  // Return the box into the edge of the upper promenade. The Chinese name
  // stays visible on the original inset lintel, under the glass canopy.
  rect(m.ink, hand * 40.141, y, z, .308, 1.047, 11.52);
  for (const side of [-1, 1]) {
    rect(m.bronze, hand * 40.165, y + side * .53, z, .346, .063, 11.64);
    rect(m.trim, hand * 40.19, y, z + side * 5.78, .263, 1.013, .069);
    rect(m.warm, hand * 40.313, y - .466, z + side * 4.46, .053, .024, 2.34);
  }
  label('THE RIVER MALL', [hand * 40.309, y + .013, z], -hand * Math.PI / 2, 7.56, .613);

  // Suspended lights sit between the end of the glass canopy and the
  // fascia. The sockets meet the existing soffit at promenade - .432.
  const x = hand * 39.02;
  for (let i = -5; i <= 5; i++) {
    const v = z + .931 * i, h = y - .849 + .162 * Math.cos(i * 1.58);
    m.bronze.strut([x, h + .069, v], [x, promenade - .429, v], .026);
    drum(m.bronze, x, v, [[h + .117, .038], [h + .035, .055], [h, .098]], 6);
    drum(m.warm, x, v, [[h + .012, .072], [h - .138, .064]], 6, true);
  }
}

function doorLeaves({ m }: Gallery, hand: number, z: number) {
  const x = 34.35 * hand;
  const head = grade + 2.84, top = grade + 4.26;
  rect(m.bronze, x, head, z, .177, .118, 5.246);
  // Close the 28 mm reveal up to the original canopy soffit.
  rect(m.bronze, x, top + .005, z, .072, .054, 5.216);
  m.glass.quad([x, head, z - 2.61], [x, top, z - 2.61], [x, top, z + 2.61], [x, head, z + 2.61]);
  for (const side of [-1, 1]) {
    // Park each opened leaf on the inside of a jamb. Even the projecting
    // grips stay outside the central 5.2 m clear opening.
    const point = (depth: number, height: number, inset = 0): Vec3 =>
      [x - hand * depth, grade + height, z + side * (2.795 - inset)];
    m.glass.quad(point(.104, .114), point(.104, 2.68), point(1.37, 2.68), point(1.37, .114));
    for (const d of [.104, 1.37]) rect(m.trim, ...point(d, 1.404), .066, 2.748, .066);
    for (const y of [.083, 2.716]) m.trim.strut(point(.104, y), point(1.37, y), .074, 4, .113);
    for (const y of [.244, 2.487]) {
      m.metal.strut(point(.104, y), [x, grade + y, z + side * 2.61], .083);
    }
    const [u, mid, v] = point(1.205, 1.142, .111);
    for (const h of [-.569, .569]) drum(m.bronze, u, v, [[mid, .0215], [mid + h, .0215]], 8, true);
    for (const y of [.637, 1.65]) m.bronze.strut(point(1.205, y), point(1.205, y, .114), .037);
  }
}

function bridgeLights({ m }: Gallery, hand: number, z: number) {
  // Match the ramp and its seven guard bays in expo-axis-plates. Both the
  // inside lighting strip and the edge inlay descend to the street end.
  const at = (t: number, h: number, offset: number): Vec3 =>
    [hand * (38.36 + (55.65 - 38.36) * t), grade - (grade + .28) * t + h, z + offset];
  for (const sign of [-1, 1]) {
    const p = (t: number, h: number, inset: number) => at(t, h, sign * (4.06 - inset));
    m.metal.strut(p(0, 1.127, .024), p(1, 1.127, .024), .059, 4, .078);
    m.bronze.strut(p(.003, -.003, .153), p(.997, -.003, .153), .104, 4, .018);
    for (let i = 0; i < 7; i++) {
      m.warm.strut(p((i + .03) / 7, 1.114, .054), p((i + .97) / 7, 1.114, .054), .024, 4, .038);
      const t = (i + .5) / 7;
      // Both end caps are exposed when looking down from the bridge.
      rect(m.trim, ...p(t, .187, .027), .108, .142, .064);
      rect(m.cyan, ...p(t, .185, .061), .074, .09, .014);
    }
  }
}

export const expoStreetAxis: ShanghaiSite = {
  key: 'expoAxisBridgeEntrances',
  ways: [],
  requires: [48759637],
  build(lots, material, font) {
    const k = publicKit('Expo Axis street entrances', lots, material, font);
    for (const z of doors) {
      if (z !== 233 && z !== 715) continue;
      for (const hand of [-1, 1]) {
        fascia(k, hand, z);
        doorLeaves(k, hand, z);
        bridgeLights(k, hand, z);
      }
    }
    return k.group();
  },
};
