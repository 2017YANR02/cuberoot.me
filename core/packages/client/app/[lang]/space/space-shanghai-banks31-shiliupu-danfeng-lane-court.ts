import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { highSash, laneDoor, sash } from './space-shanghai-banks31-shiliupu-danfeng-lane-sash';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';

// Remaining wall-mounted outdoor unit. Keep the grilles and brackets
// with the same palette as the wall and the dark pipe clips below.
function condenser(k: Lane, f: Face) {
  for (const side of [-1, 1]) {
    const x = .333 * side;
    box(f, k.iron, x, 3.494, .203, .047, .061, .422);
    k.iron.strut(f(x, 3.168), f(x, 3.485, .344), .042);
  }
  box(f, k.lime, 0, 3.783, .218, .931, .541, .329);
  box(f, k.shutter, .283, 3.763, .382, .256, .407, .024);
  const g = shift(f, -.134, .397);
  const rim = (i: number) => g(.226 * Math.cos(i * Math.PI / 6), 3.779 + .226 * Math.sin(i * Math.PI / 6));
  for (let i = 0; i < 12; i++) k.iron.triangle(g(0, 3.779), rim(i), rim(i + 1));
  for (let i = -5; i <= 5; i++) {
    const v = i * .037, a = Math.sqrt(.218 ** 2 - v * v);
    sheet(k.shutter, g, 3.77 + v, 3.784 + v, -a, a, .009);
  }
  k.roof.strut(g(0, 3.779, .003), g(0, 3.779, .027), .106, 7);
  k.shutter.chain([f(.426, 3.673, .257), f(.553, 3.59, .191), f(.604, 3.47, .081), f(.668, 3.276)], .071);
}

function rainPipe(k: Lane, f: Face, top: number, lip: number) {
  const d = .115;
  k.roof.chain([f(0, .057, .216), f(0, .217, d), f(0, top - .673, d),
    f(0, top - .298, lip), f(0, top - .149, lip)], .114, 6);
  for (const y of [.379, 2.374, top - .817]) {
    box(f, k.iron, 0, y, .073, .156, .043, .207);
    box(f, k.roof, 0, y + .073, .104, .132, .098, .133);
  }
}

function cables(k: Lane, f: Face, width: number, n: number, left: boolean) {
  const start = .323 - width / 2, dx = -2 * start / n;
  for (let i = 0; i <= n; i++) {
    const x = start + i * dx;
    box(f, k.iron, x, 3.327, .14, .064, .091, .312);
    if (i === n) continue;
    for (let j = 0; j < 2; j++) {
      const path = Array.from({ length: 5 }, (_, index) => {
        const t = index * .25;
        const y = 3.374 - t * (1 - t) * (.689 + .239 * j + .133 * (i % 2));
        return f(x + t * dx, y, .212 + j * .058);
      });
      k.iron.chain(path, j ? .022 : .046);
    }
  }
  const g = shift(f, left ? start : -start, 0);
  k.iron.chain([g(0, 3.366, .253), g(.029, 3.15, .209), g(.073, 2.828, .148), g(.073, 1.656, .113)], .051);
  box(g, k.roof, .07, 1.671, .113, .358, .465, .242);
  box(g, k.shutter, .069, 1.687, .227, .315, .413, .039);
  box(g, k.iron, .069, 1.745, .244, .188, .08, .036);
  for (let j = 0; j < 3; j++) sheet(k.roof, g, 1.532 + j * .027, 1.544 + j * .027, -.02, .16, .253);
}

// Ends of the short cross lanes and the rear of the two gatehouses.
// The gables have a fire wall with almost no oversail. The gatehouses
// have a much wider roof and timber corbels along the inner eaves.
export function courtyard(k: Lane, f: Face, width: number, top: number, n: number, seed: number,
  eaves: 'gable' | 'short' | 'wide') {
  const step = width / n, half = width / 2, left = seed % 2 === 0;
  box(f, k.brick, 0, .206, .023, width - .042, .914, .112);
  box(f, k.shutter, 0, .687, .032, width - .026, .082, .151);
  box(f, k.stain, 0, 3.169, .044, width - .011, .103, .153);
  box(f, k.brick, 0, 3.066, .038, width - .007, .137, .126);
  for (let j = 0; j < n; j++) {
    const i = j + seed;
    const g = shift(f, step * (j + .5 - n / 2), 0);
    const door = i % 4 === 1;
    if (door) laneDoor(k, g, Math.min(1.464, step * .493), i % 8 === 1 || eaves === 'gable');
    else sash(k, g, Math.min(i % 2 ? 1.671 : 1.584, step * .559), .973, 1.541, i);
    highSash(k, g, Math.min(i % 3 ? 1.487 : 1.695, step * .491), top - 2.337, i + 2);
    if (eaves !== 'wide') continue;
    for (const s of [-1, 1]) {
      const x = .342 * step * s;
      box(g, k.stain, x, top - .193, .298, .114, .117, .626);
      k.stain.strut(g(x, top - .586, .063), g(x, top - .209, .524), .089);
    }
  }
  if (eaves === 'wide' && width > 7) {
    const offset = n >= 5 ? 2 : 1;
    condenser(k, shift(f, -half + offset * step, 0));
  }
  if (eaves !== 'short') rainPipe(k, shift(f, (half - .324) * (left ? 1 : -1), 0), top,
    eaves === 'wide' ? .553 : .096);
  cables(k, f, width, Math.ceil(n / 2), left);
}
