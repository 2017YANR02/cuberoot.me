import { useSyncExternalStore } from 'react';
import { mobileEmbedDisablesGenerativeAi, mobileEmbedRestrictsCommunity, mobileEmbedSurfaceFromFrameName } from '@cuberoot/shared/mobile-embed';
import { fetchInstalledCommunityAvailability, INSTALLED_COMMUNITY_POLICY_PATH, isInstalledCommunityHref as restrictedCommunityHref } from '@cuberoot/shared/installed-content';
export function installedWebsiteSurface() {
  return typeof window !== 'undefined' && window.parent !== window ? mobileEmbedSurfaceFromFrameName(window.name) : null;
}
export function isInstalledWebsiteSurface(): boolean {
  return installedWebsiteSurface() !== null;
}
export function installedPetAvailable(id: string): boolean {
  return id !== 'clawd' || !isInstalledWebsiteSurface();
}

const subscribe = () => () => {};
const falseSnapshot = () => false;

// An embedded page must wait for the trusted init before it spends bandwidth
// or starts a scene. Older hosts omit hostBackdrop and need the web renderer.
let hostBackdrop: boolean | null = null;
const backdropListeners = new Set<() => void>();
function subscribeBackdrop(listener: () => void) {
  backdropListeners.add(listener);
  return () => { backdropListeners.delete(listener); };
}
export function setInstalledHostBackdrop(value: boolean | null) {
  document.documentElement.toggleAttribute('data-host-backdrop', value === true);
  if (hostBackdrop === value) return;
  hostBackdrop = value;
  backdropListeners.forEach(listener => listener());
}
const paintsBackdrop = () => !isInstalledWebsiteSurface() || hostBackdrop === false;
export function usePagePaintsBackdrop(): boolean {
  return useSyncExternalStore(subscribeBackdrop, paintsBackdrop, falseSnapshot);
}

export function installedGenerativeAiDisabled(): boolean {
  return typeof window !== 'undefined' && window.parent !== window
    && mobileEmbedDisablesGenerativeAi(window.name);
}

export function useInstalledGenerativeAiDisabled(): boolean {
  return useSyncExternalStore(subscribe, installedGenerativeAiDisabled, falseSnapshot);
}

export function isInstalledCommunityHref(href: string): boolean {
  return restrictedCommunityHref(href, typeof window === 'undefined' ? undefined : window.location?.origin);
}

let forumAvailable = false;
let regionCheckStarted = false;
let regionCheckPending = false;
const forumListeners = new Set<() => void>();

function updateForumAvailability(available: boolean) {
  if (available === forumAvailable) return;
  forumAvailable = available;
  forumListeners.forEach(listener => listener());
}

async function refreshForumAvailability() {
  if (regionCheckPending) return;
  regionCheckPending = true;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);
  try {
    updateForumAvailability(await fetchInstalledCommunityAvailability(INSTALLED_COMMUNITY_POLICY_PATH, controller.signal) === true);
  }
  finally {
    window.clearTimeout(timeout);
    regionCheckPending = false;
  }
}

function installedCommunityRestricted(): boolean {
  return typeof window !== 'undefined' && window.parent !== window
    && mobileEmbedRestrictsCommunity(window.name);
}

function subscribeInstalledForum(listener: () => void) {
  if (!installedCommunityRestricted()) return () => {};
  forumListeners.add(listener);
  if (!regionCheckStarted) {
    regionCheckStarted = true;
    const checkWhenVisible = () => {
      if (!document.hidden) void refreshForumAvailability();
    };
    const invalidateAvailability = () => updateForumAvailability(false);
    const onVisibility = () => {
      if (!document.hidden) {
        invalidateAvailability();
        void refreshForumAvailability();
      }
    };
    void refreshForumAvailability();
    window.addEventListener('online', refreshForumAvailability);
    window.addEventListener('offline', invalidateAvailability);
    document.addEventListener('visibilitychange', onVisibility);
    // An active WebView can move between networks without becoming hidden or offline.
    window.setInterval(checkWhenVisible, 60_000);
  }
  return () => { forumListeners.delete(listener); };
}

export function installedCommunityDisabled(): boolean {
  return installedCommunityRestricted() && !forumAvailable;
}

export function useInstalledCommunityDisabled(relevant = true): boolean {
  return useSyncExternalStore(relevant ? subscribeInstalledForum : subscribe,
    relevant ? installedCommunityDisabled : falseSnapshot, falseSnapshot);
}
