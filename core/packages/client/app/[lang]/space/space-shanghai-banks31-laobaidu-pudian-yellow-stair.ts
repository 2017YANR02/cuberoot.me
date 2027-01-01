import { yellow } from './space-shanghai-banks31-laobaidu-pudian-yellow-plan';
import { both, right, type LaneKit } from './space-shanghai-banks31-laobaidu-xinmiao-kit';
import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export const ground = 3.134, pitch = 2.913;
const { width, east } = yellow;
const half = 1.527;

// The landing alternates between two separate flights. Both strings,
// the intermediate platforms and the roof access follow that pitch.
function flight(k: LaneKit, stringers: Members, f: Face, s: number, y: number) {
  const { aluminium, stone, box, charcoal } = k;
  const d = 1.781 + s * .713, w = 1.294;
  const rise = pitch / 2, n = 9, tread = 2 * half / n;
  const a = -s * half, b = -a;
  // Continuous deck below the treads. With the treads culled, these
  // tilted slabs still connect the platforms in the distant facade.
  const p = (x: number, edge: number, dy: number) => f(x, y + (x === b ? rise : 0) + dy, d + edge * w / 2);
  const l = Math.min(a, b), r = Math.max(a, b), low = -.241, top = -.063;
  stringers.quad(p(l, 1, low), p(r, 1, low), p(r, 1, top), p(l, 1, top));
  stringers.quad(p(r, -1, low), p(l, -1, low), p(l, -1, top), p(r, -1, top));
  stringers.quad(p(l, 1, top), p(r, 1, top), p(r, -1, top), p(l, -1, top));
  stringers.quad(p(l, -1, low), p(r, -1, low), p(r, 1, low), p(l, 1, low));
  for (let i = 0; i < n; i++) {
    const x = a + s * (i + .5) * tread, h = y + i * rise / n;
    box(stone, f, x, h - .047, d, tread + .009, rise / n + .047, w);
  }
  for (const side of both) {
    const t = d + side * w * .473;
    aluminium.strut(f(a, y - .084, t), f(b, y + rise - .084, t), .138);
    for (const h of [.556, 1.017])
      charcoal.strut(f(a, y + h, t), f(b, y + rise + h, t), .059);
    for (let i = 0; i <= n; i++) {
      const x = a + s * i * tread, h = y + rise * i / n;
      charcoal.strut(f(x, h - .028, t), f(x, h + 1.019, t), .039);
    }
  }
  const extent = s > 0 ? 1.971 : 1.303;
  const high = y + rise, guard = b + extent * s;
  box(stone, f, b + s * extent / 2, high - .198, 1.831, extent, .198, 3.656);
  for (const h of [.561, 1.026]) {
    box(charcoal, f, b + s * extent / 2, high + h, 3.573, extent + .121, .059, .059);
    box(charcoal, f, guard, high + h, 1.914, .062, .059, 3.411);
  }
  for (let i = 0; i <= 10; i++) {
    const t = .276 + .327 * i;
    charcoal.strut(f(guard, high, t), f(guard, high + 1.046, t), .038);
  }
  const count = Math.round(extent / .297);
  for (let i = 0; i < count; i++) {
    const x = b + s * extent * i / count;
    charcoal.strut(f(x, high, 3.574), f(x, high + 1.058, 3.574), .042);
  }
}

export function stairs(k: LaneKit) {
  const { box, at, trim, charcoal, aluminium, ivory } = k;
  const f = at(width, 4.954, right);
  const stringers = new Members(k.site.g, k.site.finish('Landing strings', 0x4b5056, .219, .572, .027));
  for (const x of [-2.797, .174, 2.717]) {
    box(aluminium, f, x, ground - .137, 3.653, .173, 6 * pitch + .112, .186);
    sheet(stringers, f, ground, ground + pitch * 6, x - .082, x + .082, 3.757);
  }
  box(trim, f, -2.176, ground - .155, 1.831, 1.301, .155, 3.652);
  for (let i = 0; i < 6; i++) {
    const y = ground + pitch * i;
    flight(k, stringers, f, 1, y);
    flight(k, stringers, f, -1, y + pitch / 2);
    box(charcoal, f, -2.121, y, .036, 1.027, 2.254, .109);
    sheet(aluminium, f, y + .064, y + 2.121, -2.547, -1.681, .112);
    for (let j = 0; j < 4; j++) {
      const h = y + .36 + j * .165;
      sheet(charcoal, f, h, h + .063, -2.459, -1.763, .131);
    }
    box(ivory, f, -1.773, y + 1.112, .148, .121, .049, .051);
    box(k.bulb, f, -2.136, y + 2.353, .115, .461, .098, .113);
  }
  stringers.flush();
  box(trim, f, 4.233, ground, 2.273, 1.429, pitch * 6, 4.538);
  box(k.stone, f, 4.233, ground + pitch * 6, 2.273, 1.571, .208, 4.621);
  for (const x of [4.016, 4.487]) box(charcoal, f, x, ground + 15.485, 4.584, .269, 1.223, .151);
  box(aluminium, f, -2.846, ground, .519, .14, 17.561, .172);
  box(aluminium, f, -2.778, ground, 3.503, .154, 17.544, .171);
  const w = east - width;
  box(trim, f, -4.604, ground - .107, w / 2, 3.479, .226, w);
  for (let i = 0; i < 3; i++) {
    const x = -4.027 - i * .471;
    box(charcoal, f, x, ground + .112, 1.159, .316, .741, 1.117);
  }
}
