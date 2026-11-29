'use client';

import Link from '@/components/AppLink';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import MoreToggle from '@/components/MoreToggle';
import { useCopy } from '@/hooks/useCopy';
import { tr } from '@/i18n/tr';
import { ArrowDown, ArrowRight, Code2, Copy, GitFork, ListChecks, ScanSearch, ShieldCheck, Terminal } from '@app-foundation/icons/lucide';
import DevTopbar from '../_shared/DevTopbar';
import '../_shared/dev-guard-reference.css';
import './dead-code.css';

const DETECTIONS = [
  {
    key: 'files',
    title: { zh: '未引用的文件', en: 'Unreachable files' },
    description: { zh: '页面或功能移除后留下的模块，从现有入口已无法访问。', en: 'For example, a module left behind by a removed page with no path from any current entry point.' },
  },
  {
    key: 'dependencies',
    title: { zh: '闲置的依赖', en: 'Unused dependencies' },
    description: { zh: '代码已改用其他库，但旧库还留在 package.json 里。', en: 'For example, a package still declared in package.json after the code has switched to a different library.' },
  },
  {
    key: 'unlisted',
    title: { zh: '漏声明的依赖', en: 'Unlisted dependencies' },
    description: { zh: '代码直接引用了某个包，但安装时只是由另一个依赖间接带入。', en: 'The code uses a package directly, but it is only installed as a dependency of another package.' },
  },
  {
    key: 'binaries',
    title: { zh: '漏声明的命令行工具', en: 'Unlisted command-line tools' },
    description: { zh: '项目脚本调用了某个工具，但项目的依赖里没有声明它。', en: 'A project script calls a tool that the project has not declared as a dependency.' },
  },
];

const CLEANUP_STEPS = [
  {
    signal: 'TypeScript · noUnusedLocals',
    title: { zh: '清掉遗留导入', en: 'Remove the stale import' },
    artifact: "import { exportCsv } from './export-csv';",
    description: {
      zh: '去掉导出按钮后，页面仍导入 exportCsv，类型检查会指出这个未使用的导入。',
      en: 'After the export button is removed, typechecking flags the unused exportCsv import still on the page.',
    },
  },
  {
    signal: 'Knip · files',
    title: { zh: '检查导出模块还有没有入口', en: 'Check whether the export module is reachable' },
    artifact: 'export-csv.ts',
    description: {
      zh: '清掉最后一处导入后，如果任何入口都到不了这个模块，Knip 就会把它列为未引用文件。',
      en: 'Once the last import is removed, Knip reports the module as unused if no entry point can reach it.',
    },
  },
  {
    signal: 'Knip · dependencies',
    title: { zh: '复查模块留下的依赖', en: 'Check for leftover dependencies' },
    artifact: 'package.json → csv-writer',
    description: {
      zh: '删除模块后再扫描。如果工作区已没有地方用 csv-writer，就可以从依赖清单中一起移除。',
      en: 'Scan again after deleting the module. If the workspace no longer uses csv-writer, remove it from the dependency manifest too.',
    },
  },
];

const CI_COMMAND = 'pnpm exec knip --include files,dependencies,unlisted,binaries --no-config-hints';

function CodeBlock({ code, label, description }: { code: string; label: string; description: string }) {
  const { copied, copy } = useCopy();
  return (
    <article className="dc-command">
      <div className="dc-command-heading">
        <h3>{label}</h3>
        <button
          type="button"
          className="dc-command-copy"
          aria-label={copied
            ? tr({ zh: `已复制 ${label}`, en: `Copied ${label}` })
            : tr({ zh: `复制 ${label} 命令`, en: `Copy command for ${label}` })}
          onClick={() => copy(code)}
        >
          {copied ? <CopySuccessIcon size={15} /> : <Copy size={15} aria-hidden="true" />}
          {copied ? tr({ zh: '已复制', en: 'Copied' }) : tr({ zh: '复制命令', en: 'Copy command' })}
        </button>
      </div>
      <p>{description}</p>
      <pre><code>{code}</code></pre>
    </article>
  );
}

export default function DeadCodePage() {
  return (
    <main className="guard-reference dev-width">
      <DevTopbar />
      <header className="guard-reference-hero dev-illustrated-heading">
        <div>
          <h1 className="dev-page-title">{tr({ zh: '死代码守卫', en: 'Dead-code checks' })}</h1>
          <p>{tr({ zh: '删除功能或更换依赖后，守卫会找出项目里留下的闲置代码。', en: 'These checks catch unused code left behind after a feature is removed or a dependency is replaced.' })}</p>
        </div>
        <svg className="guard-header-mark" viewBox="0 0 208 64" aria-hidden="true" focusable="false">
          <path className="guard-mark-guide" d="M18 33h26c14 0 14-17 29-17h45M44 33c14 0 14 16 29 16h26" />
          <g className="dc-modules">
            <rect x="11" y="27" width="12" height="12" rx="2" />
            <rect x="70" y="11" width="10" height="10" rx="2" />
            <rect x="115" y="11" width="10" height="10" rx="2" />
            <rect x="92" y="44" width="10" height="10" rx="2" />
          </g>
          <rect x="166" y="35" width="12" height="12" rx="2" strokeDasharray="3 3" />
          <path className="dc-scan-brackets" d="M157 34v-8h8m14 0h8v8m0 14v8h-8m-14 0h-8v-8" />
        </svg>
      </header>

      <section className="guard-reference-section" aria-labelledby="dead-code-flow">
        <h2 id="dead-code-flow">{tr({ zh: '一次改动，两种检查', en: 'Two checks on the same change' })}</h2>
        <figure className="dc-coverage" aria-labelledby="dead-code-flow">
          <div className="dc-source guard-diagram-title">
            <GitFork size={19} aria-hidden="true" />
            {tr({ zh: '源码与依赖改动', en: 'Source and dependency changes' })}
          </div>
          <div className="dc-split" aria-hidden="true"><ArrowDown size={16} /><ArrowDown size={16} /></div>
          <div className="dc-branches">
            <article className="dc-lane">
              <h3 className="guard-diagram-title">
                <Code2 size={19} aria-hidden="true" />{tr({ zh: 'TypeScript 类型检查', en: 'TypeScript typecheck' })}
              </h3>
              <p>{tr({ zh: '查看单个文件内，哪些声明已经没有用途。', en: 'Finds declarations that are no longer used within a file.' })}</p>
              <dl className="dc-detections">
                <div>
                  <dt>{tr({ zh: '未使用的导入和局部变量', en: 'Unused imports and local variables' })}</dt>
                  <dd>{tr({ zh: '删掉功能后，原来的导入或中间变量还留在文件里。', en: 'Removing a feature can leave behind an import or an intermediate variable.' })}</dd>
                </div>
                <div>
                  <dt>{tr({ zh: '未使用的参数', en: 'Unused parameters' })}</dt>
                  <dd>{tr({ zh: '函数声明仍接收参数，函数体里却已经用不到它。', en: 'A function still accepts an argument its body no longer uses.' })}</dd>
                </div>
              </dl>
            </article>

            <article className="dc-lane">
              <h3 className="guard-diagram-title"><ListChecks size={19} aria-hidden="true" />Knip</h3>
              <p>{tr({ zh: '从项目入口追踪引用。以下四类问题会让 CI 检查失败。', en: 'Follows references from project entry points. The four categories below fail CI.' })}</p>
              <dl className="dc-detections">
                {DETECTIONS.map(({ key, title, description }) => (
                  <div key={key}>
                    <dt>{tr(title)} <code>{key}</code></dt>
                    <dd>{tr(description)}</dd>
                  </div>
                ))}
              </dl>
              <p className="dc-local-coverage">
                <strong>{tr({ zh: '仅本地全量扫描', en: 'Full local scan only' })}</strong>
                {tr({ zh: '也报告其他模块未引用的导出函数、类型与常量。', en: 'Also reports exported functions, types and constants that other modules never reference.' })}
              </p>
            </article>
          </div>
        </figure>
      </section>

      <section className="guard-reference-section dc-followup" aria-labelledby="dead-code-example">
        <h2 id="dead-code-example"><ScanSearch size={19} aria-hidden="true" />{tr({ zh: '以移除报表的 CSV 导出为例', en: 'Cleaning up after removing CSV export' })}</h2>
        <ol className="dc-cleanup-flow" role="list">
          {CLEANUP_STEPS.map(({ signal, title, artifact, description }, index) => (
            <li key={signal}>
              <span className="dc-cleanup-signal">{signal}</span>
              <h3>{tr(title)}</h3>
              <code className="dc-cleanup-artifact">{artifact}</code>
              <p>{tr(description)}</p>
              {index < CLEANUP_STEPS.length - 1 && <ArrowRight className="dc-cleanup-arrow" size={17} aria-hidden="true" />}
            </li>
          ))}
        </ol>
        <p>{tr({
          zh: '移除文件前，先核对它是否由路由、脚本或动态加载路径使用，再复跑扫描确认。',
          en: 'Before removing a file, check whether a route, script or dynamic loading path uses it. Then rerun the scan.',
        })}</p>
      </section>

      <section className="guard-reference-section dc-followup" aria-labelledby="dead-code-config">
        <h2 id="dead-code-config"><Terminal size={19} aria-hidden="true" />{tr({ zh: '在本地扫描与复核', en: 'Scan and verify locally' })}</h2>
        <p>{tr({ zh: <>两条命令都在 <code>core/</code> 目录运行。</>, en: <>Run both commands from <code>core/</code>.</> })}</p>
        <div className="dc-command-grid">
          <CodeBlock
            code="pnpm exec knip"
            label={tr({ zh: '全量扫描', en: 'Full scan' })}
            description={tr({ zh: '盘点待清理的文件、依赖和未使用的导出。', en: 'Find candidates for cleanup, including unused exports.' })}
          />
          <CodeBlock
            code={CI_COMMAND}
            label={tr({ zh: '复现 CI 检查', en: 'Reproduce the CI check' })}
            description={tr({ zh: '提交前核对会阻塞 CI 的四类问题。', en: 'Check the four categories that block CI before committing.' })}
          />
        </div>
        <details className="guard-reference-details dc-config">
          <MoreToggle as="summary">{tr({ zh: '配置文件与检查范围', en: 'Configuration files and scope' })}</MoreToggle>
          <div className="dc-command-details">
            <p>{tr({
              zh: <><code>core/knip.json</code> 登记各工作区入口和排除项。Web 的 <code>tsconfig.json</code> 通过 <code>noUnusedLocals</code> 和 <code>noUnusedParameters</code> 启用文件内的检查。</>,
              en: <><code>core/knip.json</code> lists entry points and exclusions by workspace. The web app’s <code>tsconfig.json</code> enables checks within files through <code>noUnusedLocals</code> and <code>noUnusedParameters</code>.</>,
            })}</p>
          </div>
        </details>
      </section>

      <Link href="/dev/guards" className="guard-reference-related"><ShieldCheck size={16} aria-hidden="true" />{tr({ zh: '约束守卫', en: 'Code guards' })}</Link>
    </main>
  );
}
