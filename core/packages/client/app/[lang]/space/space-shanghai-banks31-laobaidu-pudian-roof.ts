import { both, type PudianKit } from './space-shanghai-banks31-laobaidu-pudian-kit';
import { eaves, runs, stairs, type PudianRow } from './space-shanghai-banks31-laobaidu-pudian-plan';
import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

// The rows have a short hip at each end, with one rectangular roof
// enclosure over each stair. The two roof pitches meet under the vent caps.
export function hip(k: PudianKit, f: Face, left: number, right: number, north: number,
  south: number, base: number, rise: number, hippedLeft = true, hippedRight = true) {
  const { tile, ivory, box } = k;
  const d = (south - north) / 2, ridge = north + d, length = right - left;
  const retreat = Math.min(length * .386, d * .789);
  const a = hippedLeft ? left + retreat : left;
  const b = hippedRight ? right - retreat : right;
  const nw = f(left, base, north), ne = f(right, base, north);
  const sw = f(left, base, south), se = f(right, base, south);
  const p = f(a, base + rise, ridge), q = f(b, base + rise, ridge);
  const slope = Math.hypot(d, rise);
  tile.quad(sw, se, q, p, 0, 0, slope, length);
  tile.quad(ne, nw, p, q, 0, 0, slope, length);
  tile.strut(p, q, .164, 6);
  for (const [u, v, peak, hipped] of [[nw, sw, p, hippedLeft], [se, ne, q, hippedRight]] as const) {
    if (hipped) {
      tile.triangle(u, v, peak, 0, 0, 0, 2 * d, slope, d);
      for (const edge of [u, v]) tile.strut(edge, peak, .129, 5);
    } else ivory.triangle(u, v, peak);
  }
  // Close the eaves even after the narrow gutter and flashing are culled.
  box(ivory, f, (left + right) / 2, base - .389, ridge, length, .388, 2 * d);
}

function lantern(k: PudianKit, f: Face, w: number) {
  const { box, paint, tile, charcoal, stone, ivory } = k;
  const width = Math.min(4.304, w * .539);
  const top = eaves + 2.772;
  box(paint, f, 0, eaves - .094, 0, width, 2.869, 3.665);
  box(ivory, f, 0, top, 0, width + .366, .234, 3.964);
  box(stone, f, 0, top + .232, 0, width - .022, .061, 3.598);
  for (const s of both) {
    const louvre = (v: number, d: number) => f(v, top - .301, s * d);
    charcoal.strut(louvre(-.914, 1.868), louvre(.914, 1.868), .142);
    box(stone, f, 0, top - .813, s * 1.843, width - .018, .066, .096);
    const arc = (u: number, y: number, d = 0) => f(u * s, y, s * (d + 4.723));
    const h = eaves + 1.938, l = eaves + 1.188;
    box(paint, arc, 0, eaves, -1.561, 1.631, 1.226, 3.163);
    paint.triangle(arc(-.857, l, .033), arc(.857, l, .033), arc(0, h, .033));
    sheet(charcoal, arc, eaves + .865, eaves + 1.273, -.337, .337, .059);
    for (const a of [0, 1]) sheet(ivory, arc, eaves + .926 + a * .177, eaves + .975 + a * .177, -.332, .332, .078);
    for (const [a, b, low, high] of [[-.983, 0, l, h], [0, .983, h, l]]) {
      const left = arc(a, low, .118), right = arc(b, high, .118);
      tile.quad(left, right, arc(b, high, -2.741), arc(a, low, -2.741), 0, 0, 1.196, 2.847);
      ivory.strut(left, right, .093, 4);
    }
  }
}

export function pudianRoof(k: PudianKit, row: PudianRow) {
  const { frame, at, box, aluminium } = k;
  const back = runs(row, true), front = runs(row, false);
  for (const [i, run] of back.entries()) {
    const other = front[i];
    const a = Math.min(run.l, other.l) - .226, b = Math.max(run.r, other.r) + .226;
    const v = run.d - .243, z = other.d + .251;
    hip(k, frame, a, b, v, z, eaves, 1.823, !i, i === back.length - 1);
    for (const d of [v, z]) box(aluminium, frame, (a + b) / 2, eaves - .156, d, b - a, .156, .142);
  }
  const south = stairs(row, false);
  for (const [j, { u, d, w }] of stairs(row).entries()) {
    const span = south[j];
    lantern(k, at((u + span.u) / 2, (d + span.d) / 2), w);
  }
}
