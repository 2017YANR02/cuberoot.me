import { expect, it } from 'vitest';
import { memoPairs, recallPairs } from '@/app/[lang]/alg/3bld/_lib/memo-pairs';
import { codereader } from '@/app/[lang]/alg/3bld/_lib/read-engine';
import { DEFAULT_BLD_CONFIG } from '@/app/[lang]/alg/3bld/_store/bld-config-store';

it('keeps the last parity target in the memo and recall', () => {
  const { corners, edges } = codereader('R', DEFAULT_BLD_CONFIG);
  const expected = [memoPairs(corners, 'corner', 'chichu'), memoPairs(edges, 'edge', 'chichu')];
  expect(expected[0].at(-1)).toHaveLength(1);
  expect(expected[1].at(-1)).toHaveLength(1);
  expect(expected[0].join('')).toHaveLength(corners.length);
  expect(expected[1].join('')).toHaveLength(edges.length);
  expect(recallPairs(expected.flat().join(''), expected)).toEqual(expected);
  expect(recallPairs(expected.map(group => group.join(' ')).join('\n'), expected)).toEqual(expected);
});

it('does not borrow a missing parity target from the next line', () => {
  expect(recallPairs('ab\nde f', [['AB','C'], ['DE','F']])).toEqual([['AB'], ['DE','F']]);
  expect(memoPairs([{ letter: 'D', role: 'normal' }], 'corner', 'speffz')).toEqual(['A']);
});
