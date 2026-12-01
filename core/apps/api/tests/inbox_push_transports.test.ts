import { generateKeyPairSync } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { afterEach, expect, it, vi } from 'vitest';
import { isWnsChannel, parsePushDevice } from '../src/utils/push_device';
import { sendWns, ExpiredWnsChannel } from '../src/utils/wns';
import { sendHuawei } from '../src/utils/huawei_push';
import { recordPushPayload } from '../src/utils/getui';
import { apnsPayload } from '../src/utils/apns';
import * as fs from 'node:fs/promises';
vi.mock('node:fs/promises', async (original) => ({ ...await original<typeof fs>(), readFile: vi.fn() }));

const alert = { kind: 'inbox' as const, link: '/notifications', recipientUid: '42', pushVersion: 3, notificationId: 57,
  clientId: 'abcdefghijklmnop', title: 'CubeRoot', excerpt: 'New message', requestId: 'a'.repeat(32) };
const device = { installationId: '12345678-1234-4123-8123-123456789abc', secret: 'b'.repeat(64), environment: 'production', pushVersion: 3 };
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it('isolates OS registrations, inbox destinations and legacy readers', () => {
  const channel = 'https://wns2-by3p.notify.windows.com/?token=abc%2f01234567890xyz';
  expect(parsePushDevice({ ...device, provider: 'wns', appId: 'me.cuberoot.desktop', clientId: channel })).toBeTruthy();
  for (const bad of [channel.replace('.com/', '.com.other/'), channel.replace('/?', ':8443/?'), channel + '#fragment',
    channel.replace('https://', 'http://'), channel.replace('wns2-', 'u@wns2-')]) expect(isWnsChannel(bad)).toBe(false);
  expect(parsePushDevice({ ...device, provider: 'huawei', appId: 'me.cuberoot.app', clientId: alert.clientId })).toBeTruthy();
  expect(parsePushDevice({ ...device, provider: 'wns', appId: 'me.cuberoot.app', clientId: channel })).toBeNull();
  expect(apnsPayload(alert)).toMatchObject({ kind: 'inbox', link: '/notifications', recipientUid: '42' });
  expect(recordPushPayload(alert).push_message.notification.intent).toContain('kind=inbox');
  expect(() => apnsPayload({ ...alert, pushVersion: 2 })).toThrow();
  expect(() => recordPushPayload({ ...alert, recipientUid: undefined })).toThrow();
  expect(() => recordPushPayload({ ...alert, link: '/profile' })).toThrow();
});

it('validates record links before falling back to a v2-readable competition home', () => {
  const result = { ...alert, kind: 'wca_record' as const, link: '/wca/comp/Test2026/result/333/f/10' };
  expect(apnsPayload({ ...result, pushVersion: 2 }).link).toBe('/wca/comp/Test2026');
  expect(apnsPayload({ ...result, pushVersion: 3 }).link).toBe(result.link);
  expect(() => apnsPayload({ ...result, pushVersion: 2, link: '/wca/comp/Test2026/result/../account' })).toThrow();
  expect(recordPushPayload({ ...result, pushVersion: 2 }).push_message.notification.intent).toContain('link=%2Fwca%2Fcomp%2FTest2026&');
  expect(recordPushPayload(result).push_message.notification.intent).toContain('%2Fresult%2F333%2Ff%2F10');
});

it('sends a WNS cloud toast with a bounded expiry and a package protocol activation', async () => {
  vi.stubEnv('RECORD_PUSH_ENABLED', '1');
  vi.stubEnv('WNS_TENANT_ID', '11111111-1111-1111-1111-111111111111');
  vi.stubEnv('WNS_CLIENT_ID', '22222222-2222-2222-2222-222222222222');
  vi.stubEnv('WNS_CLIENT_SECRET', 'fixture-only');
  const requests = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ access_token: 'test', expires_in: 3600 }))
    .mockResolvedValueOnce(new Response(null, { headers: { 'X-WNS-NotificationStatus': 'received' } }))
    .mockResolvedValueOnce(new Response(null, { headers: { 'X-WNS-Status': 'received' } }))
    .mockResolvedValueOnce(new Response(null, { headers: { 'X-WNS-Status': 'dropped' } }))
    .mockResolvedValueOnce(new Response(null, { status: 410 }));
  vi.stubGlobal('fetch', requests);
  const input = { ...alert, title: 'Cube & Root', clientId: 'https://w1p.notify.windows.com/?token=abcdefghijklmnop' };
  await sendWns('me.cuberoot.desktop', input);
  expect(requests.mock.calls[0][1]?.body?.toString()).toContain('wns.windows.com');
  expect(requests.mock.calls[1][1]).toMatchObject({ redirect: 'error', headers: { 'X-WNS-Type': 'wns/toast', 'X-WNS-RequestForStatus': 'true' } });
  expect(requests.mock.calls[1][1]?.body).toContain('activationType="protocol"');
  expect(requests.mock.calls[1][1]?.body).toContain('Cube &amp; Root');
  await sendWns('me.cuberoot.desktop', input);
  await expect(sendWns('me.cuberoot.desktop', input)).rejects.toThrow('wns push');
  await expect(sendWns('me.cuberoot.desktop', input)).rejects.toBeInstanceOf(ExpiredWnsChannel);
});

it('signs a Huawei V3 alert and verifies the service-level receipt', async () => {
  vi.stubEnv('RECORD_PUSH_ENABLED', '1');
  vi.stubEnv('HUAWEI_PUSH_PROJECT_ID', '123456789');
  vi.stubEnv('HUAWEI_PUSH_SERVICE_ACCOUNT_FILE', 'in-memory-fixture');
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  vi.mocked(fs.readFile).mockResolvedValue(JSON.stringify({ private_key: privateKey.export({ format: 'pem', type: 'pkcs8' }), sub_account: 'fixture', key_id: 'fixture-key' }));
  const requests = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ code: '80000000' })).mockResolvedValueOnce(Response.json({ code: '80100000' }));
  vi.stubGlobal('fetch', requests);
  await sendHuawei('me.cuberoot.app', alert, 'friend_message');
  const [url, init] = requests.mock.calls[0];
  expect(url).toBe('https://push-api.cloud.huawei.com/v3/123456789/messages:send');
  const token = new Headers(init?.headers).get('Authorization')!.slice(7);
  expect(jwt.verify(token, publicKey, { algorithms: ['PS256'], audience: 'https://oauth-login.cloud.huawei.com/oauth2/v3/token' })).toMatchObject({ iss: 'fixture' });
  expect(JSON.parse(String(init?.body)).payload.notification).toMatchObject({ category: 'IM', clickAction: { actionType: 1, uri: expect.stringContaining('recipientUid=42') } });
  await expect(sendHuawei('me.cuberoot.app', alert, 'friend_message')).rejects.toThrow('80100000');
  for (const [kind, category] of [
    ['cal_reminder', 'WORK'],
    ['wca_result_change', 'SUBSCRIPTION'],
    ['comp_registration_open', 'SUBSCRIPTION'],
    ['future_inbox_kind', 'MARKETING'],
  ]) {
    requests.mockResolvedValueOnce(Response.json({ code: '80000000' }));
    await sendHuawei('me.cuberoot.app', alert, kind);
    expect(JSON.parse(String(requests.mock.lastCall?.[1]?.body)).payload.notification.category).toBe(category);
  }
});
