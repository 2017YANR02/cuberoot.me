import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { floor, type Hall } from './space-shanghai-banks31-shiliupu-qianye-kit';
import { columns, foreword } from './space-shanghai-banks31-shiliupu-qianye-plan';

// Mounting silk, scroll rods, red seals and freehand marks describe the
// display at walking scale. These are studies, not facsimiles of exhibits.
function scroll(k: Hall, f: Face, index: number, single = false) {
  const { ink, paper, wood, mat } = k;
  const w = single ? .753 : .543;
  box(f, wood, 0, 2.093, .051, w * 2 + .072, 2.781, .091);
  sheet(mat, f, .737, 3.448, -w, w, .112);
  sheet(paper, f, .996, 3.291, -w + .068, w - .068, .123);
  for (const y of [.951, 3.327]) box(f, ink, 0, y, .135, w * 2 - .108, .046, .042);
  const seal = index % 3 === 1 ? 1.279 : 1.139;
  sheet(wood, f, seal, seal + .091, -w + .174, -w + .267, .139);
  sheet(wood, f, seal + .105, seal + .173, -w + .174, -w + .244, .139);
  if (single) {
    // Two large brush studies, 古 and 永.
    const strokes = index ? [
      [-.18, 2.987, .235, 2.886, .093, 2.721],
      [-.291, 2.535, .032, 2.599, .013, 1.473, -.196, 1.673],
      [-.552, 2.245, -.21, 2.291, -.383, 1.981, -.598, 1.733],
      [.394, 2.629, .177, 2.319, .057, 2.256],
      [.059, 2.366, .293, 2.033, .617, 1.831],
    ] : [
      [-.558, 2.595, -.159, 2.681, .563, 2.742],
      [.132, 3.127, .011, 2.423, -.044, 2.159],
      [-.291, 2.103, -.212, 1.511],
      [-.271, 2.067, .371, 2.169, .236, 1.604],
      [-.244, 1.551, .316, 1.618],
    ];
    for (const path of strokes) {
      for (let i = 2; i < path.length; i += 2) {
        const a = path[i - 2], b = path[i - 1], x = path[i], y = path[i + 1];
        const t = Math.atan2(y - b, x - a), c = Math.cos(t), s = Math.sin(t);
        const w = i === path.length - 2 ? .044 : .081;
        ink.quad(f(a + .053 * s, b - .053 * c, .147), f(x + w * s, y - w * c, .147),
          f(x - w * s, y + w * c, .147), f(a - .076 * s, b + .076 * c, .147));
      }
    }
    return;
  }
  const n = index % 2 ? 3 : 2;
  for (let c = 0; c < n; c++) {
    const x = (c + .5 - n / 2) * .71 / n;
    for (let j = 0; j < 7 + c; j++) {
      const seed = (index + 3) * 37 + c * 41 + j * 5;
      const y = 3.047 - .211 * j + Math.sin(seed) * .048;
      const a = x + .066 * Math.cos(seed), h = .028 + .013 * Math.cos(seed * .6);
      ink.quad(f(x - .088, y - .016, .152), f(x + .073, y + h, .152),
        f(x + .103, y + .071, .152), f(x - .081, y + .022, .152));
      ink.quad(f(a - .023, y - .119, .155), f(a + .026, y - .077, .155),
        f(x + .018, y + .111, .155), f(x - h, y + .089, .155));
      ink.triangle(f(x - .086, y - .06, .16), f(x + .078, y - .114, .16), f(a, y - .004, .16));
    }
  }
}

export function gallery(k: Hall) {
  const { f, ink, paper, wood, mat, warm } = k;
  const front = shift(f, 0, foreword[3]);
  const back = shift(f, 0, foreword[2], Math.PI);
  for (const face of [front, back]) {
    sheet(paper, face, .167, 2.615, -1.672, 1.672, .021);
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * .272;
      sheet(mat, face, .297, .647 + Math.sin(i * .655) * .126, x - .098, x + .094, .025);
    }
    box(face, wood, 0, 2.785, .031, 3.766, .189, .224);
    box(face, warm, 0, 2.691, .093, 3.411, .056, .063);
  }
  k.sign(front, ink, '胡问遂艺术馆', 0, 1.874, .042, 1.932, .34);
  k.sign(front, wood, '陈列展览', 0, 1.267, .038, .882, .183);
  k.sign(back, ink, '胡问遂', 0, 1.896, .041, 1.579, .496);
  k.sign(back, wood, '生平陈列', 0, 1.317, .042, 1.027, .201);
  for (const c of columns) {
    const x = (c[0] + c[1]) * .5, d = (c[2] + c[3]) * .5;
    box(f, k.grey, x, .104, d, .569, .374, .586);
    for (const [y, w] of [[.32, .525], [3.947, .556], [4.156, .699]]) {
      box(f, wood, x, y, d, w, .149, w);
    }
  }
  box(f, wood, 0, 4.414, -25.393, 17.998, .472, .337);
  for (const s of [-1, 1]) {
    const wall = shift(f, s * 8.989, -26.529, s * Math.PI / 2);
    for (let i = -2; i <= 2; i++) scroll(k, shift(wall, i * 1.436, 0), 5 + i + s * 3);
    box(wall, mat, 0, .158, .024, 8.299, .392, .117);
    box(wall, warm, 0, .364, .092, 8.108, .041, .084);
    const beam = shift(f, s * 2.974, -25.393);
    for (const r of [-1, 1]) {
      wood.strut(beam(0, 3.889), beam(r * 1.246, 4.444), .112, 6);
      wood.strut(beam(0, 3.921), beam(0, 4.491, r * 1.11), .112, 6);
    }
  }
  const rear = shift(f, 0, -30.724);
  box(rear, mat, 0, 2.153, .037, 6.092, 3.658, .072);
  sheet(paper, rear, .483, 3.873, -2.931, 2.931, .082);
  k.sign(rear, ink, '胡问遂艺术馆', 0, 2.497, .097, 4.232, .652);
  k.sign(rear, ink, '生平陈列', 0, 1.506, .097, 1.87, .351);
  for (const s of [-1, 1]) {
    scroll(k, shift(rear, s * 4.574, 0), s < 0 ? 0 : 1, true);
    for (const j of [1, 2]) scroll(k, shift(rear, s * (5.106 + j * 1.336), 0), j + s + 2);
  }
  box(rear, wood, 0, 3.937, .053, 18.003, .137, .243);
  box(rear, warm, 0, 3.866, .121, 17.736, .042, .071);
  box(rear, k.grey, 0, floor + .121, .042, 18.017, .286, .127);
}
