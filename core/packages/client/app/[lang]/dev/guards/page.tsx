'use client';

import Link from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import { ArrowRight, Code2, GitCompare, ShieldCheck, Terminal } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import DevTopbar from '../_shared/DevTopbar';
import {
  PAIRED_GUARDS, CI_GUARDS_UI, CI_GUARDS_DRIFT, CI_GUARDS_API, PROCESS_GUARDS,
  type PairedGuard, type CiGuard, type ProcessGuard,
} from './_guards';
import '../_shared/dev-guard-reference.css';
import './guards.css';

const STAGES = [
  {
    id: 'tools',
    icon: Terminal,
    title: { zh: '工具调用', en: 'Tool invocation' },
    description: {
      zh: '命令运行前检查构建冲突、临时文件和浏览器调用。',
      en: 'Checks for build conflicts, temporary file use and browser invocations before commands run.',
    },
    groups: [
      { id: 'tool-calls', title: { zh: '工具调用规则', en: 'Tool-call rules' }, entries: PROCESS_GUARDS },
    ],
  },
  {
    id: 'write',
    icon: Code2,
    title: { zh: '写入代码', en: 'Code edits' },
    description: {
      zh: 'Hook 检查拟写入的改动，例如搜索框和菜单命名。',
      en: 'Hooks inspect proposed edits, including search inputs and menu names.',
    },
    groups: [
      { id: 'write-and-ci', title: { zh: '写入与 CI 双层规则', en: 'Rules checked on write and in CI' }, entries: PAIRED_GUARDS },
    ],
  },
  {
    id: 'ci',
    icon: GitCompare,
    title: { zh: 'CI 复查', en: 'CI checks' },
    description: {
      zh: '复查写入规则，再检查界面、文档和 API 契约。',
      en: 'Rechecks the write-time rules and adds checks for UI, documentation and API contracts.',
    },
    groups: [
      { id: 'ui', title: { zh: '界面一致性', en: 'UI consistency' }, entries: CI_GUARDS_UI },
      { id: 'docs', title: { zh: '文档与源码对账', en: 'Documentation drift' }, entries: CI_GUARDS_DRIFT },
      { id: 'api', title: { zh: 'API 契约', en: 'API contracts' }, entries: CI_GUARDS_API },
    ],
  },
];

type GuardRule = PairedGuard | CiGuard | ProcessGuard;

function GuardRuleList({ entries }: { entries: readonly GuardRule[] }) {
  return (
    <div className="gd-rule-list">
      {entries.map(rule => (
        <details className="gd-rule" key={rule.id}>
          <MoreToggle as="summary"><span>{tr({ zh: rule.zh.title, en: rule.en.title })}</span></MoreToggle>
          <div className="gd-rule-description">
            <p>{tr({ zh: rule.zh.desc, en: rule.en.desc })}</p>
            <div className="guard-reference-files">
              {'hook' in rule && <code>{rule.hook}</code>}
              {'test' in rule && <code>{rule.test}</code>}
              {'matcher' in rule && <code>{rule.matcher}</code>}
              {'baseline' in rule && <span>{tr({ zh: 'CI 基线', en: 'CI baseline' })} <code>{rule.baseline}</code></span>}
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}

export default function GuardsPage() {
  return (
    <main className="guard-reference dev-width">
      <DevTopbar />
      <header className="guard-reference-hero dev-illustrated-heading">
        <div>
          <h1 className="dev-page-title">{tr({ zh: '约束守卫', en: 'Code guards' })}</h1>
          <p>{tr({
            zh: '有些问题在工具运行前就能拦下，有些要等到 CI 拿到完整源码才能发现。',
            en: 'Some problems can be stopped before a tool runs. Others need the full source tree in CI.',
          })}</p>
        </div>
        <svg className="guard-header-mark" viewBox="0 0 208 64" aria-hidden="true" focusable="false">
          <path className="guard-mark-guide" d="M10 20h181M10 45h89" />
          <path d="M103 6v8m0 12v30m5-50v8m0 12v30" />
          <path className="gd-pass" d="M42 20h13" />
          <path className="gd-stop" d="M42 45h13" />
          <path d="m182 17 4 4 8-9m-100 29 7 7m0-7-7 7" />
        </svg>
      </header>

      <section className="guard-reference-section" aria-labelledby="gd-flow-title">
        <h2 id="gd-flow-title">{tr({ zh: '改动会经过哪些检查', en: 'How changes are checked' })}</h2>
        <ol className="gd-flow" role="list">
          {STAGES.map(({ id, icon: Icon, title, description, groups }, index) => {
            const count = groups.reduce((total, item) => total + item.entries.length, 0);
            return (
              <li key={id}>
                <div className="gd-stage">
                  <h3 className="guard-diagram-title"><Icon size={20} aria-hidden="true" />{tr(title)}</h3>
                  <p>{tr(description)}</p>
                  <span className="gd-stage-count">{id === 'ci'
                    ? tr({ zh: `另有 ${count} 条专项规则`, en: `${count} additional CI rules` })
                    : tr({ zh: `${count} 条规则`, en: `${count} rules` })}</span>
                </div>
                {index < STAGES.length - 1 && <ArrowRight className="gd-stage-arrow" size={18} aria-hidden="true" />}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="guard-reference-section gd-catalog" aria-labelledby="gd-catalog-title">
        <h2 id="gd-catalog-title">{tr({ zh: '规则目录', en: 'Rule directory' })}</h2>
        {STAGES.flatMap(({ groups }) => groups.map(({ id, title, entries }) => (
          <section className="gd-rule-group" key={id} aria-labelledby={`gd-catalog-${id}`}>
            <h3 id={`gd-catalog-${id}`}>{tr(title)}</h3>
            <GuardRuleList entries={entries} />
          </section>
        )))}
      </section>

      <Link href="/dev/dead-code" className="guard-reference-related"><ShieldCheck size={16} aria-hidden="true" />{tr({ zh: '死代码守卫', en: 'Dead-code checks' })}</Link>
    </main>
  );
}
