import { frame } from './space-shanghai-banks31-dongjiadu-sino-court';
import { courtWay, play, playKey, rails, seat, shade } from './space-shanghai-banks31-dongjiadu-sino-court-plan';
import { centre, ground } from './space-shanghai-banks31-dongjiadu-sino-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { front, length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, panel, post, top, turn } from './space-shanghai-raffles-one-kit';

function railing(k: Landscape, f: Face, w: number) {
  const r = w / 2, n = Math.max(1, Math.round(w / 4.852));
  const d = w / n;
  box(k.granite, 0, .253, 0, w + .034, .589, .279, f);
  box(k.paving, 0, .501, 0, w + .072, .147, .365, f);
  for (const y of [.633, 1.852, 2.127]) box(k.steel, 0, y, 0, w, .065, .084, f);
  for (let i = 0; i < n; i++) {
    const x = i * d - r;
    box(k.paving, x, 1.274, 0, .353, 1.992, .396, f);
    box(k.granite, x, 2.225, 0, .473, .153, .51, f);
    box(k.paving, x, 2.328, 0, .522, .096, .527, f);
    for (const s of both) {
      const g = turn(f, x, s * .2, s > 0 ? 0 : Math.PI);
      panel(k.steel, 0, 1.465, .023, .153, .97, g);
      if (i % 2 === 0) panel(k.light, 0, 1.573, .044, .044, .507, g);
    }
    const m = Math.max(3, Math.ceil(d / .247));
    for (let j = 1; j < m; j++) {
      const u = x + d * j / m;
      for (const s of both) {
        panel(k.steel, 0, 1.379, .024, .045, 1.516, turn(f, u, 0, s > 0 ? 0 : Math.PI));
        panel(k.steel, 0, 1.379, .022, .048, 1.516, turn(f, u, 0, s * Math.PI / 2));
      }
    }
  }
}

function boundary(k: Landscape) {
  for (const line of rails) {
    const p = line.map(k.project);
    for (let i = 1; i < p.length; i++)
      railing(k, front(p[i - 1], p[i]), length(p[i - 1], p[i]));
    const [x, z] = p[p.length - 1];
    box(k.paving, x, 1.222, z, .371, 2.161, .398);
    box(k.granite, x, 2.286, z, .507, .141, .539);
  }
}

function pergola(k: Landscape) {
  const f = frame(k, shade);
  const x = shade.w / 2 - .303, z = shade.d / 2 - .378;
  box(k.granite, 0, .138, 0, shade.w, .172, shade.d, f);
  top(k.paving, -x, x, -z, z, .231, f);
  for (const s of both) {
    const g = turn(f, 0, 0, s > 0 ? 0 : Math.PI);
    for (const u of both) {
      box(k.paving, u * x, 1.817, z, .323, 3.577, .334, g);
      box(k.steel, u * x, .419, z, .428, .476, .446, g);
      box(k.steel, u * x, 3.362, z, .397, .357, .395, g);
    }
    box(k.steel, x, 3.389, 0, .276, .283, z * 2 + .514, g);
    box(k.bark, 0, 3.538, z, x * 2 + .751, .384, .297, g);
    box(k.light, x, 3.236, 0, .046, .049, z * 1.647, g);
  }
  const n = 31;
  for (let i = 0; i <= n; i++) {
    const v = (i / n - .5) * z * 2;
    box(k.bark, 0, 3.666, v, shade.w - .071, .227, .144, f);
    box(k.steel, 0, 3.792, v, shade.w, .086, .16, f);
  }
  const g = frame(k, seat);
  box(k.granite, 0, .444, 0, .836, .48, seat.d - .192, g);
  for (let j = -3; j <= 3; j++) box(k.bark, j * .155, .731, 0, .13, .104, seat.d, g);
  for (const s of both) box(k.steel, 0, .806, s * seat.d / 3, .967, .153, .101, g);
}

// Only an irregular dark-blue surface, two round marks and angled light
// stripes are visible here. Avoid inventing the equipment of a sports court.
function playArea(k: Landscape) {
  const f = frame(k, play);
  const blue = k.paint('Play surface', 0x425b93, .013, .811, .077, 'tarmac');
  const pale = k.paint('Blue inlays', 0x6581af, .054, .836, .094, 'tarmac');
  const map = (outline: Plan) => outline.map(([x, z]) => planPoint(f, x, z));
  const shape = map([
    [-11.546, -5.114], [-8.919, -6.922], [-5.878, -7.458], [-2.067, -6.401], [.718, -3.728],
    [4.729, -3.653], [8.135, -2.465], [10.017, -.403], [11.209, 2.469], [10.733, 4.847],
    [8.37, 6.721], [4.884, 7.145], [2.334, 6.265], [.129, 4.806], [-2.468, 4.592],
    [-5.264, 5.741], [-8.886, 5.28], [-11.546, 4.56],
  ]);
  k.fill(blue, shape, ground + .014);
  const ring = (x: number, z: number, r: number, width: number, level: number, white = false) => {
    const line = Array.from({ length: 41 }, (_, i): Point => {
      const a = Math.PI * i / 20;
      return planPoint(f, x + r * Math.cos(a), z + r * Math.sin(a));
    });
    k.strip(white ? k.paving : pale, line, width, ground + level);
  };
  for (const [x, z, r] of [[-8.007, 1.569, 1.343], [-4.128, -4.769, .658],
    [5.776, 1.216, 2.469], [6.488, 4.154, 1.269]]) {
    ring(x, z, r, .118, .03, x < 0);
    ring(x, z, r + .408, .216, .035);
  }
  const chevrons: Plan[] = [
    [[-7.914, -5.284], [-2.769, -.532], [-6.015, 3.177]],
    [[-2.452, .004], [.224, -2.276], [1.621, -.976], [-2.249, 2.826]],
    [[1.317, 2.872], [3.693, 5.329], [6.029, 5.729], [9.704, 3.541]],
  ];
  for (const p of chevrons)
    for (const s of both) k.strip(pale, map(p), .139, ground + .041, .379 * s);
  for (const [x, z] of [[-9.138, -2.441], [-.395, 1.073], [9.101, 1.611]])
    k.fill(pale, ellipse(.56, .56, 16).map(([u, v]) => planPoint(f, x + u, z + v)), ground + .048);
  for (const s of both) {
    const g = turn(f, -12.09, s * 3.166, 0);
    post(k.paving, 0, .359, 0, .379, .464, 12, .381, g);
    post(k.bark, 0, .611, 0, .422, .112, 12, .43, g);
  }
}

export const sinoPlay: ShanghaiSite = {
  key: playKey, ways: [], requires: [courtWay],
  build(lots, material, _font, roads) {
    const k = landscape('Sino Park play court', centre, 0, lots, material, roads);
    boundary(k);
    pergola(k);
    playArea(k);
    return k.build();
  },
};
