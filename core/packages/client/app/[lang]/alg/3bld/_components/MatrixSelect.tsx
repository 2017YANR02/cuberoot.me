'use client';

// 24-letter checkbox matrix popup for picking 2C2C / 2E2E target codes.
// Keep physical sticker IDs stable when the displayed alphabet changes.

import { useEffect, useMemo, type JSX } from 'react';
import { CheckCheck, Eraser } from '@app-foundation/icons/lucide';
import { fromChichu } from '../_lib/blddb';
import type { SchemeId } from '../_lib/scheme-presets';
import { globalState } from '../_lib/lettering';
import { tr } from '@/i18n/tr';

interface MatrixSelectProps {
  pieceType: 'corner' | 'edge';
  scheme: SchemeId;
  value: string[];
  onChange: (next: string[]) => void;
}

// Corner codes = the 24 uppercase corner-sticker letters (globalState[0..23]).
// Edge codes = the 24 edge-sticker letters uppercased (globalState[24..47]).
function lettersFor(pieceType: 'corner' | 'edge'): string[] {
  const raw = pieceType === 'corner' ? globalState.slice(0, 24) : globalState.slice(24, 48);
  return raw.toUpperCase().split('');
}

export function MatrixSelect({ pieceType, scheme, value, onChange }: MatrixSelectProps): JSX.Element {
  const letters = useMemo(() => lettersFor(pieceType), [pieceType]);
  const selected = useMemo(() => new Set(value), [value]);

  // Drop any stale selections that aren't valid for the current piece type.
  useEffect(() => {
    const valid = value.filter((l) => letters.includes(l));
    if (valid.length !== value.length) onChange(valid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pieceType]);

  const toggle = (letter: string) => {
    const next = new Set(selected);
    if (next.has(letter)) next.delete(letter);
    else next.add(letter);
    // keep emitted order aligned to the matrix order
    onChange(letters.filter((l) => next.has(l)));
  };

  const selectAll = () => onChange([...letters]);
  const clearAll = () => onChange([]);

  // corner = 3 cols x 8 rows; edge = 4 cols x 6 rows (mirrors upstream grids).
  const cols = pieceType === 'corner' ? 3 : 4;

  return (
    <div className="bld-matrix">
      <div className="bld-matrix-actions">
        <button type="button" className="bld-btn bld-btn-ghost" onClick={selectAll}>
          <CheckCheck size={15} />
          {tr({ zh: '全选', en: 'Select all'
        })}
        </button>
        <button type="button" className="bld-btn bld-btn-ghost" onClick={clearAll}>
          <Eraser size={15} />
          {tr({ zh: '清空', en: 'Clear' })}
        </button>
      </div>
      <div className="bld-matrix-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {letters.map((letter) => {
          const on = selected.has(letter);
          return (
            <label key={letter} className={`bld-matrix-cell${on ? ' is-on' : ''}`}>
              {/* allow-checkbox: 24 字母多选网格(2C2C/2E2E 目标编码),非布尔开关 */}
              <input
                type="checkbox"
                checked={on}
                onChange={() => toggle(letter)}
              />
              <span>{fromChichu(letter, pieceType, scheme)}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
