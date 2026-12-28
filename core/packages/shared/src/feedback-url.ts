export const FEEDBACK_URL_MAX = 500;

/** An empty source is optional. Never let URL's recovery rules reinterpret a malformed host or path. */
export function feedbackPageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const source = value.trim();
  if (!source || source.length > FEEDBACK_URL_MAX
    || /[\s\\\p{Cc}\p{Cf}]/u.test(source) || /%(?![\da-f]{2})/i.test(source)) return null;
  const internal = source.startsWith('/');
  if (internal ? source.startsWith('//') : !/^https?:\/\/[^/?#]+(?:[/?#]|$)/i.test(source)) return null;
  try {
    const url = new URL(source, 'https://cuberoot.me');
    if (url.username || url.password || (url.protocol !== 'https:' && url.protocol !== 'http:')) return null;
    // Dot segment normalization can turn /a/..//host into a network-path reference.
    if (internal && url.pathname.startsWith('//')) return null;
    if (!internal && !url.hostname.startsWith('[')) {
      const labels = url.hostname.replace(/\.$/, '').split('.');
      if (labels.some(part => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))) return null;
    }
    const href = internal ? url.pathname + url.search + url.hash : url.href;
    return href.length <= FEEDBACK_URL_MAX ? href : null;
  } catch { return null; }
}
