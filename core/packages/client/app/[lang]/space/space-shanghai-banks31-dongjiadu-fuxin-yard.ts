import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { bayRect } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { eastWay, linkWay, rowWay, westWay } from './space-shanghai-banks31-dongjiadu-fuxin-plan';
import {
  footprint, lights, parking, paths, plate, racks, shelter, trees, yardKey,
} from './space-shanghai-banks31-dongjiadu-fuxin-yard-plan';
import { outline } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import { walk } from './space-shanghai-banks31-dongjiadu-paving';
import { borders } from './space-shanghai-banks31-dongjiadu-tan-green';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';

const lotsNeeded = [westWay, eastWay, linkWay, rowWay];

function planting(k: Landscape) {
  const clear = [...lotsNeeded.map(k.plan), ...[...paths.map(outline),
    ...[plate, shelter, ...parking].map(b => bayRect(b))].map(p => p.map(k.project))];
  const beds: Plan[] = [
    [[-298.208, 3512.645], [-289.113, 3508.424], [-286.412, 3513.033], [-294.462, 3519.774]],
    [[-294.172, 3520.291], [-292.55, 3519.403], [-291.806, 3521.432], [-293.21, 3522.099]],
    [[-286.549, 3534.71], [-283.637, 3533.708], [-277.71, 3540.081], [-282.131, 3542.482]],
    [[-276.488, 3506.821], [-267.119, 3498.724], [-263.393, 3501.972], [-275.021, 3506.443]],
    [[-238.149, 3486.521], [-232.888, 3484.057], [-232.111, 3486.428], [-237.108, 3488.94]],
    [[-231.412, 3484.254], [-223.289, 3484.928], [-222.174, 3505.398], [-224.714, 3502.481],
      [-227.387, 3494.207]],
    [[-224.826, 3509.009], [-222.149, 3507.535], [-222.154, 3523.789], [-226.433, 3523.35],
      [-227.709, 3517.696], [-232.451, 3513.497]],
    [[-256.742, 3516.018], [-248.95, 3513.187], [-243.386, 3523.905], [-254.774, 3529.13],
      [-259.544, 3522.153]],
    [[-274.884, 3537.834], [-264.284, 3532.247], [-265.678, 3535.312], [-273.386, 3539.214]],
    [[-275.566, 3545.712], [-266.771, 3541.049], [-265.687, 3554.803], [-272.213, 3555.221],
      [-277.682, 3550.124]],
    [[-262.529, 3539.505], [-255.172, 3535.706], [-254.313, 3541.692], [-260.149, 3543.742],
      [-260.391, 3554.85], [-261.938, 3554.918]],
    [[-251.772, 3534.165], [-242.809, 3529.351], [-241.667, 3540.898], [-251.278, 3541.736]],
    [[-239.067, 3528.582], [-221.498, 3528.951], [-221.606, 3533.539], [-233.569, 3534.746],
      [-233.025, 3539.791], [-238.139, 3540.216]],
  ];
  borders(k, beds, clear);
  for (const [x, z, h] of trees) k.tree(k.project([x, z]), h, -.056);
  for (const p of lights) k.lamp(k.project(p), 3.74);
}

// A long turquoise shelter sits just west of the end wall.
// https://p7.itc.cn/images01/20220403/227466116b8647778107bd671a6dd8a1.jpeg
function cycles(k: Landscape) {
  const roof = k.paint('Cycle shelter', 0x467b80, .114, .488, .078);
  const f = localFace(...k.project(shelter.centre), shelter.angle);
  const r = shelter.w / 2;
  for (const x of racks) {
    box(k.steel, x, 1.09, -.777, .129, 2.691, .134, f);
    k.steel.strut(f(x, 1.674, -.777), f(x, 2.483, .647), .085);
    k.steel.strut(f(x, 2.347, -.903), f(x, 2.507, .917), .096);
  }
  const at = (x: number, j: number, dy = 0) => f(x, 2.578 + j * .021 - j * j * .008 + dy, j * .253);
  for (let j = -4; j < 4; j++) {
    roof.quad(at(-r, j + 1), at(r, j + 1), at(r, j), at(-r, j));
    roof.quad(at(-r, j, -.035), at(r, j, -.035), at(r, j + 1, -.035), at(-r, j + 1, -.035));
    for (const x of racks) k.steel.strut(at(x, j), at(x, j + 1), .058);
    for (const s of both) k.steel.strut(at(s * r, j), at(s * r, j + 1), .061);
  }
  for (const j of [-4, 0, 4]) k.steel.strut(at(-r, j), at(r, j), .068);
  // Twenty wheel positions, with access facing the paved lane.
  for (let j = 0; j < 10; j++) {
    const x = (j - 4.5) * 1.195;
    k.steel.chain([f(x, -.121, -.432), f(x, .517, -.432), f(x, .667, -.309),
      f(x, .661, .189), f(x, .536, .356), f(x, -.098, .356)], .049);
  }
}

function wayfinding(k: Landscape, paint: Members, font: Font) {
  const f = localFace(...k.project(plate.centre), plate.angle);
  const blue = k.paint('Address blue', 0x224a60, .238, .377, .093);
  const half = plate.w / 2;
  box(k.granite, 0, .632, 0, plate.w, 1.998, plate.d, f);
  box(k.paving, 0, 1.613, 0, plate.w + .109, .128, plate.d + .105, f);
  panel(blue, 0, 1.029, .249, plate.w - .234, .938, f);
  for (const x of both) {
    box(k.steel, x * (half - .126), .944, .273, .067, 1.042, .072, f);
    box(k.light, x * (half - .417), 1.561, .243, .284, .051, .051, f);
  }
  const named = Boolean(font.data.glyphs['鑫']?.o);
  if (named) printSign(k.g, f, font, '福鑫大楼', [0, 1.182, .277], 2.473, .428, paint.material);
  printSign(k.g, f, font, '白渡路258弄', [0, named ? .763 : 1.039, .281],
    named ? 1.866 : 3.027, named ? .234 : .476, paint.material);
}

function stalls(k: Landscape, white: Members) {
  for (const b of parking) {
    const f = localFace(...k.project(b.centre), b.angle), z = b.d / 2;
    for (let i = -2; i <= 2; i++) {
      const x = i * b.w / 4;
      top(white, x - .049, x + .049, -z, z, b.h, f);
      if (i === 2) continue;
      top(white, x + .049, x + b.w / 4 - .049, z - .094, z, b.h, f);
      for (const u of [.713, 1.879]) {
        top(k.steel, x + u - .234, x + u + .234, z - .675, z - .492, b.h + .009, f);
        top(white, x + u - .114, x + u + .114, z - .664, z - .514, b.h + .015, f);
      }
    }
  }
}

export const fuxinYard: ShanghaiSite = {
  key: yardKey, ways: [], requires: lotsNeeded,
  build(lots, material, font, roads) {
    const k = landscape('Fuxin yard', [-259.97, 3518.61], 0, lots, material, roads);
    const white = k.paint('White markings', 0xe4e4d6, .118, .707, .204);
    k.pad(k.granite, footprint.map(k.project), -.086);
    for (const lane of paths) walk(k, lane);
    planting(k);
    cycles(k);
    stalls(k, white);
    wayfinding(k, white, font);
    return k.build();
  },
};
