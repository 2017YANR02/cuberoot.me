/** Run from core/apps/api. No external calls without an explicit command and corresponding opt-in. */
import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { collect, gemini, summarize, timeSlot, validBase } from '../src/utils/cubing_news_search.js';
import { newsFile, openNewsWriter, reserve } from '../src/utils/cubing_news_store.js';

function secret(name: string) {
  if (process.env[name]) return process.env[name]!;
  if (process.env.NODE_ENV === 'production') return '';
  try {
    const file = readFileSync(new URL('../../../../.password.md', import.meta.url), 'utf8');
    return file.match(new RegExp('^' + name + '=(\\S+)$', 'm'))?.[1] || '';
  } catch { return ''; }
}

async function main() {
  const mode = process.argv[2] ?? '--check';
  const file = newsFile();
  const keys = { iqs: secret('CUBEROOT_NEWS_IQS_API_KEY'), qwen: process.env.SITE_ASSISTANT_API_KEY || '',
    base: (process.env.SITE_ASSISTANT_BASE_URL || '').replace(/\/$/, '') };
  const enabled = process.env.CUBING_NEWS_ENABLED === '1';
  if (mode === '--check') {
    console.log({ enabled, storage: !!file, search: !!keys.iqs, qwen: !!keys.qwen && validBase(keys.base),
      geminiEditor: !!secret('CUBEROOT_NEWS_GEMINI_API_KEY') });
    return;
  }
  if (!file) throw new Error('Set persistent storage');
  if (mode === '--editor') {
    // Separate, adult-only editorial tool in supported regions. Never feeds the public API.
    const key = secret('CUBEROOT_NEWS_GEMINI_API_KEY');
    if (!key || process.env.CUBING_NEWS_EDITOR_ALLOWED !== '1' || process.stdin.isTTY) throw new Error('Editor unavailable');
    const input = JSON.parse(readFileSync(0, 'utf8'));
    if (typeof input.title !== 'string' || typeof input.snippet !== 'string' ||
        !input.title || !input.snippet || input.title.length > 160 || input.snippet.length > 400) throw new Error('Invalid input');
    const db = openNewsWriter(file);
    try {
      // Reserve at the paid rate, 8 CNY/USD, even if free. Maximum 20 trials per day.
      const slot = timeSlot(Date.now()).slot.slice(0, 10);
      if (!Array.from({ length: 20 }).some((_, i) => reserve(db, slot, 'editor-' + i, 12000))) throw new Error('Limit');
      const draft = await summarize(input.title, input.snippet, key);
      console.log(JSON.stringify({ model: gemini, draft: draft ?? null }));
    } finally { db.close(); }
    return;
  }
  if (!['--once', '--watch'].includes(mode) || !enabled || !keys.iqs || !keys.qwen || !validBase(keys.base)) {
    throw new Error('Inactive');
  }
  const db = openNewsWriter(file);
  try {
    do {
      const stats = await collect(db, keys);
      console.log(stats);
      if (mode === '--once') {
        if (stats.errors) process.exitCode = 1;
        return;
      }
      const interval = 4 * 3600000;
      await sleep(interval - Date.now() % interval);
    } while (true);
  } finally { db.close(); }
}

main().catch(() => {
  console.error('News command unavailable. Check configuration, limits and service status with --check.');
  process.exitCode = 1;
});
