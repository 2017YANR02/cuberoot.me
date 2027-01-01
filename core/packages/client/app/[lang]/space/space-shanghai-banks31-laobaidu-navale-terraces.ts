import { inset, top, type Outline, type Wing } from './space-shanghai-banks31-laobaidu-navale-contours';
import { lid, point, segment, type NavaleKit } from './space-shanghai-banks31-laobaidu-navale-kit';
import { length, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

const depth = .753;

// Keep the short curved returns in their own two aluminium batches.
// Losing them in the distant facade cut would open up the corners.
export function balcony(k: NavaleKit, wing: Wing, floor: number, plan: Outline) {
  const { ring, west, terrace: [left, right] } = plan;
  const y = top(floor), b = y - depth;
  lid(floor >= 7 ? k.wood : k.lining, ring, y);
  lid(k.lining, ring, b, false);
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], u = length(p, q);
    const m = u < 1.608 ? (p[1] < 5 ? k.nose : k.turn) : k.band;
    m.quad(point(p, b), point(q, b), point(q, y), point(p, y));
    const f = segment(p, q);
    sheet(k.metal, f, b + .046, b + .087, 0, u, .022);
    if (u > 3.831) {
      const n = Math.ceil(u / 2.885);
      for (let j = 1; j < n; j++) sheet(k.lining, f, b + .065, y - .019,
        u * j / n - .015, u * j / n + .015, .018);
    }
  });

  const rail = inset(ring, .316), raised = inset(ring, .739);
  const bed = inset(ring, .233);
  const high = wing === 'south' && floor >= 13 || wing === 'north' && floor >= 10;
  const topEdge = wing === 'north' && floor === 13 || wing === 'south' && floor === 16;
  const planted = ring.map((p, i) => {
    const terrace = left !== right && i >= left && i < right;
    const cut = wing === 'court' && floor === 7 && i === 46;
    const east = wing === 'south' && (floor === 12 && i >= 6 && i < 15 || floor === 13 && i >= 14 && i < 22);
    return terrace || cut || east || topEdge && p[1] > 3 && i !== west;
  });
  for (let i = 0; i < ring.length; i++) {
    const next = (i + 1) % ring.length;
    if (floor === 1 && i >= 19 && i < 32) continue;
    const p = rail[i], q = rail[next];
    if (planted[i]) {
      const start = !planted[(i + ring.length - 1) % ring.length];
      balustrade(k, raised, i, y, true);
      planter(k, bed, raised, i, y, start, !planted[next]);
    } else if (topEdge || high && i !== west && (p[1] > 4 || (p[0] > 21 && floor === 13)) ||
      wing === 'court' && i >= 32 && i < 38 || wing === 'north' && i >= 3 && i < 7) {
      balustrade(k, rail, i, y, false);
    } else if (p[1] > 11 && q[1] > 11 && p[0] > 2 && q[0] > 2 && p[1] < 42) {
      // Smaller east-facing balconies along the shaded entrance court.
      k.clear.quad(point(p, y), point(q, y), point(q, y + 1.017), point(p, y + 1.017));
      const f = segment(p, q);
      sheet(k.bronze, f, y + .993, y + 1.04, 0, length(p, q), .016);
    }
  }
}

function balustrade(k: NavaleKit, rail: Plan, i: number, y: number, planted: boolean) {
  const p = rail[i], q = rail[(i + 1) % rail.length];
  const w = length(p, q), f = segment(p, q);
  const h = y + 1.086;
  sheet(k.clear, f, y + .042, h, 0, w, 0);
  sheet(k.metal, f, h - .031, h + .023, 0, w, .054);
  sheet(k.shade, f, y + .018, y + .093, 0, w, .026);
  const count = Math.ceil(w / 1.631);
  for (let j = 0; j < count; j++) {
    const u = w * j / count;
    sheet(k.bronze, f, y + (planted ? .318 : .06), h, u - .017, u + .019, .043);
  }
}

function planter(k: NavaleKit, front: Plan, rear: Plan, i: number, y: number, start: boolean, end: boolean) {
  const next = (i + 1) % front.length;
  const p = front[i], q = front[next], a = rear[i], b = rear[next];
  const h = y + .291, t = h + .187;
  k.lining.quad(point(p, y), point(q, y), point(q, h), point(p, h));
  k.bronze.quad(point(b, y), point(a, y), point(a, h), point(b, h));
  k.privet.quad(point(p, h), point(q, h), point(q, t), point(p, t));
  k.privet.quad(point(p, t), point(q, t), point(b, t), point(a, t));
  k.privet.quad(point(b, h), point(a, h), point(a, t), point(b, t));
  if (start) {
    k.bronze.quad(point(a, y), point(p, y), point(p, h), point(a, h));
    k.privet.quad(point(a, h), point(p, h), point(p, t), point(a, t));
  }
  if (end) {
    k.bronze.quad(point(q, y), point(b, y), point(b, h), point(q, h));
    k.privet.quad(point(q, h), point(b, h), point(b, t), point(q, t));
  }
  const w = length(p, q), f = segment(p, q), count = Math.ceil(w / .793);
  for (let j = 0; j < count; j++) {
    const x = w * (j + .5) / count, z = Math.sin(x + i * 3.177 + y * 1.257);
    k.privet.triangle(f(x - .208, t - .063, -.211), f(x + .214, t - .033, -.132),
      f(x + .303 * z, t + .132 + z * .056, -.052));
    k.privet.triangle(f(x + .191, t - .056, -.315), f(x - .143, t - .065, -.224),
      f(x - .175 * z, t + .146 - z * .076, -.385));
  }
}
