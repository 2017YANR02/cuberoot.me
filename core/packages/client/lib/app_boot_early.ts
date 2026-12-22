import { BROWSER_API_ORIGIN } from '@/lib/api-base';

export const DEFAULT_TIMEOUT_MS = 20_000;
export const MAX_EVIDENCE = 4;
export const MAX_DETAIL_LENGTH = 500;
export const STORAGE_KEY = 'timer.boot.lastDiagnostic';
export const APP_STORAGE_KEY = 'app.boot.lastDiagnostic';
export const EARLY_STORAGE_KEY = 'app.boot.earlyEvidence';
export const MIN_SUPPORTED_CHROMIUM_MAJOR = 111;
export const MIN_SUPPORTED_SAFARI_MAJOR = 16;
export const MIN_SUPPORTED_SAFARI_MINOR = 4;
export const TIMER_BOOT_TELEMETRY_PATH = '/v1/timer/boot-events';
export const APP_BOOT_DIAGNOSTIC_PATH = '/v1/app/boot-diagnostics';
const APP_BOOT_GRACE_MS = 5_000;

const MINIMUM_VERSION_COPY = {
  chromium: {
    zh: `最低支持 Chromium ${MIN_SUPPORTED_CHROMIUM_MAJOR}。`,
    en: `The minimum supported Chromium version is ${MIN_SUPPORTED_CHROMIUM_MAJOR}.`,
  },
  browser: {
    zh: `最低支持 Chrome、Edge、Firefox ${MIN_SUPPORTED_CHROMIUM_MAJOR} 或 Safari ${MIN_SUPPORTED_SAFARI_MAJOR}.${MIN_SUPPORTED_SAFARI_MINOR}。`,
    en: `The minimum supported versions are Chrome, Edge, and Firefox ${MIN_SUPPORTED_CHROMIUM_MAJOR} or Safari ${MIN_SUPPORTED_SAFARI_MAJOR}.${MIN_SUPPORTED_SAFARI_MINOR}.`,
  },
  ios: {
    zh: `最低支持 iOS/iPadOS ${MIN_SUPPORTED_SAFARI_MAJOR}.${MIN_SUPPORTED_SAFARI_MINOR}。`,
    en: `The minimum supported iOS/iPadOS version is ${MIN_SUPPORTED_SAFARI_MAJOR}.${MIN_SUPPORTED_SAFARI_MINOR}.`,
  },
} as const;

export type TimerBootTelemetryOutcome = 'attempt' | 'success' | 'failure';
export type TimerBootTelemetryFailureKind =
  | 'network'
  | 'chunk'
  | 'script'
  | 'promise'
  | 'timeout'
  | 'runtime'
  | 'unknown';

export interface TimerBootTelemetryReporter {
  bootId: string;
  outcome: TimerBootTelemetryOutcome;
  watch?: (callback: () => void, limit: number) => () => void;
  runtime?: () => void;
  recoverAssets?: () => boolean;
  runtimeEventId?: string;
  mark?: (stage: 'hydrate' | 'imported' | 'timeout' | 'incompatible' | 'client' | 'retry') => void;
  dispose?: () => void;
  leave?: () => void;
  report: (outcome: TimerBootTelemetryOutcome, failureKind?: TimerBootTelemetryFailureKind) => void;
}

export interface BootDiagnosticReport {
  code: string;
  kind: TimerBootTelemetryFailureKind;
  path: string;
  online: boolean | null;
  errorName: string;
  errorMessage: string;
  evidence: ReadonlyArray<{
    source: 'error' | 'unhandledrejection' | 'import' | 'runtime';
    name: string;
    message: string;
    url?: string;
  }>;
}

function diagnosticEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    return (char === 'x' ? random : (random & 0x3) | 0x8).toString(16);
  });
}

export async function reportAppBootDiagnostic(report: BootDiagnosticReport): Promise<boolean> {
  if (process.env.NODE_ENV !== 'test' && (process.env.NODE_ENV !== 'production' || !/^(www[.])?cuberoot[.]me$/.test(window.location.hostname))) return false;
  if (typeof fetch !== 'function') return false;
  const url = `${BROWSER_API_ORIGIN}${APP_BOOT_DIAGNOSTIC_PATH}`;
  const telemetry = window.__timerBootTelemetry;
  // The error boundary can render twice as the component stack becomes available.
  const eventId = telemetry?.outcome === 'success'
    ? (telemetry.runtimeEventId ??= diagnosticEventId()) : telemetry?.bootId ?? diagnosticEventId();
  const payload = JSON.stringify({
    version: 1,
    eventId,
    code: report.code,
    kind: report.kind,
    path: report.path,
    online: report.online,
    errorName: report.errorName,
    errorMessage: report.errorMessage,
    evidence: report.evidence,
  });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: payload,
      keepalive: true,
      signal: controller.signal,
    });
    return response.status === 204;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

declare global {
  interface Window {
    __startTimerBootTelemetry?: () => TimerBootTelemetryReporter;
    __timerBootTelemetry?: TimerBootTelemetryReporter;
  }
}

const REPORT_COPY = {
  resourceFailed: { zh: '页面所需的文件加载失败，请重试。', en: 'A required file failed to load. Please retry.' },
  reportDisabled: { zh: '当前环境未启用错误上报。需要帮助时，请复制诊断信息。', en: 'Error reporting is disabled in this environment. Copy the diagnostic information if you need help.' },
  reporting: { zh: '正在记录错误…', en: 'Recording the error…' },
  reported: { zh: '错误已自动记录，无需发送诊断信息。', en: 'The error has been recorded automatically. You do not need to send diagnostic information.' },
  reportFailed: { zh: '未能确认错误已记录。如需帮助，请复制诊断信息并发给管理员。', en: 'We could not confirm that the error was recorded. For help, copy the diagnostic information and send it to an administrator.' },
} as const;

export const APP_BOOT_COPY = {
  ...REPORT_COPY,
  title: { zh: '页面未能启动', en: 'Page failed to start' },
  message: {
    zh: '请检查网络后重试。',
    en: 'Check your connection and retry.',
  },
  outdatedWechatMessage: {
    zh: `${MINIMUM_VERSION_COPY.chromium.zh}当前微信内置浏览器内核过旧，无法打开此页面。请改用并确认已更新的现代浏览器；仅选择“在系统浏览器打开”不一定有效。无法更新浏览器时，请暂用另一台设备。`,
    en: `${MINIMUM_VERSION_COPY.chromium.en} This WeChat browser engine is too old to open the page. Use a modern browser that is actually up to date; merely choosing “Open in system browser” may not help. If no browser can be updated, use another device.`,
  },
  outdatedBrowserMessage: {
    zh: `${MINIMUM_VERSION_COPY.browser.zh}当前浏览器内核过旧，无法打开此页面。请更新或改用现代浏览器；手机自带浏览器即使显示最新版，内核也可能仍然过旧。无法更新时，请暂用另一台设备。`,
    en: `${MINIMUM_VERSION_COPY.browser.en} This browser engine is too old to open the page. Update it or use a modern browser; a built-in browser may still have an old engine even when it reports that it is current. If it cannot be updated, use another device.`,
  },
  outdatedIosMessage: {
    zh: `${MINIMUM_VERSION_COPY.ios.zh}当前 iPhone 或 iPad 的系统浏览器内核过旧，无法打开此页面。请将 iOS 或 iPadOS 升级到设备可用的最新版本后重试；如果设备最高只能升级到低于 ${MIN_SUPPORTED_SAFARI_MAJOR}.${MIN_SUPPORTED_SAFARI_MINOR} 的版本，请暂用另一台设备。仅在同一台设备上更换浏览器可能无效。`,
    en: `${MINIMUM_VERSION_COPY.ios.en} This iPhone or iPad system browser engine is too old to open the page. Update iOS or iPadOS to the latest version available for the device, then retry. If the device cannot update to ${MIN_SUPPORTED_SAFARI_MAJOR}.${MIN_SUPPORTED_SAFARI_MINOR} or later, use another device. Switching browsers on the same device may not help.`,
  },
  diagnosticCode: { zh: '诊断编号', en: 'Diagnostic code' },
  retry: { zh: '重试', en: 'Retry' },
  copy: { zh: '复制诊断信息', en: 'Copy diagnostic info' },
  copied: { zh: '已复制', en: 'Copied' },
} as const;

export const TIMER_BOOT_COPY = {
  ...REPORT_COPY,
  loading: { zh: '正在加载计时器…', en: 'Loading timer…' },
  title: { zh: '计时器未能启动', en: 'Timer failed to start' },
  message: {
    zh: '请检查网络后重试。',
    en: 'Check your connection and retry.',
  },
  outdatedWechatMessage: {
    zh: `${MINIMUM_VERSION_COPY.chromium.zh}当前微信内置浏览器内核过旧，无法启动计时器。请改用并确认已更新的现代浏览器；仅选择“在系统浏览器打开”不一定有效。无法更新浏览器时，请暂用另一台设备。`,
    en: `${MINIMUM_VERSION_COPY.chromium.en} This WeChat browser engine is too old to start the timer. Use a modern browser that is actually up to date; merely choosing “Open in system browser” may not help. If no browser can be updated, use another device.`,
  },
  outdatedBrowserMessage: {
    zh: `${MINIMUM_VERSION_COPY.browser.zh}当前浏览器内核过旧，无法启动计时器。请更新或改用现代浏览器；手机自带浏览器即使显示最新版，内核也可能仍然过旧。无法更新时，请暂用另一台设备。`,
    en: `${MINIMUM_VERSION_COPY.browser.en} This browser engine is too old to start the timer. Update it or use a modern browser; a built-in browser may still have an old engine even when it reports that it is current. If it cannot be updated, use another device.`,
  },
  outdatedIosMessage: {
    zh: `${MINIMUM_VERSION_COPY.ios.zh}当前 iPhone 或 iPad 的系统浏览器内核过旧，无法启动计时器。请将 iOS 或 iPadOS 升级到设备可用的最新版本后重试；如果设备最高只能升级到低于 ${MIN_SUPPORTED_SAFARI_MAJOR}.${MIN_SUPPORTED_SAFARI_MINOR} 的版本，请暂用另一台设备。仅在同一台设备上更换浏览器可能无效。`,
    en: `${MINIMUM_VERSION_COPY.ios.en} This iPhone or iPad system browser engine is too old to start the timer. Update iOS or iPadOS to the latest version available for the device, then retry. If the device cannot update to ${MIN_SUPPORTED_SAFARI_MAJOR}.${MIN_SUPPORTED_SAFARI_MINOR} or later, use another device. Switching browsers on the same device may not help.`,
  },
  diagnosticCode: { zh: '诊断编号', en: 'Diagnostic code' },
  retry: { zh: '重试', en: 'Retry' },
  copy: { zh: '复制诊断信息', en: 'Copy diagnostic info' },
  copied: { zh: '已复制', en: 'Copied' },
} as const;

export type BootFailureMessageKey =
  | 'message'
  | 'outdatedWechatMessage'
  | 'outdatedBrowserMessage'
  | 'outdatedIosMessage';

interface BootFailureForMessage {
  userAgent: string;
  errorName: string;
  errorMessage: string;
  evidence: ReadonlyArray<{ name: string; message: string }>;
}

function versionBelow(
  match: RegExpExecArray | null,
  minimumMajor: number,
  minimumMinor: number,
): boolean {
  if (!match) return false;
  const major = Number.parseInt(match[1] ?? '', 10);
  const minor = Number.parseInt(match[2] ?? '0', 10);
  return Number.isFinite(major)
    && (major < minimumMajor || (major === minimumMajor && minor < minimumMinor));
}

export function bootFailureMessageKey(report: BootFailureForMessage): BootFailureMessageKey {
  const combined = [
    report.errorName,
    report.errorMessage,
    ...report.evidence.flatMap(item => [item.name, item.message]),
  ].join(' ');
  if (!/SyntaxError|Unexpected token|Invalid regular expression|invalid group specifier|parse error/i.test(combined)) {
    return 'message';
  }

  const userAgent = report.userAgent || '';
  const isIosDevice = /(?:iPhone|iPad|iPod)|(?:Macintosh.*Mobile\/)/i.test(userAgent);
  if (isIosDevice) {
    return versionBelow(/OS (\d+)[._](\d+)/i.exec(userAgent), MIN_SUPPORTED_SAFARI_MAJOR, MIN_SUPPORTED_SAFARI_MINOR)
      ? 'outdatedIosMessage'
      : 'message';
  }

  const chromiumMatch = /(?:Chrome|Chromium)\/(\d+)/i.exec(userAgent);
  if (chromiumMatch && Number.parseInt(chromiumMatch[1] ?? '', 10) < MIN_SUPPORTED_CHROMIUM_MAJOR) {
    return /MicroMessenger/i.test(userAgent) ? 'outdatedWechatMessage' : 'outdatedBrowserMessage';
  }

  const safariMatch = /Version\/(\d+)(?:\.(\d+))?.*Safari\//i.exec(userAgent);
  return versionBelow(safariMatch, MIN_SUPPORTED_SAFARI_MAJOR, MIN_SUPPORTED_SAFARI_MINOR)
    ? 'outdatedBrowserMessage'
    : 'message';
}

export function isNonCriticalBootResourceUrl(url: string | undefined): boolean {
  return Boolean(url && /\/_vercel\/(?:insights|speed-insights)\//i.test(url));
}

const EARLY_COPY_JSON = JSON.stringify({ app: APP_BOOT_COPY, timer: TIMER_BOOT_COPY });
const TIMER_BOOT_TELEMETRY_URL_JSON = JSON.stringify(`${BROWSER_API_ORIGIN}${TIMER_BOOT_TELEMETRY_PATH}`);
const APP_BOOT_DIAGNOSTIC_URL_JSON = JSON.stringify(`${BROWSER_API_ORIGIN}${APP_BOOT_DIAGNOSTIC_PATH}`);

/**
 * Runs from the server HTML before React hydration. Keep this ES5-shaped: its
 * purpose is to show an actionable failure even when an old engine cannot
 * parse the shared Next.js runtime chunks that would normally render React.
 */
export const APP_BOOT_EARLY_SCRIPT = `(function () {
  var isTimer = /^\\/(?:zh\\/)?timer\\/?$/.test(window.location.pathname) && !/(?:^|[?&])video=review(?:&|$)/.test(window.location.search);
  document.documentElement.setAttribute('data-app-boot-guard', 'active');
  if (window.__appBootEarly && window.__appBootEarly.stop) window.__appBootEarly.stop();
  var allCopy = ${EARLY_COPY_JSON};
  var copy = isTimer ? allCopy.timer : allCopy.app;
  var evidence = [];
  var stopped = false;
  var rendered = false;
  var renderQueued = false;
  var incompatible = false;
  var retriedAssets = {};
  var cancelTimer = function () {};
  var graceTimer = 0;
  try { window.sessionStorage.setItem('${EARLY_STORAGE_KEY}', '[]'); } catch (_) {}
  function compact(value) {
    return String(value || '').replace(/\\s+/g, ' ').replace(/^\\s+|\\s+$/g, '').slice(0, ${MAX_DETAIL_LENGTH});
  }
  function createBootId() {
    var value = '';
    for (var index = 0; index < 36; index += 1) {
      if (index === 8 || index === 13 || index === 18 || index === 23) value += '-';
      else if (index === 14) value += '4';
      else if (index === 19) value += (8 + Math.floor(Math.random() * 4)).toString(16);
      else value += Math.floor(Math.random() * 16).toString(16);
    }
    return value;
  }
  var reporting = ${process.env.NODE_ENV === 'test' ? 'true' : process.env.NODE_ENV === 'production' ? '/^(www[.])?cuberoot[.]me$/.test(window.location.hostname)' : 'false'};
  var initialTimer = isTimer;
  function startTimerBootTelemetry() {
    var current = window.__timerBootTelemetry;
    // Hydration can start after the HTML watchdog already displayed a timeout.
    if (current && (current.awaitingHydration || current.outcome === 'attempt')) return current;
    if (current && current.dispose) current.dispose();
    var initial = initialTimer;
    initialTimer = false;
    var bootId = createBootId();
    var path = window.location.pathname.indexOf('/zh/timer') === 0 ? '/zh/timer' : '/timer';
    var sent = {};
    var marks = {};
    var sampled = Math.random() < 0.05;
    var start = initial ? 0 : now();
    var hiddenAt = document.hidden ? now() : null;
    var hiddenMs = 0;
    var changes = 0;
    var checkpoint = 0;
    var closed = false;
    var sequence = 0;
    var observer = null;
    var blocked = 0;
    var longest = 0;
    var taskCount = 0;
    function recordTasks(entries) {
      for (var i = 0; i < entries.length; i++) {
        var task = entries[i];
        if (task.startTime < start) continue;
        taskCount++;
        blocked += task.duration;
        longest = Math.max(longest, task.duration);
      }
    }
    try {
      if (window.PerformanceObserver && PerformanceObserver.supportedEntryTypes.indexOf('longtask') !== -1) {
        observer = new PerformanceObserver(function (list) { recordTasks(list.getEntries()); });
        observer.observe({ type: 'longtask', buffered: initial });
      }
    } catch (_) { observer = null; }
    function lifecycle(event) {
      if (closed || sent.success || sent.failure) return;
      // A later start result always takes priority over these observations.
      sequence++;
      if (sequence <= 12 || event === 'left' || event === 'reload') send('attempt', null, event);
    }
    function freeze() { reporter.mark('freeze'); lifecycle('frozen'); }
    function resume() { reporter.mark('resume'); lifecycle('resumed'); }
    function restore(event) { if (event.persisted) resume(); }
    function domReady() { reporter.mark('domReady'); }
    function loaded() { reporter.mark('loaded'); }
    function now() {
      return window.performance && performance.now ? performance.now() : Date.now();
    }
    function number(value) { return Math.min(2147483647, Math.max(0, Math.round(value || 0))); }
    function elapsed() { return number(now() - start); }
    if (initial) marks.guard = elapsed();
    function visibility() {
      changes++;
      if (document.hidden && hiddenAt === null) hiddenAt = now();
      else if (!document.hidden && hiddenAt !== null) {
        hiddenMs += now() - hiddenAt;
        hiddenAt = null;
      }
      lifecycle(document.hidden ? 'hidden' : 'visible');
    }
    // Only spend the timeout budget while this document is visible. Start a
    // fresh budget for each stage, as before. Ignore callbacks queued on hide.
    function watch(callback, limit) {
      var remaining = limit;
      var since = null;
      var handle = 0;
      var cancelled = false;
      function cancel() {
        cancelled = true;
        window.clearTimeout(handle);
        document.removeEventListener('visibilitychange', schedule);
      }
      function schedule() {
        if (cancelled) return;
        window.clearTimeout(handle);
        var time = now();
        if (since !== null) remaining -= Math.max(0, time - since);
        since = document.hidden ? null : time;
        if (since === null) return;
        handle = window.setTimeout(function () {
          if (cancelled || document.hidden || since === null) return;
          if (now() - since < remaining) { schedule(); return; }
          cancel();
          callback();
        }, Math.max(0, Math.ceil(remaining)));
      }
      document.addEventListener('visibilitychange', schedule);
      schedule();
      return cancel;
    }
    function snapshot(compactEvent) {
      var detail = {
        ms: elapsed(), hidden: !!document.hidden, changes: number(changes),
        hiddenMs: number(hiddenMs + (hiddenAt === null ? 0 : now() - hiddenAt)),
        online: navigator.onLine !== false
      };
      for (var key in marks) if (Object.prototype.hasOwnProperty.call(marks, key)) detail[key] = marks[key];
      if (observer) {
        try { recordTasks(observer.takeRecords()); } catch (_) {}
        detail.tasks = number(taskCount);
        detail.taskMs = number(blocked);
        detail.longestMs = number(longest);
      }
      if (compactEvent) {
        detail.sequence = sequence;
        return detail;
      }
      try {
        var net = navigator.connection;
        if (net && /^(slow-2g|2g|3g|4g)$/.test(net.effectiveType)) detail.net = net.effectiveType;
        var nav = initial && performance.getEntriesByType('navigation')[0];
        if (nav) {
          detail.ttfb = number(nav.responseStart);
          detail.connect = number(nav.connectEnd - nav.connectStart);
          detail.dns = number(nav.domainLookupEnd - nav.domainLookupStart);
          detail.worker = nav.workerStart > 0;
        }
        var entries = performance.getEntriesByType('resource');
        var loaded = {};
        var slow = [];
        var bytes = 0, cached = 0, count = 0;
        function asset(url) {
          var match = /[/]_next[/]static[/](?:immutable[/])?chunks[/]([a-zA-Z0-9_-]{1,64}[.](?:js|css))(?:[?#]|$)/.exec(url);
          return match && match[1];
        }
        for (var i = 0; i < entries.length; i++) {
          var entry = entries[i];
          var file = asset(entry.name);
          if (!file) continue;
          loaded[file] = true;
          if (entry.startTime < start) continue;
          count++;
          bytes += entry.transferSize || 0;
          if (entry.transferSize === 0 && entry.decodedBodySize > 0) cached++;
          slow.push({ file: file, ms: number(entry.duration), bytes: number(entry.transferSize) });
        }
        detail.bytes = number(bytes);
        detail.cached = number(cached);
        detail.count = number(count);
        detail.slow = slow.sort(function (a,b) { return b.ms - a.ms; }).slice(0, 3);
        detail.missing = [];
        var scripts = document.scripts;
        for (var n = 0; n < scripts.length && detail.missing.length < 4; n++) {
          var name = asset(scripts[n].src);
          if (name && !loaded[name]) detail.missing.push(name);
        }
      } catch (_) {}
      return detail;
    }
    function send(outcome, failureKind, observation) {
      if (!reporting) return;
      try {
        var payload = JSON.stringify({
          version: 2, bootId: bootId, outcome: outcome, path: path,
          failureKind: outcome === 'failure' ? (failureKind || 'unknown') : null,
          route: ${JSON.stringify(process.env.NEXT_PUBLIC_BOOT_ROUTE || 'unknown')},
          release: ${JSON.stringify(process.env.NEXT_PUBLIC_BOOT_RELEASE || 'unknown')},
          observation: observation,
          detail: observation === 'runtime' ? { ms: elapsed() } : observation ? snapshot(outcome === 'attempt') : undefined
        });
        try {
          if (navigator.sendBeacon && navigator.sendBeacon(${TIMER_BOOT_TELEMETRY_URL_JSON}, payload)) return;
        } catch (_) {}
        if (outcome === 'attempt' && observation && window.fetch) {
          try {
            window.fetch(${TIMER_BOOT_TELEMETRY_URL_JSON}, {
              method: 'POST', body: payload, keepalive: true, credentials: 'omit'
            }).catch(function () {});
            return;
          } catch (_) {}
        }
        var request = new XMLHttpRequest();
        request.open('POST', ${TIMER_BOOT_TELEMETRY_URL_JSON}, true);
        request.setRequestHeader('Content-Type', 'text/plain;charset=UTF-8');
        request.send(payload);
      } catch (_) {}
    }
    function leave(event) {
      if (closed) return;
      if (event && event.persisted) { lifecycle('cached'); return; }
      lifecycle('left');
      if (marks.timeout !== undefined && !sent.success) send('failure', reporter.kind, 'exit');
      dispose();
    }
    function dispose() {
      closed = true;
      window.clearTimeout(checkpoint);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', leave);
      window.removeEventListener('pageshow', restore);
      document.removeEventListener('freeze', freeze);
      document.removeEventListener('resume', resume);
      document.removeEventListener('DOMContentLoaded', domReady);
      window.removeEventListener('load', loaded);
      if (observer) observer.disconnect();
    }
    var reporter = {
      bootId: bootId, outcome: 'attempt', awaitingHydration: initial,
      watch: watch,
      // Only a direct timer opening can safely refresh a stale build. Never
      // reload a mounted timer, a client-side navigation, or an offline page.
      recoverAssets: function () {
        if (!initial || closed || sent.success || sent.failure || document.hidden ||
            navigator.onLine === false || window.location.pathname.replace(/[/]$/, '') !== path ||
            !document.querySelector('[data-timer-bootstrap="loading"]')) return false;
        try {
          var key = 'timer.boot.assetReload';
          var time = Date.now();
          if (time - Number(window.sessionStorage.getItem(key) || 0) < 300000) return false;
          window.sessionStorage.setItem(key, String(time));
          if (window.sessionStorage.getItem(key) !== String(time)) return false;
          lifecycle('reload');
          window.location.reload();
          dispose();
          return true;
        } catch (_) { return false; }
      },
      runtime: function () {
        if (!sent.success || sent.runtime) return;
        sent.runtime = true;
        send('success', null, 'runtime');
      },
      dispose: dispose,
      leave: leave,
      mark: function (stage) {
        if (stage === 'hydrate') reporter.awaitingHydration = false;
        if (marks[stage] === undefined) marks[stage] = elapsed();
      },
      report: function (outcome, failureKind) {
        if (sent[outcome] || sent.success) return;
        sent[outcome] = true;
        reporter.outcome = outcome;
        if (outcome === 'failure') {
          reporter.kind = failureKind;
          send(outcome, failureKind, 'failure');
          if (marks.timeout !== undefined && !sent.success) {
            checkpoint = window.setTimeout(function () {
              // Keep observing visibility for a later recovery.
              if (!sent.success) send('failure', failureKind, 'pending');
            }, Math.max(0, 60000 - elapsed()));
          } else dispose();
        } else if (outcome === 'success') {
          if (sent.failure) reporter.mark('recovered');
          send(outcome, null, sampled || sent.failure ? 'success' : undefined);
          dispose();
        } else send(outcome);
      }
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', leave);
    window.addEventListener('pageshow', restore);
    document.addEventListener('freeze', freeze);
    document.addEventListener('resume', resume);
    if (initial) {
      document.addEventListener('DOMContentLoaded', domReady);
      window.addEventListener('load', loaded);
    }
    try { window.__timerBootTelemetry = reporter; } catch (_) {}
    reporter.report('attempt');
    if (document.hidden) lifecycle('hidden');
    return reporter;
  }
  function reportBootDiagnostic(report, done) {
    if (!reporting) { done(false); return; }
    var payload = JSON.stringify({
      version: 1,
      eventId: isTimer && window.__timerBootTelemetry ? window.__timerBootTelemetry.bootId : createBootId(),
      code: report.code,
      kind: report.kind,
      path: report.path,
      online: report.online,
      errorName: report.errorName,
      errorMessage: report.errorMessage,
      evidence: report.evidence
    });
    try {
      var request = new XMLHttpRequest();
      request.open('POST', ${APP_BOOT_DIAGNOSTIC_URL_JSON}, true);
      request.setRequestHeader('Content-Type', 'text/plain;charset=UTF-8');
      request.timeout = 8000;
      request.onload = function () { done(request.status === 204); };
      request.onerror = request.ontimeout = request.onabort = function () { done(false); };
      request.send(payload);
    } catch (_) { done(false); }
  }
  try { window.__startTimerBootTelemetry = startTimerBootTelemetry; } catch (_) {}
  var initialReporter = isTimer ? startTimerBootTelemetry() : null;
  function safeUrl(value) {
    if (!value) return '';
    try {
      var parsed = new URL(value, window.location.origin);
      return parsed.origin + parsed.pathname;
    } catch (_) {
      return compact(String(value).split(/[?#]/)[0]);
    }
  }
  function remember(item) {
    if (item.url && /\\/_vercel\\/(?:insights|speed-insights)\\//i.test(item.url)) return;
    evidence.push(item);
    if (evidence.length > ${MAX_EVIDENCE}) evidence.shift();
    try { window.sessionStorage.setItem('${EARLY_STORAGE_KEY}', JSON.stringify(evidence)); } catch (_) {}
    if (isTimer && item.url && /[/]_next[/]static[/](?:immutable[/])?chunks[/]/.test(item.url)
        && messageKey({ errorName: item.name, errorMessage: item.message, evidence: [], userAgent: navigator.userAgent }) !== 'message') {
      incompatible = true;
    }
    var failedAsset = item.name === 'ResourceError' && retriedAssets[item.url];
    var failedImport = /ChunkLoadError|Failed to load chunk|Loading chunk|CSS_CHUNK_LOAD_FAILED/i.test(item.name + ' ' + item.message)
      && /[/]_next[/]static[/](?:immutable[/])?chunks[/]/.test(item.message);
    if (!incompatible && (failedAsset || failedImport) && initialReporter &&
        initialReporter.recoverAssets()) { capture.stop(); return; }
    if (incompatible || failedAsset || isFatal(item)) queueFailure();
  }
  function isFatal(item) {
    // React retries hydration on the client. A cancelled view transition also
    // leaves the page usable. Keep both as evidence if startup later stalls.
    if (/^Minified React error #418;/.test(item.message)) return false;
    if (/^Hydration failed because the server rendered (?:text|HTML) didn't match the client[.]/.test(item.message)) return false;
    if (item.name === 'InvalidStateError' && /^Transition was aborted because of invalid state[.]/.test(item.message)) return false;
    // Background rendering has a canvas fallback. A worker import can still
    // report to window during teardown while the page is starting.
    if (item.url && item.url.indexOf('/turbopack-worker-') !== -1 &&
        /importScripts.*packages_(?:client_components|app-ui_src_scenes)_home-scene_worker_ts_/.test(item.message)) return false;
    var combined = item.name + ' ' + item.message + ' ' + (item.url || '');
    if (/_next\\/static\\/chunks/i.test(combined)) return true;
    return /ChunkLoadError|Failed to load chunk|Loading chunk|dynamically imported module|module script|CSS_CHUNK_LOAD_FAILED/i.test(combined);
  }
  function queueFailure() {
    if (stopped || rendered || renderQueued) return;
    renderQueued = true;
    window.setTimeout(function () {
      renderQueued = false;
      renderFailure();
    }, 0);
  }
  // Turbopack waits for scripts in the initial HTML to register. Its dynamic
  // import retry does not re-fetch these scripts. Keep the original chunk URL.
  function retryInitialAsset(asset, item) {
    var style = asset.tagName === 'LINK' && asset.rel === 'stylesheet';
    if (!style && (asset.tagName !== 'SCRIPT' || !asset.hasAttribute('async') || asset.type === 'module')) return false;
    if (asset.parentNode !== document.head || navigator.onLine === false || !item.url ||
        item.url.indexOf(window.location.origin + '/') !== 0 ||
        !/^[/](?:_origin[/])?_next[/]static[/](?:immutable[/])?chunks[/].+[.](?:js|css)$/i.test(item.url.slice(window.location.origin.length))) return false;
    if (retriedAssets[item.url]) return false;
    // Turbopack installs its own retry handlers on dynamically inserted assets.
    if (typeof asset.onerror === 'function') return true;
    if (document.readyState === 'complete') return false;
    retriedAssets[item.url] = true;
    if (initialReporter) initialReporter.mark('retry');
    try {
      var retry = style ? asset.cloneNode(false) : document.createElement('script');
      if (!style) {
        retry.async = true;
        if (asset.integrity) retry.integrity = asset.integrity;
        if (asset.crossOrigin !== null) retry.crossOrigin = asset.crossOrigin;
        retry.referrerPolicy = asset.referrerPolicy;
        retry.src = asset.src;
      }
      if (asset.nonce) retry.nonce = asset.nonce;
      function expired() { if (!stopped) remember(item); }
      var cancelRetry;
      if (initialReporter) cancelRetry = initialReporter.watch(expired, 8000);
      else {
        var deadline = window.setTimeout(expired, 8000);
        cancelRetry = function () { window.clearTimeout(deadline); };
      }
      retry.onload = retry.onerror = cancelRetry;
      document.head.replaceChild(retry, asset);
      return true;
    } catch (_) {
      if (cancelRetry) cancelRetry();
      return false;
    }
  }
  function onError(event) {
    var target = event.target || {};
    var error = event.error || null;
    var url = safeUrl(event.filename || target.src || target.href || '');
    var item = {
      source: 'error',
      name: compact((error && error.name) || (url ? 'ResourceError' : 'Error')),
      message: compact((error && error.message) || event.message || (url ? 'A startup resource failed to load.' : 'A startup error event was captured.')),
      url: url || undefined
    };
    if (!error && !event.filename && retryInitialAsset(target, item)) return;
    remember(item);
  }
  function onRejection(event) {
    var reason = event.reason;
    remember({
      source: 'unhandledrejection',
      name: compact((reason && reason.name) || 'Error'),
      message: compact((reason && reason.message) || reason || 'Unhandled startup rejection.')
    });
  }
  function classify() {
    if (incompatible) return 'script';
    if (navigator.onLine === false) return 'network';
    var combined = '';
    var hasScriptUrl = false;
    var hasUnhandled = false;
    for (var index = 0; index < evidence.length; index += 1) {
      var item = evidence[index];
      combined += ' ' + item.name + ' ' + item.message + ' ' + (item.url || '');
      if (item.name === 'ResourceError' && item.url && /_next\\/static\\/immutable\\/chunks\\//i.test(item.url)) return 'chunk';
      if (item.url) hasScriptUrl = true;
      if (item.source === 'unhandledrejection') hasUnhandled = true;
    }
    if (/ChunkLoadError|Failed to load chunk|Loading chunk|dynamically imported module|module script|CSS_CHUNK_LOAD_FAILED|_next\\/static\\/chunks/i.test(combined)) return 'chunk';
    if (/SyntaxError|Unexpected token|Script error|parse error|is not a function|is undefined/i.test(combined)) return 'script';
    if (hasScriptUrl) return 'script';
    if (hasUnhandled) return 'promise';
    return 'timeout';
  }
  function hash(value) {
    var result = 0x811c9dc5;
    for (var index = 0; index < value.length; index += 1) {
      result ^= value.charCodeAt(index);
      result = Math.imul(result, 0x01000193);
    }
    var encoded = (result >>> 0).toString(36).toUpperCase();
    while (encoded.length < 7) encoded = '0' + encoded;
    return encoded;
  }
  function diagnosticText(report) {
    var lines = [
      isTimer ? 'CubeRoot timer startup diagnostic' : 'CubeRoot page startup diagnostic',
      'Code: ' + report.code,
      'Type: ' + report.kind,
      'Time: ' + report.occurredAt,
      'Path: ' + report.path,
      'Online: ' + String(report.online),
      'Browser: ' + report.userAgent,
      'Error: ' + report.errorName + ' | ' + report.errorMessage
    ];
    for (var index = 0; index < report.evidence.length; index += 1) {
      var item = report.evidence[index];
      lines.push('Evidence ' + (index + 1) + ': ' + item.source + ' | ' + item.name + ' | ' + item.message + (item.url ? ' | ' + item.url : ''));
    }
    return lines.join('\\n');
  }
  function fallbackCopy(text, done) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    var copied = false;
    try {
      copied = typeof document.execCommand === 'function' && document.execCommand('copy');
    } catch (_) {}
    document.body.removeChild(textarea);
    done(copied);
  }
  function copyReport(report, done) {
    var text = diagnosticText(report);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }
  function messageKey(report) {
    var combined = report.errorName + ' ' + report.errorMessage;
    for (var index = 0; index < report.evidence.length; index += 1) {
      combined += ' ' + report.evidence[index].name + ' ' + report.evidence[index].message;
    }
    if (!/SyntaxError|Unexpected token|Invalid regular expression|invalid group specifier|parse error/i.test(combined)) return 'message';
    var userAgent = report.userAgent || '';
    var isIosDevice = /(?:iPhone|iPad|iPod)|(?:Macintosh.*Mobile\\/)/i.test(userAgent);
    if (isIosDevice) {
      var iosMatch = /OS (\\d+)[._](\\d+)/i.exec(userAgent);
      if (!iosMatch) return 'message';
      var iosMajor = parseInt(iosMatch[1], 10);
      var iosMinor = parseInt(iosMatch[2], 10);
      return iosMajor < ${MIN_SUPPORTED_SAFARI_MAJOR} || (iosMajor === ${MIN_SUPPORTED_SAFARI_MAJOR} && iosMinor < ${MIN_SUPPORTED_SAFARI_MINOR})
        ? 'outdatedIosMessage'
        : 'message';
    }
    var chromiumMatch = /(?:Chrome|Chromium)\\/(\\d+)/i.exec(userAgent);
    if (chromiumMatch && parseInt(chromiumMatch[1], 10) < ${MIN_SUPPORTED_CHROMIUM_MAJOR}) {
      return /MicroMessenger/i.test(userAgent) ? 'outdatedWechatMessage' : 'outdatedBrowserMessage';
    }
    var safariMatch = /Version\\/(\\d+)(?:\\.(\\d+))?(?:.*)Safari\\//i.exec(userAgent);
    if (!safariMatch) return 'message';
    var safariMajor = parseInt(safariMatch[1], 10);
    var safariMinor = parseInt(safariMatch[2] || '0', 10);
    return safariMajor < ${MIN_SUPPORTED_SAFARI_MAJOR} || (safariMajor === ${MIN_SUPPORTED_SAFARI_MAJOR} && safariMinor < ${MIN_SUPPORTED_SAFARI_MINOR})
      ? 'outdatedBrowserMessage'
      : 'message';
  }
  function renderFailure() {
    if (stopped || rendered) return;
    if (!document.body) {
      queueFailure();
      return;
    }
    var root = isTimer ? document.querySelector('[data-timer-bootstrap="loading"]') : null;
    var overlay = !root;
    if (!root) {
      root = document.querySelector('[data-app-bootstrap="error"]');
      if (!root) {
        root = document.createElement('main');
        document.body.insertBefore(root, document.body.firstChild);
      }
    }
    rendered = true;
    capture.stop();
    var kind = classify();
    var tags = { network: 'NET', chunk: 'CHUNK', script: 'SCRIPT', promise: 'PROMISE', timeout: 'TIMEOUT' };
    var last = evidence.length ? evidence[evidence.length - 1] : null;
    var fingerprint = kind;
    for (var index = 0; index < evidence.length; index += 1) {
      fingerprint += '|' + evidence[index].source + '|' + evidence[index].name + '|' + evidence[index].message + '|' + (evidence[index].url || '');
    }
    var report = {
      code: (isTimer ? 'TMR-' : 'APP-') + tags[kind] + '-' + hash(fingerprint),
      kind: kind,
      occurredAt: new Date().toISOString(),
      path: window.location.pathname,
      online: typeof navigator.onLine === 'boolean' ? navigator.onLine : null,
      userAgent: navigator.userAgent || '',
      errorName: last ? last.name : 'TimeoutError',
      errorMessage: last ? last.message : 'The page did not start before the timeout.',
      evidence: evidence.slice(0)
    };
    try { window.__appBootDiagnostic = report; } catch (_) {}
    if (isTimer) {
      try { window.__timerBootDiagnostic = report; } catch (_) {}
    }
    try { window.sessionStorage.setItem(isTimer ? '${STORAGE_KEY}' : '${APP_STORAGE_KEY}', JSON.stringify(report)); } catch (_) {}
    if (window.console && console.error) console.error(isTimer ? '[timer-bootstrap]' : '[app-bootstrap]', report);
    if (isTimer && window.__timerBootTelemetry) {
      if (incompatible) window.__timerBootTelemetry.mark('incompatible');
      window.__timerBootTelemetry.report('failure', kind);
    }

    var language = document.documentElement.lang.indexOf('zh') === 0 ? 'zh' : 'en';
    function label(key) { return copy[key][language]; }
    function append(tag, className, text) {
      var element = document.createElement(tag);
      if (className) element.className = className;
      element.textContent = text;
      root.appendChild(element);
      return element;
    }
    root.textContent = '';
    root.className = 'app-startup app-startup-error ' + (overlay ? 'app-startup-overlay' : 'app-startup-page');
    root.setAttribute('data-app-bootstrap', 'error');
    if (isTimer) root.setAttribute('data-timer-bootstrap', 'error');
    root.setAttribute('role', 'alert');
    append('h1', 'app-startup-title', label('title'));
    var resourceFailed = kind === 'chunk' && last && last.name === 'ResourceError' && last.url;
    append('p', 'app-startup-message', label(resourceFailed ? 'resourceFailed' : messageKey(report)));
    if (resourceFailed && !reporting) {
      var file = append('p', 'app-startup-diagnostic', '');
      var filename = document.createElement('code');
      filename.textContent = last.url.split('/').pop();
      file.appendChild(filename);
    }
    var reportStatus = append('p', 'app-startup-message', label('reporting'));
    reportStatus.setAttribute('role', 'status');
    var diagnostic = append('p', 'app-startup-diagnostic', '');
    var diagnosticLabel = document.createElement('span');
    diagnosticLabel.textContent = label('diagnosticCode');
    diagnostic.appendChild(diagnosticLabel);
    var code = document.createElement('code');
    code.textContent = report.code;
    diagnostic.appendChild(code);
    var actions = append('div', 'app-startup-actions', '');
    var retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'app-startup-button app-startup-button-primary';
    retry.textContent = label('retry');
    retry.onclick = function () { window.location.reload(); };
    actions.appendChild(retry);
    var copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'app-startup-button';
    copyButton.textContent = label('copy');
    copyButton.onclick = function () {
      copyReport(report, function (copied) {
        if (copied && !root.querySelector('.app-startup-copied')) append('p', 'app-startup-copied', label('copied'));
      });
    };
    reportBootDiagnostic(report, function (recorded) {
      reportStatus.textContent = label(!reporting ? 'reportDisabled' : recorded ? 'reported' : 'reportFailed');
      if (!recorded && !copyButton.parentNode) actions.appendChild(copyButton);
    });
  }
  window.addEventListener('error', onError, true);
  window.addEventListener('unhandledrejection', onRejection);
  var capture = {
    evidence: evidence,
    stop: function () {
      if (stopped) return;
      stopped = true;
      cancelTimer();
      window.clearTimeout(graceTimer);
      window.removeEventListener('error', onError, true);
      window.removeEventListener('unhandledrejection', onRejection);
      window.removeEventListener('load', onLoad);
      window.removeEventListener('app-boot-stop', stopFromEvent);
      window.removeEventListener('timer-boot-stop', stopFromEvent);
      document.documentElement.setAttribute('data-app-boot-guard', 'stopped');
      try { window.sessionStorage.removeItem('${EARLY_STORAGE_KEY}'); } catch (_) {}
    }
  };
  function stopFromEvent() { capture.stop(); }
  function onLoad() {
    if (isTimer) return;
    graceTimer = window.setTimeout(function () { capture.stop(); }, ${APP_BOOT_GRACE_MS});
  }
  window.addEventListener('app-boot-stop', stopFromEvent);
  window.addEventListener('timer-boot-stop', stopFromEvent);
  window.addEventListener('load', onLoad);
  try { window.__appBootEarly = capture; } catch (_) {}
  if (!isTimer) {
    if (document.readyState === 'complete') onLoad();
  } else {
    try { window.__timerBootEarly = capture; } catch (_) {}
    cancelTimer = initialReporter.watch(function () {
      initialReporter.mark('timeout');
      renderFailure();
    }, ${DEFAULT_TIMEOUT_MS});
  }
})();`;
