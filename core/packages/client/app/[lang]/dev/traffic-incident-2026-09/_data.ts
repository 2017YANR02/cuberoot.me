// Historical observations, not live monitoring. Source: docs/operations/history/traffic-incident-2026-09-22-25.md.
export const TIMELINE = [
  { date: '09.22', time: 'PDT', zh: '计算器访问量突增', en: 'Calculator traffic spikes' },
  { date: '09.24', time: '≈ 09:25', zh: '暂停 Vercel 生产访问', en: 'Pause Vercel production' },
  { date: '09.24', time: '22:35', zh: '恢复主站，保留计算器限制', en: 'Reopen the site; keep calculator limits' },
  { date: '09.24', time: '23:06–23:09', zh: '再次暂停；后续发现预取请求', en: 'Pause again; later identify prefetch requests' },
  { date: '09.25', time: '00:48 →', zh: '增加详情页和 API 限制', en: 'Add detail-page and API limits' },
  { date: '09.25', time: '≈ 01:07–01:12', zh: '修复 nginx reload 失败', en: 'Fix the failed nginx reload' },
  { date: '09.25', time: '01:27–01:44', zh: '部署新版本，检查流量', en: 'Deploy and check traffic' },
  { date: '09.25', time: '≈ 01:58–02:01', zh: '启用分钟监控', en: 'Enable minute checks' },
] as const;

export const FIREWALL_SNAPSHOTS = [
  { window: '09.24 · ≈ 09:13–09:23 PDT', allowed: 7100, denied: 2000, challenged: 8300, approximate: true },
  { window: '09.25 · ≈ 01:44 PDT / 10 min', allowed: 781, denied: 6, challenged: 153, approximate: false },
] as const;

export const SELF_HOSTED_SNAPSHOT = {
  window: '09.25 · 08:34–08:44 UTC',
  siteRequests: 1503,
  staticRequests: 1125,
  apiRequests: 1541,
} as const;

export const REPO = 'https://github.com/2017YANR02/cuberoot.me/blob/main/';
export const ASSETS = '/assets/incidents/2026-09/';

// Follow-up records from docs/operations/observability/traffic-defense.md and docs/operations/observability/traffic-monitor.md.
// Dates below use PDT, like the original timeline; deployment status is explicit.
export const FOLLOW_UP = [
  { date: '09.25', time: '13:37', title: { zh: '限流触发自动停站，随后修正判断口径', en: 'Rate limits trip maintenance; reporting is corrected' } },
  { date: '09.25', time: '15:34–19:51', title: { zh: '再次暂停、受控恢复与大陆豁免', en: 'Another pause, controlled recovery and mainland exemption' } },
  { date: '09.25', time: '21:49–22:20', title: { zh: '从平台挑战改为六位图片验证码', en: 'From platform challenges to a six-character CAPTCHA' } },
  { date: '09.25–26', time: '', title: { zh: '扫描封禁与重复未验证请求限制', en: 'Scanner bans and repeated unverified-request limits' } },
  { date: '09.26', time: '', title: { zh: '验证扩展至全站，通行期延长为七天', en: 'Site-wide verification and seven-day access' } },
  { date: '09.26', time: '03:20–04:40', title: { zh: '大规模名单达到写入预算，改为排队同步', en: 'Large ban lists require a publication budget and queue' } },
  { date: '09.28', time: '22:34–22:39', title: { zh: '修复开发预览回源导致的误封', en: 'Fix a development-proxy false positive' } },
  { date: '09.29+', time: '→ 10.05', title: { zh: '后续兼容性工作：按验收状态记账', en: 'Compatibility follow-ups: track acceptance separately' } },
  { date: '10.05', time: '', title: { zh: '维护者出口误拦截与持久白名单', en: 'Maintainer egress block and persistent allowlist' } },
] as const;
