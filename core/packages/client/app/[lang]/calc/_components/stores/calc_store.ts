// NOTE: Calc 模块集中状态管理 — 合并 state.js + url_sync.js
// 使用 Zustand 替代手动观察者模式，React 组件自动响应状态变更

import type { PlayerOverrideData } from '../engine/wr_data';
import { create } from 'zustand';
import { parseCalcLiveSnapshot, type CalcLiveSnapshot } from '@cuberoot/shared';
import {
  DNF_VALUE, UNFINISHED_VALUE,
  getAverage, getSortedIndices, getBestSingle,
  setMoveCntMode, setMbfMode,
} from '../engine/calc_engine';
import { hasEnteredCalcAttempt } from '@/lib/calc-link';

// NOTE: re-export 供其他模块统一从 calc_store 导入
export { DNF_VALUE };

export function serializeCalcAttemptRow(attempts: readonly number[]): string {
  return attempts.map(value => value === DNF_VALUE ? -1 : value).join(',');
}

// ── 常量 ──

// NOTE: Mo3 项目 — 一轮 3 把，算术均值（不去掉任何成绩）
const MO3_EVENTS = new Set(['666', '777', '444bf', '555bf', '333fm', '333mbf', '333mbo']);

/** 根据当前项目返回每轮成绩数 */
export function solveCountForEvent(event: string): number {
  return MO3_EVENTS.has(event) ? 3 : 5;
}

/** 是否为 Mo3 项目 */
export function isMo3ForEvent(event: string): boolean {
  return MO3_EVENTS.has(event);
}

/** 是否为多盲/旧多盲项目 */
export function isMbfForEvent(event: string): boolean {
  return event === '333mbf' || event === '333mbo';
}

// ── Store 类型 ──

export interface CalcState {
  // ── 数据 ──
  times: number[][];         // [seedOn..seedOn+maxPlayers][0..solveCount-1]
  names: string[];           // 选手名称
  event: string;             // 当前项目 ID
  seedOn: number;            // 当前 seed 偏移量
  timeLive: [number, number];// 秒表激活的 [player, solve]
  timeLiveStart: number;     // 秒表开始时间戳
  sortedCache: number[];     // 按平均值排序的选手索引
  playerEnabled: boolean[];  // 选手启用状态
  progress: number[];
  playerOverrides: (PlayerOverrideData | null)[];
  targetAvgs: Record<number, number>; // 每个 seed 的目标平均值
  // NOTE: 用户当前聚焦的输入格 [playerIdx, solveIdx]，[-1,-1] 表示无聚焦
  // InputGrid focus 事件写入，Numpad/Drum 读取
  focusedCell: [number, number];

  // ── 派生查询 ──
  solveCount: () => number;
  isMo3: () => boolean;
  isMbf: () => boolean;

  // ── Actions ──
  updateTime: (playerIdx: number, solveIdx: number, value: number) => void;
  updatePair: (edit: (player: number, solve: number, previous: number) => number) => void;
  fillAttempts: (sample: (player: number) => number | null) => void;
  updateSort: () => void;
  setEvent: (id: string) => void;
  setNames: (idx: number, name: string) => void;
  togglePlayer: (p: number) => void;
  setSeedOn: (seed: number) => void;
  addSeedPair: () => void;
  resetAll: () => void;
  setTimeLive: (player: number, solve: number) => void;
  setTimeLiveStart: (ts: number) => void;
  getTargetAvg: (seedIdx: number) => number;
  setTargetAvg: (seedIdx: number, val: number) => void;
  clearTargetAvgs: () => void;
  getLiveSnapshot: () => CalcLiveSnapshot;
  applyLiveSnapshot: (snapshot: CalcLiveSnapshot) => boolean;

  // ── URL Sync ──
  saveToUrl: () => void;
  loadFromUrl: () => void;

  // ── 查询辅助 ──
  areTimesFullyFilled: () => boolean;
  getFirstUnfilledTime: (countLiveTime: boolean) => [number, number];
  getRankOf: (p: number) => number;
  getValidsCount: () => number;
  setFocusedCell: (p: number, t: number) => void;
}

// 一次编辑只发布一次成绩与对应的名次，避免直播和图表读到半轮数据。
function rankedTimes(event: string, times: number[][]) {
  setMoveCntMode(event === '333fm');
  const desc = isMbfForEvent(event);
  setMbfMode(desc);
  const avgs = times.map(row => getAverage(row, false));
  const singles = times.map(row => getBestSingle(row, desc));
  return { times, sortedCache: getSortedIndices(avgs, singles, desc) };
}

// NOTE: URL 数据同步 debounce
let urlDebounceTimer: ReturnType<typeof setTimeout> | null = null;
const URL_DEBOUNCE_MS = 500;

export const useCalcStore = create<CalcState>((set, get) => ({
  // ── 初始数据 ──
  times: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]],
  names: ['Name A', 'Name B'],
  event: '333',
  seedOn: 0,
  timeLive: [-1, -1],
  timeLiveStart: -1,
  sortedCache: [],
  focusedCell: [-1, -1] as [number, number],
  playerEnabled: [true, false],
  targetAvgs: {},
  progress: [0, 0],
  playerOverrides: [null, null],

  // ── 派生查询 ──
  solveCount: () => solveCountForEvent(get().event),
  isMo3: () => isMo3ForEvent(get().event),
  isMbf: () => isMbfForEvent(get().event),

  // ── Actions ──

  updateTime: (playerIdx, solveIdx, value) => set(s => {
    const row = s.times[playerIdx];
    if (!row || solveIdx < 0 || solveIdx >= row.length || row[solveIdx] === value) return s;
    const times = s.times.slice();
    times[playerIdx] = row.slice();
    times[playerIdx][solveIdx] = value;
    return rankedTimes(s.event, times);
  }),

  updatePair: (edit) => set(s => {
    const times = s.times.slice();
    for (const player of [0, 1]) {
      const index = s.seedOn + player;
      const row = times[index];
      const next = row.map((value, solve) => edit(player, solve, value));
      if (next.some((value, solve) => value !== row[solve])) times[index] = next;
    }
    return times[s.seedOn] === s.times[s.seedOn] && times[s.seedOn + 1] === s.times[s.seedOn + 1]
      ? s : rankedTimes(s.event, times);
  }),

  // 仅填启用行的空格，全部填满时才整组重抽。
  fillAttempts: sample => {
    const s = get();
    const full = s.playerEnabled.every((enabled, p) => !enabled || s.times[s.seedOn + p].every(Boolean));
    s.updatePair((p, _t, old) => {
      if (!s.playerEnabled[p] || (!full && old)) return old;
      const value = sample(p);
      return value && value > 0 ? value : old;
    });
  },

  updateSort: () => set(s => rankedTimes(s.event, s.times)),

  // 手动切项目时一次换掉整轮。链接和直播走各自的恢复入口，保留已有成绩。
  setEvent: event => set(s => {
    if (event === s.event) return s;
    const count = solveCountForEvent(event);
    return {
      event,
      ...rankedTimes(event, s.times.map(() => new Array<number>(count).fill(0))),
      focusedCell: [-1, -1],
      timeLive: [-1, -1],
      timeLiveStart: -1,
      targetAvgs: {},
      progress: [0, 0],
    };
  }),
  setNames: (idx, name) => {
    set(s => {
      const newNames = [...s.names];
      newNames[idx] = name;
      return { names: newNames };
    });
  },

  togglePlayer: (p) => {
    set(s => {
      const newEnabled = [...s.playerEnabled];
      // NOTE: 不允许两行都不选 — 至少保留一个（原版 input_grid.js#403-409）
      const enabledCount = newEnabled.filter(v => v).length;
      if (newEnabled[p] && enabledCount <= 1) return s; // 还原勾选
      newEnabled[p] = !newEnabled[p];
      return {
        playerEnabled: newEnabled,
        focusedCell: !newEnabled[p] && s.focusedCell[0] === p ? [-1, -1] : s.focusedCell,
      };
    });
  },

  setSeedOn: (seed) => set({ seedOn: seed }),

  addSeedPair: () => {
    set(s => {
      const idx = s.names.length;
      const newNames = [
        ...s.names,
        'Name ' + String.fromCharCode(65 + idx),
        'Name ' + String.fromCharCode(66 + idx),
      ];
      const sc = solveCountForEvent(s.event);
      const newTimes = [...s.times, new Array(sc).fill(0), new Array(sc).fill(0)];
      return { names: newNames, ...rankedTimes(s.event, newTimes) };
    });
  },

  resetAll: () => {
    const sc = solveCountForEvent(get().event);
    set({
      ...rankedTimes(get().event, [new Array<number>(sc).fill(0), new Array<number>(sc).fill(0)]),
      focusedCell: [-1, -1],
      names: ['Name A', 'Name B'],
      seedOn: 0,
      timeLive: [-1, -1],
      timeLiveStart: -1,
      targetAvgs: {},
      progress: [0, 0],
    });
  },

  setTimeLive: (player, solve) => set({ timeLive: [player, solve] }),
  setTimeLiveStart: (ts) => set({ timeLiveStart: ts }),

  getTargetAvg: (seedIdx) => get().targetAvgs[seedIdx] || 0,
  setTargetAvg: (seedIdx, val) => {
    set(s => ({ targetAvgs: { ...s.targetAvgs, [seedIdx]: val } }));
  },
  clearTargetAvgs: () => set({ targetAvgs: {} }),

  getLiveSnapshot: () => {
    const s = get();
    const snapshot = parseCalcLiveSnapshot({
      version: 1,
      event: s.event,
      times: s.times,
      names: s.names,
      seedOn: s.seedOn,
      playerEnabled: s.playerEnabled,
      targetAvgs: s.targetAvgs,
    });
    if (!snapshot) throw new Error('Invalid calculator state for live sharing');
    return snapshot;
  },

  applyLiveSnapshot: (snapshot) => {
    const next = parseCalcLiveSnapshot(snapshot);
    if (!next) return false;
    set({
      event: next.event,
      ...rankedTimes(next.event, next.times),
      names: next.names,
      seedOn: next.seedOn,
      playerEnabled: next.playerEnabled,
      targetAvgs: next.targetAvgs,
      timeLive: [-1, -1],
      timeLiveStart: -1,
      focusedCell: [-1, -1],
    });
    return true;
  },

  // ── URL Sync ──

  saveToUrl: () => {
    if (urlDebounceTimer) clearTimeout(urlDebounceTimer);
    urlDebounceTimer = setTimeout(() => {
      const s = get();
      const params = new URLSearchParams();
      // NOTE: 保留现有的 lang 参数 + nuqs 管理的 tab/live/比赛来源(本 store 重建整个 query,不保留会被清掉)
      const cur = new URLSearchParams(window.location.search);
      const curLang = cur.get('lang');
      if (curLang) params.set('lang', curLang);
      const curTab = cur.get('tab');
      if (curTab) params.set('tab', curTab);
      const curLive = cur.get('live');
      if (curLive) params.set('live', curLive);
      // 比赛来源只跟随原项目；用户手动切项目后自动移除，避免留下错误的比赛上下文。
      if (cur.get('sourceEvent') === s.event) {
        for (const key of ['sourceEvent', 'comp', 'compName', 'round', 'sourceUser', 'wcaId']) {
          const value = cur.get(key);
          if (value) params.set(key, value);
        }
      }
      if (s.event) params.set('event', s.event);

      // NOTE: 显式名字随成绩 URL 保存；默认占位名不写，保持普通分享链接简短。
      for (let i = 0; i < s.names.length; i++) {
        const name = s.names[i]?.trim();
        const fallback = 'Name ' + String.fromCharCode(65 + i);
        if (name && name !== fallback) params.set('name' + i, name);
      }

      // NOTE: 保存 Target Avg（centiseconds），替代原来的 n0/n1 名字
      for (let i = 0; i < 2; i++) {
        const ta = s.targetAvgs[s.seedOn + i];
        if (ta && ta > 0) {
          params.set('target' + i, String(ta));
        }
      }
      // NOTE: 只保存 solveCount 个值，避免尾部多余的 0
      const sc = solveCountForEvent(s.event);
      for (let i = 0; i < s.times.length; i++) {
        const t = s.times[i].slice(0, sc);
        if (hasEnteredCalcAttempt(t)) {
          params.set('t' + i, serializeCalcAttemptRow(t));
        }
      }
      // 豁免:zustand store(无法用 React hook)+ t0/t1.. 动态键的成绩数据序列化,不适合 nuqs 固定 schema;
      // 改 nuqs 会变 URL 格式破坏已分享链接。data-blob 例外(见 AGENTS.md「URL 状态 / 后退导航」)。
      // eslint-disable-next-line no-restricted-syntax, no-restricted-globals
      history.replaceState(null, '', '?' + params.toString());
    }, URL_DEBOUNCE_MS);
  },

  loadFromUrl: () => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('event') && !params.has('t0')) return;

    // 恢复事件
    let event = get().event;
    if (params.has('event')) event = params.get('event')!;

    const sc = solveCountForEvent(event);

    // 恢复成绩。URL 是完整快照，先清空旧 store，避免同一 SPA 会话中的旧 t1/seed 残留。
    let rowCount = 2;
    while (params.has('t' + rowCount) || params.has('name' + rowCount)) rowCount++;
    const times = Array.from({ length: rowCount }, () => new Array(sc).fill(0) as number[]);
    const names = Array.from(
      { length: rowCount },
      (_, i) => params.get('name' + i)?.trim() || 'Name ' + String.fromCharCode(65 + i),
    );
    let j = 0;
    while (params.has('t' + j)) {
      const parts = params.get('t' + j)!.split(',').map(Number);
      if (j >= times.length) times.push(new Array(sc).fill(0));
      for (let k = 0; k < sc && k < parts.length; k++) {
        const value = parts[k];
        times[j][k] = Number.isFinite(value) ? (value < 0 ? DNF_VALUE : value) : 0;
      }
      j++;
    }

    // NOTE: 恢复 Target Avg（centiseconds）
    const newTargetAvgs: Record<number, number> = {};
    for (let i = 0; i < 2; i++) {
      if (params.has('target' + i)) {
        const ta = parseInt(params.get('target' + i)!, 10);
        if (ta > 0) newTargetAvgs[i] = ta;
      }
    }
    set({
      event,
      ...rankedTimes(event, times),
      names,
      seedOn: 0,
      playerEnabled: [true, params.has('t1') || params.has('name1')],
      targetAvgs: newTargetAvgs,
      progress: [0, 0],
      timeLive: [-1, -1],
      timeLiveStart: -1,
      focusedCell: [-1, -1],
    });
  },

  // ── 查询辅助 ──

  areTimesFullyFilled: () => {
    const s = get();
    const sc = solveCountForEvent(s.event);
    for (let p = 0; p < 2; p++) {
      for (let t = 0; t < sc; t++) {
        const val = s.times[s.seedOn + p][t];
        if (val === 0 || val === UNFINISHED_VALUE) return false;
      }
    }
    return true;
  },

  getFirstUnfilledTime: (countLiveTime) => {
    const s = get();
    const sc = solveCountForEvent(s.event);
    for (let t = 0; t < sc; t++) {
      for (let p = 0; p < 2; p++) {
        if (!s.playerEnabled[p]) continue;
        const isFilled = s.times[s.seedOn + p][t] !== 0;
        const isLive = countLiveTime && s.timeLive[0] === p && s.timeLive[1] === t;
        if (!isFilled || isLive) {
          return [p, t];
        }
      }
    }
    return [-1, -1];
  },

  getRankOf: (p) => {
    const s = get();
    for (let rank = 0; rank < s.sortedCache.length; rank++) {
      if (s.sortedCache[rank] === p) return rank;
    }
    return -1;
  },

  getValidsCount: () => {
    const s = get();
    const sc = solveCountForEvent(s.event);
    let count = 0;
    for (let i = 0; i < s.times.length; i++) {
      let allFilled = true;
      for (let t = 0; t < sc; t++) {
        if (s.times[i][t] === 0 || s.times[i][t] === UNFINISHED_VALUE) {
          allFilled = false;
          break;
        }
      }
      if (allFilled) count++;
    }
    return count;
  },

  setFocusedCell: (p: number, t: number) => set({ focusedCell: [p, t] as [number, number] }),
}));

// NOTE: 初始化排序
useCalcStore.getState().updateSort();
