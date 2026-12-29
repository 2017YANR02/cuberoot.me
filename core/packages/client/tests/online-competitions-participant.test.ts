// @vitest-environment jsdom
import { act, createElement, useEffect, useSyncExternalStore, type ComponentProps, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { cubeMove } from '@cuberoot/puzzle-solvers/timer-333-cube';
import type { NetBattleLiveCubePlayer } from '@cuberoot/timer-ui';
import { COMPETITION_INTERMISSION_MS, type CompetitionCubePhase, type Solve } from '@cuberoot/shared/timer';
import { SOLVED_SMART_CUBE_FACELETS, smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { createSmartCubeGuidanceController, type SmartCubeGuidanceState } from '@cuberoot/shared/smart-cube/scramble-guidance';
import { WEEKLY_ARENA_SMART_PROJECTS, currentUtcWeekKey, utcWeekWindow, type WeeklyArenaActiveAttempt, type WeeklyArenaMe, type WeeklyArenaResult } from '@cuberoot/shared/weekly-arena';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CompetitionAo5Arena, CompetitionDuelArena } from '@/components/competitions/CompetitionArena';
import { OnlineCompetitions } from '@/components/competitions/OnlineCompetitions';
import { CompetitionPoolQueue } from '@/components/competitions/CompetitionPoolQueue';
import { CompetitionReportShare } from '@/components/competitions/CompetitionReport';
import { CompetitionWatchArena, CompetitionSoloWatchArena } from '@/components/competitions/CompetitionWatchArena';
import { CompetitionDuelReviews } from '@/components/competitions/CompetitionResultReviews';
import { useCompetitionSnapshot } from '@/components/competitions/useCompetitionSnapshot';
import { useWeeklyArenaClock } from '@/components/competitions/useWeeklyArena';
import { WeeklyArena } from '@/components/competitions/WeeklyArena';
import type { CompetitionCubeTransport, SubscribeCompetitionReplayTurns } from '@/components/competitions/useCompetitionCube';
import type { CompetitionCameraState } from '@/components/competitions/CompetitionVideoRoom';
import CompetitionCenter from '@/app/[lang]/competitions/page';
import CompetitionPage, * as competitionPageModule from '@/app/[lang]/competitions/[...segments]/page';
import CompetitionHostPage, { generateStaticParams as generateWorkspaceParams } from '@/app/[lang]/competitions/workspace/[[...sections]]/page';
import { COMPETITION_ADMIN_DESTINATIONS, DESTINATION_SECTIONS } from '@/app/[lang]/admin/sections';
import { CompetitionHostShell } from '@/app/[lang]/competitions/workspace/_components/CompetitionHostShell';
import { CompetitionHostOverview } from '@/app/[lang]/competitions/workspace/_components/CompetitionHostOverview';
import type { CompetitionArenaSnapshot, CompetitionBracketMatch, CompetitionRegistration, MyCompetitionEntry, OnlineCompetition, OrganizerApplication } from '@/lib/online-competition-api';
import { competitionWorkspaceHref, matchCompetitionHostRoute, matchCompetitionRoute } from '@/lib/competition-links';
import { isRetiredRoute } from '@/lib/retired-routes';

const api = vi.hoisted(() => ({
  user: null as { uid: number; name?: string; wcaId?: string; isAdmin?: boolean } | null,
  pathname: '/zh/competitions/workspace',
  listOnlineCompetitions: vi.fn(),
  listOrganizerApplications: vi.fn(),
  listOrganizerReviewQueue: vi.fn(),
  listCompetitionReviewQueue: vi.fn(),
  listCompetitionDuelReviews: vi.fn(async () => ({ reviews: [] })),
  getCompetitionSupervisionQueue: vi.fn(),
  actCompetitionSupervisionQueue: vi.fn(),
  competitionSupervisors: vi.fn(),
  getCompetitionHostOverview: vi.fn(),
  submitOrganizerApplication: vi.fn(),
  listSupervisedCompetitions: vi.fn(),
  listMyCompetitionEntries: vi.fn(),
  checkInCompetition: vi.fn(),
  push: vi.fn(),
  createCompetitionTest: vi.fn(),
  getCompetitionTestOptions: vi.fn(),
  startCompetitionTest: vi.fn(),
  cleanupCompetitionTest: vi.fn(),
  getOnlineCompetition: vi.fn(),
  listCompetitionRegistrations: vi.fn(),
  createCompetitionOrder: vi.fn(),
  withdrawFreeCompetitionEntry: vi.fn(),
  getCompetitionBrackets: vi.fn(),
  getCompetitionDuel: vi.fn(),
  getCompetitionDuelReplay: vi.fn(),
  getCompetitionArena: vi.fn(),
  readyCompetitionArena: vi.fn(),
  setCompetitionArenaPhase: vi.fn(),
  readyCompetitionDuel: vi.fn(),
  listCompetitionResults: vi.fn(),
  getCompetitionAttemptReplay: vi.fn(),
  copyReplay: vi.fn(),
  getCompetitionAttempts: vi.fn(),
  listCompetitionDisputes: vi.fn(),
  getCompetitionSettlement: vi.fn(),
  getCompetitionWatchMatch: vi.fn(),
  getCompetitionSoloWatch: vi.fn(),
  recordCompetitionSettlement: vi.fn(),
  reviewCompetitionSelfAttempt: vi.fn(),
  uploadCompetitionEvidence: vi.fn(),
  completeCompetitionSelfAttempt: vi.fn(),
  listCompetitionEvidence: vi.fn(),
  raiseCompetitionDispute: vi.fn(),
  listTeachingOrganizations: vi.fn(),
  createOnlineCompetition: vi.fn(),
  updateCompetitionDraft: vi.fn(),
  publishOnlineCompetition: vi.fn(),
}));

vi.mock('@/lib/online-competition-api', () => api);
const weeklyApi = vi.hoisted(() => ({
  getWeeklyArenaMeta: vi.fn(),
  getWeeklyArenaLeaderboard: vi.fn(),
  getWeeklyArenaMe: vi.fn(),
  submitWeeklyArenaDevice: vi.fn(),
  nextWeeklyArenaAttempt: vi.fn(),
  setWeeklyArenaPhase: vi.fn(),
}));
vi.mock('@/lib/weekly-arena-api', async original => ({ ...await original<object>(), ...weeklyApi }));
vi.mock('@/lib/auth-store', () => ({
  useAuthUser: () => api.user,
  useIsAdmin: () => false,
  useOwnerKey: () => String(api.user?.uid ?? ''),
  hasAdminAccess: (user: typeof api.user) => Boolean(user?.isAdmin),
  nextQuery: (value: string) => '?next=' + encodeURIComponent(value),
}));
vi.mock('@/lib/teaching-saas-api', () => ({
  listTeachingOrganizations: api.listTeachingOrganizations,
  listTeachingMembers: async () => ({ items: [], total: 0 }),
}));
vi.mock('@/app/[lang]/competitions/_components/CompetitionHeader', () => ({
  CompetitionHeader: ({ actions, title, workspaceActions }: { actions?: ReactNode; title?: string; workspaceActions?: ReactNode }) =>
    createElement('header', null, title && createElement('h1', null, title), actions, workspaceActions),
}));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ push: api.push }) }));
vi.mock('next/navigation', async original => {
  const navigation = await original<typeof import('next/navigation')>();
  return { ...navigation, usePathname: () => api.pathname, useSearchParams: () => navigation.useSearchParams() ?? new URLSearchParams() };
});
vi.mock('@/components/HeaderToggles', () => ({ default: () => null }));
vi.mock('@/components/competitions/CompetitionVideoRoom', async importOriginal => ({
  ...await importOriginal<typeof import('@/components/competitions/CompetitionVideoRoom')>(),
  CompetitionVideoRoom: ({ onCameraState, matchId, registrationId }: {
    onCameraState?: (state: CompetitionCameraState) => void; matchId?: string; registrationId?: string;
  }) =>
    createElement('div', { 'data-test-video-match': matchId, 'data-test-video-registration': registrationId },
      createElement('button', { onClick: () => onCameraState?.('camera_off') }, 'Join video'),
      createElement('button', { onClick: () => onCameraState?.('waiting_for_supervisor') }, 'Camera on'),
      createElement('button', { onClick: () => onCameraState?.('ready') }, 'Judge joined')),
}));

vi.mock('@/components/PageBackLink', () => ({ default: ({ fallback }: { fallback: string }) => createElement('a', { href: fallback }, '返回') }));
vi.mock('@/components/CompactSelect', () => ({
  CompactSelect: ({ value, onChange, items, ariaLabel }: {
    value: string; onChange: (value: string) => void; items: Array<{ value: string; label: string }>; ariaLabel: string;
  }) => createElement('select', { value, 'aria-label': ariaLabel, onChange: (event: React.ChangeEvent<HTMLSelectElement>) => onChange(event.target.value) },
    items.map(item => createElement('option', { key: item.value, value: item.value }, item.label))),
}));
vi.mock('@/components/PuzzlePicker/PuzzlePicker', async importOriginal => {
  const { default: Picker } = await importOriginal<typeof import('@/components/PuzzlePicker/PuzzlePicker')>();
  return {
    default: (props: ComponentProps<typeof Picker>) => {
      if (props.triggerVariant === 'pill') return createElement(Picker, props);
      const { selectedEvent, wcaEvents, onSelect, placeholderLabel } = props;
      return createElement('select', {
        value: selectedEvent ?? '', 'aria-label': placeholderLabel,
        onChange: (event: React.ChangeEvent<HTMLSelectElement>) => onSelect?.(event.target.value),
      }, [
        createElement('option', { key: '', value: '' }, placeholderLabel),
        ...[...wcaEvents ?? []].map(value => createElement('option', { key: value, value }, value)),
      ]);
    },
  };
});
vi.mock('@/hooks/useT', () => ({ useT: () => translate }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'zh', tr: ({ zh }: { zh: string }) => zh, T: ({ zh }: { zh: string }) => zh }));
vi.mock('@/lib/use-web-reconstruct-host', () => ({
  useWebReconstructHost: (replayPath?: string) => ({
    localize: ({ zh }: { zh: string }) => zh,
    replayUrl: replayPath ? () => `https://cuberoot.me${replayPath}?share=fixture` : undefined,
    writeClipboardText: api.copyReplay,
  }),
}));
vi.mock('@cuberoot/timer-ui', async importOriginal => ({
  ...await importOriginal<typeof import('@cuberoot/timer-ui')>(),
  TimerCubePreview: () => createElement('span', { role: 'img' }),
}));
const cubeFixture = vi.hoisted(() => ({
  connected: false, moves: 0, facelets: null as string | null, connect: vi.fn(), mounted: vi.fn(), unmounted: vi.fn(),
  guidance: null as SmartCubeGuidanceState | null,
  recap: null as Solve | null, transport: undefined as CompetitionCubeTransport | undefined,
  deviceOpen: false, interrupted: false, phase: null as CompetitionCubePhase | null, recentReplay: null as { number: number; solve: Solve } | null, abandon: vi.fn(),
  remote: {} as Record<string, NetBattleLiveCubePlayer>, version: 0, listeners: new Set<() => void>(),
  replayTurns: new Set<Parameters<SubscribeCompetitionReplayTurns>[0]>(),
}));
function subscribeCube(listener: () => void) {
  cubeFixture.listeners.add(listener);
  return () => { cubeFixture.listeners.delete(listener); };
}
const subscribeReplayTurns: SubscribeCompetitionReplayTurns = listener => {
  cubeFixture.replayTurns.add(listener);
  return () => { cubeFixture.replayTurns.delete(listener); };
};
function publishReplayTurns(moves: string[], start: number, facelets = SOLVED_SMART_CUBE_FACELETS): string {
  moves.forEach((move, index) => {
    facelets = cubeMove(facelets, move);
    for (const listener of cubeFixture.replayTurns) {
      listener(move, start + index * 100, facelets === SOLVED_SMART_CUBE_FACELETS);
    }
  });
  return facelets;
}
function publishCubeState(connected: boolean, facelets: string | null) {
  cubeFixture.connected = connected;
  cubeFixture.facelets = facelets;
  cubeFixture.version++;
  for (const listener of cubeFixture.listeners) listener();
}
vi.mock('@/components/competitions/useCompetitionCube', () => ({
  useCompetitionCube: ({ id, round, transport }: Parameters<typeof import('@/components/competitions/useCompetitionCube').useCompetitionCube>[0]) => {
    useSyncExternalStore(subscribeCube, () => cubeFixture.version);
    useEffect(() => { cubeFixture.mounted(); return () => { cubeFixture.unmounted(); }; }, []);
    const fixtureRound = !id.startsWith('weekly:') || round?.number === 1;
    if (transport) cubeFixture.transport = transport;
    return {
      cube: {
        status: { connected: cubeFixture.connected, brand: 'gan', deviceName: 'GAN 16 test', battery: null },
        facelets: cubeFixture.facelets,
      },
      subscribeReplayTurns,
      deviceOpen: cubeFixture.deviceOpen, openDevice: cubeFixture.connect, closeDevice: () => {},
      anchor: { moves: [], algAnchored: false },
      guidance: cubeFixture.guidance ?? { correctionActive: false, hint: null, match: null },
      interrupted: fixtureRound && cubeFixture.interrupted,
      phase: fixtureRound ? cubeFixture.phase : null, moves: cubeFixture.moves, recap: fixtureRound ? cubeFixture.recap : null,
      recentReplay: cubeFixture.recentReplay, abandon: cubeFixture.abandon, live: { players: cubeFixture.remote },
    };
  },
}));
vi.mock('@/components/AppLink', () => ({
  default: ({ prefetch: _prefetch, onNavigate: _onNavigate, ...props }: ComponentProps<'a'> & { prefetch?: boolean; onNavigate?: () => void }) => createElement('a', props),
}));

vi.mock('@cuberoot/timer-ui/reconstruct-report', () => ({
  default: () => createElement('div', { 'data-shared-reconstruct-report': true }),
}));
vi.mock('@cuberoot/timer-ui/LiveCubeState', () => ({
  default: ({ facelets }: { facelets: string }) => createElement('div', { 'data-cube-facelets': facelets }),
}));

const translate = (zh: string) => zh;
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const rejectedApplication: OrganizerApplication = {
  id: 'declined', name: '线上赛事组', slug: 'online-events', contact: '联系人',
  description: '线上比赛计划', status: 'rejected', reviewNote: '请补充监督排班',
  createdAt: '2026-01-01T00:00:00.000Z', reviewedAt: '2026-01-02T00:00:00.000Z',
  organizationId: null, organizationSlug: null,
};

function fixture(id: string, options: Partial<OnlineCompetition> = {}): OnlineCompetition {
  const hoursFromNow = (hours: number) => new Date(Date.now() + hours * 3600000).toISOString();
  return {
    id, slug: id, titleZh: id, titleEn: id, status: 'published',
    startsAt: hoursFromNow(24), endsAt: hoursFromNow(26),
    registrationOpensAt: hoursFromNow(-24), registrationClosesAt: hoursFromNow(12),
    organizationId: 'org', organizationSlug: 'org', organizationName: '主办方',
    refundPolicy: '', recordingPolicy: '', commissionBps: null, settlementAnchor: null, settlementDays: null,
    projects: [{ id: 'ticket', project: '333', device: 'ordinary', amountMinor: 2000, currency: 'CNY', capacity: 10 }],
    sessions: [{ id: 'session', startsAt: hoursFromNow(24), endsAt: hoursFromNow(26),
      staffed: true, capacity: 10, available: 9, supervisorUserId: null, assistanceRequested: false }],
    ...options,
  };
}

describe('online competition views', () => {
  let host: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      media, matches: false, addEventListener() {}, removeEventListener() {},
    }));
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    api.user = null;
    weeklyApi.getWeeklyArenaMeta.mockReset().mockRejectedValue(new Error('Weekly Arena offline in this fixture'));
    api.push.mockReset();
    cubeFixture.connected = false;
    cubeFixture.guidance = null;
    cubeFixture.recap = null;
    cubeFixture.transport = undefined;
    cubeFixture.moves = 0;
    cubeFixture.deviceOpen = false;
    cubeFixture.interrupted = false;
    cubeFixture.phase = null;
    cubeFixture.recentReplay = null;
    cubeFixture.abandon.mockClear();
    api.setCompetitionArenaPhase.mockReset().mockResolvedValue({});
    cubeFixture.facelets = null;
    cubeFixture.connect.mockReset().mockResolvedValue(undefined);
    cubeFixture.mounted.mockClear();
    cubeFixture.unmounted.mockClear();
    cubeFixture.remote = {};
    api.readyCompetitionArena.mockReset().mockResolvedValue({});
    api.readyCompetitionDuel.mockReset().mockResolvedValue({});
    api.pathname = '/zh/competitions/workspace';
    api.listOnlineCompetitions.mockReset().mockResolvedValue({ competitions: [] });
    api.listOrganizerApplications.mockReset().mockResolvedValue({ applications: [], eligibleOrganizationIds: [] });
    api.submitOrganizerApplication.mockReset();
    api.listSupervisedCompetitions.mockReset().mockResolvedValue({ competitions: [] });
    api.listMyCompetitionEntries.mockReset().mockResolvedValue({ entries: [] });
    api.competitionSupervisors.mockReset().mockResolvedValue({ supervisors: [{ id: 8, name: '监督员' }] });
    api.listCompetitionReviewQueue.mockReset().mockResolvedValue({ competitions: [], supervisors: [] });
    api.listOrganizerReviewQueue.mockReset().mockResolvedValue({ applications: [] });
    api.getCompetitionHostOverview.mockReset().mockResolvedValue({
      currency: 'CNY', competitionCount: 0, competitions: [],
      totals: { registered: 0, netCollectedMinor: '0', refundedMinor: '0', organizerAmountMinor: '0' },
    });
    api.listTeachingOrganizations.mockReset().mockResolvedValue([]);
    api.createOnlineCompetition.mockReset();
    api.updateCompetitionDraft.mockReset().mockResolvedValue({ id: 'draft', status: 'draft' });
    api.publishOnlineCompetition.mockReset().mockResolvedValue({ id: 'draft', status: 'published' });
    api.checkInCompetition.mockReset().mockResolvedValue({ checkedIn: true });
    api.push.mockReset();
    api.listCompetitionRegistrations.mockReset().mockResolvedValue({ registrations: [] });
    api.createCompetitionOrder.mockReset();
    api.getCompetitionArena.mockReset().mockResolvedValue({ serverNow: new Date().toISOString(), legacy: true, roomId: null, players: [] });
    api.getCompetitionBrackets.mockReset().mockResolvedValue({ generated: true, matches: [], standings: [] });
    api.listCompetitionResults.mockReset().mockResolvedValue({ results: [] });
    api.getCompetitionDuelReplay.mockReset().mockResolvedValue({ own: null, opponent: null });
    api.getCompetitionAttemptReplay.mockReset().mockResolvedValue({ report: null });
    api.getCompetitionAttempts.mockReset().mockResolvedValue({ attempts: [] });
    api.listCompetitionDisputes.mockReset().mockResolvedValue({ disputes: [] });
    api.getCompetitionSettlement.mockReset().mockResolvedValue({ settlement: null });
    api.reviewCompetitionSelfAttempt.mockReset().mockResolvedValue({ reviewRequired: false });
    api.uploadCompetitionEvidence.mockReset();
    api.completeCompetitionSelfAttempt.mockReset().mockResolvedValue({ finished: false });
    api.listCompetitionEvidence.mockReset().mockResolvedValue({ evidence: [] });
    api.raiseCompetitionDispute.mockReset().mockResolvedValue({ status: 'open' });
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function render(id?: string) {
    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      hasMemory: true,
      children: createElement(OnlineCompetitions, { id }),
    })));
  }

  async function renderWorkspace(sections: string[] = [], searchParams: { tab?: string } = {}) {
    api.pathname = ['/zh/competitions/workspace', ...sections].join('/');
    const content = await CompetitionHostPage({
      params: Promise.resolve({ lang: 'zh', sections }), searchParams: Promise.resolve(searchParams),
    });
    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      children: createElement(CompetitionHostShell, { children: content }),
    })));
  }

  async function reviewRegistration() {
    const next = button('核对报名信息');
    expect(next.getAttribute('aria-disabled')).toBe('false');
    await act(async () => next.click());
    expect(host.querySelector('.competition-registration-steps [aria-current]')?.textContent).toContain('核对信息');
  }

  function button(label: string) {
    return [...host.querySelectorAll('button')].find(element => element.textContent?.trim() === label)!;
  }

  function fill(input: HTMLInputElement | HTMLTextAreaElement, value: string) {
    const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function select(input: HTMLSelectElement, value: string) {
    input.value = value;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  it('puts real open entries before past events and shows their equipment', async () => {
    api.listOnlineCompetitions.mockResolvedValue({ competitions: [fixture('past', { status: 'completed' }), fixture('open')] });
    await render();
    expect([...host.querySelectorAll('.competition-list-row')].map(row => row.getAttribute('href')))
      .toEqual(['/competitions/open']);
    const archive = host.querySelector<HTMLDetailsElement>('details.competition-archive')!;
    await act(async () => { archive.open = true; archive.dispatchEvent(new Event('toggle')); });
    expect([...host.querySelectorAll('.competition-list-row')].map(row => row.getAttribute('href')))
      .toEqual(['/competitions/open', '/competitions/past#competition-results']);
    expect(host.querySelector('.competition-list-row')?.textContent).toContain('普通魔方');
    expect(host.querySelector('details.competition-archive > summary')?.textContent).toBe('往期比赛 1 场');
    expect(host.querySelector('details.competition-archive a')?.textContent).toContain('查看成绩');
  });

  it('shows past competitions immediately when no active rows match and tolerates old ticket data', async () => {
    api.listOnlineCompetitions.mockResolvedValue({ competitions: [fixture('archived', { status: 'completed' })] });
    await render();
    expect(host.querySelector('details.competition-archive')).toBeNull();
    expect(host.querySelector('.competition-list-row')?.textContent).toContain('查看成绩');
    expect(host.textContent).toContain('当前暂无进行中或报名中的比赛');

    const open = fixture('legacy-open');
    api.listOnlineCompetitions.mockResolvedValue({ competitions: [open] });
    await act(async () => root.render(null));
    await render();
    expect(host.querySelector('.competition-list-capacity')).toBeNull();
    expect(host.querySelector('.competition-list-row .competition-list-action')?.textContent).toBe('查看比赛');
  });

  it('quotes only open divisions, links completed brackets to standings and never promises unpublished results', async () => {
    const free = { ...fixture('mix').projects[0], amountMinor: 0, available: 0 };
    const paid = { ...free, id: 'smart', device: 'smart' as const, amountMinor: 2500, available: 2 };
    api.listOnlineCompetitions.mockResolvedValue({ competitions: [
      fixture('mix', { projects: [free, paid] }),
      fixture('duel', { format: 'advancement', status: 'completed', hasResults: true }),
      fixture('no-score', { finishedAt: new Date().toISOString(), hasResults: false }),
    ] });
    await render();
    const row = host.querySelector('a[href="/competitions/mix"]')!;
    expect(row.querySelector('.competition-list-fee')?.textContent).toContain('25');
    expect(row.textContent).not.toContain('免费');
    expect(row.textContent).toContain('剩 2 个名额');
    const archive = host.querySelector<HTMLDetailsElement>('details.competition-archive')!;
    await act(async () => { archive.open = true; archive.dispatchEvent(new Event('toggle')); });
    expect(host.querySelector('a[href="/competitions/duel?bracketTab=standings"]')?.textContent).toContain('查看成绩');
    expect(host.querySelector('a[href="/competitions/no-score"]')?.textContent).toContain('待公布成绩');
  });

  it('requires confirmation before withdrawing a free division and refreshes the pass', async () => {
    api.user = { uid: 7 };
    const item = fixture('free-entry');
    item.projects[0].amountMinor = 0;
    const entry = { ...smartEntry('withdraw-me'), status: 'confirmed', userId: 7, device: 'ordinary',
      project: '333', sessionId: 'session', canWithdraw: true, checkedInAt: null, canCheckIn: false };
    api.getOnlineCompetition.mockResolvedValue({ competition: item });
    api.listCompetitionRegistrations.mockResolvedValueOnce({ registrations: [entry] })
      .mockResolvedValue({ registrations: [{ ...entry, status: 'cancelled', canWithdraw: false }] });
    api.withdrawFreeCompetitionEntry.mockResolvedValue({ status: 'cancelled' });
    await render(item.id);
    await act(async () => button('退出此组').click());
    expect(api.withdrawFreeCompetitionEntry).not.toHaveBeenCalled();
    await act(async () => button('确认退赛').click());
    expect(api.withdrawFreeCompetitionEntry).toHaveBeenCalledExactlyOnceWith(entry.id);
    expect(host.querySelector('.competition-entry-pass')).toBeNull();
    expect(host.textContent).toContain('已取消');
  });

  it.each([
    { status: 'completed' }, { status: 'cancelled' }, { finishedAt: '2020-01-01T00:00:00Z', autoFinish: true },
    { endsAt: '2020-01-01T00:00:00Z' }, { finalizedAt: '2020-01-01T00:00:00Z', autoFinish: true },
  ])('stops signed-in detail and roster polling after closure %#', async closed => {
    vi.useFakeTimers();
    api.user = { uid: 7 };
    const item = fixture('closed', { supervisorPool: true, ...closed });
    api.getOnlineCompetition.mockResolvedValue({ competition: item });
    await render(item.id);
    expect(api.listCompetitionRegistrations).toHaveBeenCalled();
    api.getOnlineCompetition.mockClear();
    api.listCompetitionRegistrations.mockClear();
    await act(async () => { await vi.advanceTimersByTimeAsync(46_000); });
    expect(api.getOnlineCompetition).not.toHaveBeenCalled();
    expect(api.listCompetitionRegistrations).not.toHaveBeenCalled();
  });

  it('keeps active detail polling until the next refresh reports completion', async () => {
    vi.useFakeTimers();
    api.user = { uid: 7 };
    const item = fixture('ongoing');
    api.getOnlineCompetition.mockResolvedValueOnce({ competition: item })
      .mockResolvedValue({ competition: { ...item, status: 'completed' } });
    await render(item.id);
    api.getOnlineCompetition.mockClear();
    await act(async () => { await vi.advanceTimersByTimeAsync(15_000); });
    expect(api.getOnlineCompetition).toHaveBeenCalledTimes(1);
    await act(async () => { await vi.advanceTimersByTimeAsync(45_000); });
    expect(api.getOnlineCompetition).toHaveBeenCalledTimes(1);
  });

  it('updates the registration countdown without rendering the competition list between status changes', async () => {
    vi.useFakeTimers();
    const now = Date.now();
    const lead = vi.fn(() => null);
    api.listOnlineCompetitions.mockResolvedValue({ competitions: [fixture('timed', {
      registrationClosesAt: new Date(now + 720_000).toISOString(),
    })] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      children: createElement(OnlineCompetitions, { renderLobbyLead: lead }),
    })));
    expect(host.querySelector('[data-status="registration_open"]')).not.toBeNull();
    lead.mockClear();
    await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
    expect(lead).not.toHaveBeenCalled();
    expect(host.querySelector('.competition-priority-countdown')).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(1001); });
    expect(host.querySelector('.competition-priority-countdown')?.textContent).toContain('00:09:59');
    expect(lead).toHaveBeenCalledTimes(1);
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(host.querySelector('.competition-priority-countdown')?.textContent).toContain('00:09:58');
    expect(lead).toHaveBeenCalledTimes(1);
    await act(async () => { vi.setSystemTime(now + 720_000); document.dispatchEvent(new Event('visibilitychange')); });
    expect(host.querySelector('[data-status="registration_closed"]')).not.toBeNull();
    expect(host.querySelector('.competition-priority-countdown')).toBeNull();
  });

  it('shows registration controls only during registration', async () => {
    api.getOnlineCompetition.mockResolvedValueOnce({ competition: fixture('open') })
      .mockResolvedValueOnce({ competition: fixture('upcoming', { registrationOpensAt: new Date(Date.now() + 3600000).toISOString() }) });
    await render('open');
    expect(host.querySelector('.competition-registration-panel')).not.toBeNull();
    expect(host.querySelector('.competition-public-projects')).toBeNull();
    expect(host.querySelector('.competition-public-sections')).toBeNull();
    expect(button('选择项目报名')).toBeUndefined();
    expect(host.querySelector('.competition-public-schedule')?.textContent).toContain('报名时间');
    expect(host.querySelector('.competition-public-clock time')?.getAttribute('datetime')).toBeTruthy();
    expect(host.querySelector('.competition-public-schedule dl > div:last-child')?.querySelectorAll('time')).toHaveLength(2);
    expect(host.querySelector('.competition-registration-panel h2')?.textContent).toBe('比赛报名');
    expect(host.querySelector('.competition-registration-submit a')?.getAttribute('href')).toContain('project%3Dticket');
    await render('upcoming');
    expect(host.textContent).toContain('即将报名');
    expect(host.querySelector('.competition-registration-panel')).toBeNull();
    expect(host.querySelector('.competition-public-projects')).not.toBeNull();
  });

  it('shows the matching payment action and omits a duplicate single-project form', async () => {
    api.user = { uid: 7 };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('entered') });
    const entry: CompetitionRegistration = {
      id: 'entry', userId: 7, displayName: '选手', project: '333', device: 'ordinary', sessionId: 'session',
      orderId: 'existing-order', status: 'reserved', canCheckIn: false, canRecordResult: false, resultRecordedAt: null,
    };
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [entry] });
    await render('entered');
    const order = host.querySelector('a[href="/platform/orders/existing-order"]');
    expect(order?.textContent).toBe('继续付款');
    expect(host.textContent).not.toContain('选择参赛项目');
  });

  it('disables full and already entered projects and preselects the only open division', async () => {
    api.user = { uid: 7 };
    const competition = fixture('capacity');
    const [ticket] = competition.projects;
    competition.projects = [
      { ...ticket, amountMinor: 0, available: 0 },
      { ...ticket, id: 'entered', project: '222', amountMinor: 1000, available: 1 },
      { ...ticket, id: 'payment', project: '444', amountMinor: 3800, available: 1 },
      { ...ticket, id: 'open', project: '555', amountMinor: 2500, available: 2 },
    ];
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [
      { ...smartEntry('entered'), project: '222', device: 'ordinary', orderId: 'confirmed', canCheckIn: false },
      { ...smartEntry('payment'), project: '444', device: 'ordinary', orderId: 'reserved', status: 'reserved' },
    ] });
    await render('capacity');
    expect(host.querySelector('.competition-public-form-summary h3')?.textContent).toBe('增报其他项目');
    expect(host.querySelector('.competition-entry-pass')).not.toBeNull();
    const [full, registered, payment, open] = host.querySelectorAll<HTMLButtonElement>('.competition-project');
    expect(full.disabled).toBe(true);
    expect(full.textContent).toContain('已满');
    expect(full.hasAttribute('data-low')).toBe(false);
    expect(registered.hasAttribute('data-low')).toBe(false);
    expect(payment.hasAttribute('data-low')).toBe(false);
    expect([full, registered, payment, open].map(card => card.querySelector('.competition-option-price')?.textContent))
      .toEqual(['免费', '+¥10', '+¥38', '+¥25']);
    expect(host.querySelector('.competition-public-form-summary .competition-public-amount')?.textContent).toBe('¥25');
    expect(registered.disabled).toBe(true);
    expect(registered.textContent).toContain('已报名');
    expect(payment.disabled).toBe(true);
    expect(payment.textContent).toContain('待付款');
    expect(open.getAttribute('aria-pressed')).toBe('true');
    expect(open.textContent).toContain('剩 2 位');
    expect(host.querySelector('.competition-session')).toBeNull();
    await act(async () => full.click());
    expect(open.getAttribute('aria-pressed')).toBe('true');
    await act(async () => open.click());
    expect(open.getAttribute('aria-pressed')).toBe('false');
    expect(host.querySelector('.competition-registration-total strong')?.textContent).toBe('—');
    await act(async () => open.click());
    expect(open.getAttribute('aria-pressed')).toBe('true');
    expect(api.createCompetitionOrder).not.toHaveBeenCalled();
  });

  it('keeps the absolute deadline readable and announces only urgency transitions', async () => {
    vi.useFakeTimers();
    const now = Date.now();
    const competition = fixture('deadline-bands', { registrationClosesAt: new Date(now + 3_601_000).toISOString() });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await render(competition.id);
    const countdown = host.querySelector('.competition-public-schedule .competition-priority-countdown')!;
    const clock = countdown.querySelector('[aria-live="off"]')!;
    const announcement = countdown.querySelector('[aria-live="polite"]')!;
    expect(countdown.getAttribute('data-urgency')).toBe('normal');
    expect(clock.getAttribute('aria-hidden')).toBe('true');
    expect(countdown.querySelector('.sr-only:not([aria-live])')?.textContent).toMatch(/目标时间 \d{4}-\d{2}-\d{2}/);
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(countdown.getAttribute('data-urgency')).toBe('warning');
    expect(announcement.textContent).toContain('不足 1 小时');
    await act(async () => { vi.advanceTimersByTime(3_000_000); });
    expect(countdown.getAttribute('data-urgency')).toBe('danger');
    expect(announcement.textContent).toContain('不足 10 分钟');
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(clock.textContent).toContain('00:09:58');
    expect(announcement.textContent).toContain('不足 10 分钟');
  });

  it('keeps an observed competition time change visible until acknowledged', async () => {
    const competition = fixture('published-time-change');
    const key = `cuberoot:competition:notice:${competition.id}`;
    localStorage.setItem(key, JSON.stringify({ startsAt: Date.parse(competition.startsAt) - 3600000 }));
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await render(competition.id);
    expect(host.querySelector('.competition-priority-notice')?.textContent).toContain('开赛时间已变更');
    expect(JSON.parse(localStorage.getItem(key)!).change).toBe(Date.parse(competition.startsAt));
    await act(async () => button('知道了').click());
    expect(host.querySelector('.competition-priority-notice')).toBeNull();
    expect(JSON.parse(localStorage.getItem(key)!).acknowledged).toBe(`schedule:${Date.parse(competition.startsAt)}`);
    localStorage.removeItem(key);
  });

  it('preserves the event and session on the sign-in return URL and rejects a lost session', async () => {
    const competition = fixture('login-return');
    competition.sessions.push({ ...competition.sessions[0], id: 'late' });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await render(competition.id);
    const select = host.querySelector<HTMLSelectElement>('.competition-registration-times select')!;
    await act(async () => { select.value = 'late'; select.dispatchEvent(new Event('change', { bubbles: true })); });
    const login = host.querySelector<HTMLAnchorElement>('.competition-registration-submit a')!;
    const next = new URL(login.href, 'https://example.org').searchParams.get('next')!;
    expect(next).not.toContain('register=');
    expect(next).toContain('session=late');
    expect(next).toContain('project=ticket');
    api.user = { uid: 7, name: '周小方' };
    competition.sessions[1].available = 0;
    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      key: 'signed-in', hasMemory: true, searchParams: next.slice(next.indexOf('?')),
      children: createElement(OnlineCompetitions, { id: competition.id }),
    })));
    expect(host.querySelector('.competition-registration-person')?.textContent).toContain('周小方');
    expect(host.querySelector('.competition-registration-submit')?.textContent).toContain('原场次已不可用');
    expect(button('核对报名信息').getAttribute('aria-disabled')).toBe('true');
    expect(api.createCompetitionOrder).not.toHaveBeenCalled();
  });

  it('charges a base fee once across a multi-event order and shows only one payment action', async () => {
    api.user = { uid: 7 };
    const competition = fixture('multiple', { titleZh: '冬季线上公开赛', baseFeeMinor: 8000, organizationName: '魔方根俱乐部' });
    const [ticket] = competition.projects;
    competition.projects = [
      { ...ticket, amountMinor: 0, available: 6 },
      { ...ticket, id: 'second', project: '222', amountMinor: 1050, available: 3 },
      { ...ticket, id: 'third', device: 'smart', amountMinor: 1500, available: 10 },
      { ...ticket, id: 'fourth', project: '444', amountMinor: 2000, available: 0 },
    ];
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.createCompetitionOrder.mockResolvedValue({ id: 'group-order', status: 'pending_payment', totalAmountMinor: 9050 });
    await render(competition.id);
    expect(host.querySelector('.competition-fee-lines')?.textContent).toContain('¥80');
    expect(host.querySelector('.competition-public-form-summary')?.textContent).toContain('¥80 起');
    const [first, second] = host.querySelectorAll<HTMLButtonElement>('.competition-project');
    const total = () => host.querySelector('.competition-registration-total strong')?.textContent;
    await act(async () => first.click());
    expect(total()).toBe('¥80');
    await act(async () => second.click());
    expect(total()).toBe('¥90.50');
    expect(host.querySelectorAll('[aria-pressed="true"].competition-project')).toHaveLength(2);
    expect(host.querySelector('.competition-fee-lines')?.textContent).toContain('不加收');
    await reviewRegistration();
    await act(async () => host.querySelector<HTMLInputElement>('.competition-rules-consent input')!.click());
    const submit = host.querySelector<HTMLButtonElement>('.competition-registration-submit button')!;
    expect(submit.textContent).toBe('确认并去付款');
    await act(async () => { submit.click(); submit.click(); });
    expect(api.createCompetitionOrder).toHaveBeenCalledExactlyOnceWith(competition.projects.slice(0, 2), 9050, expect.any(String), undefined);
    expect(api.push).toHaveBeenCalledWith('/zh/platform/orders/group-order');
    expect(host.querySelectorAll('a[href="/platform/orders/group-order"]')).toHaveLength(1);
    expect(host.querySelector('.competition-entry-pass')?.textContent).toContain('¥90.50');
    expect(host.querySelectorAll('.competition-entry-pass-identity')).toHaveLength(2);
    expect(host.querySelector('.competition-registration-panel')).toBeNull();
  });

  it('quotes only the added event and requires renewed consent if the amount changes', async () => {
    api.user = { uid: 7 };
    const competition = fixture('supplement', { baseFeeMinor: 5000 });
    const first = competition.projects[0];
    competition.projects.push({ ...first, id: 'added', project: '222', amountMinor: 650 });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      ...smartEntry('existing'), project: '333', device: 'ordinary', status: 'confirmed', chargedBaseFeeMinor: 5000, canCheckIn: false,
    }] });
    api.createCompetitionOrder.mockRejectedValueOnce(new Error('Competition fees changed. Review the total and try again'));
    await render(competition.id);
    expect(host.querySelector('.competition-public-form-summary h3')?.textContent).toBe('增报其他项目');
    expect(host.querySelector('.competition-registration-total')?.textContent).toContain('¥6.50');
    expect(host.querySelector('.competition-fee-lines')?.textContent).toContain('已缴纳');
    await reviewRegistration();
    const consent = host.querySelector<HTMLInputElement>('.competition-rules-consent input')!;
    await act(async () => consent.click());
    await act(async () => button('确认并去付款').click());
    expect(api.createCompetitionOrder).toHaveBeenCalledExactlyOnceWith([competition.projects[1]], 650, expect.any(String), undefined);
    expect(host.querySelector('.competition-registration-submit [role="alert"]')?.textContent).toContain('报名金额已变动');
    expect(consent.checked).toBe(false);
  });

  it('reviews the selected session, keeps choices and asks again after editing', async () => {
    api.user = { uid: 7 };
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-25T03:00:00Z'));
    const competition = fixture('guided', { endsAt: '2026-11-26T12:00:00Z' });
    competition.sessions[0].startsAt = '2026-11-26T11:30:00Z';
    competition.sessions[0].endsAt = competition.endsAt;
    competition.projects.push({ ...competition.projects[0], id: 'second-ticket', project: '222' });
    competition.sessions.push({ ...competition.sessions[0], id: 'second-session' });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await render('guided');
    const submit = host.querySelector<HTMLButtonElement>('.competition-registration-submit button')!;
    const [project] = host.querySelectorAll<HTMLButtonElement>('.competition-project');
    expect(host.querySelector('.competition-session')).toBeNull();
    const reason = () => host.querySelector('.competition-registration-submit [role="status"]')?.textContent;

    expect(submit.tabIndex).toBe(0);
    expect(submit.getAttribute('aria-disabled')).toBe('true');
    expect(reason()).toContain('选择参赛项目');
    await act(async () => submit.click());
    expect(api.createCompetitionOrder).not.toHaveBeenCalled();
    await act(async () => project.click());
    expect(reason()).toBeUndefined();

    const rules = button('查看规则');
    const panel = document.getElementById(rules.getAttribute('aria-controls')!)!;
    expect(rules.getAttribute('aria-expanded')).toBe('false');
    await act(async () => rules.click());
    expect(rules.getAttribute('aria-expanded')).toBe('true');
    expect(panel.textContent).toContain('成绩申诉说明');
    expect(host.querySelector('#competition-rules, dialog')).toBeNull();

    expect(submit.getAttribute('aria-disabled')).toBe('false');
    const session = host.querySelector<HTMLSelectElement>('.competition-registration-times select')!;
    expect(session.textContent).toContain('2026-11-26 19:30');
    await act(async () => { session.value = 'second-session'; session.dispatchEvent(new Event('change', { bubbles: true })); });
    await reviewRegistration();
    expect(reason()).toBe('请先同意规则。');
    await act(async () => host.querySelector<HTMLInputElement>('.competition-rules-consent input')!.click());
    expect(button('确认并去付款').getAttribute('aria-disabled')).toBe('false');
    await act(async () => button('返回修改').click());
    expect(host.querySelector<HTMLSelectElement>('.competition-registration-times select')!.value).toBe('second-session');
    const options = host.querySelectorAll<HTMLButtonElement>('.competition-project');
    expect(options[0].getAttribute('aria-pressed')).toBe('true');
    await act(async () => options[1].click());
    await reviewRegistration();
    expect(host.querySelector<HTMLInputElement>('.competition-rules-consent input')!.checked).toBe(false);
    expect(button('确认并去付款').getAttribute('aria-disabled')).toBe('true');
    expect(api.createCompetitionOrder).not.toHaveBeenCalled();
  });

  it('describes a full supervision session when the last place is taken during registration', async () => {
    api.user = { uid: 7 };
    const competition = fixture('full-session');
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.createCompetitionOrder.mockRejectedValueOnce(new Error('The supervised session is full'));
    await render(competition.id);
    await reviewRegistration();
    await act(async () => host.querySelector<HTMLInputElement>('.competition-rules-consent input')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.competition-registration-submit button')!.click());
    expect(host.querySelector('.competition-registration-submit [role="alert"]')?.textContent).toBe('该场次已满。');
  });

  it('keeps the original paid order accessible on a free addition', async () => {
    api.user = { uid: 7 };
    const competition = fixture('base-paid', { baseFeeMinor: 8000, refundTemplate: 'before_start' });
    competition.projects[0].amountMinor = 0;
    competition.projects.push({ ...competition.projects[0], id: 'new-free', project: '222' });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      ...smartEntry('entered'), orderId: 'paid-entry', device: 'ordinary', status: 'confirmed',
      orderTotalMinor: 8000, chargedBaseFeeMinor: 8000, canCheckIn: false,
    }] });
    await render(competition.id);
    expect(host.querySelector('.competition-entry-pass a[href="/platform/orders/paid-entry"]')?.textContent).toBe('查看订单');
    await reviewRegistration();
    expect(host.querySelector('.competition-registration-panel')?.textContent).not.toContain('退款');
    expect(host.querySelector('.competition-rules-consent')?.textContent).toBe('同意参赛规则');
  });

  it('leaves all refund terms to checkout when adding a paid event', async () => {
    api.user = { uid: 7 };
    const competition = fixture('mixed-policy', { refundPolicy: '仅开赛前可申请退款' });
    competition.projects.push({ ...competition.projects[0], id: 'free-ticket', project: '222', amountMinor: 0 });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await render(competition.id);
    const [paid, free] = host.querySelectorAll<HTMLButtonElement>('.competition-project');
    await act(async () => free.click());
    await act(async () => button('查看规则').click());
    expect(host.textContent).not.toContain('退款');
    await act(async () => paid.click());
    expect(host.textContent).not.toContain('退款');
    await reviewRegistration();
    expect(host.querySelector('.competition-rules-consent')?.textContent).toBe('同意参赛规则');
    expect(host.textContent).not.toContain('退款');
    expect(button('确认并去付款')).toBeDefined();
  });

  it('omits legacy refund policies for a free competition before registration opens', async () => {
    const competition = fixture('free-upcoming', {
      registrationOpensAt: new Date(Date.now() + 3600000).toISOString(), refundPolicy: '旧退款模板',
    });
    competition.projects[0].amountMinor = 0;
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await render(competition.id);
    expect(host.querySelector('#competition-rules')?.textContent).toContain('参赛规则');
    expect(host.textContent).not.toContain('退款');
  });

  it('focuses the confirmed entry pass as soon as a free order is fulfilled', async () => {
    api.user = { uid: 7 };
    const competition = fixture('free');
    competition.projects[0].amountMinor = 0;
    api.getOnlineCompetition.mockResolvedValue({ competition });
    let finish!: (value: { id: string; status: string; totalAmountMinor: number }) => void;
    api.createCompetitionOrder.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    await render('free');
    api.listCompetitionRegistrations.mockReturnValueOnce(new Promise(() => {}));
    expect(host.querySelector('.competition-option-price')?.textContent?.trim()).toBe('免费');
    expect(host.querySelector('.competition-public-form-summary .competition-public-amount')?.textContent).toBe('免费');
    expect(host.querySelector('button.competition-project')).toBeNull();
    await act(async () => button('查看规则').click());
    expect(host.textContent).not.toContain('退款');
    await reviewRegistration();
    expect(host.querySelector('.competition-rules-consent')?.textContent).toBe('同意参赛规则');
    expect(host.textContent).not.toContain('退款');
    await act(async () => host.querySelector<HTMLInputElement>('.competition-rules-consent input')!.click());
    const submit = host.querySelector<HTMLButtonElement>('.competition-registration-submit button')!;
    await act(async () => submit.click());
    expect(submit.disabled).toBe(true);
    expect(submit.textContent).toContain('正在报名');
    expect(button('比赛详情')).toBeUndefined();
    expect(button('返回修改').disabled).toBe(true);
    await act(async () => { button('返回修改').click(); submit.click(); });
    expect(host.querySelector('.competition-registration-panel')).not.toBeNull();
    expect(api.createCompetitionOrder).toHaveBeenCalledTimes(1);
    await act(async () => finish({ id: 'free-order', status: 'fulfilled', totalAmountMinor: 0 }));
    const pass = host.querySelector('.competition-entry-pass')!;
    expect(document.activeElement).toBe(pass);
    expect(pass.textContent).toContain('参赛通行证');
    expect(pass.querySelector('.competition-entry-success')?.textContent).toBe('报名成功');
    expect(pass.querySelector('a')?.getAttribute('href')).toBe('/platform/orders/free-order');
    expect(pass.querySelectorAll('.competition-entry-path li')).toHaveLength(3);
    expect(host.querySelector('.competition-registration-region')).toBeNull();
    expect(api.createCompetitionOrder).toHaveBeenCalledExactlyOnceWith(competition.projects, 0, expect.any(String), undefined);
  });

  it('does not offer an expired pass alongside a replacement for the same division', async () => {
    api.user = { uid: 7 };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('replaced') });
    const registration = { ...smartEntry('active'), sessionId: 'session', device: 'ordinary', orderId: 'replacement' };
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [
      { ...registration, id: 'expired', orderId: 'previous', status: 'cancelled', reservationExpiresAt: new Date(Date.now() - 30_000).toISOString() },
      registration,
    ] });
    await render('replaced');
    expect(host.querySelectorAll('.competition-entry-pass')).toHaveLength(1);
    expect(host.querySelector('.competition-entry-pass')?.textContent).toContain('报名已确认');
    expect(host.querySelector('.competition-entry-pass')?.textContent).not.toContain('付款已超时');
  });

  it('shows an offline entry pass without online equipment, check-in or arena steps', async () => {
    api.user = { uid: 7 };
    const competition = fixture('offline-entry', { supervisionMode: 'offline' });
    competition.sessions[0].kind = 'offline';
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      ...smartEntry('offline-entry'), device: 'ordinary', sessionKind: 'offline',
    }] });
    await render('offline-entry');

    const pass = host.querySelector('.competition-entry-pass');
    expect(pass?.textContent).toContain('参赛通行证');
    expect(pass?.querySelector('.competition-entry-path, .competition-preflight, .competition-entry-pass-actions button')).toBeNull();
  });

  it('keeps the duel check-in time on the entry pass and leaves the match passport for the matchup', async () => {
    api.user = { uid: 7 };
    const competition = fixture('duel-before-check-in', { format: 'advancement' });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      ...smartEntry('duel-before-check-in'), device: 'ordinary', canCheckIn: false,
    }] });
    await render('duel-before-check-in');

    expect(host.querySelector('.competition-entry-key-times')?.textContent).toContain('检录开放');
    expect(host.querySelector('.competition-waiting-timeline')).toBeNull();
    const matchPass = host.querySelector('.competition-passport:not(.competition-entry-pass)');
    expect(matchPass).toBeNull();
    expect(host.querySelector('.competition-entry-matchup')?.textContent).toContain('等待对阵');
    expect(host.querySelector('.competition-entry-key-times [aria-live="off"]')?.textContent).toContain('距检录开放');
  });

  it('keeps the order in the match passport once the entrant has checked in and has a match', async () => {
    api.user = { uid: 7 };
    const competition = fixture('duel-passport', { format: 'advancement' });
    const entry = { ...smartEntry('entry'), checkedInAt: new Date().toISOString(), device: 'ordinary' };
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [entry] });
    api.getCompetitionBrackets.mockResolvedValue({ generated: true, standings: [], matches: [{
      id: 'match', ticketId: 'ticket', side: 'winners', round: 1, number: 1, bestOf: 3,
      playerA: entry.id, playerB: 'rival', nameA: entry.displayName, nameB: '对手', status: 'ready',
    }] });
    await render('duel-passport');

    expect(host.querySelector('.competition-entry-pass')).toBeNull();
    const passport = host.querySelector('.competition-passport');
    expect(passport?.textContent).toContain('对手已就位');
    expect(passport?.querySelector('a')?.getAttribute('href')).toBe('/platform/orders/order');
    expect(passport?.querySelector('button')?.textContent).toContain('进入对战席');
  });

  it('shows a paid reservation, ticks each second, warns near expiry and releases the project for retry', async () => {
    vi.useFakeTimers();
    api.user = { uid: 7 };
    const competition = fixture('paid');
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.createCompetitionOrder.mockResolvedValue({ id: 'paid-order', status: 'pending_payment', totalAmountMinor: 2000 });
    await render('paid');
    await reviewRegistration();
    await act(async () => host.querySelector<HTMLInputElement>('.competition-rules-consent input')!.click());
    const submit = host.querySelector<HTMLButtonElement>('.competition-registration-submit button')!;
    expect(submit.textContent).toBe('确认并去付款');
    await act(async () => submit.click());
    const pass = host.querySelector('.competition-entry-pass')!;
    expect(pass.querySelector('h2')?.textContent).toBe('待付款');
    expect(pass.querySelector('a')?.textContent).toBe('立即前往付款（¥20.00 CNY）');
    expect(pass.querySelector('.competition-entry-reservation [aria-live="off"]')?.textContent).toBe('付款还剩 30:00');
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(pass.querySelector('.competition-entry-reservation [aria-live="off"]')?.textContent).toBe('付款还剩 29:59');
    const start = Date.now() - 1000;
    const registration: CompetitionRegistration = {
      ...smartEntry('paid-registration'), orderId: 'paid-order', device: 'ordinary', status: 'reserved',
      sessionId: 'session', reservationExpiresAt: new Date(start + 301_000).toISOString(),
    };
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [registration] });
    await act(async () => { vi.advanceTimersByTime(15_000); });
    expect(host.querySelector('.competition-entry-pass')).toBe(pass);
    expect(pass.querySelector('.competition-entry-reservation[data-warning]')).toBeTruthy();
    await act(async () => { vi.advanceTimersByTime(286_100); });
    expect(pass.textContent).toContain('付款已超时');
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{ ...registration, status: 'cancelled' }] });
    await act(async () => { vi.advanceTimersByTime(15_000); });
    expect(pass.textContent).toContain('付款已超时');
    expect(pass.querySelector('.competition-entry-reservation [aria-live="off"]')).toBeNull();
    expect(pass.querySelector('.competition-primary[href]')).toBeNull();
    await act(async () => button('重新报名').click());
    expect(document.activeElement).toBe(host.querySelector('.competition-project:not(:disabled)'));
  });

  it('lets either device group submit a registration without asking for camera or Bluetooth access', async () => {
    const mediaDevices = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');
    const getUserMedia = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
    api.user = { uid: 7 };
    const competition = fixture('registration-without-devices');
    competition.projects.push({ ...competition.projects[0], id: 'smart-ticket', device: 'smart' });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    try {
      await render(competition.id);
      const [ordinary, smart] = host.querySelectorAll<HTMLButtonElement>('.competition-project');
      await act(async () => ordinary.click());
      expect(button('核对报名信息').getAttribute('aria-disabled')).toBe('false');
      await act(async () => smart.click());
      await reviewRegistration();
      const submit = host.querySelector<HTMLButtonElement>('.competition-registration-submit button')!;
      await act(async () => host.querySelector<HTMLInputElement>('.competition-rules-consent input')!.click());
      expect(submit.getAttribute('aria-disabled')).toBe('false');
      await act(async () => submit.click());
      expect(api.createCompetitionOrder).toHaveBeenCalledWith(competition.projects, 4000, expect.any(String), undefined);
      expect(getUserMedia).not.toHaveBeenCalled();
      expect(cubeFixture.connect).not.toHaveBeenCalled();
      expect(host.querySelector('.competition-preflight')).toBeNull();
    } finally {
      if (mediaDevices) Object.defineProperty(navigator, 'mediaDevices', mediaDevices);
      else Reflect.deleteProperty(navigator, 'mediaDevices');
    }
  });

  it('loads the managed list for an administrator without waiting for organizer access', async () => {
    api.user = { uid: 7, isAdmin: true };
    api.listOnlineCompetitions.mockResolvedValue({ competitions: [fixture('draft', { status: 'draft' })] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(OnlineCompetitions, { mode: 'manage' }))));
    expect(api.listOnlineCompetitions).toHaveBeenCalledWith(true);
    expect(host.querySelector('a[href="/competitions/workspace/manage/draft"]')).not.toBeNull();
  });

  describe('one-click competition tests', () => {
    const dialogPrototype = HTMLDialogElement.prototype;
    const showModal = Object.getOwnPropertyDescriptor(dialogPrototype, 'showModal');
    const close = Object.getOwnPropertyDescriptor(dialogPrototype, 'close');
    beforeEach(() => {
      api.user = { uid: 7 };
      api.listOrganizerApplications.mockResolvedValue({
        applications: [], eligibleOrganizationIds: ['host-a', 'host-b'],
        eligibleOrganizations: [{ id: 'host-a', name: '机构甲' }, { id: 'host-b', name: '机构乙' }],
      });
      api.createCompetitionTest.mockReset().mockResolvedValue({ id: 'id', slug: 'test-fixture', registrationId: null });
      Object.defineProperties(dialogPrototype, {
        showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true; } },
        close: { configurable: true, value(this: HTMLDialogElement) { this.open = false; } },
      });
    });
    afterEach(() => {
      for (const [name, original] of [['showModal', showModal], ['close', close]] as const) {
        if (original) Object.defineProperty(dialogPrototype, name, original);
        else Reflect.deleteProperty(dialogPrototype, name);
      }
    });

    async function openLauncher() {
      await renderWorkspace();
      await act(async () => button('一键测试赛').click());
      expect(host.querySelector('dialog')?.open).toBe(true);
      expect(host.querySelectorAll('.competition-test-modes button')).toHaveLength(10);
      expect(host.querySelector('.competition-test-modes button[aria-label*="线上自助赛 双败 普通魔方"]')).toBeNull();
      expect(host.querySelector('.competition-test-modes button[aria-label*="线下合作赛 Ao5 智能三阶"]')).toBeNull();
    }

    it.each([['smart', '333'], ['ordinary', '222']] as const)('creates a direct-entry test Ao5 with %s equipment', async (device, project) => {
      api.user = { uid: 7, isAdmin: true };
      api.createCompetitionTest.mockResolvedValue({ id: 'id', slug: 'test-fixture', registrationId: 'entry' });
      await openLauncher();
      expect(host.textContent).toContain('自助 Ao5 直接入场');
      if (device === 'ordinary') {
        const trigger = host.querySelector<HTMLButtonElement>('dialog .pp--pill button')!;
        expect(trigger.querySelector('.compact-select-current')?.textContent).toBe('三阶');
        expect(trigger.querySelector('.pp-trigger-icon')).not.toBeNull();
        expect(trigger.querySelector('.compact-select-arrow')).not.toBeNull();
        await act(async () => trigger.click());
        const menu = host.querySelector('dialog [role="menu"][popover="manual"]')!;
        const option = [...menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find(item => item.textContent?.trim() === '二阶')!;
        await act(async () => option.click());
        expect(trigger.querySelector('.compact-select-current')?.textContent).toBe('二阶');
      }
      const label = device === 'ordinary' ? '普通魔方' : '智能三阶';
      await act(async () => host.querySelector<HTMLButtonElement>(`button[aria-label="入场 线上自助赛 Ao5 ${label}"]`)!.click());
      expect(api.createCompetitionTest).toHaveBeenCalledExactlyOnceWith({
        organizationId: 'host-a', format: 'average', supervisionMode: 'self_service', device, project, autoEnter: true,
      }, expect.any(String));
      expect(api.push).toHaveBeenCalledWith('/zh/competitions/test-fixture?entry=entry');
    });

    it.each([
      ['线上自助赛', 'self_service', '双败', 'advancement', 'smart'],
      ['视频监督赛', 'supervised', 'Ao5', 'average', 'ordinary'],
      ['视频监督赛', 'supervised', 'Ao5', 'average', 'smart'],
      ['视频监督赛', 'supervised', '双败', 'advancement', 'ordinary'],
      ['视频监督赛', 'supervised', '双败', 'advancement', 'smart'],
      ['线下合作赛', 'offline', 'Ao5', 'average', 'ordinary'],
      ['线下合作赛', 'offline', '双败', 'advancement', 'ordinary'],
      ['线下合作赛', 'offline', '双败', 'advancement', 'smart'],
    ])('creates %s / %s / %s (%s) / %s for the selected approved host', async (label, supervisionMode, type, format, device) => {
      await openLauncher();
      await act(async () => {
        select(host.querySelector('dialog option[value="host-b"]')!.closest('select')!, 'host-b');
        select(host.querySelector('dialog option[value="32"]')!.closest('select')!, '32');
      });
      const action = `创建 ${label} ${type} ${device === 'ordinary' ? '普通魔方' : '智能三阶'}`;
      const launch = host.querySelector<HTMLButtonElement>(`button[aria-label="${action}"]`)!;
      await act(async () => { launch.click(); launch.click(); });
      expect(api.createCompetitionTest).toHaveBeenCalledExactlyOnceWith({
        organizationId: 'host-b', format, supervisionMode, device, project: '333', autoEnter: false, capacity: 32,
      }, expect.any(String));
      expect(api.push).toHaveBeenCalledWith('/zh/competitions/workspace/manage/id');
    });

    it('links to weekly practice without creating an event or loading the official board', async () => {
      await openLauncher();
      const link = host.querySelector('dialog a.competition-test-weekly');
      expect(link?.getAttribute('href')).toBe('/competitions/workspace/weekly-test');
      expect(api.createCompetitionTest).not.toHaveBeenCalled();
      await renderWorkspace(['weekly-test']);
      expect(host.querySelector('h1')?.textContent).toBe('周擂台赛测试');
      expect(weeklyApi.getWeeklyArenaMeta).not.toHaveBeenCalled();
    });

    it('does not reuse an earlier workspace grant after hosting approval is withdrawn', async () => {
      await renderWorkspace();
      expect(button('一键测试赛')).toBeDefined();
      api.listOrganizerApplications.mockResolvedValue({ applications: [], eligibleOrganizationIds: [] });
      await act(async () => button('一键测试赛').click());
      expect(host.querySelector('.competition-test-weekly, .competition-test-modes')).toBeNull();
      await renderWorkspace(['weekly-test']);
      expect(host.querySelector('.weekly-arena')).toBeNull();
      expect(host.querySelector('a[href="/competitions/apply"]')).not.toBeNull();
    });

    it('denies direct weekly practice links to a supervisor without hosting access', async () => {
      api.listOrganizerApplications.mockResolvedValue({ applications: [], eligibleOrganizationIds: [] });
      api.listSupervisedCompetitions.mockResolvedValue({ competitions: [fixture('assigned')] });
      await renderWorkspace(['weekly-test']);
      expect(host.querySelector('.weekly-arena')).toBeNull();
      expect(button('一键测试赛')).toBeUndefined();
      expect(api.createCompetitionTest).not.toHaveBeenCalled();
    });
  });

  it.each(['ready', 'completed'] as const)('gates early finalization on a %s reset table', async status => {
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('duel-finalize', { format: 'advancement', canManage: true, canPublish: true });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.getCompetitionBrackets.mockResolvedValue({ generated: true, standings: [], matches: [
      { id: 'final', ticketId: 'ticket', project: '333', device: 'ordinary', side: 'grand_final', round: 1,
        number: 1, bestOf: 5, status: 'completed', playerA: 'a', playerB: 'b', nameA: 'Alice', nameB: 'Bob',
        scoreA: 0, scoreB: 3, winner: 'b', nextWin: 'reset', nextLoss: null },
      { id: 'reset', ticketId: 'ticket', project: '333', device: 'ordinary', side: 'grand_final', round: 2,
        number: 1, bestOf: 5, status, playerA: 'a', playerB: 'b', nameA: 'Alice', nameB: 'Bob',
        scoreA: status === 'completed' ? 3 : 0, scoreB: 0, winner: status === 'completed' ? 'a' : null, nextWin: null, nextLoss: null },
    ] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      searchParams: '?hostTab=results',
      children: createElement(OnlineCompetitions, { mode: 'manage', id: competition.id }),
    })));
    expect(button('处理缺赛成绩').disabled).toBe(true);
    expect(button('定稿比赛成绩').disabled).toBe(status !== 'completed');
  });

  it('accepts a transfer made after opening post-event management and warns about future times', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(new Date('2026-11-05T03:00:00Z'));
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('paid', { status: 'completed', canManage: true, canPublish: true,
      startsAt: '2026-11-04T01:00:00Z', endsAt: '2026-11-04T02:00:00Z', finalizedAt: '2026-11-04T03:00:00Z' });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.getCompetitionSettlement.mockResolvedValue({ settlement: {
      currency: 'CNY', eligible: true, outstandingMinor: 1200, commissionBps: 0, settlementDays: 0, settlementAnchor: 'ended',
    } });
    await renderWorkspace(['manage', competition.id]);
    await act(async () => button('赛后处理与结算').click());
    const submit = button('确认登记');
    const form = submit.closest('details')!;
    const [reference, time] = form.querySelectorAll('input');
    vi.setSystemTime(new Date('2026-11-05T03:05:00Z'));
    await act(async () => {
      fill(reference, 'receipt');
      fill(time, '2026-11-05T11:04');
      form.querySelector<HTMLElement>('[role="switch"]')!.click();
    });
    expect(submit.disabled).toBe(false);
    await act(async () => fill(time, '2026-11-05T11:05:02'));
    expect(submit.disabled).toBe(true);
    expect(form.querySelector('[role="alert"]')?.textContent).toContain('不能晚于当前时间');
    await act(async () => vi.advanceTimersByTime(2000));
    expect(submit.disabled).toBe(false);
    await act(async () => submit.click());
    expect(api.recordCompetitionSettlement).toHaveBeenCalledWith('paid', {
      amountMinor: 1200, direction: 'payout', providerReference: 'receipt', transferredAt: '2026-11-05T03:05:02.000Z',
    });
  });

  it.each(['duel', 'finished', 'closed'])('pauses hidden spectators and stops polling after %s', async kind => {
    vi.useFakeTimers();
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    try {
      const competition = fixture('watch');
      const read = kind === 'duel' ? api.getCompetitionWatchMatch : api.getCompetitionSoloWatch;
      const snapshot = (done: boolean) => ({
        serverNow: new Date().toISOString(), status: done ? 'completed' : 'ready', startsAt: null,
        project: '333', device: 'smart', round: 1, side: 'winners', number: 1, bestOf: 3, history: [],
        players: ['a', 'b'].map(side => ({ side, name: side, score: 0 })),
        seats: [{ id: 'one', name: 'A', project: '333', status: done ? kind : 'waiting', results: [] }],
      });
      read.mockReset().mockResolvedValueOnce(snapshot(false)).mockResolvedValue(snapshot(true));
      await act(async () => root.render(kind === 'duel' ? createElement(CompetitionWatchArena, {
        competition, selection: 'one', onSelect() {}, bracketError: '', retryBracket() {},
      }) : createElement(CompetitionSoloWatchArena, { competition, id: 'one' })));
      expect(read).toHaveBeenCalledTimes(1);
      visibility.mockReturnValue('hidden');
      await act(async () => { document.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(8000); });
      expect(read).toHaveBeenCalledTimes(1);
      visibility.mockReturnValue('visible');
      await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
      expect(read).toHaveBeenCalledTimes(2);
      await act(async () => { await vi.advanceTimersByTimeAsync(8000); document.dispatchEvent(new Event('visibilitychange')); });
      expect(read).toHaveBeenCalledTimes(2);
    } finally { visibility.mockRestore(); }
  });

  it('queues one fresh snapshot when resuming during an in-flight read, and freezes the weekly clock in the background', async () => {
    vi.useFakeTimers();
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    try {
      const serverNow = new Date().toISOString();
      const first = Promise.withResolvers<{ serverNow: string }>();
      const read = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValue({ serverNow });
      weeklyApi.getWeeklyArenaMeta.mockResolvedValue({ serverNow });
      function Clock() {
        useCompetitionSnapshot('match', read);
        return createElement('time', null, String(useWeeklyArenaClock().now));
      }
      await act(async () => root.render(createElement(Clock)));
      const clock = host.textContent;
      visibility.mockReturnValue('hidden');
      await act(async () => { document.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(5000); });
      expect(host.textContent).toBe(clock);
      visibility.mockReturnValue('visible');
      weeklyApi.getWeeklyArenaMeta.mockResolvedValue({ serverNow: new Date().toISOString() });
      await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
      expect(Number(host.textContent)).toBe(Number(clock) + 5000);
      expect(read).toHaveBeenCalledTimes(1);
      await act(async () => first.resolve({ serverNow }));
      expect(read).toHaveBeenCalledTimes(2);
    } finally { visibility.mockRestore(); }
  });

  it('suspends Weekly Arena clocks, boards and post-event reviews until foregrounding', async () => {
    vi.useFakeTimers();
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    try {
      const now = new Date();
      const weekKey = currentUtcWeekKey(now);
      const dates = utcWeekWindow(weekKey)!;
      const current = { weekKey, status: 'active', startsAt: dates.startsAt.toISOString(), endsAt: dates.endsAt.toISOString() };
      weeklyApi.getWeeklyArenaMeta.mockResolvedValue({ current, serverNow: now.toISOString(), history: [], projects: WEEKLY_ARENA_SMART_PROJECTS });
      weeklyApi.getWeeklyArenaLeaderboard.mockReset().mockResolvedValue({ season: current, rows: [], totalQualified: 0 });
      api.listCompetitionDuelReviews.mockClear();
      await act(async () => root.render(createElement(NuqsTestingAdapter, { hasMemory: true, children:
        createElement('div', null, createElement(WeeklyArena), createElement(CompetitionDuelReviews, {
          competitionId: 'event', tableLabel: String, onSaved() {},
        })),
      })));
      const reads = [weeklyApi.getWeeklyArenaMeta, weeklyApi.getWeeklyArenaLeaderboard, api.listCompetitionDuelReviews];
      for (const read of reads) expect(read).toHaveBeenCalledTimes(1);
      visibility.mockReturnValue('hidden');
      await act(async () => { document.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(32000); });
      for (const read of reads) expect(read).toHaveBeenCalledTimes(1);
      visibility.mockReturnValue('visible');
      await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
      for (const read of reads) expect(read).toHaveBeenCalledTimes(2);
    } finally { visibility.mockRestore(); }
  });

  it('opens supervision from the 1v1 management roster using the assigned match', async () => {
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('managed-duel', { format: 'advancement', supervisionMode: 'supervised', canManage: true });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    const entry: CompetitionRegistration = {
      id: 'entrant', userId: 8, displayName: '选手甲', wcaId: '2021MIKE01', project: '333', device: 'ordinary', sessionId: 'session',
      orderId: 'order', status: 'confirmed', checkedInAt: competition.startsAt, canCheckIn: false,
      canRecordResult: false, canJoinVideo: true, resultRecordedAt: null, matchId: 'assigned-match',
    };
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [
      entry, { ...entry, id: 'waiting', userId: 9, wcaId: null, matchId: null },
    ] });
    await renderWorkspace(['manage', competition.id]);
    const profile = host.querySelector<HTMLAnchorElement>('.competition-roster-table a[href="/wca/persons/2021MIKE01"]');
    expect(profile?.textContent).toBe('选手甲');
    expect(profile?.target).toBe('_blank');
    expect(profile?.rel).toBe('noopener noreferrer');
    expect(host.querySelectorAll('.competition-roster-table a[href^="/wca/persons/"]')).toHaveLength(1);
    const links = Array.from(host.querySelectorAll('button')).filter(element => element.textContent === '进入监督视频');
    expect(links).toHaveLength(1);
    await act(async () => links[0].click());
    await vi.waitFor(() => expect(host.querySelector('[data-test-video-match="assigned-match"]')).not.toBeNull());
    expect(host.querySelector('[data-test-video-registration]')).toBeNull();
  });

  it.each([true, false])('allows an authorized creator to start and confirm cleanup (admin=%s)', async isAdmin => {
    api.user = { uid: 7, isAdmin };
    api.listOrganizerApplications.mockResolvedValue({ applications: [], eligibleOrganizationIds: ['org'] });
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('test', { isTest: true, canManage: true }) });
    api.cleanupCompetitionTest.mockReset().mockResolvedValue({ status: 'cancelled' });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(OnlineCompetitions, { mode: 'manage', id: 'test' }))));
    expect(host.textContent).toContain('测试赛');
    expect(host.textContent).not.toContain('结算账单');
    expect(button('立即开赛')).toBeDefined();
    await act(async () => button('清理测试赛').click());
    expect(api.cleanupCompetitionTest).not.toHaveBeenCalled();
    await act(async () => button('确认清理').click());
    expect(api.cleanupCompetitionTest).toHaveBeenCalledExactlyOnceWith('test', expect.any(String));
    expect(api.push).toHaveBeenCalledWith('/zh/competitions/workspace/manage');

    api.user = { uid: 8 };
    api.listOrganizerApplications.mockResolvedValue({ applications: [], eligibleOrganizationIds: ['org'] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(OnlineCompetitions, { mode: 'manage' }))));
    expect(button('一键测试赛')).toBeUndefined();
  });

  it.each([['manage', false], ['supervise', false]] as const)('keeps the %s assignment guard', async (mode, isAdmin) => {
    api.user = { uid: 7, isAdmin };
    await act(async () => root.render(createElement(OnlineCompetitions, { mode })));
    expect(host.textContent).toContain('当前账号没有此赛事工作台的权限');
    expect(api.listOnlineCompetitions).not.toHaveBeenCalled();
  });

  it('allows admins to see an empty supervision list while keeping the event assignment guard', async () => {
    api.user = { uid: 7, isAdmin: true };
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(OnlineCompetitions, { mode: 'supervise' }))));
    expect(host.textContent).toContain('暂无可监督的机构赛事');
    expect(api.listSupervisedCompetitions).toHaveBeenCalledOnce();

    api.listSupervisedCompetitions.mockResolvedValue({ competitions: [fixture('assigned')] });
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('unassigned', { canSupervise: false }) });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(OnlineCompetitions, {
      mode: 'supervise', id: 'unassigned',
    }))));
    expect(host.textContent).toContain('当前账号没有此赛事的管理权限');
  });

  it.each([
    { role: 'guest', user: null, hostAccess: false, links: [] },
    { role: 'member', user: { uid: 7 }, hostAccess: false, links: [] },
    { role: 'organizer', user: { uid: 7 }, hostAccess: true, links: [] },
    { role: 'admin', user: { uid: 7, isAdmin: true }, hostAccess: true, links: [] },
    { role: 'supervisor', user: { uid: 7 }, hostAccess: false, links: [] },
    { role: 'applicant', user: { uid: 7 }, hostAccess: false, links: ['/competitions/apply'] },
  ])('shows the routed lobby entries for $role', async ({ role, user, hostAccess, links }) => {
    api.user = user;
    api.pathname = '/zh/competitions';
    api.listOrganizerApplications.mockResolvedValue({ applications: [], eligibleOrganizationIds: role === 'organizer' ? ['approved'] : [] });
    api.listSupervisedCompetitions.mockResolvedValue({ competitions: role === 'supervisor' ? [fixture('assigned')] : [] });
    api.listTeachingOrganizations.mockResolvedValue(role === 'applicant' ? [{ id: 'org', role: 'owner', status: 'active' }] : []);
    api.listOnlineCompetitions.mockResolvedValue({ competitions: [fixture('public-event')] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(CompetitionCenter))));

    const workspace = host.querySelector('header a.competition-primary');
    const expectedHref = hostAccess ? '/competitions/workspace' : role === 'supervisor' ? '/competitions/workspace/supervise' : null;
    expect(workspace?.getAttribute('href') ?? null).toBe(expectedHref);
    expect(workspace?.textContent ?? null).toBe(expectedHref ? '办赛工作台' : null);
    expect(host.querySelector('header')?.textContent).not.toMatch(/赛事审核台|监督场次/);
    const secondary = host.querySelector('.competition-workspace-links');
    expect(!!secondary).toBe(links.length > 0);
    expect(Array.from(secondary?.querySelectorAll('a') ?? [], link => link.getAttribute('href'))).toEqual(links);
    expect(secondary?.querySelector('.competition-primary, .competition-secondary, button') ?? null).toBeNull();
    expect(host.querySelector('nav[aria-label="办赛工作台栏目"], .competition-inline-workspace')).toBeNull();
    expect(host.querySelector('a[href="/competitions/workspace/create"]')).toBeNull();
    expect(button('创建比赛')).toBeUndefined();
    expect(button('一键测试赛')).toBeUndefined();
    expect(host.querySelector('.competition-list-row')?.getAttribute('href')).toBe('/competitions/public-event');
    expect(api.getCompetitionHostOverview).not.toHaveBeenCalled();
    expect(api.listCompetitionReviewQueue).not.toHaveBeenCalled();
    if (!user) expect(api.listMyCompetitionEntries).not.toHaveBeenCalled();
  });

  it('allows a direct test entrant to retire only their own single-seat test', async () => {
    api.user = { uid: 7 };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('solo', {
      isTest: true, canManage: false, canCleanupSoloTest: true, isEntrant: true,
    }) });
    await render('solo');
    expect(button('清理测试赛')).toBeDefined();
    expect(button('立即开赛')).toBeUndefined();
    expect(button('复制参赛链接')).toBeUndefined();
  });

  it('keeps the public detail free of management and judging controls even for an administrator', async () => {
    api.user = { uid: 7, isAdmin: true };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('private-test', {
      isTest: true, canManage: true, canSupervise: true,
    }) });
    await render('private-test');
    expect(host.querySelector('h1')?.textContent).toBe('private-test');
    for (const label of ['管理测试赛', '进入执场监考', '立即开赛', '清理测试赛']) expect(button(label)).toBeUndefined();
    expect(host.querySelector('a[href*="/workspace/"], a[href*="/supervise/"]')).toBeNull();
  });

  it.each(['manage', 'supervise'] as const)('blocks a reserved entrant in the %s detail even with stale role flags', async mode => {
    api.user = { uid: 7, isAdmin: true };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('own-test', {
      isTest: true, canManage: true, canSupervise: true,
    }) });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      ...smartEntry('reservation'), status: 'reserved', reservationExpiresAt: new Date(Date.now() + 300_000).toISOString(),
    }] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(OnlineCompetitions, { mode, id: 'own-test' }))));
    expect(host.textContent).toContain('当前账号没有此赛事的管理权限');
    expect(button('立即开赛')).toBeUndefined();
    expect(button('清理测试赛')).toBeUndefined();
    expect(host.querySelector('.competition-registrations, .competition-supervision-desk')).toBeNull();
  });

  it('shows the host one payment notice and one pending draw action', async () => {
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('draw-pending', {
      canManage: true, isEntrant: false, format: 'advancement',
      registrationClosesAt: new Date(Date.now() - 60_000).toISOString(),
    });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      ...smartEntry('reservation'), userId: 8, status: 'reserved', reservationExpiresAt: new Date(Date.now() + 300_000).toISOString(),
    }] });
    api.getCompetitionBrackets.mockResolvedValue({ generated: false, matches: [], standings: [] });
    await renderWorkspace(['manage', competition.id]);
    expect(host.textContent?.match(/仍有待付款名额。/g)).toHaveLength(1);
    expect(host.textContent?.match(/签表尚未生成，查看桌台/g)).toHaveLength(1);
  });

  it('keeps workspace navigation in the sidebar and quick test creation on overview only', async () => {
    api.user = { uid: 7, isAdmin: true };
    const managed = fixture('managed', { canManage: true, isEntrant: false });
    api.listOnlineCompetitions.mockResolvedValue({ competitions: [managed] });
    api.getOnlineCompetition.mockResolvedValue({ competition: managed });

    await renderWorkspace();
    expect(Array.from(host.querySelectorAll('.af-nav-sidebar nav a'), link => link.getAttribute('href'))).toEqual([
      '/competitions/workspace', '/competitions/workspace/manage', '/competitions/workspace/create',
      '/competitions/workspace/supervise', '/competitions/workspace/review', '/competitions/workspace/activities',
    ]);
    const heading = host.querySelector('.competition-host-page-heading');
    expect(heading?.querySelector('h1')?.textContent).toBe('概览');
    expect(heading?.querySelector('button')?.textContent).toBe('一键测试赛');
    expect(heading?.querySelector('a[href="/competitions/workspace/create"]')?.textContent).toBe('创建比赛');
    expect(host.querySelectorAll('a[href="/competitions/workspace/create"]')).toHaveLength(2);

    await renderWorkspace(['manage']);
    const body = host.querySelector('.competition-host-main')!;
    expect(body.querySelector('h1')?.textContent).toBe('赛事管理');
    expect(body.querySelector('a.competition-list-row')?.getAttribute('href')).toBe('/competitions/workspace/manage/managed');
    expect(host.querySelectorAll('a[href="/competitions/workspace/create"]')).toHaveLength(1);
    expect(button('创建比赛')).toBeUndefined();
    expect(button('一键测试赛')).toBeUndefined();

    await renderWorkspace(['manage', managed.id]);
    expect(host.querySelector('.competition-host-main h1')?.textContent).toBe(managed.titleZh);
    expect(host.querySelector('.competition-host-main a[href="/competitions/workspace/manage"]')).toBeNull();
    const publicPage = host.querySelector<HTMLAnchorElement>('.competition-toolbar a[href="/competitions/managed"]');
    expect(publicPage?.textContent?.trim()).toBe('公开赛事页');
    expect(publicPage?.target).toBe('_blank');
    expect(publicPage?.rel).toBe('noopener noreferrer');
  });

  it('reserves workspaces within the competition area alongside public details', () => {
    expect(matchCompetitionHostRoute([])).toMatchObject({ mode: 'overview' });
    expect(matchCompetitionHostRoute(['create'])).toMatchObject({ mode: 'create' });
    expect(matchCompetitionHostRoute(['weekly-test'])).toMatchObject({ mode: 'weekly-test' });
    expect(matchCompetitionHostRoute(['weekly-test', 'unexpected'])).toBeNull();
    expect(matchCompetitionHostRoute(['manage', 'draft'])).toEqual({ mode: 'manage', id: 'draft' });
    expect(competitionWorkspaceHref('supervise')).toBe('/competitions/workspace/supervise');
    expect(competitionWorkspaceHref('supervise', 'session')).toBe('/competitions/workspace/supervise/session');
    expect(competitionWorkspaceHref('review')).toBe('/competitions/workspace/review');
    expect(competitionWorkspaceHref('apply')).toBe('/competitions/apply');
    expect(matchCompetitionHostRoute(['supervise'])).toMatchObject({ mode: 'supervise' });
    expect(matchCompetitionHostRoute(['supervise', 'session'])).toEqual({ mode: 'supervise', id: 'session' });
    expect(matchCompetitionHostRoute(['review'])).toMatchObject({ mode: 'review' });
    expect(matchCompetitionHostRoute(['review', 'unexpected'])).toBeNull();
    expect(matchCompetitionRoute(['supervise'])).toMatchObject({ mode: 'supervise' });
    expect(matchCompetitionRoute(['supervise', 'session'])).toEqual({ mode: 'supervise', id: 'session' });
    expect(matchCompetitionHostRoute(['organizer-applications'])).toBeNull();
    expect(isRetiredRoute('/competitions/workspace/organizer-applications')).toBe(true);
    expect(generateWorkspaceParams()).toEqual(expect.arrayContaining([{ sections: ['supervise'] }, { sections: ['review'] }]));
    expect(competitionPageModule).not.toHaveProperty('generateStaticParams');
    expect(matchCompetitionHostRoute(['activities', 'new'])).toEqual({ mode: 'activities', id: 'new' });
    expect(matchCompetitionHostRoute(['activities', 'event'])).toEqual({ mode: 'activities', id: 'event' });
    expect(matchCompetitionRoute(['admin', 'review'])).toEqual({ mode: 'review' });
    expect(matchCompetitionRoute(['admin', 'organizer-applications'])).toEqual({ mode: 'review' });
    expect(matchCompetitionRoute(['sample'])).toEqual({ mode: 'browse', id: 'sample' });
    expect(matchCompetitionRoute(['create'])).toBeNull();
    expect(matchCompetitionHostRoute(['create', 'unexpected'])).toBeNull();
  });

  it('links admin competition destinations to their workspace sections', () => {
    const paths = COMPETITION_ADMIN_DESTINATIONS.map(destination => destination.href);
    expect(paths).toEqual(['/competitions/workspace/manage', '/competitions/workspace/review', '/competitions/workspace/supervise']);
    for (const path of paths) expect(DESTINATION_SECTIONS[path]).toBe('commerce');
  });

  it.each([
    { lang: 'zh', segments: ['supervise'], query: {}, target: '/zh/competitions/workspace/supervise' },
    { lang: 'en', segments: ['supervise', 'session'], query: { match: 'table', tag: ['a', 'b'] },
      target: '/en/competitions/workspace/supervise/session?match=table&tag=a&tag=b' },
    { lang: 'zh', segments: ['admin', 'review'], query: {}, target: '/zh/competitions/workspace/review' },
    { lang: 'en', segments: ['admin', 'organizer-applications'], query: { tab: 'events' },
      target: '/en/competitions/workspace/review?tab=organizers' },
  ])('redirects legacy $lang entry $segments to $target', async ({ lang, segments, query, target }) => {
    await expect(CompetitionPage({
      params: Promise.resolve({ lang, segments }), searchParams: Promise.resolve(query),
    })).rejects.toMatchObject({ digest: `NEXT_REDIRECT;replace;${target};307;` });
  });

  it.each([
    ['', '', '/competitions'],
    ['manage', '/manage', '/competitions/workspace'],
    ['manage/draft', '/manage', '/competitions/workspace/manage'],
    ['create', '/create', '/competitions/workspace'],
    ['supervise', '/supervise', '/competitions/workspace'],
    ['supervise/session', '/supervise', '/competitions/workspace/supervise'],
    ['review', '/review', '/competitions/workspace'],
    ['activities', '/activities', '/competitions/workspace'],
    ['activities/new', '/activities', '/competitions/workspace/activities'],
    ['activities/event', '/activities', '/competitions/workspace/activities'],
  ])('highlights the administrator section for %s and links back to its parent', async (path, current, fallback) => {
    api.user = { uid: 7, isAdmin: true };
    api.pathname = '/zh/competitions/workspace' + (path ? '/' + path : '');
    await act(async () => root.render(createElement(CompetitionHostShell, { children: createElement('p', null, '内容') })));
    expect(host.querySelector('nav a[aria-current="page"]')?.getAttribute('href')).toBe('/competitions/workspace' + current);
    expect(host.querySelector('.competition-host-header a')?.getAttribute('href')).toBe(fallback);
  });

  it('gives a pure supervisor a list and details in the same shell while organizer access is pending', async () => {
    api.user = { uid: 7 };
    api.listOrganizerApplications.mockReturnValue(new Promise(() => {}));
    const assigned = fixture('assigned', { canSupervise: true, isEntrant: false });
    api.listSupervisedCompetitions.mockResolvedValue({ competitions: [assigned] });
    api.getOnlineCompetition.mockResolvedValue({ competition: assigned });

    await renderWorkspace(['supervise']);
    const nav = () => Array.from(host.querySelectorAll('nav a'), link => link.getAttribute('href'));
    expect(nav()).toEqual(['/competitions/workspace/supervise']);
    expect(host.querySelector('nav a[aria-current="page"]')?.getAttribute('href')).toBe('/competitions/workspace/supervise');
    expect(host.querySelector('.competition-host-header a')?.getAttribute('href')).toBe('/competitions');
    expect(host.querySelector('.competition-list-row')?.getAttribute('href')).toBe('/competitions/workspace/supervise/assigned');
    expect(api.listSupervisedCompetitions).toHaveBeenCalledTimes(2);

    await renderWorkspace(['supervise', 'assigned']);
    expect(nav()).toEqual(['/competitions/workspace/supervise']);
    expect(host.querySelector('nav a[aria-current="page"]')?.getAttribute('href')).toBe('/competitions/workspace/supervise');
    expect(host.querySelector('.competition-host-header a')?.getAttribute('href')).toBe('/competitions/workspace/supervise');
    expect(host.querySelector('.competition-host-main h1')?.textContent).toBe(assigned.titleZh);
    const publicPage = host.querySelector<HTMLAnchorElement>('.competition-toolbar a[href="/competitions/assigned"]');
    expect(publicPage?.target).toBe('_blank');
    expect(publicPage?.rel).toBe('noopener noreferrer');

    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('unassigned', { canSupervise: false }) });
    await renderWorkspace(['supervise', 'unassigned']);
    expect(host.querySelector('main .platform-state a')?.getAttribute('href')).toBe('/competitions/workspace/supervise');
  });

  it.each(['', '/manage', '/create', '/review', '/activities', '/activities/new'])('keeps the pure supervisor return path accessible from denied section %s', async section => {
    api.user = { uid: 7 };
    api.pathname = '/zh/competitions/workspace' + section;
    api.listSupervisedCompetitions.mockResolvedValue({ competitions: [fixture('assigned')] });
    await act(async () => root.render(createElement(CompetitionHostShell, {
      children: createElement('article', { id: 'protected-content' }),
    })));
    expect(host.querySelector('#protected-content')).toBeNull();
    expect(host.querySelector('main .platform-state-permission')).not.toBeNull();
    expect(Array.from(host.querySelectorAll('nav a'), link => link.getAttribute('href'))).toEqual(['/competitions/workspace/supervise']);
    expect(host.querySelector('.competition-host-header a')?.getAttribute('href')).toBe('/competitions/workspace/supervise');
    if (section === '/review' || section.startsWith('/activities')) {
      const action = host.querySelector('main .platform-state-permission a');
      expect(action?.getAttribute('href')).toBe('/competitions/workspace/supervise');
      expect(action?.textContent).toBe('返回监督场次');
    }
  });

  it.each(['/supervise', '/supervise/session', '/review', '/activities', '/activities/new'])(
    'returns an ordinary member from the denied %s section to the competition lobby',
    async section => {
      api.user = { uid: 7 };
      api.pathname = '/zh/competitions/workspace' + section;
      await act(async () => root.render(createElement(CompetitionHostShell, {
        children: createElement('article', { id: 'protected-content' }),
      })));
      expect(host.querySelector('#protected-content')).toBeNull();
      const action = host.querySelector('main .platform-state-permission a');
      expect(action?.getAttribute('href')).toBe('/competitions');
      expect(action?.textContent).toBe('返回线上比赛');
      expect(host.querySelector('.competition-host-header a')?.getAttribute('href')).toBe('/competitions');
    },
  );

  it('selects the organizer queue from a review URL and previews the registration in a new tab', async () => {
    api.user = { uid: 7, isAdmin: true };
    api.listCompetitionReviewQueue.mockResolvedValue({
      competitions: [fixture('pending-review', { status: 'pending_approval' })], supervisors: [],
    });
    await renderWorkspace(['review'], { tab: 'organizers' });
    expect(button('主办方资质申请').getAttribute('aria-checked')).toBe('true');
    expect(api.listOrganizerReviewQueue).toHaveBeenCalledOnce();
    expect(api.listCompetitionReviewQueue).not.toHaveBeenCalled();
    await act(async () => button('待审赛事').click());
    await act(async () => button('审核赛事').click());
    const preview = host.querySelector<HTMLAnchorElement>('.competition-review-detail a[href="/competitions/pending-review"]');
    expect(preview?.textContent?.trim()).toBe('预览报名页');
    expect(preview?.querySelector('svg.lucide-arrow-up-right')?.getAttribute('aria-hidden')).toBe('true');
    expect(preview?.target).toBe('_blank');
    expect(preview?.rel).toBe('noopener noreferrer');
  });

  it('omits refund instructions when reviewing a free event', async () => {
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('review-free', { status: 'pending_approval', refundPolicy: '旧退款模板' });
    competition.projects[0].amountMinor = 0;
    api.listCompetitionReviewQueue.mockResolvedValue({ competitions: [competition], supervisors: [] });
    await renderWorkspace(['review']);
    await act(async () => button('审核赛事').click());
    expect(host.querySelector('.competition-review-detail')?.textContent).toContain('成绩申诉说明');
    expect(host.querySelector('.competition-review-detail')?.textContent).not.toContain('退款');
  });

  it('requires settlement terms before approving an event with only a base fee', async () => {
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('pending-base', { status: 'pending_approval', baseFeeMinor: 1234 });
    competition.projects[0].amountMinor = 0;
    api.listCompetitionReviewQueue.mockResolvedValue({ competitions: [competition], supervisors: [] });
    await renderWorkspace(['review']);
    await act(async () => button('审核赛事').click());
    expect(host.querySelector('.competition-fee-total strong')?.textContent).toBe('¥12.34');
    expect(button('批准并正式发布').disabled).toBe(true);
    const terms = host.querySelector('.competition-review-detail .competition-form-grid')!;
    const [rate, delay] = terms.querySelectorAll<HTMLInputElement>('input');
    await act(async () => {
      fill(rate, '1.25'); fill(delay, '10'); select(terms.querySelector('select')!, 'ended');
    });
    expect(button('批准并正式发布').disabled).toBe(false);
  });

  it('opens organization management in a new tab from the workspace', async () => {
    api.user = { uid: 7, isAdmin: true };
    api.listOrganizerApplications.mockResolvedValue({
      applications: [{ ...rejectedApplication, status: 'approved', organizationSlug: 'event-team' }],
      eligibleOrganizationIds: [],
    });
    await renderWorkspace(['create']);
    const organization = host.querySelector<HTMLAnchorElement>('main a[href="/platform/org/event-team"]');
    expect(organization?.textContent).toBe('管理主办组织');
    expect(organization?.target).toBe('_blank');
    expect(organization?.rel).toBe('noopener noreferrer');
  });

  it.each([
    ['guest', null, [], false],
    ['member', { uid: 7 }, [], false],
    ['organizer', { uid: 7 }, ['approved'], true],
    ['admin', { uid: 7, isAdmin: true }, [], true],
  ] as const)('guards the host workspace and its administrator navigation for %s', async (role, user, eligibleOrganizationIds, visible) => {
    api.user = user;
    api.pathname = '/zh/competitions/workspace/manage/draft';
    api.listOrganizerApplications.mockResolvedValue({ applications: [], eligibleOrganizationIds });
    await act(async () => root.render(createElement(CompetitionHostShell, null, createElement('article', { id: 'protected-content' }, '草稿'))));
    expect(Boolean(host.querySelector('#protected-content'))).toBe(visible);
    expect(Boolean(host.querySelector('nav a[href="/competitions/workspace/create"]'))).toBe(visible);
    expect(Boolean(host.querySelector('nav a[href="/competitions/workspace/activities"]'))).toBe(role === 'admin');
    expect(host.querySelector('nav a[href^="/platform"]')).toBeNull();
    expect(host.querySelector('nav a[href$="/organizer-applications"]')).toBeNull();
    if (visible) expect(host.querySelector('nav a[aria-current="page"]')?.getAttribute('href')).toBe('/competitions/workspace/manage');
    else if (role === 'guest') {
      const signIn = host.querySelector('main a[href^="/account?next="]')?.getAttribute('href') ?? '';
      expect(new URL(signIn, window.location.origin).searchParams.get('next')).toBe('/zh/competitions/workspace/manage/draft');
    } else {
      expect(host.querySelector('main a[href="/competitions/apply"]')?.textContent).toBe('查看主办资格申请');
    }
  });

  it.each([
    ['/activities/new', '只有网站管理员可以管理活动'],
    ['/review', '只有网站管理员可以审核赛事'],
    ['/supervise', '当前账号没有监督比赛的权限'],
  ])('guards the %s section for an organizer without its role', async (section, reason) => {
    api.user = { uid: 7 };
    api.pathname = '/zh/competitions/workspace' + section;
    api.listOrganizerApplications.mockResolvedValue({ applications: [], eligibleOrganizationIds: ['approved'] });
    await act(async () => root.render(createElement(CompetitionHostShell, null, createElement('article', { id: 'protected-content' }))));
    expect(host.querySelector('#protected-content')).toBeNull();
    expect(host.textContent).toContain(reason);
    expect(host.querySelector('main .platform-state a')?.getAttribute('href')).toBe('/competitions/workspace');
    expect(host.querySelector('.competition-host-header a')?.getAttribute('href')).toBe('/competitions/workspace');
  });

  it('loads the organizer queue only for site administrators', async () => {
    api.user = { uid: 7 };
    await act(async () => root.render(createElement(OnlineCompetitions, { mode: 'review' })));
    expect(host.textContent).toContain('只有网站管理员可以审核主办方申请');
    expect(api.listOrganizerReviewQueue).not.toHaveBeenCalled();
    api.user = { uid: 7, isAdmin: true };
    await act(async () => root.render(createElement(OnlineCompetitions, { mode: 'review' })));
    expect(api.listCompetitionReviewQueue).toHaveBeenCalledOnce();
    expect(api.listOrganizerReviewQueue).not.toHaveBeenCalled();
    await act(async () => button('主办方资质申请').click());
    expect(api.listOrganizerReviewQueue).toHaveBeenCalledOnce();
    expect(host.textContent).toContain('暂无待审核申请');
  });

  it('shows confirmed entries, money and per-competition links in the overview', async () => {
    const totals = { registered: 17, netCollectedMinor: '12345', refundedMinor: '500', organizerAmountMinor: null };
    api.getCompetitionHostOverview.mockResolvedValue({
      currency: 'CNY', competitionCount: 1, totals,
      competitions: [{ id: 'paid', titleZh: '周末比赛', titleEn: 'Weekend competition', organizationName: '线上赛事组', ...totals }],
    });
    await act(async () => root.render(createElement(CompetitionHostOverview)));
    expect([...host.querySelectorAll('dl dd')].map(value => value.textContent)).toEqual(['17', '¥123.45', '¥5.00', '待确认']);
    expect(host.querySelector('table a')?.getAttribute('href')).toBe('/competitions/workspace/manage/paid');
  });

  it('shows an error rather than zero if the summary service is unavailable and retries', async () => {
    api.getCompetitionHostOverview.mockRejectedValueOnce(new Error('Unavailable')).mockResolvedValueOnce({
      currency: 'CNY', competitionCount: 0, competitions: [],
      totals: { registered: 0, netCollectedMinor: '0', refundedMinor: '0', organizerAmountMinor: '0' },
    });
    await act(async () => root.render(createElement(CompetitionHostOverview)));
    expect(host.querySelector('dl')).toBeNull();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('赛事数据暂不可用');
    await act(async () => button('重试').click());
    expect(host.textContent).toContain('还没有可管理的赛事');
  });

  it('collects four setup steps and retries the same draft safely before opening its management URL', async () => {
    api.user = { uid: 7, isAdmin: true };
    api.listOrganizerApplications.mockResolvedValue({ applications: [], eligibleOrganizationIds: ['org'] });
    api.listTeachingOrganizations.mockResolvedValue([{ id: 'org', role: 'owner', status: 'active', name: '主办方' }]);
    api.createOnlineCompetition.mockRejectedValueOnce(new Error('Connection lost'))
      .mockResolvedValueOnce({ id: 'new-draft', status: 'draft' });
    await renderWorkspace(['create']);
    expect(host.querySelectorAll('a[href="/competitions/workspace/create"]')).toHaveLength(1);
    expect(button('创建比赛')).toBeUndefined();
    expect(host.querySelector('.competition-setup-panel h2')?.textContent).toBe('基本信息');
    expect(host.querySelector('input[type="datetime-local"]')).toBeNull();
    await act(async () => button('下一步').click());
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('请填写比赛名称');
    await act(async () => {
      fill(host.querySelector('input[maxlength="160"]')!, '本站线上赛');
      const [mode, format] = host.querySelectorAll('select');
      select(mode, 'self_service');
      select(format, 'advancement');
    });
    await act(async () => button('下一步').click());
    expect(host.querySelector('.competition-setup-panel h2')?.textContent).toBe('项目与费用');
    const device = host.querySelector<HTMLSelectElement>('.competition-project-editor select')!;
    expect(device.value).toBe('smart');
    expect([...device.options].map(option => option.value)).toEqual(['smart']);
    expect(button('添加项目')).toBeUndefined();
    expect(host.textContent).toContain('线上自助双败赛仅支持智能三阶');
    const project = host.querySelector<HTMLButtonElement>('.competition-project-editor button[aria-haspopup="menu"]')!;
    await act(async () => project.click());
    expect([...host.querySelectorAll('.competition-project-editors .pp-item-label')].map(item => item.textContent)).toEqual(['三阶']);
    await act(async () => project.click());
    await act(async () => button('下一步').click());
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('每项名额');
    const base = host.querySelector<HTMLInputElement>('input[name="baseFee"]')!;
    const fee = host.querySelector<HTMLInputElement>('input[name="eventFee"]')!;
    expect(base.value).toBe('0.00');
    await act(async () => {
      fill(base, '10.015'); fill(fee, '19.90'); fill(host.querySelector('input[name="capacity"]')!, '32');
    });
    await act(async () => button('下一步').click());
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('最多两位小数');
    expect(document.activeElement).toBe(base);
    await act(async () => fill(base, '10.01'));
    expect(host.querySelector('.competition-fee-total strong')?.textContent).toBe('¥29.91');
    await act(async () => button('下一步').click());
    expect(host.querySelector('.competition-setup-panel h2')?.textContent).toBe('比赛时间');
    await act(async () => button('下一步').click());
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('请填写时间安排中的必填项');
    const times = ['2030-04-01T12:00', '2030-04-03T12:00', '2030-04-04T12:00', '2030-04-04T15:00'];
    await act(async () => host.querySelectorAll<HTMLInputElement>('input[type="datetime-local"]').forEach((input, index) => fill(input, times[index])));
    await act(async () => button('下一步').click());
    expect(host.querySelector('.competition-setup-panel h2')?.textContent).toBe('规则与核对');
    await act(async () => host.querySelector<HTMLButtonElement>('.competition-draft-progress button')!.click());
    expect(host.querySelector('.competition-setup-panel h2')?.textContent).toBe('基本信息');
    expect(host.querySelector<HTMLInputElement>('input[maxlength="160"]')?.value).toBe('本站线上赛');
    await act(async () => button('下一步').click());
    await act(async () => button('下一步').click());
    await act(async () => button('下一步').click());
    expect(host.querySelector('.competition-fee-total strong')?.textContent).toBe('¥29.91');
    const template = host.querySelector<HTMLSelectElement>('.competition-policy-fields select')!;
    const refund = host.querySelector<HTMLTextAreaElement>('.competition-policy-fields textarea')!;
    await act(async () => select(template, 'before_start'));
    expect(refund.value).toBe('须在开赛前申请全额退款');
    expect(refund.readOnly).toBe(true);
    await act(async () => select(template, 'before_24h'));
    expect(refund.value).toBe('全额退款申请截至开赛前 24 小时');

    await act(async () => button('保存草稿').click());
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('草稿保存失败，请重试');
    await act(async () => button('保存草稿').click());
    expect(api.createOnlineCompetition).toHaveBeenCalledTimes(2);
    expect(api.createOnlineCompetition.mock.calls[0]).toEqual(api.createOnlineCompetition.mock.calls[1]);
    expect(api.createOnlineCompetition.mock.calls[0][0]).toMatchObject({
      organizationId: 'org', baseFeeMinor: 1001, titleZh: '本站线上赛', format: 'advancement', supervisionMode: 'self_service',
      projects: [{ project: '333', device: 'smart', amountMinor: 1990, capacity: 32 }],
      registrationOpensAt: '2030-04-01T04:00:00.000Z', registrationClosesAt: '2030-04-03T04:00:00.000Z',
      startsAt: '2030-04-04T04:00:00.000Z', endsAt: '2030-04-04T07:00:00.000Z',
    });
    expect(api.push).toHaveBeenCalledWith('/zh/competitions/workspace/manage/new-draft');
  });

  it.each(['supervised', 'offline'])('keeps both divisions for %s duels when switching back from a smart-only draft', async mode => {
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('draft', { status: 'draft', canManage: true });
    competition.projects.push({ ...competition.projects[0], device: 'smart', id: 'smart', amountMinor: 199, capacity: 8 });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await renderWorkspace(['manage', 'draft']);
    const [modeField, formatField] = host.querySelectorAll<HTMLSelectElement>('.competition-setup-panel select');
    await act(async () => select(formatField, 'advancement'));
    expect(modeField.querySelector<HTMLOptionElement>('option[value="self_service"]')?.disabled).toBe(false);
    await act(async () => select(modeField, 'self_service'));
    await act(async () => button('下一步').click());
    const divisions = () => [...host.querySelectorAll<HTMLSelectElement>('.competition-project-editor select')];
    const fees = () => [...host.querySelectorAll<HTMLInputElement>('input[name="eventFee"]')].map(input => input.value);
    expect(divisions().map(select => select.value)).toEqual(['smart']);
    expect(fees()).toEqual(['1.99']);
    expect(host.querySelector<HTMLInputElement>('input[name="capacity"]')?.value).toBe('8');
    expect(button('添加项目')).toBeUndefined();
    await act(async () => fill(host.querySelector('input[name="eventFee"]')!, '3.50'));
    await act(async () => host.querySelector<HTMLButtonElement>('.competition-draft-progress button')!.click());
    await act(async () => select(host.querySelector('.competition-setup-panel select')!, mode));
    await act(async () => button('下一步').click());
    expect(divisions().map(select => select.value)).toEqual(['ordinary', 'smart']);
    expect(fees()).toEqual(['20.00', '3.50']);
    await act(async () => button('添加项目').click());
    expect(divisions()).toHaveLength(3);
    for (const field of divisions()) {
      expect(field.disabled).toBe(false);
      expect([...field.options].filter(option => !option.disabled).map(option => option.value)).toEqual(['ordinary', 'smart']);
    }
  });

  it('keeps a standard event intact while editing the temporary smart division', async () => {
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('draft', { status: 'draft', canManage: true, format: 'advancement' });
    competition.projects[0].project = '222';
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await renderWorkspace(['manage', 'draft']);
    async function chooseMode(mode: string) {
      await act(async () => select(host.querySelector('.competition-setup-panel select')!, mode));
      await act(async () => button('下一步').click());
    }
    const fee = () => host.querySelector<HTMLInputElement>('input[name="eventFee"]')!;
    await chooseMode('self_service');
    await act(async () => fill(fee(), '7.75'));
    await act(async () => button('上一步').click());
    await chooseMode('supervised');
    expect(host.querySelector('.competition-fee-description')?.textContent).toContain('二阶');
    expect(fee().value).toBe('20.00');
    await act(async () => button('上一步').click());
    await chooseMode('self_service');
    expect(host.querySelector('.competition-fee-description')?.textContent).toContain('三阶');
    expect(fee().value).toBe('7.75');
  });

  it('saves only the selected smart division after changing an existing mixed competition to a self-service duel', async () => {
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('draft', { status: 'draft', canManage: true, format: 'advancement' });
    competition.projects.push({ ...competition.projects[0], device: 'smart', id: 'smart', amountMinor: 199, capacity: 8 });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await renderWorkspace(['manage', 'draft']);
    await act(async () => select(host.querySelector('.competition-setup-panel select')!, 'self_service'));
    await act(async () => button('下一步').click());
    expect(host.textContent).toContain('保存时仅保留智能三阶');
    expect(host.querySelector('.competition-fee-total strong')?.textContent).toBe('¥1.99');
    await act(async () => button('下一步').click());
    expect(host.textContent).toContain('双方须同时在线');
    await act(async () => button('下一步').click());
    await act(async () => button('保存草稿').click());
    expect(api.updateCompetitionDraft).toHaveBeenCalledWith('draft', expect.objectContaining({
      supervisionMode: 'self_service', format: 'advancement',
      projects: [{ project: '333', device: 'smart', amountMinor: 199, capacity: 8 }],
    }), expect.any(String));
  });

  it('previews a single base fee across equipment divisions without dropping unselected events on save', async () => {
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('draft', { status: 'draft', canManage: true, baseFeeMinor: 501 });
    const ordinary = competition.projects[0];
    competition.projects.push({ ...ordinary, device: 'smart', id: 'smart', amountMinor: 199 });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await renderWorkspace(['manage', 'draft']);
    await act(async () => button('下一步').click());
    const total = () => host.querySelector('.competition-fee-total strong')?.textContent;
    expect(total()).toBe('¥27');
    const toggles = host.querySelectorAll<HTMLInputElement>('.competition-fee-preview input');
    await act(async () => toggles[0].click());
    expect(total()).toBe('¥7');
    await act(async () => fill(host.querySelector('input[name="baseFee"]')!, '6.02'));
    expect(total()).toBe('¥8.01');
    await act(async () => button('下一步').click());
    await act(async () => button('下一步').click());
    expect(total()).toBe('¥28.01');
    await act(async () => button('保存草稿').click());
    expect(api.updateCompetitionDraft).toHaveBeenCalledWith('draft', expect.objectContaining({
      baseFeeMinor: 602,
      projects: [
        { project: '333', device: 'ordinary', amountMinor: 2000, capacity: 10 },
        { project: '333', device: 'smart', amountMinor: 199, capacity: 10 },
      ],
    }), expect.any(String));
  });

  it('applies paid draw timing and settlement rules when the base fee is the only charge', async () => {
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('draft', { status: 'draft', canManage: true, canPublish: true, format: 'advancement',
      baseFeeMinor: 1, refundPolicy: '报名规则', recordingPolicy: '录像规则' });
    competition.projects[0].amountMinor = 0;
    competition.registrationClosesAt = competition.startsAt;
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await renderWorkspace(['manage', 'draft']);
    await act(async () => button('下一步').click());
    await act(async () => button('下一步').click());
    await act(async () => button('下一步').click());
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('收费双败');
    await act(async () => button('下周常规赛').click());
    await act(async () => button('下一步').click());
    await act(async () => button('立即发布').click());
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('结算条款');
    expect(api.publishOnlineCompetition).not.toHaveBeenCalled();
  });

  it('submits the explicit competition end without any supervisor schedule', async () => {
    api.user = { uid: 7, isAdmin: true };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('draft', {
      status: 'draft', canManage: true, canPublish: true, supervisionMode: 'supervised',
      startsAt: '2030-04-04T04:00:00.000Z', endsAt: '2030-04-04T12:00:00.000Z',
      registrationOpensAt: '2030-04-01T04:00:00.000Z', registrationClosesAt: '2030-04-03T04:00:00.000Z',
      sessions: [
        { id: 'late', startsAt: '2030-04-04T06:00:00.000Z', endsAt: '2030-04-04T07:30:00.000Z', capacity: 4, available: 4, supervisorUserId: null, assistanceRequested: false, staffed: false, kind: 'supervised' },
        { id: 'early', startsAt: '2030-04-04T04:00:00.000Z', endsAt: '2030-04-04T05:00:00.000Z', capacity: 4, available: 4, supervisorUserId: null, assistanceRequested: false, staffed: false, kind: 'supervised' },
      ],
    }) });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(OnlineCompetitions, { mode: 'manage', id: 'draft' }))));
    await act(async () => button('下一步').click());
    await act(async () => button('下一步').click());
    expect(host.querySelector('.competition-setup-panel')?.textContent).toContain('2030-04-04 20:00');
    expect([...host.querySelectorAll('label')].some(label => label.textContent === '参赛截止')).toBe(true);
    await act(async () => button('下一步').click());
    await act(async () => button('保存草稿').click());
    expect(api.updateCompetitionDraft).toHaveBeenCalledWith('draft', expect.objectContaining({
      endsAt: '2030-04-04T12:00:00.000Z',
    }), expect.any(String));
    expect(api.updateCompetitionDraft.mock.calls[0][1]).not.toHaveProperty('sessions');
  });

  it('publishes a free draft without refund terms and clears a legacy refund template', async () => {
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('draft', { status: 'draft', canManage: true, canPublish: true,
      refundPolicy: '旧退款模板', recordingPolicy: '成绩复核说明', refundTemplate: 'before_start',
    });
    competition.projects[0].amountMinor = 0;
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(OnlineCompetitions, { mode: 'manage', id: 'draft' }))));
    for (let i = 0; i < 3; i++) await act(async () => button('下一步').click());
    expect(host.querySelector('.competition-setup-panel')?.textContent).not.toContain('退款');
    await act(async () => button('立即发布').click());
    expect(api.updateCompetitionDraft).toHaveBeenCalledWith('draft', expect.objectContaining({
      refundPolicy: '', refundTemplate: 'custom', recordingPolicy: '成绩复核说明',
    }), expect.any(String));
    expect(api.publishOnlineCompetition).toHaveBeenCalledTimes(1);
  });

  it('publishes without requiring a preassigned supervisor', async () => {
    api.user = { uid: 7, isAdmin: true };
    const competition = fixture('draft', { status: 'draft', canManage: true, canPublish: true,
      refundPolicy: '报名规则', recordingPolicy: '录像规则', commissionBps: 0, settlementDays: 0, settlementAnchor: 'ended',
    });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(OnlineCompetitions, { mode: 'manage', id: 'draft' }))));
    await act(async () => button('下一步').click());
    await act(async () => button('下一步').click());
    await act(async () => button('下一步').click());
    await act(async () => button('立即发布').click());
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(api.publishOnlineCompetition).toHaveBeenCalledTimes(1);
  });

  it('shows the rejection reason and opens an editable resubmission with the previous details', async () => {
    api.user = { uid: 7 };
    const pending = { ...rejectedApplication, id: 'pending', status: 'pending', reviewNote: null };
    api.listOrganizerApplications.mockResolvedValueOnce({ applications: [rejectedApplication], eligibleOrganizationIds: [] })
      .mockResolvedValue({ applications: [pending, rejectedApplication], eligibleOrganizationIds: [] });
    api.submitOrganizerApplication.mockResolvedValue({ application: pending });
    await act(async () => root.render(createElement(OnlineCompetitions, { mode: 'apply' })));
    expect(host.textContent).toContain('主办资格申请未通过');
    expect(host.textContent).toContain('请补充监督排班');
    await act(async () => button('修改并重新提交').click());
    expect(host.querySelector<HTMLDetailsElement>('.competition-onboarding details')?.open).toBe(true);
    expect(host.querySelector<HTMLInputElement>('input[maxlength="160"]')?.value).toBe(rejectedApplication.name);
    expect(host.querySelector<HTMLInputElement>('input[maxlength="500"]')?.value).toBe(rejectedApplication.contact);
    await act(async () => fill(host.querySelector('textarea')!, '已安排两名监督员'));
    await act(async () => button('重新提交主办申请').click());
    expect(api.submitOrganizerApplication).toHaveBeenCalledWith({
      name: rejectedApplication.name, slug: rejectedApplication.slug, contact: rejectedApplication.contact,
      description: '已安排两名监督员',
    }, expect.any(String));
    expect(host.textContent).toContain('主办资格待审核');
    expect(button('修改并重新提交')).toBeUndefined();
  });

  it('lets an admin create under an approved organization despite a rejected prior application and no teaching membership', async () => {
    api.user = { uid: 7, isAdmin: true };
    api.listOrganizerApplications.mockResolvedValue({
      applications: [rejectedApplication], eligibleOrganizationIds: ['approved-org'],
      eligibleOrganizations: [{ id: 'approved-org', name: '已获准的主办组织' }],
    });
    await act(async () => root.render(createElement(OnlineCompetitions, { mode: 'create' })));
    expect(host.querySelector('.competition-setup-panel h2')?.textContent).toBe('基本信息');
    expect(host.textContent).toContain('已获准的主办组织');
    expect(host.textContent).not.toContain('主办资格申请未通过');
  });

  it('restores old single-project drafts in the four-step editor', async () => {
    api.user = { uid: 7, isAdmin: true };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('draft', {
      status: 'draft', canManage: true, canPublish: true, setup: { format: 'average', device: 'ordinary', capacity: 12, project: '444', feeMinor: 3250 },
      projects: [], sessions: [],
    }) });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(OnlineCompetitions, { mode: 'manage', id: 'draft' }))));
    await act(async () => button('下一步').click());
    const project = host.querySelector<HTMLButtonElement>('.competition-project-editor button[aria-haspopup="menu"]')!;
    expect(project.textContent).toContain('四阶');
    const fee = host.querySelector<HTMLInputElement>('input[name="eventFee"]')!;
    const capacity = host.querySelector<HTMLInputElement>('input[name="capacity"]')!;
    expect(fee.value).toBe('32.50');
    expect(host.querySelector('.competition-fee-total strong')?.textContent).toBe('¥32.50');
    await act(async () => project.click());
    const pyraminx = [...host.querySelectorAll<HTMLButtonElement>('.competition-project-editors [role="menuitem"]')]
      .find(item => item.querySelector('.pp-item-label')?.textContent === '金字塔');
    await act(async () => {
      pyraminx!.click();
      fill(fee, '0'); fill(capacity, '24');
    });
    await act(async () => button('下一步').click());
    await act(async () => button('下一步').click());
    await act(async () => button('保存草稿').click());
    expect(api.updateCompetitionDraft).toHaveBeenCalledWith('draft', expect.objectContaining({
      format: 'average', baseFeeMinor: 0, projects: [{ project: 'pyram', device: 'ordinary', amountMinor: 0, capacity: 24 }],
    }), expect.any(String));
  });

  it('allows a signed-in user to request organizer access from Create and omits URL fields for an existing organization', async () => {
    api.user = { uid: 7 };
    const pending = { ...rejectedApplication, id: 'pending', status: 'pending', reviewNote: null, organizationId: 'org' };
    api.listOrganizerApplications.mockResolvedValueOnce({ applications: [], eligibleOrganizationIds: [] })
      .mockResolvedValue({ applications: [pending], eligibleOrganizationIds: [] });
    api.listTeachingOrganizations.mockResolvedValue([{ id: 'org', role: 'owner', status: 'active', name: '主办方' }]);
    api.submitOrganizerApplication.mockResolvedValue({ application: pending });
    await act(async () => root.render(createElement(OnlineCompetitions, { mode: 'create' })));
    expect(host.querySelector('.competition-setup-panel h2')?.textContent).toBe('主办资格');
    expect(host.textContent).not.toContain('组织网址名称');
    await act(async () => button('提交主办申请').click());
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('请填写主办方名称');
    const organizations = host.querySelector<HTMLSelectElement>('select[aria-label="申请组织"]')!;
    await act(async () => {
      organizations.value = 'org';
      organizations.dispatchEvent(new Event('change', { bubbles: true }));
      fill(host.querySelector('input[maxlength="500"]')!, '联系人');
      fill(host.querySelector('textarea')!, '已安排监督员');
    });
    await act(async () => button('提交主办申请').click());
    expect(api.submitOrganizerApplication).toHaveBeenCalledWith({
      organizationId: 'org', contact: '联系人', description: '已安排监督员',
    }, expect.any(String));
    expect(host.textContent).toContain('主办资格待审核');
    expect(api.createOnlineCompetition).not.toHaveBeenCalled();
  });

  it('saves the complete draft before submitting without organizer-entered settlement terms', async () => {
    api.user = { uid: 7 };
    api.listOrganizerApplications.mockResolvedValue({ applications: [], eligibleOrganizationIds: ['org'] });
    api.getOnlineCompetition.mockResolvedValue({
      competition: fixture('draft', { status: 'draft', canManage: true, reviewStatus: 'rejected',
        reviewNote: '请补充规则', supervisionMode: 'self_service', sessions: [] }),
    });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(OnlineCompetitions, { mode: 'manage', id: 'draft' }))));
    expect(host.textContent).toContain('请补充规则');
    await act(async () => button('下一步').click());
    await act(async () => button('下一步').click());
    await act(async () => button('下一步').click());
    expect(host.textContent).not.toContain('平台抽成比例');
    const [refund, recording] = host.querySelectorAll<HTMLTextAreaElement>('.competition-setup-panel textarea');
    await act(async () => { fill(refund, '报名可取消'); fill(recording, '录像用于异议处理'); });
    await act(async () => button('提交平台审核').click());
    expect(api.updateCompetitionDraft).toHaveBeenLastCalledWith('draft', expect.objectContaining({
      refundPolicy: '报名可取消', recordingPolicy: '录像用于异议处理', supervisionMode: 'self_service',
    }), expect.any(String));
    expect(api.publishOnlineCompetition).toHaveBeenCalledWith('draft', undefined, expect.any(String));
  });

  it('sets the four competition dates with Beijing schedule presets', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-25T03:00:00Z'));
    api.user = { uid: 7 };
    api.listOrganizerApplications.mockResolvedValue({ applications: [], eligibleOrganizationIds: ['org'] });
    const competition = fixture('schedule', { status: 'draft', canManage: true });
    competition.sessions = [{ ...competition.sessions[0], startsAt: competition.startsAt, endsAt: competition.endsAt }];
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null,
      createElement(OnlineCompetitions, { mode: 'manage', id: 'schedule' }))));
    await act(async () => button('下一步').click());
    await act(async () => button('下一步').click());
    const inputs = () => [...host.querySelectorAll<HTMLInputElement>('input[type="datetime-local"]')].map(input => input.value);
    await act(async () => button('今晚快赛（2 小时）').click());
    expect(inputs()).toEqual(['2026-11-25T11:00', '2026-11-25T18:45', '2026-11-25T19:00', '2026-11-25T21:00']);
    await act(async () => button('本周末两日赛').click());
    expect(inputs().slice(2)).toEqual(['2026-11-28T10:00', '2026-11-29T18:00']);
    await act(async () => button('下周常规赛').click());
    expect(inputs().slice(2)).toEqual(['2026-11-30T19:00', '2026-12-06T22:00']);
  });

  it('gives finished results the full content area and shows a failed average once', async () => {
    api.user = { uid: 7 };
    const competition = fixture('finished-ao5', {
      supervisionMode: 'self_service', startsAt: new Date(Date.now() - 3600000).toISOString(),
      endsAt: new Date(Date.now() - 1000).toISOString(),
    });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      ...smartEntry('own-finished'), device: 'ordinary', status: 'attended', resultRecordedAt: competition.endsAt,
    }] });
    api.listCompetitionResults.mockResolvedValue({ results: [{
      id: 'own-finished', displayName: '选手甲', project: '333', device: 'ordinary', rank: null, finalizedAt: null,
      attempts: Array.from({ length: 5 }, () => ({ centiseconds: null, penalty: 'DNF' })),
    }] });
    await render(competition.id);

    const finished = host.querySelector('.competition-public-finished')!;
    const board = finished.querySelector('#competition-results')!;
    const review = finished.querySelector('.competition-public-review')!;
    expect(finished.querySelector('.competition-public-aside, .competition-scoreboard-summary')).toBeNull();
    expect(board.compareDocumentPosition(review) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(board.querySelector('[data-own] .competition-scoreboard-average')?.textContent).toContain('未完成（DNF）');
    expect(board.querySelector('[data-own] .competition-scoreboard-best [aria-hidden="true"]:not(.competition-scoreboard-mobile-label)')?.textContent).toBe('—');
    expect(finished.querySelector<HTMLDetailsElement>('.competition-public-finished-information')?.open).toBe(false);
    expect(review.querySelector('details.competition-rules')?.textContent).toContain('成绩申诉');
  });

  it('allows an entrant to dispute a provisional bracket result', async () => {
    api.user = { uid: 7 };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('ended-bracket', {
      format: 'advancement', startsAt: new Date(Date.now() - 3600000).toISOString(),
      endsAt: new Date(Date.now() - 1000).toISOString(),
    }) });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      id: 'my-bracket-entry', userId: 7, displayName: '选手', project: '333', device: 'ordinary', status: 'confirmed',
      sessionId: 'session', orderId: 'order', canCheckIn: false, canRecordResult: false, resultRecordedAt: null,
    }] });
    await render('ended-bracket');
    expect(host.textContent).toContain('成绩公示');
    const form = host.querySelector<HTMLDetailsElement>('.competition-bracket-dispute details')!;
    await act(async () => {
      form.open = true;
      fill(form.querySelector('textarea')!, '小局罚时需要复核');
    });
    await act(async () => button('提交申诉').click());
    expect(api.raiseCompetitionDispute).toHaveBeenCalledWith('my-bracket-entry', '小局罚时需要复核');
    expect(form.querySelector('.competition-dispute-status')?.textContent).toBe('待处理');
    expect(host.querySelector('#competition-appeal-deadline')?.textContent).toContain('成绩定稿前');
  });

  it('recommends the nearest open competition with places when no personal session is scheduled', async () => {
    const nearest = fixture('nearest-open', { startsAt: new Date(Date.now() + 3600000).toISOString() });
    api.listOnlineCompetitions.mockResolvedValue({ competitions: [
      fixture('later-open', { startsAt: new Date(Date.now() + 7200000).toISOString() }),
      fixture('full', { startsAt: new Date(Date.now() + 1800000).toISOString(),
        projects: nearest.projects.map(project => ({ ...project, available: 0 })) }),
      nearest,
    ] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(CompetitionCenter))));
    const feature = host.querySelector('.competition-lobby-lead .my-competition-feature');
    expect(feature?.querySelector('h2')?.textContent).toBe('nearest-open');
    expect(feature?.querySelector('a.competition-primary')?.getAttribute('href')).toBe('/competitions/nearest-open');
    expect(feature?.querySelector('a.competition-primary')?.textContent).toBe('去报名');
    expect(host.querySelector('.competition-lobby-lead .weekly-lobby-card')).not.toBeNull();
  });

  it('shows the nearest personal upcoming session before public recommendations', async () => {
    api.user = { uid: 7 };
    api.listOnlineCompetitions.mockResolvedValue({ competitions: [fixture('public-open')] });
    const entry = { registrationId: 'future', competitionId: 'my-future', titleZh: '下一场比赛', titleEn: 'My upcoming',
      status: 'confirmed', device: 'ordinary', orderId: 'order', sessionStartsAt: new Date(Date.now() + 7200000).toISOString(),
      action: 'upcoming' } satisfies MyCompetitionEntry;
    api.listMyCompetitionEntries.mockResolvedValue({ entries: [entry] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(CompetitionCenter))));
    const feature = host.querySelector('.my-competition-feature');
    expect(feature?.querySelector('h2')?.textContent).toBe('下一场比赛');
    expect(feature?.querySelector('a.competition-primary')?.textContent).toBe('查看参赛安排');
  });

  it('groups pending events by order in My competitions without merging other orders', async () => {
    api.user = { uid: 7 };
    const entry = { competitionId: 'multi', titleZh: '多项目比赛', titleEn: 'Multi-event',
      status: 'reserved', device: 'ordinary', orderId: 'multi-order', sessionStartsAt: new Date().toISOString(), action: 'pay' };
    api.listMyCompetitionEntries.mockResolvedValue({ entries: [
      { ...entry, registrationId: 'one', project: '333' },
      { ...entry, registrationId: 'two', project: '222' },
      { ...entry, registrationId: 'three', project: '444', orderId: 'other-order' },
    ] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(CompetitionCenter))));
    await act(async () => button('我的比赛').click());
    const group = host.querySelector('.my-competition-group')!;
    expect(group.querySelectorAll('a[href="/platform/orders/multi-order"]')).toHaveLength(1);
    expect(group.querySelectorAll('a[href="/platform/orders/other-order"]')).toHaveLength(1);
    const row = group.querySelector('.my-competition-meta')!.textContent;
    expect(row).toContain('三阶');
    expect(row).toContain('二阶');
  });

  it('links directly to the bracket and updates a payment reservation countdown', async () => {
    vi.useFakeTimers();
    api.user = { uid: 7 };
    const start = new Date().toISOString();
    const entry = { registrationId: 'bracket-entry', competitionId: 'my-bracket', titleZh: '淘汰赛', titleEn: 'Bracket',
      status: 'confirmed', device: 'ordinary', orderId: 'order', sessionStartsAt: start, action: 'enter_bracket' } satisfies MyCompetitionEntry;
    api.listMyCompetitionEntries.mockResolvedValue({ entries: [entry, {
      ...entry, registrationId: 'pay-entry', titleZh: '待支付场次', status: 'reserved', action: 'pay',
      reservationExpiresAt: new Date(Date.now() + 65_000).toISOString(),
    }] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(CompetitionCenter))));
    expect(host.querySelector('h1')?.textContent).toBe('线上比赛');
    expect(host.querySelector('a[href="/wca/comp"], a[href="/zh/wca/comp"]')).toBeNull();
    expect(host.querySelector('a.competition-primary[href="/competitions/my-bracket#competition-bracket"]')?.textContent).toBe('进入对阵');
    await act(async () => button('我的比赛').click());
    const remaining = () => host.querySelector('.competition-reservation-remaining [aria-live="off"]')?.textContent;
    expect(remaining()).toBe('付款还剩 1:05');
    await act(async () => { vi.advanceTimersByTime(3000); });
    expect(remaining()).toBe('付款还剩 1:02');
  });

  it('keeps other urgent entries in My competitions and omits an unavailable event name in old entries', async () => {
    api.user = { uid: 7 };
    const base = { competitionId: 'mine', titleZh: '我的场次', titleEn: 'My session',
      status: 'confirmed', device: 'smart', orderId: 'order', sessionStartsAt: new Date().toISOString() } as const;
    const actions = ['pay', 'check_in', 'enter', 'enter_bracket', 'upcoming', 'results'] as const;
    api.listMyCompetitionEntries.mockResolvedValue({ entries: actions.map((action, index) => ({
      ...base, registrationId: 'own-' + index, action, ...(index === 0 ? { project: '333' } : {}),
    })) });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(CompetitionCenter))));
    const feature = host.querySelector('.my-competition-feature');
    expect(feature?.textContent).toContain('进入赛场');
    expect(feature?.textContent).toContain('智能魔方');
    expect(feature?.textContent).not.toContain('三阶');
    expect(host.querySelector('.my-competition-group')).toBeNull();
    expect(button('我的比赛')?.getAttribute('aria-expanded')).toBe('false');
    await act(async () => button('我的比赛').click());
    const otherActions = host.querySelectorAll('.my-competition-group .my-competition-row');
    expect(otherActions).toHaveLength(6);
    expect(otherActions[0]?.textContent).toContain('三阶');
    expect(otherActions[0]?.textContent).toContain('继续付款');
    expect(otherActions[1]?.textContent).toContain('进入赛场');
    expect(otherActions[5]?.textContent).toContain('查看成绩');
  });

  function smartEntry(id: string): CompetitionRegistration {
    return {
      id, userId: 7, displayName: '选手甲', project: '333', device: 'smart', status: 'confirmed',
      sessionId: 'session', sessionKind: 'self_service', orderId: 'order', canCheckIn: true,
      canRecordResult: false, resultRecordedAt: null,
    };
  }

  it('shows the Ao5 leaderboard immediately and fills it from an old API lobby snapshot', async () => {
    const competition = fixture('early-board', {
      format: 'average', isTest: true, titleZh: '测试赛 · 智能 333 Ao5 · 20:27',
    });
    const registration = smartEntry('early');
    let release!: (snapshot: Partial<CompetitionArenaSnapshot>) => void;
    api.getCompetitionArena.mockReturnValueOnce(new Promise(resolve => { release = resolve; }));

    await act(async () => root.render(createElement(CompetitionAo5Arena, { competition, registration, legacySeat: null })));
    const board = () => host.querySelector('.competition-arena-desktop-board')!;
    expect(board().querySelector('[data-own]')?.textContent).toContain('待检录');
    expect(host.querySelector('.competition-arena-brand strong')?.textContent).toBe('测试赛（智能 333 Ao5，20:27）');
    expect(host.querySelector('.competition-arena-brand .competition-state')?.textContent).toBe('Ao5');
    expect(button('专注模式')).toBeTruthy();
    expect(host.querySelector('.competition-arena-board-toggle summary')).not.toBeNull();

    await act(async () => release({
      serverNow: new Date().toISOString(), checkedIn: false, seated: false, players: [],
      waitingForStart: true, sessionStartsAt: new Date(Date.now() + 60_000).toISOString(),
      readyCount: 1, totalEntrants: 3, lobbyPlayers: [
        { id: registration.id, name: registration.displayName, checkedIn: false, ready: false },
        { id: 'ready', name: 'Ready Cuber', checkedIn: true, ready: true, wcaId: '2024TEST01', countryCode: 'CN' },
        { id: 'checked', name: 'Checked Cuber', checkedIn: true, ready: false },
      ],
    }));
    expect(board().querySelectorAll('tbody tr')).toHaveLength(3);
    expect(board().querySelector('header strong')?.textContent).toBe('本场进度');
    expect(host.querySelector('.competition-arena-brand .competition-state')?.textContent).toBe('第 1 把（共 5 把）');
    expect(board().querySelector('[data-own]')?.textContent).toContain('待检录');
    expect(board().querySelector('[data-player="ready"]')?.textContent).toContain('已就绪');
    expect(board().querySelector('[data-player="ready"] .country-flag')).not.toBeNull();
    expect(board().querySelector('[data-player="checked"]')?.textContent).toContain('已检录');
    expect(host.querySelector('.competition-arena-lobby ul')).toBeNull();
    expect(button('专注模式')).toBeTruthy();
  });

  it('renders move count and TPS with the timer readout during a smart-cube solve', async () => {
    vi.useFakeTimers({ toFake: ['performance', 'requestAnimationFrame', 'cancelAnimationFrame'] });
    const competition = fixture('live-metrics', { format: 'average' });
    const start = new Date(Date.now() - 15_000).toISOString();
    const solveAt = new Date(Date.now() - 11_700).toISOString();
    const registration = { ...smartEntry('live-entry'), checkedInAt: start };
    cubeFixture.connected = true;
    cubeFixture.moves = 7;
    cubeFixture.phase = { kind: 'running', at: performance.now() - 11_700, inspectionMs: 3300 };
    api.getCompetitionArena.mockResolvedValue({
      serverNow: new Date().toISOString(), checkedIn: true, seated: true, completed: false,
      roomId: 'live-room', roundNumber: 1, startsAt: start, scramble: 'R U', inspectAt: start, solveAt, players: [],
    });
    await act(async () => root.render(createElement(CompetitionAo5Arena, { competition, registration, legacySeat: null })));

    const metrics = () => host.querySelector('.timer-live-move-metrics');
    await act(async () => { vi.advanceTimersByTime(32); });
    expect(metrics()).not.toBeNull();
    expect([...metrics()!.children].map(node => node.textContent)).toEqual(['7 步', expect.stringMatching(/^\d+\.\d{2} TPS$/)]);
    expect(metrics()?.textContent).not.toContain('STM');
  });

  it('allows long external Ao5 attempts and explains invalid times before submission', async () => {
    const competition = fixture('long-ao5', { format: 'average', supervisionMode: 'self_service' });
    const start = new Date(Date.now() - 180_000).toISOString();
    const registration = { ...smartEntry('long-entry'), device: 'ordinary' as const, checkedInAt: start };
    api.getCompetitionArena.mockResolvedValue({
      serverNow: new Date().toISOString(), checkedIn: true, seated: true, completed: false,
      roomId: 'live-room', roundNumber: 1, startsAt: start, scramble: 'R', players: [],
    });
    await act(async () => root.render(createElement(CompetitionAo5Arena, { competition, registration, legacySeat: null })));
    await act(async () => select(host.querySelector<HTMLSelectElement>('select[aria-label="计时方式"]')!, 'external'));
    const score = host.querySelector<HTMLInputElement>('.competition-score-form input')!;
    for (const value of ['0', '86400.01', '120.123']) {
      await act(async () => fill(score, value));
      expect(button('提交成绩').disabled).toBe(true);
      expect(host.querySelector('.competition-score-form [role=status]')?.textContent).toContain('86400');
    }
    await act(async () => fill(score, '150.03'));
    expect(host.querySelector('.competition-score-form [role=status]')).toBeNull();
    await act(async () => button('提交成绩').click());
    expect(api.completeCompetitionSelfAttempt).toHaveBeenCalledWith('long-entry', 1, {
      centiseconds: 15003, penalty: 'none',
    }, expect.any(String));
  });

  it('opens the first Ao5 replay after the forward and inverse gesture, with confirmation before abandoning', async () => {
    const competition = fixture('instant-replay', { format: 'average' });
    const start = new Date(Date.now() - 15_000).toISOString();
    const registration = { ...smartEntry('live-entry'), checkedInAt: start };
    cubeFixture.phase = { kind: 'running', at: performance.now(), inspectionMs: 0 };
    api.getCompetitionArena.mockResolvedValue({
      serverNow: new Date().toISOString(), checkedIn: true, seated: true, completed: false,
      roomId: 'live-room', roundNumber: 1, startsAt: start, scramble: 'R', inspectAt: start, solveAt: start, players: [],
    });
    await act(async () => root.render(createElement(CompetitionAo5Arena, { competition, registration, legacySeat: null })));

    await act(async () => button('放弃本把（DNF）').click());
    await act(async () => button('继续复原').click());
    expect(cubeFixture.abandon).not.toHaveBeenCalled();
    await act(async () => button('放弃本把（DNF）').click());
    await act(async () => button('确认放弃（DNF）').click());
    expect(cubeFixture.abandon).toHaveBeenCalledOnce();
    await act(async () => {
      cubeFixture.phase = { kind: 'finished', at: performance.now(), durationMs: 500, reason: 'abandoned' };
      cubeFixture.recentReplay = { number: 1, solve: {
        id: 'first-attempt', event: '333', scramble: 'R', timeMs: 500, penalty: 'DNF', ts: Date.now(), moves: [{ m: 'U', ts: 500 }],
      } };
      publishCubeState(true, SOLVED_SMART_CUBE_FACELETS);
    });
    expect(document.querySelector('.timer-solve-detail-modal--bounded')).toBeNull();
    let facelets = SOLVED_SMART_CUBE_FACELETS;
    await act(async () => {
      facelets = publishReplayTurns(['B', "B'", 'D', 'F', "D'", "F'"], 100);
    });
    expect(document.querySelector('.timer-solve-detail-modal--bounded')).toBeNull();
    await act(async () => {
      publishReplayTurns(['F', 'D', "F'", "D'"], 700, facelets);
    });
    await vi.waitFor(() => expect(document.querySelector('.timer-solve-detail-modal--bounded [data-shared-reconstruct-report]')).not.toBeNull());
    expect(document.querySelector('.timer-solve-detail-modal--bounded h2')?.textContent).toBe('第 1 把复盘');
    expect(document.querySelector('.timer-solve-detail-modal--bounded [data-replay-countdown]')?.textContent).toContain('等待本轮完赛');
    expect(document.querySelector('.timer-solve-detail-modal--bounded .timer-solve-detail-full-head')?.textContent).not.toContain('用这条打乱');
    expect(host.querySelector('.competition-arena-dock .competition-replay-button')).not.toBeNull();
    expect(api.getCompetitionAttemptReplay).not.toHaveBeenCalled();
    expect(host.textContent).not.toContain('五把完成');
  });

  it('remembers the collapsed guide between Ao5 and the duel arena and allows opening it again', async () => {
    api.user = { uid: 111 };
    const oldGuideKey = 'cuberoot:competition:gesture-guide:competition:111';
    const guideKey = 'cuberoot:competition:gesture-guide:v2:competition:111';
    localStorage.setItem(oldGuideKey, '1');
    localStorage.removeItem(guideKey);
    const competition = fixture('gesture-guide', { supervisionMode: 'self_service' });
    const registration = smartEntry('seat');
    api.getCompetitionArena.mockResolvedValue({
      serverNow: new Date().toISOString(), checkedIn: true, seated: true, players: [],
      roundNumber: 1, startsAt: null, scramble: null,
    });
    await act(async () => root.render(createElement(CompetitionAo5Arena, { competition, registration, legacySeat: null })));
    const panel = () => document.getElementById(button('手势说明').getAttribute('aria-controls')!);
    expect(button('手势说明').getAttribute('aria-expanded')).toBe('true');
    expect(Array.from(panel()?.querySelectorAll('code') ?? [], code => code.textContent)).toEqual(["R U R' U'", "U R U' R'"]);
    await act(async () => button('手势说明').click());
    expect(panel()?.getAttribute('aria-hidden')).toBe('true');
    api.getCompetitionDuel.mockResolvedValue({
      id: 'match', eventId: competition.id, project: '333', device: 'smart', registrationId: registration.id,
      status: 'ready', gameNumber: 1, ownName: '甲', opponentName: '乙', ownScore: 0, opponentScore: 0,
      serverNow: new Date().toISOString(), canPlay: true, checkedIn: true, ownReady: true, startAt: null, scramble: null,
    });
    await act(async () => root.render(createElement(CompetitionDuelArena, { competition, id: 'match', onNextMatch: () => {} })));
    expect(host.querySelector('.competition-arena-score')).not.toBeNull();
    expect(button('手势说明').getAttribute('aria-expanded')).toBe('false');
    await act(async () => button('手势说明').click());
    expect(panel()?.getAttribute('aria-hidden')).toBe('false');
    localStorage.removeItem(guideKey);
    localStorage.removeItem(oldGuideKey);
  });

  it.each(['after-report', 'before-report', 'after-countdown'] as const)('advances Weekly Arena while replay is open (%s)', async advanceMode => {
    const early = advanceMode === 'before-report';
    const automatic = advanceMode === 'after-countdown';
    if (automatic) vi.useFakeTimers();
    api.user = { uid: early ? 109 : 110, wcaId: '' };
    const now = new Date();
    const serverNow = now.toISOString();
    const weekKey = currentUtcWeekKey(now);
    const weekDates = utcWeekWindow(weekKey)!;
    const current = { weekKey, status: 'active', startsAt: weekDates.startsAt.toISOString(), endsAt: weekDates.endsAt.toISOString() };
    const first: WeeklyArenaActiveAttempt = {
      attemptId: 'weekly-first', attemptNumber: 1, scramble: 'R U', issuedAt: serverNow, inspectAt: null, solveAt: null, phase: 'scrambling',
    };
    const second: WeeklyArenaActiveAttempt = {
      ...first, attemptId: 'weekly-second', attemptNumber: 2, scramble: 'L F D',
    };
    const me: WeeklyArenaMe = {
      serverNow, entry: null, rank: null, prevCompetitor: null, top20Attempts: [], recentAttempts: [], activeAttempt: first,
      locationStatus: { countryIso2: null, regionCode: null, locked: false, canSyncFromProfile: false },
    };
    const attempt = { attemptId: first.attemptId, attemptNumber: 1, centiseconds: 50,
      penalty: 'none' as const, effectiveCs: 50, recordedAt: serverNow, hasReplay: true };
    const result: WeeklyArenaResult = {
      attempt, enteredTop20: false, replacedCs: null, deltaMeanCs: null, rank: null, rankDelta: null,
      me: { ...me, recentAttempts: [attempt], activeAttempt: second },
    };
    weeklyApi.getWeeklyArenaMeta.mockReset().mockResolvedValue({ current, serverNow, history: [], projects: WEEKLY_ARENA_SMART_PROJECTS });
    weeklyApi.getWeeklyArenaLeaderboard.mockReset().mockResolvedValue({ season: current, rows: [], totalQualified: 0 });
    weeklyApi.getWeeklyArenaMe.mockReset().mockResolvedValue(me);
    weeklyApi.nextWeeklyArenaAttempt.mockReset();
    const response = Promise.withResolvers<WeeklyArenaResult>();
    weeklyApi.submitWeeklyArenaDevice.mockReset().mockReturnValue(response.promise);

    await act(async () => root.render(createElement(NuqsTestingAdapter, { hasMemory: true, children: createElement(WeeklyArena) })));
    const guide = () => host.querySelector('.weekly-stage-play > .competition-gesture-guide');
    await vi.waitFor(() => expect(guide()).not.toBeNull());
    expect(button('手势说明').getAttribute('aria-expanded')).toBe('false');
    await act(async () => button('手势说明').click());
    expect(button('手势说明').getAttribute('aria-expanded')).toBe('true');
    expect(guide()?.textContent).toContain('转 90° 再转回来');
    await act(async () => button('手势说明').click());
    await act(async () => publishCubeState(true, SOLVED_SMART_CUBE_FACELETS));
    await vi.waitFor(() => expect(cubeFixture.transport).toBeDefined());
    await act(async () => {
      cubeFixture.phase = { kind: 'finished', at: performance.now(), durationMs: 500 };
      cubeFixture.recap = { id: first.attemptId, event: '333', scramble: first.scramble, timeMs: 500, ts: +now,
        penalty: 'ok', moves: [{ m: "U'", ts: 500 }] };
      publishCubeState(true, SOLVED_SMART_CUBE_FACELETS);
    });
    const report = cubeFixture.transport!.report({
      runId: 'run', serverIssuedAt: serverNow, scramble: first.scramble, startFacelets: SOLVED_SMART_CUBE_FACELETS,
      endFacelets: SOLVED_SMART_CUBE_FACELETS, deviceBrand: 'gan', deviceName: 'GAN 16 test', disconnected: false,
      inspectionMs: 0, durationMs: 500, moves: [{ move: "U'", elapsedMs: 500 }],
    }, 'report');
    const finishReport = () => act(async () => { response.resolve(result); await report; });
    if (!early) {
      await finishReport();
      expect(host.querySelector('.competition-arena-countdown')).not.toBeNull();
    }

    await act(async () => {
      const unsolved = cubeMove(SOLVED_SMART_CUBE_FACELETS, 'F');
      publishReplayTurns(['U', "U'"], 100, unsolved);
    });
    expect(document.querySelector('.timer-solve-detail-modal--bounded')).toBeNull();
    if (!early) expect(host.querySelector('.competition-arena-countdown')).not.toBeNull();
    await act(async () => {
      const unsolved = cubeMove(SOLVED_SMART_CUBE_FACELETS, 'F');
      publishReplayTurns(["F'", 'U', 'B', "U'", "B'", 'B', 'U', "B'", "U'"], 300, unsolved);
    });
    const replayModal = () => document.querySelector('.timer-solve-detail-modal--bounded');
    await vi.waitFor(() => expect(replayModal()?.querySelector('h2')?.textContent).toBe('第 1 把复盘'));
    const originalDialog = replayModal();
    if (automatic) {
      await act(async () => { await vi.advanceTimersByTimeAsync(COMPETITION_INTERMISSION_MS + 1); });
      await act(async () => { await vi.advanceTimersByTimeAsync(200); });
      expect(host.querySelector('.competition-scramble-queue')?.textContent).toBe('LFD');
      expect(replayModal()).toBe(originalDialog);
      expect(replayModal()?.querySelector('[data-replay-countdown]')?.textContent).toBe('下一把打乱已就绪');
      const close = originalDialog?.querySelector<HTMLButtonElement>('button[aria-label="关闭"]');
      expect(close).not.toBeNull();
      await act(async () => close!.click());
      await act(async () => { await vi.advanceTimersByTimeAsync(160); });
    } else {
      await act(async () => {
        publishReplayTurns(["L'", 'L'], 1200);
      });
    }
    if (early) {
      expect(host.querySelector('.competition-arena-scramble')).toBeNull();
      await finishReport();
    }
    expect(host.querySelector('.competition-arena-countdown')).toBeNull();
    expect(host.querySelector('.competition-scramble-queue')?.textContent).toBe('LFD');
    await vi.waitFor(() => expect(document.querySelector('.timer-solve-detail-modal--bounded')).toBeNull());
    expect(button('手势说明').getAttribute('aria-expanded')).toBe('false');
    expect(weeklyApi.nextWeeklyArenaAttempt).not.toHaveBeenCalled();
    expect(weeklyApi.submitWeeklyArenaDevice).toHaveBeenCalledOnce();
  });

  it('issues a new Weekly Arena scramble after abandoning a retained attempt', async () => {
    api.user = { uid: 112, wcaId: '' };
    const now = new Date();
    const serverNow = now.toISOString();
    const weekKey = currentUtcWeekKey(now);
    const weekDates = utcWeekWindow(weekKey)!;
    const current = { weekKey, status: 'active', startsAt: weekDates.startsAt.toISOString(), endsAt: weekDates.endsAt.toISOString() };
    const first: WeeklyArenaActiveAttempt = {
      attemptId: 'weekly-retained', attemptNumber: 1, scramble: 'R U', issuedAt: serverNow, inspectAt: serverNow,
      solveAt: null, phase: 'inspecting',
    };
    const me: WeeklyArenaMe = {
      serverNow, entry: null, rank: null, prevCompetitor: null, top20Attempts: [], recentAttempts: [], activeAttempt: first,
      locationStatus: { countryIso2: null, regionCode: null, locked: false, canSyncFromProfile: false },
    };
    const attempt = { attemptId: first.attemptId, attemptNumber: 1, centiseconds: null, dnfReason: 'abandoned' as const,
      penalty: 'DNF' as const, effectiveCs: null, recordedAt: serverNow, hasReplay: false };
    const result: WeeklyArenaResult = {
      attempt, enteredTop20: false, replacedCs: null, deltaMeanCs: null, rank: null, rankDelta: null,
      me: { ...me, recentAttempts: [attempt], activeAttempt: null },
    };
    const second: WeeklyArenaActiveAttempt = {
      ...first, attemptId: 'weekly-next', attemptNumber: 2, scramble: 'L F D', inspectAt: null, phase: 'scrambling',
    };
    weeklyApi.getWeeklyArenaMeta.mockResolvedValue({ current, serverNow, history: [], projects: WEEKLY_ARENA_SMART_PROJECTS });
    weeklyApi.getWeeklyArenaLeaderboard.mockReset().mockResolvedValue({ season: current, rows: [], totalQualified: 0 });
    weeklyApi.getWeeklyArenaMe.mockReset().mockResolvedValue(me);
    weeklyApi.setWeeklyArenaPhase.mockReset().mockResolvedValue(result);
    weeklyApi.nextWeeklyArenaAttempt.mockReset().mockResolvedValue({ activeAttempt: second, serverNow });

    cubeFixture.interrupted = true;
    cubeFixture.phase = { kind: 'finished', at: performance.now(), durationMs: 0 };
    publishCubeState(true, SOLVED_SMART_CUBE_FACELETS);
    await act(async () => root.render(createElement(NuqsTestingAdapter, { hasMemory: true, children: createElement(WeeklyArena) })));
    expect(host.querySelector('.competition-arena-time')?.textContent).toBe('0.00');
    const abandon = button('结束本把');
    expect(abandon).not.toBeNull();
    await act(async () => abandon.click());
    await vi.waitFor(() => expect(host.querySelector('.competition-scramble-queue')?.textContent).toBe('LFD'));
    expect(weeklyApi.setWeeklyArenaPhase).toHaveBeenCalledExactlyOnceWith(weekKey, expect.anything(), first.attemptId, 'abandoned', expect.any(String));
    expect(weeklyApi.nextWeeklyArenaAttempt).toHaveBeenCalledOnce();
  });

  it('settles an ordinary supervised solve as DNF without waiting for the supervisor', async () => {
    const competition = fixture('ordinary-dnf', { format: 'average' });
    const start = new Date(Date.now() - 3000).toISOString();
    const registration = { ...smartEntry('ordinary'), device: 'ordinary' as const, sessionKind: 'supervised' as const, checkedInAt: start };
    api.getCompetitionArena.mockResolvedValue({
      serverNow: new Date().toISOString(), checkedIn: true, seated: true, completed: false,
      roomId: 'room', roundNumber: 1, startsAt: start, scramble: 'R', inspectAt: null, solveAt: null, players: [],
    });
    await act(async () => root.render(createElement(CompetitionAo5Arena, { competition, registration, legacySeat: null })));
    api.setCompetitionArenaPhase.mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error('Unreachable')).mockResolvedValueOnce({ dnfReason: 'abandoned' });
    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="长按计时区准备起表"]')!.click());
    await act(async () => button('放弃本把（DNF）').click());
    await act(async () => button('确认放弃（DNF）').click());
    expect(api.setCompetitionArenaPhase.mock.calls.map(([, , phase]) => phase)).toEqual(['solving', 'abandoned']);
    expect(api.completeCompetitionSelfAttempt).not.toHaveBeenCalled();
    expect(host.querySelector('.competition-duel-clock')?.textContent).toBe('DNF');
    await act(async () => button('重试提交').click());
    expect(api.setCompetitionArenaPhase.mock.calls.at(-1)).toEqual(api.setCompetitionArenaPhase.mock.calls.at(-2));
  });

  it('releases the Ao5 scramble before pairing and checks in automatically after one connection', async () => {
    api.user = { uid: 7 };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('late-check-in', { format: 'average' }) });
    const entry = smartEntry('late');
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [entry] });
    let checkedIn = false;
    const startsAt = new Date(Date.now() - 20_000).toISOString();
    api.getCompetitionArena.mockImplementation(async () => ({
      serverNow: new Date().toISOString(), checkedIn, seated: true, completed: false,
      roomId: 'already-open-room', roundNumber: 1,
      startsAt, scramble: 'R U F2',
      inspectAt: null, solveAt: null, credentials: null,
      waitingForStart: false, sessionStartsAt: startsAt,
      players: [{ id: 'peer', name: 'Zoe', wcaId: null, countryCode: null, attempts: [
        { attemptNumber: 1, centiseconds: 1021, penalty: 'none', inspectAt: null, solveAt: null, dnfReason: null, replay: false },
      ] }],
    }));
    api.checkInCompetition.mockImplementation(async () => { checkedIn = true; });
    const draw = () => createElement(NuqsTestingAdapter, {
      hasMemory: true, children: createElement(OnlineCompetitions, { id: 'late-check-in' }),
    });

    await act(async () => root.render(draw()));
    await act(async () => button('进入赛场').click());
    await act(async () => { await vi.waitFor(() => expect(host.textContent).toContain('连接魔方并检录')); });
    expect(api.checkInCompetition).not.toHaveBeenCalled();
    expect(api.readyCompetitionArena).not.toHaveBeenCalled();
    expect(host.querySelector('.competition-arena-scramble')).not.toBeNull();
    const board = host.querySelector('.competition-arena-desktop-board');
    expect(board?.querySelector('tbody tr')?.textContent).toContain('Zoe');
    expect(board?.querySelector('[data-player="peer"]')?.textContent).toContain('10.21');
    expect(board?.querySelector('[data-own]')?.textContent).toContain('待检录');
    await act(async () => button('连接魔方并检录').click());
    expect(cubeFixture.connect).toHaveBeenCalledOnce();

    await act(async () => publishCubeState(true, 'U'.repeat(54)));
    expect(api.checkInCompetition).not.toHaveBeenCalled();

    await act(async () => publishCubeState(true, SOLVED_SMART_CUBE_FACELETS));
    expect(api.checkInCompetition).toHaveBeenCalledExactlyOnceWith('late', {
      deviceBrand: 'gan', deviceName: 'GAN 16 test', facelets: SOLVED_SMART_CUBE_FACELETS,
    }, expect.any(String));
    expect(api.readyCompetitionArena).not.toHaveBeenCalled();
    expect((host.querySelector('.competition-arena-scramble')?.textContent ?? '').replace(/\s+/g, '')).toContain('RUF2');
    expect(cubeFixture.mounted).toHaveBeenCalledOnce();
    expect(cubeFixture.unmounted).not.toHaveBeenCalled();
  });

  it('requires smart equipment for a self-service duel even with a legacy standard ticket', async () => {
    api.user = { uid: 7 };
    const competition = fixture('smart-only-duel', { format: 'advancement', supervisionMode: 'self_service' });
    competition.projects.push({ ...competition.projects[0], id: 'smart', device: 'smart' });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    await render(competition.id);
    const [ordinary, smart] = host.querySelectorAll<HTMLButtonElement>('.competition-project');
    expect(ordinary.disabled).toBe(true);
    expect(smart.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('.competition-registration-times')?.textContent).toContain('双方须同时在线');
    expect(host.querySelector('.competition-registration-times')?.textContent).not.toContain('摄像头');
    await reviewRegistration();
    expect(host.querySelectorAll('.competition-project')).toHaveLength(1);
    expect(host.querySelector('.competition-project')?.textContent).toContain('智能魔方');
  });

  it('checks in before a duel exists and keeps the connected cube when the match becomes available', async () => {
    api.user = { uid: 7 };
    const competition = fixture('duel-check-in', { format: 'advancement' });
    const entry = smartEntry('duelist');
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [entry] });
    api.getCompetitionBrackets.mockResolvedValue({ generated: false, matches: [], standings: [] });

    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      hasMemory: true, children: createElement(OnlineCompetitions, { id: competition.id }),
    })));
    await act(async () => button('进入赛场').click());
    await act(async () => { await vi.waitFor(() => expect(host.textContent).toContain('等待检录')); });
    await act(async () => button('连接魔方并检录').click());
    expect(cubeFixture.connect).toHaveBeenCalledOnce();
    expect(api.checkInCompetition).not.toHaveBeenCalled();

    let finishCheckIn!: () => void;
    api.checkInCompetition.mockImplementation(() => new Promise<void>(resolve => { finishCheckIn = resolve; }));
    await act(async () => publishCubeState(true, SOLVED_SMART_CUBE_FACELETS));
    expect(api.checkInCompetition).toHaveBeenCalledExactlyOnceWith('duelist', {
      deviceBrand: 'gan', deviceName: 'GAN 16 test', facelets: SOLVED_SMART_CUBE_FACELETS,
    }, expect.any(String));
    expect(api.readyCompetitionDuel).not.toHaveBeenCalled();

    api.getCompetitionBrackets.mockResolvedValue({ generated: true, standings: [], matches: [
      { id: 'match', ticketId: 'ticket', project: '333', device: 'smart', status: 'ready', playerA: entry.id, playerB: 'other' },
    ] });
    api.getCompetitionDuel.mockResolvedValue({
      id: 'match', eventId: competition.id, project: '333', device: 'smart', registrationId: entry.id,
      status: 'ready', gameNumber: 1, ownName: '甲', opponentName: '乙', ownScore: 0, opponentScore: 0,
      supervisionMode: 'self_service', serverNow: new Date().toISOString(), canPlay: true, checkedIn: true,
      ownReady: false, startAt: null, scramble: null,
    });
    await act(async () => finishCheckIn());
    expect(api.readyCompetitionDuel).toHaveBeenCalledExactlyOnceWith('match', 1, expect.any(String));
    expect(cubeFixture.connect).toHaveBeenCalledOnce();
    expect(cubeFixture.mounted).toHaveBeenCalledOnce();
    expect(cubeFixture.unmounted).not.toHaveBeenCalled();
  });

  it.each(['ordinary', 'smart'] as const)('enters a %s in-person test duel without an online check-in', async device => {
    api.user = { uid: 7 };
    const competition = fixture('local-test', {
      isTest: true, format: 'advancement', supervisionMode: 'offline',
      startsAt: new Date(Date.now() - 60_000).toISOString(),
    });
    const entry = { ...smartEntry('local-entry'), device, sessionKind: 'offline', canCheckIn: false };
    api.getOnlineCompetition.mockResolvedValue({ competition });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [entry] });
    api.getCompetitionBrackets.mockResolvedValue({ generated: true, standings: [], matches: [{
      id: 'local-match', ticketId: 'ticket', side: 'winners', round: 1, number: 1, bestOf: 3,
      project: '333', device, status: 'ready', playerA: entry.id, playerB: 'other',
    }] });
    api.getCompetitionDuel.mockResolvedValue({
      id: 'local-match', eventId: competition.id, project: '333', device, registrationId: entry.id,
      status: 'ready', gameNumber: 1, ownName: '甲', opponentName: '乙', ownScore: 0, opponentScore: 0,
      supervisionMode: 'offline', serverNow: new Date().toISOString(), canPlay: true, checkedIn: false,
      ownReady: false, startAt: null, scramble: null,
    });
    await render(competition.id);
    await act(async () => button('进入对战席').click());
    await vi.waitFor(() => expect(api.getCompetitionDuel).toHaveBeenCalled());
    if (device === 'smart') {
      expect(api.readyCompetitionDuel).not.toHaveBeenCalled();
      await act(async () => publishCubeState(true, SOLVED_SMART_CUBE_FACELETS));
    }
    await vi.waitFor(() => expect(api.readyCompetitionDuel).toHaveBeenCalledExactlyOnceWith('local-match', 1, expect.any(String)));
    expect(api.checkInCompetition).not.toHaveBeenCalled();
  });

  it('keeps the last game score visible when the active duel advances', async () => {
    api.user = { uid: 7 };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('duel', {
      format: 'advancement', startsAt: new Date(Date.now() - 60_000).toISOString(),
    }) });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      id: 'entrant-a', userId: 7, displayName: '选手甲', project: '333', device: 'ordinary', sessionKind: 'offline',
      status: 'confirmed', sessionId: 'session', orderId: 'order', canCheckIn: false, canRecordResult: false, resultRecordedAt: null,
    }] });
    api.getCompetitionBrackets.mockResolvedValue({ generated: true, standings: [], matches: [{
      id: 'match-a', ticketId: 'ticket', project: '333', device: 'ordinary', status: 'ready', playerA: 'entrant-a', playerB: 'entrant-b',
    }] });
    api.getCompetitionDuel.mockReset().mockResolvedValue({
      id: 'match-a', eventId: 'duel', project: '333', status: 'ready', supervisionMode: 'offline', device: 'ordinary', gameNumber: 2, ownName: '选手甲', opponentName: '选手乙',
      ownScore: 1, opponentScore: 0, serverNow: new Date().toISOString(), canPlay: true, startAt: new Date(Date.now() + 3000).toISOString(),
      scramble: null, ownReady: true, opponentReady: true, activeGame: null,
      lastGame: { gameNumber: 1, ownResult: { centiseconds: 1000, penalty: '+2' }, opponentResult: { centiseconds: null, penalty: 'DNF' }, winner: 'own' },
    });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null,
      createElement(CompetitionDuelArena, { onNextMatch: vi.fn(), id: 'match-a', competition: fixture('duel') }))));
    expect(host.querySelector('.competition-stage-center .competition-arena-time')?.textContent).toBe('12.00');
    expect(host.querySelector('.competition-stage-center .competition-arena-phase-note')?.textContent).toBe('+2');
    expect(host.querySelector('.competition-opponent-strip')?.textContent).toContain('DNF');
    expect(host.querySelector('.competition-duel-intermission')?.textContent).toBe('本局获胜');
    expect(host.querySelector('.competition-duel-games')).toBeNull();
    expect(host.querySelector('.competition-arena-hud')?.textContent).toContain('第 1 局');
  });

  it('keeps both smart-cube metrics visible and opens the replay during the duel intermission', async () => {
    const competition = fixture('smart-duel');
    api.getCompetitionDuel.mockResolvedValue({
      id: 'match', eventId: competition.id, project: '333', device: 'smart', status: 'in_progress',
      gameNumber: 2, ownName: '选手甲', opponentName: '选手乙', ownScore: 1, opponentScore: 0,
      supervisionMode: 'self_service', serverNow: new Date().toISOString(), checkedIn: true,
      startAt: new Date(Date.now() + 7000).toISOString(), scramble: null,
      lastGame: { gameNumber: 1, winner: 'own',
        ownResult: { centiseconds: 381, penalty: 'none' }, ownMetrics: { moveCount: 28, durationMs: 3810 },
        opponentResult: { centiseconds: 248, penalty: '+2' }, opponentMetrics: { moveCount: 28, durationMs: 2484 },
      },
    });
    api.getCompetitionDuelReplay.mockResolvedValue({ own: {
      scramble: 'R U', durationMs: 3810, moves: [{ move: "U'", elapsedMs: 3810 }],
    }, opponent: null });
    publishCubeState(true, SOLVED_SMART_CUBE_FACELETS);
    await act(async () => root.render(createElement(CompetitionDuelArena, { onNextMatch: vi.fn(), id: 'match', competition })));

    const metrics = (seat: string) => Array.from(
      host.querySelectorAll(`.competition-arena-seat--${seat} .timer-live-move-metrics span`),
      item => item.textContent,
    );
    expect(metrics('own')).toEqual(['28 步', '7.35 TPS']);
    expect(metrics('opponent')).toEqual(['28 步', '11.27 TPS']);
    expect(host.querySelector('.competition-arena-seat--opponent .competition-arena-time')?.textContent).toBe('4.48');
    expect(host.querySelector('.competition-arena-seat--opponent .competition-arena-phase-note')?.textContent).toBe('+2');
    expect(host.querySelector('.competition-duel-intermission')?.textContent).toBe('胜负差 −0.67');
    expect(host.querySelector('.competition-stage-dock .competition-duel-games')).toBeNull();
    await act(async () => { publishReplayTurns(['F', "F'"], 100); });
    expect(document.querySelector('.timer-solve-detail-modal--bounded')).toBeNull();
    await act(async () => { publishReplayTurns(['F', 'D', "F'", "D'", 'D', 'F', "D'", "F'"], 300); });
    await vi.waitFor(() => expect(document.querySelector('.timer-solve-detail-modal--bounded h2')?.textContent).toBe('第 1 局复盘'));
  });

  it('updates a finished match report from waiting to an actionable next seat', async () => {
    vi.useFakeTimers();
    const onNextMatch = vi.fn();
    const competition = fixture('duel');
    const nextStep = { outcome: 'dropped_to_losers', nextMatchId: 'lower',
      nextMatchSide: 'losers', nextMatchRound: 1, nextMatchStatus: 'pending', nextOpponentName: null };
    const snapshot = {
      id: 'match', eventId: competition.id, project: '333', device: 'ordinary', status: 'completed',
      gameNumber: 3, bracketSide: 'winners', bracketRound: 1, ownName: 'Alice', opponentName: 'Bob',
      ownScore: 0, opponentScore: 2, serverNow: new Date().toISOString(), nextStep,
    };
    api.getCompetitionDuel.mockResolvedValue(snapshot);
    await act(async () => root.render(createElement(CompetitionDuelArena, { onNextMatch, id: 'match', competition })));
    expect(host.querySelector('.competition-arena-hud')?.textContent).toContain('本场结束');
    expect(host.querySelector('.competition-duel-result h1')?.textContent).toBe('本场落败');
    expect(button('完赛证书')).toBeUndefined();
    expect(host.querySelector('.competition-duel-report .competition-passport')?.textContent).toContain('等待败者组第 1 轮对手产生');
    api.getCompetitionDuel.mockResolvedValue({ ...snapshot, nextStep: { ...nextStep, nextMatchStatus: 'ready' } });
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    await act(async () => button('进入对战席').click());
    expect(onNextMatch).toHaveBeenCalledExactlyOnceWith('lower');
  });

  it('checks in from the live camera and retries a server rejection before the supervisor joins', async () => {
    const competition = fixture('supervised');
    const registration = {
      ...smartEntry('seat'), device: 'ordinary' as const, sessionKind: 'supervised' as const,
      checkedInAt: null, canCheckIn: true,
    };
    api.getCompetitionArena.mockResolvedValue({
      serverNow: new Date().toISOString(), checkedIn: false, seated: false, completed: false,
      roomId: null, roundNumber: null, startsAt: null, scramble: null, players: [],
    });
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    api.checkInCompetition.mockRejectedValueOnce(new Error('Turn on your camera in the arena to check in')).mockResolvedValueOnce(undefined);
    await act(async () => root.render(createElement(CompetitionAo5Arena, { competition, registration, legacySeat: null })));
    await vi.waitFor(() => expect(button('Join video')).toBeTruthy());
    expect(host.querySelector('.competition-video-window')?.contains(button('Join video'))).toBe(true);
    await act(async () => { button('Join video').click(); });
    expect(host.textContent).toContain('点「我的取景」开启摄像头。');
    await act(async () => { button('Camera on').click(); });
    expect(api.checkInCompetition).toHaveBeenCalledExactlyOnceWith('seat', { cameraReady: true }, expect.any(String));
    expect(host.querySelector('.competition-arena-support [role="status"]')).not.toBeNull();
    await act(async () => vi.advanceTimersByTimeAsync(2500));
    expect(api.checkInCompetition).toHaveBeenCalledTimes(2);
    expect(api.checkInCompetition.mock.calls[0]).toEqual(api.checkInCompetition.mock.calls[1]);
    expect(api.readyCompetitionArena).not.toHaveBeenCalled();
    expect(host.querySelector('.competition-video-window-header')).toBeNull();
    expect(host.querySelector('.competition-video-window')?.contains(button('Join video'))).toBe(true);
  });

  it.each(['Ao5', 'duel'] as const)('hides the %s reset when the server is inspecting but local guidance is still scrambling', async arena => {
    const competition = fixture('reset-gate', { supervisionMode: 'self_service' });
    const registration = { ...smartEntry('seat'), checkedInAt: competition.startsAt, canCheckIn: false };
    const now = new Date();
    const start = new Date(now.getTime() - 2000).toISOString();
    let inspectAt: string | null = null;
    api.getCompetitionArena.mockImplementation(async () => ({
      serverNow: now.toISOString(), checkedIn: true, seated: true, players: [], roundNumber: 1,
      startsAt: start, scramble: 'R U', inspectAt,
    }));
    api.getCompetitionDuel.mockImplementation(async () => ({
      id: 'match', eventId: competition.id, project: '333', device: 'smart', registrationId: registration.id,
      status: 'in_progress', gameNumber: 1, ownName: '甲', opponentName: '乙', ownScore: 0, opponentScore: 0,
      serverNow: now.toISOString(), canPlay: true, checkedIn: true, ownReady: true,
      startAt: start, scramble: 'R U', activeGame: { inspectAt },
    }));
    cubeFixture.deviceOpen = true;
    cubeFixture.phase = { kind: 'scrambling', at: 0 };
    publishCubeState(true, SOLVED_SMART_CUBE_FACELETS);
    await import('@/components/BluetoothModal');
    await act(async () => root.render(arena === 'Ao5'
      ? createElement(CompetitionAo5Arena, { competition, registration, legacySeat: null })
      : createElement(CompetitionDuelArena, { competition, id: 'match', onNextMatch: () => {} })));
    const actions = () => document.querySelector('.bluetooth-modal .timer-smart-cube-device__actions')?.textContent;
    await vi.waitFor(() => expect(actions()).toContain('重置'));
    inspectAt = now.toISOString();
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    expect(actions()).toBe('断开');
    expect(host.querySelector('.competition-arena-scramble')?.getAttribute('data-stage')).toBe('scrambling');
  });

  it.each(['Ao5', 'duel'] as const)('shows an eight-step smart scramble queue in %s', async arena => {
    const competition = fixture('scramble-queue', { supervisionMode: 'self_service' });
    const registration = { ...smartEntry('seat'), checkedInAt: competition.startsAt, canCheckIn: false };
    const now = new Date();
    const start = new Date(now.getTime() - 2000).toISOString();
    const turns = ['U2', 'R', "F'", 'L', 'B2', 'U', 'D', 'R2', 'F', 'L2', "D'"];
    const scramble = turns.join(' ');
    api.getCompetitionArena.mockResolvedValue({
      serverNow: now.toISOString(), checkedIn: true, seated: true, players: [], roundNumber: 1, startsAt: start, scramble,
    });
    api.getCompetitionDuel.mockResolvedValue({
      id: 'match', eventId: competition.id, project: '333', device: 'smart', registrationId: registration.id,
      status: 'in_progress', gameNumber: 1, ownName: '甲', opponentName: '乙', ownScore: 0, opponentScore: 0,
      serverNow: now.toISOString(), canPlay: true, checkedIn: true, ownReady: true, startAt: start, scramble, activeGame: {},
    });
    cubeFixture.phase = { kind: 'scrambling', at: 0 };
    let facelets = SOLVED_SMART_CUBE_FACELETS;
    const controller = createSmartCubeGuidanceController({ solve: async () => null });
    controller.setConnected(true);
    controller.setContext({ id: 1, scramble, targetFacelets: smartCubeTargetFacelets(scramble)! });
    publishCubeState(true, facelets);
    await act(async () => root.render(arena === 'Ao5'
      ? createElement(CompetitionAo5Arena, { competition, registration, legacySeat: null })
      : createElement(CompetitionDuelArena, { competition, id: 'match', onNextMatch: () => {} })));
    const slots = () => Array.from(host.querySelectorAll('.competition-scramble-queue li'));
    const visible = () => slots().map(slot => slot.textContent);
    await vi.waitFor(() => expect(visible()).toEqual(turns.slice(0, 8)));
    const [halfTurn, next] = slots();
    expect(halfTurn.getAttribute('aria-current')).toBe('step');
    controller.observe(facelets);
    async function turn(move: string) {
      facelets = cubeMove(facelets, move);
      cubeFixture.guidance = controller.observe(facelets, move).state;
      await act(async () => publishCubeState(true, facelets));
    }
    await turn('U');
    // Show the remaining quarter turn in the same slot until U2 is complete.
    expect(visible()).toEqual(['U', ...turns.slice(1, 8)]);
    expect(slots()[0]).toBe(halfTurn);
    await turn('U');
    expect(visible()).toEqual(turns.slice(1, 9));
    expect(slots()[0]).toBe(next);

    await turn('D');
    expect(visible()).toEqual(["D'", ...turns.slice(1, 8)]);
    expect(slots()[0].querySelector('[data-hint="correction"]')).not.toBeNull();
    await turn("D'");
    expect(visible()).toEqual(turns.slice(1, 9));
    for (const move of turns.slice(1, -1)) await turn(move);
    expect(visible()).toEqual(turns.slice(-1));
    await turn(turns.at(-1)!);
    expect(visible()).toEqual([]);
    controller.dispose();
  });

  it('keeps the smart-cube arena for an already issued legacy supervised attempt', async () => {
    const competition = fixture('legacy-smart');
    const registration = { ...smartEntry('seat'), sessionKind: 'supervised' as const,
      checkedInAt: competition.startsAt, canCheckIn: false };
    api.getCompetitionArena.mockResolvedValue({
      serverNow: new Date().toISOString(), checkedIn: true, seated: true, legacy: true, completed: false,
      roomId: null, roundNumber: 2, startsAt: new Date(Date.now() - 2000).toISOString(), scramble: 'R U', players: [],
    });
    await act(async () => root.render(createElement(CompetitionAo5Arena, { competition, registration, legacySeat: 'Legacy form' })));
    expect(host.querySelector('.competition-arena-scramble')?.textContent?.replace(/\s+/g, '')).toContain('RU');
    expect(host.textContent).not.toContain('Legacy form');
  });

  it('counts down the Ao5 lobby and removes the ordinary scramble and preview after the entrant finishes', async () => {
    vi.useFakeTimers();
    const competition = fixture('session');
    const registration = { ...smartEntry('seat'), device: 'ordinary' as const, checkedInAt: competition.startsAt };
    const started = new Date(Date.now() + 5000).toISOString();
    api.getCompetitionArena.mockResolvedValue({
      serverNow: new Date().toISOString(), checkedIn: true, seated: false, completed: false, roomId: null,
      roundNumber: null, startsAt: null, scramble: null, players: [], waitingForStart: true, sessionStartsAt: started,
      totalEntrants: 2, readyCount: 1, ownReady: true, lobbyPlayers: [
        { id: 'seat', name: 'Alice', checkedIn: true, ready: true },
        { id: 'peer', name: 'Bob', checkedIn: false, ready: false },
      ],
    });
    await act(async () => root.render(createElement(CompetitionAo5Arena, { competition, registration, legacySeat: null })));
    const lobby = () => host.querySelector('.competition-arena-lobby');
    expect(lobby()?.textContent).toContain('已检录 1 / 2 人');
    expect(lobby()?.textContent).toContain('0:05');
    expect(lobby()?.textContent).not.toContain('Bob');
    expect(host.querySelector('.competition-arena-desktop-board [data-player="peer"]')?.textContent).toContain('Bob待检录');
    expect(host.querySelector('.competition-arena-scramble')).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(lobby()?.textContent).toContain('0:04');
    api.getCompetitionArena.mockClear();
    await act(async () => { await vi.advanceTimersByTimeAsync(4080); });
    expect(lobby()?.textContent).not.toContain('0:00');
    expect(api.getCompetitionArena.mock.calls.length).toBeGreaterThan(3);
    api.getCompetitionArena.mockResolvedValue({
      serverNow: new Date().toISOString(), checkedIn: true, seated: true, completed: false, roomId: 'room',
      roundNumber: 1, startsAt: started, scramble: 'R U', players: [
        { id: 'seat', name: 'Alice', attempts: [{ attemptNumber: 1, centiseconds: 1021, penalty: 'none' }] },
        { id: 'peer', name: 'Bob', attempts: [] },
      ],
    });
    await act(async () => { await vi.advanceTimersByTimeAsync(1200); });
    expect(host.querySelector('.competition-arena-scramble, .competition-arena-cube')).toBeNull();
    expect(host.querySelector('.competition-arena-time')?.textContent).toContain('10.21');
  });

  it('keeps the remote live cube mounted when polling lags and the local duelist has finished', async () => {
    const competition = fixture('duel');
    cubeFixture.remote = { peer: { playerId: 'peer', round: 2, connected: true, smart: true, syncing: true,
      facelets: SOLVED_SMART_CUBE_FACELETS, seq: 1, moves: [], algAnchored: false, updatedAt: 0 } };
    const seat = {
      id: 'match', eventId: competition.id, project: '333', status: 'ready', gameNumber: 1, device: 'smart',
      checkedIn: true, canPlay: true, ownReady: true, opponentReady: true, sessionStartsAt: new Date(Date.now() + 60_000).toISOString(),
      ownName: 'Alice', opponentName: 'Bob', opponentPlayerId: 'peer', ownScore: 0, opponentScore: 0, supervisionMode: 'self_service',
      serverNow: new Date().toISOString(), startAt: null, scramble: null,
    };
    api.getCompetitionDuel.mockResolvedValue(seat);
    await act(async () => root.render(createElement(CompetitionDuelArena, { onNextMatch: vi.fn(), id: 'match', competition })));
    expect(host.querySelector('.competition-arena-lobby')?.textContent).toContain('双方已检录');
    const remote = () => host.querySelector('.competition-arena-seat--opponent [data-cube-facelets]');
    await vi.waitFor(() => expect(remote()).not.toBeNull());
    const original = remote();
    api.getCompetitionDuel.mockResolvedValue({ ...seat, startAt: new Date(Date.now() - 2000).toISOString(), scramble: 'R U',
      ownResult: { centiseconds: 1021, penalty: 'none' },
    });
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    await vi.waitFor(() => expect(host.querySelector('.competition-arena-seat--own .competition-arena-time')?.textContent).toContain('10.21'));
    expect(remote()).toBe(original);
    expect(host.querySelector('.competition-arena-scramble')).toBeNull();
    cubeFixture.remote = {};
  });

  it('keeps the larger Ao5 result through intermission and refreshes the entry before the settlement', async () => {
    vi.useFakeTimers();
    const onFinished = vi.fn();
    const competition = fixture('session');
    const registration = { ...smartEntry('seat'), checkedInAt: competition.startsAt, canCheckIn: false };
    cubeFixture.connected = true;
    const attempts = [837, 1140, 1030, 1050, 831].map((centiseconds, index) => ({
      centiseconds, attemptNumber: index + 1, penalty: 'none' as const, replay: true, inspectAt: null, solveAt: null, dnfReason: null,
    }));
    const snapshot = (number: number, waiting = false, completed = false): CompetitionArenaSnapshot => ({
      serverNow: new Date().toISOString(), checkedIn: true, seated: true, completed, roomId: 'arena', credentials: null,
      roundNumber: number, startsAt: new Date(Date.now() + (waiting ? 7000 : -1000)).toISOString(), scramble: waiting ? null : 'R U',
      inspectAt: null, solveAt: null, players: [{ id: registration.id, name: registration.displayName, wcaId: null, countryCode: null,
        attempts: attempts.slice(0, completed || number === 1 ? number : number - 1) }],
    });
    api.getCompetitionAttemptReplay.mockResolvedValue({ report: {
      scramble: 'R U', durationMs: 8370, moves: [{ move: "U'", elapsedMs: 1000 }, { move: "R'", elapsedMs: 8370 }],
    } });
    api.getCompetitionArena.mockResolvedValue(snapshot(1));
    await act(async () => root.render(createElement(CompetitionAo5Arena, {
      competition, registration, legacySeat: 'Legacy seat', onFinished,
    })));
    const time = () => host.querySelector('.competition-arena-time')?.textContent;
    expect(time()).toContain('8.37');
    expect(document.querySelector('.timer-solve-detail-modal--bounded')).toBeNull();
    expect(host.querySelector('.competition-arena-dock .competition-replay-button')).not.toBeNull();
    expect(api.getCompetitionAttemptReplay).toHaveBeenCalledExactlyOnceWith(registration.id, 1, false);
    api.getCompetitionArena.mockResolvedValue(snapshot(2, true));
    await act(async () => { await vi.advanceTimersByTimeAsync(1200); });
    expect(time()).toContain('8.37');
    expect(host.querySelector('.competition-arena-best')?.textContent).toBe('本场最佳');
    expect(host.querySelector('.competition-arena-countdown')?.textContent).toContain('即将发放第 2 把打乱');
    expect(host.querySelector('.competition-arena-countdown strong')?.textContent).toMatch(/^00:0[1-7]$/);
    expect(host.querySelector('.competition-arena-scramble')).toBeNull();
    expect(document.querySelector('.timer-solve-detail-modal--bounded')).toBeNull();
    expect(host.querySelector('.competition-arena-dock .competition-replay-button')).not.toBeNull();
    expect(api.getCompetitionAttemptReplay).toHaveBeenCalledTimes(1);

    api.getCompetitionArena.mockResolvedValue(snapshot(5));
    await act(async () => { await vi.advanceTimersByTimeAsync(1200); });
    expect(host.querySelector('.competition-arena-dock li[data-current]')?.textContent).toContain('#5');
    expect(host.querySelector('[data-final-attempt]')?.textContent).toContain('第五把平均范围');
    expect(host.querySelector('.competition-arena-desktop-board')).not.toBeNull();
    await act(async () => button('专注模式').click());
    expect(host.querySelector('.competition-arena-desktop-board')).toBeNull();
    expect(host.querySelector('.competition-arena-board-toggle')).not.toBeNull();
    expect(localStorage.getItem('cuberoot:competition:arena-focus:v1')).toBe('1');
    await act(async () => button('专注模式').click());
    expect(host.querySelector('.competition-arena-desktop-board')).not.toBeNull();
    api.getCompetitionArena.mockResolvedValue(snapshot(5, false, true));
    await act(async () => { await vi.advanceTimersByTimeAsync(1200); });
    expect(onFinished).toHaveBeenCalledOnce();
    expect(time()).toContain('8.31');
    expect(host.querySelector('.competition-report')).toBeNull();

    await act(async () => { await vi.advanceTimersByTimeAsync(1800); });
    expect(host.querySelector('.competition-report-attempts')?.textContent).toContain('(8.31)');
    expect(host.querySelectorAll('.competition-report-attempts .competition-replay-button')).toHaveLength(5);
    // The server has not published a division yet. The local session must not invent a rank.
    expect(host.querySelector('.competition-arena-board, .competition-report-rank')).toBeNull();
    expect(host.querySelector('.competition-arena-dock')).toBeNull();
    expect(host.textContent).not.toContain('Legacy seat');
  });

  it('renders a semantic scoreboard and loads a published replay without participant access', async () => {
    const finalizedAt = new Date().toISOString();
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('final', { status: 'completed', finalizedAt }) });
    api.listCompetitionResults.mockResolvedValue({ results: [{
      id: 'replay-entry', displayName: '选手', wcaId: '2025TEST01', countryCode: 'CN', rank: 1, project: '333',
      device: 'smart', finalizedAt, replayAttempts: [2], attempts: Array.from({ length: 5 }, () => ({ centiseconds: 1100, penalty: 'none' })),
    }, {
      id: 'provisional-entry', displayName: '待复核选手', rank: 1, project: '222', device: 'smart',
      finalizedAt: null, replayAttempts: [1], attempts: Array.from({ length: 5 }, () => ({ centiseconds: 400, penalty: 'none' })),
    }] });
    api.getCompetitionAttemptReplay.mockResolvedValue({ report: { scramble: 'R', moves: [{ move: "R'", elapsedMs: 0 }], durationMs: 11000 } });
    await render('final');
    expect(host.querySelectorAll('table.competition-result-table')).toHaveLength(2);
    expect(host.querySelector('th.wca-person-column[scope="col"]')?.textContent).toBe('选手');
    expect(host.querySelector('th[scope="row"] .wca-person-team-slot')).toBeTruthy();
    expect(host.querySelector('th[scope="row"] .country-flag')).toBeTruthy();
    const replays = host.querySelectorAll<HTMLButtonElement>('.competition-result-attempts .competition-replay-button');
    expect(replays).toHaveLength(1);
    const solves = replays[0].closest('ol')!;
    expect(solves.querySelector('[data-best] strong')?.textContent).toBe('(11.00)');
    expect(solves.querySelector('li:last-child .competition-scoreboard-attempt')?.textContent).toBe('(11.00)');
    await act(async () => replays[0].click());
    expect(api.getCompetitionAttemptReplay).toHaveBeenCalledWith('replay-entry', 2, true);
    const dialog = () => document.querySelector('.timer-solve-detail-modal--bounded[role="dialog"]');
    await vi.waitFor(() => expect(dialog()?.querySelector('[data-shared-reconstruct-report]')).not.toBeNull());
    expect(dialog()?.querySelector('h2')?.textContent).toBe('第 2 把复盘');
    expect(dialog()?.querySelector('[data-replay-countdown]')).toBeNull();
    const header = dialog()?.querySelector('header');
    expect(header?.querySelector('[data-history-action-id="solve.detail.penalty"]')).toBeNull();
    const share = header?.querySelector<HTMLButtonElement>('button[aria-label="复制分享链接"]');
    const practice = [...header?.querySelectorAll('button') ?? []].find(element => element.textContent === '用这条打乱');
    expect(share).toBeTruthy();
    expect(practice).toBeTruthy();
    await act(async () => share!.click());
    expect(api.copyReplay).toHaveBeenCalledWith('https://cuberoot.me/zh/timer?share=fixture');
    const openTimer = vi.fn();
    vi.stubGlobal('open', openTimer);
    await act(async () => practice!.click());
    expect(openTimer).toHaveBeenCalledWith('/zh/timer?practiceScramble=R', '_blank', 'noopener,noreferrer');
    await act(async () => dialog()?.querySelector<HTMLButtonElement>('button[aria-label="关闭"]')?.click());
    expect(document.querySelector('.timer-solve-detail-overlay--closing')).toBeTruthy();
    await vi.waitFor(() => expect(dialog()).toBeNull());
    expect(host.querySelector('table.competition-result-table')).not.toBeNull();
  });

  it('prefills disputed raw attempts without folding penalties into their times', async () => {
    api.user = { uid: 7, isAdmin: true };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('review', { canManage: true, canPublish: true, format: 'average' }) });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      ...smartEntry('review-entry'), displayName: '选手甲', device: 'ordinary', userId: 8, status: 'attended',
      attempts: [{ centiseconds: 1089, penalty: 'none' }, { centiseconds: 843, penalty: '+2' },
        { centiseconds: null, penalty: 'DNF' }, { centiseconds: 1187, penalty: 'none' }, { centiseconds: null, penalty: 'DNS' }],
    }] });
    api.listCompetitionDisputes.mockResolvedValue({ disputes: [{ id: 'appeal', registrationId: 'review-entry', reason: '复核' }] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      hasMemory: true, children: createElement(OnlineCompetitions, { mode: 'manage', id: 'review' }),
    })));
    await act(async () => button('成绩与申诉').click());
    await act(async () => button('根据复核结果更正成绩').click());
    const scores = [...host.querySelectorAll<HTMLInputElement>('.competition-dispute input[type=number]')];
    expect(scores.map(input => input.value)).toEqual(['10.89', '8.43', '', '11.87', '']);
    expect(scores.map(input => input.disabled)).toEqual([false, false, true, false, true]);
    expect(host.querySelector('.competition-dispute')?.textContent).toContain('+2');
  });

  it('loads an existing appeal directly in the completed self-service arena', async () => {
    api.user = { uid: 7 };
    const now = new Date().toISOString();
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('appeal', {
      format: 'average', supervisionMode: 'self_service', startsAt: new Date(Date.now() - 100_000).toISOString(),
    }) });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      ...smartEntry('finished'), device: 'ordinary', checkedInAt: now, resultRecordedAt: now,
    }] });
    api.listCompetitionDisputes.mockResolvedValue({ disputes: [{ id: 'dispute', registrationId: 'finished', reason: '核对计时' }] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      searchParams: '?entry=finished', children: createElement(OnlineCompetitions, { id: 'appeal' }),
    })));
    expect(api.listCompetitionDisputes).toHaveBeenCalledWith('appeal');
    expect(host.querySelector('.competition-arena-settlement .competition-dispute-summary')?.textContent).toContain('核对计时');
    expect(button('提交申诉')).toBeUndefined();
  });

  it('allows a spot-check decision in the host workspace', async () => {
    api.user = { uid: 7, isAdmin: true };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('spot', { canManage: true, supervisionMode: 'self_service' }) });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      id: 'spot-entry', displayName: '抽检选手', reviewRequired: true, userId: 8, project: '333', device: 'ordinary',
      status: 'attended', sessionId: 'session', orderId: 'order', canCheckIn: false, canRecordResult: false,
      reviewAttempts: [{ attemptNumber: 3, centiseconds: 1000, penalty: 'none' }],
    }] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      hasMemory: true, children: createElement(OnlineCompetitions, { mode: 'manage', id: 'spot' }),
    })));
    expect(host.querySelector('.competition-host-kpis')?.textContent).toContain('已完赛');
    expect(host.textContent).not.toContain('Ao5 成绩复核');
    api.listCompetitionEvidence.mockResolvedValue({evidence:[{
      id:'clip',attemptNumber:3,mime:'video/mp4',sizeBytes:1024,createdAt:'2026-11-26T05:00:00Z',
    }]});
    await act(async () => button('成绩与申诉').click());
    expect(host.textContent).toContain('Ao5 成绩复核');
    expect(button('核验通过').disabled).toBe(true);
    await act(async () => button('选作证据').click());
    await act(async () => button('核验通过').click());
    await act(async () => host.querySelector<HTMLButtonElement>('.competition-ruling-form button[type="submit"]')!.click());
    expect(api.reviewCompetitionSelfAttempt).toHaveBeenCalledWith('spot-entry', 3, 'approve', '', 'clip');
  });

  it('lets the organization referee claim the system assignment without picking a competitor', async () => {
    const assignment = { id:'assigned-table',duel:true,releasable:true };
    const onChange = vi.fn();
    api.getCompetitionSupervisionQueue.mockResolvedValueOnce({waiting:2,active:true,assignment:null})
      .mockResolvedValue({waiting:1,active:true,assignment});
    api.actCompetitionSupervisionQueue.mockResolvedValue({assignment});
    await act(async () => root.render(createElement(CompetitionPoolQueue,{competitionId:'pool-event',duel:true,onChange})));
    expect(host.textContent).toContain('2 桌等待裁判');
    expect(host.querySelector('select')).toBeNull();
    await act(async () => button('领取下一桌').click());
    expect(api.actCompetitionSupervisionQueue).toHaveBeenCalledWith('pool-event','claim',expect.any(String));
    expect(onChange).toHaveBeenCalledWith(assignment);
    expect(host.textContent).toContain('已分配给你');
  });

  it('submits a checked-in self-service attempt without a recording', async () => {
    api.user = { uid: 7 };
    const competition = fixture('self', { supervisionMode: 'self_service', startsAt: new Date(Date.now() - 10_000).toISOString() });
    api.getOnlineCompetition.mockResolvedValue({ competition });
    const now = new Date().toISOString();
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [{
      id: 'self-entry', userId: 7, displayName: '选手', project: '333', device: 'ordinary', sessionKind: 'self_service',
      status: 'confirmed', sessionId: 'session', orderId: 'order', checkedInAt: now, canCheckIn: false, canRecordResult: false, resultRecordedAt: null,
    }] });
    api.getCompetitionAttempts.mockResolvedValue({ attempts: [{ attemptNumber: 1, scramble: 'R U', issuedAt: now, recordedAt: null }] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, { searchParams: '?entry=self-entry', children: createElement(OnlineCompetitions, { id: 'self' }) })));
    await act(async () => { await vi.waitFor(() => expect(host.querySelector('.competition-self-timer output')?.textContent).toBe('0.00')); });
    expect(host.querySelector('.competition-scramble-layout[data-preview] svg')).toBeTruthy();
    await act(async () => select(host.querySelector<HTMLSelectElement>('#competition-timing-mode')!, 'external'));
    const score = host.querySelector<HTMLInputElement>('.competition-score-form input')!;
    await act(async () => fill(score, '12.34'));
    expect(button('开启摄像头')).toBeTruthy();
    expect(button('确认本次成绩').disabled).toBe(false);
    await act(async () => button('确认本次成绩').click());
    expect(api.completeCompetitionSelfAttempt).toHaveBeenCalledWith('self-entry', 1, {
      centiseconds: 1234, penalty: 'none',
    }, expect.any(String));
  });

  it('lays out actual win links in round columns and highlights entrants across the bracket', async () => {
    const match = (id: string, options: Partial<CompetitionBracketMatch>): CompetitionBracketMatch => ({
      id, ticketId: 'ticket', project: '333', device: 'ordinary', side: 'winners', round: 1, number: 1,
      bestOf: 3, playerA: 'a', playerB: 'b', nameA: '甲', nameB: '乙', scoreA: 2, scoreB: 0, winner: 'a',
      status: 'completed', nextWin: null, nextLoss: null, ...options,
    });
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('tree', { format: 'advancement' }) });
    api.getCompetitionBrackets.mockResolvedValue({ generated: true, standings: [], matches: [
      match('first', { nextWin: 'next' }),
      match('second', { number: 2, playerA: 'c', playerB: 'd', nameA: '丙', nameB: '丁', winner: 'c', nextWin: 'next' }),
      match('next', { round: 2, playerB: 'c', nameB: '丙', status: 'in_progress', gameNumber: 2, nextWin: 'final' }),
      match('final', { side: 'grand_final', bestOf: 5, playerA: null, playerB: null, status: 'pending' }),
    ] });
    await render('tree');
    const cards = [...host.querySelectorAll<HTMLElement>('.competition-match-card')];
    expect(cards[0].style.left).toBe(cards[1].style.left);
    expect(parseFloat(cards[2].style.left)).toBeGreaterThan(parseFloat(cards[1].style.left));
    expect(parseFloat(cards[2].style.top)).toBe((parseFloat(cards[0].style.top) + parseFloat(cards[1].style.top)) / 2);
    expect(host.querySelectorAll('.competition-bracket-lines path')).toHaveLength(2);
    expect(cards[2].textContent).toContain('第 2 局');
    await act(async () => cards[0].querySelector<HTMLElement>('.competition-match-player')!.focus());
    expect(host.querySelectorAll('.competition-match-player[data-path]')).toHaveLength(2);
    expect(host.querySelectorAll('.competition-bracket-lines path[data-path]')).toHaveLength(1);
    await act(async () => button('完整树').click());
    expect(host.querySelectorAll('.competition-bracket-lines path')).toHaveLength(3);
  });

  it('shows an Ao5 report with trim marks and rank immediately in a finished session', async () => {
    api.user = { uid: 7 };
    const recordedAt = new Date().toISOString();
    const attempts = [582, 680, 720, 810, 911].map(centiseconds => ({ centiseconds, penalty: 'none' as const }));
    const entry: CompetitionRegistration = {
      id: 'finished-entry', userId: 7, displayName: 'Alice (爱丽丝)', project: '666', device: 'ordinary', sessionKind: 'self_service',
      status: 'attended', sessionId: 'session', orderId: 'order', checkedInAt: recordedAt, canCheckIn: false, canRecordResult: false,
      resultRecordedAt: recordedAt, attempts,
    };
    api.getOnlineCompetition.mockResolvedValue({ competition: fixture('report') });
    api.listCompetitionRegistrations.mockResolvedValue({ registrations: [entry] });
    api.listCompetitionResults.mockResolvedValue({ results: [{ ...entry, rank: 2, recordedAt, finalizedAt: null }] });
    let releaseSnapshot!: (snapshot: Partial<CompetitionArenaSnapshot>) => void;
    api.getCompetitionArena.mockReturnValueOnce(new Promise(resolve => { releaseSnapshot = resolve; }));
    await act(async () => root.render(createElement(NuqsTestingAdapter, { searchParams: '?entry=finished-entry',
      children: createElement(OnlineCompetitions, { id: 'report' }) })));
    await vi.waitFor(() => expect(api.getCompetitionArena).toHaveBeenCalled());
    expect(host.textContent).toContain('正在打开赛场');
    expect(host.querySelector('.competition-participation, .competition-report')).toBeNull();
    await act(async () => {
      releaseSnapshot({ serverNow: recordedAt, roomId: null, players: [], completed: true, legacy: true });
    });
    const report = host.querySelector('.competition-report');
    expect(report?.querySelector('.competition-report-metrics')?.textContent).toContain('7.37');
    expect(report?.querySelector('.competition-report-attempts')?.textContent).toContain('(5.82)');
    expect(report?.querySelector('.competition-report-attempts')?.textContent).toContain('(9.11)');
    expect(report?.querySelector('.competition-report-rank')?.textContent).toContain('2 组内暂列');
    expect(host.querySelector('.competition-arena-settlement-actions')?.textContent).toContain('生成战报图');
  });

  it('dismisses the certificate on a backdrop click or native cancel and keeps it open after a drag from inside', async () => {
    const methods = {
      showModal(this: HTMLDialogElement) { this.open = true; },
      close(this: HTMLDialogElement) { this.open = false; },
    };
    const originals = Object.entries(methods).map(([name, value]) => {
      const original = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name);
      Object.defineProperty(HTMLDialogElement.prototype, name, { configurable: true, value });
      return { name, original };
    });
    const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    try {
      await act(async () => root.render(createElement(CompetitionReportShare, {
        data: {
          competition: '测试比赛', organizer: '主办方', division: '三阶', name: '选手',
          date: '2026-11-25', rank: 1, final: true, metrics: [{ label: 'Ao5', value: '8.00' }],
        },
      })));
      await act(async () => button('完赛证书').click());
      const dialog = host.querySelector('dialog')!;
      const panel = dialog.querySelector('.competition-report-panel')!;
      expect(dialog.open).toBe(true);
      expect(dialog.hasAttribute('data-site-surface')).toBe(false);
      expect(panel.getAttribute('data-site-surface')).toBe('popover');
      const pointer = (target: Element, type: string) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0 }));
      await act(async () => {
        pointer(panel, 'pointerdown');
        pointer(panel, 'click');
      });
      expect(host.querySelector('dialog')).toBe(dialog);
      await act(async () => {
        pointer(panel, 'pointerdown');
        pointer(dialog, 'pointerup');
        pointer(dialog, 'click');
      });
      expect(host.querySelector('dialog')).toBe(dialog);
      await act(async () => {
        pointer(dialog, 'pointerdown');
        pointer(dialog, 'pointerup');
        pointer(dialog, 'click');
      });
      expect(host.querySelector('dialog')).toBeNull();
      expect(dialog.open).toBe(false);
      await act(async () => button('完赛证书').click());
      const cancel = new Event('cancel', { bubbles: true, cancelable: true });
      await act(async () => host.querySelector('dialog')!.dispatchEvent(cancel));
      expect(cancel.defaultPrevented).toBe(true);
      expect(host.querySelector('dialog')).toBeNull();
    } finally {
      context.mockRestore();
      for (const { name, original } of originals) {
        if (original) Object.defineProperty(HTMLDialogElement.prototype, name, original);
        else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
      }
    }
  });

  it('opens the ordinary arena from the homepage before check-in', async () => {
    api.user = { uid: 7 };
    const entry: MyCompetitionEntry = {
      registrationId: 'personal-entry', competitionId: 'my-competition', titleZh: '参赛场次', titleEn: 'My session',
      status: 'confirmed', device: 'ordinary', orderId: 'order', sessionStartsAt: new Date().toISOString(), action: 'check_in',
    };
    api.listMyCompetitionEntries.mockResolvedValue({ entries: [entry] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(CompetitionCenter))));
    const next = host.querySelector<HTMLAnchorElement>('.my-competition-row a.competition-primary')!;
    expect(next.textContent).toBe('进入赛场');
    expect(next.getAttribute('href')).toBe('/competitions/my-competition?entry=personal-entry');
    expect(api.checkInCompetition).not.toHaveBeenCalled();
  });

  it('opens the smart cube check-in seat from the homepage without posting check-in', async () => {
    api.user = { uid: 7 };
    const entry: MyCompetitionEntry = {
      registrationId: 'smart-entry', competitionId: 'my-competition', titleZh: '智能魔方组', titleEn: 'Smart cube division',
      status: 'confirmed', device: 'smart', orderId: 'order', sessionStartsAt: new Date().toISOString(), action: 'check_in',
    };
    api.listMyCompetitionEntries.mockResolvedValue({ entries: [entry] });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, createElement(CompetitionCenter))));

    const link = host.querySelector<HTMLAnchorElement>('.my-competition-row a.competition-primary');
    expect(link?.textContent).toBe('进入赛场');
    expect(link?.getAttribute('href')).toBe('/competitions/my-competition?entry=smart-entry');
    expect(host.querySelector('.my-competition-row button')).toBeNull();
    link!.addEventListener('click', event => event.preventDefault(), { once: true });
    await act(async () => link!.click());
    expect(api.checkInCompetition).not.toHaveBeenCalled();
  });
});
