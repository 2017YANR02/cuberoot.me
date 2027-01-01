'use client';
// 选手页主导航；成绩内部负责按项目 / 按比赛切换。
// URL 通过 ?tab= 持久化.

import { useQueryState, parseAsStringEnum } from 'nuqs';
import { Suspense, lazy, useState, useMemo, useEffect } from 'react';
import type { WcaPersonProfile, WcaResultRow, WcaCompetition } from '@/lib/wca-person-api';
import { fetchWcaPersonChampionshipPodiums, type ChampionshipPodiumRow } from '@/lib/wca-person-api';
import type { ReconAttemptInfo } from '@/lib/recon-attempt-lookup';

// 默认成绩视图随页面加载，避免等 profile 返回后才开始请求代码。
import { ProfileTabs } from '../ProfileTabs';
import ResultsTab from './results/ResultsTab';
import CompetitionGroupAwards from '@/components/CompetitionGroupAwards';
import { useGroupAwards } from '@/lib/competition-group-awards';
import { useT } from '@/hooks/useT';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { LoadingIndicator } from '@/components/LoadingIndicator';

const PersonReviews = lazy(() => import('./timing-review/PrivateReviews'));
const RecordsTab = lazy(() => import('./RecordsTab'));
const ChampionshipPodiumsTab = lazy(() => import('./ChampionshipPodiumsTab'));
const EventStatsTab = lazy(() => import('./EventStatsTab'));
const MilestonesTab = lazy(() => import('./MilestonesTab'));
const LitCitiesTab = lazy(() => import('./LitCitiesTab'));
const MiscTab = lazy(() => import('./MiscTab'));

type TabKey = 'group-awards' | 'results' | 'records' | 'podiums' | 'events' | 'milestones' | 'cities' | 'misc' | 'reviews';
const TAB_KEYS: TabKey[] = ['results', 'records', 'podiums', 'group-awards', 'events', 'milestones', 'cities', 'misc', 'reviews'];

interface Props {
  profile: WcaPersonProfile;
  retryResults?: () => void;
  retryComps?: () => void;
  femaleRecordLookup: ReadonlyMap<string, string>;
  results: WcaResultRow[] | null;
  comps: WcaCompetition[] | null;
  /** 直播·非官方成绩 + 对应比赛元数据(仅成绩 tab 用,不进其它 tab / PR 表) */
  liveResults?: WcaResultRow[] | null;
  liveComps?: WcaCompetition[] | null;
  reconLookup: Map<string, ReconAttemptInfo> | null;
  isZh: boolean;
}

export default function PersonTabs({ retryResults, retryComps, profile, results, comps, liveResults, liveComps, reconLookup, isZh, femaleRecordLookup }: Props) {
  const t = useT();
  const awards = useGroupAwards('persons', profile.person.wca_id);
  const hasAwards = !!awards.data?.rows.length;
  // tab 切换 push 进历史 → 后退能在选手页 tab 间返回(nuqs 自动同步,无需手写 popstate)
  const [active, setActive] = useQueryState(
    'tab',
    parseAsStringEnum<TabKey>(TAB_KEYS).withDefault('results').withOptions({ history: 'push' }),
  );
  const reviewing = active === 'reviews';
  // 内容为空的 tab 置灰提示。首条有效官方成绩就是 PR,无需重复跑完整排名计算。
  const recordsEmpty = useMemo(
    () => !!results && !results.some((r) => !r.live && (r.best > 0 || r.average > 0)),
    [results],
  );

  // 锦标赛领奖台数据后端预计算(资格内重排)、客户端拿不到可靠代理(profile.medals 口径不同),
  // 故在容器层预取一次:无领奖台 → 整个 tab 不出现(不是置灰);有则把 rows 直接喂给 tab,免二次请求。
  const [podiumRows, setPodiumRows] = useState<ChampionshipPodiumRow[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    setPodiumRows(null);
    fetchWcaPersonChampionshipPodiums(profile.person.wca_id)
      .then((r) => { if (!cancelled) setPodiumRows(r); })
      .catch(() => { if (!cancelled) setPodiumRows([]); });
    return () => { cancelled = true; };
  }, [profile.person.wca_id]);
  const hasPodiums = (podiumRows?.length ?? 0) > 0;

  // 领奖台未加载完(null)前先不显示按钮;加载完无数据则永久隐藏。其余 tab 恒显。
  const visibleTabs = useMemo<TabKey[]>(
    () => TAB_KEYS.filter((k) => (k !== 'podiums' || hasPodiums) && (k !== 'group-awards' || hasAwards || active === 'group-awards')),
    [hasPodiums, hasAwards, active],
  );
  // URL 指向已隐藏的 tab(深链 ?tab=podiums 但无数据,或加载中)→ 回退到成绩。
  const effectiveActive: TabKey = visibleTabs.includes(active) ? active : 'results';
  const tabEmpty = (k: TabKey): boolean => k === 'records' && recordsEmpty;

  const labels: Record<TabKey, string> = {
    'group-awards': t('分组获奖', 'Category awards'),
    results: t('成绩', 'Results'),
    records: t('纪录', 'Records'),
    podiums: t('锦标赛领奖台', 'Championship Podiums'),
    events: t('项目', 'Event Stats'),
    milestones: t('里程碑', 'Milestones'),
    cities: t('城市', 'Cities'),
    reviews: t('数帧', 'Frame count'),
    misc: t('杂项', 'Misc'),
  };

  const needsResults = ['results', 'records', 'events', 'milestones'].includes(effectiveActive);
  const needsComps = needsResults || effectiveActive === 'cities' || effectiveActive === 'misc';
  const failed = (needsResults && retryResults) || (needsComps && retryComps);
  const resultsPanel = <ResultsTab profile={profile} results={results} comps={comps} liveResults={liveResults} liveComps={liveComps} reconLookup={reconLookup} isZh={isZh} femaleRecordLookup={femaleRecordLookup} />;
  return (
    <section className="wp-card wp-tabs-card">
      <ProfileTabs<TabKey> active={effectiveActive} onChange={key => void setActive(key)}
        items={visibleTabs.map(value => ({ value, label: labels[value], disabled: tabEmpty(value) }))} />
      <div className="wp-tab-body">
        {failed ? (
          <div className="wp-error" role="alert">
            <p>{t('加载失败', 'Failed to load')}</p>
            <button type="button" className="wp-error-retry" onClick={() => {
              if (needsResults) retryResults?.();
              if (needsComps) retryComps?.();
            }}>{t('重试', 'Retry')}</button>
          </div>
        ) : <Suspense fallback={<ContentSkeleton variant="table" />}>
          {(reviewing || effectiveActive === 'results') &&
            <PersonReviews
              personName={profile.person.name} person={profile.person.wca_id} overview={reviewing} comps={comps} liveComps={liveComps}
              onResults={() => void setActive('results')}>{resultsPanel}</PersonReviews>}
          {!reviewing && <>
          {effectiveActive === 'records' && <RecordsTab profile={profile} results={results} comps={comps} isZh={isZh} />}
          {effectiveActive === 'podiums' && hasPodiums && <ChampionshipPodiumsTab wcaId={profile.person.wca_id} rows={podiumRows!} isZh={isZh} />}
          {effectiveActive === 'group-awards' && (awards.data || awards.error ? <>
            <CompetitionGroupAwards key={profile.person.wca_id} rows={awards.data?.rows ?? []} personal isZh={isZh} error={awards.error} stale={awards.data?.stale} />
            {!awards.error && awards.data?.rows.length === 0 && <p>{t('暂无已收录的分组获奖记录', 'No category awards collected yet')}</p>}
          </> : <LoadingIndicator>{t('加载中…', 'Loading…')}</LoadingIndicator>)}
          {effectiveActive === 'events' && <EventStatsTab results={results} comps={comps} />}
          {effectiveActive === 'milestones' && <MilestonesTab profile={profile} results={results} comps={comps} isZh={isZh} />}
          {effectiveActive === 'cities' && <LitCitiesTab profile={profile} comps={comps} isZh={isZh} />}
          {effectiveActive === 'misc' && <MiscTab profile={profile} comps={comps} isZh={isZh} />}
          </>}
        </Suspense>}
      </div>
    </section>
  );
}
