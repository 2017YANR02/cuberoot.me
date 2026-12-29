'use client';

// NOTE: Calc 页面入口 — 组装所有子组件并初始化数据
// 路由: /calc/
// 布局顺序与原版 index.html 一致:
// 比赛名 → 图表 → 输入网格 → 控制按钮 → 进度滑杆 → 数字键盘 → 项目选择器 → 统计表

import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { useQueryState, useQueryStates, parseAsString, parseAsStringEnum } from 'nuqs';
import Link from '@/components/AppLink';
import BackHome from '@/components/BackHome';
import { useTranslation } from 'react-i18next';
import { Sigma, HelpCircle, Share2, Radio, LogOut } from '@app-foundation/icons/lucide';
import { DNF_VALUE, useCalcStore, isMbfForEvent, solveCountForEvent } from './_components/stores/calc_store';
import { setCurrentEvent, setMoveCntMode, setMbfMode } from './_components/engine/calc_engine';
import { load as loadWrIds, loadDefaults, setPlayerOverride, clearPlayerOverride, getPlayerOverride, getAvgWR12 } from './_components/engine/wr_data';
import { sampleOneSolve } from './_components/engine/sim_engine';
import { render as chartRender } from './_components/components/chart_renderer';
import { WcaPersonPicker, fetchUserTimes, fetchAvatar, type CalcLiveSnapshot } from '@cuberoot/shared';
import { Chart } from './_components/components/Chart';
import { InputGrid } from './_components/components/InputGrid';
import type { AvatarState } from './_components/components/InputGrid';
import { Numpad } from './_components/components/Numpad';
import { CalcTable } from './_components/components/CalcTable';
import { EventSelector } from './_components/components/EventSelector';
import { SimButtons } from './_components/components/SimButtons';
import { ProgressSliders } from './_components/components/ProgressSliders';
import AverageMode from './_components/average_mode/AverageMode';
import { useCalcLive } from './_components/live/useCalcLive';
import { useTimerConfirmController } from '@cuberoot/timer-ui/confirm-dialog';
import { RoomQrModal } from '@/components/RoomQrModal';
import { EventIcon } from '@/components/EventIcon';
import { eventDisplayName } from '@/lib/wca-events';
import { roundLabel } from '@/lib/wca-round-meta';
import { compLinkProps } from '@/lib/comp-link';
import { fetchWcaPerson } from '@/lib/wca-person-api';
import {
  extractCompetitionCalcAttempts,
  competitionCalcAveragePR,
  mergeCompetitionCalcAttempts,
  type CalcCompetitionData,
} from '@/lib/calc-competition-source';
import './calc.css';
import { tr, useLang } from '@/i18n/tr';

type CalcTab = 'compare' | 'average';

const getCalcLiveSnapshot = () => useCalcStore.getState().getLiveSnapshot();
const subscribeCalcLive = (listener: () => void) => useCalcStore.subscribe(listener);

function CalcPage() {
  const { i18n } = useTranslation();
  const isZh = i18n.language === 'zh';
  const { confirm, dialog } = useTimerConfirmController(useLang());
  const showError = useCallback((message: string) => {
    void confirm({ message, alertOnly: true });
  }, [confirm]);
  const event = useCalcStore(s => s.event);
  const loadFromUrl = useCalcStore(s => s.loadFromUrl);
  const initDone = useRef(false);
  // NOTE: 防止 event useEffect 在首次挂载时清空 URL 恢复的数据
  const lastEvent = useRef(event);
  // URL 恢复与直播快照都属于外部完整状态，事件变化时不能再走“手动切项目清空成绩”。
  const preservingExternalEventRef = useRef<string | null>(null);

  // NOTE: 本机预览暴露状态给 Playwright 手动验收；线上域名不暴露。
  useEffect(() => {
    if (
      process.env.NODE_ENV === 'production'
      && window.location.hostname !== '127.0.0.1'
      && window.location.hostname !== 'localhost'
    ) return;
    (globalThis as unknown as { __calcStore?: typeof useCalcStore }).__calcStore = useCalcStore;
  }, []);

  // NOTE: tab 走 nuqs ?tab=（replace,不堆历史,刷新可恢复)。默认 compare 自动从 URL 省略。
  // 成绩数据(event/target/t0..)由 calc_store 自己序列化进 URL,saveToUrl 会保留本 ?tab=。
  const [tab, setTab] = useQueryState(
    'tab',
    parseAsStringEnum<CalcTab>(['compare', 'average']).withDefault('compare'),
  );
  const [liveCode, setLiveCode] = useQueryState(
    'live',
    parseAsString.withOptions({ history: 'push' }),
  );
  const [sourceContext] = useQueryStates({
    sourceEvent: parseAsString,
    comp: parseAsString,
    compName: parseAsString,
    round: parseAsString,
    sourceUser: parseAsString,
    wcaId: parseAsString,
  });

  const handleLiveSnapshot = useCallback((snapshot: CalcLiveSnapshot) => {
    const state = useCalcStore.getState();
    if (state.event !== snapshot.event) preservingExternalEventRef.current = snapshot.event;
    if (!state.applyLiveSnapshot(snapshot)) return;
    setCurrentEvent(snapshot.event);
    setMoveCntMode(snapshot.event === '333fm');
    setMbfMode(snapshot.event === '333mbf' || snapshot.event === '333mbo');
  }, []);

  const live = useCalcLive({
    liveCode,
    setLiveCode: (code) => { void setLiveCode(code); },
    getSnapshot: getCalcLiveSnapshot,
    onSnapshot: handleLiveSnapshot,
    subscribe: subscribeCalcLive,
  });
  const isLiveViewer = live.role === 'viewer' || live.role === 'resolving' || live.role === 'invalid';
  const activeTab: CalcTab = liveCode ? 'compare' : tab;
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  useEffect(() => {
    if (liveCode && tab !== 'compare') void setTab('compare');
  }, [liveCode, setTab, tab]);

  // NOTE: 头像按钮状态 — 原版 input_grid.js 的 setMeButtonState 逻辑转为 React state
  const [avatarState, setAvatarState] = useState<AvatarState[]>([
    { active: false },
    { active: false },
  ]);

  // NOTE: WCA 选手搜索 modal 的开关状态
  const [pickerOpen, setPickerOpen] = useState(false);
  // NOTE: 当前搜索目标 player 索引（0 或 1）
  const pickerTargetRef = useRef(0);
  const playerRequests = useRef([0, 0]);
  const defaultRequest = useRef(0);
  useEffect(() => {
    const requests = playerRequests.current;
    return () => {
      requests[0]++;
      requests[1]++;
      defaultRequest.current++;
      clearPlayerOverride(0);
      clearPlayerOverride(1);
    };
  }, [event, isLiveViewer]);

  // 比赛成绩跳转保留普通计算模式，仅补充对应选手的 WCA 头像。
  useEffect(() => {
    if (!sourceContext.wcaId || sourceContext.sourceEvent !== event || liveCode) return;

    const request = playerRequests.current[0];
    let cancelled = false;
    setAvatarState(prev => {
      if (prev[0]?.active) return prev;
      const next = [...prev];
      next[0] = { ...next[0], wcaId: sourceContext.wcaId || undefined };
      return next;
    });
    void fetchAvatar(sourceContext.wcaId).then(avatarUrl => {
      if (cancelled || !avatarUrl || request !== playerRequests.current[0]) return;
      setAvatarState(prev => {
        if (prev[0]?.active) return prev;
        const next = [...prev];
        next[0] = { ...next[0], avatarUrl, wcaId: sourceContext.wcaId || undefined };
        return next;
      });
    });

    return () => { cancelled = true; };
  }, [event, liveCode, sourceContext.sourceEvent, sourceContext.wcaId]);

  // NOTE: 初始化 — 加载 URL 参数 + 预加载 WR 值（用于 isWR 高亮）
  // 默认进入"空白"状态:不自动填 Target、不 rand-fill、不激活头像。
  // 用户点 "🎲 World TOP 2" 按钮才走完整 loadDefaults + 填充流程。
  // CDN CSS（cubing-icons + flag-icons）已移至 index.html 静态加载,
  // 避免 React StrictMode 下 initDone 守卫导致 cleanup 后不再注入的 bug
  useEffect(() => {
    if (initDone.current) return;
    initDone.current = true;

    const eventBeforeLoad = useCalcStore.getState().event;
    loadFromUrl();
    const state = useCalcStore.getState();
    const eventId = state.event;
    if (eventId !== eventBeforeLoad) preservingExternalEventRef.current = eventId;
    setCurrentEvent(eventId);
    setMoveCntMode(eventId === '333fm');
    setMbfMode(eventId === '333mbf' || eventId === '333mbo');
  }, [loadFromUrl]);

  const [recordsReady, setRecordsReady] = useState(false);
  useEffect(() => {
    let current = true;
    void loadWrIds().then(ready => {
      if (current) setRecordsReady(ready);
    });
    return () => { current = false; };
  }, [event]);

  // NOTE: 项目切换时重置数据 + 重新加载 WR 默认数据（原版 app.js#138-187）
  // 首次挂载跳过 — 此时 loadFromUrl 已恢复 URL 数据，不应被清空
  useEffect(() => {
    setCurrentEvent(event);
    setMoveCntMode(event === '333fm');
    setMbfMode(event === '333mbf' || event === '333mbo');

    // StrictMode 会重复挂载，未切项目时不能写回旧 URL 干扰正在切换的页签。
    if (lastEvent.current === event) return;
    lastEvent.current = event;
    if (preservingExternalEventRef.current === event) {
      preservingExternalEventRef.current = null;
      return;
    }

    // 不同项目的选手分布不能混用。成绩、焦点和格数由 setEvent 一次重置。
    setAvatarState([{ active: false }, { active: false }]);
    // NOTE: 同步 URL 中的 event= 参数
    useCalcStore.getState().saveToUrl();
  }, [event]);

  // 比赛成绩链接是可恢复的上下文，不只是点击当刻的 t0 快照。旧链接或尚未出分时打开的
  // 链接会从比赛数据补回当前成绩；请求期间若用户已手动输入，则保留用户输入。
  useEffect(() => {
    const { comp, sourceEvent, round, sourceUser, wcaId } = sourceContext;
    if (!comp || !sourceEvent || !round || (!wcaId && !sourceUser)) return;
    if (sourceEvent !== event || liveCode) return;

    const requestBaseline = [...(useCalcStore.getState().times[0] ?? [])];
    const controller = new AbortController();

    // Explicit shared targets and edits during the request take priority over automatic PR.
    let targetEdited = new URLSearchParams(window.location.search).has('target0')
      || useCalcStore.getState().getTargetAvg(0) > 0;
    const unsubscribe = useCalcStore.subscribe((state, previous) => {
      if (state.targetAvgs !== previous.targetAvgs) targetEdited = true;
    });

    void (async () => {
      try {
        const [response, profile] = await Promise.all([fetch(
          `/api/comp/${encodeURIComponent(comp)}?only=${encodeURIComponent(sourceEvent)}`,
          { signal: controller.signal },
        ), wcaId ? fetchWcaPerson(wcaId).catch(() => null) : Promise.resolve(null)]);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json() as CalcCompetitionData;
        if (controller.signal.aborted || useCalcStore.getState().event !== sourceEvent) return;
        const target = competitionCalcAveragePR(data, {
          eventId: sourceEvent, roundTypeId: round, wcaId,
          personNumber: sourceUser ? Number(sourceUser) : null,
        }, profile?.personal_records[sourceEvent]?.average?.best);
        if (!targetEdited && target !== null) {
          useCalcStore.getState().setTargetAvg(0, target);
          useCalcStore.getState().saveToUrl();
        }
        const incoming = extractCompetitionCalcAttempts(data, {
          eventId: sourceEvent,
          roundTypeId: round,
          wcaId,
          personNumber: sourceUser ? Number(sourceUser) : null,
        });
        if (!incoming || controller.signal.aborted) return;

        const state = useCalcStore.getState();
        if (state.event !== sourceEvent) return;
        const current = state.times[0] ?? [];
        // WCA 数据以负数表示 DNF/DNS；计算器内部统一使用 DNF 哨兵，URL 再序列化回 -1。
        const internalIncoming = incoming.map(value => value < 0 ? DNF_VALUE : value);
        const next = mergeCompetitionCalcAttempts(
          current,
          requestBaseline,
          internalIncoming,
          solveCountForEvent(sourceEvent),
        );
        if (!next || next.every((value, index) => value === (current[index] ?? 0))) return;

        useCalcStore.setState(currentState => {
          const times = currentState.times.map(row => [...row]);
          times[0] = next;
          return { times };
        });
        useCalcStore.getState().updateSort();
        useCalcStore.getState().saveToUrl();
      } catch (error) {
        if (!controller.signal.aborted) {
          console.warn('Failed to restore competition results in calculator:', error);
        }
      }
    })();

    return () => { controller.abort(); unsubscribe(); };
  }, [
    event,
    liveCode,
    sourceContext.comp,
    sourceContext.round,
    sourceContext.sourceEvent,
    sourceContext.sourceUser,
    sourceContext.wcaId,
  ]);

  // NOTE: 按需加载世界 TOP 2 — 当两侧都没有 override 时,首次"随机"会触发这个;
  // 拉 KDE 数据 + 填 Target(仅当为 0)+ 激活头像。返回 Promise 给 Numpad await。
  const ensureWrTop2Loaded = useCallback(async (): Promise<boolean> => {
    if (getPlayerOverride(0) || getPlayerOverride(1)) return true;
    const eventId = useCalcStore.getState().event;
    const request = ++defaultRequest.current;
    const isCurrent = () => request === defaultRequest.current && useCalcStore.getState().event === eventId;
    await loadWrIds();
    if (!isCurrent()) return false;
    await loadDefaults(eventId, (players) => {
      if (!isCurrent()) return;
      const s = useCalcStore.getState();
      const wr12 = getAvgWR12(eventId);
      if (wr12) {
        for (let p = 0; p < 2; p++) {
          if (s.getTargetAvg(s.seedOn + p) === 0) s.setTargetAvg(s.seedOn + p, wr12[p]);
        }
      }
      players.forEach((pl, i) => {
        if (!pl) return;
        void fetchAvatar(pl.wca_id).then(url => {
          if (!isCurrent() || getPlayerOverride(i)?.name !== pl.name) return;
          setAvatarState(prev => {
            const next = [...prev];
            next[i] = { active: true, avatarUrl: url || '', wcaId: pl.wca_id };
            return next;
          });
        });
      });
      s.saveToUrl();
    }, isCurrent);
    return isCurrent();
  }, []);

  // ── 秒表 — 原版 app.js#441-503 ──

  const animFrameRef = useRef<number | null>(null);

  const tickStopwatch = useCallback(() => {
    const s = useCalcStore.getState();
    if (s.timeLiveStart < 0) return;

    const elapsed = performance.now() - s.timeLiveStart;
    const cs = Math.round(elapsed / 10);
    const p = s.timeLive[0];
    const t = s.timeLive[1];

    // 临时值仅用于同步绘图，不能让未停表的半把成绩进入分享或下一次访问。
    const row = s.times[s.seedOn + p];
    const original = row[t];
    try {
      row[t] = cs;
      chartRender({ skipViewBox: true });
    } finally {
      row[t] = original;
    }

    animFrameRef.current = requestAnimationFrame(tickStopwatch);
  }, []);

  const stopStopwatch = useCallback(() => {
    const s = useCalcStore.getState();
    const elapsed = performance.now() - s.timeLiveStart;
    const cs = Math.round(elapsed / 10);
    const p = s.timeLive[0];
    const t = s.timeLive[1];

    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    s.setTimeLive(-1, -1);
    s.setTimeLiveStart(-1);
    s.updateTime(s.seedOn + p, t, cs);
  }, []);

  const startStopwatch = useCallback(() => {
    const s = useCalcStore.getState();
    if (isMbfForEvent(s.event)) return;
    const target = s.getFirstUnfilledTime(true);
    if (target[0] < 0) return;

    s.setTimeLive(target[0], target[1]);
    s.setTimeLiveStart(performance.now());
    tickStopwatch();
  }, [tickStopwatch]);

  const toggleStopwatch = useCallback(() => {
    const s = useCalcStore.getState();
    if (s.timeLiveStart >= 0) {
      stopStopwatch();
    } else {
      startStopwatch();
    }
  }, [startStopwatch, stopStopwatch]);

  // 在新页签可见前解绑，避免切换后的第一下空格被上一页的监听器处理。
  useLayoutEffect(() => {
    if (activeTab !== 'compare' || isLiveViewer) return;
    const handler = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.defaultPrevented || e.repeat || e.isComposing
        || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || pickerOpen || qrUrl) return;
      if (document.querySelector('[aria-modal="true"], dialog[open]')) return;
      if (e.target instanceof Element && e.target.closest(
        'input, textarea, select, button, a, summary, [role="button"], [contenteditable="true"]',
      )) return;
      e.preventDefault();
      toggleStopwatch();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeTab, isLiveViewer, pickerOpen, qrUrl, toggleStopwatch]);

  useLayoutEffect(() => () => {
    if (animFrameRef.current === null) return;
    cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = null;
    useCalcStore.setState({ timeLive: [-1, -1], timeLiveStart: -1 });
  }, [activeTab, event, isLiveViewer]);

  // NOTE: rand-fill 辅助 — 只填空格子，原版 app.js#226-260
  const doRandFill = useCallback(() => {
    useCalcStore.getState().fillAttempts(sampleOneSolve);
  }, []);

  const handleSearchPlayer = useCallback((p: number) => {
    pickerTargetRef.current = p;
    setPickerOpen(true);
  }, []);

  // NOTE: 头像菜单切回世界数据 — 原版 app.js#368-418 的清除 player-override 逻辑
  const handleClearPlayerOverride = useCallback((p: number) => {
    const override = getPlayerOverride(p);
    if (!override) return;

    playerRequests.current[p]++;
    defaultRequest.current++;
    clearPlayerOverride(p);
    setAvatarState(prev => {
      const next = [...prev];
      next[p] = { active: false };
      return next;
    });
    // NOTE: 恢复 Target 为 WR Average — 原版 app.js#377-380
    const state = useCalcStore.getState();
    state.setNames(state.seedOn + p, `Name ${String.fromCharCode(65 + state.seedOn + p)}`);
    const isMbf = isMbfForEvent(state.event);
    if (!isMbf) {
      const wr12 = getAvgWR12(state.event);
      if (wr12) state.setTargetAvg(state.seedOn + p, wr12[p]);
    }
    doRandFill();
    state.saveToUrl();
  }, [doRandFill]);

  // NOTE: 搜索结果选中 — 加载选手数据并更新状态
  const handlePersonSelect = useCallback(async (person: { wcaId: string; name: string; avatarUrl?: string }) => {
    setPickerOpen(false);
    const p = pickerTargetRef.current;
    const state = useCalcStore.getState();
    const request = ++playerRequests.current[p];
    defaultRequest.current++;
    clearPlayerOverride(p);

    // 身份先落到计算器状态和分享 URL；即使该项目暂无成绩，仍可从头像进入个人成绩页。
    state.setNames(state.seedOn + p, person.name);
    state.saveToUrl();

    // NOTE: loading 状态 — 按钮显示 ⏳
    setAvatarState(prev => {
      const next = [...prev];
      next[p] = { active: false, loading: '⏳', avatarUrl: person.avatarUrl, wcaId: person.wcaId };
      return next;
    });

    const [data, avatarUrl] = await Promise.all([
      fetchUserTimes(person.wcaId, state.event).catch(() => null),
      person.avatarUrl || fetchAvatar(person.wcaId),
    ]);
    if (request !== playerRequests.current[p] || state.event !== useCalcStore.getState().event) return;
    if (!data) {
      setAvatarState(prev => {
        const next = [...prev];
        next[p] = { active: false, avatarUrl, wcaId: person.wcaId };
        return next;
      });
      showError(tr({
        zh: `未找到 ${person.wcaId} 该项目的数据。`,
        en: `No data found for ${person.wcaId} in this event.`,
      }));
      return;
    }

    state.setNames(state.seedOn + p, data.name || person.name);

    // NOTE: FMC 数据对齐 — WCA API 返回原始步数，内部用 步数×100
    const isFmc = state.event === '333fm';
    const overrideData = {
      times: isFmc ? data.times.map(v => v * 100) : data.times,
      ao100: isFmc ? data.ao100 * 100 : data.ao100,
      name: data.name,
      country: data.country || '',
      averagePR: data.averagePR,
    };

    setPlayerOverride(p, overrideData);

    // NOTE: 自动将 Target 设为选手官方 average PR — 原版 app.js#408-410
    const isMbf = isMbfForEvent(state.event);
    if (data.averagePR && !isMbf) {
      state.setTargetAvg(state.seedOn + p, data.averagePR);
    }

    setAvatarState(prev => {
      const next = [...prev];
      next[p] = { active: true, avatarUrl, wcaId: person.wcaId };
      return next;
    });

    doRandFill();
    state.saveToUrl();
  }, [doRandFill, showError]);

  // NOTE: 搜索 modal 关闭（点击遮罩/Esc）
  const handlePickerClose = useCallback(() => {
    setPickerOpen(false);
  }, []);

  const openLiveShare = useCallback(() => {
    const existing = live.currentInviteUrl();
    if (existing) {
      setQrUrl(existing);
      return;
    }
    setQrUrl(live.start().url);
  }, [live]);

  const leaveLive = useCallback(() => {
    live.leave();
    setQrUrl(null);
  }, [live]);

  const sourceComp = sourceContext.comp && sourceContext.sourceEvent === event
    ? sourceContext.comp
    : null;
  const sourceCompName = sourceContext.compName || sourceComp;
  const sourceResultLabel = sourceComp
    ? tr({
        zh: `返回 ${sourceCompName} ${eventDisplayName(event, true)} ${sourceContext.round ? roundLabel(sourceContext.round) : ''} 成绩`,
        en: `Return to ${sourceCompName} ${eventDisplayName(event, false)} ${sourceContext.round ? roundLabel(sourceContext.round) : ''} results`,
      })
    : '';

  return (
    <div className="hth-app calc-page">
      <BackHome />
      {sourceComp && (
        <div className="calc-source-row">
          <span className="calc-source-label">{tr({ zh: '来自比赛成绩', en: 'Competition result' })}</span>
          <Link
            {...compLinkProps(sourceComp, {
              view: 'result',
              event,
              round: sourceContext.round || undefined,
            })}
            className="calc-source-link"
            aria-label={sourceResultLabel}
            title={sourceResultLabel}
          >
            <span className="calc-source-name">{sourceCompName}</span>
            <span className="calc-source-meta">
              <EventIcon event={event} className="calc-source-event-icon" />
              <span>{eventDisplayName(event, isZh)}</span>
              {sourceContext.round && <span>{roundLabel(sourceContext.round)}</span>}
            </span>
          </Link>
        </div>
      )}
      {activeTab === 'average' ? (
        <>
          {/* 简易版顶部一行: 项目选择器 + 切回对比版 toggle */}
          <div className="calc-event-row">
            <EventSelector />
            <button
              type="button"
              className="calc-mode-toggle calc-mode-toggle-active calc-btn"
              onClick={() => setTab('compare')}
              title={tr({ zh: '切到对比版', en: 'Switch to Compare'
            })}
            >
              <Sigma size={14} />
              <span>{tr({ zh: '简易版', en: 'Simple'
            })}</span>
            </button>
          </div>
          <AverageMode event={event} />
        </>
      ) : (
        <div className={`calc-compare${isLiveViewer ? ' calc-compare--viewer' : ''}`}>
          {/* SVG 图表 */}
          <Chart recordsReady={recordsReady} readOnly={isLiveViewer} />

          {/* 输入网格 */}
          <InputGrid
            avatarState={avatarState}
            onSearchPlayer={handleSearchPlayer}
            onClearPlayerOverride={handleClearPlayerOverride}
            readOnly={isLiveViewer}
          />

          {/* WCA 选手搜索 modal — 原版 app.js#327-364 */}
          {!isLiveViewer && (
            <WcaPersonPicker
              mode="modal"
              open={pickerOpen}
              onSelect={handlePersonSelect}
              onClose={handlePickerClose}
            />
          )}

          {/* 控制按钮 */}
          {!isLiveViewer && <SimButtons onError={showError} />}

          {/* 进步幅度滑杆 */}
          {!isLiveViewer && <ProgressSliders />}

          {/* 数字键盘 */}
          {!isLiveViewer && <Numpad onEnsureWrTop2Loaded={ensureWrTop2Loaded} />}

          {/* 项目选择器 + 简易版 toggle 同一行 */}
          <div className="calc-event-row">
            {isLiveViewer ? (
              <span
                className={`calc-live-viewer-status${live.connection === 'connected' && live.hostOnline ? ' is-live' : ''}`}
                aria-live="polite"
              >
                <Radio size={15} aria-hidden="true" />
                {live.connection === 'connected'
                  ? live.hostOnline
                    ? tr({ zh: '成绩直播', en: 'Live results' })
                    : tr({ zh: '等待主播', en: 'Waiting for host' })
                  : live.role === 'invalid'
                    ? tr({ zh: '直播链接无效', en: 'Invalid live link' })
                    : tr({ zh: '正在连接直播', en: 'Connecting to live results' })}
              </span>
            ) : (
              <>
                <EventSelector />
                <button
                  type="button"
                  className="calc-mode-toggle calc-btn"
                  onClick={() => setTab('average')}
                  title={tr({ zh: '切到简易版', en: 'Switch to Simple' })}
                >
                  <Sigma size={14} />
                  <span>{tr({ zh: '简易版', en: 'Simple' })}</span>
                </button>
                <button
                  type="button"
                  className={`calc-mode-toggle calc-btn${live.role === 'host' ? ' calc-live-share-active' : ''}`}
                  onClick={openLiveShare}
                  title={tr({ zh: '分享成绩直播', en: 'Share live results' })}
                >
                  {live.role === 'host' ? <Radio size={14} aria-hidden="true" /> : <Share2 size={14} aria-hidden="true" />}
                  <span>{live.role === 'host'
                    ? live.connection === 'connected'
                      ? tr({ zh: '直播中', en: 'Live' })
                      : tr({ zh: '正在连接', en: 'Connecting' })
                    : tr({ zh: '分享直播', en: 'Share live' })}</span>
                </button>
              </>
            )}
            {isLiveViewer && (
              <button
                type="button"
                className="calc-live-leave calc-btn"
                onClick={leaveLive}
                title={tr({ zh: '退出观看', en: 'Leave live view' })}
                aria-label={tr({ zh: '退出观看', en: 'Leave live view' })}
              >
                <LogOut size={15} aria-hidden="true" />
              </button>
            )}
            <Link
              href="/calc-about"
              className="calc-title-help touch-target"
              title={tr({ zh: '这页是干啥的?', en: 'What is this page?'
            })}
              aria-label={tr({ zh: '查看说明', en: 'About this page'
            })}
            >
              <HelpCircle size={16} strokeWidth={1.75} />
            </Link>
          </div>

          {/* 指标表格 */}
          <CalcTable />
        </div>
      )}
      {dialog}
      {qrUrl && live.code && (
        <RoomQrModal
          url={live.currentInviteUrl() ?? qrUrl}
          code={live.code}
          onClose={() => setQrUrl(null)}
        />
      )}
    </div>
  );
}

export default CalcPage;
