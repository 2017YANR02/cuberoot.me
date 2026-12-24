'use client';

import { isMobileAuthProvider } from '@cuberoot/shared/auth/web-session';
import {
  mobileEmbedAuthRequestMessage,
  type MobileEmbedInitMessage,
  type MobileEmbedAuthRequestMessage,
} from '@cuberoot/shared/mobile-embed';

// Document-local signal. Only the initialized bridge knows the trusted parent origin.
export const EMBEDDED_ACCOUNT_HANDOFF_MISSING = 'cuberoot:embedded-account-handoff-missing';
export const EMBEDDED_ACCOUNT_UNAUTHORIZED = 'cuberoot:embedded-account-unauthorized';

export function mobileEmbedSupportsApple(init: MobileEmbedInitMessage | null, managingAccount = false): boolean {
  return init?.authProviders?.includes('apple') === true
    && (!managingAccount || init.accountManagement === true);
}

export function mobileEmbedLinkProvider(target: EventTarget | null) {
  const provider = target instanceof Element
    ? target.closest<HTMLElement>('[data-mobile-account-link]')?.dataset.mobileAccountLink : undefined;
  return isMobileAuthProvider(provider) ? provider : null;
}

/** Release iframe keyboard focus before its LoginForm opens the native Browser. */
export function blurMobileEmbedAuthEntry(target: EventTarget | null): void {
  if (!(target instanceof Element)) return;
  const authEntry = target.closest('[data-mobile-auth-entry]');
  const focused = target.ownerDocument.activeElement;
  if (focused instanceof HTMLElement && authEntry?.contains(focused)) focused.blur();
}

/**
 * Map every interaction inside the canonical LoginForm to a native Browser
 * handoff. Provider buttons retain their provider; email/phone/password use the
 * provider-null first-party flow. Outside the marked form there is no handoff.
 */
export function mobileEmbedAccountAuthRequest(
  target: EventTarget | null,
): MobileEmbedAuthRequestMessage | null {
  if (!(target instanceof Element)) return null;
  const authEntry = target.closest<HTMLElement>('[data-mobile-auth-entry]');
  if (!authEntry) return null;
  const provider = target.closest<HTMLElement>('[data-mobile-auth-provider]')
    ?.dataset.mobileAuthProvider;
  return mobileEmbedAuthRequestMessage(isMobileAuthProvider(provider) ? provider : null);
}
