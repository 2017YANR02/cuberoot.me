'use client';

import { ArrowRight, Braces, Database, Film, FolderTree, HardDrive, PanelsTopLeft, RefreshCw, SquareTerminal, type LucideIcon } from 'lucide-react';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { DevDirectory, DevDirectoryEntry, DevDirectoryGroup } from '../_shared/DevDirectory';
import { STACK_BRANDS } from './_lib/stack-brands';
import { STACK_TOOLS_META } from './_lib/stack_meta';
import './stack-directory.css';

const GROUPS = [
  { id: 'frontend', title: { zh: '前端', en: 'Frontend' } },
  { id: 'backend', title: { zh: '后端', en: 'Backend' } },
  { id: 'edge', title: { zh: '边缘与网络', en: 'Edge and networking' } },
  { id: 'dev', title: { zh: '开发工具', en: 'Development tools' } },
] as const;

const CONCEPT_ICONS: Partial<Record<string, LucideIcon>> = {
  ncdu: HardDrive,
  webcodecs: Film,
  monorepo: FolderTree,
  openssh: SquareTerminal,
  rsync: RefreshCw,
};

export default function StackLandingPage() {
  const t = useT();
  return (
    <DevDirectory
      className="stack-directory"
      title={t('技术栈', 'Technology stack')}
      description={t('从网页、API 到构建和开发工具，按职责查阅 CubeRoot 使用过的软件。', 'Explore the software behind CubeRoot’s web pages, API, builds, and development workflows.')}
      visual={
        <figure className="stack-topology">
          <figcaption>{t('一次数据请求', 'A data request')}</figcaption>
          <div className="stack-topology-route">
            <div><PanelsTopLeft size={20} aria-hidden="true" /><code>Next.js</code><span>{t('页面', 'Web')}</span></div>
            <ArrowRight size={16} aria-hidden="true" />
            <div><Braces size={20} aria-hidden="true" /><code>Hono</code><span>API</span></div>
            <ArrowRight size={16} aria-hidden="true" />
            <div><Database size={20} aria-hidden="true" /><code>PostgreSQL</code><span>{t('数据', 'Data')}</span></div>
          </div>
        </figure>
      }
    >
      {GROUPS.map(group => (
        <DevDirectoryGroup key={group.id} id={group.id} title={tr(group.title)}>
          {STACK_TOOLS_META.filter(tool => tool.group === group.id).map(tool => (
            <DevDirectoryEntry
              key={tool.slug}
              href={`/dev/stack/${tool.slug}`}
              title={tool.name}
              description={tr({ zh: tool.zh.tagline, en: tool.en.tagline })}
              brand={STACK_BRANDS[tool.slug]}
              icon={CONCEPT_ICONS[tool.slug]}
            />
          ))}
        </DevDirectoryGroup>
      ))}
    </DevDirectory>
  );
}
