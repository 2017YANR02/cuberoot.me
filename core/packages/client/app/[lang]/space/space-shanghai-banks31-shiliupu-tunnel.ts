import { front, length, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { roof } from './space-shanghai-banks31-shiliupu-tunnel-crown';
import { bend, fronts, south } from './space-shanghai-banks31-shiliupu-tunnel-front';
import { annex, crown, ground, metalBlock, parapet, pin, tunnel, way, type MetalBlock } from './space-shanghai-banks31-shiliupu-tunnel-kit';
import { lift } from './space-shanghai-banks31-shiliupu-tunnel-lift';
import { tunnelNorth } from './space-shanghai-banks31-shiliupu-tunnel-north';

// Three surveyed corner chords remain at ground level. The glazed upper
// storeys carry the same curve through to the parapet at a finer pitch.
function turn(p: Plan): Plan {
  const step = (t: number, i: number) => {
    const s = 1 - t;
    return s ** 3 * p[12][i] + 3 * s * s * t * p[13][i] + 3 * s * t * t * p[14][i] + t ** 3 * p[0][i];
  };
  return Array.from({ length: 9 }, (_, i) => [step(i / 8, 0), step(i / 8, 1)]);
}

function shells(k: MetalBlock, p: Plan, sweep: Plan) {
  const main = [p[0], p[1], p[2], p[3], p[10], p[11], ...sweep.slice(0, -1)];
  const back = p.slice(4, 10), link = [p[3], p[4], p[9], p[10]];
  k.foundation(p, ground + .059, k.pier);
  k.slab(main, ground, crown - ground + .052, k.pier);
  k.slab(main, crown, .143, k.roof);
  k.slab(back, ground, annex - ground + .105, k.pier);
  k.slab(back, annex + .037, .135, k.roof);
  k.slab(link, ground, annex - ground + .048, k.pier);
  k.slab(link, annex + .022, .139, k.roof);
  for (const [a, b] of [[4, 3], [10, 9]]) parapet(k, front(p[a], p[b]), length(p[a], p[b]), annex);
  const inner = front(p[10], p[3]), w = length(p[10], p[3]);
  for (const y of [annex + 1.957, crown - 1.566])
    box(inner, k.plant, 0, y, .036, w - 1.078, 1.177, .254);
  parapet(k, inner, w, crown);
}

// The west gallery opens onto the Zhonghua Road entrance court.
function entrance(k: MetalBlock, p: Plan) {
  const f = front(p[12], p[11]);
  const entry = shift(f, -3.837, .078);
  k.entrance(entry, 0, .218, 4.249);
  for (const side of [-1, 1]) {
    const u = side * 2.671;
    box(entry, k.silver, u, 2.617, .389, .478, 4.807, .787);
    k.pavingBlock(entry, k.oxide, u, .568, .749, .806, 1.476);
  }
  k.canopy(entry, 0, 0, 6.26, 4.304, 3.475, 6);
}

const museum: ShanghaiSite = {
  key: tunnel, ways: [way],
  build(lots, material, font) {
    const k = metalBlock(tunnel, pin, lots, material, font);
    const p = k.outline(way), sweep = turn(p);
    const f = front(p[1], p[0]), w = length(p[1], p[0]);
    shells(k, p, sweep);
    south(k, f, w);
    bend(k, sweep, [p[12], p[13], p[14], p[0]]);
    fronts(k, p);
    entrance(k, p);
    lift(k, p);
    roof(k, shift(f, -w / 2, 0));
    return k.complete();
  },
};

export const shiliupuTunnelSites: ShanghaiSite[] = [museum, tunnelNorth];
