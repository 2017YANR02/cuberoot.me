import { afterEach, describe, expect, it, vi } from 'vitest';
import { wcaApi } from '@cuberoot/shared/wca-search';
import { useVizStore } from '@/components/distribution-viz/_stores/viz_store';
import { rawToVal, fmtVal } from '@/components/distribution-viz/_engine/data_fetch';
import { computePlayerFrame } from '@/components/distribution-viz/_engine/sync';

const get = useVizStore.getState;
const roster = () => get().players.map(p => [p.wcaId, p.eventId]);
const mockData = () => vi.spyOn(wcaApi, 'get').mockImplementation(async path => ({ data: path.endsWith('/competitions')
  ? [{ id: 'Test', name: 'Test', start_date: '2026-01-01' }]
  : ['333', '222', '444'].map(event_id => ({
    competition_id: 'Test', event_id, round_type_id: 'f', attempts: [555, 777], name: 'Test',
  })),
}));

function holdNextResults(api: ReturnType<typeof mockData>) {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  api.mockImplementationOnce(async () => {
    await gate;
    return { data: [] };
  });
  return release;
}

afterEach(() => {
  vi.restoreAllMocks();
  useVizStore.setState(useVizStore.getInitialState(), true);
});

describe('player distribution requests', () => {
  it('ignores stale single-player responses even after switching back to the same event', async () => {
    const release = holdNextResults(mockData());
    const slow = get().loadSingle('Original', '333');
    await get().loadSingle('New', '222');
    await get().reloadAllPlayers('333');
    release();
    await slow;
    expect(roster()).toEqual([['New', '333']]);
    expect(get().players[0].channelData).toHaveLength(2);
  });

  it('keeps the full roster through rapid reloads and ignores old completions', async () => {
    const api = mockData();
    await get().loadSingle('A', '333');
    await get().addPlayer('B', '333');
    const release = holdNextResults(api);
    const slow = get().reloadAllPlayers('222');
    await get().reloadAllPlayers('444');
    release();
    await slow;
    expect(roster()).toEqual([['A', '444'], ['B', '444']]);
    expect(get().loading).toBe(false);
  });

  it('merges concurrent additions without restoring removed players or switching back to another event', async () => {
    const api = mockData();
    await get().loadSingle('A', '333');
    await get().addPlayer('B', '333');
    const release = holdNextResults(api);
    const slow = get().addPlayer('C', '333');
    get().removePlayer(1);
    await get().addPlayer('D', '333');
    release();
    expect(await slow).toBe(true);
    expect(roster()).toEqual([['A', '333'], ['D', '333'], ['C', '333']]);
    const finish = holdNextResults(api);
    const stale = get().addPlayer('E', '333');
    await get().reloadAllPlayers('222');
    finish();
    expect(await stale).toBe(false);
    expect(roster()).toEqual([['A', '222'], ['D', '222'], ['C', '222']]);
  });

  it('keeps failures in the panel and recovers on reload', async () => {
    mockData().mockRejectedValueOnce(new Error('network'));
    await get().loadSingle('Failure', '222');
    expect(get()).toMatchObject({ loading: false, error: 'load', players: [] });
    await get().reloadAllPlayers('222');
    expect(get().error).toBeNull();
    expect(roster()).toEqual([['Failure', '222']]);
  });

  it('skips an empty comparison when syncing by date', async () => {
    mockData();
    await get().loadSingle('Date', '333');
    const [player] = get().players;
    expect(computePlayerFrame(0, 1, [player, { ...player, channelData: [] }], 1, 'date')).toBe(1);
  });

  it('maps both historic and current multi-blind encodings to points without promoting DNF', () => {
    for (const event of ['333mbf', '333mbo']) {
      expect(rawToVal(1_891_299_999, event)).toBe(8);
      expect(rawToVal(910_123_402, event)).toBe(8);
      expect(rawToVal(-1, event)).toBe(-1);
      expect(fmtVal(8, event)).toBe('8 pts');
    }
  });
});
