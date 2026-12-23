'use client';

import { useEffect, useState } from 'react';
import { HelpCircle, RefreshCw } from '@app-foundation/icons/lucide';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import { SkeletonBlock } from '@/components/ContentSkeleton';
import { CompactSelect } from '@/components/CompactSelect';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { authHeaders, handleApi } from '@/lib/admin-api';
import { sessionFetch } from '@/lib/session-fetch';
import { BUCKETS, SOURCES, STEP, hourTotal, type TrafficPoint, type TrafficSource } from '@/lib/admin-traffic';
import { COUNT, DAY, HOUR, interval, PERIODS, WIDTH, type Period, type Interval, type chartHistory } from '@/lib/admin-traffic-history';
import { TrafficProtection } from './TrafficProtection';
import './traffic-overview.css';

const format = (n: number | null) => n == null ? '—' : n.toLocaleString();
const beijing = (time: number) => new Date(time + 8 * 3600_000).toISOString();
const clock = (time: number) => beijing(time).slice(11, 16);
const day = (ms: number) => beijing(ms).slice(5, 10);
function period(row: Interval, range: Period) {
  const { start, end } = row;
  if (range === '2h') return clock(start) + '–' + clock(end);
  if (range === '30d') return day(start) + (end - start === DAY ? '' : ' 00:00–' + clock(end));
  if (range === '90d') return day(start) + ' – ' + day(end - 1) + (end - start === 3 * DAY ? '' : ' ' + clock(end));
  const extra = day(start) !== day(end) && clock(end) !== '00:00' ? day(end) + ' ' : '';
  return day(start) + ' ' + clock(start) + '–' + extra + (clock(end) === '00:00' ? '24:00' : clock(end));
}

type Chart = ReturnType<typeof chartHistory> & { savedAt: number; offline: boolean };
function useHistory(range: Period, refresh: number) {
  const [data, setData] = useState<{ range: Period; chart: Chart } | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Period | null>(null);
  useEffect(() => {
    if (range === '2h') return;
    const controller = new AbortController();
    setPending(true);
    setError(null);
    void sessionFetch('/api/admin/traffic?range=' + range, {
      cache: 'no-store', headers: authHeaders(false), signal: controller.signal,
    }).then(async response => {
      if (response.status === 401 || response.status === 403) setData(null);
      const chart = await handleApi<Chart>(response);
      if (chart.points.length !== COUNT[range]) throw Error('Invalid historical response');
      if (!controller.signal.aborted) setData({ range, chart });
    }).catch(() => {
      if (!controller.signal.aborted) setError(range);
    }).finally(() => {
      if (!controller.signal.aborted) setPending(false);
    });
    return () => controller.abort();
  }, [range, refresh]);
  const chart = data?.range === range ? data.chart : null;
  return { chart, failed: error === range, loading: pending || (!chart && error !== range) };
}

export function useTrafficSnapshot(refresh: number) {
  const [points, setPoints] = useState<TrafficPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    let controller: AbortController | undefined;
    let last = 0;
    function load() {
      if (document.hidden || controller || Date.now() - last < STEP) return;
      last = Date.now();
      const active = new AbortController();
      controller = active;
      setLoading(true);
      void sessionFetch('/api/admin/traffic', {
        cache: 'no-store', headers: authHeaders(false), signal: active.signal,
      }).then(async response => {
        if (response.status === 401 || response.status === 403) setPoints([]);
        const data = await handleApi<{ points: TrafficPoint[] }>(response);
        if (data.points.length !== BUCKETS) throw Error('Incomplete response');
        if (active.signal.aborted) return;
        setPoints(data.points);
        setFailed(false);
      }).catch(() => {
        if (!active.signal.aborted) setFailed(true);
      }).finally(() => {
        if (!active.signal.aborted) setLoading(false);
        controller = undefined;
      });
    }
    load();
    const timer = window.setInterval(load, STEP);
    document.addEventListener('visibilitychange', load);
    return () => {
      controller?.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, [refresh, retry]);
  return { points, loading, failed, revision: refresh + retry, reload: () => setRetry(value => value + 1) };
}

export function TrafficOverview(live: ReturnType<typeof useTrafficSnapshot>) {
  const t = useT();
  const [mode, setMode] = useState<'traffic' | 'protection'>('protection');
  const [source, setSource] = useState<TrafficSource>('web');
  const [selection, select] = useState<number | null>(null);
  const [range, setRange] = useState<Period>('2h');
  const recent = range === '2h';
  const revision = (live.points.at(-1)?.end ?? 0) + live.revision;
  const history = useHistory(range, revision);
  const { loading, failed } = recent ? live : history;
  const { chart } = history;
  const points = recent ? live.points.map(row => interval(row, STEP)) : chart?.points ?? [];
  const labels: Record<Period, string> = {
    '2h': t('2 小时', '2h'), '1d': t('1 天', '1d'), '3d': t('3 天', '3d'),
    '7d': t('7 天', '7d'), '30d': t('30 天', '30d'), '90d': t('90 天', '90d'),
  };
  const steps: Record<Period, string> = {
    '2h': t('每 5 分钟', '5 min'), '1d': t('每小时', 'Hourly'), '3d': t('每 3 小时', '3-hour intervals'),
    '7d': t('每 6 小时', '6-hour intervals'), '30d': t('每天', 'Daily'), '90d': t('每 3 天', '3-day intervals'),
  };
  const names = { cdn: 'Vercel CDN', web: t('阿里云网页', 'Aliyun web'), api: t('阿里云 API', 'Aliyun API') };
  const end = points.at(-1)?.end;
  const complete = points.every(row => row.covered[source] === WIDTH[range]);
  // Sparse historical reports cover different numbers of hours. Comparing their
  // raw sums would make the start of full collection look like a traffic surge.
  const hourly = WIDTH[range] > HOUR && points.some(row => row.covered[source] < row.end - row.start);
  const values = points.map(row => {
    const count = row[source]?.requests;
    if (count == null) return null;
    return hourly ? count / (row.covered[source] / HOUR) : count;
  });
  const available = values.filter(n => n != null).length;
  const max = Math.max(...values.map(n => n ?? -1));
  const peak = max >= 0 ? values.lastIndexOf(max) : -1;
  const focus = points.findIndex(row => row.end === selection);
  const index = focus >= 0 ? focus : peak >= 0 ? peak : points.length - 1;
  const point = points[index];
  const item = point?.[source];
  const origin = source !== 'cdn' ? point?.[source] : null;
  const stats = source === 'cdn' ? point?.cdn.actions : origin && 'denied' in origin ? origin : null;
  const total = values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  const multiple = complete && total > 0 && item?.requests != null
    ? (item.requests * points.length / total).toFixed(1) : null;
  const metric = (id: TrafficSource) => recent ? hourTotal(points, id) : chart?.current[id]?.requests ?? null;
  const coverage = chart?.current.covered[source] ?? 0;
  const duration = chart ? chart.current.end - chart.current.start : 0;
  const hours = (ms: number) => t(format(ms / HOUR) + ' 小时', format(ms / HOUR) + 'h');
  const singleBar = !recent && available === 1 && points.length > 1;
  const showDay = singleBar && range !== '1d' && peak === points.length - 1;
  const average = hourly && values[index] != null ? format(Math.round(values[index])) : null;
  const ticks = [0, 1, 2, 3, 4].map(i => {
    const time = i === 4 ? end ?? 0 : points[Math.round(points.length * i / 4)]?.start ?? 0;
    if (recent || range === '1d') return clock(time);
    if (WIDTH[range] < DAY) return day(time) + ' ' + clock(time);
    return day(i === 4 ? time - 1 : time);
  });
  const change = (id: TrafficSource) => {
    const total = metric(id);
    if (total == null) return t('暂无数据', 'No data');
    if (chart && chart.current.covered[id] < duration) {
      const pct = (100 * chart.current.covered[id] / duration).toFixed(1) + '%';
      return t('覆盖 ' + pct, pct + ' coverage');
    }
    const prev = chart?.previous;
    const prior = recent ? hourTotal(points, id, true)
      : prev && prev.covered[id] === duration ? prev[id]?.requests : null;
    if (prior == null || (!prior && total)) return t('暂无对比', 'No comparison');
    if (total === prior) return t('与上期持平', 'Unchanged');
    const delta = Math.abs((total - prior) * 100 / prior).toFixed(1) + '%';
    return total > prior ? t('上升 ', 'Up ') + delta : t('下降 ', 'Down ') + delta;
  };
  const missing = t('暂无数据', 'No data');
  return <section className="admin-dashboard__panel traffic-view" data-site-surface="panel"
    data-source={source} data-range={range} aria-busy={loading} aria-label={t('双线路流量', 'Traffic by source')}>
    <div className="traffic-view__header">
      <h3>{t('双线路流量', 'Traffic by source')}
        <InfoTooltip icon={HelpCircle} iconSize={15} ariaLabel={t('流量统计说明', 'How traffic is counted')}
          content={t('短时按 5 分钟统计，长期按小时或天汇总。阿里云网页包含主站和直连。各线路可能记录同一次访问，请求数不等于访客数。', 'History uses hourly and daily counts. Aliyun web includes the main and direct hosts. Sources may overlap. Requests are not unique visitors.')} />
      </h3>
      <LiquidGlassChips<'traffic' | 'protection'> ariaLabel={t('查看内容', 'View')}
        value={mode} onChange={setMode} items={[
          { value: 'traffic', label: t('访问流量', 'Traffic') },
          { value: 'protection', label: t('防爬与拦截', 'Protection') },
        ]} />
      <div className="traffic-view__updated">
        {end && <span>{beijing(end).slice(5, 10)} {clock(end)} {t('北京时间', 'UTC+8')}</span>}
        <button className="traffic-view__action" type="button" onClick={live.reload} disabled={loading}>
          <RefreshCw size={14}/>{loading ? t('更新中', 'Updating') : t('刷新流量', 'Refresh traffic')}
        </button>
      </div>
    </div>
    <div className="traffic-view__meta">
      <CompactSelect<Period> ariaLabel={t('流量时间范围', 'Traffic period')} align="start" keyboardListNavigation
        value={range} label={labels[range]} valueText={labels[range]} showArrow
        items={PERIODS.map(id => ({ value: id, label: labels[id] }))}
        onChange={id => { setRange(id); select(null); }} />
      {end != null && <>
        <span>{day(points[0].start)} {clock(points[0].start)} – {day(end)} {clock(end)}</span>
        <span>{steps[range]}</span>
      </>}
    </div>
    {chart?.offline && <p role="status" className="admin-dashboard__notice">{t('暂时无法读取最新归档，显示本机副本。', 'Showing a local copy while the latest archive is unavailable.')} {day(chart.savedAt)} {clock(chart.savedAt)}</p>}
    {failed && <p role="status" className="admin-dashboard__notice">{points.length
      ? t('更新失败，保留上次数据。', 'Update failed. Showing the previous snapshot.')
      : !recent ? t('历史记录暂不可用，请稍后刷新。', 'History unavailable. Refresh to retry.') : t('未能读取流量，请检查服务器连接和 Vercel 登录后重试。', 'Check the server connection and Vercel sign-in, then retry.')}</p>}
    {end == null ? loading && <SkeletonBlock className="admin-dashboard__chart" /> : <>
      {mode === 'protection' ? <TrafficProtection points={points} range={range} names={names} refresh={live.revision}
        source={source} onSource={id => { setSource(id); select(null); }}
        describe={row => period(row, range)} ticks={ticks} /> : <>
      {source === 'cdn' && <div className="traffic-view__caption">{t(
        'Vercel CDN 统计网页、图片、脚本等请求，也包含爬虫。一次访问可能产生多次请求。',
        'Vercel CDN counts requests for pages, images and scripts, including bots. One visit can generate many requests.'
      )}</div>}
      <div className="traffic-view__caption">{recent ? t('最近 1 小时请求数，对比前 1 小时', 'Requests in the last hour compared with the previous hour')
        : t('所选时段的请求数，仅在两期数据完整时对比上期', 'Recorded requests. Changes compare complete periods only.')}</div>
      <LiquidGlassChips<TrafficSource> className="traffic-view__sources" ariaLabel={t('流量来源', 'Traffic source')}
        value={source} onChange={id => { setSource(id); select(null); }}
        items={SOURCES.map(id => ({ value: id, label: <span className="traffic-view__total" data-source={id}>
          <span>{names[id]}</span><strong>{format(metric(id))}</strong><small>{change(id)}</small>
        </span> }))} />
      {singleBar && <div className="traffic-view__readout" role="status">
        <span>{t(
          names[source] + ' 在这段时间里只记录了 ' + hours(coverage) + '，都在同一根柱子里。其他时段缺少记录，流量未知。',
          'Only ' + hours(coverage) + ' of ' + names[source] + ' data are available, all in one bar. Traffic in the other intervals is unknown.'
        )}</span>
        {showDay && <button className="traffic-view__action" type="button" onClick={() => { setRange('1d'); select(null); }}>
          {t('查看最近 24 小时', 'Show last 24 hours')}
        </button>}
      </div>}
      <div className="traffic-view__readout">
        <strong>{names[source]}</strong>
        <span>{period(point, range)}</span>
        <b>{item?.requests == null ? missing : average != null
          ? t('平均每小时 ' + average + ' 次', average + ' requests/hour')
          : t(format(item.requests) + ' 次', format(item.requests) + ' requests')}</b>
        {average != null && item?.requests != null && <span className="traffic-view__ratio">
          {t('共 ' + format(item.requests) + ' 次', format(item.requests) + ' total')}
        </span>}
        {multiple && <span className="traffic-view__ratio">{t('区间均值的 ' + multiple + ' 倍', multiple + '× the period average')}</span>}
        {!recent && item?.requests != null && point.covered[source] < WIDTH[range] &&
          <span className="traffic-view__ratio">{t('仅记录 ', 'Only ') + hours(point.covered[source])}</span>}
        {peak >= 0 && !singleBar && <button className="traffic-view__action" type="button" onClick={() => select(null)} disabled={index === peak}>
          {index !== peak ? t('查看最高值', 'Show highest') : hourly
            ? t('小时均值最高', 'Highest hourly average')
            : complete ? t('区间峰值', 'Peak') : t('已记录最高值', 'Highest recorded')}
        </button>}
      </div>
      {available > 0 ? <>
        <div className="traffic-view__plot" aria-hidden="true">
          {points.map((row, i) => {
            const value = values[i];
            return <div key={row.end} data-picked={i === index || undefined} data-gap={value == null || undefined}
              data-partial={value != null && row.covered[source] < WIDTH[range] || undefined}
              onPointerEnter={e => { if (e.pointerType === 'mouse') select(row.end); }}
              onClick={() => select(row.end)}>
              <span style={{ height: ((value ?? 0) * 100 / Math.max(1, max)) + '%' }} />
            </div>;
          })}
        </div>
        <div className="traffic-view__ticks">{ticks.map((tick, i) => <span key={i}>{tick}</span>)}</div>
        <input className="traffic-view__slider" type="range" min={0} max={points.length - 1} value={index}
          aria-label={t('选择流量时段', 'Select traffic interval')}
          aria-valuetext={period(point, range) + ' ' + names[source] + ' ' + (item?.requests == null ? missing :
            average != null ? t('平均每小时 ' + average + ' 次', average + ' requests/hour') : format(item.requests))}
          onChange={e => select(points[Number(e.target.value)].end)} />
      </> : <p role="status" className="admin-dashboard__empty">{source === 'cdn'
        ? t('Vercel 暂无请求数据，请检查登录后刷新。', 'Vercel data is unavailable. Check sign-in and refresh.')
        : t('阿里云暂未返回这段时间的数据。', 'No Aliyun data for this period.')}</p>}
      {!recent && !complete && <div role="status" className="traffic-view__coverage">
        {coverage < duration ? t('最近 ' + labels[range] + '累计记录了 ' + hours(coverage) + '。斜纹表示记录不完整。',
          hours(coverage) + ' recorded over ' + labels[range] + '. Stripes indicate incomplete coverage.')
          : t('最后一根柱子只统计到今天 ' + clock(end) + '。', 'The last bar includes today through ' + clock(end) + '.')}
        {hourly && t('柱高按有记录的小时平均计算。', ' Bars show the average per recorded hour.')}
      </div>}
      {recent && available > 0 && available < BUCKETS && <div role="status" className="traffic-view__caption">
        {t('缺少 ' + (BUCKETS - available) + ' 个时段，空缺处未计入合计。', (BUCKETS - available) + ' intervals missing. Incomplete totals are hidden.')}
      </div>}
      {stats ? <dl className="traffic-view__details">
        <div><dt>{t('拒绝访问', 'Denied')}</dt><dd>{format(stats.denied)}</dd></div>
        <div><dt>{t('限流', 'Rate limited')}</dt><dd>{format(stats.limited)}</dd></div>
        {'challenges' in stats ? <>
          <div><dt>{t('发起验证', 'Challenges')}</dt><dd>{format(stats.challenges)}</dd></div>
          <div><dt>{t('通过验证', 'Solved')}</dt><dd>{format(stats.solved)}</dd></div>
        </> : <>
          <div><dt>{t('浏览器被拦', 'Browser blocks')}</dt><dd>{format(stats.browserDenied)}</dd></div>
          <div><dt>{t('服务报错', 'Server errors')}</dt><dd>{format(stats.errors)}</dd></div>
        </>}
      </dl> : available > 0 && <div className="traffic-view__caption">{origin && 'countsOnly' in origin
        ? t('该时段的旧报表只保留了请求数，缺少完整的防护明细。', 'Older reports only include request counts. Protection details are incomplete.')
        : t('该时段暂无防护明细。', 'Protection details unavailable for this interval.')}</div>}
      {stats && 'coreDenied' in stats && (stats.coreDenied > 0 || stats.bulkAllowed > 0) &&
        <div className="traffic-view__caption">{t(
          '核心页面被拦 ' + format(stats.coreDenied) + ' 次，限制名单中的爬虫成功读取 ' + format(stats.bulkAllowed) + ' 次。',
          format(stats.coreDenied) + ' blocks on core pages and ' + format(stats.bulkAllowed) + ' successful reads by listed crawlers.'
        )}</div>}
      {stats && <div className="traffic-view__caption">{source === 'cdn'
        ? t('所选时段内的防火墙事件和 CDN 请求分别计数。', 'Firewall events for the selected interval are counted separately from CDN requests.')
        : t('浏览器被拦按请求标识统计，包含自动化访问，不能直接判断有多少人被误拦。', 'Blocked browser identifiers can include automation. Counts do not establish how many people were affected.')}</div>}
      </>}
    </>}
  </section>;
}
