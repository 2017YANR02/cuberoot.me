'use client';

import '@cuberoot/app-ui/embedded-top-row.js';
import '@cuberoot/app-ui/embedded-page-preview.js';
import '@cuberoot/app-ui/embedded-search-overlay.js';
import { isToolsHomePath, restoreInstalledToolsHome } from '@/lib/installed-tools-home';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { TimerConfirmDialog } from '@cuberoot/timer-ui/confirm-dialog';
import {
  MOBILE_PRACTICE_SHEET,
  decodeMobileEmbedAuthClear,
  decodeMobileEmbedAccountManageResult,
  decodeMobileEmbedBack,
  decodeMobileEmbedInit,
  decodeMobileEmbedAppearance,
  decodeMobileEmbedScrollTop,
  decodeMobileEmbedWebSession,
  isMobileEmbedExternalHref,
  mobileEmbedAuthClearMessage,
  mobileEmbedAppearanceMessage,
  mobileEmbedAccountManageMessage,
  mobileEmbedExternalMessage,
  mobileEmbedNavigationMessage,
  mobileEmbedSelectTabMessage,
  mobileEmbedOpenSettingsMessage,
  mobileEmbedSurfaceFromFrameName,
  mobileEmbedDisablesGenerativeAi,
  mobileEmbedWebSessionResultMessage,
  type MobileEmbedInitMessage,
  type MobileEmbedNavigationMessage,
} from '@cuberoot/shared/mobile-embed';
import { applySession, clearInstalledFrameSession, getRolePreview, getSessionToken, authActions, getAuthUser, subscribeAuthUser, subscribeExplicitAuthLogout } from '@/lib/auth-store';
import { EMBEDDED_ACCOUNT_HANDOFF_MISSING, EMBEDDED_ACCOUNT_UNAUTHORIZED, blurMobileEmbedAuthEntry, mobileEmbedLinkProvider, mobileEmbedAccountAuthRequest, mobileEmbedSupportsApple } from '@/lib/mobile-embed-auth';
import { activateToolsWebSession } from '@/lib/web-session';
import { exchangeWebSessionTicket } from '@/lib/web-session-handoff';
import { tr } from '@/i18n/tr';
import { installedContentUnavailable } from '@cuberoot/shared/installed-content';
import { installedCommunityDisabled, isInstalledCommunityHref, setInstalledHostBackdrop } from '@/lib/installed-content';
import { setAppleMembershipBridge, receiveAppleMembershipResult } from '@/lib/apple-membership-bridge';
import { setStoreMembershipBridge } from '@/lib/store-membership-bridge';
import { setWebMembershipBridge, receiveWebMembershipResult } from '@/lib/web-membership-bridge';
import { setInstalledBleBridge } from '@/lib/installed-ble-bridge';
import { applyAppearancePreferences, persistAppearancePreferences, readAppearancePreferences, APPEARANCE_CHANGE_EVENT } from '@cuberoot/app-ui/appearance';
import type { AppearancePreferences } from '@cuberoot/shared/appearance';
import { setInstalledAccountHandoff, setInstalledShellNavigation } from '@/lib/installed-shell-navigation';
import { practiceDestination } from '@cuberoot/shared/timer/practice-destination';
import { decodeTimerPracticeSearch } from '@/lib/timer-practice-url';
import { resolveTrainingTarget } from '@/lib/timer-training-catalog';

const MOBILE_PARENT_ORIGINS = new Set([
  'capacitor://localhost',
  'http://localhost',
  'https://localhost',
  'tauri://localhost',
  'https://tauri.localhost',
  'http://127.0.0.1:1420',
]);

function isTimerTraining(search: URLSearchParams): boolean {
  const training = decodeTimerPracticeSearch(search).get('training') ?? '';
  return training === 'home' || Boolean(resolveTrainingTarget(training));
}

/**
 * Bridge for the canonical website surfaces reused inside installed-app hosts. It keeps
 * navigation in the website, delegates third-party OAuth to the system Browser,
 * and accepts only a short-lived one-time ticket when the native session needs
 * to hydrate the current website document. Long-lived JWTs never cross postMessage.
 */
export default function MobileEmbedBridge() {
  const pathname = usePathname();
  const router = useEntryRouter();
  const routerRef = useRef(router);
  routerRef.current = router;
  const recordRouteRef = useRef<((href: string) => void) | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const showNoticeRef = useRef((message: string) => { setNotice(message); });
  showNoticeRef.current = (message: string) => { setNotice(message); };

  useEffect(() => {
    if (window.parent === window) return;
    // A dedicated one-shot frame renders printable training sheets. It never
    // receives an account ticket or participates in the Tools navigation stack.
    if (window.name === MOBILE_PRACTICE_SHEET) {
      let active = true;
      const render = async (event: MessageEvent) => {
        if (event.source !== window.parent || !MOBILE_PARENT_ORIGINS.has(event.origin)
          || event.data?.type !== MOBILE_PRACTICE_SHEET || !event.ports[0]) return;
        window.removeEventListener('message', render);
        const port = event.ports[0];
        try {
          const [{ trainerSheetFromCases }, { buildAlgSheet }] = await Promise.all([
            import('@/lib/alg_pdf/from_trainer'), import('@/lib/alg_pdf/sheet'),
          ]);
          const sheet = await trainerSheetFromCases(event.data.options);
          const doc = await buildAlgSheet({
            ...sheet,
            theme: event.data.theme === 'dark' ? 'dark' : 'light',
            url: event.data.url,
            shouldCancel: () => !active,
            onProgress: (done, total) => port.postMessage(Math.round(100 * done / total)),
          });
          if (active) port.postMessage(doc?.output('blob') ?? null);
        } catch {
          if (active) port.postMessage(null);
        } finally {
          port.close();
        }
      };
      window.addEventListener('message', render);
      window.parent.postMessage({ type: MOBILE_PRACTICE_SHEET }, '*');
      return () => { active = false; window.removeEventListener('message', render); };
    }
    const surface = mobileEmbedSurfaceFromFrameName(window.name);
    if (!surface) return;
    const generativeAiDisabled = mobileEmbedDisablesGenerativeAi(window.name);

    const rootStyle = document.documentElement.style;
    const previousSafeTop = rootStyle.getPropertyValue('--sat');
    const previousSafeTopPriority = rootStyle.getPropertyPriority('--sat');
    let hostOwnsSafeTop = false;
    const stack = [window.location.href];
    let index = 0;
    let replacingEntry: string | undefined;
    let toolsRequest: MobileEmbedNavigationMessage['sessionRequest'];
    let recoveryRequested = false;
    let pendingWebTicket: string | null = null;
    let webSessionGeneration = 0;
    let active = true;
    const invalidateWebSession = () => {
      if (surface === 'account') setInstalledAccountHandoff(null);
      webSessionGeneration++;
      pendingWebTicket = null;
    };
    let clearingFromHost = false;
    let parentOrigin: string | null = null;
    let capabilities: MobileEmbedInitMessage | null = null;
    let hostAppearance: AppearancePreferences | null = null;
    let applyingAppearance = false;
    const applyHostAppearance = (preferences: AppearancePreferences) => {
      if (applyingAppearance) return;
      const changed = JSON.stringify(readAppearancePreferences()) !== JSON.stringify(preferences);
      if (!changed && JSON.stringify(hostAppearance) === JSON.stringify(preferences)) {
        // Web previews may alter the DOM without committing storage.
        applyAppearancePreferences(preferences);
        return;
      }
      hostAppearance = preferences;
      applyingAppearance = true;
      try {
        if (changed) {
          try { persistAppearancePreferences(preferences); }
          catch { /* Restricted iframe storage must not block host appearance or bridge initialization. */ }
        }
        applyAppearancePreferences(preferences);
        window.dispatchEvent(new Event('theme-change'));
        window.dispatchEvent(new Event('home-background-change'));
      } finally { applyingAppearance = false; }
    };
    const restoreHostAppearance = () => { if (hostAppearance) applyHostAppearance(hostAppearance); };
    let pendingManagement: { requestId: string; timeout: number } | null = null;

    const managementFailed = () => showNoticeRef.current(tr({
      zh: '无法发起绑定，请检查当前账号或先完成上一次授权。',
      en: 'Could not start linking. Check the current account or finish the previous request.',
    }));
    const upgradeRequired = () => showNoticeRef.current(tr({
      zh: '请先更新 CubeRoot App，再使用此登录或绑定方式。',
      en: 'Update the CubeRoot app before using this sign-in or linking method.',
    }));

    const postToParent = (message: object) => {
      if (parentOrigin) window.parent.postMessage(message, parentOrigin);
    };

    const originalOpen = window.open;
    const openWindow: typeof window.open = (href, target, features) => {
      if (!parentOrigin || !href || (target && target.toLowerCase() !== '_blank')) {
        return originalOpen.call(window, href, target, features);
      }
      let next: URL;
      try { next = new URL(href, window.location.href); }
      catch { return null; }
      if (next.protocol !== 'https:' && next.protocol !== 'http:') {
        return originalOpen.call(window, href, target, features);
      }
      if (navigator.userActivation?.isActive !== false && isMobileEmbedExternalHref(next.href)) {
        postToParent(mobileEmbedExternalMessage(surface, next.href));
      }
      return null;
    };
    window.open = openWindow;

    const inlineAccount = () => surface === 'account' && capabilities?.inlineAccountSettings === true;
    const commitAppearance = () => {
      if (applyingAppearance) return;
      if (!inlineAccount()) {
        restoreHostAppearance();
        return;
      }
      const url = new URL(window.location.href);
      if (!/^\/(?:en\/|zh\/)?account\/?$/.test(url.pathname)
        || !['general', 'appearance'].includes(url.searchParams.get('settings') ?? '')) return;
      try { localStorage.getItem('trainer-lang'); }
      catch {
        restoreHostAppearance();
        return;
      }
      const preferences = readAppearancePreferences();
      if (JSON.stringify(hostAppearance) === JSON.stringify(preferences)) return;
      // Keep the latest committed value until its echo arrives from the shell.
      hostAppearance = preferences;
      postToParent(mobileEmbedAppearanceMessage('account', preferences));
    };

    const applyToolsSearch = (chrome: MobileEmbedInitMessage['chrome'], home: boolean) => {
      const root = document.documentElement;
      const search = home ? chrome?.toolsSearch : undefined;
      const wasExpanded = root.hasAttribute('data-embedded-search-open');
      const expanded = search?.expanded === true;
      if (expanded && parentOrigin) root.setAttribute('data-inline-search-origin', parentOrigin);
      else root.removeAttribute('data-inline-search-origin');
      root.toggleAttribute('data-embedded-search-button', Boolean(search));
      root.toggleAttribute('data-embedded-search-open', expanded);
      if (search && chrome) rootStyle.setProperty('--embedded-search-clearance', `${chrome.bottom}px`);
      else rootStyle.removeProperty('--embedded-search-clearance');
      if (expanded && !wasExpanded && !root.hasAttribute('data-search-overlay-origin')) document.querySelector<HTMLInputElement>('.landing-page > .landing-search .landing-search-field')?.focus();
      if (!expanded && wasExpanded && document.activeElement instanceof HTMLInputElement
        && document.activeElement.matches('.landing-search-field')) document.activeElement.blur();
    };

    const applyChrome = () => {
      const chrome = capabilities?.chrome;
      const pathname = window.location.pathname.replace(/^\/(?:en|zh)(?=\/|$)/, '').replace(/\/$/, '') || '/';
      const frameHome = pathname === (surface === 'tools' ? '/' : '/account');
      if (surface === 'tools') applyToolsSearch(chrome, frameHome);
      const chatTab = surface === 'tools' && pathname === '/chat';
      document.documentElement.toggleAttribute('data-installed-chat-tab', chatTab);
      const usesTop = Boolean(chrome?.top && (surface === 'tools' || frameHome));
      document.documentElement.toggleAttribute('data-installed-top-bar', usesTop);
      if (usesTop && surface === 'tools' && !frameHome && parentOrigin) {
        document.documentElement.setAttribute('data-installed-subpage-top', parentOrigin);
      } else {
        document.documentElement.removeAttribute('data-installed-subpage-top');
      }
      document.documentElement.toggleAttribute('data-installed-tools-insets', surface === 'tools' && chrome?.insetByHost === true);
      // WebView hosts without the native layout script still overlay their
      // navigation on child pages, including competition search and tools.
      const bottom = chrome?.bottom;
      document.documentElement.toggleAttribute('data-embedded-bottom-nav', Boolean(bottom));
      if (bottom != null) rootStyle.setProperty('--embedded-nav-clearance', `${bottom}px`);
      else rootStyle.removeProperty('--embedded-nav-clearance');
      // The fixed trainer needs the measured overlap even in shells without the injected layout script.
      const usesBottom = frameHome || (surface === 'tools' && pathname === '/timer');
      for (const [side, value] of Object.entries({
        left: chrome?.top?.left, right: chrome?.top?.right, offset: chrome?.top?.offset, depth: chrome?.top?.depth, bottom: chrome?.bottom,
      })) {
        if ((side === 'bottom' ? usesBottom : usesTop) && value != null) rootStyle.setProperty(`--installed-chrome-${side}`, `${value}px`);
        else rootStyle.removeProperty(`--installed-chrome-${side}`);
      }
      // The persistent chat header lives outside [data-installed-route], so the
      // generic first-row observer cannot acknowledge the host's top guide.
      return Boolean(chrome && frameHome) || (chatTab && usesTop);
    };

    const postNavigation = () => {
      const navigation = mobileEmbedNavigationMessage(
        surface,
        stack[index] ?? window.location.href,
        index,
        applyChrome(),
        inlineAccount(),
      );
      const uid = capabilities?.toolsUid;
      if (surface === 'tools' && uid && (!getSessionToken() || getAuthUser()?.uid !== uid)) {
        toolsRequest ??= { uid, requestId: crypto.randomUUID() };
        navigation.sessionRequest = toolsRequest;
      } else if (surface === 'tools' && uid && !pendingWebTicket && !toolsRequest) {
        navigation.sessionRequest = null;
      }
      postToParent(navigation);
    };

    const returnToToolsHome = (home: string) => {
      // Both WebKit restoration and the router fallback replace the current
      // entry. Mark the root before either can synchronously write history.
      replacingEntry = new URL(home, location.origin).href;
      if (!restoreInstalledToolsHome(home)) routerRef.current.replace(home);
    };

    const recordRoute = (href: string) => {
      if (replacingEntry === href) {
        stack.splice(0, stack.length, href);
        index = 0;
        replacingEntry = undefined;
      }
      if (href === stack[index]) {
        postNavigation();
        return;
      }
      const existing = stack.lastIndexOf(href);
      if (existing >= 0) {
        index = existing;
      } else {
        stack.splice(index + 1);
        stack.push(href);
        index = stack.length - 1;
      }
      postNavigation();
    };
    recordRouteRef.current = recordRoute;

    // Query-only nuqs updates and shallow history writes never change the pathname, so mirror
    // every history write into the stack the host uses for its Back depth.
    const writeHistory = (kind: 'push' | 'replace') => {
      if (!active) return;
      const href = window.location.href;
      if (kind === 'replace') {
        if (replacingEntry === href) {
          stack.splice(0, stack.length, href);
          index = 0;
          replacingEntry = undefined;
        } else stack[index] = href;
      } else {
        stack.splice(index + 1);
        stack.push(href);
        index = stack.length - 1;
      }
      postNavigation();
    };
    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;
    const pushState: History['pushState'] = function (this: History, ...args) {
      const result = originalPushState.apply(this, args);
      writeHistory('push');
      return result;
    };
    const replaceState: History['replaceState'] = function (this: History, ...args) {
      const result = originalReplaceState.apply(this, args);
      writeHistory('replace');
      return result;
    };
    window.history.pushState = pushState;
    window.history.replaceState = replaceState;
    const onPopState = () => {
      if (!active) return;
      const href = window.location.href;
      if (stack[index] !== href) {
        const pathname = window.location.pathname;
        const hash = window.location.hash;
        let exact = -1;
        let samePath = -1;
        stack.forEach((entry, position) => {
          if (entry === href) {
            if (exact < 0 || Math.abs(position - index) < Math.abs(exact - index)) exact = position;
          } else {
            try {
              const parsed = new URL(entry);
              // Only collapse same-path query drift, never overwrite an entry when a new #hash push occurs.
              if (parsed.pathname === pathname && parsed.hash === hash
                && (samePath < 0 || Math.abs(position - index) < Math.abs(samePath - index))) {
                samePath = position;
              }
            } catch { /* Stack entries are always absolute URLs. */ }
          }
        });
        if (exact >= 0) index = exact;
        else if (samePath >= 0) { index = samePath; stack[index] = href; }
        else {
          stack.splice(index + 1);
          stack.push(href);
          index = stack.length - 1;
        }
      }
      postNavigation();
    };
    // eslint-disable-next-line no-restricted-syntax, no-restricted-globals -- Keep native shell Back stack depth synced with browser popstate.
    window.addEventListener('popstate', onPopState);

    const delegateAccountInteraction = (event: MouseEvent | KeyboardEvent): boolean => {
      if (surface !== 'account') return false;
      const linking = mobileEmbedLinkProvider(event.target);
      const authRequest = mobileEmbedAccountAuthRequest(event.target);
      if (!linking && !authRequest) return false;
      event.preventDefault();
      event.stopImmediatePropagation();
      if ((linking && linking !== 'apple' && !capabilities?.providerLinking)
        || ((linking === 'apple' || authRequest?.provider === 'apple') && !mobileEmbedSupportsApple(capabilities, Boolean(linking)))) {
        upgradeRequired();
        return true;
      }
      if (linking) {
        if (pendingManagement) return true;
        const uid = getAuthUser()?.uid;
        if (!uid || !getSessionToken()) { managementFailed(); return true; }
        const requestId = crypto.randomUUID();
        const timeout = window.setTimeout(() => {
          pendingManagement = null;
          managementFailed();
        }, 15_000);
        pendingManagement = { requestId, timeout };
        postToParent(mobileEmbedAccountManageMessage(uid, requestId, linking));
      } else if (authRequest) {
        // Pointer focus happens before click. Do not leave the iframe keyboard
        // active behind Browser, where it would return after canceling sign-in.
        blurMobileEmbedAuthEntry(event.target);
        postToParent(authRequest);
      }
      return true;
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (delegateAccountInteraction(event)) return;
      const anchor = target instanceof Element ? target.closest<HTMLAnchorElement>('a[href]') : null;
      if (parentOrigin && (capabilities?.shellNavigation || inlineAccount()) && event.button === 0
        && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        let destination: 'timer' | 'chat' | 'competition' | 'account' | 'appearance' | 'timer-external' | null = target instanceof Element
          && target.closest('[data-mobile-open-settings="appearance"]') ? 'appearance' : null;
        if (!destination && anchor && !anchor.hasAttribute('download') && (!anchor.target || anchor.target === '_self')) {
          const next = new URL(anchor.href, window.location.href);
          const path = next.pathname.replace(/^\/(en|zh)(?=\/|$)/, '').replace(/\/$/, '') || '/';
          const currentPath = window.location.pathname.replace(/^\/(en|zh)(?=\/|$)/, '').replace(/\/$/, '') || '/';
          if (next.origin === window.location.origin) {
            if (capabilities?.practiceNavigation && surface === 'tools' && practiceDestination(next)) {
              event.preventDefault();
              event.stopImmediatePropagation();
              postToParent({ type: 'cuberoot:mobile:practice', href: next.href });
              return;
            }
            if (path === '/timer') {
              const onlyTracking = [...next.searchParams.keys()].every(key => /^utm_/.test(key) || ['gclid', 'fbclid', 'msclkid'].includes(key));
              if (onlyTracking && !next.hash) destination = 'timer';
              // Older clients still run exercises inside their website frame.
              else if (surface !== 'tools' || (!isTimerTraining(next.searchParams)
                && !['stage', 'practice'].includes(next.searchParams.get('assess') ?? '') && !next.searchParams.get('lessonTask')
                && !next.searchParams.has('smartCubeTask'))) destination = 'timer-external';
            }
            else if (capabilities?.competitionNavigation && path === '/wca/comp' && !next.search && !next.hash) {
              destination = 'competition';
            }
            else if (surface === 'tools' && path === '/chat' && currentPath !== '/chat' && !next.search && !next.hash) {
              destination = 'chat';
            }
            else if (path === '/appearance' || !inlineAccount() && path === '/account'
              && ['appearance', 'general'].includes(next.searchParams.get('settings') ?? next.searchParams.get('view') ?? '')) destination = 'appearance';
            else if (surface === 'tools' && path === '/account' && !next.hash
              && [...next.searchParams.keys()].every(key => key === 'next')) {
              try {
                const returnTo = new URL(next.searchParams.get('next') || '/', window.location.origin);
                if (returnTo.origin === window.location.origin && !/^\/(?:en\/|zh\/)?(?:auth|api)(?:\/|$)/.test(returnTo.pathname)) destination = 'account';
              } catch { /* Invalid return targets remain owned by the canonical Account route. */ }
            }
          }
        }
        if (destination) {
          event.preventDefault(); event.stopImmediatePropagation();
          postToParent(destination === 'appearance' ? mobileEmbedOpenSettingsMessage(surface)
            : destination === 'timer-external' ? mobileEmbedExternalMessage(surface, anchor!.href)
              : mobileEmbedSelectTabMessage(surface, destination));
          return;
        }
      }
      if (!anchor || anchor.hasAttribute('download')) return;
      const next = new URL(anchor.href, window.location.href);
      if ((installedCommunityDisabled() && isInstalledCommunityHref(next.href)) || installedContentUnavailable(next.href, generativeAiDisabled)) {
        event.preventDefault(); event.stopImmediatePropagation();
        showNoticeRef.current(tr({ zh: '此内容暂不在 App 中提供。', en: 'This content is not available in the app.' }));
        return;
      }
      if (next.origin !== window.location.origin || anchor.target === '_blank') {
        if (!isMobileEmbedExternalHref(next.href)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        postToParent(mobileEmbedExternalMessage(surface, next.href));
        return;
      }
      if (document.documentElement.hasAttribute('data-search-overlay-origin') && parentOrigin) {
        // The search overlay frame is only a launcher: the shell opens the target in its own Tools frame.
        event.preventDefault();
        event.stopImmediatePropagation();
        postToParent(mobileEmbedNavigationMessage('tools', next.href, 1));
        return;
      }
      if (next.href === window.location.href) return;
      // Handlers may cancel the link or redirect it; history writes already record real navigations.
      window.setTimeout(() => {
        if (window.location.href === next.href && stack[index] !== next.href) recordRoute(next.href);
      }, 0);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (surface !== 'account' || event.key === 'Tab' || event.key === 'Escape') return;
      if (mobileEmbedLinkProvider(event.target) && event.key !== 'Enter' && event.key !== ' ') return;
      delegateAccountInteraction(event);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent || !MOBILE_PARENT_ORIGINS.has(event.origin)) return;
      const init = decodeMobileEmbedInit(event.data);
      if (init?.surface === surface) {
        // The host has already positioned the frame at the usable content or top-bar guide.
        // WKWebView still exposes its top inset inside the frame; don't apply it twice.
        rootStyle.setProperty('--sat', '0px');
        if (surface === 'account') document.documentElement.setAttribute('data-installed-account-frame', '');
        hostOwnsSafeTop = true;
        parentOrigin = event.origin;
        if (surface === 'tools' && new URL(location.href).searchParams.get('navigationSearch') === '1') {
          document.documentElement.setAttribute('data-search-overlay-origin', event.origin);
        }
        if (surface === 'tools' && Object.hasOwn(init, 'toolsUid') && activateToolsWebSession()) authActions.refresh();
        if (surface === 'tools' && init.toolsUid !== capabilities?.toolsUid) {
          invalidateWebSession();
          toolsRequest = undefined;
          if (init.toolsUid !== undefined && (getRolePreview() || (getSessionToken() && getAuthUser()?.uid !== init.toolsUid))) {
            clearingFromHost = true;
            try { clearInstalledFrameSession(); } finally { clearingFromHost = false; }
          }
        }
        capabilities = init;
        setInstalledHostBackdrop(init.hostBackdrop === true);
        if (init.timerInspectionSec !== undefined) {
          document.documentElement.dataset.installedTimerInspection = String(init.timerInspectionSec);
        } else {
          delete document.documentElement.dataset.installedTimerInspection;
        }
        setInstalledShellNavigation(init.shellNavigation === true || inlineAccount() || init.accountDetailNavigation === true
          ? () => postToParent(mobileEmbedOpenSettingsMessage(surface)) : null, surface, inlineAccount(), init.accountDetailNavigation === true,
          init.shellNavigation && surface === 'tools' ? () => postToParent(mobileEmbedSelectTabMessage(surface, 'account')) : null,
          init.shellNavigation && surface === 'tools' && !generativeAiDisabled ? () => postToParent(mobileEmbedSelectTabMessage(surface, 'chat')) : null);
        if (init.appearance) applyHostAppearance(init.appearance);
        setInstalledBleBridge(surface === 'tools' && init.bluetooth === true ? event.origin : null);
        setAppleMembershipBridge(init.appleMembership === true, postToParent);
        setStoreMembershipBridge('google', init.googleMembership === true, postToParent);
        setWebMembershipBridge(init.webMembership === true && !init.googleMembership && !init.appleMembership, postToParent);
        postNavigation();
        return;
      }
      if (event.origin !== parentOrigin) return;
      if (surface === 'tools' && event.data?.type === 'cuberoot:desktop:refresh-chat') {
        // Retain client state, including temporary conversations and unsent drafts.
        routerRef.current.refresh();
        return;
      }
      if (surface === 'tools' && event.data?.type === 'cuberoot:mobile:focus-site-search') {
        document.querySelector<HTMLElement>('.site-search-page .landing-search-field')?.focus();
        return;
      }
      const appearance = decodeMobileEmbedAppearance(event.data);
      if (appearance?.surface === surface) { applyHostAppearance(appearance.preferences); return; }
      receiveAppleMembershipResult(event.data);
      receiveWebMembershipResult(event.data);
      const managementResult = decodeMobileEmbedAccountManageResult(event.data);
      if (surface === 'account' && managementResult) {
        if (pendingManagement?.requestId !== managementResult.requestId) return;
        window.clearTimeout(pendingManagement.timeout);
        pendingManagement = null;
        if (!managementResult.ok) managementFailed();
        return;
      }
      const scrollTop = decodeMobileEmbedScrollTop(event.data);
      if (scrollTop?.surface === surface) {
        const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';
        const scroller = document.querySelector<HTMLElement>('.settings-panel-page > .settings-panel-content')
          || document.scrollingElement || document.documentElement;
        if (scroller && scroller.scrollTop > 0) scroller.scrollTo({ top: 0, behavior });
        else window.scrollTo({ top: 0, behavior });
        return;
      }
      const back = decodeMobileEmbedBack(event.data);
      if (back?.surface === surface) {
        if (surface === 'tools' && back.homeLanguage) {
          returnToToolsHome('/' + back.homeLanguage);
          return;
        }
        if (index === 0) { postNavigation(); return; }
        const previous = stack[index - 1];
        if (surface === 'tools' && previous) {
          const target = new URL(previous);
          if (target.origin === location.origin && isToolsHomePath(target.pathname + target.search + target.hash)) {
            returnToToolsHome(target.pathname);
            return;
          }
        }
        index = Math.max(0, index - 1);
        postNavigation();
        window.history.back();
        return;
      }

      const clear = decodeMobileEmbedAuthClear(event.data);
      if (clear?.surface === surface) {
        invalidateWebSession();
        toolsRequest = undefined;
        clearingFromHost = true;
        try { clearInstalledFrameSession(); }
        finally { clearingFromHost = false; }
        return;
      }

      const webSession = decodeMobileEmbedWebSession(event.data);
      if (webSession?.surface !== surface || pendingWebTicket === webSession.ticket) return;
      if (surface === 'tools' && (!toolsRequest || toolsRequest.requestId !== webSession.requestId)) return;
      if (surface === 'account') setInstalledAccountHandoff(null);
      pendingWebTicket = webSession.ticket;
      const generation = ++webSessionGeneration;
      const current = () => active && generation === webSessionGeneration;
      // The shared exchange helper owns single-flight ticket consumption (also
      // across StrictMode remounts). Invalidate this consumer, not that shared
      // request: an old response may never restore a logged-out/replaced user.
      void exchangeWebSessionTicket(webSession.ticket).then(async (session) => {
        if (!current()) return;
        if (surface === 'tools' && session.user.uid !== toolsRequest?.uid) throw new Error('Session changed');
        const persisted = await applySession(session.token, session.user, current);
        if (!current()) return;
        const ok = persisted && current() && Boolean(getSessionToken());
        if (ok) toolsRequest = undefined;
        postToParent(mobileEmbedWebSessionResultMessage(ok, webSession.requestId, true, surface));
        if (ok && surface === 'account' && session.user.uid) {
          recoveryRequested = false;
          setInstalledAccountHandoff({
            uid: session.user.uid,
            replaceEntry: path => {
              if (!current()) return;
              // Match router.replace in the shell's back stack. Back should
              // never revisit an automatic notification redirect.
              replacingEntry = new URL(path, location.origin).href;
              routerRef.current.replace(path);
            },
            openExternal: href => {
              if (current() && isMobileEmbedExternalHref(href)) postToParent(mobileEmbedExternalMessage(surface, href));
            },
          });
        }
      }).catch(() => {
        if (current()) postToParent(mobileEmbedWebSessionResultMessage(false, webSession.requestId, false, surface));
      }).finally(() => {
        if (current()) pendingWebTicket = null;
      });
    };
    // A new document can initially read the saved profile, then lose it when
    // WebKit rejects its embedded cookie. Recheck after that restore settles.
    const unsubscribeUser = subscribeAuthUser((user, previous) => {
      if (!parentOrigin || clearingFromHost || user?.uid === previous?.uid) return;
      const generation = webSessionGeneration;
      queueMicrotask(() => {
        if (!active || webSessionGeneration !== generation || pendingWebTicket) return;
        if (surface === 'tools' && capabilities?.toolsUid && (getAuthUser()?.uid !== capabilities.toolsUid || !getSessionToken())) postNavigation();
        if (surface === 'account' && previous && !getAuthUser()) postToParent(mobileEmbedAuthClearMessage());
      });
    });
    // A protected read can return 401 while the cached profile still exists.
    // Use the host's bounded recovery, never the explicit sign-out message.
    const recoverAccount = (event: Event) => {
      if (surface !== 'account' || !parentOrigin || pendingWebTicket || clearingFromHost
        || recoveryRequested || getRolePreview()) return;
      // A reloaded notification document may lack both the handoff and the
      // cached profile. Ask the shell for one fresh ticket even in that case.
      if (event.type !== EMBEDDED_ACCOUNT_HANDOFF_MISSING && !getAuthUser()) return;
      recoveryRequested = true;
      postToParent(mobileEmbedAuthClearMessage());
    };
    window.addEventListener(EMBEDDED_ACCOUNT_UNAUTHORIZED, recoverAccount);
    window.addEventListener(EMBEDDED_ACCOUNT_HANDOFF_MISSING, recoverAccount);
    const unsubscribeAuth = subscribeExplicitAuthLogout(() => {
      if (clearingFromHost) return;
      invalidateWebSession();
      toolsRequest = undefined;
      if (surface === 'account' || capabilities?.toolsUid) postToParent(mobileEmbedAuthClearMessage('user-action', surface));
    });

    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('message', onMessage);
    // No session or page data is sent. The existing trusted-origin init exchange
    // can start as soon as this document is listening, even before iframe load.
    window.parent.postMessage({ type: 'cuberoot:mobile:request-init', surface }, '*');
    window.addEventListener(APPEARANCE_CHANGE_EVENT, commitAppearance);
    window.addEventListener('theme-change', commitAppearance);
    window.addEventListener('home-background-change', commitAppearance);
    window.addEventListener('storage', restoreHostAppearance);
    return () => {
      active = false;
      delete document.documentElement.dataset.installedTimerInspection;
      document.documentElement.removeAttribute('data-installed-top-bar');
      document.documentElement.removeAttribute('data-installed-chat-tab');
      document.documentElement.removeAttribute('data-embedded-bottom-nav');
      rootStyle.removeProperty('--embedded-nav-clearance');
      document.documentElement.removeAttribute('data-installed-subpage-top');
      if (surface === 'tools') {
        document.documentElement.removeAttribute('data-installed-tools-insets');
        applyToolsSearch(undefined, false);
      }
      setInstalledHostBackdrop(null);
      if (surface === 'account') document.documentElement.removeAttribute('data-installed-account-frame');
      for (const side of ['left', 'right', 'offset', 'depth', 'bottom']) rootStyle.removeProperty(`--installed-chrome-${side}`);
      if (hostOwnsSafeTop) rootStyle.setProperty('--sat', previousSafeTop, previousSafeTopPriority);
      setInstalledShellNavigation(null);
      setInstalledBleBridge(null);
      setAppleMembershipBridge(false);
      setStoreMembershipBridge('google', false);
      setWebMembershipBridge(false);
      invalidateWebSession();
      recordRouteRef.current = null;
      if (pendingManagement) window.clearTimeout(pendingManagement.timeout);
      if (window.open === openWindow) window.open = originalOpen;
      window.removeEventListener('popstate', onPopState);
      if (window.history.pushState === pushState) window.history.pushState = originalPushState;
      if (window.history.replaceState === replaceState) window.history.replaceState = originalReplaceState;
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('message', onMessage);
      window.removeEventListener(APPEARANCE_CHANGE_EVENT, commitAppearance);
      window.removeEventListener('theme-change', commitAppearance);
      window.removeEventListener('home-background-change', commitAppearance);
      window.removeEventListener('storage', restoreHostAppearance);
      window.removeEventListener(EMBEDDED_ACCOUNT_UNAUTHORIZED, recoverAccount);
      window.removeEventListener(EMBEDDED_ACCOUNT_HANDOFF_MISSING, recoverAccount);
      unsubscribeAuth();
      unsubscribeUser();
    };
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => recordRouteRef.current?.(window.location.href), 0);
    return () => window.clearTimeout(timeout);
  }, [pathname]);

  return notice ? (
    <TimerConfirmDialog
      language={tr({ zh: 'zh', en: 'en' }) === 'zh' ? 'zh' : 'en'}
      confirmLabel={tr({ zh: '知道了', en: 'OK' })}
      message={notice}
      alertOnly
      onResolve={() => setNotice(null)}
    />
  ) : null;
}
