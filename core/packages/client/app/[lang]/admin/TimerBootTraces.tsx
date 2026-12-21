'use client';

import { useEffect, useState } from 'react';
import MoreToggle from '@/components/MoreToggle';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';
import { apiUrl } from '@/lib/api-base';
import { authHeaders, handleApi } from '@/lib/admin-api';
import { sessionFetch } from '@/lib/session-fetch';

interface Observation {
  ms: number;
  guard?: number;
  client?: number;
  domReady?: number;
  loaded?: number;
  retry?: number;
  freeze?: number;
  resume?: number;
  tasks?: number;
  taskMs?: number;
  longestMs?: number;
  hydrate?: number;
  imported?: number;
  timeout?: number;
  incompatible?: number;
  recovered?: number;
  ttfb?: number;
  connect?: number;
  dns?: number;
  net?: string;
  online: boolean;
  hidden: boolean;
  hiddenMs: number;
  changes: number;
  worker?: boolean;
  count?: number;
  cached?: number;
  bytes?: number;
  missing?: string[];
  slow?: { file: string; ms: number; bytes: number }[];
}

interface Failure {
  boot_id: string;
  attempted_at: string;
  path: string;
  os: string;
  os_major: number | null;
  failure_kind: string;
  diagnostic_code: string | null;
  error_message: string | null;
  evidence: { url?: string; message: string }[] | null;
  trace: {
    browser: string;
    release: string;
    route: string;
    failure?: Observation;
    success?: Observation;
    pending?: Observation;
    exit?: Observation;
  };
}

type Dimension = 'browser' | 'os' | 'route' | 'release';
interface Day {
  day: string;
  attempts: number;
  successes: number;
  failures: number;
  timeouts: number;
  runtime?: number;
  incompatible?: number;
  recovered: number;
  hidden: number;
  pending: number;
  early: number;
  loading: number;
  exits: number;
}
interface Report {
  options: Record<Dimension, string[] | null>;
  daily: Day[];
  incomplete?: { state: string; n: number }[];
  stages: { stage: string; outcome: string; n: number; percentiles: number[] }[];
  recent: Failure[];
}

const percent = (n: number, total: number) => total ? (100 * n / total).toFixed(2) + '%' : '—';
const ms = (value?: number) => value === undefined ? '—' : value + ' ms';
const size = (value?: number) => value === undefined ? '—' : (value / 1024).toFixed(1) + ' KiB';

function FailureTimeline({ event, kind }: { event: Failure; kind: string }) {
  const t = useT();
  const { trace } = event;
  const d = trace.failure;
  const recovery = trace.success?.recovered;
  // Early marks survive partial snapshots sent during page teardown.
  const last = { ...d, ...trace.pending, ...trace.exit, ...(recovery !== undefined ? trace.success : {}) };
  const points: [string, number | undefined][] = [
    [t('收到首字节', 'First byte'), d?.ttfb],
    [t('启动检测开始', 'Guard started'), d?.guard],
    [t('客户端脚本开始执行', 'Client instrumentation started'), last.client],
    [t('文档解析完成', 'DOM ready'), last.domReady],
    [t('页面加载完成', 'Window loaded'), last.loaded],
    [t('重试首屏资源', 'Initial asset retry'), last.retry],
    [t('首次冻结', 'First freeze'), last.freeze],
    [t('首次恢复执行', 'First resume'), last.resume],
    [t('计时器初始化', 'Timer initialization'), last.hydrate],
    [t('计时器模块就绪', 'Timer module loaded'), last.imported],
    [d?.timeout !== undefined ? t('触发超时', 'Timed out') : kind, d?.ms],
    [t('仍未启动', 'Still waiting'), trace.pending?.ms],
    [t('页面离开', 'Page left'), trace.exit?.ms],
    [t('恢复并完成渲染', 'Recovered and rendered'), recovery],
  ];
  return <details className="admin-boot__event">
    <MoreToggle as="summary">
      <strong>{event.path}&ensp;{kind}{recovery !== undefined && ' ' + t('已恢复', 'Recovered')}</strong>
      <span>{trace.browser}&ensp;{event.os} {event.os_major}&ensp;{trace.route}&ensp;{trace.release}</span>
      <time dateTime={event.attempted_at}>{new Date(event.attempted_at).toISOString().slice(0, 19).replace('T', ' ')} UTC</time>
    </MoreToggle>
    <ol className="admin-boot__timeline">
      {points.filter(([, time]) => time !== undefined).sort((a, b) => a[1]! - b[1]!).map(([label, time]) =>
        <li key={label}><time>{ms(time)}</time>{label}</li>)}
    </ol>
    {d && <>
      <p>{t('启动检测后的前台耗时', 'Visible time since guard started')} {ms(Math.max(0, d.ms - (d.guard ?? 0) - d.hiddenMs))}</p>
      <p>{d.hidden ? t('报错时在后台', 'Hidden at failure') : t('报错时在前台', 'Visible at failure')}
        {' '}{t('累计隐藏', 'Time hidden')} {ms(d.hiddenMs)}&ensp;{t('可见性变化', 'Visibility changes')} {d.changes}</p>
      {d.tasks !== undefined && <p>{t('主线程长任务数', 'Main thread long tasks')} {d.tasks}
        &ensp;{t('总耗时', 'Total duration')} {ms(d.taskMs)}&ensp;{t('最长耗时', 'Longest task')} {ms(d.longestMs)}</p>}
      <p>{d.online ? t('在线', 'Online') : t('离线', 'Offline')} {d.net} DNS {ms(d.dns)}&ensp;{t('连接', 'Connection')} {ms(d.connect)}
        {d.worker && ' Service Worker'}</p>
      {d.count !== undefined && <p>{t('已记录资源', 'Recorded assets')} {d.count}&ensp;{t('缓存命中估计', 'Estimated cache hits')} {d.cached}&ensp;{t('传输量', 'Transferred')} {size(d.bytes)}</p>}
      {!!d.slow?.length && <><strong>{t('耗时最长的资源', 'Slowest resources')}</strong>
        {d.slow.map((asset, i) => <p key={i}><code>{asset.file}</code>&ensp;{ms(asset.ms)}&ensp;{size(asset.bytes)}</p>)}</>}
      {!!d.missing?.length && <p>{t('未观察到完成的脚本（可能缺少性能记录）', 'Scripts without a completion entry (timing data may be missing)')}&ensp;{d.missing.join(', ')}</p>}
    </>}
    <p>{event.diagnostic_code} {event.error_message}</p>
    {event.evidence?.map((item, index) => <p key={index}>{item.message} {item.url}</p>)}
  </details>;
}

export default function TimerBootTraces({ revision, kinds }: { revision: number; kinds: Record<string, string> }) {
  const t = useT();
  const [filters, setFilters] = useState({ days: '7', browser: '', os: '', route: '', release: '' });
  const [data, setData] = useState<Report>();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    const query = new URLSearchParams({ view: 'trace', v: '4' });
    for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
    setLoading(true);
    setFailed(false);
    void sessionFetch(apiUrl('/v1/timer/boot-stats?' + query), {
      headers: authHeaders(false), cache: 'no-store', signal: abort.signal,
    }).then(handleApi<Report>).then(result => {
      if (!result.daily) throw new Error('Missing timer traces');
      if (!abort.signal.aborted) setData(result);
    }).catch(() => {
      if (!abort.signal.aborted) setFailed(true);
    }).finally(() => {
      if (!abort.signal.aborted) setLoading(false);
    });
    return () => abort.abort();
  }, [filters, revision]);

  const dimensions: Record<Dimension, string> = {
    browser: t('浏览器', 'Browser'), os: t('操作系统', 'OS'), route: t('线路', 'Delivery'), release: t('发布版本', 'Release'),
  };
  const lifecycle: Record<string, string> = {
    hidden: t('页面隐藏', 'Hidden'), visible: t('回到前台', 'Visible again'),
    frozen: t('页面冻结', 'Frozen'), resumed: t('恢复执行', 'Resumed'),
    cached: t('进入往返缓存', 'In back-forward cache'), left: t('离开页面', 'Page left'),
    reload: t('自动重新加载', 'Automatic reload'), unknown: t('无后续信号', 'No further signal'),
  };
  const stages: Record<string, string> = {
    client: t('启动检测至客户端脚本执行', 'Guard to client instrumentation'),
    react: t('客户端脚本执行至计时器初始化', 'Client instrumentation to timer initialization'),
    longest: t('最长主线程任务', 'Longest main thread task'),
    tasks: t('主线程长任务总耗时', 'Total duration of long tasks'),
    ttfb: t('首字节', 'First byte'), hydrate: t('启动检测至计时器初始化', 'Guard to timer initialization'),
    visible: t('启动检测后的前台耗时', 'Visible time since guard started'),
    imported: t('加载计时器模块', 'Timer module load'), render: t('首次渲染', 'First render'), total: t('启动至结果', 'Time to outcome'),
  };
  const total = data?.daily.reduce((sum, row) => ({
    attempts: sum.attempts + row.attempts, successes: sum.successes + row.successes,
    failures: sum.failures + row.failures, timeouts: sum.timeouts + row.timeouts,
    runtime: sum.runtime + (row.runtime ?? 0), incompatible: sum.incompatible + (row.incompatible ?? 0),
    early: sum.early + row.early, loading: sum.loading + row.loading, exits: sum.exits + row.exits,
    recovered: sum.recovered + row.recovered, pending: sum.pending + row.pending, hidden: sum.hidden + row.hidden,
  }), { runtime: 0, incompatible: 0, attempts: 0, successes: 0, failures: 0, timeouts: 0, recovered: 0, pending: 0, hidden: 0, early: 0, loading: 0, exits: 0 });
  return <section className="admin-boot__traces">
    <h3>{t('计时器启动分析', 'Timer startup analysis')}</h3>
    <div className="admin-boot__filters">
      <label>{t('时间范围', 'Period')}<select className="admin-boot__filter" value={filters.days} onChange={e => setFilters({ ...filters, days: e.target.value })}>
        {[7, 30, 90].map(days => <option key={days} value={days}>{days} {t('天', 'days')}</option>)}
      </select></label>
      {(Object.keys(dimensions) as Dimension[]).map(key => <label key={key}>{dimensions[key]}
        <select className="admin-boot__filter" value={filters[key]} onChange={e => setFilters({ ...filters, [key]: e.target.value })}>
          <option value="">{t('全部', 'All')}</option>
          {Array.from(new Set([...(data?.options[key] ?? []), filters[key]])).filter(Boolean).map(value =>
            <option key={value} value={value}>{value === 'origin' ? t('自有服务器', 'Origin') : value === 'unknown' ? t('未知', 'Unknown') : value}</option>)}
        </select>
      </label>)}
    </div>
    {loading ? <LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator>
      : failed ? <p role="alert">{t('启动统计加载失败，请刷新重试。', 'Could not load startup statistics. Refresh to retry.')}</p>
      : !data || !total?.attempts ? <p>{t('暂无匹配的新版启动记录。', 'No matching startup traces yet.')}</p>
      : <>
        <dl className="admin-boot__metrics">
          <div><dt>{t('启动次数', 'Attempts')}</dt><dd>{total.attempts}</dd></div>
          <div><dt>{t('成功率', 'Success rate')}</dt><dd>{percent(total.successes, total.attempts)}</dd></div>
          <div><dt>{t('超时率', 'Timeout rate')}</dt><dd>{percent(total.timeouts, total.attempts)}</dd></div>
          <div><dt>{t('未收到结果', 'No outcome')}</dt><dd>{total.attempts - total.successes - total.failures}</dd></div>
        </dl>
        {!!data.incomplete?.length && <details>
          <MoreToggle as="summary">{t('未收到结果时最后记录的页面状态', 'Last observed state for incomplete starts')}</MoreToggle>
          <ul>{data.incomplete.map(row => <li key={row.state}>{lifecycle[row.state] ?? lifecycle.unknown} {row.n}</li>)}</ul>
        </details>}
        <p>{t('浏览器不兼容', 'Unsupported browser')} {total.incompatible}</p>
        <p>{t('启动成功后发生运行错误的次数', 'Starts with a subsequent runtime error')} {total.runtime}</p>
        <p>{t('超时', 'Timeouts')} {total.timeouts}&ensp;{t('计时器初始化前', 'Before timer initialization')} {total.early}&ensp;{t('加载计时器模块时', 'Loading timer module')} {total.loading}</p>
        <p>{t('超时时在后台', 'Hidden at timeout')} {total.hidden}&ensp;{t('等待时离开', 'Left while waiting')} {total.exits}&ensp;{t('满 60 秒仍未启动', 'Still waiting at 60 s')} {total.pending}&ensp;{t('超时后恢复', 'Recovered after timeout')} {total.recovered}</p>
        <p>{t('仅统计新版网页。分母为全部启动次数，超时后恢复仍计入首次失败。后续状态可重叠。', 'New web reports only. Rates use all attempts. Recovery does not erase the initial failure. Follow-up counts can overlap.')}</p>
        <details open><MoreToggle as="summary">{t('每日趋势', 'Daily trends')} UTC</MoreToggle>
          <div className="admin-boot__table"><table><thead><tr>
            {[t('日期', 'Date'), t('启动', 'Attempts'), t('成功率', 'Success rate'), t('失败', 'Failures'), t('超时率', 'Timeout rate'), t('超时', 'Timeouts'), t('恢复', 'Recovered')].map(x => <th key={x}>{x}</th>)}
          </tr></thead><tbody>{data.daily.map(row => <tr key={row.day}>
            <td>{row.day}</td><td>{row.attempts}</td><td>{percent(row.successes, row.attempts)}</td><td>{row.failures}</td>
            <td>{percent(row.timeouts, row.attempts)}</td><td>{row.timeouts}</td><td>{row.recovered}</td>
          </tr>)}</tbody></table></div>
        </details>
        <details open><MoreToggle as="summary">{t('阶段耗时（毫秒）', 'Stage timings (ms)')}</MoreToggle>
          <p>{t('成功启动抽样 5%，失败全部采集。仅统计有完整时间记录的阶段。', '5% of successful starts and all failures, counting only stages with both timestamps.')}</p>
          <div className="admin-boot__table"><table><thead><tr>
            {[t('阶段', 'Stage'), t('结果', 'Outcome'), t('样本', 'Samples'), 'P50', 'P90', 'P95', 'P99'].map(x => <th key={x}>{x}</th>)}
          </tr></thead><tbody>{data.stages.map(row => <tr key={row.outcome + row.stage}>
            <td>{stages[row.stage]}</td><td>{row.outcome === 'success' ? t('成功', 'Success') : t('失败', 'Failure')}</td>
            <td>{row.n}</td>{row.percentiles.map((value, i) => <td key={i}>{value}</td>)}
          </tr>)}</tbody></table></div>
        </details>
        <h3>{t('最近 50 次计时器启动失败', 'Latest 50 timer startup failures')}</h3>
        {data.recent.length === 0 && <p>{t('暂无失败记录。', 'No failures yet.')}</p>}
        {data.recent.map(event => <FailureTimeline key={event.boot_id} event={event} kind={event.trace.failure?.incompatible !== undefined ? t('浏览器不兼容', 'Unsupported browser') : kinds[event.failure_kind] ?? t('启动失败', 'Startup failed')} />)}
      </>}
  </section>;
}
