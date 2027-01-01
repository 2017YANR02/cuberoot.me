import { LatheGeometry, Vector2 } from 'three';
import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Office } from './space-shanghai-banks31-shiliupu-kit';
import { handLetter } from './space-shanghai-banks31-shiliupu-letters';

export function hotelName(k: Office, f: Face, material: Members, x: number,
  y: number, d: number, width: number, step: number, vertical: boolean) {
  [...'滨江欣景大酒店'].forEach((ch, i) => {
    const u = x + (vertical ? 0 : (i - 3) * step);
    const h = y + (vertical ? (3 - i) * step : 0);
    if (ch !== '欣' && ch !== '景') {
      k.sign(f, material, ch, u, h, d, width, width);
      return;
    }
    handLetter(material, f, ch, u, h, d, width);
  });
}

export function arch(k: Office, f: Face, x: number, y: number, w: number, height: number, entrance = false) {
  const { dark, pier, lobby, glass } = k;
  const panes = entrance ? lobby : glass;
  const sill = y + .061, head = y + height - .429;
  sheet(panes, f, sill, head, x - w / 2, x + w / 2, .084, 0, 0, 3, 1);
  const arc = (i: number, dy: number, d: number) => {
    const u = i / 4 - 1;
    return f(x + u * w / 2, head + dy + .371 * (1 - u * u), d);
  };
  for (let i = 0; i < 8; i++) {
    const l = x + w * (i / 8 - .5), r = l + w / 8;
    const a = arc(i, 0, .084), b = arc(i + 1, 0, .084);
    if (i === 0) panes.triangle(f(r, head, .084), b, a);
    else if (i === 7) panes.triangle(b, a, f(l, head, .084));
    else panes.quad(f(r, head, .084), b, a, f(l, head, .084));
    pier.quad(a, b, arc(i + 1, 0, .37), arc(i, 0, .37));
    pier.quad(arc(i, 0, .37), arc(i + 1, 0, .37), arc(i + 1, .163, .37), arc(i, .163, .37));
  }
  for (const s of [-1, 1]) {
    box(f, dark, x + s * w / 2, (head + sill) / 2, .187, .083, head - sill, .266);
    box(f, dark, x + s * w / 6, (head + sill) / 2 + .091, .117, .071, head - sill + .182, .093);
  }
  for (const h of [head - .842, head - 2.015]) box(f, dark, x, h, .123, w, .076, .089);
}

function revolvingDoor(k: Office, f: Face, glass: Members) {
  const { dark, frame, warm } = k;
  const p = (j: number, y: number, r = 1.622) => {
    const a = j * Math.PI / 18;
    return f(r * Math.sin(a), y, .176 + r * Math.cos(a));
  };
  for (let j = -9; j < 9; j++) {
    const a = p(j, 3.579), b = p(j + 1, 3.579);
    frame.quad(a, b, p(j + 1, 3.895), p(j, 3.895));
    dark.triangle(f(0, 3.579, .176), b, a);
    if (j < -4 || j >= 4) {
      glass.quad(p(j, .538), p(j + 1, .538), b, a);
      dark.quad(p(j, .506), p(j + 1, .506), p(j + 1, .613), p(j, .613));
    }
  }
  for (const i of [-8, -4, 4, 8]) frame.strut(p(i, .517), p(i, 3.635), .083, 5);
  frame.strut(f(0, .513, .176), f(0, 3.611, .176), .198, 8);
  for (const i of [-6, 3]) {
    const g = shift(f, 0, .176, (9 - i) * Math.PI / 18);
    sheet(glass, g, .568, 3.58, .061, 1.597, 0, 0, 0, 1, 1);
    box(g, frame, .821, .604, 0, 1.57, .152, .091);
    box(g, frame, 1.567, 2.094, 0, .064, 3.014, .073);
    box(g, frame, .813, 1.491, .079, 1.511, .068, .044);
    box(g, warm, .818, 3.573, 0, 1.419, .045, .069);
  }
}

export function entrance(k: Office, f: Face, pitch: number) {
  const { frame, dark, warm, pier } = k;
  const glass = k.clear();
  const red = k.add(k.finish('Silk lanterns', 0xb32120, .098, .516, .847));
  const width = 3.733 * pitch;
  for (let j = 0; j < 3; j++)
    k.pavingBlock(f, pier, 0, .526 - .121 * j, 4.033 + .238 * j, width + 2.42 + .587 * j, 8.573 + .457 * j);
  revolvingDoor(k, f, glass);
  for (const j of [-1, 1]) {
    const door = shift(f, j * pitch, .219);
    for (const s of [-1, 1]) {
      sheet(glass, door, .513, 3.642, s * .726 - .682, s * .726 + .682, .235, 0, 0, 1, 1);
      box(door, frame, s * 1.422, 2.1, .256, .093, 3.161, .104);
      frame.strut(door(s * .174, 1.469, .341), door(s * .174, 2.424, .341), .055, 6);
    }
    box(door, frame, 0, 3.664, .239, 2.961, .116, .157);
    box(door, dark, 0, 3.787, .271, 3.046, .137, .224);
  }
  box(f, glass, 0, 5.693, 3.34, width, .089, 6.647);
  for (let i = 0; i <= 6; i++) {
    const u = width * (i / 6 - .5);
    box(f, frame, u, 5.542, 3.351, .144, .282, 6.779);
    if (i % 2 === 0) {
      const x = (i - 3) * pitch / 2;
      frame.strut(f(x, 7.065, .476), f(u, 5.638, 6.34), .089, 6);
      box(f, frame, x, 7.063, .51, .245, .354, .228);
    }
    for (const d of [1.277, 3.392, 5.645]) box(f, warm, u, 5.388, d, .213, .069, .224);
  }
  for (let j = 1; j <= 4; j++) box(f, frame, 0, 5.558, 1.67 * j, width + .159, .313, .153);
  for (const u of [-1.5, -.5, .5, 1.5]) {
    const p = u * pitch;
    const profile = [[.03, -.39], [.351, -.351], [.511, -.183], [.548, .015],
      [.501, .188], [.344, .335], [.04, .366]];
    k.g.add(new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), 12), red.material, f(p, 4.496, 1.097));
    for (const y of [4.123, 4.788]) box(f, warm, p, y, 1.097, .411, .092, .427);
    frame.strut(f(p, 4.837, 1.097), f(p, 5.68, 1.097), .038);
    red.strut(f(p, 4.113, 1.097), f(p, 3.868, 1.097), .073, 6);
  }
  for (let j = -3; j <= 3; j++)
    box(f, dark, j * 2.436, 6.164, 6.686, .065, 1.118, .071);
  hotelName(k, f, dark, .053, 6.627, 6.731, 1.277, 2.436, false);
  hotelName(k, f, warm, 0, 6.682, 6.767, 1.277, 2.436, false);
}
