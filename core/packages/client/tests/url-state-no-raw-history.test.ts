// URL 状态约定守卫:全站页内 URL 状态必须走 nuqs(useQueryState / useQueryStates),
// 禁裸 history.pushState / history.replaceState 和手写 popstate 监听。
// 约定见 docs/contributing/routing.md「URL 状态(全站统一 nuqs)」。
//
// 真正特殊的(maplibre / canvas / worker 序列化 / 全局非 React infra)走 ALLOWLIST,
// 各文件内已带 `// eslint-disable-next-line no-restricted-syntax, no-restricted-globals` + 理由注释。
//
// CI 跑 vitest(不跑 eslint,且无 TS eslint parser),故约定靠本测试当红灯:新页面想退回旧写法 → CI 直接挂。
// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, relative, sep } from 'node:path';
import { findHistoryPushSites } from '../scripts/url-history-policy';
import navigationHistory from '../scripts/navigation-history-allowlist.json';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'); // packages/client
const SCAN_DIRS = ['app', 'components', 'lib', 'hooks', 'i18n'];

// 相对 client 根的 posix 路径 → 豁免(各文件内已带 eslint-disable + 理由注释)
const ALLOWLIST = new Set([
  'lib/entry-navigation.ts',                         // 全站返回来源只存 history.state；单一桥接处理历史恢复与旧参数清理
  'components/AuthPanel.tsx',                        // 找回密码的返回记录只使用 history.state，URL 保持原样
  'lib/miniprogram-tab-session.ts',                  // 在兑换前清除一次性票据片段，保留原文档和历史状态
  'i18n/i18n-client.ts',                              // 全局 i18n infra:非 React、无 hook,改语言在 render 之外跑
  'components/teaching/TeachingAccountBindingPage.tsx', // 一次性秘密放在 fragment；消费后无请求、无导航地清除
  'app/[lang]/membership/checkout/page.tsx',          // 一次性收银台 fragment；跳转前同步清除，不是页内 query 状态
  'app/[lang]/wca/_globe/GlobeMapClient.tsx',         // 重型 maplibre:URL 同步 + history.back 返回件刻意手写
  'app/[lang]/calc/_components/stores/calc_store.ts', // zustand store(无法用 hook)+ t0/t1.. 动态键成绩序列化,data-blob 例外
  'app/[lang]/recon/submit/ReconSubmitForm.tsx',      // cubedb 自定义编码(encodeUrlAlg)+ 编辑/?from 模式门控,nuqs 声明式 hook 无法复刻
  'app/[lang]/dev/stack/_tools/react-router.tsx',    // 文档示例文本(<code> 里展示 API 名),非真实调用
  'lib/url_hash.ts',                                 // URL 片段(#case 名):nuqs 只管 query string,不碰 hash;全站唯一一处写 hash
  'lib/timer-practice-url-adapter.tsx',                // nuqs 自定义传输层；统一编码批量状态，业务组件继续使用 nuqs
  'app/[lang]/wca/comp/[slug]/CompDetailPage.tsx',     // 成绩详情弹窗使用浅历史更新，避免触发 Next.js RSC 过渡闪烁
  'components/MobileEmbedBridge.tsx',                  // 监听 popstate 同步原生壳层返回栈深度，不管理业务 query 状态
]);

// 另一团队的 roux 实验 WIP,不在本约定范围内;落地后再纳入
const SKIP_PATH = /(^|[\\/])(roux|_roux|roux-smoke)([\\/]|$)/;

const FORBIDDEN: { re: RegExp; name: string }[] = [
  { re: /\bhistory\s*\.\s*pushState\s*\(/, name: 'history.pushState()' },
  { re: /\bhistory\s*\.\s*replaceState\s*\(/, name: 'history.replaceState()' },
  { re: /addEventListener\s*\(\s*['"]popstate['"]/, name: "addEventListener('popstate')" },
  { re: /\bwindow\s*\.\s*onpopstate\b/, name: 'window.onpopstate' },
];

function safeReaddir(dir: string) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

function walk(dir: string): string[] {
  let out: string[] = [];
  for (const ent of safeReaddir(dir)) {
    if (ent.isDirectory()) {
      if (ent.name === 'node_modules' || ent.name === '.next') continue;
      out = out.concat(walk(join(dir, ent.name)));
    } else if (/\.(ts|tsx)$/.test(ent.name) && !/\.test\.tsx?$/.test(ent.name)) {
      out.push(join(dir, ent.name));
    }
  }
  return out;
}

describe('URL state convention — no raw history.* / popstate (use nuqs)', () => {
  const files = SCAN_DIRS.flatMap((d) => walk(join(ROOT, d)));

  it('scans a meaningful number of source files', () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it('limits the checkout exception to clearing its one-time fragment before navigation', () => {
    const src = readFileSync(join(ROOT, 'app/[lang]/membership/checkout/page.tsx'), 'utf8');
    const cleanup = "window.history.replaceState(null, '', window.location.pathname + '?returned=1');";
    expect(src).toContain(cleanup);
    for (const forbidden of FORBIDDEN) {
      expect(src.replace(cleanup, ''), forbidden.name).not.toMatch(forbidden.re);
    }
    const navigation = src.indexOf('window.location.replace(destination)');
    expect(navigation).toBeGreaterThan(-1);
    expect(src.indexOf(cleanup)).toBeLessThan(navigation);
    expect(src).toContain('allow-raw-history:');
    expect(src).toContain('eslint-disable-next-line no-restricted-syntax, no-restricted-globals');
  });

  it('has no raw history URL mutation outside the allowlist', () => {
    const violations: string[] = [];
    for (const file of files) {
      const rel = relative(ROOT, file).split(sep).join('/');
      if (SKIP_PATH.test(rel) || ALLOWLIST.has(rel)) continue;
      const src = readFileSync(file, 'utf8');
      for (const f of FORBIDDEN) {
        if (f.re.test(src)) violations.push(`${rel} → ${f.name}`);
      }
    }
    expect(
      violations,
      '页内 URL 状态请用 nuqs(useQueryState / useQueryStates),勿裸调 history.* / popstate。\n' +
        '若确属特殊(maplibre / canvas / worker 序列化 / 全局非 React infra),把文件加进本测试的 ALLOWLIST 并在文件内写 eslint-disable + 理由。\n' +
        '命中:\n' +
        violations.join('\n'),
    ).toEqual([]);
  });

  it('only pushes reviewed navigation states, never new filters or layouts', () => {
    const actual = files.flatMap(file => {
      const path = relative(ROOT, file).split(sep).join('/');
      return findHistoryPushSites(readFileSync(file, 'utf8'), path)
        .map(site => `${path}: ${site.call}`);
    }).sort();
    for (const entry of navigationHistory) expect(entry.reason.trim()).not.toBe('');
    const allowed = navigationHistory.map(entry => `${entry.path}: ${entry.call}`).sort();
    expect(actual, '筛选、排序、搜索、分页、布局及练习内切换用 replace。新增真实导航需在 scripts/navigation-history-allowlist.json 精确登记调用和理由；删除调用也应移除登记，不得整页豁免。').toEqual(allowed);
  });

  it('detects parser options, setter overrides, batch updates and conditional pushes', () => {
    const source = `
      const [events, setEvents] = useQueryState('psychEvent', parser.withOptions({ history: 'push' }));
      setEvents('333oh,pyram', { history: 'push' });
      const [query, setQuery] = useQueryStates({ page: parser }, { history: 'push' });
      setQuery({ page: 2 }, { history: mobile ? 'push' : 'replace' });
    `;
    expect(findHistoryPushSites(source).map(site => site.call)).toEqual([
      "useQueryState('psychEvent') history='push'",
      "setEvents('333oh,pyram') history='push'",
      "useQueryStates({page}) history='push'",
      "setQuery({page}) history=mobile ? 'push' : 'replace'",
    ]);
  });

  it('ignores comments and strings, and permits default/explicit replacement', () => {
    expect(findHistoryPushSites(`
      // useQueryState('page', parser.withOptions({ history: 'push' }));
      const documentation = "history: 'push'";
      const [page, setPage] = useQueryState('page', parser);
      setPage(2, { history: 'replace' });
    `)).toEqual([]);
  });

  it('keeps a batch parser navigation exception scoped to its own key', () => {
    expect(findHistoryPushSites(`useQueryStates({
      tool: parser.withOptions({ history: 'push' }),
      filter: parser.withOptions({ history: 'push' }),
    });`).map(site => site.call)).toEqual([
      "useQueryStates({tool}) history='push'",
      "useQueryStates({filter}) history='push'",
    ]);
  });

  it('does not let an approved navigation permit a filter in the same file', () => {
    const source = `
      useQueryState('view', parser.withOptions({ history: 'push' }));
      useQueryState('psychEvent', parser.withOptions({ history: 'push' }));
    `;
    const allowed = new Set(["useQueryState('view') history='push'"]);
    expect(findHistoryPushSites(source).filter(site => !allowed.has(site.call)).map(site => site.call))
      .toEqual(["useQueryState('psychEvent') history='push'"]);
  });
});
