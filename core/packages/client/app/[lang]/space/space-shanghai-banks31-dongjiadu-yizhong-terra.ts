import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { screen, windows, type Palette } from './space-shanghai-banks31-dongjiadu-yizhong-kit';
import { levels, lintel } from './space-shanghai-banks31-dongjiadu-yizhong-plan';
import { front, length, type Face, type Plan } from './space-shanghai-block';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

function bay(m: Palette, f: Face, x: number, w: number, row: number, offset: boolean) {
  const b = levels[row], h = levels[row + 1] - b;
  const n = Math.max(1, Math.round((w - .122) / 1.17));
  const sill = b + (offset ? .846 : .689);
  const plane = offset ? .245 : .072;
  const r = (w - .133) / 2;
  box(m.case, x, b + h / 2, plane - .13, w + .126, h - .02, .219, f);
  sheet(m.pane, f, sill, b + h - .272, x - r, x + r, plane + .023, 0, 0, n, 1);
  for (let j = 0; j <= n; j++) {
    const u = x + (j * 2 / n - 1) * r;
    jamb(m.case, f, u, sill, b + h - .228, .067, plane + .162, plane);
  }
  const line = b + h - .747;
  panel(m.rail, x, line, plane + .109, 2 * r, .044, f);
  box(m.rail, x, sill - .042, plane + .057, w + .062, .081, .312, f);
  if (offset) {
    box(m.concrete, x, b + .452, plane + .052, w + .042, .679, .129, f);
    box(m.case, x, line - .117, plane + .289, w + .116, .124, .46, f);
  }
}

// Play alternating crossbars against a constant classroom grid. The
// terracotta return at each bay leaves its own narrow shadow line.
// https://xxschool.oss-cn-shanghai.aliyuncs.com/k5llie7s2m0fmxhq7vlblyl5byiz
function grid(m: Palette, tile: Members, f: Face, w: number, bays: number, court: boolean) {
  const left = .291 - w / 2, step = (w - .582) / bays;
  for (let i = 0; i < bays; i++) {
    const u = left + i * step;
    const division = u + step * (court && i % 2 ? .673 : .357);
    const a = u + .287, b = division - .266, c = division + .266, d = u + step - .287;
    const e = turn(f, u, 0, 0);
    jamb(tile, e, 0, lintel, levels[4], .584, .741);
    if (i === bays - 1) jamb(tile, e, step, lintel, levels[4], .584, .741);
    jamb(tile, f, division, lintel, levels[4], .542, .675);
    for (let row = 1; row < 4; row++) {
      const raised = (row + (court ? i : 0)) % 2 !== 0;
      bay(m, f, (a + b) / 2, b - a, row, raised);
      bay(m, f, (c + d) / 2, d - c, row, !raised);
      if (row === 1) continue;
      const lo = raised ? c : a, hi = raised ? d : b;
      box(tile, (lo + hi) / 2, levels[row] + .147, .334, hi - lo + .063, .694, .722, f);
      if (row === 3 && !court) {
        const u = raised ? (a + b) / 2 : (c + d) / 2;
        box(m.rail, u, levels[row] + .436, .47, (raised ? b - a : d - c) - .085, .067, .367, f);
      }
    }
  }
  box(tile, 0, (lintel + levels[1]) / 2, .245, w, levels[1] - lintel + .073, .958, f);
  box(tile, 0, levels[4] - .197, .23, w, .434, .952, f);
}

function towerEnd(m: Palette, f: Face, w: number) {
  const span = Math.max(1, Math.round(w / 1.04));
  const top = levels[4] - .38;
  sheet(m.pane, f, lintel, top, -w / 2, w / 2, .042, 0, 0, span, 3);
  for (let i = 0; i <= span; i++)
    jamb(m.case, f, w * (i / span - .5), lintel, top, .084, .188);
  for (const y of levels.slice(1, 4)) box(m.case, 0, y, .171, w, .523, .186, f);
  for (const row of [1, 2, 3]) panel(m.rail, 0, levels[row] + 2.867, .204, w, .072, f);
  // The stair block is set against the east end of the south facade.
  box(m.grey, w * .231, 8.427, .582, w * .528, 9.016, 1.218, f);
  panel(m.vent, w * .231, 9.393, 1.218, w * .272, 5.57, f);
  for (const s of both) jamb(m.concrete, f, w * (.231 + s * .149), 6.412, 12.431, .141, 1.234, 1.142);
}

function side(m: Palette, a: Plan, i: number, south: boolean) {
  const p = a[i], q = a[(i + 1) % 4], w = length(p, q);
  const f = front(p, q), west = i === 3;
  const tile = west ? m.terra : m.grey;
  box(tile, 0, lintel + .061, .19, w + .076, .453, .759, f);
  screen(m, f, w, lintel + .286, levels[3] - .121, !west);
  const y = levels[3] + .441;
  windows(m, f, 0, y, levels[4] - .474, w - .863, Math.round(w / 1.137));
  box(tile, 0, y - .36, .209, w + .163, .721, .74, f);
  if (!west && !south) box(tile, 0, y + 2.78, .091, w, .382, .693, f);
}

export function foldedFacade(m: Palette, p: Plan, south: boolean) {
  const outer = south ? 2 : 0, inner = south ? 0 : 2;
  const a = p[outer], b = p[outer + 1];
  const w = length(a, b), face = front(a, b);
  const tile = south ? m.terra : m.grey;
  if (south) {
    const g = w * .876;
    grid(m, tile, turn(face, (g - w) / 2, 0, 0), g, 4, false);
    towerEnd(m, turn(face, g / 2, 0, 0), w - g);
  } else {
    const g = w * .719;
    grid(m, tile, turn(face, (g - w) / 2, 0, 0), g, 2, false);
    const e = turn(face, g / 2, 0, 0), span = w - g;
    sheet(m.pane, e, lintel, levels[4] - .341, -span / 2, span / 2, .068, 0, 0, 6, 3);
    for (const y of levels.slice(1, 4)) box(m.case, 0, y, .133, span, .662, .317, e);
    for (let i = 0; i <= 6; i++) jamb(m.case, e, span * (i / 6 - .5), lintel, levels[4], .082, .286);
    for (const x of [-.113, .432])
      jamb(m.terra, e, span * x, -.191, levels[3], .938, .731);
    for (const y of [lintel, levels[3] - .516])
      box(m.terra, span * .156, y, .253, span * .685, .813, .842, e);
  }
  const c = p[inner], d = p[inner + 1], rear = length(c, d);
  const f = front(c, d);
  grid(m, tile, f, rear * .532, 2, true);
  for (const s of both) windows(m, f, s * rear * .38, levels[3] + .812,
    levels[4] - .543, rear * .187, Math.round(rear * .173));
  for (const i of [1, 3]) side(m, p, i, south);
}
