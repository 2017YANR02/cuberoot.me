'use client';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
const sections = {
  analytics: {
    title: ['产品使用分析', 'Product usage analytics'],
    tabs: [
      { id: 'usage', href: '/admin/product-analytics', label: ['网站使用', 'Site usage'] },
      { id: 'downloads', href: '/admin/product-analytics?tab=downloads', label: ['App 下载', 'App downloads'] },
      { id: 'ai', href: '/admin/product-analytics?tab=ai', label: ['AI 聊天', 'AI chat'] },
    ],
    link: { href: '/account/mcp', label: ['ChatGPT 只读连接', 'ChatGPT read-only connection'] },
  },
  operations: {
    title: ['运维', 'Operations'],
    tabs: [
      { id: 'disk', href: '/admin/disk', label: ['磁盘空间', 'Disk space'] },
      { id: 'releases', href: '/admin/releases', label: ['应用版本', 'App releases'] },
      { id: 'boot', href: '/admin/disk?tab=boot', label: ['启动诊断', 'Startup diagnostics'] },
    ],
    link: { href: '/dev/ops', label: ['运维工具', 'Operations tools'] },
  },
  work: {
    title: ['工作资料', 'Work resources'],
    tabs: [
      { id: 'careers', href: '/admin?section=system&view=workspace', label: ['招聘申请', 'Career applications'] },
      { id: 'interview', href: '/admin?section=system&view=workspace&tab=interview', label: ['采访准备', 'Interview preparation'] },
      { id: 'tax', href: '/admin?section=system&view=workspace&tab=tax', label: ['税务', 'Tax'] },
    ],
    links: [
      { href: '/bp', label: ['商业计划书', 'Business plan'] },
      { href: '/docs/edit?id=b769490d-292b-4423-8e83-3ada43c1d96b', label: ['面试文档', 'Interview notes'] },
      { href: '/docs', label: ['协作文档', 'Collaborative documents'] },
    ],
  },
} as const;
type Props =
  | { group: 'analytics'; active: 'usage' | 'ai' | 'downloads' }
  | { group: 'operations'; active: 'disk' | 'releases' | 'boot' }
  | { group: 'work'; active: 'careers' | 'interview' | 'tax' };
export default function AdminSectionNavigation({ group, active }: Props) {
  const t = useT();
  const config = sections[group];
  const groupTitle = t(config.title[0], config.title[1]);
  const extraLinks = 'links' in config ? config.links : [config.link];
  return <><header className="admin-hub__heading"><h1>{groupTitle}</h1></header>
    <div className="admin-section-toolbar"><nav className="admin-section-switch" aria-label={groupTitle}>
      {config.tabs.map(tab => <AppLink key={tab.id} href={tab.href} prefetch={false} aria-current={active === tab.id ? 'page' : undefined}>{t(tab.label[0], tab.label[1])}</AppLink>)}
    </nav><div className="admin-section-links">{extraLinks.map(item => (
      <AppLink key={item.href} href={item.href} prefetch={false}>{t(item.label[0], item.label[1])} ↗</AppLink>
    ))}</div></div></>;
}
