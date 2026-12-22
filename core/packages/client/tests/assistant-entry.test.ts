// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { assistantEntryAccess, chatReturnPoint, clearChatReturn, saveChatReturn } from '@/lib/assistant-entry';
import { competitionBound, competitionCountries, competitionInRange, competitionViewQuery } from '@/lib/competition-scope';

describe('assistant destination access', () => {
  const member = { wcaId: '', isAdmin: false };
  it.each(['/admin/users', '/zh/platform/admin/courses?edit=true', '/org', '/learn', '/platform', '/courses', '/zh/courses', '/bp', '/en/daily/1'])(
    'keeps an unauthorized open request for %s in chat', href => {
      expect(assistantEntryAccess(href, null)).toBe('login');
      expect(assistantEntryAccess(href, member)).toBe('restricted');
      expect(assistantEntryAccess(href, { ...member, isAdmin: true })).toBe('available');
    });
  it.each(['/platform/account/notes', '/platform/progress', '/platform/courses/333/learn/1',
    '/admin/team', '/recon?favorites=true', '/notifications', '/forum/mine'])(
    'requires sign-in for %s without requiring an admin role', href => {
      expect(assistantEntryAccess(href, null)).toBe('login');
      expect(assistantEntryAccess(href, member)).toBe('available');
    });
  it('allows public catalogs and training', () => {
    for (const href of ['/platform/courses', '/recon', '/alg/progress']) {
      expect(assistantEntryAccess(href, null)).toBe('available');
    }
  });
});

describe('chat return point', () => {
  afterEach(() => history.replaceState(null, '', '/'));
  it('keeps only the location of the clicked turn and preserves router state', () => {
    history.replaceState({ route: 'keep' }, '', '/zh/chat?new=1');
    const log = document.createElement('div');
    log.innerHTML = '<section data-chat-message="two"><a>Private text</a></section>';
    log.scrollTop = 80;
    Object.defineProperty(log.firstElementChild, 'offsetTop', { value: 290 });
    saveChatReturn('older', log, log.querySelector('a')!);
    expect(chatReturnPoint()).toEqual({ chat: 'older', message: 'two', offset: 210, top: 80 });
    expect(JSON.stringify(history.state)).not.toContain('Private text');
    clearChatReturn();
    expect(history.state).toEqual({ route: 'keep' });
    expect(chatReturnPoint()).toBeUndefined();
  });
  it('ignores unrelated routes and malformed data', () => {
    history.replaceState(null, '', '/zh/sim');
    saveChatReturn('chat');
    expect(history.state).toBeNull();
    history.replaceState({ cuberootChatReturn: { chat: 'abc', offset: 0, top: '30' } }, '', '/chat');
    expect(chatReturnPoint()).toBeUndefined();
  });
});

describe('verified competition destinations', () => {
  const count = { from: '2024-01-01', before: '2025-01-01', region: '亚洲', period: '2024', total: 1 };
  it('converts exclusive upper bounds without rounding away partial months', () => {
    expect(competitionViewQuery({ ...count, host: '_Asia' })).toBe('&country=AS&basis=wca&from=2024-01&to=2024-12');
    expect(competitionViewQuery({ ...count, host: 'CN' })).toBe('&country=cn&from=2024-01&to=2024-12');
    expect(competitionViewQuery({ ...count, host: 'world', from: '2024-02-13', before: '2024-03-02' }))
      .toBe('&from=2024-02-13&to=2024-03-01');
    expect(competitionInRange('2024-02-29', '2024-02-13', '2024-02')).toBe(true);
    expect(competitionInRange('2024-03-02', '2024-02', '2024-03-01')).toBe(false);
  });
  it('leaves unverifiable or malformed scopes unfiltered', () => {
    expect(competitionViewQuery(count)).toBe('');
    expect(competitionViewQuery({ ...count, host: 'CN&view=map' })).toBe('');
    expect(competitionViewQuery({ ...count, host: 'CN', before: count.from })).toBe('');
    expect(competitionBound('2025-02-29')).toBe('');
    expect(competitionBound('2025-13')).toBe('');
  });
  it('uses the WCA host classification only for explicit WCA filters', () => {
    expect(competitionCountries(['AS'], true).has('TR')).toBe(false);
    expect(competitionCountries(['EU'], true).has('TR')).toBe(true);
    expect(competitionCountries(['AS'], false).has('TR')).toBe(true);
    expect(competitionCountries(['OC', 'cn'], true).has('CN')).toBe(true);
    expect(competitionCountries(['OC'], true).has('FM')).toBe(true);
  });
});
