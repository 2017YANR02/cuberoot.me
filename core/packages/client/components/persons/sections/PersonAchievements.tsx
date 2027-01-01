import PersonLink from '@/components/PersonLink';
import { memo, Fragment, useEffect, useMemo, useState } from 'react';
import { RecordBadge } from '@/components/RecordBadge';
import AppLink from '@/components/AppLink';
import { AchievementBadge } from './AchievementBadge';
import { ResultMedia } from '@/components/wca-results/ResultMedia';
import { formatWcaResult } from '@/lib/wca-format-result';
import { formatDateRangeIso } from '@/lib/wca-date';
import { CompCell } from '@/components/CompCell/CompCell';
import { useT } from '@/hooks/useT';
import { listPublicMembers, publicMemberBadgeKind } from '@/lib/membership-api';
import { apiUrl } from '@/lib/api-base';
import { eventDisplayName } from '@/lib/wca-events';
import { ALL_EVENT_IDS, CANCELLED_EVENT_IDS } from '@/lib/event-constants';
import { CONTINENT_RECORD_ABBR } from '@/lib/continent';
import { fetchWcaPersonChampionshipPodiums, type ChampionshipPodiumRow, type WcaCompetition, type WcaPersonProfile, type WcaResultRow } from '@/lib/wca-person-api';
import './person-achievements.css';
import { EXPLORER_ACHIEVEMENTS, personalExplorerAchievements, groupExplorerAchievements, fetchExplorerAchievements, femaleRecordAchievements, type FemalePersonRecord, type ExplorerAchievement } from '@/lib/person-achievements';

import { RECON_BADGE_MIN, rankedReconsHref, type ReconRole } from '@/lib/recon-rankings';

type Credits = Partial<Record<ReconRole, number>>;

interface Achievement {
  wcaId: string;
  eventId: string;
  isOnlyFirst: boolean;
}

const EMPTY: never[] = [];

// One public leaderboard for all profiles. A consumer leaving must not
// abort another profile's request, and a failed fetch must remain retryable.
let grandSlamCache: { expires: number; rows: Achievement[] } | undefined;
let grandSlamPending: Promise<Achievement[]> | undefined;

function fetchGrandSlam() {
  if (grandSlamCache && grandSlamCache.expires > Date.now()) return Promise.resolve(grandSlamCache.rows);
  return grandSlamPending ??= fetch(apiUrl('/v1/wca/grand-slam'), { signal: AbortSignal.timeout(15000) })
    .then(async response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const { rows } = await response.json() as { rows: Achievement[] };
      if (!Array.isArray(rows)) return [];
      if (rows.length) grandSlamCache = { rows, expires: Date.now() + 300_000 };
      return rows;
    })
    .finally(() => { grandSlamPending = undefined; });
}

export const GrandSlamBadges = memo(function GrandSlamBadges({ credits, rows, wcaId, isZh, records = {}, podiums = EMPTY, results = EMPTY, comps = EMPTY, countryIso2 = '', extraAchievements = EMPTY, memberKind = null, memberLifetime = false, femaleRecords = EMPTY, femaleNationalComplete = false }: {
  credits?: Credits;
  rows: Achievement[]; wcaId: string; isZh: boolean;
  records?: WcaPersonProfile['personal_records'];
  podiums?: (Pick<ChampionshipPodiumRow, 'level' | 'place' | 'eventId'> & Partial<ChampionshipPodiumRow>)[];
  results?: WcaResultRow[];
  comps?: WcaCompetition[];
  countryIso2?: string;
  extraAchievements?: ExplorerAchievement[];
  memberKind?: ReturnType<typeof publicMemberBadgeKind>;
  memberLifetime?: boolean;
  femaleRecords?: FemalePersonRecord[];
  femaleNationalComplete?: boolean;
}) {
  const t = useT();
  const female = femaleRecordAchievements(femaleRecords, femaleNationalComplete, countryIso2);
  // Historical records combine events, but current holders and continent labels
  // retain their original scope.
  const femaleGroups = new Map<string, Omit<typeof female.history[number], 'event'> & { event?: string }>();
  for (const entry of female.history) {
    const key = entry.current ? `${entry.event}:${entry.record}` : entry.record;
    const group = femaleGroups.get(key);
    femaleGroups.set(key, group ? { ...group, event: undefined, rows: [...group.rows, ...entry.rows] } : entry);
  }
  const personal = useMemo(() => personalExplorerAchievements(results, comps, countryIso2, podiums), [results, comps, countryIso2, podiums]);
  const explorer = useMemo(() => groupExplorerAchievements([...personal, ...extraAchievements]), [personal, extraAchievements]);
  const achievements = rows.filter(row => row.wcaId === wcaId);
  const compNames = new Map(comps.map(comp => [comp.id, comp.name]));
  const official = results.filter(row => !row.live && row.competition_id && row.event_id);
  // A DNF is a participation; DNS-only rows are not. Multiple rounds count once.
  const attended = new Set(official.filter(row => row.best > 0 || row.best === -1).map(row => row.competition_id));
  const completed = new Set(official.filter(row => row.best > 0).map(row => row.event_id));
  const activeEvents = ALL_EVENT_IDS.filter(event => !CANCELLED_EVENT_IDS.has(event));
  const allEvents = activeEvents.every(event => completed.has(event));
  const hundred = attended.size >= 100;
  // Only official, positive results with recognized record markers qualify.
  // Keep retired events and every single/average record, grouped by level.
  const historical = new Map<string, { event?: string; kind: 'historicalWR' | 'historicalCR' | 'historicalNR'; history: { row: WcaResultRow; type: 'single' | 'average'; marker: string; value: number }[] }>();
  for (const row of results) {
    if (row.live || !row.event_id) continue;
    for (const [value, marker, type] of [[row.best, row.regional_single_record, 'single'], [row.average, row.regional_average_record, 'average']] as const) {
      if (!(value > 0) || !marker) continue;
      const level = marker === 'WR' || marker === 'NR' ? marker
        : marker === 'CR' || Object.values(CONTINENT_RECORD_ABBR).includes(marker) ? 'CR' : null;
      if (!level) continue;
      const kind = `historical${level}` as const;
      const key = kind;
      const entry = historical.get(key) ?? { event: row.event_id, kind, history: [] };
      if (entry.event !== row.event_id) entry.event = undefined;
      entry.history.push({ row, type, marker, value });
      historical.set(key, entry);
    }
  }
  const champions = [...new Set(podiums.filter(row => row.level === 'world' && row.place === 1).map(row => row.eventId))];
  const currentRecords = Object.entries(records).flatMap(([event, results]) =>
    CANCELLED_EVENT_IDS.has(event) ? [] : (['single', 'average'] as const)
      .filter(type => results[type]?.world_rank === 1 && results[type]!.best > 0)
      .map(type => `${eventDisplayName(event, isZh)} ${type === 'single' ? t('单次', 'Single') : t('平均', 'Average')} ${formatWcaResult(results[type]!.best, event, type)}`));
  const badges = (['reconer', 'solver'] as const).filter(role => (credits?.[role] ?? 0) >= RECON_BADGE_MIN);
  if (!badges.length && !memberKind && !achievements.length && !champions.length && !currentRecords.length && !historical.size && !hundred && !allEvents && !explorer.length && !female.history.length) return null;
  return (
    <section className="wp-achievements" aria-label={t('成就', 'Achievements')}>
      <div className="wp-achievements-list">
        {memberKind && <AchievementBadge
          kind={memberKind}
          titleOverride={memberKind === 'personalMember' && memberLifetime ? { zh: '永久 Pro', en: 'Lifetime Pro' } : undefined}
          description={memberKind === 'enterpriseMember'
            ? t('CubeRoot 有效企业 Pro。感谢你对 CubeRoot 的支持。', 'An active CubeRoot Enterprise Pro member. Thank you for supporting CubeRoot.')
            : memberLifetime
              ? t('CubeRoot 个人永久 Pro。感谢你对 CubeRoot 的支持。', 'A CubeRoot Personal Lifetime Pro member. Thank you for supporting CubeRoot.')
              : t('CubeRoot 有效个人 Pro。感谢你对 CubeRoot 的支持。', 'An active CubeRoot Personal Pro member. Thank you for supporting CubeRoot.')}>
          <AppLink href="/membership" prefetch={false}>{t('了解 Pro 权益', 'Explore Pro benefits')}</AppLink>
        </AchievementBadge>}
        {badges.map(role => <AchievementBadge key={role} kind={role} recordCount={credits?.[role]}
          description={role === 'reconer'
            ? t(`为至少 ${RECON_BADGE_MIN} 条公开复盘担任复盘者。`, `Credited for at least ${RECON_BADGE_MIN} public reconstructions.`)
            : t(`至少 ${RECON_BADGE_MIN} 条公开复盘收录了这位选手的还原。`, `Featured as a solver in at least ${RECON_BADGE_MIN} public reconstructions.`)}>
          <AppLink href={rankedReconsHref(wcaId, role)} prefetch={false}>{t('查看复盘', 'View reconstructions')}</AppLink>
        </AchievementBadge>)}
        {explorer.map(a => <AchievementBadge key={`${a.kind}:${a.event}:${a.record}`} kind={a.kind} event={a.event} achievement={a}
          name={[a.event ? eventDisplayName(a.event, isZh) : '', a.record].filter(Boolean).join(' ')}
          description={t(EXPLORER_ACHIEVEMENTS[a.kind].description.zh, EXPLORER_ACHIEVEMENTS[a.kind].description.en)}>
          {(a.groupedEvents ?? [a]).map((item, index) => <Fragment key={index}>
          {a.groupedEvents && <h4>{eventDisplayName(item.event!, isZh)} {a.aggregation === 'events' ? '' : a.kind === 'monument' ? t(`${item.count} 天`, `${item.count} days`) : `×${item.count}`}</h4>}
          {!!item.evidence.length && <ol>{item.evidence.map((e, i) => <li key={i}>
            {a.kind === 'thaw' && <strong>{i % 2 === 0 ? t('原 PR：', 'Previous PR: ') : t('新 PR：', 'New PR: ')}</strong>}
            {a.kind === 'reunion' && <strong>{i === 0 ? t('上次参赛：', 'Previous competition: ') : t('回归赛场：', 'Return: ')}</strong>}
            {a.kind === 'thaw' && <span>{e.type === 'average' ? t('平均 ', 'Average ') : t('单次 ', 'Single ')}</span>}
            {e.event && <strong>{eventDisplayName(e.event, isZh)} </strong>}
            {e.value && e.event && <span>{formatWcaResult(e.value, e.event, e.type ?? 'single')} </span>}
            {e.text && <span>{e.text} </span>}
            {e.personId && <PersonLink wcaId={e.personId} name={e.personName || e.personId} isZh={isZh} />}
            {e.place && <span>{t(`第 ${e.place} 名`, `Place ${e.place}`)} </span>}
            {e.date && <time>{formatDateRangeIso(e.date, e.endDate)}</time>}
            {e.compId && <div><AppLink href={`/wca/comp/${e.compId}`} prefetch={false}><CompCell compId={e.compId} compName={compNames.get(e.compId)} isZh={isZh} date={null} /></AppLink></div>}
          </li>)}</ol>}
          </Fragment>)}
        </AchievementBadge>)}
        {hundred && <AchievementBadge kind="hundred" description={t('参加过至少 100 场正式 WCA 比赛。', 'Participated in at least 100 official WCA competitions.')}>
          <p>{t(`已参加 ${attended.size} 场比赛`, `${attended.size} competitions attended`)}</p>
        </AchievementBadge>}
        {allEvents && <AchievementBadge kind="allEvents" description={t('所有现役 WCA 项目均有正式有效单次成绩。', 'An official successful single in every active WCA event.')}>
          <ul>{activeEvents.map(event => <li key={event}>{eventDisplayName(event, isZh)}</li>)}</ul>
        </AchievementBadge>}
        {!!champions.length && <AchievementBadge kind="champion" description={t('在 WCA 世锦赛中获得项目冠军。', 'Won an event at a WCA World Championship.')}>
          <ul>{champions.map(event => <li key={event}>{eventDisplayName(event, isZh)}</li>)}</ul>
          <AppLink href="/wca/world_championship_podiums_by_person" prefetch={false}>{t('世锦赛奖牌榜', 'World Championship medals')}</AppLink>
        </AchievementBadge>}
        {!!currentRecords.length && <AchievementBadge kind="wr">
          <ul>{currentRecords.map(detail => <li key={detail}>{detail}</li>)}</ul>
        </AchievementBadge>}
        {[...femaleGroups.entries()].map(([key, { event, level, record, current, rows: history }]) => <AchievementBadge key={`female:${key}`} kind={current ? 'wr' : `historical${level}`} female record={record} event={event} recordCount={history.length} name={event ? eventDisplayName(event, isZh) : undefined}>
          <ol>{history.map((row, index) => <li key={index}>
            <div className="wp-achievement-result"><RecordBadge record={row.l} /><strong><ResultMedia wcaId={wcaId} eventId={row.e} compId={row.c} value={row.v} kind={row.t === 'a' ? 'average' : 'single'} /></strong><span>{eventDisplayName(row.e, isZh)}{t('', ' ')}{row.t === 'a' ? t('平均', 'Average') : t('单次', 'Single')}</span></div>
            {current && row.currentWorld && <span>{t('当前保持', 'Currently held')} </span>}
            <AppLink href={`/wca/comp/${row.c}`} prefetch={false}><CompCell compId={row.c} compName={compNames.get(row.c)} isZh={isZh} date={null} /></AppLink>
          </li>)}</ol>
        </AchievementBadge>)}
        {[...historical.values()].sort((a, b) => ['historicalWR', 'historicalCR', 'historicalNR'].indexOf(a.kind) - ['historicalWR', 'historicalCR', 'historicalNR'].indexOf(b.kind)).map(({ event, kind, history }) => (
          <AchievementBadge key={kind} kind={kind} event={event} recordCount={history.length} name={event ? eventDisplayName(event, isZh) : undefined}>
            <h4>{t('纪录历程', 'Record history')}</h4>
            <ol>{history.map(({ row, type, marker, value }, index) => <li key={index}>
              <div className="wp-achievement-result"><RecordBadge record={marker} /><strong><ResultMedia wcaId={wcaId} compId={row.competition_id} eventId={row.event_id} round={row.round_type_id} attempts={row.attempts} value={value} kind={type} /></strong><span>{eventDisplayName(row.event_id, isZh)}{t('', ' ')}{type === 'single' ? t('单次', 'Single') : t('平均', 'Average')}</span></div>
              <AppLink href={`/wca/comp/${row.competition_id}`} prefetch={false}><CompCell compId={row.competition_id} compName={compNames.get(row.competition_id)} isZh={isZh} date={null} /></AppLink>
            </li>)}</ol>
          </AchievementBadge>
        ))}
        {achievements.map(row => {
          const name = eventDisplayName(row.eventId, isZh);
          const kind = row.isOnlyFirst ? 'gold' : 'slam';
          const detail = row.isOnlyFirst
            ? t('在同一项目上获得过世界、洲际和国家三级锦标赛冠军，并曾打破世界纪录', 'Won world, continental and national titles and set a world record in the same event')
            : t('在同一项目上登过世界、洲际和国家三级锦标赛的领奖台，并曾打破世界纪录', 'Made the podium at world, continental and national championships and set a world record in the same event');
          return (
            <AchievementBadge key={row.eventId} kind={kind} event={row.eventId} name={name} description={detail}>
              <AppLink href={`/wca/grand-slam?event=${row.eventId}`} prefetch={false}>{t('查看大满贯榜', 'View Grand Slam leaderboard')}</AppLink>
            </AchievementBadge>
          );
        })}
      </div>
    </section>
  );
});

const PersonAchievements = memo(function PersonAchievements({ credits, wcaId, isZh, records, results, comps, countryIso2, femaleRecords, femaleNationalComplete }: { credits?: Credits; wcaId: string; isZh: boolean; records: WcaPersonProfile['personal_records']; results: WcaResultRow[] | null; comps: WcaCompetition[] | null; countryIso2?: string; femaleRecords?: FemalePersonRecord[]; femaleNationalComplete?: boolean }) {
  const [member, setMember] = useState<{ wcaId: string; kind: ReturnType<typeof publicMemberBadgeKind>; lifetime: boolean } | null>(null);
  useEffect(() => {
    const request = new AbortController();
    listPublicMembers(request.signal).then(members => {
      const matched = members.find(m => m.wcaId === wcaId);
      if (!request.signal.aborted) setMember({ wcaId, kind: publicMemberBadgeKind(matched), lifetime: matched?.planSlug === 'lifetime' });
    }).catch(() => {
      if (!request.signal.aborted) setMember({ wcaId, kind: null, lifetime: false });
    });
    return () => request.abort();
  }, [wcaId]);
  const [extra, setExtra] = useState<{ wcaId: string; rows: ExplorerAchievement[] } | null>(null);
  const [podiums, setPodiums] = useState<{ wcaId: string; rows: ChampionshipPodiumRow[] } | null>(null);
  const markers = results === null ? null : [...new Set(results.filter(r => !r.live).flatMap(r => [r.regional_single_record, r.regional_average_record]).filter((v): v is string => !!v))].sort().join(',');
  useEffect(() => {
    if (markers === null) return;
    const controller = new AbortController();
    fetchExplorerAchievements(wcaId, markers.split(','), controller.signal, podiums?.wcaId === wcaId ? podiums.rows : EMPTY).then(rows => { if (!controller.signal.aborted) setExtra({ wcaId, rows }); });
    return () => controller.abort();
  }, [wcaId, markers, podiums]);
  const [rows, setRows] = useState<Achievement[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetchWcaPersonChampionshipPodiums(wcaId)
      .then(rows => { if (!cancelled) setPodiums({ wcaId, rows }); })
      .catch(() => { /* Missing championship data must not block other achievements. */ });
    return () => { cancelled = true; };
  }, [wcaId]);
  // The statistics pipeline requires a historical WR. The leaderboard
  // remains authoritative for the three championship podiums.
  const hasWr = markers?.split(',').includes('WR') ?? false;
  useEffect(() => {
    if (!hasWr) return;
    let cancelled = false;
    fetchGrandSlam()
      .then(rows => { if (!cancelled) setRows(rows); })
      .catch(() => { /* Missing optional honours must not block the profile. */ });
    return () => { cancelled = true; };
  }, [hasWr, wcaId]);
  return <GrandSlamBadges credits={credits} rows={hasWr ? rows : EMPTY} wcaId={wcaId} isZh={isZh} records={records} results={results ?? EMPTY} comps={comps ?? EMPTY} countryIso2={countryIso2} femaleRecords={femaleRecords} femaleNationalComplete={femaleNationalComplete} memberKind={member?.wcaId === wcaId ? member.kind : null} memberLifetime={member?.wcaId === wcaId ? member.lifetime : false} extraAchievements={extra?.wcaId === wcaId ? extra.rows : EMPTY} podiums={podiums?.wcaId === wcaId ? podiums.rows : EMPTY} />;
});

export default PersonAchievements;
