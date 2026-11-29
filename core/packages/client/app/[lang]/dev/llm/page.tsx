'use client';

import { ArrowRight } from 'lucide-react';
import Link from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import DevTopbar from '../_shared/DevTopbar';
import './llm.css';

interface Card {
  href: string;
  glyph: string;
  zh: { title: string; sub: string; tagline: string; meta: string };
  en: { title: string; sub: string; tagline: string; meta: string };
}

const CARDS: Card[] = [
  {
    href: '/dev/llm/claude',
    glyph: '✦',
    zh: {
      title: 'Claude',
      sub: 'Anthropic LLM',
      tagline: 'Anthropic 的对话 / 工具 / 代码大模型。本项目迁移到 Codex 前的主要历史协作模型。',
      meta: 'Anthropic · Opus 4.7',
    },
    en: {
      title: 'Claude',
      sub: 'Anthropic LLM',
      tagline: 'Anthropic’s chat / tool-use / coding LLM. The project’s main historical collaborator before the migration to Codex.',
      meta: 'Anthropic · Opus 4.7',
    },
  },
  {
    href: '/dev/llm/claude-code',
    glyph: '>_',
    zh: {
      title: 'Claude Code',
      sub: 'CLI Agent',
      tagline: 'Anthropic 官方 CLI agent。本项目曾经的主维护环境,现已完全迁移到 Codex。',
      meta: 'Anthropic · v2',
    },
    en: {
      title: 'Claude Code',
      sub: 'CLI Agent',
      tagline: 'Anthropic’s official CLI agent. The project’s former primary maintenance environment, now fully migrated to Codex.',
      meta: 'Anthropic · v2',
    },
  },
  {
    href: '/dev/llm/sonnet-5',
    glyph: '◐',
    zh: {
      title: 'Claude Sonnet 5',
      sub: 'Agentic Sonnet',
      tagline: '迄今最具自主智能体能力的 Sonnet 模型。代理式编码、工具调用、终端自主操作全面逼近 Opus 4.8,价格却只是零头。',
      meta: 'Anthropic · 2026-06-30',
    },
    en: {
      title: 'Claude Sonnet 5',
      sub: 'Agentic Sonnet',
      tagline: 'The most agentic Sonnet model yet. Agentic coding, tool use and terminal autonomy close in on Opus 4.8, at a fraction of the price.',
      meta: 'Anthropic · 2026-06-30',
    },
  },
  {
    href: '/dev/llm/fable',
    glyph: '✶',
    zh: {
      title: 'Claude Fable 5',
      sub: 'Mythos-class',
      tagline: 'Anthropic 最强的 Claude,首个公开可用的 Mythos 级模型。软件工程 / 知识工作 / 视觉 / 科研几乎全面 SOTA,为长程自主工作而生。',
      meta: 'Anthropic · 2026-06-09',
    },
    en: {
      title: 'Claude Fable 5',
      sub: 'Mythos-class',
      tagline: 'Anthropic’s most capable Claude — the first generally available Mythos-class model. SOTA across software engineering, knowledge work, vision and science, built for long-horizon autonomy.',
      meta: 'Anthropic · 2026-06-09',
    },
  },
];

export default function CodeLlmPage() {
  const t = useT();

  return (
    <main className="llm-hub dev-width">
      <DevTopbar />
      <header className="llm-hub-hero">
        <h1 className="dev-page-title">{t('大模型', 'Language models')}</h1>
        <p>{t('CubeRoot 与 Claude 系列模型及 Claude Code 的协作档案。项目目前使用 Codex 维护。', 'An archive of CubeRoot’s work with Claude models and Claude Code. The project is currently maintained with Codex.')}</p>
      </header>
      <ul className="llm-hub-grid">
        {CARDS.map(({ href, glyph, zh, en }) => (
          <li key={href}>
            <Link href={href} className="llm-hub-card">
              <div className="llm-hub-card-heading">
                <span aria-hidden="true">{glyph}</span>
                <div>
                  <h2>{tr({ zh: zh.title, en: en.title })}</h2>
                  <p>{tr({ zh: zh.sub, en: en.sub })}</p>
                </div>
                <ArrowRight size={18} aria-hidden="true" />
              </div>
              <p>{tr({ zh: zh.tagline, en: en.tagline })}</p>
              <small>{tr({ zh: zh.meta, en: en.meta })}</small>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
