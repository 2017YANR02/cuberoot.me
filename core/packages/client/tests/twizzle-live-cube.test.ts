// @vitest-environment jsdom
import { Masking } from '@cuberoot/visualcube';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TwistyPlayer } from 'cubing/twisty';
import PlaybackPanel from '@cuberoot/timer-ui/reconstruct/PlaybackPanel';
import { ReconstructHostContext } from '@cuberoot/timer-ui/reconstruct/ReconstructHost';
import LiveCubeState from '@cuberoot/timer-ui/LiveCubeState';
import { TimerRemoteLiveCube, type NetBattleLiveCubePlayer } from '@cuberoot/timer-ui';
import { LiveSmartCubeAnchor } from '@cuberoot/shared/smart-cube/anchor';
import { cubeMove, SOLVED_3X3 } from '@cuberoot/puzzle-solvers/timer-333-cube';

const probe = vi.hoisted(() => ({ mount: vi.fn(), dispose: vi.fn(), quaternion: vi.fn() }));
vi.mock('@cuberoot/timer-ui/mount-twisty-player', () => ({ mountTwistyPlayer: probe.mount }));
let host: HTMLDivElement, root: Root;
let players: TwistyPlayer[];
let frames: FrameRequestCallback[];
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  frames = [];
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { frames.push(callback); return frames.length; });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  probe.mount.mockReset(); probe.dispose.mockClear(); probe.quaternion.mockClear(); players = [];
  probe.mount.mockImplementation(async (container, config) => {
    // Real cubing.js state/append semantics, with only WebGL replaced.
    const player = new TwistyPlayer(config); players.push(player);
    const shell = document.createElement('div'); container.append(shell);
    Object.defineProperty(player, 'isConnected', { get: () => shell.isConnected });
    player.experimentalCurrentThreeJSPuzzleObject = vi.fn().mockResolvedValue({
      quaternion: { set: probe.quaternion }, updateMatrix() {},
    });
    player.experimentalCurrentVantages = vi.fn().mockResolvedValue([]);
    return { player, dispose: () => { probe.dispose(); player.pause(); shell.remove(); } };
  });
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount()); host.remove();
  for (const player of players) player.pause();
  vi.unstubAllGlobals();
});

async function expectState(alg: string, player = players.at(-1)!) {
  await vi.waitFor(async () => {
    const model = player.experimentalModel;
    const kpuzzle = await model.kpuzzle.get();
    const setup = (await model.setupAlg.get()).alg;
    const turns = (await model.alg.get()).alg;
    expect(kpuzzle.defaultPattern().applyAlg(setup).applyAlg(turns)
      .isIdentical(kpuzzle.defaultPattern().applyAlg(alg))).toBe(true);
  });
}

it('masks the physical front layer for an x-grip F2L preview', async () => {
  await act(async () => root.render(createElement(LiveCubeState, {
    mode: 'twizzle', facelets: null, moves: ['R'], algAnchored: true, displayOrientation: 'x', trainingMask: Masking.F2L,
  })));
  await vi.waitFor(() => expect(probe.mount).toHaveBeenCalledOnce());
  const { orbits } = await players[0].experimentalModel.twistySceneModel.stickeringMask.get();
  expect(orbits.CENTERS.pieces[2]?.facelets[0]).toBe('ignored');
  expect(orbits.CENTERS.pieces[0]?.facelets[0]).toBe('regular');
  for (const orbit of ['EDGES', 'CORNERS']) {
    expect(orbits[orbit].pieces.filter(piece => piece?.facelets[0] === 'ignored')).toHaveLength(4);
  }
});

it.each([Masking.OLL, Masking.VH])('shows only the top sticker of the UF edge in %s with an x grip', async trainingMask => {
  await act(async () => root.render(createElement(LiveCubeState, {
    mode: 'twizzle', facelets: null, moves: ['R'], algAnchored: true, displayOrientation: 'x', trainingMask,
  })));
  await vi.waitFor(() => expect(probe.mount).toHaveBeenCalledOnce());
  const { orbits } = await players[0].experimentalModel.twistySceneModel.stickeringMask.get();
  expect(orbits.EDGES.pieces[0]?.facelets).toEqual(['ignored', 'regular']);
  expect(orbits.CORNERS.pieces[0]?.facelets).toEqual(['ignored', trainingMask === Masking.OLL ? 'regular' : 'ignored', 'ignored']);
  expect(orbits.CENTERS.pieces[2]?.facelets[0]).toBe('regular');
});

it('sounds physical turns including the solve boundary, but not resyncs or muted moves', async () => {
  const anchor = new LiveSmartCubeAnchor({ solve: async () => '', onChange() {} });
  const start = vi.fn();
  let time = 0;
  vi.stubGlobal('AudioContext', class {
    state = 'running';
    get currentTime() { return time; }
    createBuffer(_: number, size: number) { return { getChannelData: () => new Float32Array(size) }; }
    createBufferSource() { return { start, playbackRate: { value: 1 }, connect() {} }; }
    async close() {}
  });
  const render = (turnSound: boolean) => act(async () => root.render(createElement(LiveCubeState, {
    mode: 'net', facelets: SOLVED_3X3, moves: [], algAnchored: true, liveSource: anchor, turnSound,
  })));
  await render(true);
  anchor.setConnection('cube');
  anchor.observeFacelets(SOLVED_3X3);
  expect(start).not.toHaveBeenCalled();
  anchor.move('R');
  time += .1;
  anchor.move("R'");
  expect(start).toHaveBeenCalledTimes(2);
  await render(false);
  time += .1;
  anchor.move('F');
  expect(start).toHaveBeenCalledTimes(2);
});

it('keeps every burst turn, solved boundary and reconnect in one player without parent renders', async () => {
  const anchor = new LiveSmartCubeAnchor({ solve: async () => 'F', onChange() {} });
  anchor.setConnection('cube'); anchor.observeFacelets(SOLVED_3X3);
  await act(async () => root.render(createElement(LiveCubeState, {
    mode: 'twizzle', facelets: null, moves: [], algAnchored: true, liveSource: anchor,
  })));
  await vi.waitFor(() => expect(probe.mount).toHaveBeenCalledOnce());
  anchor.move('R'); anchor.move("R'"); anchor.move('U');
  await expectState('U');
  expect((await players[0].experimentalModel.alg.get()).alg.toString()).toBe('U');
  anchor.move("U'");
  const turns = Array.from({ length: 80 }, (_, i) => ['R', 'U', "R'", "U'"][i % 4]);
  for (const move of turns) anchor.move(move, 100);
  await expectState(turns.join(' '));
  // Resync immediately after a pending append must win over the old sequence.
  anchor.move('D'); anchor.observeFacelets(cubeMove(SOLVED_3X3, 'F'));
  anchor.move('L');
  await expectState('F L');
  expect(probe.mount).toHaveBeenCalledOnce();
  await act(async () => root.render(createElement(LiveCubeState, {
    mode: 'net', facelets: SOLVED_3X3, moves: [], algAnchored: true, liveSource: anchor,
  })));
  const before = (await players[0].experimentalModel.alg.get()).alg.toString();
  anchor.move('B');
  expect((await players[0].experimentalModel.alg.get()).alg.toString()).toBe(before);
  expect(probe.dispose).toHaveBeenCalled();
  await act(async () => root.render(createElement(LiveCubeState, {
    mode: 'twizzle', facelets: null, moves: anchor.getSnapshot().moves,
    algAnchored: true, liveSource: anchor,
  })));
  await vi.waitFor(() => expect(probe.mount).toHaveBeenCalledTimes(2));
  await expectState('F L B');
});

it('retains a fixed grip and applies calibration without changing logical moves', async () => {
  const reference = { w: 1, x: 0, y: 0, z: 0 };
  const quatRef = { current: reference };
  const render = (calibrateToken: number, moves = ['R']) => act(async () => root.render(createElement(LiveCubeState, {
    mode: 'twizzle', facelets: null, moves, algAnchored: true, displayOrientation: 'z2',
    sensorBasis: 'identity', mirror: false, quatRef, calibrateToken, calibrationReference: reference,
  })));
  await render(0);
  await vi.waitFor(() => expect(probe.mount).toHaveBeenCalledOnce());
  await expectState('R z2');
  await render(1);
  quatRef.current = { w: Math.SQRT1_2, x: 0, y: Math.SQRT1_2, z: 0 };
  await vi.waitFor(() => {
    for (const callback of frames.splice(0)) callback(performance.now());
    expect(probe.quaternion).toHaveBeenCalled();
  });
  const [, y, , w] = probe.quaternion.mock.calls.at(-1)!;
  expect(y).toBeCloseTo(-Math.SQRT1_2); expect(w).toBeCloseTo(Math.SQRT1_2);
  await render(1, ['R', 'U']);
  await expectState('R U z2');
  expect(probe.mount).toHaveBeenCalledOnce();
});

it('reports load failure and retries instead of silently falling back to another engine', async () => {
  probe.mount.mockRejectedValueOnce(new Error('WebGL unavailable'));
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  await act(async () => root.render(createElement(LiveCubeState, {
    mode: 'twizzle', language: 'zh', facelets: null, moves: ['U'], algAnchored: true,
  })));
  await vi.waitFor(() => expect(host.textContent).toContain('Twizzle 加载失败'));
  await act(async () => host.querySelector('button')!.click());
  await expectState('U');
  expect(host.textContent).not.toContain('Twizzle 加载失败');
  warn.mockRestore();
});

it('renders remote display-space orientation without remapping or recalibrating the sender pose', async () => {
  const quatRef = { current: { w: Math.SQRT1_2, x: 0, y: Math.SQRT1_2, z: 0 } };
  const live: NetBattleLiveCubePlayer = { playerId: 'player02', connected: true, smart: true,
    syncing: false, round: 1, seq: 0, facelets: SOLVED_3X3, moves: [], algAnchored: true,
    updatedAt: 100, quatRef };
  await act(async () => root.render(createElement(TimerRemoteLiveCube, {
    playerId: live.playerId, live, mode: 'twizzle', language: 'en',
  })));
  await vi.waitFor(() => {
    for (const callback of frames.splice(0)) callback(performance.now());
    expect(probe.quaternion).toHaveBeenCalled();
  });
  const [x, y, z, w] = probe.quaternion.mock.calls.at(-1)!;
  expect(x).toBeCloseTo(0); expect(y).toBeCloseTo(Math.SQRT1_2);
  expect(z).toBeCloseTo(0); expect(w).toBeCloseTo(Math.SQRT1_2);
  const now = performance.now();
  for (const callback of frames.splice(0)) callback(now);
  quatRef.current = { w: 1, x: 0, y: 0, z: 0 };
  for (const callback of frames.splice(0)) callback(now + 20);
  const [, nextY, , nextW] = probe.quaternion.mock.calls.at(-1)!;
  // 20 ms remote time constant: after one time constant, 1/e of the angle remains.
  expect(2 * Math.atan2(nextY, nextW)).toBeCloseTo(Math.PI / 2 / Math.E, 4);
  expect(probe.mount).toHaveBeenCalledOnce();
});

it('replays the selected cubing.js view in the recorded frame and seeks backwards', async () => {
  await act(async () => root.render(createElement(ReconstructHostContext.Provider, {
    value: { localize: copy => copy.en, writeClipboardText: async () => {}, recordGyro: false,
      cubeSettings: { liveCubeView: 'twizzle', liveCubeFinish: 'uv' } },
  }, createElement(PlaybackPanel, {
    event: '333', scramble: 'B', moves: [{ m: 'U', ts: 300 }], totalMs: 500, isZh: false, viewRotation: 'z2',
  }))));
  await vi.waitFor(() => expect(probe.mount).toHaveBeenCalledOnce());
  await expectState('B z2');
  await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Step forward"]')!.click());
  await expectState('B U z2');
  await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Step back"]')!.click());
  await expectState('B z2');
});
