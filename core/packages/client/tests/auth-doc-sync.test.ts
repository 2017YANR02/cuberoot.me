// guard-registry: tracked at /dev/guards
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { workspaceFixturePath } from './workspace-fixture-path';
import { CORE_ROOT, DOC_PATH, checkAuthDocReview, collectAuthDocSources,
  fingerprintAuthSources, isAuthDocSource } from '../../../scripts/check-auth-doc-sync.mjs';

const entries = [['fixture.ts', 'old behavior']];
const reviewDocument = (sources = entries, reason = 'Reviewed sign-in, linking, merging and deletion; behavior matches the diagram.') =>
  `<!-- auth-doc-review ${JSON.stringify({ fingerprint: fingerprintAuthSources(sources), reason })} -->`;

describe('account lifecycle source-review drift', () => {
  it('tracks restored assistant context ownership', () => {
    for (const file of ['site_assistant_context.ts', 'site_assistant_memory.ts', 'site_assistant_privacy.ts']) {
      expect(isAuthDocSource(`apps/api/src/utils/${file}`)).toBe(true);
    }
  });
  it('tracks notification destinations and account isolation', () => {
    for (const path of ['apps/mobile/src/native/notification-open.ts', 'packages/app-ui/src/notification-navigation.ts',
      'packages/shared/src/notification_push.ts']) expect(isAuthDocSource(path)).toBe(true);
  });
  it('tracks entry return paths and analytics identity isolation', () => {
    for (const path of ['packages/client/lib/entry-navigation.ts', 'packages/client/hooks/useEntryRouter.ts',
      'packages/client/lib/product-analytics.ts', 'apps/api/src/routes/product_analytics.ts',
      'apps/api/src/platform/product_analytics.ts']) expect(isAuthDocSource(path)).toBe(true);
  });
  it('tracks the administrator release boundary and Windows handoff adapters', () => {
    for (const path of ['apps/api/src/routes/app_releases.ts', 'apps/api/src/releases/service.ts',
      'packages/client/lib/app-release-api.ts', 'packages/client/app/[lang]/download/ReleaseManager.tsx',
      'apps/desktop/src/tauri-host.ts', 'apps/desktop/src-tauri/src/lib.rs',
      'apps/desktop/scripts/windows-store.ts', 'apps/desktop/src-tauri/Cargo.toml',
      'apps/desktop/src-tauri/src/auth_session.m', 'apps/desktop/src-tauri/src/windows_credentials.rs',
      'apps/harmony/src/harmony-events.ts', 'apps/harmony/entry/src/main/ets/pages/Index.ets',
      'packages/client/lib/installed-shell-navigation.ts']) expect(isAuthDocSource(path)).toBe(true);
  });
  it('tracks private smart-cube addresses and their account lifecycle', () => {
    for (const path of [...['src/routes/smart_cube_macs.ts', 'migrations/0285_smart_cube_macs.sql']
      .map(file => relative(CORE_ROOT, workspaceFixturePath('@cuberoot/server', file))),
      'packages/client/lib/bluetooth/mac-account.ts']) expect(isAuthDocSource(path)).toBe(true);
  });
  it('tracks account tour state and its homepage trigger', () => {
    for (const path of ['apps/api/src/routes/onboarding.ts', 'apps/api/migrations/0265_home_onboarding.sql',
      'packages/client/lib/onboarding.ts', 'packages/client/components/OnboardingGuideModal.tsx',
      'packages/client/app/[lang]/LandingClient.tsx']) expect(isAuthDocSource(path)).toBe(true);
  });
  it('tracks existing remote SSH authorization and revocation', () => {
    for (const path of [...['src/routes/remote_access.ts', 'migrations/0272_remote_access.sql', 'scripts/remote-access-host.ts'].map(file => relative(CORE_ROOT, workspaceFixturePath('@cuberoot/server', file))), relative(CORE_ROOT, workspaceFixturePath('@cuberoot/shared', 'src/remote-access.ts'))]) expect(isAuthDocSource(path)).toBe(true);
  });
  it('tracks membership signing identity and handoff boundaries', () => {
    for (const path of [...['src/payment/membership-handoff.ts', 'src/routes/membership_subscriptions.ts'].map(file => relative(CORE_ROOT, workspaceFixturePath('@cuberoot/server', file))), relative(CORE_ROOT, workspaceFixturePath('@cuberoot/miniprogram', 'src/pages/membership/index.ts')), 'packages/client/lib/membership-api.ts', 'packages/client/app/[lang]/membership/AutoRenewModal.tsx']) expect(isAuthDocSource(path)).toBe(true);
  });
  it('tracks payment enrollment ownership and anonymous timer capabilities', () => {
    for (const path of [
      'apps/api/src/payment/membership-checkout.ts', 'apps/api/src/payment/membership-enrollment.ts',
      'apps/api/src/payment/membership-renewal-policy.ts', 'apps/api/src/payment/membership-contracts.ts',
      'apps/api/src/payment/membership-renewals.ts', 'apps/api/migrations/0333_membership_payment_enrollment.sql',
      'packages/client/app/[lang]/membership/PayModal.tsx',
      'apps/api/src/routes/timer_live_shares.ts', 'apps/api/src/timer_live_relay.ts',
      'apps/api/migrations/0330_timer_live_shares.sql', 'packages/shared/src/timer/live-share.ts',
      'packages/timer-ui/src/timer-live-share.ts',
    ]) expect(isAuthDocSource(path)).toBe(true);
  });
  it('requires the repository document to acknowledge the current authentication sources', () => {
    const sources = collectAuthDocSources();
    expect(sources.length).toBeGreaterThan(20);
    for (const file of [
      'src/pages/account-link/index.wxml', 'src/pages/account-delete/index.wxml',
      'src/pages/account-settings/index.wxml', 'src/lib/native-account-link.ts',
      'src/lib/native-route-page.ts',
      'src/pages/assistant/index.ts',
    ]) {
      expect(sources.map(([path]) => path))
        .toContain(relative(CORE_ROOT, workspaceFixturePath('@cuberoot/miniprogram', file)).replaceAll('\\', '/'));
    }
    expect(sources.some(([path]) => path.endsWith('/external-timer/index.ts'))).toBe(true);
    expect(sources.map(([path]) => path)).toContain('packages/client/app/[lang]/calendar/_components/GoogleBackupPanel.tsx');
    expect(checkAuthDocReview(readFileSync(resolve(CORE_ROOT, DOC_PATH), 'utf8'), sources)).toEqual([]);
  });
  it('rejects a code-only change even if the document date changes', () => {
    expect(checkAuthDocReview(reviewDocument(), entries)).toEqual([]);
    expect(checkAuthDocReview(reviewDocument() + '\nUpdated today.', [['fixture.ts', 'new behavior']])[0]).toContain('stale');
  });
  it('detects additions, deletions and renames', () => {
    for (const sources of [[], [...entries, ['new.ts', '']], [['renamed.ts', 'old behavior']]]) {
      expect(checkAuthDocReview(reviewDocument(), sources)[0]).toContain('stale');
    }
  });
  it('requires an explicit review reason, not just a refreshed fingerprint', () => {
    for (const text of ['', '<!-- auth-doc-review not json -->', reviewDocument(entries, ''), reviewDocument(entries, 'updated')]) {
      expect(checkAuthDocReview(text, entries)[0]).toContain('reason');
    }
  });
  it('is independent of line endings, input order and Windows separators', () => {
    expect(fingerprintAuthSources([['b', 'b\r\n'], ['a\\c', 'a\r\n']]))
      .toBe(fingerprintAuthSources([['a/c', 'a\n'], ['b', 'b\n']]));
  });
  it('ignores unrelated schema additions but still detects account constraints', () => {
    const path = relative(CORE_ROOT, workspaceFixturePath('@cuberoot/server', 'src/db/schema.pg.sql'));
    const sql = 'CREATE TABLE auth_identities (id INT);';
    expect(fingerprintAuthSources([[path, sql + 'CREATE TABLE deskpet_catalog (id INT);']]))
      .toBe(fingerprintAuthSources([[path, sql]]));
    expect(fingerprintAuthSources([[path, sql.replace('INT', 'BIGINT')]]))
      .not.toBe(fingerprintAuthSources([[path, sql]]));
  });
  it('ignores toolbar-only edits, but retains refresher and import changes', () => {
    const path = relative(CORE_ROOT, workspaceFixturePath('@cuberoot/client', 'components/AuthTokenRefresher.tsx'));
    const source = 'import refreshSession from "auth";\nexport default function AuthTokenRefresher() { refreshSession(); }\nexport function AdminTools() { return 1; }';
    expect(fingerprintAuthSources([[path, source.replace('return 1', 'return 2')]]))
      .toBe(fingerprintAuthSources([[path, source]]));
    expect(fingerprintAuthSources([[path, source.replace('refreshSession', 'refreshOtherSession')]]))
      .not.toBe(fingerprintAuthSources([[path, source]]));
    expect(fingerprintAuthSources([[path, 'import toolbarOnly from "toolbar";\n' + source]]))
      .toBe(fingerprintAuthSources([[path, source]]));
    expect(fingerprintAuthSources([[path, source + '\nfunction newLoginHelper() {}']]))
      .not.toBe(fingerprintAuthSources([[path, source]]));
    const alias = 'import refresh from "auth-a";\nconst run = refresh;\nexport default function AuthTokenRefresher() { run(); }\nexport function AdminTools() {}';
    expect(fingerprintAuthSources([[path, alias.replace('auth-a', 'auth-b')]]))
      .not.toBe(fingerprintAuthSources([[path, alias]]));
  });
  it.each([
    "CREATE TABLE auth_codes (purpose TEXT CHECK (purpose <> 'a;b'));",
    'CREATE TABLE auth_codes ("a;b" TEXT);',
    'CREATE FUNCTION auth_helper() RETURNS TEXT AS $fn$ BEGIN RETURN \'a;b\'; END $fn$ LANGUAGE plpgsql;',
    'CREATE TABLE auth_codes (id INT /* a;b */);',
    "CREATE TABLE auth_codes (purpose TEXT DEFAULT 'a;''b');",
    "CREATE TABLE auth_codes (purpose TEXT DEFAULT 'a;b",
  ])('retains changes after semicolons inside SQL lexical boundaries: %s', source => {
    const path = relative(CORE_ROOT, workspaceFixturePath('@cuberoot/server', 'src/db/schema.pg.sql'));
    expect(fingerprintAuthSources([[path, source.replace('b', 'c')]]))
      .not.toBe(fingerprintAuthSources([[path, source]]));
  });
  it.each([
    ['@cuberoot/server', 'src/routes/account_auth.ts'], ['@cuberoot/server', 'src/utils/account_merge.ts'],
    ['@cuberoot/server', 'src/routes/mcp.ts'], ['@cuberoot/server', 'src/routes/mcp_oauth.ts'],
    ['@cuberoot/server', 'src/routes/site_assistant.ts'],
    ['@cuberoot/client', 'components/LandingSearch.tsx'], ['@cuberoot/client', 'components/SiteAssistantDialog.tsx'],
    ['@cuberoot/client', 'components/DeskPet.tsx'],
    ['@cuberoot/client', 'lib/assistant-auth-continuation.ts'], ['@cuberoot/client', 'lib/assistant-conversations.ts'],
    ['@cuberoot/client', 'app/[lang]/account/mcp/page.tsx'],
    ['@cuberoot/client', 'app/[lang]/admin/page.tsx'],
    ['@cuberoot/client', 'app/[lang]/calendar/_components/GoogleBackupPanel.tsx'],
    ['@cuberoot/server', 'src/utils/account_delete.ts'], ['@cuberoot/server', 'src/utils/apple_login.ts'],
    ['@cuberoot/server', 'src/utils/rate_limit.ts'],
    ['@cuberoot/server', 'src/utils/future_oauth.ts'], ['@cuberoot/server', 'migrations/0999_auth_new.sql'],
    ['@cuberoot/server', 'src/utils/password.ts'], ['@cuberoot/server', 'src/utils/credentials.ts'],
    ['@cuberoot/mobile', 'src/native/secure-token.ts'], ['@cuberoot/client', 'proxy.ts'],
    ['@cuberoot/client', 'lib/page-access-api.ts'], ['@cuberoot/client', 'app/api/page-access/route.ts'],
    ['@cuberoot/client', 'lib/shop-access.ts'],
    ['@cuberoot/client', 'lib/competition-gate.ts'], ['@cuberoot/shared', 'src/competition-access.ts'],
    ['@cuberoot/server', 'src/utils/competition_access.ts'], ['@cuberoot/server', 'src/utils/competition_captcha.ts'],
    ['@cuberoot/server', 'src/utils/competition_result_quota.ts'],
    ['@cuberoot/client', 'app/v1/competition-access/check/route.ts'],
    ['@cuberoot/client', 'app/[lang]/competition-verify/page.tsx'],
    ['@cuberoot/client', 'app/v1/competition-access/verify/route.ts'],
    ['@cuberoot/client', 'app/api/web-session/route.ts'],
    ['@cuberoot/client', 'app/api/web-session/account/[...path]/route.ts'],
    ['@cuberoot/client', 'app/api/identity-choice/route.ts'],
    ['@cuberoot/client', 'lib/web-session.ts'], ['@cuberoot/client', 'lib/session-fetch.ts'],
    ['@cuberoot/client', 'lib/web-session-server.ts'],
    ['@cuberoot/client', 'components/AuthPanel.tsx'], ['@cuberoot/client', 'lib/identity-choice.ts'],
    ['@cuberoot/client', 'components/CountryPinButton.tsx'], ['@cuberoot/client', 'hooks/usePinnedCountries.ts'],
    ['@cuberoot/client', 'lib/pinned-countries.ts'],
    ['@cuberoot/client', 'lib/ip-country.ts'],
    ['@cuberoot/client', 'app/auth/social/callback/page.tsx'], ['@cuberoot/client', 'components/account/AccountSettings.tsx'],
    ['@cuberoot/shared', 'src/auth/web_session.ts'], ['@cuberoot/app-ui', 'src/auth/installed-auth.ts'],
    ['@cuberoot/mobile', 'src/mobile-auth.ts'], ['@cuberoot/desktop', 'src-tauri/src/lib.rs'],
    ['@cuberoot/mobile', 'src/native/record-push.ts'], ['@cuberoot/app-ui', 'src/inbox-push.ts'], ['@cuberoot/desktop', 'src/inbox-push.ts'],
    ['@cuberoot/mobile', 'android/app/src/main/java/me/cuberoot/app/RecordPushPlugin.java'],
    ['@cuberoot/mobile', 'ios/App/App/AppleMembershipPlugin.swift'],
    ['@cuberoot/mobile', 'android/app/src/main/java/me/cuberoot/app/GoogleMembershipPlugin.java'],
    ['@cuberoot/mobile', 'src/apple-membership.ts'],
    ['@cuberoot/server', 'src/payment/apple-membership.ts'],
    ['@cuberoot/mobile', 'ios/App/App/RecordPushPlugin.swift'],
    ['@cuberoot/server', 'src/routes/notifications.ts'], ['@cuberoot/server', 'src/utils/push_device.ts'],
    ['@cuberoot/harmony', 'entry/src/main/ets/bridge/SecureAuthStore.ets'],
    ['@cuberoot/miniprogram', 'src/lib/auth.ts'], ['@cuberoot/miniprogram', 'src/pages/account/index.wxml'],
    ['@cuberoot/miniprogram', 'src/lib/web-routes.ts'], ['@cuberoot/app-ui', 'src/App.tsx'],
    ['@cuberoot/miniprogram', 'src/lib/web-view-page.ts'],
    ['@cuberoot/shared', 'src/page_share.ts'], ['@cuberoot/client', 'lib/page-share.ts'],
    ['@cuberoot/mobile', 'ios/App/App/AppDelegate.swift'], ['@cuberoot/mobile', 'android/app/src/main/AndroidManifest.xml'],
  ])('covers lifecycle source %s/%s', (pkg, path) => {
    expect(isAuthDocSource(relative(CORE_ROOT, workspaceFixturePath(pkg, path)))).toBe(true);
  });
  it.each([
    ['@cuberoot/client', 'components/Spinner/Spinner.tsx'], ['@cuberoot/app-ui', 'src/auth/installed-auth.test.ts'],
    ['@cuberoot/mobile', 'dist/auth.js'], ['@cuberoot/server', 'tests/account.test.ts'],
  ])('excludes unrelated/generated/test %s/%s', (pkg, path) => {
    expect(isAuthDocSource(relative(CORE_ROOT, workspaceFixturePath(pkg, path)))).toBe(false);
  });
});
