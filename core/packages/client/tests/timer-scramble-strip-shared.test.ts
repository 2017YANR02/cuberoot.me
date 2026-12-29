// @vitest-environment jsdom

import LegacyScrambleHintText from '@/app/[lang]/timer/_components/ScrambleHintText';
import {
  TimerScrambleHintText,
  TimerScrambleStrip,
  TimerWcaScrambleSource,
  shouldIgnoreTimerTarget,
  type TimerScrambleStripProps,
} from '@cuberoot/timer-ui';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cubeMove, SOLVED_3X3 } from '@cuberoot/puzzle-solvers/timer-333-cube';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { createSmartCubeGuidanceController } from '@cuberoot/shared/smart-cube/scramble-guidance';

const labels: TimerScrambleStripProps['verificationLabels'] = {
  copiedCorrection: 'Copied the scramble',
  correction: 'Back to scramble',
  correctionTitle: 'Correction path explanation',
  mismatch: 'Doesn’t match',
  ready: 'Scrambled',
};

describe('shared TimerScrambleStrip', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function render(overrides: Partial<TimerScrambleStripProps> = {}) {
    const props: TimerScrambleStripProps = {
      copiedLabel: 'Copied',
      scramble: "R U R' U' F2",
      verificationLabels: labels,
      ...overrides,
    };
    act(() => root.render(createElement(TimerScrambleStrip, props)));
    return host.querySelector<HTMLElement>('.scramble-strip')!;
  }

  it('keeps completed undo moves in place with the normal completion animation and unchanged length', () => {
    const strip = render({ hint: { done: ['R'], corrections: ["F'", 'L2'], current: 'U', pending: ['B'], complete: false } });
    const originalNodes = [...host.querySelectorAll<HTMLElement>('.scramble-move')];
    const originalText = strip.querySelector('.scramble-moves')?.textContent;
    const originalScale = strip.style.getPropertyValue('--scramble-length-scale');
    expect([...host.querySelectorAll('.scramble-move')].map(node => [node.textContent, node.getAttribute('data-hint')]))
      .toEqual([['R', 'done'], ["F'", 'correction'], ['L2', 'correction'], ['U', 'current'], ['B', 'pending']]);
    render({ hint: { done: ['R'], corrections: ['L2'], current: 'U', pending: ['B'], complete: false } });
    expect(originalNodes[1].dataset.hint).toBe('done');
    expect(originalNodes[1].dataset.completing).toBe('true');
    expect(originalNodes[1].dataset.correctionCompleting).toBe('true');
    // Keep the L2 slot while the visible instruction counts down.
    render({ hint: { done: ['R'], corrections: ['L'], current: 'U', pending: ['B'], complete: false } });
    expect(originalNodes[2].dataset.remaining).toBe('L');
    expect(originalNodes[2].textContent).toBe('L2');
    expect(originalNodes[2].dataset.hint).toBe('correction');
    render({ hint: { done: ['R'], current: 'U', pending: ['B'], complete: false } });
    expect(host.querySelectorAll('[data-hint="correction"]')).toHaveLength(0);
    expect(host.querySelector('[data-hint="current"]')?.textContent).toBe('U');
    expect([...host.querySelectorAll('.scramble-move')]).toEqual(originalNodes);
    expect(originalNodes[2].dataset.completing).toBe('true');
    expect(strip.querySelector('.scramble-moves')?.textContent).toBe(originalText);
    expect(strip.style.getPropertyValue('--scramble-length-scale')).toBe(originalScale);
    render({ hint: { done: ['R', 'U'], current: 'B', pending: [], complete: false } });
    expect([...host.querySelectorAll('.scramble-move')]).toEqual(originalNodes);
    expect(originalNodes[3].dataset.hint).toBe('done');
  });

  it('retains a correction merged with the final normal move through target completion without duplicating it', () => {
    const strip = render({ scramble: 'R U', hint: { done: ['R'], corrections: ['U2'], current: null, pending: [], complete: false } });
    const node = strip.querySelectorAll<HTMLElement>('.scramble-move')[1];
    render({ scramble: 'R U', hint: { done: ['R'], corrections: ['U'], current: null, pending: [], complete: false } });
    render({ scramble: 'R U', match: true, hint: null });
    expect(strip.querySelectorAll('.scramble-move')).toHaveLength(2);
    expect(strip.querySelectorAll('.scramble-move')[1]).toBe(node);
    expect(node.textContent).toBe('U2');
    expect(node.dataset.hint).toBe('done');
    expect(node.dataset.correctionCompleting).toBe('true');
    render({ scramble: 'L D', hint: { done: [], current: 'L', pending: ['D'], complete: false } });
    expect(strip.querySelector('.scramble-moves')?.textContent).toBe('L D');
  });

  it('preserves completed correction history across another error but clears it on replanning', () => {
    const strip = render({ scramble: 'R U B', hint: { done: ['R'], corrections: ["F'"], current: 'U', pending: ['B'], complete: false } });
    render({ scramble: 'R U B', hint: { done: ['R'], current: 'U', pending: ['B'], complete: false } });
    const doneCorrection = strip.querySelectorAll('.scramble-move')[1];
    render({ scramble: 'R U B', hint: { done: ['R'], corrections: ["L'"], current: 'U', pending: ['B'], complete: false } });
    render({ scramble: 'R U B', hint: { done: ['R'], corrections: ['L2'], current: 'U', pending: ['B'], complete: false } });
    expect(strip.querySelectorAll('.scramble-move')[1]).toBe(doneCorrection);
    expect([...strip.querySelectorAll('[data-hint="done"]')].map(node => node.textContent)).toEqual(['R', "F'"]);
    expect(strip.querySelector('[data-hint="correction"]')?.textContent).toBe('L2');
    render({ scramble: 'R U B', match: false, hint: null });
    render({ scramble: 'R U B', hint: { done: [], current: 'D', pending: ['F2'], complete: false } });
    expect(strip.querySelector('.scramble-moves')?.textContent).toBe('D F2');
  });

  it.each(['B', "B'"])('keeps the remaining %s through a split red correction and a restart', quarter => {
    const scramble = 'B2 R2';
    const controller = createSmartCubeGuidanceController({ solve: async () => null });
    controller.setConnected(true);
    controller.setContext({ id: 1, scramble, targetFacelets: smartCubeTargetFacelets(scramble)! });
    let facelets = SOLVED_3X3;
    const turn = (move: string) => {
      facelets = cubeMove(facelets, move);
      render({ scramble, ...controller.observe(facelets, move).state });
    };
    const strip = render({ scramble, ...controller.syncFacelets(facelets) });
    const normal = strip.querySelector<HTMLElement>('.scramble-move')!;
    turn(quarter);
    expect(normal.dataset.remaining).toBe(quarter);
    expect(normal.textContent).toBe('B2');
    turn('U');
    turn('U');
    const undo = strip.querySelector<HTMLElement>('[data-hint="correction"]')!;
    expect(undo.textContent).toBe('U2');
    turn("U'");
    expect(undo.textContent).toBe('U2');
    expect(undo.dataset.remaining).toBe("U'");
    expect(strip.querySelector('[data-hint="current"]')).toBe(normal);
    expect(normal.dataset.remaining).toBe(quarter);
    turn("U'");
    expect(undo.textContent).toBe('U2');
    expect(undo.dataset.remaining).toBeUndefined();
    expect(normal.dataset.remaining).toBe(quarter);
    turn(quarter === 'B' ? "B'" : 'B');
    expect(normal.textContent).toBe('B2');
    expect(normal.dataset.remaining).toBeUndefined();
    turn(quarter);
    turn(quarter);
    expect(normal.dataset.hint).toBe('done');
    expect(normal.textContent).toBe('B2');
    expect(strip.querySelector('[data-hint="current"]')?.textContent).toBe('R2');
    controller.dispose();
  });

  it('retains completed correction and normal moves when a GAN batch ends with a new error', () => {
    const scramble = 'R U B';
    const controller = createSmartCubeGuidanceController({
      solve: async () => null,
      onChange: state => root.render(createElement(TimerScrambleStrip, {
        scramble, copiedLabel: 'Copied', verificationLabels: labels, ...state,
      })),
    });
    let facelets = SOLVED_3X3;
    const turn = (move: string) => {
      facelets = cubeMove(facelets, move);
      controller.observe(facelets, move);
    };
    act(() => {
      controller.setConnected(true);
      controller.setContext({ id: 1, scramble, targetFacelets: smartCubeTargetFacelets(scramble)! });
      controller.syncFacelets(facelets);
      turn('R');
    });
    act(() => turn('F'));
    const correction = host.querySelector<HTMLElement>('[data-hint="correction"]')!;
    const normal = host.querySelector<HTMLElement>('[data-hint="current"]')!;
    // One act, just like a synchronous BLE history batch: only the last state renders.
    act(() => { turn("F'"); turn('U'); turn('L'); });
    expect([...host.querySelectorAll('.scramble-move')].map(node => [node.textContent, node.getAttribute('data-hint')]))
      .toEqual([['R', 'done'], ["F'", 'done'], ['U', 'done'], ["L'", 'correction'], ['B', 'current']]);
    expect(host.querySelectorAll('.scramble-move')[1]).toBe(correction);
    expect(host.querySelectorAll('.scramble-move')[2]).toBe(normal);
    expect(correction.dataset.correctionCompleting).toBe('true');
    controller.dispose();
  });

  it('keeps Web classes, font tiers, copy feedback and match data without status captions', () => {
    const activate = vi.fn();
    const strip = render({
      children: createElement('div', { className: 'scramble-src-row' },
        createElement('button', { type: 'button' }, 'Answer')),
      compact: true,
      copied: true,
      font: 'sans',
      fontScale: 1.25,
      match: true,
      nonOptimal: { label: 'non-optimal', title: 'Original WCA scramble' },
      onActivate: activate,
    });

    expect(strip.className).toBe('scramble-strip sf-sans compact');
    expect(strip.getAttribute('data-scramble-match')).toBe('ok');
    expect(strip.style.getPropertyValue('--scramble-scale')).toBe('1.25');
    const text = strip.querySelector<HTMLElement>('.scramble-text')!;
    expect(text.textContent).toContain("R U R' U' F2");
    expect(strip.querySelector('.scramble-copied-tail')?.textContent).toBe('F2');
    expect(strip.querySelector('.scramble-copied-check')?.getAttribute('aria-label')).toBe('Copied');
    expect(strip.querySelector('.scramble-nonopt')?.textContent).toBe('non-optimal');
    expect(strip.querySelector('.scramble-verify')).toBeNull();
    expect(strip.lastElementChild?.className).toBe('scramble-src-row');
    expect(strip.getAttribute('role')).toBeNull();
    expect(text).toBeInstanceOf(HTMLButtonElement);
    expect(text.textContent).not.toContain('Answer');
    expect(shouldIgnoreTimerTarget(strip.querySelector('.scramble-moves'))).toBe(true);

    act(() => text.click());
    expect(activate).toHaveBeenCalledOnce();
    act(() => strip.querySelector<HTMLButtonElement>('.scramble-src-row button')!.click());
    expect(activate).toHaveBeenCalledOnce();
  });

  it('keeps space-free Square-1 scrambles wrappable instead of making the whole string nowrap', () => {
    const strip = render({ scramble: '-5/22/-3/1-5/0-3/-3/2/0-3,1/0-3/-2/2-1' });
    expect(strip.querySelector('.scramble-moves')?.textContent).toContain('-5/22/-3/1-5/0-3/-3/2/0-3,1/0-3/-2/2-1');
    expect(strip.querySelector('.scramble-moves > .scramble-copied-tail')).toBeNull();
  });

  it.each([false, true])('keeps copy with the scramble throughout an attempt (interactive: %s)', interactive => {
    const onActivate = interactive ? vi.fn() : undefined;
    const clipboard = { localize: ({ en }: { en: string }) => en, writeText: vi.fn() };
    const strip = render({ clipboard, onActivate });
    const wrapper = strip.querySelector('.scramble-text')!;
    const moves = strip.querySelector('.scramble-moves');
    const last = strip.querySelector('.scramble-copied-tail');
    const button = strip.querySelector<HTMLButtonElement>('.timer-scramble-copy')!;
    expect(button.disabled).toBe(false);
    for (const phase of ['inspecting', 'holding', 'ready', 'running'] as const) {
      render({ clipboard: { ...clipboard, phase }, onActivate });
      expect(strip.querySelector('.timer-scramble-copy')).toBe(button);
      expect(strip.querySelector('.scramble-text')).toBe(wrapper);
      expect(strip.querySelector('.scramble-moves')).toBe(moves);
      expect(strip.querySelector('.scramble-copied-tail')).toBe(last);
      expect(wrapper.classList.contains('has-copy')).toBe(true);
      expect(button.disabled).toBe(true);
      button.click();
      expect(clipboard.writeText).not.toHaveBeenCalled();
    }
    render({ clipboard: { ...clipboard, phase: 'stopped' }, onActivate });
    expect(strip.querySelector('.timer-scramble-copy')).toBe(button);
    expect(button.disabled).toBe(false);
    render({ clipboard, onActivate, scramble: '' });
    expect(strip.querySelector('.timer-scramble-copy')).toBeNull();
  });

  it('keeps compact SQ1 text wrappable and separate from its copy shortcut', async () => {
    const scramble = '-5/22/-3/1-5/0-3/-3/2/0-3,1/0-3/-2/2-1';
    const writeText = vi.fn(async () => {});
    const onActivate = vi.fn();
    const strip = render({ scramble, onActivate, clipboard: { localize: label => label.en, writeText } });
    const text = strip.querySelector<HTMLElement>('.scramble-moves')!;
    expect(text.firstChild?.textContent).toBe(scramble);
    expect(shouldIgnoreTimerTarget(text)).toBe(true);
    act(() => text.click());
    expect(onActivate).toHaveBeenCalledOnce();
    expect(writeText).not.toHaveBeenCalled();
    await act(async () => strip.querySelector<HTMLButtonElement>('.timer-scramble-copy')!.click());
    expect(writeText).toHaveBeenCalledWith(scramble);
    expect(onActivate).toHaveBeenCalledOnce();
  });

  it('renders current-turn progress and correction-copy feedback without a false tail check', () => {
    const strip = render({
      copied: true,
      correctionActive: true,
      hint: {
        complete: false,
        current: "R'",
        done: ['U', 'F2'],
        pending: ['D', 'L2'],
      },
    });

    expect([...strip.querySelectorAll<HTMLElement>('.scramble-move')].map((move) => [
      move.textContent,
      move.dataset.hint,
    ])).toEqual([
      ['U', 'done'],
      ['F2', 'done'],
      ["R'", 'current'],
      ['D', 'pending'],
      ['L2', 'pending'],
    ]);
    expect(strip.querySelector('.scramble-copied-check')).toBeNull();
    expect([...strip.querySelectorAll<HTMLElement>('.scramble-verify')]
      .map((chip) => [chip.dataset.ok, chip.textContent])).toEqual([
      ['true', 'Copied the scramble'],
    ]);
  });

  it('keeps move nodes stable and animates only a current move that completes', () => {
    const strip = render({ scramble: 'R U F', match: false,
      hint: { done: [], current: 'R', pending: ['U', 'F'], complete: false } });
    const first = strip.querySelectorAll<HTMLElement>('.scramble-move')[0];
    render({ scramble: 'R U F', match: false,
      hint: { done: ['R'], current: 'U', pending: ['F'], complete: false } });
    expect(strip.querySelectorAll('.scramble-move')[0]).toBe(first);
    expect(first.dataset.hint).toBe('done');
    expect(first.dataset.completing).toBe('true');
    expect(strip.querySelectorAll<HTMLElement>('.scramble-move')[1].dataset.hint).toBe('current');
    render({ scramble: 'R U F', match: false,
      hint: { done: ['R', 'U'], current: 'F', pending: [], complete: false } });
    render({ scramble: 'R U F', match: true, hint: null });
    expect([...strip.querySelectorAll<HTMLElement>('.scramble-move')].map(move => move.dataset.hint))
      .toEqual(['done', 'done', 'done']);
    expect(strip.querySelectorAll<HTMLElement>('.scramble-move')[2].dataset.completing).toBe('true');
    render({ scramble: 'L D', match: null, hint: null });
    expect(strip.querySelector('.scramble-move')).toBeNull();
  });

  it('does not replace a completed scramble with an unrelated correction path', () => {
    const strip = render({ scramble: 'R U', match: false, correctionActive: true,
      hint: { done: [], current: 'F', pending: ['L'], complete: false } });
    render({ scramble: 'R U', match: true, hint: null });
    expect(strip.querySelector('.scramble-move')).toBeNull();
    expect(strip.querySelector('.scramble-moves')?.textContent).toBe('R U');
  });

  it('retains mismatch state without displaying mismatch wording', () => {
    const strip = render({ match: false });
    expect(strip.getAttribute('data-scramble-match')).toBe('off');
    expect(strip.querySelector('.scramble-moves')?.textContent).toContain("R U R' U' F2");
    expect(strip.querySelector('.scramble-verify')).toBeNull();
    expect(strip.textContent).not.toContain(labels.mismatch);
  });

  it('keeps WCA provenance, extra numbering and navigation in one non-bubbling row', () => {
    const activate = vi.fn();
    const navigate = vi.fn();
    const longName = 'A Very Long Competition Name That Must Stay Readable 2026';
    const strip = render({
      children: createElement(TimerWcaScrambleSource, {
        children: createElement('span', { className: 'scramble-pool-run' }, '1/2 practiced'),
        competitionName: longName,
        country: 'CN',
        eventLabel: '2×2 Cube',
        eventId: '222',
        groupId: 'A',
        href: '/scramble/gen?comp=LongCompetition2026',
        isExtra: true,
        onNavigate: navigate,
        roundTypeId: 'f',
        scrambleNumber: 1,
        title: 'View this competition',
      }),
      onActivate: activate,
    });
    const source = strip.querySelector<HTMLAnchorElement>('.scramble-src')!;

    const row = source.closest<HTMLElement>('.scramble-src-row')!;
    expect(row.dataset.noTimer).toBe('true');
    expect(source.dataset.noTimer).toBe('true');
    expect(source.getAttribute('href')).toBe('/scramble/gen?comp=LongCompetition2026');
    expect(source.querySelector('.scramble-src-name')?.textContent).toBe(longName);
    expect(source.querySelector('.scramble-src-meta')?.textContent).toBe('Fi,A,E1');
    expect(source.querySelector('.country-flag')).not.toBeNull();
    expect(source.querySelector('.scramble-src-evt')).not.toBeNull();
    expect(source.getAttribute('aria-label')).toBe(
      'View this competition: A Very Long Competition Name That Must Stay Readable 2026, 2×2 Cube, Fi,A,E1',
    );

    act(() => source.click());
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(activate).not.toHaveBeenCalled();

    act(() => row.click());
    act(() => row.querySelector<HTMLElement>('.scramble-pool-run')!.click());
    expect(activate).not.toHaveBeenCalled();
  });

  it('owns the empty-state wrapper and does not let a nested retry key activate the strip', () => {
    const activate = vi.fn();
    const retry = vi.fn();
    const strip = render({
      fallback: createElement('button', {
        className: 'scramble-empty-retry',
        onClick: (event) => {
          event.stopPropagation();
          retry();
        },
        type: 'button',
      }, 'Try again'),
      onActivate: activate,
      scramble: '',
    });
    const button = strip.querySelector<HTMLButtonElement>('button')!;

    expect(strip.querySelector('.scramble-empty')?.textContent).toBe('Try again');
    act(() => button.click());
    act(() => button.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' })));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(activate).not.toHaveBeenCalled();
  });

  it('renders one accessible loading/error surface with an explicit retry button', () => {
    const activate = vi.fn();
    const retry = vi.fn();
    const loading = render({
      onActivate: activate,
      scramble: '',
      status: { kind: 'loading', message: 'Loading real scramble' },
    });
    const live = loading.querySelector<HTMLElement>('.scramble-status-message')!;
    expect(live.getAttribute('role')).toBe('status');
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(loading.getAttribute('aria-busy')).toBe('true');
    expect(live.querySelector('.scramble-status-spinner')).not.toBeNull();

    const failed = render({
      onActivate: activate,
      scramble: '',
      status: {
        kind: 'error',
        message: 'Could not load real competition scrambles.',
        onRetry: retry,
        retryLabel: 'Try again',
      },
    });
    const alert = failed.querySelector<HTMLElement>('.scramble-status-message')!;
    const retryButton = failed.querySelector<HTMLButtonElement>('.scramble-status-retry')!;
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert.getAttribute('aria-live')).toBeNull();
    expect(failed.getAttribute('role')).toBeNull();
    act(() => retryButton.click());
    expect(retry).toHaveBeenCalledOnce();
    expect(activate).not.toHaveBeenCalled();
  });

  it('offers a fallback only after five seconds and only switches on an explicit click', () => {
    vi.useFakeTimers();
    const select = vi.fn();
    const activate = vi.fn();
    const props: Partial<TimerScrambleStripProps> = {
      scramble: '',
      onActivate: activate,
      status: {
        kind: 'loading',
        message: 'Generating optimal scramble',
        delayedAction: { key: 'slot-1', delayMs: 5000, label: 'Use non-optimal', onSelect: select },
      },
    };
    render(props);
    act(() => vi.advanceTimersByTime(4999));
    expect(host.querySelector('button')).toBeNull();
    // Host rerenders must not restart the clock for the same waiting slot.
    render({ ...props, status: { ...props.status! } });
    act(() => vi.advanceTimersByTime(1));
    const button = host.querySelector<HTMLButtonElement>('button')!;
    expect(button.textContent).toBe('Use non-optimal');
    expect(shouldIgnoreTimerTarget(button)).toBe(true);
    expect(select).not.toHaveBeenCalled();
    act(() => button.click());
    expect(select).toHaveBeenCalledOnce();
    expect(activate).not.toHaveBeenCalled();
    render({ scramble: 'R U' });
    expect(host.querySelector('button')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('resets the delay for a new slot and cancels it when loading ends or unmounts', () => {
    vi.useFakeTimers();
    const select = vi.fn();
    const loading = (key: string) => render({
      scramble: '',
      status: {
        kind: 'loading', message: 'Generating optimal scramble',
        delayedAction: { key, delayMs: 5000, label: 'Use non-optimal', onSelect: select },
      },
    });
    loading('slot-1');
    act(() => vi.advanceTimersByTime(4000));
    loading('slot-2');
    act(() => vi.advanceTimersByTime(1000));
    expect(host.querySelector('button')).toBeNull();
    act(() => vi.advanceTimersByTime(4000));
    expect(host.querySelector('button')).not.toBeNull();
    loading('slot-3');
    expect(host.querySelector('button')).toBeNull();
    render({ scramble: '', status: { kind: 'error', message: 'Failed' } });
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(5000));
    expect(host.querySelector('button')).toBeNull();
    loading('slot-4');
    act(() => root.render(null));
    expect(vi.getTimerCount()).toBe(0);
    expect(select).not.toHaveBeenCalled();
  });

  it('keeps the legacy hint import as the shared implementation identity', () => {
    expect(LegacyScrambleHintText).toBe(TimerScrambleHintText);
  });

  it('keeps Solo and NetBattle as real consumers instead of private strip renderers', () => {
    const netPage = readFileSync(new URL('./TimerNetBattlePage.tsx', import.meta.resolve('@cuberoot/timer-ui')), 'utf8');
    for (const file of ['SoloView.tsx', 'NetBattleView.tsx']) {
      const source = readFileSync(join(process.cwd(), 'app', '[lang]', 'timer', '_shell', file), 'utf8');
      if (file === 'SoloView.tsx') {
        expect(source).toContain('<TimerScrambleStrip');
      } else {
        expect(source).toContain('<TimerNetBattlePage');
        expect(source).toContain('stage: ownTimingStage');
        expect(source).toContain('scramble: displayScramble');
        expect(netPage).toContain('<TimerNetBattleStage {...room.stage}');
        expect(netPage).toContain('<TimerScrambleStrip {...scramble}');
      }
      expect(source).not.toMatch(/<div\s+className=\{`scramble-strip/);
      expect(source).not.toContain('import ScrambleHintText');
    }
  });

  it('locks narrow-screen wrapping for long, unbroken scramble content', () => {
    const cssUrl = import.meta.resolve('@cuberoot/timer-ui/scramble-strip.css');
    const css = readFileSync(new URL(cssUrl), 'utf8');
    const rootRule = css.match(/\.scramble-strip,[\s\S]*?\{([^}]+)\}/)?.[1] ?? '';
    expect(rootRule).not.toBe('');
    expect(css).toMatch(/\.scramble-strip[\s\S]*?min-width:\s*0;[\s\S]*?max-width:\s*100%;/);
    expect(css).toMatch(/\.scramble-strip[\s\S]*?overflow-wrap:\s*anywhere;/);
    expect(css).toMatch(/\.scramble-strip \.scramble-text[\s\S]*?min-width:\s*0;[\s\S]*?max-width:\s*100%;/);
    expect(rootRule).not.toContain('word-spacing');
    expect(css).toMatch(/\.scramble-strip \.scramble-moves,[\s\S]*?word-spacing:\s*0\.25em;/);
    expect(css).toMatch(/\.scramble-strip \.scramble-moves,[\s\S]*?overflow-wrap:\s*anywhere;/);
    expect(css).toMatch(/\.scramble-strip \.scramble-moves,[\s\S]*?white-space:\s*pre-wrap;/);
    expect(css).toMatch(/\.timer-scramble-source-meta[\s\S]*?word-spacing:\s*normal;/);
    expect(css).toMatch(/\.scramble-src[\s\S]*?min-height:\s*44px;/);
    expect(css).toMatch(/\.scramble-status-retry[\s\S]*?min-width:\s*44px;[\s\S]*?min-height:\s*44px;/);
    expect(css).toMatch(/\.scramble-src \.country-flag,[\s\S]*?width:\s*1\.333333em !important;[\s\S]*?margin-right:\s*0;/);
    expect(css).toMatch(/@media \(max-width: 540px\)[\s\S]*?overflow-x:\s*clip;/);

    const strip = render({ scramble: 'R'.repeat(500) });
    expect(strip.querySelector('.scramble-moves')?.textContent).toHaveLength(500);
  });
});
