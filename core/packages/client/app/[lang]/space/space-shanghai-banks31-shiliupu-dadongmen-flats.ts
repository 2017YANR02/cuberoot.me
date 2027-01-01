import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { beam, first, pitch, type Housing } from './space-shanghai-banks31-shiliupu-dadongmen-kit';

function casement(k: Housing, f: Face, y: number, w: number, seed: number, high: boolean) {
  const { glass, dark, enamel, lintel } = k;
  const h = w * .5, low = y + (high ? 1.452 : .811), top = y + 2.438;
  const tilted = Math.cos(seed * 1.713) < -.637;
  sheet(dark, f, low - .071, top + .079, -h - .057, h + .052, .034);
  sheet(glass, f, low, top, -h, h, .066, 0, 0, w > 1.836 ? 4 : 2, 1);
  sheet(enamel, f, top - .337, top - .282, -h, h, .106);
  sheet(enamel, f, low, top, -.034, .032, .113);
  if (high) {
    for (let i = -3; i <= 3; i++) {
      const u = i * .249 * h;
      sheet(k.frame, f, low, top - .282, u - .022, u + .022, .147);
    }
  } else if (tilted) {
    const g = shift(f, -h, .081, .322);
    sheet(dark, f, low, top - .343, 0, h + .028, .04);
    sheet(glass, g, low, top - .343, 0, h, .019);
    box(g, enamel, h, (low + top - .343) / 2, .019, .054, top - low - .321, .062);
    for (const v of [low, top - .343]) box(g, enamel, h / 2, v, .023, h, .064, .063);
  }
  cap(f, lintel, 0, low - .089, .084, w + .208, .109, .274);
}

function ac(k: Housing, f: Face, y: number) {
  const { frame, enamel, plant } = k;
  box(f, frame, 0, y, .234, .991, .071, .517);
  box(f, enamel, 0, y + .332, .223, .833, .632, .416);
  sheet(plant, f, y + .072, y + .581, -.383, .173, .452);
  for (let j = -2; j <= 2; j++) {
    const u = j * .099 - .106;
    sheet(frame, f, y + .087, y + .581, u - .014, u + .011, .474);
  }
}

function balcony(k: Housing, f: Face, y: number, w: number, seed: number) {
  const { frame, pier, dark, glass, enamel } = k;
  const h = w * .5, deep = .71 + .168 * Math.sin(seed);
  box(f, pier, 0, y + .018, deep / 2, w + .164, .208, deep + .242);
  box(f, k.lintel, 0, y + .488, deep, w, .788, .147);
  for (const s of [-1, 1]) {
    cap(f, pier, h * s, y + .42, deep / 2, .119, .884, deep + .106);
    box(f, frame, h * s, y + 1.958, deep, .077, 2.18, .086);
    const g = shift(f, h * s, deep / 2, -s * Math.PI / 2);
    sheet(glass, g, y + .901, y + pitch - .095, -deep / 2, deep / 2, .044);
  }
  if (Math.sin(seed * .717) > -.583) {
    sheet(glass, f, y + .87, y + pitch - .089, -h, h, deep + .054, 0, 0, 4, 1);
    for (const t of [-.5, 0, .5]) sheet(enamel, f, y + .865, y + pitch - .075, t * h - .033, t * h + .033, deep + .093);
    for (const v of [.904, 2.461, 2.967]) box(f, frame, 0, y + v, deep + .084, w, .068, .076);
  } else {
    casement(k, f, y, w - .457, seed, false);
    for (let j = -5; j <= 5; j++)
      box(f, frame, h * j * .183, y + 1.067, deep, .037, .386, .039);
    box(f, dark, 0, y + 1.251, deep, w + .031, .057, .073);
    frame.strut(f(-h, y + 2.18, deep), f(h, y + 2.178, deep), .043);
    for (const s of [-1, 1]) {
      const x = s * .434, u = y + 1.423 + .134 * Math.sin(seed + s);
      const mat = s < 0 ? enamel : k.fabric;
      mat.quad(f(x - .285, u, deep + .232), f(x + .294, u + .082, deep + .173),
        f(x + .276, y + 2.197, deep + .015), f(x - .274, y + 2.197, deep + .015));
    }
  }
}

export function flats(k: Housing, f: Face, w: number, which: number, start: number, end: number,
  count: number) {
  // The school photograph catches the narrow barred utility windows on
  // the back of the west building, alternating with paired casements.
  const west = k.site.plan === 'west', street = which === 0;
  const rear = west && which === 2;
  const shallow = west || which >= 4;
  const step = w / count;
  for (let j = 0; j < count; j++) {
    const x = step * (j + .5 - count / 2);
    const g = shift(f, x, 0), bay = street && (west ? j % 3 === 1 : j === 1 || j === count - 2);
    for (let i = start; i < end; i++) {
      const y = first + (i - 1) * pitch;
      const seed = k.site.way % 19 + j * 4.281 + i * 3.672 + which * .537;
      if (bay) {
        balcony(k, g, y, step * .809, seed);
        if (i === 7) box(g, k.pier, 0, y + pitch - .084, .377, step * .809 + .227, .181, 1.145);
      } else {
        const high = rear ? j % 3 === 1 : which >= 3 && j === 1 && !street;
        casement(k, g, y, Math.min(2.232, step * (high ? .59 : .564)), seed, high);
        if (!high && Math.sin(seed * 4.766) > (shallow ? .776 : -.012)) ac(k, g, y + .032);
      }
    }
    if (j % 3 === 0 && j !== count - 1) {
      const u = x + step / 2;
      const lo = first + (start - 1) * pitch, hi = first + (end - 1) * pitch;
      k.frame.strut(f(u, lo, .137), f(u, hi, .137), .082, 6);
      if (end === 2) {
        k.frame.strut(f(u, .254, .137), f(u, first, .137), .082, 6);
        k.frame.strut(f(u, .241, .137), f(u, .195, .214), .082, 6);
      }
      for (let i = start; i < end; i++)
        box(f, k.lintel, u, first + (i - .638) * pitch, .076, .116, .086, .177);
    }
  }
}

// Link the downpipes where the upper elevations overhang the lane.
export function elevation(k: Housing, low: Face, a: number, high: Face, b: number, which: number) {
  const step = which === 0 ? 3.888 : k.site.plan === 'west' && which === 2 ? 2.706 : 3.318;
  const count = Math.max(1, Math.round(b / step));
  flats(k, low, a, which, 1, 2, count);
  flats(k, high, b, which, 2, 8, count);
  for (let i = 0; i + 1 < count; i += 3) {
    const t = (i + 1) / count - .5;
    k.frame.strut(high(t * b, beam, .137), low(t * a, beam, .137), .082, 6);
  }
}
