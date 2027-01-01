#!/usr/bin/env node
/**
 * Small, repeatable browser profile for Cube space.
 *
 * This drives the page through camera gestures and the normal places UI.
 * It does not alter renderer settings or asset manifests. Run it from the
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
const sharp = require('sharp');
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

const { chromium } = playwright;
const DEFAULT_BASE = 'http://127.0.0.1:3000';
const DEFAULT_ROUTE = '/en/space?shanghai=northBund';
const DEFAULT_PROFILES = ['desktop', 'retina'];
const DEFAULT_SWITCH_VIEW = 'lujiazui';
const CHUNK_PATH = '/assets/space/shanghai-stream/';
const budgets = JSON.parse(fs.readFileSync(path.join(root, 'core/packages/client/app/[lang]/space/space-shanghai-budgets.json')));
const profileDefinitions = {
  retina: {
    description: 'Desktop Chromium at 3472 x 2266 Retina, mouse and trackpad',
    context: { viewport: { width: 1736, height: 1133 }, deviceScaleFactor: 2, hasTouch: false },
  },
  desktop: {
    description: 'Desktop Chromium with mouse',
    context: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, hasTouch: false },
  },
  touch: {
    description: 'Desktop Chromium with a synthetic touchscreen',
    context: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, hasTouch: true },
  },
  mobile: { description: 'Connected Chrome target, native viewport' },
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
    else if (value === '--mobile-name') args.mobileName = argv[++i];
    else if (value === '--mobile-cdp') args.mobileCdp = argv[++i];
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
  if (!Number.isFinite(args.readyTimeout) || args.readyTimeout <= 0) throw new Error('--ready-timeout must be positive');
  for (const profile of args.profiles) if (!profileDefinitions[profile]) throw new Error(`Unknown profile ${profile}`);
  return args;
}

function printHelp() {
  console.log(`Usage: node core/scripts/space-performance-profile.mjs [options]

Options:
  --base URL             Local or deployed origin, default ${DEFAULT_BASE}
  --route PATH           Initial route, default ${DEFAULT_ROUTE}
  --profiles LIST        desktop,retina by default. Also supports touch and mobile
  --mobile-cdp URL       Local CDP endpoint forwarded from the selected Android browser
  --mobile-name NAME     Device name, OS and physical or emulator label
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

// Only count the city canvas. Orbit, overlays and Glisse can all request an
// animation frame for the same refresh. Group multiple submissions by time.
function instrument() {
  const samples = [];
  const registered = new WeakSet();
  const original = HTMLCanvasElement.prototype.getContext;
  const schedule = window.requestAnimationFrame.bind(window);
  let calls = 0, triangles = 0, vertices = 0, first = null, gpu = null;
  let start = 0, peak = 0, active = false;
  performance.setResourceTimingBufferSize(10000);
  HTMLCanvasElement.prototype.getContext = function(type, ...args) {
    const gl = original.call(this, type, ...args);
    if (!gl || type !== 'webgl2' || registered.has(gl)) return gl;
    registered.add(gl);
    // A renderer may acquire the context before appending its canvas.
    let target = false;
    for (const method of ['drawArrays','drawElements','drawRangeElements','drawArraysInstanced','drawElementsInstanced']) {
      const draw = gl[method];
      const countAt = method.startsWith('drawArrays') ? 2 : method === 'drawRangeElements' ? 3 : 1;
      const instancesAt = method === 'drawArraysInstanced' ? 3 : method === 'drawElementsInstanced' ? 4 : -1;
      gl[method] = function(...values) {
        if (!target && this.canvas.matches('.space-canvas canvas')) {
          target = true;
          const ext = this.getExtension('WEBGL_debug_renderer_info');
          gpu = this.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : this.RENDERER);
        }
        if (target) {
          const mode = values[0], count = values[countAt], copies = instancesAt < 0 ? 1 : values[instancesAt];
          calls++;
          vertices += count * copies;
          if (mode === 4) triangles += Math.floor(count / 3) * copies;
          else if (mode === 5 || mode === 6) triangles += Math.max(0, count - 2) * copies;
        }
        return draw.apply(this, values);
      };
    }
    return gl;
  };
  window.requestAnimationFrame = callback => schedule(time => {
    const before = performance.now();
    try { callback(time); } finally {
      if (calls) {
        first ??= performance.now();
        peak = Math.max(peak, performance.memory?.usedJSHeapSize ?? 0);
        if (active && time >= start) {
          if (time !== samples.at(-1)?.time) samples.push({ time, duration: 0, drawCalls: 0, triangles: 0, vertices: 0 });
          const frame = samples.at(-1);
          frame.duration += performance.now() - before;
          frame.drawCalls += calls;
          frame.triangles += triangles;
          frame.vertices += vertices;
        }
        calls = triangles = vertices = 0;
      }
    }
  });
  window.__spacePerf = {
    get first() { return first; },
    get last() { return samples.at(-1)?.time; },
    begin() { samples.length = 0; start = performance.now(); active = true; },
    snapshot() {
      active = false;
      const mem = performance.memory;
      return {
        first, gpu, frameSamples: samples.slice(), sampleMs: performance.now() - start,
        memory: mem ? { usedJSHeapSize: mem.usedJSHeapSize, totalJSHeapSize: mem.totalJSHeapSize,
          jsHeapSizeLimit: mem.jsHeapSizeLimit, peakRenderedBytes: peak } : null,
        devicePixelRatio,
      };
    },
  };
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

async function waitForCanvas(page, timeout) {
  await page.waitForFunction(() => {
    const canvas = document.querySelector('.space-canvas canvas');
    return !!(canvas?.width && canvas?.height && window.__spacePerf.first &&
      document.querySelector('.space-travel-choices') &&
      !document.querySelector('.space-load-status:not(.space-message)'));
  }, null, { timeout, polling: 100 });
  return page.evaluate(() => performance.now());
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
    fps: gaps.length && frameWindow > 0 ? gaps.length * 1000 / frameWindow : null,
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
    const perf = window.__spacePerf.snapshot();
    const webVitals = window.__spaceWebVitals || {};
    const canvas = document.querySelector('.space-canvas canvas');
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
      gpu: perf.gpu, firstDraw: perf.first, sampleMs: perf.sampleMs,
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
  result.frameSummary = summarizeFrames(result.frameSamples, result.sampleMs);
  result.frameSamples = undefined;
  result.chunkResources = result.resources.filter(resource => resource.name.includes(CHUNK_PATH));
  result.resources = undefined;
  return result;
}

async function driveCamera(page, cdp, profile, seconds) {
  const box = await page.locator('.space-canvas canvas').first().boundingBox();
  if (!box) throw Error('No visible city canvas');
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const span = Math.min(170, box.width * .125);
  const touch = profileDefinitions[profile].context?.hasTouch ?? true;
  const gesture = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  if (touch) await gesture('touchStart', [{ x, y, id: 1 }]);
  else { await page.mouse.move(x, y); await page.mouse.down(); }
  await page.evaluate(() => window.__spacePerf.begin());
  const start = Date.now();
  let pinch = false, events = 0, wheelX = 0, wheelY = 0, zoom = 0;
  try {
    while (Date.now() - start < seconds * 1000) {
      const t = (Date.now() - start) / (1000 * seconds);
      if (profile === 'retina' && t > .55) {
        if (!pinch) {
          await page.mouse.up();
          pinch = true;
        }
        // Use cumulative deltas so the travel distance is independent of the frame rate.
        const scrolling = t < .78;
        const phase = scrolling ? (t - .55) / .23 : (t - .78) / .22;
        const nextX = scrolling ? 90 * Math.sin(phase * 2 * Math.PI) : 0;
        const nextY = scrolling ? 36 * Math.sin(phase * Math.PI) : 0;
        const nextZoom = scrolling ? 0 : -40 * Math.sin(phase * Math.PI);
        await cdp.send('Input.dispatchMouseEvent', {
          type: 'mouseWheel', x, y, modifiers: scrolling ? 0 : 2,
          deltaX: scrolling ? nextX - wheelX : 0,
          deltaY: scrolling ? nextY - wheelY : nextZoom - zoom,
        });
        wheelX = nextX;
        wheelY = nextY;
        zoom = nextZoom;
      } else if (touch && t > .65) {
        if (!pinch) {
          await gesture('touchEnd', []);
          await gesture('touchStart', [{ x: x-span, y, id: 1 }, { x: x+span, y, id: 2 }]);
          pinch = true;
        }
        const distance = span * (1 + Math.sin((t - .65) / .35 * Math.PI) * .38);
        await gesture('touchMove', [{ x: x-distance, y, id: 1 }, { x: x+distance, y, id: 2 }]);
      } else {
        const next = { x: x+Math.sin(t * Math.PI * 2) * span, y: y+Math.sin(t * Math.PI * 4) * 22 };
        if (touch) await gesture('touchMove', [{ ...next, id: 1 }]);
        else await page.mouse.move(next.x, next.y);
      }
      events++;
      await page.waitForTimeout(12);
    }
  } finally {
    if (touch) await gesture('touchEnd', []);
    else if (!pinch) await page.mouse.up();
  }
  const input = touch ? 'touch pan and pinch' :
    profile === 'retina' ? 'mouse drag, simulated trackpad pan and pinch' : 'mouse drag';
  return { input, durationMs: Date.now() - start, events };
}

async function openViewSwitch(page, view, timeout) {
  const initial = page.url();
  const button = page.locator('[data-space-panel="places"]:visible').first();
  await button.click({timeout});
  const search = page.locator('.space-view-search input:visible').first();
  await search.fill(view, {timeout});
  await page.locator('.space-view-choices .space-shortcut:visible').first().waitFor({timeout});
  const start = Date.now();
  const origin = await page.evaluate(() => { window.__spacePerf.begin(); return performance.timeOrigin; });
  await search.press('Enter');
  await page.waitForFunction(id => new URL(location.href).searchParams.get('shanghai') === id &&
    window.__spacePerf.last > 0 && !document.querySelector('.space-view-search'), view, {timeout});
  if (origin !== await page.evaluate(() => performance.timeOrigin)) throw Error('Unexpected document reload');
  return { from: initial, to: page.url(), elapsedMs: Date.now() - start };
}

// A WebGL driver can lose its surface with a working HUD and a busy animation
// loop. Check the composed browser frame away from those controls. Do not read
// the WebGL buffer after presentation: preserveDrawingBuffer is intentionally off.
async function captureFrame(page, file) {
  const image = await page.screenshot({ path:file, quality:90, timeout:15000 });
  const {width,height} = await sharp(image).metadata();
  const middle = await sharp(image).extract({left:Math.round(width*.17),top:Math.round(height*.25),
    width:Math.floor(width*.66),height:Math.floor(height*.46)}).greyscale().resize(120,72).toBuffer();
  const {channels:[channel]} = await sharp(middle).greyscale().stats();
  return {width,height,brightness:channel.mean,contrast:channel.stdev,visible:channel.stdev>2};
}

async function runProfile(browser, args, profile, out) {
  const definition = profileDefinitions[profile];
  const remote = profile === 'mobile';
  const context = remote ? browser.contexts()[0] :
    await browser.newContext({ userAgent: 'CubeRoot/1.0 (space-profile)', ...definition.context, serviceWorkers: 'block' });
  const page = await context.newPage();
  const started = Date.now();
  const initialUrl = absoluteUrl(args.base, args.route);
  const requests = makeRequestLog(page, started);
  const consoleMessages = [], pageErrors = [];
  const result = {
    profile, description: definition.description, deviceName: remote ? args.mobileName : definition.description,
    browser: browser.version(), initialUrl, switchView: args.switchView, consoleMessages, pageErrors,
    cache: remote ? 'Existing browser cache, no purge' : 'New isolated browser context',
    status: 'FAIL', checks: {}, graphicsErrors:0,
  };
  page.on('console', message => {
    if (/CONTEXT_LOST_WEBGL|Shader Error|WebGL context lost|program not valid/i.test(message.text())) result.graphicsErrors++;
    if (['error','warning'].includes(message.type()) && consoleMessages.length < 60)
      consoleMessages.push({type: message.type(), text: message.text().slice(0,480)});
  });
  page.on('pageerror', error => pageErrors.push(String(error)));
  page.on('crash', () => pageErrors.push('Tab crashed'));
  let beforeSwitch;
  try {
    if (remote) await page.bringToFront();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: false });
    // No route interception. Let the browser cache content-addressed tiles.
    if (['localhost','127.0.0.1'].includes(new URL(initialUrl).hostname))
      await cdp.send('Network.setBlockedURLs', { urls: ['https://*'] });
    await page.addInitScript(instrument);
    await page.addInitScript({ content: observerSource() });
    const timeout = args.readyTimeout * 1000;
    const response = await page.goto(initialUrl, { waitUntil: 'domcontentloaded', timeout });
    result.context = await page.evaluate(() => ({
      viewport: { width: innerWidth, height: innerHeight }, deviceScaleFactor: devicePixelRatio,
      userAgent: navigator.userAgent, touchPoints: navigator.maxTouchPoints, timeOrigin: performance.timeOrigin,
      deviceMemory: navigator.deviceMemory, heapLimit: performance.memory?.jsHeapSizeLimit,
    }));
    if ((definition.context?.hasTouch ?? true) && !result.context.touchPoints) throw Error('This profile requires touch input');
    const readyAt = await waitForCanvas(page, timeout);
    if (args.warmup) await page.waitForTimeout(args.warmup * 1000);
    const action = await driveCamera(page, cdp, profile, args.seconds);
    const initial = result.initial = await collectMetrics(page, started, 'initial');
    Object.assign(initial, { readyAt, responseStatus: response?.status(), cameraAction: action });
    const budget = budgets[profile === 'retina' ? 'desktop' : profile], frames = initial.frameSummary;
    result.checks = {
      ready: readyAt <= budget.readyMs,
      fps: frames.fps >= budget.fps,
      frameTime: frames.p95FrameGapMs != null && frames.p95FrameGapMs <= budget.frameMs + .1,
      memory: initial.memory ? initial.memory.peakRenderedBytes <= budget.heapBytes : null,
    };
    const photo = suffix => captureFrame(page, path.join(out,profile+'-'+suffix+'.jpg'));
    initial.capture = await photo('move');
    beforeSwitch = requests.size;
    if (args.switchView) {
      result.switchAction = await openViewSwitch(page, args.switchView, timeout);
      await waitForCanvas(page, timeout);
      await page.waitForTimeout(Math.max(2000, args.warmup * 1000));
      result.switch = await collectMetrics(page, started, 'switch');
      result.switch.capture = await photo('switch');
      const origin = new URL(initialUrl).searchParams.get('shanghai');
      if (origin && origin !== args.switchView) {
        result.returnAction = await openViewSwitch(page, origin, timeout);
        await waitForCanvas(page, timeout);
        await page.waitForTimeout(Math.max(2000, args.warmup * 1000));
        result.return = await collectMetrics(page, started, 'return');
        result.return.capture = await photo('return');
      }
    }
    const delivered = new Set(), repeated = new Set();
    for (const entry of (result.return || result.switch || initial).chunkResources) {
      if (!entry.transferSize || !entry.encodedBodySize || !entry.name.endsWith('.glb.gz')) continue;
      if (delivered.has(entry.name)) repeated.add(entry.name);
      delivered.add(entry.name);
    }
    result.repeated = [...repeated];
    result.checks.noRepeatedTransfer = delivered.size ? !repeated.size : null;
    result.checks.healthy = !pageErrors.length && !result.graphicsErrors;
    result.checks.visible = [initial,result.switch,result.return].filter(Boolean).every(sample => sample.capture.visible);
    result.status = Object.values(result.checks).every(Boolean) ? 'PASS' : 'CHECK';
  } catch (error) {
    pageErrors.push(error.message);
    await page.screenshot({ path: path.join(out, profile+'-failed.jpg'), timeout: 4000 }).catch(() => {});
  } finally {
    const rows = [...requests.values()];
    const initial = beforeSwitch ?? rows.length;
    result.chunkRequests = { total: rows.length, initial, switch: rows.length - initial, rows };
    result.elapsedMs = Date.now() - started;
    if (remote) await page.close().catch(() => {});
    else await context.close();
  }
  return result;
}

function reportMarkdown(report) {
  const n = value => Number.isFinite(value) ? value.toFixed(1) : 'n/a';
  const rows = report.results.map(result => {
    const run = result.initial, frame = run?.frameSummary;
    return [result.profile, result.deviceName, result.status, n(run?.readyAt),
      n(frame?.fps), n(frame?.p95FrameGapMs), n(frame?.drawCallsP95), n(run?.memory?.peakRenderedBytes / 1048576),
      result.chunkRequests ? result.chunkRequests.initial+' / '+result.chunkRequests.switch : 'n/a'].join(' | ');
  });
  return ['# 魔方空间漫游实测', '', report.measuredAt+'  '+report.gitHead, report.base+report.route, '',
    '| 设备 | 运行环境 | 结果 | 可操作 ms | 操作帧率 | 帧间隔 P95 ms | 绘制调用 P95 | 绘制时峰值 MiB | 初始 / 往返请求 |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...rows.map(row => '| '+row+' |'), '',
    '只统计持续操作期间主画布实际绘制的帧，合计包含倒影和后处理。首屏时间从开始导航算到画面和探索栏均可用。',
    '内存取 Chromium 在绘制时报告的 JS 和外部缓冲区合计，不含独立显存，移动端数值可能经过取整。',
    '触屏桌面使用浏览器模拟。移动端连接选定的 Chrome，需区分模拟器和真机。首次导航来自新标签页，已连接设备沿用原有缓存。',
    '机位切换通过页面地点搜索完成。往返请求数包括缓存命中，重复传输和错误详见 JSON。',''].join('\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) return printHelp();
  const out = path.resolve(args.out || path.join('.local-data/space/performance', utcStamp()));
  fs.mkdirSync(out, { recursive: true });
  const results = [];
  const report = {
    schemaVersion: 2, measuredAt: new Date().toISOString(), gitHead: safeGitHead(),
    base: args.base, route: args.route, switchView: args.switchView, profiles: args.profiles,
    sample: { warmupSeconds: args.warmup, activeSeconds: args.seconds, readyTimeoutSeconds: args.readyTimeout },
    budgets, results,
  };
  for (const profile of args.profiles) {
    console.error('[space-perf] '+profile+' starting');
    let browser;
    try {
      if (profile === 'mobile') {
        if (!args.mobileCdp || !args.mobileName) throw Error('Select a current device and provide --mobile-cdp and --mobile-name');
        if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(args.mobileCdp).hostname))
          throw Error('Use a local Chrome debugging endpoint');
        browser = await chromium.connectOverCDP(args.mobileCdp);
      } else {
        browser = await chromium.launch({ headless: !args.headed, args: [
          '--enable-gpu', '--enable-precise-memory-info', '--disable-dev-shm-usage',
          ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
        ] });
      }
      results.push(await runProfile(browser, args, profile, out));
    } catch (error) {
      results.push({profile, deviceName: args.mobileName || profile, status: 'BLOCKED', pageErrors: [error.message]});
    } finally { await browser?.close(); }
    const result = results.at(-1);
    fs.writeFileSync(path.join(out, 'space-performance.json'), JSON.stringify(report, null, 2)+'\n');
    fs.writeFileSync(path.join(out, 'space-performance.md'), reportMarkdown(report));
    console.log(profile, result.status, result.initial?.readyAt, result.initial?.frameSummary?.fps, result.pageErrors);
    if (['FAIL','BLOCKED'].includes(result.status)) process.exitCode = 1;
  }
}

main().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
