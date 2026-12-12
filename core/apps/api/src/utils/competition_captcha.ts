import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import * as opentype from 'opentype.js';
import type { Context } from 'hono';
import { getConnInfo } from '@hono/node-server/conninfo';
import { DEV_PREVIEW_HOSTS } from '@cuberoot/shared/dev-preview';
import { COMPETITION_ACCESS_COOKIE, COMPETITION_ACCESS_TTL, createCompetitionProof } from '@cuberoot/shared/competition-access';
import monoTtf from '../platform/card-assets/jetbrains-mono-500.ttf?inline';

const TTL = 120_000;
const TURNSTILE_TTL = 300_000;
const TURNSTILE_ACTION = 'competition_access';
const TURNSTILE_HOSTS = new Set(['cuberoot.me', 'www.cuberoot.me', 'next.cuberoot.me', ...DEV_PREVIEW_HOSTS]);
export const VERIFICATION_BODY_LIMIT = 3072;
const MAX_CHALLENGES = 5000;
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const digest = (value: string) => createHash('sha256').update(value).digest();
interface Challenge { answer: Buffer; browser: string; expires: number; attempts: number }
type CaptchaResult = { code: 'ok' | 'captcha_expired' | 'captcha_invalid' | 'captcha_browser_changed' | 'captcha_attempts_exhausted' }
  | { code: 'captcha_incorrect'; attemptsRemaining: number };

/** Single API process owns one-use challenges. Restart expires outstanding images. */
export class CompetitionCaptchaStore {
  private challenges = new Map<string, Challenge>();
  private turnstile = new Map<string, { browser: string; expires: number }>();
  private limits = new Map<string, { expires: number; count: number }>();
  private sweep(now: number) {
    // Keep a bounded, short grace period so submission can identify expiry even
    // after allow() sweeps. MAX_CHALLENGES still bounds all retained records.
    for (const [key, item] of this.challenges) if (item.expires + TTL <= now) this.challenges.delete(key);
    for (const [key, item] of this.turnstile) if (item.expires <= now) this.turnstile.delete(key);
    for (const [key, item] of this.limits) if (item.expires <= now) this.limits.delete(key);
  }
  issueTurnstile(browser: string, now = Date.now()) {
    if (this.turnstile.size >= MAX_CHALLENGES) return null;
    const id = randomBytes(24).toString('hex');
    this.turnstile.set(id, { browser, expires: now + TURNSTILE_TTL });
    return id;
  }
  consumeTurnstile(id: string, browser: string, now = Date.now()) {
    const item = this.turnstile.get(id);
    if (!item || item.browser !== browser || item.expires <= now) return false;
    // Reserve once before awaiting Siteverify, including concurrent retries.
    return this.turnstile.delete(id);
  }
  allow(key: string, max: number, now = Date.now()) {
    this.sweep(now);
    let item = this.limits.get(key);
    if (!item) {
      if (this.limits.size >= 10_000) return false;
      item = { expires: now + 60_000, count: 0 }; this.limits.set(key, item);
    }
    return ++item.count <= max;
  }
  issue(browser: string, now = Date.now()) {
    this.sweep(now);
    if (this.challenges.size >= MAX_CHALLENGES) return null;
    const id = randomBytes(24).toString('hex');
    const answer = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('');
    this.challenges.set(id, { answer: digest(answer), browser, expires: now + TTL, attempts: 0 });
    return { id, answer }; // Answer goes only to the image renderer, never the response JSON.
  }
  consume(id: string, answer: string, browser: string, now = Date.now()): CaptchaResult {
    const item = this.challenges.get(id);
    if (!item) return { code: 'captcha_invalid' };
    if (item.browser !== browser) return { code: 'captcha_browser_changed' };
    if (item.expires <= now) return { code: 'captcha_expired' };
    if (item.attempts >= 3) return { code: 'captcha_attempts_exhausted' };
    item.attempts++;
    const correct = timingSafeEqual(item.answer, digest(answer.trim().toUpperCase()));
    if (correct) { this.challenges.delete(id); return { code: 'ok' }; }
    if (item.attempts >= 3) return { code: 'captcha_attempts_exhausted' };
    return { code: 'captcha_incorrect', attemptsRemaining: 3 - item.attempts };
  }
}
const store = new CompetitionCaptchaStore();
let font: opentype.Font | undefined;
export function renderCompetitionCaptcha(answer: string) {
  if (!font) {
    const bytes = Buffer.from(monoTtf.slice(monoTtf.indexOf(',') + 1), 'base64');
    font = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  }
  // Outlines, never <text>, metadata or an answer embedded in the image source.
  // Fixed high-contrast image ink/paper are intentional, independent of page theme.
  const paths = [...answer].map((letter, i) => {
    const x = 18 + i * 35; const y = randomInt(47, 59);
    return `<path transform="rotate(${randomInt(-18, 19)} ${x + 12} 38)" d="${font!.getPath(letter, x, y, randomInt(37, 45)).toPathData(2)}"/>`;
  }).join('');
  const noise = Array.from({ length: 5 }, () => `<path d="M0 ${randomInt(10, 65)} Q120 ${randomInt(0, 76)} 240 ${randomInt(10, 65)}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="76" viewBox="0 0 240 76"><rect width="240" height="76" fill="white"/><g fill="navy">${paths}</g><g fill="none" stroke="slategray" stroke-width="1" opacity="0.5">${noise}</g></svg>`;
}
function identity(c: Context) {
  let peer = 'unknown';
  try { peer = getConnInfo(c).remote.address ?? peer; } catch { /* test request */ }
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer);
  const ip = local ? c.req.header('x-real-ip') ?? peer : peer;
  return { ip, browser: digest(ip + '\n' + (c.req.header('user-agent') ?? '')).toString('hex') };
}
function ready(c: Context) {
  c.header('Cache-Control', 'private, no-store');
  return (process.env.COMPETITION_ACCESS_SECRET?.length ?? 0) >= 32;
}
function turnstileConfig() {
  const sitekey = process.env.TURNSTILE_SITE_KEY?.trim();
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  // Never accept Cloudflare's public dummy credentials for signed access.
  if (!sitekey || !secret || /^[123]x0{10}/.test(sitekey) || /^[123]x0{10}/.test(secret)) return null;
  return { sitekey, secret };
}
async function verifyTurnstile(secret: string, token: string, id: string, origin: string) {
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
      body: new URLSearchParams({ secret, response: token }),
    });
    if (!response.ok) return 'unavailable';
    const result = await response.json();
    if (result?.success !== true || result.hostname !== new URL(origin).hostname
      || result.action !== TURNSTILE_ACTION || result.cdata !== id
      || result.metadata?.result_with_testing_key) return 'invalid';
    return 'ok';
  } catch { return 'unavailable'; }
}
export function issueCompetitionCaptcha(c: Context) {
  if (!ready(c)) return c.json({ code: 'verification_unavailable' }, 503);
  const { ip, browser } = identity(c);
  // Old clients and explicit image fallbacks retain the original response.
  const config = c.req.query('v') === '2' ? turnstileConfig() : null;
  if (config && store.allow('turnstile:' + ip, 6)) {
    const id = store.issueTurnstile(browser);
    if (id) return c.json({ id, sitekey: config.sitekey, action: TURNSTILE_ACTION, expiresIn: TURNSTILE_TTL / 1000 });
  }
  if (!store.allow('issue:' + ip, 6)) { c.header('Retry-After', '60'); return c.json({ code: 'captcha_rate_limited' }, 429); }
  const challenge = store.issue(browser);
  if (!challenge) return c.json({ code: 'verification_unavailable' }, 503);
  return c.json({ id: challenge.id, image: 'data:image/svg+xml;base64,' + Buffer.from(renderCompetitionCaptcha(challenge.answer)).toString('base64'), expiresIn: TTL / 1000 });
}
export async function submitCompetitionCaptcha(c: Context) {
  if (!ready(c)) return c.json({ code: 'verification_unavailable' }, 503);
  // Same-site browser POST only. A third-party site cannot silently grant access.
  const origin = c.req.header('origin') ?? '';
  if (!/^https:\/\/(?:[a-z0-9-]+\.)?cuberoot\.me$/.test(origin)
    && !(process.env.NODE_ENV !== 'production' && /^http:\/\/(?:localhost|127\.0\.0\.1):3000$/.test(origin))) return c.json({ code: 'invalid_origin' }, 403);
  const { ip, browser } = identity(c);
  if (!store.allow('verify:' + ip, 10)) { c.header('Retry-After', '60'); return c.json({ code: 'captcha_rate_limited' }, 429); }
  let body: { id?: unknown; answer?: unknown; turnstileToken?: unknown; embedded?: unknown };
  try {
    const raw = await c.req.text();
    if (raw.length > VERIFICATION_BODY_LIMIT) return c.json({ code: 'invalid_challenge' }, 400);
    body = JSON.parse(raw);
  } catch { return c.json({ code: 'invalid_challenge' }, 400); }
  if (!body || typeof body.id !== 'string' || !/^[a-f0-9]{48}$/.test(body.id)) return c.json({ code: 'invalid_challenge' }, 400);
  if ('turnstileToken' in body) {
    const config = turnstileConfig();
    const token = body.turnstileToken;
    if (!config || 'answer' in body || typeof token !== 'string' || !token.trim() || token.length > 2048
      || !TURNSTILE_HOSTS.has(new URL(origin).hostname)
      || !store.consumeTurnstile(body.id, browser)) return c.json({ code: 'invalid_challenge' }, 400);
    const verdict = await verifyTurnstile(config.secret, token, body.id, origin);
    if (verdict === 'unavailable') return c.json({ code: 'turnstile_unavailable' }, 503);
    if (verdict !== 'ok') return c.json({ code: 'turnstile_invalid' }, 400);
  } else {
    if (typeof body.answer !== 'string' || body.answer.length > 12) return c.json({ code: 'invalid_challenge' }, 400);
    const result = store.consume(body.id, body.answer, browser);
    if (result.code !== 'ok') return c.json(result, 400);
  }
  // During a rolling release, issue the shorter legacy lifetime until all
  // verifiers accept the new maximum. Cookie and signed expiry always agree.
  const configuredTtl = Number(process.env.COMPETITION_ACCESS_ISSUE_TTL_SECONDS ?? COMPETITION_ACCESS_TTL);
  const issueTtl = Number.isSafeInteger(configuredTtl) && configuredTtl > 0 && configuredTtl <= COMPETITION_ACCESS_TTL
    ? configuredTtl : COMPETITION_ACCESS_TTL;
  const proof = await createCompetitionProof(process.env.COMPETITION_ACCESS_SECRET!, 'browser', c.req.header('user-agent') ?? '', Date.now(), issueTtl, process.env.COMPETITION_ACCESS_ISSUE_LEGACY !== '1');
  // Installed clients embed the site below a local App origin. Lax cookies
  // cannot round-trip there; partition the proof under that App's top-level
  // site instead. This only selects storage policy, never grants access: the
  // origin, one-use answer, expiry and browser-bound signature still apply.
  // Older engines that allow third-party cookies can use SameSite=None even
  // when they do not yet implement Partitioned.
  const cookiePolicy = body.embedded === true ? 'SameSite=None; Partitioned' : 'SameSite=Lax';
  c.header('Set-Cookie', `${COMPETITION_ACCESS_COOKIE}=${proof}; Domain=cuberoot.me; Path=/; Max-Age=${issueTtl}; HttpOnly; Secure; ${cookiePolicy}`);
  return c.json({ expiresIn: issueTtl });
}
