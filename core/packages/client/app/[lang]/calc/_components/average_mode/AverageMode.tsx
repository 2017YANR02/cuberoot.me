/**
 * Average Calculator (embedded in /calc as a tab).
 * Paste session times → WCA-style breakdown (Ao5/Ao12/Mo3/σ).
 */
'use client';

import { useMemo, useState } from 'react';
import { useT } from '@/hooks/useT';
import { Trash2, ClipboardCheck } from '@app-foundation/icons/lucide';
import { parseTimeList, summarize, rollingStats, DNF, DNS } from '@cuberoot/shared/timer/average-calculator';
import { formatWcaResult } from '@/lib/wca-format-result';
import { shouldAutoAdvance } from '../engine/auto_advance';
import './average_mode.css';

interface Props {
  event?: string;
}

const DEMO_DEFAULT = `12.34
13.85
DNF
11.22
14.07
12.91
13.40
10.98
14.55
12.12
DNF
13.66`;

const DEMO_FMC = `28
DNF
31
27
30
29
DNF
26`;

export default function AverageMode({ event }: Props) {
  const t = useT();
  const isFmc = event === '333fm';

  const [raw, setRaw] = useState('');
  const isMultiBlind = event === '333mbf' || event === '333mbo';

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const { value, selectionStart, selectionEnd } = e.currentTarget;
    // Deletion and edits above the last line must leave the caret where the browser put it.
    const appended = value.length > raw.length && value.startsWith(raw)
      && selectionStart === value.length && selectionEnd === value.length
      && !(e.nativeEvent as InputEvent).isComposing;
    setRaw(appended && !isFmc && shouldAutoAdvance(value.slice(value.lastIndexOf('\n') + 1))
      ? value + '\n' : value);
  };

  const values = useMemo(() => isMultiBlind ? [] : parseTimeList(raw, event), [raw, event, isMultiBlind]);
  const summary = useMemo(() => summarize(values), [values]);
  const rolling = useMemo(() => rollingStats(values), [values]);
  const PRESET_DEMO = isFmc ? DEMO_FMC : DEMO_DEFAULT;
  // Only positive move counts are scaled by 100. DNF and DNS are event-independent.
  const ev = event ?? '333';
  const fmt = (v: number) => Number.isFinite(v)
    ? formatWcaResult(v, ev, 'average')
    : '—';
  const fmtSingle = (v: number) => Number.isFinite(v)
    ? formatWcaResult(isFmc && v > 0 ? v / 100 : v, ev, 'single')
    : '—';

  const reverseRolling = useMemo(() => [...rolling].reverse(), [rolling]);
  const isPb = (key: 'ao5' | 'ao12' | 'mo3', v: number) => {
    if (v === DNF || !Number.isFinite(v)) return false;
    const best = key === 'ao5' ? summary.bestAo5
      : key === 'ao12' ? summary.bestAo12
      : summary.bestMo3;
    return v === best;
  };

  if (isMultiBlind) {
    return <p role="status">{t('简易版不支持多盲，请切换到对比版。', 'For Multi-Blind, switch to Compare mode.')}</p>;
  }

  return (
    <div className="avg-mode">
      <main className="avg-main">
        <section className="avg-input-pane">
          <div className="avg-input-toolbar">
            <span className="avg-input-label">
              {isFmc
                ? t('每行输入一次还原的总步数（如 32）、DNF 或 DNS，按空格换行。', 'Enter one move count (e.g. 32), DNF or DNS per line. Press Space for a new line.')
                : t('每行输入一个成绩，如 12.34（也可输入 1234）、1:23.45、DNF 或 DNS。', 'Enter one result per line, e.g. 12.34 (or 1234), 1:23.45, DNF or DNS.')}
            </span>
            <div className="avg-input-actions">
              <button
                type="button"
                className="avg-btn avg-btn-ghost calc-btn"
                onClick={() => setRaw(PRESET_DEMO)}
                title={t('载入示例', 'Load demo')}
              >
                <ClipboardCheck size={14} />
                <span>{t('示例', 'Demo')}</span>
              </button>
              <button
                type="button"
                className="avg-btn avg-btn-ghost calc-btn"
                onClick={() => setRaw('')}
                disabled={!raw}
                title={t('清空', 'Clear')}
              >
                <Trash2 size={14} />
                <span>{t('清空', 'Clear')}</span>
              </button>
            </div>
          </div>
          <textarea
            autoComplete="off"
            className="avg-input"
            value={raw}
            onChange={handleChange}
            onKeyDown={(e) => {
              // 空格 / 逗号 / 分号 → 自动换行,免按 Enter
              if (e.key === ' ' || e.key === ',' || e.key === ';') {
                e.preventDefault();
                // 简易版用空格换行，不触发对比版的全局秒表快捷键。
                e.stopPropagation();
                const ta = e.currentTarget;
                const start = ta.selectionStart;
                const end = ta.selectionEnd;
                if (start === end && ta.value[start - 1] === '\n') return;
                ta.setRangeText('\n', start, end, 'end');
                setRaw(ta.value);
              }
            }}
            placeholder={isFmc ? '28\nDNF\n31\n...' : '12.34\n13.85\nDNF\n11.22\n...'}
            spellCheck={false}
          />
          <div className="avg-input-meta">
            {values.length === 0
              ? t('未识别到成绩', 'No results yet')
              : t(`已识别 ${values.length} 条`, `${values.length} result${values.length > 1 ? 's' : ''}`)}
          </div>
        </section>

        <section className="avg-stats-pane">
          <div className="avg-cards">
            <StatCard label={t('总数', 'Count')} value={String(summary.count)} sub={t(`成功 ${summary.successCount}`, `${summary.successCount} solved`)} />
            <StatCard label="PB" value={fmtSingle(summary.best)} sub={t('最佳单次', 'Best single')} highlight />
            <StatCard label={t('平均', 'Mean')} value={fmt(summary.mean)} sub={t('算术平均', 'Arithmetic mean')} />
            <StatCard label="σ" value={fmt(summary.stdDev)} sub={t('标准差', 'Std deviation')} />
            <StatCard label="Mo3" value={fmt(summary.currentMo3)} sub={t(`PB ${fmt(summary.bestMo3)}`, `PB ${fmt(summary.bestMo3)}`)} />
            <StatCard label="Ao5" value={fmt(summary.currentAo5)} sub={t(`PB ${fmt(summary.bestAo5)}`, `PB ${fmt(summary.bestAo5)}`)} highlight />
            <StatCard label="Ao12" value={fmt(summary.currentAo12)} sub={t(`PB ${fmt(summary.bestAo12)}`, `PB ${fmt(summary.bestAo12)}`)} highlight />
            <StatCard label="DNF" value={String(summary.dnfCount)} sub={`${(summary.dnfRate * 100).toFixed(1)}%`} />
            <StatCard label={t('最差', 'Worst')} value={fmtSingle(summary.worst)} sub={t('最差单次', 'Worst single')} />
          </div>

          {rolling.length > 0 && (
            <div className="avg-table-wrap">
              <table className="avg-table">
                <thead>
                  <tr>
                    <th className="avg-th-num">#</th>
                    <th>{isFmc ? t('步数', 'Moves') : t('成绩', 'Time')}</th>
                    <th>Mo3</th>
                    <th>Ao5</th>
                    <th>Ao12</th>
                  </tr>
                </thead>
                <tbody>
                  {reverseRolling.map((r) => (
                    <tr key={r.i}>
                      <td className="avg-td-num">{r.i + 1}</td>
                      <td className={r.value === DNF || r.value === DNS ? 'avg-cell-dnf' : ''}>{fmtSingle(r.value)}</td>
                      <td className={isPb('mo3', r.mo3) ? 'avg-cell-pb' : ''}>{fmt(r.mo3)}</td>
                      <td className={isPb('ao5', r.ao5) ? 'avg-cell-pb' : ''}>{fmt(r.ao5)}</td>
                      <td className={isPb('ao12', r.ao12) ? 'avg-cell-pb' : ''}>{fmt(r.ao12)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function StatCard({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={`avg-card${highlight ? ' avg-card-hl' : ''}`}>
      <div className="avg-card-label">{label}</div>
      <div className="avg-card-value">{value}</div>
      {sub && <div className="avg-card-sub">{sub}</div>}
    </div>
  );
}
