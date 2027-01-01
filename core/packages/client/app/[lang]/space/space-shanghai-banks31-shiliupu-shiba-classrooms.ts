import { front, length, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { arcade, pitch, rail, schoolName, top, type Campus } from './space-shanghai-banks31-shiliupu-shiba-kit';

function windowStrip(k: Campus, f: Face, x: number, y: number, w: number, h: number, doors = false) {
  const { frame, dark, pier, glass } = k;
  const l = x - w / 2, r = x + w / 2, sill = doors ? y + .063 : y + .836, end = y + h;
  const n = Math.ceil(w / .976);
  sheet(dark, f, sill - .061, end + .089, l - .107, r + .107, .062);
  sheet(glass, f, sill, end, l, r, .089, 0, 0, n, 1);
  box(f, frame, x, end - .417, .123, w, .059, .092);
  for (let j = 0; j <= n; j++)
    cap(f, frame, l + j * w / n, (sill + end) / 2, .119, .068, end - sill + .121, .069);
  box(f, pier, x, sill - .089, .161, w + .341, .105, .401);
  cap(f, pier, x, end + .109, .102, w + .29, .145, .252);
}

function deck(k: Campus, f: Face, y: number, x: number, w: number, reach: number) {
  const a = shift(f, x, 0);
  box(a, k.pier, 0, y - .059, reach / 2, w + .18, .225, reach + .152);
  windowStrip(k, a, 0, y, w - .446, 2.851, true);
  rail(k, a, y + .056, w, reach);
}

// The striped wall is on the north. Small windows near the corner and
// wider classroom bays on the long run break the horizontal brick bands.
export function north(k: Campus, f: Face, w: number) {
  const { tile, frame, pier } = k;
  for (let j = 0; j < 5; j++) {
    const y = arcade + pitch * j;
    box(f, tile, 0, y + .378, .016, w - .092, .888, .119);
    for (const x of [-.453, -.406, -.307]) windowStrip(k, f, x * w, y, 1.062, 2.847);
    for (const x of [-.081, .127, .335]) windowStrip(k, f, x * w, y, w * .153, 2.859);
    deck(k, f, y, -.217 * w, 2.139, .937);
    deck(k, f, y, .463 * w, 1.842, .884);
  }
  for (const x of [-.37, -.162, .023, .231, .42])
    frame.strut(f(x * w, .386, .139), f(x * w, top + .439, .139), .117, 6);
  box(f, pier, 0, top - .206, .058, w + .123, .205, .337);
}

// Alternating terracotta strips and stair lights fill the central bays.
// Each horizontal rib throws a short shadow above the glazed lower edge.
export function east(k: Campus, f: Face, w: number) {
  const { terracotta, pier, dark } = k;
  const width = w * .478, step = width / 5;
  for (let n = 0; n < 5; n++) {
    const x = (n - 2) * step;
    const span = n === 1 || n === 3 ? 2.217 : 2.565;
    cap(f, terracotta, x, (arcade + top) / 2, .104, span, top - arcade + .087, .281);
    for (let i = 0; i < 84; i++) {
      const y = arcade + .068 + (top - arcade - .087) * i / 84;
      box(f, terracotta, x, y, .267, span, .131, .13);
    }
    if (n === 4) continue;
    for (let j = 0; j < 5; j++) {
      const y = arcade + j * pitch;
      if (n === 1) deck(k, f, y, x + step / 2, 2.166, 1.084);
      else windowStrip(k, f, x + step / 2, y, 1.065, 3.087);
    }
  }
  for (let j = 0; j < 5; j++) {
    const y = arcade + j * pitch;
    for (const s of [-1, 1]) {
      windowStrip(k, f, s * w * .374, y, .087 * w, 2.892);
      deck(k, f, y, s * w * .289, 2.412, 1.159);
      deck(k, f, y, s * w * .458, 1.857, .893);
    }
    if (j > 0) box(f, pier, 0, y, .228, width, .116, .296);
  }
  for (const y of [arcade, top]) {
    box(f, pier, 0, y + .084, .159, w + .111, .353, .447);
    box(f, dark, 0, y - .096, .186, w, .069, .41);
  }
}

export function corner(k: Campus, sweep: Plan) {
  for (let i = 0; i < sweep.length - 1; i++) {
    const a = sweep[i], b = sweep[i + 1], w = length(a, b), f = front(b, a);
    for (let j = 0; j < 5; j++) {
      const y = arcade + j * pitch;
      if (i === 0 || i === 11) continue;
      sheet(k.glass, f, y + .887, y + 2.866, -w / 2 - .023, w / 2 + .023, .085);
      box(f, k.frame, -w / 2, y + 1.874, .095, .089, 2.045, .123);
      box(f, k.frame, 0, y + 2.397, .121, w + .033, .066, .094);
      for (const z of [.827, 2.937])
        box(f, k.pier, 0, y + z, .131, w + .083, .157, .332);
    }
    box(f, k.pier, 0, top + .624, .111, w + .082, .229, .28);
    box(f, k.tile, 0, 2.211, .037, w + .018, 4.412, .112);
  }
  // One tangent per character keeps the name flush against the curved wall.
  const f: Face = (u, y, out = 0) => {
    const n = Math.min(11, Math.max(0, Math.floor(6 + u / 1.174)));
    const a = sweep[n], b = sweep[n + 1];
    return front(b, a)((u / 1.174 + 5.5 - n) * length(a, b), y, out);
  };
  schoolName(k, f, k.dark, 0, arcade + pitch * 3 + .124, .087, .532, .94);
}

export function classrooms(k: Campus, f: Face, w: number, groups: number, decks = false) {
  const step = w / groups;
  for (let j = 0; j < 5; j++) {
    const y = arcade + pitch * j;
    for (let n = 0; n < groups; n++) {
      const x = (n + .5 - groups / 2) * step;
      if (decks && !n) deck(k, f, y, x, step * .593, .926);
      else windowStrip(k, f, x, y, step * .776, 2.966);
    }
    box(f, k.tile, 0, y + .352, .039, w - .161, .624, .114);
    box(f, k.pier, 0, y + 3.192, .164, w + .218, .167, .385);
  }
  for (let i = 0; i <= groups; i++) {
    const x = (w - .334) * (i / groups - .5);
    box(f, k.pier, x, (arcade + top) / 2, .112, .326, top - arcade, .321);
  }
}
