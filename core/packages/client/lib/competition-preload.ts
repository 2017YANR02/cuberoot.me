// On a hard navigation the static shell arrives before the client bundle.
// Use a native preload with the identical URL and credentials as competitionFetch.
// The original proxy and client still perform all access and rate-limit checks.
export const competitionPreload = String.raw`(() => {
  const match = location.pathname.match(/^\/(?:zh\/|en\/)?wca\/comp\/([A-Za-z0-9_-]{1,128})\/?$/);
  if (!match || match[1] === '_') return;
  const slug = match[1].replace(/-/g, '');
  const params = new URLSearchParams(location.search);
  if (!slug) return;
  function preload(href, credentials) {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'fetch';
    link.crossOrigin = credentials;
    link.href = href;
    document.head.appendChild(link);
  }
  // The public header doesn't depend on results or the selected source.
  const { api, cities } = document.currentScript?.parentElement?.dataset ?? {};
  let known = false;
  try {
    const { t, v } = JSON.parse(localStorage.getItem('wca-comp-info-v5-' + slug) || '{}');
    const past = Date.now() >= Date.parse(v?.end_date) + 36 * 3600000;
    const age = Date.now() - t;
    known = !!v?.name && typeof v.end_date === 'string' && Number.isFinite(t) && age >= 0
      && age <= (past ? 86400000 : 300000);
    if (known && cities && /^[A-Z]{2}$/.test(v.country_iso2)) {
      preload(cities + v.country_iso2 + '.json', 'anonymous');
    }
  } catch {}
  if (!known && api !== undefined) preload(api + '/v1/competition-info/' + slug + '?v=1&preview=1', 'anonymous');
  if (params.get('source')) return;
  const event = params.get('view') === 'result' && params.get('event');
  if (event && !/^[A-Za-z0-9]{1,32}$/.test(event)) return;
  preload('/api/comp/' + slug + '?v=5' + (event ? '&only=' + event : ''), 'use-credentials');
})();`;
