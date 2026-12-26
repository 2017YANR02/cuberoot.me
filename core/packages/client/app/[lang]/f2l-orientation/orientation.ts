export const modes = ['f2l', 'yellow', 'rotation'] as const;
export type Mode = typeof modes[number];

// With yellow on top, each side centre is followed by the centre on its right.
const sides = ['r', 'g', 'o', 'b'] as const;
type Side = typeof sides[number];
type Color = Side | 'y';
export const rightOf = (front: Side, steps = 1) => sides[(sides.indexOf(front) + steps) % 4];

// URFDLB facelet order. The first index is the sticker used for the EO test.
export const stickers = {
  UF: [7, 19], UR: [5, 10], UB: [1, 46], UL: [3, 37],
  FR: [23, 12], BR: [48, 14], BL: [50, 39], FL: [21, 41],
} as const;
export interface Edge {
  position: keyof typeof stickers;
  front: Side;
  first: Color;
  second: Color;
  turn?: 'y' | "y'" | 'y2';
}

export function diagram(edge: Edge) {
  const colors = Array<string>(54).fill('d');
  colors[22] = edge.front;
  colors[13] = rightOf(edge.front);
  colors[49] = rightOf(edge.front, 2);
  colors[40] = rightOf(edge.front, 3);
  const [first, second] = stickers[edge.position];
  colors[first] = edge.first;
  colors[second] = edge.second;
  return colors.join('');
}

// A y turn takes R to F. In E, the old R/L sticker becomes the new F/B sticker.
const quarterTurn = { UR: 'UF', UF: 'UL', UL: 'UB', UB: 'UR', FR: 'FL', FL: 'BL', BL: 'BR', BR: 'FR' } as const;

export function rotated(edge: Edge): Edge {
  let { position, front, first, second } = edge;
  const turns = edge.turn === "y'" ? 3 : edge.turn === 'y2' ? 2 : edge.turn === 'y' ? 1 : 0;
  for (let i = 0; i < turns; i++) {
    if (!position.startsWith('U')) [first, second] = [second, first];
    position = quarterTurn[position];
    front = rightOf(front);
  }
  return { position, front, first, second };
}

// In a back slot the visible side sticker and its own centre give the same
// test as comparing the hidden B sticker with the F centre (F2L edges only).
export function reference(edge: Edge) {
  const { position, first, second, front } = edge;
  const [a, b] = stickers[position];
  if (position.startsWith('B') && first !== 'y' && second !== 'y') {
    const left = position === 'BL';
    return { tile: b, centre: left ? 40 : 13, color: second, target: rightOf(front, left ? 3 : 1),
      side: position[1], angle: left ? -53 : 53 };
  }
  return { tile: a, centre: 22, color: first, target: front, side: 'F' };
}

export function orientation({ position, front, first, second }: Edge) {
  const top = position.startsWith('U');
  const yellow = first === 'y' || second === 'y';
  const same = first === front;
  const opposite = first === rightOf(front, 2);
  return { top, yellow, same, opposite, oriented: yellow ? first === 'y' : same || opposite };
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

// Enumerate real colour pairs, sampling without replacement within each round.
const pool: Edge[] = [];
for (const position of ['UF', 'UR', 'FR'] as const) {
  for (const front of sides) {
    for (const first of sides) {
      for (const second of [rightOf(first), 'y'] as const) {
        pool.push({ position, front, first, second }, { position, front, first: second, second: first });
      }
    }
  }
}

export function newRound(mode: Mode) {
  const questions: Edge[] = [];
  const available = [...pool];
  for (let i = 0; i < 10; i++) {
    // Each four quarter turns cover both layers and both edge types.
    const yellow = mode === 'yellow' || (mode === 'rotation' && (i === 9 || i % 4 >= 2));
    const top = i % 2 === 0;
    const candidates = available.filter(edge => {
      const state = orientation(edge);
      return state.yellow === yellow && state.top === top;
    });
    const chosen = pick(candidates);
    available.splice(available.indexOf(chosen), 1);
    const turn = mode === 'rotation' ? (i >= 8 ? 'y2' : pick(['y', "y'"] as const)) : undefined;
    questions.splice(Math.floor(Math.random() * (i + 1)), 0, { ...chosen, turn });
  }
  return questions;
}
