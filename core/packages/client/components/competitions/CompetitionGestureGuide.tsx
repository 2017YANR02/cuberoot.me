'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { usePopoverDismiss } from '@cuberoot/timer-ui';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { useOwnerKey } from '@/lib/auth-store';
import { persistItem } from '@/lib/safe-storage';
import { COMPETITION_REPLAY_FORWARD, COMPETITION_REPLAY_REVERSE } from './competition-intermission-gesture';

export function CompetitionGestureGuide({ enabled, autoExpand = false, weekly = false }: {
  enabled: boolean; autoExpand?: boolean; weekly?: boolean;
}) {
  const t = useT();
  const owner = useOwnerKey();
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const key = owner && !weekly ? `cuberoot:competition:gesture-guide:v2:competition:${owner}` : null;
  const [view, setView] = useState<{ key: string; expanded: boolean | null } | null>(null);
  const [weeklyOpen, setWeeklyOpen] = useState(false);
  usePopoverDismiss(weeklyOpen && enabled, () => setWeeklyOpen(false), panel, trigger);

  useEffect(() => {
    if (!key) return;
    let hasRead = false;
    try {
      hasRead = localStorage.getItem(key) === '1';
    } catch { /* The guide still works when storage is unavailable. */ }
    setView({ key, expanded: hasRead ? false : null });
  }, [key]);

  if (!enabled || (!weekly && (!key || view?.key !== key))) return null;
  const expanded = weekly ? weeklyOpen : view?.expanded ?? autoExpand;
  return <div className="competition-gesture-guide" data-weekly={weekly || undefined}>
    <MoreToggle ref={trigger} className="competition-gesture-toggle" aria-controls={panelId} expanded={expanded} onToggle={() => {
      if (weekly) {
        setWeeklyOpen(open => !open);
        return;
      }
      if (!key) return;
      if (expanded) persistItem(key, '1');
      setView({ key, expanded: !expanded });
    }}>{t('手势说明', 'Cube gestures')}</MoreToggle>
    <MoreTogglePanel ref={panel} id={panelId} expanded={expanded} animate={!weekly}>
      <dl className="competition-gesture-list" data-site-surface={weekly ? 'popover' : undefined}>
        <dt>{t('查看复盘', 'Open replay')}</dt>
        <dd>
          <div className="competition-gesture-sequence">
            <code>{COMPETITION_REPLAY_FORWARD}</code>
            <span className="sr-only">{t('再做', 'then')}</span>
            <ArrowRight size={12} aria-hidden="true" />
            <code>{COMPETITION_REPLAY_REVERSE}</code>
          </div>
          <p>{t('复原后任选朝向，按顺序转完会回到复原状态。',
            'After a solve, use any grip. The full sequence returns the cube to its solved state.')}</p>
        </dd>
        <dt>{weekly ? t('开始下一把', 'Next scramble') : t('擂台赛下一把', 'Next Weekly Arena solve')}</dt>
        <dd>
          <p>{t('复原后把任意一面转 90° 再转回来，即可跳过等待。',
            'With the cube solved, turn any face 90° and back to skip the wait.')}</p>
        </dd>
      </dl>
    </MoreTogglePanel>
  </div>;
}
