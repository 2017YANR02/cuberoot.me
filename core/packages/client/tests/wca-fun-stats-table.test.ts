import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { FUN_STATS } from '@cuberoot/shared/site-assistant';
import { FunStatTable } from '@/components/wca-stats/FunStatTable';

vi.mock('@/components/AppLink', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => createElement('a', { href }, children),
}));
vi.mock('@/components/PersonLink', () => ({ default: () => null }));
vi.mock('@/components/Flag', () => ({ Flag: ({ iso2 }: { iso2: string }) => iso2 }));
vi.mock('@/hooks/useFlagData', () => ({ useFlagData: () => undefined }));
vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));

function renderBoard(id: string, row: Record<string, unknown>) {
  return renderToStaticMarkup(createElement(FunStatTable, {
    stat: FUN_STATS.find(s => s.id === id)!, rows: [row], resp: {}, isZh: false,
    kind: 'single', event: '333', sort: 'solve',
  }));
}

describe('competition and record cells on fun statistics boards', () => {
  it.each([['FR', 'ER'], ['CN', 'AsR'], ['US', 'NAR']])('expands the record for %s independently of the host', (iso2, code) => {
    const html = renderBoard('oldest-records', {
      rank: 3, wcaId: 'person', iso2, eventId: '333', type: 'single', value: 560, record: 'CR',
      compId: 'Tokyo2025', compIso2: 'JP', compName: 'Tokyo Open 2025', standingDays: 150,
    });
    expect(html).toContain('<tbody><tr><td>3</td>');
    expect(html).toContain('>' + code + '<');
    expect(html).toContain('href="/wca/comp/Tokyo2025"');
    expect(html).toContain('JP');
    expect(html).toContain('Tokyo Open 2025');
  });

  it('uses the competition ID for missing names and strips repeated years only beside dates', () => {
    const row = { compId: 'Tokyo2025', compIso2: 'JP', startDate: '2025-01-01' };
    expect(renderBoard('records-comp', { ...row, compName: 'Tokyo Open 2025' })).toContain('>Tokyo Open<');
    expect(renderBoard('most-persons-comp', row)).toContain('>Tokyo2025<');
  });
});
