'use client';

import { Braces, Database, PanelsTopLeft } from 'lucide-react';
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

const stackLayers = [
  { x: 206, y: 116, Icon: Database },
  { x: 147, y: 75, Icon: Braces },
  { x: 88, y: 34, Icon: PanelsTopLeft },
];

function StackLayers() {
  return (
    <svg className="stack-layers" viewBox="0 0 310 162" aria-hidden="true" focusable="false">
      {stackLayers.map(({ x, y, Icon }, index) => (
        <g key={y} transform={`translate(${x} ${y})`}>
          <path className="stack-layer-edge" d="M-72 0 0 27 72 0v5L0 32-72 5Z" />
          <path className="stack-layer-plane" d="M0-27 72 0 0 27-72 0Z" />
          <g transform="matrix(1 .375 -1 .375 0 0)">
            <Icon x={-15} y={-15} width={30} height={30} strokeWidth={1.8} />
            <path className="stack-layer-trace" d="M18 0h12l7 7h22M-18 0h-13l-7-7h-16" />
          </g>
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
      visual={<StackLayers />}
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
