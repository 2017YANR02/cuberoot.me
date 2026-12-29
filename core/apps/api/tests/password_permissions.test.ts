import { expect, it, vi } from 'vitest';
import { signSession } from '../src/utils/session';
import { accountAuthRoutes } from '../src/routes/account_auth';

vi.mock('../src/utils/app_user_auth.js', () => ({ requireAppUserId: async () => 42 }));
vi.mock('../src/utils/account.js', async (load) => ({
  ...await load<typeof import('../src/utils/account.js')>(),
  getIdentities: async () => [],
  getPasswordHash: async () => 'existing',
  setPassword: vi.fn(),
  clearPassword: vi.fn(),
}));

it.each([
  ['phone_password_reset', true, false],
  ['phone_code', false, false],
  ['email_code', true, true],
] as const)('matches account panel permissions to password actions for %s', async (amr, reset, remove) => {
  const headers = { Authorization: 'Bearer ' + signSession({ uid: 42, name: 'User', amr }), 'Content-Type': 'application/json' };
  const response = await accountAuthRoutes.request('/auth/identities', { headers });
  expect(await response.json()).toMatchObject({ hasPassword: true, canResetPassword: reset, canRemovePassword: remove });
  const post = (action: string) => accountAuthRoutes.request('/auth/password/' + action, {
    method: 'POST', headers, body: JSON.stringify({ password: 'NewExample123' }),
  });
  expect((await post('set')).status).toBe(reset ? 200 : 401);
  expect((await post('remove')).status).toBe(remove ? 200 : 401);
});
