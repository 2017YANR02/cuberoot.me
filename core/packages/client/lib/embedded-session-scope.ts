import { mobileEmbedSurfaceFromFrameName } from '@cuberoot/shared/mobile-embed';

const appSurface = typeof window !== 'undefined' && window.parent !== window
  ? mobileEmbedSurfaceFromFrameName(window.name) : null;
const toolsFrame = appSurface === 'tools';
const scopeKey = 'cuberoot.installed-tools-session';
let isolatedTools = false;
if (toolsFrame) {
  try { isolatedTools = sessionStorage.getItem(scopeKey) === '1'; } catch { /* restricted storage */ }
}

/** Older hosts share the website session. A host that supplies identity owns a separate tools session. */
export function enableToolsSessionScope(): boolean {
  if (!toolsFrame || isolatedTools) return false;
  isolatedTools = true;
  try { sessionStorage.setItem(scopeKey, '1'); } catch { /* enabled for this document */ }
  return true;
}

export function webSessionStorageKey(key: string): string {
  return isolatedTools ? key + '.installed-tools' : key;
}

export function isInstalledToolsSession(): boolean {
  return isolatedTools;
}

export function embeddedSessionHeader(): Record<string, string> {
  if (typeof window === 'undefined' || window.parent === window) return {};
  // Same-origin site frames share the top-level login marker. Requesting the
  // embedded cookie would turn a missing cookie into a logout in every tab.
  // Cross-origin parents expose no frameElement. App surfaces keep their own scope.
  if (!appSurface && window.frameElement) return {};
  return { 'X-Web-Session-Embedded': isolatedTools ? 'tools' : '1' };
}
