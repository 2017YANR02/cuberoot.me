import { afterEach, describe, expect, it, vi } from 'vitest';
import { installedContentUnavailable } from '@cuberoot/shared/installed-content';
import { MOBILE_EMBED_APPLE_STORE_FRAME_NAMES, MOBILE_EMBED_FRAME_NAMES, MOBILE_EMBED_NO_GENERATIVE_AI_FRAME_NAMES, mobileEmbedSurfaceFromFrameName, mobileEmbedUsesAppleStore } from '@cuberoot/shared/mobile-embed';
import { resolveAccountAvatar } from '@/lib/account-avatar';
import { installedGenerativeAiDisabled } from '@/lib/installed-content';
import { GET as installedForumRegion } from '@/app/api/installed-forum/route';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
describe('installed content parity', () => {
  it.each(['/music', '/zh/music/song/123', '/alg/sq1/pbl', '/zh/alg/sq1/pbl/case/1', '/alg/sq1/pbl-finder', '/alg/sq1/karnaukh-notation', '/zh/alg/sq1/karnaukh-notation', '/pets?pet=clawd'])('opens %s in installed clients', href => {
    expect(installedContentUnavailable(href)).toBe(false);
  });
  it.each([
    '/timer', '/account', '/alg/sq1', '/pets?pet=rootbeast', '/timer?players=net&room=0123',
    '/timer/watch#session', '/zh/timer?share=42', '/timer?r=sample', '/timer?replay=sample',
    '/forum', '/platform/community', '/zh/feedback', '/quiz/new', '/calendar/s/abc', '/recon/42/alt/new',
  ])('preserves %s', href => {
    expect(installedContentUnavailable(href)).toBe(false);
  });
  it.each(['/chat', '/zh/chat/share?id=example', 'https://www.cuberoot.me/en/chat/share', '/zh/%63hat'])(
    'blocks %s only in the installed release without generative AI', href => {
      expect(installedContentUnavailable(href, true)).toBe(true);
      expect(installedContentUnavailable(href)).toBe(false);
    },
  );
  it.each(['tools', 'account'] as const)('retains the %s bridge with generative AI disabled', surface => {
    const name = MOBILE_EMBED_NO_GENERATIVE_AI_FRAME_NAMES[surface];
    expect(mobileEmbedSurfaceFromFrameName(name)).toBe(surface);
    vi.stubGlobal('window', { parent: {}, name });
    expect(installedGenerativeAiDisabled()).toBe(true);
    expect(installedContentUnavailable(`/${surface}`, true)).toBe(false);
    vi.stubGlobal('window', { parent: {}, name: MOBILE_EMBED_FRAME_NAMES[surface] });
    expect(installedGenerativeAiDisabled()).toBe(false);
  });
  it.each(['tools', 'account'] as const)('recognizes the Apple billing channel without filtering the %s catalog', surface => {
    const name = MOBILE_EMBED_APPLE_STORE_FRAME_NAMES[surface];
    vi.stubGlobal('window', { parent: {}, name });
    expect(mobileEmbedUsesAppleStore(name)).toBe(true);
    expect(mobileEmbedUsesAppleStore(MOBILE_EMBED_FRAME_NAMES[surface])).toBe(false);
    expect(installedGenerativeAiDisabled()).toBe(false);
    expect(resolveAccountAvatar(null, null).isClawd).toBe(true);
    expect(resolveAccountAvatar('/deskpet/clawd.svg', null, 'clawd').isClawd).toBe(true);
    expect(resolveAccountAvatar('/uploads/avatar.webp', null, 'upload').src).toBe('/uploads/avatar.webp');
  });
});

describe('legacy Apple community endpoint', () => {
  it.each([
    ['1', { 'x-vercel-ip-country': 'CN' }],
    ['1', { 'x-vercel-ip-country': 'US' }],
    ['1', {}],
    ['', { 'x-cuberoot-cn-exempt': '1' }],
    ['', {}],
  ] as const)('allows community access on either ingress (%s, %j)', async (vercel, headers) => {
    vi.stubEnv('VERCEL', vercel);
    const request = new NextRequest('https://cuberoot.me/api/installed-forum', { headers });
    const response = vercel ? await proxy(request) : installedForumRegion();
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(await response.json()).toEqual({ available: true });
  });
});
