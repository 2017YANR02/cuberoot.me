import { front, length } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { foot, street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

function towerBase(k: Street) {
  const { frame, dark, roof, bronze, warm } = k;
  const outline = k.outline(858838998);
  const axis = shift(front(outline[7], outline[8]), -length(outline[7], outline[8]) / 2, 0);
  // The office drum and the straight wing have a common raised curb.
  const point = (i: number) => {
    const a = (164 + 226 * i / 30) * Math.PI / 180;
    return axis(29.29 + 14.573 * Math.cos(a), 0, -19.04 + 14.573 * Math.sin(a));
  };
  for (let i = 0; i < 30; i++) {
    const a = point(i), b = point(i + 1);
    const f = front([a[0], a[2]], [b[0], b[2]]);
    const w = Math.hypot(a[0] - b[0], a[2] - b[2]);
    box(f, roof, 0, .351, .148, w + .142, .506, .563);
    box(f, bronze, 0, .588, .267, w + .108, .086, .407);
    box(f, frame, 0, 3.846, .047, w + .083, .106, .215);
    box(f, dark, 0, 5.284, .244, w + .161, .228, .738);
    if (i % 2 === 0) box(f, warm, 0, 5.129, .492, w * .761, .094, .132);
  }
  const west = shift(axis, .828, -5.6, Math.PI / 2);
  // The canopy is centred over this entrance on Zhongshan South Road.
  const apron = shift(west, 0, 5.734);
  for (let j = 0; j < 2; j++)
    box(apron, k.pier, 0, .177 - j * .045, .07 + j * .236, 7.412 + j * .48, .168, 2.857 + .479 * j);
  for (const s of [-1, 1]) {
    const post = shift(west, s * 4.014, .382);
    box(post, bronze, 0, 2.425, 0, .337, 4.592, .722);
    sheet(warm, post, 1.257, 2.821, -.032, .032, .387);
    box(apron, dark, s * 3.673, .404, 1.912, .331, .504, .328);
    frame.strut(apron(s * 3.673, .627, 1.912), apron(s * 3.673, 1.181, 1.912), .117, 8);
  }
}

export const fuxingStreet = street('shiliupuFuxing2', 'shiliupuFuxingStreet', [858838998], [48.3, 3244.8], k => {
  const { f, roof, frame, dark, bronze, pier, hedge } = k;
  k.island([[22.973, 75.274], [98.695, 75.274], [102.796, 101.566],
    [103.581, 123.875], [99.978, 131.668], [81.665, 132.542], [77.223, 139.682],
    [43.531, 138.972], [36.786, 129.634]]);
  // A darker setback follows the service drive between the two offices.
  box(f, roof, 61.738, foot, 78.619, 60.337, .038, 5.621);
  for (let i = 0; i <= 10; i++) box(f, pier, 34.326 + i * 5.467, foot + .017, 78.619, .104, .042, 4.762);
  for (const [u, d, turn] of [[31.471, 87.653, -.233], [34.76, 105.061, .416],
    [41.988, 125.819, .543], [51.567, 133.38, -.013], [68.676, 133.79, .013],
    [83.261, 113.524, .44], [90.128, 121.915, -.377], [95.631, 101.72, .798]]) {
    k.tree(u, d, 5.357, 4.231, 8.167 + Math.sin(u) * 1.058, turn);
  }
  for (const d of [85.108, 111.932]) k.lamp(96.596, d, .7, 5.253);
  k.lamp(58.734, 136.832, Math.PI * .561);
  for (const [u, d, l, r] of [[34.102, 94.763, 12.527, 1.343], [57.554, 129.865, 22.773, .028],
    [89.214, 115.686, 17.137, .782], [77.843, 107.865, 7.683, 1.011]]) {
    const bed = shift(f, u, d, r);
    box(bed, roof, 0, .302, 0, l + .229, .362, 2.051);
    box(bed, hedge, 0, .694, 0, l, .513, 1.737);
    box(bed, frame, 0, .47, 1.001, l + .193, .139, .233);
    for (const x of [-2.098, 2.098]) {
      box(bed, dark, x, .342, 1.236, 2.934, .434, .526);
      for (const t of [-1, 0, 1]) box(bed, bronze, x, .583, 1.284 + .171 * t, 3.064, .087, .138);
    }
  }
  towerBase(k);
});
