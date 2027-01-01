import { readLocalModuleSource } from '../../../scripts/read-local-module-source.mjs';
// Keep the migration ledger and API endpoint directory aligned with their source.
// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, resolve, basename } from 'node:path';
import ts from 'typescript';
import { workspaceFixturePath } from './workspace-fixture-path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'); // packages/client
const SERVER = workspaceFixturePath('@cuberoot/server');

const migDir = join(SERVER, 'migrations');
const indexTs = join(SERVER, 'src', 'index.ts');
const routesDir = join(SERVER, 'src', 'routes');
const schemaPage = join(ROOT, 'app', '[lang]', 'dev', 'schema', 'page.tsx');
const apiPage = join(ROOT, 'app', '[lang]', 'dev', 'api', 'page.tsx');
const migrationReadme = join(SERVER, 'migrations', 'README.md');

const LEAVE_MAKEUP_ENDPOINTS = [
  ['GET', '/v1/teaching/organizations/:orgSlug/sessions/:sessionId/leave-requests'],
  ['POST', '/v1/teaching/organizations/:orgSlug/sessions/:sessionId/attendance/:attendanceId/leave-requests'],
  ['POST', '/v1/teaching/organizations/:orgSlug/sessions/:sessionId/attendance/:attendanceId/leave-requests/:leaveRequestId/decision'],
  ['POST', '/v1/teaching/organizations/:orgSlug/sessions/:sessionId/attendance/:attendanceId/leave-requests/:leaveRequestId/cancel'],
  ['GET', '/v1/teaching/organizations/:orgSlug/sessions/:sessionId/attendance/:attendanceId/makeups'],
  ['GET', '/v1/teaching/organizations/:orgSlug/sessions/:sessionId/attendance/:attendanceId/makeups/candidates'],
  ['POST', '/v1/teaching/organizations/:orgSlug/sessions/:sessionId/attendance/:attendanceId/makeups'],
  ['POST', '/v1/teaching/organizations/:orgSlug/sessions/:sessionId/cancel'],
  ['GET', '/v1/teaching/organizations/:orgSlug/me/students/:studentId/sessions'],
  ['GET', '/v1/teaching/organizations/:orgSlug/me/students/:studentId/sessions/:sessionId/leave-requests'],
  ['POST', '/v1/teaching/organizations/:orgSlug/me/students/:studentId/sessions/:sessionId/attendance/:attendanceId/leave-requests'],
  ['POST', '/v1/teaching/organizations/:orgSlug/me/students/:studentId/sessions/:sessionId/attendance/:attendanceId/leave-requests/:leaveRequestId/cancel'],
] as const;

const HTTP_METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
const registrationRoots = new Map([
  ['teaching_saas.ts', join(SERVER, 'src', 'teaching', 'http')],
  ...['catalog', 'commerce', 'learning'].map(domain =>
    [`platform_${domain}.ts`, join(SERVER, 'src', 'platform', domain)] as const),
]);

function literals(node: ts.Expression): string[] {
  if (ts.isStringLiteralLike(node)) return [node.text];
  if (ts.isArrayLiteralExpression(node)) return node.elements.flatMap(literals);
  throw new Error(`Unsupported API registration value: ${node.getText()}`);
}

function templateValues(expression: ts.Expression): string[] {
  const name = expression.getText();
  for (let ancestor = expression.parent; ancestor; ancestor = ancestor.parent) {
    if (!ts.isForOfStatement(ancestor) || !ts.isVariableDeclarationList(ancestor.initializer)) continue;
    const binding = ancestor.initializer.declarations[0]?.name;
    const input = ancestor.expression;
    const entries = ts.isAsExpression(input) ? input.expression : input;
    if (!binding || !ts.isArrayLiteralExpression(entries)) continue;
    if (ts.isPropertyAccessExpression(expression) && expression.expression.getText() === binding.getText()) {
      return entries.elements.flatMap(entry => {
        if (!ts.isObjectLiteralExpression(entry)) throw new Error(`Expected API route variants for ${name}`);
        const property = entry.properties.find(property => property.name?.getText() === expression.name.text);
        if (!property || !ts.isPropertyAssignment(property)) throw new Error(`Unknown API route field ${name}`);
        return literals(property.initializer);
      });
    }
    if (ts.isArrayBindingPattern(binding)) {
      const position = binding.elements.findIndex(element => ts.isBindingElement(element) && element.name.getText() === name);
      if (position !== -1) return entries.elements.flatMap(entry => {
        if (!ts.isArrayLiteralExpression(entry) || !entry.elements[position]) throw new Error(`Expected API route tuple for ${name}`);
        return literals(entry.elements[position]);
      });
    }
  }
  const declaration = expression.getSourceFile().statements.filter(ts.isVariableStatement)
    .flatMap(statement => [...statement.declarationList.declarations])
    .find(declaration => declaration.name.getText() === name);
  if (declaration?.initializer) return literals(declaration.initializer);
  throw new Error(`Unresolved API route template value: ${name}`);
}

function routePaths(node: ts.Expression): string[] {
  if (ts.isIdentifier(node)) return templateValues(node);
  if (!ts.isTemplateExpression(node)) return literals(node);
  return node.templateSpans.reduce(
    (paths, span) => paths.flatMap(path => templateValues(span.expression).map(value => path + value + span.literal.text)),
    [node.head.text],
  );
}

function mountedEndpoints(file: string, prefix: string, router: string): string[] {
  const root = registrationRoots.get(basename(file));
  const source = root ? readLocalModuleSource(file, { roots: [root] }) : readFileSync(file, 'utf8');
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const exactRouter = file === indexTs || basename(file) === 'mcp_oauth.ts';
  const imports = new Map<string, { file: string; exportName: string }>();
  for (const statement of ast.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const specifier = statement.moduleSpecifier.text;
    const names = statement.importClause?.namedBindings;
    if (!specifier.startsWith('.') || !names || !ts.isNamedImports(names)) continue;
    for (const name of names.elements) {
      imports.set(name.name.text, {
        file: resolve(dirname(file), specifier.replace(/\.js$/, '.ts')),
        exportName: (name.propertyName ?? name.name).text,
      });
    }
  }

  const endpoints: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const { expression: receiver, name } = node.expression;
      const property = name.text;
      const method = property.toUpperCase();
      const [first, second] = node.arguments;
      const receiverName = receiver.getText(ast);
      const isRouter = receiverName === router || (!exactRouter && /^(?:routes|\w+Routes)$/.test(receiverName));
      if (first && isRouter) {
        if (property === 'route' && second) {
          const identifier = ts.isCallExpression(second) ? second.expression : second;
          const mounted = imports.get(identifier.getText(ast));
          if (!mounted) throw new Error(`Unresolved API mount: ${node.getText(ast).split('\n')[0]}`);
          const [mount] = routePaths(first);
          endpoints.push(...mountedEndpoints(mounted.file, prefix + (mount === '/' ? '' : mount), mounted.exportName));
        } else if (property === 'on' && second) {
          for (const path of routePaths(second)) {
            for (const verb of literals(first)) {
              const endpoint = `${verb} ${prefix}${path}`;
              if (!isDispatchFallback(endpoint, node)) endpoints.push(endpoint);
            }
          }
        } else if (HTTP_METHODS.has(method) || property === 'all') {
          for (const path of routePaths(first)) {
            endpoints.push(`${method} ${prefix}${path === '/' && prefix ? '' : path}`);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  if (!endpoints.length) throw new Error(`No API endpoints found for ${router} in ${file}`);
  return endpoints;
}

function isDispatchFallback(endpoint: string, registration: ts.CallExpression): boolean {
  // The upload handlers register GET for Hono's HEAD dispatch and return 405 to ordinary GETs.
  if ([
    'GET /v1/drive/uploads/:id',
    'GET /v1/platform/instructor/courses/:courseId/lesson-uploads/:id',
  ].includes(endpoint)) return true;

  // The assistant's two method/path arrays register a cross product. The handlers
  // reject method/path combinations other than these reads, writes and controls.
  if (!ts.isArrayLiteralExpression(registration.arguments[1])) return false;
  const [method, path] = endpoint.split(' ');
  if (path === '/v1/site-assistant/runs/:id' || path === '/v1/site-assistant/conversations/:conversation') {
    return method === 'POST';
  }
  return method === 'GET' && /^\/v1\/site-assistant\/(?:runs\/:id\/cancel|conversations\/:conversation\/(?:messages|stop|resume))$/.test(path);
}

function dispatchedEndpoints(endpoint: string): string[] {
  // The stateless MCP catalog documents the JSON-RPC POST operation.
  if (endpoint === 'ALL /v1/mcp' || endpoint === 'ALL /v1/mcp/teacher-profile') return [endpoint.replace(/^ALL /, 'POST ')];
  if (endpoint === 'POST /v1/auth/app-link/:action') {
    const routes = readFileSync(join(routesDir, 'account_auth.ts'), 'utf8');
    const handler = routes.split("accountAuthRoutes.post('/auth/app-link/:action'")[1]?.split('\n});')[0];
    if (!handler) throw new Error('Unrecognized app link action dispatch');
    const actions = new Set([...handler.matchAll(/\baction === '([^']+)'/g)].map(([, action]) => action));
    return [...actions].map(action => endpoint.replace(':action', action));
  }
  if (endpoint === 'ALL /v1/workspace/:action') {
    const service = readFileSync(join(SERVER, 'src', 'workspace', 'service.ts'), 'utf8');
    const routes = readFileSync(join(routesDir, 'workspace.ts'), 'utf8');
    const [, reads, writes] = /async get\(identity:[\s\S]*?\{([\s\S]*?)async post\(identity:[\s\S]*?\{([\s\S]*)/.exec(service) ?? [];
    const directReads = /c\.req\.method === 'GET' && \(([^)]+)\)/.exec(routes)?.[1];
    if (!reads || !writes || !directReads) throw new Error('Unrecognized workspace action dispatch');
    const actions = (source: string) => [...source.matchAll(/(?:case |action === )'([^']+)'/g)].map(([, action]) => action);
    return [
      ...actions(reads + directReads).map(action => `GET /v1/workspace/${action}`),
      ...actions(writes).map(action => `POST /v1/workspace/${action}`),
    ];
  }
  return [endpoint];
}

function fmcEndpoints(): string[] {
  const proxy = readFileSync(join(ROOT, '..', '..', '..', 'ops', 'nginx', 'www.cuberoot.me.conf'), 'utf8');
  const solver = readFileSync(join(SERVER, '..', 'fmc-solver', 'cubelib-server', 'src', 'main.rs'), 'utf8');
  const mount = /location \^~ (\/v1\/fmc\/) \{\s*proxy_pass http:\/\/127\.0\.0\.1:\d+\/;/.exec(proxy)?.[1];
  const stream = /location \^~ (\/v1\/fmc\/[^ ]+) \{\s*proxy_pass http:\/\/127\.0\.0\.1:\d+(\/[^;]+);/.exec(proxy);
  const solve = /path\.starts_with\("\/([^"]+)"\)/.exec(solver)?.[1];
  if (!mount || !stream || !solve || !solver.includes('request.method() != &Method::Get')
    || !solver.includes(`path == "${stream[2]}"`)) throw new Error('Unrecognized FMC proxy or solver routing');
  return [`GET ${mount}${solve}`, `GET ${stream[1]}`];
}

describe('/dev/schema migration ledger drift', () => {
  it('MIGRATIONS lists exactly the migration files on disk', () => {
    const fileEntries = readdirSync(migDir)
      .map((f) => /^(\d{4})_(.+)\.sql$/.exec(f))
      .filter((m): m is RegExpExecArray => m !== null)
      .map((m) => ({ number: m[1], slug: m[2] }));
    expect(fileEntries.length).toBeGreaterThan(0);

    const src = readFileSync(schemaPage, 'utf8');
    const start = src.indexOf('const MIGRATIONS');
    expect(start, 'const MIGRATIONS array not found in schema page').toBeGreaterThan(-1);
    const block = src.slice(start, src.indexOf('\n];', start));
    const pageEntries = [...block.matchAll(/\bn:\s*(\d+),\s*slug:\s*'([^']+)'/g)]
      .map((m) => ({ number: m[1].padStart(4, '0'), slug: m[2] }));

    const entryKey = (entry: { number: string; slug: string }) => `${entry.number}_${entry.slug}`;
    expect(pageEntries.map(entryKey).sort()).toEqual(fileEntries.map(entryKey).sort());

    const legacyDuplicateNumbers = new Map<string, string[]>([
      ['0062', ['wca_persons_gender', 'wss_covering_and_rare']],
      ['0087', ['page_notice_icon', 'page_notice_icon_color']],
      ['0241', ['fix_alg_grouping_parentheses', 'wechat_wca_link']],
      ['0381', ['competition_result_verification', 'cubiq_nav_site']],
    ]);
    const slugsByNumber = new Map<string, string[]>();
    for (const entry of fileEntries) {
      slugsByNumber.set(entry.number, [...(slugsByNumber.get(entry.number) ?? []), entry.slug]);
    }
    const duplicateNumbers = [...slugsByNumber.entries()]
      .filter(([, slugs]) => slugs.length > 1)
      .map(([number, slugs]) => [number, slugs.sort()] as const);

    expect(duplicateNumbers.sort(([a], [b]) => a.localeCompare(b))).toEqual(
      [...legacyDuplicateNumbers.entries()]
        .map(([number, slugs]) => [number, slugs.sort()] as const)
        .sort(([a], [b]) => a.localeCompare(b)),
    );
  });

  it('0165 leave/makeup tables and migration documentation stay visible', () => {
    const schema = readFileSync(schemaPage, 'utf8');
    const readme = readFileSync(migrationReadme, 'utf8');
    for (const table of ['leave_requests', 'makeup_attempts']) {
      const start = schema.indexOf(`{ name: '${table}'`);
      expect(start, `${table} missing from /dev/schema`).toBeGreaterThan(-1);
      const entry = schema.slice(start, schema.indexOf('\n  { name:', start + 1));
      expect(entry).toContain("origin: '0165'");
      expect(entry).toContain('naturalKey: true');
    }
    expect(readme).toContain('0165_teaching_leave_makeups.sql');
  });
});

import { PUBLIC_ENDPOINTS, PUBLIC_SECTIONS, PUBLIC_TOPICS } from '../app/[lang]/dev/api/public-catalog';
import { isPublicPostApiPath, isPublicReadApiPath } from '@cuberoot/shared/public-api-paths';

describe('/dev/api endpoint catalog drift', () => {
  it('keeps every curated public endpoint backed by a real public route and public CORS', () => {
    const sourceEndpoints = new Set([...mountedEndpoints(indexTs, '', 'app').flatMap(dispatchedEndpoints), ...fmcEndpoints()]);
    const topicIds = new Set(PUBLIC_TOPICS.map(topic => topic.id));
    const sectionTopicIds = new Set<string>(PUBLIC_SECTIONS.flatMap(section => [...section.categories]));
    expect([...topicIds].sort()).toEqual([...sectionTopicIds].sort());

    const apiBlock = readFileSync(apiPage, 'utf8').split('const ENDPOINTS: Ep[] = [')[1].split('\n];')[0];
    const apiRows = apiBlock.split('\n');
    const seen = new Set<string>();
    for (const ep of PUBLIC_ENDPOINTS) {
      const key = `${ep.m} ${ep.p}`;
      expect(topicIds.has(ep.d), `${key} uses unknown public topic ${ep.d}`).toBe(true);
      expect(seen.has(key), `Duplicate public endpoint ${key}`).toBe(false);
      seen.add(key);
      expect(sourceEndpoints.has(key), `Public endpoint ${key} does not exist in backend`).toBe(true);
      const ledgerRow = apiRows.find(line => line.includes(`m: '${ep.m}'`) && line.includes(`p: '${ep.p}'`));
      expect(ledgerRow, `Public endpoint ${key} missing from internal ledger`).toBeDefined();
      expect(ledgerRow, `Public endpoint ${key} must have g: 'public'`).toContain("g: 'public'");
      if (ep.m === 'GET' && !ep.p.startsWith('/v1/fmc/')) {
        const sample = (ep.examplePath ?? ep.p).split('?')[0];
        expect(isPublicReadApiPath(sample), `Public GET ${sample} missing from publicReadCors`).toBe(true);
      }
      if (ep.m === 'POST') {
        expect(isPublicPostApiPath(ep.p), `Public POST ${ep.p} missing from public POST CORS`).toBe(true);
      }
    }
  });

  it('keeps every endpoint reachable through a declared category', () => {
    const src = readFileSync(apiPage, 'utf8');
    const start = src.indexOf('const DOMAINS');
    const domains = new Set([...src.slice(start, src.indexOf('\n];', start)).matchAll(/key:\s*'([^']+)'/g)].map(match => match[1]));
    const endpointStart = src.indexOf('const ENDPOINTS');
    const endpoints = src.slice(endpointStart, src.indexOf('\n];', endpointStart));
    const endpointDomains = [...endpoints.matchAll(/\bd:\s*'([^']+)'/g)].map(match => match[1]);
    expect(endpointDomains.length).toBeGreaterThan(0);
    expect(endpointDomains.filter(domain => !domains.has(domain))).toEqual([]);
    const names = [...endpoints.matchAll(/\bm:\s*'([^']+)',\s*p:\s*'([^']+)'/g)].map(match => `${match[1]} ${match[2]}`);
    expect(names.length).toBe(endpointDomains.length);
    expect(new Set(names).size, 'endpoint names are catalog selection keys').toBe(names.length);
  });

  it('matches request methods and mounted paths in both directions', () => {
    const sourceEndpoints = new Set([...mountedEndpoints(indexTs, '', 'app').flatMap(dispatchedEndpoints), ...fmcEndpoints()]);
    const block = readFileSync(apiPage, 'utf8').split('const ENDPOINTS: Ep[] = [')[1].split('\n];')[0];
    const catalog = new Set([...block.matchAll(/\bm:\s*'([^']+)',\s*p:\s*'([^']+)'/g)]
      .map(([, method, path]) => `${method} ${path}`));
    const missing = [...sourceEndpoints].filter(endpoint => !catalog.has(endpoint)).sort();
    const stale = [...catalog].filter(endpoint => !sourceEndpoints.has(endpoint)).sort();
    expect({ missing, stale }).toEqual({ missing: [], stale: [] });
  });

  it('freezes leave/makeup endpoint docs and idempotency requirements', () => {
    const api = readFileSync(apiPage, 'utf8');
    const rows = api.split('\n');
    for (const [method, path] of LEAVE_MAKEUP_ENDPOINTS) {
      const row = rows.find((line) => line.includes(`m: '${method}'`) && line.includes(`p: '${path}'`));
      expect(row, `${method} ${path} missing from /dev/api`).toBeDefined();
      expect(row).toContain("g: 'login'");
      expect(row).toContain("c: 'no-store'");
      if (method !== 'GET') expect(row).toContain('idempotency key');
    }
  });
});
