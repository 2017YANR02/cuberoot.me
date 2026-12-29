import { expect, it } from 'vitest';
import { createTimerStoreSettings, selectedTimerPracticeContent, timerPracticeContents } from '@cuberoot/shared/timer';
import { applyTimerLivePatch, diffTimerLiveSnapshot, parseTimerLiveSnapshot, type TimerLiveSnapshot } from '@cuberoot/shared/timer/live-share';
import { installedLivePresentation } from './installed-live-presentation';

it.each(['manual', 'random', 'wca'] as const)('publishes %s controls, typography, layout and scramble corrections to the shared viewer', source => {
  const settings = createTimerStoreSettings('zh');
  settings.manualScrambles = 'Private list';
  settings.timerFont = 'mono';
  settings.timerFontScale = 1.25;
  settings.scrambleFont = 'sans';
  settings.scrambleFontScale = 1.4;
  settings.soloLayout = { ...settings.soloLayout, timerOffsetY: -30, hideCubePreview: true };
  const content = selectedTimerPracticeContent(timerPracticeContents('222'), '222', 'eg1', null)!;
  const hint = { done: ['R'], corrections: ["F'"], current: 'U', pending: ['L'], complete: false };
  const presentation = installedLivePresentation(content.id, source, settings, { hint, match: false, correctionActive: true }, false);
  const snapshot: TimerLiveSnapshot = {
    state: { ...presentation, context: 'group', sessionName: 'Practice', event: '222', scramble: 'R U L',
      phase: 'idle', elapsedMs: 0, inspectionMs: 0, inspectionSec: 15, sampledAt: 1000, trainingObservation: false,
      lastPenalty: null, timingEnabled: true, hideTime: false, precision: 3, runningPrecision: 3 },
    cube: { connected: true, facelets: null, quaternion: null, moves: [], algAnchored: false }, history: [], attempt: null,
  };
  expect(JSON.stringify(snapshot)).not.toContain(settings.manualScrambles);
  const received = parseTimerLiveSnapshot(JSON.parse(JSON.stringify(snapshot)))!;
  const watched = timerPracticeContents('222', { pllChain: true }).find(item => item.id === received.state.controls?.contentId);
  expect(watched?.timer?.event).toBe('eg1');
  expect(received.state.controls?.source).toBe(source);
  expect(received.state.guidance).toEqual({ hint, match: false, correctionActive: true });
  expect(received.state.appearance).toEqual({ timerFont: 'mono', timerFontScale: 1.25,
    scrambleFont: 'sans', scrambleFontScale: 1.4, soloLayout: settings.soloLayout });
  const next = { ...snapshot, cube: { ...snapshot.cube, connected: false },
    state: { ...snapshot.state, ...installedLivePresentation(content.id, source, settings, null, false) } };
  const patch = diffTimerLiveSnapshot(snapshot, next);
  expect(applyTimerLivePatch(received, patch)?.state.guidance).toEqual({ hint: null, match: null, correctionActive: false });
});
