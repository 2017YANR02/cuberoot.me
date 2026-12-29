/**
 * Generate the Square-1 viewer's cap templates without shipping Three.js to the worker.
 * From core/: node --import tsx packages/client/scripts/video-recon-data/sq1-geometry-caps.mts [--check]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { isCornerPiece, pieceFaces, placementForSlot, SQ1_COLORS } from '@cuberoot/puzzle-render-core/engine/sq1/sq1Geometry';
import { SOLVED_PIECES } from '@cuberoot/puzzle-render-core/engine/sq1/sq1State';
import { compile } from './motion.mts';
import { cap, required, simplify, vector } from './poly-cap.mts';

const model = compile('sq1', 1, '/');
const stickers = model.parts.filter(p => p.sticker).map(p => cap(model, p));
const faces = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
const palette = faces.map(face => SQ1_COLORS[face].toString(16).padStart(6, '0'));
const occupied: [number, number][] = [];

function add(index: number, name: keyof typeof SQ1_COLORS) {
  const color = palette.indexOf(stickers[occupied.length].color);
  required(color >= 0 && name === faces[color], 'Unexpected Square-1 sticker order');
  occupied.push([index, color]);
}

// Each angular position has separate locations for the two edge or three corner stickers.
for (let piece = 0; piece < 16; piece++) {
  const start = SOLVED_PIECES.indexOf(piece);
  const index = 5 * start + (isCornerPiece(piece) ? 2 : 0);
  const { top, sideA, sideB } = pieceFaces(piece);
  add(index, top);
  add(index + 1, sideA);
  if (sideB) add(index + 2, sideB);
}
// A y2 maps the large slab to the small one and swaps its front and back positions.
add(120, 'R'); add(121, 'F'); add(122, 'B');
add(126, 'L'); add(128, 'F'); add(127, 'B');
required(occupied.length === stickers.length, 'Incomplete Square-1 geometry');

const up = new Vector3(0, 1, 0);
function template(index: number) {
  const { center, normal, points } = stickers[occupied.findIndex(([slot]) => slot === index)];
  const angle = index < 120
    ? placementForSlot(0, index % 5 >= 2).angleRad - placementForSlot(Math.floor(index / 5), index % 5 >= 2).angleRad
    : 0;
  const local = (point: Vector3) => vector(point.clone().applyAxisAngle(up, angle));
  return { center: local(center), normal: local(normal), vertices: simplify(points).map(local) };
}

const data = {
  axis: model.initial[0].spins[0].axis, palette, occupied,
  layer: [10, 11, 2, 3, 4].map(template), middle: [120, 121, 122].map(template),
};
const text = '{\n' + Object.entries(data).map(([key, value]) =>
  '  "' + key + '": ' + JSON.stringify(value)).join(',\n') + '\n}\n';
const file = new URL('../../lib/video-recon/multi/sq1-geometry-caps.generated.json', import.meta.url);
if (process.argv.includes('--check')) {
  required(text === readFileSync(file, 'utf8'), 'Regenerate Square-1 geometry after simulator changes');
} else {
  writeFileSync(file, text);
}
