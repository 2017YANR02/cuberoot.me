import { SITE_ORIGIN } from './runtime-config';
import { readNativePreferences, withNativePreferences } from './preferences';
import { readNativeTimerInspection } from './timer-store';
import {
  ApiError,
  clearStoredSession,
  createWebSessionTicket,
  getStoredSessionSnapshot,
  pendingWebLogout,
  finishWebLogout,
  loginErrorMessage,
  loginWithMiniProgram,
} from './auth';
import {
  createWebSessionHandoffUrl,
  resolveWebRoute,
  resolveWebRouteShare,
  WEB_ROUTE_SHARE_IMAGE,
  type WebRouteKey,
} from './web-routes';
import { hidePublicShareMenu, showFriendShareMenu } from './share';
import {
  clearRuntimeTimeout,
  scheduleRuntimeTimeout,
  type RuntimeTimer,
} from './runtime-timers';
import {
  isDouyinMiniProgram,
  miniProgramApi,
  miniProgramNextTick,
  miniProgramOffNetworkStatusChange,
} from './platform';
import {
  openRequiredSessionLogin,
  type RequiredSessionDestination,
} from './required-session';
import { decodeMiniProgramSessionMessage } from './web-session-contract';
import { localizedWebsitePath, receiveNativeLocale, tr } from './i18n';
import { publicPageSharePath, decodePageShareMessage, type PageShareMessage } from '@cuberoot/shared/page-share';
import { applyNativeAppearance, receiveNativeAppearance } from './appearance';
import { nativeWebDestination } from './native-web-destination';
import { queueNativeTimerLink } from './native-timer-link';

export interface WebViewPageData {
  appearanceStyle: string;
  canRetry: boolean;
  errorMessage: string;
  errorTitle: string;
  loginBusy: boolean;
  loginButtonBusyLabel: string;
  loginButtonLabel: string;
  loginError: string;
  loginRequired: boolean;
  loginRetryLabel: string;
  loginStorageUnavailable: boolean;
  loadingTitle: string;
  retryLabel: string;
  routeKey: string;
  src: string;
  viewAttempt: number;
}

export interface WebViewPageContext {
  data: WebViewPageData;
  setData(data: Partial<WebViewPageData>): void;
}

interface WebViewPageMethods {
  refreshLocale(): void;
  invalidatePreferences(): void;
  acceptPreferences(): void;
  handleWebViewLoad(event: WechatMiniprogram.CustomEvent<{ src?: string }>): void;
  handleWebViewError(event: WechatMiniprogram.BaseEvent): void;
  handleWebViewMessage(event: WechatMiniprogram.CustomEvent<{ data?: unknown[] }>): void;
  loginWithMiniProgram(): Promise<void>;
  retry(): void;
  retryMiniProgramSession(): void;
}

interface WebViewPageFactoryOptions {
  requireMiniProgramSession?: boolean;
}

const routeAttempts = new WeakMap<WebViewPageContext, number>();
const sharedDestinations = new WeakMap<WebViewPageContext, string>();
const shareMetadata = new WeakMap<WebViewPageContext, PageShareMessage>();
const preferencesAtOpen = new WeakMap<WebViewPageContext, string>();
const tabByRoute = { home: 'tools', timer: 'timer', chat: 'chat', competitions: 'competition' } as const;
type TabRoute = keyof typeof tabByRoute;
function isTabRoute(key?: WebRouteKey): key is TabRoute {
  return !!key && Object.prototype.hasOwnProperty.call(tabByRoute, key);
}
const nativeTabs = new WeakMap<WebViewPageContext, typeof tabByRoute[TabRoute] | 'web'>();
const logoutTransitions = new WeakMap<WebViewPageContext, number>();
const publicTicketRequests = new WeakMap<WebViewPageContext, number>();
const pendingTabHandoffs = new WeakSet<WebViewPageContext>();
// Only reuse a web session in the same mounted tab after its destination loaded.
const loadedTabSessions = new WeakMap<WebViewPageContext, string>();
const sessionsAtOpen = new WeakMap<WebViewPageContext, string | null>();
const pendingTabPaths: Partial<Record<TabRoute, string>> = {};
const stalePreferencePages = new WeakSet<WebViewPageContext>();
const disposedPages = new WeakSet<WebViewPageContext>();
const visiblePages = new WeakSet<WebViewPageContext>();
const pausedRouteResumes = new WeakSet<WebViewPageContext>();
const sessionRequiredPages = new WeakSet<WebViewPageContext>();
const sessionGateResumes = new WeakSet<WebViewPageContext>();
const loginAttemptCounters = new WeakMap<WebViewPageContext, number>();
const activeLoginAttempts = new WeakMap<WebViewPageContext, number>();
type NetworkStatusCallback = (
  result: WechatMiniprogram.OnNetworkStatusChangeListenerResult
    | WechatMiniprogram.GeneralCallbackResult
) => void;

const networkListeners = new WeakMap<WebViewPageContext, NetworkStatusCallback>();
const RETRY_SCHEDULER_GRACE_MS = 100;

interface RetrySchedule {
  timer?: RuntimeTimer;
}

const retrySchedules = new WeakMap<WebViewPageContext, RetrySchedule>();

function beginRouteAttempt(context: WebViewPageContext): number {
  const attempt = (routeAttempts.get(context) ?? 0) + 1;
  publicTicketRequests.delete(context);
  logoutTransitions.delete(context);
  routeAttempts.set(context, attempt);
  return attempt;
}

function beginLoginAttempt(context: WebViewPageContext): number {
  const attempt = (loginAttemptCounters.get(context) ?? 0) + 1;
  loginAttemptCounters.set(context, attempt);
  activeLoginAttempts.set(context, attempt);
  return attempt;
}

function isCurrentLoginAttempt(context: WebViewPageContext, attempt: number): boolean {
  return activeLoginAttempts.get(context) === attempt && !disposedPages.has(context);
}

function cancelLoginAttempt(context: WebViewPageContext): void {
  loginAttemptCounters.set(context, (loginAttemptCounters.get(context) ?? 0) + 1);
  activeLoginAttempts.delete(context);
  sessionGateResumes.delete(context);
}

function isCurrentAttempt(context: WebViewPageContext, attempt: number): boolean {
  return routeAttempts.get(context) === attempt;
}

function cancelScheduledRetry(context: WebViewPageContext): boolean {
  const schedule = retrySchedules.get(context);
  if (!schedule) return false;

  retrySchedules.delete(context);
  if (schedule.timer === undefined) return true;

  clearRuntimeTimeout(schedule.timer);
  return true;
}

function pausePendingRoute(context: WebViewPageContext): void {
  const hadScheduledRetry = cancelScheduledRetry(context);
  const hasPendingRoute = context.data.src === ''
    && context.data.errorTitle === ''
    && Boolean(resolveWebRoute(context.data.routeKey));

  if (!hadScheduledRetry && !hasPendingRoute) return;

  pausedRouteResumes.add(context);
  beginRouteAttempt(context);
}

function stopNetworkRecovery(context: WebViewPageContext): void {
  const listener = networkListeners.get(context);
  if (!listener) return;

  // Delete first so a listener the platform fails to remove becomes inert.
  networkListeners.delete(context);
  try {
    miniProgramOffNetworkStatusChange(listener);
  } catch {
    // Lifecycle state is already closed; optional platform cleanup may fail.
  }
}

function startNetworkRecovery(context: WebViewPageContext): void {
  stopNetworkRecovery(context);

  const listener: NetworkStatusCallback = (result) => {
    if (networkListeners.get(context) !== listener) return;
    if (!('isConnected' in result)) return;
    if (
      !result.isConnected
      || disposedPages.has(context)
      || !visiblePages.has(context)
    ) return;
    if (pendingTabHandoffs.has(context)) void openWebRoute(context, context.data.routeKey);
    else if (context.data.canRetry) retryWebRoute(context);
  };

  try {
    miniProgramApi().onNetworkStatusChange(listener);
    networkListeners.set(context, listener);
  } catch {
    // Manual retry remains available when network observation is unsupported.
  }
}

function recoverVisibleRouteIfConnected(context: WebViewPageContext): void {
  if (
    disposedPages.has(context)
    || !visiblePages.has(context)
    || !context.data.canRetry
  ) return;

  try {
    miniProgramApi().getNetworkType({
      success(result) {
        if (
          result.networkType === 'none'
          || disposedPages.has(context)
          || !visiblePages.has(context)
          || !context.data.canRetry
        ) return;
        retryWebRoute(context);
      },
    });
  } catch {
    // The retry button remains available when a network snapshot is unsupported.
  }
}

function updateNavigationTitle(title: string): void {
  try {
    miniProgramApi().setNavigationBarTitle({ title });
  } catch {
    // The title is cosmetic; a platform API failure must not block web content.
  }
}

function updateShareMenu(key: unknown): void {
  try {
    if (resolveWebRouteShare(key)) {
      showFriendShareMenu();
      return;
    }
    hidePublicShareMenu();
  } catch {
    // Sharing is optional; route loading must survive unsupported menu APIs.
  }
}

function showWebSessionHandoffFailure(context: WebViewPageContext): void {
  context.setData({
    canRetry: true,
    errorMessage: tr({
      en: 'Your sign-in status could not be synced. Check your connection and try again. The page will not open as a guest to avoid using the wrong account.',
      zh: '登录状态暂未同步，请检查网络后重试。为避免账号错位，暂不会以游客身份打开网页。',
    }),
    errorTitle: tr({ en: 'Account sync failed', zh: '账号同步失败' }),
    src: '',
  });
}

function showMiniProgramLoginGate(
  context: WebViewPageContext,
  storageUnavailable = false,
): void {
  context.setData({
    canRetry: false,
    errorMessage: '',
    errorTitle: '',
    loginBusy: false,
    loginError: storageUnavailable
      ? tr({
        en: 'Your saved sign-in status is temporarily unavailable. Try reading it again.',
        zh: '暂时无法读取设备上的登录状态，请重新读取。',
      })
      : '',
    loginRequired: true,
    loginStorageUnavailable: storageUnavailable,
    src: '',
  });
}

function requireMiniProgramSession(
  context: WebViewPageContext,
  storageUnavailable = false,
): boolean {
  if (!sessionRequiredPages.has(context)) return false;
  showMiniProgramLoginGate(context, storageUnavailable);
  return true;
}

export function createWebViewPageData(): WebViewPageData {
  const providerName = tr(isDouyinMiniProgram()
    ? { en: 'Douyin', zh: '抖音' }
    : { en: 'WeChat', zh: '微信' });
  return {
    appearanceStyle: '',
    canRetry: false,
    errorMessage: '',
    errorTitle: '',
    loginBusy: false,
    loginButtonBusyLabel: tr({ en: 'Signing in', zh: '正在登录' }),
    loginButtonLabel: isDouyinMiniProgram()
      ? tr({ en: 'Go to Me to sign in', zh: '前往“我的”登录' })
      : tr({ en: `Sign in with ${providerName}`, zh: `${providerName}登录` }),
    loginError: '',
    loginRequired: false,
    loginRetryLabel: tr({ en: 'Read again', zh: '重新读取' }),
    loginStorageUnavailable: false,
    loadingTitle: tr({ en: 'Opening', zh: '正在打开' }),
    retryLabel: tr({ en: 'Try again', zh: '重新打开' }),
    routeKey: '',
    src: '',
    viewAttempt: 0,
  };
}

export async function openWebRoute(context: WebViewPageContext, key: unknown, preferencesOnly = false): Promise<boolean> {
  if (disposedPages.has(context)) return false;

  const route = resolveWebRoute(key, sharedDestinations.get(context));
  if (route && isDouyinMiniProgram()) {
    const destination = nativeWebDestination(route.path);
    if (destination) {
      const attempt = beginRouteAttempt(context);
      context.setData({ src: '', routeKey: String(key), canRetry: false, errorTitle: '', errorMessage: '', viewAttempt: attempt });
      let cancelLink: (() => void) | undefined;
      const fail = () => {
        cancelLink?.();
        if (!isCurrentAttempt(context, attempt)) return;
        context.setData({ canRetry: true, errorTitle: tr({ zh: '无法打开', en: 'Unable to open' }),
          errorMessage: tr({ zh: '页面跳转失败，请重试。', en: 'Navigation failed. Please retry.' }) });
      };
      try {
        if (destination.timerLink) cancelLink = queueNativeTimerLink(destination.timerLink);
        miniProgramApi()[destination.method]({ url: destination.url, fail });
      } catch { fail(); }
      return false;
    }
    if (!['account', 'account-link', 'logout'].includes(String(key))) {
      const attempt = beginRouteAttempt(context);
      context.setData({ src: '', routeKey: String(key), canRetry: false, viewAttempt: attempt,
        errorTitle: tr({ zh: '暂不支持此链接', en: 'Link not supported yet' }),
        errorMessage: tr({ zh: '此链接包含尚未支持的页面或参数。', en: 'This link contains a page or options not yet supported.' }) });
      return false;
    }
  }
  updateShareMenu(key);
  if (!route) {
    const attempt = beginRouteAttempt(context);
    context.setData({
      canRetry: false,
      errorMessage: tr({
        en: 'This page is not in the allowed route list.',
        zh: '该页面地址不在允许列表中。',
      }),
      errorTitle: tr({ en: 'Unable to open', zh: '无法打开' }),
      routeKey: '',
      src: '',
      viewAttempt: attempt,
    });
    return false;
  }

  pendingTabHandoffs.delete(context);
  preferencesAtOpen.set(context, JSON.stringify(readNativePreferences()));
  const attempt = beginRouteAttempt(context);
  updateNavigationTitle(route.title);
  context.setData({
    canRetry: false,
    errorMessage: '',
    errorTitle: '',
    loginError: '',
    loginRequired: false,
    loginStorageUnavailable: false,
    loadingTitle: tr({
      en: `Opening ${route.title}`,
      zh: `正在打开${route.title}`,
    }),
    routeKey: String(key),
    src: '',
    viewAttempt: attempt,
  });

  const stored = getStoredSessionSnapshot();
  // Public WeChat tab pages must mount before the first ticket request settles.
  // Account replacement and explicit sign-out still use the account transition.
  const tab = nativeTabs.get(context);
  const pathname = route.path.split(/[?#]/)[0];
  const timerInspectionSec = !isDouyinMiniProgram() && (tab === 'tools' || /^\/(?:zh\/|en\/)?platform\/?$/.test(pathname))
    ? readNativeTimerInspection(key => miniProgramApi().getStorageSync(key)) : undefined;
  const withWebPreferences = (url: string) => withNativePreferences(url, tab, timerInspectionSec);
  const publicTab = !isDouyinMiniProgram() && !sessionRequiredPages.has(context) && (
    (tab === 'tools' && /^\/(?:zh\/?|en\/?)?$/.test(pathname)) ||
    (tab === 'timer' && /^\/(?:zh\/|en\/)?timer\/?$/.test(pathname)) ||
    (tab === 'chat' && /^\/(?:zh\/|en\/)?chat\/?$/.test(pathname)) ||
    (tab === 'competition' && /^\/(?:zh\/|en\/)?wca\/comp(?:\/|$)/.test(pathname))
  );
  const previousToken = sessionsAtOpen.get(context);
  if (publicTab && stored.status === 'unavailable') {
    pendingTabHandoffs.add(context);
    context.setData({ src: withWebPreferences(route.url) });
    return true;
  }
  if (route.sessionHandoff && stored.status === 'unavailable') {
    if (isCurrentAttempt(context, attempt)
      && !requireMiniProgramSession(context, true)) {
      showWebSessionHandoffFailure(context);
    }
    return true;
  }
  const session = stored.session;
  const logout = route.sessionHandoff || key === 'account-link' ? pendingWebLogout() : null;
  if (logout !== null) logoutTransitions.set(context, logout);
  const signedOut = !session && (Boolean(previousToken) || logout !== null);
  sessionsAtOpen.set(context, session?.token ?? null);
  const publicSrc = publicTab && logout === null && session && (!previousToken || previousToken === session.token)
    ? withWebPreferences(route.url) : '';
  const logoutUrl = `${SITE_ORIGIN}/auth/miniprogram#action=logout&next=${encodeURIComponent(route.path)}`;
  if (publicSrc) {
    context.setData({ src: publicSrc });
  } else if (logout === null && preferencesOnly && session && loadedTabSessions.get(context) === session.token) {
    context.setData({ src: withWebPreferences(route.url) });
    return true;
  }
  loadedTabSessions.delete(context);
  if (!session || !route.sessionHandoff) {
    if (!route.sessionHandoff || !requireMiniProgramSession(context)) {
      context.setData({ src: withWebPreferences(signedOut ? logoutUrl : route.url) });
    }
    return true;
  }

  if (publicSrc) publicTicketRequests.set(context, attempt);
  try {
    const { ticket } = await createWebSessionTicket(session);
    if (!isCurrentAttempt(context, attempt)) return true;
    const current = getStoredSessionSnapshot();
    if (current.status === 'unavailable') {
      if (publicSrc) pendingTabHandoffs.add(context);
      else if (!requireMiniProgramSession(context, true)) showWebSessionHandoffFailure(context);
    } else if (current.session?.token !== session.token) {
      return openWebRoute(context, key);
    } else {
      // Keep the mounted public document and its preference nonce; replace only its fragment.
      context.setData({ src: publicSrc
        ? publicSrc + (publicSrc.includes('#') ? '&' : '#') + 'ticket=' + ticket
        : withWebPreferences(createWebSessionHandoffUrl(route.path, ticket)) });
    }
  } catch (error) {
    if (!isCurrentAttempt(context, attempt)) return true;
    const current = getStoredSessionSnapshot();
    if (current.status === 'available' && current.session?.token !== session.token) {
      return openWebRoute(context, key);
    }
    if (current.status === 'available' && error instanceof ApiError && error.status === 401) {
      if (!clearStoredSession()) {
        if (!requireMiniProgramSession(context, true)) showWebSessionHandoffFailure(context);
        return true;
      }
      const stamp = pendingWebLogout();
      if (stamp !== null) logoutTransitions.set(context, stamp);
      sessionsAtOpen.set(context, null);
      if (!requireMiniProgramSession(context)) context.setData({ src: withWebPreferences(logoutUrl) });
    } else if (publicSrc) {
      pendingTabHandoffs.add(context);
    } else if (current.status !== 'unavailable' || !requireMiniProgramSession(context, true)) {
      showWebSessionHandoffFailure(context);
    }
  } finally {
    if (publicTicketRequests.get(context) === attempt) publicTicketRequests.delete(context);
  }
  return true;
}

export function markWebRouteFailed(
  context: WebViewPageContext,
  reportedAttempt?: unknown,
): void {
  if (disposedPages.has(context)) return;

  if (reportedAttempt !== undefined) {
    const attempt = Number(reportedAttempt);
    if (!Number.isInteger(attempt) || attempt <= 0 || !isCurrentAttempt(context, attempt)) return;
  }

  beginRouteAttempt(context);
  const route = resolveWebRoute(context.data.routeKey);
  context.setData({
    canRetry: Boolean(route),
    errorMessage: route?.loadFailureMessage
      ?? tr({
        en: 'Check your connection and try again. Your website content and account data will not be deleted.',
        zh: '请检查网络后重试。网站内容和账号数据不会因此被删除。',
      }),
    errorTitle: tr({ en: 'Page failed to load', zh: '网页加载失败' }),
    src: '',
  });
}

export function cancelWebRoute(context: WebViewPageContext): void {
  visiblePages.delete(context);
  pausedRouteResumes.delete(context);
  cancelScheduledRetry(context);
  stopNetworkRecovery(context);
  cancelLoginAttempt(context);
  sessionRequiredPages.delete(context);
  disposedPages.add(context);
  beginRouteAttempt(context);
}

async function loginToOpenWebRoute(
  context: WebViewPageContext,
  destination: RequiredSessionDestination,
): Promise<void> {
  if (
    disposedPages.has(context)
    || !context.data.loginRequired
    || activeLoginAttempts.has(context)
  ) return;

  if (isDouyinMiniProgram()) {
    openRequiredSessionLogin(destination);
    return;
  }

  const attempt = beginLoginAttempt(context);
  context.setData({ loginBusy: true, loginError: '' });
  try {
    const isCurrent = () => {
      const snapshot = getStoredSessionSnapshot();
      return isCurrentLoginAttempt(context, attempt) && snapshot.status === 'available' && !snapshot.session;
    };
    await loginWithMiniProgram({ isCurrent });
    if (!isCurrentLoginAttempt(context, attempt)) return;
    if (visiblePages.has(context)) {
      await openWebRoute(context, context.data.routeKey);
    } else {
      sessionGateResumes.add(context);
    }
  } catch (error) {
    if (!isCurrentLoginAttempt(context, attempt)) return;
    if (getStoredSessionSnapshot().session) {
      await openWebRoute(context, context.data.routeKey);
    } else if (error instanceof ApiError && (error.pending || error.code === 'WECHAT_PHONE_REQUIRED'
      || error.code === 'WECHAT_ACCOUNT_LINK_REQUIRED')) {
      openRequiredSessionLogin(destination);
    } else {
      context.setData({ loginError: loginErrorMessage(error) });
    }
  } finally {
    if (isCurrentLoginAttempt(context, attempt)) {
      activeLoginAttempts.delete(context);
      context.setData({ loginBusy: false });
    }
  }
}

function sessionResumeDestination(
  fixedRouteKey: WebRouteKey | undefined,
  routeKey: string,
): RequiredSessionDestination {
  if (isTabRoute(fixedRouteKey)) return { tab: true, url: '/pages/' + tabByRoute[fixedRouteKey] + '/index' };
  if (fixedRouteKey === 'training') return { tab: false, url: '/pages/training/index' };
  return {
    tab: false,
    url: `/pages/web/index?key=${encodeURIComponent(routeKey)}`,
  };
}

export function retryWebRoute(context: WebViewPageContext): void {
  if (disposedPages.has(context)) return;
  if (retrySchedules.has(context)) return;

  const key = context.data.routeKey;
  const schedule: RetrySchedule = {};
  retrySchedules.set(context, schedule);
  context.setData({ canRetry: false, errorMessage: '', errorTitle: '', src: '' });

  let reopened = false;
  const reopenOnce = () => {
    if (reopened || retrySchedules.get(context) !== schedule) return;
    reopened = true;
    cancelScheduledRetry(context);
    if (disposedPages.has(context)) return;
    void openWebRoute(context, key);
  };
  const timer = scheduleRuntimeTimeout(reopenOnce, RETRY_SCHEDULER_GRACE_MS);
  if (timer === null) {
    // A missing timer must not leave the page blank and retry-locked.
    reopenOnce();
    return;
  }
  schedule.timer = timer;

  miniProgramNextTick(reopenOnce);
}

function refreshWebLocale(context: WebViewPageContext): void {
  const labels = createWebViewPageData();
  if (context.data.loginButtonBusyLabel === labels.loginButtonBusyLabel) return;

  context.setData({ loginButtonBusyLabel: labels.loginButtonBusyLabel,
    loginButtonLabel: labels.loginButtonLabel, loginRetryLabel: labels.loginRetryLabel,
    retryLabel: labels.retryLabel,
    loadingTitle: labels.loadingTitle,
  });
  const route = resolveWebRoute(context.data.routeKey);
  if (route && visiblePages.has(context)) updateNavigationTitle(route.title);
}

/**
 * Keep every web-backed page as a thin route adapter. Loading, session handoff,
 * errors and retries must stay in this shared controller instead of page files.
 */
export function createWebViewPageOptions(
  fixedRouteKey?: WebRouteKey,
  factoryOptions: WebViewPageFactoryOptions = {},
): WechatMiniprogram.Page.Options<WebViewPageData, WebViewPageMethods> {
  return {
    data: createWebViewPageData(),

    onLoad(options) {
      const extraTab = !isDouyinMiniProgram() && (options.nativeTab === 'chat' || options.nativeTab === 'competition');
      if (!fixedRouteKey && (extraTab || ['tools', 'timer', 'account'].includes(options.nativeTab ?? ''))) {
        if (isDouyinMiniProgram() && options.nativeTab !== 'account' && options.path !== undefined) {
          let path = options.path;
          try { if (!path.startsWith('/')) path = decodeURIComponent(path); } catch { path = ''; }
          sharedDestinations.set(this, path);
          void openWebRoute(this, 'home');
          return;
        }
        if (options.nativeTab === 'tools') {
          let path = options.path ?? '/';
          try { if (!path.startsWith('/')) path = decodeURIComponent(path); } catch { path = '/'; }
          pendingTabPaths.home = publicPageSharePath(path) ?? '/';
        } else if (options.path) {
          let path = options.path;
          try { if (!path.startsWith('/')) path = decodeURIComponent(path); } catch { path = ''; }
          const safe = publicPageSharePath(path);
          // Keep mounted tabs on a plain switch. Only forward paths owned by the requested tab.
          if (safe && options.nativeTab === 'timer' && /^\/(?:zh\/|en\/)?timer\/?[?#]/.test(safe)) pendingTabPaths.timer = safe;
          if (safe && options.nativeTab === 'chat' && /^\/(?:zh\/|en\/)?chat\/?[?#]/.test(safe)) pendingTabPaths.chat = safe;
          if (safe && options.nativeTab === 'competition' && /^\/(?:zh\/|en\/)?wca\/comp(?:[/?#]|$)/.test(safe)) pendingTabPaths.competitions = safe;
        }
        miniProgramApi().switchTab({ url: `/pages/${options.nativeTab}/index` });
        return;
      }
      nativeTabs.set(this, isTabRoute(fixedRouteKey) ? tabByRoute[fixedRouteKey] : 'web');
      cancelScheduledRetry(this);
      pausedRouteResumes.delete(this);
      disposedPages.delete(this);
      cancelLoginAttempt(this);
      sharedDestinations.delete(this);
      shareMetadata.delete(this);
      if (!fixedRouteKey && options.path !== undefined) {
        // Decode the query transport once; preserve percent escapes inside the destination.
        let path = options.path;
        try { if (!path.startsWith('/')) path = decodeURIComponent(path); }
        catch { path = ''; }
        sharedDestinations.set(this, path);
      }
      if (factoryOptions.requireMiniProgramSession || (fixedRouteKey ?? options.key) === 'account-security') {
        sessionRequiredPages.add(this);
      } else {
        sessionRequiredPages.delete(this);
      }
      if (isTabRoute(fixedRouteKey) && pendingTabPaths[fixedRouteKey] !== undefined) {
        sharedDestinations.set(this, localizedWebsitePath(pendingTabPaths[fixedRouteKey]!));
        delete pendingTabPaths[fixedRouteKey];
      }
      void openWebRoute(this, fixedRouteKey ?? options.key);
    },

    refreshLocale() { refreshWebLocale(this); },
    invalidatePreferences() { stalePreferencePages.add(this); },
    acceptPreferences() { preferencesAtOpen.set(this, JSON.stringify(readNativePreferences())); },

    onShow() {
      if (disposedPages.has(this)) return;
      applyNativeAppearance();
      visiblePages.add(this);
      refreshWebLocale(this);
      startNetworkRecovery(this);
      if (isTabRoute(fixedRouteKey) && pendingTabPaths[fixedRouteKey] !== undefined) {
        sharedDestinations.set(this, localizedWebsitePath(pendingTabPaths[fixedRouteKey]!));
        delete pendingTabPaths[fixedRouteKey];
        void openWebRoute(this, fixedRouteKey);
        return;
      }
      const stored = getStoredSessionSnapshot();
      const changedSession = sessionsAtOpen.has(this)
        && (stored.status === 'unavailable' || sessionsAtOpen.get(this) !== (stored.session?.token ?? null));
      const changedPreferences = preferencesAtOpen.has(this)
        && preferencesAtOpen.get(this) !== JSON.stringify(readNativePreferences());
      const stalePreferences = stalePreferencePages.delete(this);
      if (changedSession || stalePreferences || changedPreferences || pendingTabHandoffs.has(this)) {
        // Reissue session handoff rather than replaying a consumed ticket URL.
        const metadata = this.data.routeKey === 'account-security' ? undefined : shareMetadata.get(this);
        const path = metadata?.path ?? sharedDestinations.get(this);
        if (path) sharedDestinations.set(this, localizedWebsitePath(path));
        void openWebRoute(this, this.data.routeKey, !changedSession);
        return;
      }
      if (sessionGateResumes.delete(this)) {
        void openWebRoute(this, this.data.routeKey);
        return;
      }
      if (pausedRouteResumes.delete(this)) {
        retryWebRoute(this);
        return;
      }
      recoverVisibleRouteIfConnected(this);
    },

    onHide() {
      visiblePages.delete(this);
      if (publicTicketRequests.has(this)) {
        beginRouteAttempt(this);
        pendingTabHandoffs.add(this);
      } else if (!this.data.loginRequired) pausePendingRoute(this);
      stopNetworkRecovery(this);
      // Preserve the WebView document, its scroll position and consumed handoff.
      // onShow reopens only when the session or preferences actually changed.
    },

    onUnload() {
      cancelWebRoute(this);
    },

    onShareAppMessage(options) {
      // webViewUrl is authoritative after in-web-view navigation; never use stale message URLs.
      return resolveWebRouteShare(this.data.routeKey, options?.webViewUrl ?? sharedDestinations.get(this), shareMetadata.get(this)) ?? {
        imageUrl: WEB_ROUTE_SHARE_IMAGE,
        title: tr({ en: 'CubeRoot', zh: '魔方根CubeRoot' }),
        path: '/pages/tools/index',
      };
    },

    handleWebViewLoad(event) {
      const tab = nativeTabs.get(this);
      const token = sessionsAtOpen.get(this);
      if (!isCurrentAttempt(this, Number(event.currentTarget.dataset.attempt))) return;
      const src = event.detail?.src;
      const path = src?.startsWith(SITE_ORIGIN + '/') ? src.slice(SITE_ORIGIN.length).split(/[?#]/)[0] : '';
      const expected = resolveWebRoute(this.data.routeKey, sharedDestinations.get(this))?.path.split(/[?#]/)[0];
      if (!path || path !== expected || path.startsWith('/auth/')) return;
      const logout = logoutTransitions.get(this);
      if (logout !== undefined) {
        finishWebLogout(logout);
        logoutTransitions.delete(this);
      }
      if (token && tab && tab !== 'web') loadedTabSessions.set(this, token);
    },
    handleWebViewError(event) {
      loadedTabSessions.delete(this);
      markWebRouteFailed(this, event.currentTarget.dataset.attempt);
    },

    handleWebViewMessage(event) {
      const messages = Array.isArray(event.detail?.data) ? event.detail.data : [];
      for (const message of messages) {
        // Once the immediate protocol is active, an old queued WebView message
        // must not overwrite a newer committed native snapshot.
        if (!readNativePreferences()) {
          receiveNativeAppearance(message);
          receiveNativeLocale(message);
        }
        const metadata = decodePageShareMessage(message);
        if (metadata) shareMetadata.set(this, metadata);
      }
      if (messages.some((message) => decodeMiniProgramSessionMessage(message))) {
        const token = sessionsAtOpen.get(this);
        // A root tab may deliver its final queued logout just after onUnload
        // invalidates background work. Only trust its last mounted document.
        const attempt = Number(event.currentTarget?.dataset?.attempt);
        const matches = disposedPages.has(this)
          ? this.data.viewAttempt === attempt
          : isCurrentAttempt(this, attempt);
        if (token && matches && getStoredSessionSnapshot().session?.token === token) clearStoredSession();
      }
    },

    async loginWithMiniProgram() {
      await loginToOpenWebRoute(
        this,
        sessionResumeDestination(fixedRouteKey, this.data.routeKey),
      );
    },

    retry() {
      retryWebRoute(this);
    },

    retryMiniProgramSession() {
      void openWebRoute(this, this.data.routeKey);
    },
  };
}
