'use client';

import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { RecognitionFigure } from './RecognitionFigure';
import MoreToggle from './MoreToggle';
import { tr } from './messages';
import { keyToCase } from './pll-helpers';
import type { RecognizeSet } from './recognize-sets';
import styles from './RecognizeTrainer.module.css';

// Use the same answer mapping and order as the answer keyboard. A case name can
// itself contain slashes, so decode only the final orientation separator.
function scopeCatalog(recog: RecognizeSet) {
  const keys = recog.allKeys();
  const byAnswer = new Map<string, string[]>();
  for (const key of keys) {
    const { name } = keyToCase(key, '', 0, 'w');
    const answer = recog.scopeGroup?.(name) ?? recog.answerFor?.(name) ?? name;
    const group = byAnswer.get(answer) ?? [];
    group.push(key);
    byAnswer.set(answer, group);
  }
  const groups = recog.scopeGroup
    ? Array.from(byAnswer, ([label, keys]) => ({ value: label, label, keys }))
    : recog.buttons().map(({ value, label, sub }) => ({
      value, label: sub ? `${label} (${sub})` : label, keys: byAnswer.get(value) ?? [],
    })).filter(group => group.keys.length);
  return { keys, groups };
}

export function RecognitionScope({ recog, selectedKeys, onCancel, onApply }: {
  recog: RecognizeSet; selectedKeys: string[] | null; onCancel(): void; onApply(keys: string[]): void;
}) {
  const { keys, groups } = useMemo(() => scopeCatalog(recog), [recog]);
  const [selected, setSelected] = useState(() => {
    const saved = new Set(selectedKeys);
    return new Set(selectedKeys ? keys.filter(key => saved.has(key)) : keys);
  });
  const [expanded, setExpanded] = useState<string | null>(null);
  const activeGroup = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // Closing a long 1LLL group above the next one can move its header off screen.
    activeGroup.current?.scrollIntoView?.({ block: 'nearest' });
  }, [expanded]);
  const directions = recog.id === 'pll';
  const grouped = !directions && groups.some(group => group.keys.length > 1);
  const toggle = (items: string[]) => {
    const next = new Set(selected);
    const remove = items.every(key => next.has(key));
    for (const key of items) {
      if (remove) next.delete(key);
      else next.add(key);
    }
    setSelected(next);
  };
  const preview = (key: string, size: number) => {
    const image = recog.image(keyToCase(key, '', 0, 'w'), true);
    return <span className={styles.scopeThumb}><RecognitionFigure image={image} alt="" size={size} lazy /></span>;
  };
  const item = (key: string, index: number) => {
    const { name } = keyToCase(key, '', 0, 'w');
    const label = directions ? tr({ zh: `方向 ${index + 1}`, en: `View ${index + 1}` }) : recog.label(name);
    return (
      <button key={key} type="button" className={styles.scopeDirection} aria-pressed={selected.has(key)}
        aria-label={directions ? `${name} ${label}` : label} onClick={() => toggle([key])}>
        {preview(key, 64)}
        <span className={styles.scopeLabel}>
          {selected.has(key) && <Check size={13} strokeWidth={2.5} aria-hidden />}
          {label}
        </span>
      </button>
    );
  };
  const count = selected.size;
  const limit = recog.roundLimit;
  const summary = directions
    ? tr({ zh: `已选 ${count} 个方向`, en: count === 1 ? '1 orientation selected' : `${count} orientations selected` })
    : tr({ zh: `已选 ${count} 个情况`, en: count === 1 ? '1 case selected' : `${count} cases selected` });

  return (
    <section className={styles.scope} aria-labelledby="recognition-scope-title" data-no-timer>
      <header className={styles.scopeHeader}>
        <div className={styles.scopeTitle}>
          <h2 id="recognition-scope-title">{tr({ zh: '训练范围', en: 'Training scope' })}</h2>
          <span role="status">{!count ? (directions
            ? tr({ zh: '至少选择一个方向', en: 'Select at least one orientation' })
            : tr({ zh: '至少选择一个情况', en: 'Select at least one case' }))
            : limit && count > limit
              ? tr({ zh: `${summary}，每轮抽 ${limit} 题`, en: `${summary}, ${limit} per round` })
              : summary}</span>
        </div>
        <div className={styles.scopeActions}>
          <button type="button" className="btn-secondary" onClick={() => setSelected(new Set(keys))}>
            {tr({ zh: '全选', en: 'Select all' })}
          </button>
          <button type="button" className={styles.clear} onClick={() => setSelected(new Set())}>
            {tr({ zh: '清空', en: 'Clear' })}
          </button>
        </div>
      </header>
      {directions || grouped ? (
        <div className={directions ? styles.scopeGroups : styles.scopeBanks}>
          {groups.map(({ value, label, keys: members }) => {
            const total = members.length;
            const checked = members.filter(key => selected.has(key)).length;
            const open = expanded === value;
            return (
              <Fragment key={value}>
                <div className={styles.scopeGroup} role="group" aria-label={label} ref={open ? activeGroup : null}>
                  <button type="button" className={styles.scopeCase}
                    aria-pressed={checked === total ? true : checked ? 'mixed' : false}
                    aria-label={directions
                      ? tr({ zh: `${label} 全部方向`, en: `All ${label} orientations` })
                      : tr({ zh: `${label} 全部情况`, en: `All ${label} cases` })}
                    onClick={() => toggle(members)}>
                    {grouped && preview(members[0], 48)}
                    <strong>{label}</strong><span>{checked}/{total}</span>
                  </button>
                  {directions ? <div className={styles.scopeDirections}>{members.map(item)}</div> : (
                    <MoreToggle expanded={open} onToggle={() => setExpanded(open ? null : value)}
                      aria-label={tr({ zh: `${label} 组内情况`, en: `Cases in ${label}` })} />
                  )}
                </div>
                {open && <div className={styles.scopeItems} role="group" aria-label={label}>{members.map(item)}</div>}
              </Fragment>
            );
          })}
        </div>
      ) : (
        <div className={styles.scopeItems}>{keys.map(item)}</div>
      )}
      <div className={styles.scopeFooter} data-site-surface="popover">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          {tr({ zh: '取消', en: 'Cancel' })}
        </button>
        <button type="button" className="btn-primary" disabled={!count} onClick={() => onApply([...selected])}>
          {tr({ zh: '应用并重新开始', en: 'Apply and restart' })}
        </button>
      </div>
    </section>
  );
}
