import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';

// Recess the frame behind two masonry shoulders. The wood, rails and
// glazing use separate depths so they also read almost along the wall.
export function sash(k: Lane, f: Face, w: number, y: number, h: number, i: number) {
  const a = w / 2, top = y + h;
  const timber = i % 3 ? k.stain : k.red, blocked = i % 5 === 0;
  const stone = i % 2 ? k.shutter : k.lime;
  const rail = top - h * .281;
  sheet(k.iron, f, y - .069, top + .058, -a - .078, a + .078, .043);
  for (const s of [-1, 1]) {
    cap(f, timber, s * (a + .019), (y + top) / 2, .074, .082, h + .122, .113);
    cap(f, stone, s * (a + .107), (y + top) / 2, .063, .097, h + .167, .159);
  }
  box(f, stone, 0, y - .088, .109, w + .439, .098, .255);
  sheet(k.brick, f, y - .193, y - .135, -a - .138, a + .138, .061);
  box(f, i % 2 ? k.brick : k.shutter, 0, top + .126, .067, w + .395, .198, .174);
  for (const height of [y, top, rail])
    timber.strut(f(-a - .016, height, .091), f(a + .016, height, .091), .094, 4, .072);
  sheet(k.glass, f, y, top, -a, a, .061);
  const n = i % 3 ? 3 : 4;
  for (let j = 1; j < n; j++) {
    const x = w * (j / n - .5);
    cap(f, timber, x, (y + top) / 2, .086, .051, h, .061);
  }
  if (blocked) {
    const fill = i % 3 ? k.wood : k.shutter;
    sheet(fill, f, y + .032, rail - .032, -a, a, .145);
    for (let j = 1; j < 6; j++) {
      const x = w * (j / 6 - .5);
      sheet(k.stain, f, y + .034, rail - .034, x - .006, x + .007, .153);
    }
    for (const t of [.174, .809]) box(f, timber, 0, y + t * (rail - y), .164, w, .084, .045);
  } else {
    for (const s of [-1, 1]) {
      const x = (a + .039) * s;
      cap(f, k.iron, x, (rail + y) / 2, .154, .057, rail - y, .097);
      const r = (rail + y) / 2 + s * .446;
        k.iron.strut(f(-a - .041, r, .177), f(a + .041, r, .177), .041, 4, .038);
    }
    for (let j = -4; j <= 4; j++) {
      const x = w * j * .107;
      sheet(k.iron, f, y + .021, rail - .024, x - .013, x + .012, .207);
    }
  }
}

// Reserve solid mullions for the ground floor, but keep the upper
// jambs and lintels in relief for views from beneath the windows.
export function highSash(k: Lane, f: Face, w: number, y: number, i: number) {
  const a = w / 2, top = y + 1.611, rail = top - .398;
  const timber = i % 3 ? k.stain : k.red, blocked = i % 4 === 0;
  sheet(timber, f, y - .057, top + .061, -a - .063, a + .063, .054);
  sheet(k.glass, f, y, top, -a, a, .071);
  const stone = i % 2 ? k.shutter : k.lime;
  for (const sign of [-1, 1]) {
    cap(f, stone, sign * (a + .109), (y + top) / 2, .06, .086, top - y, .132);
    const m = w * sign / 6;
    sheet(timber, f, y, top, m - .025, m + .026, .103);
  }
  sheet(timber, f, rail - .031, rail + .048, -a, a, .108);
  box(f, stone, 0, y - .045, .11, w + .431, .092, .251);
  box(f, k.brick, 0, top + .084, .073, w + .419, .17, .163);
  if (blocked) {
    sheet(k.wood, f, y + .029, rail - .034, -a, a, .113);
    for (let j = 1; j < 6; j++) {
      const m = w * (j / 6 - .5);
      sheet(k.stain, f, y + .031, rail - .036, m - .009, m + .009, .128);
    }
    for (const t of [.174, .809]) sheet(k.stain, f, y + t, y + t + .074, -a, a, .136);
  } else if (i % 2) sheet(timber, f, y + .524, y + .555, -a, a, .084);
}

function doorLeaf(k: Lane, f: Face, a: number, s: number) {
  const g = shift(f, s * (a * .5 + .005), .137);
  // Timber panels below the kick rail, narrower shoulder pieces above.
  for (const [y, h] of [[.548, .464], [1.453, 1.052]]) {
    const edge = a / 2 - .079, rise = h / 2;
    sheet(k.red, g, y - rise, y + rise, -edge, edge, 0);
    for (const t of [-1, 1]) {
      const u = t * edge;
      cap(g, k.stain, u, y, .008, .039, h + .024, .039);
      box(g, k.stain, 0, y + t * rise, .012, 2 * edge, .044, .038);
    }
  }
  for (const y of [.522, 1.793]) {
    const u = s * a * .449;
    box(g, k.iron, u, y, .039, .126, .057, .051);
  }
  const x = -s * a * .285;
  box(g, k.iron, x, 1.071, .046, .085, .184, .027);
  box(g, k.iron, x, 1.102, .083, .068, .051, .065);
}

export function laneDoor(k: Lane, f: Face, w: number, patched: boolean) {
  const a = w / 2;
  box(f, k.stain, 0, 1.327, .065, w + .18, 2.622, .122);
  sheet(k.glass, f, 2.14, 2.566, -a, a, .139);
  for (let j = -2; j <= 2; j++) cap(f, k.stain, j * w / 6, 2.348, .143, .039, .455, .073);
  box(f, k.stain, 0, 2.137, .136, w + .079, .088, .128);
  for (const s of [-1, 1]) {
    const x = (a + .132) * s;
    cap(f, k.stain, a * s, 1.309, .099, .098, 2.607, .156);
    cap(f, k.brick, x, 1.291, .093, .184, 2.709, .194);
    k.pavingBlock(f, k.brick, x, .379, .117, .224, .267);
    box(f, k.lime, x, 2.518, .123, .24, .124, .251);
    box(f, k.brick, x, 2.612, .127, .267, .071, .274);
    if (!patched) doorLeaf(k, f, a, s);
  }
  if (patched) {
    sheet(k.brick, f, .056, 2.096, -a, a, .134, 0, 0, w, 2.04);
    sheet(k.shutter, f, .177, 1.812, -a + .067, a - .047, .145);
  }
  k.pavingBlock(f, k.brick, 0, .136, .137, w + .119, .318);
  box(f, k.lime, 0, 2.745, .108, w + .508, .259, .239);
  box(f, k.shutter, 0, 2.741, .231, w + .183, .152, .032);
  box(f, k.brick, 0, 2.886, .124, w + .658, .079, .293);
  box(f, k.lime, 0, 2.954, .126, w + .706, .066, .328);
}
