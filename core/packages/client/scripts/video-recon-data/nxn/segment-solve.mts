import { VC_FACE_LETTER as faces } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { CUBE_COLOR_LETTER_FOR_FACE } from '@cuberoot/puzzle-render-core/support/cube-colors';
import { TIMER_COLOR_NAMES } from '@cuberoot/shared/timer/color-subsets';
import { cubeGeometry, rigidOrientations } from '../../../lib/video-recon/multi/cube-geometry.ts';
import { applyTurn, playTurns } from '../../../lib/video-recon/multi/geometry.ts';

type Formatter = () => Promise<typeof import('../../../lib/video-recon/multi/four-stages.ts')>;

const color = (index: number) => CUBE_COLOR_LETTER_FOR_FACE[faces[index]];
// Normalise only the simulator input. The author may use R3 or 2-3l'.
const geometryWord = (word: string) => word
  .replace(/([URFDLBurfdlbMESxyz]w?)3('?)$/, (_, face, prime) => face + (prime ? '' : "'"))
  .replace(/^(\d+(?:-\d+)?)([ulrdfb])(2?'?)$/, (_, width, face, amount) => width + face.toUpperCase() + 'w' + amount);
const key = (axis: number, mask: number, quarters: number) => [axis, mask, (quarters + 4) % 4].join('/');
const four = cubeGeometry(4);
const projected = new Map(four.turns.map(turn => {
  const { axis, mask, quarters } = turn.cube!;
  return [key(axis, mask, quarters), turn.token];
}));

function model(order: number) {
  const cube = order === 4 ? four : cubeGeometry(order);
  const size = order * order;
  const turns = new Map(cube.turns.map(t => [t.token, t]));
  // Sample the two outermost layers on each side. This restriction commutes
  // with every physical turn, including rotations and contiguous inner blocks.
  const projection = new Map(cube.turns.map(turn => {
    const { axis, mask, quarters } = turn.cube!;
    const subset = [0, 1, order - 2, order - 1].reduce((bits, layer, i) =>
      bits | (((mask >> layer) & 1) << i), 0);
    const token = subset ? projected.get(key(axis, subset, quarters)) : '';
    if (token === undefined) throw Error('Unknown projected turn ' + turn.token);
    return [turn.token, token];
  }));

  const centers = faces.map(() => [] as number[]);
  const groups = new Map<string, Map<number, number[]>>();
  cube.slots.forEach(({ center }, i) => {
    const face = Math.floor(i / size);
    const address = center.map(x => Math.abs(x) > 1 ? Math.sign(x) : 0);
    const borders = address.filter(Boolean).length;
    if (borders === 1) centers[face].push(i);
    if (borders !== 2) return;
    const id = address.join(',');
    if (!groups.has(id)) groups.set(id, new Map());
    const sides = groups.get(id)!;
    if (!sides.has(face)) sides.set(face, []);
    sides.get(face)!.push(i);
  });
  const edges = [...groups.values()].map(group => [...group.values()]);
  const grips = new Set(rigidOrientations(cube).map(turn => applyTurn(cube.solved, turn).join('')));
  function read(state: Uint8Array) {
    const uniform = (side: number[]) => side.every(i => state[i] === state[side[0]]) ? state[side[0]] : -1;
    const complete = centers.map(uniform);
    const pieces = new Set<string>();
    for (const sides of edges) {
      const pair = sides.map(uniform);
      if (!pair.includes(-1)) pieces.add(pair.sort((a, b) => a % 3 - b % 3).map(color).join(''));
    }
    return { complete, pieces, reduced: !complete.includes(-1) && pieces.size === 12 };
  }
  return { cube, turns, projection, read, grips };
}

const models = new Map<number, ReturnType<typeof model>>();

/** Only move boundaries are borrowed from the site formatter. The displayed
 * words, including grip changes and signed half turns, come from the input. */
export async function segment(order: number, scramble: string, moves: string[], formatter: Formatter): Promise<string> {
  if (!Number.isInteger(order) || order < 4 || order > 7) throw RangeError('Expected order 4 through 7');
  if (!moves.length) return '';
  if (!models.has(order)) models.set(order, model(order));
  const { cube, turns, projection, read, grips } = models.get(order)!;
  const setup = cube.parse(scramble.trim().split(/\s+/).map(geometryWord).join(' '));
  const tokens = moves.map(word => {
    if (!word || /\s/.test(word)) throw Error('Expected one move per entry');
    return cube.parse(geometryWord(word))[0];
  });
  let state = playTurns(cube, setup);
  const states = [read(state)];
  for (const token of tokens) {
    state = applyTurn(state, turns.get(token)!);
    states.push(read(state));
  }
  if (!grips.has(state.join(''))) throw Error('The move sequence does not solve this scramble');
  const lastTurn = tokens.findLastIndex(t => !turns.get(t)!.rotation) + 1;
  const labels = new Map<number, string[]>();
  const mark = (i: number, name: string) => {
    if (!i) return;
    const end = i === lastTurn ? moves.length : i;
    labels.set(end, [...(labels.get(end) ?? []), name]);
  };
  const first = tokens.findIndex(t => !turns.get(t)!.rotation);
  const inspection = first < 0 ? tokens.length : first;
  mark(inspection, 'inspection');
  // For higher orders, a solved subset of wings is insufficient. Inspect
  // every centre sticker and both full strips of all twelve edge groups.
  const reduction = order === 4 ? inspection : states.findIndex(s => s.reduced);
  if (order > 4) {
    const done = new Set<number>();
    for (let i = 0; i <= reduction; i++) {
      // Simultaneous pieces keep a stable label order as the camera rotates.
      let firstCenter = true;
      for (const c of states[i].complete.slice().sort((a, b) => a - b)) {
        if (c < 0 || done.has(c)) continue;
        done.add(c);
        mark(i, firstCenter ? color(c) : TIMER_COLOR_NAMES[color(c)].en);
        firstCenter = false;
      }
    }
    // A final slice can briefly split several earlier pairs. Find the
    // longest uninterrupted run of each complete pair, ignoring rotations.
    // If an incidental match ties the final one, prefer the later run.
    for (const piece of [...states[reduction].pieces].sort()) {
      let from = 0, length = 0, longest = 0, paired = reduction;
      for (let i = 0; i <= reduction; i++) {
        if (!states[i].pieces.has(piece)) {
          from = i + 1;
          length = 0;
        } else if ((!i || !turns.get(tokens[i - 1])!.rotation) && ++length >= longest) {
          longest = length;
          paired = from;
        }
      }
      mark(paired, piece);
    }
  }

  // Delegate 4x4 directly, and use the very same CFOP/parity detector on the
  // reduced high-order suffix. A turn on excluded inner slices has no image.
  const offset = Math.max(inspection, reduction);
  const project = (t: string) => projection.get(t)!;
  const positions: number[] = [];
  const suffix = tokens.slice(offset, lastTurn).flatMap((token, i) => {
    const mapped = project(token);
    if (!mapped) return [];
    positions.push(offset + i + 1);
    return [{ token: mapped, start: i, end: i + 1, uncertain: false }];
  });
  if (suffix.length) {
    const { fourStageText } = await formatter();
    const text = fourStageText({
      event: '444', puzzle: '444', status: 'matched', frames: 0, coverage: 0, elapsedMs: 0,
      scramble: [...setup, ...tokens.slice(0, offset)].map(project).filter(Boolean).join(' '), moves: suffix,
    });
    let count = 0;
    for (const line of text.split('\n')) {
      const [body, comment] = line.split('//');
      count += body.trim().split(/\s+/).length;
      const i = positions[count - 1];
      if (comment && (order === 4 || states[i].reduced)) mark(i, comment.trim());
    }
    if (count !== positions.length) throw Error('Unexpected number of staged turns');
  }
  if (!labels.has(moves.length)) mark(moves.length, 'solved');
  const lines: string[] = [];
  let start = 0;
  for (const end of [...labels.keys()].sort((a, b) => a - b)) {
    lines.push(moves.slice(start, end).join(' ') + ' // ' + labels.get(end)!.join('/'));
    start = end;
  }
  return lines.join('\n');
}
