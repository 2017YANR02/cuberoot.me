'use client';

import { ArrowUpRight, Globe2, Network, Server } from 'lucide-react';
import AppLink from '@/components/AppLink';
import JsonLd, { articleJsonLd } from '@/components/JsonLd';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { tr, useLang } from '@/i18n/tr';
import { PAGE_META } from '@/lib/page-meta';
import DevTopbar from '../_shared/DevTopbar';
import { DevFlow } from '../_shared/DevWorkflow';
import './dns-routing.css';

export default function DnsRoutingPage() {
  const t = useT();
  const lang = useLang();
  const meta = PAGE_META['dev/dns-routing'];
  const prefix = lang === 'zh' ? '/zh' : '';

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
        <header className="dns-hero">
          <h1 className="dev-page-title">{t('域名与路由', 'DNS and routing')}</h1>
          <p>{t('同一个域名的 DNS 查询，可能因查询来源而得到不同的服务器地址。访问者看到的仍然是 cuberoot.me。', 'DNS queries for the same domain can return different server addresses depending on where they come from. Visitors still see cuberoot.me.')}</p>
        </header>

        <section className="dns-section" id="current" aria-labelledby="request">
          <h2 id="request">{t('同一个网址，两条访问线路', 'One address, two routes')}</h2>
          <figure className="dns-diagram">
            <DevFlow steps={[
              { icon: Globe2, title: 'cuberoot.me', description: t('浏览器先通过 DNS 查询服务器地址，再发起 HTTPS 请求。', 'The browser looks up the server address through DNS, then sends an HTTPS request.') },
            ]} branches={[
              { icon: Server, title: t('国内线路 · 阿里云', 'China · Alibaba Cloud'), description: t('浏览器连接 CubeRoot 的阿里云服务器。', 'The browser connects to CubeRoot’s Alibaba Cloud server.') },
              { icon: Network, title: t('海外线路 · Vercel', 'Overseas · Vercel'), description: t('浏览器连接由 Vercel 提供的站点。', 'The browser connects to the site served by Vercel.') },
            ]} />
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
