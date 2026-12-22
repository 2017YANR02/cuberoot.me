export function safeCompetitionReturn(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  try {
    const url = new URL(value, 'https://cuberoot.me');
    if (url.origin !== 'https://cuberoot.me' || /^\/(?:zh\/|en\/)?competition-verify(?:\/|$)/.test(url.pathname) || url.pathname.startsWith('/api/')) return '/';
    return url.pathname + url.search + url.hash;
  } catch { return '/'; }
}

/** The browser starts its own verification. Never forward a challenge,
 * session, query string or arbitrary redirect target from the app. */
export function publicCompetitionPath(value: string | null): string | null {
  const path = safeCompetitionReturn(value).split(/[?#]/, 1)[0];
  return /^\/(?:zh\/|en\/)?wca\/comp(?:\/[A-Za-z0-9_-]+)?\/?$/.test(path) ? path : null;
}
