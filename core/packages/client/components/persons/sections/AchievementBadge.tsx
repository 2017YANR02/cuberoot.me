'use client';

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Trophy } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { ClearButton } from '@/components/ClearButton';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import { useT } from '@/hooks/useT';
import { achievementRankingHref, getAchievementRanking, hasAchievementLeaderboard } from '@/lib/achievement-rankings';
import { useAvailableStatIds } from '@/lib/wca-stat-availability';
import { CONTINENT_NAMES, CONTINENT_RECORD_ABBR, type ContinentCode } from '@/lib/continent';
import { EXPLORER_ACHIEVEMENTS, type DisplayExplorerAchievement } from '@/lib/person-achievements';
import { AchievementMedal, ACHIEVEMENT_TITLES, RECORD_ACHIEVEMENT_TIERS, recordAchievementTier, type AchievementKind } from './AchievementMedal';

const FEMALE_TITLES: Partial<Record<AchievementKind, { zh: string; en: string }>> = {
  wr: { zh: '当前女子世界纪录保持者', en: "Current women's world record holder" },
  historicalWR: { zh: '曾获女子世界纪录', en: "Historical women's world record" },
  historicalCR: { zh: '曾获女子洲际纪录', en: "Historical women's continental record" },
  historicalNR: { zh: '曾获女子国家纪录', en: "Historical women's national record" },
};

export function AchievementBadge({ kind, event, name, titleOverride, description, children, recordCount, achievement, female = false, record, hideRanking = false }: {
  kind: AchievementKind; event?: string; name?: string; titleOverride?: { zh: string; en: string }; description?: string; children?: ReactNode; recordCount?: number; achievement?: DisplayExplorerAchievement; female?: boolean; record?: string; hideRanking?: boolean;
}) {
  const t = useT();
  const id = useId();
  const availableStats = useAvailableStatIds();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const keyboard = useRef(false);
  const close = () => { setOpen(false); };
  const continent = (Object.keys(CONTINENT_RECORD_ABBR) as ContinentCode[]).find(c => record === `F${CONTINENT_RECORD_ABBR[c]}`);
  const title = titleOverride
    ?? (female && kind === 'historicalCR' && continent
      ? { zh: `曾获女子${CONTINENT_NAMES[continent].zh}纪录`, en: `Historical women's record for ${CONTINENT_NAMES[continent].en}` }
      : female && FEMALE_TITLES[kind] || ACHIEVEMENT_TITLES[kind]);
  const label = t(title.zh, title.en);
  const tier = kind === 'wr' || kind.startsWith('historical') ? recordAchievementTier(recordCount) : undefined;
  useLayoutEffect(() => {
    if (!open || !panel.current || !trigger.current) return;
    const position = () => {
      const anchor = trigger.current!.getBoundingClientRect();
      const el = panel.current!;
      const height = el.offsetHeight;
      const below = anchor.bottom + 10;
      const top = below + height <= window.innerHeight - 8 ? below : anchor.top - height - 10;
      el.style.left = `${Math.max(8, anchor.left)}px`;
      el.style.top = `${Math.max(8, Math.min(top, window.innerHeight - height - 8))}px`;
    };
    position();
    if (keyboard.current) { panel.current.querySelector<HTMLButtonElement>('button')?.focus(); keyboard.current = false; }
    const scroll = (e: Event) => { if (!panel.current?.contains(e.target as Node)) close(); };
    window.addEventListener('resize', position);
    window.addEventListener('scroll', scroll, true);
    return () => { window.removeEventListener('resize', position); window.removeEventListener('scroll', scroll, true); };
  }, [open]);
  usePanelClamp(open, panel);
  usePopoverDismiss(open, close, panel, trigger);
  return <>
    <button ref={trigger} type="button" className="wp-achievement"
      aria-label={`${name ? `${name} ` : ''}${label}${tier ? ` ×${recordCount} ${t(tier.zh, tier.en)}` : recordCount ? ` ×${recordCount}` : ''}`} aria-expanded={open} aria-controls={open ? id : undefined} aria-haspopup="dialog"
      onClick={e => {
        if (open) { setOpen(false); return; }
        keyboard.current = e.detail === 0;
        setOpen(true);
      }}>
      <AchievementMedal kind={kind} event={event} recordCount={recordCount} achievement={achievement} female={female} record={record} />
      <span className="wp-achievement-label">{label}</span>
    </button>
    {open && createPortal(<div ref={panel} id={id} role="dialog" aria-label={label}
      className={`wp-achievement-card wp-achievement-art-${kind}`} data-af-glass-optics="frosted"
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node) && !trigger.current?.contains(e.relatedTarget as Node)) close(); }}>
      <div className="wp-achievement-card-art">
        <AchievementMedal kind={kind} event={event} recordCount={recordCount} achievement={achievement} female={female} record={record} />
        <div className="wp-achievement-close"><ClearButton variant="standalone" ariaLabel={t('关闭', 'Close')} onClick={() => { close(); trigger.current?.focus(); }} /></div>
      </div>
      <div className="wp-achievement-card-body">
        <div className="wp-achievement-card-head">
          <h3>{label}</h3>
          {(() => {
            if (female) return null;
            if (hideRanking) {
              return (
                <AppLink href="/wca/achievements" prefetch={false} className="btn-secondary wp-achievement-rank-btn">
                  {t('全部徽章', 'All badges')}
                </AppLink>
              );
            }
            const entry = getAchievementRanking(kind);
            const isAvailable = entry?.href ? true : Boolean(entry?.statId && availableStats?.has(entry.statId));
            const href = hasAchievementLeaderboard(kind) && isAvailable ? achievementRankingHref(kind) : undefined;
            if (!href) return null;
            return (
              <AppLink href={href} prefetch={false} className="btn-primary wp-achievement-rank-btn">
                <Trophy size={14} aria-hidden="true" />
                {t('排行榜', 'Rankings')}
              </AppLink>
            );
          })()}
        </div>
        {name && kind !== 'wr' && !kind.startsWith('historical') && <p className="wp-achievement-card-event">{name}</p>}
        {description && <p>{description}</p>}
        {achievement && <div className="wp-achievement-progress">
          <strong>{achievement.record && `${achievement.record} `}{achievement.kind === 'worldPodium' ? t(`历史最好：第 ${achievement.place} 名`, `Best historical finish: ${achievement.place}`)
            : achievement.aggregation === 'best' ? t(`单项最高：${achievement.count}`, `Best in one event: ${achievement.count}`)
              : achievement.aggregation === 'events' ? t(`达标项目：${achievement.count}`, `Qualifying events: ${achievement.count}`)
                : achievement.aggregation === 'sum' ? t(`累计达成：${achievement.count}`, `Total achieved: ${achievement.count}`)
                  : t(`已达成：${achievement.count}`, `Achieved: ${achievement.count}`)}</strong>
          {EXPLORER_ACHIEVEMENTS[achievement.kind].tiers.length > 1 && <ul aria-label={t('徽章等级', 'Badge tiers')}>
            {EXPLORER_ACHIEVEMENTS[achievement.kind].tiers.map(level => <li key={level} data-unlocked={level <= achievement.tier}>{level <= achievement.tier ? '✓ ' : ''}{level}</li>)}
          </ul>}
        </div>}
        {tier && <div className="wp-achievement-progress">
          <strong>{t(`累计获得纪录 ${recordCount} 次`, `${recordCount} records achieved`)}　{t(tier.zh, tier.en)}</strong>
          <ul aria-label={t('纪录等级', 'Record tiers')}>{RECORD_ACHIEVEMENT_TIERS.map(level => <li key={level.count} data-unlocked={level.count <= tier.count}>
            {level.count <= tier.count ? '✓ ' : ''}{t(level.zh, level.en)} {level.count}
          </li>)}</ul>
        </div>}
        {children && <div className="wp-achievement-history">{children}</div>}
      </div>
    </div>, document.body)}
  </>;
}
