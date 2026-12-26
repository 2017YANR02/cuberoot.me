'use client';

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AlgCase, AlgPuzzle } from '@cuberoot/shared/alg';
import { caseKey } from '@cuberoot/shared/practice/trainer-case-key';
import { primaryCaseName, displayZbllToken } from '@cuberoot/shared/recon/alg-case-display';
import { LEVEL2_PICKER_MASK } from '@cuberoot/puzzle-render-core/alg-thumb-plan';
import MoreToggle, { MoreTogglePanel } from '../MoreToggle';
import { groupAlgCases } from './alg-case-groups';
import './case-tree.css';

type Thumbnail = (item: AlgCase, size: number, options?: { oll?: boolean; mask?: string }) => ReactNode;
type Badge = (key: string) => ReactNode;

// CSS-drawn tri-state checkbox (no <input>): a native checkbox can't live inside
// a <button>, and the whole row is the real tap target. iOS Safari only reliably
// fires tap→click on native interactive elements, so the rows below are buttons.
function TriCheckbox({ checked, indeterminate }: { checked: boolean; indeterminate: boolean }) {
  const cls = checked ? ' is-checked' : indeterminate ? ' is-indeterminate' : '';
  return <span className={`trainer-checkbox${cls}`} aria-hidden />;
}

/** Keep visited panels mounted for closing transitions; unopened cases stay lazy. */
function CasePickerPanel({ open, id, children }: { open: boolean; id: string; children: ReactNode }) {
  return <MoreTogglePanel id={id} expanded={open}>{children}</MoreTogglePanel>;
}

export function CaseTreePicker({
  puzzle, set, cases, selected, onChange, badge, painting = false, onPaint, thumbnail, isZh, showSetName = true,
}: {
  puzzle: AlgPuzzle;
  set: string;
  cases: AlgCase[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  isZh: boolean;
  /** Omit a repeated prefix when the host already labels this set. */
  showSetName?: boolean;
  thumbnail: Thumbnail;
  badge?: Badge;
  painting?: boolean;
  onPaint?: (keys: string[]) => void;
}) {
  const tr = (labels: { zh: string; en: string }) => isZh ? labels.zh : labels.en;
  const { tops, hasSubLevel } = useMemo(() => {
    return groupAlgCases(cases);
  }, [cases]);

  const pickerId = useId();
  const groupsRef = useRef<HTMLDivElement>(null);
  const [columnCount, setColumnCount] = useState(1);
  useEffect(() => {
    const element = groupsRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      // Allow for the thumbnail, count and a readable label at the host's text size.
      const style = getComputedStyle(element);
      const gap = parseFloat(style.columnGap) || 0;
      const minWidth = Math.max(250, 18 * (parseFloat(style.fontSize) || 14));
      const count = Math.floor((entry.contentRect.width + gap) / (minWidth + gap));
      setColumnCount(Math.max(1, Math.min(4, count)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const columns = tops.some(top => !top.label) ? 1 : columnCount;
  const [expanded, setExpanded] = useState<string | null>(null);
  const [expandedSub, setExpandedSub] = useState<string | null>(null);
  const toggleTop = (label: string) => {
    setExpanded(prev => prev === label ? null : label);
    setExpandedSub(null);
  };
  const toggleSub = (key: string) => setExpandedSub(prev => prev === key ? null : key);


  const totalSelected = cases.filter(c => selected.has(caseKey(c))).length;
  const allSelected = cases.length > 0 && totalSelected === cases.length;
  const noneSelected = totalSelected === 0;
  const toggleAll = () => {
    if (painting) { onPaint!(cases.map(caseKey)); return; }
    const next = new Set(selected);
    if (allSelected) {
      for (const c of cases) next.delete(caseKey(c));
    } else {
      for (const c of cases) next.add(caseKey(c));
    }
    onChange(next);
  };

  const toggleBulk = (bulk: AlgCase[]) => {
    if (painting) { onPaint!(bulk.map(caseKey)); return; }
    const allOn = bulk.every(c => selected.has(caseKey(c)));
    const next = new Set(selected);
    if (allOn) {
      for (const c of bulk) next.delete(caseKey(c));
    } else {
      for (const c of bulk) next.add(caseKey(c));
    }
    onChange(next);
  };

  return (
    <div className={`trainer-set-block${painting ? ' is-painting' : ''}`}>
      <button type="button" className="trainer-set-header" onClick={toggleAll} aria-pressed={allSelected ? true : noneSelected ? false : 'mixed'}>
        <TriCheckbox checked={allSelected} indeterminate={!allSelected && !noneSelected} />
        <span>{tr({ zh: '全选', en: 'Select all'
        })}</span>
        <span style={{ color: 'var(--muted-foreground)' }}>
          ({totalSelected}/{cases.length})
        </span>
      </button>

      <div ref={groupsRef} className="trainer-top-groups" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {Array.from({ length: columns }, (_, column) => (
      <div className="trainer-picker-column" key={column}>
      {tops.filter((_, index) => index % columns === column).map(top => {
        const topIndex = tops.indexOf(top);
        const isExpanded = !top.label || expanded === top.label;
        const panelId = `${pickerId}-top-${topIndex}`;
        const topSelectedCount = top.allCases.filter(c => selected.has(caseKey(c))).length;
        const topAll = topSelectedCount === top.allCases.length && top.allCases.length > 0;
        const topNone = topSelectedCount === 0;
        return (
          <div className={`trainer-subgroup${!top.label ? ' is-ungrouped' : ''}${isExpanded ? ' is-expanded' : ''}`} key={top.label || '_root'}>
            {top.label && (
              <div className="trainer-subgroup-header" onClick={() => toggleTop(top.label)}>
                <button
                  type="button"
                  className="trainer-bulk-toggle"
                  aria-label={`${tr({ zh: '选择', en: 'Select' })} ${top.label}`}
                  aria-pressed={topAll ? true : topNone ? false : 'mixed'}
                  onClick={e => { e.stopPropagation(); toggleBulk(top.allCases); }}
                >
                  <TriCheckbox checked={topAll} indeterminate={!topAll && !topNone} />
                </button>
                <MoreToggle
                  type="button"
                  className="trainer-group-expand"
                  expanded={isExpanded}
                  aria-controls={panelId}
                  aria-label={`${tr({ zh: '展开或收起', en: 'Toggle' })} ${top.label}`}
                  onClick={(e) => { e.stopPropagation(); toggleTop(top.label); }}
                >
                  {thumbnail(top.sample, 44, { oll: hasSubLevel && puzzle === '3x3' })}
                  <span className="trainer-group-name">{showSetName && `${set.toUpperCase()} `}{set === 'zbll' ? displayZbllToken(top.label) : top.label}</span>
                  <span className="trainer-group-count">
                    ({topSelectedCount}/{top.allCases.length})
                  </span>

                </MoreToggle>
              </div>
            )}

            <CasePickerPanel open={isExpanded} id={panelId}>
              {hasSubLevel ? (
                <div className="trainer-sub-subgroup-row">
                  {Array.from(top.subs.entries()).map(([subLabel, subCases], subIndex) => {
                    const subKey = `${top.label}/${subLabel}`;
                    const subExpanded = !subLabel || expandedSub === subKey;
                    const subPanelId = `${panelId}-sub-${subIndex}`;
                    const subSelectedCount = subCases.filter(c => selected.has(caseKey(c))).length;
                    const subAll = subSelectedCount === subCases.length;
                    const subNone = subSelectedCount === 0;
                    const pickerMask = puzzle === '3x3' ? LEVEL2_PICKER_MASK[set] : undefined;
                    return (
                      <div
                        className={`trainer-sub-subgroup${subExpanded ? ' is-expanded' : ''}`}
                        key={subLabel || '_sub_root'}
                      >
                        {subLabel && (
                          <div className="trainer-sub-subgroup-header" onClick={() => toggleSub(subKey)}>
                            <button
                              type="button"
                              className="trainer-bulk-toggle"
                              aria-label={`${tr({ zh: '选择', en: 'Select' })} ${subLabel}`}
                              aria-pressed={subAll ? true : subNone ? false : 'mixed'}
                              onClick={e => { e.stopPropagation(); toggleBulk(subCases); }}
                            >
                              <TriCheckbox checked={subAll} indeterminate={!subAll && !subNone} />
                            </button>
                            <MoreToggle
                              type="button"
                              className="trainer-group-expand"
                              expanded={subExpanded}
                              aria-controls={subPanelId}
                              aria-label={`${tr({ zh: '展开或收起', en: 'Toggle' })} ${subLabel}`}
                              onClick={(e) => { e.stopPropagation(); toggleSub(subKey); }}
                            >
                              {thumbnail(subCases[0], 36, { mask: pickerMask })}
                              <span className="trainer-group-name">{set === 'zbll' ? displayZbllToken(subLabel) : subLabel}</span>
                              <span className="trainer-group-count">
                                ({subSelectedCount}/{subCases.length})
                              </span>

                            </MoreToggle>
                          </div>
                        )}
                        <CasePickerPanel open={subExpanded} id={subPanelId}>
                          <div className="trainer-case-grid">
                            <CaseGrid cases={subCases} puzzle={puzzle} set={set} selected={selected} onChange={onChange}
                              thumbnail={thumbnail} badge={badge} painting={painting} onPaint={onPaint} />
                          </div>
                        </CasePickerPanel>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="trainer-case-grid">
                  <CaseGrid cases={top.allCases} puzzle={puzzle} set={set} selected={selected} onChange={onChange}
                    thumbnail={thumbnail} badge={badge} painting={painting} onPaint={onPaint} />
                </div>
              )}
            </CasePickerPanel>
          </div>
        );
      })}
      </div>
      ))}
      </div>
    </div>
  );
}

// A single LSLL group can contain tens of thousands of cases. Keep selection
// over the full group and mount only the next rows as the user scrolls.
function CaseGrid({ cases, ...props }: Omit<React.ComponentProps<typeof CaseCell>, 'c'> & { cases: AlgCase[] }) {
  const [limit, setLimit] = useState(96);
  const sentinel = useRef<HTMLDivElement>(null);
  const more = props.set === 'lsll' && cases.length > limit && typeof IntersectionObserver !== 'undefined';
  useEffect(() => {
    if (!more || !sentinel.current) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) setLimit(n => n + 96);
    }, { rootMargin: '400px' });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [limit, more]);
  return <>
    {(more ? cases.slice(0, limit) : cases).map(c => <CaseCell key={caseKey(c)} c={c} {...props} />)}
    {more && <div ref={sentinel} aria-hidden />}
  </>;
}

function CaseCell({
  c, puzzle, set, selected, onChange, thumbnail, badge, painting, onPaint,
}: {
  c: AlgCase;
  puzzle: AlgPuzzle;
  set: string;
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  thumbnail: Thumbnail;
  badge?: Badge;
  painting?: boolean;
  onPaint?: (keys: string[]) => void;
}) {
  const k = caseKey(c);
  const isOn = selected.has(k);
  const toggle = () => {
    if (painting && onPaint) { onPaint([k]); return; }
    const next = new Set(selected);
    if (isOn) next.delete(k); else next.add(k);
    onChange(next);
  };
  return (
    <button type="button" className={`trainer-case-cell${isOn ? ' is-selected' : ''}`}
      aria-pressed={isOn} onClick={toggle}>
      <span className="trainer-case-cell-thumb">
        {thumbnail(c, 64)}
        {badge?.(k)}
      </span>
      <span className="trainer-case-cell-name">{primaryCaseName(puzzle, set, c)}</span>
    </button>
  );
}
