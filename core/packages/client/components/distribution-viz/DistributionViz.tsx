'use client';

// 「动态分布」可视化 —— 选手页「成绩 → 按项目」的子 tab。原 /wca/viz 整页移植进来后
// 该独立路由已退役,此处为唯一入口。引擎 / store / 子组件全在 components/distribution-viz/。
//   · 项目固定由 props.eventId 驱动(无下拉,避免和上方项目图标条语义重复)
//   · 默认加载 props.wcaId 这位选手;切人 / 切项目自动重载
//   · 仍保留「搜索选手」叠加对比、模式切换、播放、脊线、统计、CSV
//   · 明暗主题:chrome 走 viz.css 的 --ink-rgb,canvas 走 theme-sync.ts 同步翻

import { useState, useEffect, useCallback, useRef } from 'react';
import { WcaPersonPicker } from '@cuberoot/shared';
import { Download } from '@app-foundation/icons/lucide';
import { Spinner } from '@/components/Spinner/Spinner';
import { useVizStore } from './_stores/viz_store';
import { download as downloadCsv } from './_engine/csv_export';
import { MAX_PLAYERS, playerHSL, playerLabel } from './_engine/data_fetch';
import VizCanvas, { EMPTY_STATS } from './_components/VizCanvas';
import type { StatsCallback, RidgeHighlightCallback } from './_components/VizCanvas';
import StatsBar from './_components/StatsBar';
import PlayControls from './_components/PlayControls';
import ModeSelector from './_components/ModeSelector';
import PlayerChips from './_components/PlayerChips';
import { fullscreenElement, observeFullscreen, togglePageFullscreen } from '@/lib/page-fullscreen';
import LegendPanel from './_components/LegendPanel';
import RidgelineCanvas from './_components/RidgelineCanvas';
import { loadFlagData, flagDataVersion } from '@/lib/country-flags';
import { tr } from '@/i18n/tr';
import './viz.css';
import { LoadingIndicator } from '@/components/LoadingIndicator';

interface Props {
  /** 主选手(选手页当前 person) */
  wcaId: string;
  /** 当前项目(选手页由上方项目图标条驱动,无内部下拉) */
  eventId: string;
}

export default function DistributionViz({ wcaId, eventId }: Props) {
  const presentation = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState('');
  useEffect(() => observeFullscreen(() => {
    setFullscreen(fullscreenElement() === presentation.current);
    setFullscreenError('');
  }), []);
  const players = useVizStore(s => s.players);
  const currentEventId = useVizStore(s => s.currentEventId);
  const addPlayer = useVizStore(s => s.addPlayer);
  const loadSingle = useVizStore(s => s.loadSingle);
  const reloadAllPlayers = useVizStore(s => s.reloadAllPlayers);

  const loading = useVizStore(s => s.loading);
  const error = useVizStore(s => s.error);
  const retryAddId = useVizStore(s => s.retryAddId);
  const [ridgeHighlight, setRidgeHighlight] = useState(-1);

  // country_flags.json 异步加载;ready 后触发重渲染让 chip 拿到 iso2
  const [flagVer, setFlagVer] = useState(0);
  useEffect(() => {
    setFlagVer(flagDataVersion());
    loadFlagData().then(v => setFlagVer(prev => (v !== prev ? v : prev)));
  }, []);
  void flagVer;

  // 统计面板数据(VizCanvas 每帧回调)
  const [stats, setStats] = useState(EMPTY_STATS);
  const onStats: StatsCallback = useCallback((s) => setStats(s), []);
  const onRidgeHighlight: RidgeHighlightCallback = useCallback((idx) => setRidgeHighlight(idx), []);

  // 进入 tab / 切人 / 切项目:把当前 person 设为主选手并在当前项目加载。
  //   · 主选手不是本人(首次进入 / 换了选手) → loadSingle 重置为仅本人
  //   · 主选手是本人但项目变了(上方图标条切项目) → reloadAllPlayers 按新项目重载(保留对比集)
  useEffect(() => {
    const st = useVizStore.getState();
    const primaryIsPerson = st.selectedIds[0] === wcaId;
    if (!primaryIsPerson) {
      void loadSingle(wcaId, eventId);
    } else if (st.currentEventId !== eventId || (!st.loading && !st.players.length)) {
      void reloadAllPlayers(eventId);
    }
  }, [wcaId, eventId, loadSingle, reloadAllPlayers]);

  // 搜索叠加对比选手(在当前项目加载)
  const handlePersonSelect = useCallback((person: { wcaId?: string } | null) => {
    if (person?.wcaId) void addPlayer(person.wcaId, eventId);
  }, [addPlayer, eventId]);

  // CSV 下载(多选手时弹选择菜单)
  const [csvMenuOpen, setCsvMenuOpen] = useState(false);
  const handleCsvDownload = useCallback(() => {
    if (players.length === 0) return;
    if (players.length === 1) {
      const p = players[0];
      downloadCsv({
        wcaId: p.wcaId, eventId: currentEventId,
        solveEntries: p.solveEntries, stats: p.statsData, roundMetrics: p.roundMetrics,
      });
    } else {
      setCsvMenuOpen(v => !v);
    }
  }, [players, currentEventId]);

  const downloadForPlayer = useCallback((idx: number) => {
    const p = players[idx];
    if (!p) return;
    downloadCsv({
      wcaId: p.wcaId, eventId: currentEventId,
      solveEntries: p.solveEntries, stats: p.statsData, roundMetrics: p.roundMetrics,
    });
    setCsvMenuOpen(false);
  }, [players, currentEventId]);

  return (
    <div className="viz-page wp-distviz">
      {/* 工具栏:搜索叠加对比 + chips + 模式 + CSV */}
      <div className="toolbar">
        <div className="toolbar-search">
          <WcaPersonPicker
            mode="inline"
            placeholder={tr({ zh: '叠加对比选手...', en: 'Add cuber to compare...' })}
            onSelect={handlePersonSelect}
          />
        </div>
        <PlayerChips />
        <div style={{ position: 'relative' }}>
          <button className="toolbar-btn toolbar-btn-icon" title={tr({ zh: '下载 CSV', en: 'Download CSV' })} aria-label={tr({ zh: '下载 CSV', en: 'Download CSV' })} onClick={handleCsvDownload}>
            <Download size={16} strokeWidth={1.75} />
          </button>
          {csvMenuOpen && players.length > 1 && (
            <div className="csv-player-menu">
              {players.map((p, i) => (
                <button key={p.wcaId} type="button" className="csv-menu-item" onClick={() => downloadForPlayer(i)}>
                  <span data-corner-shape="round" style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: playerHSL(i), marginRight: 6 }} />
                  {playerLabel(p)} ({p.wcaId})
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && <p role="alert">
        {error === 'limit'
          ? tr({ zh: `最多对比 ${MAX_PLAYERS} 位选手`, en: `Compare up to ${MAX_PLAYERS} cubers.` })
          : tr({ zh: '选手成绩加载失败，请重试。', en: 'Could not load results. Please try again.' })}
      </p>}
      {error === 'load' && <button type="button" className="toolbar-btn" onClick={() => {
        if (retryAddId) void addPlayer(retryAddId, eventId);
        else void reloadAllPlayers(eventId);
      }}>
        {tr({ zh: '重新加载', en: 'Reload' })}
      </button>}
      <ModeSelector />

      {/* 主可视化区域 */}
      <main className="viz-main">
        <div ref={presentation} className="viz-presentation" data-fullscreen={fullscreen || undefined}>
          <div className="viz-chart">
            <VizCanvas onStats={onStats} onRidgeHighlight={onRidgeHighlight} />
            <LegendPanel fullscreen={fullscreen} onFullscreen={() => void togglePageFullscreen(presentation.current, setFullscreenError)} />
          </div>
          {fullscreenError && <p role="alert">{fullscreenError}</p>}
          <StatsBar {...stats} />
          <PlayControls />
        </div>

        <div className="shortcuts-hint">
          <kbd>Space</kbd> {tr({ zh: '播放/暂停', en: 'Play/Pause' })}&nbsp;
          <kbd>←</kbd><kbd>→</kbd> {tr({ zh: '步进', en: 'Step' })}&nbsp;
          <kbd>Shift</kbd>+<kbd>←</kbd><kbd>→</kbd> {tr({ zh: '快进', en: 'Fast-forward' })}
        </div>

        <RidgelineCanvas highlightSolveIdx={ridgeHighlight} />
      </main>

      {loading && (
        <div className="loading-overlay">
          <Spinner size={40} className="loading-spinner" />
          <div className="loading-text"><LoadingIndicator /></div>
        </div>
      )}
    </div>
  );
}
