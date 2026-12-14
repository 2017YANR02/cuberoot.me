// From packages/client: node --import tsx scripts/deskpet-rootbeast/build-model.mjs
// Bake only the solid tile colours. The shell, face and tail remain separate meshes.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { surface, halfChart } from '../../lib/rootbeast3d/b2.ts';

const source = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const output = name => fileURLToPath(new URL('../../lib/rootbeast3d/' + name, import.meta.url));
const blue = [0,133,253], red = [252,27,37];

// The actual gaps and roundovers are modelled in tiles.ts. Extend
// colours underneath the edges for mipmapping and grazing angles.
function finish({ x, y, z }) {
  if ((y > .547 && x < .846 + .064 * z) || (z > .344 + .101 * y && x < .32)) return red;
  return blue;
}

const size = 1024, width = 3 * size, height = 2 * size;
const data = Buffer.alloc(width * height * 3);
const coord = i => Math.max(-1, Math.min(1, (i + .5 - 512) / 504));
for (let face = 0; face < 6; face++) {
  for (let j = 0; j < size; j++) {
    let offset = 3 * ((Math.floor(face / 3) * size + j) * width + face % 3 * size);
    for (let i = 0; i < size; i++) {
      const [chart, u] = halfChart(face, coord(i));
      const point = surface(chart, u, -coord(j));
      data.set(finish(point), offset);
      offset += 3;
    }
  }
}
await sharp(data, { raw: {width, height, channels:3} }).png({ palette:true, colours:128, dither:0 }).toFile(fileURLToPath(new URL('../../public/deskpet/rootbeast/coat.png', import.meta.url)));

// Preserve the two original cubic outlines, including the superscript 3.
const tail = [...source('parts/tail.svg').matchAll(/d="M(.*?)Z .*?translate\(([^,]+),([^)]+)\)/g)].map(([, d, x, y]) => {
  const coords = d.match(/-?[\d.]+/g).map(Number);
  return coords.map((v, i) => +(i % 2 ? 292 - v - Number(y) : v + Number(x) - 106).toFixed(2));
});
if (tail.length !== 2 || tail.some(shape => shape.length % 6 !== 2)) throw Error('Check B2 tail curves');
writeFileSync(output('tail.json'), JSON.stringify(tail) + '\n');
