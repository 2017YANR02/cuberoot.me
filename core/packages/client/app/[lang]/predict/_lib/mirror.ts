// Home indices = x + 3y + 9z. U is the thinnest layer (0.55 units).
export const MIRROR_TARGETS = {
  cross: [7, 15, 16, 17, 25],
  corners: [6, 8, 24, 26],
  middle: [3, 5, 21, 23],
};
export type MirrorMode = keyof typeof MIRROR_TARGETS;

// Eject each slot once, using D as the working face. A corner trigger
// preserves the U cross. A middle insertion preserves the entire U layer.
export function layerPracticeMoves(mode: 'corners' | 'middle', random = Math.random): string[] {
  const sides = ['R', 'B', 'L', 'F'];
  const slots = [0, 1, 2, 3];
  const moves: string[] = [];
  while (slots.length) {
    const [i] = slots.splice(Math.floor(random() * slots.length), 1);
    const a = sides[i], b = sides[(i + 1) % 4];
    const align = ['', 'D', 'D2', "D'"][Math.floor(random() * 4)];
    if (align) moves.push(align);
    if (mode === 'corners') moves.push(a, random() < 0.5 ? 'D' : "D'", a + "'");
    else moves.push('D', a, "D'", a + "'", "D'", b + "'", 'D', b);
  }
  return moves;
}
