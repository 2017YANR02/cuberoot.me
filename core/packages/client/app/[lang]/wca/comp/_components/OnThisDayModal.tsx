'use client';

/**
 * 历年此日 — 点 CalendarPage 日历格子的日期数字打开。
 * Ported from packages/client-vite/src/pages/calendar/OnThisDayModal.tsx.
 */
import { useEffect, useMemo, useState } from 'react';
import Link from '@/components/AppLink';
import { ChevronLeft, ChevronRight, MapPin } from '@app-foundation/icons/lucide';
import { Flag } from '@/components/Flag';
import { useFlagData } from '@/hooks/useFlagData';
import { localizeCompName } from '@/lib/comp-localize';
import { localizeCity } from '@/lib/city-localize';
import { compLinkProps } from '@/lib/comp-link';
import { RecordBadge } from '@/components/RecordBadge';
import { tr } from '@/i18n/tr';
import { useDayMatches, type DayMatch } from './use_calendar_data';
import './on_this_day.css';
import { LoadingIndicator } from '@/components/LoadingIndicator';

type TierKey = 'WR' | 'CR' | 'NR';
const TIER_KEYS: TierKey[] = ['WR', 'CR', 'NR'];

function shiftDay(d: Date, deltaDays: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + deltaDays);
  return next;
}

function formatMonthDayIso(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${m}-${day}`;
}

interface Props {
  date: Date;
  isZh: boolean;
  onClose: () => void;
}

export default function OnThisDayModal({ date: initialDate, isZh, onClose }: Props) {
  const [date, setDate] = useState<Date>(initialDate);
  useEffect(() => { setDate(initialDate); }, [initialDate]);

  const { matches, error } = useDayMatches(date);

  useFlagData('names');

  const [activeTiers, setActiveTiers] = useState<Set<TierKey>>(() => new Set());
  const toggleTier = (k: TierKey) =>
    setActiveTiers((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k); else next.add(k);
      return next;
    });

  const tierCounts = useMemo(() => {
    const counts: Record<TierKey, number> = { WR: 0, CR: 0, NR: 0 };
    if (!matches) return counts;
    for (const m of matches) {
      if (m.recordTier) counts[m.recordTier]++;
    }
    return counts;
  }, [matches]);

  const filteredMatches = useMemo(() => {
    if (!matches) return null;
    if (activeTiers.size === 0) return matches;
    return matches.filter((m) => m.recordTier !== null && activeTiers.has(m.recordTier));
  }, [matches, activeTiers]);

  const grouped = useMemo(() => {
    if (!filteredMatches) return null;
    const byYear = new Map<number, DayMatch[]>();
    for (const m of filteredMatches) {
      const arr = byYear.get(m.occurrenceYear) ?? [];
      arr.push(m);
      byYear.set(m.occurrenceYear, arr);
    }
    return [...byYear.entries()].sort((a, b) => b[0] - a[0]);
  }, [filteredMatches]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const dateLabel = formatMonthDayIso(date);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel otd-panel" onClick={(ev) => ev.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">×</button>

        <header className="otd-header">
          <button
            type="button"
            className="otd-step"
            onClick={() => setDate((d) => shiftDay(d, -1))}
            aria-label={tr({ zh: '前一天', en: 'Previous day' })}
          >
            <ChevronLeft size={16} />
          </button>
          <h2 className="otd-title">
            <span className="otd-title-main">{tr({ zh: '魔方上的此日', en: 'On This Day' })}</span>
            <span className="otd-title-date">{dateLabel}</span>
          </h2>
          <button
            type="button"
            className="otd-step"
            onClick={() => setDate((d) => shiftDay(d, 1))}
            aria-label={tr({ zh: '后一天', en: 'Next day' })}
          >
            <ChevronRight size={16} />
          </button>
        </header>

        <div className="otd-body">
          {matches && matches.length > 0 && (
            <div className="otd-filters" role="group" aria-label={tr({ zh: '记录筛选', en: 'Record filter' })}>
              {TIER_KEYS.map((k) => {
                const active = activeTiers.has(k);
                return (
                  <button
                    key={k}
                    type="button"
                    className={`otd-filter${active ? ' is-active' : ''}`}
                    onClick={() => toggleTier(k)}
                    aria-pressed={active}
                  >
                    <RecordBadge record={k} />
                    <span className="otd-filter-count">{tierCounts[k]}</span>
                  </button>
                );
              })}
            </div>
          )}

          {error && (
            <div className="otd-error" role="alert">
              {tr({ zh: '数据加载失败：', en: 'Failed to load data: ' })}{error}
            </div>
          )}

          {!matches && !error && (
            <div className="otd-loading"><LoadingIndicator>{tr({ zh: '加载中…', en: 'Loading…' })}</LoadingIndicator></div>
          )}

          {matches && matches.length === 0 && (
            <div className="otd-empty">
              {tr({
                zh: `历年 ${dateLabel} 没有 WCA 比赛举行`,
                en: `No WCA competitions on record for ${dateLabel}`,
              })}
            </div>
          )}

          {matches && matches.length > 0 && filteredMatches && filteredMatches.length === 0 && (
            <div className="otd-empty">
              {tr({ zh: '当前筛选下没有比赛', en: 'No competitions match the current filter' })}
            </div>
          )}

          {grouped && grouped.length > 0 && (
            <div className="otd-summary">
              {filteredMatches!.length === matches!.length
                ? tr({
                    zh: `共 ${matches!.length} 场 WCA 比赛在历年的此日举行`,
                    en: `${matches!.length} WCA competitions across the years`,
                  })
                : tr({
                    zh: `筛选出 ${filteredMatches!.length} / ${matches!.length} 场`,
                    en: `${filteredMatches!.length} of ${matches!.length} comps`,
                  })}
            </div>
          )}

          {grouped && grouped.map(([occurrenceYear, ms]) => {
            const first = ms[0];
            const yearLabel = String(occurrenceYear);
            const relLabel = first.isToday
              ? tr({ zh: '今天', en: 'Today' })
              : first.yearsAgo === 0
                ? tr({ zh: '今年', en: 'This year' })
                : tr({
                    zh: `${first.yearsAgo} 年前`,
                    en: `${first.yearsAgo} ${first.yearsAgo === 1 ? 'year' : 'years'} ago`,
                  });
            return (
              <section key={yearLabel} className="otd-year-block">
                <header className="otd-year-header">
                  <span className="otd-year">{yearLabel}</span>
                  <span className="otd-year-meta">{relLabel}</span>
                  <span className="otd-year-count">
                    {tr({
                      zh: `${ms.length} 场比赛`,
                      en: `${ms.length} ${ms.length === 1 ? 'comp' : 'comps'}`,
                    })}
                  </span>
                </header>
                <ul className="otd-list">
                  {ms.map((m) => (
                    <li key={m.comp.id} className="otd-item">
                      <Flag iso2={m.comp.country} className="otd-flag" />
                      <Link
                        className="otd-comp-name"
                        {...compLinkProps(m.comp.id)}
                      >
                        {/* 分组标题就是年份 —— 比赛名里的年号是重复信息,剥掉 */}
                        {localizeCompName(m.comp.id, m.comp.name, isZh, { date: String(m.occurrenceYear) })}
                      </Link>
                      <span className="otd-meta">
                        <MapPin size={12} className="otd-icon" />
                        <span>{localizeCity(m.comp.city, isZh, m.comp.country)}</span>
                      </span>
                      {m.recordTier && <RecordBadge record={m.recordTier} />}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
