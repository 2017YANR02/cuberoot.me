import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import { exterior, solid } from './space-shanghai-west-campus-detail';
import { aliDeck } from './space-shanghai-xuhui26-grade';

// Art Tower's two tree rows and seats come from site() and bench() in
// design/space/scripts/refine_alibaba_districts.py. The apron is at
// +.03 in that frame, the tree plates at +.13 and the trunks at +.15.
// Low green infill and the pale paved edge follow the east aerial.
// https://m.10100.com/article/24086825
function pit(at: Face, metal: Members, green: Members, z: number) {
  // Keep the approach at -4.35 and the sunshade camera at -13.65
  // clear by at least 1.1 m. The host's dark plate remains visible.
  const lo = z === -3 ? -.225 : -1.22;
  const hi = z === -15 ? .225 : 1.22;
  const frame = (y: number, inset: number) => {
    const x = 1.22 - inset;
    return [at(-x, y, lo + inset), at(-x, y, hi - inset),
      at(x, y, hi - inset), at(x, y, lo + inset)] as const;
  };
  const foot = frame(.12, 0), edge = frame(.174, 0);
  const rim = frame(.174, .045), bed = frame(.159, .045);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    metal.quad(foot[i], foot[j], edge[j], edge[i]);
    metal.quad(edge[i], edge[j], rim[j], rim[i]);
    metal.quad(rim[i], rim[j], bed[j], bed[i]);
  }
  green.quad(...bed, 0, 0, 2.35, hi - lo - .09);
}

export const xuhuiAliPits: ShanghaiSite = {
  key: 'xuhuiAliPits', ways: [], requires: [863990764],
  build(lots, material, _font, _roads, _map, source) {
    const { finish, complete } = exterior('Art Tower tree wells and bench shoes',
      [aliDeck.x, aliDeck.z], 0, lots, material);
    if (source !== 'blender') return complete();
    const metal = finish('zinc', 0xabb0b2, .54, .36, .025);
    const green = finish('ground cover', 0x597738, 0, .98, .002, 'verge');
    const stone = finish('stone pads', 0xbcb9b3, .06, .67, .012, 'pavers');
    for (const x of [-53.8, 53.8]) {
      for (let z = -39; z <= 45; z += 12) {
        const at = localFace(x, z, 0);
        pit(at, metal, green, z);
        // Blender +Y is world -Z. Leave the original slats and legs intact.
        solid(stone, at, [0, .041, -3], [3.06, .048, .786]);
        for (const u of [-1.25, 1.25])
          solid(metal, at, [u, .098, -3], [.142, .08, .708]);
      }
    }
    return complete();
  },
};
