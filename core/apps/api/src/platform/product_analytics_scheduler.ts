import { Worker } from 'node:worker_threads';

let worker: Worker | undefined;

export function requestProductAnalyticsRefresh() {
  worker?.postMessage('refresh');
}

export function startProductAnalyticsReports() {
  let stopped = false;
  let retry: ReturnType<typeof setTimeout>;
  const launch = () => {
    const bundled = import.meta.url.endsWith('/server.bundle.js');
    const entry = new URL(bundled ? './product-analytics-worker.mjs' : './product_analytics_worker.ts', import.meta.url);
    worker = new Worker(entry, {
      resourceLimits: { maxOldGenerationSizeMb: 96 },
      ...(!bundled && { execArgv: ['--import', import.meta.resolve('tsx')] }),
    });
    worker.on('error', error => console.error('[product-analytics] worker error', error.message));
    worker.once('exit', () => {
      worker = undefined;
      if (!stopped) retry = setTimeout(launch, 30_000).unref();
    });
  };
  retry = setTimeout(launch, 5_000).unref();
  return () => {
    stopped = true;
    clearTimeout(retry);
    return worker?.terminate();
  };
}
