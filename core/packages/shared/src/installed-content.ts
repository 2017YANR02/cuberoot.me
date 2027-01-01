export function installedContentUnavailable(href: string, generativeAiDisabled = false): boolean {
  try {
    const url = new URL(href, 'https://cuberoot.me');
    if (!['cuberoot.me', 'www.cuberoot.me', 'dev.cuberoot.me', 'localhost', '127.0.0.1'].includes(url.hostname)) return false;
    const path = decodeURIComponent(url.pathname).replace(/^\/(?:en|zh)(?=\/|$)/, '').replace(/\/+$/, '');
    return generativeAiDisabled && (path === '/chat' || path.startsWith('/chat/'));
  } catch { return true; }
}

// Older Apple builds poll this endpoint. Current builds only use it to probe an unresponsive WebView.
export const INSTALLED_COMMUNITY_POLICY_PATH = '/api/installed-forum';

export async function fetchInstalledCommunityAvailability(
  url: string,
  signal: AbortSignal,
): Promise<boolean | null> {
  try {
    const response = await fetch(url, { cache: 'no-store', credentials: 'omit', redirect: 'error', signal });
    if (!response.ok) return null;
    const { available } = await response.json();
    return typeof available === 'boolean' ? available : null;
  } catch {
    return null;
  }
}
