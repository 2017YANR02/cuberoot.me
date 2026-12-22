import { afterEach, describe, expect, it, vi } from 'vitest';

import { alipayReturnPath, prefersWechatMiniProgramLogin } from '../lib/social-auth';

describe('WeChat login device routing', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('recognizes an iPhone requesting the desktop Safari site without trusting its macOS UA', () => {
    vi.stubGlobal('navigator', { maxTouchPoints: 5, userAgent: 'Macintosh Safari' });
    vi.stubGlobal('screen', { width: 393, height: 852 });
    expect(prefersWechatMiniProgramLogin()).toBe(true);

    vi.stubGlobal('navigator', { maxTouchPoints: 0, userAgent: 'Macintosh Safari' });
    expect(prefersWechatMiniProgramLogin()).toBe(false);
  });
});

it('recovers only a registered Alipay App login continuation across browsers', () => {
  const nonce = ['random', '2', 'zh', 'C'.repeat(43), 'S'.repeat(43)].join('~');
  const url = new URL(alipayReturnPath(nonce + '.alipay.login.123.sig')!, 'https://cuberoot.me');
  expect(url.pathname).toBe('/zh/account');
  expect(url.searchParams.get('next')).toContain('me.cuberoot.app.huawei%3A%2F%2Fauth%2Fcallback');
  expect(alipayReturnPath(nonce + '.alipay.link.123.sig')).toBeNull();
  expect(alipayReturnPath(nonce.replace('~2~', '~9~') + '.alipay.login.123.sig')).toBeNull();
});
