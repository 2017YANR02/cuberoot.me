/** @vitest-environment jsdom */

import { getSettings, updateSettings } from '@/app/[lang]/timer/_lib/settings';
import { TimerPlayersSelect } from '@cuberoot/timer-ui';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { createElement } from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean })
  .IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('@/components/HomeLink', () => ({ default: () => null }));
vi.mock('@/app/[lang]/timer/_battle/engine/engine_loader', () => ({
  isScrambleEngineReady: () => true,
  loadScrambleEngine: () => Promise.resolve(),
}));
vi.mock('@/app/[lang]/timer/_battle/engine/scramble_engine', () => ({
  generateScramble: () => "R U R' U'",
  generateScrambleImageUrl: () => null,
}));
vi.mock('@/app/[lang]/timer/_lib/scramble/wca_pool', () => ({
  hasWcaSource: () => false,
  peekWca: () => null,
  nextWca: () => Promise.resolve(null),
  prefetchWca: () => {},
  wcaMetaFor: () => null,
}));

localStorage.clear();
const { useBattleStore } = await import('@/app/[lang]/timer/_battle/engine/battle_store');
const {
  default: BattleView,
  TimerArea,
  battlePointerReleaseAction,
  formatBattleInspection,
  isBattleKeyboardExcludedTarget,
  useInspectionDisplay,
  useKeyboardControls,
} = await import('@/app/[lang]/timer/_shell/BattleView');

function InspectionHarness({ playerId, write }: { playerId: number; write: (text: string) => void }) {
  useInspectionDisplay(playerId, write);
  return null;
}

function KeyboardHarness({ suppressed, blockedPlayers }: { suppressed: boolean; blockedPlayers?: boolean[] }) {
  useKeyboardControls(suppressed, blockedPlayers);
  return null;
}

beforeEach(() => {
  const state = useBattleStore.getState();
  state.cancelReadyTimer();
  useBattleStore.setState({
    mode: '1v1',
    playerCount: 4,
    playerKeys: [' ', 'Enter', 'q', 'p'],
    battleRounds: [],
    scrambles: ["R U R'", "R U R'", "R U R'", "R U R'"],
    scrambleLoadings: [false, false, false, false],
    players: state.players.map((player, id) => ({
      ...player,
      id,
      isReady: false,
      canStart: false,
      isTiming: false,
      hasFinished: false,
      time: 0,
    })),
  });
});

describe('battle overlay keyboard suppression', () => {
  it('blocks local timing inputs while the event picker is open and restores them on close', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    const down = vi.spyOn(useBattleStore.getState(), 'playerDown').mockReturnValue(false);
    const press = () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' }));
    };
    try {
      await act(async () => root.render(createElement(NuqsTestingAdapter, {
        children: createElement(BattleView, { playerCount: 2 }),
      })));
      const otherPlayer = host.querySelectorAll<HTMLElement>('.player-area')[1]!;
      otherPlayer.setPointerCapture = vi.fn();
      const tap = () => {
        otherPlayer.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7 }));
        otherPlayer.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 }));
      };
      act(() => useBattleStore.getState().setEventPickerOpen(0, true));
      act(press);
      act(tap);
      expect(down).not.toHaveBeenCalled();
      act(() => useBattleStore.getState().setEventPickerOpen(0, false));
      act(press);
      expect(down).toHaveBeenCalledOnce();
      act(tap);
      expect(down).toHaveBeenCalledTimes(2);
    } finally {
      down.mockRestore();
      act(() => root.unmount());
      host.remove();
    }
  });

  it.each([[2, 3], [2, 4], [4, 2]])('retains an active roster when navigation requests %i to %i', async (from, to) => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    const render = (playerCount: number) => act(async () => root.render(createElement(NuqsTestingAdapter, {
      children: createElement(BattleView, {
        playerCount,
        playersControl: menu => createElement(TimerPlayersSelect, {
          ariaLabel: 'Players', value: 2, playerLabel: String, onlineLabel: 'Online', ...menu,
        }),
      }),
    })));
    const trigger = () => host.querySelector<HTMLButtonElement>('.shell-players-select button')!;
    const active = (isInspecting: boolean, isTiming: boolean) => act(() => {
      const players = [...useBattleStore.getState().players];
      players[from - 1] = { ...players[from - 1], isInspecting, isTiming, inspectionStart: performance.now() };
      useBattleStore.setState({ players });
    });
    try {
      await render(from);
      expect(trigger().disabled).toBe(false);
      active(true, false);
      expect(trigger().disabled).toBe(true);
      await render(to);
      for (const inspecting of [true, false]) {
        active(inspecting, !inspecting);
        expect(trigger().disabled).toBe(true);
        expect(trigger().textContent).toContain(String(from));
        expect(host.querySelectorAll('.player-area')).toHaveLength(from);
        expect(useBattleStore.getState().playerCount).toBe(from);
      }
      active(false, false);
      expect(trigger().disabled).toBe(false);
      expect(host.querySelectorAll('.player-area')).toHaveLength(to);
      expect(useBattleStore.getState().playerCount).toBe(to);
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });

  it.each([2, 3, 4])('guards player count, content and scramble source menus for %i players', async playerCount => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    const down = vi.spyOn(useBattleStore.getState(), 'playerDown').mockReturnValue(false);
    const press = () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' }));
    };
    try {
      await act(async () => root.render(createElement(NuqsTestingAdapter, {
        children: createElement(BattleView, {
          playerCount, onPracticeSelect: vi.fn(),
          playersControl: menu => createElement(TimerPlayersSelect, {
            ...menu, ariaLabel: 'Players', value: 2, playerLabel: String, onlineLabel: 'Online',
          }),
        }),
      })));
      const otherPlayer = host.querySelectorAll<HTMLElement>('.player-area')[1]!;
      otherPlayer.setPointerCapture = vi.fn();
      for (const selector of ['.shell-players-select button', '.timer-practice-control--content button',
        'button.compact-select-trigger:not(.shell-players-select button)']) {
        const trigger = host.querySelector<HTMLButtonElement>(selector)!;
        await act(async () => trigger.click());
        expect(trigger.getAttribute('aria-expanded'), selector).toBe('true');
        act(press);
        act(() => {
          otherPlayer.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, bubbles: true, cancelable: true }));
          otherPlayer.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, bubbles: true }));
        });
        expect(down).not.toHaveBeenCalled();
        expect(trigger.getAttribute('aria-expanded')).toBe('false');
      }
      act(press);
      expect(down).toHaveBeenCalledOnce();
    } finally {
      down.mockRestore();
      act(() => root.unmount());
      host.remove();
    }
  });

  it('blocks only the smart-cube player and restores keyboard input after disconnect', () => {
    const host = document.createElement('div');
    const root = createRoot(host);
    const down = vi.spyOn(useBattleStore.getState(), 'playerDown').mockReturnValue(false);
    const up = vi.spyOn(useBattleStore.getState(), 'playerUp').mockImplementation(() => {});
    const press = (key: string) => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      document.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
    };
    try {
      act(() => root.render(createElement(KeyboardHarness, { suppressed: false, blockedPlayers: [true, false] })));
      act(() => { press(' '); press('Enter'); });
      expect(down.mock.calls).toEqual([[1]]);
      expect(up.mock.calls).toEqual([[1]]);
      act(() => root.render(createElement(KeyboardHarness, { suppressed: false, blockedPlayers: [false, false] })));
      act(() => press(' '));
      expect(down.mock.calls).toEqual([[1], [0]]);
    } finally {
      act(() => root.unmount());
      down.mockRestore(); up.mockRestore();
    }
  });
  it('blocks pointer timing during layout editing and restores it without replacing the readout', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const down = vi.spyOn(useBattleStore.getState(), 'playerDown').mockReturnValue(false);
    try {
      act(() => root.render(createElement(TimerArea, { playerId: 0, hideScramble: true, layoutEditing: true })));
      const area = host.querySelector<HTMLElement>('.player-area')!;
      area.setPointerCapture = vi.fn();
      const readout = host.querySelector('.time-display')!;
      const press = () => readout.dispatchEvent(Object.assign(new MouseEvent('pointerdown', { bubbles: true }), { pointerId: 1 }));
      act(press);
      expect(down).not.toHaveBeenCalled();
      expect(area.setPointerCapture).not.toHaveBeenCalled();

      act(() => root.render(createElement(TimerArea, { playerId: 0, hideScramble: true, layoutEditing: false })));
      expect(host.querySelector('.time-display')).toBe(readout);
      act(press);
      expect(down).toHaveBeenCalledExactlyOnceWith(0);
      expect(area.setPointerCapture).toHaveBeenCalledExactlyOnceWith(1);
    } finally {
      act(() => root.unmount());
      down.mockRestore();
      host.remove();
    }
  });

  it('keeps the legacy readout node inside the shared local surface across result updates', () => {
    useBattleStore.setState({ playerCount: 2, eventPickerOpen: [false, false, false, false] });
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    try {
      act(() => root.render(createElement(TimerArea, { playerId: 0, hideScramble: true })));
      expect(host.querySelector('.timing-surface--local')).not.toBeNull();
      const readout = host.querySelector('.time-display');
      expect(readout?.textContent).toBe('0.000');
      act(() => {
        const players = [...useBattleStore.getState().players];
        players[0] = { ...players[0], time: 1234, hasFinished: true, points: 3 };
        useBattleStore.setState({ players });
      });
      expect(host.querySelector('.time-display')).toBe(readout);
      expect(readout?.textContent).toContain('1.234');
      expect(host.querySelector('.battle-readout-label .battle-readout-score')?.textContent).toBe('3');
      act(() => host.querySelectorAll<HTMLButtonElement>('.timer-penalty-actions button')[0].click());
      expect(host.querySelector('.time-display')).toBe(readout);
      expect(readout?.textContent).toContain('3.234');
      const buttons = [...host.querySelectorAll<HTMLButtonElement>('.timer-penalty-actions button')];
      for (const index of [1, 0, 1]) {
        act(() => buttons[index].click());
        expect(buttons.map(button => button.getAttribute('aria-pressed')))
          .toEqual(buttons.map((_, i) => String(i === index)));
      }
      act(() => buttons[1].click());
      expect(buttons.map(button => button.getAttribute('aria-pressed'))).toEqual(['false', 'false']);
      expect(readout?.textContent).toContain('1.234');
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
  it('maps a real pointer release to start and platform cancellation to cancel', () => {
    expect(battlePointerReleaseAction('pointerup')).toBe('up');
    expect(battlePointerReleaseAction('pointercancel')).toBe('cancel');
    expect(battlePointerReleaseAction('lostpointercapture')).toBe('cancel');
  });

  it('treats every descendant of data-no-timer as excluded input', () => {
    const overlay = document.createElement('div');
    overlay.dataset.noTimer = '';
    const button = document.createElement('button');
    overlay.append(button);
    expect(isBattleKeyboardExcludedTarget(button)).toBe(true);
  });

  it('cancels a held player and ignores all four timer keys while an overlay is open', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);

    act(() => root.render(createElement(KeyboardHarness, { suppressed: false })));
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'q' })));
    expect(useBattleStore.getState().players[2].isReady).toBe(true);

    act(() => root.render(createElement(KeyboardHarness, { suppressed: true })));
    expect(useBattleStore.getState().players[2].isReady).toBe(false);

    for (const key of [' ', 'Enter', 'q', 'p']) {
      act(() => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key }));
        document.dispatchEvent(new KeyboardEvent('keyup', { key }));
      });
    }
    expect(useBattleStore.getState().players.every((player) => (
      !player.isReady && !player.canStart && !player.isTiming
    ))).toBe(true);

    act(() => root.unmount());
    host.remove();
  });

  it('does not stop a running player through an obscured keyboard shortcut', () => {
    const players = [...useBattleStore.getState().players];
    players[0] = { ...players[0], isTiming: true, startTime: 1 };
    useBattleStore.setState({ players });
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);

    act(() => root.render(createElement(KeyboardHarness, { suppressed: true })));
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
      document.dispatchEvent(new KeyboardEvent('keyup', { key: ' ' }));
    });
    expect(useBattleStore.getState().players[0].isTiming).toBe(true);

    act(() => root.unmount());
    host.remove();
  });

  it.each(['metaKey', 'ctrlKey', 'altKey'])('cancels a held shortcut when %s is added before release', key => {
    const root = createRoot(document.createElement('div'));
    const up = vi.spyOn(useBattleStore.getState(), 'playerUp');
    up.mockClear();
    try {
      act(() => root.render(createElement(KeyboardHarness, { suppressed: false })));
      act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'q' })));
      expect(useBattleStore.getState().players[2].isReady).toBe(true);
      const release = new KeyboardEvent('keyup', { key: 'q', [key]: true, cancelable: true });
      act(() => document.dispatchEvent(release));
      expect(release.defaultPrevented).toBe(false);
      expect(up).not.toHaveBeenCalled();
      expect(useBattleStore.getState().players[2].isReady).toBe(false);
    } finally {
      act(() => root.unmount());
      up.mockRestore();
    }
  });

  it('normalizes key case across Shift/CapsLock and clears held keys on window blur', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const down = vi.spyOn(useBattleStore.getState(), 'playerDown').mockReturnValue(false);
    down.mockClear();
    const up = vi.spyOn(useBattleStore.getState(), 'playerUp').mockImplementation(() => {});
    up.mockClear();
    try {
      act(() => root.render(createElement(KeyboardHarness, { suppressed: false })));

      // Modifier shortcut chords must be ignored.
      act(() => {
        const ctrlQ = new KeyboardEvent('keydown', { key: 'q', ctrlKey: true, bubbles: true });
        const metaP = new KeyboardEvent('keydown', { key: 'p', metaKey: true, bubbles: true });
        expect(ctrlQ.ctrlKey).toBe(true);
        expect(metaP.metaKey).toBe(true);
        document.dispatchEvent(ctrlQ);
        document.dispatchEvent(metaP);
        document.dispatchEvent(new KeyboardEvent('keyup', { key: 'q', ctrlKey: true }));
        document.dispatchEvent(new KeyboardEvent('keyup', { key: 'p' }));
      });
      expect(down).not.toHaveBeenCalled();

      // Press lowercase 'q', release uppercase 'Q' (CapsLock / Shift toggled mid-hold): must NOT stick.
      act(() => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'q', bubbles: true }));
        document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Q', bubbles: true }));
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'q', bubbles: true }));
      });
      expect(down.mock.calls).toEqual([[2], [2]]);
      expect(up.mock.calls).toEqual([[2]]);

      // Window blur clears pressed key tracking and cancels a held player without stopping a running one.
      const players = [...useBattleStore.getState().players];
      players[0] = { ...players[0], isTiming: true, startTime: 10 };
      players[2] = { ...players[2], isReady: true, isTiming: false };
      useBattleStore.setState({ players });

      act(() => { window.dispatchEvent(new Event('blur')); });
      expect(useBattleStore.getState().players[2].isReady).toBe(false);
      expect(useBattleStore.getState().players[0].isTiming).toBe(true);

      // After blur, pressing 'q' again triggers a fresh playerDown (not stuck in keyPressedRef).
      act(() => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'q', bubbles: true }));
      });
      expect(down.mock.calls).toEqual([[2], [2], [2]]);
    } finally {
      act(() => root.unmount());
      down.mockRestore();
      up.mockRestore();
      host.remove();
    }
  });

  it('only schedules requestAnimationFrame while inspecting and matches shared inspection boundaries', () => {
    expect(formatBattleInspection(15_000, 15)).toBe('+2');
    expect(formatBattleInspection(15_001, 15)).toBe('+2');
    expect(formatBattleInspection(17_000, 15)).toBe('DNF');
    expect(formatBattleInspection(17_001, 15)).toBe('DNF');
    expect(formatBattleInspection(25_000, 9999)).toBe('25');

    const rafCallbacks = new Map<number, FrameRequestCallback>();
    let nextId = 1;
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      const id = nextId++;
      rafCallbacks.set(id, cb);
      return id;
    });
    const cafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      rafCallbacks.delete(id);
    });
    const write = vi.fn();
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
      act(() => root.render(createElement(InspectionHarness, { playerId: 0, write })));
      expect(rafSpy).not.toHaveBeenCalled();

      act(() => {
        const players = [...useBattleStore.getState().players];
        players[0] = { ...players[0], isInspecting: true, inspectionStart: performance.now() - 15_500 };
        useBattleStore.setState({ players, inspectionTime: 15 });
      });
      expect(rafSpy).toHaveBeenCalledTimes(1);

      const firstCb = [...rafCallbacks.values()][0]!;
      rafCallbacks.clear();
      act(() => firstCb(performance.now()));
      expect(write).toHaveBeenLastCalledWith('+2');
      const nextCb = [...rafCallbacks.values()][0]!;
      rafCallbacks.clear();
      act(() => nextCb(performance.now()));
      expect(write).toHaveBeenCalledTimes(1);

      act(() => {
        const players = [...useBattleStore.getState().players];
        players[0] = { ...players[0], isInspecting: false };
        useBattleStore.setState({ players });
      });
      expect(cafSpy).toHaveBeenCalled();
      expect(rafCallbacks.size).toBe(0);
    } finally {
      act(() => root.unmount());
      rafSpy.mockRestore();
      cafSpy.mockRestore();
    }
  });
});

it('unmounting a battle abandons active clocks, inspection and pending holds without scoring', async () => {
  const root = createRoot(document.createElement('div'));
  await act(async () => root.render(createElement(NuqsTestingAdapter, {
    children: createElement(BattleView, { playerCount: 4 }),
  })));
  vi.useFakeTimers();
  try {
    act(() => {
      useBattleStore.setState({ inspectionTime: 15, syncStart: false, startDelay: 300, scrambles: Array(4).fill('R U') });
      const battle = useBattleStore.getState();
      battle.playerDown(0);
      battle.playerDown(1);
      vi.advanceTimersByTime(301);
      battle.playerUp(0);
      battle.playerUp(1);
      battle.playerDown(0);
      vi.advanceTimersByTime(301);
      battle.playerUp(0);
      battle.playerDown(2);
      battle.playerUp(2);
      battle.playerDown(2);
    });
    const active = useBattleStore.getState();
    act(() => root.unmount());
    expect(active.players[0].isTiming).toBe(true);
    expect(active.players[1].inspectionTimer).not.toBeNull();
    expect(active.readyTimers[2]).not.toBeNull();
    vi.advanceTimersByTime(20000);
    const after = useBattleStore.getState();
    expect(after.players.every(p => !p.isInspecting && !p.isReady && !p.isTiming && p.inspectionTimer === null)).toBe(true);
    expect(after.readyTimers.every(t => t === null)).toBe(true);
    expect(after.battleRounds).toHaveLength(0);
  } finally {
    vi.useRealTimers();
    useBattleStore.setState({ inspectionTime: 0 });
  }
});

it('starts each graphic clock at zero before its first animation frame and keeps the pad node', () => {
  const { timerDisplayMode } = getSettings();
  const host = document.createElement('div');
  const root = createRoot(host);
  vi.useFakeTimers();
  try {
    updateSettings({ timerDisplayMode: 'stackmat-g5' });
    act(() => root.render(createElement(TimerArea, { playerId: 0, hideScramble: true })));
    const readout = host.querySelector('.timer-stackmat-readout');
    const timing = (isTiming: boolean) => act(() => {
      const players = [...useBattleStore.getState().players];
      players[0] = { ...players[0], isTiming, startTime: performance.now() };
      useBattleStore.setState({ players });
    });
    timing(true);
    act(() => { vi.advanceTimersByTime(1234); });
    expect(readout?.getAttribute('aria-label')).toMatch(/^1\.[0-9]+$/);
    timing(false);
    timing(true);
    expect(host.querySelector('.timer-stackmat-readout')).toBe(readout);
    expect(readout?.getAttribute('aria-label')).toBe('0.000');
  } finally {
    act(() => root.unmount());
    useBattleStore.getState().leaveBattle();
    updateSettings({ timerDisplayMode });
    vi.useRealTimers();
  }
});
