// @vitest-environment jsdom

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  isNetBattleIgnoredRunningKey,
  resolveNetBattlePressDownAction,
} from '@/app/[lang]/timer/_shell/NetBattleView';

describe('NetBattleView input guards', () => {
  it('ignores pure modifier keys and browser shortcut chords while running', () => {
    for (const key of ['Shift', 'Control', 'Alt', 'Meta']) {
      expect(isNetBattleIgnoredRunningKey({ key, metaKey: false, ctrlKey: false, altKey: false })).toBe(true);
    }
    expect(isNetBattleIgnoredRunningKey({ key: 'r', metaKey: true, ctrlKey: false, altKey: false })).toBe(true);
    expect(isNetBattleIgnoredRunningKey({ key: 'Tab', metaKey: false, ctrlKey: false, altKey: true })).toBe(true);
    expect(isNetBattleIgnoredRunningKey({ key: 'c', metaKey: false, ctrlKey: true, altKey: false })).toBe(true);

    expect(isNetBattleIgnoredRunningKey({ key: ' ', metaKey: false, ctrlKey: false, altKey: false })).toBe(false);
    expect(isNetBattleIgnoredRunningKey({ key: 'a', metaKey: false, ctrlKey: false, altKey: false })).toBe(false);
    expect(isNetBattleIgnoredRunningKey({ key: 'Escape', metaKey: false, ctrlKey: false, altKey: false })).toBe(false);
  });

  it('blocks manual pressDown during synchronized 3-2-1 countdown (startAt !== null)', () => {
    expect(resolveNetBattlePressDownAction({
      phase: 'idle',
      canSolve: true,
      hasMyResult: false,
      roundSettled: false,
      startAt: Date.now() + 3000,
      gated: true,
    })).toBe('ignore');

    expect(resolveNetBattlePressDownAction({
      phase: 'idle',
      canSolve: true,
      hasMyResult: false,
      roundSettled: false,
      startAt: Date.now() + 3000,
      gated: false,
    })).toBe('ignore');

    // When countdown has not started, gated rooms toggle ready; ungated rooms arm/start.
    expect(resolveNetBattlePressDownAction({
      phase: 'idle',
      canSolve: true,
      hasMyResult: false,
      roundSettled: false,
      startAt: null,
      gated: true,
    })).toBe('toggle-ready');

    expect(resolveNetBattlePressDownAction({
      phase: 'idle',
      canSolve: true,
      hasMyResult: false,
      roundSettled: false,
      startAt: null,
      gated: false,
    })).toBe('start-or-arm');

    // Running solves can still be stopped regardless of startAt.
    expect(resolveNetBattlePressDownAction({
      phase: 'running',
      canSolve: true,
      hasMyResult: false,
      roundSettled: false,
      startAt: Date.now(),
      gated: true,
    })).toBe('stop');

    // Settled result advances to next round.
    expect(resolveNetBattlePressDownAction({
      phase: 'stopped',
      canSolve: false,
      hasMyResult: true,
      roundSettled: true,
      startAt: null,
      gated: false,
    })).toBe('advance');
  });

  it('cancels the press (not onPressUp) on pointercancel', () => {
    const src = readFileSync(
      path.resolve(process.cwd(), 'app/[lang]/timer/_shell/NetBattleView.tsx'),
      'utf8',
    );
    expect(src).toContain('const pressCancelRef = useRef(timer.cancelPress)');
    expect(src).toMatch(/el\.addEventListener\('pointercancel',\s*cancel\)/);
    expect(src).not.toMatch(/el\.addEventListener\('pointercancel',\s*up\)/);
  });
});
