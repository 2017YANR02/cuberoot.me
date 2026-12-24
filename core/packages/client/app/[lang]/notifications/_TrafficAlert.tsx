import { useT } from '@/hooks/useT';
import type { SiteNotification, TrafficSample } from '@/lib/notifications-api';

const time = (end: number) => new Date(end + 8 * 3600_000).toISOString().slice(5, 16).replace('T', ' ');
const count = (n?: number | null) => n == null ? '—' : n.toLocaleString();

function Interval({ data, label }: { data: TrafficSample; label: string }) {
  const t = useT();
  const names = {
    www: t('阿里云主站', 'Main site'), next: t('阿里云直连', 'Direct origin'),
    api: t('资料接口', 'API'), static: t('静态比赛资料', 'Event files'), contests: t('非官方比赛', 'Unofficial events'),
  };
  return <section>
    <h3>{label}</h3>
    <small>{time(data.end - 300_000)}–{time(data.end).slice(-5)} {t('北京时间', 'UTC+8')}</small>
    {data.sources.length > 0 && <table>
      <thead><tr><th>{t('来源', 'Source')}</th><th>{t('请求', 'Hits')}</th><th>{t('拒绝', '403')}</th>
        <th>{t('限流', '429')}</th><th>{t('报错', '5xx')}</th></tr></thead>
      <tbody>{data.sources.map(row => <tr key={row.source}>
        <th scope="row">{names[row.source]}</th><td>{count(row.requests)}</td><td>{count(row.denied)}</td>
        <td>{count(row.limited)}</td><td>{count(row.errors)}</td>
      </tr>)}</tbody>
    </table>}
    {data.sources.map(row => {
      const notes = [
        row.burstDenied ? t('疑似批量访问已拦截 ' + row.burstDenied + ' 次', row.burstDenied + ' suspected bulk requests blocked') : '',
        row.platformDenied ? t('主流平台标识被拒或限流 ' + row.platformDenied + ' 次', row.platformDenied + ' denials or limits for platform user agents') : '',
        row.coreDenied ? t('核心页面被拒或限流 ' + row.coreDenied + ' 次', row.coreDenied + ' core page denials or limits') : '',
        row.distributedData ? t('同组多 IP 最多成功读取 ' + row.distributedData + ' 份不同资料',
          'Largest multi-IP group retrieved ' + row.distributedData + ' distinct items') : '',
      ].filter(Boolean);
      return notes.length ? <p key={row.source}><strong>{names[row.source]}</strong> {notes.join(t('，', ', '))}</p> : null;
    })}
    <p><strong>Vercel</strong> {data.vercel.denied == null && data.vercel.challenges == null
      ? t('缺少这段时间的防火墙记录', 'Firewall data unavailable')
      : t('防火墙拒绝 ' + count(data.vercel.denied) + ' 次，要求验证 ' + count(data.vercel.challenges) + ' 次',
        count(data.vercel.denied) + ' firewall denials, ' + count(data.vercel.challenges) + ' challenges')}</p>
  </section>;
}

export default function TrafficAlert({ item, refresh, refreshing }: {
  item: SiteNotification; refresh: () => void; refreshing: boolean;
}) {
  const t = useT();
  const data = item.traffic;
  return <div className="ntf-traffic">
    <p>{item.excerpt}</p>
    {data ? <>
      <Interval label={t('提醒发生时', 'At the alert')} data={data.incident} />
      {data.latest && <Interval label={t('最近一次巡检', 'Latest check')} data={data.latest} />}
      <small>{t('每次巡检统计 5 分钟。请求包含网页资源，拒绝和限流也可能来自正常访问。缺失的记录不计为零。',
        'Each check covers five minutes. Requests include assets. Legitimate traffic can also be denied or throttled. Missing counts are unknown.')}</small>
    </> : <p>{t('这次巡检的明细暂不可用或已过期，上方是原始提醒。',
      'Details are unavailable or expired. The original alert is shown above.')}</p>}
    <button type="button" className="btn-primary" disabled={refreshing} onClick={refresh}>
      {refreshing ? t('正在刷新', 'Refreshing') : t('刷新巡检结果', 'Refresh checks')}
    </button>
  </div>;
}
