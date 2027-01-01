import { between, front, planPoint, type Plan } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { annex, crown, ground, pitch, type MetalBlock } from './space-shanghai-banks31-shiliupu-tunnel-kit';

// Published visits describe a glazed lift to the fifth-floor gallery.
// Fit its exposed side into the recess between the two surveyed volumes.
export function lift(k: MetalBlock, p: Plan) {
  const { dark, silver, oxide, frame, warm } = k;
  const loft = [p[10], p[9], between(p[9], p[4], .412), between(p[10], p[3], .418)];
  k.slab(loft, annex + .148, crown + 1.196 - annex, k.pier);
  k.slab(loft, crown + 1.321, .158, oxide);
  const f = front(p[10], p[9]);
  const bottom = .217, head = crown + 1.373;
  const arc = (i: number, r = 2.136) => {
    const a = Math.PI * i / 14;
    return [-r * Math.cos(a), .235 + r * Math.sin(a)] as const;
  };
  const ring = (r: number) => [planPoint(f, -r, -.106),
    ...Array.from({ length: 15 }, (_, i) => planPoint(f, ...arc(i, r))), planPoint(f, r, -.106)];
  const pt = (i: number, h: number, r?: number) => {
    const [u, d] = arc(i, r);
    return f(u, h, d);
  };
  k.foundation(ring(2.327), .481, oxide);
  k.slab(ring(2.292), head - .396, .522, silver);
  k.slab(ring(2.359), head + .098, .124, dark);
  sheet(oxide, f, bottom, head, -2.199, 2.199, .059);
  for (const s of [-1, 1]) {
    box(f, silver, s * 2.177, (head + bottom) / 2, .139, .283, head - bottom, .567);
    box(f, dark, s * 1.374, (head + bottom) / 2, .895, .218, head - bottom, 1.559);
    box(f, frame, s * 1.446, (head + bottom) / 2, 1.606, .162, head - bottom, .162);
    box(f, dark, s * 2.814, crown / 2, .061, .827, crown, .189);
    box(f, silver, s * 2.819, crown / 2, .095, .764, crown, .243);
  }
  const clear = k.clear();
  for (let i = 0; i <= 14; i++) {
    frame.strut(pt(i, .356), pt(i, head), i % 2 ? .053 : .096);
    if (i === 14) continue;
    for (const y of [.529, ground, ground + pitch, ground + 2 * pitch, ground + 3 * pitch, crown]) {
      const high = y + (y >= crown ? .585 : pitch - .036);
      clear.quad(pt(i + 1, y + .045), pt(i + 1, high), pt(i, high), pt(i, y + .045));
      frame.strut(pt(i, y), pt(i + 1, y), .116);
    }
  }
  const car = ground + pitch;
  for (const y of [car, car + 2.751]) k.slab(ring(1.91), y, .21, oxide);
  for (let j = 0; j < 14; j++) {
    dark.strut(pt(j, car + 1.285, 1.896), pt(j + 1, car + 1.285, 1.896), .076);
    warm.strut(pt(j, car + 2.712, 1.831), pt(j + 1, car + 2.712, 1.831), .056);
  }
}
