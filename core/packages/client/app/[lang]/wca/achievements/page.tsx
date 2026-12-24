'use client';

import PageHeading from '@/components/PageHeading';
import AppLink from '@/components/AppLink';
import { RECORD_ACHIEVEMENT_TIERS, type AchievementKind } from '@/components/persons/sections/AchievementMedal';
import { AchievementBadge } from '@/components/persons/sections/AchievementBadge';
import { useT } from '@/hooks/useT';
import {
  ACHIEVEMENT_RANKINGS,
  RANKING_CATEGORIES,
  achievementRankingMeta,
  getAchievementRanking,
} from '@/lib/achievement-rankings';
import { useAvailableStatIds } from '@/lib/wca-stat-availability';
import './achievements.css';

const CATEGORY_LABELS = {
  journey: { zh: '旅程与参赛', en: 'Travel & attendance' },
  podium: { zh: '领奖台与冠军', en: 'Podiums & champions' },
  records: { zh: '纪录与突破', en: 'Records & streaks' },
  unranked: { zh: '特殊成就', en: 'Special milestones' },
} as const;

export default function AchievementsPage() {
  const t = useT();
  const availableStats = useAvailableStatIds();
  const isPendingStat = (kind: AchievementKind) => {
    const entry = getAchievementRanking(kind);
    return Boolean(entry?.statId && availableStats && !availableStats.has(entry.statId));
  };

  const coreDescriptions: Partial<Record<AchievementKind, string>> = {
    personalMember: t('CubeRoot 有效个人 Pro 的专属徽章，采用 CubeRoot 原版标志。遵循 Pro 公开展示设置，到期后移除。', 'An exclusive badge for active individual CubeRoot Pro members, featuring the original CubeRoot mark. Respects public Pro visibility and is removed after expiry.'),
    enterpriseMember: t('CubeRoot 有效企业 Pro 的专属徽章，采用 CubeRoot 原版标志。遵循 Pro 公开展示设置，到期后移除。', 'An exclusive badge for active enterprise CubeRoot Pro members, featuring the original CubeRoot mark. Respects public Pro visibility and is removed after expiry.'),
    champion: t('在 WCA 世锦赛中获得过至少一个项目的冠军。不同年份、不同项目合并为一枚徽章，点击可查看项目明细。', 'Win at least one event at a WCA World Championship. Titles across years and events share one badge; click it to see the events.'),
    wr: t('在现役 WCA 项目中，当前单次或平均世界排名为第一，包括并列第一。多个项目合并为一枚徽章，明细区分单次和平均；排名更新后不再保持纪录时，徽章随之移除。', 'Currently rank first, including ties, in single or average for an active WCA event. One badge groups all qualifying events and distinguishes singles from averages. It disappears when updated rankings no longer qualify.'),
    gold: t('满足大满贯条件，且同一项目在世锦赛、洲际赛、国家赛都获得过冠军。以更亮的金色徽章替代该项目的普通大满贯徽章。“金牌大满贯”是本站用于区分这一条件的名称。', 'Meet the Grand Slam conditions with first place in all three championship levels in the same event. A brighter gold medal replaces that event’s regular Grand Slam badge. “Gold Medal Grand Slam” is CubeRoot’s name for this distinction.'),
    historicalWR: t('该项目的正式单次或平均成绩曾获 WR 标记。', 'An official single or average in this event has received a WR marker.'),
    historicalCR: t('该项目的正式单次或平均成绩曾获洲际纪录标记，如 AsR、ER、NAR。', 'An official single or average in this event has received a continental record marker, such as AsR, ER or NAR.'),
    historicalNR: t('该项目的正式单次或平均成绩曾获 NR 标记。', 'An official single or average in this event has received an NR marker.'),
  };

  const renderCard = (kind: AchievementKind, options?: { actionHref?: string; actionLabel?: string }) => {
    const meta = achievementRankingMeta(kind);
    const description = coreDescriptions[kind] ?? (meta.description ? t(meta.description.zh, meta.description.en) : undefined);
    const pending = isPendingStat(kind);
    const isHistorical = kind.startsWith('historical');
    return (
      <div className="wca-achievements-card" key={kind}>
        <AchievementBadge kind={kind} description={description}>
          {isHistorical && (
            <p className="wca-achievements-tier-text">
              {t('等级：', 'Tiers: ')}
              {RECORD_ACHIEVEMENT_TIERS.map(tier => `${t(tier.zh, tier.en)} ${tier.count}`).join(' / ')}
            </p>
          )}
          {options?.actionHref && options.actionLabel && (
            <AppLink href={options.actionHref} prefetch={false}>{options.actionLabel}</AppLink>
          )}
        </AchievementBadge>
        {options?.actionHref && options.actionLabel && (
          <AppLink href={options.actionHref} prefetch={false} className="btn-primary wca-achievements-card-action">
            {options.actionLabel}
          </AppLink>
        )}
        {pending && <span className="wca-achievements-pending">{t('待生成', 'Pending data')}</span>}
      </div>
    );
  };

  return (
    <main className="wca-achievements-page">
      <header className="wca-achievements-header">
        <PageHeading backHref="/wca">{t('荣誉徽章', 'Achievement badges')}</PageHeading>
        <p>{t('纪录徽章按项目和官方 WR / CR / NR 标记分别累计，互不重复；单次与平均分开计数，含追平。仅展示最高等级，角标为实际次数。', 'Record badges count separately by event and official WR/CR/NR marker without overlap; singles and averages count separately, including ties. Only the highest tier is shown, with the actual count in the corner.')}</p>
      </header>

      <div className="wca-achievements-groups">
        <section className="wca-achievements-group">
          <h2>{t('CubeRoot Pro', 'CubeRoot Pro')}</h2>
          <div className="wca-achievements-grid">
            {renderCard('personalMember', { actionHref: '/membership', actionLabel: t('订阅', 'Subscribe') })}
            {renderCard('enterpriseMember', { actionHref: '/membership', actionLabel: t('订阅', 'Subscribe') })}
          </div>
        </section>

        {RANKING_CATEGORIES.map(category => {
          const items = ACHIEVEMENT_RANKINGS.filter(item => item.category === category.key);
          if (!items.length) return null;
          const label = CATEGORY_LABELS[category.key];
          return (
            <section className="wca-achievements-group" key={category.key}>
              <h2>{t(label.zh, label.en)}</h2>
              <div className="wca-achievements-grid">
                {items.map(item => renderCard(item.kind))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
