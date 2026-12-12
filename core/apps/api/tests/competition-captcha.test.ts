import { afterEach, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { CompetitionCaptchaStore, renderCompetitionCaptcha, issueCompetitionCaptcha, submitCompetitionCaptcha } from '../src/utils/competition_captcha';
import { verifyCompetitionProof, COMPETITION_ACCESS_COOKIE } from '@cuberoot/shared/competition-access';
const secret = 'test-only-secret-with-more-than-32-characters';
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
it('distinguishes incorrect, expired, exhausted, changed-browser and invalid challenges', () => {
  const store = new CompetitionCaptchaStore();
  const a = store.issue('a', 1000)!;
  expect(store.consume(a.id, a.answer, 'b', 1001)).toEqual({ code: 'captcha_browser_changed' });
  expect(store.consume(a.id, 'WRONG', 'a', 1002)).toEqual({ code: 'captcha_incorrect', attemptsRemaining: 2 });
  expect(store.consume(a.id, 'WRONG', 'a', 1003)).toEqual({ code: 'captcha_incorrect', attemptsRemaining: 1 });
  expect(store.consume(a.id, 'WRONG', 'a', 1004)).toEqual({ code: 'captcha_attempts_exhausted' });
  expect(store.consume(a.id, a.answer, 'a', 1005)).toEqual({ code: 'captcha_attempts_exhausted' });
  const b = store.issue('a', 1000)!;
  expect(store.consume(b.id, ' ' + b.answer.toLowerCase() + ' ', 'a', 120999)).toEqual({ code: 'ok' });
  expect(store.consume(b.id, b.answer, 'a', 121000)).toEqual({ code: 'captcha_invalid' });
  const c = store.issue('a', 1000)!;
  store.allow('verify:a', 10, 121000); // The HTTP endpoint sweeps before consume.
  expect(store.consume(c.id, c.answer, 'a', 121000)).toEqual({ code: 'captcha_expired' });
  store.allow('verify:a', 10, 241000);
  expect(store.consume(c.id, c.answer, 'a', 241000)).toEqual({ code: 'captcha_invalid' });
  expect(new CompetitionCaptchaStore().consume(c.id, c.answer, 'a', 1001)).toEqual({ code: 'captcha_invalid' });
  for (let i = 0; i < 6; i++) expect(store.allow('ip', 6, 300000)).toBe(true);
  expect(store.allow('ip', 6, 300001)).toBe(false);
  expect(store.allow('ip', 6, 360000)).toBe(true);
});
it('renders glyph outlines without exposing answer text', () => {
  const image = renderCompetitionCaptcha('ABC234');
  expect(image).toContain('<path');
  expect(image).not.toContain('<text');
  expect(image).not.toContain('ABC234');
});
it.each([false, true])('HTTP verification preserves one-use validation and cookie policy (embedded=%s)', async embedded => {
  vi.stubEnv('COMPETITION_ACCESS_SECRET', secret);
  const app = new Hono();
  app.get('/challenge', issueCompetitionCaptcha); app.post('/verify', submitCompetitionCaptcha);
  const consumed = vi.spyOn(CompetitionCaptchaStore.prototype, 'consume');
  const issued = vi.spyOn(CompetitionCaptchaStore.prototype, 'issue');
  const headers = { 'user-agent': 'test-browser', origin: 'https://cuberoot.me', 'content-type': 'application/json' };
  const response = await app.request('/challenge', { headers });
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(Object.keys(body).sort()).toEqual(['expiresIn', 'id', 'image']);
  const answer = issued.mock.results[0].value.answer;
  const submit = (value: string, origin = headers.origin) => app.request('/verify', { method: 'POST', headers: { ...headers, origin }, body: JSON.stringify({ id: body.id, answer: value, embedded }) });
  expect((await submit(answer, 'https://evil.example')).status).toBe(403);
  expect(consumed).not.toHaveBeenCalled();
  const wrong = await submit('WRONG');
  expect(wrong.status).toBe(400);
  expect(await wrong.json()).toEqual({ code: 'captcha_incorrect', attemptsRemaining: 2 });
  expect(wrong.headers.get('set-cookie')).toBeNull();
  const good = await submit(answer);
  expect(good.status).toBe(200);
  const cookie = good.headers.get('set-cookie')!;
  expect(cookie).toContain(embedded ? 'HttpOnly; Secure; SameSite=None; Partitioned' : 'HttpOnly; Secure; SameSite=Lax');
  if (!embedded) expect(cookie).not.toContain('Partitioned');
  expect(cookie).toContain('Max-Age=604800');
  expect(await good.json()).toEqual({ expiresIn: 604800 });
  const proof = cookie.split(';')[0].slice(COMPETITION_ACCESS_COOKIE.length + 1);
  expect(await verifyCompetitionProof(secret, proof, 'browser', 'test-browser')).toBe(true);
  expect(await verifyCompetitionProof(secret, proof, 'browser', 'another-browser')).toBe(false);
  expect((await submit(answer)).status).toBe(400);
});

it('uses the same temporary rollout lifetime for the cookie and signed proof', async () => {
  vi.stubEnv('COMPETITION_ACCESS_SECRET', secret); vi.stubEnv('COMPETITION_ACCESS_ISSUE_TTL_SECONDS', '1800');
  const app = new Hono(); app.get('/challenge', issueCompetitionCaptcha); app.post('/verify', submitCompetitionCaptcha);
  const issued = vi.spyOn(CompetitionCaptchaStore.prototype, 'issue');
  const headers = { 'user-agent': 'rollout-test-browser', origin: 'https://cuberoot.me', 'content-type': 'application/json' };
  const body = await (await app.request('/challenge', { headers })).json();
  const response = await app.request('/verify', { method: 'POST', headers, body: JSON.stringify({ id: body.id, answer: issued.mock.results[0].value.answer }) });
  expect(response.status).toBe(200); expect(await response.json()).toEqual({ expiresIn: 1800 });
  const cookie = response.headers.get('set-cookie'); expect(cookie).toContain('Max-Age=1800');
  const proof = cookie.split(';')[0].slice(COMPETITION_ACCESS_COOKIE.length + 1);
  expect(await verifyCompetitionProof(secret, proof, 'browser', headers['user-agent'], Date.now() + 1800_000)).toBe(false);
});

it.each(['captcha_expired', 'captcha_invalid', 'captcha_browser_changed', 'captcha_attempts_exhausted'] as const)('HTTP preserves %s without issuing access', async code => {
  vi.stubEnv('COMPETITION_ACCESS_SECRET', secret);
  vi.spyOn(CompetitionCaptchaStore.prototype, 'allow').mockReturnValue(true);
  vi.spyOn(CompetitionCaptchaStore.prototype, 'consume').mockReturnValue({ code });
  const app = new Hono(); app.post('/verify', submitCompetitionCaptcha);
  const response = await app.request('/verify', { method: 'POST', headers: { origin: 'https://cuberoot.me', 'content-type': 'application/json' }, body: JSON.stringify({ id: 'a'.repeat(48), answer: 'ABC234' }) });
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ code });
  expect(response.headers.get('set-cookie')).toBeNull();
});

function turnstileFixture() {
  vi.stubEnv('COMPETITION_ACCESS_SECRET', secret);
  vi.stubEnv('TURNSTILE_SITE_KEY', 'public-key');
  vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-private-key');
  vi.spyOn(CompetitionCaptchaStore.prototype, 'allow').mockReturnValue(true);
  const siteverify = vi.fn();
  vi.stubGlobal('fetch', siteverify);
  const app = new Hono();
  app.get('/challenge', issueCompetitionCaptcha);
  app.post('/verify', submitCompetitionCaptcha);
  const headers = { origin: 'https://cuberoot.me', 'user-agent': 'browser', 'content-type': 'application/json' };
  const issue = async (query = '?v=2') => (await app.request('/challenge' + query, { headers })).json();
  const submit = (id: string, token = 'token', ua = 'browser') => app.request('/verify', {
    method: 'POST', headers: { ...headers, 'user-agent': ua }, body: JSON.stringify({ id, turnstileToken: token }),
  });
  return { siteverify, issue, submit };
}

it('offers Turnstile only to updated clients with both keys and keeps the image fallback', async () => {
  const { issue } = turnstileFixture();
  expect(await issue('')).toHaveProperty('image');
  vi.stubEnv('TURNSTILE_SECRET_KEY', '');
  expect(await issue()).toHaveProperty('image');
  vi.stubEnv('TURNSTILE_SECRET_KEY', '1x0000000000000000000000000000000AA');
  expect(await issue()).toHaveProperty('image');
});

it('binds a Turnstile challenge to one browser and consumes it before Siteverify returns', async () => {
  const { issue, submit, siteverify } = turnstileFixture();
  const challenge = await issue();
  expect(challenge).toEqual({ id: expect.any(String), sitekey: 'public-key', action: 'competition_access', expiresIn: 300 });
  const { id, action } = challenge;
  expect((await submit(id, 'token', 'other')).status).toBe(400);
  expect((await submit(id, 'x'.repeat(2049))).status).toBe(400);
  expect(siteverify).not.toHaveBeenCalled();
  siteverify.mockResolvedValueOnce(Response.json({ success: true, hostname: 'cuberoot.me', action, cdata: id }));
  const responses = await Promise.all([submit(id, 'x'.repeat(2048)), submit(id, 'x'.repeat(2048))]);
  expect(responses.map(r => r.status).sort()).toEqual([200, 400]);
  expect(siteverify).toHaveBeenCalledTimes(1);
  const [url, init] = siteverify.mock.calls[0];
  expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
  expect(init.body.get('secret')).toBe('test-private-key');
  expect(init.body.get('response')).toBe('x'.repeat(2048));
  const cookie = responses.find(r => r.ok)!.headers.get('set-cookie')!;
  expect(cookie).toContain('HttpOnly; Secure; SameSite=Lax');
  expect(await verifyCompetitionProof(secret, cookie.split(';')[0].slice(COMPETITION_ACCESS_COOKIE.length + 1), 'browser', 'browser')).toBe(true);
});

it('never issues a cookie on provider errors or mismatched challenge data', async () => {
  const { issue, submit, siteverify } = turnstileFixture();
  for (const mismatch of [{ success: false }, { hostname: 'dev.cuberoot.me' }, { action: 'other' }, { cdata: 'other' }, null]) {
    const { id, action } = await issue();
    if (mismatch) siteverify.mockResolvedValueOnce(Response.json({ success: true, action, hostname: 'cuberoot.me', cdata: id, ...mismatch }));
    else siteverify.mockRejectedValueOnce(new Error('timeout'));
    const response = await submit(id);
    expect(response.status).toBe(mismatch ? 400 : 503);
    expect(response.headers.has('set-cookie')).toBe(false);
  }
});
