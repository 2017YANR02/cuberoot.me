'use client';

// 选手页按项目展示成绩分布。切换项目时保留对比选手。
import { useState, useEffect, useCallback, useRef } from 'react';
import { Spinner } from '@/components/Spinner/Spinner';
import { useVizStore } from './_stores/viz_store';
import { MAX_PLAYERS } from './_engine/data_fetch';
import VizCanvas, { EMPTY_STATS } from './_components/VizCanvas';
import type { StatsCallback } from './_components/VizCanvas';
import StatsBar from './_components/StatsBar';
import PlayControls from './_components/PlayControls';
import PlayerChips from './_components/PlayerChips';
import { fullscreenElement, observeFullscreen, togglePageFullscreen } from '@/lib/page-fullscreen';
import LegendPanel from './_components/LegendPanel';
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
  const loadSingle = useVizStore(s => s.loadSingle);
  const reloadAllPlayers = useVizStore(s => s.reloadAllPlayers);

  const loading = useVizStore(s => s.loading);
  const error = useVizStore(s => s.error);
  const retryAddId = useVizStore(s => s.retryAddId);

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

  return (
    <div className="viz-page wp-distviz">
      <div ref={presentation} className="viz-presentation" data-fullscreen={fullscreen || undefined}
        role={fullscreen ? 'dialog' : 'region'} aria-label={tr({ zh: '成绩分布', en: 'Result distribution' })}>
        <LegendPanel fullscreen={fullscreen} onFullscreen={() => void togglePageFullscreen(presentation.current, setFullscreenError)} />
        <PlayerChips />
        {fullscreenError && <p role="alert">{fullscreenError}</p>}
        {error && <p role="alert">
          {error === 'limit'
            ? tr({ zh: `最多对比 ${MAX_PLAYERS} 位选手`, en: `Compare up to ${MAX_PLAYERS} cubers.` })
            : tr({ zh: '选手成绩加载失败，请重试。', en: 'Could not load results. Please try again.' })}
        </p>}
        {error === 'load' && <button type="button" className="btn-secondary" onClick={() => {
          if (retryAddId) void useVizStore.getState().addPlayer(retryAddId, eventId);
          else void reloadAllPlayers(eventId);
        }}>
          {tr({ zh: '重新加载', en: 'Reload' })}
        </button>}
        <StatsBar {...stats} />
        <VizCanvas onStats={onStats} />
        <PlayControls />
        {loading && (
          <div className="loading-overlay">
            <Spinner size={40} className="loading-spinner" />
            <div className="loading-text"><LoadingIndicator /></div>
          </div>
        )}
      </div>
    </div>
  );
}
