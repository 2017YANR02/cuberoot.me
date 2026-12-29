import { front, length, type Face } from './space-shanghai-block';
import { hands, lobby, oceanStudio, transfer, yPlan, type Hotel, type Mat } from './space-shanghai-bund-ocean-hotel-kit';
import { servicePlan } from './space-shanghai-bund-ocean-hotel-tower';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Ocean Hotel, 1171 East Daming Road. The two service wings on the
// ground plan in Time + Architecture 2025/4, fig. 7, extend behind the Y.
// https://www.sohu.com/a/962646810_121124716
// https://ak-d.tripcdn.com/images/0200x12000837suqg40D7.jpg
// Use the original annex's paired panes, spandrels and intake positions.
// Frame sections and sill projections are estimates relative to the
// 349 mm piers. Leave the existing glass visible through each opening.
function windowFrame(k: Hotel, f: Face, x: number, width: number, lo: number, hi: number,
  glass: number, air: boolean) {
  const { m, solid } = k;
  const h = hi - lo, y = (lo + hi) / 2;
  const z = glass + .061;
  for (const side of hands) {
    solid(f, m.dark, x + side * (width / 2 - .031), y, z, .085, h + .018, .148);
    solid(f, m.dark, x, y + side * (h / 2 - .028), z + .005, width - .129, .076, .153);
  }
  if (air) {
    for (let i = 1; i < 10; i++)
      solid(f, m.steel, x, lo + h * i / 10, z, width - .134, .048, .106);
  } else {
    solid(f, m.dark, x, y, z + .011, .091, h - .084, .151);
    solid(f, m.steel, x, hi - .447, z - .009, width - .132, .056, .133);
  }
}

function serviceWing(k: Hotel, side: number) {
  const { m, solid } = k;
  const [corner, end, back] = servicePlan(side);
  const top = transfer - 4.5;
  // Follow the host winding on the outside wall and its rear return.
  for (const [a, b] of [[corner, end], [end, back]]) {
    const f = side === 1 ? front(b, a) : front(a, b);
    const width = length(a, b), n = Math.round(width / 3.9);
    const bay = (width - .324) / n;
    const bands = [3.21, 7.173, 11.61, top - 1.03];
    for (let j = 0; j < n; j++) {
      const x = (j + .5 - n / 2) * bay;
      // The lower band is a single face in the original shell.
      // Return the plinth into both piers and the recessed glazing.
      solid(f, m.ivory, x, .648, -.003, bay - .325, .977, .322);
      solid(f, m.dark, x, .155, .039, bay - .331, .292, .197);
      for (let row = 0; row < bands.length; row++) {
        const lo = row ? bands[row - 1] + .8885 : 1.141;
        const hi = bands[row] - .0285;
        windowFrame(k, f, x, bay - .349, lo, hi, -.116, false);
        solid(f, m.trim, x, lo - .024, .065, bay - .313, .111, .376);
      }
    }
    // Short aluminium blades sit inside the four existing grilles.
    if (width > 25) for (let i = 0; i < 4; i++) {
      const x = (-.34 + i * .211) * width;
      for (const s of hands)
        solid(f, m.dark, x + s * 1.14, 9.42, .118, .069, 1.292, .134);
      for (let j = -4; j <= 4; j++)
        solid(f, m.steel, x, 9.42 + j * .137, .114, 2.244, .037, .081);
    }
    // Miter both layers at the outside corner. Each leg owns half of
    // the corner, with a common diagonal and no overlapping top faces.
    const joint = a === corner ? side : -side;
    function coping(mat: Mat, y: number, h: number, inner: number, outer: number) {
      const bin = k.parts(mat);
      const section = (end: number) => {
        const x = (z: number) => end * (width / 2 + (joint === end ? z : 0));
        return [f(x(outer), y, outer), f(x(outer), y + h, outer),
          f(x(inner), y + h, inner), f(x(inner), y, inner)];
      };
      const l = section(-1), r = section(1);
      for (let j = 0; j < 4; j++) {
        const next = (j + 1) % 4;
        bin.quad(l[j], r[j], r[next], l[next]);
      }
      if (joint === 1) bin.quad(l[0], l[1], l[2], l[3]);
      else bin.quad(r[3], r[2], r[1], r[0]);
    }
    coping(m.trim, top + .3745, .117, -.238, .26);
    coping(m.steel, top + .4815, .029, -.2535, .2715);
  }
}

export const oceanQuay: ShanghaiSite = {
  key: 'oceanHotelWingFrames',
  ways: [],
  requires: [310766269],
  build(lots, material, font) {
    const hotel = oceanStudio(lots, material, font);
    const { m, solid } = hotel;
    m.trim.name = 'Ocean Hotel wing projecting sills';
    m.ivory.name = 'Ocean Hotel wing stone plinth';
    m.steel.name = 'Ocean Hotel wing aluminium';
    m.dark.name = 'Ocean Hotel wing bronze frames';
    for (const side of hands) {
      // The three-storey gable steps down from the four-storey annex.
      const i = side === 1 ? 3 : 7;
      const a = yPlan[i], b = yPlan[i + 1], f = front(a, b);
      const width = length(a, b), n = Math.round(width / 3.9);
      for (let j = 0; j < n; j++) {
        const x = width * ((j + .5) / n - .5);
        for (let row = 0; row < 3; row++) {
          const lo = lobby + 1.08 + row * 3.63;
          windowFrame(hotel, f, x, 2.848, lo, lo + 2.24, .014, row === 2);
        }
      }
      solid(f, m.dark, 0, .162, .013, width - .016, .302, .124);
      serviceWing(hotel, side);
    }
    const group = hotel.complete();
    group.name = 'Ocean Hotel paired podium wings';
    return group;
  },
};
