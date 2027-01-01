import { front, sides, type Face, type Plan } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Tower } from './space-shanghai-banks31-shiliupu-dongye-kit';

// A three-storey commercial base on Zhonghua Road has a red granite grid
// over turquoise glazing. Its south return faces the housing entrance.
function frontage(k: Tower, f: Face, w: number, east: boolean) {
  const { dark, frame, pier, granite, strip, lobby } = k;
  const bays = east ? 4 : 3, span = (w - 2.452) / bays, half = span * bays / 2;
  for (const x of [-1, 1]) {
    cap(f, pier, x * (w - 1.18) / 2, 6.245, .075, 1.24, 12.891, .184);
    for (let i = 1; i < 14; i++) {
      const q = x * (w - 1.18) / 2;
      sheet(frame, f, .866 * i, .866 * i + .035, q - .588, q + .588, .19);
    }
  }
  for (let n = 0; n < bays; n++) {
    const u = -half + (n + .5) * span, a = u - span / 2, b = u + span / 2;
    if (east && n === 1) {
      k.entrance(f, u, .136, 4.896);
      box(f, granite, u, 4.087, 1.266, 6.433, .491, 2.737);
      box(f, dark, u, 3.827, 1.428, 6.326, .069, 2.305);
      box(f, k.warm, u, 3.776, 2.244, 4.135, .072, .291);
      box(f, pier, u, 4.083, 2.68, 1.305, .492, .219);
      k.sign(f, dark, '185', u, 4.079, 2.816, .901, .333);
    } else {
      sheet(lobby, f, .561, 3.598, a, b, .136, 0, 0, 4, 1);
      box(f, granite, u, .371, .183, span, .452, .492);
      for (const side of [-1, 1]) {
        const x = u + side * 1.175;
        box(f, frame, x, 2.066, .203, .086, 3.028, .17);
      }
    }
    for (let j = 0; j < 2; j++) {
      const y = 4.318 + 3.594 * j;
      sheet(strip, f, y, y + 3.442, a, b, .079, 0, 0, 6, 1);
      box(f, frame, u, y + .816, .13, span, .073, .124);
      if (n % 2 === j) {
        const x = a + span * .245;
        // Top-hung opening lights on alternating bays.
        const l = x - .438, r = x + .438;
        strip.quad(f(r, y + .091, .488), f(r, y + .752, .163), f(l, y + .752, .163), f(l, y + .091, .488));
        for (const side of [l, r])
          frame.strut(f(side, y + .099, .488), f(side, y + .761, .153), .057);
        box(f, frame, x, y + .091, .488, .923, .071, .067);
      }
    }
    for (let i = 1; i <= 5; i++)
      cap(f, frame, a + span * i / 6, 7.845, .103, .062, 7.192, .121);
  }
  box(f, pier, 0, 7.812, .147, 2 * half, .255, .329);
  for (const y of [3.947, 11.427]) {
    box(f, pier, 0, y, .167, 2 * half, .287, .394);
    box(f, granite, 0, y + .204, .179, w - .052, .151, .473);
  }
  box(f, granite, 0, 12.056, .134, w - .047, .841, .419);
  box(f, dark, 0, 12.282, .361, w - .173, .066, .051);
  for (let i = 0; i <= bays; i++) {
    const x = -half + i * span;
    box(f, granite, x, 6.249, .253, .369, 12.976, .63);
    box(f, pier, x, .476, .341, .542, .651, .721);
  }
}

function lobby(k: Tower, f: Face, w: number, entry: boolean, height: number) {
  if (entry) k.entrance(f, 0, .116, 3.654);
  const bays = Math.floor(w / 4);
  const pitch = w / bays;
  for (let n = 0; n < bays; n++) {
    const u = (n + .5 - bays / 2) * pitch;
    if (entry && Math.abs(u) < 3.46) continue;
    for (let i = 0; i < height; i++) {
      const y = i * 3.974;
      sheet(k.dark, f, y + .716, y + 3.38, u - .843, u + .843, .053);
      sheet(k.lobby, f, y + .821, y + 3.282, u - .779, u + .779, .082, 0, 0, 2, 1);
      box(f, k.frame, u, y + 2.602, .121, 1.61, .071, .105);
    }
  }
  box(f, k.roof, 0, .179, .059, w + .09, .529, .216);
}

export function podium(k: Tower, plan: Plan) {
  const tall = k.side === 'east';
  k.foundation(plan, k.base + .025, k.pier);
  k.slab(plan, k.base, .099, k.roof);
  sides(plan, (a, b, i, w) => {
    const f = front(a, b);
    if (tall && i >= 2) frontage(k, f, w, i === 2);
    else lobby(k, f, w, !tall && (i === 3 || i === 1), tall ? 3 : 1);
    box(f, tall ? k.granite : k.roof, 0, k.base + .063, .125, w + .174, .164, .53);
    if (!tall) box(f, k.frame, 0, k.base - .098, .153, w, .082, .256);
  });
}
