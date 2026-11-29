'use client';

import { ArrowUpRight, Globe2, Network, Server, Monitor } from 'lucide-react';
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
            <p>{t('同一个域名的 DNS 查询，可能因查询来源而得到不同的服务器地址。访问者看到的仍然是 cuberoot.me。', 'DNS queries for the same domain can return different server addresses depending on where they come from. Visitors still see cuberoot.me.')}</p>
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

        <section className="dns-section" id="redirect" aria-labelledby="dns-redirect-title">
          <h2 id="dns-redirect-title">{t('怎么判断有没有跳转？', 'How can you tell if the site redirected?')}</h2>
          <dl className="dns-comparison">
            <div>
              <dt>{t('DNS 分流', 'DNS routing')}</dt>
              <dd>{t('服务器地址可能变，地址栏仍显示 cuberoot.me。', 'The server address can change while the address bar stays on cuberoot.me.')}</dd>
            </div>
            <div>
              <dt>{t('网页跳转', 'HTTP redirect')}</dt>
              <dd>{t('服务器让浏览器访问另一个网址，例如从 cuberoot.me 跳到 global.cuberoot.me。', 'The server sends the browser to another address, such as global.cuberoot.me.')}</dd>
            </div>
          </dl>
        </section>

        <section className="dns-section" aria-labelledby="dns-cache-title">
          <h2 id="dns-cache-title">{t('换了网络，为什么还走原线路？', 'Why can the old route persist after switching networks?')}</h2>
          <p className="dns-cache-copy">{t('一次页面刷新未必会触发新的 DNS 查询。解析器可以在记录的有效期（TTL）内复用上次的应答，浏览器也可能继续使用已建立的连接。下一次重新解析时，查询来源才有机会影响返回的地址。', 'Refreshing a page does not always trigger a DNS lookup. A resolver can reuse an answer during its time to live (TTL), and the browser may reuse an open connection. The source of the query can affect the address returned on the next lookup.')}</p>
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
