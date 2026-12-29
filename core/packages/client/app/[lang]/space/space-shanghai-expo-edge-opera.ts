import { DoubleSide } from 'three';
import { front } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { foyerPlan } from './space-shanghai-shanghai-grand-opera-entry';
import { operaSite } from './space-shanghai-shanghai-grand-opera-kit';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The landscape contractor describes layered, staggered planting at Houtan.
// https://www.sggc.com.cn/scg_yl_zxxx/2026-12-09/38c3327b-3cfa-4102-aece-df90dd498925.htm
// Use the 18 pots and existing ochre centres in entrance(). Leaf length
// and petal shape are estimates from those crowns, not a species survey.
function blade(batch: Members, root: Vec3, angle: number, reach: number,
  rise: number, bend: number, width: number, curl: number) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const at = (t: number, side: number): Vec3 => {
    const lateral = width * (side + curl * t * t);
    return [
      root[0] + reach * t * c - lateral * s,
      root[1] + rise * t + 4 * bend * t * (1 - t) - width * Math.abs(side) * .31,
      root[2] + reach * t * s + lateral * c,
    ];
  };
  const a = at(.36, 0), b = at(.73, 0), tip = at(1, 0);
  for (const sign of [-1, 1]) {
    const p = at(.36, sign), q = at(.73, sign * .72);
    batch.triangle(root, a, p);
    batch.quad(a, b, q, p);
    batch.triangle(b, tip, q);
  }
}

export const expoEdgeOpera: ShanghaiSite = {
  key: 'shanghaiGrandOperaCourtPlanting',
  ways: [],
  requires: [1316877742],
  build(lots, material) {
    const { g, group } = operaSite(lots, material);
    g.group.name = 'Grand Opera riverside foyer planting';
    const batch = (name: string, color: number) => {
      const finish = material(color, .013, .81, .024);
      finish.side = DoubleSide;
      finish.name = 'Opera court ' + name;
      return new Members(g, finish);
    };
    const leaves = [batch('deep foliage', 0x33503a), batch('olive foliage', 0x687f42), batch('new growth', 0x879847)];
    const petals = [batch('ochre petals', 0xd3862e), batch('gold petals', 0xe9b549)];
    // The west approach occupies the first seven points of foyerPlan.
    // Keep both glass doorways free, as in flowers() in the entrance.
    const court = foyerPlan.slice(7, 15);
    for (const [i, count] of [[0, 1], [1, 4], [2, 3], [4, 4], [5, 3], [6, 3]]) {
      const face = front(court[i], court[i + 1]);
      for (let n = 0; n < count; n++) {
        const [x, , z] = face((n - (count - 1) / 2) * 1.61, 0, 1.68);
        const phase = i * 1.17 + n * 2.3;
        for (let j = 0; j < 40; j++) {
          const a = phase + j * 2.39996, wave = Math.sin(j * 4.16 + phase);
          const t = j / 39, r = .244 - .093 * t;
          const root: Vec3 = [x + r * Math.cos(a), .864 + .132 * t, z + r * Math.sin(a)];
          blade(leaves[(j + n) % 3], root, a, .282 + .031 * wave, -.103 + .34 * t + .033 * wave,
            .12 + .022 * wave, .059 + .011 * Math.cos(a * 3), .84 * wave);
        }
        for (let l = 0; l < 3; l++) {
          const u = x + .214 * Math.cos(n + 2 * l), v = z + .206 * Math.sin(n + 2 * l);
          const h = 1.11 + .041 * l;
          const rim = (a: number): Vec3 => [u + .067 * Math.cos(a), h + .171, v + .067 * Math.sin(a)];
          for (let j = 0; j < 8; j++) {
            const a = phase + .61 * l + j * Math.PI / 4;
            const root: Vec3 = [u + .046 * Math.cos(a), h + .043, v + .046 * Math.sin(a)];
            blade(petals[j % 2], root, a, .157 + .014 * Math.sin(a), .057 + .033 * Math.cos(a),
              .086, .055, .28);
            petals[1].triangle([u, h + .156, v], rim(a), rim(a + Math.PI / 4));
          }
        }
      }
    }
    for (const part of [...leaves, ...petals]) part.flush();
    return group();
  },
};
