import { digit, glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { arcade, both, right, type LaneKit } from './space-shanghai-banks31-laobaidu-xinmiao-kit';
import { xinmiao } from './space-shanghai-banks31-laobaidu-xinmiao-plan';
import { length, type Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

const { gateX, gateZ, half, fence } = xinmiao;

// Arched translucent roof, terracotta piers, the five characters and
// No. 9 on the southern post are all visible in the school photograph.
// https://www.021school.cn/schools/14292
function schoolSign(k: LaneKit, f: Face) {
  const { site, box, ivory, trim, aluminium, enamel } = k;
  const label = new Members(site.g, site.finish('Plum gate letters', 0x853960, .12, .562, .213));
  const w = 4.891, y = 3.211;
  box(ivory, f, 0, 2.889, .034, w, .666, .441);
  for (const v of [2.891, 3.53]) box(aluminium, f, 0, v, .223, w + .067, .043, .154);
  const pitch = w / 6;
  for (let j = 0; j <= 6; j++) {
    const x = -w / 2 + pitch * j;
    sheet(aluminium, f, 2.924, 3.531, x - .016, x + .016, .271);
    if (j === 6) break;
    if (j) {
      const ch = (['新', '苗', '幼', '儿', '园'] as const)[j - 1];
      glyph(label, f, ch, x + pitch / 2, y, .301, .457);
    } else {
      const u = x + pitch / 2;
      for (let i = 0; i < 16; i++) {
        const p = (n: number) => f(u + .186 * Math.cos(n * Math.PI / 8), y + .186 * Math.sin(n * Math.PI / 8), .279);
        enamel.triangle(f(u, y, .279), p(i), p(i + 1));
      }
      sheet(ivory, f, y - .175, y + .048, u - .016, u + .016, .291);
      for (const s of both) ivory.strut(f(u, y, .295), f(u + .126 * s, y + .092, .295), .023);
    }
  }
  label.flush();
  box(enamel, f, -half, 1.731, .364, .386, .212, .052);
  digit(ivory, f, 9, -half, 1.844, .402, .152);
  box(trim, f, half, 1.179, .366, .144, .248, .079);
  box(k.charcoal, f, half, 1.266, .412, .084, .093, .032);
}

function ironwork(k: LaneKit, f: Face) {
  const { aluminium, charcoal, box } = k;
  // Preserve the closed leaf in the skyline mesh. The thin side faces
  // and turned ornaments are removed there, leaving 126 face triangles.
  const bars = new Members(k.site.g, k.site.finish('East gate pickets', 0x312f32, .198, .487, .018));
  const edge = half - .32;
  const crown = (u: number) => 2.589 - .334 * u * u / (edge * edge);
  for (const s of both) {
    const count = 14;
    for (let i = 0; i <= count; i++) {
      const u = edge * i / count, y = crown(u);
      const m = i % 3 ? charcoal : aluminium;
      if (s === 1 || i) {
        box(m, f, u * s, .136, -.095, i === count || !i ? .064 : .031, y - .058, .064);
        sheet(bars, f, .136, y + .05, u * s - .021, u * s + .021, -.051);
        m.triangle(f(u * s - .041, y + .052, -.027), f(u * s + .041, y + .052, -.027), f(u * s, y + .194, -.027));
      }
      if (i) {
        const a = (i - 1) * edge / count;
        const l = Math.min(a * s, u * s), r = Math.max(a * s, u * s);
        bars.quad(f(l, crown(l) - .031, -.023), f(r, crown(r) - .031, -.023),
          f(r, crown(r) + .037, -.023), f(l, crown(l) + .037, -.023));
        for (const dy of [0, -.278])
          charcoal.strut(f(u * s, y + dy, -.054), f(a * s, crown(a) + dy, -.054), .045);
      }
    }
    for (const y of [.149, .672, 1.113]) {
      box(charcoal, f, s * edge / 2, y, -.058, edge, .061, .078);
      sheet(bars, f, y, y + .062, Math.min(s * edge, 0), Math.max(s * edge, 0), -.013);
    }
    for (let i = 0; i < 6; i++) {
      const x = s * edge * (i + .5) / 6;
      const p = (j: number) => f(x + .121 * Math.cos(j * Math.PI / 4),
        .929 + .136 * Math.sin(j * Math.PI / 4), .011);
      for (let j = 0; j < 8; j++) aluminium.strut(p(j), p(j + 1), .022);
    }
  }
  bars.flush();
}

export function entrance(k: LaneKit) {
  const { box, stone, ivory, terracotta, bulb, at, aluminium } = k;
  const f = at(gateX, gateZ, right);
  for (const s of both) {
    box(terracotta, f, s * half, -.381, 0, .592, 3.292, .704);
    box(stone, f, s * half, .041, 0, .644, .253, .758);
    box(ivory, f, s * half, 2.793, 0, .677, .124, .777);
    box(bulb, f, s * (half - .319), 2.711, -.044, .124, .102, .231);
  }
  arcade(k, f, 3.186, 7.956, .927, -2.722, .951, 18);
  box(ivory, f, 0, 2.867, -1.357, 4.822, .116, 2.517);
  box(bulb, f, 0, 2.808, -1.623, 1.843, .073, .196);
  schoolSign(k, f);
  ironwork(k, f);
  for (let i = 1; i < fence.length; i++) {
    const [x, z] = fence[i - 1], [u, d] = fence[i];
    const w = length(fence[i - 1], fence[i]), side = at(x, z, Math.atan2(d - z, u - x));
    const n = Math.ceil(w / 4.33), front = i === 1 || i === 5;
    box(stone, side, w / 2, -.375, 0, w, front ? .878 : 1.614, .251);
    box(ivory, side, w / 2, front ? .489 : 1.212, 0, w, .103, .297);
    for (const y of front ? [.743, 1.572, 1.816] : [1.498, 1.762])
      box(aluminium, side, w / 2, y, 0, w, .071, .079);
    for (let j = 0; j < n; j++) {
      const a = j * w / n;
      if (j || i !== 1) box(ivory, side, a, -.368, 0, .281, 2.273, .291);
      const bars = front ? 21 : 10;
      for (let l = 1; l < bars; l++) {
        const b = a + l * w / n / bars;
        aluminium.strut(side(b, front ? .531 : 1.28), side(b, 1.854), .036);
      }
    }
  }
}
