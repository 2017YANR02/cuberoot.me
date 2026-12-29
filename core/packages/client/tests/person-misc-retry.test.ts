// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import MiscTab from '@/components/persons/sections/MiscTab';
import type { WcaPersonProfile } from '@/lib/wca-person-api';

const fetchMisc = vi.hoisted(() => vi.fn());
vi.mock('@/lib/wca-person-api', () => ({ fetchWcaPersonMisc: fetchMisc }));
vi.mock('@/hooks/useT', () => ({ useT: () => (_: string, en: string) => en }));
vi.mock('@/components/PersonLink', () => ({ default: ({ name }: { name: string }) => name }));
vi.mock('@/components/CompCell/CompCell', () => ({ CompCell: () => null }));
vi.mock('@/components/AppLink', () => ({ default: 'a' }));
vi.mock('@/components/Flag', () => ({ Flag: () => null }));

afterEach(() => vi.unstubAllGlobals());

it('retries all peer statistics together and keeps the independent regions section mounted', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  fetchMisc.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({
    closest: [{ wcaId: '2020TEST02', name: 'Peer', shared: 3 }],
    recordStreak: { current: [], longest: [] },
    distribution: [{ shared: 3, cubers: 1 }],
  });
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(MiscTab, {
      profile: { person: { wca_id: '2020TEST01' } } as WcaPersonProfile, comps: [], isZh: false,
    })));
    const regions = host.querySelector('section');
    const buttons = host.querySelectorAll<HTMLButtonElement>('[role=alert] button');
    expect(buttons).toHaveLength(1);
    await act(async () => buttons[0].click());
    expect(fetchMisc.mock.calls).toEqual([['2020TEST01'], ['2020TEST01']]);
    expect(host.querySelector('[role=alert]')).toBeNull();
    expect(host.querySelectorAll('section')).toHaveLength(4);
    expect(host.querySelector('section:last-child')).toBe(regions);
    expect(host.textContent).toContain('Peer');
  } finally {
    await act(async () => root.unmount());
  }
});
