import { front, length, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Historic } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';
import { shopTop } from './space-shanghai-banks31-shiliupu-laoqingyun-plan';

// Iron projecting balconies on the lower house to the west of Jinglao.
function balcony(k: Historic, f: Face, span: number, y: number, red: Members, top = false) {
  const { dark, trim, plinth } = k;
  box(f, plinth, 0, y, .439, span + .139, .188, 1.011);
  box(f, trim, 0, y + .091, .437, span + .212, .106, 1.062);
  for (const s of [-1, 1]) {
    const u = s * (span / 2 - .093);
    dark.strut(f(u, y - .595, .055), f(u, y - .091, .832), .061);
    box(f, dark, u, y + .586, .913, .068, 1.029, .069);
    box(f, dark, u, y + 1.042, .496, .051, .058, .888);
    for (let j = 1; j < 5; j++) box(f, dark, u, y + .601, j * .18, .027, .976, .028);
  }
  box(f, dark, 0, y + 1.074, .918, span - .052, .052, .068);
  const n = Math.floor(span / .193);
  for (let i = 1; i < n; i++) {
    const x = (i / n - .5) * (span - .193);
    cap(f, dark, x, y + .567, .917, .031, .988, .047);
    if (i % 2) {
      const t = (span - .193) / n;
      dark.chain([f(x - t * .943, y + .584, .91), f(x, y + .942, .938),
        f(x + t * .943, y + .584, .91), f(x, y + .246, .938), f(x - t * .943, y + .584, .91)], .028);
    }
  }
  if (!top) return;
  const at = (u: number, d: number) => f(u, shopTop + .013 - d * .198, d);
  const half = span / 2 + .084;
  red.quad(at(-half, 0), at(-half, 1.253), at(half, 1.253), at(half, 0));
  box(f, k.roof, 0, shopTop - .231, 1.241, 2 * half, .089, .114);
  for (let j = 0; j <= 8; j++) {
    const x = half * (j / 4 - 1);
    red.strut(at(x, .01), at(x, 1.227), .057);
    if (j % 8 === 0) dark.strut(at(x, 1.173), f(x, shopTop - .662), .048);
  }
}

function shutters(k: Historic, f: Face, w: number, enamel: Members) {
  k.pavingBlock(f, k.plinth, 0, .164, .269, w + .017, .669);
  sheet(enamel, f, .163, 2.948, -w / 2, w / 2, .095);
  for (let j = 1; j <= 24; j++)
    sheet(k.dark, f, .196 + j * .107, .209 + j * .107, -w / 2, w / 2, .112);
  box(f, k.sash, 0, 2.902, .143, w, .171, .323);
  box(f, k.dark, 0, .289, .112, w, .138, .156);
  for (const s of [-1, 1]) {
    cap(f, k.trim, s * (w / 2 + .167), 1.635, .146, .279, 3.449, .347);
    box(f, k.plinth, s * (w / 2 + .168), .339, .152, .366, .487, .415);
  }
}

export function westShop(k: Historic, p: Plan, tint: Members, enamel: Members) {
  k.foundation(p, shopTop, k.plinth);
  k.slab(p, shopTop - .052, .104, k.roof);
  const f = front(p[2], p[3]), w = length(p[2], p[3]);
  box(f, k.sash, 0, 3.111, .154, w - .021, .201, .472);
  box(f, k.trim, 0, 3.493, .167, w + .032, .556, .546);
  const step = w / 3;
  for (let i = -1; i <= 1; i++) {
    const g = shift(f, i * step, 0);
    shutters(k, g, step - .537, enamel);
    for (let j = 0; j < 2; j++) {
      const y = j ? 6.995 : 3.832;
      k.window(g, 0, y + .217, step - 1.044, 2.442, 3, false);
      balcony(k, g, step - .174, y, tint, j === 1);
    }
  }
  for (const i of [0, 1, 3]) {
    const a = p[i], b = p[(i + 1) % 4], g = front(a, b);
    const width = length(a, b);
    if (i !== 1) k.party(g, width, shopTop, [.929, 4.497, 7.646], 3);
    else {
      // The lane-facing elevation is covered by the rooms above No. 63.
      box(g, k.trim, 0, shopTop + .337, -.124, width, .737, .266);
    }
    box(g, k.plinth, 0, shopTop + .712, -.088, width - .019, .068, .316);
  }
  box(f, k.trim, 0, shopTop + .269, -.094, w, .624, .281);
  box(f, k.plinth, 0, shopTop + .589, -.043, w + .157, .126, .414);
}
