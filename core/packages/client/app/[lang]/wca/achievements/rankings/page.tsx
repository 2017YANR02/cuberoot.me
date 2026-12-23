'use client';

import { Suspense, useEffect, useRef } from 'react';
import { useQueryStates, parseAsString } from 'nuqs';
import { ExternalLink } from '@app-foundation/icons/lucide';
import PageHeading from '@/components/PageHeading';
import AppLink from '@/components/AppLink';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { AchievementMedal, type AchievementKind } from '@/components/persons/sections/AchievementMedal';
import { WcaStatView } from '@/components/wca-stats/WcaStatView';
import { useT } from '@/hooks/useT';
import {
  ACHIEVEMENT_RANKINGS,
  RANKING_CATEGORIES,
  achievementRankingMeta,
  getAchievementRanking,
} from '@/lib/achievement-rankings';
import './rankings.css';

const DEFAULT_BADGE: AchievementKind = 'traveler';

function RankingsInner() {
  const t = useT();
  const [query, setQuery] = useQueryStates(
    { badge: parseAsString },
    { history: 'replace', scroll: false },
  );
  const requested = query.badge as AchievementKind | null;
  const activeEntry = (requested && getAchievementRanking(requested)) || getAchievementRanking(DEFAULT_BADGE)!;
  const meta = achievementRankingMeta(activeEntry.kind);
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const active = strip.querySelector<HTMLElement>('.wca-rank-chip.is-active');
    const row = active?.parentElement;
    if (!active || !row || row.scrollWidth <= row.clientWidth) return;
    const ar = active.getBoundingClientRect();
    const sr = row.getBoundingClientRect();
    const delta = (ar.left + ar.width / 2) - (sr.left + sr.width / 2);
    if (Math.abs(delta) > 1) {
      row.scrollTo({ left: row.scrollLeft + delta, behavior: 'smooth' });
    }
  }, [activeEntry.kind]);

  const selectBadge = (kind: AchievementKind) => {
    void setQuery({ badge: kind });
  };

  return (
    <main className="wca-rank-page">
      <header className="wca-rank-header">
        <PageHeading backHref="/wca">{t('徽章排行榜', 'Badge rankings')}</PageHeading>
        <p className="wca-rank-lead">
          {t(
            '选择任意荣誉徽章，查看对应成就的全站选手排行。',
            'Select any achievement badge to explore worldwide competitor rankings for that milestone.',
          )}
        </p>
        <div className="wca-rank-header-actions">
          <AppLink href="/wca/achievements" prefetch={false} className="btn-secondary wca-rank-pill">
            {t('全部徽章说明', 'Badge catalog')}
          </AppLink>
        </div>
      </header>

      <nav className="wca-rank-selector" aria-label={t('选择荣誉徽章', 'Select an achievement badge')} ref={stripRef}>
        {RANKING_CATEGORIES.map(category => {
          const items = ACHIEVEMENT_RANKINGS.filter(item => item.category === category.key);
          return (
            <div className="wca-rank-group" key={category.key}>
              <span className="wca-rank-group-label">{t(category.zh, category.en)}</span>
              <div className="wca-rank-chips">
                {items.map(item => {
                  const info = achievementRankingMeta(item.kind);
                  const active = item.kind === activeEntry.kind;
                  const unranked = item.category === 'unranked';
                  return (
                    <button
                      key={item.kind}
                      type="button"
                      className={`wca-rank-chip${active ? ' is-active' : ''}${unranked ? ' is-unranked' : ''}`}
                      aria-pressed={active}
                      onClick={() => selectBadge(item.kind)}
                    >
                      <AchievementMedal kind={item.kind} />
                      <span>{t(info.title.zh, info.title.en)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <section className="wca-rank-spotlight" data-site-surface="panel" aria-live="polite">
        <div className="wca-rank-spotlight-medal">
          <AchievementMedal kind={activeEntry.kind} />
        </div>
        <div className="wca-rank-spotlight-copy">
          <h2>{t(meta.title.zh, meta.title.en)}</h2>
          {meta.description && <p>{t(meta.description.zh, meta.description.en)}</p>}
          {meta.tiers && meta.tiers.length > 1 && (
            <div className="wca-rank-tiers" aria-label={t('徽章等级', 'Badge tiers')}>
              <span className="wca-rank-tiers-label">{t('等级阈值', 'Tiers')}</span>
              {meta.tiers.map(level => (
                <span key={level} className="wca-rank-tier-chip">{level}</span>
              ))}
            </div>
          )}
        </div>
        <div className="wca-rank-spotlight-actions">
          {activeEntry.statId && (
            <AppLink href={`/wca/${activeEntry.statId}`} prefetch={false} className="btn-secondary wca-rank-pill">
              {t('完整统计页', 'Full stat page')}
              <ExternalLink size={14} aria-hidden="true" />
            </AppLink>
          )}
          {activeEntry.href && (
            <AppLink href={activeEntry.href} prefetch={false} className="btn-primary wca-rank-pill">
              {t('打开完整榜单', 'Open full ranking')}
              <ExternalLink size={14} aria-hidden="true" />
            </AppLink>
          )}
        </div>
      </section>

      <section className="wca-rank-board">
        {activeEntry.statId ? (
          <WcaStatView
            key={activeEntry.statId}
            statId={activeEntry.statId}
            headerMode="none"
            urlScope="s"
          />
        ) : activeEntry.href ? (
          <div className="wca-rank-notice" data-site-surface="panel">
            <p>
              {t(
                '该徽章对应独立交互榜单，支持按项目、地区或条件筛选。',
                'This badge links to a dedicated interactive ranking with event, region and filter controls.',
              )}
            </p>
            <AppLink href={activeEntry.href} prefetch={false} className="btn-primary wca-rank-pill">
              {t('前往查看榜单', 'View leaderboard')}
              <ExternalLink size={14} aria-hidden="true" />
            </AppLink>
          </div>
        ) : (
          <div className="wca-rank-notice" data-site-surface="panel">
            <p>
              {t(
                '该徽章暂无全站汇总榜单，目前仅在选手主页根据正式比赛记录实时计算。',
                'This badge does not have a global leaderboard yet. It is currently computed on individual person profiles.',
              )}
            </p>
            <AppLink href="/wca/achievements" prefetch={false} className="btn-secondary wca-rank-pill">
              {t('查看规则说明', 'View rules')}
            </AppLink>
          </div>
        )}
      </section>
    </main>
  );
}

export default function BadgeRankingsPage() {
  return (
    <Suspense fallback={<main className="wca-rank-page"><ContentSkeleton variant="table" /></main>}>
      <RankingsInner />
    </Suspense>
  );
}
