'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { applySession, authActions, getAuthUser, getSessionToken } from '@/lib/auth-store';
import { getWebAccessTokenBeforeAbort } from '@/lib/session-fetch';
import { exchangeWebSessionTicket } from '@/lib/web-session-handoff';

import type { WorkspaceGitSyncPayload } from '@cuberoot/shared/workspace-planning';

type NativeWindow = Window & {
  webkit?: { messageHandlers?: { workbenchStaffSession?: { postMessage: (state: string | { type: 'account'; name: string; role: string } | { type: 'account-clear' }) => void } } };
  workbenchExchangeLogin?: (ticket: string) => Promise<boolean>;
  workbenchSyncGitSnapshot?: (snapshot: WorkspaceGitSyncPayload) => Promise<boolean>;
  workbenchAccountToolbar?: true;
  workbenchCommunicationVisible?: boolean;
  workbenchSignOut?: () => void;
};

const subscribeToolbar = () => () => {};
const hasToolbar = () => (window as NativeWindow).workbenchAccountToolbar === true;

export function clearDevAccountToolbar(enabled: boolean) {
  if (!enabled || !hasToolbar()) return;
  (window as NativeWindow).webkit?.messageHandlers?.workbenchStaffSession?.postMessage({ type: 'account-clear' });
}

export function useDevCommunicationAccountToolbar(enabled: boolean, name: string | undefined, role: string | null) {
  const supported = useSyncExternalStore(subscribeToolbar, hasToolbar, () => false);
  const managed = enabled && supported;
  useEffect(() => {
    if (!managed) return;
    const nativeWindow = window as NativeWindow;
    const signOut = () => authActions.logout();
    nativeWindow.workbenchSignOut = signOut;
    return () => {
      if (nativeWindow.workbenchSignOut === signOut) delete nativeWindow.workbenchSignOut;
    };
  }, [managed]);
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

export function reportDevCommunicationReady() {
  // The offscreen WebView may suspend animation frames until the host reveals it.
  (window as NativeWindow).webkit?.messageHandlers?.workbenchStaffSession?.postMessage('ready');
}

export function devCommunicationCanRefresh() {
  return (window as NativeWindow).workbenchCommunicationVisible !== false;
}

export function useDevGitSyncBridge(
  enabled: boolean,
  sync: (payload: WorkspaceGitSyncPayload) => Promise<unknown>,
) {
  useEffect(() => {
    if (!enabled) return;
    const nativeWindow = window as NativeWindow;
    nativeWindow.workbenchSyncGitSnapshot = async snapshot => {
      try {
        if (!snapshot || !Array.isArray(snapshot.authors)) return false;
        await sync(snapshot);
        return true;
      } catch {
        return false;
      }
    };
    return () => {
      delete nativeWindow.workbenchSyncGitSnapshot;
    };
  }, [enabled, sync]);
}

export function useDevCommunicationSession(enabled: boolean, signedIn: boolean) {
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setRestored(false);
      return;
    }
    const nativeWindow = window as NativeWindow;
    const bridge = nativeWindow.webkit?.messageHandlers?.workbenchStaffSession;
    if (!bridge) {
      setRestored(true);
      return;
    }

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
    async function restore() {
      const marker = getSessionToken();
      if (marker) {
        try {
          await getWebAccessTokenBeforeAbort(marker, AbortSignal.timeout(12000));
        } catch {
          if (!active) return;
          // An expired session clears its marker. A network failure leaves it in place.
          if (getSessionToken()) {
            bridge?.postMessage('unavailable');
            return;
          }
        }
      }
      if (active) setRestored(true);
    }
    void restore();
    return () => {
      active = false;
      delete nativeWindow.workbenchExchangeLogin;
      delete nativeWindow.workbenchSignOut;
    };
  }, [enabled]);

  useEffect(() => {
    if (enabled && restored && !signedIn && !getAuthUser()) {
      (window as NativeWindow).webkit?.messageHandlers?.workbenchStaffSession?.postMessage('guest');
    }
  }, [enabled, restored, signedIn]);

  return enabled && !restored;
}
