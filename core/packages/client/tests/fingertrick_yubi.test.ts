import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { decodeLocks, gripFor, yubiLink, type Book } from '@/app/[lang]/sim/fingertricks/yubi';
import { readMoves } from '@/app/[lang]/sim/fingertricks/search';

it('can open the original recorded algorithms without dropping signed moves or wide turns', () => {
  const book: Book = JSON.parse(readFileSync(new URL('../public/yubi-gui/engine/massan.json', import.meta.url), 'utf8'));
  const cases = Object.values(book.cases);
  expect(cases.length).toBeGreaterThanOrEqual(957);
  for (const { alg } of cases) {
    const tokens = readMoves(alg).map(m => m.move.replace(/^([URFDLB])w/, (_, face: string) => face.toLowerCase()));
    expect(tokens.join(' '), alg).toBe(alg);
  }
});

it('keeps YUBI constraints, preferences and case IDs separate from CubeRoot pins', () => {
  const yl = '0-R_R_WRIST_CW.3-LH__U_R_INDEX_FLICK';
  const free = new URL(yubiLink('https://example.org/', { engine: 'bld', yp: 2, yl, left: 'halfDown', alg: "R U R' U'" }));
  expect(free.searchParams.get('engine')).toBe('bld');
  expect(free.searchParams.get('yp')).toBe('2');
  expect(free.searchParams.get('left')).toBe(gripFor('B_CCW'));
  expect(free.searchParams.has('pins')).toBe(false);
  expect(decodeLocks(free.searchParams.get('yl')!).get(3)).toBe('LH__U_R_INDEX_FLICK');
  expect(() => decodeLocks(yl + '.3-OTHER')).toThrow();
  const record = new URL(yubiLink('https://example.org/', { engine: 'cfop', yc: 'OLL:OLL 1' }));
  expect(record.searchParams.get('yc')).toBe('OLL:OLL 1');
});
