import { glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { at, both, east, edge, frame, yanlordKit, type YanlordKit } from './space-shanghai-banks31-laobaidu-yanlord-kit';
import { yanlord } from './space-shanghai-banks31-laobaidu-yanlord-plan';
import { block, length, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

const { anchor, gate, requires, booth, wall, corner, avenue } = yanlord;

function name(k: YanlordKit, f: Face, x: number, span: number) {
  // Individual cream stone courses around four inset red plaques.
  for (let j = 0; j < 7; j++) {
    const stagger = j % 2 === 0 ? 0 : .473;
    for (let i = -13; i <= 13; i++) {
      const u = i * .946 + stagger;
      if (Math.abs(u) > span / 2 - .47) continue;
      const y = .092 + .308 * j;
      sheet((7 * i + 5 * j) % 9 === 0 ? k.paint : k.ivory, f, y, y + .284, u - .463, u + .463, .257);
    }
  }
  for (const [j, ch] of (['仁', '恒', '广', '场'] as const).entries()) {
    const u = x + (j - 1.5) * 2.473;
    k.box(k.red, f, u, .539, .27, 1.427, 1.247, .112);
    glyph(k.brass, f, ch, u, 1.176, .364, .924);
  }
}

function perimeter(k: YanlordKit, plan: Plan) {
  const { box, stone, paint, ivory, red } = k;
  for (let j = 1; j < plan.length; j++) {
    const f = edge(plan[j - 1], plan[j]), span = length(plan[j - 1], plan[j]);
    const signs = plan === avenue && j === 2;
    box(signs ? stone : paint, f, 0, -.386, 0, span + .051, 2.601, .428);
    box(stone, f, 0, -.069, 0, span + .059, .434, .472);
    box(ivory, f, 0, 2.162, 0, span + .161, .213, .621);
    if (signs) {
      name(k, f, -3.838, span);
      continue;
    }
    const n = Math.max(1, Math.ceil(span / 5.124));
    for (let i = 1; i < n; i++) {
      const u = (i / n - .5) * span;
      box(stone, f, u, .139, 0, .267, 2.119, .598);
      box(red, f, u, 2.252, 0, .492, .187, .721);
    }
    for (const s of both) {
      sheet(stone, f, .452, .51, -span / 2, span / 2, s * .231);
      for (let i = 0; i < n; i++) {
        const u = ((i + .5) / n - .5) * span;
        sheet(ivory, f, 1.764, 1.933, u - .375 * span / n, u + .375 * span / n, s * .224);
      }
    }
  }
}

function guard(k: YanlordKit) {
  const { box, stone, glass, aluminium, ivory, red, light } = k;
  const [l, a, r, b] = booth, x = (l + r) / 2, z = (a + b) / 2, w = r - l, d = b - a;
  box(stone, frame, x, -.37, z, w, .619, d);
  box(red, frame, x, .247, z, w - .313, 1.092, d - .318);
  box(glass, frame, x, 1.332, z, w - .427, 1.743, d - .433);
  for (const s of both) for (const t of both) {
    box(ivory, frame, x + s * (w / 2 - .227), .089, z + t * (d / 2 - .226), .264, 3.146, .254);
  }
  for (const s of both) {
    const f = at(x + w / 2 * s, z, east * s);
    for (const u of [-1.045, 0, 1.045]) box(aluminium, f, u, 1.313, -.219, .089, 1.837, .153);
    box(ivory, f, 0, 1.265, -.126, d - .081, .145, .284);
    box(light, f, 0, 3.037, .311, 2.734, .06, .216);
  }
  box(ivory, frame, x, 3.084, z, w + 1.149, .243, d + 1.274);
  box(red, frame, x, 3.316, z, w + 1.021, .369, d + 1.218);
  box(stone, frame, x, 3.684, z, w + .827, .14, d + 1.013);
}

export const yanlordGate: ShanghaiSite = {
  key: gate, ways: [], requires,
  build(lots, material) {
    const k = yanlordKit(block('Yanlord Plaza Gate', anchor, lots, material));
    for (const plan of [wall, corner, avenue]) perimeter(k, plan);
    guard(k);
    const tree = courtyardTrees(k.site, 'Residential hedge', 0x495f33, .023, .597);
    const points = [[-42.572, 30.465], [-51.764, 57.736], [-63.032, 87.351], [-79.352, 120.195],
      [-64.236, 131.707], [-45.344, 134.721], [-21.63, 136.778], [26.31, 139.787],
      [37.084, 133.731], [44.297, 111.652], [60.509, 24.986], [60.263, 9.161],
      [-47.371, 42.311], [-58.729, 73.121], [-69.271, 98.174], [-73.893, 109.563],
      [-73.876, 129.229], [-55.717, 132.751], [-35.867, 136.331]];
    points.forEach(([u, v], i) => tree([...frame(u, -.053, v), 3.054 + .927 * Math.cos(i), 7.418 + Math.sin(i * 1.72),
      3.576, 3.012, 2.122 * i, i % 2 ? 2 : 1, 4881 + i]));
    return k.done();
  },
};
