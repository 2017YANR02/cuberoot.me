import { planPoint, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { floor, podium, type Pujiang } from './space-shanghai-banks31-shiliupu-pujiang-kit';

// Each apartment has two shallow three-sided bays. Their stone spandrels
// and bevelled returns continue past the glazing down to the shop cornice.
function bay(k: Pujiang, f: Face, x: number, width: number) {
  const { flats, pier, dark, limestone, count, parapet } = k;
  const angles = [-.5, -.364, .364, .5].map((m, i) => [x + m * width, i === 0 || i === 3 ? -.027 : .756]);
  const cornice = (factor: number) => angles.map(([u, d]) => planPoint(f, x + (u - x) * factor, d * factor));
  k.slab(cornice(1), podium, parapet - podium + .579, pier);
  k.slab(cornice(1.145), parapet + .531, .224, limestone);
  const edge = (i: number, y: number) => f(angles[i][0], y, angles[i][1] + .058);
  for (let j = 0; j < count; j++) {
    const y = podium + j * floor, lo = y + .521, hi = y + 2.537;
    const pane = Math.cos(j * 2.139 + width + x) < -.891 ? k.blinds : flats;
    for (let i = 0; i < 3; i++) {
      pane.quad(edge(i + 1, lo), edge(i + 1, hi), edge(i, hi), edge(i, lo), i === 1 ? 2 : 1, 0, 0, 1);
      dark.quad(edge(i + 1, lo - .158), edge(i + 1, lo), edge(i, lo), edge(i, lo - .158));
    }
    sheet(dark, f, hi - .064, hi + .078, x - .371 * width, x + .371 * width, .838);
    if (j < 2 || j + 1 === count)
      box(f, limestone, x, y - .034, .762, .438 * width, .491, .194);
  }
  for (const s of [-1, 1]) {
    const u = x + width * .364 * s;
    box(f, dark, u, (podium + parapet) / 2, .792, .048, parapet - podium, .068);
  }
}

function balconies(k: Pujiang, f: Face, w: number, seed: number) {
  const { dark, pier, limestone, flats, count, parapet } = k;
  const span = w * .228, mid = (parapet + podium) / 2;
  sheet(flats, f, podium, parapet, -span / 2, span / 2, .043, 0, 0, 6, count);
  for (const s of [-1, 1]) {
    const u = s * (span / 2 + .361);
    box(f, limestone, u, mid, .512, .733, parapet - podium, 1.134);
    sheet(pier, f, podium, parapet, u - .098, u + .098, 1.114);
  }
  box(f, pier, 0, mid, .369, .469, parapet - podium, .862);
  for (let j = 0; j < count; j++) {
    const y = podium + j * floor;
    // Paired open balconies and individually enclosed bays share one
    // continuous slab. A deeper stone band marks alternate floors.
    const h = j % 2 === 0 ? .451 : .267;
    const a = span / 2;
    sheet(pier, f, y - .123, y + h - .123, -a, a, .941);
    for (const s of [-1, 1]) {
      const top = s > 0 ? y + h - .123 : y - .123;
      pier.quad(f(-s * a, top, .024), f(-s * a, top, .945), f(s * a, top, .945), f(s * a, top, .024));
    }
    if (j % 2 === 0) {
      sheet(limestone, f, y - .084, y + .059, -a - .617, a + .617, 1.132);
      sheet(dark, f, y + .363, y + .439, -a, a, .984);
    }
    for (const s of [-1, 1]) {
      const closed = Math.cos(j * 3.961 + seed + 1.622 * s) > .518;
      const left = s < 0 ? -a : .177, right = s > 0 ? a : -.177;
      const lo = y + h - .132, hi = y + (closed ? floor - .126 : 1.136);
      sheet(closed ? flats : k.clear(), f, lo, hi, left, right, .854, 0, 0, 3, 1);
      sheet(dark, f, y + 1.122, y + 1.196, left, right, .901);
      if (!closed) for (const q of [.25, .5, .75]) {
        const t = left + (right - left) * q;
        sheet(dark, f, lo, hi, t - .023, t + .023, .913);
      }
    }
  }
  box(f, limestone, 0, parapet + .311, .507, span + 1.795, .728, 1.402);
}

function southApartment(k: Pujiang, f: Face, w: number, seed: number) {
  const { flats, dark, count, pier, parapet } = k;
  balconies(k, f, w, seed);
  for (const s of [-1, 1]) {
    bay(k, f, s * w * .417, .135 * w);
    const x = s * w * .253;
    box(f, pier, x, (parapet + podium) / 2, .078, .196 * w, parapet - podium, .286);
    for (let j = 0; j < count; j++) {
      const y = podium + j * floor;
      const half = .065 * w;
      const pane = Math.cos(x * 3.779 - j * 1.551 + seed) < -.832 ? k.blinds : flats;
      sheet(pane, f, y + .575, y + 2.418, x - half, x + half, .264, 0, 0, 3, 1);
      sheet(dark, f, y + 1.846, y + 1.908, x - half, x + half, .297);
      sheet(dark, f, y + .444, y + .596, x - half - .051, x + half + .051, .314);
      sheet(dark, f, y + 2.395, y + 2.468, x - half - .051, x + half + .051, .301);
    }
  }
}

export function southFace(k: Pujiang, f: Face, w: number) {
  const span = w / k.units;
  for (let i = 0; i < k.units; i++) {
    const x = (i + .5 - k.units / 2) * span;
    southApartment(k, shift(f, x, 0), span, i * 4.327 + w * .216);
  }
}
