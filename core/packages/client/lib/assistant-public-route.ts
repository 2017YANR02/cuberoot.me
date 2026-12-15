import { ADMIN_INTERNAL_ROUTES, SITE_DIRECTORY_GROUPS } from '@cuberoot/shared/site-directory';

const restricted = [
  ...ADMIN_INTERNAL_ROUTES,
  ...SITE_DIRECTORY_GROUPS.flatMap(g => g.entries.filter(e => ('adminOnly' in e && e.adminOnly) || ('lockedForNonAdmin' in e && e.lockedForNonAdmin)).map(e => e.href)),
];

export function isPublicRoute(route: string) {
  if (!/^\/(en|zh)\//.test(route) || /\/(?:_|admin|platform|org|learn|courses|tutorial-legacy|account|settings)(?:\/|$)/.test(route)
    || /^\/(en|zh)\/(auth|login|register)(?:\/|$)/.test(route)) return false;
  const href=route.replace(/^\/(en|zh)/,'');
  return !restricted.some(p=>href===p || href.startsWith(p+'/'));
}
