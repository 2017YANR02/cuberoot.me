// @vitest-environment jsdom

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  resolveKeymap,
  timerKeyDownDecision,
  timerKeyUpDecision,
  timerShouldStopFromExternalPointer,
  type TimerKeyDownContext,
} from '@cuberoot/shared/timer';
import { shouldIgnoreTimerTarget, timerKeyboardTargetContext } from '@cuberoot/timer-ui';

const app = readFileSync(join(process.cwd(), 'src', 'App.tsx'), 'utf8');
const controller = readFileSync(join(
  process.cwd(),
  'src',
  'hooks',
  'use-timer-controller.ts',
), 'utf8');

const base: Omit<TimerKeyDownContext, 'input' | 'phase' | 'timingEnabled'> = {
  bldMemoActive: false,
  keymap: resolveKeymap(undefined),
  modal: 'none',
  multiStageActive: false,
  solveCount: 9,
  target: { noTimerRegion: false, select: false, textEntry: false },
};

describe('Mobile shared keyboard integration', () => {
  it('uses the exact Web decision table for fixed controls and default bindings', () => {
    expect(timerKeyDownDecision({
      ...base,
      input: { code: 'Space' },
      phase: 'idle',
      timingEnabled: false,
    }).command).toEqual({ id: 'next-scramble' });
    expect(timerKeyDownDecision({
      ...base,
      input: { code: 'KeyQ' },
      phase: 'running',
      timingEnabled: true,
    }).command).toEqual({ id: 'press-down', warmupSound: false });
    expect(timerKeyDownDecision({
      ...base,
      input: { code: 'Escape' },
      phase: 'stopped',
      timingEnabled: true,
    }).command).toEqual({ id: 'reset' });
    expect(timerKeyDownDecision({
      ...base,
      input: { code: 'KeyZ' },
      phase: 'stopped',
      timingEnabled: true,
    }).command).toEqual({ id: 'delete-last' });
    expect(timerKeyDownDecision({
      ...base,
      input: { code: 'KeyD', shiftKey: true },
      phase: 'stopped',
      timingEnabled: true,
    }).command).toEqual({ id: 'toggle-dns' });
    expect(timerKeyDownDecision({
      ...base,
      input: { code: 'Digit3' },
      phase: 'stopped',
      timingEnabled: true,
    }).command).toEqual({ id: 'open-solve', offsetFromLast: 3 });
    expect(timerKeyUpDecision({
      input: { code: 'Space' },
      modalOpen: false,
      target: base.target,
      timingEnabled: true,
    }).command).toEqual({ id: 'press-up' });
  });

  it('shares one DOM target classifier and removes the controller keyboard copy', () => {
    const input = document.createElement('input');
    const button = document.createElement('button');
    const link = document.createElement('a');
    const noTimer = document.createElement('div');
    noTimer.dataset.noTimer = '';
    expect(timerKeyboardTargetContext(input)).toMatchObject({ textEntry: true });
    expect(timerKeyboardTargetContext(button)).toMatchObject({ noTimerRegion: true });
    expect(timerKeyboardTargetContext(link)).toMatchObject({ noTimerRegion: true });
    expect(timerKeyboardTargetContext(noTimer)).toMatchObject({ noTimerRegion: true });

    expect(app).toContain('timerKeyDownDecision({');
    expect(app).toContain('timerKeyUpDecision({');
    expect(app).toContain('keymap: keymapRef.current');
    expect(app).toContain('target: timerKeyboardTargetContext(event.target)');
    expect(app).toContain('const attemptCanStart = timerCanStartAttempt({');
    expect(app).toContain('canStart: training ? Boolean(training.activeId) : attemptCanStart');
    expect(controller).toContain('const before = machineRef.current;');
    expect(controller).toContain('timerCanHandleAttemptPress(before.phase, canStartRef.current, smartCubeActiveRef.current?.())');
    expect(app).toContain('timerKeyDownDecision({\n        event: activeEventRef.current,');
    expect(app).toContain('timerKeyUpDecision({\n        spaceHeld: wasHeld,\n        event: activeEventRef.current,');
    expect(app).toContain('smartCubeActive: () => Boolean(smartCubeAttemptDeviceRef.current');
    expect(app).toContain('connectedSmartCubeRef.current && timerSmartCubeStartsAttemptOnTurn(activeEventRef.current)');
    for (const id of [
      'delete-last',
      'toggle-plus2',
      'toggle-dnf',
      'toggle-dns',
      'next-scramble',
      'prev-scramble',
      'toggle-fullscreen',
      'open-solve',
    ]) expect(app).toContain(`case '${id}'`);
    expect(controller).not.toContain("addEventListener('keydown'");
    expect(controller).not.toContain('eventTargetsControl');
  });

  it('ignores data-no-timer targets rendered outside the timing surface', () => {
    const portal = document.createElement('div');
    portal.dataset.noTimer = '';
    const child = document.createElement('span');
    portal.append(child);
    document.body.append(portal);

    expect(timerShouldStopFromExternalPointer('running', false)).toBe(true);
    expect(shouldIgnoreTimerTarget(child)).toBe(true);
    expect(app).toContain('if (shouldIgnoreTimerTarget(event.target)) return;');

    portal.remove();
  });
});
