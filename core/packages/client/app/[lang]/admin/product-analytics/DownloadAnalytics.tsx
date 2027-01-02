'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { STORE_CHANNELS, automaticStore, type SyncStatus, type DownloadChannel, type DownloadReport, type StoreChannel } from '@cuberoot/shared/product-analytics';
import { Download, Monitor, RefreshCw, Smartphone, Tablet } from '@app-foundation/icons/lucide';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { CompactSelect } from '@/components/CompactSelect';
import { DateInput } from '@/components/DateInput';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { fetchDownloadAnalytics, saveDownloadSnapshot } from '@/lib/product-analytics-api';

const icons = { ios: Tablet, macos: Monitor, play: Smartphone };
const manual = STORE_CHANNELS.filter(id => !automaticStore(id));
const direct = ['apk', 'dmg', 'windows-installer', 'windows-portable'] as const;
const links = [...direct, 'ios', 'macos', 'play'] as const;
const stores: Partial<Record<StoreChannel, string>> = {
  ios: 'https://appstoreconnect.apple.com/apps/6816632957/analytics/metrics?chartType=singleaxis&dateSpec=ltd&frequency=day&groupByDimensionKey=platform&measureKey=units',
  macos: 'https://appstoreconnect.apple.com/apps/6816632957/analytics/metrics?chartType=singleaxis&dateSpec=ltd&frequency=day&groupByDimensionKey=platform&measureKey=units',
  play: 'https://play.google.com/console/u/1/developers/6323828446405834634/app/4976362312165645983/statistics?metrics=USER_ACQUISITION-NEW-EVENTS-CUMULATIVE-DAY',
  microsoft: 'https://partner.microsoft.com/dashboard', harmony: 'https://developer.huawei.com/consumer/cn/',
};

export default function DownloadAnalytics() {
  const t = useT();
  const [data, setData] = useState<DownloadReport>();
  const [days, setDays] = useState(30);
  const [refresh, setRefresh] = useState(0);
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [channel, setChannel] = useState<StoreChannel>(manual[0]);
  const [date, setDate] = useState('');
  const [value, setValue] = useState('');
  const [save, setSave] = useState<'idle' | 'saving' | 'error' | 'done'>('idle');
  const names: Record<DownloadChannel | StoreChannel, string> = {
    apk: 'Android APK', dmg: t('macOS 官网直装', 'macOS direct'),
    'windows-installer': t('Windows 安装版', 'Windows installer'),
    'windows-portable': t('Windows 免安装版', 'Windows portable'),
    ios: 'iOS / iPadOS', macos: 'Mac App Store', play: 'Google Play',
    microsoft: 'Microsoft Store', harmony: 'HarmonyOS', huawei: t('华为 Android', 'Huawei Android'),
    xiaomi: t('小米', 'Xiaomi'), oppo: 'OPPO', vivo: 'vivo', honor: t('荣耀', 'HONOR'), tencent: t('应用宝', 'MyApp'),
  };

  const messages: Record<SyncStatus['status'], string> = {
    'not-run': t('自动同步未运行', 'Sync has not run'),
    delayed: t('已检查，商店报表日期滞后', 'Checked, but store data is delayed'),
    stale: t('超过 48 小时未同步', 'No check in 48 hours'),
    credentials: t('请配置报表密钥', 'Configure reporting credentials'),
    permission: t('请检查报表权限', 'Check report permissions'),
    requests: t('请开启持续报表', 'Enable ongoing reports'),
    history: t('等待完整历史报表', 'Full history required'),
    waiting: t('等待商店生成报表', 'Waiting for reports'),
    invalid: t('报表校验失败', 'Invalid report'),
    unavailable: t('读取失败，将自动重试', 'Fetch failed. Will retry'),
    ok: t('同步成功', 'Synced'),
  };
  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    fetchDownloadAnalytics(controller.signal).then(report => {
      if (!controller.signal.aborted) { setData(report); setStatus('ready'); }
    }).catch(() => { if (!controller.signal.aborted) setStatus('error'); });
    return () => controller.abort();
  }, [refresh]);

  const latest = data?.stores.find(row => row.channel === channel);
  const invalid = !date || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < 0 || !!(latest && date < latest.date);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (invalid || save === 'saving') return;
    setSave('saving');
    try {
      await saveDownloadSnapshot({ channel, date, firstDownloads: Number(value) });
      setSave('done');
      setValue('');
      setRefresh(n => n + 1);
    } catch { setSave('error'); }
  }

  const start = data ? new Date(Date.parse(data.generatedAt) - (days - 1) * 86400000).toISOString().slice(0,10) : '';
  const rows = data?.days.filter(day => day.date >= start) ?? [];
  const clicks = data?.coverage.clicks ?? null;
  const files = data?.coverage.files ?? null;
  function total(kind: 'clicks' | 'full' | 'ranges', id?: DownloadChannel) {
    const coverage = kind === 'clicks' ? clicks : files;
    if (!coverage || coverage.to < start) return '—';
    const count = rows.reduce((sum, day) => sum + (id ? day[kind][id] ?? 0 : Object.values(day[kind]).reduce((a,b) => a+b, 0)), 0);
    if (kind === 'clicks' && !count && (id === 'ios' || id === 'macos' || id === 'dmg')) return '—';
    return count.toLocaleString();
  }
  const miniNames = {
    wechat: t('微信小程序', 'WeChat'),
    douyin: t('抖音小程序（企业）', 'Douyin (company)'),
    douyinLegacy: t('抖音小程序（原版）', 'Douyin (legacy)'),
  };
  const coverageLabel = (range: DownloadReport['coverage']['files']) => range && range.to >= start
    ? [range.from < start ? start : range.from, range.to].join(' – ') + (range.partial ? t('（部分日志缺失）', ' (partial logs)') : '')
    : t('暂无日志', 'No logs available');
  const first = files && files.from > start ? files.from : start;
  const trend = [];
  if (first && files && !files.partial) {
    for (let n = Date.parse(first); n <= Date.parse(files.to); n += 86400000) {
      const date = new Date(n).toISOString().slice(0,10);
      const daily = rows.find(row => row.date === date);
      trend.push({ date, value: Object.values(daily?.full ?? {}).reduce((sum, x) => sum + x, 0) });
    }
  }
  const peak = Math.max(1, ...trend.map(day => day.value));
  return <section className="admin-dashboard download-report">
    <div className="admin-dashboard__toolbar">
      <h2>{t('下载概览', 'Download overview')}</h2>
      <button type="button" className="btn-secondary download-refresh" disabled={status === 'loading' || save === 'saving'} onClick={() => setRefresh(n => n + 1)}>
        <RefreshCw size={15} aria-hidden /> {status === 'loading' ? t('正在读取…', 'Loading…') : t('刷新', 'Refresh')}
      </button>
      {data && <p>{t('更新于', 'Updated')} {data.generatedAt.slice(0,19).replace('T',' ')} UTC</p>}
    </div>
    {status === 'error' && <p role="alert">{t('读取失败，请重试。', 'Could not load the report. Please retry.')}</p>}
    {data && <>
      <div className="admin-dashboard__metrics">
        {(['ios', 'macos', 'play'] as const).map(id => {
          const Icon = icons[id];
          const row = data.stores.find(item => item.channel === id);
          return <div key={id} data-store={id}>
            <span><Icon size={19} aria-hidden/><a href={stores[id]} target="_blank" rel="noreferrer">{names[id]} ↗</a></span>
            <strong>{row?.firstDownloads.toLocaleString() ?? '—'}</strong>
            <small>{id === 'play' ? t('累计新增安装用户', 'Total new users') : t('累计首次下载', 'First-time downloads')}<br/>
              {row ? t('截至 ', 'Through ') + row.date : t('暂无报表', 'No report')}</small>
          </div>;
        })}
        <div>
          <span><Download size={19} aria-hidden/>{t('官网安装包', 'Website packages')}</span>
          <strong>{total('full')}</strong>
          <small>{t('完整传输次数', 'Full responses')}<br/>{coverageLabel(files)}</small>
        </div>
      </div>
      <details className="product-analytics__details download-report-source">
        <MoreToggle as="summary">{data.stores.some(row => !row.automatic && automaticStore(row.channel))
          ? t('商店含手动数据，查看同步状态', 'Includes manual totals. View sync status')
          : t('商店同步状态', 'Store sync status')}</MoreToggle>
        <div className="download-report-status">
        {(['apple', 'play'] as const).map(provider => {
          const info = data.sync?.[provider];
          const snapshot = data.stores.some(item => automaticStore(item.channel) === provider && !item.automatic);
          return <span key={provider}>
            <b>{provider === 'apple' ? 'Apple' : 'Google Play'}</b> {snapshot && t('手动快照，', 'Manual snapshot, ')}
            {messages[info?.status ?? 'not-run']}
            {info?.lastSuccessAt && <> {t('上次成功', 'Last success')} {info.lastSuccessAt.slice(0,16).replace('T',' ')} UTC</>}
          </span>;
        })}
      </div>
      </details>
      {data.stores.some(row => !automaticStore(row.channel)) && <div className="admin-dashboard__table"><div className="download-report-scroll"><table>
        <thead><tr><th>{t('其他商店', 'Other stores')}</th><th>{t('累计首次下载', 'First-time downloads')}</th><th>{t('截至', 'Through')}</th></tr></thead>
        <tbody>{data.stores.filter(row => !automaticStore(row.channel)).map(row =>
          <tr key={row.channel}><th scope="row">{names[row.channel]}</th><td>{row.firstDownloads.toLocaleString()}</td><td>{row.date}</td></tr>)}</tbody>
      </table></div></div>}
      <h2>{t('小程序访问', 'Mini program usage')}</h2>
      <p>{t('按北京时间统计。两个抖音应用独立计数，用户可能重叠。', 'China time. The two Douyin apps may have users in common.')}</p>
      {data.mini?.length ? <div className="admin-dashboard__table"><div className="download-report-scroll"><table>
        <thead><tr><th>{t('平台', 'Platform')}</th><th>{t('累计用户', 'Total users')}</th>
          <th>{t('当日新增', 'New users')}</th><th>{t('当日访问用户', 'Daily users')}</th><th>{t('当日打开次数', 'Opens')}</th>
          <th>{t('报表日期', 'Date')}</th></tr></thead>
        <tbody>{data.mini.map(row => <tr key={row.id}><th scope="row">{miniNames[row.id]}</th>
          <td>{row.total.toLocaleString()}</td><td>{row.added.toLocaleString()}</td><td>{row.active.toLocaleString()}</td>
          <td>{row.opens.toLocaleString()}</td><td>{row.date}</td></tr>)}</tbody>
      </table></div></div> : <p>{t('暂无小程序报表', 'No mini program reports yet')}</p>}
      <div className="admin-dashboard__toolbar">
        <h2>{t('官网安装包与下载入口', 'Website packages and links')}</h2>
        <LiquidGlassChips<number> value={days} onChange={setDays} ariaLabel={t('官网统计范围', 'Website date range')}
          items={[7,14,30].map(n => ({ value:n, label:t(`${n} 天`, `${n} days`) }))} />
      </div>
      <p>{t('传输日志', 'File logs')} {coverageLabel(files)} UTC{coverageLabel(clicks) !== coverageLabel(files) && <><br/>{t('点击日志', 'Click logs')} {coverageLabel(clicks)} UTC</>}</p>
      <div className={trend.length > 1 ? 'download-report-split' : undefined}>
      {trend.length > 1 && <figure className="download-trend">
        <figcaption>{t('每日完整传输', 'Daily full responses')}</figcaption>
        <div className="download-trend-bars">
          {trend.map(({date,value},i) => <div key={date} title={date + '  ' + value}>
            <span>{value || ''}</span>
            <div style={{ height: (value / peak * 76) + '%' }}/>
            <small>{i % Math.ceil(trend.length / 6) === 0 ? date.slice(5).replace('-', '/') : ''}</small>
          </div>)}
        </div>
      </figure>}
      <div className="admin-dashboard__table"><div className="download-report-scroll"><table>
        <thead><tr><th>{t('渠道', 'Channel')}</th><th>{t('完整传输', 'Full responses')}</th><th>{t('分段请求', 'Range requests')}</th><th>{t('入口点击', 'Link clicks')}</th></tr></thead>
        <tbody>{links.map(id => {
          const file = direct.some(key => key === id);
          return <tr key={id}><th scope="row">{names[id]}</th><td>{file ? total('full', id) : '—'}</td>
            <td>{file ? total('ranges', id) : '—'}</td><td>{total('clicks', id)}</td></tr>;
        })}</tbody>
        <tfoot><tr><th>{t('合计', 'Total')}</th><td>{total('full')}</td><td>{total('ranges')}</td><td>{total('clicks')}</td></tr></tfoot>
      </table></div></div>
      </div>
      {rows.length > 0 && <details className="product-analytics__details">
        <MoreToggle as="summary">{t('有记录的日期', 'Days with activity')}</MoreToggle>
        <div className="admin-dashboard__table"><div className="admin-dashboard__table-scroll"><table>
          <thead><tr><th>{t('日期（UTC）', 'Date (UTC)')}</th><th>{t('渠道', 'Channel')}</th>
            <th>{t('完整传输', 'Full responses')}</th><th>{t('分段请求', 'Range requests')}</th><th>{t('入口点击', 'Link clicks')}</th></tr></thead>
          <tbody>{rows.flatMap(day => links.filter(id => day.full[id] || day.ranges[id] || day.clicks[id]).map(id =>
            <tr key={day.date + id}><th scope="row">{day.date}</th><td>{names[id]}</td>
              <td>{day.full[id] ?? '—'}</td><td>{day.ranges[id] ?? '—'}</td><td>{day.clicks[id] ?? '—'}</td></tr>))}</tbody>
        </table></div></div>
      </details>}
      <p>{t('完整传输只计发送字节数与安装包大小相符的 HTTP 200 响应，可能包含更新、重复下载和自动检查。分段请求与点击单列，均不能推算安装人数。首尾日期可能不足一天。', 'Full responses require HTTP 200 and a matching file size. Updates, repeated downloads and automated checks may be included. Range requests and clicks are separate. None measure unique installs. Boundary dates may be partial.')}</p>
      <details className="product-analytics__details">
        <MoreToggle as="summary">{t('录入其他商店报表', 'Record other store totals')}</MoreToggle>
        <form onSubmit={submit} className="admin-dashboard__toolbar">
          <CompactSelect value={channel} onChange={id => { setChannel(id); setDate(''); setValue(''); setSave('idle'); }}
            ariaLabel={t('商店', 'Store')} label={names[channel]} items={manual.map(id => ({ value: id, label: names[id] }))} />
          <DateInput aria-label={t('报表截止日期', 'Report end date')} value={date} min={latest?.date}
            max={toLocalIsoDate(new Date())} onChange={s => { setDate(s); setSave('idle'); }} />
          <label>{t('累计首次下载', 'Cumulative first downloads')} <input type="number" className="admin-dashboard-select" min="0" step="1" required value={value}
            onChange={e => { setValue(e.target.value); setSave('idle'); }} /></label>
          <button className="btn-primary" type="submit" disabled={invalid || save === 'saving' || status !== 'ready'}>
            {date === latest?.date ? t('更新当天数据', 'Update this date') : t('保存', 'Save')}</button>
        </form>
        {save === 'error' && <p role="alert">{t('保存失败，请重试。', 'Save failed. Please retry.')}</p>}
        {save === 'done' && <p role="status">{t('已保存', 'Saved')}</p>}
      </details>
    </>}
  </section>;
}
