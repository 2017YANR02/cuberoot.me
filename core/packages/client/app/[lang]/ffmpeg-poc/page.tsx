'use client';

// POC: verify @ffmpeg/ffmpeg multi-threaded WASM loads in Next.js 16 App Router.
// Mirrors packages/client-vite/src/pages/frame-count/FrameCountPage.tsx:1965-1971.
// COOP/COEP set globally in next.config.ts so SharedArrayBuffer is available.

import { useCallback, useRef, useState } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import { Play } from '@app-foundation/icons/lucide';
import { PAGE_META } from '@cuberoot/shared/page-catalog';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { tr } from '@/i18n/tr';
import './ffmpeg-poc.css';

interface PocResult {
  sabAvailable: boolean;
  crossOriginIsolated: boolean;
  loadMs: number;
  logTailLines: string[];
  versionLine: string | null;
}

export default function FfmpegPocPage() {
  const [status, setStatus] = useState<string>('');
  const [failed, setFailed] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<PocResult | null>(null);
  const ffmpegRef = useRef<FFmpeg | null>(null);

  const runPoc = useCallback(async () => {
    setResult(null);
    setFailed(false);
    setRunning(true);
    setStatus(tr({ zh: '正在创建 FFmpeg 实例…', en: 'Creating FFmpeg instance…' }));
    const ff = new FFmpeg();
    ffmpegRef.current = ff;

    const logs: string[] = [];
    ff.on('log', ({ message }) => {
      logs.push(message);
    });

    setStatus(tr({ zh: '正在加载核心脚本与 WASM…', en: 'Resolving core via toBlobURL…' }));
    const t0 = performance.now();
    const coreURL = await toBlobURL('/ffmpeg/ffmpeg-core.js', 'text/javascript');
    const wasmURL = await toBlobURL('/ffmpeg/ffmpeg-core.wasm', 'application/wasm');
    const workerURL = await toBlobURL('/ffmpeg/ffmpeg-core.worker.js', 'text/javascript');

    setStatus(tr({ zh: '正在初始化多线程 FFmpeg 核心…', en: 'Calling ff.load()…' }));
    const classWorkerURL = new URL('/ffmpeg/ffmpeg-classworker.js', window.location.origin).href;
    await ff.load({ classWorkerURL, coreURL, wasmURL, workerURL });

    setStatus(tr({ zh: '正在探测版本信息…', en: 'Running -version probe…' }));
    const beforeProbe = logs.length;
    await ff.exec(['-version']);
    const probeLogs = logs.slice(beforeProbe);
    const versionLine = probeLogs.find((l) => l.startsWith('ffmpeg version')) ?? null;

    setResult({
      sabAvailable: typeof SharedArrayBuffer !== 'undefined',
      crossOriginIsolated: typeof self !== 'undefined' && self.crossOriginIsolated,
      loadMs: Math.round(performance.now() - t0),
      logTailLines: logs.slice(-8),
      versionLine,
    });
    setStatus(tr({ zh: '加载并检测完成。', en: 'Done.' }));
  }, []);

  const handleRun = () => {
    runPoc()
      .catch((e: unknown) => {
        const dump =
          e instanceof Error
            ? `${e.name}: ${e.message}\n${e.stack}`
            : typeof e === 'string'
              ? e
              : (() => { try { return JSON.stringify(e); } catch { return String(e); } })();
        setFailed(true);
        setStatus(`${tr({ zh: '异常：', en: 'Caught: ' })}${dump}`);
        console.error('[ffmpeg-poc caught]', e);
      })
      .finally(() => {
        setRunning(false);
      });
  };

  return (
    <main className="ffmpeg-poc-page">
      <header className="ffmpeg-poc-head">
        <h1>{tr(PAGE_META['ffmpeg-poc'].title)}</h1>
        <p>
          {tr({
            zh: '验证浏览器内多线程 FFmpeg WASM 核心在跨源隔离环境（COOP / COEP）下能否正常加载并执行版本探测。',
            en: 'Verifies that the multi-threaded FFmpeg WASM core loads via toBlobURL under COOP/COEP cross-origin isolation.',
          })}
        </p>
      </header>

      <div className="ffmpeg-poc-actions">
        <button type="button" className="ffmpeg-poc-btn" disabled={running} onClick={handleRun}>
          {running
            ? <LoadingIndicator>{tr({ zh: '正在加载…', en: 'Loading…' })}</LoadingIndicator>
            : <><Play size={15} aria-hidden="true" />{tr({ zh: '加载 FFmpeg 核心', en: 'Load FFmpeg' })}</>}
        </button>
      </div>

      <div className={failed ? 'ffmpeg-poc-status is-error' : 'ffmpeg-poc-status'} role={failed ? 'alert' : 'status'}>
        <strong>{tr({ zh: '状态：', en: 'Status:' })}</strong>
        {status || tr({ zh: '点击上方按钮开始检测', en: 'Click Load FFmpeg to start' })}
      </div>

      {result && (
        <dl className="ffmpeg-poc-metrics">
          <div>
            <dt>crossOriginIsolated</dt>
            <dd className={result.crossOriginIsolated ? 'is-ok' : 'is-bad'}>
              {String(result.crossOriginIsolated)}
            </dd>
          </div>
          <div>
            <dt>SharedArrayBuffer</dt>
            <dd className={result.sabAvailable ? 'is-ok' : 'is-bad'}>
              {String(result.sabAvailable)}
            </dd>
          </div>
          <div>
            <dt>{tr({ zh: '加载耗时', en: 'Load time' })}</dt>
            <dd>{result.loadMs} ms</dd>
          </div>
          <div>
            <dt>{tr({ zh: '版本信息', en: 'Version' })}</dt>
            <dd>{result.versionLine ?? tr({ zh: '（日志中未检测到）', en: '(not found in log)' })}</dd>
          </div>
        </dl>
      )}

      {result && (
        <section className="ffmpeg-poc-log-section">
          <h2>{tr({ zh: '最近日志输出', en: 'Recent log output' })}</h2>
          <pre className="ffmpeg-poc-log">{result.logTailLines.join('\n')}</pre>
        </section>
      )}
    </main>
  );
}
