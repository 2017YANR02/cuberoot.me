import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import {
  EVENTS,
  timerScrambleCapability,
  TIMER_TRAINER_EVENT_IDS,
  TIMER_WCA_SCRAMBLE_EVENT_MAP,
  generateTimerScramble,
  timerScrambleAllowsEmptySlot,
  timerSupportsRealWcaScrambles,
  timerPracticeContents,
  type EventId,
} from '@cuberoot/shared/timer';

type Source = 'real' | 'random' | 'manual';
type RouteOutcome = 'real-pool' | 'same-event-local' | 'manual-queue' | 'provider-missing';

const appSource = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8');

const CURRENT_LOCAL_PROVIDERS: readonly EventId[] = [
  '222', '333', '444', '555', '666', '777',
  '333oh', '333bld', '333mbld', '333ni', '333fm', '333mr', 'sphere',
  '444bld', '555bld', '666bld', '777bld',
  'pyra', 'skewb', 'sq1', 'mega', 'clock',
  'magic', 'mmagic',
  'fto', 'baby_fto', 'kilominx', 'gear', 'ivy', 'redi', 'mpyram', 'pyraminx_duo', 'superz', 'dogic', 'octahedron4', 'dinoskewb', 'cube3dino',
  'lattice', 'hyperx', 'latticex', 'masterbrilic', 'masterftov2',
  'quadx', 'dinoocta', 'fto5', 'fto6', 'eto', 'radiocrystal',
  'cube3skewb', 'heliskewb', 'comboctahedron', 'circoradiolarian', 'icosababyface',
  'cube2heli', 'cube3heli', 'radiojewel', 'radioweb', 'radiojam', 'catscradle', 'radiocanon', 'radiolarian3', 'radiostar', 'radiogem', 'radiofathom',
  'r3', 'r4', 'r5', 'cross', 'f2l',
  'll', 'oll', 'pll', 'coll', 'cmll', 'zbll', 'cll', 'ell', 'eocp', '2gll', 'ollcp', 'zzll', 'zbls', 'cfzb', 'lse', 'l10p', 'eg1', 'eg2',
];

const CURRENT_MISSING_LOCAL_PROVIDERS: readonly EventId[] = [];

function currentMobileOutcome(event: EventId, source: Source): RouteOutcome {
  if (source === 'manual') return 'manual-queue';
  if (source === 'real' && timerSupportsRealWcaScrambles(event)) return 'real-pool';
  const capability = timerScrambleCapability(event);
  if (!capability) return 'provider-missing';
  return capability.kind === 'cubing'
      || capability.kind === 'shared'
      || capability.kind === 'compound'
    ? 'same-event-local'
    : 'provider-missing';
}

describe('adversarial 89 × 3 shared scramble-source matrix', () => {
  it('enumerates every event/source cell exactly once', () => {
    const matrix = EVENTS.flatMap(({ id }) => (
      (['real', 'random', 'manual'] as const).map((source) => ({
        event: id,
        outcome: currentMobileOutcome(id, source),
        source,
      }))
    ));

    expect(EVENTS).toHaveLength(89);
    expect(matrix).toHaveLength(267);
    expect(new Set(matrix.map(({ event, source }) => `${event}:${source}`))).toHaveLength(267);
  });

  it('keeps 19 WCA pools, 68 same-event fallbacks, and two events without a random provider', () => {
    const mapped = EVENTS.filter(({ id }) => currentMobileOutcome(id, 'real') === 'real-pool')
      .map(({ id }) => id);
    const local = EVENTS.filter(({ id }) => currentMobileOutcome(id, 'real') === 'same-event-local')
      .map(({ id }) => id);
    const missing = EVENTS.filter(({ id }) => currentMobileOutcome(id, 'real') === 'provider-missing')
      .map(({ id }) => id);

    expect(mapped.sort()).toEqual(Object.keys(TIMER_WCA_SCRAMBLE_EVENT_MAP).sort());
    expect(mapped).toHaveLength(19);
    expect(local.sort()).toEqual([
      '666bld', '777bld', 'magic', 'mmagic', 'sphere',
      'r3', 'r4', 'r5',
      'cross', 'f2l', 'fto', 'baby_fto', 'kilominx', 'gear', 'ivy', 'redi', 'mpyram', 'pyraminx_duo', 'superz', 'dogic', 'octahedron4', 'dinoskewb', 'cube3dino',
      'lattice', 'hyperx', 'latticex', 'masterbrilic', 'masterftov2',
      'quadx', 'dinoocta', 'fto5', 'fto6', 'eto', 'radiocrystal',
      'cube3skewb', 'heliskewb', 'comboctahedron', 'circoradiolarian', 'icosababyface',
      'cube2heli', 'cube3heli', 'radiojewel', 'radioweb', 'radiojam', 'catscradle', 'radiocanon', 'radiolarian3', 'radiostar', 'radiogem', 'radiofathom',
      'll', 'oll', 'pll', 'coll', 'cmll', 'zbll', 'cll', 'ell', 'eocp', '2gll', 'ollcp', 'zzll', 'zbls', 'cfzb', 'lse', 'l10p', 'eg1', 'eg2',
    ].sort());
    // User-supplied scrambles and operation chains have no random generator;
    // neither may silently fall back to 333.
    expect(missing.sort()).toEqual([
      ...CURRENT_MISSING_LOCAL_PROVIDERS,
      'custom',
      'pll-chain',
    ].sort());
    expect(local).toHaveLength(68);
    expect(missing).toHaveLength(2);
  });

  it('records the current random-provider gap instead of treating catalog presence as support', () => {
    const local = EVENTS.filter(({ id }) => currentMobileOutcome(id, 'random') === 'same-event-local')
      .map(({ id }) => id);
    const missing = EVENTS.filter(({ id }) => currentMobileOutcome(id, 'random') === 'provider-missing')
      .map(({ id }) => id);

    expect(local.sort()).toEqual([...CURRENT_LOCAL_PROVIDERS].sort());
    expect(missing.sort()).toEqual([...CURRENT_MISSING_LOCAL_PROVIDERS, 'custom', 'pll-chain'].sort());
    expect(local).toHaveLength(87);
    expect(missing).toHaveLength(2);
  });

  it.each(['kilominx', 'mpyram'] as const)(
    'keeps $event identity through the shared worker provider seam',
    async (event) => {
      const result = await generateTimerScramble(
        { event },
        {
          generateSharedScramble: async (provider, requestedEvent) => (
            `${provider}:${requestedEvent}`
          ),
        },
      );
      expect(result).toEqual({
        ok: true,
        event,
        kind: 'generated',
        provider: 'cstimer-nonwca',
        scramble: `cstimer-nonwca:${event}`,
      });
    },
  );

  it('generates every trainer event through the shared runtime with case metadata', async () => {
    for (const event of TIMER_TRAINER_EVENT_IDS) {
      const result = await generateTimerScramble({ event }, { random: () => 0.25 });
      expect(result.ok).toBe(true);
      if (result.ok && result.kind === 'generated') {
        expect(result.event).toBe(event);
        expect(result.provider).toBe('trainer-case');
        expect(result.scramble).not.toBe('');
        expect(result.metadata?.caseId).not.toBe('');
        expect(result.metadata?.solutionAlg).not.toBe('');
      }
    }
  });

  it('routes the shared manual source through one queue for all 89 events', () => {
    const outcomes = EVENTS.map(({ id }) => currentMobileOutcome(id, 'manual'));
    expect(outcomes).toHaveLength(89);
    expect(new Set(outcomes)).toEqual(new Set<RouteOutcome>(['manual-queue']));
  });

  it('does not expose PLL chains in the installed host before its completion handler is wired', () => {
    expect(appSource).toContain('const menuEvent = pendingMenuEvent ?? activeEvent');
    expect(appSource).toContain('timerPracticeContents(menuEvent)');
    expect(timerPracticeContents('333').some(content => content.timer?.event === 'pll-chain')).toBe(false);
    expect(timerPracticeContents('333', { pllChain: true }).some(content => content.timer?.event === 'pll-chain')).toBe(true);
  });

  it('treats custom Random/retained-Real as a ready empty slot, not a missing provider', async () => {
    await expect(generateTimerScramble({ event: 'custom' })).resolves.toEqual({
      event: 'custom',
      kind: 'manual',
      ok: true,
      scramble: '',
    });
    expect(timerScrambleAllowsEmptySlot('custom', 'random')).toBe(true);
    expect(timerScrambleAllowsEmptySlot('custom', 'wca')).toBe(true);
    expect(timerScrambleAllowsEmptySlot('333', 'manual')).toBe(true);
    expect(timerScrambleAllowsEmptySlot('333', 'random')).toBe(false);

    expect(appSource).toMatch(/if \(result\.kind === 'manual'\)[\s\S]*?availability: 'ready',[\s\S]*?scramble: ''/);
    expect(appSource).not.toMatch(/if \(result\.kind === 'manual'\)[\s\S]{0,300}?availability: 'unsupported'/);
  });

  it('keeps the Mobile adapter on exact shared event identities', () => {
    expect(appSource).toMatch(
      /if \(!timerSupportsRealWcaScrambles\(event\)\) \{\s*generateRandomScramble\(liveEntry, requestId\);\s*return;/,
    );
    expect(appSource).toContain('const request = {');
    expect(appSource).toContain('event,');
    expect(appSource).toContain('generateTimerScramble(request, specialistDependencies)');
    expect(appSource).not.toContain('generateTimerScramble({ event: \'333\' })');
    expect(appSource).not.toContain('scramble333');
  });

  it('rejects stale real/random completions by request, event, and source identity', () => {
    expect(appSource).toContain('requestId !== scrambleRequestRef.current');
    expect(appSource).toContain('activeEventRef.current !== event');
    expect(appSource).toContain('scrambleSourceRef.current !== expectedSource');
    expect(appSource).toContain("scrambleSourceRef.current !== 'wca'");
    expect(appSource).toContain('const retry = mobileWcaPool.startNext(poolSpec)');
    expect(appSource).toContain('activeRealWaiterRef.current?.cancel()');
    expect(appSource).toContain("if (outcome.kind === 'cancelled') return");
    expect(appSource).toContain('realScrambleSourceKey(realSpecFor(activeEventRef.current)) !== sourceKey');
    expect(appSource).toContain('realScrambleSourceKey(realSpec)');
  });

  it('turns a mapped cold-network failure into an error without local fallback', () => {
    const coldRealStart = appSource.indexOf('void retry.result.then((outcome) => {');
    const coldRealEnd = appSource.indexOf('\n  }, [', coldRealStart);
    const coldRealBranch = appSource.slice(coldRealStart, coldRealEnd);
    expect(coldRealStart).toBeGreaterThan(-1);
    expect(coldRealEnd).toBeGreaterThan(coldRealStart);
    expect(coldRealBranch).toContain("availability: 'error',\n          failure: { kind: 'real-exhausted' },");
    expect(coldRealBranch).not.toContain('generateRandomScramble(');
  });
});
