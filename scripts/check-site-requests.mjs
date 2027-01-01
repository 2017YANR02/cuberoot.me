// Scan the checkout in CI or on demand.
// Only inspect automation and server code. Browser clients must retain their UA.
import { automationAgent, automationTasks } from '../core/packages/shared/src/site-automation.ts';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const requireClient = createRequire(new URL('../core/packages/client/package.json', import.meta.url));
const site = /(?:https?|wss?):\/\/(?:[\w-]+\.)*cuberoot\.me(?=[:/?#\s'"`$]|$)/i;
const label = /^CubeRoot\/1\.0(?: \([a-z0-9-]{1,48}\))?$/;
const signedLabels = new Set(automationTasks.map(automationAgent));
const scripts = /^(?:\.github\/|scripts\/|ops\/|core\/(?:jobs\/|scripts\/|cube555-daemon\/|(?:apps|packages)\/[^/]+\/scripts\/))/;
const server = /^core\/(?:apps\/api\/src\/|packages\/client\/(?:app\/|lib\/))/;
// Origins in these first-party clients come from configuration, queues or
// caller arguments. Verify the transport even when the URL is just a variable.
const internalClients = new Set([
  'core/apps/api/scripts/remote-access-host.ts',
  'core/apps/api/scripts/prepare-assistant-paired-data.mjs',
  'core/apps/desktop/scripts/windows-store-materials.ts',
  'core/apps/miniprogram/tests/assistant-pdf.test.ts',
  'core/jobs/trail-film/mini-media.mts',
  'core/jobs/trail-film/queue.mts',
  'core/jobs/stats-build/src/bin/fetch_comp_names_zh.ts',
  'core/jobs/stats-build/src/bin/fetch_upcoming_comps.ts',
  'core/packages/client/scripts/backfill-mirror-annotations.mts',
  'core/packages/client/scripts/fto-sources/installed.ts',
  'core/packages/client/tests/competition-retry.browser.test.ts',
  'core/packages/client/tests/frame_count_scroll.browser.test.ts',
  'core/packages/client/tests/teacher-identity-layout.browser.test.ts',
  'core/packages/client/tests/wca-table.browser.test.ts',
  'core/scripts/dev-preview/cli.ts',
  'core/scripts/dev-preview/client.ts',
  'core/scripts/recon-capture.mts',
  'core/scripts/recon-intake.mts',
]);

function eligible(path) {
  // Only the explicitly configured live checks above opt in from test directories.
  if (internalClients.has(path)) return true;
  if (/(?:^|\/)(?:fixtures|tests?|__tests__|vendor|node_modules)\/|\.(?:test|spec|integration)\./.test(path)) return false;
  return (scripts.test(path) || server.test(path)) && /\.(?:[cm]?[jt]sx?|sh|bash|ya?ml|py)$/.test(path);
}

export function missingLabels(path, source) {
  const errors = [];
  if (!eligible(path)) return errors;
  const report = line => errors.push(path + ':' + line + ' 自有请求缺少任务标识，见 docs/operations/observability/traffic-defense.md');
  if (path.endsWith('.py')) {
    for (const m of source.matchAll(/\b(?:requests\.(?:get|post|put|patch|delete)|(?:urllib\.request\.)?(?:Request|urlopen))\(\s*(?:f)?["']https?:\/\/[^)]*\)/g)) {
      if (site.test(m[0]) && !/['"]User-Agent['"]\s*:\s*['"]CubeRoot\/1\.0\b/i.test(m[0]))
        report(source.slice(0, m.index).split('\n').length);
    }
    return errors;
  }
  if (/\.(?:sh|bash|ya?ml)$/.test(path)) {
    const logical = source.replace(/\\\r?\n[ \t]*/g, s => ' '.repeat(s.length));
    for (const m of logical.matchAll(/(?:^|[;&|(]|\brun:)[ \t]*(?:\/usr\/bin\/)?(?:curl|wget)\s+[^\n;&|]+/gm)) {
      if (site.test(m[0]) && !/^\s*#/.test(source.slice(source.lastIndexOf('\n', m.index) + 1, m.index))
        && !/(?:--user-agent[= ]|-A\s+|User-Agent:\s*)['"]?CubeRoot\/1\.0\b/i.test(m[0]))
        report(source.slice(0, m.index).split('\n').length);
    }
    return errors;
  }
  if (!/\b(?:automationFetch|fetch|WebSocket|newPage|newContext|goto)\s*\(/.test(source)) return errors;
  const internal = internalClients.has(path);
  if (!internal && !/automationFetch|CubeRoot\/1\.0/.test(source) && !site.test(source) && !/\b(?:apiUrl|statsUrl|staticUrl)\(|\.goto\(/.test(source)) return errors;
  if (/^core\/packages\/client\/(app|lib)\//.test(path) &&
      (/^\s*['"]use client['"]/m.test(source) ||
       (!/server-only|generateMetadata|next\/headers/.test(source) && !path.endsWith('/route.ts')))) return errors;

  const ts = requireClient('typescript');
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  // Follow simple aliases and common option spreads. Do not let another
  // request's valid header or an example in a comment satisfy this call.
  const bindings = new Map();
  function visit(n) {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer) {
      let scope = n;
      while (!ts.isSourceFile(scope) && !ts.isBlock(scope)) scope = scope.parent;
      if (!bindings.has(scope)) bindings.set(scope, new Map());
      bindings.get(scope).set(n.name.text, n.initializer);
    }
    ts.forEachChild(n, visit);
  }
  visit(file);
  function matches(n, kind, depth = 0) {
    if (!n || depth > 14) return false;
    const has = v => matches(v, kind, depth + 1);
    if (ts.isIdentifier(n)) {
      for (let scope = n.parent; scope; scope = scope.parent) {
        const binding = bindings.get(scope)?.get(n.text);
        if (binding) return has(binding);
      }
      return (kind === 'headers' && /^(?:SITE_READER_HEADERS|PREVIEW_HEADERS|TRAIL_HEADERS)$/.test(n.text)) ||
        (kind === 'agent' && n.text === 'WCA_STATS_USER_AGENT');
    }
    if (ts.isAsExpression(n) || ts.isParenthesizedExpression(n) || ts.isNonNullExpression(n)) return has(n.expression);
    if ((kind === 'headers' || kind === 'signedHeaders') && ts.isNewExpression(n) && n.expression.getText(file) === 'Headers') return has(n.arguments?.[0]);
    if (ts.isConditionalExpression(n)) return has(n.whenTrue) || has(n.whenFalse);
    if (ts.isBinaryExpression(n)) return has(n.left) || has(n.right);
    if (kind === 'signedAgent') return ts.isStringLiteralLike(n) && signedLabels.has(n.text);
    if (ts.isStringLiteralLike(n)) return kind === 'url' ? site.test(n.text) : kind === 'agent' && label.test(n.text);
    if (kind === 'url') {
      if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'replace')
        return has(n.expression.expression);
      if (ts.isTemplateExpression(n)) return site.test(n.getText(file)) || n.templateSpans.some(span => has(span.expression));
      if (ts.isNewExpression(n) && n.expression.getText(file) === 'URL') return n.arguments?.some(v => has(v));
      return ts.isCallExpression(n) && /^(?:apiUrl|statsUrl|staticUrl)$/.test(n.expression.getText(file));
    }
    if (!ts.isObjectLiteralExpression(n)) return false;
    return n.properties.some(p => {
      if (ts.isSpreadAssignment(p)) {
        if (kind === 'browser' && p.expression.getText(file).startsWith('devices[')) return true;
        return has(p.expression);
      }
      if (!ts.isPropertyAssignment(p) && !ts.isShorthandPropertyAssignment(p)) return false;
      const name = p.name.text?.toLowerCase();
      const value = ts.isShorthandPropertyAssignment(p) ? p.name : p.initializer;
      if (kind === 'signedOptions' && name === 'headers') return matches(value, 'signedHeaders', depth + 1);
      if (kind === 'signedHeaders' && name === 'user-agent') return matches(value, 'signedAgent', depth + 1);
      if (kind === 'options' && name === 'headers') return matches(value, 'headers', depth + 1);
      if ((kind === 'browser' && name === 'useragent') || (kind === 'headers' && name === 'user-agent'))
        return matches(value, 'agent', depth + 1);
      return false;
    });
  }
  // The login fixture aborts every request outside its in-process test server.
  const checksSite = internal || (scripts.test(path) && /\.goto\(/.test(source) && !source.includes('origin === site ? route.continue() : route.abort()') &&
    (site.test(source) || /https?:\/\/(?:127\.0\.0\.1|localhost):\d+/.test(source)));
  // These relays deliberately forward the visitor's original challenge identity.
  const relay = /\/app\/v1\/competition-access\/(check|verify)\/route\.ts$/.test(path) &&
    /for \(const name of \[[^\]]*'user-agent'/.test(source) && source.includes('headers.set(name, value)');
  function check(n) {
    if (scripts.test(path) && ts.isNewExpression(n) && n.expression.getText(file) === 'WebSocket' &&
        (internal || matches(n.arguments?.[0], 'url')) && !matches(n.arguments?.[1], 'options'))
      report(file.getLineAndCharacterOfPosition(n.getStart(file)).line + 1);
    if (ts.isCallExpression(n)) {
      const name = n.expression.getText(file);
      const line = file.getLineAndCharacterOfPosition(n.getStart(file)).line + 1;
      if (name === 'automationFetch' && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0]) && !automationTasks.includes(n.arguments[0].text)) {
        errors.push(path + ':' + line + ' 未登记的自动化读取任务，见 site-automation.ts');
      }
      if (/^(?:globalThis\.)?fetch$/.test(name)) {
        const target = n.arguments[0]?.getText(file) ?? '';
        const options = n.arguments[1];
        const method = ts.isObjectLiteralExpression(options ?? n) &&
          options.properties.find(p => ts.isPropertyAssignment(p) && p.name.text === 'method')?.initializer;
        if ((!method || (ts.isStringLiteralLike(method) && /^(GET|HEAD)$/i.test(method.text))) && matches(options, 'signedOptions')) {
          errors.push(path + ':' + line + ' 已登记的自动化读取应复用 automationFetch，不能只写标识');
        }
        const visitor = relay && /^apiUrl\(['"]\/v1\/competition-access\/(check|verify)['"]\)$/.test(target);
        const configured = internal && !/^['"`]https?:\/\/(?:dns\.google|127\.0\.0\.1)[:/]/.test(target);
        if (!visitor && (configured || matches(n.arguments[0], 'url')) && !matches(n.arguments[1], 'options'))
          report(file.getLineAndCharacterOfPosition(n.getStart(file)).line + 1);
      }
      if (checksSite && /^browser\.new(?:Page|Context)$/.test(name) && !matches(n.arguments[0], 'browser'))
        report(file.getLineAndCharacterOfPosition(n.getStart(file)).line + 1);
    }
    ts.forEachChild(n, check);
  }
  check(file);
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
  });
  let count = 0;
  for (const path of files.split('\0').filter(eligible)) {
    if (!existsSync(resolve(root, path))) continue;
    const text = readFileSync(resolve(root, path), 'utf8');
    const errors = missingLabels(path, text);
    if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
    count++;
  }
  if (!process.exitCode && count) console.log('Site request labels checked in ' + count + ' files.');
}
