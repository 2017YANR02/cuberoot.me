#!/usr/bin/env node
/**
 * Small, repeatable browser profile for Cube space.
 *
 * This file deliberately only observes the page. It does not alter the scene,
 * renderer settings, asset manifest, or application state. Run it from the
 * repository root with a running local client, for example:
 *
 *   node core/scripts/space-performance-profile.mjs --base http://127.0.0.1:3000
 *
 * The generated JSON is an evidence snapshot. It belongs in .local-data and
 * must be compared with the same profile, route, browser, and cache policy.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const pnpmPlaywright = (() => {
  try {
    const entry = fs.readdirSync(path.join(root, 'core/node_modules/.pnpm'))
      .filter(name => /^playwright@\d/.test(name)).sort().at(-1);
    return entry ? path.join(root, 'core/node_modules/.pnpm', entry, 'node_modules/playwright') : null;
  } catch { return null; }
})();
const playwrightCandidates = ['playwright', pnpmPlaywright].filter(Boolean);
let playwright;
for (const candidate of playwrightCandidates) {
  try {
    playwright = require(candidate);
    break;
  } catch {
    // Keep trying the known pnpm installation below the core package.
  }
}
if (!playwright) throw new Error('Playwright is required. Run this script from a checkout with core/node_modules installed.');

const { chromium, devices } = playwright;

const DEFAULT_BASE = 'http://127.0.0.1:3000';
const DEFAULT_ROUTE = '/en/space?shanghai=northBund';
const DEFAULT_PROFILES = ['desktop', 'touch', 'mobile'];
const DEFAULT_SWITCH_VIEW = 'lujiazui';
const LOADING_TEXT = /Loading (?:local )?(?:city|room) model|Loading both banks of the Huangpu|Preparing the scene|正在(?:加载|载入|准备)(?:本地)?(?:城市|房间)?模型|正在(?:加载|载入)黄浦江两岸|正在准备场景/i;
const CHUNK_PATH = '/assets/space/shanghai-stream/';
const DRAW_METHODS = [
  'drawArrays', 'drawElements', 'drawRangeElements',
  'drawArraysInstanced', 'drawElementsInstanced',
  'drawArraysInstancedANGLE', 'drawElementsInstancedANGLE',
  'multiDrawArraysWEBGL', 'multiDrawElementsWEBGL',
  'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL',
];
const TRIANGLES = 0x0004;
const TRIANGLE_STRIP = 0x0005;
const TRIANGLE_FAN = 0x0006;

const profileDefinitions = {
  desktop: {
    label: 'desktop',
    description: 'Desktop Chrome emulation',
    context: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
    deviceName: 'Desktop Chrome',
  },
  touch: {
    label: 'touch',
    description: 'Chromium emulation of latest Playwright iPad preset, touch input enabled',
    context: { ...devices['iPad (gen 11)'] },
    deviceName: 'iPad (gen 11)',
  },
  mobile: {
    label: 'mobile',
    description: 'Chromium emulation of latest Playwright iPhone preset',
    context: { ...devices['iPhone 17'] },
    deviceName: 'iPhone 17',
  },
};

function parseArgs(argv) {
  const args = {
    base: DEFAULT_BASE,
    route: DEFAULT_ROUTE,
    profiles: DEFAULT_PROFILES,
    seconds: 8,
    warmup: 2,
    readyTimeout: 45,
    switchView: DEFAULT_SWITCH_VIEW,
    out: null,
    headed: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const value = argv[i];
    if (value === '--help' || value === '-h') args.help = true;
    else if (value === '--headed') args.headed = true;
    else if (value.startsWith('--base=')) args.base = value.slice(7);
    else if (value === '--base') args.base = argv[++i];
    else if (value.startsWith('--route=')) args.route = value.slice(8);
    else if (value === '--route') args.route = argv[++i];
    else if (value.startsWith('--profiles=')) args.profiles = value.slice(11).split(',').map(s => s.trim()).filter(Boolean);
    else if (value === '--profiles') args.profiles = argv[++i].split(',').map(s => s.trim()).filter(Boolean);
    else if (value.startsWith('--seconds=')) args.seconds = Number(value.slice(10));
    else if (value === '--seconds') args.seconds = Number(argv[++i]);
    else if (value.startsWith('--warmup=')) args.warmup = Number(value.slice(9));
    else if (value === '--warmup') args.warmup = Number(argv[++i]);
    else if (value.startsWith('--ready-timeout=')) args.readyTimeout = Number(value.slice(16));
    else if (value === '--ready-timeout') args.readyTimeout = Number(argv[++i]);
    else if (value.startsWith('--switch-view=')) args.switchView = value.slice(14);
    else if (value === '--switch-view') args.switchView = argv[++i];
    else if (value.startsWith('--out=')) args.out = value.slice(6);
    else if (value === '--out') args.out = argv[++i];
    else throw new Error(`Unknown argument ${value}`);
  }
  if (!Number.isFinite(args.seconds) || args.seconds <= 0) throw new Error('--seconds must be positive');
  if (!Number.isFinite(args.warmup) || args.warmup < 0) throw new Error('--warmup must be non-negative');
  if (!Number.isFinite(args.readyTimeout) || args.readyTimeout < 0) throw new Error('--ready-timeout must be non-negative');
  for (const profile of args.profiles) if (!profileDefinitions[profile]) throw new Error(`Unknown profile ${profile}`);
  return args;
}

function printHelp() {
  console.log(`Usage: node core/scripts/space-performance-profile.mjs [options]

Options:
  --base URL             Local or deployed origin, default ${DEFAULT_BASE}
  --route PATH           Initial route, default ${DEFAULT_ROUTE}
  --profiles LIST        desktop,touch,mobile, default all three
  --seconds N            Active camera sample duration, default 8
  --warmup N             Settling time before the active sample, default 2
  --ready-timeout N      Wait for a usable canvas, default 45 seconds
  --switch-view VIEW     View used for the in-page route switch, default ${DEFAULT_SWITCH_VIEW}
  --out DIR              Report directory, default .local-data/space/performance/<timestamp>
  --headed               Show Chromium windows instead of headless mode
  --help                 Show this help
`);
}

function utcStamp() {
  return new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function safeGitHead() {
  try { return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(); }
  catch { return null; }
}

function absoluteUrl(base, route) {
  return new URL(route, base.endsWith('/') ? base : `${base}/`).toString();
}

function instrumentationSource() {
  return `(() => {
    const states = new Set();
    const frameSamples = [];
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    const originalRequestAnimationFrame = window.requestAnimationFrame.bind(window);
    const stateFor = (gl) => {
      let state = statesHas(gl);
      if (state) return state;
      state = { gl, drawCalls: 0, triangles: 0, vertices: 0 };
      states.add(state);
      return state;
    };
    function statesHas(gl) {
      for (const state of states) if (state.gl === gl) return state;
      return null;
    }
    function countTriangles(mode, count, instances = 1) {
      const n = Math.max(0, Number(count) || 0) * Math.max(1, Number(instances) || 1);
      if (mode === ${TRIANGLES}) return n / 3;
      if (mode === ${TRIANGLE_STRIP} || mode === ${TRIANGLE_FAN}) return Math.max(0, n - 2);
      return 0;
    }
    function drawCount(name, args) {
      if (name === 'drawArrays' || name === 'drawArraysInstanced' || name === 'drawArraysInstancedANGLE') return Number(args[2]);
      if (name === 'drawRangeElements') return Number(args[3]);
      if (name.startsWith('multiDraw')) return 0;
      return Number(args[1]);
    }
    function drawInstances(name, args) {
      if (name === 'drawArraysInstanced' || name === 'drawArraysInstancedANGLE') return Number(args[3]);
      if (name === 'drawElementsInstanced' || name === 'drawElementsInstancedANGLE') return Number(args[4]);
      return 1;
    }
    function wrapDraw(gl, name) {
      const original = gl[name];
      if (typeof original !== 'function' || original.__spacePerfWrapped) return;
      const wrapped = function(...args) {
        const state = stateFor(this);
        state.drawCalls += 1;
        const mode = Number(args[0]);
        const count = drawCount(name, args);
        const instances = drawInstances(name, args);
        state.vertices += Math.max(0, count || 0) * Math.max(1, instances || 1);
        state.triangles += countTriangles(mode, count, instances);
        return original.apply(this, args);
      };
      wrapped.__spacePerfWrapped = true;
      try { gl[name] = wrapped; } catch {}
    }
    function patchContext(gl) {
      if (!gl || (typeof WebGLRenderingContext !== 'undefined' && !(gl instanceof WebGLRenderingContext)) &&
          (typeof WebGL2RenderingContext !== 'undefined' && !(gl instanceof WebGL2RenderingContext))) return gl;
      for (const name of ${JSON.stringify(DRAW_METHODS)}) wrapDraw(gl, name);
      return gl;
    }
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      const gl = originalGetContext.call(this, type, ...args);
      if (/^webgl(?:2)?$/i.test(String(type))) patchContext(gl);
      return gl;
    };
    const originalGetExtension = typeof WebGLRenderingContext !== 'undefined'
      ? WebGLRenderingContext.prototype.getExtension : null;
    if (originalGetExtension) {
      try {
        WebGLRenderingContext.prototype.getExtension = function(name) {
          const extension = originalGetExtension.call(this, name);
          if (extension && /instanced|multi_draw/i.test(name)) {
            for (const method of ${JSON.stringify(DRAW_METHODS)}) {
              if (typeof extension[method] === 'function') {
                const original = extension[method];
                if (!original.__spacePerfWrapped) {
                  extension[method] = function(...args) {
                    const state = stateFor(this);
                    state.drawCalls += 1;
                    const mode = Number(args[0]);
                    const count = drawCount(method, args);
                    const instances = drawInstances(method, args);
                    state.vertices += Math.max(0, count || 0) * Math.max(1, instances || 1);
                    state.triangles += countTriangles(mode, count, instances);
                    return original.apply(this, args);
                  };
                  extension[method].__spacePerfWrapped = true;
                }
              }
            }
          }
          return extension;
        };
      } catch {}
    }
    window.requestAnimationFrame = function(callback) {
      return originalRequestAnimationFrame((time) => {
        const started = performance.now();
        let error;
        try { callback(time); } catch (caught) { error = caught; throw caught; }
        finally {
          const sample = { time, duration: performance.now() - started, drawCalls: 0, triangles: 0, vertices: 0 };
          for (const state of states) {
            sample.drawCalls += state.drawCalls;
            sample.triangles += state.triangles;
            sample.vertices += state.vertices;
            state.drawCalls = 0;
            state.triangles = 0;
            state.vertices = 0;
          }
          frameSamples.push(sample);
          if (frameSamples.length > 24000) frameSamples.splice(0, frameSamples.length - 18000);
          void error;
        }
      });
    };
    window.__spacePerf = {
      frameSamples,
      snapshot() {
        const memory = performance.memory ? {
          usedJSHeapSize: performance.memory.usedJSHeapSize,
          totalJSHeapSize: performance.memory.totalJSHeapSize,
          jsHeapSizeLimit: performance.memory.jsHeapSizeLimit,
        } : null;
        const contexts = [...states].map(state => ({ drawCalls: state.drawCalls, triangles: state.triangles, vertices: state.vertices }));
        return { frameSamples: frameSamples.slice(), memory, contexts, devicePixelRatio: window.devicePixelRatio };
      },
    };
  })();`;
}

function observerSource() {
  return `(() => {
    const marks = { fcp: null, lcp: null, lcpEntries: [], cls: 0, longTasks: [] };
    window.__spaceWebVitals = marks;
    try {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) if (entry.name === 'first-contentful-paint') marks.fcp = entry.startTime;
      }).observe({ type: 'paint', buffered: true });
    } catch {}
    try {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          marks.lcp = entry.startTime;
          marks.lcpEntries.push({ startTime: entry.startTime, size: entry.size || null, url: entry.url || null });
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {}
    try {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) marks.cls += entry.value;
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}
    try {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) marks.longTasks.push({ startTime: entry.startTime, duration: entry.duration });
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
  })();`;
}

function makeRequestLog(page, startedAt) {
  const requests = new Map();
  page.on('request', request => {
    if (!request.url().includes(CHUNK_PATH)) return;
    requests.set(request, { url: request.url(), method: request.method(), startedAt: Date.now() - startedAt });
  });
  page.on('response', response => {
    const request = response.request();
    const row = requests.get(request);
    if (row) Object.assign(row, { status: response.status(), endedAt: Date.now() - startedAt });
  });
  page.on('requestfailed', request => {
    const row = requests.get(request);
    if (row) Object.assign(row, { failed: request.failure()?.errorText || 'request failed', endedAt: Date.now() - startedAt });
  });
  return requests;
}

async function waitForCanvas(page, timeoutMs) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const state = await page.evaluate((loadingPattern) => {
      const canvas = document.querySelector('canvas[aria-label="3D cube space"], canvas');
      const text = document.body?.innerText || '';
      return {
        canvas: !!canvas && canvas.width > 0 && canvas.height > 0,
        loading: new RegExp(loadingPattern, 'i').test(text),
        text: text.slice(0, 500),
      };
    }, LOADING_TEXT.source);
    if (state.canvas && !state.loading) return { ready: true, elapsedMs: Date.now() - start, state };
    await page.waitForTimeout(250);
  }
  const state = await page.evaluate(() => ({
    canvas: !!document.querySelector('canvas[aria-label="3D cube space"], canvas'),
    text: (document.body?.innerText || '').slice(0, 500),
  }));
  return { ready: false, elapsedMs: Date.now() - start, state };
}

function summarizeFrames(frameSamples, elapsedMs) {
  const rendered = frameSamples.filter(frame => frame.drawCalls > 0);
  const gaps = rendered.slice(1).map((frame, i) => Math.max(0, frame.time - rendered[i].time)).filter(Number.isFinite);
  const durations = rendered.map(frame => frame.duration).filter(Number.isFinite);
  const drawCalls = rendered.map(frame => frame.drawCalls).filter(Number.isFinite);
  const triangles = rendered.map(frame => frame.triangles).filter(Number.isFinite);
  const percentile = (values, p) => {
    if (!values.length) return null;
    const sorted = values.slice().sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1))];
  };
  const avg = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const frameWindow = gaps.length ? gaps.reduce((sum, gap) => sum + gap, 0) : elapsedMs;
  return {
    callbacks: frameSamples.length,
    renderedFrames: rendered.length,
    fps: frameWindow > 0 ? rendered.length * 1000 / frameWindow : null,
    p50FrameGapMs: percentile(gaps, .5),
    p95FrameGapMs: percentile(gaps, .95),
    jankOver33Ms: gaps.length ? gaps.filter(gap => gap > 33.333).length / gaps.length : null,
    callbackDurationP95Ms: percentile(durations, .95),
    drawCallsP50: percentile(drawCalls, .5),
    drawCallsP95: percentile(drawCalls, .95),
    drawCallsMax: drawCalls.length ? Math.max(...drawCalls) : null,
    trianglesP50: percentile(triangles, .5),
    trianglesP95: percentile(triangles, .95),
    trianglesMax: triangles.length ? Math.max(...triangles) : null,
    averageDrawCalls: avg(drawCalls),
  };
}

async function collectMetrics(page, startedAt, phase) {
  const result = await page.evaluate((phaseName) => {
    const nav = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource').map(entry => ({
      name: entry.name,
      initiatorType: entry.initiatorType,
      startTime: entry.startTime,
      duration: entry.duration,
      transferSize: entry.transferSize,
      encodedBodySize: entry.encodedBodySize,
      decodedBodySize: entry.decodedBodySize,
      responseEnd: entry.responseEnd,
    }));
    const perf = window.__spacePerf?.snapshot?.() || { frameSamples: [], memory: null, contexts: [] };
    const webVitals = window.__spaceWebVitals || {};
    const canvas = document.querySelector('canvas[aria-label="3D cube space"], canvas');
    return {
      phase: phaseName,
      title: document.title,
      readyState: document.readyState,
      bodyText: (document.body?.innerText || '').slice(0, 800),
      navigation: nav ? {
        responseStart: nav.responseStart,
        responseEnd: nav.responseEnd,
        domInteractive: nav.domInteractive,
        domContentLoadedEventEnd: nav.domContentLoadedEventEnd,
        loadEventEnd: nav.loadEventEnd,
        transferSize: nav.transferSize,
        encodedBodySize: nav.encodedBodySize,
        decodedBodySize: nav.decodedBodySize,
      } : null,
      paint: performance.getEntriesByType('paint').map(entry => ({ name: entry.name, startTime: entry.startTime })),
      webVitals,
      frameSamples: perf.frameSamples,
      memory: perf.memory,
      contexts: perf.contexts,
      devicePixelRatio: perf.devicePixelRatio,
      viewport: { width: innerWidth, height: innerHeight },
      canvas: canvas ? { width: canvas.width, height: canvas.height, cssWidth: canvas.clientWidth, cssHeight: canvas.clientHeight } : null,
      resourceCount: resources.length,
      resourceTransferBytes: resources.reduce((sum, entry) => sum + (entry.transferSize || 0), 0),
      resourceDecodedBytes: resources.reduce((sum, entry) => sum + (entry.decodedBodySize || 0), 0),
      resources,
    };
  }, phase);
  result.collectedAtMs = Date.now() - startedAt;
  result.frameSummary = summarizeFrames(result.frameSamples, result.collectedAtMs);
  result.frameSamples = undefined;
  result.chunkResources = result.resources.filter(resource => resource.name.includes(CHUNK_PATH));
  result.resources = undefined;
  return result;
}

async function driveCamera(page, profile, seconds) {
  const canvas = page.locator('canvas[aria-label="3D cube space"], canvas').first();
  const box = await canvas.boundingBox();
  if (!box) return { attempted: false, reason: 'canvas has no bounding box' };
  const x = box.x + box.width * .5;
  const y = box.y + box.height * .5;
  const distance = Math.max(70, Math.min(260, box.width * .18));
  await page.mouse.move(x, y);
  await page.mouse.down();
  const steps = Math.max(8, Math.round(seconds * 12));
  for (let index = 1; index <= steps; index += 1) {
    await page.mouse.move(x + distance * index / steps, y + Math.sin(index / steps * Math.PI) * 24);
    await page.waitForTimeout(1000 / 60);
  }
  await page.mouse.up();
  await page.waitForTimeout(250);
  return { attempted: true, input: profile === 'desktop' ? 'mouse drag' : 'pointer-compatible mouse drag', durationMs: seconds * 1000 };
}

async function openViewSwitch(page, base, route, view) {
  const initial = new URL(route, base);
  const target = new URL(initial.toString());
  target.searchParams.set('shanghai', view);
  const started = Date.now();
  const response = await page.goto(target.toString(), { waitUntil: 'domcontentloaded', timeout: 120000 });
  return { from: initial.toString(), to: target.toString(), status: response?.status() ?? null, elapsedMs: Date.now() - started };
}

async function runProfile(browser, args, profileName) {
  const definition = profileDefinitions[profileName];
  const context = await browser.newContext({ ...definition.context, serviceWorkers: 'block' });
  const page = await context.newPage();
  const startedAt = Date.now();
  const requests = makeRequestLog(page, startedAt);
  const consoleMessages = [];
  const pageErrors = [];
  page.on('console', message => {
    if (message.type() === 'error' || message.type() === 'warning') consoleMessages.push({ type: message.type(), text: message.text() });
  });
  page.on('pageerror', error => pageErrors.push(String(error)));
  await page.addInitScript({ content: instrumentationSource() });
  await page.addInitScript({ content: observerSource() });
  const initialUrl = absoluteUrl(args.base, args.route);
  const navigationStarted = Date.now();
  let response;
  try {
    response = await page.goto(initialUrl, { waitUntil: 'domcontentloaded', timeout: 120000 });
  } catch (error) {
    pageErrors.push(`navigation: ${String(error)}`);
  }
  const domContentLoadedAt = Date.now() - navigationStarted;
  const ready = await waitForCanvas(page, args.readyTimeout * 1000);
  const readyAt = ready.ready ? Date.now() - navigationStarted : null;
  if (args.warmup > 0) await page.waitForTimeout(args.warmup * 1000);
  const cameraAction = await driveCamera(page, profileName, args.seconds);
  await page.waitForTimeout(args.seconds * 1000);
  const active = await collectMetrics(page, startedAt, 'initial');
  active.domContentLoadedAt = domContentLoadedAt;
  active.readyAt = readyAt;
  active.readyState = ready;
  active.responseStatus = response?.status() ?? null;
  active.cameraAction = cameraAction;
  const beforeSwitchRequests = requests.size;
  const switchStarted = Date.now();
  let switchAction;
  if (args.switchView) {
    try {
      switchAction = await openViewSwitch(page, args.base, args.route, args.switchView);
      await waitForCanvas(page, args.readyTimeout * 1000);
      await page.waitForTimeout(Math.min(3000, args.warmup * 1000));
    } catch (error) {
      switchAction = { error: String(error) };
      pageErrors.push(`switch: ${String(error)}`);
    }
  }
  const switched = args.switchView ? await collectMetrics(page, startedAt, 'switch') : null;
  const requestRows = [...requests.values()].map(row => ({ ...row }));
  const switchRequests = requestRows.slice(beforeSwitchRequests);
  const chunkSummary = rows => rows.reduce((summary, row) => {
    const name = row.url.split('/').pop() || row.url;
    const kind = name === 'index.json' ? 'manifest' : name.endsWith('.glb.gz') ? 'glb.gz' : 'other';
    summary[kind] = (summary[kind] || 0) + 1;
    return summary;
  }, {});
  await context.close();
  return {
    profile: profileName,
    description: definition.description,
    deviceName: definition.deviceName,
    context: {
      viewport: definition.context.viewport,
      deviceScaleFactor: definition.context.deviceScaleFactor,
      isMobile: definition.context.isMobile,
      hasTouch: definition.context.hasTouch,
      userAgent: definition.context.userAgent || null,
    },
    initialUrl,
    switchView: args.switchView,
    initial: active,
    switch: switched,
    switchAction: switchAction ? { ...switchAction, startedAtMs: switchStarted - startedAt } : null,
    chunkRequests: {
      total: requestRows.length,
      initial: beforeSwitchRequests,
      switch: switchRequests.length,
      byKind: chunkSummary(requestRows),
      switchByKind: chunkSummary(switchRequests),
      rows: requestRows,
    },
    consoleMessages,
    pageErrors,
    elapsedMs: Date.now() - startedAt,
  };
}

function reportMarkdown(report) {
  const bytes = value => value == null ? 'n/a' : `${(value / 1048576).toFixed(1)} MiB`;
  const ms = value => value == null ? 'n/a' : `${Number(value).toFixed(1)} ms`;
  const fps = value => value == null ? 'n/a' : `${Number(value).toFixed(1)} fps`;
  const rows = report.results.map(result => {
    const frame = result.initial?.frameSummary || {};
    const memory = result.initial?.memory;
    return `| ${result.profile} | ${result.deviceName} | ${ms(result.initial?.webVitals?.fcp)} | ${ms(result.initial?.webVitals?.lcp)} | ${fps(frame.fps)} | ${frame.drawCallsP95 ?? 'n/a'} | ${memory ? bytes(memory.usedJSHeapSize) : 'n/a'} | ${result.chunkRequests.initial} / ${result.chunkRequests.switch} |`;
  });
  return `# Cube space 性能基线\n\n- 测量时间：${report.measuredAt}\n- Git HEAD：\`${report.gitHead || 'unknown'}\`\n- URL：${report.base}${report.route}\n- 区块切换：\`${report.switchView || 'disabled'}\`\n- 运行条件：${report.condition}\n\n## 设备结果\n\n| profile | 设备预设 | FCP | LCP | 绘制帧率 | draw call P95 | JS heap used | 初始区块 / 切换区块请求 |\n| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |\n${rows.join('\n')}\n\n## 解释\n\n- FCP 与 LCP 来自浏览器 PerformanceObserver，单位为毫秒。\n- 绘制帧率只统计至少发生一次 WebGL draw call 的 requestAnimationFrame 回调。页面静止时不把空闲回调当成渲染帧。\n- draw call 通过 WebGL draw 方法计数，包含 Three.js 后处理通道。它不等于物体数量。\n- JS heap 在 Chromium 可用时读取 performance.memory。Safari 或真机不提供时记为 n/a。\n- 区块请求按 ${CHUNK_PATH} 资源统计。切换阶段使用同一页面导航到目标机位，结果要和同一设备的初始阶段比较。\n\n## 限制\n\n本报告是 Playwright 浏览器仿真结果，不替代 iPhone、iPad 或真实触控屏现场验收。无头 Chromium 的 GPU、缓存、网络和系统内存条件必须写入每轮报告，不能把不同条件的数字直接比较。\n`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) return printHelp();
  const outDir = path.resolve(args.out || path.join('.local-data/space/performance', utcStamp()));
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: !args.headed, args: ['--disable-dev-shm-usage'] });
  const results = [];
  try {
    for (const profile of args.profiles) {
      console.error(`[space-perf] ${profile} starting`);
      results.push(await runProfile(browser, args, profile));
      const result = results.at(-1);
      console.error(`[space-perf] ${profile} done, FCP=${result.initial?.webVitals?.fcp ?? 'n/a'} ms, FPS=${result.initial?.frameSummary?.fps ?? 'n/a'}`);
    }
  } finally {
    await browser.close();
  }
  const report = {
    schemaVersion: 1,
    measuredAt: new Date().toISOString(),
    gitHead: safeGitHead(),
    base: args.base,
    route: args.route,
    switchView: args.switchView,
    profiles: args.profiles,
    sample: { warmupSeconds: args.warmup, activeSeconds: args.seconds, readyTimeoutSeconds: args.readyTimeout },
    condition: `Playwright Chromium ${playwright.chromium?.version?.() || 'unknown'}, service workers blocked, fresh context per profile, cache policy follows browser context`,
    results,
  };
  fs.writeFileSync(path.join(outDir, 'space-performance.json'), `${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(path.join(outDir, 'space-performance.md'), reportMarkdown({ ...report, outDir }));
  console.log(JSON.stringify({ outDir, measuredAt: report.measuredAt, gitHead: report.gitHead, results: results.map(result => ({ profile: result.profile, fcp: result.initial?.webVitals?.fcp ?? null, lcp: result.initial?.webVitals?.lcp ?? null, fps: result.initial?.frameSummary?.fps ?? null, drawCallsP95: result.initial?.frameSummary?.drawCallsP95 ?? null, usedJSHeapSize: result.initial?.memory?.usedJSHeapSize ?? null, initialChunks: result.chunkRequests.initial, switchChunks: result.chunkRequests.switch })) }, null, 2));
}

main().catch(error => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
