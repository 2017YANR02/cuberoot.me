'use client';

import PageHeading from '@/components/PageHeading';
import AppLink from '@/components/AppLink';
import { ACHIEVEMENT_TITLES, RECORD_ACHIEVEMENT_TIERS } from '@/components/persons/sections/AchievementMedal';
import { AchievementBadge } from '@/components/persons/sections/AchievementBadge';
import { useT } from '@/hooks/useT';
import './achievements.css';
import { EXPLORER_ACHIEVEMENTS, type ExplorerKind } from '@/lib/person-achievements';
import { hasAchievementLeaderboard } from '@/lib/achievement-rankings';

export default function AchievementsPage() {
  const t = useT();
  const badges = [
    {
      kind: 'personalMember' as const,
      description: t('CubeRoot 有效个人 Pro 的专属徽章，采用 CubeRoot 原版标志。遵循 Pro 公开展示设置，到期后移除。', 'An exclusive badge for active individual CubeRoot Pro members, featuring the original CubeRoot mark. Respects public Pro visibility and is removed after expiry.'),
      href: '/membership', link: t('订阅', 'Subscribe'),
    },
    {
      kind: 'enterpriseMember' as const,
      description: t('CubeRoot 有效企业 Pro 的专属徽章，采用 CubeRoot 原版标志。遵循 Pro 公开展示设置，到期后移除。', 'An exclusive badge for active enterprise CubeRoot Pro members, featuring the original CubeRoot mark. Respects public Pro visibility and is removed after expiry.'),
      href: '/membership', link: t('订阅', 'Subscribe'),
    },
    {
      kind: 'hundred' as const,
      description: t('参加过至少 100 场正式 WCA 比赛。同一比赛只计一次，DNF 计入参赛，只有 DNS 的比赛不计。', 'Participate in at least 100 official WCA competitions. Each competition counts once; DNF counts as participation, while DNS-only competitions do not.'),
      href: undefined, link: undefined,
    },
    {
      kind: 'allEvents' as const,
      description: t('所有现役 WCA 项目均有正式有效单次成绩，包含盲拧、最少步和多盲。', 'Record an official successful single in every active WCA event, including blindfolded, fewest moves and multi-blind.'),
      href: undefined, link: undefined,
    },
    {
      kind: 'champion' as const,
      description: t('在 WCA 世锦赛中获得过至少一个项目的冠军。不同年份、不同项目合并为一枚徽章，点击可查看项目明细。', 'Win at least one event at a WCA World Championship. Titles across years and events share one badge; click it to see the events.'),
      href: '/wca/world_championship_podiums_by_person',
      link: t('查看世锦赛选手奖牌榜', 'View World Championship medals by person'),
    },
    {
      kind: 'wr' as const,
      description: t('在现役 WCA 项目中，当前单次或平均世界排名为第一，包括并列第一。多个项目合并为一枚徽章，明细区分单次和平均；排名更新后不再保持纪录时，徽章随之移除。', 'Currently rank first, including ties, in single or average for an active WCA event. One badge groups all qualifying events and distinguishes singles from averages. It disappears when updated rankings no longer qualify.'),
      href: '/wca/results?tab=records&rshow=current&rregion=world',
      link: t('查看当前世界纪录保持者', 'View current world record holders'),
    },
    {
      kind: 'slam' as const,
      description: t('同一个项目在世锦赛、洲际赛、国家赛均获得过前三名，并打破过世界纪录。', 'Reach the podium at world, continental and national championships in the same event, and have broken a world record in that event.'),
      href: '/wca/grand-slam',
      link: t('查看大满贯选手', 'View Grand Slam achievers'),
    },
    {
      kind: 'gold' as const,
      description: t('满足大满贯条件，且同一项目在世锦赛、洲际赛、国家赛都获得过冠军。以更亮的金色徽章替代该项目的普通大满贯徽章。“金牌大满贯”是本站用于区分这一条件的名称。', 'Meet the Grand Slam conditions with first place in all three championship levels in the same event. A brighter gold medal replaces that event’s regular Grand Slam badge. “Gold Medal Grand Slam” is CubeRoot’s name for this distinction.'),
      href: '/wca/grand-slam?onlyFirst=1',
      link: t('查看金牌大满贯选手', 'View Gold Medal Grand Slam achievers'),
    },
    {
      kind: 'historicalWR' as const,
      description: t('该项目的正式单次或平均成绩曾获 WR 标记。', 'An official single or average in this event has received a WR marker.'),
      href: '/wca/results?tab=records&rshow=history&rregion=world',
      link: t('查看历史纪录', 'View record history'),
    },
    {
      kind: 'historicalCR' as const,
      description: t('该项目的正式单次或平均成绩曾获洲际纪录标记，如 AsR、ER、NAR。', 'An official single or average in this event has received a continental record marker, such as AsR, ER or NAR.'),
      href: '/wca/results?tab=records&rshow=history&rregion=asia',
      link: t('查看洲际纪录，可切换大洲', 'View continental records; select a continent'),
    },
    {
      kind: 'historicalNR' as const,
      description: t('该项目的正式单次或平均成绩曾获 NR 标记。', 'An official single or average in this event has received an NR marker.'),
      href: '/wca/results?tab=records&rshow=history&rregion=CN',
      link: t('查看国家纪录，可切换国家', 'View national records; select a country'),
    },
  ];
  const renderBadge = (badge: (typeof badges)[number]) => (
    <section className="wca-achievements-entry" key={badge.kind}>
      <AchievementBadge kind={badge.kind} description={badge.description}>
        {badge.href && <AppLink href={badge.href} prefetch={false}>{badge.link}</AppLink>}
      </AchievementBadge>
      <div>
        <div className="wca-achievements-entry-head">
          <h2>{t(ACHIEVEMENT_TITLES[badge.kind].zh, ACHIEVEMENT_TITLES[badge.kind].en)}</h2>
          {!hasAchievementLeaderboard(badge.kind) && badge.href && (
            <AppLink href={badge.href} prefetch={false} className="btn-primary wca-achievements-rank-link">{badge.link}</AppLink>
          )}
        </div>
        <p>{badge.description}</p>
        {badge.kind.startsWith('historical') && (
          <p className="wca-achievements-tier-text">
            {t('等级：', 'Tiers: ')}
            {RECORD_ACHIEVEMENT_TIERS.map(tier => `${t(tier.zh, tier.en)} ${tier.count}`).join(' / ')}
          </p>
        )}
      </div>
    </section>
  );
  return (
    <main className="wca-achievements-page">
      <header>
        <div className="wca-achievements-heading-row">
          <PageHeading backHref="/wca">{t('荣誉徽章', 'Achievement badges')}</PageHeading>
          <AppLink href="/wca/achievements/rankings" prefetch={false} className="btn-primary wca-achievements-rank-link">{t('查看排行榜', 'View rankings')}</AppLink>
        </div>
        <p>{t('纪录徽章按项目和官方 WR / CR / NR 标记分别累计，互不重复；单次与平均分开计数，含追平。仅展示最高等级，角标为实际次数。', 'Record badges count separately by event and official WR/CR/NR marker without overlap; singles and averages count separately, including ties. Only the highest tier is shown, with the actual count in the corner.')}</p>
      </header>
      <div className="wca-achievements-catalog">
        {badges.filter(badge => badge.kind.endsWith('Member')).map(renderBadge)}
        {(Object.keys(EXPLORER_ACHIEVEMENTS) as ExplorerKind[]).map(kind => {
          const entry = EXPLORER_ACHIEVEMENTS[kind];
          const description = t(entry.description.zh, entry.description.en);
          return <section className="wca-achievements-entry" key={kind}>
            <AchievementBadge kind={kind} description={description} />
            <div><h2>{t(entry.title.zh, entry.title.en)}</h2><p>{description}</p></div>
          </section>;
        })}
        {badges.filter(badge => !badge.kind.endsWith('Member')).map(renderBadge)}
      </div>
    </main>
  );
}
