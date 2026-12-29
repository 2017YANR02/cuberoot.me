import { bankKit, east, floor, frontPlane, pair, shoulderInset, type BankKit } from './space-bund-bank-china-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The day and night photographs show dark inset sash edges and warm
// horizontal highlights under individual heads on the river elevation.
// https://commons.wikimedia.org/wiki/File:Bank_of_China_Building,_Shanghai_20250501.jpg
// https://commons.wikimedia.org/wiki/File:Bank_of_China_Building,_Shanghai_20250503.jpg
// Fit these to the 260 mm reveals of bankChina. The glazing beads and
// concealed lighting profile are estimates, not surveyed fixture sizes.
function sash(k: BankKit, x: number, level: number, z: number, w: number, h: number) {
  const { box, m } = k;
  const y = floor(level), head = y + h / 2;
  // The original meeting rail and central stile remain. Seat the four
  // perimeter stops in the jambs and behind the edge of the glazing.
  for (const side of pair) {
    box(east, x + side * (w / 2 - .014), y, z - .238, .036, h + .01, .058, m.frame);
    box(east, x, y + side * (h / 2 - .017), z - .235, w - .059, .041, .066, m.frame);
  }
  // The head wash on the existing stone returns continues around this
  // inset strip. Its diffuser faces the street from below the recess.
  box(east, x, head - .006, z - .123, w - .061, .029, .174, m.frame, true);
  box(east, x, head - .026, z - .122, w - .132, .018, .141, m.lamp, true);
}

export const bocFinish: ShanghaiSite = {
  key: 'bocFinish', ways: [], requires: [177995050, 177995048, 177998983],
  build(lots, material, font) {
    const k = bankKit(lots, material, font);
    const recess = frontPlane - .322;
    for (const side of pair) {
      // The two outer bays step back again above the parapet.
      for (let i = -2; i <= 8; ++i)
        sash(k, side * 11.252, i, frontPlane - shoulderInset, 1.192, i === -2 ? 1.207 : 1.758);
      for (const i of [9, 10]) sash(k, side * 11.252, i, frontPlane - 2.266, 1.174, 1.712);
      for (let i = 0; i <= 12; ++i) sash(k, side * 3.864, i, recess, 1.058, 1.739);
    }
    // Leave the long connected strips and the open stone screens clear.
    for (const x of [-1.932, 0, 1.932]) {
      for (const i of [0, 12]) sash(k, x, i, recess, 1.167, 1.739);
      sash(k, x, 13, frontPlane, 1.17, 1.764);
    }
    const group = k.bake(new Set());
    const host = group.name;
    group.name = host + ' river sash stops and recessed heads';
    for (const mesh of group.children) mesh.name = mesh.name.replace(host, group.name);
    return group;
  },
};
