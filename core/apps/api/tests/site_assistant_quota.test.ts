import { afterEach, expect, it, vi } from 'vitest';
import { reserveAssistantQuestion } from '../src/utils/site_assistant_quota.js';

afterEach(() => vi.unstubAllEnvs());

it.each([
  ['production', '1', 'site_assistant_acceptance', '/private/socket', false],
  ['development', '1', 'site_assistant_acceptance', '/private/socket', false],
  ['test', '', 'site_assistant_acceptance', '/private/socket', false],
  ['test', '1', 'cuberoot_db', '/private/socket', false],
  ['test', '1', 'site_assistant_acceptance', '127.0.0.1', false],
  ['test', '1', 'site_assistant_acceptance', '/private/socket', true],
] as const)('quota for %s flag=%s database=%s host=%s', async (env, flag, db, host, local) => {
  vi.stubEnv('NODE_ENV', env).stubEnv('SITE_ASSISTANT_LOCAL_ACCEPTANCE', flag)
    .stubEnv('DB_NAME', db).stubEnv('DB_HOST', host);
  const run = vi.fn().mockResolvedValue([{ allowed: true, retry_after: 1 }]);
  await reserveAssistantQuestion(run);
  const [sql, limit] = run.mock.calls[0];
  expect(limit).toEqual([local ? 100000 : 1000]);
  expect(sql).toContain(local ? 'INSERT INTO site_assistant_acceptance_usage' : 'INSERT INTO site_assistant_daily_usage');
  if (local) expect(sql).toContain("current_database() = 'site_assistant_acceptance' AND inet_server_addr() IS NULL");
  else expect(sql).not.toContain('site_assistant_acceptance');
});
