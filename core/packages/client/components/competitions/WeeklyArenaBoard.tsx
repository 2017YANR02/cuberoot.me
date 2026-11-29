'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CONTINENT_NAMES, type ContinentCode } from '@cuberoot/shared/continent';
import {
  ACCOUNT_LOCATION_REQUIREMENTS, WEEKLY_ARENA_SLOTS, targetSingleCs,
  type WeeklyArenaAttempt, type WeeklyArenaMe, type WeeklyArenaRow,
} from '@cuberoot/shared/weekly-arena';
import { useDialogMotion } from '@cuberoot/timer-ui/dialog-motion';
import AppLink from '@/components/AppLink';
import { ClearButton } from '@/components/ClearButton';
import { CompactSelect } from '@/components/CompactSelect';
import { RegionPicker } from '@/components/RegionPicker/RegionPicker';
import { useModalDismiss } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { displayCuberName } from '@/lib/cuber-name-display';
import { countryName } from '@/lib/country-name';
import { nextQuery } from '@/lib/auth-store';
import { WEEKLY_ARENA_PATH } from '@/lib/competition-links';
import { formatWcaResult } from '@/lib/wca-format-result';
import { getWeeklyArenaDetails, type WeeklyArenaLeaderboard, type WeeklyArenaDetails, type WeeklyArenaScope } from '@/lib/weekly-arena-api';
import { ArenaIdentity } from './CompetitionArenaParts';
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
    if (!region) return countryName(country, isZh);
    const label = regions[country]?.find(item => item.code === region);
    return label ? t(label.nameZh ?? label.name, label.name) : region;
  };
}

type BoardProps = {
  data: WeeklyArenaLeaderboard | null; me: WeeklyArenaMe | null; loggedIn: boolean; zones: RegionMap; scope: WeeklyArenaScope;
  selection: string; offset: number; current: boolean; failed: boolean; locked: boolean; filter(country: string, region: string): void;
  page(offset: number): void; detail(row: WeeklyArenaRow): void; syncLocation(): void;
};

export function WeeklyArenaBoard({ data, me, loggedIn, zones, scope, selection, offset, current, failed, locked, filter, page, detail, syncLocation }: BoardProps) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const label = useWeeklyScopeLabel(zones);
  const ownRow = useRef<HTMLTableRowElement>(null);
  const locate = useRef(false);
  const own = me?.entry;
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

  return <section className="weekly-board" aria-label={t('周擂台赛榜单', 'Weekly Arena standings')}>
    <div className="weekly-board-filters" inert={locked || undefined}>
      <div className="weekly-geography">
        <RegionPicker value={selection || 'world'} onChange={value => { if (!locked) filter(value === 'world' ? '' : value, ''); }}
          isZh={isZh} restrictTo={WEEKLY_COUNTRIES} allLabel={t('全球', 'Worldwide')} />
        {showRegions && <CompactSelect value={scope.region ?? ''} ariaLabel={t('省份 / 地区', 'State / region')}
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

    <div className="weekly-table-scroll">
      <table className="weekly-table">
        <thead><tr><th scope="col">{t('名次', 'Rank')}</th><th scope="col" className="wca-person-column">{t('选手', 'Cuber')}</th><th scope="col">{t('Top-20 均值', 'Top-20 avg')}</th></tr></thead>
        <tbody>{data?.rows.map(row => {
          const mine = row.entryId === own?.entryId;
          const name = row.displayName || t('选手', 'Cuber');
          return <tr key={row.entryId} ref={mine ? ownRow : undefined} data-own={mine || undefined}>
            <td><CompetitionRank rank={row.rank} final={data.season.status === 'finalized'} podium /></td>
            <td><ArenaIdentity person={{ name, wcaId: row.wcaId, countryCode: row.countryCode }} subtitle={
              <small>{row.countryCode ? <>{label(row.countryCode, row.regionCode)} · </> : null}{t(`${row.totalAttempts} 把`, `${row.totalAttempts} solves`)}</small>
            } /></td>
            <td><button className="weekly-row-detail" type="button" disabled={locked}
              aria-label={t(`查看 ${displayCuberName(name, isZh)} 的 Top-20`, `View ${displayCuberName(name, isZh)}’s Top 20`)}
              onClick={() => detail(row)}>{weeklyTime(row.top20MeanCs, scope.project, true)}</button>
              <small>{t('最快', 'Best')} {weeklyTime(row.bestSingleCs, scope.project)}</small></td>
          </tr>;
        })}</tbody>
      </table>
      {!data?.rows.length && <p className="weekly-board-empty" role="status">
        {failed ? t('榜单暂时无法加载', 'Could not load standings') : data ? t('这个范围还没有选手上榜', 'No ranked cubers in this region yet') : t('正在加载榜单…', 'Loading standings…')}
      </p>}
      {data && data.totalQualified > WEEKLY_BOARD_PAGE && <nav className="weekly-pagination" aria-label={t('榜单分页', 'Standings pages')}>
        <button type="button" className="competition-secondary" disabled={locked || offset === 0} onClick={() => page(Math.max(0, offset - WEEKLY_BOARD_PAGE))}>{t('上一页', 'Previous')}</button>
        <span>{Math.floor(offset / WEEKLY_BOARD_PAGE) + 1} / {Math.ceil(data.totalQualified / WEEKLY_BOARD_PAGE)}</span>
        <button type="button" className="competition-secondary" disabled={locked || offset + WEEKLY_BOARD_PAGE >= data.totalQualified}
          onClick={() => page(offset + WEEKLY_BOARD_PAGE)}>{t('下一页', 'Next')}</button>
      </nav>}
    </div>

    <div className="weekly-self">
      {!loggedIn ? <AppLink href={`/account${nextQuery(WEEKLY_ARENA_PATH)}`} prefetch={false}>{t('登录参赛，查看我的位置', 'Sign in to compete and see your rank')}</AppLink>
        : !me ? <span>{t('正在同步个人进度…', 'Loading your progress…')}</span>
        : me.rank != null ? <>
          <button className="weekly-self-rank" type="button" onClick={jump} disabled={locked}>
            <strong>#{me.rank}</strong><span>{scopeLabel}</span>
            <span className="weekly-number">Top-20 {weeklyTime(own?.top20MeanCs, scope.project, true)}</span>
          </button>
          {me.prevCompetitor && own?.top20MeanCs != null && <span>
            {t(`距 #${me.prevCompetitor.rank} 差 ${weeklyTime(own.top20MeanCs - me.prevCompetitor.top20MeanCs, scope.project)}`,
              `Gap to #${me.prevCompetitor.rank} · ${weeklyTime(own.top20MeanCs - me.prevCompetitor.top20MeanCs, scope.project)}`)}
            {current && target != null && <strong className="weekly-ahead"> {t(`下把 ≤ ${weeklyTime(target, scope.project)} 即可反超`,
              `Pass them with a ${weeklyTime(target, scope.project)} or faster`)}</strong>}
          </span>}
          {current && own?.top20CutoffCs != null && <span>{t(`下把 < ${weeklyTime(own.top20CutoffCs, scope.project)} 即可提高计分`,
            `Beat ${weeklyTime(own.top20CutoffCs, scope.project)} to improve your score`)}</span>}
        </> : own?.qualified ? <>
          <strong>{t('你不在当前筛选榜单内', 'You’re outside this leaderboard')}</strong>
          <button type="button" className="weekly-inline-link" disabled={locked} onClick={() => filter(myCountry.toLowerCase(), myRegion)}>
            {t(`切回 ${label(myCountry, myRegion)}`, `Switch to ${label(myCountry, myRegion)}`)}</button>
        </> : <>
          <div className="weekly-progress-line">
            <strong>{t(`已完 ${valid} / ${WEEKLY_ARENA_SLOTS} 把`, `${valid} / ${WEEKLY_ARENA_SLOTS} valid solves`)}</strong>
            {own?.top20MeanCs != null && <span>{t('预估均值', 'Provisional avg')} {weeklyTime(own.top20MeanCs, scope.project, true)}</span>}
          </div>
          <progress value={valid} max={WEEKLY_ARENA_SLOTS} aria-label={t('上榜进度', 'Qualification progress')} />
          {current && <span>{t(`还差 ${WEEKLY_ARENA_SLOTS - valid} 把有效成绩上榜`, `${WEEKLY_ARENA_SLOTS - valid} more valid solves to qualify`)}</span>}
        </>}
      {loggedIn && current && me && !location?.locked && (location?.canSyncFromProfile
        ? <button type="button" className="weekly-inline-link" disabled={locked} onClick={syncLocation}>{t('同步并锁定本周地区', 'Sync and lock this week’s region')}</button>
        : (!myCountry || (Object.keys(ACCOUNT_LOCATION_REQUIREMENTS[myCountry] ?? {}).length > 0 && !myRegion)) &&
          <AppLink prefetch={false} href={`/account${nextQuery(WEEKLY_ARENA_PATH)}`}>{t('去账户补全地区', 'Complete your region in Account')}</AppLink>)}
    </div>
  </section>;
}

export function WeeklyArenaDetailDialog({ week, row, project, onClose, onReplay }: {
  week: string; row: WeeklyArenaRow; project: string; onClose(): void; onReplay(attemptId: string): void;
}) {
  const t = useT();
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
    void getWeeklyArenaDetails(week, row.entryId, request.signal).then(setData).catch(() => {
      if (!request.signal.aborted) setFailed(true);
    });
    return () => request.abort();
  }, [week, row.entryId]);

  return createPortal(<div className="weekly-modal-backdrop" ref={motionRef} {...backdrop}>
    <section ref={panel} className="weekly-modal" role="dialog" aria-modal="true" aria-labelledby={id} data-site-surface="panel">
      <header><h2 id={id}>{t('Top-20 成绩明细', 'Top-20 solves')}</h2>
        <ClearButton variant="standalone" onClick={close} ariaLabel={t('关闭', 'Close')} /></header>
      <div className="weekly-detail-summary">
        <ArenaIdentity person={{ name: row.displayName || t('选手', 'Cuber'), wcaId: row.wcaId, countryCode: row.countryCode }} />
        <strong>{weeklyTime(row.top20MeanCs, project, true)}</strong>
      </div>
      {data ? <ol className="weekly-detail-attempts">
        {data.top20Attempts.map((attempt, index) => <li key={attempt.attemptId}>
          <button className="weekly-slot" type="button" disabled={!attempt.hasReplay} onClick={() => onReplay(attempt.attemptId)}>
            <span>#{index + 1}</span><strong>{weeklyAttemptTime(attempt, project)}</strong>
          </button>
        </li>)}
      </ol> : <p role="status">{failed ? t('成绩明细暂时无法加载', 'Could not load solves') : t('正在加载成绩…', 'Loading solves…')}</p>}
    </section>
  </div>, document.body);
}
