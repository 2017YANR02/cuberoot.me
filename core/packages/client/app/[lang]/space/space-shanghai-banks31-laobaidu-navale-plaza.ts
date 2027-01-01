import type { CourtKit } from './space-shanghai-banks31-laobaidu-navale-court';
import { grounds } from './space-shanghai-banks31-laobaidu-navale-court-plan';
import { both, frame, point } from './space-shanghai-banks31-laobaidu-navale-kit';
import { between, length, offsetPoint, type Plan } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';

const { drive, blocks } = grounds;
const path = (d: number) => drive.map((_, i) => offsetPoint(drive, i, d));
const pitch = .521;
const kerb = 2.156, outside = kerb + pitch * 4.68;

function rounded(d: number): Plan {
  const m = path(d), ring: Plan = [m[0]];
  for (let i = 1; i < m.length - 1; i++) {
    const p = m[i], a = m[i - 1], b = m[i + 1];
    const x = between(p, a, 1.417 / length(p, a)), y = between(p, b, 1.417 / length(p, b));
    for (let j = 0; j <= 5; j++) {
      const w = j / 5;
      ring.push(between(between(x, p, w), between(p, y, w), w));
    }
  }
  ring.push(m[m.length - 1]);
  return ring;
}

// The existing service road remains the centre of the curved approach.
// Its flanking concentric stripes turn into short bars below the lobby.
function stripe(material: Members, a: Plan, b: Plan, y: number) {
  let l = 0;
  for (let i = 1; i < a.length; i++) {
    const s = l + length(a[i - 1], a[i]);
    material.quad(point(a[i - 1], y), point(a[i], y), point(b[i], y), point(b[i - 1], y), 0, l, 1, s);
    l = s;
  }
}

function flanks(k: CourtKit) {
  for (const s of both) {
    const a = path(kerb * s), b = path(outside * s);
    k.slab(k.walk, s > 0 ? a.concat(b.reverse()) : b.concat(a.reverse()), -.376, .013);
    for (let j = 0; j < 5; j++) {
      const d = s * (kerb + .174 + j * pitch);
      const half = j === 0 ? .078 : .057;
      stripe(k.asphalt, rounded(d - half), rounded(d + half), .031);
    }
  }
  const left = path(outside), right = path(-outside);
  k.slab(k.walk, [[31.351, -27.615], left[0], left[1], [41.49, 1.85],
    [40.56, -7.371], [35.55, -10.254], [31.351, -14.537]], -.371, .019);
  k.slab(k.walk, [right[0], [57.837, -26.537], [57.012, -8.12], [55.146, 3.247], right[1]], -.373, .019);
  k.slab(k.walk, [[-5.233, -27.613], [-.571, -27.613], [-.571, -11.821], [21.534, -11.821],
    [21.534, -6.537], [-5.233, -6.537]], -.377, .023);
}

function paving(k: CourtKit) {
  const slab: Plan = [...path(outside).slice(1, 7), [19.872, 45.984], [11.885, 46.216],
    [1.887, 35.228], [4.225, 23.881], [9.214, 10.95], [34.576, 10.032], [39.288, 1.037]];
  k.slab(k.walk, slab, -.377, .016);
  for (let i = 0; i < 79; i++) {
    const t = 11.28 + i * .431, cut: number[] = [];
    for (let j = 0; j < slab.length; j++) {
      const [x, v] = slab[j], [u, b] = slab[(j + 1) % slab.length];
      if ((v > t) !== (b > t)) cut.push(x + (u - x) * (t - v) / (b - v));
    }
    if (cut.length !== 2) continue;
    const l = Math.min(...cut) + .537, r = Math.max(...cut) - .534;
    const w = .187 + .071 * Math.cos(8.513 * i);
    for (let j = 0, a = l + .467 * (i % 5); a < r - .563; j++) {
      const b = Math.min(r, a + 1.223 + .484 * Math.sin(.977 * i - 3.158 * j) + (2 * i + j) % 4);
      if ((j * 2 + i) % 3) k.asphalt.quad(point([a, t], .038), point([b, t], .038),
        point([b, t + w], .038), point([a, t + w], .038), a, t, b, t + w);
      a = b + .776 + .322 * ((i + j) % 3);
    }
  }
}

export function plaza(k: CourtKit) {
  flanks(k);
  paving(k);
  for (const [x, t] of blocks) {
    k.box(k.iron, frame, x, -.358, -t, .482, .853, .482);
    k.box(k.curb, frame, x, .473, -t, .434, .049, .434);
    k.box(k.iron, frame, x, .523, -t, .411, .046, .411);
  }
}
