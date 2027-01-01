import { offsetPoint } from './space-shanghai-plan-path';
import type { Members } from './space-shanghai-tower-members';
import { arcDepth, arcPiers, arcPlan, arcRise, arcWidth, fillEnd } from './space-shanghai-banks31-shiliupu-gucheng-arc';
import type { Pavilion } from './space-shanghai-banks31-shiliupu-gucheng-kit';
import { foundationBottom } from './space-shanghai-banks31-shiliupu-kit';

export function gardenWalk(k: Pavilion) {
  const { f, limestone, brick, dark, timber } = k;
  const n = arcPlan.length - 1, edge = arcWidth / 2;
  function at(i: number, d: number, h: number) {
    const [u, z] = i === n ? [arcPlan[i][0], arcPlan[i][1] + d] : offsetPoint(arcPlan, i, d);
    return f(u, arcRise[i] + h, z);
  }

  function strip(m: Members, a: number, b: number, h: number, depth: number) {
    const base = (i: number) => depth === 0 ? foundationBottom - arcRise[i] : h - depth;
    const last = depth === 0 ? fillEnd : n;
    const p = (i: number) => at(i, a, h), q = (i: number) => at(i, b, h);
    const l = (i: number) => at(i, a, base(i)), r = (i: number) => at(i, b, base(i));
    for (let i = 0; i < last; i++) {
      const j = i + 1;
      m.quad(p(i), q(i), q(j), p(j));
      m.quad(l(j), r(j), r(i), l(i));
      m.quad(l(i), p(i), p(j), l(j));
      m.quad(r(j), q(j), q(i), r(i));
    }
    m.quad(l(0), r(0), q(0), p(0));
    m.quad(l(last), p(last), q(last), r(last));
  }
  // A solid approach rises out of the lawn. Beyond that abutment the
  // stone walk is cantilevered over the original at-grade crossing.
  strip(brick, -edge + .11, edge - .11, -arcDepth + .046, 0);
  strip(brick, -edge, edge, -.091, arcDepth - .091);
  strip(limestone, -edge + .022, edge - .022, 0, .097);
  for (const s of [-1, 1]) {
    const d = s * (edge - .173);
    strip(dark, d - .153, d + .153, .116, .184);
    for (let i = 0; i <= n; i++) {
      dark.strut(at(i, d, .105), at(i, d, 1.129), .089);
      if (i % 4 === 2) {
        dark.strut(at(i, d, .058), at(i, d, .186), .173, 6);
        k.warm.strut(at(i, d, .185), at(i, d, .232), .141, 6);
      }
      if (i === n) break;
      timber.strut(at(i, d, 1.127), at(i + 1, d, 1.127), .116, 6);
      for (const y of [.327, .531, .735, .947]) dark.strut(at(i, d, y), at(i + 1, d, y), .019, 3);
    }
  }
  for (const { i, p: [u, d], r, top } of arcPiers) {
    limestone.strut(f(u, foundationBottom, d), f(u, top + .055, d), r * 2, 8);
    dark.strut(f(u, top - .267, d), f(u, top + .019, d), r * 2.112, 8);
    dark.strut(at(i, -edge + .141, -arcDepth - .036), at(i, edge - .141, -arcDepth - .036), .273, 4, .176);
    if (top > 3.5) dark.strut(f(u, top - 1.368, d), at(i, 1.127, -arcDepth - .044), .169, 6);
  }
}
