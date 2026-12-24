'use client';

import { AchievementBadge } from '@/components/persons/sections/AchievementBadge';
import type { AchievementKind } from '@/components/persons/sections/AchievementMedal';
import { achievementRankingMeta } from '@/lib/achievement-rankings';
import { useT } from '@/hooks/useT';
import '@/components/persons/sections/person-achievements.css';
import './stat-achievement-badges.css';

export function StatAchievementBadges({ kinds }: { kinds: AchievementKind[] }) {
  const t = useT();
  if (!kinds.length) return null;
  return (
    <span className="stat-achievement-badges">
      {kinds.map(kind => {
        const meta = achievementRankingMeta(kind);
        return (
          <AchievementBadge
            key={kind}
            kind={kind}
            description={meta.description ? t(meta.description.zh, meta.description.en) : undefined}
            hideRanking
          />
        );
      })}
    </span>
  );
}
