import { front, length, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { FangbangHouse } from './space-shanghai-banks31-shiliupu-fangbang-plan';
import { threshold, type Shop } from './space-shanghai-banks31-shiliupu-fangbang-shutter';

// The shallow range on the north side of Baodai Lane has a low tiled
// canopy and a sequence of raised firewalls, no occupied upper floor.
function gable(k: Shop, f: Face, w: number, y: number) {
  for (let i = 0; i < 3; i++) {
    const span = w * [1, .727, .339][i];
    const level = y + .483 * i;
    box(f, k.lime, 0, level + .189, .027, span, .512, .213);
    box(f, k.slate, 0, level + .447, .026, span + .121, .127, .291);
  }
}

export function arcade(k: Shop, [a, b, c, d]: Plan, h: FangbangHouse) {
  const f = front(a, b), w = length(a, b), step = w / h.bays;
  const y = h.eave;
  for (let i = 0; i < h.bays; i++) {
    const g = shift(f, step * (i + .5 - h.bays / 2), 0);
    threshold(k, g, step - .496, i + h.seed, true);
    box(g, i % 2 ? k.stain : k.red, 0, 3.302, .106, step - .151, .438, .201);
    for (const s of [-1, 1]) {
      const u = .35 * step * s;
      k.stain.strut(g(u, 3.463, .116), g(u, y - .461, .779), .094);
      cap(g, k.red, u, y - .352, .529, .147, .136, .813);
    }
  }
  box(f, k.stain, 0, y - .423, .887, w - .029, .161, .142);
  const n = Math.ceil(w / .276);
  for (let i = 0; i < n; i++) {
    const a = (i / n - .5) * w, b = a + w / n;
    const top = y + .107, low = y - .346;
    k.slate.quad(f(b, top), f(a, top), f(a, low, .974), f(b, low, .974));
    k.stain.quad(f(a, top - .093), f(b, top - .093), f(b, low - .093, .974), f(a, low - .093, .974));
    k.roof.strut(f(a, top + .028), f(a, low + .028, 1.007), .098, 5);
  }
  box(f, k.slate, 0, y - .383, .983, w + .051, .119, .072);
  gable(k, front(d, a), length(a, d), y);
  if (h.right) gable(k, front(b, c), length(b, c), y);
}
