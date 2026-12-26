import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const locale = vi.hoisted(() => ({ lang: 'zh' }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string, en: string) => locale.lang === 'zh' ? zh : en }));
vi.mock('@/components/AppLink', () => ({ default: ({ children, prefetch: _prefetch, ...props }: Record<string, unknown>) => createElement('a', props, children as string) }));
import AuthFlowPage from '@/app/[lang]/dev/auth/page';

describe('public account flow documentation', () => {
  it.each(['zh', 'en'])('keeps account help and its disclosure links in %s', (lang) => {
    locale.lang = lang;
    const html = renderToStaticMarkup(createElement(AuthFlowPage));
    const chapters = [...html.matchAll(/<details id="([^"]+)"/g)].map(match => match[1]);
    expect(chapters).toEqual(['platforms', 'signin', 'linking', 'merge', 'exit']);
    expect(html).toContain('href="#platforms"');
    expect(html).toContain('href="#signin"');
    expect(html).toContain('id="mini-title"');
    expect(html).toContain('href="/account"');
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('data-animate="true"');
    expect(html).not.toContain('<form');
    expect(html).not.toContain('type="submit"');
  });

  it.each(['zh', 'en'])('keeps user actions and irreversible consequences in %s', (lang) => {
    locale.lang = lang;
    const html = renderToStaticMarkup(createElement(AuthFlowPage));
    for (const text of lang === 'zh' ? [
      '选择「登录已有账号」并验证原身份', '忘记密码', '只剩一个登录方式时',
      'B → A', '合并完成后无法撤销', '两份会员时长不会自动相加',
      '注销立即生效', '也没有恢复期', '公开讨论和公开复盘通常会匿名保留',
      '注销 CubeRoot 账号不会替你取消外部订阅',
    ] : [
      'choose the existing-account option', 'Forgot password', 'If only one sign-in method remains',
      'B → A', 'A completed merge cannot be undone', 'Two membership periods do not automatically add together',
      'Deletion is immediate', 'has no recovery period', 'Public discussions and public reconstructions generally stay online',
      'Deleting your CubeRoot account does not cancel external subscriptions',
    ]) expect(html).toContain(text);
  });

  it.each(['zh', 'en'])('keeps internal material out of the HTML in %s', (lang) => {
    locale.lang = lang;
    const html = renderToStaticMarkup(createElement(AuthFlowPage));
    expect(html).not.toMatch(/id="(?:engineering|reference-[^"]+)"/);
    expect(html).not.toMatch(/\b(?:PKCE|HttpOnly|Keychain|Keystore|auth-doc-review)\b/i);
    for (const text of lang === 'zh' ? [
      '开发参考与验收记录', '后台版本管理', '开发网址接入', '历史核对与待验收事项',
    ] : [
      'Developer reference', 'Development preview enrollment', 'Review history and pending acceptance',
    ]) expect(html).not.toContain(text);
  });

  it('is discoverable from Dev and does not import repository notes or execute authentication', () => {
    const dev = readFileSync(new URL('../app/[lang]/dev/page.tsx', import.meta.url), 'utf8');
    const page = readFileSync(new URL('../app/[lang]/dev/auth/page.tsx', import.meta.url), 'utf8');
    expect(dev).toContain("href: '/dev/auth'");
    expect(page).not.toMatch(/\bfetch\s*\(|account-api|useAuthStore|identity-choice|auth-doc-review|account-lifecycle-notes/);
  });
});
