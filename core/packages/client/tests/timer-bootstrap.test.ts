// @vitest-environment jsdom

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TimerBootstrap, {
  buildTimerBootDiagnostic,
  type TimerBootDiagnostic,
} from '@/app/[lang]/timer/_components/TimerBootstrap';
import {
  APP_BOOT_COPY,
  APP_BOOT_EARLY_SCRIPT,
  TIMER_BOOT_COPY,
  type TimerBootTelemetryReporter,
} from '@/lib/app_boot_early';

vi.mock('@/lib/theme', () => ({ useEffectiveTheme: () => 'light' }));

const WECHAT_CHROME_83_USER_AGENT = 'Mozilla/5.0 (Linux; Android 10; wv) AppleWebKit/537.36 Chrome/83.0.4103.106 Mobile Safari/537.36 MicroMessenger/8.0.76';
const ANDROID_CHROME_78_USER_AGENT = 'Mozilla/5.0 (Linux; Android 10; V1921A) AppleWebKit/537.36 Chrome/78.0.3904.96 Mobile Safari/537.36';
const IOS_15_WECHAT_USER_AGENT = 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_8_8 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 MicroMessenger/8.0.76';
const MODERN_CHROME_USER_AGENT = 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36';

function ReadyTimer() {
  return createElement('div', null, 'timer ready');
}

describe('TimerBootstrap', () => {
  let host: HTMLDivElement;
  let root: Root;
  let consoleError: ReturnType<typeof vi.spyOn>;
  let telemetryReport: TimerBootTelemetryReporter['report'];

  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })));
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    window.__timerBootDiagnostic = undefined;
    telemetryReport = vi.fn<TimerBootTelemetryReporter['report']>();
    window.__timerBootTelemetry = {
      bootId: '11111111-1111-4111-8111-111111111111',
      outcome: 'attempt',
      report: telemetryReport,
    };
    window.__startTimerBootTelemetry = vi.fn(() => window.__timerBootTelemetry!);
    window.sessionStorage.clear();
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    window.__timerBootTelemetry = undefined;
    window.__startTimerBootTelemetry = undefined;
    vi.useRealTimers();
    vi.unstubAllGlobals();
    consoleError.mockRestore();
    vi.restoreAllMocks();
  });

  it('replaces the loading state when the timer shell resolves', async () => {
    await act(async () => {
      root.render(createElement(TimerBootstrap, {
        loadTimerShell: async () => ({ default: ReadyTimer }),
      }));
      await Promise.resolve();
    });

    expect(host.textContent).toContain('timer ready');
    expect(host.textContent).not.toContain('Loading timer');
    expect(window.__startTimerBootTelemetry).toHaveBeenCalledTimes(1);
    expect(telemetryReport).toHaveBeenCalledWith('success');
  });

  it('only charges visible time while the timer module is loading without the inline guard', async () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    await act(async () => root.render(createElement(TimerBootstrap, {
      loadTimerShell: () => new Promise<never>(() => {}), timeoutMs: 1000,
    })));
    vi.advanceTimersByTime(400);
    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    await act(async () => vi.advanceTimersByTime(90_000));
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    await act(async () => vi.advanceTimersByTime(599));
    expect(telemetryReport).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTime(1));
    expect(telemetryReport).toHaveBeenCalledWith('failure', 'timeout');
  });

  it('preserves success when a mounted timer later throws', async () => {
    let fail = false;
    const runtime = vi.fn();
    const reporter = window.__timerBootTelemetry!;
    reporter.runtime = runtime;
    const loadTimerShell = async () => ({ default: () => {
      if (fail) throw new Error('late render failure');
      return createElement(ReadyTimer);
    } });
    await act(async () => root.render(createElement(TimerBootstrap, { loadTimerShell })));
    reporter.outcome = 'success';
    fail = true;
    await act(async () => root.render(createElement(TimerBootstrap, { loadTimerShell })));
    expect(host.textContent).toContain('Timer error');
    expect(host.textContent).not.toContain(TIMER_BOOT_COPY.title.en);
    expect(runtime).toHaveBeenCalledOnce();
    expect(telemetryReport).toHaveBeenCalledExactlyOnceWith('success');
    expect(window.__timerBootDiagnostic?.kind).toBe('runtime');
  });

  it('shows a diagnostic code and retries after a startup timeout', async () => {
    const retry = vi.fn();
    await act(async () => {
      root.render(createElement(TimerBootstrap, {
        loadTimerShell: () => new Promise<never>(() => {}),
        timeoutMs: 1_000,
        onRetry: retry,
      }));
    });

    expect(host.querySelector('[data-timer-bootstrap="loading"] .loading-brand-mark')).not.toBeNull();
    await act(async () => vi.advanceTimersByTime(1_000));

    const alert = host.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert?.querySelector('code')?.textContent).toMatch(/^TMR-TIMEOUT-/);
    expect(window.__timerBootDiagnostic?.kind).toBe('timeout');
    expect(telemetryReport).toHaveBeenCalledWith('failure', 'timeout');
    expect(consoleError).toHaveBeenCalledWith('[timer-bootstrap]', expect.any(Object));

    const retryButton = Array.from(host.querySelectorAll('button'))
      .find(button => button.textContent === 'Retry');
    retryButton?.click();
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('recognizes a failed Next resource when the shell import times out', () => {
    const diagnostic = buildTimerBootDiagnostic(new Error('Timer shell import timed out.'), [{
      source: 'error', name: 'ResourceError', message: 'A startup resource failed to load.',
      url: 'https://cuberoot.me/_origin/_next/static/chunks/timer.js',
    }], 'timeout');
    expect(diagnostic.kind).toBe('chunk');
  });

  it('requests fresh HTML after a stale dynamic chunk and retains the failure UI if blocked', async () => {
    const recoverAssets = vi.fn(() => false);
    window.__timerBootTelemetry!.recoverAssets = recoverAssets;
    await act(async () => root.render(createElement(TimerBootstrap, {
      loadTimerShell: async () => { throw new Error('Failed to load chunk /_origin/_next/static/chunks/example.css from module 421428'); },
    })));
    expect(recoverAssets).toHaveBeenCalledOnce();
    expect(telemetryReport).toHaveBeenCalledExactlyOnceWith('failure', 'chunk');
  });

  it('classifies a rejected dynamic import as a chunk failure', async () => {
    await act(async () => {
      root.render(createElement(TimerBootstrap, {
        loadTimerShell: async () => {
          throw new Error('ChunkLoadError: Loading chunk 417 failed.');
        },
      }));
      await Promise.resolve();
    });

    expect(host.querySelector('code')?.textContent).toMatch(/^TMR-CHUNK-/);
    expect(window.__timerBootDiagnostic?.kind).toBe('chunk');
    expect(host.textContent).toContain(TIMER_BOOT_COPY.message.en);
    expect(host.textContent).toContain(TIMER_BOOT_COPY.reported.en);
    expect(host.textContent).not.toContain(TIMER_BOOT_COPY.copy.en);
  });

  it('offers copying only after the server fails to acknowledge the error', async () => {
    let resolve!: (response: Response) => void;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(done => { resolve = done; })));
    await act(async () => {
      root.render(createElement(TimerBootstrap, {
        loadTimerShell: async () => { throw new Error('ChunkLoadError'); },
      }));
    });
    expect(host.textContent).toContain(TIMER_BOOT_COPY.reporting.en);
    expect(host.textContent).not.toContain(TIMER_BOOT_COPY.copy.en);
    await act(async () => resolve(new Response(null, { status: 503 })));
    expect(host.textContent).toContain(TIMER_BOOT_COPY.reportFailed.en);
    expect(host.textContent).toContain(TIMER_BOOT_COPY.copy.en);
  });

  it('does not promise that opening an old Android system browser will help', async () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(WECHAT_CHROME_83_USER_AGENT);

    await act(async () => {
      root.render(createElement(TimerBootstrap, {
        loadTimerShell: async () => {
          throw new SyntaxError("Unexpected token '='");
        },
      }));
      await Promise.resolve();
    });

    expect(host.textContent).toContain(TIMER_BOOT_COPY.outdatedWechatMessage.en);
    expect(host.textContent).toContain('minimum supported Chromium version is 111');
    expect(host.textContent).toContain('merely choosing “Open in system browser” may not help');
    expect(host.textContent).not.toContain(TIMER_BOOT_COPY.message.en);
  });

  it('explains that an old iOS system engine affects every browser on the device', async () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(IOS_15_WECHAT_USER_AGENT);

    await act(async () => {
      root.render(createElement(TimerBootstrap, {
        loadTimerShell: async () => {
          throw new SyntaxError('Invalid regular expression: invalid group specifier name');
        },
      }));
      await Promise.resolve();
    });

    expect(host.textContent).toContain(TIMER_BOOT_COPY.outdatedIosMessage.en);
    expect(host.textContent).toContain('minimum supported iOS/iPadOS version is 16.4');
    expect(host.textContent).toContain('latest version available for the device');
    expect(host.textContent).toContain('Switching browsers on the same device may not help');
    expect(host.textContent).not.toContain(TIMER_BOOT_COPY.message.en);
  });

  it('routes an obsolete standalone Android browser to browser guidance', async () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(ANDROID_CHROME_78_USER_AGENT);

    await act(async () => {
      root.render(createElement(TimerBootstrap, {
        loadTimerShell: async () => {
          throw new SyntaxError("Unexpected token '?'");
        },
      }));
      await Promise.resolve();
    });

    expect(host.textContent).toContain(TIMER_BOOT_COPY.outdatedBrowserMessage.en);
    expect(host.textContent).toContain('minimum supported versions are Chrome, Edge, and Firefox 111 or Safari 16.4');
    expect(host.textContent).not.toContain(TIMER_BOOT_COPY.outdatedWechatMessage.en);
  });

  it('keeps generic diagnostics for a modern browser syntax error', async () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(MODERN_CHROME_USER_AGENT);

    await act(async () => {
      root.render(createElement(TimerBootstrap, {
        loadTimerShell: async () => {
          throw new SyntaxError('Unexpected token');
        },
      }));
      await Promise.resolve();
    });

    expect(host.textContent).toContain(TIMER_BOOT_COPY.message.en);
    expect(host.textContent).not.toContain(TIMER_BOOT_COPY.outdatedBrowserMessage.en);
  });

  it('recognizes an unsupported script during a stalled dynamic import', async () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(IOS_15_WECHAT_USER_AGENT);
    await act(async () => root.render(createElement(TimerBootstrap, {
      loadTimerShell: () => new Promise<never>(() => {}),
    })));
    await act(async () => {
      window.dispatchEvent(new ErrorEvent('error', {
        filename: 'https://cuberoot.me/_next/static/immutable/chunks/shell.js',
        message: "SyntaxError: Unexpected token '{'",
      }));
    });
    expect(host.textContent).toContain(TIMER_BOOT_COPY.outdatedIosMessage.en);
    await act(async () => vi.advanceTimersByTime(25_000));
    expect(telemetryReport).toHaveBeenCalledExactlyOnceWith('failure', 'script');
  });

  it('retains window error and unhandled rejection evidence for the timeout report', async () => {
    await act(async () => {
      root.render(createElement(TimerBootstrap, {
        loadTimerShell: () => new Promise<never>(() => {}),
        timeoutMs: 1_000,
      }));
    });

    const rejection = new Event('unhandledrejection') as PromiseRejectionEvent;
    Object.defineProperty(rejection, 'reason', { value: new Error('background rejection') });
    const insights = document.createElement('script');
    insights.src = 'https://cuberoot.me/_vercel/insights/script.js';
    document.head.appendChild(insights);
    insights.dispatchEvent(new Event('error'));
    insights.remove();
    window.dispatchEvent(rejection);
    window.dispatchEvent(new ErrorEvent('error', {
      message: 'SyntaxError: Unexpected token',
      filename: 'https://cuberoot.me/_next/static/chunks/timer.js?secret=removed',
    }));

    await act(async () => vi.advanceTimersByTime(1_000));

    const diagnostic = window.__timerBootDiagnostic as TimerBootDiagnostic;
    expect(diagnostic.kind).toBe('script');
    expect(diagnostic.evidence.map(item => item.source)).toEqual(['unhandledrejection', 'error']);
    expect(diagnostic.evidence[1]?.url).toBe('https://cuberoot.me/_next/static/chunks/timer.js');
  });
});

describe('buildTimerBootDiagnostic', () => {
  it('uses a stable fingerprint without putting URL query data in the code', () => {
    const first = buildTimerBootDiagnostic(
      new Error('Failed to fetch dynamically imported module'),
      [],
      'import',
    );
    const second = buildTimerBootDiagnostic(
      new Error('Failed to fetch dynamically imported module'),
      [],
      'import',
    );

    expect(first.code).toBe(second.code);
    expect(first.code).toMatch(/^TMR-CHUNK-/);
  });
});

describe('app bootstrap early guard', () => {
  let sendBeacon: ReturnType<typeof vi.fn>;
  let diagnosticRequests: { request: XMLHttpRequest; body: string }[];

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    window.history.replaceState({}, '', '/timer');
    window.__timerBootDiagnostic = undefined;
    window.__timerBootEarly = undefined;
    window.__appBootDiagnostic = undefined;
    window.__appBootEarly = undefined;
    window.__timerBootTelemetry = undefined;
    window.__startTimerBootTelemetry = undefined;
    diagnosticRequests = [];
    vi.spyOn(XMLHttpRequest.prototype, 'open').mockImplementation(() => {});
    vi.spyOn(XMLHttpRequest.prototype, 'setRequestHeader').mockImplementation(() => {});
    vi.spyOn(XMLHttpRequest.prototype, 'status', 'get').mockReturnValue(204);
    vi.spyOn(XMLHttpRequest.prototype, 'send').mockImplementation(function (this: XMLHttpRequest, body) {
      diagnosticRequests.push({ request: this, body: String(body) });
      this.onload?.(new ProgressEvent('load'));
    });
    sendBeacon = vi.fn(() => true);
    Object.defineProperty(window.navigator, 'sendBeacon', {
      configurable: true,
      value: sendBeacon,
    });
  });

  afterEach(() => {
    window.__timerBootTelemetry?.dispose?.();
    window.__appBootEarly?.stop();
    document.documentElement.removeAttribute('data-app-boot-guard');
    document.documentElement.removeAttribute('lang');
    document.querySelector('[data-timer-bootstrap]')?.remove();
    document.querySelector('[data-app-bootstrap]')?.remove();
    window.__timerBootTelemetry = undefined;
    window.__startTimerBootTelemetry = undefined;
    Reflect.deleteProperty(window.navigator, 'sendBeacon');
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each(['/timer/accuracy', '/zh/timer/accuracy', '/timer/marks'])('does not count %s as a timer startup', path => {
    window.history.replaceState({}, '', path);
    window.eval(APP_BOOT_EARLY_SCRIPT);
    expect(window.__timerBootTelemetry).toBeUndefined();
    expect(sendBeacon).not.toHaveBeenCalled();
  });

  it.each(['load', 'error', 'timeout'] as const)('retries a failed initial script once before showing a local diagnostic: %s', async outcome => {
    window.history.replaceState({}, '', '/zh/account?settings=general');
    document.documentElement.lang = 'zh-Hans';
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
    const script = document.createElement('script');
    script.setAttribute('async', '');
    script.nonce = 'test-nonce';
    script.src = '/_next/static/chunks/shared.js?private=token';
    document.head.appendChild(script);
    vi.stubEnv('NODE_ENV', 'development');
    vi.resetModules();
    try {
      const { APP_BOOT_EARLY_SCRIPT: localGuard } = await import('@/lib/app_boot_early');
      window.eval(localGuard);
      script.dispatchEvent(new Event('error'));
      vi.advanceTimersByTime(0);
      expect(window.__appBootDiagnostic).toBeUndefined();
      const retry = document.head.querySelector<HTMLScriptElement>('script[src*="/chunks/shared.js"]')!;
      expect(retry).not.toBe(script);
      expect(retry.src).toBe(script.src);
      expect(retry.nonce).toBe(script.nonce);
      if (outcome !== 'timeout') retry.dispatchEvent(new Event(outcome));
      vi.advanceTimersByTime(8_001);
      expect(diagnosticRequests).toHaveLength(0);
      const alert = document.querySelector('[data-app-bootstrap="error"]');
      if (outcome === 'load') {
        expect(alert).toBeNull();
        expect(window.__appBootDiagnostic).toBeUndefined();
      } else {
        expect(retry.isConnected).toBe(true);
        expect(alert?.textContent).toContain(APP_BOOT_COPY.resourceFailed.zh);
        expect(alert?.textContent).toContain(APP_BOOT_COPY.reportDisabled.zh);
        expect(alert?.textContent).toContain('shared.js');
        expect(alert?.textContent).not.toContain('private');
        expect(alert?.querySelectorAll('button')).toHaveLength(2);
        expect(window.__appBootDiagnostic?.kind).toBe('chunk');
      }
    } finally {
      document.head.querySelector('script[src*="/chunks/shared.js"]')?.remove();
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });

  it('waits for 20 visible seconds even when opened hidden and suspended twice', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    window.eval(APP_BOOT_EARLY_SCRIPT);
    vi.advanceTimersByTime(90_000);
    expect(diagnosticRequests).toHaveLength(0);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(8000);
    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(120_000);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(11_999);
    expect(diagnosticRequests).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(diagnosticRequests).toHaveLength(1);
    const records = sendBeacon.mock.calls.map(call => JSON.parse(call[1]));
    expect(records.slice(0, 5).map(record => record.observation)).toEqual([undefined, 'hidden', 'visible', 'hidden', 'visible']);
    expect(records.find(record => record.observation === 'failure').detail).toMatchObject({
      hidden: false, hiddenMs: 210000, ms: 230000,
    });
  });

  it('does not let a later runtime exception replace a recorded success', () => {
    window.eval(APP_BOOT_EARLY_SCRIPT);
    const reporter = window.__timerBootTelemetry!;
    reporter.report('success');
    reporter.runtime!();
    reporter.report('failure', 'runtime');
    expect(reporter.outcome).toBe('success');
    expect(sendBeacon).toHaveBeenCalledTimes(3);
    expect(JSON.parse(sendBeacon.mock.calls[2]![1])).toMatchObject({
      bootId: reporter.bootId, outcome: 'success', observation: 'runtime', failureKind: null,
    });
  });

  it('immediately diagnoses a Safari 15 syntax failure on an immutable chunk', () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Macintosh Version/15.6 Safari/605.1.15');
    window.eval(APP_BOOT_EARLY_SCRIPT);
    window.dispatchEvent(new ErrorEvent('error', {
      filename: 'https://cuberoot.me/_next/static/immutable/chunks/0sj8esgmy4zuo.js',
      error: new SyntaxError("Unexpected token '{'"),
    }));
    vi.advanceTimersByTime(0);
    expect(window.__timerBootDiagnostic?.kind).toBe('script');
    expect(document.body.textContent).toContain(TIMER_BOOT_COPY.outdatedBrowserMessage.en);
    const detail = JSON.parse(sendBeacon.mock.calls[1]![1]).detail;
    expect(detail.incompatible).toBe(0);
    expect(detail.timeout).toBeUndefined();
  });

  it.each(['/_origin/_next/static/chunks/shell.js', '/_next/static/immutable/chunks/shell.css'])(
    'retries an initial asset from either build without losing its URL: %s', path => {
      vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
      const asset = path.endsWith('js') ? document.createElement('script') : document.createElement('link');
      if (asset instanceof HTMLScriptElement) {
        asset.src = path;
        asset.setAttribute('async', '');
      } else {
        asset.rel = 'stylesheet';
        asset.href = path;
      }
      document.head.appendChild(asset);
      window.eval(APP_BOOT_EARLY_SCRIPT);
      asset.dispatchEvent(new Event('error'));
      const retry = document.head.lastElementChild!;
      expect(retry).not.toBe(asset);
      expect(retry.getAttribute(path.endsWith('js') ? 'src' : 'href')).toMatch(path);
      retry.dispatchEvent(new Event('load'));
      vi.advanceTimersByTime(9000);
      expect(diagnosticRequests).toHaveLength(0);
      retry.remove();
    },
  );

  it('keeps a cached page alive and reports freezes without counting them as failures', () => {
    window.eval(APP_BOOT_EARLY_SCRIPT);
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    document.dispatchEvent(new Event('freeze'));
    document.dispatchEvent(new Event('resume'));
    window.__timerBootTelemetry!.report('success');
    window.dispatchEvent(new Event('pagehide'));
    const events = sendBeacon.mock.calls.map(call => JSON.parse(call[1]));
    expect(events.map(event => event.outcome)).toEqual(['attempt', 'attempt', 'attempt', 'attempt', 'success']);
    expect(events.slice(1, 4).map(event => event.observation)).toEqual(['cached', 'frozen', 'resumed']);
    expect(events[3].detail.sequence).toBe(3);
    expect(new Set(events.map(event => event.bootId)).size).toBe(1);
  });

  it('sends a final observation when the user leaves before the timer mounts', () => {
    window.eval(APP_BOOT_EARLY_SCRIPT);
    window.dispatchEvent(new Event('pagehide'));
    expect(JSON.parse(sendBeacon.mock.calls[1]![1])).toMatchObject({ outcome: 'attempt', observation: 'left' });
  });

  it('recognizes immutable chunk resource failures at the early timeout', () => {
    window.eval(APP_BOOT_EARLY_SCRIPT);
    const script = document.createElement('script');
    script.src = '/_next/static/immutable/chunks/timer.js';
    document.head.appendChild(script);
    script.dispatchEvent(new Event('error'));
    script.remove();
    vi.advanceTimersByTime(20_000);
    expect(window.__timerBootDiagnostic?.kind).toBe('chunk');
  });

  it('replaces the server loading shell even when React never hydrates', () => {
    const shell = document.createElement('main');
    shell.setAttribute('data-timer-bootstrap', 'loading');
    document.body.appendChild(shell);

    window.eval(APP_BOOT_EARLY_SCRIPT);
    vi.advanceTimersByTime(20_000);

    expect(document.documentElement.getAttribute('data-app-boot-guard')).toBe('stopped');
    expect(shell.getAttribute('role')).toBe('alert');
    expect(shell.querySelector('code')?.textContent).toMatch(/^TMR-TIMEOUT-/);
    expect(shell.querySelectorAll('button')).toHaveLength(1);
    expect(shell.textContent).toContain(TIMER_BOOT_COPY.reported.en);
    expect(window.__timerBootDiagnostic?.kind).toBe('timeout');
  });

  it('keeps the original opening when hydration recovers after the guard timeout', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.8);
    window.eval(APP_BOOT_EARLY_SCRIPT);
    vi.advanceTimersByTime(23_000);
    const reporter = window.__startTimerBootTelemetry!();
    reporter.mark!('hydrate');
    reporter.mark!('imported');
    reporter.report('success');
    vi.advanceTimersByTime(60_000);
    const events = sendBeacon.mock.calls.map(call => JSON.parse(call[1]));
    expect(events.map(event => event.outcome)).toEqual(['attempt', 'failure', 'success']);
    expect(new Set(events.map(event => event.bootId)).size).toBe(1);
    expect(events[2].detail).toMatchObject({ recovered: 23_000, timeout: 20_000 });
    expect(JSON.parse(diagnosticRequests[0]!.body).eventId).toBe(reporter.bootId);
  });

  it('stops tracking a timed-out opening when the page leaves before 60 seconds', () => {
    window.eval(APP_BOOT_EARLY_SCRIPT);
    vi.advanceTimersByTime(25_000);
    window.dispatchEvent(new Event('pagehide'));
    vi.advanceTimersByTime(60_000);
    expect(sendBeacon.mock.calls.map(call => JSON.parse(call[1]).observation)).toEqual([undefined, 'failure', 'exit']);
  });

  it('reports a pending timeout at 60 seconds and limits asset data to build filenames', () => {
    const script = document.createElement('script');
    script.src = '/_origin/_next/static/chunks/main.js?private=token';
    document.head.appendChild(script);
    const getEntries = Object.getOwnPropertyDescriptor(performance, 'getEntriesByType');
    Object.defineProperty(performance, 'getEntriesByType', { configurable: true, value: () => [] });
    try {
      window.eval(APP_BOOT_EARLY_SCRIPT);
      vi.advanceTimersByTime(60_000);
      const pending = JSON.parse(sendBeacon.mock.calls[2]![1]);
      expect(pending).toMatchObject({ observation: 'pending', detail: { missing: ['main.js'], ms: 60_000 } });
      expect(JSON.stringify(pending)).not.toContain('private');
    } finally {
      script.remove();
      if (getEntries) Object.defineProperty(performance, 'getEntriesByType', getEntries);
      else Reflect.deleteProperty(performance, 'getEntriesByType');
    }
  });

  it.each([0.01, 0.5])('samples successful details only for the selected openings (%s)', random => {
    vi.spyOn(Math, 'random').mockReturnValue(random);
    window.eval(APP_BOOT_EARLY_SCRIPT);
    window.__timerBootTelemetry!.report('success');
    expect(!!JSON.parse(sendBeacon.mock.calls[1]![1]).detail).toBe(random < 0.05);
  });

  it('reports one anonymous attempt and advances the same opening to failure', () => {
    const shell = document.createElement('main');
    shell.setAttribute('data-timer-bootstrap', 'loading');
    document.body.appendChild(shell);

    window.eval(APP_BOOT_EARLY_SCRIPT);
    const attempt = JSON.parse(String(sendBeacon.mock.calls[0]?.[1])) as Record<string, unknown>;
    expect(sendBeacon.mock.calls[0]?.[0]).toMatch(/\/v1\/timer\/boot-events$/);
    expect(attempt).toMatchObject({
      version: 2,
      outcome: 'attempt',
      path: '/timer',
      failureKind: null,
    });
    expect(attempt.bootId).toMatch(/^[0-9a-f-]{36}$/);
    expect(Object.keys(attempt).sort()).toEqual(['bootId', 'failureKind', 'outcome', 'path', 'release', 'route', 'version']);

    window.dispatchEvent(new ErrorEvent('error', {
      error: new SyntaxError("Unexpected token '='"),
      message: "Uncaught SyntaxError: Unexpected token '='",
      filename: 'https://cuberoot.me/_next/static/chunks/timer.js',
    }));
    vi.advanceTimersByTime(0);

    const diagnostic = JSON.parse(diagnosticRequests[0]!.body) as Record<string, unknown>;
    expect(XMLHttpRequest.prototype.open).toHaveBeenCalledWith('POST', expect.stringMatching(/\/v1\/app\/boot-diagnostics$/), true);
    expect(diagnostic).toMatchObject({
      version: 1,
      code: window.__timerBootDiagnostic?.code,
      kind: 'chunk',
      path: '/timer',
    });
    expect(diagnostic.eventId).toMatch(/^[0-9a-f-]{36}$/);
    expect(diagnostic).not.toHaveProperty('userAgent');

    const failure = JSON.parse(String(sendBeacon.mock.calls[1]?.[1])) as Record<string, unknown>;
    expect(sendBeacon.mock.calls[1]?.[0]).toMatch(/\/v1\/timer\/boot-events$/);
    expect(failure).toMatchObject({
      bootId: attempt.bootId,
      outcome: 'failure',
      failureKind: 'chunk',
    });
    expect(sendBeacon).toHaveBeenCalledTimes(2);
  });

  it('shows the outdated WeChat guidance before React hydrates', () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(WECHAT_CHROME_83_USER_AGENT);
    window.history.replaceState({}, '', '/zh/timer');
    document.documentElement.lang = 'zh-Hans';
    const shell = document.createElement('main');
    shell.setAttribute('data-timer-bootstrap', 'loading');
    document.body.appendChild(shell);

    window.eval(APP_BOOT_EARLY_SCRIPT);
    window.dispatchEvent(new ErrorEvent('error', {
      error: new SyntaxError("Unexpected token '='"),
      message: "Uncaught SyntaxError: Unexpected token '='",
      filename: 'https://cuberoot.me/_next/static/chunks/timer.js',
    }));
    vi.advanceTimersByTime(0);

    expect(shell.textContent).toContain(TIMER_BOOT_COPY.outdatedWechatMessage.zh);
    expect(shell.textContent).toContain('在系统浏览器打开');
    expect(shell.textContent).toContain('不一定有效');
    expect(shell.textContent).not.toContain(TIMER_BOOT_COPY.message.zh);
  });

  it('shows iOS system-update guidance before React hydrates', () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(IOS_15_WECHAT_USER_AGENT);
    window.history.replaceState({}, '', '/zh/timer');
    document.documentElement.lang = 'zh-Hans';
    const shell = document.createElement('main');
    shell.setAttribute('data-timer-bootstrap', 'loading');
    document.body.appendChild(shell);

    window.eval(APP_BOOT_EARLY_SCRIPT);
    window.dispatchEvent(new ErrorEvent('error', {
      error: new SyntaxError('Invalid regular expression: invalid group specifier name'),
      message: 'Invalid regular expression: invalid group specifier name',
      filename: 'https://cuberoot.me/_next/static/chunks/timer.js',
    }));
    vi.advanceTimersByTime(0);

    expect(shell.textContent).toContain(TIMER_BOOT_COPY.outdatedIosMessage.zh);
    expect(shell.textContent).toContain('最低支持 iOS/iPadOS 16.4');
    expect(shell.textContent).toContain('升级到设备可用的最新版本');
    expect(shell.textContent).toContain('同一台设备上更换浏览器可能无效');
    expect(shell.textContent).not.toContain(TIMER_BOOT_COPY.message.zh);
  });

  it.each([
    new Error('Minified React error #418; visit https://react.dev/errors/418'),
    new Error("Hydration failed because the server rendered text didn't match the client. As a result this tree will be regenerated on the client."),
    new Error("Hydration failed because the server rendered HTML didn't match the client. As a result this tree will be regenerated on the client."),
    new DOMException('Transition was aborted because of invalid state. Document hidden', 'InvalidStateError'),
  ])('keeps the page usable after recoverable $message but still catches a broken chunk', error => {
    window.history.replaceState({}, '', '/zh');
    window.eval(APP_BOOT_EARLY_SCRIPT);
    const filename = 'https://cuberoot.me/_origin/_next/static/chunks/shared.js';
    window.dispatchEvent(new ErrorEvent('error', { error, filename }));
    vi.advanceTimersByTime(0);
    expect(diagnosticRequests).toHaveLength(0);
    expect(document.querySelector('[data-app-bootstrap="error"]')).toBeNull();
    window.dispatchEvent(new ErrorEvent('error', { error: new SyntaxError('Unexpected token'), filename }));
    vi.advanceTimersByTime(0);
    expect(window.__appBootDiagnostic?.kind).toBe('chunk');
  });

  it('allows a failed home background import but still reports other worker failures', () => {
    window.history.replaceState({}, '', '/zh');
    window.eval(APP_BOOT_EARLY_SCRIPT);
    const fail = (name: string) => window.dispatchEvent(new ErrorEvent('error', {
      filename: 'https://dev.cuberoot.me/_next/static/chunks/turbopack-worker-%5Bclient-fs%5D_example.js',
      message: "Uncaught NetworkError: Failed to execute 'importScripts' on 'WorkerGlobalScope': The script at 'https://dev.cuberoot.me/_next/static/chunks/packages_client_components_" + name + "_worker_ts_example.js' failed to load.",
    }));
    fail('home-scene');
    vi.advanceTimersByTime(0);
    expect(document.querySelector('[data-app-bootstrap="error"]')).toBeNull();
    fail('other');
    vi.advanceTimersByTime(0);
    expect(window.__appBootDiagnostic?.kind).toBe('chunk');
  });

  it('shows the same actionable fallback on another route with a shared chunk parse failure', () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(WECHAT_CHROME_83_USER_AGENT);
    window.history.replaceState({}, '', '/zh/paint');
    document.documentElement.lang = 'zh-Hans';

    window.eval(APP_BOOT_EARLY_SCRIPT);
    window.dispatchEvent(new ErrorEvent('error', {
      error: new SyntaxError("Unexpected token '='"),
      message: "Uncaught SyntaxError: Unexpected token '='",
      filename: 'https://cuberoot.me/_next/static/chunks/shared.js',
    }));
    vi.advanceTimersByTime(0);

    const alert = document.querySelector('[data-app-bootstrap="error"]');
    expect(alert?.textContent).toContain(APP_BOOT_COPY.outdatedWechatMessage.zh);
    expect(alert?.querySelector('code')?.textContent).toMatch(/^APP-CHUNK-/);
    expect(window.__appBootDiagnostic?.kind).toBe('chunk');
    const diagnostic = JSON.parse(diagnosticRequests[0]!.body) as Record<string, unknown>;
    expect(diagnostic).toMatchObject({
      code: alert?.querySelector('code')?.textContent,
      kind: 'chunk',
      path: '/zh/paint',
    });
    expect(JSON.stringify(diagnostic)).not.toContain('?');
  });

  it.each(['/wca', '/zh/timer?video=review'])('stops quietly after loading %s without the timer shell', path => {
    window.history.replaceState({}, '', path);

    window.eval(APP_BOOT_EARLY_SCRIPT);
    window.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(5_000);

    expect(document.documentElement.getAttribute('data-app-boot-guard')).toBe('stopped');
    expect(document.querySelector('[data-app-bootstrap="error"]')).toBeNull();
    expect(window.__appBootDiagnostic).toBeUndefined();
  });

  it.each(['http', 'network', 'timeout'] as const)('offers copying when early reporting fails: %s', failure => {
    vi.mocked(XMLHttpRequest.prototype.send).mockImplementation(function (this: XMLHttpRequest) {
      // Wait for an explicit completion; a queued request is not a receipt.
      diagnosticRequests.push({ request: this, body: '' });
    });
    window.eval(APP_BOOT_EARLY_SCRIPT);
    vi.advanceTimersByTime(20_000);
    const alert = document.querySelector('[data-app-bootstrap="error"]')!;
    expect(alert.textContent).toContain(TIMER_BOOT_COPY.reporting.en);
    expect(alert.querySelectorAll('button')).toHaveLength(1);
    const request = diagnosticRequests[0]!.request;
    expect(request.timeout).toBe(8_000);
    if (failure === 'http') {
      vi.mocked(Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, 'status')!.get!).mockReturnValue(500);
      request.onload?.(new ProgressEvent('load'));
    } else if (failure === 'network') request.onerror?.(new ProgressEvent('error'));
    else request.ontimeout?.(new ProgressEvent('timeout'));
    expect(alert.textContent).toContain(TIMER_BOOT_COPY.reportFailed.en);
    expect(alert.textContent).not.toContain(TIMER_BOOT_COPY.reported.en);
    expect(alert.querySelectorAll('button')).toHaveLength(2);
  });
});
