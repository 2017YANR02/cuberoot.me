'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck } from '@app-foundation/icons/lucide';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { authHeaders, handleApi } from '@/lib/admin-api';
import { sessionFetch } from '@/lib/session-fetch';
import { SOURCES, STEP, type TrafficSource } from '@/lib/admin-traffic';
import { HOUR, type Interval, type Period } from '@/lib/admin-traffic-history';
import { blocks, protectionTotal, rankedGroups, resultOf, type BlockGroup, type Breakdown } from '@/lib/admin-protection';

const number = (n: number) => n.toLocaleString();
const clock = (n: number) => new Date(n + 8 * HOUR).toISOString().slice(11,16);
const date = (n: number) => new Date(n + 8 * HOUR).toISOString().slice(5,10);
const percent = (part: number, total: number) => (100 * part / total).toFixed(1) + '%';

function useBreakdown(range: Period, source: TrafficSource, end: number, refresh: number, enabled: boolean) {
  const [data, setData] = useState<{ key: string; result: Breakdown | null }>();
  const key = [range,source,end,refresh].join('/');
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    void sessionFetch('/api/admin/traffic?range=' + range + '&breakdown=' + source + '&end=' + end, {
      cache: 'no-store', headers: authHeaders(false), signal: controller.signal,
    }).then(response => handleApi<Breakdown>(response)).then(result => {
      if (!controller.signal.aborted) setData({ key, result: result.end === end ? result : null });
    }).catch(() => {
      if (!controller.signal.aborted) setData({ key, result: null });
    });
    return () => controller.abort();
  }, [enabled, key, range, source, end]);
  return data?.key === key ? data.result : undefined;
}

type Props = {
  source: TrafficSource;
  onSource: (source: TrafficSource) => void;
  range: Period;
  points: Interval[];
  names: Record<TrafficSource, string>;
  refresh: number;
  describe: (point: Interval) => string;
  ticks: string[];
};

function GroupRow({ row, total, cdn }: { row: BlockGroup; total: number; cdn: boolean }) {
  const t = useT();
  const count = blocks(row);
  const wave = row.kind === 'wave';
  const title = wave ? t('疑似分布式抓取', 'Suspected distributed crawling')
    : row.kind === 'bot' ? row.label : t('其他或身份不明', 'Other or unidentified');
  const targets = [
    row.pages && t('详情页 ' + number(row.pages), number(row.pages) + ' detail pages'),
    row.assets && t('静态资源 ' + number(row.assets), number(row.assets) + ' assets'),
    row.api && t('接口 ' + number(row.api), number(row.api) + ' API calls'),
    row.other && t('其他请求 ' + number(row.other), number(row.other) + ' other requests'),
  ].filter(Boolean);
  return <li className="traffic-guard__row">
    <div className="traffic-guard__name">
      <strong>{title}</strong>
      {wave && <span>{date(row.end - STEP)} {clock(row.end - STEP)}–{clock(row.end)}　{row.label.replace('/', ' ')}　{t(number(row.ips) + ' 个 IP', number(row.ips) + ' IPs')}</span>}
      <b>{t('拦截 ' + number(count) + ' 次', number(count) + ' blocked')}</b>
    </div>
    <div className="traffic-guard__track" aria-hidden="true">
      <span style={{width: percent(row.limited, total)}} />
      <span style={{width: percent(row.denied, total)}} />
    </div>
    <div className="traffic-guard__extra">
      {row.limited > 0 && <span>{t('限流 ', 'Limited ')}{number(row.limited)}</span>}
      {row.denied > 0 && <span>{t('拒绝 ', 'Denied ')}{number(row.denied)}</span>}
      {!cdn && targets.map(label => <span key={String(label)}>{label}</span>)}
    </div>
    {wave && <div className="traffic-guard__outcome">{t(
      '这组 IP 另有 ' + number(row.successful) + ' 次直接读取详情页成功。',
      number(row.successful) + ' additional direct detail requests from these IPs succeeded.'
    )}</div>}
  </li>;
}

export function TrafficProtection({ range, points, names, refresh, describe, ticks, source, onSource }: Props) {
  const t = useT();
  const [selected, setSelected] = useState<number | null>(null);
  const end = points.at(-1)!.end;
  const duration = end - points[0].start;
  const current = points.find(p => p.end === selected);
  const scope = current ? [current] : points;
  const sourceTotal = protectionTotal(points, source);
  const total = current ? protectionTotal(scope, source) : sourceTotal;
  const recent = range === '2h' || range === '1d';
  const detail = useBreakdown(range, source, end, refresh, recent && !!sourceTotal && blocks(sourceTotal) > 0);
  const groups = rankedGroups(detail?.groups ?? [], scope, source);
  const accounted = groups.reduce((sum, g) => sum + blocks(g), 0);
  const values = points.map(p => resultOf(p, source));
  const max = Math.max(...values.map(v => v ? blocks(v) : -1));
  const peak = values.findLastIndex(v => v != null && blocks(v) === max);
  const cdn = source === 'cdn';
  const missing = t('缺少记录', 'No coverage');
  const count = total ? blocks(total) : 0;
  const units = cdn ? t('次防火墙拦截', 'firewall blocks') : t('次请求被拦', 'requests blocked');
  const metrics = SOURCES.map(id => {
    const sums = protectionTotal(points, id);
    const n = sums && blocks(sums);
    const requests = points.reduce((s,p) => s + (resultOf(p,id) ? p[id]?.requests ?? 0 : 0), 0);
    const sub = !sums ? missing : sums.observed < duration
      ? t('覆盖 ', 'Coverage ') + percent(sums.observed,duration)
      : id === 'cdn' ? t('防火墙拦截', 'Firewall blocks')
        : requests ? t('占请求 ', 'Share ') + percent(blocks(sums),requests) : t('无请求', 'No requests');
    return { value: id, label: <span className="traffic-view__total" data-source={id}>
      <span>{names[id]}</span><strong>{n == null ? '—' : number(n)}</strong><small>{sub}</small>
    </span> };
  });
  return <div className="traffic-guard" data-source={source}>
    <LiquidGlassChips<TrafficSource> className="traffic-view__sources" ariaLabel={t('拦截来源', 'Protection source')}
      value={source} items={metrics} onChange={id => { onSource(id); setSelected(null); }} />
    <div className="traffic-view__caption">{t('按所选范围汇总拒绝和限流。验证不计入拦截，各线路分开统计。',
      'Totals include denials and rate limits across the selected period. Challenges are excluded. Sources may overlap.')}</div>
    {sourceTotal ? <>
      <div className="traffic-guard__heading">
        <h4><ShieldCheck size={18} aria-hidden="true"/>{current ? describe(current) : t('拦截趋势', 'Blocked requests')}</h4>
        {current ? <button type="button" className="traffic-guard__link" onClick={() => setSelected(null)}>
          {t('查看整个时段', 'Show full period')}</button>
          : max > 0 && <button type="button" className="traffic-guard__link" onClick={() => setSelected(points[peak].end)}>
            {t('最高 ', 'Peak ')}{describe(points[peak])}　{number(max)}</button>}
      </div>
      <div className="traffic-guard__chart" role="group" aria-label={t('选择时段查看拦截明细', 'Select an interval to inspect blocks')}>
        {values.map((value,i) => {
          const p = points[i];
          const label = describe(p) + '　' + (value ? number(blocks(value)) + ' ' + units : missing);
          return <button key={p.end} className="traffic-guard__bar" type="button" title={label} aria-label={label} disabled={!value}
            aria-pressed={p === current} data-partial={p.covered[source] > 0 && p.covered[source] < p.end - p.start || undefined}
            onClick={() => setSelected(p === current ? null : p.end)}>
            {value && blocks(value) > 0 && <span style={{height: percent(blocks(value),max)}}>
              <i style={{height: percent(value.limited,blocks(value))}} />
            </span>}
          </button>;
        })}
      </div>
      <div className="traffic-view__ticks">{ticks.map((tick,i) => <span key={i}>{tick}</span>)}</div>
      {total && <>
        <div className="traffic-guard__legend" aria-live="polite">
          <strong>{number(count)} {units}</strong>
          <span>{t('限流 ', 'Rate limited ')}{number(total.limited)}</span>
          <span>{t('拒绝 ', 'Denied ')}{number(total.denied)}</span>
        </div>
        {total.observed < (current ? current.end - current.start : duration) &&
          <div className="traffic-view__caption">{t('斜纹时段缺少完整记录，只统计有防护明细的时段。', 'Striped intervals have incomplete data. Totals only use available protection records.')}</div>}
        <div className="traffic-guard__heading"><h4>{t('拦截了哪些请求', 'What was blocked')}</h4>
          {recent && detail && accounted <= count && groups.some(g => g.kind !== 'unknown') &&
            <span className="traffic-view__ratio">{t('爬虫标识或疑似抓取 ', 'Crawler labels or suspected crawls ')}
              {number(groups.reduce((sum,g) => sum + (g.kind === 'unknown' ? 0 : blocks(g)),0))}
              {t(' 次', ' blocks')}</span>}
        </div>
        {!count ? <p className="traffic-view__caption">{t('有记录的时段内没有拦截。', 'No blocks in the recorded intervals.')}</p>
          : !recent ? <p className="traffic-view__caption">{t('长期归档只保存汇总。切换到 2 小时或 1 天，可查看近期的爬虫标识和抓取行为。',
            'The archive stores totals only. Select 2h or 1d for recent crawler labels and activity.')}</p>
          : detail === undefined ? <p className="traffic-view__caption" role="status">{t('正在读取拦截明细…','Loading block details…')}</p>
          : !detail || accounted > count ? <p role="status" className="traffic-view__caption">{t(
            '明细暂时无法与汇总对齐，请刷新后重试。', 'Breakdown unavailable or inconsistent. Refresh to retry.')}</p>
          : <>
            <ul className="traffic-guard__list">{groups.slice(0,5).map((row,i) => <GroupRow key={i} row={row} total={count} cdn={cdn}/>)}</ul>
            {groups.length > 5 && <details className="admin-overview__disclosure">
              <MoreToggle as="summary">{t('其余 ', 'More groups ')}{groups.length - 5}</MoreToggle>
              <ul className="traffic-guard__list">{groups.slice(5).map((row,i) => <GroupRow key={i} row={row} total={count} cdn={cdn}/>)}</ul>
            </details>}
            {(detail.partial || accounted < count) && <div className="traffic-view__caption">{t(
              '可查到 ' + number(accounted) + ' 次拦截的明细，共 ' + number(count) + ' 次。日志或来源排行可能不完整。',
              'Details cover ' + number(accounted) + ' of ' + number(count) + ' blocks. Logs or rankings may be incomplete.')}</div>}
          </>}
        <div className="traffic-guard__checks">
          {cdn ? <>
            <span>{t('发起验证 ', 'Challenges ')}{number(total.challenges)}</span>
            <span>{t('通过验证 ', 'Solved ')}{number(total.solved)}</span>
          </> : <>
            {source === 'web' && <span>{t('核心页被拦 ', 'Core page blocks ')}{number(total.core)}</span>}
            <span>{t('限制名单中的爬虫成功读取 ', 'Successful reads by listed crawlers ')}{number(total.bulk)}</span>
          </>}
        </div>
        <div className="traffic-view__caption">{cdn
          ? t('爬虫名称来自请求标识，身份未经核实。防火墙事件和 CDN 请求口径不同。', 'Crawler names are self-reported. Firewall events and CDN requests are counted separately.')
          : t('爬虫可伪装浏览器，身份不明的请求也可能来自正常用户。疑似分布式抓取指 5 秒内相同标识从至少 8 个 IP 直访至少 8 个不同详情页。',
            'Labels can be spoofed. Unknown requests may include visitors. A suspected crawl means one browser signature directly requested at least 8 distinct detail pages from 8 or more IPs in 5 seconds.')}</div>
      </>}
    </> : <div className="admin-dashboard__empty" role="status">{t(
      '这条线路在所选时段缺少防护记录，无法判断拦截次数。', 'Protection records are unavailable for this source and period.')}</div>}
  </div>;
}
