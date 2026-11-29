'use client';

import { useState } from 'react';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { DevDirectory, DevDirectoryEntry, DevDirectoryGroup } from '../_shared/DevDirectory';
import { STACK_BRANDS, STACK_CONCEPT_ICONS } from './_lib/stack-brands';
import { STACK_TOOLS_META } from './_lib/stack_meta';
import './stack-directory.css';

const GROUPS = ['frontend', 'backend', 'edge', 'dev'] as const;
type StackGroup = (typeof GROUPS)[number];

const GROUP_LABELS = {
  frontend: { zh: '前端', en: 'Frontend' },
  backend: { zh: '后端', en: 'Backend' },
  edge: { zh: '边缘与网络', en: 'Edge and networking' },
  dev: { zh: '开发工具', en: 'Development tools' },
} as const;

const layerBrands = {
  frontend: ['vite', 'next-js', 'react'],
  backend: ['postgresql', 'node', 'hono'],
  edge: ['lets-encrypt', 'nginx', 'cloudflare-dns'],
  dev: ['vitest', 'pnpm', 'git'],
} satisfies Record<StackGroup, string[]>;

function StackLayers({ group }: { group: StackGroup }) {
  return (
    <svg className="stack-layers" viewBox="0 0 310 146" aria-hidden="true" focusable="false">
      <g className="stack-layer-trace">
        <path d="m12 65 58 22 32-12m-78-6 46 18m122-55 22-9 57 22m-70-8 14-5 42 16m-33 64 26 10 46-17" />
        <circle cx="12" cy="65" r="2" /><circle cx="271" cy="45" r="2" /><circle cx="296" cy="105" r="2" />
      </g>
      {layerBrands[group].map((slug, index) => (
        <g key={slug} transform={`translate(${222 - index * 68} ${108 - index * 38})`}>
          <path className="stack-layer-edge" d="M-72 0 0 27 72 0v7L0 34-72 7Z" />
          <path className="stack-layer-plane" d="M0-27 72 0 0 27-72 0Z" />
          <path className="stack-layer-trace" d="m-62 0 23 9 11-4m70-11 13 5-19 7m-67 8 9 3m-5-2 2-2" />
          <path className="stack-layer-socket" d="m-31 0 31-16L31 0 0 16Z" />
          <image href={STACK_BRANDS[slug]?.src} x="-14" y="-14" width="28" height="28" />
          {index > 0 && (
            <g>
              <path className="stack-layer-link" d="M54 12v16l5 2v11" />
              <path className="stack-layer-packet" pathLength="1" d="M54 12v16l5 2v11" />
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}

export default function StackLandingPage() {
  const t = useT();
  const [group, setGroup] = useState<StackGroup>('frontend');
  return (
    <DevDirectory
      className="stack-directory"
      title={t('技术栈', 'Technology stack')}
      description={t('从网页、API 到构建和开发工具，按职责查阅 CubeRoot 使用过的软件。', 'Explore the software behind CubeRoot’s web pages, API, builds, and development workflows.')}
      visual={<StackLayers group={group} />}
    >
      <LiquidGlassChips
        className="stack-directory-switch"
        role="listbox"
        ariaLabel={t('技术栈分类', 'Technology stack category')}
        items={GROUPS}
        value={group}
        onChange={setGroup}
        getLabel={item => tr(GROUP_LABELS[item])}
      />
      <DevDirectoryGroup id={group} title={tr(GROUP_LABELS[group])}>
        {STACK_TOOLS_META.filter(tool => tool.group === group).map(tool => (
          <DevDirectoryEntry
            key={tool.slug}
            href={`/dev/stack/${tool.slug}`}
            title={tool.name}
            description={tr({ zh: tool.zh.tagline, en: tool.en.tagline })}
            brand={STACK_BRANDS[tool.slug]}
            icon={STACK_CONCEPT_ICONS[tool.slug]}
          />
        ))}
      </DevDirectoryGroup>
    </DevDirectory>
  );
}
