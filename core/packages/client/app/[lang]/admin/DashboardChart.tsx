'use client';
import { useEffect, useRef, useState } from 'react';
import type { EChartsCoreOption } from 'echarts/core';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { SkeletonBlock } from '@/components/ContentSkeleton';
import '@/components/sticky-table.css';

type Series = { name: string; data: Array<number | null>; type: 'bar' | 'line' };

// Page-local adapter: domain data and authorization stay outside the chart engine.
export function DashboardChart({ labels, series, label, integer = true, horizontal = false }: { labels: string[]; series: Series[]; label: string; integer?: boolean; horizontal?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const t = useT();
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const current = useRef({ labels, series, label, integer, horizontal });
  const repaint = useRef<(() => void) | null>(null);
  useEffect(() => {
    current.current = { labels, series, label, integer, horizontal };
    repaint.current?.();
  }, [labels, series, label, integer, horizontal]);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let disposed = false;
    let cleanup = () => {};
    setFailed(false);
    setReady(false);
    void Promise.all([import('echarts/core'), import('echarts/charts'), import('echarts/components'), import('echarts/renderers')]).then(([core, charts, components, renderers]) => {
      if (disposed) return;
      core.use([charts.LineChart, charts.BarChart, components.GridComponent, components.LegendComponent, components.TooltipComponent, components.AriaComponent, renderers.SVGRenderer]);
      const chart = core.init(element, undefined, { renderer: 'svg' });
      let previousOption = '';
      const paint = () => {
        const { labels, series, label, integer, horizontal } = current.current;
        const style = getComputedStyle(element);
        const color = (token: string) => style.getPropertyValue(token).trim();
        const option: EChartsCoreOption = {
          animation: false,
          aria: { enabled: true, label: { description: label } },
          color: [color('--accent'), color('--signal-info'), color('--signal-success')],
          textStyle: { color: color('--muted-foreground'), fontFamily: style.fontFamily, fontSize: 14 },
          grid: { left: 12, right: 16, top: 44, bottom: 12, containLabel: true },
          legend: { top: 0, textStyle: { color: color('--muted-foreground'), fontSize: 14 } },
          tooltip: { trigger: 'axis', renderMode: 'richText', backgroundColor: color('--popover'), borderColor: color('--border-default'), textStyle: { color: color('--foreground') } },
          xAxis: { type: 'category', data: labels, axisLine: { lineStyle: { color: color('--border-default') } }, axisLabel: { hideOverlap: true, color: color('--muted-foreground'), fontSize: 14 } },
          yAxis: { type: 'value', min: 0, minInterval: integer ? 1 : 0, axisLabel: { color: color('--muted-foreground'), fontSize: 14 }, splitLine: { lineStyle: { color: color('--border-default') } } },
          series: series.map(s => ({ ...s, showSymbol: false, barMaxWidth: 28, connectNulls: false })),
        };
        if (horizontal) {
          const valueAxis = option.yAxis;
          option.yAxis = { type: 'category', data: labels, inverse: true, axisLabel: { color: color('--muted-foreground'), fontSize: 13, width: element.clientWidth < 500 ? 90 : 160, overflow: 'truncate' } };
          option.xAxis = valueAxis;
        }
        const signature = JSON.stringify(option);
        if (signature === previousOption) return;
        chart.setOption(option, { replaceMerge: ['series'] });
        previousOption = signature;
      };
      repaint.current = paint;
      paint();
      setReady(true);
      const resize = new ResizeObserver(() => chart.resize());
      resize.observe(element);
      const observer = new MutationObserver(paint);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-palette', 'data-palette-scheme', 'data-contrast', 'data-appearance-preview'] });
      const media = matchMedia('(prefers-color-scheme: dark)');
      media.addEventListener('change', paint);
      const transition = (event: TransitionEvent) => { if (event.propertyName.startsWith('--')) paint(); };
      document.documentElement.addEventListener('transitionend', transition);
      cleanup = () => { resize.disconnect(); observer.disconnect(); media.removeEventListener('change', paint); document.documentElement.removeEventListener('transitionend', transition); chart.dispose(); };
    }).catch(() => { if (!disposed) setFailed(true); });
    return () => { disposed = true; repaint.current = null; cleanup(); };
  }, []);
  return <>
    <div className="admin-dashboard__chart-frame" aria-busy={!ready && !failed}>
      <div ref={host} className="admin-dashboard__chart" role="img" aria-label={label} style={{ visibility: ready ? undefined : 'hidden' }} />
      {!ready && !failed && <SkeletonBlock className="admin-dashboard__chart-overlay" />}
    </div>
    {failed && <p role="status">{t('图表加载失败，仍可查看数据表。', 'Chart unavailable. The data table is still available.')}</p>}
    <details className="admin-dashboard__table"><MoreToggle as="summary">{t('查看数据表', 'View data table')}</MoreToggle>
      <div className="sticky-scroll admin-dashboard__table-scroll"><table className="sticky-thead"><caption>{label}</caption><thead><tr><th>{t('日期 / 来源', 'Date / source')}</th>{series.map(s => <th key={s.name}>{s.name}</th>)}</tr></thead>
        <tbody>{labels.map((date, index) => <tr key={date}><th>{date}</th>{series.map(s => <td key={s.name}>{s.data[index]?.toLocaleString() ?? '—'}</td>)}</tr>)}</tbody></table></div>
    </details>
  </>;
}

