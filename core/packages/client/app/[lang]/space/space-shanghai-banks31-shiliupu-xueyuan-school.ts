import { front, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { neighbourhood, type Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { schoolCourt } from './space-shanghai-banks31-shiliupu-xueyuan-court';
import {
  schoolAxis, schoolBlock, schoolKey, schoolPin, schoolRoof, schoolWing, wingRoof,
} from './space-shanghai-banks31-shiliupu-xueyuan-school-plan';

function classroom(k: Lane, f: Face, w: number, y: number, panes: number, bars: boolean) {
  const a = w * .5;
  sheet(k.iron, f, y + .803, y + 2.984, -a - .081, a + .081, .034);
  sheet(k.glass, f, y + .872, y + 2.913, -a, a, .066, 0, 0, panes, 1);
  sheet(k.frame, f, y + 2.382, y + 2.471, -a, a, .114);
  for (let i = 0; i <= panes; i++) {
    const x = w * (i / panes - .5);
    if (i === 0 || i === panes) cap(f, k.lime, x, y + 1.884, .096, .081, 2.327, .218);
    else sheet(k.frame, f, y + .861, y + 2.939, x - .034, x + .034, .117);
  }
  box(f, k.roof, 0, y + .777, .09, w + .311, .146, .294);
  if (bars) {
    for (let i = 0; i < panes * 4; i++) {
      const x = w * ((i + .5) / (panes * 4) - .5);
      sheet(k.frame, f, y + .891, y + 1.627, x - .021, x + .021, .145);
    }
    box(f, k.frame, 0, y + 1.627, .144, w - .058, .072, .064);
  }
}

function entry(k: Lane, f: Face, street: boolean) {
  const w = street ? 3.625 : 2.896;
  k.pavingBlock(f, k.roof, 0, .166, .238, w + .641, .568);
  box(f, k.iron, 0, 1.439, .067, w, 2.816, .187);
  for (const s of [-1, 1]) {
    const u = w * .25 * s;
    cap(f, k.lime, u * 2, 1.513, .212, .283, 3.183, .482);
    sheet(k.glass, f, .224, 2.605, u - w * .199, u + w * .199, .174);
    box(f, k.frame, u, .619, .206, w * .42, .768, .092);
    box(f, k.frame, u, 2.318, .246, w * .412, .073, .042);
    box(f, k.frame, .183 * s, 1.301, .268, .063, .624, .074);
  }
  box(f, k.lime, 0, 2.823, .277, w + .747, .198, .788);
  if (!street) return;
  box(f, k.brick, 0, 3.343, .162, w + .661, .927, .435);
  box(f, k.lime, 0, 3.825, .193, w + .833, .103, .541);
  k.sign(f, k.lime, '黄浦区回民小学', 0, 3.359, .395, 3.657, .513);
  box(f, k.iron, w / 2 + .427, 1.763, .234, .408, .311, .149);
  k.sign(f, k.lime, '50', w / 2 + .429, 1.763, .312, .307, .208);
}

function wall(k: Lane, f: Face, w: number, side: number) {
  const n = [8, 3, 2, 0, 7, 3][side], pitch = 3.611;
  if (!n) return;
  for (let j = 0; j < n; j++) {
    const x = w * ((j + .5) / n - .5);
    const room = shift(f, x, 0);
    const street = side === 0 && j === 0;
    const locked = side === 4 && j < 3;
    const minor = side === 1 || side === 5;
    const entrance = street || (side === 4 && j === 3);
    for (let i = 0; i < 4; i++) {
      if (locked && i === 0) continue;
      if (entrance && i === 0) entry(k, room, street);
      else classroom(k, room, w / n * (minor ? .46 : .784), .147 + i * pitch, minor ? 2 : 4, i === 0);
    }
    if (j === 0 && street) continue;
    const px = x - w * .471 / n;
    box(f, k.lime, px, schoolRoof / 2, .049, .123, schoolRoof, .221);
    if (j % 4 === 0) k.roof.strut(f(px, .178, .217), f(px, schoolRoof, .217), .111, 6);
  }
  box(f, k.brick, 0, .28, .035, w, .91, .147);
  for (let i = 1; i <= 4; i++) {
    const y = .027 + i * pitch;
    box(f, k.lime, 0, y, .022, w + .026, .179, .224);
    box(f, k.roof, 0, y + .121, .036, w, .064, .233);
  }
}

export const huiminSchool: ShanghaiSite = {
  key: schoolKey, ways: [],
  build(lots, material, font) {
    const k = neighbourhood(schoolKey, schoolAxis, schoolPin, lots, material, font);
    function block(outline: Plan, top: number, main: boolean) {
      const p = outline.map(([u, d]) => planPoint(k.f, u, d));
      const h = main ? .557 : .137;
      k.foundation(p, top, k.lime);
      k.slab(p, top - .033, .094, main ? k.iron : k.roof);
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length], f = front(a, b), w = length(a, b);
        if (main) wall(k, f, w, i);
        else if (i && i !== 2) for (let j = -2; j <= 2; j++) {
          const g = shift(f, w / 5 * j, 0);
          if (j === -2 && i === 1) entry(k, g, false);
          else classroom(k, g, 1.987, .662, 3, false);
        }
        box(f, k.lime, 0, top + h / 2, -.062, w + .021, h + .051, .209);
        box(f, k.roof, 0, top + h, -.067, w + .103, .098, .289);
      });
    }
    block(schoolBlock, schoolRoof, true);
    block(schoolWing, wingRoof, false);
    for (const u of [4.71, 29.841]) {
      box(k.f, k.lime, u, schoolRoof + .43, 7.725, 2.836, .931, 2.946);
      box(k.f, k.roof, u, schoolRoof + .924, 7.725, 2.961, .138, 3.059);
      box(k.f, k.dark, u, schoolRoof + .436, 9.196, 1.914, .583, .073);
      for (let i = 0; i < 4; i++)
        box(k.f, k.frame, u, schoolRoof + .272 + .119 * i, 9.257, 1.818, .044, .097);
    }
    for (let i = 1; i < 12; i++) {
      const x = 1.167 + i * 2.863;
      const span = x < 28.94 ? 13.179 : 10.609;
      box(k.f, k.roof, x, schoolRoof + .062, 2.538 + span / 2, .032, .027, span);
    }
    for (const d of [2.529, 13.117]) {
      const start = d < 3 ? 1.146 : 29.132;
      const end = 35.604;
      k.frame.strut(k.f(start, 15.573, d), k.f(end, 15.573, d), .031);
      const posts = Math.ceil((end - start) / 2.129);
      for (let j = 0; j <= posts; j++) {
        const x = start + (end - start) * j / posts;
        k.frame.strut(k.f(x, 15.21, d), k.f(x, 15.573, d), .042);
      }
    }
    schoolCourt(k);
    return k.complete();
  },
};
