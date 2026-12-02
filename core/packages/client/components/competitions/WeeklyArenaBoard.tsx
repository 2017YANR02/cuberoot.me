'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Play } from 'lucide-react';
import { isWcaIdFormat } from '@cuberoot/shared/account';
import { CONTINENT_NAMES, type ContinentCode } from '@cuberoot/shared/continent';
import {
  ACCOUNT_LOCATION_REQUIREMENTS, WEEKLY_ARENA_SLOTS, targetSingleCs,
  type WeeklyArenaAttempt, type WeeklyArenaMe, type WeeklyArenaRow,
} from '@cuberoot/shared/weekly-arena';
import { useDialogMotion } from '@cuberoot/timer-ui/dialog-motion';
import { Flag } from '@cuberoot/timer-ui/country-flag';
import AppLink from '@/components/AppLink';
import { ClearButton } from '@/components/ClearButton';
import { CompactSelect } from '@/components/CompactSelect';
import { RegionPicker } from '@/components/RegionPicker/RegionPicker';
import { WcaPersonIdentity } from '@/components/WcaPersonIdentity';
import { useModalDismiss } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { displayCuberName } from '@/lib/cuber-name-display';
import { countryName } from '@/lib/country-name';
import { personHref } from '@/lib/person-link';
import { formatWcaResult } from '@/lib/wca-format-result';
import { getWeeklyArenaDetails, type WeeklyArenaLeaderboard, type WeeklyArenaDetails, type WeeklyArenaScope } from '@/lib/weekly-arena-api';
import { CompetitionRank } from './CompetitionReport';

export const WEEKLY_BOARD_PAGE = 50;
export const WEEKLY_CONTINENTS: Record<string, ContinentCode> = {
  africa: 'AF', asia: 'AS', europe: 'EU', northAmerica: 'NA', oceania: 'OC', southAmerica: 'SA',
};

const WEEKLY_COUNTRIES = Object.keys(ACCOUNT_LOCATION_REQUIREMENTS);

type Region = { code: string; name: string; nameZh?: string };
type RegionMap = Record<string, Region[]>;
const regionRequests = new Map<string, Promise<Region[]>>();
function loadRegions(iso2: string) {
  const existing = regionRequests.get(iso2);
  if (existing) return existing;
  const request = fetch(`/account-locations/${iso2}.json?v=6`, { cache: 'force-cache' }).then(async response => {
    if (!response.ok) throw new Error('Account locations unavailable');
    return await response.json() as Region[];
  }).catch(() => { regionRequests.delete(iso2); return []; });
  regionRequests.set(iso2, request);
  return request;
}

export function useWeeklyRegions(countries: string) {
  const [regions, setRegions] = useState<RegionMap>({});
  useEffect(() => {
    let active = true;
    const codes = countries.split(',').filter(iso2 => Object.keys(ACCOUNT_LOCATION_REQUIREMENTS[iso2] ?? {}).length);
    if (!codes.length) return;
    void Promise.all(codes.map(async iso2 => [iso2, await loadRegions(iso2)] as const)).then(entries => {
      if (active) setRegions(previous => ({ ...previous, ...Object.fromEntries(entries) }));
    });
    return () => { active = false; };
  }, [countries]);
  return regions;
}

export function weeklyTime(cs: number | null | undefined, project: string, average = false) {
  return cs == null ? '—' : cs === 0 ? '0.00' : formatWcaResult(cs, project, average ? 'average' : 'single');
}

export function weeklySeconds(cs: number | null | undefined, project: string, average = false) {
  const time = weeklyTime(cs, project, average);
  return cs != null && cs >= 0 && !time.includes(':') ? `${time}s` : time;
}

export function weeklyAttemptTime(attempt: WeeklyArenaAttempt, project: string) {
  return weeklyTime(attempt.penalty === 'DNF' ? -1 : attempt.effectiveCs, project) + (attempt.penalty === '+2' ? ' (+2)' : '');
}

export function useWeeklyScopeLabel(regions: RegionMap) {
  const t = useT();
  const isZh = useLang() === 'zh';
  return (country?: string | null, region?: string | null, continent?: string | null) => {
    if (continent && Object.hasOwn(CONTINENT_NAMES, continent)) {
      const name = CONTINENT_NAMES[continent as ContinentCode];
      return t(name.zh, name.en);
    }
    if (!country) return t('全球', 'Worldwide');
    const label = region && regions[country]?.find(item => item.code === region);
    return label ? t(label.nameZh ?? label.name, label.name) : countryName(country, isZh);
  };
}

type BoardProps = {
  data: WeeklyArenaLeaderboard | null; me: WeeklyArenaMe | null; loggedIn: boolean; accountHref: string; zones: RegionMap; scope: WeeklyArenaScope;
  selection: string; offset: number; current: boolean; failed: boolean; locked: boolean; filter(country: string, region: string): void;
  page(offset: number): void; detail(row: WeeklyArenaRow): void; syncLocation(): void;
};

export function WeeklyArenaBoard({ data, me, loggedIn, accountHref, zones, scope, selection, offset, current, failed, locked, filter, page, detail, syncLocation }: BoardProps) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const label = useWeeklyScopeLabel(zones);
  const ownRow = useRef<HTMLTableRowElement>(null);
  const locate = useRef(false);
  const own = me?.entry;
  const empty = data?.totalQualified === 0;
  const location = me?.locationStatus;
  const scopeLabel = label(scope.country, scope.region, scope.continent);
  const showRegions = scope.country && Object.keys(ACCOUNT_LOCATION_REQUIREMENTS[scope.country] ?? {}).length > 0;
  const valid = own?.validAttempts ?? 0;
  const target = own?.qualified && own.top20MeanCs != null && own.top20SumCs != null && own.bestSingleCs != null &&
    own.top20CutoffCs != null && me?.prevCompetitor ? targetSingleCs({
      top20MeanCs: own.top20MeanCs, top20SumCs: own.top20SumCs,
      top20CutoffCs: own.top20CutoffCs, bestSingleCs: own.bestSingleCs,
    }, me.prevCompetitor) : null;
  const myCountry = location?.countryIso2 ?? '';
  const myRegion = location?.regionCode ?? '';
  const regionOptions = [
    { value: '', label: t('全部省份 / 地区', 'All regions') },
    ...(scope.country ? zones[scope.country] ?? [] : []).map(region => ({
      value: region.code, label: t(region.nameZh ?? region.name, region.name),
    })),
  ];
  useEffect(() => {
    if (locate.current && ownRow.current) {
      ownRow.current.scrollIntoView({ block: 'nearest' });
      locate.current = false;
    }
  }, [data]);
  function jump() {
    if (!me?.rank || locked) return;
    if (ownRow.current) ownRow.current.scrollIntoView({ block: 'nearest' });
    else {
      locate.current = true;
      page(Math.floor((me.rank - 1) / WEEKLY_BOARD_PAGE) * WEEKLY_BOARD_PAGE);
    }
  }

  const personal = <div className="weekly-self">
    {!loggedIn ? <AppLink href={accountHref}>{t('登录查看我的位置', 'Sign in to see your rank')}</AppLink>
      : !me ? <span>{t('正在同步个人进度…', 'Loading your progress…')}</span>
      : me.rank != null ? <>
        <button className="weekly-self-rank" type="button" onClick={jump} disabled={locked}>
          <strong>#{me.rank}</strong><span>{scopeLabel}</span>
          <span className="weekly-number">{t('最快 20 把均值', 'Fastest 20 average')} {weeklyTime(own?.top20MeanCs, scope.project, true)}</span>
        </button>
        {me.prevCompetitor && own?.top20MeanCs != null && <div className="weekly-rank-target">
          <span>{t(`距 #${me.prevCompetitor.rank} 差`, `Gap to #${me.prevCompetitor.rank}`)} <b className="weekly-number">
            {weeklySeconds(own.top20MeanCs - me.prevCompetitor.top20MeanCs, scope.project)}</b></span>
          {current && target != null && <strong className="weekly-ahead">{t('反超目标', 'Overtake')} <b className="weekly-number">
            ≤ {weeklySeconds(target, scope.project)}</b></strong>}
        </div>}
      </> : own?.qualified ? <>
        <strong>{t('你不在当前筛选榜单内', 'You’re outside this leaderboard')}</strong>
        <button type="button" className="weekly-inline-link" disabled={locked} onClick={() => filter(myCountry.toLowerCase(), myRegion)}>
          {t(`切回 ${label(myCountry, myRegion)}`, `Switch to ${label(myCountry, myRegion)}`)}</button>
      </> : <>
        <div className="weekly-progress-line">
          <strong>{t('上榜进度', 'To qualify')} <span className="weekly-number">{valid} / {WEEKLY_ARENA_SLOTS}</span></strong>
          {own?.top20MeanCs != null && <span>{t('预估均值', 'Provisional avg')} <strong className="weekly-number">{weeklyTime(own.top20MeanCs, scope.project, true)}</strong></span>}
        </div>
        <progress value={valid} max={WEEKLY_ARENA_SLOTS} aria-label={t('上榜进度', 'Qualification progress')} />
        <span>{t('完成 20 把有效成绩后上榜，按个人最快 20 把的平均用时排名。',
          'Complete 20 valid solves to qualify. Your rank is based on your fastest 20 solves averaged together.')}</span>
      </>}
    {loggedIn && current && me && !location?.locked && (location?.canSyncFromProfile
      ? <button type="button" className="weekly-inline-link" disabled={locked} onClick={syncLocation}>{t('同步并锁定本周地区', 'Sync and lock this week’s region')}</button>
      : !locked && (!myCountry || (Object.keys(ACCOUNT_LOCATION_REQUIREMENTS[myCountry] ?? {}).length > 0 && !myRegion)) &&
        <AppLink href={accountHref}>{t('去账户补全地区', 'Complete your region in Account')}</AppLink>)}
  </div>;

  return <section className="weekly-board" data-empty={empty || undefined} aria-label={t('周擂台赛榜单', 'Weekly Arena standings')}>
    <div className="weekly-board-filters" inert={locked || undefined}>
      <div className="weekly-geography">
        <RegionPicker key={String(locked)} value={selection || 'world'} onChange={value => { if (!locked) filter(value === 'world' ? '' : value, ''); }}
          isZh={isZh} restrictTo={WEEKLY_COUNTRIES} allLabel={t('全球', 'Worldwide')} />
        {showRegions && <CompactSelect value={scope.region ?? ''} ariaLabel={t('省份 / 地区', 'State / region')} showArrow
          label={scope.region ? label(scope.country, scope.region) : regionOptions[0].label} items={regionOptions}
          disabled={locked} onChange={region => filter(selection, region)} triggerClassName="weekly-region-trigger" popupClassName="weekly-region-popup" />}
      </div>
      <div className="weekly-quick">
        <div className="weekly-chips">
          <button className="weekly-chip" type="button" aria-pressed={!selection} disabled={locked} onClick={() => filter('', '')}>{t('全球', 'Worldwide')}</button>
          {myCountry && <button className="weekly-chip" type="button" aria-pressed={scope.country === myCountry && !scope.region} disabled={locked}
            onClick={() => filter(myCountry.toLowerCase(), '')}>{label(myCountry)}</button>}
          {myCountry && myRegion && <button className="weekly-chip" type="button" aria-pressed={scope.country === myCountry && scope.region === myRegion} disabled={locked}
            onClick={() => filter(myCountry.toLowerCase(), myRegion)}>{label(myCountry, myRegion)}</button>}
        </div>
        {data && <span>{t(`${data.totalQualified} 人上榜`, `${data.totalQualified} ranked`)}</span>}
      </div>
    </div>

    {empty && personal}
    <div className="weekly-table-scroll">
      {!empty && <table className="weekly-table">
        <thead><tr><th scope="col">{t('名次', 'Rank')}</th><th scope="col" className="wca-person-column">{t('选手', 'Cuber')}</th><th scope="col">{t('最快 20 把均值', 'Fastest 20 average')}</th></tr></thead>
        <tbody>{data?.rows.map(row => {
          const mine = row.entryId === own?.entryId;
          const name = displayCuberName(row.displayName || t('选手', 'Cuber'), isZh);
          return <tr key={row.entryId} ref={mine ? ownRow : undefined} data-own={mine || undefined}>
            <td><CompetitionRank rank={row.rank} final={data.season.status === 'finalized'} podium /></td>
            <td><WcaPersonIdentity wcaId={row.wcaId} linked={false}
              flag={row.countryCode && <Flag iso2={row.countryCode} spanClassName="country-flag" imgClassName="country-flag-ct" />}>
              <span className="competition-arena-identity-lines">
                <button className="weekly-row-detail" type="button" disabled={locked}
                  aria-label={t(`查看 ${name} 的最快 20 把`, `View ${name}’s fastest 20 solves`)} onClick={() => detail(row)}>{name}</button>
                <small>{row.countryCode && <>{label(row.countryCode, row.regionCode)} </>}{t(`${row.totalAttempts} 把`, `${row.totalAttempts} solves`)}</small>
              </span>
            </WcaPersonIdentity></td>
            <td><strong className="weekly-row-average weekly-number">{weeklySeconds(row.top20MeanCs, scope.project, true)}</strong>
              <small>{t('最快', 'Best')} <span className="weekly-number">{weeklyTime(row.bestSingleCs, scope.project)}</span></small></td>
          </tr>;
        })}</tbody>
      </table>}
      {!data?.rows.length && <p className="weekly-board-empty" role="status">
        {failed ? t('榜单暂时无法加载', 'Could not load standings') : data ? t('这个范围还没有选手上榜', 'No ranked cubers in this region yet') : t('正在加载榜单…', 'Loading standings…')}
      </p>}
    </div>
    {data && data.totalQualified > WEEKLY_BOARD_PAGE && <nav className="weekly-pagination" aria-label={t('榜单分页', 'Standings pages')}>
      <button type="button" className="competition-secondary" disabled={locked || offset === 0} onClick={() => page(Math.max(0, offset - WEEKLY_BOARD_PAGE))}>{t('上一页', 'Previous')}</button>
      <span>{Math.floor(offset / WEEKLY_BOARD_PAGE) + 1} / {Math.ceil(data.totalQualified / WEEKLY_BOARD_PAGE)}</span>
      <button type="button" className="competition-secondary" disabled={locked || offset + WEEKLY_BOARD_PAGE >= data.totalQualified}
        onClick={() => page(offset + WEEKLY_BOARD_PAGE)}>{t('下一页', 'Next')}</button>
    </nav>}

    {!empty && personal}
  </section>;
}

export function WeeklyArenaDetailDialog({ week, row, project, error, onClose, onReplay }: {
  week: string; row: WeeklyArenaRow; project: string; error: string; onClose(): void; onReplay(attemptId: string, attemptNumber: number): void;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const id = useId();
  const panel = useRef<HTMLElement>(null);
  const [data, setData] = useState<WeeklyArenaDetails | null>(null);
  const [failed, setFailed] = useState(false);
  const { motionRef, close } = useDialogMotion(onClose, { sheet: true });
  const backdrop = useModalDismiss(close);
  useEffect(() => {
    const restoreFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panel.current?.querySelector('button')?.focus();
    return () => restoreFocus?.focus();
  }, []);
  useEffect(() => {
    const request = new AbortController();
    void getWeeklyArenaDetails(week, row.entryId, request.signal).then(result => {
      if (!request.signal.aborted) setData(result);
    }).catch(() => {
      if (!request.signal.aborted) setFailed(true);
    });
    return () => request.abort();
  }, [week, row.entryId]);
  const entry = data?.entry ?? row;

  return createPortal(<div className="weekly-modal-backdrop" ref={motionRef} {...backdrop}>
    <section ref={panel} className="weekly-modal" role="dialog" aria-modal="true" aria-labelledby={id} data-site-surface="panel">
      <header><h2 id={id}>{t('最快 20 把成绩', 'Fastest 20 solves')}</h2>
        <ClearButton variant="standalone" onClick={close} ariaLabel={t('关闭', 'Close')} /></header>
      <div className="weekly-detail-summary">
        <WcaPersonIdentity wcaId={entry.wcaId} linked={false}
          flag={entry.countryCode && <Flag iso2={entry.countryCode} spanClassName="country-flag" imgClassName="country-flag-ct" />}>
          <strong>{displayCuberName(entry.displayName || t('选手', 'Cuber'), isZh)}</strong>
        </WcaPersonIdentity>
        {entry.wcaId && isWcaIdFormat(entry.wcaId) && <AppLink className="weekly-inline-link" href={personHref(entry.wcaId)}
          target="_blank" rel="noopener noreferrer">{t('WCA 资料', 'WCA profile')}</AppLink>}
      </div>
      <div className="weekly-detail-meta">
        <span>{t('最快 20 把均值', 'Fastest 20 average')} <strong className="weekly-number">{weeklySeconds(entry.top20MeanCs, project, true)}</strong></span>
        <span>{t(`共 ${entry.totalAttempts} 把`, `${entry.totalAttempts} solves`)}</span>
      </div>
      {data?.top20Attempts.some(attempt => attempt.hasReplay) && <p className="weekly-detail-replay-hint">
        <Play size={12} aria-hidden />{t('点击带播放图标的成绩查看 3D 复盘', 'Select a solve marked with a play icon to view its 3D replay')}
      </p>}
      {data ? <ol className="weekly-detail-attempts">
        {data.top20Attempts.map((attempt, index) => {
          const best = index === 0;
          const cutoff = index === WEEKLY_ARENA_SLOTS - 1;
          const time = weeklyAttemptTime(attempt, project);
          const content = <><span>#{index + 1}{best ? t(' 最快', ' Best') : cutoff ? t(' 门槛', ' Cutoff') : ''}</span>
            <strong>{time}{attempt.hasReplay && <Play size={11} aria-hidden />}</strong></>;
          const attrs = { className: 'weekly-slot', 'data-best': best || undefined, 'data-cutoff': cutoff || undefined };
          return <li key={attempt.attemptId}>{attempt.hasReplay
            ? <button {...attrs} type="button" aria-label={t(`播放第 ${index + 1} 名成绩的 3D 复盘，${time}`,
              `Play 3D replay for solve ranked ${index + 1}, ${time}`)}
            onClick={() => onReplay(attempt.attemptId, attempt.attemptNumber)}>{content}</button>
            : <div {...attrs}>{content}</div>}</li>;
        })}
      </ol> : <p role="status">{failed ? t('成绩明细暂时无法加载', 'Could not load solves') : t('正在加载成绩…', 'Loading solves…')}</p>}
      {error && <p className="weekly-error" role="alert">{error}</p>}
    </section>
  </div>, document.body);
}
