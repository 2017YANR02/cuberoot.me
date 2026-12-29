/**
 * 多人对战的两种起表方式(battle_store.syncStart)。
 *
 *   默认 false = 各自开始 —— 谁按住谁进红灯、谁松手谁起表,不等别人;
 *        true  = 同时开始 —— 全员按住才亮绿灯,第一个松手的人带全员一起起表。
 *
 * 两种方式共用同一条轮次口径:全员停表后才记历史 / 判胜负 / 换打乱。这份口径 + 「先起表
 * 的人不能把打乱从还没起表的队友眼前抽走」是这次改动最容易被后续重构破坏的两点,故锁在这里。
 *
 * store 顶层会摸 localStorage / 打乱引擎,node 环境下:localStorage 走模块自带的 SSR shim,
 * 打乱引擎 + WCA 池在这里 mock 掉(本文件只测状态机,不测打乱内容)。
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { updateSettings } from '@/app/[lang]/timer/_lib/settings';

vi.mock('@cuberoot/timer-ui/random-scramble', () => ({
  createRandomScrambleClient: () => ({ generate: async ({ event }: { event: string }) => ({
    ok: true, kind: 'generated', event, scramble: "R U R' U'",
  }) }),
}));
vi.mock('@/app/[lang]/timer/_battle/engine/engine_loader', () => ({
  isScrambleEngineReady: () => true,
  loadScrambleEngine: () => Promise.resolve(),
}));
vi.mock('@/app/[lang]/timer/_battle/engine/scramble_engine', () => ({
  generateScramble: () => "R U R' U'",
  generateScrambleImageUrl: () => null,
}));
// 打乱来源默认是 WCA 真题(要发网络请求);测试一律走本地生成那条分支。
vi.mock('@/app/[lang]/timer/_lib/scramble/wca_pool', () => ({
  hasWcaSource: () => false,
  peekWca: () => null,
  nextWca: () => Promise.resolve(null),
  prefetchWca: () => {},
  wcaMetaFor: () => null,
}));

const { useBattleStore, isScrambleHidden } = await import(
  '@/app/[lang]/timer/_battle/engine/battle_store'
);

const DELAY = 300; // startDelay 默认值

/** 干净的两人对局:随机打乱已就位,双方都在 idle。 */
function resetTwoPlayer(syncStart: boolean) {
  const s = useBattleStore.getState();
  s.cancelReadyTimer();
  useBattleStore.setState({
    mode: '1v1',
    playerCount: 2,
    syncStart,
    winners: [],
    battleRounds: [],
    scoredRoundIds: new Set(),
    puzzleIds: ['333', '333', '333', '333'],
    scrambles: ["R U R' U'", "R U R' U'", null, null],
    scrambleLoadings: [false, false, false, false],
    players: s.players.map((p, i) => ({
      ...p,
      id: i,
      isReady: false,
      canStart: false,
      isTiming: false,
      hasFinished: false,
      time: 0,
      points: 0,
      solveHistory: [],
    })),
  });
}

/** 按住 → 等过红灯延时 → 松手起表。 */
function startSolve(playerId: number) {
  useBattleStore.getState().playerDown(playerId);
  vi.advanceTimersByTime(DELAY + 1);
  useBattleStore.getState().playerUp(playerId);
}

/** 计时若干毫秒后按下停表(playerDown 在计时中即停表,需超过 MIN_SOLVE_TIME)。 */
function stopSolve(playerId: number, afterMs = 5000) {
  vi.advanceTimersByTime(afterMs);
  useBattleStore.getState().playerDown(playerId);
}

beforeEach(() => {
  updateSettings({ scrambleSource: 'random' });
  vi.useFakeTimers();
  // performance.now() 跟随 fake timer,elapsed 才是可预期的
  vi.setSystemTime(0);
});

describe('默认起表方式', () => {
  it('未设置过时默认「各自开始」', () => {
    // localStorage 在 node 下是空 shim → 走默认分支
    expect(useBattleStore.getState().syncStart).toBe(false);
  });
});

describe('各自开始(默认)', () => {
  beforeEach(() => resetTwoPlayer(false));

  it('一个人按住只点亮他自己的绿灯', () => {
    useBattleStore.getState().playerDown(0);
    vi.advanceTimersByTime(DELAY + 1);
    const { players } = useBattleStore.getState();
    expect(players[0].canStart).toBe(true);
    expect(players[1].canStart).toBe(false);
    expect(players[1].isReady).toBe(false);
  });

  it('一个人松手只起自己那一路,队友仍可从容起表', () => {
    startSolve(0);
    expect(useBattleStore.getState().players[0].isTiming).toBe(true);
    expect(useBattleStore.getState().players[1].isTiming).toBe(false);

    vi.advanceTimersByTime(3000);
    startSolve(1);
    const { players } = useBattleStore.getState();
    expect(players[1].isTiming).toBe(true);
    // 各自起表 → 起点不同(P1 晚了 ~3s + 一次红灯延时)
    expect(players[1].startTime).toBeGreaterThan(players[0].startTime + 3000);
  });

  it('先停表的人不能自己开下一轮,要等全员停表才结算', () => {
    startSolve(0);
    startSolve(1);
    stopSolve(0, 5000);
    expect(useBattleStore.getState().players[0].hasFinished).toBe(true);
    expect(useBattleStore.getState().players[1].isTiming).toBe(true);

    // P0 再按 → 无效(不重置回合、不抢跑),历史也还没落地
    useBattleStore.getState().playerDown(0);
    expect(useBattleStore.getState().players[0].isTiming).toBe(false);
    expect(useBattleStore.getState().players[0].solveHistory).toHaveLength(0);

    stopSolve(1, 3000);
    const { players, winners } = useBattleStore.getState();
    expect(players[0].solveHistory).toHaveLength(1);
    expect(players[1].solveHistory).toHaveLength(1);
    // 用时短的那位胜出(P0 跑 5s,P1 跑 8s)
    expect(winners).toEqual([0]);
    expect(players[0].points).toBe(1);
    expect(useBattleStore.getState().battleRounds).toMatchObject([{
      winners: [0],
      attempts: [
        { playerId: 0, solve: { event: '333', timeMs: expect.any(Number) } },
        { playerId: 1, solve: { event: '333', timeMs: expect.any(Number) } },
      ],
    }]);
  });

  it('stores mixed-project matchups as atomic rounds instead of parallel history indexes', () => {
    startSolve(0);
    startSolve(1);
    stopSolve(0, 5_000);
    stopSolve(1, 1_000);

    useBattleStore.getState().resetForNextRound();
    useBattleStore.setState({
      puzzleIds: ['222', '333', '333', '333'],
      scrambles: ['R U', "F R U R'", null, null],
    });
    startSolve(0);
    startSolve(1);
    stopSolve(0, 4_000);
    stopSolve(1, 2_000);

    const { battleRounds } = useBattleStore.getState();
    expect(battleRounds).toHaveLength(2);
    expect(battleRounds[0].attempts.map((attempt) => attempt.solve.event)).toEqual(['333', '333']);
    expect(battleRounds[1].attempts.map((attempt) => attempt.solve.event)).toEqual(['222', '333']);
    expect(new Set(battleRounds.map((round) => round.id)).size).toBe(2);
  });

  it('keeps penalties, winners, points, and delete-last in sync with the atomic round', () => {
    startSolve(0);
    startSolve(1);
    stopSolve(0, 5_000);
    stopSolve(1, 3_000);

    expect(useBattleStore.getState().battleRounds[0].winners).toEqual([0]);
    useBattleStore.getState().handlePenalty(0, 'dnf');

    let state = useBattleStore.getState();
    expect(state.battleRounds[0].attempts[0].solve.penalty).toBe('DNF');
    expect(state.battleRounds[0].winners).toEqual([1]);
    expect(state.players.slice(0, 2).map((player) => player.points)).toEqual([0, 1]);

    state.deleteLast();
    state = useBattleStore.getState();
    expect(state.battleRounds).toEqual([]);
    expect(state.players.slice(0, 2).map((player) => ({
      points: player.points,
      hasFinished: player.hasFinished,
      history: player.solveHistory.length,
    }))).toEqual([
      { points: 0, hasFinished: false, history: 0 },
      { points: 0, hasFinished: false, history: 0 },
    ]);
  });

  it('only subtracts wins counted since the last scoreboard reset', async () => {
    const playRound = async () => {
      startSolve(0);
      startSolve(1);
      stopSolve(0, 3_000);
      stopSolve(1, 2_000);
      useBattleStore.getState().resetForNextRound();
      await vi.advanceTimersByTimeAsync(0);
    };
    const points = () => useBattleStore.getState().players.slice(0, 2).map(player => player.points);
    await playRound();
    await playRound();
    await playRound();
    const history = useBattleStore.getState().battleRounds;
    resetTwoPlayer(false);
    useBattleStore.setState({ battleRounds: structuredClone(history) });
    useBattleStore.getState().deleteVsRound(0);
    expect(points()).toEqual([0, 0]);
    await playRound();
    expect(points()).toEqual([1, 0]);
    useBattleStore.getState().deleteVsRound(0);
    expect(points()).toEqual([1, 0]);
    useBattleStore.getState().deleteVsRound(1);
    expect(points()).toEqual([0, 0]);
  });

  it('cannot mutate an earlier round after the latest round is deleted from history', async () => {
    startSolve(0);
    startSolve(1);
    stopSolve(0, 3_000);
    stopSolve(1, 2_000);
    useBattleStore.getState().resetForNextRound();
    await vi.advanceTimersByTimeAsync(0);
    expect(useBattleStore.getState().scrambleLoadings.slice(0, 2)).toEqual([false, false]);
    startSolve(0);
    startSolve(1);
    stopSolve(0, 4_000);
    stopSolve(1, 2_000);

    const firstRound = structuredClone(useBattleStore.getState().battleRounds[0]);
    useBattleStore.getState().deleteVsRound(1);
    expect(useBattleStore.getState().players.slice(0, 2).every((player) => !player.hasFinished)).toBe(true);

    useBattleStore.getState().handlePenalty(0, 'dnf');
    useBattleStore.getState().deleteLast();
    expect(useBattleStore.getState().battleRounds).toEqual([firstRound]);
  });

  it('deleting an old mixed-event round does not delete a matching current-event mirror', () => {
    useBattleStore.setState({
      puzzleIds: ['222', '333', '333', '333'],
      scrambles: ['R U', 'R U', null, null],
    });
    startSolve(0);
    startSolve(1);
    stopSolve(0, 3_000);
    stopSolve(1, 2_000);

    const oldRound = useBattleStore.getState().battleRounds[0];
    const oldAttempt = oldRound.attempts[0];
    const matchingCurrentEntry = {
      time: oldAttempt.solve.timeMs,
      penalty: oldAttempt.solve.penalty === 'DNF' ? 'dnf' as const : oldAttempt.solve.penalty,
      scramble: oldAttempt.solve.scramble,
      date: new Date(oldAttempt.solve.ts).toISOString(),
    };
    const players = [...useBattleStore.getState().players];
    players[0] = { ...players[0], solveHistory: [matchingCurrentEntry] };
    useBattleStore.setState({
      puzzleIds: ['333', '333', '333', '333'],
      players,
    });

    useBattleStore.getState().deleteVsRound(0);
    expect(useBattleStore.getState().players[0].solveHistory).toEqual([matchingCurrentEntry]);
  });

  it('finalizes one indivisible round only after all four active players finish', () => {
    useBattleStore.setState({
      playerCount: 4,
      scrambles: ["R U R'", "R U R'", "R U R'", "R U R'"],
    });
    for (let playerId = 0; playerId < 4; playerId++) startSolve(playerId);
    for (let playerId = 0; playerId < 3; playerId++) stopSolve(playerId, 1_000);
    expect(useBattleStore.getState().battleRounds).toEqual([]);

    stopSolve(3, 1_000);
    const [round] = useBattleStore.getState().battleRounds;
    expect(round.attempts.map((attempt) => attempt.playerId)).toEqual([0, 1, 2, 3]);
    expect(round.attempts.every((attempt) => attempt.solve.event === '333')).toBe(true);
  });

  it('红灯期间松手只作废自己那条延时', () => {
    useBattleStore.getState().playerDown(0);
    useBattleStore.getState().playerDown(1);
    useBattleStore.getState().playerUp(0); // P0 反悔
    vi.advanceTimersByTime(DELAY + 1);
    const { players } = useBattleStore.getState();
    expect(players[0].isReady).toBe(false);
    expect(players[0].canStart).toBe(false);
    expect(players[1].canStart).toBe(true); // P1 的延时照常走完
  });

  it('系统取消触摸只撤销预备，绝不能当作松手起表', () => {
    useBattleStore.getState().playerDown(0);
    vi.advanceTimersByTime(DELAY + 1);
    expect(useBattleStore.getState().players[0].canStart).toBe(true);

    useBattleStore.getState().playerCancel(0);

    const { players } = useBattleStore.getState();
    expect(players[0]).toMatchObject({ isReady: false, canStart: false, isTiming: false });
    expect(players[1]).toMatchObject({ isReady: false, canStart: false, isTiming: false });
  });
});

describe('同时开始', () => {
  beforeEach(() => resetTwoPlayer(true));

  it('只有一个人按住时不亮绿灯', () => {
    useBattleStore.getState().playerDown(0);
    vi.advanceTimersByTime(DELAY + 1);
    expect(useBattleStore.getState().players[0].canStart).toBe(false);
  });

  it('全员按住才亮绿灯,一人松手带全员同一刻起表', () => {
    useBattleStore.getState().playerDown(0);
    useBattleStore.getState().playerDown(1);
    vi.advanceTimersByTime(DELAY + 1);
    let players = useBattleStore.getState().players;
    expect(players[0].canStart).toBe(true);
    expect(players[1].canStart).toBe(true);

    useBattleStore.getState().playerUp(0);
    players = useBattleStore.getState().players;
    expect(players[0].isTiming).toBe(true);
    expect(players[1].isTiming).toBe(true);
    expect(players[1].startTime).toBe(players[0].startTime);
  });

  it('任一人红灯期间松手,整条延时作废', () => {
    useBattleStore.getState().playerDown(0);
    useBattleStore.getState().playerDown(1);
    useBattleStore.getState().playerUp(1);
    vi.advanceTimersByTime(DELAY + 1);
    const { players } = useBattleStore.getState();
    expect(players[0].canStart).toBe(false);
    expect(players[1].canStart).toBe(false);
  });

  it('绿灯时任一触摸被系统取消会整组回 idle，而不是误起表或留下死锁', () => {
    useBattleStore.getState().playerDown(0);
    useBattleStore.getState().playerDown(1);
    vi.advanceTimersByTime(DELAY + 1);

    useBattleStore.getState().playerCancel(0);

    const { players } = useBattleStore.getState();
    expect(players.slice(0, 2).every((player) => (
      !player.isReady && !player.canStart && !player.isTiming
    ))).toBe(true);
  });
});

describe('纯布局变化', () => {
  it('旋转视口只换布局，不停表、不换打乱、不清赢家', () => {
    resetTwoPlayer(false);
    startSolve(0);
    useBattleStore.setState({ winners: [0] });
    const before = useBattleStore.getState();

    before.setLayout(before.layout === 'side' ? 'versus' : 'side');

    const after = useBattleStore.getState();
    expect(after.players).toBe(before.players);
    expect(after.players[0].isTiming).toBe(true);
    expect(after.scrambles).toBe(before.scrambles);
    expect(after.winners).toEqual([0]);
  });
});

describe('切换起表方式', () => {
  it('把在途的红灯 / 绿灯清干净,不留下永远等不到绿灯的玩家', () => {
    resetTwoPlayer(true);
    useBattleStore.getState().playerDown(0);
    useBattleStore.getState().playerDown(1);
    vi.advanceTimersByTime(DELAY + 1);
    expect(useBattleStore.getState().players[0].canStart).toBe(true);

    useBattleStore.getState().setSyncStart(false);
    const { players } = useBattleStore.getState();
    expect(players[0].canStart).toBe(false);
    expect(players[0].isReady).toBe(false);
    expect(players[1].canStart).toBe(false);
  });
});

describe('共享打乱的显隐', () => {
  const mk = (flags: Array<{ isTiming?: boolean; hasFinished?: boolean }>) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    flags.map(f => ({ isTiming: false, hasFinished: false, ...f })) as any;

  it('无人计时 → 显示', () => {
    expect(isScrambleHidden(mk([{}, {}]), [0, 1])).toBe(false);
  });

  it('各自开始:一人已起表、另一人还没 → 仍显示', () => {
    expect(isScrambleHidden(mk([{ isTiming: true }, {}]), [0, 1])).toBe(false);
  });

  it('两人都起表 → 隐藏', () => {
    expect(isScrambleHidden(mk([{ isTiming: true }, { isTiming: true }]), [0, 1])).toBe(true);
  });

  it('一人已停表、另一人还在拧 → 隐藏', () => {
    expect(isScrambleHidden(mk([{ hasFinished: true }, { isTiming: true }]), [0, 1])).toBe(true);
  });

  it('全员停表 → 重新显示', () => {
    expect(isScrambleHidden(mk([{ hasFinished: true }, { hasFinished: true }]), [0, 1])).toBe(false);
  });

  it('单格(不共享打乱):自己停表后照旧显示', () => {
    expect(isScrambleHidden(mk([{ isTiming: true }]), [0])).toBe(true);
    expect(isScrambleHidden(mk([{ hasFinished: true }]), [0])).toBe(false);
  });
});

it.each([false, true])('starts on immediate release with no delay (sync %s)', syncStart => {
  resetTwoPlayer(syncStart);
  const { startDelay, playerDown, playerUp } = useBattleStore.getState();
  useBattleStore.setState({ startDelay: 0 });
  try {
    playerDown(0);
    if (syncStart) {
      expect(useBattleStore.getState().players[0].canStart).toBe(false);
      playerDown(1);
    }
    playerUp(0);
    const { players } = useBattleStore.getState();
    expect(players[0].isTiming).toBe(true);
    expect(players[1].isTiming).toBe(syncStart);
  } finally {
    useBattleStore.setState({ startDelay });
  }
});

describe('多人 WCA 观察', () => {
  it('观察中播报两次，超时自动结轮并清理仍在等待的按压', () => {
    resetTwoPlayer(false);
    const speak = vi.fn();
    vi.stubGlobal('window', { speechSynthesis: { speak } });
    vi.stubGlobal('document', { documentElement: { dataset: {} } });
    vi.stubGlobal('speechSynthesis', { speak });
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
    try {
      useBattleStore.setState({ voice: true, locale: 'en', inspectionTime: 15 });
      const battle = useBattleStore.getState();
      battle.playerDown(0);
      battle.playerDown(1);
      battle.playerUp(0);
      battle.playerUp(1);
      vi.advanceTimersByTime(8000);
      expect(speak.mock.calls.map(([u]) => u.text)).toEqual(['8 seconds']);
      vi.advanceTimersByTime(4000);
      expect(speak.mock.calls.slice(1).map(([u]) => u.text)).toEqual(['12 seconds']);
      vi.advanceTimersByTime(4900);
      battle.playerDown(0);
      expect(useBattleStore.getState().battleRounds).toHaveLength(0);
      vi.advanceTimersByTime(100);
      const state = useBattleStore.getState();
      expect(state.battleRounds).toHaveLength(1);
      expect(state.battleRounds[0].attempts.map(a => a.solve)).toEqual([
        expect.objectContaining({ penalty: 'DNF', inspectionMs: 17000 }),
        expect.objectContaining({ penalty: 'DNF', inspectionMs: 17000 }),
      ]);
      expect(state.readyTimers.every(t => t === null)).toBe(true);
      expect(state.players.every(p => !p.isInspecting && !p.isTiming && p.inspectionTimer === null)).toBe(true);
      vi.advanceTimersByTime(18000);
      expect(speak).toHaveBeenCalledTimes(2);
      expect(useBattleStore.getState().battleRounds).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
      useBattleStore.getState().leaveBattle();
      useBattleStore.setState({ inspectionTime: 0 });
    }
  });
});
