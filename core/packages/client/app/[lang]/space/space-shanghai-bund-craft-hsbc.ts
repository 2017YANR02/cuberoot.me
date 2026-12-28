import { ExtrudeGeometry, Mesh, Shape, Vector2 } from 'three';
import { hsbcKit, sides, type Stonework } from './space-bund-hsbc-kit';
import { turn } from './space-bund-hsbc-layout';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// River elevation, Bund 12. Compare the two fanlight patterns and the
// pierced parapet in the frontal views of the former HSBC building:
// https://commons.wikimedia.org/wiki/File:HSBC_Building,_Shanghai_20250501-1.jpg
// https://www.asisbiz.com/China/12-Zhongshan-Rd.html
// Dimensions are photo estimates fitted to the existing 2.25 m openings
// of root/147/6, keeping its bay count, recessed glazing and transoms.
function sash(k: Stonework, x: number, y: number, h: number, end: boolean) {
  const { box, frame, rail, m } = k;
  const head = y + h / 2, meeting = y + .18 * h;
  frame(x, y, -.369, 2.264, h + .014, .074, .148, m.black);
  for (const s of sides) {
    for (const u of [.116, .876]) {
      box(x + s * u, y - .16 * h, -.382, .037, h * .68, .082, m.black);
    }
    box(x, meeting + s * .072, -.36, 2.148, .037, .102, m.black);
  }
  if (y !== 9.3) {
    for (const s of sides) for (const u of [.116, .876]) {
      box(x + s * u, (head + meeting) / 2, -.383, .037, .32 * h, .076, m.black);
    }
    return;
  }
  const mid = (head + meeting) / 2;
  if (end) {
    // The windows under triangular pediments have radial rather than
    // diamond tracery. Keep the host's upright through the centre.
    const hub = meeting + .074;
    k.rim(x, hub, -.337, [[.338, -.047], [.338, .031], [.29, .031], [.29, -.047]], m.black, 12, true);
    for (const s of sides) for (const a of [.52, 1.04]) {
      const dx = s * Math.sin(a), dy = Math.cos(a);
      const span = Math.min(1.07 / Math.abs(dx), (head - .061 - hub) / dy);
      rail([x + dx * .318, hub + dy * .318, -.338], [x + dx * span, hub + dy * span, -.338], .042, m.black);
    }
  } else {
    for (const s of sides) {
      // The two sets of bars pass one another in separate planes.
      const d = -.337 + s * .017;
      for (const u of [-.535, .535]) {
        rail([x + u - .537, mid - s * .49, d], [x + u + .537, mid + s * .49, d], .037, m.black);
      }
      rail([x - 1.07, mid, d], [x - .528, mid + s * .49, d], .037, m.black);
      rail([x + 1.07, mid, d], [x + .528, mid - s * .49, d], .037, m.black);
    }
  }
}

// The outer two pilasters on each side are already in the original
// stonework. Add only the missing return of each pair and all eight caps.
function pilaster(k: Stonework, x: number, existing: boolean) {
  const { box, slab, frame, disc, m } = k;
  if (!existing) {
    for (let j = 0; j < 21; j++) {
      const bottom = 7.029 + j * .7;
      slab(x, bottom, bottom + .656, .035, .818, 1.394, m.granite);
    }
    slab(x, 7, 21.68, .026, .748, 1.347, m.course);
  }
  slab(x, 6.716, 7.17, .03, 1.079, 1.671, m.granite);
  slab(x, 7.127, 7.257, .074, 1.155, 1.711, m.cornice);
  slab(x, 7.224, 7.419, .103, .969, 1.618, m.granite);
  slab(x, 21.565, 21.963, .099, .986, 1.553, m.granite);
  for (let i = -5; i <= 5; i++) box(x + i * .135, 21.773, .988, .075, .242, .087, m.cornice);
  slab(x, 21.91, 22.071, .028, 1.067, 1.627, m.cornice);
  slab(x, 22.044, 22.629, .032, 1.086, 1.643, m.granite);
  frame(x, 22.31, 1.097, .966, .282, .051, .092, m.cornice);
  for (const s of sides) disc(x + s * .646, 22.311, 1.079, .121, .1, m.cornice, 12, .099);
  slab(x, 22.57, 22.709, .025, 1.181, 1.689, m.cornice);
  slab(x, 22.692, 23.129, .055, 1.037, 1.622, m.granite);
}

function parapet(k: Stonework, side: number) {
  const { g, m, slab } = k;
  // Three small groups of three crosses on each wing. Fit the pierced
  // facing between the flag sockets and over the old balusters, without
  // filling the apertures or projecting above the old coping.
  const cross = new Shape([
    [-.31,-.189], [-.214,-.189], [0,-.063], [.214,-.189], [.31,-.189], [.31,-.117],
    [.105,0], [.31,.117], [.31,.189], [.214,.189], [0,.063], [-.214,.189],
    [-.31,.189], [-.31,.117], [-.105,0], [-.31,-.117],
  ].map(p => new Vector2(p[0], p[1])));
  const run = (a: number, b: number, bottom: number, top: number, d: number) =>
    slab(side * (a + b) / 2, bottom, top, .281, d, b - a, m.course);
  let start = 14.73;
  for (const x of [19.52, 25.897, 32.266]) {
    run(start, x - 1.063, 29.538, 30.483, .547);
    run(x - 1.062, x + 1.062, 29.518, 29.859, .561);
    run(x - 1.062, x + 1.062, 30.21, 30.474, .568);
    for (const j of [-1.5, -.5, .5, 1.5]) {
      slab(side * (x + .675 * j), 29.846, 30.232, .323, .586, .096, m.granite);
    }
    for (const j of [-1, 0, 1]) {
      g.add(new ExtrudeGeometry(cross, { depth: .146, bevelEnabled: false }), m.cornice,
        [side * (x + .675 * j), 30.034, .453]);
    }
    start = x + 1.063;
  }
  run(start, 36.842, 29.538, 30.483, .547);
}

export const hsbcWingCraft: ShanghaiSite = {
  key: 'hsbcWingCraft', ways: [], requires: ['relation/2380996'],
  build(lots, material, font) {
    const site = block('Bund 12 river wings', [-1277.3, 1716.3], lots, material);
    site.g.group.position.y = 0;
    const k = hsbcKit(site, font);
    for (const s of sides) {
      for (const u of [19, 23.5, 28, 32.5, 37.5]) {
        const end = u === 19 || u === 37.5;
        for (const [y, h] of [[9.3, 3.5], [14.5, 2.9], [19.3, 2.9], [27.1, 2.7]]) {
          sash(k, s * u, y, h, end);
        }
      }
      for (const u of [17, 21.25, 35.05, 40.8]) pilaster(k, s * u, u === 17 || u === 40.8);
      // Return the portico's horizontal cornice behind the original
      // projectors. Its drip stops below the lenses at elevation 24.2.
      k.slab(s * 28.12, 23.021, 23.239, .026, .86, 26.858, k.m.granite);
      k.slab(s * 28.158, 23.66, 23.847, .038, 1.094, 26.922, k.m.granite);
      k.slab(s * 28.148, 23.806, 24.057, .031, 1.21, 26.935, k.m.cornice);
      k.slab(s * 28.176, 24.013, 24.17, .045, 1.314, 26.962, k.m.granite);
      parapet(k, s);
    }
    const group = site.group();
    for (const mesh of group.children) if (mesh instanceof Mesh) mesh.geometry.rotateY(turn);
    return group;
  },
};
