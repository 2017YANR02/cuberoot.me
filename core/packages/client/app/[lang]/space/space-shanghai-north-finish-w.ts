import { block, front } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { crescent } from './space-shanghai-w-hotel';
import type { Vec3 } from './space-state';

// Lüshun Road. The entrance photographs show reflective metal trim above
// the revolving glass leaves. Section sizes are estimates against the
// existing 3.044 m drum. Keep the gold centre of the fascia exposed.
// https://princeoftravel.com/reviews/w-shanghai-the-bund/
// https://hk.trip.com/moments/detail/shanghai-2-120542416/
export const wFinish: ShanghaiSite = {
  key: 'wShanghaiDrumTrim',
  ways: [],
  requires: [442978944],
  build(lots, material) {
    const { g, outline, finish, group } = block('W Shanghai revolving door head', [-676.2, 274.8], lots, material);
    const ring = crescent(outline(442978944));
    const drum = front(ring[38], ring[40]);
    const [x,, z] = drum(0, 0);
    const steel = new Members(g, finish('Brushed stainless returns', 0xa7adb1, .53, .33, .091));
    const edge = new Members(g, finish('Polished trim edges', 0xd4d6d4, .61, .2, .129));
    const seal = new Members(g, finish('Glazing channels', 0x302e30, .24, .51, .041));

    // The axis of the cylinder in porteCochere is world aligned, even
    // though its two glazed screens follow the rotated entrance chord.
    // Start and end each folded section inside that 26-sided cylinder.
    const rim = (i: number, radius: number, h: number): Vec3 => {
      const a = i * Math.PI / 13;
      return [x + radius * Math.sin(a), h, z + radius * Math.cos(a)];
    };
    function fold(r: number, h: number, profile: [number, number, Members][]) {
      for (const [next, y, finish] of profile) {
        for (let i = 0; i < 26; i++) {
          finish.quad(rim(i, r, h), rim(i + 1, r, h), rim(i + 1, next, y), rim(i, next, y));
        }
        r = next;
        h = y;
      }
    }
    // The inner chord of the lip clears the 1.46 m rotating leaf tips.
    fold(1.48, 3.466, [
      [1.48, 3.43, seal], [1.484, 3.424, edge], [1.489, 3.424, steel],
      [1.495, 3.431, edge], [1.556, 3.431, seal], [1.563, 3.423, edge],
      [1.599, 3.423, steel], [1.609, 3.433, edge], [1.609, 3.469, steel],
      [1.595, 3.482, edge], [1.569, 3.482, seal],
    ]);
    fold(1.568, 3.612, [
      [1.592, 3.612, seal], [1.6, 3.621, edge], [1.6, 3.647, steel],
      [1.588, 3.657, edge], [1.537, 3.657, steel], [1.537, 3.639, seal],
    ]);

    // Cap only the two stationary eight-panel screens. The folded
    // channels straddle the glass and terminate above the moving leaves.
    for (const turn of [0, Math.PI]) {
      const at = (i: number, r: number, h: number) => {
        const a = turn - .879 + i * .2198;
        return drum(r * Math.cos(a), h, r * Math.sin(a));
      };
      let r = 1.492, h = 3.437;
      for (const [next, y, trim] of [
        [1.492, 3.363, steel], [1.5, 3.355, edge], [1.544, 3.355, seal],
        [1.552, 3.363, edge], [1.552, 3.437, steel],
      ] as const) {
        for (let i = 0; i < 8; i++) {
          trim.quad(at(i, r, h), at(i, next, y), at(i + 1, next, y), at(i + 1, r, h));
        }
        r = next;
        h = y;
      }
      for (const i of [0, 8]) {
        const a = at(i, 1.492, 3.363), b = at(i, 1.552, 3.363);
        const c = at(i, 1.552, 3.437), d = at(i, 1.492, 3.437);
        const e = at(i, 1.5, 3.355), f = at(i, 1.544, 3.355);
        if (i) {
          steel.quad(a, b, c, d);
          edge.quad(e, f, b, a);
        } else {
          steel.quad(d, c, b, a);
          edge.quad(a, b, f, e);
        }
      }
    }
    for (const batch of [steel, edge, seal]) batch.flush();
    return group();
  },
};
