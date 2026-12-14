'use client';

import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Pause, Play } from 'lucide-react';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { customAccentColor } from '@/lib/accent-colors';
import history from './history.json';
import './history.css';

// GitHub Linguist 9.7.0 colors. Show every language whose share reaches 1%
// anywhere in this snapshot. Keep its identity and order stable across all days.
const LANGUAGES = [
  { name: 'TypeScript', color: '#3178c6' },
  { name: 'JavaScript', color: '#f1e05a' },
  { name: 'CSS', color: '#663399' },
  { name: 'HTML', color: '#e34c26' },
  { name: 'Rust', color: '#dea584' },
  { name: 'PLpgSQL', color: '#336790' },
  { name: 'C++', color: '#f34b7d' },
  { name: 'Python', color: '#3572A5' },
  { name: 'Ruby', color: '#701516' },
  { name: 'PHP', color: '#4F5D95' },
  { name: 'Other', color: 'var(--code-history-other)' },
];
function groupLanguages(counts: Record<string, number | undefined>) {
  const total = Object.values(counts).reduce<number>((sum, value) => sum + (value ?? 0), 0);
  const values = LANGUAGES.slice(0, -1).map(({ name }) => counts[name] ?? 0);
  values.push(total - values.reduce((sum, value) => sum + value, 0));
  return { total, values };
}
const DAYS = history.rows.map(row => {
  const bytes = groupLanguages(row.languages);
  const lines = groupLanguages(row.lines);
  return { date: row.date, lines, shares: bytes.values.map(value => value / (bytes.total || 1) * 100) };
});
const lineMax = Math.max(1, ...DAYS.map(point => point.lines.total));
const tickUnit = 10 ** Math.floor(Math.log10(lineMax / 4));
const lineScale = Math.ceil(lineMax / 4 / tickUnit) * tickUnit * 4;
const lineNumber = new Intl.NumberFormat('en-US');
const HEIGHT = 284;
const TOP = 12;
const LEFT = 76;
const RIGHT = 14;
const plotHeight = HEIGHT - TOP;
const y = (percentage: number) => TOP + (100 - percentage) / 100 * plotHeight;
const percent = (value: number) => `${Number(value.toFixed(1))}%`;
// Use the same 0–100 plotting coordinates for both scales.
function stack(rows: number[][]) {
  let baseline = rows.map(() => 0);
  return LANGUAGES.map((language, series) => {
    const lower = baseline;
    const upper = rows.map((values, index) => lower[index] + values[series]);
    baseline = upper;
    return { language, lower, upper };
  });
}
const byteSeries = stack(DAYS.map(point => point.shares));
const lineSeries = stack(DAYS.map(point => point.lines.values.map(value => value / lineScale * 100)));

export default function CodeLanguageHistory() {
  const t = useT();
  const [metric, setMetric] = useState<'bytes' | 'lines'>('bytes');
  const byLines = metric === 'lines';
  const series = byLines ? lineSeries : byteSeries;
  const chartTitle = byLines ? t('各语言代码行数随日期变化', 'Lines of code by language over time')
    : t('各语言字节占比随日期变化', 'Language shares by byte size over time');
  const [day, setDay] = useState(DAYS.length - 1);
  const [playing, setPlaying] = useState(false);
  const [width, setWidth] = useState(800);
  const chart = useRef<HTMLDivElement>(null);
  const cursorDrag = useRef<number | null>(null);
  const labels = useMemo(() => series.flatMap(({ language, lower, upper }) => {
    const plotWidth = width - LEFT - RIGHT;
    if (plotWidth <= 0) return [];
    // Find a continuous region wide and tall enough for the whole label.
    const radius = Math.ceil((language.name.length * 7 + 12) / 2 / plotWidth * (DAYS.length - 1));
    let runStart = radius;
    let best: { start: number; end: number } | null = null;
    const centers = new Map<number, number>();
    for (let index = radius; index < DAYS.length - radius; index++) {
      const top = y(Math.min(...upper.slice(index - radius, index + radius + 1)));
      const bottom = y(Math.max(...lower.slice(index - radius, index + radius + 1)));
      if (bottom - top < 20) { runStart = index + 1; continue; }
      centers.set(index, (top + bottom) / 2);
      if (!best || index - runStart > best.end - best.start) best = { start: runStart, end: index };
    }
    if (!best) return [];
    const index = Math.floor((best.start + best.end) / 2);
    return [{ language, index, y: centers.get(index)! }];
  }), [width, series]);
  useEffect(() => {
    const element = chart.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (next > 0) setWidth(previous => previous === next ? previous : next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    if (day === DAYS.length - 1) { setPlaying(false); return; }
    const timer = window.setTimeout(() => setDay(value => Math.min(value + 1, DAYS.length - 1)), 160);
    return () => window.clearTimeout(timer);
  }, [day, playing]);
  const x = (index: number) => LEFT + index / (DAYS.length - 1) * (width - LEFT - RIGHT);
  const selectDay = (index: number) => { setPlaying(false); setDay(index); };
  const moveCursor = (event: PointerEvent<SVGSVGElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (cursorDrag.current !== event.pointerId || !bounds.width) return;
    const plotWidth = width - LEFT - RIGHT;
    if (plotWidth <= 0) return;
    const position = (event.clientX - bounds.left) * width / bounds.width;
    const next = (position - LEFT) / plotWidth * (DAYS.length - 1);
    selectDay(Math.max(0, Math.min(DAYS.length - 1, Math.round(next))));
  };
  const endCursorDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (cursorDrag.current !== event.pointerId) return;
    cursorDrag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const selected = DAYS[day];
  const formatLines = (count: number) => t(`${lineNumber.format(count)} 行`, `${lineNumber.format(count)} lines`);
  const display = selected.shares.map((value, index) => byLines ? formatLines(selected.lines.values[index]) : percent(value));
  const proportions = byLines ? selected.lines.values.map(value => value / (selected.lines.total || 1) * 100) : selected.shares;

  return <div className="code-history">
    <div className="code-history-controls">
      <LiquidGlassChips ariaLabel={t('统计方式', 'Metric')} items={[
        { value: 'bytes', label: t('字节占比', 'Byte share') },
        { value: 'lines', label: t('代码行数', 'Lines of code') },
      ] as const} value={metric} onChange={setMetric} />
      <strong>{t('合计', 'Total')} {formatLines(selected.lines.total)}</strong>
    </div>
    <section aria-label={chartTitle}>
      <div className="code-history-chart" ref={chart}>
        <svg className="code-history-interactive" width="100%" height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label={chartTitle}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0 || cursorDrag.current !== null) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            cursorDrag.current = event.pointerId;
            moveCursor(event);
          }}
          onPointerMove={moveCursor}
          onPointerUp={endCursorDrag}
          onPointerCancel={endCursorDrag}
          onLostPointerCapture={endCursorDrag}
        >
          {[0, 25, 50, 75, 100].map(value => <g key={value} className="code-history-axis">
            <text x={LEFT - 8} y={y(value) + 4} textAnchor="end">{byLines ? lineNumber.format(lineScale * value / 100) : `${value}%`}</text>
            {value !== 0 && <line x1={LEFT} x2={width - RIGHT} y1={y(value)} y2={y(value)} />}
          </g>)}
          {series.map(({ language, lower, upper }) => {
            // Step boundaries preserve actual daily snapshots instead of inventing gradual migrations.
            const forward = upper.map((value, index) => index === 0 ? `M${x(index)},${y(value)}` : `H${x(index)}V${y(value)}`).join('');
            const reverse = lower.map((_, index) => DAYS.length - 1 - index).map((index, offset) => offset === 0 ? `L${x(index)},${y(lower[index])}` : `V${y(lower[index])}H${x(index)}`).join('');
            return <path key={language.name} d={`${forward}${reverse}Z`} fill={language.color}><title>{language.name}</title></path>;
          })}
          {labels.map(label => <text key={label.language.name} className="code-history-area-label" x={x(label.index)} y={label.y} fill={customAccentColor(label.language.color)?.foreground ?? 'var(--foreground)'} textAnchor="middle" dominantBaseline="middle">{label.language.name}</text>)}
          <line className="code-history-cursor" x1={x(day)} x2={x(day)} y1={TOP} y2={HEIGHT} />
        </svg>
        <label className="sr-only" htmlFor="code-history-day">{t('日期', 'Date')}</label>
        <input className="code-history-slider" style={{ left: LEFT - 8, width: `calc(100% - ${LEFT + RIGHT - 16}px)` }} id="code-history-day" type="range" min={0} max={DAYS.length - 1} step={1} value={day} aria-valuetext={selected.date} onChange={event => selectDay(Number(event.target.value))} />
        <button className="code-history-play" type="button" aria-label={playing ? t('暂停', 'Pause') : t('播放', 'Play')} onClick={() => {
          if (playing) setPlaying(false);
          else { if (day === DAYS.length - 1) setDay(0); setPlaying(true); }
        }}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
        <output className="code-history-date" style={{ left: `clamp(5ch, ${x(day)}px, calc(100% - 5ch))` }} htmlFor="code-history-day">{selected.date}</output>
      </div>
    </section>
    <div className="code-history-bar" style={{ marginLeft: LEFT, marginRight: RIGHT }} role="img" aria-label={LANGUAGES.map((language, index) => `${language.name} ${display[index]}`).join(', ')}>
      {LANGUAGES.map((language, index) => <span key={language.name} style={{ width: `${proportions[index]}%`, background: language.color }} />)}
    </div>
    <ul className="code-history-legend">
      {LANGUAGES.map((language, index) => <li key={language.name}><span className="code-history-dot" style={{ background: language.color }} /><span>{language.name}</span><span className="code-history-percentage">{display[index]}</span></li>)}
    </ul>
    <p className="code-history-note code-history-source">
      {t('按 GitHub Linguist 收录的文件统计，行数包含注释和空行。', 'Line counts include comments and blank lines in files counted by GitHub Linguist.')}{' '}
      <a href="https://github.com/github-linguist/linguist" target="_blank" rel="noreferrer">{history.engine}</a>
    </p>
  </div>;
}
