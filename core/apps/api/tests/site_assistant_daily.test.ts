import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { assistantProviderAllowed } from '../src/utils/site_assistant_region.js';

const original = process.argv;
beforeEach(() => {
  process.argv = [process.execPath, '/repo/scripts/dev-assistant.ts', '--daily'];
  for (const [key, value] of Object.entries({
    NODE_ENV: 'development', SITE_ASSISTANT_PROVIDER: 'deepseek', SITE_ASSISTANT_DAILY_DEEPSEEK: '1',
    CUBEROOT_LOCAL_DB: '1', DB_HOST: '127.0.0.1', DB_NAME: 'assistant_dev', DB_USER: 'daily_assistant', PORT: '3002',
  })) vi.stubEnv(key, value);
});
afterEach(() => {
  process.argv = original;
  vi.unstubAllEnvs();
});

it('selects only DeepSeek for the isolated daily test without GeoIP', () => {
  expect(assistantProviderAllowed('deepseek')).toBe(true);
  expect(assistantProviderAllowed('bailian')).toBe(false);
  expect(assistantProviderAllowed('openai')).toBe(false);
  expect(assistantProviderAllowed('deepseek', 'CN')).toBe(false);
  expect(assistantProviderAllowed('bailian', 'CN')).toBe(true);
});
it('keeps normal restrictions outside the daily entry point', () => {
  process.argv = [process.execPath, 'server.js'];
  expect(assistantProviderAllowed('deepseek')).toBe(false);
  expect(assistantProviderAllowed('bailian')).toBe(true);
});
it.each([['NODE_ENV', 'production'], ['DB_NAME', 'other'], ['SITE_ASSISTANT_DAILY_DEEPSEEK', '0']])(
  'rejects the local policy with %s=%s', (key, value) => {
    vi.stubEnv(key, value);
    expect(assistantProviderAllowed('deepseek')).toBe(false);
    expect(assistantProviderAllowed('openai')).toBe(false);
  },
);
