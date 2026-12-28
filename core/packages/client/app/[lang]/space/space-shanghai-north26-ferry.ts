import { block, type Face } from './space-shanghai-block';
import { box, deck } from './space-shanghai-bund-marina-kit';
import { bearing, pair, pontoon, street } from './space-shanghai-bund-qin-ferry-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Qinhuangdao Road Ferry (其秦线), west of the separate cruise pier.
// The aerial confirms the three parallel covered ramps and cross pontoon.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439108
// Profiles follow bund-qin-ferry-landing. Hidden sections and fixings
// are estimated within the gaps measured on the original baked frame.
type Metal = Record<'zinc'|'frame'|'paint', Members>;
const apron = 15.364, length = 39.642 - apron;

function kneePlate(m: Metal, station: Face, r: number, edge: number) {
  const x = edge * .745;
  // Interpolate along the actual 60–80% chord of the ten-panel arch.
  // The tapered heel follows the diagonal as it enters the shoe.
  const crown = (d: number) => {
    const t = (Math.abs(d) / r - .6) / .2;
    return 2.497 + .568 * (.64 - .28 * t) - .078;
  };
  const heel = x + Math.sign(edge) * .039;
  const rim = (z: number) => [
    station(x - .15, crown(x - .15), z), station(heel - .08, 2.582, z),
    station(heel + .08, 2.582, z), station(x + .15, crown(x + .15), z),
  ] as const;
  const a = rim(-.055), b = rim(.055);
  m.zinc.quad(a[3], a[2], a[1], a[0]);
  m.zinc.quad(...b);
  for (let i = 0; i < 4; ++i) {
    const j = (i + 1) % 4;
    m.zinc.quad(b[i], a[i], a[j], b[j]);
  }
  // Capped hexagonal through-pin at the original knee tip.
  const pin = (z: number) => Array.from({length: 6}, (_, i) => {
    const t = Math.PI * i / 3;
    return station(x + .019 * Math.cos(t), 2.63 + .019 * Math.sin(t), z);
  });
  const l = pin(-.069), h = pin(.069);
  for (let i = 0; i < 6; ++i) {
    const j = (i + 1) % 6;
    m.frame.quad(h[i], l[i], l[j], h[j]);
    if (i > 0 && i < 5) {
      m.frame.triangle(h[0], h[i], h[j]);
      m.frame.triangle(l[0], l[j], l[i]);
    }
  }
}

function ramp(m: Metal, x: number, r: number) {
  const height = (p: number) => 2.497 + .568 * (1 - p * p);
  for (let i = 0; i <= 8; ++i) {
    const y = street + (pontoon - street) * i / 8;
    const z = apron + length * i / 8;
    const station: Face = (d, h, v = 0) =>
      [x + d, y + h + (pontoon - street) * v / length, z + v];
    const strip = (v: number, h: number) => Array.from({length: 11}, (_, j) => {
      const p = (j - 5) / 5;
      return station(p * r, height(p) + h, v);
    });
    if (i === 0 || i === 8) {
      // Return the folded edge around the last hoop. Keep the outboard
      // light strips on bankN07 clear of both end flashings.
      deck(m.paint, strip(-.042, .014), strip(.042, .014), .135);
    } else {
      // The skin stops 46 mm below its crown, the arch starts at 53 mm.
      // Both lips terminate inside the old steel. Only the webs show.
      for (const side of pair) {
        const top = strip(side * .018, -.035), base = strip(side * .018, -.068);
        for (let j = 0; j < 10; ++j) {
          const a = side > 0 ? j : j + 1, b = side > 0 ? j + 1 : j;
          m.zinc.quad(base[a], base[b], top[b], top[a]);
        }
      }
    }
    for (const side of pair) {
      const edge = side * (r - .104);
      kneePlate(m, station, r, edge);
      if (i % 2 === 0) continue;
      // The old open-ended tubes sit 31 mm below the hoop. Leave the
      // underside exposed and close the ends with opaque ferrules.
      const lamp = edge * .628, half = length * .034;
      box(m.frame, [.118, .051, 2 * half], [lamp, 2.742, 0], station);
      for (const end of pair)
        box(m.zinc, [.124, .101, .032], [lamp, 2.721, end * (half + .012)], station);
    }
  }
}

function pontoonRoof(m: Metal) {
  // The four longitudinal ties are flat. The inside of the pitched
  // sheet rises 344 mm above them at the ridge.
  const ridge = 44.137, top = pontoon + 3.217 + .438 - .132, tie = 4.193;
  const posts = [-9.946, -4.019, 4.019, 9.946];
  for (const d of [-1.918, 0, 1.918]) {
    const z = ridge + d, y = top - Math.abs(d) * .438 / 4.398 + .012;
    const h = d === 0 ? .166 : .096, width = d === 0 ? .194 : .136;
    box(m.frame, [20.712, h, width], [0, y - h / 2, z]);
    for (const u of posts) {
      const base = tie - .012, end = y - h + .012;
      box(m.zinc, [.144, end - base, .124], [u, (base + end) / 2, z]);
      box(m.zinc, [.246, .043, width + .046], [u, y - h, z]);
    }
  }
  for (const u of posts) {
    for (const side of pair) {
      const v = side > 0 ? 48.102 : 40.01, eave = ridge + side * 4.32;
      // Both inner knees point towards the middle bay. This clears the
      // old destination boards, the eave lights and the boarding lanes.
      const end = u - Math.sign(u) * .766;
      m.frame.strut([u, 3.527, v], [end, 4.057, eave], .082);
      box(m.zinc, [.213, .104, .15], [end, 4.023, eave]);
      box(m.zinc, [.225, .109, .24], [u, 3.526, v]);
      box(m.frame, [.254, .074, .268], [u, pontoon + .635, v]);
    }
  }
}

function pileGuides(m: Metal) {
  // Cheek plates between the two existing guide pads. Stay below the
  // yellow edge lights and outside the sliding piles and deck rail.
  // https://sygc.com.cn/sygcen/article/pdf/20140715#page=3
  for (const side of pair) {
    for (const v of [40.345, 47.966]) {
      for (const end of pair) {
        const z = v + end * .377;
        box(m.frame, [.854, .233, .082], [side * 10.8, .66, z]);
        box(m.zinc, [.528, .171, .044], [side * 10.863, .66, z + end * .054]);
      }
      box(m.frame, [.082, .222, .719], [side * 11.221, .66, v]);
      box(m.zinc, [.072, .119, .531], [side * 11.282, .66, v]);
    }
  }
}

export const ferry26: ShanghaiSite = {
  key: 'qinFerryFrames26',
  ways: [],
  requires: [1370139917, 1370140184],
  build(lots, material) {
    const {g, finish, group} = block('Qinhuangdao ferry roof fittings', [1227.6, 198.66], lots, material);
    const m: Metal = {
      zinc: new Members(g, finish('Zinc shoes', 0x9ca9ac, .39, .415, .125)),
      frame: new Members(g, finish('Steel ties', 0x52606a, .41, .421, .092)),
      paint: new Members(g, finish('Folded fascia', 0x6f96a9, .25, .475, .149)),
    };
    for (const x of [-5.45, 0, 5.45]) ramp(m, x, x === 0 ? 2.647 : 2.522);
    pontoonRoof(m);
    pileGuides(m);
    for (const batch of Object.values(m)) batch.flush(geometry => geometry.rotateY(-bearing));
    return group();
  },
};
