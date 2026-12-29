import { createWallpaperMethods, wallpaperLabels } from '../../lib/wallpaper-editor';
import { changeSpaceFollow, clearSpaceFollows, emptySpaceFollows, refreshSpaceFollows } from '../../lib/native-space-follows';
import { findAccentColor, HOME_BACKGROUNDS, type AppearancePreferences } from '@cuberoot/shared/appearance';
import { appearanceOptionPatch, localAppearanceView, readLocalAppearanceSettings, saveLocalAppearanceSettings } from '../../lib/local-appearance-settings';
import { ACCOUNT_PROVIDER_LABELS, visibleAccountIdentities, isValidDisplayName, normalizeDisplayName } from '@cuberoot/shared/account';
import { applyNativeAppearance, nativeAppearanceScheme, nativeAppearanceStyle } from '../../lib/appearance';
import type { PendingIdentity } from '@cuberoot/shared/auth/web-session';
import {
  ApiError,
  approveWechatBrowserLogin,
  completeMiniProgramIdentity,
  getStoredSessionSnapshot,
  isSessionStorageError,
  loginErrorMessage,
  loginWithMiniProgram,
  previewIdentityLinkCode,
  validateStoredSession,
  updateNativeDisplayName,
  fetchNativeAccountIdentities,
  unlinkNativeAccountIdentity,
  clearStoredSession,
  type NativeAccountIdentity,
  type SessionData,
} from '../../lib/auth';
import { cancelWebsiteNavigation, openWebsitePageOnce } from '../../lib/navigation';
import { showPublicShareMenu, toTimelineShare } from '../../lib/share';
import { resolveAccountPageShare } from '../../lib/web-routes';
import { tr } from '../../lib/i18n';
import { SITE_ORIGIN } from '../../lib/runtime-config';
import { isDouyinMiniProgram, miniProgramApi, openExternalUrl } from '../../lib/platform';
import { miniProgramAvatar } from '../../lib/navigation-avatar';
import { resumeRequiredSessionDestination } from '../../lib/required-session';

const TIMELINE_SCENE = 1154;
function createAccountCopy() {
  const providerName = tr(isDouyinMiniProgram()
    ? { en: 'Douyin', zh: '抖音' }
    : { en: 'WeChat', zh: '微信' });
  return {
    spaceLabel: tr({ en: 'My space', zh: '我的空间' }),
    copyAccountId: tr({ zh: '复制账号 ID', en: 'Copy account ID' }),
    followsLabel: tr({ zh: '我关注的比赛', en: 'Competitions I follow' }),
    noFollows: tr({ zh: '还没有关注的比赛', en: 'No followed competitions yet' }),
    recentLabel: tr({ zh: '近期公示比赛', en: 'Recently announced competitions' }),
    followLabel: tr({ zh: '关注', en: 'Follow' }),
    unfollowLabel: tr({ zh: '取消关注', en: 'Unfollow' }),
    refreshLabel: tr({ zh: '刷新', en: 'Refresh' }),
    securityLabel: tr({ en: 'Account & security', zh: '账号与安全' }),
    settingsLabel: tr({ en: 'Settings', zh: '设置' }),
    appearanceLabel: tr({ en: 'Appearance', zh: '外观' }),
    languageLabel: tr({ en: 'Language', zh: '语言' }),
    accentLabel: tr({ en: 'Accent color', zh: '强调色' }),
    backdropLabel: tr({ en: 'Backdrop', zh: '底图' }),
    contrastLabel: tr({ en: 'Low contrast', zh: '低对比度' }),
    hexLabel: tr({ en: 'HEX color', zh: 'HEX 色值' }),
    hexError: tr({ en: 'Enter a six-digit HEX color.', zh: '请输入六位 HEX 色值。' }),
    settingsFailure: tr({ en: 'Could not save appearance settings. Try again.', zh: '外观设置未能保存，请重试。' }),
    backLabel: tr({ en: 'Back to Me', zh: '返回「我的」' }),
    editName: tr({ en: 'Edit display name', zh: '修改展示名' }),
    saveName: tr({ en: 'Save', zh: '保存' }),
    clearName: tr({ en: 'Clear display name', zh: '清除展示名' }),
    identities: tr({ en: 'Sign-in methods', zh: '登录方式' }),
    identitiesEmpty: tr({ en: 'No linked sign-in methods', zh: '暂无已绑定的登录方式' }),
    identitiesRetry: tr({ en: 'Retry', zh: '重试' }),
    password: tr({ en: 'Password set', zh: '已设置密码' }),
    unlink: tr({ en: 'Unlink', zh: '解绑' }),
    signOut: tr({ en: 'Sign out', zh: '退出登录' }),
    deleteAccount: tr({ en: 'Delete account', zh: '注销账号' }),
    securitySettings: tr({ en: 'Email, phone and password', zh: '邮箱、手机与密码' }),
    wcaLinkHint: tr({ en: 'Complete WCA authorization in your system browser. This page refreshes when you return.', zh: '请在系统浏览器完成 WCA 授权，返回后页面会刷新' }),
    agreementLabel: tr({
      en: 'I agree to',
      zh: '我已阅读并同意',
    }),
    confirmAgreement: tr({ zh: '是否同意并登录？', en: 'Agree and sign in?' }),
    agreementPrompt: tr({ zh: '登录 CubeRoot 需要你同意', en: 'To sign in to CubeRoot, please agree to the ' }),
    agreementJoin: tr({ zh: '及', en: ' and ' }),
    agreeLabel: tr({ zh: '同意', en: 'Agree' }),
    agreementRequired: tr({
      en: 'Read the User Agreement and Privacy Policy, then confirm your agreement before signing in.',
      zh: '请先阅读用户协议和隐私政策，并手动确认同意后再登录',
    }),
    accountFailure: tr({
      en: 'Account management is temporarily unavailable. Try again later.',
      zh: '账号管理暂时无法打开，请稍后重试',
    }),
    accountLinkFailure: tr({
      en: 'The account linking page is temporarily unavailable. Try again later.',
      zh: '账号绑定页面暂时无法打开，请稍后重试',
    }),
    createAccountLabel: tr({ en: 'Create a new account', zh: '创建新账号' }),
    accountChoiceTitle: tr({ en: 'Do you have a CubeRoot account?', zh: '你有 CubeRoot 账号吗？' }),
    accountChoiceNote: tr({ en: 'This sign-in method is not linked yet. Sign in to keep your membership and profile.', zh: '这个登录方式还未绑定账号。登录已有账号可保留会员和资料。' }),
    phoneTitle: tr({ en: 'Use your existing account', zh: '使用原来的账号' }),
    phoneHint: tr({ en: 'Authorize your phone number to find your account. Nothing is linked or created without your confirmation.', zh: '授权手机号查找原账号。未经确认，不会绑定或创建账号。' }),
    phoneAuthorize: tr({ en: 'Authorize phone number', zh: '授权手机号' }),
    phoneOtherLogin: tr({ en: 'Use another sign-in method', zh: '使用其他方式登录' }),
    phoneDeclined: tr({ en: 'Phone authorization was not completed. Try again or use another sign-in method.', zh: '尚未完成手机号授权，可重试或使用其他方式登录。' }),
    phoneUnsupported: tr({ en: 'Update WeChat to authorize your phone number, or use another sign-in method.', zh: '请更新微信后授权手机号，或使用其他方式登录。' }),
    phoneFoundTitle: tr({ en: 'Your existing account', zh: '找到原账号' }),
    phoneFoundHint: tr({ en: 'This phone number belongs to the account below. Confirm to link WeChat and sign in, keeping your membership and data.', zh: '此手机号已绑定下方账号。确认后绑定微信并登录，保留原会员和数据。' }),
    cancelLabel: tr({ en: 'Cancel', zh: '取消' }),
    backToChoiceLabel: tr({ en: 'Back to account choice', zh: '返回上一步' }),
    clearCodeLabel: tr({ en: 'Clear sign-in code', zh: '清除登录码' }),
    linkCodeLabel: tr({ en: 'Enter 6-digit sign-in code', zh: '输入 6 位登录码' }),
    linkCodeHint: tr({ en: 'Verify your existing account to get a six-digit sign-in code, then enter it here.', zh: '验证原账号后获取 6 位登录码，然后在这里输入。' }),
    linkCodeReadyHint: tr({ en: 'Have a code? Enter the 6 digits below.', zh: '已有登录码？在下方输入 6 位数字。' }),
    openLinkCodeWebsiteLabel: tr({ en: 'Sign in on the website', zh: '去网站登录' }),
    emailLinkCodeLabel: tr({ en: 'Email, phone or password', zh: '邮箱、手机或密码验证' }),
    previewLinkCodeLabel: tr({ en: 'Continue', zh: '继续' }),
    confirmLinkCodeLabel: tr({ en: 'Sign in to this account', zh: '登录这个账号' }),
    loginAsLabel: tr({ en: 'Account:', zh: '登录账号：' }),
    linkCodeInvalid: tr({ en: 'Enter the six-digit sign-in code you received.', zh: '请输入获取的 6 位登录码。' }),
    choiceExpired: tr({ en: 'This sign-in request expired. Start again.', zh: '本次登录已过期，请重新开始。' }),
    defaultUser: tr({ en: 'CubeRoot user', zh: 'CubeRoot 用户' }),
    entryCopy: tr({
      en: 'Tap the bottom-right button to open CubeRoot',
      zh: '点击右下角进入魔方根',
    }),
    loginButtonBusyLabel: tr({
      en: `Signing in with ${providerName}`,
      zh: `${providerName}登录处理中`,
    }),
    loginButtonLabel: tr({
      en: `Sign in with ${providerName}`,
      zh: `${providerName}登录`,
    }),
    linkExistingAccountLabel: tr({ en: 'Sign in to an existing CubeRoot account', zh: '登录已有 CubeRoot 账号' }),
    loginIntro: isDouyinMiniProgram()
      ? tr({
        en: 'Sign in to your CubeRoot account.',
        zh: '登录你的 CubeRoot 账号。',
      })
      : tr({
        en: 'Sign in with the same CubeRoot account you use on the website. If you have already used WeChat there, the same account is recognized automatically.',
        zh: '登录后使用与网站相同的 CubeRoot 账号。已在网站通过微信登录过时，会自动识别为同一账号。',
      }),
    loginNote: isDouyinMiniProgram()
      ? tr({
        en: 'We do not read your Douyin nickname or phone number. Only your Douyin account identifier is used to sign you in.',
        zh: '不会读取抖音昵称或手机号，仅使用抖音账号标识完成登录。',
      })
      : tr({
        en: 'Phone numbers are only read with your authorization to find or link your account. Linked WeChat accounts sign in directly next time.',
        zh: '仅在你授权后读取手机号，用于查找或绑定账号。微信绑定后，下次直接登录。',
      }),
    pageTitle: tr({ en: 'Me', zh: '我的' }),
    policyFailure: tr({
      en: 'The User Agreement and Privacy Policy are temporarily unavailable. Try again later.',
      zh: '用户协议与隐私政策暂时无法打开，请稍后重试',
    }),
    privacyLabel: tr({ en: 'Privacy Policy', zh: '《隐私政策》' }),
    retrySessionAria: tr({
      en: 'Read the device sign-in state again',
      zh: '重新读取设备登录状态',
    }),
    retrySessionLabel: tr({ en: 'Try again', zh: '重新读取' }),
    signingInLabel: tr({ en: 'Signing in', zh: '正在登录' }),
    storageUnavailable: tr({
      en: 'Unable to read the sign-in state on this device. Try again.',
      zh: '暂时无法读取设备上的登录状态，请重新读取。',
    }),
    userAgreementLabel: tr({ en: 'User Agreement', zh: '《用户协议》' }),
    browserLoginFailure: tr({
      en: 'Website sign-in could not be confirmed. Return to Safari and try again.',
      zh: '未能确认网页登录，请返回 Safari 重试',
    }),
    existingAccountRequired: tr({
      en: 'This WeChat account is not linked. Return to your browser and use your existing sign-in method.',
      zh: '此微信尚未绑定，请返回浏览器，使用原账号的登录方式。',
    }),
    browserLoginConfirmContent: tr({
      en: 'Safari is requesting access to this CubeRoot account.',
      zh: 'Safari 正在请求登录此魔方根账号',
    }),
    browserLoginConfirmTitle: tr({ en: 'Confirm website sign-in', zh: '确认网页登录' }),
    browserLoginSuccess: tr({
      en: 'Signed in. Returning to Safari',
      zh: '登录成功，正在返回 Safari',
    }),
  };
}
let ACCOUNT_COPY = createAccountCopy();
type AccountSection = 'home' | 'space' | 'security' | 'settings';

interface AccountPageData {
  appearanceStyle: string;
  appearanceScheme: 'light' | 'dark';
  wallLabels: ReturnType<typeof wallpaperLabels>;
  wallEditor: import('../../lib/wallpaper-editor').Editor | null;
  appearanceSettings: ReturnType<typeof localAppearanceView> | null;
  accountSection: AccountSection;
  isAccountDetail: boolean;
  showFullSpace: boolean;
  spaceFollows: typeof emptySpaceFollows;
  accountError: string;
  accountLinkPending: boolean;
  accountLinkRequired: boolean;
  accountLinkCodeMode: boolean;
  accountCanCreate: boolean;
  wechatPhoneRequired: boolean;
  wechatPhoneSupported: boolean;
  phoneAccountFound: boolean;
  existingOnly: boolean;
  accountLinkCode: string;
  accountLinkTargetId: number | null;
  accountLinkTargetName: string;
  agreementAccepted: boolean;
  agreementDialogOpen: boolean;
  copy: typeof ACCOUNT_COPY;
  displayName: string;
  profileInitial: string;
  avatarUrl: string;
  editingName: boolean;
  nameDraft: string;
  nameBusy: boolean;
  identitiesOpen: boolean;
  identitiesBusy: boolean;
  identitiesError: string;
  identityRows: Array<{ key: string; label: string; handle: string }>;
  hasPassword: boolean;
  identityMutationBusy: boolean;
  isTimelineEntry: boolean;
  loginBusy: boolean;
  loginError: string;
  loginRequired: boolean;
  loginStorageUnavailable: boolean;
  loginButtonBusyLabel: string;
  loginButtonLabel: string;
  loginIntro: string;
  loginNote: string;
  requiresAgreement: boolean;
  uidText: string;
  wcaId: string;
  browserLoginPending: boolean;
  wcaLinkPending: boolean;
}

interface AccountPageInstance {
  browserLoginApproval?: string;
  browserLoginExistingOnly?: boolean;
  wcaLinkTicket?: string;
  wcaLinkBaseline?: string;
  wcaLinkSessionToken?: string;
  data: AccountPageData;
  setData(data: Partial<AccountPageData>): void;
}

type PagePendingIdentity = PendingIdentity & { expiresAt: number; sessionToken: string | undefined };
const pendingIdentities = new WeakMap<AccountPageInstance, PagePendingIdentity>();
const disposedPages = new WeakSet<AccountPageInstance>();
const sessionChecks = new WeakMap<AccountPageInstance, object>();
const profileAttempts = new WeakMap<object, object>();
const profileSessions = new WeakMap<object, string>();
const identityAttempts = new WeakMap<object, object>();
const loadedIdentities = new WeakMap<object, { session: SessionData; rows: NativeAccountIdentity[] }>();
const accountActionAttempts = new WeakMap<object, object>();
const EMPTY_IDENTITIES = { identitiesOpen: false, identitiesBusy: false, identitiesError: '', identityRows: [], hasPassword: false };
const phonePrompts = new WeakMap<AccountPageInstance, object>();
const phoneAuthorizations = new WeakMap<AccountPageInstance, { prompt: object; sessionToken: string | undefined }>();
const EMPTY_LINK_CODE = { accountLinkCode: '', accountLinkTargetId: null, accountLinkTargetName: '' };

function clearPendingIdentity(page: AccountPageInstance): void {
  pendingIdentities.delete(page);
  phonePrompts.delete(page);
  phoneAuthorizations.delete(page);
  page.setData({ ...EMPTY_LINK_CODE, accountCanCreate: false, phoneAccountFound: false, wechatPhoneRequired: false, accountLinkRequired: false, accountLinkCodeMode: false, loginBusy: false });
}

function currentPendingIdentity(page: AccountPageInstance): PagePendingIdentity | null {
  const pending = pendingIdentities.get(page);
  if (!pending) return null;
  if (pending.expiresAt <= Date.now()) {
    clearPendingIdentity(page);
    page.setData({ loginError: ACCOUNT_COPY.choiceExpired });
    return null;
  }
  const snapshot = getStoredSessionSnapshot();
  if (snapshot.status === 'unavailable' || snapshot.session?.token !== pending.sessionToken) {
    clearPendingIdentity(page);
    refreshStoredSession(page);
    return null;
  }
  return pending;
}

async function completePendingIdentity(page: AccountPageInstance, action: 'create' | 'link_with_code' | 'link_verified_phone'): Promise<void> {
  if (page.data.loginBusy || page.data.isTimelineEntry) return;
  const pending = currentPendingIdentity(page);
  if (!pending) return;
  if (action === 'create' && (page.browserLoginExistingOnly || pending.phoneAccount)) return;
  if (action === 'link_verified_phone' && !pending.phoneAccount) return;
  if (page.data.requiresAgreement && !page.data.agreementAccepted) {
    page.setData({ loginError: ACCOUNT_COPY.agreementRequired }); return;
  }
  if (action === 'link_with_code' && !page.data.accountLinkTargetId) return;
  const linkCode = page.data.accountLinkCode;
  page.setData({ loginBusy: true, loginError: '' });
  try {
    const session = await completeMiniProgramIdentity(pending.ticket, action, {
      ...(action === 'link_with_code' ? { linkCode, expectedUid: page.data.accountLinkTargetId! } : {}),
      ...(action === 'link_verified_phone' ? { expectedUid: pending.phoneAccount!.id } : {}),
      isCurrent: () => {
        const currentSession = getStoredSessionSnapshot();
        return !disposedPages.has(page) && pendingIdentities.get(page) === pending
          && currentSession.status === 'available'
          && currentSession.session?.token === pending.sessionToken;
      },
    });
    await finishMiniProgramLogin(page, session);
  } catch (error) {
    if (disposedPages.has(page) || pendingIdentities.get(page) !== pending) return;
    if (currentPendingIdentity(page) !== pending) return;
    if (error instanceof ApiError && error.code === 'INVALID_IDENTITY_TICKET') clearPendingIdentity(page);
    page.setData({ loginBusy: false, loginError: loginErrorMessage(error),
      ...(!pending.phoneAccount ? { accountLinkTargetId: null, accountLinkTargetName: '' } : {}),
    });
  }
}

async function finishMiniProgramLogin(page: AccountPageInstance, session: SessionData): Promise<void> {
  clearPendingIdentity(page);
  page.setData({ ...sessionView(session), loginBusy: !!page.browserLoginApproval, loginError: '', loginStorageUnavailable: false });
  try {
    if (await approvePendingBrowserLogin(page, session)) return;
  } catch (error) {
    if (!disposedPages.has(page)) {
      page.browserLoginApproval = undefined;
      refreshStoredSession(page);
      // An expired browser request and an expired local session can both return 401.
      if (error instanceof ApiError && error.status === 401) void revalidateAccount(page);
      page.setData({ loginBusy: false, browserLoginPending: false, accountError: ACCOUNT_COPY.browserLoginFailure });
    }
    return;
  }
  if (disposedPages.has(page)) return;
  page.setData({ loginBusy: false });
  resumeRequiredSessionDestination();
}

async function revalidateAccount(page: AccountPageInstance): Promise<void> {
  const stored = getStoredSessionSnapshot().session;
  const check = {};
  sessionChecks.set(page, check);
  if (!stored) return;
  const current = () => sessionChecks.get(page) === check && getStoredSessionSnapshot().session?.token === stored.token;
  try {
    const session = await validateStoredSession(stored, current);
    if (!current()) return;
    page.setData(sessionView(session));
    if (!page.wcaLinkTicket) return;
    if (page.wcaLinkSessionToken && page.wcaLinkSessionToken !== stored.token) {
      page.wcaLinkTicket = undefined;
      page.setData({ wcaLinkPending: false });
    } else if (session.user.wcaId && session.user.wcaId !== page.wcaLinkBaseline) {
      page.wcaLinkTicket = undefined;
      page.setData({ wcaLinkPending: false, accountError: tr({ en: 'WCA linked.', zh: 'WCA 已绑定' }) });
    }
  } catch (error) {
    if (!current() || !(error instanceof ApiError) || error.status !== 401) return;
    if (clearStoredSession()) {
      refreshStoredSession(page);
    } else {
      page.setData({ ...sessionView(null), loginStorageUnavailable: true, loginError: ACCOUNT_COPY.storageUnavailable });
    }
  }
}

async function openWcaAuthorization(page: AccountPageInstance, ticket: string, url: string) {
  const current = () => !disposedPages.has(page) && page.wcaLinkTicket === ticket
    && getStoredSessionSnapshot().session?.token === page.wcaLinkSessionToken;
  if (await openExternalUrl(url).catch(() => false) || !current()) return;
  const api = miniProgramApi();
  const fail = () => {
    if (!current()) return;
    page.wcaLinkTicket = undefined;
    page.setData({ wcaLinkPending: false, accountError: tr({
      en: 'Could not open or copy the WCA link. Try linking again.',
      zh: '无法打开或复制 WCA 授权链接，请重新绑定。',
    }) });
  };
  try {
    api.setClipboardData({ data: url, fail, success() {
      if (!current()) return;
      api.showModal({
        title: tr({ en: 'Open in browser', zh: '请在浏览器打开' }),
        content: tr({ en: 'Link copied. Paste it in your system browser to link WCA.', zh: '链接已复制，请粘贴到系统浏览器中完成 WCA 绑定。' }),
        showCancel: false,
      });
    } });
  } catch { fail(); }
}

const BROWSER_LOGIN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

async function approvePendingBrowserLogin(
  page: AccountPageInstance,
  session: SessionData,
): Promise<boolean> {
  const approval = page.browserLoginApproval;
  if (!approval) return false;
  const assertCurrentSession = () => {
    const current = getStoredSessionSnapshot();
    if (disposedPages.has(page) || current.status !== 'available' || current.session?.token !== session.token) {
      page.browserLoginApproval = undefined;
      throw new ApiError(409, 'browser approval account changed', 'ACCOUNT_CHANGED');
    }
  };
  assertCurrentSession();
  const api = miniProgramApi();
  const approved = await new Promise<boolean>((resolve, reject) => {
    api.showModal({
      title: ACCOUNT_COPY.browserLoginConfirmTitle,
      content: ACCOUNT_COPY.browserLoginConfirmContent,
      confirmText: tr({ en: 'Sign in', zh: '确认登录' }),
      success: (result) => resolve(result.confirm),
      fail: reject,
    });
  });
  assertCurrentSession();
  await approveWechatBrowserLogin(session, approval, approved);
  assertCurrentSession();
  page.browserLoginApproval = undefined;
  if (approved && typeof api.showToast === 'function') {
    api.showToast({ icon: 'none', title: ACCOUNT_COPY.browserLoginSuccess });
  }
  api.exitMiniProgram({
    fail: () => {
      if (disposedPages.has(page)) return;
      refreshStoredSession(page);
      page.setData({
        accountError: approved && getStoredSessionSnapshot().session?.token === session.token ? ACCOUNT_COPY.browserLoginSuccess : '',
        browserLoginPending: false,
        loginBusy: false,
      });
    },
  });
  return true;
}

function isTimelineSinglePage(): boolean {
  if (isDouyinMiniProgram()) return false;
  try {
    const api = miniProgramApi();
    return typeof api.getLaunchOptionsSync === 'function'
      && api.getLaunchOptionsSync().scene === TIMELINE_SCENE;
  } catch {
    return false;
  }
}

function setAccountNavigationTitle(section: AccountSection = 'home'): void {
  const api = miniProgramApi();
  if (typeof api.setNavigationBarTitle !== 'function') return;
  try {
    api.setNavigationBarTitle({ title: {
      home: ACCOUNT_COPY.pageTitle,
      space: ACCOUNT_COPY.spaceLabel,
      security: ACCOUNT_COPY.securityLabel,
      settings: ACCOUNT_COPY.appearanceLabel,
    }[section] });
  } catch {
    // A navigation title failure must not block account access.
  }
}

function sessionView(session: SessionData | null): Pick<
  AccountPageData, 'displayName' | 'profileInitial' | 'avatarUrl' | 'loginRequired' | 'uidText' | 'wcaId'
> {
  if (!session) {
    return {
      displayName: '',
      profileInitial: '',
      avatarUrl: '',
      loginRequired: true,
      uidText: '',
      wcaId: '',
    };
  }
  const displayName = session.user.name || ACCOUNT_COPY.defaultUser;
  return {
    displayName,
    avatarUrl: miniProgramAvatar(session.user),
    profileInitial: Array.from(displayName.trim())[0]?.toUpperCase() ?? '',
    loginRequired: false,
    uidText: session.user.uid === undefined ? '' : String(session.user.uid),
    wcaId: session.user.wcaId ?? '',
  };
}

function refreshStoredSession(page: AccountPageInstance): void {
  const snapshot = getStoredSessionSnapshot();
  if (snapshot.status === 'unavailable') {
    page.setData({
      ...sessionView(null),
      loginError: ACCOUNT_COPY.storageUnavailable,
      loginStorageUnavailable: true,
    });
    return;
  }
  if (snapshot.session) clearPendingIdentity(page);
  page.setData({
    ...sessionView(snapshot.session),
    ...(snapshot.session ? { accountLinkRequired: false, wechatPhoneRequired: false } : {}),
    loginError: '',
    loginStorageUnavailable: false,
  });
}

async function completeMiniProgramLogin(
  page: AccountPageInstance,
  phoneAuthorization?: { code: string; prompt: object; sessionToken: string | undefined },
): Promise<void> {
  if (page.data.isTimelineEntry || page.data.loginBusy) return;
  if (currentPendingIdentity(page)) {
    page.setData({ accountLinkRequired: true }); return;
  }
  if (page.data.requiresAgreement && !page.data.agreementAccepted) {
    page.setData({ loginError: ACCOUNT_COPY.agreementRequired });
    return;
  }
  const originalSession = getStoredSessionSnapshot();
  if (originalSession.status === 'unavailable') {
    page.setData({ loginError: ACCOUNT_COPY.storageUnavailable, loginStorageUnavailable: true });
    return;
  }
  const sessionUnchanged = () => {
    const current = getStoredSessionSnapshot();
    return current.status === 'available' && current.session?.token === originalSession.session?.token;
  };
  if (phoneAuthorization && (originalSession.session?.token !== phoneAuthorization.sessionToken
    || phonePrompts.get(page) !== phoneAuthorization.prompt)) return;
  const isCurrent = () => !disposedPages.has(page) && sessionUnchanged()
    && (!phoneAuthorization || phonePrompts.get(page) === phoneAuthorization.prompt);
  page.setData({ accountLinkRequired: false, loginBusy: true, loginError: '' });
  try {
    const session = await loginWithMiniProgram({ phoneCode: phoneAuthorization?.code, isCurrent });
    await finishMiniProgramLogin(page, session);
  } catch (error) {
    if (disposedPages.has(page) || (phoneAuthorization && phonePrompts.get(page) !== phoneAuthorization.prompt)) return;
    if (!sessionUnchanged()) {
      refreshStoredSession(page);
      page.setData({ loginBusy: false });
      return;
    }
    if (error instanceof ApiError && error.code === 'WECHAT_PHONE_REQUIRED' && !isDouyinMiniProgram()) {
      phonePrompts.set(page, {});
      let supported = false;
      try { supported = miniProgramApi().canIUse('button.open-type.getRealtimePhoneNumber'); } catch { /* Keep other sign-in available. */ }
      page.setData({ wechatPhoneRequired: true, wechatPhoneSupported: supported, loginBusy: false, loginError: supported ? '' : ACCOUNT_COPY.phoneUnsupported });
      return;
    }
    if (error instanceof ApiError && error.pending?.provider === (isDouyinMiniProgram() ? 'douyin' : 'wechat')) {
      if (!disposedPages.has(page) && !pendingIdentities.has(page)) {
        pendingIdentities.set(page, { ...error.pending, expiresAt: Date.now() + error.pending.expiresInSeconds * 1000, sessionToken: originalSession.session?.token });
        phonePrompts.delete(page);
        phoneAuthorizations.delete(page);
        page.setData({ accountCanCreate: !error.pending.phoneAccount && !page.browserLoginExistingOnly, wechatPhoneRequired: false, phoneAccountFound: !!error.pending.phoneAccount, accountLinkRequired: true, accountLinkCodeMode: false, ...EMPTY_LINK_CODE,
          ...(error.pending.phoneAccount ? { accountLinkTargetId: error.pending.phoneAccount.id, accountLinkTargetName: error.pending.phoneAccount.displayName || ACCOUNT_COPY.defaultUser } : {}),
          loginBusy: false, loginError: '', loginStorageUnavailable: false });
      }
      return;
    }
    page.setData({
      accountCanCreate: false,
      accountLinkRequired: error instanceof ApiError
        && error.code === 'WECHAT_ACCOUNT_LINK_REQUIRED' && !page.browserLoginExistingOnly,
      loginBusy: false,
      loginError: page.browserLoginExistingOnly && error instanceof ApiError
        && error.code === 'WECHAT_ACCOUNT_LINK_REQUIRED'
        ? ACCOUNT_COPY.existingAccountRequired : loginErrorMessage(error),
      loginStorageUnavailable: isSessionStorageError(error),
      browserLoginPending: false,
    });
  }
}

const accountPageOptions: WechatMiniprogram.Page.Options<AccountPageData, WechatMiniprogram.Page.CustomOption> = {
  data: {
    appearanceStyle: '',
    appearanceScheme: 'light',
    appearanceSettings: null, wallEditor: null, wallLabels: wallpaperLabels(),
    accountSection: 'home',
    isAccountDetail: false,
    showFullSpace: !isDouyinMiniProgram(),
    spaceFollows: emptySpaceFollows,
    accountError: '',
    accountLinkPending: false,
    accountLinkRequired: false,
    accountLinkCodeMode: false,
    accountCanCreate: false,
    wechatPhoneRequired: false,
    wechatPhoneSupported: false,
    phoneAccountFound: false,
    existingOnly: false,
    ...EMPTY_LINK_CODE,
    agreementAccepted: false,
    agreementDialogOpen: false,
    copy: ACCOUNT_COPY,
    displayName: '',
    profileInitial: '',
    avatarUrl: '',
    editingName: false,
    nameDraft: '',
    nameBusy: false,
    ...EMPTY_IDENTITIES,
    identityMutationBusy: false,
    isTimelineEntry: false,
    loginBusy: false,
    loginError: '',
    loginRequired: true,
    loginStorageUnavailable: false,
    loginButtonBusyLabel: ACCOUNT_COPY.loginButtonBusyLabel,
    loginButtonLabel: ACCOUNT_COPY.loginButtonLabel,
    loginIntro: ACCOUNT_COPY.loginIntro,
    loginNote: ACCOUNT_COPY.loginNote,
    requiresAgreement: isDouyinMiniProgram(),
    uidText: '',
    wcaId: '',
    browserLoginPending: false,
    wcaLinkPending: false,
  },

  onLoad(options: Record<string, unknown> = {}) {
    disposedPages.delete(this as unknown as AccountPageInstance);
    if (isTimelineSinglePage()) {
      this.setData({ isTimelineEntry: true });
      return;
    }
    if (this.data.isAccountDetail) {
      if (options.section === 'security' && !isDouyinMiniProgram()) {
        miniProgramApi().redirectTo({
          url: '/pages/web/index?key=account-security',
          fail: () => miniProgramApi().switchTab({ url: '/pages/account/index' }),
        });
        return;
      }
      const section = options.section === 'security' ? 'security' : 'settings';
      ACCOUNT_COPY = createAccountCopy();
      this.setData({ accountSection: section, copy: ACCOUNT_COPY });
      setAccountNavigationTitle(section);
      this.refreshAppearanceSettings();
      refreshStoredSession(this as unknown as AccountPageInstance);
      return;
    }
    setAccountNavigationTitle();
    showPublicShareMenu();
    const wcaLink = typeof options.wcaLink === 'string' && BROWSER_LOGIN_PATTERN.test(options.wcaLink)
      ? options.wcaLink : '';
    if (!isDouyinMiniProgram() && options.wcaLink !== undefined) {
      let url = typeof options.wcaUrl === 'string' ? options.wcaUrl : '';
      try { url = decodeURIComponent(url); } catch { url = ''; }
      const snapshot = getStoredSessionSnapshot();
      if (snapshot.session && wcaLink && url === SITE_ORIGIN + '/auth/miniprogram/wca-link?ticket=' + wcaLink) {
        this.wcaLinkTicket = wcaLink;
        this.wcaLinkSessionToken = snapshot.session.token;
        this.wcaLinkBaseline = snapshot.session.user.wcaId ?? '';
        this.setData({ wcaLinkPending: true, accountError: '' });
        void openWcaAuthorization(this as unknown as AccountPageInstance, wcaLink, url);
      } else {
        this.setData({ accountError: tr({ en: 'Invalid WCA link. Try linking again.', zh: 'WCA 授权链接无效，请重新绑定。' }) });
      }
    }
    const browserLogin = typeof options.browserLogin === 'string'
      && BROWSER_LOGIN_PATTERN.test(options.browserLogin)
      && !isDouyinMiniProgram()
      ? options.browserLogin
      : '';
    if (browserLogin) {
      this.browserLoginApproval = browserLogin;
      this.browserLoginExistingOnly = options.existingOnly === '1';
      this.setData({ existingOnly: this.browserLoginExistingOnly, browserLoginPending: true, loginBusy: true, loginError: '' });
      const snapshot = getStoredSessionSnapshot();
      if (snapshot.status === 'available' && snapshot.session) {
        void finishMiniProgramLogin(this as unknown as AccountPageInstance, snapshot.session);
      } else {
        this.setData({ loginBusy: false });
        // Opening a browser handoff is not consent to create a new account.
        void completeMiniProgramLogin(this as unknown as AccountPageInstance);
      }
      return;
    }
    refreshStoredSession(this as unknown as AccountPageInstance);
  },

  refreshLocale() {
    if (this.data.isTimelineEntry) return;
    ACCOUNT_COPY = createAccountCopy();
    this.setData({ copy: ACCOUNT_COPY, wallLabels: wallpaperLabels(),
      loginButtonBusyLabel: ACCOUNT_COPY.loginButtonBusyLabel,
      loginButtonLabel: ACCOUNT_COPY.loginButtonLabel,
      loginIntro: ACCOUNT_COPY.loginIntro, loginNote: ACCOUNT_COPY.loginNote,
    });
    this.refreshAppearanceSettings();
    const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : [this];
    if (pages[pages.length - 1] === this) {
      setAccountNavigationTitle(this.data.isAccountDetail ? this.data.accountSection : 'home');
    }
  },

  onShow() {
    if (this.data.isTimelineEntry) return;
    identityAttempts.delete(this);
    this.setData({ ...EMPTY_IDENTITIES });
    this.refreshLocale();
    this.setData({ appearanceStyle: nativeAppearanceStyle(), appearanceScheme: nativeAppearanceScheme() });
    applyNativeAppearance();
    if (this.data.isTimelineEntry || (this.data.browserLoginPending && !this.data.accountLinkPending)) return;
    const shouldRetryAccountLink = this.data.accountLinkPending;
    if (shouldRetryAccountLink) clearPendingIdentity(this as unknown as AccountPageInstance);
    showPublicShareMenu();
    refreshStoredSession(this as unknown as AccountPageInstance);
    void refreshSpaceFollows(this);
    void revalidateAccount(this as unknown as AccountPageInstance);
    currentPendingIdentity(this as unknown as AccountPageInstance);
    this.setData({ accountLinkPending: false });
    if (shouldRetryAccountLink) {
      void completeMiniProgramLogin(this as unknown as AccountPageInstance);
}
  },

  onHide() {
    sessionChecks.delete(this as unknown as AccountPageInstance);
    clearSpaceFollows(this);
    accountActionAttempts.delete(this);
    loadedIdentities.delete(this);
    identityAttempts.delete(this);
    profileAttempts.delete(this);
    profileSessions.delete(this);
    this.setData({ editingName: false, nameDraft: '', nameBusy: false, identityMutationBusy: false, ...EMPTY_IDENTITIES });
  },

  onUnload() {
    sessionChecks.delete(this as unknown as AccountPageInstance);
    clearSpaceFollows(this);
    accountActionAttempts.delete(this);
    loadedIdentities.delete(this);
    identityAttempts.delete(this);
    profileAttempts.delete(this);
    profileSessions.delete(this);
    disposedPages.add(this as unknown as AccountPageInstance);
    pendingIdentities.delete(this as unknown as AccountPageInstance);
    phonePrompts.delete(this as unknown as AccountPageInstance);
    phoneAuthorizations.delete(this as unknown as AccountPageInstance);
    cancelWebsiteNavigation(this);
  },

  onShareAppMessage() {
    return resolveAccountPageShare();
  },

  onShareTimeline() {
    return toTimelineShare(resolveAccountPageShare());
  },

  async loginWithMiniProgram() {
    if (this.data.requiresAgreement && !this.data.agreementAccepted) {
      if (!this.data.loginBusy && !this.data.agreementDialogOpen) {
        this.setData({ agreementDialogOpen: true, loginError: '' });
      }
      return;
    }
    await completeMiniProgramLogin(this as unknown as AccountPageInstance);
  },

  cancelAgreementLogin() {
    this.setData({ agreementDialogOpen: false });
  },

  async confirmAgreementLogin() {
    if (!this.data.agreementDialogOpen || this.data.loginBusy) return;
    this.setData({ agreementAccepted: true, agreementDialogOpen: false });
    await completeMiniProgramLogin(this as unknown as AccountPageInstance);
  },

  async createAccount() {
    await completePendingIdentity(this as unknown as AccountPageInstance, 'create');
  },

  linkExistingAccount() {
    if (this.data.isTimelineEntry || this.data.loginBusy) return;
    if (currentPendingIdentity(this as unknown as AccountPageInstance)) {
      this.setData({ accountLinkCodeMode: true, loginError: '' });
      return;
    }
    if (isDouyinMiniProgram()) return;
    clearPendingIdentity(this as unknown as AccountPageInstance);
    this.setData({ accountLinkPending: true, loginError: '' });
    openWebsitePageOnce(this, 'account-link', {
      failureMessage: ACCOUNT_COPY.accountLinkFailure,
      onFailure: (message) => this.setData({
        accountLinkPending: false,
        loginError: message,
      }),
    });
  },

  beginPhoneAuthorization() {
    const page = this as unknown as AccountPageInstance;
    if (isDouyinMiniProgram() || this.data.loginBusy || !this.data.wechatPhoneRequired || !this.data.wechatPhoneSupported) return;
    const prompt = phonePrompts.get(page);
    const snapshot = getStoredSessionSnapshot();
    if (!prompt || snapshot.status !== 'available') { this.setData({ loginError: ACCOUNT_COPY.storageUnavailable }); return; }
    phoneAuthorizations.set(page, { prompt, sessionToken: snapshot.session?.token });
  },

  async authorizePhone(event: { detail?: { code?: unknown; errMsg?: unknown } }) {
    const page = this as unknown as AccountPageInstance;
    const attempt = phoneAuthorizations.get(page);
    phoneAuthorizations.delete(page);
    if (!attempt || disposedPages.has(page) || isDouyinMiniProgram() || this.data.loginBusy
      || !this.data.wechatPhoneRequired || phonePrompts.get(page) !== attempt.prompt) return;
    const code = typeof event.detail?.code === 'string' ? event.detail.code.trim() : '';
    const failed = typeof event.detail?.errMsg === 'string' && !event.detail.errMsg.endsWith(':ok');
    if (failed || !code || code.length > 512 || /[\u0000-\u001f\u007f]/.test(code)) {
      this.setData({ loginError: ACCOUNT_COPY.phoneDeclined }); return;
    }
    await completeMiniProgramLogin(page, { ...attempt, code });
  },

  async confirmPhoneAccount() {
    await completePendingIdentity(this as unknown as AccountPageInstance, 'link_verified_phone');
  },

  openLinkCodeWebsite() {
    if (this.data.loginBusy || !currentPendingIdentity(this as unknown as AccountPageInstance)) return;
    openWebsitePageOnce(this, 'account-link', { failureMessage: ACCOUNT_COPY.accountLinkFailure, onFailure: (message) => this.setData({ loginError: message }) });
  },

  openEmailLinkCode() {
    if (this.data.loginBusy || !currentPendingIdentity(this as unknown as AccountPageInstance)) return;
    this.setData({ loginBusy: true });
    try { miniProgramApi().navigateTo({
      url: '/pages/account-link/index',
      fail: () => this.setData({ loginError: ACCOUNT_COPY.accountLinkFailure }),
      complete: () => this.setData({ loginBusy: false }),
    }); } catch { this.setData({ loginBusy: false, loginError: ACCOUNT_COPY.accountLinkFailure }); }
  },

  onLinkCodeInput(event: WechatMiniprogram.Input) {
    if (this.data.loginBusy) return;
    const accountLinkCode = event.detail.value.replace(/\D/g, '').slice(0, 6);
    this.setData({ accountLinkCode, accountLinkTargetId: null, accountLinkTargetName: '', loginError: '' });
  },

  clearLinkCode() {
    if (!this.data.loginBusy) this.setData({ ...EMPTY_LINK_CODE, loginError: '' });
  },

  async previewLinkCode() {
    if (this.data.loginBusy) return;
    const page = this as unknown as AccountPageInstance;
    const pending = currentPendingIdentity(page);
    if (!pending) return;
    const linkCode = this.data.accountLinkCode;
    if (!/^\d{6}$/.test(linkCode)) { this.setData({ loginError: ACCOUNT_COPY.linkCodeInvalid }); return; }
    this.setData({ loginBusy: true, loginError: '' });
    try {
      const target = await previewIdentityLinkCode(pending.ticket, linkCode);
      if (disposedPages.has(page) || currentPendingIdentity(page) !== pending || this.data.accountLinkCode !== linkCode) return;
      this.setData({ accountLinkTargetId: target.id, accountLinkTargetName: target.displayName || ACCOUNT_COPY.defaultUser, loginBusy: false });
    } catch (error) {
      if (!disposedPages.has(page) && currentPendingIdentity(page) === pending) {
        if (error instanceof ApiError && error.code === 'INVALID_IDENTITY_TICKET') clearPendingIdentity(page);
        this.setData({ loginBusy: false, loginError: loginErrorMessage(error) });
      }
    }
  },

  async confirmLinkCode() {
    await completePendingIdentity(this as unknown as AccountPageInstance, 'link_with_code');
  },

  cancelIdentityChoice() {
    if (this.data.loginBusy) return;
    const page = this as unknown as AccountPageInstance;
    if (this.data.accountLinkCodeMode) {
      if (currentPendingIdentity(page)) this.setData({ ...EMPTY_LINK_CODE, accountLinkCodeMode: false, loginError: '' });
      return;
    }
    clearPendingIdentity(page);
    this.setData({ loginError: '' });
  },

  retryMiniProgramSession() {
    if (this.data.isTimelineEntry) return;
    refreshStoredSession(this as unknown as AccountPageInstance);
    void revalidateAccount(this as unknown as AccountPageInstance);
  },

  toggleAgreement() {
    if (!this.data.requiresAgreement || this.data.loginBusy) return;
    if (this.data.agreementDialogOpen) return;
    this.setData({
      agreementAccepted: !this.data.agreementAccepted,
      loginError: '',
    });
  },

  openPolicy(event?: { currentTarget: { dataset: { policy?: string } } }) {
    if ((!this.data.requiresAgreement && !this.data.wechatPhoneRequired) || this.data.loginBusy) return;
    this.setData({ loginError: '' });
    openWebsitePageOnce(this, 'privacy', {
      policyDocument: this.data.requiresAgreement ? (event?.currentTarget.dataset.policy === 'terms' ? 'terms' : 'privacy') : undefined,
      failureMessage: ACCOUNT_COPY.policyFailure,
      onFailure: (message) => this.setData({ loginError: message }),
    });
  },

  toggleIdentities() {
    if (this.data.identityMutationBusy) return;
    if (this.data.identitiesOpen) {
      identityAttempts.delete(this);
      loadedIdentities.delete(this);
      this.setData({ ...EMPTY_IDENTITIES });
    } else { void this.loadIdentities(); }
  },

  async loadIdentities() {
    if (this.data.loginRequired || this.data.isTimelineEntry || this.data.identitiesBusy || this.data.identityMutationBusy) return;
    const session = getStoredSessionSnapshot().session;
    if (!session) { refreshStoredSession(this as unknown as AccountPageInstance); return; }
    const attempt = {};
    identityAttempts.set(this, attempt);
    loadedIdentities.delete(this);
    const current = () => identityAttempts.get(this) === attempt;
    this.setData({ ...EMPTY_IDENTITIES, identitiesOpen: true, identitiesBusy: true });
    try {
      const result = await fetchNativeAccountIdentities(session, current);
      if (!current()) return;
      const rows = visibleAccountIdentities(result.identities);
      loadedIdentities.set(this, { session, rows });
      this.setData({ hasPassword: result.hasPassword, identityRows: rows.map((row, index) => ({
        key: String(index), label: tr(Object.prototype.hasOwnProperty.call(ACCOUNT_PROVIDER_LABELS, row.provider)
          ? ACCOUNT_PROVIDER_LABELS[row.provider] : { zh: row.provider, en: row.provider }),
        handle: ['email', 'phone', 'wca'].includes(row.provider) ? row.providerUid : '',
      })) });
    } catch {
      if (current()) this.setData({ identitiesError: tr({ zh: '登录方式加载失败，请重试。', en: 'Could not load sign-in methods. Try again.' }) });
    } finally {
      if (current()) { identityAttempts.delete(this); this.setData({ identitiesBusy: false }); }
    }
  },

  unlinkIdentity(event: { currentTarget: { dataset: { index?: string | number } } }) {
    if (this.data.identityMutationBusy || this.data.nameBusy) return;
    const loaded = loadedIdentities.get(this);
    const index = Number(event.currentTarget.dataset.index);
    if (!loaded || !Number.isSafeInteger(index) || index < 0 || !loaded.rows[index]) return;
    const identity = loaded.rows[index];
    if (getStoredSessionSnapshot().session?.token !== loaded.session.token) {
      loadedIdentities.delete(this); this.setData({ ...EMPTY_IDENTITIES }); return;
    }
    const attempt = {};
    accountActionAttempts.set(this, attempt);
    this.setData({ identityMutationBusy: true, accountError: '' });
    const current = () => accountActionAttempts.get(this) === attempt;
    const release = () => {
      if (current()) { accountActionAttempts.delete(this); this.setData({ identityMutationBusy: false }); }
    };
    let handled = false;
    try { miniProgramApi().showModal({
      title: tr({ zh: '解绑登录方式', en: 'Unlink sign-in method' }),
      content: tr({ zh: `解绑 ${this.data.identityRows[index].label} 后，将无法用它登录此账号。最后一种登录方式不能解绑。`,
        en: `You will no longer be able to sign in with ${this.data.identityRows[index].label}. Your last sign-in method cannot be unlinked.` }),
      confirmText: ACCOUNT_COPY.unlink, cancelText: ACCOUNT_COPY.cancelLabel,
      success: async result => {
        if (handled || !current()) return;
        handled = true;
        if (!result.confirm) { release(); return; }
        try {
          await unlinkNativeAccountIdentity(loaded.session, identity, current);
          if (!current()) return;
          release();
          refreshStoredSession(this as unknown as AccountPageInstance);
          await this.loadIdentities();
        } catch (error) {
          if (current()) this.setData({ accountError: error instanceof ApiError && error.status === 409
            ? tr({ zh: '不能解绑最后一种登录方式，或账号状态已变化，请刷新后重试。', en: 'Cannot unlink the last sign-in method, or the account changed. Refresh and retry.' })
            : tr({ zh: '未能确认解绑结果，请刷新登录方式后核对。', en: 'Could not confirm unlinking. Refresh sign-in methods to check.' }) });
          release();
        }
      },
      fail: release,
    }); } catch { release(); }
  },

  signOut() {
    if (this.data.loginRequired || this.data.nameBusy || this.data.identityMutationBusy) return;
    const session = getStoredSessionSnapshot().session;
    if (!session) return;
    const attempt = {};
    accountActionAttempts.set(this, attempt);
    this.setData({ identityMutationBusy: true, accountError: '' });
    const release = () => {
      if (accountActionAttempts.get(this) === attempt) {
        accountActionAttempts.delete(this); this.setData({ identityMutationBusy: false });
      }
    };
    let handled = false;
    try { miniProgramApi().showModal({
      title: ACCOUNT_COPY.signOut,
      content: tr({ zh: '退出本机小程序账号，本地计时成绩保留。其他设备和网站的登录不会退出。', en: 'Sign out on this device and keep local solves. Other devices and website sessions remain signed in.' }),
      confirmText: tr({ zh: '退出', en: 'Sign out' }), cancelText: ACCOUNT_COPY.cancelLabel,
      success: result => {
        if (handled || accountActionAttempts.get(this) !== attempt) return;
        handled = true;
        if (result.confirm && getStoredSessionSnapshot().session?.token === session.token) {
          if (clearStoredSession()) {
            identityAttempts.delete(this); loadedIdentities.delete(this); profileSessions.delete(this);
            this.setData({ ...EMPTY_IDENTITIES, agreementAccepted: false, accountSection: 'home', editingName: false, nameDraft: '' });
            refreshStoredSession(this as unknown as AccountPageInstance);
          } else this.setData({ accountError: ACCOUNT_COPY.storageUnavailable });
        }
        release();
      }, fail: release,
    }); } catch { release(); }
  },

  editDisplayName() {
    if (this.data.loginRequired || this.data.isTimelineEntry || this.data.wcaId || this.data.nameBusy || this.data.identityMutationBusy) return;
    const session = getStoredSessionSnapshot().session;
    if (!session || session.user.wcaId) return;
    profileSessions.set(this, session.token);
    this.setData({ editingName: true, nameDraft: this.data.displayName, accountError: '' });
  },

  inputDisplayName(event: WechatMiniprogram.Input) {
    if (!this.data.nameBusy) this.setData({ nameDraft: event.detail.value, accountError: '' });
  },

  clearDisplayName() {
    if (!this.data.nameBusy) this.setData({ nameDraft: '' });
  },

  cancelDisplayName() {
    if (!this.data.nameBusy) this.setData({ editingName: false, nameDraft: '', accountError: '' });
  },

  async saveDisplayName() {
    if (!this.data.editingName || this.data.nameBusy || this.data.loginRequired || this.data.identityMutationBusy) return;
    const name = normalizeDisplayName(this.data.nameDraft);
    if (!isValidDisplayName(name)) {
      this.setData({ accountError: tr({ zh: '展示名须为 1–50 个字符，不能包含控制字符。', en: 'Use 1–50 characters without control characters.' }) });
      return;
    }
    const session = getStoredSessionSnapshot().session;
    if (!session || session.user.wcaId || profileSessions.get(this) !== session.token) {
      this.setData({ editingName: false, nameDraft: '' });
      refreshStoredSession(this as unknown as AccountPageInstance);
      return;
    }
    const attempt = {};
    profileAttempts.set(this, attempt);
    const current = () => profileAttempts.get(this) === attempt;
    this.setData({ nameBusy: true, accountError: '' });
    try {
      await updateNativeDisplayName(session, name, current);
      if (current()) {
        refreshStoredSession(this as unknown as AccountPageInstance);
        this.setData({ editingName: false, nameDraft: '' });
      }
    } catch {
      if (current()) this.setData({ accountError: tr({
        zh: '未能确认保存结果，请刷新账号资料后重试。',
        en: 'Could not confirm the save. Refresh your account before retrying.',
      }) });
    } finally {
      if (current()) { profileAttempts.delete(this); this.setData({ nameBusy: false }); }
    }
  },

  selectAccountSection(event: WechatMiniprogram.TouchEvent) {
    const section: unknown = event.currentTarget.dataset.section;
    if (section !== 'home' && section !== 'space' && section !== 'security' && section !== 'settings') return;
    if (this.data.isTimelineEntry || this.data.nameBusy || this.data.identityMutationBusy) return;
    if (this.data.loginRequired && (section === 'space' || section === 'security')) return;
    if (!isDouyinMiniProgram() && (section === 'space' || section === 'security')) {
      return this.openAccount(section === 'security' ? 'account-security' : 'account');
    }
    if (!isDouyinMiniProgram() && !this.data.isAccountDetail && section !== 'home') {
      this.setData({ identityMutationBusy: true, accountError: '' });
      const fail = () => this.setData({ identityMutationBusy: false, accountError: ACCOUNT_COPY.accountFailure });
      try {
        miniProgramApi().navigateTo({ url: `/pages/account-detail/index?section=${section}`,
          fail, complete: () => this.setData({ identityMutationBusy: false }) });
      } catch { fail(); }
      return;
    }
    clearSpaceFollows(this);
    this.setData({ accountSection: section, accountError: '', editingName: false, nameDraft: '' });
    this.refreshAppearanceSettings();
    void refreshSpaceFollows(this);
  },

  copyAccountId() {
    const uid = getStoredSessionSnapshot().session?.user.uid;
    if (this.data.accountSection === 'space' && uid && String(uid) === this.data.uidText) {
      miniProgramApi().setClipboardData({ data: String(uid) });
    }
  },

  refreshFollows() { return refreshSpaceFollows(this); },

  toggleSpaceFollow(event: WechatMiniprogram.TouchEvent) {
    const { id, action } = event.currentTarget.dataset;
    return changeSpaceFollow(this, id, action === 'follow');
  },

  hideUnavailableAvatar() { this.setData({ avatarUrl: '' }); },

  ...createWallpaperMethods({
    scheme: nativeAppearanceScheme,
    refresh: applyNativeAppearance,
    commit: (scheme, both) => saveLocalAppearanceSettings({ ...readLocalAppearanceSettings(),
      ...(both ? { lightBackground: 'auto', darkBackground: 'auto' } as const
        : { [scheme === 'light' ? 'lightBackground' : 'darkBackground']: 'auto' }) }),
  }),
  refreshAppearanceSettings(scheme?: 'light' | 'dark') {
    if (this.data.accountSection === 'settings') this.setData({ appearanceSettings: localAppearanceView(scheme) });
  },

  commitAppearanceSettings(patch: Partial<AppearancePreferences>) {
    if (this.data.isTimelineEntry || this.data.accountSection !== 'settings') return;
    const saved = saveLocalAppearanceSettings({ ...readLocalAppearanceSettings(), ...patch });
    this.setData({ accountError: saved ? '' : ACCOUNT_COPY.settingsFailure });
    if (saved) this.refreshLocale();
  },

  changeAppearanceOption(event: WechatMiniprogram.PickerChange) {
    const patch = appearanceOptionPatch(event.currentTarget.dataset.field, Number(event.detail.value));
    if (patch) this.commitAppearanceSettings(patch);
  },

  changeAppearanceContrast(event: WechatMiniprogram.SwitchChange) {
    this.commitAppearanceSettings({ contrast: event.detail.value ? 'soft' : 'normal' });
  },

  changeAppearanceHex(event: WechatMiniprogram.InputBlur | WechatMiniprogram.InputConfirm) {
    const color = findAccentColor(event.detail.value.trim());
    if (!color?.id.startsWith('#')) {
      this.setData({ accountError: ACCOUNT_COPY.hexError });
      return;
    }
    if (color.id !== readLocalAppearanceSettings().accent) this.commitAppearanceSettings({ accent: color.id });
    else this.setData({ accountError: '' });
  },

  changeAppearanceBackground(event: WechatMiniprogram.TouchEvent) {
    const scene = HOME_BACKGROUNDS.find(item => item.id === event.currentTarget.dataset.id);
    if (scene) this.commitAppearanceSettings({ [nativeAppearanceScheme() === 'dark' ? 'darkBackground' : 'lightBackground']: scene.id });
  },

  openSecuritySettings() { this.openNativeAccountPage('account-settings'); },
  openDeleteAccount() { this.openNativeAccountPage('account-delete'); },
  openNativeAccountPage(page: 'account-settings' | 'account-delete') {
    if (this.data.loginRequired || this.data.isTimelineEntry || this.data.identityMutationBusy || this.data.nameBusy) return;
    this.setData({ identityMutationBusy: true, accountError: '' });
    const fail = () => this.setData({ accountError: ACCOUNT_COPY.accountFailure });
    try { miniProgramApi().navigateTo({ url: `/pages/${page}/index`, fail,
      complete: () => this.setData({ identityMutationBusy: false }) }); }
    catch { this.setData({ identityMutationBusy: false }); fail(); }
  },

  openAccount(key: 'account' | 'account-security' = 'account') {
    if (this.data.isTimelineEntry || this.data.loginRequired) return;
    this.setData({ accountError: '' });
    openWebsitePageOnce(this, key, {
      failureMessage: ACCOUNT_COPY.accountFailure,
      onFailure: (message) => this.setData({ accountError: message }),
    });
  },
};

export function createAccountPageOptions(isAccountDetail = false) {
  return { ...accountPageOptions, data: { ...accountPageOptions.data, isAccountDetail } };
}
