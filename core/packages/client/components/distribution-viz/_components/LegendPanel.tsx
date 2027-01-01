'use client';

import { useRef, useState } from 'react';
import { Download, Ellipsis, Maximize, Minimize, Plus, RotateCcw } from '@app-foundation/icons/lucide';
import { WcaPersonPicker } from '@cuberoot/shared/wca-person-picker';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import { useT } from '@/hooks/useT';
import { useVizStore } from '../_stores/viz_store';
import { download } from '../_engine/csv_export';
import { playerLabel, type ShowLayers } from '../_engine/data_fetch';
import ModeSelector from './ModeSelector';

export default function LegendPanel({ fullscreen, onFullscreen }: { fullscreen: boolean; onFullscreen: () => void }) {
  const t = useT();
  const [panel, setPanel] = useState<'compare' | 'options' | null>(null);
  const actions = useRef<HTMLDivElement>(null);
  usePopoverDismiss(panel !== null, () => setPanel(null), actions);
  const players = useVizStore(s => s.players);
  const eventId = useVizStore(s => s.currentEventId);
  const view = useVizStore(s => s.viewMode);
  const singles = useVizStore(s => s.dataMode === 'singles');
  const layers = useVizStore(s => s.showLayers);
  const zoomed = useVizStore(s => s.userXMin !== null || s.lineXStart !== null);
  const { setViewMode, resetZoom, setShowLayer, addPlayer } = useVizStore.getState();
  const labels: Record<keyof ShowLayers, string> = {
    meanLine: t('均值线', 'Mean line'),
    histBars: t('直方柱', 'Histogram bars'),
    currentVal: t('当前值', 'Current value'),
    ghost: t('初始分布', 'Initial distribution'),
    trail: t('均值轨迹', 'Mean track'),
    bimodal: t('双峰检测', 'Bimodality'),
    followMean: t('均值居中', 'Center on mean'),
  };
  const visibleLayers: (keyof ShowLayers)[] = view === 'line' ? ['meanLine']
    : view === 'cumHist' ? ['meanLine', 'histBars'] : ['meanLine', 'histBars', 'currentVal', 'ghost', 'trail', 'bimodal', 'followMean'];
  const fullLabel = fullscreen ? t('退出全屏', 'Exit fullscreen') : t('全屏', 'Fullscreen');
  const compare = t('对比选手', 'Compare cubers');
  const more = t('图表选项与下载', 'Chart options and download');

  return (
    <div className="toolbar">
      <LiquidGlassChips ariaLabel={t('图表视图', 'Chart view')} items={[
        { value: 'line', label: t('折线', 'Line') },
        { value: 'histogram', label: t('滑窗', 'Window') },
        { value: 'cumHist', label: t('累积', 'Cumulative') },
      ]} value={view} onChange={setViewMode} />
      <ModeSelector />
      <div className="viz-actions" ref={actions}>
        {zoomed && <button type="button" className="viz-action" title={t('重置缩放', 'Reset zoom')} onClick={resetZoom}><RotateCcw size={17} /></button>}
        <button type="button" className="viz-action viz-compare" aria-label={compare} title={compare} aria-expanded={panel === 'compare'}
          onClick={() => setPanel(panel === 'compare' ? null : 'compare')}>
          <Plus size={17} />{t('对比', 'Compare')}
        </button>
        <button type="button" className="viz-action" title={more} aria-label={more} aria-expanded={panel === 'options'}
          onClick={() => setPanel(panel === 'options' ? null : 'options')}><Ellipsis size={21} /></button>
        <button type="button" className="viz-action" title={fullLabel} aria-label={fullLabel} onClick={() => { setPanel(null); onFullscreen(); }}>
          {fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
        </button>
        {panel === 'compare' && (
          <div className="viz-search">
            <WcaPersonPicker mode="inline" placeholder={t('搜索选手', 'Search cubers')} onSelect={person => {
              if (person.wcaId) void addPlayer(person.wcaId, eventId);
              setPanel(null);
            }} />
          </div>
        )}
        {panel === 'options' && (
          <div className="viz-options" data-site-surface="popover">
            {visibleLayers.filter(key => !singles || key !== 'currentVal').map(key => (
              <label key={key}>
                {labels[key]}
                {/* allow-checkbox: 图表图层可独立开关 */}
                <input type="checkbox" className="viz-layer-toggle" checked={layers[key]} onChange={e => setShowLayer(key, e.target.checked)} />
              </label>
            ))}
            {players.map(p => (
              <button type="button" className="viz-option" key={p.wcaId} onClick={() => {
                download({ wcaId: p.wcaId, eventId, solveEntries: p.solveEntries, stats: p.statsData, roundMetrics: p.roundMetrics });
                setPanel(null);
              }}>
                <Download size={16} />{t('下载 CSV', 'Download CSV')}{players.length > 1 && ' ' + playerLabel(p)}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
