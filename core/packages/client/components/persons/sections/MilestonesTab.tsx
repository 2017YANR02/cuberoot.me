'use client';
// 里程碑 tab:时间轴展示选手成就(首次参赛、第 N 场、显著进步、首次领奖台、首次盲拧、破纪录、全项目达成、回归).

import { useT } from '@/hooks/useT';
import { useMemo, useState } from 'react';
import { buildMilestones } from '../logic/milestones';
import { localizeCompName } from '@/lib/comp-localize';
import { EVENT_ZH, EVENT_EN } from '@/lib/event-constants';
import { RecordBadge } from '@/components/RecordBadge/RecordBadge';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import type { WcaPersonProfile, WcaResultRow, WcaCompetition } from '@/lib/wca-person-api';
import { tr } from '@/i18n/tr';
import { ContentSkeleton } from '@/components/ContentSkeleton';

interface Props {
  profile: WcaPersonProfile;
  results: WcaResultRow[] | null;
  comps: WcaCompetition[] | null;
  isZh: boolean;
}

export default function MilestonesTab({ profile, results, comps, isZh }: Props) {
  const t = useT();
  const [threshold, setThreshold] = useState(33);

  const compById = useMemo(() => {
    const m = new Map<string, { name: string; date: string | null }>();
    if (comps) for (const c of comps) m.set(c.id, { name: c.name, date: c.start_date ?? null });
    return m;
  }, [comps]);

  const milestones = useMemo(() => {
    if (!results || !comps) return null;
    return buildMilestones(profile, results, comps, {
      improvementThreshold: threshold / 100,
      eventZh: EVENT_ZH,
      eventEn: EVENT_EN,
      // 每条里程碑左侧已经写着日期 —— 比赛名里的年号是重复信息,剥掉。
      compName: (id) => localizeCompName(id, compById.get(id)?.name ?? id, isZh, { date: compById.get(id)?.date }),
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [profile, results, comps, threshold, isZh, compById]);

  if (!milestones) return <ContentSkeleton variant="list" />;

  return (
    <div className="wp-milestones">
      <div className="wp-ms-filter-row">
        <span className="wp-ms-filter-label">{t('进步阈值', 'Improvement ≥')}:</span>
        <input
          type="range" min={10} max={100}
          value={threshold}
          onChange={(e) => setThreshold(parseInt(e.target.value, 10))}
          className="wp-ms-slider"
        />
        <input
          type="number" min={10} max={100}
          value={threshold}
          onChange={(e) => {
            const n = parseInt(e.target.value, 10);
            if (Number.isFinite(n)) setThreshold(Math.min(100, Math.max(10, n)));
          }}
          className="wp-ms-num"
        />
        <span className="wp-ms-pct">%</span>
      </div>

      <ul className="wp-ms-list">
        {milestones.map((m, i) => (
          <li key={`${m.type}-${i}`} className="wp-ms-item">
            <span className="wp-ms-date">{m.date}</span>
            <div className="wp-ms-body">
              <div className="wp-ms-text">{tr(m)}</div>
              {m.tags.length > 0 && (
                <div className="wp-ms-tags">
                  {m.tags.map((tag, j) => tag.kind === 'record' ? (
                    <RecordBadge key={j} record={tag.label} iso2={tag.iso2 ?? profile.person.country_iso2} />
                  ) : (
                    <span key={j} className={`wp-ms-tag wp-ms-tag-${tag.kind}`}>
                      {tag.kind === 'event' && tag.eventId && (
                        <EventIcon event={tag.eventId} className="wp-event-icon-xs" />
                      )}
                      {tag.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
