import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { Members } from './space-shanghai-tower-members';
import { foot, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

// Clipped domes at the base of the granite screen.
export function topiary(f: Face, m: Members, x: number, y: number, d: number, r: number) {
  const p = (i: number, j: number) => {
    const angle = .742 * j, a = 2 * Math.PI * i / 9, radius = r * Math.cos(angle);
    return f(x + radius * Math.cos(a), y + r * .894 * Math.sin(angle), d + radius * Math.sin(a));
  };
  for (let i = 0; i < 9; i++) {
    for (let j = -1; j <= 1; j++) m.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j));
    m.triangle(p(i, 2), f(x, y + .894 * r, d), p(i + 1, 2));
  }
}

function retractable(k: Street, f: Face) {
  const { frame, dark } = k;
  const pitch = .217;
  for (let j = 0; j < 7; j++) {
    const x = .085 + j * pitch;
    for (const s of [-1, 1]) {
      frame.strut(f(x, .274, .279 * s), f(x, 1.513, .167 * s), .047);
      if (j === 6) continue;
      for (const i of [-1, 1]) {
        const u = x + pitch / 2;
        dark.strut(f(u - pitch * i / 2, .492, .218 * s), f(u + pitch * i / 2, 1.307, .149 * s), .043);
      }
    }
    frame.strut(f(x, 1.495, -.177), f(x, 1.495, .177), .058);
    box(f, dark, x, foot + .085, 0, .129, .168, .508);
  }
  const end = 6 * pitch + .24;
  box(f, frame, end, .739, 0, .284, 1.031, .712);
  box(f, dark, end, .874, .371, .247, .419, .056);
  box(f, k.warm, end, 1.134, .376, .164, .042, .072);
  for (const s of [-1, 1]) box(f, dark, end, .267, .26 * s, .143, .236, .081);
}

function returnWall(k: Street, granite: Members) {
  const { f, frame, dark, pier, hedge } = k;
  k.pavingBlock(f, granite, 30.09, .695, .593, 14.112, .452);
  box(f, pier, 30.09, .712, .593, 14.211, .123, .533);
  for (let i = 0; i <= 6; i++) {
    const x = 23.314 + i * 2.257;
    box(f, granite, x, 1.484, .608, .248, 2.207, .417);
    box(f, pier, x, 2.576, .608, .386, .102, .5);
    if (!i) continue;
    for (const y of [.943, 2.147])
      box(f, dark, x - 1.132, y, .64, 2.268, .059, .074);
    for (let j = 1; j <= 9; j++) {
      const u = x - j * .2257;
      box(f, dark, u, 1.559, .65, .037, 1.619, .036);
    }
  }
  k.pavingBlock(f, granite, 30.133, .584, 1.154, 13.846, .729);
  box(f, hedge, 30.133, .856, 1.154, 13.591, .641, .582);
  for (const x of [24.51, 26.32, 28.67, 30.814])
    topiary(f, hedge, x, 1.13, 1.104, .434);
  // Notice case and entrance speed disc, photographed facing the drive.
  for (const x of [33.767, 36.154]) frame.strut(f(x, .525, 1.263), f(x, 2.671, 1.263), .081);
  box(f, dark, 34.955, 1.994, 1.276, 2.683, 1.182, .164);
  box(f, frame, 34.955, 1.994, 1.374, 2.54, 1.043, .065);
  box(f, granite, 34.955, 2.634, 1.301, 2.837, .175, .475);
  for (const x of [34.106, 34.681, 35.242, 35.798]) {
    box(f, pier, x, 1.987, 1.426, .459, .723, .021);
    for (let i = 0; i < 5; i++)
      box(f, dark, x, 2.237 - i * .097, 1.446, i ? .368 : .221, i ? .023 : .048, .018);
  }
  const disc = shift(f, 32.393, 1.56, -.948);
  frame.strut(disc(0, foot), disc(0, 2.945), .056, 8);
  for (const [r, d, material] of [[.302, .052, granite], [.233, .069, pier]] as const) {
    const edge = (i: number) => disc(r * Math.cos(i * Math.PI / 12), 2.813 + r * Math.sin(i * Math.PI / 12), d);
    for (let i = 0; i < 24; i++) material.triangle(edge(i), edge(i + 1), disc(0, 2.813, d));
  }
  k.sign(disc, dark, '5', 0, 2.813, .094, .17, .268);
}

export function nameWall(k: Street) {
  const { hedge, pier, dark, frame } = k;
  const f = shift(k.f, 37.187, 9.104, -Math.PI / 2);
  const granite = k.add(exteriorFinish(k.finish('Red granite', 0x995f50, .081, .533, .072), 'cladding'));
  returnWall(k, granite);
  k.pavingBlock(f, granite, 0, 3.494, 0, 4.732, .451);
  for (const x of [-2.377, 2.377, 8.415]) {
    k.pavingBlock(f, granite, x, 3.752, .065, .533, .823);
    for (const [y, w] of [[3.436, .604], [3.667, .724], [3.844, .82]])
      box(f, granite, x, y, .065, w, .158, w + .277);
    box(f, dark, x, 3.58, .063, .626, .083, .904);
    if (x > 0) frame.strut(f(x, 3.888), f(x, 4.686), .041, 6);
  }
  for (const [y, w] of [[3.143, .532], [3.292, .681], [3.521, .781]]) {
    box(f, granite, 0, y, 0, 4.253, .157, w);
    box(f, dark, 0, y - .104, .012, 4.243, .052, w - .074);
  }
  box(f, dark, 0, 2.287, .266, 3.127, .876, .097);
  box(f, pier, 0, 2.313, .327, 3.108, .859, .121);
  k.sign(f, dark, '东业大厦', 0, 2.294, .422, 2.891, .615);
  k.pavingBlock(f, granite, 0, .806, .971, 4.906, 1.048);
  box(f, hedge, 0, .981, .936, 4.796, .402, .816);
  for (let j = -2; j <= 2; j++)
    topiary(f, hedge, .941 * j, 1.093, 1.028, .458 + .056 * Math.cos(j * 2.261));
  retractable(k, shift(f, 2.599, -.241));
  // Service covers at the edge of the narrow, unobstructed driveway.
  for (const d of [4.579, 6.481]) {
    box(f, dark, d, foot + .013, 1.275, .794, .023, .533);
    for (let n = -3; n <= 3; n++) box(f, frame, d + n * .101, foot + .021, 1.275, .03, .02, .514);
  }
  for (const [u, w] of [[5.176, 8.656], [16.372, 10.684]]) {
    k.pavingBlock(k.f, granite, u, .71, 1.195, w, .853);
    box(k.f, hedge, u, .916, 1.195, w - .233, .458, .638);
    for (const s of [-1, 1]) box(k.f, pier, u + s * (w / 2 - .089), .768, 1.195, .181, .198, .886);
  }
}
