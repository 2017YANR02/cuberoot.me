import { block, panel, wordmark } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { face } from './space-shanghai-pearl-museum-kit';

// The night photograph shows a red and white LOBBY STORE legend at 0 m.
// https://ak-d.tripcdn.com/images/0EQ64224x98hg1hm0A40A.jpg
// Retain the existing Chinese lettering and 0M. The split aluminium channel,
// return depth and letter spacing are estimated to fit the available fascia.
export const pearlFinish: ShanghaiSite = {
  key: 'pearlFinish',
  ways: [],
  build(lots, material, font) {
    const { g, finish, group } = block('Oriental Pearl ground lobby sign', [-365,1280], lots, material);
    const aluminium = finish('Brushed return', 0x81898b, .63, .32, .075);
    const red = finish('Red enamel', 0xb3242d, .17, .34, .46);
    const white = finish('Opal letters', 0xfff3de, .04, .38, 1.46);

    // Only the east portal has this sign. Its existing front is at +3.426
    // from the slider datum, and the lowest Chinese strokes start at 4.129.
    const f = face(0, 24.35);
    const h = 4.034;
    panel(g, f, [6.384,.144,.023], [0,h,3.431], aluminium);
    for (const [left,right] of [[-3.18,-.65],[-.644,1.81],[1.816,3.18]]) {
      panel(g, f, [right-left,.129,.013], [(left+right)/2,h,3.445], red);
    }
    for (const side of [-1,1]) {
      panel(g, f, [.024,.141,.264], [side*3.195,h,3.301], aluminium);
      panel(g, f, [.012,.125,.25], [side*3.211,h,3.301], red);
    }
    wordmark(g, f, font, 'LOBBY STORE', [.583,h,3.449], 1.97, .103, white,
      { depth: .017, weight: 0, spacing: .34, curveSegments: 3 });
    return group();
  },
};
