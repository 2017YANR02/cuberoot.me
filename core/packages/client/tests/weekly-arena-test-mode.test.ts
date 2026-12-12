// @vitest-environment jsdom
import { act, createElement, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { WeeklyArena } from '@/components/competitions/WeeklyArena';
import { CompetitionHostAccessContext } from '@/hooks/useCompetitionRole';
import type { WeeklyArenaStage } from '@/components/competitions/WeeklyArenaStage';
import type { CompetitionCubeTransport } from '@/components/competitions/useCompetitionCube';

const fixture = vi.hoisted(() => ({
  transport: undefined as CompetitionCubeTransport | undefined,
  stage: undefined as ComponentProps<typeof WeeklyArenaStage> | undefined,
}));
vi.mock('@/lib/auth-store', () => ({ useAuthUser: () => ({ uid: 1 }), useOwnerKey: () => 'user1' }));
vi.mock('@/lib/weekly-arena-api', () => ({}));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'zh', tr: ({ zh }: { zh: string }) => zh }));
vi.mock('@/components/PageBackLink', () => ({
  default: ({ fallback }: { fallback: string }) => createElement('a', { href: fallback }),
}));
vi.mock('@/components/competitions/useCompetitionCube', () => ({
  useCompetitionCube({ transport }: { transport: CompetitionCubeTransport }) {
    fixture.transport = transport;
    return { cube: { status: { connected: true } }, phase: null };
  },
}));
vi.mock('@/components/competitions/WeeklyArenaStage', () => ({
  WeeklyArenaStage(props: ComponentProps<typeof WeeklyArenaStage>) { fixture.stage = props; return null; },
}));

it('only mounts the local cube transport for hosts and starts fresh on re-entry', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  async function show(access: 'host' | 'supervisor' | null) {
    await act(async () => root.render(createElement(CompetitionHostAccessContext.Provider,
      { value: access }, createElement(WeeklyArena, { testMode: true }))));
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
  }
  try {
    await show(null);
    await show('supervisor');
    expect(fixture.transport).toBeUndefined();
    await show('host');
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/competitions/workspace');
    expect(fixture.stage?.active?.attemptNumber).toBe(1);
    const transport = fixture.transport!;
    expect(transport.ephemeral).toBe(true);
    const { scramble, issuedAt: serverIssuedAt } = fixture.stage!.active!;
    const { runId } = await transport.start({ scramble, serverIssuedAt, startFacelets: '' }, 'a');
    await act(async () => {
      await transport.report({
        runId: runId!, scramble, serverIssuedAt, startFacelets: '', endFacelets: '', deviceBrand: 'Test',
        deviceName: 'Test', disconnected: false, inspectionMs: 1300, durationMs: 8000, moves: [{ move: 'U', elapsedMs: 0 }],
      }, 'b');
    });
    expect(fixture.stage?.me?.entry?.top20MeanCs).toBe(800);
    await act(async () => { fixture.stage?.advance?.start(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    expect(fixture.stage?.active?.attemptNumber).toBe(2);
    await act(async () => { await fixture.transport!.phase('abandoned', 'c'); });
    expect(fixture.stage?.me?.recentAttempts.map(item => item.penalty)).toEqual(['DNF', 'none']);
    await show('supervisor');
    expect(host.childElementCount).toBe(0);
    await show('host');
    expect(fixture.stage?.me).toBeNull();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
