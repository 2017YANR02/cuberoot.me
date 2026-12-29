import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { renderCell } from '@/components/wca-stats/WcaStatView.cells';

it('localizes long solve summaries for both legacy arrays and compact CSV cells', () => {
  const attempts = Array(13).fill('8.54');
  for (const cell of [attempts, { _type: 'solves', csv: attempts.join(',') }]) {
    expect(renderToStaticMarkup(renderCell(cell, 'solves', true))).toContain('13 次复原');
    expect(renderToStaticMarkup(renderCell(cell, 'solves', false))).toContain('13 solves');
  }
});
