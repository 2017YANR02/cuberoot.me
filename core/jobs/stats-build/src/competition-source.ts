import { automationFetch } from '@cuberoot/shared/site-automation';

// The same fetch loop also reads the WCA, cubing.com and MYCSA directly.
// Never attach either credential there, even if WCA_API_BASE is overridden.
export function fetchCompetitionSource(
  task: 'wca-upcoming' | 'wca-names', url: string, signal: AbortSignal,
  validators: Record<string, string> = {},
) {
  const target = new URL(url);
  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(validators)) {
    if (/^if-(none-match|modified-since)$/i.test(name)) headers[name] = value;
  }
  if (target.origin === 'https://api.cuberoot.me') {
    if (target.pathname.startsWith('/v1/wca-proxy/api/v0/') && process.env.WCA_PROXY_SECRET) {
      headers['X-Proxy-Secret'] = process.env.WCA_PROXY_SECRET;
    }
    return automationFetch(task, url, { headers, signal });
  }
  return fetch(url, { headers: { ...headers, 'User-Agent': 'WCA-Stats-Bot/1.0 (cuberoot.me)' }, signal });
}
