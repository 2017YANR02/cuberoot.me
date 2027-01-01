import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';
import { topiary } from './space-shanghai-banks31-shiliupu-dongye-gate';

function wheel(k: Pick<Street, 'dark' | 'frame'>, f: Face, x: number) {
  const rim = (i: number) => {
    const a = Math.PI * i / 8;
    return f(x + .333 * Math.cos(a), .481 + .333 * Math.sin(a));
  };
  for (let i = 0; i < 16; i++) {
    k.dark.strut(rim(i), rim(i + 1), .046);
    if (i % 2 === 0) k.frame.strut(rim(i), f(x, .481), .011);
  }
}

export function bike(k: Pick<Street, 'dark' | 'frame'>, f: Face) {
  const { frame, dark } = k;
  wheel(k, f, -.565);
  wheel(k, f, .565);
  const crank = f(-.084, .483), saddle = f(-.214, .961), head = f(.381, .921);
  const rear = f(-.565, .481);
  for (const point of [saddle, rear, head]) frame.strut(crank, point, .044);
  frame.strut(rear, saddle, .034);
  frame.strut(saddle, head, .039);
  frame.strut(f(.565, .481), f(.302, 1.168), .044);
  dark.strut(f(.301, 1.158, -.293), f(.301, 1.158, .293), .045, 6);
  frame.strut(saddle, f(-.249, 1.071), .037);
  box(f, dark, -.249, 1.104, 0, .266, .079, .158);
  frame.strut(f(-.165, .523), f(-.231, .147, .224), .026);
}

function raisedBeds(k: Street) {
  const { f, hedge, roof, pier } = k;
  for (const [x, z, w, d] of [[-23.8, 3.128, 9.31, 3.726], [-6.801, 6.964, 9.13, 3.324],
    [-52.7, -8.653, 12.27, 2.543], [-5.569, -41.13, 17.172, 5.228]]) {
    k.pavingBlock(f, pier, x, .616, z, w, d);
    box(f, hedge, x, .667, z, w - .224, .197, d - .259);
    box(f, hedge, x, .931, z + d * .244, w - 1.259, .591, .633);
    for (const s of [-1, 1]) {
      topiary(f, hedge, x + s * (w / 2 - 1.321), 1.151, z - d * .173, .678);
      box(f, roof, x + s * (w / 2 - .113), .641, z, .265, .104, d + .077);
    }
    k.groveTree(x, z, 5.17 + .718 * Math.sin(x));
  }
  for (let i = 0; i < 5; i++)
    bike(k, shift(f, -10.293 + 1.455 * i, 4.446, -.367 + .047 * i));
}

// A pair of steel exercise stations in the communal garden.
function exercise(k: Street, f: Face) {
  const lime = k.bronze, { dark, frame } = k;
  for (const x of [-1.792, 0, 1.792]) {
    k.pavingBlock(f, dark, x, .267, 0, .426, .428);
    lime.strut(f(x, .26), f(x, 2.114), .115, 7);
    frame.strut(f(x, 2.109), f(x, 2.191), .147, 7);
  }
  frame.strut(f(-1.795, 1.934), f(0, 1.934), .055, 7);
  frame.strut(f(0, 1.35), f(1.795, 1.35), .055, 7);
  for (const x of [.433, 1.362]) {
    lime.strut(f(x, 1.344), f(x, .471), .071, 6);
    box(f, dark, x, .43, .079, .252, .089, .48);
  }
}

export function garden(k: Street) {
  raisedBeds(k);
  exercise(k, shift(k.f, -38.862, -38.869, -.269));
  for (const [x, z, h] of [[-63.75, -16.493, 7.681], [-66.15, -35.7, 6.141], [-48.7, -42.8, 6.854],
    [-27.7, -41.533, 6.11], [-20.16, -36.861, 5.794], [14.911, -44.272, 6.283]]) {
    k.tree(x, z, 3.236, 3.316, h, x * .142);
  }
}
