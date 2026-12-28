import { DoubleSide } from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { intercity, way, type IC } from './space-shanghai-west-intercity-kit';

// Longtai Road, Ctrip hotel 123998998. Street detail and southwest overview:
// https://dimg04.c-ctrip.com/images/1mc1s12000gccjltd2D58.jpg
// https://dimg04.c-ctrip.com/images/1mc4412000ggvjz016500.jpg
// Retain the original glass and all ten mullions. Estimate the two closed
// door sets and shade drops against the nine bays west of the main entrance.
const pitch = (26.22 - 5.79) / 9;

function doorTrim(k: IC, x: number, paired: boolean) {
  const { box, m } = k;
  const width = pitch - .084;
  box(m.black, x, 2.765, 16.061, width, .107, .134);
  box(m.steel, x, .04, 16.053, width, .074, .118);
  for (const dx of [-1, 0, 1]) {
    box(m.black, x + dx * (width / 2 - .034), 1.394, 16.048, .069, 2.636, .108);
  }
  if (paired) {
    box(m.black, x, 2.837, 16.113, width + .16, .047, .251);
    box(m.steel, x, 1.39, 16.108, .021, 2.621, .02);
  } else {
    // Tall pull on the right leaf under the large canopy.
    const u = x + .133;
    box(m.black, u, 1.367, 16.139, .035, 2.069, .039);
    for (const y of [.495, 2.24]) box(m.black, u, y, 16.062, .029, .032, .137);
  }
}

function shade(k: IC, x: number, low: number) {
  const { box, m } = k;
  // The cassette clips behind the existing header. Leave the lower glass
  // transparent towards the lounge and its globe lights.
  box(m.black, x, 3.45, 15.901, pitch - .12, .089, .155);
  box(m.ash, x, (3.41 + low) / 2, 15.872, pitch - .166, 3.41 - low, .014);
  box(m.steel, x, low, 15.872, pitch - .153, .024, .031);
}

export const westShoreIntercity: ShanghaiSite = {
  key: 'westBundIntercityCafeFront', ways: [], requires: [way],
  build(lots, material, font) {
    const k = intercity(lots, material, font, 'Cafe frontage');
    const { box, m } = k;
    // Flat, unlit vinyl on the exterior of each half pane, readable from
    // both sides. Keep a break between repeats at the centre stile.
    const vinyl = (name: string, color: number) => {
      const face = material(color, .02, .52);
      face.name = 'IntercityHotel cafe ' + name;
      face.side = DoubleSide;
      return new Members(k.g, face);
    };
    const white = vinyl('ivory vinyl', 0xf0eee9), red = vinyl('red vinyl', 0xc6293c);
    const stripe = (b: Members, a: number, c: number, y: number, h: number) => {
      // Keep the film close to the glass, just clear of the exported pane.
      const z = 16.0015;
      b.quad([a,y,z], [c,y,z], [c,y+h,z], [a,y+h,z]);
    };
    for (let i = 0; i < 9; i++) {
      const x = -5.79 - (i + .5) * pitch;
      if (i === 0 || i === 2) doorTrim(k, x, i === 2);
      else box(m.black, x, .065, 16.029, pitch - .085, .124, .072);
      if (i >= 2) shade(k, x, i === 2 ? 3.048 : 2.965);
      for (const s of [-1, 1]) {
        const u = x + s * pitch / 4;
        stripe(white, u - .408, u + .408, 1.078, .009);
        stripe(white, u - .383, u + .235, 1.104, .013);
        stripe(red, u + .264, u + .378, 1.104, .016);
      }
    }
    white.flush();
    red.flush();
    return k.end();
  },
};
