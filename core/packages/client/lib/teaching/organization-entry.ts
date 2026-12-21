import { webSessionStorageKey } from '../embedded-session-scope';
import { persistItem } from '../safe-storage';
import type { TeachingOrganizationAccess } from './types';

function lastOrganizationKey(owner: string) {
  return webSessionStorageKey(`cuberoot:platform:last-organization:v1:${owner}`);
}

/** Never navigate to a stored URL. Resolve an ID against this account's live memberships. */
export function organizationEntry(owner: string, organizations: readonly TeachingOrganizationAccess[]) {
  const active = organizations.filter(item => item.status === 'active');
  if (!owner || !active.length) return null;
  if (active.length === 1) return active[0];
  try {
    const id = localStorage.getItem(lastOrganizationKey(owner));
    return active.find(item => item.id === id) ?? null;
  } catch { return null; }
}

export function rememberOrganization(owner: string, organization: TeachingOrganizationAccess) {
  if (owner && organization.status === 'active') persistItem(lastOrganizationKey(owner), organization.id);
}

export function organizationHomeHref(slug: string) {
  return `/org/${encodeURIComponent(slug)}`;
}
