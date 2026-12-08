'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { applySession, authActions, getAuthUser } from '@/lib/auth-store';
import { exchangeWebSessionTicket } from '@/lib/web-session-handoff';

type NativeWindow = Window & {
  webkit?: { messageHandlers?: { workbenchStaffSession?: { postMessage: (state: string | { type: 'account'; name: string; role: string }) => void } } };
  workbenchExchangeLogin?: (ticket: string) => Promise<boolean>;
  workbenchAccountToolbar?: true;
  workbenchSignOut?: () => void;
};

const subscribeToolbar = () => () => {};
const hasToolbar = () => (window as NativeWindow).workbenchAccountToolbar === true;

export function useDevCommunicationAccountToolbar(enabled: boolean, name: string | undefined, role: string | null) {
  const supported = useSyncExternalStore(subscribeToolbar, hasToolbar, () => false);
  const managed = enabled && supported;
  useEffect(() => {
    if (!managed || !name || !role) return;
    (window as NativeWindow).webkit?.messageHandlers?.workbenchStaffSession?.postMessage({ type: 'account', name, role });
  }, [managed, name, role]);
  return managed;
}

export function requestDevCommunicationLogin(): boolean {
  const bridge = (window as NativeWindow).webkit?.messageHandlers?.workbenchStaffSession;
  if (!bridge) return false;
  bridge.postMessage('login');
  return true;
}

export function useDevCommunicationSession(enabled: boolean, uid?: number) {
  useEffect(() => {
    if (!enabled) return;
    const nativeWindow = window as NativeWindow;
    const bridge = nativeWindow.webkit?.messageHandlers?.workbenchStaffSession;
    if (!bridge) return;

    let active = true;
    nativeWindow.workbenchExchangeLogin = async ticket => {
      try {
        const session = await exchangeWebSessionTicket(ticket);
        // The handoff also persists the canonical HttpOnly web session for this WebView.
        return active && await applySession(session.token, session.user, () => active);
      } catch {
        return false;
      }
    };
    nativeWindow.workbenchSignOut = () => authActions.logout();
    bridge.postMessage(getAuthUser() ? 'ready' : 'guest');
    return () => {
      active = false;
      delete nativeWindow.workbenchExchangeLogin;
      delete nativeWindow.workbenchSignOut;
    };
  }, [enabled, uid]);
}
