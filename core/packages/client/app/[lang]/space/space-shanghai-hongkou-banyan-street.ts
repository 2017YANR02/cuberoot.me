import { CylinderGeometry, ExtrudeGeometry, Path, Shape, Vector2 } from 'three';
import { onFace, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import { banyanSite, frame, ground, signs, type Hotel } from './space-shanghai-bund-banyan-kit';
import { bamboo } from './space-shanghai-bund-banyan-furnishings';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Haiping Road arrival sign, warm metal face and bamboo backdrop.
// https://triple.guide/attractions/97a783ae-61cd-4dcc-bc56-b66e0fb82a3c
// https://media-cdn.tripadvisor.com/media/photo-s/0f/e3/d5/d2/street--v16705194.jpg
// The shared font omits 榕 and 庄. Cast their radicals on a 20-unit square,
// leaving the counter of 口 open, and keep the other five original glyphs.
const cast: Record<string, Plan[]> = {
  榕: [
    [[3, 20], [4.5, 20], [4.5, 15], [7, 15], [7, 13.6], [4.5, 13.6],
      [4.5, 12], [7.2, 8.8], [6.2, 7.6], [4.5, 10], [4.5, 0], [3, 0], [3, 9],
      [.9, 5.4], [0, 6.9], [1.8, 10.4], [2.8, 13.6], [.3, 13.6], [.3, 15], [3, 15]],
    [[12, 19.6], [13.6, 20], [14.6, 17.9], [19.6, 17.9], [19.6, 14.2],
      [18.2, 14.2], [18.2, 16.5], [8.8, 16.5], [8.8, 14.2], [7.4, 14.2], [7.4, 17.9], [13, 17.9]],
    [[11.1, 15.7], [12.3, 14.9], [8.4, 11.3], [7.5, 12.5]],
    [[14.6, 14.9], [15.6, 15.9], [19.5, 12.6], [18.5, 11.5]],
    [[12.7, 13], [14, 13], [16.3, 10.4], [20, 8.4], [19.3, 7],
      [15.6, 9.2], [13.4, 11.4], [11.1, 9], [7.2, 6.7], [6.6, 8.1], [10.1, 10.1]],
    [[8.8, 7.1], [18, 7.1], [18, .1], [16.5, .1], [16.5, .8], [10.3, .8], [10.3, .1], [8.8, .1]],
  ],
  庄: [
    [[9.4, 19.4], [11.1, 20], [12.6, 17.1], [19.6, 17.1], [19.6, 15.5],
      [4.4, 15.5], [4.4, 10.8], [3.9, 5.4], [1.6, .1], [.2, 1.3], [2.3, 6], [2.7, 11],
      [2.7, 17.1], [10.7, 17.1]],
    [[11, 14.1], [12.8, 14.1], [12.8, 10.3], [18.7, 10.3], [18.7, 8.7],
      [12.8, 8.7], [12.8, 2.4], [19.9, 2.4], [19.9, .8], [4.5, .8],
      [4.5, 2.4], [11, 2.4], [11, 8.7], [5.6, 8.7], [5.6, 10.3], [11, 10.3]],
  ],
};

function inscription(k: Hotel, face: Face) {
  const { g, m, box, logo } = k;
  // The host letters start 8 mm above the basalt. Slip the metal skin
  // under them, above the existing row of recessed lamps.
  box(face, 0, .477, .277, 4.642, .747, .009, m.bronze);
  for (const s of signs) box(face, s * 2.327, .478, 0, .012, .749, .55, m.bronze);
  for (const [i, letter] of [...'上海外滩悦榕庄'].entries()) {
    const x = (i - 3) * .277, y = .265, h = .141;
    if (!cast[letter]) {
      logo(face, letter, x, y, .279, .155, h, m.lamp, .015);
      continue;
    }
    const points = (path: Plan) => path.map(([u, v]) => new Vector2(x + (u - 10) * h / 20, y + (v - 10) * h / 20));
    const shapes = cast[letter].map(path => new Shape(points(path)));
    if (letter === '榕') shapes.at(-1)!.holes.push(new Path(points([[10.3, 2.2], [16.5, 2.2], [16.5, 5.7], [10.3, 5.7]])));
    const relief = new ExtrudeGeometry(shapes, { depth: .015, bevelEnabled: false });
    onFace(g, face, relief.translate(0, 0, .279), m.lamp);
  }
}

// The two rows of glass fixings follow the host's five existing stays.
// Plate, pin and sleeve dimensions are estimated from the 123 mm beams.
function canopy(k: Hotel) {
  const { hall, g, box, detail, m } = k;
  const f = frame(hall, 0, -.43 - .212, Math.PI, ground + 3.771);
  for (let i = -5; i <= 5; i++) {
    const x = i * 1.396;
    if (i % 2) {
      // Keep the existing linear diffuser exposed between its two rails.
      for (const s of signs) box(f, x + s * .031, -.111, 4.101, .014, .033, 7.983, m.nickel);
      continue;
    }
    const stay = (t: number) => f(x, 3.612 - 3.497 * t, -.285 + 6.997 * t);
    box(f, x, 3.545, -.189, .291, .396, .089, m.nickel);
    g.beam(stay(.018), stay(.077), .103, m.nickel, .103, true);
    g.beam(stay(.925), stay(.983), .103, m.nickel, .103, true);
    for (const s of signs) {
      box(f, x + s * .098, .132, 6.716, .03, .249, .182, m.nickel);
      box(f, x + s * .079, -.045, 6.716, .029, .176, .262, m.nickel);
    }
    box(f, x, -.124, 6.716, .199, .052, .275, m.nickel);
    detail(f, x, .147, 6.691, new CylinderGeometry(.041, .041, .268, 8).rotateZ(Math.PI / 2), m.bronze);
  }
}

export const banyanStreet: ShanghaiSite = {
  key: 'banyanHaipingEntrance',
  ways: [],
  requires: [534041279],
  build(lots, material, font) {
    const k = banyanSite(lots, material, font);
    const { g, m, hall, plate } = k;
    const name = 'Banyan Tree Haiping Road entrance';
    for (const mat of [m.bronze, m.lamp, m.dark, m.leaf, m.sage, m.nickel])
      mat.name = mat.name.replace(g.group.name, name);
    g.group.name = name;
    const sign = frame(hall, 0, -23.46, Math.PI, .207);
    inscription(k, sign);
    // Fit the two groves behind the 4.655 m monument, well short of
    // the water garden and the west walk. Leave the lobby sightline open.
    const bed = roundedPlan(frame(sign, 0, -.742), 2.614, .491, 4, 32);
    plate(bed, .201, .174, m.dark);
    for (const s of signs) {
      const grove = frame(sign, s * 1.87, -.755, s * .087, .163);
      bamboo(k, grove, 1.112, s < 0 ? 3.17 : 2.86, s < 0 ? 6 : 5);
    }
    canopy(k);
    return k.finishHotel();
  },
};
