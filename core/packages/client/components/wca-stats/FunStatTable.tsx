'use client';
import type { ReactNode } from 'react';
import { tr } from '@/i18n/tr';
import { formatBestPodiumFinisher, computeMbldPodiumPoints } from '@/app/[lang]/wca/fun-stats/_helpers';
import { FUN_EVENTS as ACTIVE_EVENTS, BEST_TYPE_EVENTS, NO_AVERAGE, type FunStat } from '@cuberoot/shared/site-assistant';
import AppLink from '@/components/AppLink';
import PersonLink from '@/components/PersonLink';
import { EventIcon } from '@/components/EventIcon';
import { Flag } from '@/components/Flag';
import { RecordBadge } from '@/components/RecordBadge/RecordBadge';
import { countryName } from '@/lib/country-name';
import { CompCell } from '@/components/CompCell/CompCell';
import { ResultMedia } from '@/components/wca-results/ResultMedia';
import { formatWcaResult } from '@/lib/wca-format-result';
import { useT } from "@/hooks/useT";
export interface ApiResp { total?: number; rows?: Record<string, unknown>[]; year?: number; updatedAt?: string; years?: number[]; events?: string[]; penalties?: number[]; self?: Record<string, unknown> | null }

// ── 表格渲染(按 shape 分流)──
export function FunStatTable({ stat, rows, resp, isZh, kind, event, sort }: {
  stat: FunStat; rows: Record<string, unknown>[]; resp: ApiResp; isZh: boolean;
  kind: 'single' | 'average'; event: string; sort: 'solve' | 'attempt' | 'rounds';
}) {
  const t = useT();
  const personCell = (r: any) => (
    <span className="fun-cell-person">
      <PersonLink wcaId={r.wcaId} name={r.name ?? ''} isZh={isZh}
        flag={<><Flag iso2={r.iso2 ?? ''} spanClassName="country-flag" imgClassName="country-flag-ct" />{' '}</>} />
    </span>
  );
  const compCell = (r: any) => {
    if (!r.compId) return r.compName || '—';
    const date = stat.shape === 'recordsComp' ? r.startDate : stat.shape === 'bestPodiums' ? r.compDate : null;
    return (
      <span className="fun-cell-comp">
        <AppLink href={'/wca/comp/' + encodeURIComponent(r.compId)}>
          <CompCell compId={r.compId} compName={r.compName} isZh={isZh} date={date ?? null}
            country={r.compIso2 ?? (r.wcaId ? null : r.iso2)} />
        </AppLink>
      </span>
    );
  };
  const regionCell = (r: any) => (
    <span className="fun-cell-region">
      <Flag iso2={r.iso2 ?? ''} spanClassName="country-flag" imgClassName="country-flag-ct" />
      <span>{r.iso2 ? countryName(r.iso2, isZh) : (r.name ?? r.countryId)}</span>
    </span>
  );
  const solveCell = (r: any) => <span>{r.solve}<span className="fun-cell-sub"> / {r.attempt}</span></span>;

  if (rows.length === 0) {
    return <div className="fun-stats-empty">{t('暂无数据', 'No data')}</div>;
  }

  // A 各地综合排行(矩阵)
  if (stat.shape === 'countrySor') {
    const penalties = resp.penalties ?? [];
    const hideEv = (ev: string) => stat.fixed?.type === 'average' && NO_AVERAGE.has(ev);  // 平均榜下无平均项目不成列
    return (
      <div className="fun-stats-table-scroll sticky-scroll">
        <table className="fun-stats-table fun-stats-matrix sticky-thead">
          <thead>
            <tr>
              <th>{t('名次', 'Rank')}</th>
              <th>{t('地区', 'Region')}</th>
              <th>{t('名次和', 'Sum')}</th>
              {ACTIVE_EVENTS.map(ev => hideEv(ev) ? null : <th key={ev}><EventIcon event={ev} className="fun-evt-icon" /></th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r: any, i: number) => (
              <tr key={`${r.countryId ?? ''}-${i}`}>
                <td>{r.rank}</td>
                <td>{regionCell(r)}</td>
                <td className="fun-cell-strong">{r.sum}</td>
                {ACTIVE_EVENTS.map((ev, i) => {
                  if (hideEv(ev)) return null;
                  const v = r.perEventRank?.[i] ?? 0;
                  const isPenalty = v > 0 && penalties[i] !== undefined && v === penalties[i];
                  return <td key={ev} className={isPenalty ? 'fun-cell-penalty' : (v > 0 && v <= 10 ? 'fun-cell-top' : '')}>{v > 0 ? v : '—'}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // 通用表头 + 行
  type Col = { h: string; cell: (r: any) => ReactNode; cls?: string };
  let cols: Col[] = [];
  switch (stat.shape) {
    case 'medals':
      cols = [
        { h: '#', cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell },
        { h: t('金', 'Gold'), cell: r => r.gold },
        { h: t('银', 'Silver'), cell: r => r.silver },
        { h: t('铜', 'Bronze'), cell: r => r.bronze },
        { h: t('合计', 'Sum'), cell: r => r.sum, cls: 'fun-cell-strong' },
      ];
      break;
    case 'countPerson':
      cols = [
        { h: '#', cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell },
        { h: t(stat.countLabelZh ?? '次数', stat.countLabelEn ?? 'Count'), cell: r => r.count, cls: 'fun-cell-strong' },
      ];
      break;
    case 'countComp':
      cols = [
        { h: '#', cell: r => r.rank },
        { h: t('比赛', 'Competition'), cell: compCell },
        { h: t(stat.countLabelZh ?? '人数', stat.countLabelEn ?? 'Count'), cell: r => r.count, cls: 'fun-cell-strong' },
      ];
      break;
    case 'misser':
      cols = [
        { h: t('名次', 'Rank'), cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell },
        { h: t('地区', 'Region'), cell: regionCell },
        { h: t('个人最佳', 'Personal Record'), cell: r => <ResultMedia wcaId={r.wcaId} eventId={event} value={r.value} kind={kind} />, cls: 'fun-cell-strong' },
      ];
      break;
    case 'recordsPerson':
      cols = [
        { h: '#', cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell },
        { h: t('分数', 'Score'), cell: r => r.score, cls: 'fun-cell-strong' },
        { h: 'WR', cell: r => r.wr }, { h: 'CR', cell: r => r.cr }, { h: 'NR', cell: r => r.nr },
      ];
      break;
    case 'recordsComp':
      cols = [
        { h: '#', cell: r => r.rank },
        { h: t('比赛', 'Competition'), cell: compCell },
        { h: t('日期', 'Date'), cell: r => r.startDate },
        { h: t('分数', 'Score'), cell: r => r.score, cls: 'fun-cell-strong' },
        { h: 'WR', cell: r => r.wr }, { h: 'CR', cell: r => r.cr }, { h: 'NR', cell: r => r.nr },
      ];
      break;
    case 'oldestRecords':
      cols = [
        { h: t('名次', 'Rank'), cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell },
        { h: t('天数', 'Days'), cell: r => r.standingDays, cls: 'fun-cell-strong' },
        { h: t('项目', 'Event'), cell: r => <span className="fun-cell-evt"><EventIcon event={r.eventId} className="fun-evt-icon" /></span> },
        { h: t('类型', 'Type'), cell: r => r.type === 'average' ? t('平均', 'Average') : t('单次', 'Single') },
        { h: t('成绩', 'Result'), cell: r => <ResultMedia wcaId={r.wcaId} compId={r.compId} eventId={r.eventId} value={r.value} kind={r.type} /> },
        { h: t('纪录', 'Record'), cell: r => <RecordBadge record={r.record} iso2={r.iso2} variant="inline" /> },
        { h: t('比赛', 'Competition'), cell: compCell },
      ];
      break;
    case 'solvesPerson':
      cols = [
        { h: t('名次', 'Rank'), cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell },
        ...(stat.needsYear ? [
          { h: t('复原', 'Solves'), cell: (r: any) => r.solve.toLocaleString(), cls: sort === 'solve' ? 'fun-cell-strong' : undefined },
          { h: t('尝试', 'Attempts'), cell: (r: any) => r.attempt.toLocaleString(), cls: sort === 'attempt' ? 'fun-cell-strong' : undefined },
          { h: t('轮次', 'Rounds'), cell: (r: any) => r.rounds.toLocaleString(), cls: sort === 'rounds' ? 'fun-cell-strong' : undefined },
        ] : [{ h: t('复原 / 尝试', 'Solves / Attempts'), cell: solveCell, cls: 'fun-cell-strong' }]),
      ];
      break;
    case 'solvesPersonComp':
      cols = [
        { h: t('名次', 'Rank'), cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell },
        { h: t('复原 / 尝试', 'Solves / Attempts'), cell: solveCell, cls: 'fun-cell-strong' },
        { h: t('比赛', 'Competition'), cell: compCell },
      ];
      break;
    case 'solvesComp':
      cols = [
        { h: t('名次', 'Rank'), cell: r => r.rank },
        { h: t('比赛', 'Competition'), cell: compCell },
        { h: t('复原 / 尝试', 'Solves / Attempts'), cell: solveCell, cls: 'fun-cell-strong' },
      ];
      break;
    case 'top100': {
      // 格式化类型取 stat 固定 type(F 无 typeToggle,全局 kind 会停在 'single' → 误格式化 333fm 平均)
      const top100Kind: 'single' | 'average' = stat.fixed?.type === 'average' ? 'average' : 'single';
      cols = [
        { h: t('名次', 'Rank'), cell: r => r.rank },
        { h: t('选手', 'Cuber'), cell: personCell },
        { h: t('占席数', 'Appearances'), cell: r => r.appearances, cls: 'fun-cell-strong' },
        { h: t('最佳成绩', 'Best Result'), cell: r => <ResultMedia wcaId={r.wcaId} eventId={event} value={r.bestValue} kind={top100Kind} /> },
      ];
      break;
    }
  }

  // B7 领奖台:特殊(含三人 + 合计)
  if (stat.shape === 'bestPodiums') {
    const bestType = BEST_TYPE_EVENTS.has(event);
    const fmtSum = (r: any) => {
      if (event === '333mbf') {
        const pts = computeMbldPodiumPoints(r.podium);
        return pts ? tr({ zh: `${pts.sum} 分`, en: `${pts.sum} pts` }) : '—';
      }
      return formatBestPodiumFinisher(r.sumValue, event);
    };
    // 平均列 = 领奖台三人成绩均值(SPEC B7.6)。333fm 合计为厘步×3 → /300;mbf 按有效领奖台得分均值展示。
    const fmtAvg = (r: any) => {
      if (event === '333mbf') {
        const pts = computeMbldPodiumPoints(r.podium);
        return pts ? tr({ zh: `${(pts.sum / pts.count).toFixed(2)} 分`, en: `${(pts.sum / pts.count).toFixed(2)} pts` }) : '—';
      }
      const v = r.sumValue;
      if (!v || v <= 0) return '—';
      if (event === '333fm') return (v / 300).toFixed(2);
      return formatWcaResult(Math.round(v / 3), event, bestType ? 'single' : 'average');
    };
    return (
      <div className="fun-stats-table-scroll sticky-scroll">
        <table className="fun-stats-table sticky-thead">
          <thead>
            <tr>
              <th>#</th><th>{t('比赛', 'Competition')}</th><th>{t('日期', 'Date')}</th>
              <th>{t('合计', 'Sum')}</th><th>{t('平均', 'Average')}</th><th>{t('第一', 'First')}</th><th>{t('第二', 'Second')}</th><th>{t('第三', 'Third')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r: any, i: number) => (
              <tr key={`${r.compId ?? ''}-${i}`}>
                <td>{r.rank}</td>
                <td>{compCell(r)}</td>
                <td>{r.compDate}</td>
                <td className="fun-cell-strong">{fmtSum(r)}</td>
                <td>{fmtAvg(r)}</td>
                {r.podium?.map((p: any) => (
                  <td key={p.pos}>
                    {p.wcaId ? <PersonLink wcaId={p.wcaId} name={p.name ?? ''} isZh={isZh} /> : '—'}
                    {p.wcaId && <span className="fun-cell-sub"> {formatBestPodiumFinisher(p.value, event)}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const rowKey = (r: any) => [stat.id, r.wcaId, r.compId, r.eventId, r.type, r.countryId].join(':');
  return (
    <div className="fun-stats-table-scroll sticky-scroll">
      <table className="fun-stats-table sticky-thead">
        <thead><tr>{cols.map((c, i) => <th key={i} className={c.cell === personCell ? 'wca-person-column' : undefined}>{c.h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r: any) => (
            <tr key={rowKey(r)}>{cols.map((c, i) => <td key={i} className={c.cls}>{c.cell(r)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
