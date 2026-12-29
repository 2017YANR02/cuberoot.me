import { fromChichu, type BlddbPiece } from './blddb';
import type { BldConfig, LetterCell } from './types';

const pairs = (text: string) => text.match(/[A-Z]{1,2}/g) ?? [];

export function memoPairs(cells: LetterCell[], kind: BlddbPiece, scheme: BldConfig['scheme']) {
  const letters = cells.map(cell => cell.letter).join('').toUpperCase();
  return pairs(fromChichu(letters, kind, scheme));
}

export function recallPairs(input: string, expected: string[][]): string[][] {
  const lines = input.toUpperCase().split('\n').map(line => line.replace(/[^A-Z]/g, ''));
  if (expected.length > 1 && lines.length >= expected.length) {
    return expected.map((_, i) => pairs(i === expected.length - 1 ? lines.slice(i).join('') : lines[i]));
  }
  // For a single line, split by letter counts first. Otherwise an odd corner
  // target and the first edge target would be merged into one pair.
  const letters = lines.join('');
  let offset = 0;
  return expected.map((group, i) => {
    const start = offset;
    offset += group.join('').length;
    return pairs(letters.slice(start, i === expected.length - 1 ? undefined : offset));
  });
}
