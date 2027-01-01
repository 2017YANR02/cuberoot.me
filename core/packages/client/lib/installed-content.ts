import { useSyncExternalStore } from 'react';
import { mobileEmbedDisablesGenerativeAi, mobileEmbedSurfaceFromFrameName } from '@cuberoot/shared/mobile-embed';

export function installedWebsiteSurface() {
  return typeof window !== 'undefined' && window.parent !== window ? mobileEmbedSurfaceFromFrameName(window.name) : null;
}
export function isInstalledWebsiteSurface(): boolean {
  return installedWebsiteSurface() !== null;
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
