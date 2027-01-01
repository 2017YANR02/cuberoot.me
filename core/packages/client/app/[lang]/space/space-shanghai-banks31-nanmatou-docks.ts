import type { Material } from 'three';
import { block, front, length, localFace, panel, planPoint, type Lot, type Point } from './space-shanghai-block';
import { m2Pavilions, m2Shore, m2Slopes, plinthBottom } from './space-shanghai-banks31-nanmatou-plan';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { spanDeck } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// As on the Qichang ferry, these heights are relative to the -0.65 m ground.
// The river, its waves and all vessels remain owned by the running scene.
const floatDeck = 1.014;
export function landing(name: string, lots: Lot, material: MaterialFactory, origin: Point, end: Point,
  anchor: Point, ferry = false) {
  const site = block(name, anchor, lots, material);
  const { g, finish } = site;
  const frame = localFace(origin[0] - anchor[0], origin[1] - anchor[1],
    Math.atan2(end[1] - origin[1], end[0] - origin[0]));
  const point = (x: number, z: number) => planPoint(frame, x, z);
  const face = (x: number, z: number, u: number, v: number) => front(point(x, z), point(u, v));
  const batch = (mat: Material) => new Members(g, mat);
  const m = {
    trim: batch(finish('Galvanized rail', 0x97a6b1, .51, .302, .057)),
    white: batch(finish('White steel', 0xe3e6e3, .32, .34, .071)),
    dark: batch(finish('Rubber and recesses', 0x28353d, .082, .72, .028)),
    deck: batch(finish('Pontoon', 0x595f67, .22, .59, .04)),
    floor: batch(exteriorFinish(finish('Concourse stone', 0xababaa, .061, .74, .043), 'porphyry')),
    vault: batch(finish(ferry ? 'Pale bronze' : 'Concrete shell', ferry ? 0xd8bd84 : 0xb7b3a9, .15, .71, .061)),
    glass: batch(curtain(finish('Lobby glass', 0x337382, .37, .213, .005), 'entrance')),
    veil: batch(architecturalGlass(finish('Clear panels', 0x96b2bd, .34, .179, .003))),
    blue: batch(finish(ferry ? 'Cobalt enamel' : 'Greenway', ferry ? 0x1359a7 : 0xac5336, .19, .65, .067)),
    edge: batch(finish('Safety line', ferry ? 0xd97331 : 0xc8a977, .123, .62, .107)),
    light: batch(finish('Waiting room light', 0xffe3b9, .18, .45, 1.52)),
    garden: batch(ferry ? exteriorFinish(finish('Return louvers', 0x79523b, .28, .51, .043), 'louvre')
      : bedding(finish('Linear gardens', 0x597242, .024, .85, .061))),
  };
  if (!ferry) m.vault.material.userData.spaceShaderKey = 'xuhui-concrete-v1';
  function box(mat: Members, x: number, z: number, y: number, width: number, depth: number, height: number) {
    panel(g, frame, [width, height, depth], [x, y, z], mat.material);
  }
  function footing(x: number, z: number, width: number, depth: number, top: number) {
    box(m.floor, x, z, (top + plinthBottom) / 2, width, depth, top - plinthBottom);
  }
  function guard(x: number, z: number, u: number, v: number, low: number, high = low, pitch = 3.1) {
    const at = (t: number, h: number) => frame(x + (u - x) * t, low + (high - low) * t + h, z + (v - z) * t);
    const n = Math.ceil(Math.hypot(x - u, z - v) / pitch);
    for (const y of [.16, .58, 1.08]) m.trim.strut(at(0, y), at(1, y), y === 1.08 ? .079 : .044);
    for (let j = 0; j <= n; j++) m.trim.strut(at(j / n, 0), at(j / n, 1.1), .066);
  }
  // p(s,t) runs across the arch and along its axis. The normal of the upper
  // skin points up for both the shore-parallel roofs and the transverse ramps.
  function arch(mat: Members, p: (s: number, t: number, dy: number) => Vec3, thickness: number, count = 8) {
    for (let j = 0; j < count; j++) {
      const a = j / count, b = (j + 1) / count;
      const outline = (s: number) => [p(s, 0, 0), p(s, 0, thickness), p(s, 1, thickness), p(s, 1, 0)];
      const l = outline(a), r = outline(b);
      for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4;
        mat.quad(l[i], l[next], r[next], r[i]);
      }
    }
  }
  function pontoon(x: number, v: number, width: number, depth: number) {
    box(m.dark, x, v, floatDeck - .638, width - .11, depth - .08, 1.19);
    box(m.deck, x, v, floatDeck - .081, width, depth, .162);
    box(m.edge, x, v - depth / 2 + .42, floatDeck + .022, width - .58, .157, .035);
    const n = Math.floor(width / 6);
    for (let i = 0; i <= n; i++) {
      const u = x + (width - 2.43) * (i / n - .5);
      box(m.dark, u, v - depth / 2, floatDeck - .381, .73, .58, .94);
      box(m.trim, u, v - depth / 2 + .88, floatDeck + .189, .23, .23, .413);
      box(m.dark, u, v - depth / 2 + .88, floatDeck + .393, .48, .269, .094);
    }
  }
  function bridge(x: number, width: number, z: number, top: number, skin?: Members, delta = 0) {
    const at = (s: number, t: number, h = 0) =>
      frame(x + (s - .5) * width + delta * t, top + t * (floatDeck - top) + h, z * t);
    spanDeck(g, m.deck.material, [at(0, 0), at(0, 1)], [at(1, 0), at(1, 1)], .257);
    for (const side of [0, 1]) {
      const u = x + width * (side - .5);
      guard(u, 0, u + delta, z, top, floatDeck, 4.17);
      m.white.strut(at(side, 0, -.15), at(side, 1, -.15), .209, 4, .37);
      if (!skin) continue;
      for (const t of [.018, .337, .663, .982]) m.white.strut(at(side, t), at(side, t, 2.84), .127);
      m.trim.strut(at(side, 0, 2.77), at(side, 1, 2.77), .166);
    }
    if (skin) arch(skin, (s, t, y) => at(s, 1 - t, 2.77 + 2.62 * s * (1 - s) + y), .094, 6);
  }
  function group() {
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  }
  return { ...site, m, frame, face, box, footing, guard, arch, bridge, pontoon, group };
}

// The sixteen paired nodes of the mapped quay in way/71118319 are the
// gangway landings. The published ground plan confirms four pontoons.
export { m2Shore, ferryShore } from './space-shanghai-banks31-nanmatou-plan';
export const m2Courts = [[107.42, 28, 24.24], [152.14, 28, 24.54], [77.75, 44.8, 22.74]];
const gates = [[6.5, 12.8], [24.1, 29.8], [39.3, 45.4], [57, 62.6],
  [73.3, 79], [87.9, 93.7], [103, 108.5], [118.1, 123.7],
  [134, 139.7], [149.1, 154.5], [164.8, 170.2], [179, 184.7],
  [195.1, 200.9], [209.4, 215.3], [225, 230.9], [239.8, 245.6]];
const east = 441881207, west = 441881211;

export const bailianjingSite: ShanghaiSite = {
  key: 'nanmatouBailianjing', ways: [east, west],
  build(lots, material) {
    const k = landing('Bailianjing M2', lots, material, ...m2Shore, [-636.1, 6626.1]);
    const { m, frame, face, box, guard, arch, bridge, pontoon } = k;
    // Do not leave both the enclosed terminal and the two older roof shells.
    for (const id of [east, west]) {
      const outline = k.outline(id);
      if (outline.length !== 4 || Math.abs(length(outline[1], outline[2]) - (id === east ? 39.16 : 47.75)) > .4)
        throw Error('Review the Bailianjing M2 roof footprint ' + id);
    }
    k.footing(124.09, 2.34, 248.02, 4.68, .209);
    box(m.deck, 124.09, .23, -.79, 248.01, .46, 1.59);
    for (const [i, [x0, x1]] of gates.entries()) {
      bridge((x0 + x1) / 2, x1 - x0 - .2, -20, .208, m.white);
      if (i % 4 === 0) {
        const last = gates[i + 3][1];
        pontoon((x0 + last) / 2, -24.52, last - x0 + 3.2, 9.42);
      }
      const from = i ? gates[i - 1][1] + .15 : .38;
      guard(from, .35, x0 - .15, .35, .21);
    }
    guard(245.77, .35, 247.73, .35, .21);
    // Cast concrete barrel vaults, locally 200 mm thick, with tie rods and
    // white steel struts below. Sections 3 and 5 stop at the open courts.
    function vault(a: number, b: number, v: number, h: number, span = 8.4) {
      arch(m.vault, (s, t, dy) => frame(b + (a - b) * t, h + 4.71 * s * (1 - s) + dy, v + span * s), .2);
    }
    for (const v of [7, 15.4, 32.2]) vault(58.36, 203.57, v, 4.53);
    for (const [a, b] of [[58.36, 95.3], [119.54, 139.87], [164.41, 203.57]]) vault(a, b, 23.8, 4.53);
    for (const [a, b] of [[58.36, 66.38], [89.12, 127.3], [140, 174.67]]) vault(a, b, 40.6, 4.53);
    for (const [a, b] of [[58.36, 127.3], [140, 174.67]]) vault(a, b, 49, 4.53);
    const low = .127;
    k.footing(124.03, 20.16, 246.78, 31.04, .127);
    // Lower strip beneath the rear portico keeps the cycle pavement visible.
    k.footing(116.56, 46.52, 116.24, 21.78, -.044);
    for (let j = 0; j <= 16; j++) {
      const x = 59.1 + j * 8.98;
      for (const v of [7, 15.4, 23.8, 32.2, 49, 57.1]) {
        if (v >= 49 && (x > 174.5 || (x > 127.3 && x < 140))) continue;
        m.white.strut(frame(x, v > 32.2 ? -.057 : low, v), frame(x, 4.61, v), .124, 6);
        m.white.strut(frame(x, .94, v), frame(x, 3.61, v), .18, 6);
        if (j % 2 === 0 && v <= 23.8) m.white.strut(frame(x, 4.48, v), frame(x, 4.48, v + 8.4), .041);
        if ((j === 3 || j === 7 || j === 13) && v === 15.4) for (const dir of [-1, 1])
          m.white.strut(frame(x, .22, v), frame(x + 4.49 * dir, 4.57, v), .179);
      }
    }
    // Clear glass waiting room, open at the ticket gates. The existing
    // cycleway crosses the open arcade behind it at v=35..41.
    for (let j = 0; j < 16; j++) {
      const a = 59.1 + j * 8.98, b = a + 8.98;
      const f = face(a, 7.24, b, 7.24);
      if (j % 4 !== 1) {
        sheet(m.veil, f, low, 4.49, -4.49, 4.49, 0);
        for (const u of [-2.245, 0, 2.245])
          panel(k.g, f, [.052, 4.36, .062], [u, 2.31, .01], m.trim.material);
      }
      box(m.light, a + 4.49, 14.67, 4.66, 7.45, .081, .068);
      if (j % 3 === 0) {
        box(m.trim, a + 4.49, 19.14, .51, 5.7, .095, .79);
        box(m.deck, a + 4.49, 18.91, .567, 5.95, .54, .127);
      }
    }
    // The two end pavilions align to the OSM roofs. No posts cross the
    // existing 2 m cycle path. The roof promenade spans between them.
    for (const [a, b, z] of m2Pavilions) {
      const middle = (a + b) / 2;
      for (let i = 0; i < (a < 100 ? 3 : 2); i++) vault(a, b, z + i * 8.4, 4.53);
      box(m.trim, middle, z + 7.93, 2.31, b - a - 2.41, 12.7, 4.45);
      const f = face(a + 1.19, z + 1.54, b - 1.19, z + 1.54);
      sheet(m.glass, f, .16, 4.42, a - middle + 1.31, b - middle - 1.31, .053, 0, 0, 21, 1);
      box(m.floor, middle, z + 8.4, 5.99, b - a - .07, 16.78, .21);
      for (const v of [z, z + 8.4]) vault(a, b, v, 9.04);
      for (const v of [z + .28, z + 8.4, z + 16.52]) {
        const n = Math.round((b - a) / 4.7);
        for (let j = 0; j <= n; j++) {
          const x = a + .33 + (b - a - .66) * j / n;
          m.white.strut(frame(x, 6.05, v), frame(x, 9.24, v), .124);
        }
      }
      guard(a + .21, z + .21, b - .21, z + .21, 6.09);
    }
    // Keep all three light wells open through the occupied roof and cut
    // the lower passages back from the grade-level path.
    for (const [a, b, v, w] of [[58.36, 203.57, 7, 23.8], [58.36, 95.3, 23.8, 32.2],
      [119.54, 139.87, 23.8, 32.2], [164.41, 203.57, 23.8, 32.2],
      [58.36, 203.57, 32.2, 40.6], [58.36, 66.38, 40.6, 49], [89.12, 127.3, 40.6, 49],
      [140, 174.67, 40.6, 49], [58.36, 127.3, 49, 57.4], [140, 174.67, 49, 57.4]]) {
      box(m.floor, (a + b) / 2, (v + w) / 2, 6, b - a, w - v, .22);
    }
    for (const [x, v, extent] of m2Courts) {
      for (const side of [-1, 1]) {
        guard(x - extent / 2, v + side * 4.3, x + extent / 2, v + side * 4.3, 6.11);
        guard(x + side * extent / 2, v - 4.18, x + side * extent / 2, v + 4.18, 6.11);
      }
      // Keep the soil close to the floor. The trees and their braces belong
      // to the shared, textured Xuhui planting batches in nanmatouCourts.
      box(m.garden, x, v, .146, extent - .75, 6.94, .176);
    }
    // Roof plan, from the river inwards: promenade, red jogging path,
    // sunken courtyards, straight cycleway. The jogging path bends inland
    // to meet the approach ramps at either end of the waiting hall.
    guard(58.55, 7.19, 203.38, 7.19, 6.11, 6.11, 3.36);
    box(m.garden, 130.92, 8.77, 6.26, 141.02, 1.68, .37);
    for (const [a, b] of [[80.46, 102.73], [106.36, 127.13], [131.36, 151.12], [156.61, 182.8]])
      for (const v of [16.81, 21.84]) box(m.garden, (a + b) / 2, v, 6.26, b - a, 1.67, .37);
    const run = [[58.36, 33], [63.51, 32.27], [78.92, 13.13], [82.91, 12.4], [179.47, 12.4],
      [183.1, 13.13], [198.42, 32.27], [203.57, 33]];
    run.slice(1).forEach(([x, z], i) => {
      const [u, v] = run[i];
      m.blue.quad(frame(u, 6.167, v), frame(u, 6.167, v + 3.31),
        frame(x, 6.167, z + 3.31), frame(x, 6.167, z));
    });
    for (let i = 0; i < 8; i++) {
      const x = 66.11 + i * 18.42;
      m.deck.strut(frame(x, 6.11, 10), frame(x, 10.16, 10), .108);
      for (const dir of [-1, 1]) {
        m.deck.strut(frame(x, 9.92, 10), frame(x + dir * .65, 10.28, 10), .069);
        box(m.light, x + dir * .61, 10, 10.3, .54, .209, .094);
      }
    }
    // Outer runs return to the parks in shallow ramps. Leave the road
    // and path meshes untouched below the concrete bridge.
    // Swing both ramp landings inland of the greenway before the underside
    // falls below riding headroom. The east end is closer to Shibo Avenue.
    const stations = [[.22, 44.89, .183], [29.14, 44.61, 3.28], [58.36, 32.31, 6.11],
      [203.57, 32.31, 6.11], [226.64, 43.92, 3.28], [247.94, 44.64, .183]];
    stations.slice(1).forEach(([b, endZ, hb], i) => {
      const [a, startZ, ha] = stations[i];
      const lane = (v: number, width: number, h: number, mat: Members) => {
        const at = (z: number) => [frame(a, ha + h, startZ + z), frame(b, hb + h, endZ + z)];
        spanDeck(k.g, mat.material, at(v), at(v + width), .129);
      };
      lane(0, 7.79, .018, m.floor);
      if (i !== 2) lane(.69, 3.31, .057, m.blue);
      lane(4.13, 3.27, .057, m.deck);
      guard(a + .022, startZ + 7.7, b - .022, endZ + 7.7, ha, hb, 4.57);
      if (i !== 2) {
        guard(a + .022, startZ + .071, b - .022, endZ + .071, ha, hb, 4.57);
      }
      if (i === 0 || i === 3) {
        for (const z of [.73, 6.97])
          m.vault.strut(frame(b, 0, endZ + z), frame(b, hb - .09, endZ + z), .394, 6);
      }
    });
    // Shallow grassy banks beside the two rear entrances. Both terminate
    // short of the north carriageway of Shibo Avenue.
    for (const [a, b, v] of m2Slopes) {
      const first = [frame(a, 6.11, 57.4), frame(b, 6.11, 57.4)];
      const last = [frame(a, .071, v), frame(b, .071, v)];
      m.garden.quad(first[0], last[0], last[1], first[1]);
      k.footing((a+b)/2, (57.4+v)/2, b-a, v-57.4, .061);
      for (const x of [a, b]) {
        const bottom = frame(x, .05, 57.4);
        if (x === b) m.vault.triangle(bottom, frame(x, 6.11, 57.4), frame(x, .071, v));
        else m.vault.triangle(bottom, frame(x, .071, v), frame(x, 6.11, 57.4));
      }
      const u = b - 12.1;
      box(m.vault, u, 59.69, 5.953, 4.16, 4.69, .315);
      guard(u - 2.02, 61.96, u + 2.02, 61.96, 6.11, 6.11, 1.38);
      for (const x of [u - 2.02, u + 2.02]) guard(x, 57.4, x, 61.91, 6.11, 6.11, 1.61);
    }
    return k.group();
  },
};
