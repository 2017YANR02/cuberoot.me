import { mobileEmbedSurfaceFromFrameName } from '@cuberoot/shared/mobile-embed';

const toolsFrame = typeof window !== 'undefined' && window.parent !== window
  && mobileEmbedSurfaceFromFrameName(window.name) === 'tools';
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
  // An internal dialog shares the site's storage marker and must restore the
  // matching cookie. Cross-origin parents cannot expose a frameElement.
  if (!isolatedTools && window.frameElement?.getAttribute('data-web-session') === 'site') return {};
  return { 'X-Web-Session-Embedded': isolatedTools ? 'tools' : '1' };
}
