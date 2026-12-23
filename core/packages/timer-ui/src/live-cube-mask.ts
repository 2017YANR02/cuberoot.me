import { CORNER_FACELET, EDGE_FACELET } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { orientCubeFacelets, orientedFaceColors } from '@cuberoot/shared/timer/cube-orientation';
import { makeMasking, Masking } from '@cuberoot/visualcube';

const faces = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
const pieces = [...CORNER_FACELET, ...EDGE_FACELET, ...faces.map((_, i) => [i * 9 + 4])];
const pieceKey = (colors: string) => colors.split('').sort().join('');

/** Index by the piece's physical colors, then by sticker. A flipped edge
 * still shows its U sticker for OLL, but not its other sticker. */
function visibleStickers(mask: Masking, grip: string) {
  const visible = makeMasking(mask, 3);
  const colors = orientedFaceColors(grip);
  const byPiece = new Map<string, string>();
  for (const piece of pieces) {
    const labels = piece.map(i => colors[faces[Math.floor(i / 9)]]);
    const keep = labels.filter((_, j) => visible[Math.floor(piece[j] / 9)][piece[j] % 9]);
    byPiece.set(pieceKey(labels.join('')), keep.join(''));
  }
  return (labels: string) => byPiece.get(pieceKey(labels)) ?? labels;
}

/** Work only on a display copy. Never feed grey stickers to the BLE tracker. */
export function liveCubeFacelets(facelets: string, orientation: string, mask?: Masking): string {
  const oriented = orientCubeFacelets(facelets, orientation);
  if (!mask || oriented.length !== 54) return oriented;
  const visible = visibleStickers(mask, orientation);
  const display = oriented.split('');
  for (const piece of pieces) {
    const keep = visible(piece.map(index => oriented[index]).join(''));
    for (const index of piece) if (!keep.includes(oriented[index])) display[index] = 'o';
  }
  return display.join('');
}

// cubing.js Cube3D indexes pieces and stickers in Reid order, not URFDLB order.
export function twizzleTrainingMask(name: string | undefined, grip: string) {
  const mask = Object.values(Masking).find(value => value === name);
  if (!mask) return undefined;
  const visible = visibleStickers(mask, grip);
  const orbit = (names: string) => ({
    pieces: names.split(' ').map(labels => {
      const keep = visible(labels);
      return { facelets: [...labels].map(color => keep.includes(color) ? 'regular' as const : 'ignored' as const) };
    }),
  });
  return { orbits: {
    EDGES: orbit('UF UR UB UL DF DR DB DL FR FL BR BL'),
    CORNERS: orbit('UFR URB UBL ULF DRF DFL DLB DBR'),
    CENTERS: orbit('U L F R B D'),
  } };
}
