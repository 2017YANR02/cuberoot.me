// @vitest-environment jsdom

import type {
  NetBattleClient,
  NetBattleSession,
  NetRoomState,
  Solve,
} from '@cuberoot/shared/timer';
import { NET_BATTLE_LIVE_PROTOCOL_VERSION, DEFAULT_TIMER_TIMING_SETTINGS, generateTimerScramble, indexNetRecordedReplays, NET_RECENT_ROOMS_KEY, netAttemptSolveId, NetRecordingOutbox, type NetOutboxUploader } from '@cuberoot/shared/timer';
import { TwistyPlayer } from 'cubing/twisty';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { SOLVED_3X3 } from '@cuberoot/puzzle-solvers/timer-333-cube';
import { act, useState } from 'react';
import { TimerDeviceCenter, TimerRoomDialog, TimerSmartCubeDeviceModal, type TimerNetBattleSettingsProps } from '@cuberoot/timer-ui';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  LocalBattleMode,
  NetBattleMode,
  type BattleSmartCubeHandlers,
} from './BattleModes';
import { COPY } from './copy';
import * as fixup from './smart-cube/fixup';
import type { InstalledAppNetBattle } from './platform';

vi.mock('@cuberoot/shared/timer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@cuberoot/shared/timer')>();
  return {
    ...actual,
    generateTimerScramble: vi.fn(),
  };
});

const eventGroups = [{
  id: 'wca',
  label: 'WCA',
  items: [
    { id: '333', label: '3×3', iconClass: '333' },
    { id: '222', label: '2×2', iconClass: '222' },
    { id: '333bf', label: '3×3 blindfolded', iconClass: '333bf' },
  ],
}];

const baseProps = {
  copy: COPY.en,
  eventGroups,
  hideTime: false,
  holdMs: 550,
  inspectionSec: 0,
  language: 'en' as const,
  onActivityChange: vi.fn(),
  onModeChange: vi.fn(),
  precision: 3 as const,
  runningPrecision: 3 as const,
  scramblePreviewSettings: { showCubePreview: false, prefer3D: false },
  writeClipboardText: vi.fn(async () => undefined),
};

function dispatchPointer(target: Element, type: string, pointerId: number): void {
  const event = new MouseEvent(type, { bubbles: true, button: 0 });
  Object.defineProperty(event, 'pointerId', { value: pointerId });
  target.dispatchEvent(event);
}

function roomState(): NetRoomState {
  return {
    code: '1234',
    revision: 1,
    videoGeneration: '11111111-1111-4111-8111-111111111111',
    roundRoster: [],
    event: '333',
    round: 1,
    scrambles: { '333': "R U R'" },
    players: {
      abcdef: {
        name: 'Cuber', joined: 1, seen: 10, ph: 'idle', at: 0, event: '333',
      },
    },
    results: { '1': {} },
    history: [],
    scores: { abcdef: 0 },
    admin: 'abcdef',
    syncStart: false,
    startAt: null,
    now: 10,
  };
}

describe('installed app multiplayer modes', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => Object.assign(new EventTarget(), { media: query, matches: false }));
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
    // Room fixtures never contact the production live relay.
    vi.stubGlobal('WebSocket', class extends EventTarget {
      static OPEN = 1;
      readyState = 0;
      send() {}
      close() { this.readyState = 3; }
    });
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const captures = new WeakMap<Element, Set<number>>();
    Object.defineProperty(Element.prototype, 'setPointerCapture', {
      configurable: true,
      value: vi.fn(function setPointerCapture(this: Element, pointerId: number) {
        const ids = captures.get(this) ?? new Set<number>();
        ids.add(pointerId);
        captures.set(this, ids);
      }),
    });
    Object.defineProperty(Element.prototype, 'hasPointerCapture', {
      configurable: true,
      value: vi.fn(function hasPointerCapture(this: Element, pointerId: number) {
        return captures.get(this)?.has(pointerId) ?? false;
      }),
    });
    Object.defineProperty(Element.prototype, 'releasePointerCapture', {
      configurable: true,
      value: vi.fn(function releasePointerCapture(this: Element, pointerId: number) {
        captures.get(this)?.delete(pointerId);
      }),
    });
    window.localStorage.clear();
    vi.mocked(TwistyPlayer).mockClear();
    vi.mocked(generateTimerScramble).mockReset().mockImplementation(async ({ event }) => ({
      ok: true,
      event,
      kind: 'generated',
      provider: 'cubing',
      scramble: "R U R'",
    }));
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('renders real 2/3/4 and online mode choices without a browser fallback', async () => {
    const onModeChange = vi.fn();
    await act(async () => root.render(
      <LocalBattleMode {...baseProps} onModeChange={onModeChange} playerCount={2} />,
    ));
    await act(async () => Promise.resolve());

    expect(host.querySelectorAll('.battle-player')).toHaveLength(2);
    expect(host.querySelectorAll('.timing-surface--local')).toHaveLength(2);
    expect(host.querySelectorAll('.timing-surface-scramble-top')).toHaveLength(2);
    const trigger = host.querySelector<HTMLButtonElement>('.shell-players-select .compact-select-trigger')!;
    await act(async () => trigger.click());
    const options = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(options.map((option) => option.textContent)).toEqual(['1P', '2P', '3P', '4P', 'Online']);

    await act(async () => options[3]!.click());
    expect(onModeChange).toHaveBeenCalledWith(4);

    await act(async () => trigger.click());
    const online = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')]
      .find((option) => option.textContent === 'Online')!;
    await act(async () => online.click());
    expect(onModeChange).toHaveBeenCalledWith('net');
    expect(host.querySelector('a[href*="timer"]')).toBeNull();
  });

  it.each([2, 3, 4] as const)('uses the local battle preview preference for %s players', async (playerCount) => {
    const draw = (showCubePreview: boolean, prefer3D: boolean) => root.render(
      <LocalBattleMode {...baseProps} playerCount={playerCount}
        scramblePreviewSettings={{ showCubePreview, prefer3D }} />,
    );
    await act(async () => draw(true, false));
    const readout = host.querySelector('.timer-display');
    await vi.waitFor(() => expect(host.querySelectorAll('[data-visualization="2D"]')).toHaveLength(2));
    await act(async () => draw(false, true));
    expect(host.querySelectorAll('[data-visualization="2D"]')).toHaveLength(2);
    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Settings"]')!.click());
    await act(async () => [...document.querySelectorAll<HTMLButtonElement>('.settings-category-button')]
      .find(button => button.textContent === 'Appearance')!.click());
    await act(async () => document.querySelector<HTMLElement>('[role="switch"][aria-label="Show scramble preview"]')!.click());
    expect(host.querySelector('.timing-surface-cube-frame')).toBeNull();
    expect(host.querySelector('.timer-display')).toBe(readout);
  });

  it('uses the shared Stackmat touch pads and fixed hold in local battle', async () => {
    vi.useFakeTimers();
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={2}
      displaySettings={{ timerDisplayMode: 'stackmat-g5', stackmatSkin: 'classic', stackmatInputMode: '2-pad' }} />));
    const player = host.querySelector('[data-player-id="0"]')!;
    expect(player.querySelectorAll('[data-pad]')).toHaveLength(2);
    const key = (type: string, code: string) => window.dispatchEvent(new KeyboardEvent(type, { code }));
    await act(async () => {
      key('keydown', 'Space');
      expect(player.querySelector('.timer-display.holding')).toBeNull();
      key('keydown', 'KeyA');
      key('keydown', 'KeyF');
      await vi.advanceTimersByTimeAsync(550);
    });
    expect(player.querySelector('.timer-display.ready')).not.toBeNull();
    await act(async () => { key('keyup', 'KeyA'); key('keyup', 'KeyF'); });
    expect(player.querySelector('.timer-display.running')).not.toBeNull();
  });

  it('starts a local player on a single tap with zero hold delay before any timeout runs', async () => {
    localStorage.setItem('battle_startDelay', '0');
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={2} />));
    vi.useFakeTimers();
    const surface = host.querySelector<HTMLElement>('[data-player-id="0"] .timing-surface')!;
    await act(async () => {
      dispatchPointer(surface, 'pointerdown', 11);
      dispatchPointer(surface, 'pointerup', 11);
    });
    expect(surface.querySelector('.timer-display.running')).not.toBeNull();
    expect(host.querySelector('[data-player-id="1"] .timer-display.idle')).not.toBeNull();
  });

  it.each([2, 3, 4] as const)('settles an expired inspection for all %i players and releases the toolbar', async count => {
    vi.useFakeTimers();
    localStorage.setItem('battle_inspectionTime', '15');
    const sound = { play: vi.fn(), cancelVoice: vi.fn() };
    const activity = vi.fn();
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={count} sound={sound} onActivityChange={activity} />));
    const keys = [' ', 'Enter', 'q', 'p'].slice(0, count);
    await act(async () => {
      for (const key of keys) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key }));
        window.dispatchEvent(new KeyboardEvent('keyup', { key }));
      }
    });
    expect(activity).toHaveBeenLastCalledWith(true);
    await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
    expect(sound.play.mock.calls).toEqual([['warn-8']]);
    await act(async () => { await vi.advanceTimersByTimeAsync(4000); });
    expect(sound.play.mock.calls).toEqual([['warn-8'], ['warn-12']]);
    await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); });
    await act(async () => { await vi.advanceTimersByTimeAsync(4999); });
    expect(activity).toHaveBeenLastCalledWith(true);
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(activity).toHaveBeenLastCalledWith(false);
    expect([...host.querySelectorAll('.timer-display')].map(node => node.textContent)).toEqual(keys.map(() => 'DNF'));
    expect(sound.play).toHaveBeenCalledTimes(2);
  });

  it('cancels a held local key when the device dialog opens and blocks new presses', async () => {
    const render = (inputBlocked: boolean) => root.render(
      <LocalBattleMode {...baseProps} inputBlocked={inputBlocked} playerCount={2} />,
    );
    await act(async () => render(false));
    const key = ' ';
    await act(async () => window.dispatchEvent(new KeyboardEvent('keydown', { key })));
    expect(host.querySelector('.timer-display.holding')).not.toBeNull();
    await act(async () => render(true));
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keyup', { key }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    });
    expect(host.querySelector('.timer-display.holding, .timer-display.running')).toBeNull();
    await act(async () => render(false));
    await act(async () => window.dispatchEvent(new KeyboardEvent('keydown', { key })));
    expect(host.querySelector('.timer-display.holding')).not.toBeNull();
  });

  it.each([
    [false, 'holding', 'pointerup'], [true, 'holding', 'pointerup'],
    [false, 'ready', 'pointerup'], [true, 'ready', 'pointerup'],
    [false, 'holding', 'pointercancel'], [true, 'holding', 'pointercancel'],
    [false, 'ready', 'pointercancel'], [true, 'ready', 'pointercancel'],
  ] as const)('cancels the original press after orientation changes from landscape=%s in %s with %s', async (landscape, phase, end) => {
    const media = Object.assign(new EventTarget(), { matches: landscape });
    vi.stubGlobal('matchMedia', vi.fn(() => media));
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={2} />));
    vi.useFakeTimers();
    const surface = (id: number) => host.querySelector<HTMLElement>(`[data-player-id="${id}"] .timing-surface`)!;
    const original = surface(0);
    await act(async () => dispatchPointer(original, 'pointerdown', 41));
    if (phase === 'ready') await act(async () => vi.advanceTimersByTimeAsync(350));
    expect(original.querySelector('.timer-display')?.classList).toContain(phase);

    await act(async () => {
      media.matches = !landscape;
      media.dispatchEvent(new Event('change'));
    });
    // Side/versus use different parents, so the browser loses the old capture.
    expect(original.isConnected).toBe(false);
    expect(surface(0).querySelector('.timer-display')?.classList).toContain('idle');
    await act(async () => dispatchPointer(document.body, end, 41));
    expect(surface(0).querySelector('.timer-display')?.classList).toContain('idle');
    expect(surface(1).querySelector('.timer-display')?.classList).toContain('idle');
    await act(async () => vi.advanceTimersByTimeAsync(350));
    expect(host.querySelector('.timer-display.holding, .timer-display.ready')).toBeNull();
  });

  it.each([true, false])('keeps pointer ownership and running time across rotation with capture support=%s', async (captureSupported) => {
    const media = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal('matchMedia', vi.fn(() => media));
    if (!captureSupported) {
      Object.defineProperty(Element.prototype, 'setPointerCapture', { configurable: true, value: undefined });
      Object.defineProperty(Element.prototype, 'hasPointerCapture', { configurable: true, value: undefined });
    }
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={2} />));
    vi.useFakeTimers();
    const surface = (id: number) => host.querySelector<HTMLElement>(`[data-player-id="${id}"] .timing-surface`)!;
    const phase = (id: number, value: string) => expect(surface(id).querySelector('.timer-display')?.classList).toContain(value);
    const rotate = async () => act(async () => {
      media.matches = !media.matches;
      media.dispatchEvent(new Event('change'));
    });

    await act(async () => dispatchPointer(surface(0), 'pointerdown', 41));
    await rotate();
    await act(async () => dispatchPointer(surface(1), 'pointerdown', 42));
    await act(async () => vi.advanceTimersByTimeAsync(350));
    phase(1, 'ready');
    // The old finger lands in the other player's new region; it cannot start it.
    await act(async () => {
      dispatchPointer(surface(1), 'pointerup', 41);
      dispatchPointer(surface(1), 'pointercancel', 41);
    });
    phase(1, 'ready');
    await act(async () => dispatchPointer(surface(1), 'pointerup', 42));
    phase(1, 'running');
    await rotate();
    phase(1, 'running');
    phase(0, 'idle');
    await act(async () => vi.advanceTimersByTimeAsync(1000));
    await act(async () => {
      dispatchPointer(surface(1), 'pointerdown', 43);
      dispatchPointer(surface(1), 'pointerup', 43);
    });
    phase(1, 'stopped');
    expect(surface(1).querySelector('.timer-display')?.textContent).toBe('1.000');
  });

  it('preserves keyboard preparation when pointer surfaces rotate', async () => {
    const media = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal('matchMedia', vi.fn(() => media));
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={2} />));
    vi.useFakeTimers();
    await act(async () => window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })));
    await act(async () => vi.advanceTimersByTimeAsync(350));
    await act(async () => {
      media.matches = true;
      media.dispatchEvent(new Event('change'));
    });
    expect(host.querySelector('[data-player-id="0"] .timer-display.ready')).not.toBeNull();
    await act(async () => window.dispatchEvent(new KeyboardEvent('keyup', { key: ' ' })));
    expect(host.querySelector('[data-player-id="0"] .timer-display.running')).not.toBeNull();
  });

  it.each(['blur', 'lostpointercapture'])('releases pointer ownership after %s so the next press works', async (type) => {
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={2} />));
    vi.useFakeTimers();
    const surface = host.querySelector<HTMLElement>('[data-player-id="0"] .timing-surface')!;
    await act(async () => dispatchPointer(surface, 'pointerdown', 51));
    await act(async () => vi.advanceTimersByTimeAsync(350));
    await act(async () => {
      if (type === 'blur') window.dispatchEvent(new Event('blur'));
      else dispatchPointer(surface, type, 51);
    });
    expect(surface.querySelector('.timer-display')?.classList).toContain('idle');
    await act(async () => dispatchPointer(surface, 'pointerdown', 52));
    await act(async () => vi.advanceTimersByTimeAsync(350));
    await act(async () => dispatchPointer(surface, 'pointerup', 52));
    expect(surface.querySelector('.timer-display')?.classList).toContain('running');
  });

  it('renders a working retry after local scramble generation fails', async () => {
    vi.mocked(generateTimerScramble)
      .mockResolvedValueOnce({
        ok: false,
        event: '333',
        code: 'generation-failed',
        retryable: true,
      });
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={2} />));
    await act(async () => Promise.resolve());

    const retry = host.querySelector<HTMLElement>('button.scramble-status-retry')!;
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Unable to load scramble. Retry');
    await act(async () => retry.click());
    await act(async () => Promise.resolve());

    expect(generateTimerScramble).toHaveBeenCalledTimes(2);
    expect(host.querySelector('.scramble-strip')?.textContent).toContain("R U R'");
  });

  it('cancels an old source and preserves the completed round through failed prefetch, then deletes it without resurrection', async () => {
    let resolveOld!: (row: { scramble: string }) => void;
    const oldProvider = () => new Promise<{ scramble: string }>(resolve => { resolveOld = resolve; });
    const provider = vi.fn().mockResolvedValueOnce({ scramble: 'F' }).mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ scramble: 'U' });
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={2} scrambleProvider={oldProvider} />));
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={2} scrambleProvider={provider} />));
    await act(async () => resolveOld({ scramble: 'R' }));
    expect(host.querySelector('.scramble-strip')?.textContent).toContain('F');
    vi.useFakeTimers(); let now = 1000; vi.spyOn(performance, 'now').mockImplementation(() => now);
    const surfaces = host.querySelectorAll('.timing-surface--local');
    for (const id of [0, 1]) {
      await act(async () => { dispatchPointer(surfaces[id], 'pointerdown', id + 1); await vi.advanceTimersByTimeAsync(350); dispatchPointer(surfaces[id], 'pointerup', id + 1); });
    }
    for (const id of [0, 1]) { now = 2000 + id * 500; await act(async () => dispatchPointer(surfaces[id], 'pointerdown', id + 1)); }
    const key = 'cuberoot_local_battle_rounds_v1';
    const original = JSON.parse(localStorage.getItem(key)!)[0];
    expect(original.attempts[0].solve.scramble).toBe('F');
    const retry = host.querySelector<HTMLElement>('button.scramble-status-retry')!;
    await act(async () => retry.click());
    expect(host.querySelector('.scramble-strip')?.textContent).toContain('U');
    expect(JSON.parse(localStorage.getItem(key)!)[0].id).toBe(original.id);
    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Local battle history"]')!.click());
    await act(async () => document.querySelector<HTMLButtonElement>('.timer-battle-history-list button')!.click());
    const remove = [...document.querySelectorAll<HTMLButtonElement>('.timer-room-actions button')].find(button => button.textContent === 'Delete round')!;
    await act(async () => remove.click()); await act(async () => remove.click());
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual([]);
    expect(host.querySelectorAll('.timer-battle-player-actions button')).toHaveLength(0);
  });

  it('opens the invitation card instead of restoring another room and offers training on both screens', async () => {
    const state = roomState();
    const credentials = { playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    const joinNetRoom = vi.fn<NetBattleClient['joinNetRoom']>()
      .mockRejectedValueOnce(new Error('room not found'))
      .mockResolvedValue({ state, credentials });
    const leaveNetRoom = vi.fn(async () => undefined);
    const capability: InstalledAppNetBattle = {
      client: { joinNetRoom, leaveNetRoom, getNetRoom: async () => state } as unknown as NetBattleClient,
      sessions: { load: async () => ({ code: '5678', name: 'Other', ...credentials }), save: async () => {}, clear: async () => {} },
    };
    const onPracticeSelect = vi.fn();
    await act(async () => root.render(<NetBattleMode {...baseProps} capability={capability}
      initialInviteCode="1234" onPracticeSelect={onPracticeSelect} />));
    const picker = () => host.querySelector<HTMLButtonElement>('.timer-practice-control--content button');
    expect(picker()).toBeTruthy();
    expect(host.querySelector('.timer-room-lobby h2')?.textContent).toContain('1234');
    expect(joinNetRoom).toHaveBeenCalledExactlyOnceWith('1234', { name: 'Cuber' });
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-room-lobby-actions button')!.click());
    expect(host.querySelector('.timer-room-toolbar')).toBeTruthy();
    await act(async () => picker()!.click());
    for (const label of ['CFOP', 'PLL']) {
      const option = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find(button => button.textContent?.trim() === label);
      await act(async () => option!.click());
    }
    expect(onPracticeSelect).toHaveBeenCalledWith(expect.objectContaining({ set: 'pll' }), '333');
    expect(leaveNetRoom).toHaveBeenCalledWith('1234', credentials);
  });

  it.each(['create', 'join'])('uses the shared lobby to %s a room and preserves its protected session', async (entry) => {
    const state = roomState();
    const credentials = { playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    const createNetRoom = vi.fn(async () => ({ state, credentials }));
    const writeClipboardText = vi.fn(async () => undefined);
    let saved: NetBattleSession | null = null;
    const client = {
      createNetRoom,
      joinNetRoom: vi.fn(async () => ({ state, credentials })),
      getNetRoom: vi.fn(async () => state),
      postNetStatus: vi.fn(async () => state),
      postNetSyncStart: vi.fn(async () => state),
      postNetAdmin: vi.fn(async () => state),
      postNetKick: vi.fn(async () => state),
      renameNetPlayer: vi.fn(async () => state),
      postNetEvent: vi.fn(async () => state),
      ensureNetScramble: vi.fn(async () => state),
      postNetResult: vi.fn(async () => state),
      nextNetRound: vi.fn(async () => state),
      leaveNetRoom: vi.fn(async () => undefined),
    } as unknown as NetBattleClient;
    const capability: InstalledAppNetBattle = {
      client,
      sessions: {
        clear: vi.fn(async () => { saved = null; }),
        load: vi.fn(async () => null),
        save: vi.fn(async (session) => { saved = session; }),
      },
    };

    await act(async () => root.render(
      <NetBattleMode
        {...baseProps}
        capability={capability}
        scramblePreviewSettings={{ showCubePreview: true, prefer3D: true }}
        writeClipboardText={writeClipboardText}
      />,
    ));
    await act(async () => Promise.resolve());
    if (entry === 'create') {
      await act(async () => host.querySelector<HTMLButtonElement>('.timer-room-lobby-create > button:last-child')!.click());
      expect(createNetRoom).toHaveBeenCalledWith('333', { name: 'Cuber' });
      expect(document.querySelector('.room-qr-modal')).not.toBeNull();
      await act(async () => document.querySelector<HTMLButtonElement>('.room-qr-modal [aria-label="Close"]')!.click());
    } else {
      const codeInput = host.querySelector<HTMLInputElement>('[aria-label="Room code"]')!;
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(codeInput, '1234');
        codeInput.dispatchEvent(new Event('input', { bubbles: true }));
      });
      expect(client.joinNetRoom).toHaveBeenCalledExactlyOnceWith('1234', { name: 'Cuber' });
      expect(createNetRoom).not.toHaveBeenCalled();
      expect(document.querySelector('.room-qr-modal')).toBeNull();
    }
    expect(saved).toEqual({ code: '1234', name: 'Cuber', ...credentials });
    const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ error: 'bandwidth' }), { status: 503 }));
    try {
      const videoToggle = host.querySelector<HTMLButtonElement>('[aria-label="Start video"]');
      expect(videoToggle).not.toBeNull();
      await act(async () => videoToggle!.click());
      expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('/v1/video/token'), expect.objectContaining({
        headers: expect.objectContaining({ 'X-Battle-Token': credentials.playerToken }),
        body: JSON.stringify({ code: '1234', pid: credentials.playerId }),
      }));
      expect(host.querySelector('.vs-strip')?.textContent).toContain('Server video capacity is full');
    } finally { fetcher.mockRestore(); }
    expect(host.textContent).toContain('1234');
    expect(host.querySelectorAll('.timer-room-player')).toHaveLength(1);
    const preview = host.querySelector<HTMLElement>('.timing-surface-cube-frame');
    expect(preview).not.toBeNull();
    expect(preview?.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(COPY.en.cubeState);
    await vi.waitFor(() => {
      const player = preview?.querySelector<HTMLElement>('[data-test-twisty-player]');
      expect(player?.dataset.visualization).toBe('3D');
      expect(player?.dataset.scramble).toBe("R U R'");
    });
    const surface = host.querySelector<HTMLElement>('.timer-room-stage .timing-surface')!;
    expect(surface.classList.contains('timing-surface--net')).toBe(true);
    expect(surface.firstElementChild?.classList.contains('timing-surface-scramble-top')).toBe(true);
    expect(surface.querySelector<HTMLElement>('.timer-display')!.style.fontSize)
      .toContain('clamp(48px, 10vw, 132px)');
    const postNetStatus = vi.mocked(client.postNetStatus);
    await act(async () => {
      dispatchPointer(preview!, 'pointerdown', 1);
    });
    expect(surface.querySelector('.timer-display')?.classList).toContain('holding');
    expect(surface.hasPointerCapture(1)).toBe(true);
    await act(async () => dispatchPointer(surface, 'pointercancel', 1));
    const scrambleStrip = surface.querySelector<HTMLElement>('.scramble-strip')!;
    await act(async () => dispatchPointer(scrambleStrip, 'pointerdown', 2));
    expect(surface.querySelector('.timer-display')?.classList).toContain('idle');
    expect(surface.hasPointerCapture(2)).toBe(false);
    await act(async () => {
      dispatchPointer(surface, 'pointerup', 2);
      dispatchPointer(surface, 'pointercancel', 2);
    });
    expect(surface.querySelector('.timer-display')?.classList).toContain('idle');
    expect(surface.hasPointerCapture(2)).toBe(false);
    expect(postNetStatus).not.toHaveBeenCalled();
    expect(writeClipboardText).not.toHaveBeenCalled();
    await act(async () => scrambleStrip.querySelector<HTMLButtonElement>('button')!.click());
    expect(writeClipboardText).toHaveBeenCalledExactlyOnceWith("R U R'");
    expect(scrambleStrip.querySelector('.scramble-copied-check')).not.toBeNull();
    await act(async () => dispatchPointer(surface, 'pointercancel', 1));
    await act(async () => host.querySelector<HTMLButtonElement>(
      `[aria-label="${COPY.en.battleCopyInvite}"]`,
    )!.click());
    expect(writeClipboardText).toHaveBeenCalledWith('https://cuberoot.me/timer?players=net&room=1234');
    expect(host.textContent).toContain(COPY.en.battleInviteCopied);
    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Room settings"]')!.click());
    const syncStart = document.querySelector<HTMLButtonElement>('[role="switch"][aria-label="Synchronized start"]')!;
    await act(async () => syncStart.click());
    await act(async () => document.querySelector<HTMLButtonElement>('.timer-room-dialog [aria-label="Close"]')!.click());
    expect(client.postNetSyncStart).toHaveBeenCalledWith('1234', credentials, true);
    const qrButton = Array.from(host.querySelectorAll<HTMLButtonElement>('.timer-room-toolbar button'))
      .find((button) => button.getAttribute('aria-label') === 'Room QR code')!;
    await act(async () => qrButton.click());
    expect(document.querySelector('.room-qr-code svg')).not.toBeNull();
    expect(document.querySelector('.room-qr-link')?.textContent).toContain(
      'https://cuberoot.me/timer?players=net&room=1234',
    );
    await act(async () => document.querySelector<HTMLButtonElement>('.room-qr-modal [aria-label="Close"]')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-room-player-name')!.click());
    const nickname = document.querySelector<HTMLInputElement>('.timer-room-dialog input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(nickname, 'Guest alias');
      nickname.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => document.querySelector<HTMLButtonElement>('.timer-room-dialog .timer-room-actions button')!.click());
    expect(client.renameNetPlayer).toHaveBeenCalledWith('1234', credentials, { name: 'Guest alias' });
    expect(document.querySelector('.timer-room-dialog')).toBeNull();
  });

  it('clears a restored running status and allows another solve after a rejected quick stop', async () => {
    vi.useFakeTimers();
    let clock = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
    let state = roomState();
    state.players.abcdef.ph = 'solving';
    const session = { code: state.code, name: 'Cuber', playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    const postNetStatus = vi.fn<NetBattleClient['postNetStatus']>(async (_code, _auth, ph) => {
      state = { ...state, revision: state.revision + 1, players: { abcdef: { ...state.players.abcdef, ph } } };
      return state;
    });
    const capability: InstalledAppNetBattle = {
      client: { getNetRoom: async () => state, postNetStatus } as unknown as NetBattleClient,
      sessions: { clear: async () => {}, load: async () => session, save: async () => {} },
    };
    const outbox = new NetRecordingOutbox(vi.fn());
    const upload = vi.fn<NetOutboxUploader>().mockResolvedValueOnce('rejected').mockResolvedValue('uploaded');
    outbox.setUploader(upload);
    await act(async () => root.render(<NetBattleMode {...baseProps} capability={capability} sessionId="original"
      recordingOutbox={outbox} onRecordSolve={record => outbox.enqueue(record, true)} />));
    expect(postNetStatus.mock.calls.map(call => call[2])).toEqual(['idle']);

    const surface = host.querySelector<HTMLElement>('.timer-room-stage .timing-surface')!;
    const solve = async (duration: number) => {
      await act(async () => {
        dispatchPointer(surface, 'pointerdown', 1);
        await vi.advanceTimersByTimeAsync(550);
        dispatchPointer(surface, 'pointerup', 1);
      });
      await act(async () => {
        clock += duration;
        dispatchPointer(surface, 'pointerdown', 1);
        dispatchPointer(surface, 'pointerup', 1);
      });
    };
    await solve(0.4);
    expect(outbox.getSnapshot().rejected).toBe(1);
    expect(state.players.abcdef.ph).toBe('idle');
    clock = 2000;
    await solve(1000);
    expect(upload.mock.calls.map(([record]) => record.context.round)).toEqual([1, 1]);
    expect(upload.mock.calls[1][0].solve.timeMs).toBe(1000);
  });

  it.each(['keyboard', 'touch'])('starts and stops online Stackmat pads by %s', async input => {
    vi.useFakeTimers();
    const state = roomState();
    const postNetResult = vi.fn(async () => state);
    const capability: InstalledAppNetBattle = {
      client: { getNetRoom: async () => state, ensureNetScramble: async () => state,
        postNetStatus: async () => state, postNetResult } as unknown as NetBattleClient,
      sessions: { clear: async () => {}, load: async () => ({
        code: state.code, name: 'Cuber', playerId: 'abcdef', playerToken: 'x'.repeat(48),
      }), save: async () => {} },
    };
    await act(async () => root.render(<NetBattleMode {...baseProps} capability={capability}
      displaySettings={{ timerDisplayMode: 'stackmat-g5', stackmatSkin: 'classic', stackmatInputMode: '2-pad' }} />));
    const pads = host.querySelectorAll('[data-pad]');
    expect(pads).toHaveLength(2);
    const press = (direction: 'down' | 'up') => pads.forEach((pad, i) => {
      if (input === 'touch') dispatchPointer(pad, 'pointer' + direction, i + 1);
      else window.dispatchEvent(new KeyboardEvent('key' + direction, { code: i ? 'KeyF' : 'KeyA' }));
    });
    await act(async () => { press('down'); await vi.advanceTimersByTimeAsync(550); });
    expect(host.querySelector('.timer-display.ready')).not.toBeNull();
    await act(async () => { press('up'); });
    expect(host.querySelector('.timer-display.running')).not.toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(900); press('down'); press('up'); });
    expect(postNetResult).toHaveBeenCalledOnce();
  });

  it('allows manual timing on unsupported events while a previous cube disconnect is pending', async () => {
    const state = roomState();
    state.event = '222'; state.players.abcdef.event = '222'; state.scrambles = { '222': 'R U' };
    const credentials = { playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    const capability: InstalledAppNetBattle = {
      client: { createNetRoom: async () => ({ state, credentials }), getNetRoom: async () => state,
        ensureNetScramble: async () => state, postNetStatus: async () => state } as unknown as NetBattleClient,
      sessions: { clear: async () => {}, load: async () => null, save: async () => {} },
    };
    const disconnect = vi.fn(async () => {});
    await act(async () => root.render(<NetBattleMode {...baseProps} capability={capability}
      smartCube={{ phase: 'connected', model: 'moyu32', deviceName: 'WCU_MY32_test', facelets: SOLVED_3X3,
        lastMove: '', connect: async () => '', disconnect }} />));
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-room-lobby-create > button:last-child')!.click());
    await act(async () => document.querySelector<HTMLButtonElement>('.room-qr-modal [aria-label="Close"]')!.click());
    expect(disconnect).toHaveBeenCalled();
    expect(host.querySelector('.timer-live-cube')).toBeNull();
    const surface = host.querySelector<HTMLElement>('.timer-room-stage .timing-surface')!;
    await act(async () => dispatchPointer(surface, 'pointerdown', 1));
    expect(surface.querySelector('.timer-display')?.classList).toContain('holding');
    await act(async () => dispatchPointer(surface, 'pointercancel', 1));
  });

  function connectedRoom(state = roomState()) {
    const nextNetRound = vi.fn(async () => state);
    const capability: InstalledAppNetBattle = {
      client: { getNetRoom: async () => state, postNetStatus: async () => state, nextNetRound } as unknown as NetBattleClient,
      sessions: { clear: async () => {}, load: async () => ({
        code: state.code, name: 'Cuber', playerId: 'abcdef', playerToken: 'x'.repeat(48),
      }), save: async () => {} },
    };
    const smartCube = { phase: 'connected' as const, deviceName: 'GAN16ui', facelets: SOLVED_3X3, lastMove: '',
      connect: async () => '', disconnect: async () => {} };
    const current: { handlers?: BattleSmartCubeHandlers | null } = {};
    const props = { ...baseProps, smartCube, capability,
      onSmartCubeHandlersChange: (value: BattleSmartCubeHandlers | null) => { current.handlers = value; } };
    return { props, current, nextNetRound };
  }

  function space(type: 'keydown' | 'keyup', modifiers: KeyboardEventInit = {}) {
    window.dispatchEvent(new KeyboardEvent(type, { key: ' ', code: 'Space', ...modifiers }));
  }

  it.each(['local', 'net'])('leaves shortcuts alone and cancels lost key releases in %s', async variant => {
    vi.useFakeTimers();
    const { props } = connectedRoom();
    await act(async () => root.render(variant === 'local'
      ? <LocalBattleMode {...baseProps} playerCount={4} />
      : <NetBattleMode {...baseProps} capability={props.capability} />));
    const pending = () => host.querySelector('.timer-display.holding, .timer-display.ready, .timer-display.running');
    await act(async () => {
      space('keydown', { metaKey: true });
      space('keydown', { key: 'q', code: 'KeyQ', metaKey: true });
      space('keydown', { key: 'p', code: 'KeyP', ctrlKey: true });
    });
    expect(pending()).toBeNull();
    for (const action of ['modifier', 'blur', 'hidden']) {
      await act(async () => { space('keydown'); });
      expect(pending()).not.toBeNull();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(600);
        if (action === 'modifier') space('keyup', { altKey: true, key: '\u00a0' });
        if (action === 'blur') window.dispatchEvent(new Event('blur'));
        if (action === 'hidden') {
          const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
          document.dispatchEvent(new Event('visibilitychange'));
          hidden.mockRestore();
        }
      });
      expect(pending()).toBeNull();
    }
    await act(async () => { space('keydown'); await vi.advanceTimersByTimeAsync(600); space('keyup'); });
    expect(host.querySelector('.timer-display.running')).not.toBeNull();
    await act(async () => { window.dispatchEvent(new Event('blur')); space('keydown', { ctrlKey: true }); });
    expect(host.querySelector('.timer-display.running')).not.toBeNull();
  });

  it('cancels inspection on Escape and records a running online attempt as DNF', async () => {
    vi.useFakeTimers();
    const { props } = connectedRoom();
    const submit = vi.fn(async () => roomState());
    props.capability.client.postNetResult = submit;
    await act(async () => root.render(<NetBattleMode {...baseProps} inspectionSec={15} capability={props.capability} />));
    const escape = () => space('keydown', { key: 'Escape', code: 'Escape' });
    await act(async () => { space('keydown'); space('keyup'); });
    await act(async () => { escape(); });
    expect(host.querySelector('.timer-display.idle')).not.toBeNull();
    expect(submit).not.toHaveBeenCalled();
    await act(async () => { space('keydown'); space('keyup'); });
    await act(async () => { space('keydown'); await vi.advanceTimersByTimeAsync(600); space('keyup'); });
    expect(host.querySelector('.timer-display.running')).not.toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); escape(); });
    expect(submit).toHaveBeenCalledWith('1234', expect.anything(), 1, 1000, 'dnf');
  });

  it.each(['local', 'net'])('ignores recovered scramble completion while idle in %s battles', async variant => {
    const { props, current } = connectedRoom();
    await act(async () => root.render(variant === 'net'
      ? <NetBattleMode {...props} />
      : <LocalBattleMode {...props} playerCount={2} />));
    const target = smartCubeTargetFacelets("R U R'")!;
    await act(async () => current.handlers!.onMove("R'", 10, target, undefined, true));
    expect(host.querySelector('.timer-display.ready')).toBeNull();
    await act(async () => current.handlers!.onMove("R'", 20, target));
    expect(host.querySelector('.timer-display.ready')).not.toBeNull();
  });

  it.each(['local', 'net'])('uses the preferred gesture and disarms on disconnect in %s battles', async variant => {
    const { props, current } = connectedRoom();
    await act(async () => root.render(variant === 'net'
      ? <NetBattleMode {...props} smartCubeSettings={{ liveCubeView: 'net', liveCubeFinish: 'original',
        gyroEnabled: true, bluetoothAutoReady: 'double-flick' }} />
      : <LocalBattleMode {...props} playerCount={2} autoReady="double-flick" />));
    await act(async () => current.handlers!.onMove("R'", 10, smartCubeTargetFacelets("R U R'")!));
    expect(host.querySelector('.timer-display.ready')).toBeNull();
    await act(async () => current.handlers!.onMove('R', 20, smartCubeTargetFacelets("R U")!));
    expect(host.querySelector('.timer-display.ready')).not.toBeNull();
    await act(async () => current.handlers!.onConnectionLost?.());
    expect(host.querySelector('.timer-display.ready')).toBeNull();
  });

  it('replans the online scramble from the actual cube after a wrong turn', async () => {
    const { props, current } = connectedRoom();
    const solve = vi.spyOn(fixup, 'solveMobileSmartCubeFixup').mockResolvedValue("F' R U R'");
    await act(async () => root.render(<NetBattleMode {...props}
      smartCubeSettings={{ liveCubeView: 'net', liveCubeFinish: 'original', gyroEnabled: true, smartCubeCorrectionLimit: 0 }} />));
    const wrong = smartCubeTargetFacelets('F')!;
    await act(async () => current.handlers!.onMove('F', 5, wrong));
    expect(solve).toHaveBeenCalledWith(wrong, smartCubeTargetFacelets("R U R'"));
    expect(host.querySelector('.scramble-moves')?.textContent).toContain("F'");
  });

  it('does not arm after disconnecting during the stillness wait', async () => {
    vi.useFakeTimers();
    const { props, current } = connectedRoom();
    await act(async () => root.render(<NetBattleMode {...props}
      smartCubeSettings={{ liveCubeView: 'net', liveCubeFinish: 'original', gyroEnabled: true, bluetoothAutoReady: 'still' }} />));
    await act(async () => {
      current.handlers!.onMove("R'", 10, smartCubeTargetFacelets("R U R'")!);
      current.handlers!.onConnectionLost?.();
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(host.querySelector('.timer-display.ready')).toBeNull();
  });

  it.each(['tap', 'turn', 'waiting', 'recovered'])('advances a settled online round only after everyone finishes (%s)', async action => {
    const state = roomState();
    state.results['1'].abcdef = { t: 999, p: 'ok' };
    if (action === 'waiting') state.players.ghijkl = { ...state.players.abcdef, name: 'Other' };
    const { props, current, nextNetRound } = connectedRoom(state);
    await act(async () => root.render(<NetBattleMode {...props} />));
    await act(async () => {
      if (action === 'tap') dispatchPointer(host.querySelector('.timer-room-stage .timing-surface')!, 'pointerdown', 1);
      else current.handlers!.onMove('R', 1, SOLVED_3X3, undefined, action === 'recovered');
    });
    expect(nextNetRound).toHaveBeenCalledTimes(action === 'waiting' || action === 'recovered' ? 0 : 1);
  });

  it('publishes calibrated live orientation independently of recording, and clears it on disconnect', async () => {
    vi.useFakeTimers();
    let socket!: EventTarget;
    const sent: { type: string; quaternion: unknown }[] = [];
    vi.stubGlobal('WebSocket', class extends EventTarget {
      static OPEN = 1;
      readyState = 1;
      bufferedAmount = 0;
      constructor() { super(); socket = this; }
      send(payload: string) { sent.push(JSON.parse(payload)); }
      close() { this.readyState = 3; }
    });
    const { props, current } = connectedRoom();
    await act(async () => root.render(<NetBattleMode {...props} />));
    const q = { w: 0, x: 0, y: 1, z: 0 };
    await act(async () => {
      socket.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({
        type: 'ready', version: NET_BATTLE_LIVE_PROTOCOL_VERSION, gyro: true,
      }) }));
      current.handlers!.onGyro?.(q, 10);
      await vi.advanceTimersByTimeAsync(100);
    });
    const last = () => sent.filter(message => message.type === 'gyro').at(-1)?.quaternion;
    expect(last()).toMatchObject({ w: 0 });
    await act(async () => root.render(<NetBattleMode {...props} calibrationToken={1} calibrationReference={q} />));
    await act(async () => vi.advanceTimersByTimeAsync(100));
    expect(last()).toEqual({ w: 1, x: 0, y: 0, z: 0 });
    await act(async () => { current.handlers!.onConnectionLost?.(); await vi.advanceTimersByTimeAsync(100); });
    expect(last()).toBeNull();
  });

  it('routes a batched smart-cube scramble completion and first solve move through the online timer', async () => {
    const openDevice = vi.fn();
    const onRecordSolve = vi.fn(async (_record: import('@cuberoot/shared/timer').NetRecordedAttempt) => undefined);
    let state = roomState();
    const credentials = { playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    const postNetResult = vi.fn(async () => state);
    const client = {
      createNetRoom: vi.fn(async () => ({ state, credentials })),
      getNetRoom: vi.fn(async () => state),
      ensureNetScramble: vi.fn(async () => state),
      postNetResult,
      postNetStatus: vi.fn(async () => state),
      nextNetRound: vi.fn(async () => state),
      leaveNetRoom: vi.fn(async () => undefined),
    } as unknown as NetBattleClient;
    const capability: InstalledAppNetBattle = {
      client,
      sessions: {
        clear: vi.fn(async () => undefined),
        load: vi.fn(async () => null),
        save: vi.fn(async () => undefined),
      },
    };
    let handlers: BattleSmartCubeHandlers | null = null;
    const smartCube = {
      connect: vi.fn(async () => 'GAN16ui'),
      deviceName: 'GAN16ui',
      disconnect: vi.fn(async () => undefined),
      facelets: smartCubeTargetFacelets("R U R'")!,
      lastMove: '',
      phase: 'connected' as const,
    };

    await act(async () => root.render(
      <NetBattleMode
        {...baseProps}
        capability={capability}
        sessionId="session-original"
        onRecordSolve={onRecordSolve}
        renderRecordedSolve={({ solve }) => <output data-test-recap>{solve.moves?.length}</output>}
        recordGyro
        deviceControls={<button data-device-controls onClick={openDevice}>Device operations</button>}
        onSmartCubeHandlersChange={(next) => { handlers = next; }}
        smartCube={smartCube}
      />,
    ));
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-room-lobby-create > button:last-child')!.click());
    await act(async () => document.querySelector<HTMLButtonElement>('.room-qr-modal [aria-label="Close"]')!.click());
    expect(handlers).not.toBeNull();

    expect(host.querySelector('.timer-live-cube')).not.toBeNull();

    await act(async () => host.querySelector<HTMLButtonElement>('[data-device-controls]')!.click());
    expect(openDevice).toHaveBeenCalledOnce();
    expect(smartCube.disconnect).not.toHaveBeenCalled();

    const startedAt = Math.ceil(performance.now());
    let clock = startedAt;
    const performanceSpy = vi.spyOn(performance, 'now').mockImplementation(() => clock);
    await act(async () => {
      handlers!.onMove('F', startedAt - 20, SOLVED_3X3);
      handlers!.onSolved(startedAt - 10);
    });
    expect(postNetResult).not.toHaveBeenCalled();

    await act(async () => {
      handlers!.onMove("R'", startedAt, smartCubeTargetFacelets("R U R'")!);
      clock = startedAt + 10;
      handlers!.onMove('R', clock, 'U'.repeat(54));
    });
    const surface = host.querySelector<HTMLElement>('.timer-room-stage .timing-surface')!;
    await act(async () => {
      clock = startedAt + 300;
      space('keydown');
      space('keyup');
      dispatchPointer(surface, 'pointerdown', 42);
      dispatchPointer(surface, 'pointerup', 42);
    });
    expect(onRecordSolve).not.toHaveBeenCalled();
    expect(host.querySelector('.timer-display.running')).not.toBeNull();
    // A newer room countdown must not replace the active attempt's round or clock.
    state = { ...state, revision: 2, round: 2, syncStart: true,
      roundRoster: ['abcdef'], startAt: Date.now() - 10, now: Date.now(),
      scrambles: { '333': 'F' }, results: { '1': {}, '2': {} } };
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
    await act(async () => {
      clock = startedAt + 510;
      handlers!.onGyro?.({ w: 1, x: 0, y: 0, z: 0 }, clock);
      handlers!.onMove("U'", clock, 'U'.repeat(54), undefined, true);
      clock = startedAt + 1010;
      handlers!.onMove("R'", clock, SOLVED_3X3);
      handlers!.onSolved(clock);
    });
    await act(async () => Promise.resolve());
    expect(postNetResult).not.toHaveBeenCalled();
    expect(onRecordSolve).toHaveBeenCalledTimes(1);
    expect(host.querySelector('[data-test-recap]')?.textContent).toBe('3');
    expect(onRecordSolve.mock.calls[0]![0]).toMatchObject({
      context: { code: '1234', round: 1, sessionId: 'session-original' },
      solve: { timeMs: 1000, scramble: "R U R'", moves: [
        { m: 'R', ts: 0 }, { m: "U'", ts: 500 }, { m: "R'", ts: 1000 },
      ], gyro: expect.any(String) },
    });
    performanceSpy.mockRestore();
  });

  it('routes one installed smart cube through the shared local-battle timer and hands it off', async () => {
    let handlers: BattleSmartCubeHandlers | null = null;
    const smartCube = {
      connect: vi.fn(async () => 'GAN16ui'),
      deviceName: 'GAN16ui',
      disconnect: vi.fn(async () => undefined),
      facelets: smartCubeTargetFacelets("R U R'")!,
      lastMove: '',
      phase: 'connected' as const,
    };
    function BattleWithDevice() {
      const [deviceOpen, setDeviceOpen] = useState(false);
      return <LocalBattleMode
        {...baseProps}
        deviceControls={<TimerDeviceCenter ariaLabel="Timer devices" menuLabel="Timer devices" triggerLabel="Devices"
          items={[{ id: 'cube', kind: 'smart-cube', label: 'Smart cube', active: true, onSelect: () => setDeviceOpen(true) }]} />}
        renderSmartCubeDevice={holder => deviceOpen && <TimerSmartCubeDeviceModal language="en"
          snapshot={{ phase: smartCube.phase, deviceName: smartCube.deviceName }}
          footer={holder} onClose={() => setDeviceOpen(false)} />}
        onSmartCubeHandlersChange={(next) => { handlers = next; }}
        playerCount={2}
        smartCube={smartCube}
      />;
    }
    await act(async () => root.render(<BattleWithDevice />));
    await act(async () => Promise.resolve());
    expect(handlers).not.toBeNull();
    const target = smartCubeTargetFacelets("R U R'")!;
    const at = performance.now();
    let clock = at;
    const performanceSpy = vi.spyOn(performance, 'now').mockImplementation(() => clock);
    await act(async () => handlers!.onMove('F', at - 20, SOLVED_3X3));
    await act(async () => handlers!.onSolved(at - 10));
    expect(host.querySelectorAll('.timer-penalty-actions')).toHaveLength(0);

    await act(async () => handlers!.onMove('R', at, target));
    await act(async () => handlers!.onMove('U', at + 10, 'U'.repeat(54)));
    clock = at + 1_010;
    await act(async () => handlers!.onSolved(clock));
    clock = at + 1_200;
    await act(async () => handlers!.onMove('R', clock, target));
    clock = at + 1_300;
    await act(async () => handlers!.onMove('U', clock, 'U'.repeat(54)));
    clock = at + 2_000;
    await act(async () => handlers!.onSolved(clock));
    performanceSpy.mockRestore();

    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Settings"]')!.click());
    expect([...document.querySelectorAll('.settings-category-button')].map(button => button.textContent)).not.toContain('Smart cube');
    expect(document.querySelectorAll('.shell-device-center-trigger')).toHaveLength(1);
    await act(async () => document.querySelector<HTMLButtonElement>('[aria-label="Close settings"]')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!.click());
    const deviceDialog = document.querySelector('.timer-smart-cube-device__modal')!;
    const holderButtons = deviceDialog.querySelectorAll<HTMLButtonElement>('[aria-label="Now up"] button');
    expect(holderButtons[0].getAttribute('aria-pressed')).toBe('false');
    expect(holderButtons[1].getAttribute('aria-pressed')).toBe('true');
    await act(async () => deviceDialog.querySelector<HTMLButtonElement>('[aria-label="Close"]')!.click());
    expect(host.querySelectorAll('.timer-penalty-actions')).toHaveLength(2);
    const penalties = host.querySelectorAll<HTMLButtonElement>('[data-player-id="0"] .timer-penalty-actions button');
    expect(Array.from(penalties, button => button.textContent)).toEqual(['+2', 'DNF']);
    const originalSeconds = Number.parseFloat(host.querySelector('[data-player-id="0"] .battle-player .timer-display')!.textContent!);
    await act(async () => penalties[0].click());
    expect(penalties[0].getAttribute('aria-pressed')).toBe('true');
    expect(Number.parseFloat(host.querySelector('[data-player-id="0"] .battle-player .timer-display')!.textContent!))
      .toBeCloseTo(originalSeconds + 2, 3);
    await act(async () => penalties[0].click());
    expect(penalties[0].getAttribute('aria-pressed')).toBe('false');
    await act(async () => penalties[1].click());
    expect(host.querySelector('[data-player-id="0"] .battle-player .timer-display')?.textContent).toBe('DNF');
    await act(async () => penalties[1].click());
    expect(Number.parseFloat(host.querySelector('[data-player-id="0"] .battle-player .timer-display')!.textContent!))
      .toBeCloseTo(originalSeconds, 3);

    const key = 'cuberoot_local_battle_rounds_v1';
    const first = JSON.parse(localStorage.getItem(key)!)[0];
    expect(first.attempts.map((attempt: { solve: Solve }) => attempt.solve.moves?.map(move => move.m)))
      .toEqual([['U'], ['U']]);
    await act(async () => penalties[0].click());
    const edited = JSON.parse(localStorage.getItem(key)!)[0];
    expect(edited.attempts[0].solve).toMatchObject({ penalty: '+2', moves: first.attempts[0].solve.moves });
    expect(edited.ts).toBe(first.ts);
  });

  it.each([
    '.pp-trigger', '.shell-players-select button', '[aria-label="Scramble source"]',
    '.timer-practice-control--content button', '.shell-device-center-trigger',
  ])('blocks both the cube and opposing touch surface under the local menu %s', async selector => {
    let handlers: BattleSmartCubeHandlers | null = null;
    const target = smartCubeTargetFacelets("R U R'")!;
    const cube = { connect: async () => 'GAN16ui', disconnect: async () => {}, deviceName: 'GAN16ui',
      facelets: target, lastMove: '', phase: 'connected' as const };
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={2}
      onSourceChange={vi.fn()} onPracticeSelect={vi.fn()} smartCube={cube}
      extraSmartCubes={[{ cube: { ...cube, phase: 'idle' }, renderLiveCube: () => null }]}
      onSmartCubeHandlersChange={value => { handlers = value; }} />));
    const trigger = host.querySelector<HTMLButtonElement>(selector)!;
    const surface = host.querySelector<HTMLElement>('[data-player-id="1"] .timing-surface')!;
    await act(async () => trigger.click());
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await act(async () => {
      handlers!.onMove('R', performance.now(), target);
      handlers!.onMove('U', performance.now(), SOLVED_3X3);
      dispatchPointer(surface, 'pointerdown', 1);
    });
    expect(host.querySelector('.timer-display.holding, .timer-display.ready, .timer-display.running')).toBeNull();
    await act(async () => dispatchPointer(surface, 'pointerup', 1));
    if (trigger.getAttribute('aria-expanded') === 'true') await act(async () => trigger.click());
    await act(async () => dispatchPointer(surface, 'pointerdown', 2));
    expect(host.querySelector('.timer-display.holding')).not.toBeNull();
  });

  it('restores touch input after closing the online players menu', async () => {
    const state = roomState();
    const credentials = { playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    const capability: InstalledAppNetBattle = {
      client: { getNetRoom: async () => state } as unknown as NetBattleClient,
      sessions: { load: async () => ({ code: state.code, name: 'Cuber', ...credentials }), save: async () => {}, clear: async () => {} },
    };
    await act(async () => root.render(<NetBattleMode {...baseProps} capability={capability} />));
    const trigger = host.querySelector<HTMLButtonElement>('.shell-players-select button')!;
    const surface = host.querySelector<HTMLElement>('.timer-room-stage .timing-surface')!;
    await act(async () => trigger.click());
    await act(async () => dispatchPointer(surface, 'pointerdown', 1));
    expect(surface.querySelector('.timer-display.holding')).toBeNull();
    if (trigger.getAttribute('aria-expanded') === 'true') await act(async () => trigger.click());
    await act(async () => dispatchPointer(surface, 'pointerdown', 2));
    expect(surface.querySelector('.timer-display.holding')).not.toBeNull();
  });

  it.each(['.pp-trigger', '.shell-players-select button'])('guards online cube input and touch under %s', async selector => {
    const state = roomState();
    const credentials = { playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    const capability: InstalledAppNetBattle = {
      client: { getNetRoom: async () => state, postNetStatus: async () => state } as unknown as NetBattleClient,
      sessions: { load: async () => ({ code: state.code, name: 'Cuber', ...credentials }), save: async () => {}, clear: async () => {} },
    };
    let handlers: BattleSmartCubeHandlers | null = null;
    const target = smartCubeTargetFacelets("R U R'")!;
    await act(async () => root.render(<NetBattleMode {...baseProps} capability={capability}
      smartCube={{ connect: async () => 'GAN16ui', disconnect: async () => {}, deviceName: 'GAN16ui',
        facelets: target, lastMove: '', phase: 'connected' }}
      onSmartCubeHandlersChange={value => { handlers = value; }} />));
    const trigger = host.querySelector<HTMLButtonElement>(selector)!;
    await act(async () => trigger.click());
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const surface = host.querySelector<HTMLElement>('.timer-room-stage .timing-surface')!;
    expect(surface.getAttribute('role')).toBeNull();
    const turn = () => {
      handlers!.onMove('R', performance.now(), target);
      handlers!.onMove('U', performance.now(), SOLVED_3X3);
    };
    await act(async () => { turn(); dispatchPointer(surface, 'pointerdown', 1); });
    expect(host.querySelector('.timer-display.ready, .timer-display.running')).toBeNull();
    if (trigger.getAttribute('aria-expanded') === 'true') await act(async () => trigger.click());
    await act(async () => turn());
    expect(host.querySelector('.timer-display.running')).not.toBeNull();
  });

  it('starts an inspecting smart cube together with a touch player on a synchronized release', async () => {
    vi.useFakeTimers();
    localStorage.setItem('battle_syncStart', 'true');
    localStorage.setItem('battle_inspectionTime', '15');
    let cube: BattleSmartCubeHandlers | null = null;
    const target = smartCubeTargetFacelets("R U R'")!;
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={2}
      smartCube={{ connect: async () => 'GAN16ui', disconnect: async () => {}, deviceName: 'GAN16ui',
        facelets: target, lastMove: '', phase: 'connected' }}
      onSmartCubeHandlersChange={value => { cube = value; }} />));
    const surface = host.querySelector<HTMLElement>('[data-player-id="1"] .timing-surface')!;
    await act(async () => cube!.onMove('R', performance.now(), target));
    await act(async () => { dispatchPointer(surface, 'pointerdown', 2); dispatchPointer(surface, 'pointerup', 2); });
    expect(host.querySelectorAll('.timer-display.inspecting')).toHaveLength(2);
    await act(async () => dispatchPointer(surface, 'pointerdown', 3));
    await act(async () => vi.advanceTimersByTimeAsync(301));
    expect(host.querySelectorAll('.timer-display.ready')).toHaveLength(2);
    await act(async () => dispatchPointer(surface, 'pointerup', 3));
    expect(host.querySelectorAll('.timer-display.running')).toHaveLength(2);
  });

  it('keeps local multiplayer smart-cube timers and recordings scoped to their players', async () => {
    let primary: BattleSmartCubeHandlers | null = null;
    let others: readonly BattleSmartCubeHandlers[] = [];
    const target = smartCubeTargetFacelets("R U R'")!;
    const makeCube = (name: string) => ({
      connect: vi.fn(async () => name),
      deviceName: name,
      disconnect: vi.fn(async () => undefined),
      facelets: target,
      lastMove: '',
      phase: 'connected' as const,
    });
    const smartCube = makeCube('GAN16ui-A');
    const opponent = makeCube('GAN16ui-B');
    await act(async () => root.render(<LocalBattleMode {...baseProps} playerCount={2}
      smartCube={smartCube}
      extraSmartCubes={[{ cube: opponent, renderLiveCube: () => null }]}
      onSmartCubeHandlersChange={value => { primary = value; }}
      onExtraCubeHandlersChange={value => { others = value; }} />));

    await act(async () => host.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!.click());
    const devices = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    expect(devices.map(button => button.textContent))
      .toEqual([expect.stringContaining('GAN16ui-A'), expect.stringContaining('GAN16ui-B')]);
    await act(async () => devices[1].click());
    const deviceDialog = document.querySelector('.timer-smart-cube-device__modal')!;
    expect(deviceDialog.textContent).toContain('GAN16ui-B');
    await act(async () => deviceDialog.querySelector<HTMLButtonElement>('[aria-label="Close"]')!.click());

    const start = performance.now();
    let now = start;
    const time = vi.spyOn(performance, 'now').mockImplementation(() => now);
    try {
      await act(async () => primary!.onMove('R', now, target));
      now = start + 100;
      await act(async () => primary!.onMove('U', now, 'U'.repeat(54)));
      now = start + 200;
      await act(async () => others[0].onMove('R', now, target));
      now = start + 300;
      await act(async () => others[0].onMove('L', now, 'L'.repeat(54)));
      now = start + 500;
      await act(async () => others[0].onMove('B', now, SOLVED_3X3, undefined, true));
      now = start + 1_000;
      await act(async () => others[0].onSolved(now));
      expect(host.querySelector('[data-player-id="0"] .timer-penalty-actions')).toBeNull();
      expect(host.querySelector('[data-player-id="1"] .timer-penalty-actions')).not.toBeNull();
      now = start + 1_200;
      await act(async () => primary!.onSolved(now));
      const [round] = JSON.parse(localStorage.getItem('cuberoot_local_battle_rounds_v1')!);
      expect(round.attempts).toMatchObject([
        { playerId: 0, solve: { timeMs: expect.closeTo(1100), device: { name: 'GAN16ui-A' }, moves: [{ m: 'U' }] } },
        { playerId: 1, solve: { timeMs: expect.closeTo(700), device: { name: 'GAN16ui-B' }, moves: [{ m: 'L' }, { m: 'B' }] } },
      ]);
    } finally {
      time.mockRestore();
    }
  });

  it.each(['history', 'admin', 'rename', 'qr', 'device'] as const)('starts through the %s overlay at the server deadline', async overlay => {
    vi.useFakeTimers();
    let state = { ...roomState(), syncStart: true, now: Date.now(), roundRoster: ['abcdef'] };
    const credentials = { playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    const postNetStatus = vi.fn(async () => ({ ...state, now: Date.now() }));
    const capability: InstalledAppNetBattle = {
      client: { getNetRoom: async () => ({ ...state, now: Date.now() }), postNetStatus } as unknown as NetBattleClient,
      sessions: { load: async () => ({ code: state.code, name: 'Cuber', ...credentials }), save: async () => {}, clear: async () => {} },
    };
    const closeDevice = vi.fn();
    function Fixture() {
      const [deviceOpen, setDeviceOpen] = useState(overlay === 'device');
      return <NetBattleMode {...baseProps} capability={capability} inputBlocked={deviceOpen}
        onSynchronizedStart={() => { closeDevice(); setDeviceOpen(false); }} />;
    }
    await act(async () => root.render(<Fixture />));
    const selector = { history: '[aria-label="Scramble history and results"]', admin: '[aria-label="Room settings"]',
      rename: '.timer-room-player-name', qr: '[aria-label="Room QR code"]', device: '' }[overlay];
    if (selector) {
      await act(async () => host.querySelector<HTMLButtonElement>(selector)!.click());
      expect(document.querySelector('[aria-modal="true"]')).not.toBeNull();
    }
    state = { ...state, revision: 2, startAt: Date.now() + 500 };
    await act(async () => { window.dispatchEvent(new Event('online')); });
    await act(async () => vi.advanceTimersByTimeAsync(501));
    expect(closeDevice).toHaveBeenCalledOnce();
    expect(document.querySelector('[aria-modal="true"]')).toBeNull();
    expect(host.querySelector('.timer-room-stage .timer-display.running')).not.toBeNull();
    expect(postNetStatus).toHaveBeenCalledWith(state.code, credentials, 'solving');
  });

  it('keeps manual input disabled while the server owns a synchronized countdown', async () => {
    vi.useFakeTimers();
    const playSound = vi.fn();
    const state = roomState();
    state.syncStart = true;
    state.now = Date.now();
    state.startAt = state.now + 3_000;
    state.roundRoster = ['abcdef'];
    const credentials = { playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    const client = {
      createNetRoom: vi.fn(async () => ({ state, credentials })),
      getNetRoom: vi.fn(async () => ({ ...state, now: Date.now() })),
      postNetStatus: vi.fn(async () => ({ ...state, now: Date.now() })),
    } as unknown as NetBattleClient;
    const capability: InstalledAppNetBattle = {
      client,
      sessions: {
        clear: vi.fn(async () => undefined),
        load: vi.fn(async () => null),
        save: vi.fn(async () => undefined),
      },
    };

    await act(async () => root.render(<NetBattleMode {...baseProps} capability={capability} sound={{ play: playSound, cancelVoice() {} }} />));
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-room-lobby-create > button:last-child')!.click());
    await act(async () => document.querySelector<HTMLButtonElement>('.room-qr-modal [aria-label="Close"]')!.click());

    const surface = host.querySelector<HTMLElement>('.timer-room-stage .timing-surface')!;
    expect(surface.getAttribute('role')).toBeNull();
    expect(surface.querySelector('.timer-display')?.textContent).toBe('3');
    await act(async () => vi.advanceTimersByTimeAsync(1_000));
    expect(surface.querySelector('.timer-display')?.textContent).toBe('2');
    await act(async () => vi.advanceTimersByTimeAsync(1_000));
    expect(surface.querySelector('.timer-display')?.textContent).toBe('1');
    await act(async () => vi.advanceTimersByTimeAsync(1_000));
    expect(surface.querySelector('.timer-display')?.classList).toContain('running');
    expect(playSound.mock.calls).toEqual([['sync-countdown'], ['sync-countdown'], ['sync-countdown'], ['start']]);
  });

  it('restores the same room identity after a temporary outage and clears an expired room on wake', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    const state = roomState();
    const session = { code: '1234', playerId: 'abcdef', playerToken: 'x'.repeat(48), name: 'Cuber' };
    const clear = vi.fn(async () => undefined);
    const getNetRoom = vi.fn().mockRejectedValueOnce(new Error('Failed to fetch')).mockResolvedValueOnce(state)
      .mockRejectedValue(new Error('room not found'));
    const joinNetRoom = vi.fn();
    const capability: InstalledAppNetBattle = {
      client: { getNetRoom, joinNetRoom } as unknown as NetBattleClient,
      sessions: { clear, load: vi.fn(async () => session), save: vi.fn(async () => undefined) },
    };
    await act(async () => root.render(<NetBattleMode {...baseProps} capability={capability} />));
    expect(clear).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(host.querySelector('.timer-room-stage')).not.toBeNull();
    expect(joinNetRoom).not.toHaveBeenCalled();
    expect(getNetRoom.mock.calls[1]?.[1]).toMatchObject({ playerId: session.playerId, playerToken: session.playerToken });
    await act(async () => { window.dispatchEvent(new Event('online')); });
    expect(clear).toHaveBeenCalledOnce();
    expect(host.querySelector('.timer-room-stage')).toBeNull();
    expect(host.textContent).toContain('Room not found or expired');
  });

  it.each(['333', '333bld'] as const)('holds a settled %s round with its canonical event label until this device requests the next round', async (event) => {
    const state = roomState();
    state.event = event;
    state.players.abcdef.event = event;
    state.scrambles = { [event]: "R U R'" };
    state.results = { '1': { abcdef: { t: 1_000, p: 'ok' } } };
    const nextState = { ...state, revision: 2, round: 2, results: { ...state.results, '2': {} } };
    const credentials = { playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    const nextNetRound = vi.fn(async () => nextState);
    const client = {
      createNetRoom: vi.fn(async () => ({ state, credentials })),
      getNetRoom: vi.fn(async () => state),
      nextNetRound,
    } as unknown as NetBattleClient;
    const capability: InstalledAppNetBattle = {
      client,
      sessions: {
        clear: vi.fn(async () => undefined),
        load: vi.fn(async () => null),
        save: vi.fn(async () => undefined),
      },
    };

    await act(async () => root.render(<NetBattleMode {...baseProps} capability={capability} />));
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-room-lobby-create > button:last-child')!.click());
    await act(async () => document.querySelector<HTMLButtonElement>('.room-qr-modal [aria-label="Close"]')!.click());
    await act(async () => Promise.resolve());

    expect(host.querySelector('.timer-room-event')?.textContent).toBe(event === '333' ? '3×3' : '3×3 blindfolded');
    expect(host.querySelector('.timer-room-event .cubing-icon')).not.toBeNull();
    expect(nextNetRound).not.toHaveBeenCalled();
    const nextButton = [...host.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent?.includes('Next round'))!;
    await act(async () => nextButton.click());
    expect(nextNetRound).toHaveBeenCalledWith('1234', credentials, 1, false);
  });

  it('opens recent rooms through admission and removes a definitive missing room', async () => {
    const state = roomState();
    const credentials = { playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    localStorage.setItem(NET_RECENT_ROOMS_KEY, JSON.stringify([
      { code: '5678', event: '222', updatedAt: Date.now() },
      { code: '1234', event: '333', updatedAt: Date.now() - 1 },
    ]));
    const joinNetRoom = vi.fn<NetBattleClient['joinNetRoom']>(async code => {
      if (code === '5678') throw new Error('room not found');
      return { state, credentials };
    });
    const capability: InstalledAppNetBattle = {
      client: { joinNetRoom, getNetRoom: async () => state } as unknown as NetBattleClient,
      sessions: { load: async () => null, save: async () => {}, clear: async () => {} },
    };
    await act(async () => root.render(<NetBattleMode {...baseProps} capability={capability} />));
    const recent = () => [...host.querySelectorAll<HTMLButtonElement>('.timer-room-recent button')];
    expect(recent().map(button => button.querySelector('strong')?.textContent)).toEqual(['5678', '1234']);
    await act(async () => recent()[0].click());
    expect(host.querySelector('[role="alert"]')?.textContent).toMatch(/room not found/i);
    expect(recent()).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem(NET_RECENT_ROOMS_KEY)!).map((entry: { code: string }) => entry.code)).toEqual(['1234']);
    await act(async () => recent()[0].click());
    expect(joinNetRoom).toHaveBeenLastCalledWith('1234', { name: 'Cuber' });
    expect(host.querySelector('.timer-room-toolbar')).not.toBeNull();
  });

  it('changes room timing preferences in place, blocks background input, and clears request errors after five seconds', async () => {
    vi.useFakeTimers();
    const state = roomState();
    state.syncStart = true;
    state.players.rival = { ...state.players.abcdef, name: 'Rival' };
    const credentials = { playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    const postNetStatus = vi.fn(async () => { throw new Error('Failed to fetch'); });
    const capability: InstalledAppNetBattle = {
      client: { getNetRoom: async () => state, postNetStatus } as unknown as NetBattleClient,
      sessions: { load: async () => ({ code: '1234', name: 'Cuber', ...credentials }), save: async () => {}, clear: async () => {} },
    };
    const patches = vi.fn();
    function Fixture() {
      const [value, setValue] = useState<TimerNetBattleSettingsProps['value']>({
        ...DEFAULT_TIMER_TIMING_SETTINGS, inspectionSec: 0, soundsEnabled: false, voiceInspection: 'none', volume: 0.5, liveCubeView: 'net', liveCubeFinish: 'original',
      });
      return <NetBattleMode {...baseProps} capability={capability} holdMs={value.holdMs} inspectionSec={value.inspectionSec}
        smartCubeSettings={{ liveCubeView: value.liveCubeView, liveCubeFinish: value.liveCubeFinish, gyroEnabled: true }}
        timingSettings={{ value, voiceAvailable: true, onWarmup: vi.fn(), onPreview: vi.fn(),
          onChange: patch => { patches(patch); setValue(previous => ({ ...previous, ...patch })); } }} />;
    }

    await act(async () => root.render(<Fixture />));
    const settings = host.querySelector<HTMLButtonElement>('[aria-label="Timer settings"]')!;
    const surface = host.querySelector('.timing-surface')!;
    await act(async () => settings.click());
    const dialog = document.querySelector('[aria-modal="true"]')!;
    expect(settings.getAttribute('aria-expanded')).toBe('true');
    await act(async () => {
      dispatchPointer(surface, 'pointerdown', 2);
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
    });
    expect(postNetStatus).not.toHaveBeenCalled();
    expect(surface.querySelector('.timer-display')?.classList).toContain('idle');

    const click = (label: string) => act(async () => dialog.querySelector<HTMLButtonElement>('[role="switch"][aria-label="' + label + '"]')!.click());
    await click('WCA inspection');
    const hold = dialog.querySelector<HTMLInputElement>('[data-setting-id="settings.timer.hold-threshold"] input')!;
    await act(async () => {
      hold.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(hold, '450');
      hold.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => hold.blur());
    await click('Sounds');
    const select = async (setting: string, label: string) => {
      const trigger = dialog.querySelector<HTMLButtonElement>('[data-setting-id="' + setting + '"] [aria-haspopup="listbox"]')!;
      await act(async () => trigger.click());
      const options = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')];
      const option = options.find(node => node.textContent === label);
      expect(option).toBeDefined();
      await act(async () => option!.click());
    };
    await select('settings.sound.voice-inspection', 'English (female)');
    await select('settings.smart-cube.live-view', 'cuberoot.js');
    expect(patches.mock.calls).toEqual([
      [{ inspectionSec: 15 }], [{ holdMs: 450 }], [{ soundsEnabled: true }], [{ voiceInspection: 'en-female' }], [{ liveCubeView: '3d' }],
    ]);
    await act(async () => dialog.querySelector<HTMLButtonElement>('[aria-label="Close"]')!.click());
    expect(host.querySelector('.timer-room-toolbar')).not.toBeNull();

    await act(async () => dispatchPointer(surface, 'pointerdown', 3));
    expect(postNetStatus).toHaveBeenCalledOnce();
    expect(host.querySelector('[role="alert"]')?.textContent).toMatch(/network error/i);
    await act(async () => vi.advanceTimersByTimeAsync(4_999));
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    await act(async () => vi.advanceTimersByTimeAsync(1));
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });

  it('renders shared room statistics and delegates host transfer and removal to the room client', async () => {
    const state = roomState();
    state.players.ghijkl = {
      name: 'Xuanyi Geng (耿暄一)',
      wcaId: '2017GENG01',
      iso2: 'CN',
      joined: 2,
      seen: 10,
      ph: 'done',
      at: 0,
      event: '333',
    };
    state.scores.ghijkl = 1;
    state.round = 2;
    state.results = {
      '2': {
        abcdef: { t: 1_000, p: 'ok' },
        ghijkl: { t: 900, p: 'ok' },
      },
    };
    state.history = [{
      round: 1,
      scrambles: { '333': 'U R U\'' },
      playerEvents: { abcdef: '333', ghijkl: '333' },
      results: {
        abcdef: { t: 2_000, p: 'ok' },
        ghijkl: { t: 2_100, p: '+2' },
      },
      winners: ['abcdef'],
    }];
    const credentials = { playerId: 'abcdef', playerToken: 'x'.repeat(48) };
    const postNetAdmin = vi.fn(async () => state);
    const postNetKick = vi.fn(async () => state);
    const client = {
      createNetRoom: vi.fn(async () => ({ state, credentials })),
      getNetRoom: vi.fn(async () => state),
      postNetStatus: vi.fn(async () => state),
      postNetSyncStart: vi.fn(async () => state),
      postNetAdmin,
      postNetKick,
      postNetEvent: vi.fn(async () => state),
      ensureNetScramble: vi.fn(async () => state),
      postNetResult: vi.fn(async () => state),
      nextNetRound: vi.fn(async () => state),
      leaveNetRoom: vi.fn(async () => undefined),
    } as unknown as NetBattleClient;
    const capability: InstalledAppNetBattle = {
      client,
      sessions: {
        clear: vi.fn(async () => undefined),
        load: vi.fn(async () => null),
        save: vi.fn(async () => undefined),
      },
    };
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    const solve: Solve = {
      id: netAttemptSolveId({ code: state.code, playerId: credentials.playerId, round: 1 }),
      event: '333', timeMs: 2_000, ts: 100, penalty: 'ok', scramble: "U R U'",
      moves: [{ m: 'R', ts: 0 }],
    };
    const historyReplays = indexNetRecordedReplays([{ '333': [solve] }]);
    const renderAttemptReplay = vi.fn((record: Solve, onClose: () => void) =>
      <TimerRoomDialog title="Reconstruct" language="en" onClose={onClose}>{record.scramble}</TimerRoomDialog>);
    let closeOverlay: (() => void) | null = null;
    await act(async () => root.render(<NetBattleMode {...baseProps} capability={capability} historyReplays={historyReplays}
      renderAttemptReplay={renderAttemptReplay} onOverlayCloseChange={(close) => { closeOverlay = close; }} />));
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-room-lobby-create > button:last-child')!.click());
    await act(async () => document.querySelector<HTMLButtonElement>('.room-qr-modal [aria-label="Close"]')!.click());

    const historyButton = Array.from(host.querySelectorAll<HTMLButtonElement>('.timer-room-toolbar button'))
      .find((button) => button.getAttribute('aria-label') === 'Scramble history and results')!;
    await act(async () => historyButton.click());
    expect(document.querySelector('.timer-room-dialog')?.textContent).toContain('Xuanyi Geng');
    expect(document.querySelector('.timer-room-dialog')?.textContent).toContain('Best');
    expect(document.querySelector('.timer-room-dialog')?.textContent).toContain('U R U\'');
    await act(async () => { await vi.dynamicImportSettled(); });
    expect(TwistyPlayer).toHaveBeenCalled();
    expect(document.querySelector('.timer-room-dialog [data-test-twisty-player]')).not.toBeNull();
    expect(vi.mocked(TwistyPlayer).mock.calls.some(([options]) => options?.puzzle === '3x3x3')).toBe(true);

    const resultButton = document.querySelector<HTMLButtonElement>('.timer-room-history-result button')!;
    await act(async () => resultButton.click());
    expect(renderAttemptReplay).toHaveBeenLastCalledWith(solve, expect.any(Function));
    expect(document.querySelectorAll('[aria-modal="true"]')).toHaveLength(2);
    expect(closeOverlay).not.toBeNull();
    await act(async () => { closeOverlay?.(); });
    expect(document.querySelectorAll('[aria-modal="true"]')).toHaveLength(1);
    expect(document.activeElement).toBe(resultButton);
    await act(async () => { closeOverlay?.(); });
    expect(document.querySelector('.timer-room-dialog')).toBeNull();
    const adminButton = Array.from(host.querySelectorAll<HTMLButtonElement>('.timer-room-toolbar button'))
      .find((button) => button.getAttribute('aria-label') === 'Room settings')!;
    await act(async () => adminButton.click());
    const makeHost = Array.from(document.querySelectorAll<HTMLButtonElement>('.timer-room-admin-list button'))
      .find((button) => button.textContent === 'Make host')!;
    await act(async () => makeHost.click());
    expect(postNetAdmin).not.toHaveBeenCalled();
    await act(async () => makeHost.click());
    expect(postNetAdmin).toHaveBeenCalledWith('1234', credentials, 'ghijkl');

    await act(async () => adminButton.click());
    const remove = Array.from(document.querySelectorAll<HTMLButtonElement>('.timer-room-admin-list button'))
      .find((button) => button.textContent === 'Remove')!;
    await act(async () => remove.click());
    expect(postNetKick).not.toHaveBeenCalled();
    await act(async () => remove.click());
    expect(postNetKick).toHaveBeenCalledWith('1234', credentials, 'ghijkl');
  });
});
