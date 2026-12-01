// Repository-owned, read-only source inventory. Never imported by production apps.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CORE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const DOC_PATH = '../docs/architecture/account-lifecycle.md';
const ROOTS = [
  'apps/api/src', 'apps/api/migrations', 'apps/miniprogram/src',
  'apps/mobile/src', 'apps/desktop/src', 'apps/desktop/src-tauri/src',
  'apps/harmony/src', 'apps/harmony/entry/src/main/ets',
  'packages/app-ui/src', 'packages/shared/src', 'packages/client/lib',
  'packages/client/components', 'packages/client/hooks', 'packages/client/app/auth',
  'packages/client/app/[lang]/account', 'packages/client/app/[lang]/chat', 'packages/client/app/api/google-verify',
  'packages/client/app/api/page-access', 'packages/client/app/api/web-session',
  'packages/client/app/api/identity-choice', 'packages/client/app/[lang]/dev/team',
];
const EXACT = new Set([
  'apps/api/src/routes/app_releases.ts', 'apps/api/src/releases/service.ts',
  'packages/client/lib/app-release-api.ts', 'packages/client/app/[lang]/download/ReleaseManager.tsx',
  'apps/api/src/routes/smart_cube_macs.ts', 'apps/api/migrations/0285_smart_cube_macs.sql',
  "apps/api/src/payment/membership-handoff.ts",
  'apps/api/src/payment/membership-checkout.ts',
  'apps/api/src/payment/membership-enrollment.ts',
  'apps/api/src/payment/membership-renewal-policy.ts',
  'apps/api/src/payment/membership-contracts.ts',
  'apps/api/src/payment/membership-renewals.ts',
  'apps/api/migrations/0333_membership_payment_enrollment.sql',
  "apps/api/src/routes/membership_subscriptions.ts",
  "apps/miniprogram/src/pages/membership/index.ts",
  "packages/client/lib/membership-api.ts",
  "packages/client/app/[lang]/membership/AutoRenewModal.tsx",
  'packages/client/app/[lang]/membership/PayModal.tsx',
  'apps/api/src/routes/timer_live_shares.ts', 'apps/api/src/timer_live_relay.ts',
  'apps/api/migrations/0330_timer_live_shares.sql',
  'packages/shared/src/timer/live-share.ts', 'packages/timer-ui/src/timer-live-share.ts',
  'packages/client/app/api/admin/recon-tests/route.ts',
  'packages/client/app/[lang]/admin/page.tsx',
  'packages/client/lib/store-membership-bridge.ts',
  'packages/client/i18n/i18n-client.ts',
  'packages/client/app/[lang]/calendar/_components/GoogleBackupPanel.tsx',
  'apps/api/src/db/schema.pg.sql', 'apps/api/src/index.ts',
  'apps/api/src/utils/rate_limit.ts',
  'apps/api/src/routes/mcp.ts',
  'apps/api/src/routes/dev_preview.ts', 'apps/api/migrations/0273_dev_preview_requests.sql',
  'scripts/dev-preview/enroll.ts', 'scripts/dev-preview/provision.ts',
  'apps/api/src/workspace/work-calendar.ts', 'apps/api/src/workspace/planning.ts', 'apps/api/migrations/0331_workspace_work_calendar.sql', 'apps/api/migrations/0332_workspace_remove_projects.sql',
  'apps/api/src/routes/workspace.ts', 'apps/api/src/workspace/service.ts', 'apps/api/migrations/0281_workspace.sql', 'apps/api/migrations/0284_workspace_admin_access.sql',
  'apps/api/src/workspace/contracts.ts', 'apps/api/migrations/0339_workspace_contracts.sql', 'apps/api/migrations/0340_workspace_member_requests.sql', 'apps/api/migrations/0342_workspace_contract_drafts.sql',
  'apps/api/src/workspace/project-tasks.ts', 'apps/api/migrations/0344_workspace_project_tasks.sql',
  'apps/api/src/workspace/project-recipient.ts', 'apps/api/src/workspace/payroll.ts', 'apps/api/migrations/0345_workspace_payroll.sql',
  'packages/client/app/[lang]/workspace/MemberAccess.tsx', 'packages/client/app/[lang]/workspace/ContractDrafts.tsx',
  'packages/client/app/[lang]/workspace/WorkspaceContent.tsx', 'packages/client/app/[lang]/workspace/WorkspaceNavigation.tsx', 'packages/client/app/[lang]/admin/team/page.tsx',
  'packages/client/app/[lang]/workspace/WorkspaceHost.tsx', 'packages/client/app/[lang]/workspace/ContractDetail.tsx', 'packages/client/app/[lang]/workspace/contract-api.ts',
  'packages/client/app/[lang]/workspace/ContractDraftPage.tsx',
  'packages/client/app/[lang]/workspace/ProjectTasks.tsx',
  'packages/client/app/[lang]/workspace/Payroll.tsx',
  'packages/client/lib/docx-preview.ts', 'packages/shared/src/workspace-contracts.ts',
  'apps/api/src/routes/remote_access.ts', 'apps/api/migrations/0272_remote_access.sql',
  'apps/api/scripts/remote-access-host.ts', 'packages/shared/src/remote-access.ts',
  'apps/api/src/routes/onboarding.ts', 'apps/api/migrations/0265_home_onboarding.sql',
  'packages/client/lib/onboarding.ts', 'packages/client/components/OnboardingGuideModal.tsx',
  'packages/client/app/[lang]/LandingClient.tsx',
  'apps/api/src/routes/site_assistant.ts',
  'apps/api/src/utils/site_assistant_formula_reviews.ts',
  'apps/api/src/utils/site_assistant_queue.ts', 'apps/api/src/utils/site_assistant_worker.ts',
  'apps/api/src/utils/site_assistant_runs.ts',
  'apps/api/migrations/0334_assistant_run_control.sql', 'apps/api/migrations/0335_assistant_durable_queue.sql',
  'packages/client/lib/assistant-queue.ts', 'packages/client/lib/assistant-conversations.ts',
  'apps/api/src/utils/site_assistant_context.ts',
  'apps/api/src/utils/site_assistant_memory.ts', 'apps/api/src/utils/site_assistant_privacy.ts',
  'apps/miniprogram/src/pages/assistant/index.ts',
  'apps/api/src/routes/admin_assistant.ts', 'apps/api/src/utils/site_assistant_monitor.ts',
  'apps/api/migrations/0277_assistant_monitoring.sql',
  'apps/api/src/utils/site_assistant_outbox.ts',
  'packages/client/components/LandingSearch.tsx', 'packages/client/components/SiteAssistantDialog.tsx',
  'packages/client/components/DeskPet.tsx',
  'apps/miniprogram/src/lib/navigation.ts', 'apps/miniprogram/src/lib/web-routes.ts',
  'apps/miniprogram/src/pages/web/index.ts',
  'apps/miniprogram/src/lib/native-route-page.ts',
  'apps/miniprogram/src/pages/training/index.ts',
  'packages/client/app/[lang]/training/[orgSlug]/page.tsx',
  'apps/miniprogram/src/pages/external-timer/index.ts',
  'apps/miniprogram/src/lib/web-view-page.ts',
  'packages/shared/src/page_share.ts', 'packages/client/lib/page-share.ts',
  'packages/client/components/MobileEmbedBridge.tsx', 'packages/shared/src/mobile_embed.ts',
  'packages/client/components/CountryPinButton.tsx', 'packages/client/hooks/usePinnedCountries.ts',
  'packages/client/lib/pinned-countries.ts', 'packages/client/lib/ip-country.ts',
  'packages/client/lib/page-access-api.ts',
  'packages/client/lib/shop-access.ts',
  'packages/client/lib/entry-navigation.ts', 'packages/client/hooks/useEntryRouter.ts',
  'packages/client/lib/product-analytics.ts', 'apps/api/src/routes/product_analytics.ts',
  'apps/api/src/platform/product_analytics.ts',
  'packages/client/lib/competition-gate.ts', 'packages/client/lib/traffic-defense.ts', 'packages/shared/src/competition-access.ts',
  'apps/api/src/utils/competition_access.ts', 'apps/api/src/utils/competition_captcha.ts', 'apps/api/src/utils/competition_result_quota.ts',
  'packages/client/app/v1/competition-access/check/route.ts',
  'packages/client/app/[lang]/competition-verify/page.tsx',
  'packages/client/app/v1/competition-access/verify/route.ts',
  'packages/app-ui/src/App.tsx', 'apps/mobile/src/capacitor-host.ts',
  'packages/client/lib/installed-shell-navigation.ts', 'apps/harmony/src/harmony-events.ts',
  'apps/harmony/entry/src/main/ets/pages/Index.ets',
  'apps/mobile/src/native/secure-storage.ts', 'apps/desktop/src/tauri-host.ts',
  'apps/mobile/src/native/notification-open.ts', 'packages/app-ui/src/notification-navigation.ts',
  'packages/shared/src/notification_push.ts',
  'apps/mobile/src/native/record-push.ts', 'packages/app-ui/src/inbox-push.ts', 'apps/desktop/src/inbox-push.ts',
  'apps/mobile/src/native/record-push-plugin.ts',
  'apps/api/src/routes/notifications.ts', 'apps/api/src/utils/push_device.ts',
  'apps/desktop/src-tauri/src/lib.rs', 'apps/harmony/src/harmony-host.ts',
  'apps/desktop/scripts/windows-store.ts',
  'apps/harmony/entry/src/main/ets/bridge/HarmonyBridge.ets',
  'apps/harmony/entry/src/main/ets/bridge/DeepLinkInbox.ets',
  'apps/harmony/entry/src/main/ets/entryability/EntryAbility.ets',
]);
const NATIVE = ['apps/mobile/ios/App/App', 'apps/mobile/android/app/src/main'];
const NATIVE_NAME = /^(?:AppDelegate\.swift|SceneDelegate\.swift|AppleMembershipPlugin\.swift|GoogleMembershipPlugin\.java|Info\.plist|AndroidManifest\.xml|MainActivity\.(?:java|kt)|RecordPushPlugin\.(?:java|swift))$/;
const CONFIG = [
  'packages/client/proxy.ts',
  'apps/desktop/src-tauri/tauri.conf.json', 'apps/desktop/src-tauri/capabilities/default.json',
  'apps/desktop/src-tauri/Cargo.toml',
  'apps/harmony/entry/src/main/module.json5',
];
const NAME = /auth|account|identity|session|login|signin|oauth|apple|google|wechat|douyin|alipay|social|pkce|password|credential|logout|signout|revoke|token/i;
export function isAuthDocSource(path) {
  const normalized = path.replaceAll('\\', '/');
  if (/\.(?:test|spec)\.|\/(?:tests|fixtures)\//.test(normalized)) return false;
  const name = normalized.slice(normalized.lastIndexOf('/') + 1);
  if (CONFIG.includes(normalized) || NATIVE.some(root => normalized.startsWith(`${root}/`) && NATIVE_NAME.test(name))) return true;
  if (!/\.(?:[cm]?[jt]sx?|css|json|wxml|wxss|sql|rs|ets|m)$/.test(normalized)) return false;
  if (EXACT.has(normalized)) return true;
  if (normalized.startsWith('packages/client/app/auth/')
    || normalized.startsWith('packages/client/app/[lang]/account/')
    || normalized.startsWith('packages/client/components/account/')
    || normalized.startsWith('packages/client/app/[lang]/chat/')
    || normalized.startsWith('packages/client/app/[lang]/dev/team/')
    || normalized.startsWith('packages/client/app/api/google-verify/')
    || normalized.startsWith('packages/client/app/api/page-access/')
    || normalized.startsWith('packages/client/app/api/web-session/')
    || normalized.startsWith('packages/client/app/api/identity-choice/')
    || normalized.startsWith('apps/miniprogram/src/pages/account/')
    || normalized.startsWith('apps/miniprogram/src/pages/account-detail/')
    || normalized.startsWith('apps/miniprogram/src/pages/account-link/')
    || normalized.startsWith('apps/miniprogram/src/pages/account-delete/')
    || normalized.startsWith('apps/miniprogram/src/pages/account-settings/')
    || normalized.startsWith('packages/shared/src/auth/')
    || normalized.startsWith('packages/app-ui/src/auth/')) return true;
  return ROOTS.some(root => normalized.startsWith(`${root}/`)) && NAME.test(name);
}

export function collectAuthDocSources(root = CORE_ROOT) {
  const entries = new Map();
  function walk(path) {
    if (!existsSync(resolve(root, path))) throw new Error(`Missing auth source root: ${path}`);
    for (const entry of readdirSync(resolve(root, path), { withFileTypes: true })) {
      const child = `${path}/${entry.name}`;
      if (entry.isDirectory()) walk(child);
      else if (entry.isFile() && isAuthDocSource(child)) entries.set(child, readFileSync(resolve(root, child), 'utf8'));
    }
  }
  for (const path of [...ROOTS, ...NATIVE]) walk(path);
  for (const path of [...CONFIG, ...EXACT]) entries.set(path, readFileSync(resolve(root, path), 'utf8'));
  return [...entries];
}

// Split only outside SQL strings, quoted identifiers, comments and dollar bodies.
// Incomplete input is kept whole: uncertainty may over-report, never hide a change.
function sqlStatements(source) {
  if (/standard_conforming_strings/i.test(source)) return [source];
  const statements = [];
  let start = 0, quote = '', dollar = '', block = 0, line = false, escapeString = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i], next = source[i + 1];
    if (line) { if (c === '\n') line = false; continue; }
    if (block) {
      if (c === '/' && next === '*') { block++; i++; }
      else if (c === '*' && next === '/') { block--; i++; }
      continue;
    }
    if (dollar) {
      if (source.startsWith(dollar, i)) { i += dollar.length - 1; dollar = ''; }
      continue;
    }
    if (quote) {
      if (escapeString && c === '\\') { i++; continue; }
      if (c === quote) { if (next === quote) i++; else quote = ''; }
      continue;
    }
    if (c === '-' && next === '-') { line = true; i++; }
    else if (c === '/' && next === '*') { block = 1; i++; }
    else if (c === "'" || c === '"') {
      quote = c;
      escapeString = c === "'" && /\bE$/i.test(source.slice(Math.max(0, i - 2), i));
    }
    else if (c === '$') {
      const tag = /^(?:\$[A-Za-z_]\w*\$|\$\$)/.exec(source.slice(i));
      if (tag) { dollar = tag[0]; i += dollar.length - 1; }
    } else if (c === ';') { statements.push(source.slice(start, i + 1)); start = i + 1; }
  }
  if (quote || dollar || block) return [source];
  statements.push(source.slice(start));
  return statements;
}

export function fingerprintAuthSources(entries) {
  const hash = createHash('sha256');
  const normalized = entries.map(([path, content]) => {
    path = path.replaceAll('\\', '/');
    content = content.replace(/\r\n/g, '\n');
    // The schema is shared with unrelated domains. Keep every statement referencing
    // canonical account tables, including constraints/indexes and later ALTERs.
    if (path === 'apps/api/src/db/schema.pg.sql') {
      content = sqlStatements(content).filter(statement => /\b(?:auth_\w+|app_users|mcp_oauth_grants)\b/i.test(statement)).join('');
    }
    // This file also houses the unrelated admin toolbar. Retain imports + refresher;
    // if that explicit boundary disappears, conservatively hash the whole file.
    if (path === 'packages/client/components/AuthTokenRefresher.tsx') {
      const boundary = content.indexOf('\nexport function AdminTools(');
      const start = content.indexOf('export default function AuthTokenRefresher(');
      const additionalDeclarations = /\n(?:export\b|(?:async )?function\b|const\b|let\b|var\b|class\b|import\b)/.test(content.slice(boundary + 1));
      if (boundary !== -1 && start !== -1 && start < boundary && !additionalDeclarations) {
        const prefix = content.slice(0, boundary);
        const importPattern = /^import\s+([^;]+?)\s+from\s+['"][^'"]+['"];?\r?$/gm;
        // Ignore imports used only by the toolbar, but keep every import binding
        // referenced by the refresher (and all non-import declarations before it).
        const used = new Set(prefix.replace(importPattern, '').match(/[A-Za-z_$][\w$]*/g));
        content = prefix.replace(importPattern,
          (statement, bindings) => (bindings.match(/[A-Za-z_$][\w$]*/g) ?? []).some(name => used.has(name)) ? statement : '');
        content = content.replace(/^\s*\n/gm, '');
      }
    }
    return [path, content];
  });
  for (const [path, content] of normalized.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
    hash.update(path); hash.update('\0'); hash.update(content); hash.update('\0');
  }
  return hash.digest('hex');
}

export function checkAuthDocReview(document, entries) {
  const match = /<!-- auth-doc-review\s*([\s\S]*?)-->/.exec(document);
  let review;
  try { review = JSON.parse(match?.[1] ?? 'null'); } catch { /* invalid review below */ }
  if (!review || typeof review.reason !== 'string' || review.reason.trim().length < 20) {
    return ['Missing meaningful auth-doc-review reason in docs/architecture/account-lifecycle.md.'];
  }
  const fingerprint = fingerprintAuthSources(entries);
  return review.fingerprint === fingerprint ? [] : [
    'Account lifecycle documentation is stale: authentication sources changed without documentation review.',
    'Update the affected maintenance documentation and any impacted public flow, or explain why behavior is unchanged. Then update auth-doc-review.',
    `Reviewed source fingerprint: ${fingerprint}`,
    'Read docs/contributing/domains.md: 登录系统与流程图同步. Do not merely refresh the fingerprint.',
  ];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const entries = collectAuthDocSources();
  if (process.argv[2] === '--fingerprint') console.log(fingerprintAuthSources(entries));
  else {
    const errors = checkAuthDocReview(readFileSync(resolve(CORE_ROOT, DOC_PATH), 'utf8'), entries);
    if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
    else console.log(`Account lifecycle review matches ${entries.length} source files.`);
  }
}
