// @vitest-environment jsdom
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { battlePracticeHref } from '@/lib/timer-practice-navigation';
import type { TimerPracticeContent, EventId } from '@cuberoot/shared/timer';
import { TimerPlayersSelect } from '@cuberoot/timer-ui';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import type { useBluetoothCube } from '@/app/[lang]/timer/_lib/bluetooth';

vi.mock('@cuberoot/timer-ui', async original => ({
  ...await original<typeof import('@cuberoot/timer-ui')>(),
  TimerCubePreview: () => null,
}));
vi.mock('@/components/HomeLink', () => ({ default: () => null }));
vi.mock('@/app/[lang]/timer/_battle/VideoStrip', () => ({ useVideoRoom: () => ({ enabled: false }) }));
vi.mock('next/navigation', async importOriginal => ({
  ...await importOriginal<typeof import('next/navigation')>(),
  useSearchParams: () => new URLSearchParams('players=net&room=0427'),
  usePathname: () => '/timer',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
const timer = {
  phase: 'idle', displayMs: 0, reset: vi.fn(), cancelPress: vi.fn(), onPressDown: vi.fn(),
  onPressUp: vi.fn(), startFromCube: vi.fn(), armFromCube: vi.fn(),
};
const now = Date.now();
const state = {
  code: '0427', revision: 1, event: '333', round: 1, now, admin: 'me', roundRoster: ['me'],
  players: { me: { name: 'Me', joined: now, seen: now, ph: 'idle', at: now } },
  scrambles: { '333': "R U R' U'" }, results: {}, history: [], scores: {}, syncStart: false, startAt: null,
};
const publish = vi.fn();
const selectPractice = vi.fn((entry: TimerPracticeContent, event: EventId) => battlePracticeHref('/zh/timer', entry, event));
let connected = true;
let device: NonNullable<Parameters<typeof useBluetoothCube>[0]>;
type RoomTimerHook = typeof import('@/app/[lang]/timer/_shared/useTimer').useTimer;
const useRoomTimer = vi.fn((..._args: Parameters<RoomTimerHook>): typeof timer | ReturnType<RoomTimerHook> => timer);
vi.mock('@/app/[lang]/timer/_shared/useTimer', () => ({ useTimer: useRoomTimer }));
vi.mock('@/app/[lang]/timer/_lib/net-battle-live', () => ({
  useNetBattleLiveCube: () => ({ players: {}, ready: true, publishGyro: publish, publishMove: publish }),
}));
vi.mock('@/app/[lang]/timer/_lib/bluetooth', () => ({
  useBluetoothCube: (opts: typeof device) => {
    device = opts;
    return { facelets: smartCubeTargetFacelets('R'), status: { connected, brand: 'gan-v4', deviceName: 'GAN' } };
  },
}));
vi.mock('@/app/[lang]/timer/_components/LiveCubeState', () => ({ default: () => null }));
const joinRoom = vi.fn(async (code: string) => ({ state: { ...state, code }, credentials: { playerId: 'me', playerToken: 'test' } }));
const getRoom = vi.fn(async (code: string) => ({ ...state, code }));
const leaveRoom = vi.fn(async () => {});
vi.mock('@/lib/battle-room-api', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/battle-room-api')>(),
  joinNetRoom: joinRoom,
  getNetRoom: getRoom,
  leaveNetRoom: leaveRoom,
  postNetStatus: async () => state,
}));

const { default: NetBattleView } = await import('@/app/[lang]/timer/_shell/NetBattleView');

async function withRoom(check: (host: HTMLElement, surface: HTMLElement) => void | Promise<void>) {
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      searchParams: '?players=net&room=0427',
      children: createElement(NetBattleView, {
        onPracticeSelect: selectPractice,
        playersControl: menu => createElement(TimerPlayersSelect, {
          ...menu, ariaLabel: 'Players', value: 'net', playerLabel: String, onlineLabel: 'Online',
        }),
      }),
    })));
    const surface = host.querySelector<HTMLElement>('.timing-surface')!;
    expect(surface, host.textContent ?? '').toBeTruthy();
    await check(host, surface);
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
}

it('opens a solo random practice pool from a room without copying its invitation', async () => {
  await withRoom(async host => {
    const choose = (name: string) => [...host.querySelectorAll<HTMLButtonElement>('.pp-item')].find(item => item.textContent === name)!;
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-practice-control--content button')!.click());
    await act(async () => choose('CFOP').click());
    await act(async () => choose('OLL').click());
    expect(selectPractice).toHaveReturnedWith('/zh/timer?content=oll&source=random');
  });
});

it('suspends online keyboard, pointer and cube starts until the active picker closes', async () => {
  await withRoom(async (host, surface) => {
    const press = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
    const move = () => device.onMove?.('U', 1000, smartCubeTargetFacelets('R U')!);
    const tap = () => surface.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    const triggers = host.querySelectorAll<HTMLButtonElement>('button.pp-trigger, button.compact-select-trigger');
    // The room supplies the scramble. Its content picker may open a solo
    // drill, but must never expose the Solo timer's scramble source.
    expect(host.querySelector('.timer-practice-control--content')).toBeTruthy();
    expect(triggers).toHaveLength(3);
    for (const trigger of triggers) {
      await act(async () => trigger.click());
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      act(() => { press(); move(); tap(); });
      expect(timer.onPressDown).not.toHaveBeenCalled();
      expect(timer.startFromCube).not.toHaveBeenCalled();
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    }
    act(() => { press(); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })); tap(); move(); });
    expect(timer.onPressDown).toHaveBeenCalledTimes(2);
    expect(timer.startFromCube).toHaveBeenCalledOnce();
  });
});

it('releases only the captured pointer outside the surface and cancels lost holds without starting', async () => {
  await withRoom((_, surface) => {
    surface.setPointerCapture = vi.fn();
    const pointer = (type: string, id = 4, target: EventTarget = surface) => {
      target.dispatchEvent(new PointerEvent(type, { pointerId: id, bubbles: true, cancelable: true }));
    };
    pointer('pointerdown');
    expect(surface.setPointerCapture).toHaveBeenCalledWith(4);
    pointer('pointerup', 7, window);
    expect(timer.onPressUp).not.toHaveBeenCalled();
    pointer('pointerup', 4, document.body);
    pointer('lostpointercapture');
    expect(timer.onPressUp).toHaveBeenCalledOnce();
    expect(timer.cancelPress).not.toHaveBeenCalled();
    for (const event of ['pointercancel', 'lostpointercapture', 'blur']) {
      pointer('pointerdown');
      if (event === 'blur') window.dispatchEvent(new Event('blur'));
      else pointer(event);
      pointer('pointerup');
    }
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    window.dispatchEvent(new Event('blur'));
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
    expect(timer.cancelPress).toHaveBeenCalledTimes(4);
    expect(timer.onPressUp).toHaveBeenCalledOnce();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
    expect(timer.onPressUp).toHaveBeenCalledTimes(2);
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', ctrlKey: true }));
    expect(timer.cancelPress).toHaveBeenCalledTimes(5);
    expect(timer.onPressUp).toHaveBeenCalledTimes(2);
  });
});

it.each([
  ['inspecting', false], ['holding', false], ['ready', false], ['running', false], ['running', true],
] as const)(
  'cancels %s on Escape, never publishing a valid partial solve (cube connected: %s)', async (phase, smart) => {
    const { useTimer } = await vi.importActual<typeof import('@/app/[lang]/timer/_shared/useTimer')>('@/app/[lang]/timer/_shared/useTimer');
    const { netRecordingOutbox } = await import('@/app/[lang]/timer/_lib/storage/db');
    const upload = vi.spyOn(netRecordingOutbox, 'enqueue').mockResolvedValue(undefined);
    connected = smart;
    let clock!: ReturnType<RoomTimerHook>;
    const key = (type: string, code: string) => window.dispatchEvent(new KeyboardEvent(type, {
      code, key: code === 'Space' ? ' ' : code, cancelable: true,
    }));
    useRoomTimer.mockImplementation((onSolve, onStart, _, sound, tick) => {
      clock = useTimer(onSolve, onStart, () => ({
        inspectionSec: phase === 'inspecting' ? 15 : 0,
        holdMs: phase === 'holding' ? 5000 : 0,
      }), sound, tick);
      return clock;
    });
    try {
      await withRoom(async (_, surface) => {
        act(() => { key('keydown', 'Space'); });
        if (phase === 'running' || phase === 'inspecting') act(() => { key('keyup', 'Space'); });
        expect(clock.phase).toBe(phase);
        if (smart) {
          act(() => {
            key('keydown', 'KeyA');
            surface.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 5 }));
            window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 5 }));
          });
          expect(clock.phase).toBe('running');
          expect(upload).not.toHaveBeenCalled();
        }
        await act(async () => { key('keydown', 'Escape'); });
        expect(clock.phase).toBe(phase === 'running' ? 'stopped' : 'idle');
        act(() => { key('keyup', 'Space'); });
        if (phase === 'running') {
          expect(clock.phase).toBe('stopped');
          expect(upload).toHaveBeenCalledOnce();
          expect(upload).toHaveBeenCalledWith(expect.objectContaining({
            solve: expect.objectContaining({ penalty: 'DNF' }),
          }), true);
        } else {
          expect(clock.phase).toBe('idle');
          expect(upload).not.toHaveBeenCalled();
        }
      });
    } finally {
      connected = true;
      useRoomTimer.mockReset();
      upload.mockRestore();
    }
  },
);

it('updates the running digits without rendering the online room again', async () => {
  timer.phase = 'running';
  try {
    await withRoom((_, surface) => {
      const tick = useRoomTimer.mock.calls.at(-1)![4]!;
      const renders = useRoomTimer.mock.calls.length;
      for (let i = 1; i <= 100; i++) {
        act(() => tick(i * 30));
        expect(surface.textContent).toContain((i * 0.03).toFixed(3));
      }
      expect(useRoomTimer).toHaveBeenCalledTimes(renders);
    });
  } finally {
    timer.phase = 'idle';
  }
});

it.each(['removed from room', 'room not found', 'cancel', 'failed join', 'late join'])(
  'auto-joins a new invitation after %s in the same lobby', async reason => {
    vi.clearAllMocks();
    sessionStorage.clear();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    const navigate = (code: string) => act(async () => {
      root.render(createElement(NuqsTestingAdapter, {
        hasMemory: true,
        searchParams: code ? '?players=net&room=' + code : '?players=net',
        children: createElement(NetBattleView, { onPracticeSelect: selectPractice }),
      }));
    });
    let complete = () => {};
    try {
      if (reason === 'late join') {
        joinRoom.mockImplementationOnce(code => new Promise(resolve => {
          complete = () => resolve({ state: { ...state, code }, credentials: { playerId: 'me', playerToken: 'test' } });
        }));
      } else if (reason === 'failed join' || reason === 'cancel') {
        joinRoom.mockRejectedValueOnce(new Error('offline'));
      }
      await navigate('0427');
      expect(joinRoom).toHaveBeenCalledOnce();
      if (reason === 'removed from room' || reason === 'room not found') {
        expect(host.querySelector('.timing-surface')).toBeTruthy();
        getRoom.mockRejectedValueOnce(new Error(reason));
        await act(async () => { window.dispatchEvent(new Event('online')); });
        expect(host.querySelector('.timing-surface')).toBeNull();
      } else if (reason === 'cancel') {
        const cancel = host.querySelectorAll<HTMLButtonElement>('.timer-room-lobby-actions button')[1];
        await act(async () => cancel.click());
        expect(host.querySelector('.timer-room-lobby-create')).toBeTruthy();
        // Reflect the cleared URL in the adapter before navigating back to the same code.
        await navigate('');
      }
      const next = reason === 'cancel' ? '0427' : '1357';
      await navigate(next);
      await act(async () => complete());
      expect(joinRoom.mock.calls.map(([code]) => code)).toEqual(['0427', next]);
      expect(host.querySelector('.timing-surface')).toBeTruthy();
      expect(JSON.parse(sessionStorage.getItem('net_battle_session')!).code).toBe(next);
      if (reason === 'late join') expect(leaveRoom).toHaveBeenCalledOnce();
    } finally {
      act(() => root.unmount());
      host.remove();
      sessionStorage.clear();
      vi.unstubAllGlobals();
    }
  },
);
