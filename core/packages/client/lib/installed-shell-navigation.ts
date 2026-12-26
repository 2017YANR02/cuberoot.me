'use client';

import { useSyncExternalStore } from 'react';
import type { MobileEmbedSurface } from '@cuberoot/shared/mobile-embed';

let openAppearance: (() => void) | null = null;
let openAccount: (() => void) | null = null;
let openChat: (() => void) | null = null;
let surface: MobileEmbedSurface | null = null;
let inlineAccountSettings = false;
let accountDetailNavigation = false;
export type AccountHandoff = {
  uid: number;
  replaceEntry: (path: string) => void;
  openExternal: (href: string) => void;
};
let accountHandoff: AccountHandoff | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
const snapshot = () => openAppearance !== null;
const serverSnapshot = () => false;
const surfaceSnapshot = () => surface;
const serverSurfaceSnapshot = () => null;

/** A cached web profile can precede the App's actual ticket exchange. */
export function setInstalledAccountHandoff(value: AccountHandoff | null) {
  if (accountHandoff === value) return;
  accountHandoff = value;
  for (const listener of listeners) listener();
}

export function useInstalledAccountHandoff() {
  return useSyncExternalStore(subscribe, () => accountHandoff, serverSurfaceSnapshot);
}

/** Set only after MobileEmbedBridge validates the parent init and capability. */
export function setInstalledShellNavigation(
  open: (() => void) | null,
  nextSurface: MobileEmbedSurface | null = null,
  inlineSettings = false,
  detailNavigation = false,
  accountAction: (() => void) | null = null,
  chatAction: (() => void) | null = null,
): void {
  const wasAvailable = snapshot();
  const previousSurface = surface;
  const previousInlineSettings = inlineAccountSettings;
  const previousDetailNavigation = accountDetailNavigation;
  openAppearance = open;
  surface = open ? nextSurface : null;
  openAccount = surface === 'tools' ? accountAction : null;
  openChat = surface === 'tools' ? chatAction : null;
  inlineAccountSettings = surface === 'account' && inlineSettings;
  accountDetailNavigation = surface === 'account' && detailNavigation;
  if (wasAvailable !== snapshot() || previousSurface !== surface || previousInlineSettings !== inlineAccountSettings
    || previousDetailNavigation !== accountDetailNavigation) {
    for (const listener of listeners) listener();
  }
}

export function useInstalledShellSurface(): MobileEmbedSurface | null {
  return useSyncExternalStore(subscribe, surfaceSnapshot, serverSurfaceSnapshot);
}

export function useInstalledShellNavigation(): boolean {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}

export function openInstalledAccount(): boolean {
  if (!openAccount) return false;
  openAccount();
  return true;
}

export function openInstalledChat(): boolean {
  if (!openChat) return false;
  openChat();
  return true;
}

export function openInstalledAppearance(): boolean {
  if (!openAppearance) return false;
  openAppearance();
  return true;
}

export function useInlineInstalledAccountSettings(): boolean {
  return useSyncExternalStore(subscribe, () => inlineAccountSettings, serverSnapshot);
}

export function useInstalledAccountDetailNavigation(): boolean {
  return useSyncExternalStore(subscribe, getInstalledAccountDetailNavigation, serverSnapshot);
}

export function getInstalledAccountDetailNavigation(): boolean {
  return accountDetailNavigation;
}
