/**
 * Deterministic icon key lookup for /site directory URLs.
 * Shared between the build-time sprite generator and the client runtime so
 * every URL resolves to the exact same atlas entry.
 */

const PATH_SCOPED_MULTI_TENANT_SUFFIXES = [
  '.github.io',
  '.gitlab.io',
];

const SHORTENER_HOSTS = new Set([
  'bit.ly',
  'goo.gl',
  'tinyurl.com',
  't.co',
  'is.gd',
  'rebrand.ly',
  'rb.gy',
  'ow.ly',
]);

export function googleBrandKey(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const path = parsed.pathname.toLowerCase();

  if (host === 'docs.google.com') {
    if (path.startsWith('/spreadsheets')) return 'brand:google-sheets';
    if (path.startsWith('/document')) return 'brand:google-docs';
    if (path.startsWith('/presentation')) return 'brand:google-slides';
    if (path.startsWith('/drawings')) return 'brand:google-drawings';
    if (path.startsWith('/forms')) return 'brand:google-forms';
    return 'brand:google-docs';
  }
  if (host === 'drive.google.com') return 'brand:google-drive';
  if (host === 'colab.research.google.com') return 'brand:google-colab';
  if (host === 'play.google.com') return 'brand:google-play';
  if (host === 'sites.google.com') return 'brand:google-sites';
  return null;
}

/**
 * Returns candidate atlas lookup keys from most-specific to least-specific.
 * Examples:
 * - https://docs.google.com/spreadsheets/d/abc -> ['brand:google-sheets']
 * - https://cuber-feng.github.io/cuberlevel/   -> ['cuber-feng.github.io/cuberlevel', 'cuber-feng.github.io']
 * - https://sites.google.com/view/kianroux     -> ['sites.google.com/view/kianroux', 'brand:google-sites']
 * - https://bit.ly/FAZPBS                      -> ['bit.ly/FAZPBS']
 * - https://www.speedcubedb.com/analyze        -> ['speedcubedb.com']
 */
export function siteIconLookupKeys(rawUrl: string): string[] {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return [];
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return [];

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const segments = parsed.pathname.split('/').filter(Boolean);

  if (host === 'sites.google.com') {
    const keys: string[] = [];
    if (segments.length >= 2 && (segments[0] === 'site' || segments[0] === 'view')) {
      keys.push(`${host}/${segments[0].toLowerCase()}/${segments[1].toLowerCase()}`);
    }
    keys.push('brand:google-sites');
    return keys;
  }

  const brand = googleBrandKey(parsed);
  if (brand) return [brand];

  if (SHORTENER_HOSTS.has(host)) {
    const slug = parsed.pathname.replace(/^\/+/, '').replace(/\/+$/, '');
    return slug ? [`${host}/${slug}`] : [host];
  }

  if (PATH_SCOPED_MULTI_TENANT_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
    if (segments.length >= 1) {
      return [`${host}/${segments[0].toLowerCase()}`, host];
    }
    return [host];
  }

  return [host];
}

/** Primary canonical key used when indexing a URL into the atlas. */
export function primarySiteIconKey(rawUrl: string): string | null {
  return siteIconLookupKeys(rawUrl)[0] ?? null;
}
