import { ACCOUNT_AVATAR_PRESETS } from '@cuberoot/shared/account-avatar';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  decodeWebSessionError,
  decodeWebSession,
  decodeWebSessionTicketEnvelope,
} from '@cuberoot/shared/auth/web-session';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  getIp: vi.fn(),
  approveWechatBrowserSession: vi.fn(),
  checkRateLimit: vi.fn(),
  captureAccountDevice: vi.fn(),
  consumeMobileSessionTicket: vi.fn(),
  consumeWechatBrowserSession: vi.fn(),
  consumeWebSessionTicket: vi.fn(),
  getDouyinMiniProgramCredentials: vi.fn(),
  exchangeDouyinMiniProgramCode: vi.fn(),
  exchangeWechatMiniProgramCode: vi.fn(),
  generateWechatMiniProgramUrlLink: vi.fn(),
  findUserByIdentity: vi.fn(),
  getAccountBasicProfile: vi.fn(),
  getUserById: vi.fn(),
  issueMobileSessionTicket: vi.fn(),
  issueWechatBrowserSession: vi.fn(),
  issueWebSessionTicket: vi.fn(),
  loginWithIdentity: vi.fn(),
  publicUser: vi.fn(),
  rejectWechatBrowserSession: vi.fn(),
  requireAppUserId: vi.fn(),
  signSession: vi.fn(),
  updateClawdAvatar: vi.fn(),
  updateAccountBasicProfile: vi.fn(),
  wechatMiniProgramConfigured: vi.fn(),
}));

vi.mock('../src/db/connection.js', () => ({
  query: mocks.query,
  // Account deletion imports the sticker repository while registering routes.
  // These wire-contract cases must never perform a real database operation.
  sql: vi.fn(() => { throw new Error('Unexpected direct database access in session contract test'); }),
}));
vi.mock('../src/utils/analytics_helpers.js', () => ({ getIp: mocks.getIp }));
vi.mock('../src/utils/account_device.js', () => ({ captureAccountDevice: mocks.captureAccountDevice }));
vi.mock('../src/utils/recon_helpers.js', () => ({ checkRateLimit: mocks.checkRateLimit }));
vi.mock('../src/utils/session.js', () => ({
  hasFreshEmailGrant: vi.fn(),
  hasFreshPhonePasswordResetGrant: vi.fn(),
  signSession: mocks.signSession,
}));
vi.mock('../src/utils/account.js', () => ({
  getUserById: mocks.getUserById,
  findUserByIdentity: mocks.findUserByIdentity,
  getAccountBasicProfile: mocks.getAccountBasicProfile,
  loginWithIdentity: mocks.loginWithIdentity,
  publicUser: mocks.publicUser,
  updateClawdAvatar: mocks.updateClawdAvatar,
  updateAccountBasicProfile: mocks.updateAccountBasicProfile,
  normalizeDisplayName: (value: string) => value.normalize('NFC').trim(),
  isValidDisplayName: (value: unknown) => typeof value === 'string'
    && Array.from(value).length >= 1
    && Array.from(value).length <= 50
    && !/[\u0000-\u001F\u007F-\u009F\u2028\u2029\u202A-\u202E\u2066-\u2069\uD800-\uDFFF]/u.test(value),
  isAccountGender: (value: unknown) => ['male', 'female', 'nonbinary', 'other', 'undisclosed'].includes(String(value)),
  isValidBirthDate: (value: unknown, today: string) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= '1900-01-01' && value <= today,
  normalizeCountryIso2: (value: string) => value.trim().toUpperCase(),
  isValidCountryIso2: (value: unknown) => typeof value === 'string' && /^[A-Z]{2}$/.test(value),
  normalizeAccountRegionCode: (value: string) => value.trim().toUpperCase(),
  isValidAccountRegionCode: (value: unknown) => typeof value === 'string' && /^[A-Z0-9-]{1,8}$/.test(value),
  normalizeAccountCityName: (value: string) => value.normalize('NFC').trim(),
  isValidAccountCityName: (value: unknown) => typeof value === 'string' && value.length >= 1 && value.length <= 160,
  isValidAccountLocation: (country: string | null, region: string | null, city: string | null) => (
    (region === null || country !== null) && (city === null || region !== null)
  ),
}));
vi.mock('../src/utils/wechat_miniprogram.js', () => ({
  exchangeWechatMiniProgramCode: mocks.exchangeWechatMiniProgramCode,
  generateWechatMiniProgramUrlLink: mocks.generateWechatMiniProgramUrlLink,
  WechatMiniProgramError: class WechatMiniProgramError extends Error {
    constructor(public readonly code: string, message: string) {
      super(message);
      this.name = 'WechatMiniProgramError';
    }
  },
  wechatMiniProgramConfigured: mocks.wechatMiniProgramConfigured,
}));
vi.mock('../src/utils/douyin_miniprogram.js', () => ({
  getDouyinMiniProgramCredentials: mocks.getDouyinMiniProgramCredentials,
  exchangeDouyinMiniProgramCode: mocks.exchangeDouyinMiniProgramCode,
  DouyinMiniProgramError: class DouyinMiniProgramError extends Error {
    constructor(public readonly code: string, message: string) {
      super(message);
      this.name = 'DouyinMiniProgramError';
    }
  },
}));
vi.mock('../src/utils/douyin_allied_id.js', () => ({ getDouyinAlliedId: vi.fn().mockResolvedValue(null) }));
vi.mock('../src/utils/web_session_ticket.js', () => ({
  approveWechatBrowserSession: mocks.approveWechatBrowserSession,
  consumeMobileSessionTicket: mocks.consumeMobileSessionTicket,
  consumeWechatBrowserSession: mocks.consumeWechatBrowserSession,
  consumeWebSessionTicket: mocks.consumeWebSessionTicket,
  issueMobileSessionTicket: mocks.issueMobileSessionTicket,
  issueWechatBrowserSession: mocks.issueWechatBrowserSession,
  issueWebSessionTicket: mocks.issueWebSessionTicket,
  rejectWechatBrowserSession: mocks.rejectWechatBrowserSession,
}));
vi.mock('../src/utils/app_user_auth.js', () => ({ requireAppUserId: mocks.requireAppUserId }));

import { accountAuthRoutes } from '../src/routes/account_auth.js';
import { checkRateLimit as realCheckRateLimit, RateLimitError } from '../src/utils/rate_limit.js';
import { DouyinMiniProgramError } from '../src/utils/douyin_miniprogram.js';
import { WechatMiniProgramError } from '../src/utils/wechat_miniprogram.js';

const account = {
  id: 42,
  wca_id: null,
  display_name: '',
  avatar_url: null,
};
const publicAccount = {
  uid: 42,
  wcaId: null,
  name: '',
  avatar: '',
  avatarSource: 'auto' as const,
  avatarPreset: null,
  isAdmin: false,
};
const token = 's'.repeat(20);
const ticket = 'A'.repeat(43);
const approval = 'B'.repeat(43);
const codeChallenge = 'C'.repeat(43);
const codeVerifier = 'V'.repeat(43);

describe('auth route wire contracts', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.getIp.mockReturnValue('127.0.0.1');
    mocks.signSession.mockReturnValue(token);
    mocks.publicUser.mockReturnValue(publicAccount);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('does not let the legacy create flag bypass first-time phone authorization', async () => {
    mocks.wechatMiniProgramConfigured.mockReturnValue(true);
    mocks.exchangeWechatMiniProgramCode.mockResolvedValue({
      openid: 'openid-1',
      unionid: 'unionid-1',
      sessionKey: 'session-key',
    });
    mocks.loginWithIdentity.mockResolvedValue({ user: account, isNew: true });

    const response = await accountAuthRoutes.request('/auth/wechat/miniprogram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'wx-code', create: true }),
    });

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: 'WECHAT_PHONE_REQUIRED' });
    expect(mocks.loginWithIdentity).not.toHaveBeenCalled();
    expect(mocks.signSession).not.toHaveBeenCalled();
  });

  it('starts, approves, and exchanges an iPhone browser login', async () => {
    mocks.wechatMiniProgramConfigured.mockReturnValue(true);
    mocks.issueWechatBrowserSession.mockResolvedValue({ ticket, approval, expiresIn: 300 });
    mocks.generateWechatMiniProgramUrlLink.mockResolvedValue('https://wxaurl.cn/example');

    const start = await accountAuthRoutes.request('/auth/wechat/browser-session/start', { method: 'POST' });
    expect(start.status).toBe(200);
    expect(await start.json()).toEqual({ ticket, urlLink: 'https://wxaurl.cn/example', expiresIn: 300 });
    expect(mocks.generateWechatMiniProgramUrlLink).toHaveBeenCalledWith(
      `browserLogin=${approval}`,
      expect.any(Number),
    );

    mocks.requireAppUserId.mockResolvedValue(42);
    mocks.approveWechatBrowserSession.mockResolvedValue(true);
    const approve = await accountAuthRoutes.request('/auth/wechat/browser-session/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approval, approved: true }),
    });
    expect(approve.status).toBe(200);
    expect(mocks.approveWechatBrowserSession).toHaveBeenCalledWith(approval, 42);

    mocks.consumeWechatBrowserSession.mockResolvedValue(42);
    mocks.getUserById.mockResolvedValue(account);
    const exchange = await accountAuthRoutes.request('/auth/wechat/browser-session/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket }),
    });
    expect(exchange.status).toBe(200);
    expect(await exchange.json()).toEqual({ token, user: publicAccount });
    expect(mocks.consumeWechatBrowserSession).toHaveBeenCalledWith(ticket);
  });

  it('does not create an account for an unlinked WeChat identity without explicit consent', async () => {
    mocks.wechatMiniProgramConfigured.mockReturnValue(true);
    mocks.exchangeWechatMiniProgramCode.mockResolvedValue({
      openid: 'openid-1',
      unionid: 'unionid-1',
      sessionKey: 'session-key',
    });
    mocks.findUserByIdentity.mockResolvedValue(null);

    const response = await accountAuthRoutes.request('/auth/wechat/miniprogram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'wx-code' }),
    });

    expect(response.status).toBe(409);
    expect(decodeWebSessionError(await response.json())).toEqual({
      code: 'WECHAT_PHONE_REQUIRED',
      message: 'authorize a phone number to continue, or link an existing account',
      error: 'authorize a phone number to continue, or link an existing account',
    });
    expect(mocks.loginWithIdentity).not.toHaveBeenCalled();
  });

  it('signs in an already-linked WeChat identity without a create flag', async () => {
    mocks.wechatMiniProgramConfigured.mockReturnValue(true);
    mocks.exchangeWechatMiniProgramCode.mockResolvedValue({
      openid: 'openid-1',
      unionid: 'unionid-1',
      sessionKey: 'session-key',
    });
    mocks.findUserByIdentity.mockResolvedValue(account);
    mocks.loginWithIdentity.mockResolvedValue({ user: account, isNew: false });

    const response = await accountAuthRoutes.request('/auth/wechat/miniprogram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'wx-code' }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ token, user: publicAccount, isNew: false });
    expect(mocks.loginWithIdentity).not.toHaveBeenCalled();
  });

  it('uses only Douyin openid in the existing identity and session flow', async () => {
    mocks.getDouyinMiniProgramCredentials.mockReturnValue({ appId: 'ttlegacy', secret: 'legacy-secret', legacy: true });
    mocks.exchangeDouyinMiniProgramCode.mockResolvedValue({ openid: 'douyin-openid-1' });
    mocks.loginWithIdentity.mockResolvedValue({ user: account, isNew: true });

    const response = await accountAuthRoutes.request('/auth/douyin/miniprogram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'douyin-code' }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ token, user: publicAccount, isNew: true });
    expect(mocks.loginWithIdentity).toHaveBeenCalledWith(
      'douyin',
      'douyin-openid-1',
      { name: '' },
      undefined,
      { createIfMissing: false },
    );
  });

  it('maps an expired Douyin code to the stable auth error envelope', async () => {
    mocks.getDouyinMiniProgramCredentials.mockReturnValue({ appId: 'ttlegacy', secret: 'legacy-secret', legacy: true });
    mocks.exchangeDouyinMiniProgramCode.mockRejectedValue(
      new DouyinMiniProgramError('invalid-code', 'expired code'),
    );

    const response = await accountAuthRoutes.request('/auth/douyin/miniprogram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'douyin-code' }),
    });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      code: 'INVALID_DOUYIN_CODE',
      message: 'invalid douyin code',
      error: 'invalid douyin code',
    });
  });

  it('returns a decodable short-lived ticket envelope', async () => {
    mocks.requireAppUserId.mockResolvedValue(42);
    mocks.issueWebSessionTicket.mockResolvedValue({ ticket, expiresIn: 90 });

    const response = await accountAuthRoutes.request('/auth/web-session/ticket', { method: 'POST' });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual({ ticket, expiresIn: 90 });
    expect(decodeWebSessionTicketEnvelope(body)).toEqual(body);
  });

  it('returns a decodable canonical session after consuming a ticket', async () => {
    mocks.consumeWebSessionTicket.mockResolvedValue(42);
    mocks.getUserById.mockResolvedValue(account);

    const response = await accountAuthRoutes.request('/auth/web-session/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket }),
    });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual({ token, user: publicAccount });
    expect(decodeWebSession(body)).toEqual(body);
    expect(mocks.consumeWebSessionTicket).toHaveBeenCalledWith(ticket);
  });

  it('does not issue an app ticket after the confirmed browser account changes', async () => {
    mocks.requireAppUserId.mockResolvedValue(42);
    const response = await accountAuthRoutes.request('/auth/mobile-session/ticket', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codeChallenge, expectedUid: 73 }),
    });
    expect(response.status).toBe(409);
    expect(mocks.issueMobileSessionTicket).not.toHaveBeenCalled();
  });

  it('issues a PKCE-bound mobile ticket from the canonical website session', async () => {
    mocks.requireAppUserId.mockResolvedValue(42);
    mocks.issueMobileSessionTicket.mockResolvedValue({ ticket, expiresIn: 90 });

    const response = await accountAuthRoutes.request('/auth/mobile-session/ticket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codeChallenge }),
    });

    expect(response.status).toBe(200);
    expect(decodeWebSessionTicketEnvelope(await response.json())).toEqual({ ticket, expiresIn: 90 });
    expect(mocks.issueMobileSessionTicket).toHaveBeenCalledWith(42, codeChallenge);
  });

  it('returns a canonical mobile session only after PKCE ticket consumption', async () => {
    mocks.consumeMobileSessionTicket.mockResolvedValue(42);
    mocks.getUserById.mockResolvedValue(account);

    const response = await accountAuthRoutes.request('/auth/mobile-session/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket, codeVerifier }),
    });

    expect(response.status).toBe(200);
    expect(decodeWebSession(await response.json())).toEqual({ token, user: publicAccount });
    expect(mocks.consumeMobileSessionTicket).toHaveBeenCalledWith(ticket, codeVerifier);
  });

  it('rejects malformed mobile challenges before issuing a ticket', async () => {
    mocks.requireAppUserId.mockResolvedValue(42);

    const response = await accountAuthRoutes.request('/auth/mobile-session/ticket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codeChallenge: 'short' }),
    });

    expect(response.status).toBe(400);
    expect(mocks.issueMobileSessionTicket).not.toHaveBeenCalled();
    expect(decodeWebSessionError(await response.json())?.code).toBe('INVALID_REQUEST');
  });

  it('returns a stable error for a rejected mobile ticket or verifier', async () => {
    mocks.consumeMobileSessionTicket.mockResolvedValue(null);

    const response = await accountAuthRoutes.request('/auth/mobile-session/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket, codeVerifier }),
    });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      code: 'INVALID_MOBILE_SESSION_TICKET',
      message: 'invalid mobile session ticket',
      error: 'invalid mobile session ticket',
    });
  });

  it('rejects an unknown Clawd preset before touching account storage', async () => {
    mocks.requireAppUserId.mockResolvedValue(42);

    const response = await accountAuthRoutes.request('/auth/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar: { kind: 'clawd', preset: 'invented' } }),
    });

    expect(response.status).toBe(400);
    expect(mocks.updateClawdAvatar).not.toHaveBeenCalled();
  });

  it('returns a refreshed canonical session after choosing a Clawd preset', async () => {
    mocks.query.mockResolvedValueOnce([{ entries: [] }]);
    const clawdUser = { ...account, avatar_source: 'clawd', avatar_preset: 'typing' };
    const clawdPublicAccount = {
      ...publicAccount,
      avatarSource: 'clawd' as const,
      avatarPreset: 'typing' as const,
    };
    mocks.requireAppUserId.mockResolvedValue(42);
    mocks.updateClawdAvatar.mockResolvedValue(clawdUser);
    mocks.publicUser.mockReturnValue(clawdPublicAccount);

    const response = await accountAuthRoutes.request('/auth/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar: { kind: 'clawd', preset: 'typing' } }),
    });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(decodeWebSession(body)).toEqual({ token, user: clawdPublicAccount });
    expect(mocks.updateClawdAvatar).toHaveBeenCalledWith(42, 'typing');
  });

  it.each(['rootbeast', 'clawd', 'calico', 'cloudling'])('saves a public %s avatar with a valid session', async petId => {
    const preset = ACCOUNT_AVATAR_PRESETS.find(p => p.petId === petId)!;
    mocks.requireAppUserId.mockResolvedValue(42);
    mocks.query.mockResolvedValueOnce([{ entries: [] }]);
    mocks.updateClawdAvatar.mockResolvedValue({ ...account, avatar_source: 'clawd', avatar_preset: preset.id });
    mocks.publicUser.mockReturnValue({ ...publicAccount, avatarSource: 'clawd', avatarPreset: preset.id });
    const response = await accountAuthRoutes.request('/auth/profile', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar: { kind: 'clawd', preset: preset.id } }),
    });
    expect(response.status).toBe(200);
    expect(decodeWebSession(await response.json())?.user.avatarPreset).toBe(preset.id);
    expect(mocks.updateClawdAvatar).toHaveBeenCalledWith(42, preset.id);
  });

  it('rejects a preset whose pet is no longer public', async () => {
    mocks.requireAppUserId.mockResolvedValue(42);
    mocks.query.mockResolvedValueOnce([{ entries: [{ id: 'clawd', locked: true, removed: false }] }]);
    const response = await accountAuthRoutes.request('/auth/profile', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar: { kind: 'clawd', preset: 'typing' } }),
    });
    expect(response.status).toBe(403);
    expect(mocks.updateClawdAvatar).not.toHaveBeenCalled();
  });

  it.each([null, 'clawd'])('returns the authenticated profile with selection %s without adding it to the session', async (deskPetSelection) => {
    const profile = {
      fullName: '张三',
      birthDate: '2000-02-29',
      gender: 'nonbinary',
      countryIso2: 'CN',
      regionCode: 'GD',
      cityName: 'Shenzhen',
      countrySource: 'self',
    };
    mocks.requireAppUserId.mockResolvedValue(42);
    mocks.getAccountBasicProfile.mockResolvedValue(profile);
    mocks.query.mockResolvedValueOnce([{ deskpet_selection: deskPetSelection }]);

    const response = await accountAuthRoutes.request('/auth/profile');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ profile, deskPetSelection, teacherSignature: { mode: 'name', organization: '' } });
    expect(mocks.getAccountBasicProfile).toHaveBeenCalledWith(42);
    expect(mocks.query).toHaveBeenCalledWith('SELECT deskpet_selection, teacher_signature_mode, teacher_signature_organization FROM app_users WHERE id = ?', [42]);
    expect(mocks.signSession).not.toHaveBeenCalled();
  });

  it('saves only the authenticated teacher signature with normalized public text', async () => {
    mocks.requireAppUserId.mockResolvedValue(42);
    mocks.query.mockResolvedValueOnce([{ id: 42 }]);
    const response = await accountAuthRoutes.request('/auth/profile', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expectedUid: 42, teacherSignature: { mode: 'both', organization: ' 魔方根 ' } }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, teacherSignature: { mode: 'both', organization: '魔方根' } });
    expect(mocks.query).toHaveBeenCalledWith(expect.stringContaining('WHERE id = ? AND merged_into_user_id IS NULL'), ['both', '魔方根', 42]);
    expect(mocks.signSession).not.toHaveBeenCalled();
  });

  it.each([
    [{ expectedUid: 43, teacherSignature: { mode: 'name', organization: '' } }, 409],
    [{ expectedUid: 42, teacherSignature: { mode: 'fake', organization: '' } }, 400],
    [{ expectedUid: 42, teacherSignature: { mode: 'name', organization: '' }, name: 'new' }, 400],
  ])('rejects stale accounts and invalid signature payloads', async (body, status) => {
    mocks.requireAppUserId.mockResolvedValue(42);
    const response = await accountAuthRoutes.request('/auth/profile', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    expect(response.status).toBe(status);
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('does not save a teacher signature on an unbound or merged account', async () => {
    mocks.requireAppUserId.mockResolvedValue(42);
    mocks.query.mockResolvedValueOnce([]);
    const response = await accountAuthRoutes.request('/auth/profile', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expectedUid: 42, teacherSignature: { mode: 'name', organization: '' } }),
    });
    expect(response.status).toBe(403);
  });

  it('normalizes and saves a complete basic profile action', async () => {
    const profile = {
      fullName: '张三',
      birthDate: '2000-02-29',
      gender: 'female',
      countryIso2: 'CN',
      regionCode: 'GD',
      cityName: 'Shenzhen',
      countrySource: 'self',
    };
    mocks.requireAppUserId.mockResolvedValue(42);
    mocks.updateAccountBasicProfile.mockResolvedValue(profile);

    const response = await accountAuthRoutes.request('/auth/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        basic: {
          fullName: '  张三  ',
          birthDate: '2000-02-29', gender: 'female', countryIso2: ' cn ',
          regionCode: ' gd ', cityName: '  Shenzhen  ',
        },
      }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, profile });
    expect(mocks.updateAccountBasicProfile).toHaveBeenCalledWith(42, {
      fullName: '张三',
      birthDate: '2000-02-29',
      gender: 'female',
      countryIso2: 'CN',
      regionCode: 'GD',
      cityName: 'Shenzhen',
    });
  });

  it('rejects an invalid private full name before storage', async () => {
    mocks.requireAppUserId.mockResolvedValue(42);

    const response = await accountAuthRoutes.request('/auth/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        basic: { fullName: '\u202Eabc', birthDate: null, gender: null, countryIso2: null, regionCode: null, cityName: null },
      }),
    });

    expect(response.status).toBe(400);
    expect(mocks.updateAccountBasicProfile).not.toHaveBeenCalled();
  });

  it('rejects an impossible or future birth date before storage', async () => {
    mocks.requireAppUserId.mockResolvedValue(42);

    const response = await accountAuthRoutes.request('/auth/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        basic: { birthDate: '2099-02-29', gender: null, countryIso2: null, regionCode: null, cityName: null },
      }),
    });

    expect(response.status).toBe(400);
    expect(mocks.updateAccountBasicProfile).not.toHaveBeenCalled();
  });

  it('returns a stable compatible WeChat configuration error', async () => {
    mocks.wechatMiniProgramConfigured.mockReturnValue(false);

    const response = await accountAuthRoutes.request('/auth/wechat/miniprogram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'wx-code' }),
    });

    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body).toEqual({
      code: 'WECHAT_NOT_CONFIGURED',
      message: 'wechat miniprogram not configured',
      error: 'wechat miniprogram not configured',
    });
    expect(decodeWebSessionError(body)).toEqual(body);
  });

  it.each([
    {
      label: 'an invalid request body',
      arrange: () => undefined,
      requestBody: '{',
      status: 400,
      code: 'INVALID_REQUEST',
      message: 'invalid code',
    },
    {
      label: 'an expired WeChat code',
      arrange: () => {
        mocks.exchangeWechatMiniProgramCode.mockRejectedValue(
          new WechatMiniProgramError('invalid-code', 'expired code'),
        );
      },
      requestBody: JSON.stringify({ code: 'wx-code' }),
      status: 401,
      code: 'INVALID_WECHAT_CODE',
      message: 'invalid wechat code',
    },
    {
      label: 'an upstream WeChat rate limit',
      arrange: () => {
        mocks.exchangeWechatMiniProgramCode.mockRejectedValue(
          new WechatMiniProgramError('rate-limited', 'upstream rate limit'),
        );
      },
      requestBody: JSON.stringify({ code: 'wx-code' }),
      status: 429,
      code: 'RATE_LIMITED',
      message: 'wechat login rate limited',
    },
    {
      label: 'a WeChat blocked user',
      arrange: () => {
        mocks.exchangeWechatMiniProgramCode.mockRejectedValue(
          new WechatMiniProgramError('blocked-user', 'blocked user'),
        );
      },
      requestBody: JSON.stringify({ code: 'wx-code' }),
      status: 403,
      code: 'ACCOUNT_BLOCKED',
      message: 'wechat login blocked',
    },
    {
      label: 'an unusable WeChat response',
      arrange: () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        mocks.exchangeWechatMiniProgramCode.mockRejectedValue(
          new WechatMiniProgramError('invalid-response', 'invalid response'),
        );
      },
      requestBody: JSON.stringify({ code: 'wx-code' }),
      status: 502,
      code: 'WECHAT_UNAVAILABLE',
      message: 'wechat service unavailable',
    },
    {
      label: 'a WeChat account without UnionID',
      arrange: () => {
        mocks.exchangeWechatMiniProgramCode.mockResolvedValue({
          openid: 'openid-1',
          unionid: null,
        });
      },
      requestBody: JSON.stringify({ code: 'wx-code' }),
      status: 409,
      code: 'WECHAT_UNIONID_REQUIRED',
      message: 'wechat unionid required',
    },
  ])('returns a stable compatible error for $label', async ({
    arrange,
    requestBody,
    status,
    code,
    message,
  }) => {
    mocks.wechatMiniProgramConfigured.mockReturnValue(true);
    arrange();

    const response = await accountAuthRoutes.request('/auth/wechat/miniprogram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: requestBody,
    });

    expect(response.status).toBe(status);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const body = await response.json();
    expect(body).toEqual({ code, message, error: message });
    expect(decodeWebSessionError(body)).toEqual(body);
  });

  it('returns a stable compatible error when a web session ticket requires authentication', async () => {
    mocks.requireAppUserId.mockRejectedValue(new Error('Authentication required'));

    const response = await accountAuthRoutes.request('/auth/web-session/ticket', { method: 'POST' });

    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body).toEqual({
      code: 'UNAUTHENTICATED',
      message: 'Authentication required',
      error: 'Authentication required',
    });
    expect(decodeWebSessionError(body)).toEqual(body);
  });

  it('returns a stable compatible error for an invalid web session ticket', async () => {
    mocks.consumeWebSessionTicket.mockResolvedValue(null);

    const response = await accountAuthRoutes.request('/auth/web-session/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket: 'invalid' }),
    });

    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body).toEqual({
      code: 'INVALID_WEB_SESSION_TICKET',
      message: 'invalid web session ticket',
      error: 'invalid web session ticket',
    });
    expect(decodeWebSessionError(body)).toEqual(body);
  });

  it.each([
    {
      label: 'a suspended ticket applicant',
      path: '/auth/web-session/ticket',
      requestBody: undefined,
      arrange: () => {
        mocks.requireAppUserId.mockRejectedValue(new Error('Your account has been suspended'));
      },
      status: 403,
      code: 'ACCOUNT_BLOCKED',
      message: 'Your account has been suspended',
    },
    {
      label: 'a consumed ticket whose account no longer exists',
      path: '/auth/web-session/exchange',
      requestBody: JSON.stringify({ ticket }),
      arrange: () => {
        mocks.consumeWebSessionTicket.mockResolvedValue(42);
        mocks.getUserById.mockResolvedValue(null);
      },
      status: 401,
      code: 'INVALID_WEB_SESSION_TICKET',
      message: 'invalid web session ticket',
    },
  ])('returns a stable compatible error for $label', async ({
    arrange,
    path,
    requestBody,
    status,
    code,
    message,
  }) => {
    arrange();
    const init: RequestInit = { method: 'POST' };
    if (requestBody !== undefined) {
      init.headers = { 'Content-Type': 'application/json' };
      init.body = requestBody;
    }

    const response = await accountAuthRoutes.request(path, init);

    expect(response.status).toBe(status);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const body = await response.json();
    expect(body).toEqual({ code, message, error: message });
    expect(decodeWebSessionError(body)).toEqual(body);
  });

  it('retains Retry-After on stable rate-limit errors', async () => {
    mocks.checkRateLimit.mockImplementation(() => { throw new Error('Rate limit exceeded'); });

    const response = await accountAuthRoutes.request('/auth/web-session/exchange', { method: 'POST' });

    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('5');
    expect(await response.json()).toEqual({
      code: 'RATE_LIMITED',
      message: 'Rate limit exceeded',
      error: 'Rate limit exceeded',
    });
  });

  it('keeps 40 users behind one IP independent of exhausted business quotas', async () => {
    mocks.getIp.mockReturnValue('shared-network');
    mocks.checkRateLimit.mockImplementation(realCheckRateLimit);
    mocks.issueWebSessionTicket.mockResolvedValue({ ticket, expiresIn: 90 });
    mocks.getUserById.mockImplementation(async (uid: number) => ({ ...account, id: uid }));
    mocks.publicUser.mockImplementation((user: typeof account) => ({ ...publicAccount, uid: user.id }));
    for (let i = 0; i < 30; i++) realCheckRateLimit('shared-network');
    expect(() => realCheckRateLimit('shared-network')).toThrow(RateLimitError);
    for (let uid = 100; uid < 140; uid++) {
      mocks.requireAppUserId.mockResolvedValue(uid);
      mocks.consumeWebSessionTicket.mockResolvedValue(uid);
      expect((await accountAuthRoutes.request('/auth/web-session/ticket', { method: 'POST' })).status).toBe(200);
      expect((await accountAuthRoutes.request('/auth/web-session/exchange', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ticket }),
      })).status).toBe(200);
    }
    // Login cannot consume or reset the pre-existing business quota either.
    expect(() => realCheckRateLimit('shared-network')).toThrow(RateLimitError);
  });

  it('limits one authenticated account across IPs without blocking another user or redemption', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2030-01-01T00:00:00Z'));
    mocks.getIp.mockReturnValue('account-network-a');
    mocks.checkRateLimit.mockImplementation(realCheckRateLimit);
    mocks.requireAppUserId.mockResolvedValue(900);
    mocks.issueWebSessionTicket.mockResolvedValue({ ticket, expiresIn: 90 });
    for (let i = 0; i < 60; i++) {
      expect((await accountAuthRoutes.request('/auth/web-session/ticket', { method: 'POST' })).status).toBe(200);
    }
    vi.setSystemTime(new Date('2030-01-01T00:00:05Z'));
    mocks.getIp.mockReturnValue('account-network-b');
    const limited = await accountAuthRoutes.request('/auth/web-session/ticket', { method: 'POST' });
    expect(limited.status).toBe(429);
    expect(limited.headers.get('Retry-After')).toBe('55');
    expect(mocks.issueWebSessionTicket).toHaveBeenCalledTimes(60);
    mocks.requireAppUserId.mockResolvedValue(901);
    expect((await accountAuthRoutes.request('/auth/web-session/ticket', { method: 'POST' })).status).toBe(200);
    mocks.consumeWebSessionTicket.mockResolvedValue(900);
    mocks.getUserById.mockResolvedValue(account);
    expect((await accountAuthRoutes.request('/auth/web-session/exchange', {
      method: 'POST', body: JSON.stringify({ ticket }),
    })).status).toBe(200);
    vi.setSystemTime(new Date('2030-01-01T00:01:00Z'));
    mocks.requireAppUserId.mockResolvedValue(900);
    expect((await accountAuthRoutes.request('/auth/web-session/ticket', { method: 'POST' })).status).toBe(200);
  });

  it.each(['ticket', 'exchange'])('retains the independent IP ceiling before %s work', async (action) => {
    const ip = `ceiling-${action}`;
    mocks.getIp.mockReturnValue(ip);
    mocks.checkRateLimit.mockImplementation(realCheckRateLimit);
    for (let i = 0; i < 600; i++) realCheckRateLimit(ip, { bucket: `web-session-${action}-ip`, max: 600 });
    const response = await accountAuthRoutes.request(`/auth/web-session/${action}`, { method: 'POST' });
    expect(response.status).toBe(429);
    expect(mocks.requireAppUserId).not.toHaveBeenCalled();
    expect(mocks.consumeWebSessionTicket).not.toHaveBeenCalled();
    expect(mocks.issueWebSessionTicket).not.toHaveBeenCalled();
  });
});
