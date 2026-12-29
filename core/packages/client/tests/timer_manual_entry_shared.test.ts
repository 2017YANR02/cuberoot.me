// @vitest-environment jsdom

import ManualEntryModal from '../app/[lang]/timer/_components/ManualEntryModal';
import { formatScrambleForEvent } from '@cuberoot/shared/sq1-notation';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, createElement, createRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  checkTimerFmcSolvedness,
  createTimerManualEntryDraft,
  parseTimerFmcSolution,
  timerManualEntryCopy,
  timerQuickTimeText,
  validateTimerManualEntry,
  type TimerManualEntryDraft,
  type TimerManualEntryError,
} from '@cuberoot/shared/timer';
import {
  TimingSurface,
  TimerManualInput,
  TimerManualEntryModal,
  type TimerManualEntryLabels,
} from '@cuberoot/timer-ui';

function draft(patch: Partial<TimerManualEntryDraft> = {}): TimerManualEntryDraft {
  return { ...createTimerManualEntryDraft('333', "R U R' U'"), ...patch };
}

const labels: TimerManualEntryLabels = {
  backspace: 'Backspace',
  attempted: 'Attempted',
  attemptedPlaceholder: 'e.g. 13',
  cancel: 'Cancel',
  comment: 'Comment',
  commentPlaceholder: 'Optional notes',
  error: (error: TimerManualEntryError) => `error:${error}`,
  fmcChecking: (count) => `checking:${count}`,
  fmcComment: 'FMC comment',
  fmcInvalidToken: (token) => `invalid:${token}`,
  fmcMoveCount: 'Move count',
  fmcMoveCountPlaceholder: 'e.g. 26',
  fmcSolved: (count) => `solved:${count}`,
  fmcSolution: 'Solution',
  fmcSolutionPlaceholder: 'e.g. moves',
  fmcUnchecked: (count) => `unchecked:${count}`,
  fmcUnsolved: (count) => `unsolved:${count}`,
  mbldDnf: '9f12c DNF',
  mbldPoints: (points) => `points:${points}`,
  mbldTime: 'MBLD time',
  mbldTimePlaceholder: 'e.g. 58:02',
  penalty: 'Penalty',
  save: 'Save',
  scramble: 'Scramble',
  solved: 'Solved',
  solvedPlaceholder: 'e.g. 11',
  time: 'Time',
  timePlaceholder: 'e.g. 12.34',
  title: 'Manual entry',
};

function setValue(input: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const prototype = input instanceof HTMLTextAreaElement
    ? HTMLTextAreaElement.prototype
    : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('shared timer manual-entry rules', () => {
  it('provides one complete English/Simplified-Chinese copy contract to both hosts', () => {
    expect(timerManualEntryCopy('en')).toMatchObject({
      title: 'Manual entry',
      save: 'Save',
      cancel: 'Cancel',
    });
    expect(timerManualEntryCopy('zh-Hans')).toMatchObject({
      title: '手动录入成绩',
      save: '保存',
      cancel: '取消',
    });
    expect(timerManualEntryCopy('zh-Hans').error('mbld-time-invalid')).toContain('58:02');
  });

  it('covers normal time syntax, every penalty, fallback scramble, and comments', () => {
    expect(validateTimerManualEntry(draft({ time: '12.34' })).value).toMatchObject({
      timeMs: 12_340,
      penalty: 'ok',
      scramble: "R U R' U'",
    });
    expect(validateTimerManualEntry(draft({ time: '1:02.34', penalty: 'DNS' })).value).toMatchObject({
      timeMs: 62_340,
      penalty: 'DNS',
    });
    expect(validateTimerManualEntry(draft({ time: '+2 12.34', penalty: 'DNF' })).value).toMatchObject({
      timeMs: 10_340,
      penalty: '+2',
    });
    expect(validateTimerManualEntry(draft({ time: '12.34+2' })).value).toMatchObject({
      timeMs: 12_340,
      penalty: '+2',
    });
    expect(validateTimerManualEntry(draft({ time: 'DNF', penalty: '+2' })).value?.penalty).toBe('DNF');
    expect(validateTimerManualEntry(draft({ time: 'DNS', penalty: '+2' })).value?.penalty).toBe('DNS');
    expect(validateTimerManualEntry(draft({
      time: '12',
      scramble: '  F2  ',
      comment: '  note  ',
    })).value).toMatchObject({ scramble: 'F2', comment: 'note' });
  });

  it('returns stable error codes for every normal-time failure', () => {
    expect(validateTimerManualEntry(draft()).error).toBe('time-required');
    expect(validateTimerManualEntry(draft({ time: '1:60' })).error).toBe('time-invalid');
    for (const time of ['+2 abc', '+2 1:60', '+2 +2 1.99']) {
      expect(validateTimerManualEntry(draft({ time })).error).toBe('time-invalid');
    }
    expect(validateTimerManualEntry(draft({ time: '+2 1.99' })).error).toBe('plus-two-under-two');
    expect(validateTimerManualEntry(draft({ time: '0' })).error).toBe('time-invalid');
  });

  it('strictly parses FMC notation and counts OBTM without a second parser', () => {
    expect(parseTimerFmcSolution("Rw U x M // first\nE' S # second")).toEqual({
      kind: 'parsed',
      count: 8,
      normalized: "Rw U x M E' S",
    });
    expect(parseTimerFmcSolution("R U Q R'")).toEqual({ kind: 'invalid', token: 'Q' });
    expect(parseTimerFmcSolution(' // only a comment')).toEqual({ kind: 'empty' });
  });

  it('uses the shared cube-state oracle for FMC solvedness', async () => {
    const inverse = parseTimerFmcSolution("U R U' R'");
    const incomplete = parseTimerFmcSolution("U R U'");
    expect(inverse.kind).toBe('parsed');
    expect(incomplete.kind).toBe('parsed');
    if (inverse.kind !== 'parsed' || incomplete.kind !== 'parsed') return;
    await expect(checkTimerFmcSolvedness("R U R' U'", inverse)).resolves.toBe('solved');
    await expect(checkTimerFmcSolvedness("R U R' U'", incomplete)).resolves.toBe('unsolved');
  });

  it('covers FMC derived count, override, invalid notation, and solution storage', () => {
    const derived = validateTimerManualEntry(draft({
      event: '333fm',
      fmcSolution: "U R U' R'",
      comment: '  transcribed  ',
    }));
    expect(derived.value).toMatchObject({
      timeMs: 4_000,
      penalty: 'ok',
      comment: "U R U' R'\ntranscribed",
    });
    expect(validateTimerManualEntry(draft({ event: '333fm' })).error).toBe('fmc-required');
    expect(validateTimerManualEntry(draft({ event: '333fm', fmcSolution: 'Q' })).error).toBe('fmc-solution-invalid');
    expect(validateTimerManualEntry(draft({ event: '333fm', fmcMoveCount: '-1' })).error).toBe('fmc-move-count-invalid');
    const override = validateTimerManualEntry(draft({
      event: '333fm',
      fmcMoveCount: '26',
      fmcSolution: 'Q',
    }));
    expect(override.value?.timeMs).toBe(26_000);
    expect(override.fmc).toEqual({ kind: 'invalid', token: 'Q' });
  });

  it.each(['0', '0x1a', '2e1', '26.0', '+26', '2.5', '9007199254740991'])('rejects invalid FMC count %s', fmcMoveCount => {
    expect(validateTimerManualEntry(draft({ event: '333fm', fmcMoveCount })).value).toBeNull();
  });

  it('validates MBLD and derives points plus 9f12c DNF at exact boundaries', () => {
    const valid = validateTimerManualEntry(draft({
      event: '333mbld', mbldSolved: '2', mbldAttempted: '4', time: '58:02',
    }));
    expect(valid.value).toMatchObject({
      timeMs: 3_482_000,
      penalty: 'ok',
      mbld: { solved: 2, attempted: 4 },
    });
    expect(valid.mbld).toMatchObject({ points: 0, dnf: false, result: '2/4 58:02' });

    const onlyOne = validateTimerManualEntry(draft({
      event: '333mbld', mbldSolved: '1', mbldAttempted: '2', time: '10:00',
    }));
    expect(onlyOne.value?.penalty).toBe('DNF');
    expect(onlyOne.mbld).toMatchObject({ points: 0, dnf: true, result: 'DNF (1/2 10:00)' });

    const negative = validateTimerManualEntry(draft({
      event: '333mbld', mbldSolved: '2', mbldAttempted: '6', time: '10:00',
    }));
    expect(negative.value?.penalty).toBe('DNF');
    expect(negative.mbld?.points).toBe(-2);

    expect(validateTimerManualEntry(draft({
      event: '333mbld', mbldSolved: '2', mbldAttempted: '1', time: '10:00',
    })).error).toBe('mbld-attempted-invalid');
    expect(validateTimerManualEntry(draft({
      event: '333mbld', mbldSolved: '-1', mbldAttempted: '2', time: '10:00',
    })).error).toBe('mbld-solved-invalid');
    expect(validateTimerManualEntry(draft({
      event: '333mbld', mbldSolved: '3', mbldAttempted: '2', time: '10:00',
    })).error).toBe('mbld-solved-exceeds-attempted');
    expect(validateTimerManualEntry(draft({
      event: '333mbld', mbldSolved: '2', mbldAttempted: '2', time: 'DNF',
    })).error).toBe('mbld-time-invalid');
  });
});

describe('shared timer manual-entry modal', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    vi.useRealTimers();
    await act(async () => root.unmount());
    host.remove();
  });

  it.each([false, true])('persists SQ1 provenance only for the displayed scramble (custom: %s)', async custom => {
    const onSubmit = vi.fn();
    const scramble = '(1, 0) / (3, -3) /';
    const currentScramble = formatScrambleForEvent('sq1', scramble);
    expect(currentScramble).not.toBe(scramble);
    await act(async () => root.render(createElement(ManualEntryModal, {
      event: 'sq1', currentScramble, onSubmit, onClose: vi.fn(),
      slot: { scramble, wca: { slot: 'Open2026/sq1/r1/A/2' }, caseId: 'shape-2', scrambleSource: null },
    })));
    await act(async () => {
      setValue(host.querySelector<HTMLInputElement>('input:not([type=radio])')!, '12.34');
      if (custom) setValue(host.querySelector<HTMLTextAreaElement>('textarea')!, '(0, -1) /');
    });
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-manual-entry__action--primary')!.click());
    expect(onSubmit).toHaveBeenCalledOnce();
    const solve = onSubmit.mock.calls[0][0];
    expect(solve.timeMs).toBe(12340);
    expect(solve.scramble).toBe(custom ? '(0, -1) /' : scramble);
    expect(solve.scrambleSource).toEqual(custom ? undefined : { kind: 'wca', identity: 'Open2026/sq1/r1/A/2' });
    expect(solve.caseId).toBe(custom ? undefined : 'shape-2');
  });

  it.each([
    ['1234+2', '12.34+2'], ['12345 +2', '1:23.45+2'], ['+2 1234', '+2 12.34'],
    ['12.34+2', '12.34+2'], ['1234+2+2', '1234+2+2'],
    ['1', '0.01'], ['12', '0.12'], ['1234', '12.34'], ['12345', '1:23.45'],
    ['123456', '12:34.56'], ['1020304', '1:02:03.04'], ['6000', '1:00.00'],
    ['12.345', '12.345'], ['1:23.45', '1:23.45'], ['DNF', 'DNF'],
  ])('reads quick entry %s as %s', (raw, expected) => {
    expect(timerQuickTimeText(raw)).toBe(expected);
  });

  it('opens the numeric keypad on touch and saves the same time as physical keys', async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    const surfaceRef = createRef<HTMLDivElement>();
    const renderEntry = (entryId: number) => act(async () => root.render(createElement(TimingSurface, {
      layout: 'solo', phase: 'idle', colorClass: '', surfaceRef,
      digits: createElement(TimerManualInput, {
        currentScramble: entryId === 1 ? 'R U' : 'F R', event: '333', entryId,
        labels, disabled: false, onOpen: vi.fn(), onSubmit,
      }),
    })));
    await renderEntry(1);
    const input = host.querySelector('input')!;
    await act(async () => {
      input.dispatchEvent(Object.assign(new Event('pointerdown', { bubbles: true, cancelable: true }), { pointerType: 'touch' }));
    });
    const keys = [...host.querySelectorAll('button')];
    expect(keys.map(k => k.textContent).join('')).toBe('123456789⌫0✓+2DNFDNS');
    expect(keys[0].dispatchEvent(new Event('touchstart', { bubbles: true, cancelable: true }))).toBe(true);
    for (const key of '125⌫34') await act(async () => keys.find(k => k.textContent === key)!.click());
    expect(input.value).toBe('12.34');
    await act(async () => keys[11].click());
    await renderEntry(2);
    expect(input.value).toBe('');
    expect(input.inputMode).toBe('none');
    expect(document.activeElement).toBe(input);
    expect(host.querySelector('button')).toBe(keys[0]);
    for (const key of '1234✓') await act(async () => keys.find(k => k.textContent === key)!.click());
    await act(async () => input.blur());
    expect(host.querySelector('button')).toBeNull();
    await act(async () => setValue(input, '1234'));
    await act(async () => { input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' })); });
    expect(onSubmit).toHaveBeenCalledTimes(3);
    expect(onSubmit.mock.calls[1][0].scramble).toBe('F R');
    for (const [value] of onSubmit.mock.calls) expect(value.timeMs).toBe(12340);
  });

  it.each(['', '0', '00'])('shows a visible error for keypad input "%s" and clears it on edit', async raw => {
    const onSubmit = vi.fn();
    await act(async () => root.render(createElement(TimerManualInput, {
      currentScramble: 'R U', event: '333', labels, disabled: false, onOpen: vi.fn(), onSubmit,
    })));
    const input = host.querySelector('input')!;
    await act(async () => {
      input.dispatchEvent(Object.assign(new Event('pointerdown', { bubbles: true, cancelable: true }), { pointerType: 'touch' }));
    });
    expect(input.readOnly).toBe(true);
    const tap = (key: string) => act(async () => {
      [...host.querySelectorAll('button')].find(button => button.textContent === key)!.click();
    });
    for (const key of raw) await tap(key);
    await tap('✓');
    expect(onSubmit).not.toHaveBeenCalled();
    const error = host.querySelector('[role="alert"]')!;
    expect(error.textContent).toBe(labels.error('time-invalid'));
    expect(input.getAttribute('aria-describedby')).toBe(error.id);
    await tap('1');
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });

  it('accepts quick penalties from the touch keypad and keyboard', async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    await act(async () => root.render(createElement(TimerManualInput, {
      currentScramble: 'R U', event: '333', labels, disabled: false, onOpen: vi.fn(), onSubmit,
    })));
    const input = host.querySelector('input')!;
    await act(async () => {
      input.dispatchEvent(Object.assign(new Event('pointerdown', { bubbles: true, cancelable: true }), { pointerType: 'touch' }));
    });
    const tap = (key: string) => act(async () => {
      [...host.querySelectorAll('button')].find(button => button.textContent === key)!.click();
    });
    for (const key of ['1', '2', '3', '4', '+2', '⌫', '+2']) await tap(key);
    expect(input.value).toBe('12.34+2');
    for (const key of ['✓', 'DNF', '✓', 'DNS', '✓']) await tap(key);
    await act(async () => input.blur());
    await act(async () => setValue(input, '1234+2'));
    await act(async () => { input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' })); });
    expect(onSubmit.mock.calls.map(([solve]) => [solve.penalty, solve.timeMs])).toEqual([
      ['+2', 12340], ['DNF', 0], ['DNS', 0], ['+2', 12340],
    ]);
  });

  it('accepts a time directly without a dialog and clears only after a successful save', async () => {
    const onSubmit = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const onOpen = vi.fn();
    await act(async () => root.render(createElement(TimerManualInput, {
      currentScramble: 'R U', event: '333', labels, disabled: false, onOpen, onSubmit,
    })));
    const input = host.querySelector('input')!;
    const enter = async (text: string) => {
      await act(async () => setValue(input, text));
      await act(async () => {
        input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }));
      });
    };
    await enter('1:75');
    expect(input.validity.valid).toBe(false);
    expect(host.querySelector('[role="alert"]')?.textContent).toBe(labels.error('time-invalid'));
    expect(onSubmit).not.toHaveBeenCalled();
    await enter('12.34');
    expect(input.value).toBe('12.34');
    await enter('12.34+2');
    expect(onSubmit).toHaveBeenLastCalledWith({ event: '333', scramble: 'R U', timeMs: 12340, penalty: '+2' });
    expect(input.value).toBe('');
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('submits normal DNS with the displayed scramble and returns focus on close', async () => {
    const onClose = vi.fn();
    const onSubmit = vi.fn();
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();
    await act(async () => root.render(createElement(TimerManualEntryModal, {
      currentScramble: "R U R'",
      event: '333',
      labels,
      onClose,
      onSubmit,
    })));
    await act(async () => new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    }));
    const dialog = host.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog).not.toBeNull();
    expect(document.activeElement).toBe(host.querySelector('input[placeholder="e.g. 12.34"]'));

    await act(async () => {
      setValue(host.querySelector<HTMLInputElement>('input[placeholder="e.g. 12.34"]')!, '12.34');
      host.querySelector<HTMLInputElement>('input[value="DNS"]')!.click();
    });
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-manual-entry__action--primary')!.click());
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      event: '333', penalty: 'DNS', scramble: "R U R'", timeMs: 12_340,
    }));

    await act(async () => root.unmount());
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
    root = createRoot(host);
  });

  it('renders FMC validation and rejects a bad token without an override', async () => {
    const onSubmit = vi.fn();
    await act(async () => root.render(createElement(TimerManualEntryModal, {
      currentScramble: "R U R' U'",
      event: '333fm',
      labels,
      onClose: vi.fn(),
      onSubmit,
    })));
    const solution = host.querySelector<HTMLTextAreaElement>('textarea[placeholder="e.g. moves"]')!;
    await act(async () => setValue(solution, 'Q'));
    expect(host.textContent).toContain('invalid:Q');
    expect(host.querySelector<HTMLButtonElement>('.timer-manual-entry__action--primary')!.disabled).toBe(true);

    await act(async () => setValue(solution, "U R U' R'"));
    await vi.waitFor(() => expect(host.textContent).toContain('solved:4'));
    expect(host.querySelector<HTMLButtonElement>('.timer-manual-entry__action--primary')!.disabled).toBe(false);
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-manual-entry__action--primary')!.click());
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ timeMs: 4_000, penalty: 'ok' }));
  });

  it.each(['DNF', 'DNS'])('allows an FMC %s without a move count or solution', async penalty => {
    const onSubmit = vi.fn();
    await act(async () => root.render(createElement(TimerManualEntryModal, {
      currentScramble: 'R', event: '333fm', labels, onClose: vi.fn(), onSubmit,
    })));
    expect(host.querySelector('input[value="+2"]')).toBeNull();
    await act(async () => host.querySelector<HTMLInputElement>(`input[value="${penalty}"]`)!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-manual-entry__action--primary')!.click());
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ timeMs: 0, penalty }));
  });

  it('blocks a previously solved FMC draft when the scramble changes, even with a count override', async () => {
    const onSubmit = vi.fn();
    await act(async () => root.render(createElement(TimerManualEntryModal, {
      currentScramble: 'R', event: '333fm', labels, onClose: vi.fn(), onSubmit,
    })));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await act(async () => setValue(host.querySelector<HTMLTextAreaElement>('textarea')!, "R'"));
    const save = host.querySelector<HTMLButtonElement>('.timer-manual-entry__action--primary')!;
    expect(save.disabled).toBe(true);
    await act(async () => vi.advanceTimersByTimeAsync(199));
    expect(save.disabled).toBe(true);
    await act(async () => vi.advanceTimersByTimeAsync(1));
    expect(save.disabled).toBe(false);
    await act(async () => setValue(host.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!, '26'));
    await act(async () => setValue(host.querySelector<HTMLTextAreaElement>('textarea[placeholder="R"]')!, 'U'));
    expect(save.disabled).toBe(true);
    await act(async () => vi.advanceTimersByTimeAsync(200));
    expect(host.textContent).toContain('unsolved:1');
    await act(async () => save.click());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows and submits a rule-derived MBLD DNF', async () => {
    const onSubmit = vi.fn();
    await act(async () => root.render(createElement(TimerManualEntryModal, {
      currentScramble: 'multi scramble',
      event: '333mbld',
      labels,
      onClose: vi.fn(),
      onSubmit,
    })));
    const inputs = [...host.querySelectorAll<HTMLInputElement>('.timer-manual-entry__input')];
    await act(async () => {
      setValue(inputs[0], '1');
      setValue(inputs[1], '2');
      setValue(inputs[2], '10:00');
    });
    expect(host.textContent).toContain('DNF (1/2 10:00)');
    expect(host.textContent).toContain('points:0');
    expect(host.textContent).toContain('9f12c DNF');
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-manual-entry__action--primary')!.click());
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      penalty: 'DNF',
      mbld: { solved: 1, attempted: 2 },
    }));
  });

  it('closes with Escape and traps Tab inside the dialog', async () => {
    const onClose = vi.fn();
    await act(async () => root.render(createElement(TimerManualEntryModal, {
      currentScramble: '',
      event: '333',
      labels,
      onClose,
      onSubmit: vi.fn(),
    })));
    const focusable = [...host.querySelectorAll<HTMLElement>('button:not([disabled]), input, textarea')];
    focusable[focusable.length - 1].focus();
    const tab = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Tab' });
    focusable[focusable.length - 1].dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(focusable[0]);

    const shiftTab = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'Tab',
      shiftKey: true,
    });
    focusable[0].dispatchEvent(shiftTab);
    expect(shiftTab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(focusable[focusable.length - 1]);

    focusable[focusable.length - 1].dispatchEvent(new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'Escape',
    }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('preserves the draft on drag-out/cancel and only dismisses a complete backdrop click', async () => {
    const onClose = vi.fn();
    const onSubmit = vi.fn();
    const previousOverflow = document.body.style.overflow;
    await act(async () => root.render(createElement(TimerManualEntryModal, {
      currentScramble: 'R U', event: '333', labels, onClose, onSubmit,
    })));
    const overlay = host.querySelector<HTMLElement>('.timer-manual-entry__overlay')!;
    const comment = host.querySelector<HTMLTextAreaElement>('textarea[placeholder="Optional notes"]')!;
    await act(async () => setValue(comment, 'Keep this draft'));
    expect(document.body.style.overflow).toBe('hidden');

    // A mouse release outside synthesizes click on the shared ancestor (backdrop).
    await act(async () => {
      comment.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
      overlay.click();
      overlay.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
      overlay.dispatchEvent(new Event('pointercancel', { bubbles: true }));
      overlay.click();
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(comment.value).toBe('Keep this draft');

    await act(async () => {
      overlay.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
      overlay.click();
    });
    expect(onClose).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
    await act(async () => root.render(null));
    expect(document.body.style.overflow).toBe(previousOverflow);
  });

  it('keeps IME-composed text and Space inside the modal instead of the host timer', async () => {
    const onSubmit = vi.fn();
    await act(async () => root.render(createElement(TimerManualEntryModal, {
      currentScramble: 'R U',
      event: '333',
      labels,
      onClose: vi.fn(),
      onSubmit,
    })));
    const time = host.querySelector<HTMLInputElement>('input[placeholder="e.g. 12.34"]')!;
    const comment = host.querySelector<HTMLTextAreaElement>('textarea[placeholder="Optional notes"]')!;
    const leakedShortcut = vi.fn();
    window.addEventListener('keydown', leakedShortcut);
    try {
      await act(async () => {
        comment.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '' }));
        setValue(comment, '中文备注');
        comment.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '中文备注' }));
        comment.dispatchEvent(new KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          key: ' ',
        }));
        setValue(time, '9.87');
      });
      await act(async () => {
        time.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter', isComposing: true }));
        time.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }));
      });
      expect(leakedShortcut).not.toHaveBeenCalled();
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
        comment: '中文备注',
        timeMs: 9_870,
      }));
    } finally {
      window.removeEventListener('keydown', leakedShortcut);
    }
  });
});

describe('website manual-entry adapter', () => {
  it('is a thin consumer of shared UI and has no duplicate form state/parser', () => {
    const source = readFileSync(resolve(
      process.cwd(),
      'app/[lang]/timer/_components/ManualEntryModal.tsx',
    ), 'utf8');
    expect(source).toContain("from '@cuberoot/timer-ui'");
    expect(source).toContain('TimerManualEntryModal');
    expect(source).not.toContain('useState');
    expect(source).not.toContain('parseTimerEntry');
    expect(source).not.toContain('checkMbldEntry');
  });

  it('keeps the shared modal scrollable and non-overflowing with a mobile IME', () => {
    const timerUiEntry = import.meta.resolve('@cuberoot/timer-ui');
    const css = readFileSync(new URL('./manual-entry.css', timerUiEntry), 'utf8');
    expect(css).toMatch(/\.timer-manual-entry__dialog \{[\s\S]*?min-width: 0;[\s\S]*?overflow-x: hidden;[\s\S]*?overflow-y: auto;/);
    expect(css).toContain('env(safe-area-inset-bottom)');
    expect(css).toContain('max-height: min(80vh, calc(100% - 40px));');
    expect(css).toMatch(/@supports \(height: 100dvh\)[\s\S]*?max-height: min\(80dvh, calc\(100% - 40px\)\);/);
    expect(css).toMatch(/@media \(max-width: 640px\)[\s\S]*?max-height: 88vh;/);
    expect(css).toMatch(/@media \(max-width: 640px\)[\s\S]*?max-height: 88dvh;/);
    expect(css).toMatch(/\.timer-manual-entry__input,[\s\S]*?\.timer-manual-entry__textarea \{[\s\S]*?min-height: 44px;[\s\S]*?font-size: 16px;/);
    expect(css).toMatch(/@media \(max-width: 340px\)[\s\S]*?grid-template-columns: minmax\(0, 1fr\);/);
  });
});
