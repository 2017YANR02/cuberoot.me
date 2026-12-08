'use client';

import { useEffect } from 'react';
import { applySession, getAuthUser } from '@/lib/auth-store';
import { exchangeWebSessionTicket } from '@/lib/web-session-handoff';

type NativeWindow = Window & {
  webkit?: { messageHandlers?: { workbenchStaffSession?: { postMessage: (state: string) => void } } };
  workbenchExchangeLogin?: (ticket: string) => Promise<boolean>;
};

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
    bridge.postMessage(getAuthUser() ? 'ready' : 'guest');
    return () => { active = false; delete nativeWindow.workbenchExchangeLogin; };
  }, [enabled, uid]);
}
