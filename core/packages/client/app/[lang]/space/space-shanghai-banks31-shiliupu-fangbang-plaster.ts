import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { FangbangHouse } from './space-shanghai-banks31-shiliupu-fangbang-plan';
import { threshold, type Shop } from './space-shanghai-banks31-shiliupu-fangbang-shutter';

function light(k: Shop, f: Face, w: number, y: number, i: number, stone: boolean) {
  const a = w / 2, open = i % 8 !== 1;
  const frame = stone ? k.shutter : k.lime;
  const crown = y + 1.881;
  sheet(k.iron, f, y - .061, crown + .053, -a - .114, a + .114, .036);
  sheet(open ? k.glass : k.shutter, f, y, crown, -a, a, .068, 0, 0, w, 1.881);
  for (const s of [-1, 1]) {
    const u = s * (a + .132);
    box(f, k.brick, u, y + .936, .086, .159, 1.974, .222);
    cap(f, frame, u, y + .933, .159, .104, 1.941, .097);
    if (open) {
      box(f, k.iron, s * a * .339, y + .94, .096, .067, 1.883, .072);
      sheet(k.iron, f, y + 1.393, y + 1.881, .673 * s * a - .017, .673 * s * a + .017, .117);
    }
  }
  box(f, k.iron, 0, y + 1.365, .113, w + .026, .091, .091);
  box(f, frame, 0, y - .068, .119, w + .514, .137, .368);
  box(f, frame, 0, crown + .079, .122, w + .543, .152, .254);
  if (stone) {
    box(f, k.brick, 0, crown + .174, .106, w + .647, .107, .302);
    cap(f, k.lime, 0, crown + .111, .142, .343, .419, .302);
    for (const s of [-1, 1]) {
      box(f, k.brick, s * .368 * w, y - .238, .118, .171, .236, .174);
      cap(f, k.shutter, s * .368 * w, y - .189, .174, .226, .104, .229);
    }
  } else {
    box(f, k.shutter, 0, crown + .243, .176, w + .521, .19, .438);
    for (const s of [-1, 1])
      k.iron.strut(f(s * a, crown - .204, .064), f(s * a, crown + .142, .316), .039);
  }
}

function rail(k: Shop, f: Face, w: number, y: number) {
  const n = Math.ceil(w / .163);
  box(f, k.shutter, 0, y - .219, .259, w + .219, .204, .616);
  for (let j = 0; j <= n; j++) {
    const x = w * (j / n - .5);
    k.iron.strut(f(x, y - .126, .519), f(x, y + .819, .519), .044);
  }
  for (const dy of [.076, .723, .838]) box(f, k.iron, 0, y + dy, .519, w + .079, .057, .083);
  for (const s of [-1, 1]) {
    const x = s * .5 * w;
    k.iron.strut(f(x, y + .819, .527), f(x, y + .819), .052);
    box(f, k.iron, x, y + .327, .274, .046, .944, .047);
  }
}

export function plaster(k: Shop, f: Face, w: number, h: FangbangHouse) {
  const n = h.bays, step = w / n, stone = h.shop === 'pier', roof = h.eave;
  const panel = stone ? k.lime : k.shutter, cornice = stone ? k.brick : k.lime;
  for (let j = 0; j < n; j++) {
    const g = shift(f, (j + .5 - n / 2) * step, 0);
    const i = j + h.seed;
    threshold(k, g, step - .654, i, false);
    const span = step * (stone ? .543 : .613);
    light(k, g, span, 4.396, i, stone);
    if (roof > 9) light(k, g, span * .938, 7.778, i + 2, stone);
    if (i % 4 === 2) rail(k, g, span + .311, 4.402);
    if (stone) {
      box(g, k.brick, 0, 3.371, .091, step - .727, .372, .166);
      sheet(k.shutter, g, 3.234, 3.501, -.419 * step, .419 * step, .199);
    } else if (i % 3 === 1) {
      box(g, k.stain, 0, 3.383, .102, step - .512, .348, .182);
    }

  }
  for (let j = 0; j <= n; j++) {
    const x = (j / n - .5) * (w - .387), g = shift(f, x, 0);
    const capY = stone ? roof + .63 : 3.718;
    box(g, panel, 0, (capY + .077) / 2, .109, .353, capY, .293);
    k.pavingBlock(g, k.brick, 0, .529, .131, .448, .387);
    for (const y of [.631, 3.054, 3.182]) box(g, cornice, 0, y, .181, .444, .094, .331);
    if (!stone) continue;
    box(g, k.lime, 0, roof + .694, .144, .421, .193, .357);
    const height = roof - 4.171;
    for (const u of [-.083, .083]) cap(g, k.brick, u, roof - height / 2 - .021, .247, .047, height, .059);
  }
  box(f, k.brick, 0, 3.077, .099, w, .118, .231);
  box(f, cornice, 0, 3.775, .172, w + .051, .173, .437);
  box(f, panel, 0, roof - .154, .121, w + .084, .183, .299);
  box(f, cornice, 0, roof + .034, .156, w + .057, .154, .451);
  if (stone) {
    box(f, panel, 0, roof + .311, -.021, w, .542, .437);
    box(f, cornice, 0, roof + .591, -.006, w + .044, .099, .517);
    const a = .13 * w;
    box(f, panel, 0, roof + .793, -.013, 2 * a, .447, .283);
    cap(f, cornice, 0, roof + 1.004, -.012, 2 * a + .162, .164, .374);
  }
}
