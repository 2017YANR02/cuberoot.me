import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import type { Fixture } from './auth-clients.mts';
import type { InstalledAuthClient } from '../packages/app-ui/src/auth/installed-auth.ts';

export const methods = ['email', 'phone', 'apple', 'google', 'wechat', 'douyin', 'wca', 'alipay'] as const;
export type Method = typeof methods[number];
export const address = 'journey@example.com';
export const phone = '13800000001';
export const pin = () => randomBytes(32).toString('base64url');
export type Session = NonNullable<Awaited<ReturnType<InstalledAuthClient['restore']>>>;
type AccountSession = { token: string; user: {uid?: number; wcaId: string | null} };

export class Expectation extends Error {}
export class Scenario {
  readonly fixture: Fixture;
  readonly trace: string[] = [];
  constructor(fixture: Fixture) { this.fixture = fixture; }
  get sql() { return this.fixture.sql; }
  get provider() { return this.fixture.providers!; }
  step(label: string) { this.trace.push(label); }

  // Report only the operation name and status. Never serialize HTTP payloads, keys or assertions.
  async request(path: string, body?: object, session?: Pick<Session,'token'>, expected: number | number[] = 200) {
    const res = await fetch('https://auth.invalid/v1/' + (path.startsWith('timer/') || path === 'membership/me' ? path : 'auth/' + path), {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...(session && { Authorization: 'Bearer ' + session.token }) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (![expected].flat().includes(res.status)) {
      const detail = res.status === 500 ? (await res.json()).diagnostic : null;
      throw new Expectation(path.split('?')[0] + ' 预期 HTTP ' + expected + '，实际 ' + res.status + (detail ? '，' + detail : ''));
    }
    return res.json();
  }

  async otp(kind: 'phone' | 'email', target: string, session?: Session, purpose?: string) {
    const body = { [kind]: target, purpose };
    await this.request((session ? 'link/' : '') + kind + '/send', body, session);
    return { ...body, code: this.fixture.code(target) };
  }
  async social(provider: 'wechat' | 'douyin' | 'alipay', subject: string, allied?: string | null, session?: Session) {
    const intent = session ? 'link' : 'login';
    const { url } = await this.request('social/authorize?provider=' + provider + '&intent=' + intent, undefined, session);
    const state = new URL(url).searchParams.get('state');
    assert.ok(state);
    return { state, code: this.provider.code(provider, subject, allied) };
  }
  async proof(method: Method, actor = 1) {
    const sub = method + '-' + actor;
    switch (method) {
      case 'email': case 'phone': {
        const target = method === 'email' ? (actor === 1 ? address : 'second@example.com') : (actor === 1 ? phone : '13800000002');
        const body = await this.otp(method, target);
        return { path: method + '/verify', body };
      }
      case 'wca':
        return { path: 'exchange', body: { accessToken: this.provider.code('wca', '2020TEST0' + actor) } };
      case 'google':
        return { path: 'google', body: { assertion: this.provider.google(sub, address) } };
      case 'apple': {
        const codeVerifier = pin();
        const challenge = createHash('sha256').update(codeVerifier).digest('base64url');
        const { state } = await this.request('apple/authorize?codeChallenge=' + challenge);
        const { code } = this.provider.apple(sub, state.split('.')[0], false);
        return { path: 'apple', body: { code, state, codeVerifier } };
      }
      default:
        return { path: 'social/' + method, body: await this.social(method, sub, method === 'douyin' ? 'group-' + actor : undefined) };
    }
  }
  async pending(method: Method, actor = 1): Promise<string> {
    const { path, body } = await this.proof(method, actor);
    const result = await this.request(path, body, undefined, 409);
    assert.equal(result.code, 'ACCOUNT_CHOICE_REQUIRED');
    assert.ok(result.pending?.ticket && !result.token);
    return result.pending.ticket;
  }
  async create(method: Method, actor = 1): Promise<Session> {
    this.step(method + ' 验证后明确创建');
    const before = await this.fixture.users();
    const ticket = await this.pending(method, actor);
    assert.deepEqual(await this.fixture.users(), before);
    const session = await this.request('identity/complete', { ticket, action: 'create', acceptedPolicies: true });
    assert.ok(session.isNew && session.user.uid && session.token);
    assert.deepEqual(await this.fixture.users(), [...before, session.user.uid]);
    return session;
  }
  async login(method: Method, uid: number, actor = 1): Promise<Session> {
    this.step(method + ' 再登录');
    const { path, body } = await this.proof(method, actor);
    const result = await this.request(path, body);
    if (method !== 'wca') assert.equal(result.isNew, false);
    await this.same(result, uid);
    return result;
  }
  async same(session: Session, uid: number) {
    assert.ok(session?.token && uid);
    assert.equal(session.user.uid, uid);
    assert.equal((await this.request('me', undefined, session)).user.uid, uid);
  }
  async link(method: Method, account: Session, actor = 1) {
    this.step(method + ' 核对旧号后绑定');
    const ticket = await this.pending(method, actor);
    const linked = await this.request('identity/complete', { action: 'link', ticket, expectedUid: account.user.uid }, account);
    assert.equal(linked.isNew, false);
    await this.same(linked, account.user.uid);
  }
  async owners(uid: number) {
    const rows = await this.sql`SELECT DISTINCT provider FROM auth_identities WHERE user_id = ${uid} ORDER BY provider`;
    return rows.map(r => String(r.provider));
  }
  async sync(account: AccountSession, write = false) {
    const entry = {
      solve: { id: 'fixture-solve', timeMs: 12345, ts: 1740000000000, scramble: 'R U', event: '333', penalty: 'ok' },
      session: { id: 'fixture-session', name: 'Fixture', createdTs: 1740000000000, event: '333' },
    };
    const result = await this.request('timer/sync', {
      uid: account.user.uid, entries: write ? [entry] : [], cursor: '0',
    }, account);
    return result.entries.map((item: typeof entry) => [item.solve.id, item.solve.timeMs]);
  }
  async marker(account: Session) {
    assert.deepEqual(await this.sync(account, true), [['fixture-solve', 12345]]);
    await this.request('timer/backup', { blob: 'fixture-snapshot', solveCount: 1 }, account);
    await this.sql`INSERT INTO memberships(wca_id,plan_slug) VALUES (${account.user.wcaId || 'u'+account.user.uid},'test')`;
    await this.verifyMarker(account);
  }
  async verifyMarker(account: AccountSession) {
    const key = account.user.wcaId || 'u'+account.user.uid;
    this.step('从新会话读取计时增量、云备份和会员归属');
    const times = await this.sync(account);
    const { blob } = await this.request('timer/backup', undefined, account);
    const member = await this.request('membership/me',undefined,account);
    const members = await this.sql`SELECT wca_id FROM memberships WHERE plan_slug='test'`;
    const missing = [
      JSON.stringify(times) !== JSON.stringify([['fixture-solve', 12345]]) && '计时增量',
      blob !== 'fixture-snapshot' && '云备份',
      (!member.isMember || members.length !== 1 || members[0].wca_id !== key) && '会员归属',
    ].filter(Boolean);
    if (missing.length) {
      const [old] = await this.sql`SELECT wca_id FROM timer_sync
        JOIN timer_backups USING (wca_id) JOIN memberships USING (wca_id) WHERE solve_id='fixture-solve'`;
      const retained = old && old.wca_id !== key ? '，三项记录仍在原归属键下' : '';
      throw new Expectation('新会话未找到原有' + missing.join('、') + retained);
    }
  }
}
