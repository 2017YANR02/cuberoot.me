import { archWidth, gate, gateAngle, jiuliHost, jiuliKey } from './space-shanghai-banks31-dongjiadu-jiuli-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { block, localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, post } from './space-shanghai-raffles-one-kit';
import { Members } from './space-shanghai-tower-members';

// Small scrollwork is visible only within the first garden court.
// The two spring lines and the main pier frames stay in the gate model.
function column(iron: Members, bronze: Members, f: Face, x: number) {
  for (const s of both) {
    for (const t of both) {
      iron.strut(f(x + t * .279, .554, s * .451), f(x + t * .279, 3.944, s * .451), .053);
      for (let i = 0; i < 3; i++) {
        const ring = Array.from({ length: 9 }, (_, j) => {
          const a = j * Math.PI * 2 / 9;
          return f(x + t * (.249 + .134 * Math.cos(a)), 1.127 + i * 1.101 + .217 * Math.sin(a), s * .514);
        });
        iron.chain(ring, .033, 3, true);
      }
    }
    for (let i = 0; i < 3; i++)
      box(bronze, x, 1.117 + i * 1.101, s * .543, .111, .184, .097, f);
  }
  for (const y of [.746, 3.738, 4.135]) box(iron, x, y, 0, 1.063, .069, 1.072, f);
  post(bronze, x, x === 0 ? 6.936 : 5.708, 0, .136, .353, 7, .037, f);
}

function crest(iron: Members, bronze: Members, f: Face) {
  const path = Array.from({ length: 22 }, (_, i) => {
    const a = i * Math.PI / 11;
    return f(.669 * Math.cos(a), 6.035 + .686 * Math.sin(a), -.646);
  });
  iron.chain(path, .083, 4, true);
  for (let j = 0; j < 10; j++) {
    const at = (r: number, shift: number) => {
      const a = j * Math.PI / 5 + shift;
      return f(r * Math.cos(a), 6.035 + r * Math.sin(a), -.659);
    };
    bronze.chain([at(.193, 0), at(.524, .207), at(.636, 0), at(.478, -.16), at(.204, 0)], .069, 3);
  }
  for (const s of both) {
    const x = s * archWidth * .5;
    for (let i = 0; i < 7; i++) {
      const a = (i + .5) / 7 * Math.PI;
      const p = f(x + 3.414 * Math.cos(a), 3.919 + 1.908 * Math.sin(a), -.342);
      box(bronze, p[0], p[1], p[2], .112, .104, .078);
    }
    const branch = Array.from({ length: 22 }, (_, j) => {
      const t = j / 21, a = 7.968 * t - 2.137, r = .613 - .546 * t;
      return f(s * (1.578 + r * Math.cos(a)), 5.943 + r * Math.sin(a), -.419);
    });
    iron.chain(branch, .064, 4);
    iron.strut(f(0, 5.512, -.448), f(1.542 * s, 5.789, -.381), .111);
    iron.strut(f(1.883 * s, 5.374, -.326), f(2.361 * s, 5.846, -.317), .087);
    iron.strut(f(2.361 * s, 5.846, -.317), f(3.224 * s, 5.712, -.317), .068);
    for (const q of both) {
      const x = s * archWidth + q * .579;
      iron.strut(f(x, 3.824, .018), f(x, 4.695, .023), .081);
      post(iron, x, 4.768, 0, .157, .34, 6, .027, f);
    }
  }
}

export const jiuliTrim: ShanghaiSite & { maxDistance: number; baseSite: string } = {
  key: 'dongjiaduJiuliTrim', baseSite: jiuliKey, maxDistance: 105,
  ways: [], requires: [jiuliHost],
  build(lots, material) {
    const k = block('Bund of Bund wrought iron', gate, lots, material);
    const iron = new Members(k.g, k.finish('Scrolls', 0x35373b, .557, .439, .093));
    const bronze = new Members(k.g, k.finish('Bronze fittings', 0xb38e68, .487, .424, .175));
    const f = localFace(0, 0, gateAngle);
    for (const x of [-archWidth, 0, archWidth]) column(iron, bronze, f, x);
    crest(iron, bronze, f);
    iron.flush();
    bronze.flush();
    return k.group();
  },
};
