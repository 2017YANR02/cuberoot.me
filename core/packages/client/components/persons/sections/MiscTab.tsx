'use client';
// 杂项 tab:最亲密魔友(同场比赛最多)/ 见过的魔友(同场次数分布)/ 去过的省份(中国按省,国外按国家).
// 前两个走后端 /v1/wca/person-misc(SQL over wca_results_flat);省份用 comps + 静态 comp→省份表客户端算.
// 复刻 cubingchina results/p 的 closestCubers / seenCubers / visitedProvinces.

import { useWcaRetry, WcaLoadError } from '@/components/wca-stats/WcaLoadError';
import { useT } from '@/hooks/useT';
import { useEffect, useMemo, useState } from 'react';
import PersonLink from '@/components/PersonLink';
import { CompCell } from '@/components/CompCell/CompCell';
import { Flag } from '@/components/Flag';
import { miscSections } from '@cuberoot/shared/site-assistant';
import { fetchWcaPersonMisc } from '@/lib/wca-person-api';
import type { WcaPersonMisc, WcaPersonProfile, WcaCompetition } from '@/lib/wca-person-api';
import { buildRegionStats } from '../logic/person-misc-region';
import Link from '@/components/AppLink';
import { tr } from '@/i18n/tr';
import { ContentSkeleton } from '@/components/ContentSkeleton';

interface Props {
  profile: WcaPersonProfile;
  comps: WcaCompetition[] | null;
  isZh: boolean;
}

export default function MiscTab({ profile, comps, isZh }: Props) {
  const t = useT();
  const regions = useMemo(() => (comps ? buildRegionStats(comps, isZh) : null), [comps, isZh]);

  return (
    <div className="wp-misc">
      <PeerStatistics key={profile.person.wca_id} wcaId={profile.person.wca_id} isZh={isZh} />
      {/* 去过的省份 / 国家 */}
      <section className="wp-misc-col">
        <h3 className="wp-misc-title">{tr(miscSections.regions)}</h3>
        {!regions ? <ContentSkeleton variant="table" />
          : regions.length === 0 ? <div className="wp-empty">{t('暂无数据', 'No data')}</div>
          : (
            <table className="wp-misc-table">
              <thead>
                <tr>
                  <th className="wp-cell-num">{t('次数', 'Comps')}</th>
                  <th>{t('省份 / 地区', 'Region')}</th>
                </tr>
              </thead>
              <tbody>
                {regions.map((r) => (
                  <tr key={r.key}>
                    <td className="wp-cell-num">{r.count}</td>
                    <td>
                      <span className="wp-misc-region">
                        {r.iso2 ? <Flag iso2={r.iso2} className="wp-flag-sm" /> : null}
                        <span>{r.label}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </section>
    </div>
  );
}

function PeerStatistics({ wcaId, isZh }: { wcaId: string; isZh: boolean }) {
  const t = useT();
  const [revision, retry] = useWcaRetry();
  const [misc, setMisc] = useState<WcaPersonMisc | null>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setMisc(null);
    setErr(false);
    fetchWcaPersonMisc(wcaId)
      .then((m) => { if (!cancelled) setMisc(m); })
      .catch(() => { if (!cancelled) setErr(true); });
    return () => { cancelled = true; };
  }, [wcaId, revision]);

  if (err) return <WcaLoadError className="wp-error" onRetry={retry} />;

  const loading = <ContentSkeleton variant="table" />;
  return (
    <>
      {/* 最亲密魔友 */}
      <section className="wp-misc-col">
        <h3 className="wp-misc-title">{tr(miscSections.closest)}</h3>
        {!misc ? loading
          : misc.closest.length === 0 ? <div className="wp-empty">{t('暂无数据', 'No data')}</div>
          : (
            <table className="wp-misc-table">
              <thead>
                <tr>
                  <th className="wca-person-column">{t('选手', 'Cuber')}</th>
                  <th className="wp-cell-num">{t('参赛次数', 'Shared')}</th>
                </tr>
              </thead>
              <tbody>
                {misc.closest.map((p) => (
                  <tr key={p.wcaId}>
                    <td className="wp-misc-cuber">
                      <PersonLink flag={<>{p.iso2 ? <Flag iso2={p.iso2} className="wp-flag-sm" /> : null}</>} wcaId={p.wcaId} name={p.name} isZh={isZh} />
                    </td>
                    <td className="wp-cell-num">{p.shared}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </section>

      {/* 连续在每场比赛刷新或追平至少一项 PB；同场多个项目只计一次。 */}
      <section className="wp-misc-col">
        <h3 className="wp-misc-title">{tr(miscSections.streak)}</h3>
        {!misc ? loading
          : (
            <div className="wp-streaks">
              {([
                { key: 'current', label: { zh: '当前', en: 'Current' }, rows: misc.recordStreak.current },
                { key: 'longest', label: { zh: '最长', en: 'Longest' }, rows: misc.recordStreak.longest },
              ] as const).map(group => (
                <div key={group.key} className="wp-streak-group">
                  <div className="wp-streak-heading">
                    <strong>{tr(group.label)}</strong>
                    <span>{group.rows.length}</span>
                  </div>
                  {group.rows.length === 0 ? (
                    <div className="wp-empty">{tr({ zh: '暂无连续记录', en: 'No active streak' })}</div>
                  ) : (
                    <ol className="wp-streak-list">
                      {group.rows.map(comp => (
                        <li key={`${group.key}-${comp.compId}`}>
                          <Link href={`/wca/comp/${encodeURIComponent(comp.compId)}`} prefetch={false}>
                            <CompCell compId={comp.compId} compName={comp.name} isZh={isZh} date={comp.date} />
                          </Link>
                          {comp.date && <span className="wp-streak-date">{comp.date.slice(0, 10)}</span>}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              ))}
            </div>
          )}
      </section>

      {/* 见过的魔友 */}
      <section className="wp-misc-col">
        <h3 className="wp-misc-title">{tr(miscSections.met)}</h3>
        {!misc ? loading
          : misc.distribution.length === 0 ? <div className="wp-empty">{t('暂无数据', 'No data')}</div>
          : (
            <table className="wp-misc-table">
              <thead>
                <tr>
                  <th className="wp-cell-num">{t('次数', 'Times')}</th>
                  <th className="wp-cell-num">{t('魔友', 'Cubers')}</th>
                </tr>
              </thead>
              <tbody>
                {[...misc.distribution].sort((a, b) => b.shared - a.shared).map((d) => (
                  <tr key={d.shared}>
                    <td className="wp-cell-num">{d.shared}</td>
                    <td className="wp-cell-num">{d.cubers}</td>
                  </tr>
                ))}
                <tr className="wp-misc-total">
                  <td className="wp-cell-num">{t('全部', 'All')}</td>
                  <td className="wp-cell-num">{misc.totalMet}</td>
                </tr>
              </tbody>
            </table>
          )}
      </section>
    </>
  );
}
