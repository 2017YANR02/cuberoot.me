import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { shoreKit, up, type Shore } from './space-shanghai-long-shore-kit';
import { craneFrame } from './space-shanghai-long-shore-walk';

// North unloader, sloping wheel covers and tie links seen from the track.
// https://www.cnr.cn/shanghai/tt/20171008/W020171008432190843069.jpg
// https://medium.com/walks-around-shanghai/another-side-of-xuhui-from-zhaojiabang-road-to-middle-longhua-road-d235ce71e100
function bogieCovers(q: Shore) {
  const { at, t } = craneFrame(true);
  const { ember, oxide, dark } = q.m;
  // Match unloader()'s rail centres and leg spacing. The two outward
  // ends of each rail face opposite ways. Turn both axes together so
  // the plate normals still point outwards on the return end.
  for (const rail of [-5.12, 5.12]) for (const end of [-1, 1]) {
    const p = (x: number, y: number, d: number) => up(at(rail + end * x, end * (4.52 + d)), y);

    // The existing equaliser beam ends at d=1.58, with its top at 1.582.
    // Estimate the slope between that seat and the 2.283 m pivot block.
    // The cheeks and the folded edges stay inside the wheel-frame width.
    const cheek = (x: number) => [
      p(x, 1.577, .738), p(x, 2.262, .738), p(x, 1.757, 1.562), p(x, 1.577, 1.562),
    ];
    const [a, b, c, d] = cheek(-.456), [A, B, C, D] = cheek(.456);
    ember.quad(a, d, c, b);
    ember.quad(A, B, C, D);
    ember.quad(b, c, C, B);
    oxide.quad(c, d, D, C);
    for (const side of [-1, 1]) {
      const x = side * .458;
      oxide.strut(p(x, 2.253, .757), p(x, 1.75, 1.578), .039, 4, .041);
      oxide.strut(p(x, 1.75, 1.573), p(x, 1.563, 1.573), .038);
    }
    oxide.strut(p(-.478, 1.756, 1.562), p(.478, 1.756, 1.562), .045, 4, .043);

    // The close-up shows an open link between a lug on the leg and the
    // end of the cover. Lug sizes and pin diameters are photo estimates.
    q.box(oxide, ...p(0, 3.18, .549), .094, .188, .178, t);
    q.box(oxide, ...p(0, 1.918, 1.416), .095, .236, .137, t);
    for (const [y, z] of [[3.18, .595], [1.981, 1.416]]) {
      dark.strut(p(-.091, y, z), p(.091, y, z), .072, 8);
      for (const sign of [-1, 1]) q.box(oxide, ...p(sign * .092, y, z), .02, .081, .073, t);
    }
    dark.strut(p(0, 2.68, .937), p(0, 1.981, 1.416), .033, 6);
    for (const x of [-.065, .065]) {
      oxide.chain([p(x, 3.18, .595), p(x, 2.75, .889), p(0, 2.68, .937)], .035);
    }
  }
}

export const westShoreWharf: ShanghaiSite = {
  key: 'beipiaoBogieCovers', ways: [], requires: [793718850, 'relation/9653742'],
  build(lots, material, font) {
    const q = shoreKit(lots, material, font, true);
    bogieCovers(q);
    const group = q.assemble();
    group.name = 'Beipiao Wharf | North unloader bogie covers';
    return group;
  },
};
