import tsParser from '@typescript-eslint/parser';

// Shared by the ordinary lint command, focused CI check, and regression fixtures.
const renderFiles = ['{app,components,hooks}/**/*.{ts,tsx}', 'lib/**/*.tsx'];
const sessionBoundary = {
  regex: '(^|/)auth-store(?:\\.[cm]?[jt]s)?$',
  importNames: ['useAuthStore', 'isAdmin', 'ADMIN_WCA_IDS'],
  message: 'Render auth with useAuthUser()/useIsAdmin(). Use authActions for commands, getAuthUser() for async identity checks, and subscribeAuthUser() for subscriptions. Raw browser state cannot supply the hydration snapshot.',
};
const rootBoundary = {
  regex: '^@cuberoot/shared/admin$',
  importNames: ['isAdminWcaId', 'ADMIN_WCA_IDS'],
  message: 'Use useIsAdmin() or hasAdminAccess(user). A WCA ID list omits administrators appointed through account management.',
};
export default [{
  files: renderFiles,
  languageOptions: {
    parser: tsParser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
  // The session boundary always applies, including to super-admin controls.
  linterOptions: { noInlineConfig: true },
  rules: {
    'no-restricted-imports': ['error', { patterns: [sessionBoundary] }],
  },
}, {
  files: renderFiles,
  ignores: [
    'components/account/AdminAccountDelete.tsx', // Super-admin deletion only.
    'app/[[]lang[]]/workspace/WorkspaceNavigation.tsx', // Super-admin role controls.
    'hooks/useMembership.ts', // Root entitlement fallback, not an administration gate.
  ],
  rules: {
    'no-restricted-imports': ['error', { patterns: [sessionBoundary, rootBoundary] }],
  },
}];
