import { front, length, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { handLetter } from './space-shanghai-banks31-shiliupu-letters';
import { axis, jamb, key, pin, restaurantWidth, way } from './space-shanghai-banks31-shiliupu-gongheyuan-kit';
import { careCentre } from './space-shanghai-banks31-shiliupu-gongheyuan-centre';
import { street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

function characters(k: Street, f: Face, m: Members, text: string, x: number,
  y: number, d: number, size: number, step: number) {
  [...text].forEach((ch, i) => {
    const u = x + (i - (text.length - 1) / 2) * step;
    if (ch === '普')
      handLetter(m, f, ch, u, y, d, size, .496);
    else k.sign(f, m, ch, u, y, d, size * .967, size);
  });
}

function fascia(k: Street, f: Face, plum: Members, w: number, luminous: Members, depth: number) {
  box(f, plum, 0, 4.179, depth / 2, w, 1.188, depth + .091);
  box(f, k.dark, 0, 3.541, depth / 2, w + .021, .103, depth + .195);
  box(f, k.frame, 0, 4.801, depth / 2, w + .029, .085, depth + .092);
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * w / 10;
    box(f, k.warm, x, 3.476, depth * .756, .186, .049, .119);
  }
  characters(k, f, luminous, '普明共和园', 0, 4.175, depth + .099, .733, 1.049);
  for (const s of [-1, 1]) {
    box(f, k.frame, s * 3.136, 4.169, depth + .058, .611, .036, .038);
    k.sign(f, luminous, '1959', s * 3.961, 4.17, depth + .096, .884, .232);
  }
}

function palm(k: Street, f: Face) {
  const { dark, bronze, hedge } = k;
  dark.strut(f(0, .231), f(0, .768), .459, 9);
  dark.strut(f(0, .674), f(0, .831), .532, 9);
  bronze.strut(f(0, .785), f(0, 1.338), .131, 7);
  for (let i = 0; i < 13; i++) {
    const blade = shift(f, 0, 0, 2.398 * i);
    const arm = i < 6 ? .836 : .557;
    const p = (n: number, side: number) => {
      const q = n / 6;
      const width = (.043 + .113 * Math.sin(Math.PI * q)) * (n % 2 ? 1 : .662);
      return blade(q * arm, 1.26 + 1.746 * q - (i < 6 ? 1.625 : 1.137) * q * q
        - Math.abs(side) * width * .612, width * side);
    };
    for (const s of [-1, 1]) for (let j = 0; j < 6; j++)
      hedge.quad(p(j, 0), p(j, s), p(j + 1, s), p(j + 1, 0));
  }
}

function diner(k: Street, f: Face, w: number, plum: Members, luminous: Members) {
  const { dark, frame, warm, bronze, pier } = k;
  fascia(k, f, plum, w + .044, luminous, 1.755);
  k.pavingBlock(f, bronze, .158, .263, 1.275, w - .528, 3.135);
  k.pavingBlock(f, pier, .138, .202, 2.926, w - .729, .543);
  box(f, dark, .454, 3.021, .191, 6.978, .889, .473);
  characters(k, f, warm, '共和园酒家', .497, 3.059, .471, .59, .987);
  box(f, bronze, .15, 2.542, .212, 7.644, .187, .739);
  // A pair of dark framed doors, menu thumbnails and a low display case.
  sheet(k.lobby, f, .279, 2.468, -2.456, .167, .293, 0, 0, 2, 1);
  for (const x of [-2.453, -1.116, .167])
    box(f, bronze, x, 1.329, .337, .109, 2.184, .134);
  for (const x of [-1.273, -.963])
    frame.strut(f(x, .988, .481), f(x, 1.645, .481), .051, 6);
  box(f, dark, 1.87, 1.628, .255, 2.647, 1.569, .193);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const x = .943 + i * .617, y = 1.162 + j * .469;
    box(f, luminous, x, y, .377, .57, .42, .061);
    box(f, (i + j) % 3 === 0 ? bronze : pier, x, y + .027, .411, .399, .253, .036);
    box(f, dark, x, y - .154, .426, .287, .038, .02);
  }
  box(f, plum, 1.956, .607, 1.515, 3.109, .67, .831);
  box(f, frame, 1.956, .953, 1.513, 3.17, .101, .883);
  box(f, bronze, 1.956, .611, 1.959, 3.159, .346, .044);
  for (const s of [-1, 1]) {
    const x = 4.25 * s;
    box(f, pier, x, 1.91, .227, .416, 3.264, .573);
    box(f, dark, x, .398, .247, .589, .278, .629);
    palm(k, shift(f, x, 1.779));
  }
}

export const gongheShops = street(key, 'shiliupuGongheShops', [way], pin, k => {
  const p = k.outline(way), w = length(p[2], p[3]);
  const plum = k.add(exteriorFinish(k.finish('Rosewood fascia', 0x53353b, .236, .358, .068), 'cladding'));
  const pearl = k.add(k.finish('Milk glass letters', 0xe7e3ee, .054, .399, 1.126));
  const orange = k.add(k.finish('Apricot enamel', 0xff891b, .053, .352, .362));
  for (let i = 2; i < 8; i++) {
    const step = w / 8, u = step * (i - 3.5 - (i % 2 ? -.146 : .146));
    const d = .972 - .034 * i + .085;
    box(front(p[3], p[2]), orange, u, 5.386, d, 1.001, .207, .093);
  }

  diner(k, front(p[2], p[1]), length(p[1], p[2]), plum, pearl);
  const f = front(p[3], p[2]);
  fascia(k, shift(f, -w / 2 + 5.787, 0), plum, 11.702, pearl, 1.014);
  const row = shift(f, (restaurantWidth - jamb) / 2, 0);
  const gold = k.add(k.finish('Raised gold letters', 0xf1cb84, .244, .392, .461));
  careCentre(k, row, w - restaurantWidth - jamb, orange, pearl, gold);

}, axis);
