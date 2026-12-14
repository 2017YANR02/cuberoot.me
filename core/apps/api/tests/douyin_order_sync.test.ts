import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createDouyinAccessToken,
  doudianEventSign,
  doudianParamJson,
  doudianSign,
  startDouyinOrderSync,
} from '../src/platform/douyin_order_sync.js';
import { physicalBundleCredentialHash } from '../src/platform/physical_bundle.js';

const database = vi.hoisted(() => ({ query: vi.fn(), revoke: vi.fn() }));
vi.mock('../src/platform/db.js', async (original) => ({
  ...await original<typeof import('../src/platform/db.js')>(),
  platformQuery: database.query,
  platformTransaction: (run: (db: object) => Promise<unknown>) => run({}),
}));
vi.mock('../src/platform/physical_bundle.js', async (original) => ({
  ...await original<typeof import('../src/platform/physical_bundle.js')>(),
  revokePhysicalBundleInvite: database.revoke,
}));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Douyin order API signing', () => {
  it('recursively sorts params and produces the stable HMAC-SHA256 signature', () => {
    const paramJson = doudianParamJson({ z: 2, nested: { z: 2, a: 1 }, a: 1 });
    expect(paramJson).toBe('{"a":1,"nested":{"a":1,"z":2},"z":2}');
    expect(doudianSign('app-key', 'secret', paramJson, '1700000000')).toBe(
      '53e8b7af0b657637e8a8013bb6b2a2c41b5da7f0dff35d98de3e9ae3e9c0a442',
    );
  });

  it('signs the exact webhook body using the configured application secret', () => {
    expect(doudianEventSign(
      'app-key',
      'secret',
      '[{"tag":"100","data":"{\\"shop_id\\":123}"}]',
    )).toBe('bed9fab93b667a2213b57ca88150a05e189c1f6e0b334ed34e29ccdb14ead058');
  });

  it('creates a self-use token and schedules refresh one hour before expiry', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      code: 10000,
      data: { access_token: 'token', expires_in: 604800, shop_id: 123 },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(createDouyinAccessToken('app-key', 'secret', '123', 1_700_000_000_000)).resolves.toEqual({
      token: 'token',
      refreshAt: 1_700_601_200_000,
    });
    const [url, request] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain('/token/create?');
    expect(new URL(String(url)).searchParams.get('method')).toBe('token.create');
    expect(request?.body).toBe('{"code":"","grant_type":"authorization_self","shop_id":"123"}');
  });
});

it('revokes refunded credentials even when an unlisted course pauses new issuance', async () => {
  vi.useFakeTimers();
  vi.stubEnv('DOUYIN_APP_KEY', 'app-key');
  vi.stubEnv('DOUYIN_APP_SECRET', 'secret');
  vi.stubEnv('DOUYIN_ACCESS_TOKEN', 'token');
  vi.stubEnv('DOUYIN_SHOP_ID', '123');
  vi.stubEnv('DOUYIN_COURSE_PRODUCT_ID', '456');
  const courseId = '00000000-0000-4000-8000-000000000001';
  vi.stubEnv('DOUYIN_COURSE_ID', courseId);
  const pausedOrder = { order_id: '101', shop_id: '123', pay_time: 1 };
  const refundedWithCode = { ...pausedOrder, order_id: '102' };
  const refundedWithoutCode = { ...pausedOrder, order_id: '103' };
  const fetchMock = vi.fn(async (_url: string, request: RequestInit) => {
    const params = JSON.parse(String(request.body));
    const orders = params.after_sale_status_desc === 'refund_success'
      ? [refundedWithCode, refundedWithoutCode]
      : [pausedOrder, refundedWithCode, refundedWithoutCode];
    return Response.json({ code: 10000, data: { total: orders.length, shop_order_list: orders } });
  });
  vi.stubGlobal('fetch', fetchMock);
  database.query.mockImplementation(async (_db, statement: string, parameters: string[]) => {
    if (statement.includes('FOR UPDATE') && parameters[0] === physicalBundleCredentialHash(refundedWithCode.order_id)) {
      return [{ id: 'existing-invite', status: 'active' }];
    }
    if (statement.startsWith('SELECT id FROM platform_courses')) return [{ id: courseId }];
    return [];
  });
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});

  startDouyinOrderSync();
  await vi.advanceTimersByTimeAsync(30_000);

  expect(database.revoke).toHaveBeenCalledExactlyOnceWith(expect.anything(), 'existing-invite', 'Douyin refund completed', {
    userId: null,
    ownerKey: 'integration:douyin-order-sync',
  });
  const issueCalls = database.query.mock.calls.filter(([, statement]) => statement.includes('INSERT INTO platform_invite_codes'));
  expect(issueCalls).toHaveLength(1);
  expect(issueCalls[0]?.[1]).toContain('c.is_public');
  expect(issueCalls[0]?.[2]?.[0]).toBe(physicalBundleCredentialHash(pausedOrder.order_id));
  expect(log).toHaveBeenCalledWith('[douyin-order-sync] completed: created=0, revoked=1');
  expect(error).not.toHaveBeenCalled();
});
