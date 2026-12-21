import { scrambleLines } from '@/lib/scramble-lines';
import { parseTurns } from './repair-engine';

export type LineChoice = number | 'join' | '';
// The scramble generator exports batches of up to 1,000 lines. Bound the
// amount of form data before splitting. Only one sequence is ever analysed.
export const LINE_LIMIT = 1000;

export function inputTurns(text: string, choice: LineChoice = '') {
  const lines = text.length <= 1024 * LINE_LIMIT ? scrambleLines(text) : null;
  if (!lines || lines.length > LINE_LIMIT) {
    return { lines: [], joinable: false, parsed: 'batch' as const };
  }
  const joinable = lines.length > 1 && lines.every(line => !line.numbered);
  const row = lines.length <= 1 ? lines[0] : typeof choice === 'number' ? lines[choice] : null;
  const selected = row?.moves ?? (choice === 'join' && joinable ? lines.map(line => line.moves).join(' ') : null);
  // Never turn a copied list of scrambles into a single, unrelated target.
  const parsed = row && !row.moves ? 'invalid' : selected === null ? null : parseTurns(selected);
  return { lines, joinable, parsed };
}
