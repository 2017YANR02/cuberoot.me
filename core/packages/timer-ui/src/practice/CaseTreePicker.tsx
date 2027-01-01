'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { AlgCase, AlgPuzzle } from '@cuberoot/shared/alg';
import { caseKey } from '@cuberoot/shared/practice/trainer-case-key';
import { primaryCaseName, displayZbllToken } from '@cuberoot/shared/recon/alg-case-display';
import { LEVEL2_PICKER_MASK } from '@cuberoot/puzzle-render-core/alg-thumb-plan';
import { type caseGroupView, toggleCaseKeys } from './alg-case-groups';
import { tr } from './messages';
import './case-tree.css';

type Thumbnail = (item: AlgCase, size: number, options?: { oll?: boolean; mask?: string }) => ReactNode;
type Badge = (key: string) => ReactNode;

type GroupTab = { label: string; sample: AlgCase };

function GroupTabs({ items, active, onChoose, name, preview, secondary = false }: {
  items: GroupTab[];
  active: string;
  onChoose: (label: string) => void;
  name: (label: string) => string;
  preview: (item: AlgCase) => ReactNode;
  secondary?: boolean;
}) {
  if (items.length < 2) return null;
  const longNames = items.some(item => name(item.label).length > 4);
  return (
    <div className={`trainer-group-tabs${secondary ? ' is-secondary' : ''}${longNames ? ' has-long-names' : ''}`}
      role="group" aria-label={secondary ? tr({ zh: '小组', en: 'Subgroup' }) : tr({ zh: '分组', en: 'Group' })}
      style={{ '--group-count': Math.min(items.length, 7) } as React.CSSProperties}>
      {items.map(({ label, sample }) => (
        <button type="button" key={label} aria-pressed={label === active} onClick={() => onChoose(label)}>
          <span className="trainer-group-thumb" aria-hidden>{preview(sample)}</span>
          <span>{name(label)}</span>
        </button>
      ))}
    </div>
  );
}

export function CaseTreePicker({
  puzzle, set, groups, onTopChange, selected, onChange, badge, legend, painting = false, onPaint, paintLabel, thumbnail,
}: {
  puzzle: AlgPuzzle;
  set: string;
  groups: ReturnType<typeof caseGroupView>;
  onTopChange: (label: string) => void;
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  thumbnail: Thumbnail;
  badge?: Badge;
  legend?: ReactNode;
  painting?: boolean;
  onPaint?: (keys: string[]) => void;
  paintLabel?: (keys: string[]) => string;
}) {
  const { tops, hasSubLevel, active } = groups;
  const [sub, setSub] = useState<{ top: string; label: string }>();
  if (!active) return null;
  const subs = Array.from(active.subs, ([label, cases]) => ({ label, cases, sample: cases[0] }));
  const current = subs.find(item => sub?.top === active.label && item.label === sub.label) ?? subs[0];
  const keys = current.cases.map(caseKey);
  const count = keys.filter(key => selected.has(key)).length;
  const name = (label: string) => !label ? tr({ zh: '其他', en: 'Other' })
    : set === 'zbll' ? displayZbllToken(label) : label;
  const title = subs.length > 1 ? current.label : current.label || active.label;
  const groupName = title || subs.length > 1 || tops.length > 1 ? name(title) : set.toUpperCase();
  const toggle = () => {
    if (painting && onPaint) onPaint(keys);
    else onChange(toggleCaseKeys(selected, keys));
  };

  return (
    <div className={`trainer-set-block${painting ? ' is-painting' : ''}`}>
      <GroupTabs items={tops} active={active.label} onChoose={onTopChange} name={name}
        preview={item => thumbnail(item, 52, { oll: hasSubLevel && puzzle === '3x3' })} />
      <GroupTabs items={subs} active={current.label} name={name} secondary
        onChoose={label => setSub({ top: active.label, label })}
        preview={item => thumbnail(item, 44, { mask: puzzle === '3x3' ? LEVEL2_PICKER_MASK[set] : undefined })} />
      <div className="trainer-group-summary">
        <strong>{groupName}</strong>
        <span>{count} / {keys.length}</span>
        {legend}
        <button type="button" onClick={toggle}>
          {painting ? paintLabel?.(keys) ?? tr({ zh: '标记本组', en: 'Mark group' })
            : count === keys.length ? tr({ zh: '取消全选', en: 'Deselect all' })
            : tr({ zh: '全选本组', en: 'Select group' })}
        </button>
      </div>
      <div className="trainer-case-grid">
        <CaseGrid key={JSON.stringify([active.label, current.label])} cases={current.cases}
          puzzle={puzzle} set={set} selected={selected} onChange={onChange}
          thumbnail={thumbnail} badge={badge} painting={painting} onPaint={onPaint} />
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
    onChange(toggleCaseKeys(selected, [k]));
  };
  return (
    <button type="button" className={`trainer-case-cell${isOn ? ' is-selected' : ''}`}
      aria-pressed={isOn} onClick={toggle}>
      <span className="trainer-case-cell-thumb">
        {thumbnail(c, 88)}
        {badge?.(k)}
      </span>
      <span className="trainer-case-cell-name">{primaryCaseName(puzzle, set, c)}</span>
    </button>
  );
}
