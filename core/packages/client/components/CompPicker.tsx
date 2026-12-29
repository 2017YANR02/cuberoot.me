'use client';
// Competition search input — ported from packages/client-vite/src/components/CompPicker.tsx.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Flag } from './Flag';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import { useFlagData } from '@/hooks/useFlagData';
import { competitionSuggestions, loadCompetitionSearch, isCancelledComp, type Comp, type CompetitionSuggestionFilters } from '@/lib/comp-search';
import { localizeCompName } from '@/lib/comp-localize';
import { localizeCity } from '@/lib/city-localize';
import { formatDateRangeIso } from '@/lib/wca-date';
import { ClearButton } from './ClearButton';
import './comp-picker.css';

export interface CompPickerPreset {
  icon?: ReactNode;
  label: string;
  value: string;
}

/** Normalize cubing.com / WCA competition URLs to a bare competition ID. */
export function extractCompIdFromUrl(input: string): string | null {
  const t = input.trim().replace(/×/g, 'x');
  const cubing = t.match(/cubing\.com\/(?:live|competition)\/([A-Za-z0-9_-]+)/i);
  if (cubing) return cubing[1].replace(/-/g, '');
  const wca = t.match(/worldcubeassociation\.org\/competitions\/([A-Za-z0-9_]+)/i);
  if (wca) return wca[1];
  return null;
}

interface Props extends CompetitionSuggestionFilters {
  inputId?: string;
  inputClassName?: string;
  value: string;
  onChange: (val: string) => void;
  onFocus?: () => void;
  onPick: (comp: Comp) => void;
  placeholder?: string;
  ariaLabel?: string;
  isZh?: boolean;
  className?: string;
  disableSuggestions?: boolean;
  presets?: CompPickerPreset[];
  onUrlPaste?: (compId: string) => void;
  /** When set, suggestions are drawn only from this list (e.g. one competitor's
   *  competition history for a given event) instead of the full comp index —
   *  shown immediately on focus (already sorted by the caller), and further
   *  filtered by typed text within this list. Skips loadCompetitionSearch() entirely. */
  restrictComps?: Comp[];
}

/** Shared contents for a search result and the selected competition. */
export function CompPickerSummary({ comp, isZh }: { comp: Comp; isZh: boolean }) {
  return <>
    <Flag iso2={comp.country} />
    <span className="comp-picker-main">
      <span className="comp-picker-name">{localizeCompName(comp.id, comp.name, isZh, { explicitNameZh: comp.name_zh, date: comp.start_date })}</span>
      <span className="comp-picker-meta">
        <span className="comp-picker-id">{comp.id}</span>
        {comp.city ? <>&ensp;{localizeCity(comp.city, isZh, comp.country)}</> : null}
        {' '}{formatDateRangeIso(comp.start_date, comp.end_date)}
      </span>
    </span>
  </>;
}

export function CompPicker({ inputId, inputClassName, value, onChange, onFocus, onPick, placeholder, ariaLabel, isZh, className, disableSuggestions, presets, onUrlPaste, hideFuture, hideNotEnded, hideCancelled, restrictComps }: Props) {
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<Comp[]>([]);
  const [focused, setFocused] = useState(false);
  const namesVersion = useFlagData(open && !disableSuggestions ? 'names' : false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const showDropdown = open && (Boolean(presets?.length) || (!disableSuggestions && results.length > 0));
  usePanelClamp(showDropdown, popupRef, inputRef);

  const displayValue = (() => {
    if (!isZh || focused || !value) return value;
    return localizeCompName('', value, true);
  })();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  useEffect(() => {
    let cancelled = false;
    if (!open || disableSuggestions) { setResults([]); return; }
    const filters = { hideFuture, hideNotEnded, hideCancelled };
    if (restrictComps) {
      setResults(competitionSuggestions(value, restrictComps, filters));
      return;
    }
    if (!value.trim()) { setResults([]); return; }
    void loadCompetitionSearch().then(data => {
      if (cancelled) return;
      setResults(competitionSuggestions(value, data, filters));
    }).catch(() => {
      if (!cancelled) setResults([]);
    });
    return () => { cancelled = true; };
  }, [value, open, disableSuggestions, hideFuture, hideNotEnded, hideCancelled, restrictComps, namesVersion]);

  const handlePick = (c: Comp) => {
    onPick(c);
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className={`comp-picker ${className ?? ''}`.trim()}>
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        className={['comp-picker-input', value ? 'comp-picker-input--with-clear' : '', inputClassName].filter(Boolean).join(' ')}
        value={displayValue}
        onChange={e => {
          const v = e.target.value;
          if (onUrlPaste) {
            const compId = extractCompIdFromUrl(v);
            if (compId) { onUrlPaste(compId); return; }
          }
          onChange(v);
          setOpen(true);
        }}
        onFocus={() => {
          setFocused(true);
          setOpen(true);
          onFocus?.();
          if (!disableSuggestions && !restrictComps) void loadCompetitionSearch().catch(() => {});
        }}
        onBlur={() => { setFocused(false); }}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoComplete="off"
      />
      {value && (
        <ClearButton
          onClick={() => { onChange(''); setOpen(false); }}
          isZh={isZh}
          preserveFocus
        />
      )}
      {showDropdown && (
        <div ref={popupRef} className="comp-picker-popup">
          {presets?.map((p, i) => (
            <button
              key={`preset-${i}`}
              type="button"
              className="comp-picker-item comp-picker-item--preset"
              onClick={() => { onChange(p.value); setOpen(false); }}
            >
              {p.icon && <span className="comp-picker-preset-icon">{p.icon}</span>}
              <span className="comp-picker-main">
                <span className="comp-picker-name">{p.label}</span>
              </span>
            </button>
          ))}
          {!disableSuggestions && results.map(c => {
            const cancelled = isCancelledComp(c);
            return (
              <button
                key={c.id}
                type="button"
                className={`comp-picker-item${cancelled ? ' is-cancelled' : ''}`}
                onClick={() => handlePick(c)}
              >
                <CompPickerSummary comp={c} isZh={!!isZh} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
