'use client';

import Image from 'next/image';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { tr, type Msg } from '@/i18n/tr';
import DevTopbar from '../_shared/DevTopbar';
import './llm.css';

interface Model {
  title: string;
  art: string;
  href: string;
  date: string;
  description: Msg;
}

const CLAUDE_MODELS: Model[] = [
  {
    title: 'Claude Fable 5.2', art: 'claude-fable-5-2.svg', href: 'https://www.anthropic.com/claude/fable', date: '2026-11-09',
    description: { zh: '面向长程编程、复杂技术任务和专业研究。', en: 'For long-running coding tasks, complex engineering, and professional research.' },
  },
  {
    title: 'Claude Opus 5.5', art: 'claude-opus-5-5.svg', href: 'https://www.anthropic.com/claude/opus', date: '2026-09-22',
    description: { zh: '适合复杂代码重构、跨仓库迁移和需要判断力的工作。', en: 'For complex refactoring, multi-repository migrations, and work that requires careful judgment.' },
  },
  {
    title: 'Claude Sonnet 5.5', art: 'claude-sonnet-5-5.svg', href: 'https://www.anthropic.com/claude/sonnet', date: '2026-09-28',
    description: { zh: '面向范围明确的日常编码、修复和文档工作。', en: 'For well-scoped coding, bug fixes, and document work.' },
  },
];

const CODEX_MODELS: Model[] = [
  {
    title: 'GPT-6.2 Astra', art: 'gpt-6-2-astra.webp', href: 'https://developers.openai.com/api/docs/models/gpt-6.2-astra', date: '2026-11-17',
    description: { zh: '适合复杂工程任务，例如跨服务排查和大范围代码修改。', en: 'For demanding engineering tasks, such as tracing a bug across services or making broad code changes.' },
  },
  {
    title: 'GPT-6.2 Sol', art: 'gpt-6-2-sol.webp', href: 'https://developers.openai.com/api/docs/models/gpt-6.2-sol', date: '2026-11-17',
    description: { zh: '适合日常开发、写测试和多步骤编码任务。', en: 'For everyday development, writing tests, and multi-step coding tasks.' },
  },
];

const ARCHIVE = [
  { name: 'Claude', href: '/dev/llm/claude' },
  { name: 'Claude Code', href: '/dev/llm/claude-code' },
  { name: 'Claude Fable 5', href: '/dev/llm/fable' },
  { name: 'Claude Sonnet 5', href: '/dev/llm/sonnet-5' },
];

function ModelGrid({ models, provider }: { models: Model[]; provider: "claude" | "openai" }) {
  return <ul className="llm-hub-grid" data-provider={provider}>
    {models.map(model => (
      <li key={model.title}>
        <a href={model.href} className="llm-hub-card">
          <div className="llm-hub-card-art">
            <Image src={`/images/dev/llm/${model.art}`} alt="" width={120} height={66} unoptimized />
            <ArrowUpRight size={17} aria-hidden="true" />
          </div>
          <h3>{model.title}</h3>
          <p>{tr(model.description)}</p>
          <time dateTime={model.date}>{model.date}</time>
        </a>
      </li>
    ))}
  </ul>;
}

export default function CodeLlmPage() {
  const t = useT();

  return (
    <main className="llm-hub dev-width">
      <DevTopbar />
      <header className="llm-hub-hero dev-illustrated-heading">
        <div>
          <h1 className="dev-page-title">{t('大模型', 'Language models')}</h1>
          <p>{t('CubeRoot 目前使用 Codex 维护。这里也收录 Claude 的近期版本和早期协作记录。', 'CubeRoot is maintained with Codex. This directory also covers recent Claude models and the project’s earlier work with Claude.')}</p>
        </div>
        <div className="llm-release-ticks" aria-hidden="true">
          {[...CLAUDE_MODELS].sort((a, b) => a.date.localeCompare(b.date)).map(model => (
            <div key={model.title}><time dateTime={model.date}>{model.date.slice(5)}</time><b>{model.title.replace('Claude ', '')}</b></div>
          ))}
        </div>
      </header>

      <section className="llm-hub-section" aria-labelledby="llm-codex">
        <div className="llm-hub-section-heading">
          <h2 id="llm-codex">{t('Codex 模型', 'Models in Codex')}</h2>
          <a href="https://openai.com/codex/" className="llm-hub-product">
            <Image src="/images/dev/llm/codex.png" alt="" width={24} height={24} unoptimized />
            {t('了解 Codex', 'Explore Codex')}
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
        <ModelGrid models={CODEX_MODELS} provider="openai" />
      </section>

      <section className="llm-hub-section" aria-labelledby="llm-claude">
        <div className="llm-hub-section-heading"><h2 id="llm-claude">{t('Claude 模型', 'Claude models')}</h2></div>
        <ModelGrid models={CLAUDE_MODELS} provider="claude" />
      </section>

      <section className="llm-hub-section" aria-labelledby="llm-archive">
        <div className="llm-hub-section-heading"><h2 id="llm-archive">{t('历史档案', 'Archive')}</h2></div>
        <ul className="llm-hub-archive">
          {ARCHIVE.map(entry => <li key={entry.href}><AppLink href={entry.href} prefetch={false}>{entry.name}<ArrowRight size={14} aria-hidden="true" /></AppLink></li>)}
        </ul>
      </section>
    </main>
  );
}
