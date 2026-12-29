// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { WcaRecordRowsTable, type WcaRecordRowsTableRow } from '@/components/wca-records/WcaRecordRowsTable';
import type { WcaTeacherDirectory } from '@/components/WcaTeacherCell';

vi.mock('@/components/AppLink', () => ({ default: 'a' }));
vi.mock('@/components/CompCell/CompCell', () => ({ CompCell: () => 'Budapest' }));
vi.mock('@/components/PersonLink', () => ({ default: () => 'Example' }));
vi.mock('@/components/WcaTeacherCell', () => ({ WcaTeacherCell: () => null, WcaTeacherColumnHeader: () => null }));

it('shows one date, uses the athlete country for CR and collapses expanded rows after filtering', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const row: WcaRecordRowsTableRow = {
    e: '333', t: 's', v: 1234, l: 'CR', p: '1982TEST01', pn: 'Example', pc: 'CN',
    c: 'WorldChampionship1982', cn: 'World Championship 1982', d: '1982-06-05', a: null,
  };
  const teacherDirectory: WcaTeacherDirectory = {
    teachers: new Map(), ready: true, loading: false, loadFailed: false, userWcaId: '', isAdmin: false,
    canSelfAssign: false, save: vi.fn(), remove: vi.fn(),
    institutions: { institutions: [], assignments: [], ready: true, failed: false, get: vi.fn(), retry: vi.fn(), save: vi.fn() },
  };
  const render = async (rows: WcaRecordRowsTableRow[]) => act(async () => {
    root.render(createElement(WcaRecordRowsTable, { rows, isZh: false, showEvent: false, initialLimit: 1, teacherDirectory }));
  });
  try {
    await render([row, row, row]);
    expect(host.querySelector('tbody')?.textContent?.match(/1982-06-05/g)).toHaveLength(1);
    expect(host.querySelector('tbody')?.textContent).toContain('AsR');
    await act(async () => host.querySelector<HTMLButtonElement>('.cs-record-detail-more')!.click());
    expect(host.querySelectorAll('tbody tr')).toHaveLength(2);
    await render([row, row]);
    expect(host.querySelectorAll('tbody tr')).toHaveLength(1);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
