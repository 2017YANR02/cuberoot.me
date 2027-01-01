import { carRow } from './space-shanghai-banks31-laobaidu-cars';
import { court } from './space-shanghai-banks31-laobaidu-pudian-court-plan';
import { both, type PudianKit } from './space-shanghai-banks31-laobaidu-pudian-kit';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { bedding } from './space-shanghai-garden';
import { Members } from './space-shanghai-tower-members';

const { parking, beds, edge, trees } = court;

function boundary(k: PudianKit) {
  const { box, at, frame, charcoal, stone, ivory, aluminium } = k;
  for (let i = 0; i < edge.length - 1; i++) {
    if (i === 1) continue;
    const [x, z] = edge[i], [a, b] = edge[i + 1];
    const f = at(x, z, Math.atan2(b - z, a - x)), w = Math.hypot(a - x, b - z);
    const count = Math.ceil(w / 3.411);
    box(stone, f, w / 2, -.374, 0, w, .792, .302);
    box(ivory, f, w / 2, .388, 0, w, .11, .346);
    for (const h of [.546, 1.311, 1.428]) box(charcoal, f, w / 2, h, 0, w, .066, .086);
    for (let j = 0; j < count; j++) {
      const x = j * w / count;
      if (j) {
        box(stone, f, x, .376, 0, .213, 1.164, .331);
        box(ivory, f, x, 1.503, 0, .268, .079, .367);
      }
      for (let l = 1; l < 15; l++) {
        const u = x + l * w / (15 * count);
        charcoal.strut(f(u, .466, 0), f(u, 1.452, 0), .037);
      }
    }
  }
  for (const [i, [x, z]] of edge.entries()) {
    const gate = i === 1 || i === 2, w = gate ? .598 : .388, h = gate ? 1.986 : 1.625;
    box(stone, frame, x, -.359, z, w, h + .359, w);
    box(ivory, frame, x, h - .059, z, w + .074, .121, w + .074);
    if (gate) {
      box(charcoal, frame, x, h + .055, z, .269, .148, .268);
      box(k.lamp, frame, x, h + .196, z, .204, .241, .204);
      box(aluminium, frame, x, h + .426, z, .281, .088, .279);
    }
  }
}

export function pudianGarden(k: PudianKit) {
  const { site, slab, frame, box, charcoal, ivory, stone } = k;
  const shrubs = new Members(site.g, bedding(site.finish('Privet beds', 0x43543a, .022, .907, .026)));
  const tree = courtyardTrees(site, 'Courtyard canopy', 0x44532b, .016, .793);
  slab(stone, [edge[0], edge[3], edge[4], edge[5], [21.534, 28.672], [21.534, -24.247]], -.384, .016);
  for (const [u, v, w, d] of beds) {
    box(stone, frame, u, .003, v, w, .198, d);
    box(charcoal, frame, u, .184, v, w - .243, .086, d - .222);
    box(shrubs, frame, u, .224, v, w - .319, .265, d - .331);
    const n = Math.ceil(Math.max(w, d) / 1.632), horizontal = w > d;
    for (let i = 0; i < n; i++) {
      const a = .582 + .177 * Math.sin(i * 5.477 + u), t = (i + .5) / n - .5;
      for (const s of both) {
        const x = horizontal ? w * t : (w / 2 - .843) * s;
        const z = horizontal ? (d / 2 - .784) * s : d * t;
        box(shrubs, frame, u + x, .417, v + z, horizontal ? w / n - .068 : 1.121, a, horizontal ? 1.022 : d / n - .074);
      }
    }
  }
  for (const [i, [x, z]] of trees.entries()) {
    const high = i !== 3 && i !== 4;
    tree([...frame(x, .307, z), (high ? 4.236 : 2.983) + .582 * Math.cos(6.766 * i),
      (high ? 7.778 : 6.334) + 1.082 * Math.sin(3.474 * i + 1), 3.679, 3.219, i * .762, i % 3 ? 2 : 1, 2981 + i]);
  }
  shrubs.flush();
  boundary(k);
  for (const [start, n] of [[parking[0].u, 2], [parking[2].u, 3]]) {
    for (let j = 0; j <= n; j++)
      box(ivory, frame, start + 2.781 * (j - .5), .013, -20.704, .07, .016, 5.623);
    box(ivory, frame, start + 2.781 * (n - 1) / 2, .016, -23.511, n * 2.781, .016, .079);
  }
  box(charcoal, frame, 0, .014, -9.317, .648, .017, 3.837);
  for (let i = -18; i <= 18; i++) box(stone, frame, 0, .029, -9.317 + i * .102, .642, .013, .076);
  carRow(k, parking);
}
