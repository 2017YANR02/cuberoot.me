import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { mobileBackAction, type MobileBackContext } from './mobile-back';

const app = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8');

const BASE: MobileBackContext = {
  fullscreen: false,
  historyCompareMode: false,
  manualEntryOpen: false,
  mutationBusy: false,
  overlayOpen: false,
  phase: 'idle',
  view: 'timer',
  webDepth: 0,
};

describe('Android Back priority', () => {
  it('cancels every pre-run phase without exiting the app', () => {
    expect(mobileBackAction({ ...BASE, phase: 'holding' })).toBe('cancel-arm');
    expect(mobileBackAction({ ...BASE, phase: 'ready' })).toBe('cancel-arm');
    expect(mobileBackAction({ ...BASE, phase: 'inspecting' })).toBe('cancel-arm');
  });

  it('exits fullscreen before blocking a running attempt', () => {
    expect(mobileBackAction({ ...BASE, fullscreen: true, phase: 'running' }))
      .toBe('exit-fullscreen');
    expect(mobileBackAction({ ...BASE, phase: 'running' })).toBe('block-busy');
  });

  it('dismisses settings before touching the timer or fullscreen behind it', () => {
    expect(mobileBackAction({ ...BASE, view: 'settings', phase: 'ready', fullscreen: true }))
      .toBe('close-subview');
  });

  it('closes overlays and subviews before delegating or exiting', () => {
    expect(mobileBackAction({
      ...BASE,
      fullscreen: true,
      manualEntryOpen: true,
      overlayOpen: true,
      phase: 'running',
    })).toBe('close-overlay');
    expect(mobileBackAction({ ...BASE, manualEntryOpen: true })).toBe('close-manual-entry');
    expect(mobileBackAction({ ...BASE, historyCompareMode: true, view: 'history' }))
      .toBe('close-history-compare');
    expect(mobileBackAction({ ...BASE, view: 'history' })).toBe('close-subview');
    expect(mobileBackAction({ ...BASE, view: 'tools', webDepth: 2 })).toBe('embedded-back');
    expect(mobileBackAction(BASE)).toBe('exit-app');
  });

  it('keeps edge swipes on primary roots and delegates nested pages', () => {
    for (const view of ['timer', 'tools', 'account', 'competition'] as const) {
      expect(mobileBackAction({ ...BASE, view, source: 'edge' })).toBe('stay');
    }
    for (const view of ['tools', 'account', 'competition'] as const) {
      expect(mobileBackAction({ ...BASE, view })).toBe('close-subview');
      expect(mobileBackAction({ ...BASE, view, source: 'edge', webDepth: 1 })).toBe('embedded-back');
    }
    expect(mobileBackAction({ ...BASE, source: 'edge', overlayOpen: true })).toBe('close-overlay');
    expect(mobileBackAction({ ...BASE, source: 'edge', phase: 'running' })).toBe('block-busy');
  });

  it('controls every shared timer popover through one stable overlay id', () => {
    expect(app).toContain('useState<TimerOverlayId | null>(null)');
    expect(app).toContain('const openOverlayRef = useRef<TimerOverlayId | null>(openOverlay)');
    expect(app.match(/onOpenChange=\{handleTimerOverlayOpenChange\}/g)).toHaveLength(6);
    expect(app).toContain('open={openOverlay === TIMER_OVERLAY_IDS.quickPractice}');
    expect(app).toContain('onQuickMenuOpenChange={handleTimerOverlayOpenChange}');
    expect(app).toContain('quickMenuOpen={openOverlay === TIMER_OVERLAY_IDS.historyQuickMenu}');
    expect(app).toContain('open={openOverlay === TIMER_OVERLAY_IDS.puzzlePicker}');
    expect(app).toContain('open={openOverlay === TIMER_OVERLAY_IDS.scrambleSource}');
    expect(app).toContain('open={openOverlay === TIMER_OVERLAY_IDS.practiceContent}');
    expect(app).toContain('open={openOverlay === TIMER_OVERLAY_IDS.practiceMethod}');
    expect(app).toContain("handleTimerOverlayOpenChange(open, { id: TIMER_OVERLAY_IDS.practiceMethod, reason: 'trigger' })");
    // Competition browsing now lives inside the controlled scramble-source menu.
    expect(app).toContain('realMenuContent={<div ref={setWcaSourceSlot} hidden={!!host.nativeCompetitionPicker} />}');
    expect(app).toContain('wcaSourceSlot && createPortal(<TimerWcaSourceConfig');
    expect(app).toContain('popupContainer={wcaSourceSlot}');
    expect(app).toContain('open={openOverlay === TIMER_OVERLAY_IDS.sessionSwitcher}');
    expect(app).toContain('openOverlay === TIMER_OVERLAY_IDS.smartCubeDevice');
    expect(app).toMatch(/open=\{openOverlay === TIMER_OVERLAY_IDS\.wcaScrambleMarks\s+&& wcaMarksOverlayIdentityRef\.current === currentWcaMarkIdentity\}/);
    expect(app).toContain('openOverlay === TIMER_OVERLAY_IDS.historyCompare');
    expect(app).toContain('openOverlay === TIMER_OVERLAY_IDS.solveDetail');
    expect(app).toContain('<TimerHistoryWorkspace');
    expect(app).toContain('onBlockingChange={setHistoryModalOpen}');
    expect(app).toContain('historyWorkspaceRef.current?.dismiss()');
    expect(app).toContain('if (statsOpenRef.current) { setStatsOpen(false); return; }');
    expect(app).toContain('const timerOverlayBlocking = timerPanelBlocking || openOverlay !== null');
    expect(app).toContain('<TimerSolveDetailModal');
    expect(app).toContain('<TimerSmartCubeDeviceModal');
    expect(app).toContain('overlayOpen: openOverlayRef.current !== null');
    expect(app).toContain('openOverlay !== TIMER_OVERLAY_IDS.wcaScrambleMarks');
    expect(app).toContain('!wcaMarksIdentityChanged');
    expect(app).toMatch(/if \(action === 'close-overlay'\) \{[\s\S]*?openOverlayRef\.current = null;[\s\S]*?setOpenOverlay\(null\);/);
  });

  it('removes a late host listener after React cleanup wins the race', () => {
    const registration = app.slice(
      app.indexOf('host.addBackButtonListener((source) =>'),
      app.indexOf("document.addEventListener('fullscreenchange'"),
    );
    expect(registration).toContain('if (!active) {');
    expect(registration).toContain('void handle.remove();');
    expect(registration).toMatch(/return \(\) => \{\s*active = false;\s*void removeListener\?\.\(\);/);
  });
});
