import { avenueTree } from './space-shanghai-avenue';
import { localFace, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import type { Members } from './space-shanghai-tower-members';
import { canopy } from './space-shanghai-banks31-shiliupu-gucheng-canopy';
import { chairBack, planterRadius, teaAxis, teaKey, teaTables, teaWay }
  from './space-shanghai-banks31-shiliupu-gucheng-west-plan';
import { office, type Office } from './space-shanghai-banks31-shiliupu-kit';

function chair(f: Face, oak: Members, frame: Members) {
  box(f, oak, 0, .418, 0, .413, .063, .404);
  for (const s of [-1, 1]) {
    box(f, frame, .176 * s, .184, -.161, .046, .455, .055);
    box(f, frame, .176 * s, chairBack / 2 - .026, .167, .043, chairBack + .051, .052);
    box(f, oak, .176 * s, .151, 0, .038, .039, .288);
  }
  box(f, frame, 0, chairBack - .051, .167, .435, .102, .051);
  for (const x of [-.084, 0, .084]) box(f, oak, x, .718, .167, .026, .556, .035);
}

function teaSet(k: Office, f: Face, wood: Members, oak: Members, vessel: Members, index: number) {
  for (let i = 0; i < 4; i++) {
    const g = shift(f, 0, 0, Math.PI / 2 * i);
    box(g, wood, .353, .338, .352, .067, .76, .063);
    box(g, wood, 0, .651, .364, .693, .072, .037);
    const turn = .127 * Math.sin(i * 7.193 + index * 1.783);
    chair(shift(g, .017 * i - .03, .719 + .013 * i, turn), oak, wood);
  }
  box(f, wood, 0, .711, 0, .848, .073, .839);
  for (let j = -4; j <= 4; j++) box(f, oak, 0, .756, j * .091, .816, .039, .086);
  for (const u of [-.211, .24]) {
    const g = shift(f, u, u * Math.cos(index * 17.098) + .02);
    vessel.strut(g(0, .771), g(0, .804), .136, 8);
    vessel.strut(g(0, .804), g(0, .893), .088, 9);
    vessel.strut(g(0, .893), g(0, .912), .104, 8);
    vessel.strut(g(0, .912), g(0, .939), .029, 6);
    vessel.chain([g(.031, .879), g(.069, .882), g(.078, .86), g(.061, .833), g(.032, .828)], .011, 4);
  }
  if (!index) box(f, k.dark, .087, .789, -.16, .138, .027, .086);
}

function treeBox(k: Office, f: Face, border: Members) {
  const { dark, roof } = k, r = planterRadius;
  k.pavingBlock(f, border, 0, .297, 0, 2 * r, 2 * r);
  box(f, roof, 0, .306, 0, 2 * r - .275, .043, 2 * r - .275);
  for (let i = 0; i < 4; i++) {
    const g = shift(f, 0, 0, i * Math.PI / 2), w = r - .087;
    box(g, border, 0, .33, w, 2 * r, .079, .168);
    for (const x of [-w, 0]) {
      dark.strut(g(x, .336, w), g(x, .687, w), .033, 5);
      dark.strut(g(x, .689, w), g(x, .72, w), .054, 5);
      const curve = Array.from({ length: 6 }, (_, j) => g(x + j * w / 5,
        .666 - .126 * Math.sin(Math.PI * j / 5), w));
      dark.chain(curve, .014, 4);
    }
  }
  const bark = k.finish('Forecourt bark', 0x4e4239, .012, .904, .019);
  const leaves = plantMaterial(k.finish('Garden canopy', 0x6a6184, .011, .936, .013));
  avenueTree(k.g, [...f(0, .297, 0), 4.24, 4.102, 2.825, 2.297, 3.599, 2], bark, leaves);
}

export const forestTea: ShanghaiSite = {
  key: teaKey, ways: [teaWay],
  build(lots, material, font) {
    const [x, z, a] = teaAxis;
    const k = office('Forest tea pavilion', [x, z], lots, material, font, 0x908e86, 0x5c7677);
    const { add, finish } = k;
    const f = localFace(0, 0, a);
    const wood = add(exteriorFinish(finish('Amber posts', 0xa16935, .071, .61, .087), 'timber'));
    const oak = add(finish('Beech slats', 0xbe8747, .067, .621, .07));
    const cedar = add(exteriorFinish(finish('Soffit boards', 0x764536, .089, .61, .059), 'timber'));
    const border = add(finish('Red planter', 0x78443b, .046, .688, .053));
    const tile = add(finish('Standing seam', 0x47535c, .2, .492, .062));
    const enamel = add(finish('Tea porcelain', 0xe2e3d7, .198, .323, .146));
    k.foundation(k.outline(teaWay), -.046, k.pier);
    for (let j = 0; j < 38; j++) {
      const u = (j - 18.5) * .239;
      box(f, Math.abs(u) < 1.353 ? k.pier : k.roof, u, -.04, 0, .233, .036, 5.858);
    }
    canopy(k, f, wood, cedar, tile);
    treeBox(k, f, border);
    teaTables.forEach((x, i) => teaSet(k, shift(f, x, 0), wood, oak, enamel, i));
    return k.complete();
  },
};
