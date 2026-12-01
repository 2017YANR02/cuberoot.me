import { parentPort } from 'node:worker_threads';
import postgres from 'postgres';
import { databaseSettings } from '../db/settings.js';
import { createProductAnalyticsRefresh } from './product_analytics_refresh.js';

const AUTO_REFRESH_MS = 15 * 60_000;
const MIN_REFRESH_MS = 5 * 60_000;
const RETRY_MS = 30_000;
const port = parentPort!;
let locked = false;
const db = postgres({
  ...databaseSettings(),
  max: 1, idle_timeout: 0, max_lifetime: 0, connect_timeout: 5,
  connection: { application_name: 'product-analytics', statement_timeout: 2_000, lock_timeout: 250 },
  onclose: () => {
    // Losing the dedicated connection releases the advisory lock. A new
    // worker must acquire it and rebuild its projection before publishing.
    if (locked) process.exit(1);
  },
});

const refresh = createProductAnalyticsRefresh(db);
let timer: ReturnType<typeof setTimeout>;
let running = false;
let lastStarted = -Infinity;
let lastFailed = false;

function schedule(delay: number) {
  clearTimeout(timer);
  timer = setTimeout(() => { void run(); }, delay);
}

async function run() {
  running = true;
  lastStarted = Date.now();
  try {
    if (!locked) {
      const [row] = await db`SELECT pg_try_advisory_lock(746325681, 1) AS locked`;
      if (!row?.locked) {
        schedule(RETRY_MS);
        return;
      }
      locked = true;
    }
    await refresh.run();
    lastFailed = false;
    schedule(AUTO_REFRESH_MS);
  } catch (error) {
    lastFailed = true;
    const code = (error as { code?: string }).code ?? 'unknown';
    console.error('[product-analytics] report refresh failed', code);
    schedule(RETRY_MS);
  } finally {
    running = false;
  }
}

port.on('message', () => {
  if (running || lastFailed || Date.now() - lastStarted < MIN_REFRESH_MS) return;
  schedule(0);
});
schedule(0);
