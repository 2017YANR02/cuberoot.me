import { front, sides, type Face, type Plan } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { handLetter } from './space-shanghai-banks31-shiliupu-letters';
import type { Office } from './space-shanghai-banks31-shiliupu-kit';

function shangshuSign(k: Office, f: Face, x: number) {
  const green = k.add(k.finish('Green enamel', 0x24773e, .123, .422, .307));
  const red = k.add(k.finish('Red enamel', 0xaf171e, .181, .35, .539));
  const y = 13.824;
  const edge = (i: number) => {
    const a = i * Math.PI / 12;
    return f(x + .705 * Math.cos(a), y + .704 * Math.sin(a), .392);
  };
  for (let i = 0; i < 24; i++) green.triangle(f(x, y, .392), edge(i), edge(i + 1));
  for (const s of [-1, 1]) {
    const petal = [[0, -.459], [0, -.022], [.168, .154], [.467, .291],
      [.419, -.055], [.257, -.34], [0, -.481]];
    const line = petal.map(([u, h]) => f(x + s * u, y + h, .433));
    for (let j = s > 0 ? 1 : 2; j < line.length; j++) k.warm.strut(line[j - 1], line[j], .05);
  }
  [...'上蔬集团'].forEach((ch, i) => {
    const h = 12.107 - i * 1.421;
    if (ch === '蔬') handLetter(red, f, ch, x, h, .285, 1.214, .509);
    else k.sign(f, red, ch, x, h, .271, .963, 1.01);
  });
}

function panes(k: Office, f: Face, n: number, span: number, principal: boolean, glass: Members) {
  const { frame, dark, pier, lobby } = k;
  const half = .396 * span;
  for (let j = 0; j < n; j++) {
    const x = (j + .5 - n / 2) * span, left = x - half, right = x + half;
    const entrance = principal && j === 1;
    sheet(lobby, f, entrance ? .25 : .748, 3.287, left, right, .113, 0, 0, 3, 1);
    if (entrance) {
      k.pavingBlock(f, pier, x, .267, .818, span, 1.93);
      for (const s of [-1, 1]) {
        box(f, dark, s * 1.402, 1.775, .213, .107, 3.075, .15);
        frame.strut(f(x + s * .211, 1.116, .248), f(x + s * .211, 2.119, .248), .044);
      }
      box(f, dark, 0, 3.315, .994, span, .168, 1.947);
      box(f, k.warm, 0, 3.221, 1.828, span - .273, .048, .089);
    }
    sheet(glass, f, 4.145, 13.653, left, right, .126, 0, 0, 3, 3);
    sheet(glass, f, 14.531, 15.699, left, right, .135, 0, 0, 3, 1);
    for (const t of [-1, 1]) {
      const u = x + t * half / 3;
      sheet(dark, f, 4.148, 13.655, u - .048, u + .048, .193);
      sheet(dark, f, 14.524, 15.723, u - .05, u + .05, .171);
      if (principal) box(f, frame, x + t * half, 8.871, .213, .105, 9.573, .253);
    }
    for (let i = 0; i < 3; i++) {
      const y = 4.136 + 3.146 * i;
      for (const t of [.946, 2.636]) sheet(dark, f, y + t, y + t + .103, left, right, .214);
      if (principal) {
        const sign = (j + i) % 2 === 0 ? 1 : -1;
        const u = x + sign * .327 * span;
        if (i === 2) continue;
        const open: Face = (a, h, d = 0) => f(u + .632 * a * sign + .775 * d,
          h, .171 + .775 * a - sign * .632 * d);
        box(open, k.glass, .441, y + 1.773, 0, .893, 1.597, .115);
        box(open, dark, .896, y + 1.773, 0, .077, 1.662, .128);
      }
    }
  }
}

export function shangshu(k: Office, plan: Plan, top: number) {
  const { pier, dark, frame } = k;
  const glazing = k.add(curtain(k.finish('Silver panes', 0x94b6c1, .312, .212, .005), 'laminate'));
  sides(plan, (a, b, _j, w) => {
    const f = front(a, b);
    const principal = a === plan[0] && b === plan[7];
    box(f, pier, 0, 3.991, .158, w + .12, .313, .969);
    box(f, pier, 0, top + .346, -.134, w + .131, .874, .398);
    box(f, pier, 0, top + .026, .254, w + .27, .286, 1.23);
    box(f, frame, 0, top + .093, .634, w + .33, .125, .664);
    if (w < 5.311) return;
    const n = principal ? 3 : Math.max(1, Math.round((w - 5.736) / 5.784));
    const span = (w - 4.427) / n;
    panes(k, f, n, span, principal, glazing);
    for (let j = 0; j <= n; j++) {
      const u = (j - n / 2) * span + (j === 0 ? -.54 : j === n ? .54 : 0);
      box(f, pier, u, 14.849, .154, .674, 2.609, .301);
      box(f, pier, u, 16.109, .234, 1.095, .167, .466);
      sheet(dark, f, 15.717, 15.82, u - .377, u + .377, .33);
      sheet(dark, f, 14.029, 15.714, u - .042, u + .042, .328);
    }
    if (principal) {
      shangshuSign(k, f, w / 2 - 1.995);
      box(f, k.warm, -span / 2, 2.328, .152, .617, .325, .075);
      k.sign(f, dark, '76', -span / 2, 2.334, .207, .322, .211);
      for (let j = 0; j < 29; j++) {
        const y = .485 + .555 * j;
        sheet(k.roof, f, y, y + .028, -w / 2, w / 2, .063);
      }
    }
  });
}
