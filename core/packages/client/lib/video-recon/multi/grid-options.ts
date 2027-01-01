// The offline benchmark and the browser worker use the same tracker.
// Node-only experiment flags default to off in browsers and WebViews.
const env = typeof process === 'undefined' ? undefined : process.env;

export const gridOptions = {
  debug: env?.RECON_DEBUG === '1',
  globalSweep: env?.RECON_GLOBAL_SWEEP === '1',
  sweepWidth: Number(env?.RECON_SWEEP_WIDTH) || 40,
  skipReverse: env?.RECON_SKIP_REVERSE === '1',
  retryDirect: env?.RECON_RETRY_DIRECT === '1',
};
