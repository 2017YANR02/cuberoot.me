'use client';

import Image from 'next/image';
import { Activity, ArrowUpRight, ListChecks, Route, ScanLine, Server, ShieldCheck } from '@app-foundation/icons/lucide';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import JsonLd from '@/components/JsonLd';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { tr, useLang } from '@/i18n/tr';
import { PAGE_META } from '@/lib/page-meta';
import DevTopbar from '../_shared/DevTopbar';
import { ASSETS, FIREWALL_SNAPSHOTS, FOLLOW_UP, REPO, SELF_HOSTED_SNAPSHOT, TIMELINE } from './_data';
import './incident.css';

const FIREWALL_SCALE = Math.max(...FIREWALL_SNAPSHOTS.flatMap(({ allowed, denied, challenged }) => [allowed, denied, challenged]));
const { window: serverWindow, siteRequests, staticRequests, apiRequests } = SELF_HOSTED_SNAPSHOT;
const staticShare = staticRequests / siteRequests * 100;

export default function TrafficIncidentPage() {
  const t = useT();
  const lang = useLang();
  const meta = PAGE_META['dev/traffic-incident-2026-09'];
  const analyticsImage = `${ASSETS}vercel-analytics-sep22-v2.png`;
  const firewallActions = [
    ['allowed', t('放行', 'Allowed')],
    ['denied', t('拒绝', 'Denied')],
    ['challenged', t('挑战', 'Challenged')],
  ] as const;
  const timeline = [
    ['09.22', t('计算器访问量突增', 'Calculator traffic spikes'), t('日志样本有自动化访问迹象。', 'Log samples showed signs of automated access.')],
    ['09.24', t('主站暂停并分阶段恢复', 'Site pauses and reopens in stages'), t('Vercel 暂停生产访问，阿里云主站显示维护公告。22:35 两条主站线路短暂恢复，计算器仍受限。', 'Vercel paused production access while the self-hosted site displayed a maintenance notice. Both routes briefly reopened at 22:35, with calculator access still restricted.')],
    ['09.25', t('修复误停并补齐监控', 'Fix unintended downtime and add monitoring'), t('自有服务器开始按分钟检查，限流与服务错误分开判定。', 'Minute checks started on the self-hosted server, with rate limits distinguished from service errors.')],
    ['09.26–10.05', t('扩展防护并修复误拦截', 'Expand protection and fix false positives'), t('验证扩展到全站后，陆续修复了开发预览和维护者访问被误拦截的问题。', 'After verification expanded site-wide, fixes addressed false positives affecting development previews and maintainer access.')],
  ];
  const detailedTimeline = [
    ...TIMELINE.map(event => ({ date: event.date, time: event.time, title: tr(event) })),
    ...FOLLOW_UP.map(event => ({ date: event.date, time: event.time, title: tr(event.title) })),
  ];

  return (
    <main className="incident-page dev-width">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Article', headline: tr(meta.title), description: tr(meta.description!), inLanguage: lang === 'zh' ? 'zh-Hans' : 'en', author: { '@type': 'Organization', name: 'CubeRoot' }, image: `https://cuberoot.me${analyticsImage}` }} />
      <DevTopbar />
      <article>
        <header id="story" className="incident-hero dev-illustrated-heading">
          <div>
            <h1 className="dev-page-title">{t('9 月流量事件', 'September traffic incident')}</h1>
            <p>{t('2026 年 9 月 22 日，成绩计算器流量突增。站点一度暂停访问，随后分阶段恢复。', 'On September 22, 2026, traffic to the results calculator surged. The site paused access and later reopened in stages.')}</p>
          </div>
          <svg className="incident-log-lens" viewBox="0 0 212 80" aria-hidden="true" focusable="false">
            <g className="incident-log-rows">
              <path d="M12 15h14m8 0h55m8 0h22M12 28h14m8 0h37m8 0h70M12 41h14m8 0h62m8 0h36M12 54h14m8 0h44m8 0h41M12 67h14m8 0h61" />
            </g>
            <g className="incident-lens">
              <path d="m166 53 19 19" strokeWidth="4" />
              <circle cx="149" cy="36" r="24" />
              <path d="M134 29h8m6 0h13M132 37h22m5 0h6M137 45h16" />
            </g>
          </svg>
        </header>

        <section id="evidence" className="incident-section" aria-labelledby="incident-impact">
          <div className="incident-heading">
            <Activity size={19} aria-hidden="true" />
            <h2 id="incident-impact">{t('计算器当天流量', 'Calculator traffic that day')}</h2>
            <InfoTooltip iconSize={16} ariaLabel={t('Analytics 统计口径', 'Analytics measurement scope')}
              content={t(
                '数据来自 9 月 22 日 /zh/calc 的全天 Analytics。访客标识是浏览器统计口径，可能包含两条托管线路上报的访问。',
                'Analytics covers /zh/calc for September 22 in PDT. Visitor identifiers are an analytics measure and may include visits reported by either hosting route.',
              )} />
          </div>
          <div className="incident-overview">
            <dl className="incident-metrics">
              {[
                ['9,531', t('页面浏览', 'Page views')],
                ['9,268', t('访客标识', 'Visitor identifiers')],
                ['95%', t('跳出率', 'Bounce rate')],
              ].map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
            <figure className="incident-evidence">
              <a className="incident-chart-link" href={analyticsImage} target="_blank" rel="noreferrer"
                aria-label={t('打开 9 月 22 日流量曲线原图', 'Open the original September 22 traffic chart')}>
                <Image src={analyticsImage} alt={t('计算器访客标识的曲线在 15:00 后明显上升，此后多次波动。', 'The calculator’s visitor count rose sharply after 15:00 and fluctuated through the evening.')}
                  width={1372} height={858} unoptimized />
              </a>
              <figcaption>{t('9 月 22 日流量曲线', 'September 22 traffic chart')}<ArrowUpRight size={13} aria-hidden="true" /></figcaption>
            </figure>
          </div>
          <details className="incident-disclosure">
            <MoreToggle as="summary">{t('日志样本与截图来源', 'Log sample and screenshot source')}</MoreToggle>
            <div>
              <p>{t('抽查的 15 条请求出现快速变换参数的行为，其中 1 条声明使用无头浏览器。样本不足以估算机器人占比。', 'The 15-request sample showed rapid parameter changes, and one request claimed to use a headless browser. The sample cannot establish a bot share.')}</p>
              <p>{t('Analytics 截图取于 9 月 25 日 10:01 UTC。', 'The Analytics screenshot was captured on September 25 at 10:01 UTC.')}</p>
            </div>
          </details>

          <details id="numbers" className="incident-disclosure" open>
            <MoreToggle as="summary">{t('服务器请求与防火墙记录', 'Server requests and firewall records')}</MoreToggle>
            <div className="incident-request-layout">
              <figure className="incident-request-share">
                <div className="incident-donut">
                  <span aria-hidden="true" style={{ backgroundImage: `conic-gradient(var(--accent) 0 ${staticShare}%, var(--border-strong) ${staticShare}% 100%)` }} />
                  <strong>{staticShare.toFixed(1)}%</strong>
                  <small>{t('静态资源', 'Static assets')}</small>
                </div>
                <figcaption>
                  <div className="incident-chart-time">{serverWindow}</div>
                  <h3>{t('阿里云主站请求构成', 'Alibaba Cloud site request breakdown')}</h3>
                  <p>{t(
                    `主站 ${siteRequests.toLocaleString('en-US')} 次，其中静态资源 ${staticRequests.toLocaleString('en-US')} 次。同期独立 API 收到 ${apiRequests.toLocaleString('en-US')} 次请求。`,
                    `The site received ${siteRequests.toLocaleString('en-US')} requests, including ${staticRequests.toLocaleString('en-US')} for static assets. The separate API received ${apiRequests.toLocaleString('en-US')} requests.`,
                  )}</p>
                </figcaption>
              </figure>
              <div className="incident-firewall">
                <div className="incident-heading">
                  <h3>{t('Vercel 防火墙快照', 'Vercel firewall snapshots')}</h3>
                  <InfoTooltip iconSize={14} ariaLabel={t('防火墙统计口径', 'Firewall measurement scope')}
                    content={t('两次记录为独立时段，不能据此计算降幅。挑战计数包含触发验证的请求，不能用来估算成功拦截数。', 'These are separate observation windows and cannot establish a reduction. Challenge counts measure requests that were challenged and cannot establish how many were blocked.')} />
                </div>
                <div className="incident-firewall-charts">
                  {FIREWALL_SNAPSHOTS.map(snapshot => (
                    <figure className="incident-firewall-chart" key={snapshot.window}>
                      <figcaption className="incident-chart-time">{snapshot.window}</figcaption>
                      <dl>
                        {firewallActions.map(([action, label]) => (
                          <div className="incident-bar" key={action} data-action={action}>
                            <dt>{label}</dt>
                            <dd>
                              {snapshot.approximate ? '≈ ' : ''}{snapshot[action].toLocaleString('en-US')}
                              <span className="incident-bar-track" aria-hidden="true">
                                <span style={{ width: `${snapshot[action] / FIREWALL_SCALE * 100}%` }} />
                              </span>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </figure>
                  ))}
                </div>
                <p className="incident-chart-scale">{t(
                  `两图使用同一线性刻度，上限 ${FIREWALL_SCALE.toLocaleString('en-US')}。`,
                  `Both charts use a linear scale up to ${FIREWALL_SCALE.toLocaleString('en-US')}.`,
                )}</p>
              </div>
            </div>
          </details>
        </section>

        <section id="timeline" className="incident-section" aria-labelledby="incident-response">
          <div className="incident-heading">
            <Route size={19} aria-hidden="true" />
            <h2 id="incident-response">{t('关键处置', 'Response milestones')}</h2>
            <InfoTooltip iconSize={16} ariaLabel={t('时间线时区', 'Timeline time zone')} content={t('时间线使用 PDT（UTC−7）。', 'The timeline uses PDT (UTC−7).')} />
          </div>
          <ol className="incident-timeline incident-milestones">
            {timeline.map(([date, title, detail]) => (
              <li key={date}>
                <span className="incident-milestone-date">{date}</span>
                <div className="incident-milestone-copy">
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <details id="follow-up" className="incident-disclosure">
            <MoreToggle as="summary">{t('完整处置时间线', 'Full response timeline')}</MoreToggle>
            <div>
              <ol className="incident-timeline incident-timeline-full">
                {detailedTimeline.map(({ date, time, title }) => (
                  <li key={`${date}-${time}-${title}`}><span>{date} {time === 'PDT' ? '' : time}</span><div>{title}</div></li>
                ))}
              </ol>
            </div>
          </details>
        </section>

        <section id="lessons" className="incident-section" aria-labelledby="incident-lessons">
          <div className="incident-heading">
            <ListChecks size={19} aria-hidden="true" />
            <h2 id="incident-lessons">{t('排查中的三个发现', 'Three findings from the investigation')}</h2>
          </div>
          <div className="incident-findings">
            <div>
              <ScanLine size={22} aria-hidden="true" />
              <h3>{t('预取引发了误判', 'Prefetching caused a false alarm')}</h3>
              <p>{t('9 月 24 日晚，预测章节和公式页出现密集请求。复查日志发现其中部分是站内链接预取，原先的异常判断证据不足。', 'On September 24, prediction and algorithm pages saw a burst of requests. A log review found that some came from internal link prefetching, weakening the initial assessment.')}</p>
            </div>
            <div>
              <Server size={22} aria-hidden="true" />
              <h3>{t('发布后旧进程仍在服务', 'Old workers kept serving after deployment')}</h3>
              <p>{t('9 月 25 日，部署显示成功，但 nginx 的旧进程仍在处理请求。修复重载后，线上响应才符合预期。', 'On September 25, deployment reported success while old nginx workers were still handling requests. Live responses matched expectations after the reload was fixed.')}</p>
            </div>
            <div>
              <ShieldCheck size={22} aria-hidden="true" />
              <h3>{t('限流曾触发误停', 'Rate limiting triggered an unnecessary pause')}</h3>
              <p>{t('比赛 API 的限流响应曾触发自动停站。随后把限流和应用故障分开统计，避免单凭已拦截流量触发维护。', 'Rate-limit responses from the competition API triggered automatic maintenance. The monitoring logic was updated to distinguish rate limiting from application errors.')}</p>
            </div>
          </div>
          <details id="defense" className="incident-disclosure" open>
            <MoreToggle as="summary">{t('防护范围与后续调整', 'Protection coverage and follow-up')}</MoreToggle>
            <div>
              <p>{t('Vercel 与阿里云分别处理各自线路。分钟监控只覆盖阿里云。10 月 6 日新增统一防护开关，事件记录反映的是当时的处置。', 'Vercel and Alibaba Cloud handle their routes separately. Minute monitoring covers only the self-hosted server. A shared protection switch was introduced on October 6. This report describes the historical response.')}</p>
              <ul className="incident-links">
                <li><a href={`${ASSETS}vercel-firewall-rules-sep25-v1.png`} target="_blank" rel="noreferrer">{t('9 月 25 日防火墙配置截图', 'September 25 firewall configuration screenshot')}<ArrowUpRight size={14} aria-hidden="true" /></a></li>
                <li><a href={`${REPO}docs/operations/observability/traffic-defense.md`} target="_blank" rel="noreferrer">{t('防护与发布记录', 'Mitigation and releases')}<ArrowUpRight size={14} aria-hidden="true" /></a></li>
                <li><a href={`${REPO}docs/operations/observability/traffic-monitor.md`} target="_blank" rel="noreferrer">{t('监控与恢复手册', 'Monitoring and recovery')}<ArrowUpRight size={14} aria-hidden="true" /></a></li>
              </ul>
            </div>
          </details>
        </section>
        <footer className="incident-sources">
          <a href={`${REPO}docs/operations/history/traffic-incident-2026-09-22-25.md`} target="_blank" rel="noreferrer">{t('完整事件记录', 'Full incident record')}<ArrowUpRight size={14} aria-hidden="true" /></a>
          <a href={`${REPO}docs/operations/history/traffic-incident-2026-09-22.md`} target="_blank" rel="noreferrer">{t('最初调查', 'Initial investigation')}<ArrowUpRight size={14} aria-hidden="true" /></a>
        </footer>
      </article>
    </main>
  );
}
