import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { arch, disk } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';
import { floor, outerDoor, spring, type Hall } from './space-shanghai-banks31-shiliupu-qianye-kit';
import { archRadius, jambs } from './space-shanghai-banks31-shiliupu-qianye-plan';

function throat(k: Hall) {
  const { f, white, grey } = k;
  const n = 20;
  // Join the two jambs with a real opening and return the stone along
  // the soffit. The first view through it is the lobby screen.
  const r = archRadius;
  const p = (i: number, side: number, top = false) => {
    const a = i * Math.PI / n;
    return f(r * Math.cos(a), top ? 5.174 : spring + r * Math.sin(a), side);
  };
  for (let i = 0; i < n; i++) {
    const j = i + 1;
    white.quad(p(i, 0), p(i, 0, true), p(j, 0, true), p(j, 0));
    white.quad(p(j, -.613), p(j, -.613, true), p(i, -.613, true), p(i, -.613));
    grey.quad(p(j, -.613), p(i, -.613), p(i, 0), p(j, 0));
  }
  arch(f, grey, spring, -.016, 2 * r, r, .254, .151, n);
  arch(f, k.ridge, spring, .094, 2 * r + .411, r + .205, .057, .081, n);
  for (const s of [-1, 1]) {
    box(f, grey, (r + .125) * s, 1.231, .042, .254, 2.699, .178);
    box(f, k.ridge, (r + .238) * s, 1.24, .119, .049, 2.68, .122);
    box(f, k.wood, (r - .043) * s, 1.235, -.303, .11, 2.751, .576);
    box(f, k.ink, (r - .091) * s, 1.189, -.774, .133, 2.616, .897);
  }
}

function closed(k: Hall, f: Face) {
  const { grey, ink, tile } = k;
  const r = .916, base = 2.404;
  arch(f, grey, base, .008, 2 * r, r, .247, .135, 16);
  arch(f, k.ridge, base, .095, 2 * r + .381, r + .19, .069, .068, 16);
  for (let i = 0; i < 18; i++) {
    const p = (j: number) => f(.917 * Math.cos(j * Math.PI / 18), base + .917 * Math.sin(j * Math.PI / 18), .066);
    ink.triangle(f(0, base, .066), p(i), p(i + 1));
  }
  sheet(ink, f, floor, base, -r, r, .063);
  box(f, tile, 0, 1.627, .082, .025, 3.368, .034);
  for (const s of [-1, 1]) {
    const x = s * (r + .121);
    box(f, grey, x, 1.152, .048, .245, 2.507, .19);
    const g = shift(f, .226 * s, .071);
    disk(g, k.ridge, 1.448, .045, .117, 12);
    arch(g, grey, 1.363, .056, .166, .097, .029, .026, 12, true);
  }
}

function approach(k: Hall, f: Face, centre: boolean) {
  const w = centre ? 2.648 : 1.98;
  // Match the threshold to the continuous park floor at the open door.
  // The two closed side entries are higher on their stone plinths.
  for (let j = 0; j < 3; j++) {
    const y = centre ? floor - .041 * j : .256 - .142 * j;
    k.pavingBlock(f, k.grey, 0, y, .215 + j * .311, w, .328);
    box(f, k.floorStone, 0, y - .031, .374 + j * .311, w + .017, .073, .071);
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + .121);
    k.pavingBlock(f, k.floorStone, x, centre ? .162 : .34, .548, .324, 1.182);
    if (!centre) continue;
    box(f, k.grey, x, .214, .511, .351, .192, .503);
    box(f, k.ridge, x, .297, .513, .376, .106, .453);
    const g = shift(f, x, .528, -s * Math.PI / 2);
    for (const t of [-1, 1]) {
      const h = shift(g, 0, t * .132, t < 0 ? Math.PI : 0);
      disk(h, k.grey, .593, .052, .366, 18);
      arch(h, k.floorStone, .593, .066, .552, .276, .043, .047, 14, true);
      disk(h, k.ridge, .593, .075, .163);
    }
    k.grey.strut(g(0, .593, -.185), g(0, .593, .185), .716, 18);
  }
}

export function entrance(k: Hall) {
  const { f, grey, white, ink, ridge } = k;
  jambs.forEach(p => k.room(p));
  throat(k);
  approach(k, f, true);
  for (const s of [-1, 1]) {
    const door = shift(f, outerDoor * s, 0);
    closed(k, door);
    approach(k, door, false);
    for (const [x, width] of [[2.244, 1.464], [7.456, 3.947]]) {
      box(f, ridge, x * s, .209, .026, width, .693, .108);
      box(f, grey, x * s, .596, .062, width + .04, .083, .161);
      for (const y of [.089, .317]) sheet(ink, f, y, y + .018, x * s - width / 2, x * s + width / 2, .089);
      for (let i = 0; i < width / .424; i++) {
        const u = s * (x - width / 2 + .424 * i);
        sheet(grey, f, .021, .53, u, u + .019, .093);
      }
    }
    const g = shift(f, 7.434 * s, 0);
    box(g, k.floorStone, 0, 2.395, .076, 1.95, 1.992, .156);
    disk(g, ridge, 2.395, .167, .872, 24);
    arch(g, ink, 2.395, .169, 1.627, .813, .041, .038, 24, true);
    for (let j = 0; j < 6; j++) {
      const a = Math.PI / 3 * j;
      const p = (r: number, angle: number) => g(Math.cos(angle) * r, 2.395 + Math.sin(angle) * r, .203);
      grey.quad(p(.036, a), p(.257, a - .391), p(.521, a), p(.312, a + .476));
    }
    const plaque = shift(f, s * 2.224, .036);
    box(plaque, k.floorStone, 0, 1.477, .051, .567, .451, .081);
    for (const y of [1.351, 1.426, 1.539]) sheet(ink, plaque, y, y + .023, -.202, .202, .104);
    box(plaque, k.tile, 0, 2.059, .063, .74, .431, .106);
    for (let j = 0; j < 8; j++) {
      const x = (j - 3.5) * .081;
      box(plaque, grey, x, 2.053 + .068 * Math.sin(j * 1.92), .123, .061, .163, .042);
    }
  }
  box(f, white, 0, 4.956, .024, 18.983, .24, .224);
  box(f, ridge, 0, 3.991, .06, 18.941, .06, .127);
}
