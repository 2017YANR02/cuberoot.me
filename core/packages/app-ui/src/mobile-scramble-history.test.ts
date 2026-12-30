import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TimerHistoryWorkspace } from '@cuberoot/timer-ui/history-workspace';
import { COPY, dateRangeInputLabels } from './copy';

import {
  TIMER_GESTURE_ACTION_IDS,
  TIMER_HISTORY_QUICK_ACTION_IDS,
  histBack,
  histForward,
  histPush,
  takeManualScramble,
  timerHistoryQuickActionStates,
  timerWcaCompetitionScrambleSlotIdentity,
  type ScrambleHistory,
} from '@cuberoot/shared/timer';

import {
  createMobileScrambleHistoryEntry,
  mobileScrambleAttemptSnapshot,
  planMobileScrambleHistoryDisplay,
  replaceMobileScrambleHistoryEntry,
  type MobileScrambleHistoryEntry,
} from './mobile-scramble-history';
import type { RealScramble } from './data/real-scramble-pool';
import type { TrainerSpec } from '@cuberoot/puzzle-solvers/cross-trainer';

const app = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('./app.css', import.meta.url), 'utf8');

function real(scrambleNumber: number): RealScramble {
  return {
    competitionId: 'BrockportBolt2025',
    competitionName: 'Brockport Bolt 2025',
    eventId: '333',
    groupId: 'A',
    roundTypeId: '1',
    scramble: "R U R'",
    scrambleNumber,
    isExtra: false,
  };
}

function fillReal(
  history: ScrambleHistory<MobileScrambleHistoryEntry>,
  entry: MobileScrambleHistoryEntry,
  row: RealScramble,
) {
  return replaceMobileScrambleHistoryEntry(history, entry.id, entry.sourceIdentity, {
    availability: 'ready',
    currentReal: row,
    scramble: row.scramble,
    sourceSnapshot: {
      kind: 'wca',
      identity: timerWcaCompetitionScrambleSlotIdentity(row),
    },
  });
}

describe('mobile displayed-scramble history', () => {
  it('keeps duplicate-text WCA occurrences separate and saves the reviewed occurrence', () => {
    const firstRow = real(1);
    const secondRow = real(2);
    const first = createMobileScrambleHistoryEntry('333', 'wca', 'wca|context');
    let history = fillReal({ list: [first], idx: 0 }, first, firstRow);
    const second = createMobileScrambleHistoryEntry('333', 'wca', 'wca|context');
    history = histPush(history, second);
    history = fillReal(history, second, secondRow);

    const reviewed = histBack(history)!;
    const displayed = reviewed.list[reviewed.idx]!;
    const attempt = mobileScrambleAttemptSnapshot(displayed);

    expect(firstRow.scramble).toBe(secondRow.scramble);
    expect(displayed.currentReal?.scrambleNumber).toBe(1);
    expect(attempt).toEqual({
      caseId: null,
      event: '333',
      scramble: "R U R'",
      scrambleSource: {
        kind: 'wca',
        identity: timerWcaCompetitionScrambleSlotIdentity(firstRow),
      },
    });
    expect(attempt.scrambleSource.identity).not.toBe(
      timerWcaCompetitionScrambleSlotIdentity(secondRow),
    );
    expect(Object.isFrozen(displayed)).toBe(true);
    expect(Object.isFrozen(displayed.currentReal)).toBe(true);
    expect(Object.isFrozen(attempt)).toBe(true);
    expect(Object.isFrozen(attempt.scrambleSource)).toBe(true);
    expect(histForward(reviewed)?.list[history.idx]?.currentReal?.scrambleNumber).toBe(2);
  });

  it('rejects stale async completions after a source/context reset', () => {
    const oldEntry = createMobileScrambleHistoryEntry('333', 'random', 'random|old');
    const resetEntry = createMobileScrambleHistoryEntry('222', 'random', 'random|new');
    const reset: ScrambleHistory<MobileScrambleHistoryEntry> = { list: [resetEntry], idx: 0 };

    expect(replaceMobileScrambleHistoryEntry(
      reset,
      oldEntry.id,
      oldEntry.sourceIdentity,
      { availability: 'ready', scramble: 'stale' },
    )).toBe(reset);
    expect(replaceMobileScrambleHistoryEntry(
      reset,
      resetEntry.id,
      'random|wrong',
      { availability: 'ready', scramble: 'stale' },
    )).toBe(reset);

    const ready = replaceMobileScrambleHistoryEntry(
      reset,
      resetEntry.id,
      resetEntry.sourceIdentity,
      { availability: 'ready', caseId: 'case-2', scramble: 'R2 F2' },
    );
    expect(ready).not.toBe(reset);
    expect(ready.list[0]).toMatchObject({
      availability: 'ready', caseId: 'case-2', event: '222', scramble: 'R2 F2',
    });
    expect(Object.isFrozen(ready.list[0])).toBe(true);
  });

  it('owns and freezes random-difficulty metadata for each history occurrence', () => {
    const entry = createMobileScrambleHistoryEntry('333', 'random', 'random|difficulty');
    const spec: TrainerSpec = {
      variant: 'std', stage: 'cross', colors: 'W', slot: 0, lo: 4, hi: 6,
    };
    const state = {
      cp: [0, 1, 2, 3, 4, 5, 6, 7],
      co: [0, 0, 0, 0, 0, 0, 0, 0],
      ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    };
    const ready = replaceMobileScrambleHistoryEntry(
      { list: [entry], idx: 0 },
      entry.id,
      entry.sourceIdentity,
      { availability: 'ready', scramble: 'R U', trainerMeta: { depth: 5, spec, state } },
    );
    spec.stage = 'xcross';
    state.cp[0] = 7;

    const stored = ready.list[0]!.trainerMeta!;
    expect(stored.spec.stage).toBe('cross');
    expect(stored.state.cp[0]).toBe(0);
    expect(Object.isFrozen(stored)).toBe(true);
    expect(Object.isFrozen(stored.spec)).toBe(true);
    expect(Object.isFrozen(stored.state)).toBe(true);
    expect(Object.isFrozen(stored.state.cp)).toBe(true);

    const next = createMobileScrambleHistoryEntry('333', 'random', 'random|difficulty');
    expect(histBack(histPush(ready, next))?.list[0]?.trainerMeta).toBe(stored);
  });

  it('clears stale failure details whenever a retry becomes loading or ready', () => {
    const entry = createMobileScrambleHistoryEntry('333', 'random', 'random|retry');
    const initial = { list: [entry], idx: 0 };
    const failed = replaceMobileScrambleHistoryEntry(
      initial,
      entry.id,
      entry.sourceIdentity,
      {
        availability: 'error',
        failure: { kind: 'generation', code: 'generation-failed', retryable: true },
      },
    );
    const loading = replaceMobileScrambleHistoryEntry(
      failed,
      entry.id,
      entry.sourceIdentity,
      { availability: 'loading' },
    );
    const ready = replaceMobileScrambleHistoryEntry(
      failed,
      entry.id,
      entry.sourceIdentity,
      { availability: 'ready', scramble: 'R U' },
    );

    expect(loading.list[0]).toMatchObject({ availability: 'loading', failure: null });
    expect(ready.list[0]).toMatchObject({ availability: 'ready', failure: null });
  });

  it('restarts the exact visible loading slot after fast same-context navigation', () => {
    const first = createMobileScrambleHistoryEntry('333', 'random', 'random|same');
    const second = createMobileScrambleHistoryEntry('333', 'random', 'random|same');
    let history: ScrambleHistory<MobileScrambleHistoryEntry> = {
      list: [first, second],
      idx: 1,
    };
    history = replaceMobileScrambleHistoryEntry(
      history,
      second.id,
      second.sourceIdentity,
      { availability: 'ready', scramble: 'R U' },
    );

    const reviewed = histBack(history)!;
    const plan = planMobileScrambleHistoryDisplay(reviewed);
    expect(plan.refillEntry).toBe(first);
    expect(plan.history.list).toHaveLength(2);
    expect(plan.history.idx).toBe(0);

    const readyPlan = planMobileScrambleHistoryDisplay(histForward(reviewed)!);
    expect(readyPlan.refillEntry).toBeNull();
  });

  it('consumes manual input only at the queue tip, never while browsing retained entries', () => {
    const queue = ['A', 'B', 'C'];
    let cursor = 0;
    const take = () => {
      const result = takeManualScramble(queue, cursor);
      cursor = result.nextCursor;
      return result.scramble;
    };
    let history: ScrambleHistory<string> = { list: [take()], idx: 0 };
    history = histPush(history, take());
    expect(cursor).toBe(2);

    const previous = histBack(history)!;
    expect(previous.list[previous.idx]).toBe('A');
    expect(cursor).toBe(2);
    const forward = histForward(previous)!;
    expect(forward.list[forward.idx]).toBe('B');
    expect(cursor).toBe(2);
    expect(histForward(forward)).toBeNull();
    history = histPush(forward, take());
    expect(history.list[history.idx]).toBe('C');
    expect(cursor).toBe(0);
  });

  it('wires keyboard and the shared eight-way touch wheel to the same cursor', () => {
    expect(app).toContain('histBack(scrambleHistoryRef.current)');
    expect(app).toContain('histForward(scrambleHistoryRef.current)');
    expect(app).toContain('const { wheelRef: gestureWheelRef } = useGestureWheel({');
    expect(app).toMatch(/active: storeLoaded\s+&& view !== 'settings'\s+&& timerVisible\s+&& !timerOverlayBlocking\s+&& !manualEntryOpen/);
    expect(app).toContain('const timerPanelBlocking = layoutEditing || solverBlocking || statsOpen || historyModalOpen || replayBlocking');
    expect(app).toMatch(/const modalState = \(\) => timerSoloModalState\(\s+layoutEditingRef\.current \|\| viewRef\.current === 'settings'\s+\|\| !timerVisibleRef\.current/);
    expect(app).toContain('|| statsOpenRef.current || historyModalOpenRef.current || replayBlockingRef.current');
    expect(app).toContain('<GestureWheel ref={gestureWheelRef}');
    for (const actionId of TIMER_GESTURE_ACTION_IDS) {
      if (actionId === 'copy-scramble') expect(app).not.toContain(`'${actionId}':`);
      else expect(app).toContain(`'${actionId}':`);
    }
    expect(app).toContain('timerKeyDownDecision({');
    expect(app).toContain('timerKeyUpDecision({');
    expect(app).toContain('target: timerKeyboardTargetContext(event.target)');
    expect(app).not.toContain("event.code !== 'ArrowLeft' && event.code !== 'ArrowRight'");
    expect(app).toContain('timerCanSwitchScramble(timerPhaseRef.current)');
    expect(app).toContain('planMobileScrambleHistoryDisplay(next)');
    expect(app).not.toContain('invalidateCurrentScramble();\n                          nextScramble(');
  });

  it('keeps the exact arrow-free Web scramble strip inside the 320px layout', () => {
    expect(css).toMatch(/html,[\s\S]*?min-width: 320px/);
    expect(app).toContain('<TimerScrambleStrip');
    expect(app).not.toContain('mobile-scramble-nav-button');
    expect(css).not.toContain('.mobile-scramble {');
    expect(app).toContain('scrambleStatus?.retryable === true && currentScrambleEntry !== undefined');
    expect(app).toContain('status={scrambleStatus');
    expect(app).toContain('scrambleStatus.retryable && currentScrambleEntry');
    expect(app).toContain("availability: 'loading',\n      failure: null,");
    expect(app).toContain('retryLabel: TIMER_SCRAMBLE_CLICK_TITLE_COPY.retry[language]');
    expect(app).toContain('if (canSwitchScramble()) fillScrambleHistoryEntry(currentScrambleEntry);');
    expect(app).toContain('timerScrambleClickEffect(');
    expect(app).toContain('scramble.length > 0');
    expect(app).toContain("onActivate={scrambleClickEffect");
    expect(app).toContain("store?.settings.scrambleClickAction ?? 'start'");
    expect(app).not.toContain('copyCurrentScramble');
  });

  it('makes fullscreen a real layout/back state instead of a request-only action', () => {
    expect(app).toContain("fullscreen ? ' app-shell--timer-fullscreen' : ''");
    expect(app).toContain('if (fullscreenRef.current) {');
    expect(app).toContain('document.exitFullscreen()');
    expect(readFileSync(new URL(import.meta.resolve('@cuberoot/timer-ui/timer-solo-page.css')), 'utf8')).toContain('.shell-topbar.timer-solo-topbar--fullscreen');
    expect(css).toContain('.app-shell--timer-fullscreen > .primary-nav');
    expect(css).toContain('.app-shell--timer-fullscreen .mobile-timer-stage > .shell-stat-rail');
    expect(css).toContain('.app-shell--timer-fullscreen > .shell-device-actions');
  });

  it('uses the shared stage footer without changing timer gestures', () => {
    expect(app).toContain('<TimerSoloPage');
    expect(app).toContain('deviceControls={smartCubeDeviceCenter}');
    const page = readFileSync(new URL(import.meta.resolve('@cuberoot/timer-ui/TimerSoloPage')), 'utf8');
    expect(page).toContain('<TimerStageLayout');
    // Pointer handlers belong to the complete stage; the canvas only renders timing content.
    expect(page).toContain('...canvas } = timing');
    expect(page).toMatch(/<TimerStageLayout \{\.\.\.stage\}[^>]*\binputRef=\{surfaceRef\}/);
    expect(page).toContain('inputHandlers={{ onContextMenu, onMouseDown, onMouseUp, onPointerDown, onPointerUp, onPointerCancel }}');
    const canvasTags = page.match(/<TimingSurface\b[^>]*\/>/g);
    expect(canvasTags).toHaveLength(1);
    expect(canvasTags![0]).toContain('{...canvas}');
    expect(canvasTags![0]).toContain('surfaceRef={canvasRef}');
    expect(canvasTags![0]).toContain('layout="solo"');
    expect(canvasTags![0]).toContain('previewHost={keepPreviewInline ? null : previewHost}');
    expect(page).toContain('previewHostRef={timing.cornerSlot && !keepPreviewInline ? setPreviewHost : undefined}');
    expect(app.match(/<TimerDeviceCenter/g)).toHaveLength(1);
    expect(app).not.toContain('app-shell--device-footer');
    expect(css).not.toContain('touch-action: pan-y');
  });
  it('consumes the shared history row/menu/editor and wires filters plus host effects', () => {
    const actions = timerHistoryQuickActionStates({
      menuOpen: true,
      currentPenalty: 'ok',
      canChangePenalty: true,
      canComment: true,
      canDelete: true,
    });
    expect(actions.map((action) => action.id)).toEqual(TIMER_HISTORY_QUICK_ACTION_IDS);
    // Exercise the public shared component instead of asserting that its
    // internals still live in the installed App.tsx after extraction.
    const historyHtml = renderToStaticMarkup(createElement(TimerHistoryWorkspace, {
      historyContextKey: 'session:333',
      solves: [1, 2, 3].map(id => ({
        id: String(id), event: '333' as const, penalty: 'ok' as const,
        timeMs: id * 1000, ts: 1_000 + id, scramble: 'R U',
      })),
      isZh: false,
      dateRangeLabels: dateRangeInputLabels('en'),
      rollingPickerLabels: {
        changeColumn: COPY.en.statsChangeColumn,
        clear: COPY.en.clear,
        customPlaceholder: COPY.en.statsCustomPlaceholder,
        customSize: COPY.en.statsCustomSize,
        replace: COPY.en.replace,
      },
      rollingStatColumns: ['mo3'],
      onRollingColumnsChange: () => undefined,
      onRowClick: () => undefined,
    }));
    expect(historyHtml).toContain('timer-history-columns-head');
    expect(historyHtml).toContain('timer-history-day-divider');
    expect(historyHtml.match(/data-stat="mo3"/g)).toHaveLength(3);
    expect(historyHtml).toContain('aria-label="; mo3: 2.00, PB"');
    // Shared history accents the PB result row instead of repeating a badge.
    const pbRows = [...historyHtml.matchAll(/<button\b[^>]*\bclass="([^"]*timer-history-row[^"]*)"[^>]*>([\s\S]*?)<\/button>/g)]
      .filter(([, classes]) => classes.split(' ').includes('is-pb'));
    expect(pbRows).toHaveLength(1);
    expect(pbRows[0][2]).toContain('<span class="time">1.00');
    expect(historyHtml).not.toContain('data-tag-id="pb-single"');
    expect(historyHtml).toContain('aria-label="Search comment or scramble"');
    // The shared workspace shows a match count only while filters are active.
    expect(historyHtml).not.toContain('class="history-search-count"');
    expect(app).toContain('<TimerHistoryWorkspace');
    expect(app).toContain('<TimerSolveDetailModal');
    expect(app).toContain('<TimerCubePreview');
    expect(app).toContain("cornerSlot: training && pool.connected.length > 0");
    expect(app).toContain('keepPreviewInline={!!training}');
    expect(app).toContain('<TrainingPreview');
    expect(app).toContain(") : smartCube.phase === 'connected' || smartCubeAttemptDeviceRef.current");
    expect(app).toContain(') : store!.settings.showCubePreview && !store!.settings.soloLayout.hideCubePreview && scrambleReady');
    expect(app).toContain('<LiveCubeState');
    expect(app).toContain('<TimerSoloPage'); // Shared TimingSurface owns the input-safe preview frame.
    const stripStart = app.indexOf('<TimerScrambleStrip');
    const stripEnd = app.indexOf('</TimerScrambleStrip>', stripStart);
    const preview = app.indexOf('<TimerCubePreview');
    expect(preview).toBeLessThan(stripStart);
    expect(app.slice(stripStart, stripEnd)).not.toContain('<TimerCubePreview');
    expect(app).toContain('event={activeEvent}');
    expect(app).toContain('scramble={scramble}');
    expect(app).toContain("visualization={store!.settings.prefer3D ? '3D' : '2D'}");
    expect(app).toContain('onQuickDelete={id => { const solve = solves.find(item => item.id === id); if (solve) quickDeleteSolve(solve); }}');
    expect(app).toContain('onQuickPenalty={(id, penalty) => { const solve = solves.find(item => item.id === id); if (solve) updateSolve(solve, {penalty}); }}');
    expect(app).toContain('onCopyText={text => host.writeClipboardText(text)}');
    expect(app).toContain('quickMenuOpen={openOverlay === TIMER_OVERLAY_IDS.historyQuickMenu}');
    expect(app).toContain('onQuickMenuOpenChange={handleTimerOverlayOpenChange}');
    expect(app).toContain('historyContextKey={historyContext}');
    expect(app).toContain('onRowClick={solve => openHistorySolveDetail(solve)}');
    expect(app).toContain('onQuickComment={solve => openHistorySolveDetail(solve, true)}');
    expect(app).toContain('message: lastOnly ? copy.deletedLastSolve : copy.deletedSolve');
    expect(app).toContain('repository.restoreSolve(sessionId, solve)');
    expect(app).not.toContain('function HistoryRow(');
    expect(app).not.toContain('timerHistoryQuickActionStates({');
    // Filtering, tags, ordering and rolling columns belong to the shared
    // workspace. The installed host supplies the complete history snapshot.
    expect(app).toContain('historyContextKey={historyContext} solves={solves}');
    expect(app).toContain('rollingStatColumns={store!.settings.statsRollingColumns}');
    expect(app).toMatch(/onRollingColumnsChange=\{statsRollingColumns => updateSettings\(\{\s*statsRollingColumns\s*\}\)\}/);
    expect(app).not.toContain('filterTimerHistorySolves(');
    expect(app).not.toContain('projectRollingStats(');
    expect(app).not.toContain('solves.findIndex((entry) => entry.id === solve.id)');
    expect(app).not.toContain('const historyDayCounts');
    expect(app).not.toContain('className="mobile-history-date"');
    expect(app).toContain('onBlockingChange={setHistoryModalOpen}');
    expect(app).toContain('historyWorkspaceRef.current?.dismiss()');
    expect(app).toContain('timerHistoryMoveTargets(');
    expect(app).toContain('repository.moveSolveToSession(solve.id, targetSessionId)');
    expect(app).toContain('moveTargets={historyMoveTargets}');
    expect(app).toContain('onChangeComment={(comment) => updateSolve(historyDetailSolve, { comment })}');
    expect(app).toContain('onChangePenalty={(penalty) => updateSolve(historyDetailSolve, { penalty })}');
    expect(app).toContain('if (expected && historyDetailRef.current !== expected) return;');
    expect(app).toContain('if (committed) closeHistorySolveDetail(historyDetail);');
    expect(app).toContain('if (moved) closeHistorySolveDetail(historyDetail);');
    expect(app).not.toContain('className="mobile-history-filter-grid"');
    expect(app).toContain('openOverlay === TIMER_OVERLAY_IDS.solveDetail');
  });
});
