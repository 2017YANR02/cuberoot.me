'use client';

import { ArrowUpRight, Bot, FileCode2, Globe2, Monitor, Network, RefreshCw, Server } from 'lucide-react';
import AppLink from '@/components/AppLink';
import JsonLd, { articleJsonLd } from '@/components/JsonLd';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { tr, useLang } from '@/i18n/tr';
import { PAGE_META } from '@/lib/page-meta';
import DevTopbar from '../_shared/DevTopbar';
import { DevFlow, DevWorkflow } from '../_shared/DevWorkflow';
import './dns-routing.css';

export default function DnsRoutingPage() {
  const t = useT();
  const lang = useLang();
  const meta = PAGE_META['dev/dns-routing'];
  const prefix = lang === 'zh' ? '/zh' : '';

  const routes = [
    { id: 'china', icon: Server, label: t('国内解析', 'China DNS view'), host: t('阿里云', 'Alibaba Cloud'),
      answer: t('国内线路的站点地址', 'Address for the China route') },
    { id: 'overseas', icon: Globe2, label: t('海外解析', 'Overseas DNS view'), host: 'Vercel',
      answer: t('海外线路的站点地址', 'Address for the overseas route') },
  ];

  return (
    <main className="dns-page dev-width">
      <JsonLd data={articleJsonLd({
        headline: tr(meta.title),
        description: tr(meta.description!),
        url: `https://cuberoot.me${prefix}/dev/dns-routing`,
        lang,
        partOfName: 'CubeRoot Dev',
        partOfUrl: `https://cuberoot.me${prefix}/dev`,
      })} />
      <DevTopbar />
      <article className="dns-article">
        <header className="dns-hero dev-illustrated-heading">
          <div>
            <h1 className="dev-page-title">{t('域名与路由', 'DNS and routing')}</h1>
            <p>{t('访问和分享都用 cuberoot.me。根据 DNS 查询的来源，浏览器可能连到阿里云，也可能连到 Vercel。', 'Use cuberoot.me to visit or share the site. Depending on where the DNS query comes from, your browser may connect to Alibaba Cloud or Vercel.')}</p>
          </div>
          <svg className="dns-orbit" viewBox="0 0 224 100" aria-hidden="true" focusable="false">
            <g className="dns-globe">
              <circle cx="107" cy="50" r="42" /><ellipse cx="107" cy="50" rx="20" ry="42" />
              <path d="M65 50h84M72 27q35 13 70 0M72 73q35-13 70 0" />
            </g>
            <path d="M24 68Q58 10 91 40T175 17M91 40q33-4 43 20t62 10" />
            <g className="dns-endpoints"><circle cx="24" cy="68" r="3" /><circle cx="91" cy="40" r="3" /><circle cx="175" cy="17" r="3" /><circle cx="196" cy="70" r="3" /></g>
          </svg>
        </header>

        <section className="dns-section" id="current" aria-labelledby="request">
          <h2 id="request">{t('同一个网址，两条访问线路', 'One address, two routes')}</h2>
          <figure className="dns-diagram">
            <DevWorkflow label={t('选择 DNS 查询示例', 'Select a DNS query example')} options={routes.map(route => ({
              ...route,
              content: <DevFlow steps={[
                { icon: Monitor, title: 'cuberoot.me', description: t('浏览器需要这个域名对应的地址。', 'The browser needs an address for this domain.') },
                { icon: Network, title: t('DNS 应答', 'DNS answer'), description: route.answer },
                { icon: route.icon, title: route.host, description: t('浏览器向这个站点建立 HTTPS 连接，地址栏仍显示 cuberoot.me。', 'The browser connects to this site over HTTPS. The address bar still shows cuberoot.me.') },
              ]} />,
            }))} />
            <figcaption id="nameservers">{t('分流依据是 DNS 查询的来源。使用公共 DNS 或 VPN 时，实际线路可能不同。', 'Routing depends on where the DNS query comes from. A public DNS resolver or VPN can change the route you take.')}</figcaption>
          </figure>
        </section>

        <section className="dns-section" id="origins" aria-labelledby="dns-origins-title">
          <h2 id="dns-origins-title">{t('为什么要保留 next.cuberoot.me？', 'Why keep next.cuberoot.me?')}</h2>
          <p className="dns-copy">{t('它直连主站在阿里云上的生产服务。两条线路各有一套页面和缓存，后台有时需要指定访问哪一条。', 'This domain reaches the production site on Alibaba Cloud directly. Each route has its own build and cache, so some requests need a specific destination.')}</p>
          <DevWorkflow label={t('选择直连域名的使用场景', 'Choose a use for direct domains')} options={[
            {
              id: 'cache', icon: RefreshCw, label: t('刷新缓存', 'Cache'),
              content: <>
                <DevFlow steps={[
                  { icon: RefreshCw, title: t('保存一条复盘', 'Save a reconstruction'), description: t('保存后，后台分别通知两条线路更新页面缓存。', 'After saving, the API asks both deployments to refresh their cached pages.') },
                ]} branches={[
                  { icon: Server, title: 'next.cuberoot.me', description: t('刷新阿里云上的副本。', 'Refresh the copy on Alibaba Cloud.') },
                  { icon: Globe2, title: 'google-api.cuberoot.me', description: t('刷新 Vercel 上的副本。', 'Refresh the copy on Vercel.') },
                ]} />
                <p>{t('如果两次都通知 cuberoot.me，可能都发到同一条线路，另一条仍显示旧内容。', 'Sending both requests to cuberoot.me could update the same cache twice and leave the other one stale.')}</p>
              </>,
            },
            {
              id: 'assets', icon: FileCode2, label: t('加载脚本', 'Scripts'),
              content: <DevFlow steps={[
                { icon: Monitor, title: t('浏览器', 'Browser'), description: t('阿里云生成的页面引用了带 /_origin/ 前缀的脚本。', 'A page built on Alibaba Cloud references a script under /_origin/.') },
                { icon: Globe2, title: 'Vercel', description: t('如果脚本请求走到 Vercel，它会按路径转发请求。', 'If the script request reaches Vercel, a rewrite forwards it to Alibaba Cloud.') },
                { icon: Server, title: 'next.cuberoot.me', description: t('返回与这份页面匹配的脚本，浏览器地址保持不变。', 'The original build serves the matching script. The browser stays on cuberoot.me.') },
              ]} />,
            },
            {
              id: 'assistant', icon: Bot, label: t('AI 助手', 'Assistant'),
              content: <DevFlow steps={[
                { icon: Bot, title: t('站内 AI 助手', 'Site assistant'), description: t('回答站内问题时，助手先查找相关页面。', 'The assistant looks up pages related to the question.') },
                { icon: Server, title: 'next.cuberoot.me', description: t('通过固定域名读取已发布的索引和页面，避免跨线路混用版本。', 'It reads the published index and pages from one deployment to keep versions consistent.') },
                { icon: FileCode2, title: t('页面原文', 'Page content'), description: t('助手根据查到的内容回答问题，并给出主站链接。', 'The assistant uses the page content to answer and links to the main site.') },
              ]} />,
            },
          ]} />
        </section>

        <section className="dns-section" id="redirect" aria-labelledby="dns-redirect-title">
          <h2 id="dns-redirect-title">{t('怎么判断有没有跳转？', 'How can you tell if the site redirected?')}</h2>
          <dl className="dns-comparison">
            <div>
              <dt>{t('DNS 分流', 'DNS routing')}</dt>
              <dd>{t('服务器地址可能变，地址栏仍显示 cuberoot.me。', 'The server address can change while the address bar stays on cuberoot.me.')}</dd>
            </div>
            <div>
              <dt>{t('网页跳转', 'HTTP redirect')}</dt>
              <dd>{t('访问 www.cuberoot.me 时，服务器让浏览器跳转到 cuberoot.me，地址栏随之改变。', 'When you visit www.cuberoot.me, the server redirects you to cuberoot.me. The address bar changes too.')}</dd>
            </div>
          </dl>
        </section>

        <section className="dns-section" aria-labelledby="dns-cache-title">
          <h2 id="dns-cache-title">{t('换了网络，为什么还走原线路？', 'Why can the old route persist after switching networks?')}</h2>
          <p className="dns-copy">{t('刷新页面时，解析器可能在记录的有效期（TTL）内复用上次的 DNS 应答，浏览器也可能沿用现有连接。等到下次重新解析，查询来源才有机会影响线路。', 'A resolver can reuse a DNS answer during its time to live (TTL), and the browser may reuse an open connection. Switching networks can change the route the next time the domain is resolved.')}</p>
        </section>

        <details className="dns-details" id="cloudflare">
          <MoreToggle as="summary">{t('Cloudflare 免费版能否保留这两条线路？', 'Can Cloudflare Free preserve both routes?')}</MoreToggle>
          <div className="dns-detail-body">
            <p>{t('如果保留阿里云 DNS 并继续让国内请求直连阿里云，Cloudflare Pages 可以接入海外子域名，但跳转后地址栏会显示子域名。将主域名接入 Pages 则需要把名称服务器交给 Cloudflare。', 'With Alibaba Cloud DNS still in charge and China traffic going directly to Alibaba, Cloudflare Pages can serve a separate overseas subdomain. A redirect will show that subdomain in the address bar. Connecting the main domain to Pages requires moving its nameservers to Cloudflare.')}</p>
            <p id="operations">{t('Cloudflare 的部分接入可保留原 DNS 服务商，但只在 Business 和 Enterprise 套餐提供。', 'Cloudflare’s partial setup keeps the current DNS provider and is available on Business and Enterprise plans.')}</p>
            <ul>
              <li><a href="https://developers.cloudflare.com/pages/configuration/custom-domains/">{t('Cloudflare Pages 自定义域名', 'Cloudflare Pages custom domains')}</a></li>
              <li><a href="https://developers.cloudflare.com/dns/zone-setups/partial-setup/">{t('Cloudflare 部分接入', 'Cloudflare partial setup')}</a></li>
            </ul>
          </div>
        </details>
        <footer className="dns-footer">
          <AppLink href="/dev/architecture/flow" prefetch={false}>{t('继续看网站请求流程', 'Explore the web request flow')}<ArrowUpRight size={15} aria-hidden="true" /></AppLink>
        </footer>
      </article>
    </main>
  );
}
