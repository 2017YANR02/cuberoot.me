import { carRow } from './space-shanghai-banks31-laobaidu-cars';
import { at, both, east, edge, frame, type FuelKit } from './space-shanghai-banks31-laobaidu-punan-kit';
import { punan } from './space-shanghai-banks31-laobaidu-punan-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import type { Face, Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

function storefront(k: FuelKit, f: Face, w: number, n: number) {
  const { pane, box, charcoal, ivory, lamps, yellow, red } = k;
  sheet(charcoal, f, .118, 3.481, -w / 2, w / 2, .029);
  sheet(pane, f, .218, 3.37, .07 - w / 2, w / 2 - .07, .051, 0, 0, n, 1);
  for (let i = 0; i <= n; i++) box(ivory, f, (i / n - .5) * w, .14, .1, .089, 3.347, .115);
  box(ivory, f, 0, 2.857, .11, w, .116, .12);
  box(yellow, f, 0, 3.463, .108, w + .137, .218, .32);
  box(red, f, 0, 3.673, .174, w + .161, .925, .441);
  box(ivory, f, 0, 4.591, .237, w + .186, .133, .548);
  box(lamps, f, 0, 3.423, .197, w - .204, .055, .127);
  for (const s of both) box(ivory, f, s * .21, .942, .159, .049, .783, .049);
}

function yard(k: FuelKit) {
  const { box, slab, pane, ivory, aluminium, charcoal } = k;
  const { store, garage, wall } = punan;
  slab(ivory, store, -.369, 4.735);
  slab(charcoal, store, 4.735, 4.827);
  for (let j = 0; j < 9; j++) {
    box(aluminium, frame, 14.732 + j * .713, 4.811, -13.295, .051, .054, 10.184);
  }
  box(aluminium, frame, 19.592, 4.82, -4.748, 5.711, .297, 4.943);
  for (const s of both) {
    box(ivory, frame, 19.592 + s * 1.227, 5.103, -4.748, 1.977, .781, 2.246);
    box(charcoal, frame, 19.592 + s * 1.227, 5.869, -4.748, 1.762, .09, 2.017);
  }
  storefront(k, at(17.659, -18.448, Math.PI), 6.486, 4);
  storefront(k, at(21.077, -14.515, east), 7.592, 6);
  storefront(k, edge(store[3], store[4]), 7.556, 6);
  const reverse = at(22.746, store[1][1]);
  box(aluminium, reverse, 0, .083, .091, 2.566, 3.063, .208);
  box(charcoal, reverse, 0, .121, .223, .036, 2.965, .041);
  for (const s of both) {
    sheet(pane, reverse, 1.271, 2.655, s * 4.981 - 1.332, s * 4.981 + 1.332, .039, 0, 0, 3, 1);
    box(ivory, reverse, s * 4.981, 1.199, .098, 2.952, .122, .233);
  }
  slab(ivory, garage, -.362, 4.117);
  slab(aluminium, garage, 4.117, 4.223);
  const service = edge(garage[1], garage[2]);
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 5.531;
    box(charcoal, service, x, .066, .039, 4.861, 3.295, .096);
    box(aluminium, service, x, .091, .099, 4.629, 3.191, .058);
    for (let i = 0; i < 15; i++) {
      sheet(ivory, service, .165 + i * .193, .2 + i * .193, x - 2.313, x + 2.313, .148);
    }
  }
  box(ivory, service, 0, 3.559, .338, 22.931, .338, .731);
  slab(aluminium, wall, -.364, 2.162);
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    box(ivory, frame, 9.925 + t * 4.318, -.342, -47.617 + t * 28.333, .32, 2.61, .32);
  }
}

function marks(k: FuelKit) {
  const { box, ivory, yellow } = k;
  for (const x of [14.209, 17.01, 19.811, 22.612]) {
    box(ivory, frame, x, .016, -45.538, .075, .021, 5.464);
    box(yellow, frame, x + 1.36, .017, -47.33, 1.616, .13, .174);
  }
  for (const x of [29.428, 33.11, 40.305, 44.069]) {
    for (let j = 0; j < 10; j++) box(ivory, frame, x, .016, -39.27 + 2.506 * j, .098, .019, 1.212);
  }
  for (const x of [26.799, 36.278, 46.955]) {
    const z = x > 45 ? -12.3 : -16.279;
    box(ivory, frame, x, .016, z, .148, .022, 2.24);
    for (const s of both) box(ivory, at(x + s * .269, z + .717, s * .603), 0, .016, 0, .145, .023, .961);
  }
}

export function forecourt(k: FuelKit) {
  const asphalt: Plan = [[9.372, -48.233], [8.447, -58.105], [32.605, -62.377], [53.875, -61.584],
    [53.875, -54.828], [49.832, -50.345], [49.832, -9.668], [54.084, -6.637],
    [54.084, -2.414], [32.176, -2.557], [20.38, -7.658], [14.272, -18.411]];
  k.slab(k.aluminium, asphalt, -.372, .016);
  marks(k);
  yard(k);
  const tree = courtyardTrees(k.site, 'Pudong South Road plane trees', 0x435735, .024, .648);
  punan.trees.forEach(([x, z], i) => tree([...frame(x, -.061, z), 3.639 + .159 * i, 7.184 + .856 * Math.cos(.825 * i),
    2.461, 2.176, 1.73 * i, i % 3 ? 1 : 2, 22767 + i]));
  carRow(k, punan.cars);
}
