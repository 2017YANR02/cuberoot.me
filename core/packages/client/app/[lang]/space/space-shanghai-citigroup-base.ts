import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { type CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import { belt, front, length, lettering, panel, planPoint, scaled, sides, wall, type Face, type Plan } from './space-shanghai-block';
import { plantMaterial, tree } from './space-shanghai-planting';
import { apron, paving } from './space-shanghai-plaza';
import { airHandler } from './space-shanghai-roofs';
import inscriptions from './space-shanghai-inscriptions.json';

type Finish = (name: string, ...options: Parameters<MaterialFactory>) => THREE.Material;
type Metals = Record<'glass' | 'trim' | 'shadow' | 'steel' | 'anodised' | 'stone' | 'glow' | 'letters' | 'red', THREE.Material>;

export function citigroupBase(g: CityGeometry, ring: Plan, base: Plan, finish: Finish, font: Font, m: Metals,
  wordmark: (g: CityGeometry, face: Face, ink: THREE.Material, red: THREE.Material) => void) {
  const { glass, trim, shadow, steel, anodised, stone, glow, letters, red } = m;
  const enamel = finish('fluted green glass', 0x96b6a9, .26, .34, .13);
  const marble = finish('silver coping', 0xeee7dd, .28, .45, .21);
  const granite = finish('granite plinth', 0x726961, .09, .63, .13);
  const tiles = paving(finish);
  const bankBlue = finish('blue fascia', 0x173675, .18, .48, .35);
  const leaf = plantMaterial(finish('branch sprays', 0xffffff, 0, .81, .014));
  const bark = finish('trunks', 0x645240, .03, .86, .023);
  const shrub = finish('planted borders', 0x536e37, 0, .85, .055);
  const hall = scaled(ring, .909);
  wall(g, hall, .32, 18.4, glass);
  g.extrude({ points: ring }, 0, .36, stone);
  g.extrude({ points: ring }, 17.98, .42, trim);
  for (const y of [5.22, 12.7, 13.39, 17.51]) belt(g, ring, y, .38, 3.12, marble, -.97);
  sides(ring, (a, b, i, w) => {
    if (i === 0) return;
    const face = front(a, b);
    // A set-back glazed band and louvres below the first full office floor.
    for (let j = -3; j <= 3; j++) {
      const u = j * (w - 1.08) / 6;
      panel(g, face, [1.04, 17.65, 1.44], [u, 9.21, -.88], stone);
      panel(g, face, [.22, 17.66, .22], [u, 9.21, -.14], steel);
    }
    for (let j = 0; j <= 30; j++) {
      const u = (j / 30 - .5) * (w - .29);
      panel(g, face, [.12, 7.14, 1.44], [u, 8.98, -1.31], steel);
      if (j % 5 < 2) panel(g, face, [w / 30, 3.65, .38], [u + w / 64, 15.48, -1.2], enamel);
    }
    for (const y of [6.19, 8.24, 10.26, 12.2]) panel(g, face, [w, .073, .19], [0, y, -.61], anodised);
    if (i === 3) return;
    panel(g, face, [w + .77, .42, 5.9], [0, 5.25, .43], trim);
    panel(g, face, [w + .82, .39, .57], [0, 5.26, 3.37], marble);
    panel(g, face, [w + .45, .12, .28], [0, 5, 3.22], glow);
    for (let j = -6; j <= 6; j++) panel(g, face, [.23, .25, 5.9], [j * w / 12, 4.95, .43], steel);
    for (let j = -9; j <= 9; j++) panel(g, face, [.108, 4.63, .29], [j * w / 19, 2.69, -1.86], steel);
  });

  // The L-shaped area is the two-level podium. Its SE side is shared by
  // the main lobby (recessed across five flagpoles) and the corner bank.
  const entry = front(base[1], base[2]), bank = front(base[0], base[1]), rear = front(base[5], base[0]);
  const half = length(base[1], base[2]) / 2;
  apron(g, entry, tiles, -82.3, half + 12.5, -1.28, 16.52, .012, 15.04, 2.5);
  apron(g, bank, tiles, -31.75, 31.75, -.54, 15.32, .028, 18.12, 4.81, 4.66);
  apron(g, front(ring[2], ring[3]), tiles, -42.1, 25.21, -.13, 11.48, .002, 15.32, 2.97);
  apron(g, rear, tiles, -54, 52, -.47, 5.87, -.02);
  const core: Plan = [base[0], base[1], planPoint(entry, 11.6), planPoint(entry, 11.6, -6.2),
    planPoint(entry, -half, -6.2), base[3], base[4], base[5]];
  g.extrude({ points: base }, 0, .37, stone);
  wall(g, core, .34, 12.41, glass);
  g.extrude({ points: core }, 12.27, .51, trim);
  belt(g, core, 12.92, .74, .56, marble);
  belt(g, core, 5.07, .4, .52, steel);
  sides(core, (a, b, i, w) => {
    if (i === 4 || i === 5) return;
    const face = front(a, b);
    const count = Math.max(2, Math.round(w / 4.92));
    for (let j = 0; j < count; j++) {
      const x = w * (.5 - (j + .5) / count);
      panel(g, face, [.33, 11.96, .48], [x, 6.31, .16], trim);
      panel(g, face, [.072, 11.96, .085], [x, 6.31, .404], steel);
      if (!(j % 2)) panel(g, face, [.12, .086, .22], [x, 4.61, .52], glow);
    }
    for (let j = 1; j < 7; j++) {
      panel(g, face, [w, .065, .23], [0, 5.1 + j, .15], anodised);
    }
  });
  // Roof plenum, inset light well and paired mechanical equipment.
  panel(g, entry, [32, .74, 13.3], [-3, 13.1, -39], shadow);
  for (let j = 0; j < 18; j++) {
    panel(g, entry, [1.66, .22, 13.1], [-18.04 + 1.77 * j, 13.58, -39], enamel);
  }
  for (const u of [-20, -6, 8, 22]) airHandler(g, entry, u, 12.8, -54, 8.17, 1.62, 4.1, steel, shadow);
  panel(g, entry, [48.1, 1.7, 2.52], [-7.8, 13.62, -58.1], stone);
  for (const u of [-30, 15]) {
    panel(g, entry, [4.3, 2.22, 8.71], [u, 13.87, -36], marble);
    panel(g, entry, [4.53, .25, 8.94], [u, 15.06, -36], trim);
  }

  // Main drop-off. The visor is supported on a second row of round posts
  // and extends past the end wall of the bank to meet the tower cornice.
  const lobby = -11.5;
  panel(g, entry, [48.36, .65, 10.64], [lobby, 5.11, -1.48], trim);
  for (const [height, depth] of [[5.1, 3.92], [12.73, -5.09]]) {
    panel(g, entry, [48.7, .78, 1.39], [lobby, height, depth], marble);
    for (let k = -12; k <= 12; k++) panel(g, entry, [.026, .789, .073], [lobby + k * 1.91, height, depth + .69], trim);
  }
  for (let k = -3; k <= 3; k++) {
    const u = lobby + 7.48 * k;
    g.add(new THREE.CylinderGeometry(.21, .23, 4.58, 12), steel, entry(u, 2.63, 2.53));
    panel(g, entry, [.19, .25, 9.34], [u, 4.7, -1.39], anodised);
    for (const out of [-2.43, 1.95]) panel(g, entry, [3.45, .074, .23], [u, 4.71, out], glow);
  }
  for (let k = -4; k <= 4; k++) {
    panel(g, entry, [.125, 3.88, .44], [lobby + k * 1.68, 2.29, -5.82], steel);
    if (k !== 4) panel(g, entry, [.069, .91, .16], [lobby + k * 1.68 + .18, 1.78, -5.53], marble);
  }
  panel(g, entry, [15.98, .36, 2.36], [lobby, 4.39, -5.21], marble);
  // Three shallow steps, kerb, dark granite inscription and front hedge.
  for (let step = 0; step < 3; step++) {
    panel(g, entry, [47.2, .12, .54], [lobby, .30 - step * .12, .27 + step * .54], granite);
  }
  panel(g, entry, [34.92, .24, 5.81], [lobby, .15, 13.3], stone);
  panel(g, entry, [34.24, .31, 5.38], [lobby, .38, 13.3], shrub);
  for (let i = 0; i < 12; i++) {
    const u = lobby + (i - 5.5) * 2.16;
    panel(g, entry, [1.98, 1.69, .44], [u, 1.29, 13.38], granite);
    panel(g, entry, [2.02, .084, .47], [u, 2.14, 13.38], steel);
  }
  lettering(g, entry, font, inscriptions.citiTower, [lobby, 1.43, 13.76], 12.96, .78, letters, .118);
  for (let k = -2; k <= 2; k++) {
    const h = 13.2 - Math.abs(k) * .29;
    g.add(new THREE.CylinderGeometry(.059, .125, h, 10), steel, entry(lobby + k*2.36, .38 + h/2, 12.6));
    g.add(new THREE.SphereGeometry(.13, 8, 4), marble, entry(lobby + k*2.36, .38 + h, 12.6));
  }
  for (let j = -13; j <= 13; j++) {
    g.add(new THREE.IcosahedronGeometry(.96, 1).scale(1.09, .47, .86), shrub, entry(lobby + j * 1.17, .51, 15.19));
  }
  for (const u of [-26, 3]) tree(g, entry(u, .49, 12.3), 4.18, 1.52, bark, leaf);

  // Translucent end box and wide metal sail over the bank entrance.
  function flutes(face: Face, u: number, w: number, h: number, y: number, d = .52) {
    panel(g, face, [w, h, .94], [u, y, d], enamel);
    const n = Math.ceil(w / .42);
    for (let k = 0; k <= n; k++) panel(g, face, [.049, h, .15], [u + w * (k / n - .5), y, d + .52], steel);
    for (let k = -1; k <= 1; k++) panel(g, face, [w, .108, .28], [u, y + k * h * .325, d + .55], trim);
  }
  flutes(entry, (11.6 + half) / 2, half - 11.6, 13.78, 8.03);
  flutes(bank, -20.72, 22.4, 13.78, 8.03);
  flutes(bank, 22, 19.6, 11.8, 6.78);
  flutes(front(core[2], core[3]), 0, 6.23, 13.78, 8.03);
  panel(g, entry, [half - 11, .59, 22.64], [(11.6 + half) / 2, 14.74, -10.1], enamel);
  panel(g, entry, [half - 11.1, 1.86, .67], [(11.6 + half) / 2, 13.85, -21.2], enamel);
  panel(g, entry, [.67, 1.86, 22.64], [11.6, 13.85, -10.1], enamel);
  function bankName(face: Face, x: number, y = 12.47, scale = 1, depth = 1.42) {
    const sign: Face = (u, h, d = 0) => face(x + (u - x) * scale, y + (h - 12.47) * scale, depth + (d - 1.42) * scale);
    wordmark(g, (u, y, d = 0) => sign(x - 1.85 + (u - 11.3) * .218, 12.47 + (y - 170) * .218, 1.42 + (d - 1.6) * .43), letters, red);
    for (const [i, char] of [...inscriptions.citiBank].entries()) {
      const tall = i !== 1 && i !== 2;
      lettering(g, sign, font, char, [x + .53 + i * 1.18, tall ? 12.55 : 12.25, 1.43], 1.25 * scale, (tall ? 1.89 : 1.31) * scale, letters, .15 * scale);
    }
  }
  bankName(entry, 23.04); bankName(bank, -23.7);
  // A recessed shop entrance below a separate sign band and logo.
  panel(g, bank, [8.13, 5.1, 1.28], [5.91, 2.84, .48], shadow);
  for (let i = -2; i <= 2; i++) {
    panel(g, bank, [.11, 3.82, .21], [5.91 + i * 1.73, 2.24, 1.19], steel);
    if (i < 2) panel(g, bank, [.058, .89, .15], [6.16 + i * 1.73, 1.59, 1.43], marble);
  }
  panel(g, bank, [8.4, 1.41, .58], [5.91, 4.68, 1.32], marble);
  panel(g, bank, [3.95, 1.05, .13], [4.02, 4.68, 1.68], bankBlue);
  lettering(g, bank, font, inscriptions.citiBranch, [4.02, 4.68, 1.778], 3.36, .47, letters, .057);
  bankName(bank, 7.68, 4.65, .44, 1.85);
  for (let j = 0; j < 3; j++) {
    panel(g, bank, [10.04, .113, .57], [5.91, .307 - j * .11, 1.64 + j * .57], marble);
  }
  for (const u of [1.86, 10.18]) {
    g.beam(bank(u, 1.24, 1.71), bank(u, .92, 3.42), .07, steel);
    for (const [y, d] of [[1.24,1.71],[.92,3.42]]) g.beam(bank(u, .03, d), bank(u, y, d), .07, steel);
  }
  panel(g, bank, [43.1, .57, 10.12], [7.68, 12.94, 3.74], marble);
  panel(g, bank, [41.72, .14, 8.26], [7.68, 12.55, 3.68], shadow);
  for (let k = -8; k <= 8; k++) panel(g, bank, [41.74, .2, .18], [7.68, 12.38, 3.79 + k * .48], steel);
  for (const u of [-12.7, -5.77, 1.13, 10.26, 19, 27.5]) {
    g.add(new THREE.CylinderGeometry(.18, .22, 12.7, 12), steel, bank(u, 6.37, 7.59));
    panel(g, bank, [.26, .32, 9.8], [u, 12.17, 3.62], anodised);
  }
  // Low guide rails and bollards, with openings at the steps.
  for (const [face, centre, d, count] of [[entry, lobby, 16.32, 10], [bank, -16.67, 15.22, 7], [bank, 21.3, 15.22, 6]] as const) {
    for (let j = -count; j <= count; j++) {
      const u = centre + j * 1.52;
      panel(g, face, [.071, .94, .074], [u, .48, d], steel);
      panel(g, face, [.09, .077, .091], [u, .95, d], marble);
      if (j === count) continue;
      for (let k = 1; k <= 4; k++) panel(g, face, [.037, .55, .041], [u + k * .304, .36, d], marble);
      panel(g, face, [1.52, .051, .054], [u + .76, .62, d], marble);
      for (const step of [-1, 1]) {
        g.beam(face(u + .76, .805, d), face(u + .76 + .76 * step, .942, d), .036, marble);
      }
    }
  }
  // Road-facing beds, open at the access points.
  for (const [face, list, depth] of [
    [bank, [-24.8, -19.65, -12.2, 11.1, 18, 26], 12.31],
    [entry, [-74, -65, -55, -44, 15, 22, 29], 13.68],
    [rear, [-33, -24, -12, 11, 21, 31], 3.38],
    [front(ring[2], ring[3]), [-18, -12, -7, 8, 13, 18], 8.38],
  ] as const) {
    for (const u of list) {
      panel(g, face, [4.94, .26, 3.27], [u, .14, depth], marble);
      panel(g, face, [4.66, .29, 2.91], [u, .37, depth], shrub);
      const h = 7.13 + 1.94 * Math.sin(u * 1.17);
      tree(g, face(u, .46, depth), h, .38 * h, bark, leaf);
    }
  }
}
