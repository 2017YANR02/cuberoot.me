import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import {
  parseManualScrambleQueue,
  takeManualScramble,
} from '@cuberoot/shared/timer';

const app = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8');
const autoMark = readFileSync(new URL('./data/wca-auto-mark.ts', import.meta.url), 'utf8');
const appCopy = readFileSync(new URL('./copy.ts', import.meta.url), 'utf8');
const css = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
const scrambleHistory = readFileSync(
  new URL('./mobile-scramble-history.ts', import.meta.url),
  'utf8',
);
const cube222Pool = readFileSync(
  new URL(import.meta.resolve('@cuberoot/timer-ui/scramble/cube222-special')),
  'utf8',
);
const cube222Worker = readFileSync(
  new URL(import.meta.resolve('@cuberoot/timer-ui/scramble/cube222-special.worker')),
  'utf8',
);
const cstimerNonWcaPool = readFileSync(
  new URL('./data/cstimer-nonwca-pool.ts', import.meta.url),
  'utf8',
);
const cstimerNonWcaWorker = readFileSync(
  new URL('./data/cstimer-nonwca.worker.ts', import.meta.url),
  'utf8',
);
const cube222StepsPool = readFileSync(
  new URL(import.meta.resolve('@cuberoot/timer-ui/scramble/cube222-steps')),
  'utf8',
);
const cube222StepsWorker = readFileSync(
  new URL(import.meta.resolve('@cuberoot/timer-ui/scramble/cube222-steps.worker')),
  'utf8',
);
const non222StepsPool = readFileSync(
  new URL(import.meta.resolve('@cuberoot/timer-ui/scramble/non222-steps')),
  'utf8',
);
const non222StepsWorker = readFileSync(
  new URL(import.meta.resolve('@cuberoot/timer-ui/scramble/non222-steps.worker')),
  'utf8',
);
const mobile333WorkerHost = readFileSync(new URL('./smart-cube/fixup.ts', import.meta.url), 'utf8') + readFileSync(new URL(import.meta.resolve('@cuberoot/timer-ui/scramble/trainer')), 'utf8');

describe('mobile scramble-source parity contract', () => {
  it('uses the shared opaque manual queue and wraps in source order', () => {
    const queue = parseManualScrambleQueue("  R U R'  \n\nannotation is kept\n (1,0) / (-3,2)  ");
    expect(queue).toEqual(["R U R'", 'annotation is kept', '(1,0) / (-3,2)']);

    const first = takeManualScramble(queue, 0);
    const second = takeManualScramble(queue, first.nextCursor);
    const third = takeManualScramble(queue, second.nextCursor);
    const wrapped = takeManualScramble(queue, third.nextCursor);
    expect([first.scramble, second.scramble, third.scramble, wrapped.scramble]).toEqual([
      "R U R'",
      'annotation is kept',
      '(1,0) / (-3,2)',
      "R U R'",
    ]);
  });

  it('keeps all three sources and delegates manual UI and logic to shared code', () => {
    expect(scrambleHistory).toContain(
      'export type MobileScrambleSource = TimerScrambleSourceKind',
    );
    expect(app).toContain('<TimerScrambleSourceSelect');
    expect(app).toContain('realValue="wca"');
    expect(app).toContain('realOption: copy.realOption');
    expect(app).toContain('randomOption: copy.randomOption');
    expect(app).toContain('manualOption: copy.manualOption');
    expect(app).not.toContain('className="timer-source-select"');
    expect(app).toContain('<ManualScrambleQueueEditor');
    expect(app).toContain('parseManualScrambleQueue(manualScramblesRef.current)');
    expect(app).toContain('takeManualScramble(');
    expect(app).toContain('repository.updateSettings({ manualScrambles: value })');
    expect(app).toContain('JSON.stringify([store?.database.activeSessionId, activeEvent, manualScrambles])');
    expect(app).toContain('if (key !== manualQueueKey.current) manualCursorRef.current = 0');
    expect(app).toContain('manualQueueKey.current = key');
    expect(app).not.toContain('manualUnavailable');
  });

  it('isolates real pools by complete source spec and never falls back to 333', () => {
    expect(app).toContain('mobileWcaPool.startNext(poolSpec)');
    expect(app).toContain('mobileWcaPool.peekWcaRow(poolSpec)');
    expect(app).toContain('mobileWcaPool.cancelSource(');
    expect(app).not.toContain('realPoolsRef');
    expect(app).not.toContain('realRequestsRef');
    expect(app).not.toContain("if (event !== '333')");
    expect(app).not.toContain('scramble333');
  });

  it('uses the shared controlled 2x2 UI and persists mode plus type', () => {
    expect(app).toContain('<TimerScramble222Config');
    expect(app).toContain('SCRAMBLE_222_TYPES');
    expect(app).toContain('WCA_SCRAMBLE_222_TYPES');
    expect(app).toContain('updateSettings({ scramble222Mode: mode })');
    expect(app).toContain('updateSettings({ scramble222Type: type })');
    expect(app).not.toMatch(/(?:const|export\s+const)\s+SCRAMBLE_222_(?:TYPES|TYPE_CATALOG)\s*=/);
  });

  it('routes every non-full random 2x2 type through the shared worker provider', () => {
    expect(app).toContain("event === '222' && (requested222Type !== 'full' || use222BySteps)");
    expect(app).toContain('nextMobileCube222SpecialScramble(requested222Type, controller.signal)');
    expect(app).toContain('generateTimerScramble(request, specialistDependencies)');
    expect(cube222Worker).toContain("from '@cuberoot/puzzle-solvers/cube222'");
    expect(cube222Worker).toContain('generate222SpecialScramble(type)');
    expect(cube222Pool).toContain("from '@cuberoot/shared/timer'");
    expect(cube222Pool).toContain('createTimerAsyncScramblePool');
    expect(cube222Pool).toContain('createTimerWorkerRpc');
    expect(cube222Pool).toContain('pool.prefetch(type)');
    expect(cube222Pool).toContain('pool.next(type, signal)');
    expect(cube222Pool).not.toMatch(/new Map<.*(?:queue|pending|inFlight)/i);
    expect(cube222Pool).not.toContain('scramble_module.js');
  });

  it('keeps Kilominx and Master Pyraminx on one package provider and shared pool policy', () => {
    expect(app).toContain("from '@cuberoot/timer-ui/random-scramble'");
    expect(app).toContain('ordinaryRandom.next(request, controller.signal)');
    expect(app).toContain('ordinaryRandom.reset();');
    expect(cstimerNonWcaWorker).toContain(
      "from '@cuberoot/puzzle-solvers/cstimer-nonwca'",
    );
    expect(cstimerNonWcaWorker).toContain('generateCstimerNonWcaTimerScramble(event)');
    expect(cstimerNonWcaPool).toContain('createTimerAsyncScramblePool');
    expect(cstimerNonWcaPool).toContain('createTimerWorkerRpc');
    expect(cstimerNonWcaPool).toContain('pool.next(exactEvent, signal)');
    expect(cstimerNonWcaPool).not.toContain("getScramble('klmso'");
    expect(cstimerNonWcaPool).not.toContain("getScramble('mpyrso'");
  });

  it('shares by-steps UI, worker generation, persistence identity, and visible-slot cancellation', () => {
    expect(app).toContain('<TimerByStepsConfig');
    expect(app).toContain('timerByStepsIdentity(');
    expect(app).toContain('nextMobileCube222ByStepsScramble(requestedBySteps, requested222Mode, controller.signal)');
    expect(app).toContain('randomScrambleGateRef.current.begin()');
    expect(app).toContain('randomScrambleGateRef.current.cancel()');
    expect(cube222StepsPool).toContain('createTimerAsyncScramblePool');
    expect(cube222StepsPool).toContain("timerByStepsIdentity('222', 'random', settings, mode)");
    expect(cube222StepsPool).toContain('pool.next(key, signal)');
    expect(cube222StepsWorker).toContain('generateTimer222ByStepsScramble');
    expect(cube222StepsWorker).toContain('generate222ByMetric');
  });

  it('keeps every non-2x2 metric in one package engine behind the shared Worker host', () => {
    expect(app).toContain("const byStepsSourceSignature = store?.settings.syncSeed ? '' : timerByStepsIdentity(");
    expect(app).toMatch(
      /activeEvent,[\s\S]*?activeScrambleIdentity,[\s\S]*?byStepsSourceSignature,[\s\S]*?nextScramble,[\s\S]*?wcaSourceSignature/,
    );
    expect(app).toContain('nextMobileNon222ByStepsScramble(');
    expect(app).toContain('activeEventRef.current !== event');
    expect(app).toContain('scrambleIdentityFor(expectedSource, event) !== requestedIdentity');
    expect(non222StepsPool).toContain('createTimerNon222ByStepsWorkerHost');
    expect(non222StepsPool).toContain('host.next(event, settings, signal)');
    expect(non222StepsPool).toContain('host.filterScrambles(');
    expect(non222StepsWorker).toContain(
      "from '@cuberoot/puzzle-solvers/timer-by-steps'",
    );
    expect(non222StepsWorker).toContain('generateTimerNon222ByStepsScramble(request.filter)');
    expect(non222StepsWorker).toContain('filterTimerNon222Scrambles(request.scrambles, request.filter)');
  });

  it('matches the canonical Web fallback only for events without a real-pool mapping', () => {
    expect(app).toMatch(
      /if \(!timerSupportsRealWcaScrambles\(event\)\) \{\s*generateRandomScramble\(liveEntry, requestId\);\s*return;/,
    );
    expect(app).toContain("scrambleSourceRef.current === 'wca'");
    expect(app).toContain(
      'realScrambleSourceKey(realSpecFor(activeEventRef.current)) === sourceKey',
    );
    expect(app).toContain("availability: 'error',\n          failure: { kind: 'real-exhausted' },");
    expect(app).not.toContain('<option disabled=');
  });

  it('allows canonical empty manual/custom attempts and freezes event plus scramble at start', () => {
    expect(app).toContain('timerScrambleAllowsEmptySlot(');
    expect(app).toContain('const attemptCanStart = timerCanStartAttempt({');
    expect(app).toContain("scrambleAvailability === 'loading' ? 'loading' : 'unavailable'");
    expect(app).toContain('sourceMatches: slotMatchesActiveSource');
    expect(app).toContain('canStart: training ? Boolean(training.activeId) : attemptCanStart');
    expect(app).toContain("scrambleSource === 'manual' && scramble.length === 0");
    expect(app).toContain("activeEvent === 'custom' && scramble.length === 0");
    expect(app).toContain("? '—'");
    expect(app).toContain('mobileScrambleAttemptSnapshot(entry)');
    expect(scrambleHistory).toContain('scrambleSource: entry.sourceSnapshot,');
    expect(scrambleHistory).toContain('event: entry.event,');
    expect(scrambleHistory).toContain('scramble: entry.scramble,');
    expect(app).toContain('event: attempt.event,');
    expect(app).toContain('scramble: attempt.scramble,');
    expect(app).toContain('scrambleSource: attempt.scrambleSource,');
  });

  it('freezes and persists shared trainer case identity exactly where Web does', () => {
    expect(app).toContain(
      'timerTracksTrainerCase(event) ? result.metadata?.caseId ?? null : null',
    );
    expect(scrambleHistory).toContain('caseId: entry.caseId,');
    expect(app).toContain('...(attempt.caseId ? { caseId: attempt.caseId } : {}),');
  });

  it('isolates random-difficulty generation, answers, and smart-cube fixup transports', () => {
    expect(mobile333WorkerHost).toContain("createMobile333Rpc('mobile smart-cube worker')");
    expect(mobile333WorkerHost).toContain("createRpc('trainer generation worker')");
    expect(mobile333WorkerHost).toContain("createRpc('trainer solution worker')");
    expect(mobile333WorkerHost).not.toMatch(/const trainerRpc\s*=/);
  });

  it('releases random-difficulty and optimal work when the timer is no longer visible', () => {
    expect(app).toContain('if (!timerVisible || !randomOptimalSource)');
    expect(app).toContain('if (!timerVisible) {\n      releaseMobileRandomDifficulty();');
    expect(app).toContain("if (previousView === 'timer' || view !== 'timer') return;");
    expect(app).toContain("if (entry?.availability === 'loading') fillScrambleHistoryEntry(entry);");
    expect(app).toContain('else releaseMobileRandomDifficulty()');
    expect(app).toContain('releaseOptimal333();');
  });

  it('hides and disables random-difficulty answers while timing', () => {
    expect(app).toContain("timer.machine.phase === 'running' ? ' is-solving' : ''");
    expect(app).toMatch(/<TimerRandomDifficultyCaseBar\s+disabled=\{!sourceControlsEnabled\}/);
    expect(css).toMatch(/\.app-shell\.is-solving \.surface-chrome\s*\{[\s\S]*?pointer-events:\s*none;/);
  });

  it('uses the shared controlled WCA config and persists every source-key field', () => {
    expect(app).toContain('<TimerWcaSourceConfig');
    expect(app).toContain('<DateRangeInput');
    expect(app).toContain('labels={dateRangeLabels}');
    expect(app).toContain('maxDate={toLocalIsoDate()}');
    expect(app).not.toContain('function localIsoToday');
    expect(app).not.toContain('type="date"');
    expect(css).not.toMatch(/\.mobile-wca-date-range\s+input/);
    expect(app).toContain('loadMobileWcaCompetitions(language)');
    expect(app.match(/<InstalledWcaScrambleSource\b/g)).toHaveLength(2);
    expect(app).toContain('competitionId={currentReal.competitionId}');
    expect(app).toContain('onNavigate={() => openToolsRoute(');
    expect(app).toContain('nonOptimal={currentReal?.nonOptimal');
    expect(css).not.toMatch(/\.mobile-scramble-source\s*\{/);
    expect(app).toContain('competitionId={ci} competitionName={cn}');
    expect(app).toContain('loadMobileWcaCompetitionScrambles(competitionId, fetch, signal)');
    expect(app).toContain('...wcaSourceSettingsRef.current');
    expect(app).toContain('repository.updateSettings(next)');
    expect(app).toContain('wcaSourceSignature');
    expect(app).toContain('ref={setWcaTopControlsSlot}');
    expect(app).toContain('topControlsSlot={wcaTopControlsSlot}');
    expect(app).toContain('ref={setWcaDifficultyToggleSlot}');
    expect(app).toContain('toggleSlot={wcaDifficultyToggleSlot}');
    expect(app).toContain('trailingControls={(');
    expect(app).not.toContain('mobile-wca-controls-row');
    expect(app).toMatch(/view === 'settings'[\s\S]*?<TimerBooleanSettingRow/);
    expect(app).toContain("field={timerSettingFieldContract('settings.scramble.optimal')}");
    expect(app).toContain("const optimalAvailable = scrambleSource === 'wca'");
    expect(app).toContain('canUseRandomOptimal333(');
    expect(app).toContain('shouldUseRandomOptimal333(');
    expect(app).toContain('const randomOptimalRequested = timerMode === 1 && shouldUseRandomOptimal333(');
    expect(app).toContain('const randomOptimalAuthPending = !store?.settings.syncSeed && timerMode === 1');
    expect(app).toContain("return `${drillIdentity}|optimal:auth-pending`");
    expect(app).toContain("if (source === 'random' && event === '333' && randomOptimalAuthPending) return;");
    expect(app).toContain('randomOptimalRequested || randomOptimalAuthPending');
    expect(app).toContain("? `${drillIdentity}|optimal:${randomOptimalKey}`");
    expect(app).toContain("url: mobileApiUrl('/v1/scramble/optimal-solve')");
    expect(app).toContain('Authorization: `Bearer ${token}`');
    expect(app).toContain('error instanceof CloudOptimalScrambleHttpError');
    expect(app).toContain('&& !signal.aborted');
    expect(app).toContain('&& authSessionRef.current?.token === token');
    expect(app).toContain('void logoutEverywhereRef.current();');
    expect(app).toContain('logoutEverywhereRef.current = logoutEverywhere;');
    expect(app).toContain('&& !auth.loading');
    expect(app).toContain('&& !auth.busy');
    expect(app).toContain("? 'loading-optimal'");
    expect(app).toContain("? 'error-optimal'");
    expect(app).toContain("failure: { kind: 'optimal' }");
    expect(css).toMatch(/\.mobile-wca-shared-controls \{[^}]*display: contents;/s);
    expect(app).toContain('const activeRealSourceKey = realScrambleSourceKey(activeRealSourceSpec);');
    expect(app).toMatch(/const wcaSourceSignature = `\$\{activeRealSourceKey\}/);
    expect(app).not.toMatch(/const wcaSourceSignature = \[[\s\S]*?\]\.join\('\|'\)/);
  });

  it('reuses shared occurrence progress and marks only after a persisted solve succeeds', () => {
    expect(app).toContain('mobileWcaPool.wcaPoolProgress(realSpecToWcaSource(activeRealSourceSpec))');
    const pool = readFileSync(new URL(import.meta.resolve('@cuberoot/shared/timer/wca-scramble-pool')), 'utf8');
    expect(pool).toContain('finitePoolProgress.registerClosedSet(key, closed.map((row) => row.slot))');
    expect(pool).toContain('finitePoolProgress.noteServed(key, slot)');
    expect(app).toContain('<TimerWcaScrambleProgress');
    expect(app).toContain("key={currentWcaMarkIdentity ?? 'wca-source-progress'}");
    expect(app).toContain('timerWcaScrambleProgressLabels(language)');
    for (const duplicateKey of [
      'allMarks',
      'allPracticed',
      'allPracticedTitle',
      'scrambleMarks',
      'scrambleMarksTitle',
      'scramblesPracticed',
      'scramblesPracticedTitle',
    ]) expect(appCopy).not.toMatch(new RegExp(`\\b${duplicateKey}:`));
    expect(app).toContain('personHref: isWcaIdFormat(mark.wcaId)');
    expect(app).toContain('if (isWcaIdFormat(mark.wcaId)) openToolsRoute(');
    expect(app).toContain('wcaMarksOverlayIdentityRef.current === currentWcaMarkIdentity');
    expect(app).toMatch(
      /progress=\{currentRealProgress \?\? undefined\}\s+viewportBottomInset=\{primaryNavBottomInset\}/,
    );
    expect(app).toContain('fetchTimerWcaScrambleMarks(key, {');
    expect(app).toContain('postTimerWcaScrambleMark(key, mark, {');
    expect(app).toContain('autoMarkSavedWcaSolve(solve, ownerAtSaveStart, authSessionRef.current, enabled, {');
    expect(app).toContain('const activeAuthSession = wcaAutoMarkLiveSession(auth.session, auth.busy);');
    expect(app).toContain('authSessionRef.current = activeAuthSession;');
    expect(app).toMatch(/const logoutEverywhere[\s\S]*?authSessionRef\.current = null;[\s\S]*?await auth\.logout\(\);/);
    expect(app.match(/const ownerAtSaveStart = wcaAutoMarkOwnerKey\(authSessionRef\.current\);/g)).toHaveLength(2);
    expect(app).toContain(': [...current, { ownerAtSaveStart, sessionId, solve }]);');
    expect(autoMark).toContain('decodeTimerWcaCompetitionScrambleSlotIdentity(');
    expect(autoMark).toContain('timerWcaScrambleMarkWriteMode({');
    expect(autoMark).toContain("writeMode === 'upsert'");
    expect(autoMark).toContain('wcaAutoMarkOwnerKey(liveSession) !== ownerAtSaveStart');
    expect(autoMark).toContain('dependencies.updateMark(key, mark, liveSession.token)');
    expect(autoMark).not.toContain('readMarks');
    expect(app).toContain('markSavedWcaSolve(solve, ownerAtSaveStart);');
    expect(app).toContain('markSavedWcaSolve(pending.solve, pending.ownerAtSaveStart);');
    expect(app).toContain("field={timerSettingFieldContract('settings.scramble.auto-mark-wca')}");
    expect(app).toContain('value={store!.settings.autoMarkWcaScramble}');
    expect(app).toContain("apiBase: mobileApiUrl(''),");
    expect(app).toContain('token,');
    expect(app).not.toMatch(/localStorage[^\n]*token|sessionStorage[^\n]*token/i);
  });

  it('invalidates the slot and cancels every pre-run arm on a source identity change', () => {
    expect(app).toContain('currentScrambleEntry.sourceIdentity === activeScrambleIdentity');
    expect(app).toContain('entry.sourceIdentity !== scrambleIdentityFor(entry.source, entry.event)');
    expect(app).toContain('timer.cancelArm();');
    expect(app).toContain('invalidateCurrentScramble();');
  });

  it('makes import and undo synchronous attempt boundaries before applying settings', () => {
    expect(app).toContain('const commitImportedStore = useCallback');
    expect(app).toMatch(
      /commitImportedStore[\s\S]*?previousIdentity[\s\S]*?applyStoreSnapshot\(latest\);[\s\S]*?nextIdentity[\s\S]*?previousIdentity !== nextIdentity/,
    );
    expect(app).toMatch(/previewImport[\s\S]*?timer\.cancelArm\(\);[\s\S]*?repository\.importJson/);
    expect(app).toMatch(/undoImport[\s\S]*?timer\.cancelArm\(\);[\s\S]*?restoreImportRecovery/);
    expect(app).toContain('if (!beginTimerContextMutation()) return;');
    expect(app).toContain('if (ownsContextMutation) endTimerContextMutation();');
    expect(app).not.toContain('applyStoreSnapshot(latest);\n    nextScramble(');
  });

  it('disables global timer input when hidden, in settings, or behind overlays or context writes', () => {
    expect(app).toContain("const dockHistory = wideLayout && view === 'history' && timerMode === 1;");
    expect(app).toContain("const timerVisible = storeLoaded && !practice && (view === 'timer' || view === 'settings' || dockHistory);");
    expect(app).toMatch(
      /canStart: training \? Boolean\(training\.activeId\) : attemptCanStart && timerEventUsesStopwatch\(activeEvent\),[\s\S]*?enabled: view !== 'settings' && timerVisible\s+&& timerMode === 1\s+&& timingEnabled\s+&& !manualEntryOpen\s+&& !timerOverlayBlocking\s+&& !timerContextMutationBusy/,
    );
    expect(app).toContain('&& !manualEntryOpen');
    expect(app).toContain('&& !timerOverlayBlocking');
    expect(app).toMatch(
      /const sourceControlsEnabled = timer\.machine\.phase !== 'running'[\s\S]*?&& !timerContextMutationBusy/,
    );
    expect(app).toContain("disabled={timer.machine.phase === 'running' || timerContextMutationBusy}");
    expect(app).toMatch(/host\.addBackButtonListener\(\(source\) => \{[\s\S]*?mobileBackAction\(\{/);
    expect(app).toContain('phase: timerPhaseRef.current');
    expect(app).toContain('mutationBusy: timerContextMutationBusyRef.current');
    expect(app).toContain("if (action === 'block-busy')");
  });

  it('opens one shared manual-result modal and persists through the repository', () => {
    expect(app).toContain('timerManualEntryCopy(language)');
    expect(app).toContain('<TimerManualEntryModal');
    expect(app).toContain('onSubmit={addManualSolve}');
    const manual = app.slice(app.indexOf('const addManualSolve ='), app.indexOf('const deleteSolveNow ='));
    expect(manual).toMatch(/manualSolveForEntry\(value, currentScrambleEntry\)[\s\S]*?await repository\.addSolve\(solve\);\s*markSavedWcaSolve\(solve, ownerAtSaveStart\)/);
    expect(app).toContain("timeLabel: activeEvent === '333fm' || mark.timeCs == null ? undefined");
    expect(app).toContain('setManualEntryOpen(true)');
    expect(app).not.toContain('function parseManualEntry');
    expect(app).not.toContain('function ManualEntryModal');
  });

  it('matches Web by locking source controls only while the timer is running', () => {
    expect(app).toContain(
      "const sourceControlsEnabled = timer.machine.phase !== 'running'",
    );
    expect(app).toContain('disabled={!sourceControlsEnabled}');
    expect(app).toContain('if (!sourceControlsEnabled) {');
    expect(app).toContain('announce(copy.finishAttemptFirst);');
    expect(css).toMatch(/\.mobile-scramble-source-config:disabled \.scramble-src-manual-input/);
  });

  it('keeps refresh available through hold and ready, matching the Web timer', () => {
    expect(app).toContain('disabled={!sourceControlsEnabled}');
    expect(app).toContain("'next-scramble': nextDisplayedScramble");
    expect(app).toContain('timerCanSwitchScramble(timerPhaseRef.current)');
    expect(app).toContain('histForward(scrambleHistoryRef.current)');
    expect(app).not.toContain("disabled={(timer.machine.phase !== 'idle' && timer.machine.phase !== 'stopped')");
  });

  it('cannot apply an older repository snapshot over newer manual input', () => {
    const manualUpdate = app.slice(
      app.indexOf('const updateManualScrambles'),
      app.indexOf('const selectTimerEvent'),
    );
    expect(manualUpdate.indexOf('beginMutation()')).toBeLessThan(
      manualUpdate.indexOf('manualScramblesRef.current = value'),
    );
    expect(manualUpdate).toContain('commitIfLatest(revision, data, applyStoreSnapshot)');
    expect(manualUpdate).toContain('recoverLatestStoreSnapshot(revision)');
    expect(app).not.toContain('.then(setStore)');
  });

  it('places the shared textarea before the timer stage without horizontal overflow', () => {
    const soloStart = app.indexOf('<TimerSoloPage');
    const timingStart = app.indexOf('timing={{', soloStart);
    expect(soloStart).toBeGreaterThan(-1);
    expect(timingStart).toBeGreaterThan(soloStart);
    const stage = app.slice(soloStart, timingStart);
    expect(stage).toMatch(/stage=\{\{[\s\S]*source: [\s\S]*mobile-scramble-source-config/);
    expect(stage).toContain('<ManualScrambleQueueEditor');
    expect(css).toMatch(/\.mobile-scramble-source-config \{[^}]*min-width: 0;/s);
    expect(css).toMatch(/\.mobile-scramble-source-config \.scramble-src-manual \{[^}]*width: min\(100%, 44rem\);/s);
  });
});
