import { outline, shell, top } from './space-shanghai-banks31-laobaidu-navale-contours';
import { at, both, segment, type NavaleKit } from './space-shanghai-banks31-laobaidu-navale-kit';
import { entranceWall, pillars, pillarTurn } from './space-shanghai-banks31-laobaidu-navale-plan';
import { length, type Face, type Point } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

function framedDoor(k: NavaleKit, f: Face, w: number, h: number, inset: number) {
  const { bronze, metal, lamp, shade, box } = k;
  const x = w / 2, threshold = top(0);
  for (const s of both) {
    box(bronze, f, x + (x - .082) * s, threshold, inset, .161, h, .268);
    box(bronze, f, x + .048 * s, threshold, inset - .012, .087, 2.421, .138);
    const u = x + .175 * s, ymin = threshold + .647, ymax = threshold + 1.702;
    for (const y of [ymin, ymax]) metal.strut(f(u, y, inset), f(u, y, inset + .21), .034);
    metal.strut(f(u, ymin - .066, inset + .218), f(u, ymax + .066, inset + .218), .039, 6);
  }
  box(bronze, f, x, threshold + 2.421, inset + .019, w, .144, .248);
  box(lamp, f, x, threshold + 2.417, inset + .148, w - .329, .047, .064);
  box(shade, f, x, threshold + .019, inset - .029, w - .292, .123, .188);
  box(metal, f, x, threshold - .101, inset + .174, w + .188, .129, .414);
  box(k.granite, f, x, -.368, inset + .162, w + .139, .465, .443);
}

function graniteReturn(k: NavaleKit, a: Point, b: Point, low: number, high: number) {
  const { granite, shade } = k;
  const f = segment(a, b), w = length(a, b);
  sheet(granite, f, low, high, 0, w, 0, 0, low, w, high);
  for (let y = low + .624; y < high - .051; y += .637)
    sheet(shade, f, y, y + .019, 0, w, .016);
}

function curvedGlass(k: NavaleKit, f: Face, w: number, high: number, door: boolean, phase: number) {
  const y = top(0) - .016, { bronze, glass, metal, shade, box } = k;
  const n = door ? 2 : Math.ceil(w / 1.468);
  sheet(shade, f, y, high, 0, w, 0);
  sheet(glass, f, y + .093, high - .067, 0, w, .036, phase, 0, phase + n, 1);
  for (let j = 0; j < n; j++) {
    const x = w * j / n;
    box(bronze, f, x, y, .076, .089, high - y, .112);
    sheet(metal, f, y, high, x + .016, x + .032, .139);
  }
  if (high > 4) {
    box(bronze, f, w / 2, y + 2.873, .066, w, .081, .118);
    sheet(bronze, f, high - .184, high, 0, w, .067);
  }
  box(bronze, f, w / 2, y, .086, w, .136, .142);
  if (door) framedDoor(k, f, w, high - y, .157);
}

// The two-storey glazing turns into a deeper colonnade. Both follow
// the first floor plan rather than the balconies above the entrance.
export function lobby(k: NavaleKit) {
  const { box, bronze, granite, metal, lamp } = k;
  const y = top(0), sill = top(1) - .733, soffit = top(2) - .729;
  const lower = entranceWall, upper = shell(outline('court', 2), 2);
  graniteReturn(k, upper[19], lower[10], sill - .045, soffit);
  graniteReturn(k, lower[18], upper[30], sill - .045, soffit);
  for (let i = 10; i < 22; i++) {
    const a = lower[i], b = lower[i + 1], f = segment(a, b);
    const w = length(a, b), high = i < 18 ? soffit : sill;
    const granitePier = [10, 13, 17, 19].includes(i);
    if (granitePier) {
      graniteReturn(k, a, b, y - .029, high);
      for (const u of [.073, w - .063]) box(bronze, f, u, y, .039, .111, high - y, .106);
      box(granite, f, w / 2, -.38, .061, w - .074, .698, .144);
      if (i !== 10) {
        box(metal, f, w * .739, 1.168, .103, .217, .485, .114);
        box(lamp, f, w * .739, 1.242, .167, .148, .344, .028);
      }
    } else {
      curvedGlass(k, f, w, high, i === 14 || i === 16 || i === 20, i * 4);
    }
    box(bronze, f, w / 2, high - .116, .139, w, .107, .298);
    if (i >= 12 && i < 20) box(lamp, f, w / 2, high - .113, .307, w - .099, .043, .087);
  }
  for (const [i, [x, t]] of pillars.entries()) {
    const f = at(x, t, pillarTurn(i));
    box(bronze, f, 0, -.376, 0, .474, 3.313, .474);
    box(granite, f, 0, -.379, 0, .507, .654, .506);
    box(metal, f, 0, .275, 0, .489, .061, .497);
    box(metal, f, 0, sill - .121, 0, .584, .094, .584);
    for (const s of both) sheet(k.shade, f, .397, sill - .019, .188 * s - .016, .188 * s + .015, .248);
    box(lamp, f, 0, sill - .134, 0, .527, .035, .527);
  }
}
