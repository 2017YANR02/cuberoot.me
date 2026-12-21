import { randomElement as pick, shuffle } from '@/lib/pll-helpers';
import { frontRightSlots, names, positions, repeatedCorner, slots, type Pll, type Position, type Side } from './positions';

export type Pair = [Pll, Pll];
export type Verdict = Pll | 'both';
export type Question = {
  pair: Pair; shown: number[]; answer: Verdict; prompt: Position;
  // An actual position for each option, plus all possible colors at the
  // deciding sticker while preserving the other clues.
  examples: [Position, Position]; at: number; colors: [Side[], Side[]];
};

// Do not count both sides of a single already oriented corner as two clues.
function layouts(available: number[]) {
  const result: number[][] = [];
  function add(shown: number[], from: number) {
    if (repeatedCorner(shown)) return;
    if (shown.length >= 2) result.push(shown);
    if (shown.length === 4) return;
    for (let i = from; i < available.length; i++) add([...shown, available[i]], i + 1);
  }
  add([], 0);
  return result;
}

const views = { front: layouts(frontRightSlots), all: layouts(slots) };
const colors = (rows: Position[], at: number) => [...new Set(rows.map(p => p.stickers[at]))];
const same = (a: Position, b: Position, shown: number[]) => shown.every(i => a.stickers[i] === b.stickers[i]);

// An ambiguous question needs a single fresh sticker whose possible colors
// are disjoint across *every* angle compatible with the clues.
function discriminator(a: Position[], b: Position[], available: number[]) {
  return available.filter(i => {
    const left = colors(a, i);
    return b.every(p => !left.includes(p.stickers[i]));
  }).sort((i, j) => colors(a, i).length + colors(b, i).length - colors(a, j).length - colors(b, j).length)[0];
}

export function question(first: Pll, second: Pll, frontRight: boolean,
  answer: Verdict = pick([first, second, 'both'] as Verdict[]), previous?: Question): Question {
  const pair = names.filter(name => name === first || name === second) as Pair;
  const source = positions.filter(p => pair.includes(p.name));
  const available = frontRight ? frontRightSlots : slots;
  const masks = frontRight ? views.front : views.all;
  let fallback: Question | undefined;
  for (const shown of shuffle([...masks])) {
    const buckets = new Map<string, Position[]>();
    for (const p of source) {
      const key = shown.map(i => p.stickers[i]).join('');
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(p);
    }
    const classify = (group: Position[]) => group.some(p => p.name !== group[0].name) ? 'both' : group[0].name;
    const groups = [...buckets.values()];
    // Prefer layouts that permit different answers depending on the colors.
    const variety = new Set(groups.map(classify)).size;
    if (fallback && variety === 1) continue;
    for (const group of shuffle(groups.filter(g => classify(g) === answer))) {
      const prompt = pick(group);
      if (previous && previous.shown.join() === shown.join() && same(previous.prompt, prompt, shown)) continue;
      let rows = group;
      let at: number;
      if (answer === 'both') {
        at = discriminator(group.filter(p => p.name === pair[0]), group.filter(p => p.name === pair[1]), available);
        if (at === undefined) continue;
      } else {
        // Every shown sticker must matter. Hide one and the other case
        // must have a genuine witness matching all remaining stickers.
        const rivals = source.filter(p => p.name !== answer);
        if (!shown.every(hidden => rivals.some(p => shown.every(i => i === hidden || p.stickers[i] === prompt.stickers[i])))) continue;
        at = pick(shown);
        rows = source.filter(p => shown.every(i => i === at || p.stickers[i] === prompt.stickers[i]));
      }
      const left = rows.filter(p => p.name === pair[0]);
      const right = rows.filter(p => p.name === pair[1]);
      const result: Question = {
        pair, shown, answer, prompt, at,
        examples: [prompt.name === pair[0] ? prompt : pick(left), prompt.name === pair[1] ? prompt : pick(right)],
        colors: [colors(left, at), colors(right, at)],
      };
      if (variety > 1) return result;
      fallback = result;
      break;
    }
  }
  // All three outcomes exist for every distinct pair in both views.
  if (!fallback) throw Error('No matching PLL question');
  return fallback;
}
