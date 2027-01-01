import { shell, top, type Outline } from './space-shanghai-banks31-laobaidu-navale-contours';
import { both, segment, type NavaleKit } from './space-shanghai-banks31-laobaidu-navale-kit';
import { length, type Face, type Point } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

// Recessed loggias divide the three banks of windows facing the creek.
// The north and east walls use shorter modules to follow each curve.
function rooms(k: NavaleKit, face: Face, l: number, r: number, y: number, h: number, n: number, phase: number) {
  const { glass, bronze, shade, granite } = k;
  const v = y + h, w = (r - l) / n;
  for (let j = 0; j < n; j++) {
    const a = l + j * w, b = a + w;
    const x = a + w * .419;
    const stone = Math.min(w * .287, 1.201);
    sheet(glass, face, y + .061, v - .039, a + .031, b - stone, .053, phase + 2 * j, 0, phase + 2 * j + 2, 1);
    sheet(bronze, face, y + .053, v, x - .045, x + .036, .077);
    sheet(bronze, face, y + .911, y + .992, a + .012, b - stone, .072);
    sheet(granite, face, y, v, b - stone - .037, b, .116, j, y, j + 1, v);
    for (const u of [b, b - stone - .037]) {
      const d = u === b ? .116 : .016;
      granite.quad(face(u, y, d), face(u, y, .132 - d), face(u, v, .132 - d), face(u, v, d));
    }
    for (const s of [.581, 1.179, 1.768]) sheet(shade, face, y + s, y + s + .018, b - stone, b, .128);
    if (j === 0) sheet(bronze, face, y, v, a, a + .073, .079);
  }
}

function loggia(k: NavaleKit, f: Face, a: number, b: number, y: number, h: number, phase: number, grille: boolean) {
  const { bronze, glass, shade, clear, metal, granite } = k;
  const l = grille ? a + 1.261 : a, r = b, w = r - l, x = (l + r) / 2, t = y + h;
  sheet(shade, f, y, t, a, r, -1.362);
  sheet(glass, f, y + .15, t - .127, l + .226, r - .227, -1.318, phase, 0, phase + 3, 1);
  if (grille) {
    sheet(shade, f, y, t, a, l, -.301);
    for (let j = 0; j < 11; j++) {
      const u = a + .059 + .114 * j;
      sheet(bronze, f, y, t, u - .032, u + .026, .181);
      bronze.quad(f(u, y, .179), f(u, y, -.276), f(u, t, -.276), f(u, t, .179));
    }
    for (const v of [y + .132, y + .787]) sheet(metal, f, v, v + .052, a, l, .212);
    granite.quad(f(a, y, .083), f(a, y, -1.365), f(a, t, -1.365), f(a, t, .083));
  }
  for (const s of both) {
    const u = x + s * (w / 2 - .143);
    sheet(granite, f, y, t, u - .184, u + .183, .716);
    const m = u - .183 * s, n = u + .183 * s;
    granite.quad(f(m, y, -.327 - s * 1.043), f(m, y, -.327 + s * 1.043),
      f(m, t, -.327 + s * 1.043), f(m, t, -.327 - s * 1.043));
    granite.quad(f(n, y, .163 + s * .553), f(n, y, .163 - s * .553),
      f(n, t, .163 - s * .553), f(n, t, .163 + s * .553));
    sheet(bronze, f, y, t, x + w * .167 * s - .044, x + w * .167 * s + .04, -1.277);
  }
  sheet(clear, f, y, y + 1.029, l + .049, r - .041, .636);
  sheet(metal, f, y + 1.009, y + 1.077, l + .048, r - .043, .647);
  sheet(bronze, f, y + .021, y + .118, l + .056, r - .051, .648);
  sheet(bronze, f, y + .086, y + 1.067, x - .023, x + .024, .639);
}

function south(k: NavaleKit, f: Face, w: number, y: number, h: number, floor: number) {
  const split = w > 32 ? [11.161, 16.33, 23.131, 26.936] : w > 17 ? [11.161, 16.33] : [];
  const cuts = [0, ...split, w];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i];
    if (i % 2) {
      sheet(k.shade, f, y, y + h, a, b, 0);
      rooms(k, f, a, b, y, h, Math.max(1, Math.round((b - a) / 3.596)), 17 * floor + 3 * i);
    } else loggia(k, f, a, b, y, h, i * 15 + floor, i === 2);
  }
  sheet(k.shade, f, y, y + .112, 0, w, .136);
}

// The west wall is folded, with an opaque northwest reveal and the
// actual glazing on the southwest-facing return. The small triangular
// balcony projects from the glazing to the straight aluminium edge.
function valley(k: NavaleKit, f: Face, p: Point, q: Point, y: number, h: number, phase: number) {
  const w = length(p, q);
  const { glass, granite, bronze, metal, shade } = k;
  if (q[0] < p[0]) {
    sheet(granite, f, y, y + h, 0, w, .063, 0, y, w, y + h);
    for (let j = 1; j < 4; j++) sheet(shade, f, y + j * .587, y + j * .587 + .017, 0, w, .081);
    sheet(bronze, f, y, y + h, w - .123, w, .113);
    return;
  }
  sheet(glass, f, y + .063, y + h - .022, .026, w - .041, .048, phase, 0, phase + 3, 1);
  for (const x of [.03, .337, .723, .97])
    sheet(bronze, f, y + .039, y + h, w * x - .036, w * x + .034, .097);
  sheet(bronze, f, y + .749, y + .829, .037, w - .063, .102);
  const a = q[1] + .267, b = Math.min(p[1] - .146, a + 1.843);
  if (b - a < .78) return;
  const edge = segment([-.392 - b * .298, b], [-.392 - a * .298, a]);
  const span = (b - a) * 1.043;
  sheet(k.clear, edge, y, y + 1.026, 0, span, 0);
  sheet(metal, edge, y + 1.017, y + 1.068, 0, span, .034);
  for (const u of [0, span]) sheet(metal, edge, y, y + 1.044, u - .026, u + .027, .031);
}

function exterior(k: NavaleKit, f: Face, width: number, y: number, h: number,
  phase: number, curve: boolean, reveal: boolean) {
  const { glass, bronze, granite, shade } = k;
  const n = Math.ceil(width / 1.448);
  const w = reveal ? Math.min(.662, width * .597) : .084;
  sheet(glass, f, y + .069, y + h - .033, .019, width - w, .043, phase, 0, phase + n, 1);
  for (let i = 1; i < n; i++) {
    const a = (width - w) * i / n;
    sheet(bronze, f, y, y + h, a - .036, a + .035, .069);
  }
  sheet(curve && !reveal ? bronze : granite, f, y, y + h, width - w - .032, width, .094);
  if (reveal) for (const z of [.691, 1.409]) sheet(shade, f, y + z, y + z + .021, width - w, width, .122);
  if (!curve || phase % 3 === 1) sheet(bronze, f, y + .893, y + .952, 0, width - w, .084);
}

function fins(k: NavaleKit, f: Face, w: number, y: number, h: number) {
  const { bronze, shade } = k;
  const n = Math.ceil(w / .159);
  for (let i = 0; i < n; i++) {
    const x = w * (i + .5) / n;
    sheet(bronze, f, y, y + h, x - .034, x + .031, .259);
    for (const s of both) {
      const u = x + s * .032;
      shade.quad(f(u, y, .137 + s * .122), f(u, y, .137 - s * .122),
        f(u, y + h, .137 - s * .122), f(u, y + h, .137 + s * .122));
    }
  }
}

export function facade(k: NavaleKit, plan: Outline, floor: number) {
  const wall = shell(plan, floor);
  const y = top(floor - 1) - .008, h = top(floor) - .703 - y;
  for (const [i, p] of wall.entries()) {
    if ((floor === 1 && i >= 10 && i < 22) || (floor === 2 && i >= 19 && i < 30)) continue;
    const q = wall[(i + 1) % wall.length], f = segment(p, q), width = length(p, q);
    const u = (p[0] + q[0]) / 2, t = (p[1] + q[1]) / 2;
    const phase = i * 3 + floor * 11;
    if (i === 0 && plan.west >= 0) {
      south(k, f, width, y, h, floor);
      continue;
    }
    sheet(k.shade, f, y, y + h, 0, width, 0);
    if (u > 39.18 && t > 2.127 && t < 7.483) fins(k, f, width, y, h);
    else if (plan.west >= 0 && u + t * .298 < 3.47 && t > 3.05 && q[1] < p[1] - 1.111)
      valley(k, f, p, q, y, h, phase);
    else if (width > 6.822)
      rooms(k, f, 0, width, y, h, Math.ceil(width / 3.831), phase);
    else if (i % 4 === 1 && (t > 31.231 || t > 10 && u > 18.129) && width > 1.693)
      sheet(k.granite, f, y, y + h, 0, width, .061, 0, y, width, y + h);
    else exterior(k, f, width, y, h, phase, width < 1.91, i % 3 === 2 && width > 1.069);
  }
}
