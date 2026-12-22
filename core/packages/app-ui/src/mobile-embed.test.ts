import { describe, expect, it } from 'vitest';
import {
  decodeMobileEmbedAuthRequest,
  decodeMobileEmbedAuthClear,
  decodeMobileEmbedBack,
  decodeMobileEmbedExternal,
  decodeMobileEmbedHaptic,
  decodeMobileEmbedInit,
  decodeMobileEmbedNavigation,
  decodeMobileEmbedPullRefresh,
  decodeMobileEmbedScrollTop,
  decodeMobileEmbedWebSession,
  decodeMobileEmbedWebSessionResult,
  MOBILE_EMBED_FRAME_NAMES,
  mobileEmbedAuthRequestMessage,
  mobileEmbedAuthClearMessage,
  mobileEmbedBackMessage,
  mobileEmbedExternalMessage,
  mobileEmbedHapticMessage,
  mobileEmbedInitMessage,
  mobileEmbedNavigationMessage,
  mobileEmbedPullRefreshMessage,
  mobileEmbedScrollTopMessage,
  mobileEmbedWebSessionMessage,
  mobileEmbedWebSessionResultMessage,
  mobileEmbedSurfaceFromFrameName,
} from '@cuberoot/shared/mobile-embed';

const TICKET = 'T'.repeat(43);
const REQUEST_ID = 'request-1234';

describe('mobile embed navigation contract', () => {
  it('maps only the two named website surfaces', () => {
    expect(mobileEmbedSurfaceFromFrameName(MOBILE_EMBED_FRAME_NAMES.tools)).toBe('tools');
    expect(mobileEmbedSurfaceFromFrameName(MOBILE_EMBED_FRAME_NAMES.account)).toBe('account');
    expect(mobileEmbedSurfaceFromFrameName('other')).toBeNull();
  });

  it('round-trips navigation and back messages', () => {
    const navigation = mobileEmbedNavigationMessage('tools', 'https://cuberoot.me/zh/sim', 2);
    expect(decodeMobileEmbedNavigation(navigation)).toEqual(navigation);
    const back = mobileEmbedBackMessage('tools');
    expect(decodeMobileEmbedBack(back)).toEqual(back);
    const init = mobileEmbedInitMessage('tools');
    expect(decodeMobileEmbedInit(init)).toEqual(init);
    const external = mobileEmbedExternalMessage('tools', 'https://github.com/2017YANR02');
    expect(decodeMobileEmbedExternal(external)).toEqual(external);
    const pullRefresh = mobileEmbedPullRefreshMessage('tools');
    expect(decodeMobileEmbedPullRefresh(pullRefresh)).toEqual(pullRefresh);
    const accountPullRefresh = mobileEmbedPullRefreshMessage('account');
    expect(decodeMobileEmbedPullRefresh(accountPullRefresh)).toEqual(accountPullRefresh);
    const haptic = mobileEmbedHapticMessage('tools', 'impact');
    expect(decodeMobileEmbedHaptic(haptic)).toEqual(haptic);
    const scrollTop = mobileEmbedScrollTopMessage('tools');
    expect(decodeMobileEmbedScrollTop(scrollTop)).toEqual(scrollTop);
  });

  it('supports native detail navigation only for an Account frame', () => {
    const init = mobileEmbedInitMessage('account', { accountDetailNavigation: true });
    expect(decodeMobileEmbedInit(init)).toEqual(init);
    expect(decodeMobileEmbedInit({ ...init, surface: 'tools' })).toBeNull();
  });

  it('round-trips account auth and one-time web-session messages', () => {
    const auth = mobileEmbedAuthRequestMessage('wechat');
    expect(decodeMobileEmbedAuthRequest(auth)).toEqual(auth);
    const firstPartyAuth = mobileEmbedAuthRequestMessage();
    expect(decodeMobileEmbedAuthRequest(firstPartyAuth)).toEqual(firstPartyAuth);
    const clear = mobileEmbedAuthClearMessage();
    expect(decodeMobileEmbedAuthClear(clear)).toEqual(clear);
    const explicit = mobileEmbedAuthClearMessage('user-action');
    expect(decodeMobileEmbedAuthClear(explicit)).toEqual(explicit);
    expect(decodeMobileEmbedAuthClear({ ...explicit, reason: 'restore-failed' })).toBeNull();
    const session = mobileEmbedWebSessionMessage(TICKET, REQUEST_ID);
    expect(decodeMobileEmbedWebSession(session)).toEqual(session);
    const result = mobileEmbedWebSessionResultMessage(true, REQUEST_ID);
    expect(decodeMobileEmbedWebSessionResult(result)).toEqual(result);
    expect(decodeMobileEmbedWebSessionResult(mobileEmbedWebSessionResultMessage(true, REQUEST_ID, true)))
      .toEqual({ ...result, keepsDocument: true });
    expect(decodeMobileEmbedWebSessionResult({ ...result, ok: false, keepsDocument: true })).toBeNull();
    expect(decodeMobileEmbedWebSession({
      surface: 'account',
      ticket: TICKET,
      type: 'cuberoot:mobile:web-session',
    })).toEqual({
      surface: 'account',
      ticket: TICKET,
      type: 'cuberoot:mobile:web-session',
    });
    expect(decodeMobileEmbedWebSessionResult({
      ok: true,
      surface: 'account',
      type: 'cuberoot:mobile:web-session-result',
    })).toEqual({
      ok: true,
      surface: 'account',
      type: 'cuberoot:mobile:web-session-result',
    });
  });

  it('rejects malformed or negative navigation depth', () => {
    expect(decodeMobileEmbedNavigation({
      depth: -1,
      href: 'https://cuberoot.me/zh',
      surface: 'tools',
      type: 'cuberoot:mobile:navigation',
    })).toBeNull();
    expect(decodeMobileEmbedBack({ surface: 'other', type: 'cuberoot:mobile:back' })).toBeNull();
    expect(decodeMobileEmbedAuthRequest({
      provider: 'github',
      surface: 'account',
      type: 'cuberoot:mobile:auth-request',
    })).toBeNull();
    expect(decodeMobileEmbedWebSession({
      requestId: REQUEST_ID,
      surface: 'account',
      ticket: 'short',
      type: 'cuberoot:mobile:web-session',
    })).toBeNull();
    expect(decodeMobileEmbedExternal({
      href: 'javascript:alert(1)',
      surface: 'tools',
      type: 'cuberoot:mobile:external',
    })).toBeNull();
    expect(decodeMobileEmbedExternal({
      href: 'blob:https://cuberoot.me/cube-image',
      surface: 'tools',
      type: 'cuberoot:mobile:external',
    })).toBeNull();
    expect(decodeMobileEmbedPullRefresh({
      surface: 'invalid',
      type: 'cuberoot:mobile:pull-refresh',
    })).toBeNull();
    expect(decodeMobileEmbedHaptic({
      kind: 'heavy',
      surface: 'tools',
      type: 'cuberoot:mobile:haptic',
    })).toBeNull();
    expect(decodeMobileEmbedScrollTop({
      surface: 'other',
      type: 'cuberoot:mobile:scroll-top',
    })).toBeNull();
  });
});
