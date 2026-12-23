// Sent over stdin to a read-only log query. Never emit
// raw paths, addresses, referrers, query strings or full user-agent values.
export function botLabel(agent) {
  return agent.match(/\b(?:archive\.org_bot|ExaSearchBot|Exabot|ExaCrawler|Bytespider|AhrefsSiteAudit|GPTBot|ChatGPT-User|Claude-User|anthropic-ai|Perplexity-User|meta-externalagent|facebookexternalhit|Scrapy|FirecrawlAgent|[a-z][a-z0-9_-]{0,32}(?:bot|spider|crawler|scraper))\b/i)?.[0] ?? '';
}

export function logWindow() {
  const groups = new Map();
  const hits = [];
  function record(s) {
    const ua = s.userAgent;
    const path = s.path.split('?')[0];
    const blocked = s.status === 403 || s.status === 429;
    const page = s.method === 'GET' && !/[?&]_rsc(?:=|&|$)/.test(s.path) &&
      /^\/(?:(?:zh|en)\/)?(?:(?:wca|contests)\/(?:comp|persons)|alg|recon)\/[\w-]+(?:\/[^.]*)?$/.test(path);
    const direct = page && (!s.referrer || s.referrer === '-') && /^Mozilla\//i.test(ua);
    if (!blocked && !direct) return;
    if (direct) {
      if (!groups.has(ua)) groups.set(ua, new Map());
      const windows = groups.get(ua);
      const stamp = Math.floor(s.timestamp / 5000);
      if (!windows.has(stamp)) windows.set(stamp, { ips: new Set(), paths: new Set() });
      const wave = windows.get(stamp);
      wave.ips.add(s.clientAddress);
      wave.paths.add(path);
    }
    const target = page ? 'pages' : /^\/(?:_origin\/)?_next\/static\/|^\/(?:deskpet|icons)\//.test(path)
      ? 'assets' : /^\/(?:api|v1)\//.test(path) ? 'api' : 'other';
    hits.push({ ua, ip: s.clientAddress, status: s.status, target, blocked, direct });
  }
  function finish(end) {
    const members = new Map();
    for (const [ua, windows] of groups) {
      for (const wave of windows.values()) {
        if (wave.ips.size < 8 || wave.paths.size < 8) continue;
        if (!members.has(ua)) members.set(ua, new Set());
        for (const ip of wave.ips) members.get(ua).add(ip);
      }
    }
    const result = new Map();
    for (const hit of hits) {
      const pool = members.get(hit.ua);
      const coordinated = pool?.has(hit.ip);
      if (!hit.blocked && !(coordinated && hit.direct && hit.status >= 200 && hit.status < 300)) continue;
      const bot = botLabel(hit.ua);
      const kind = coordinated ? 'wave' : bot ? 'bot' : 'unknown';
      const label = coordinated ? [hit.ua.match(/Windows|Android|iPhone|Macintosh|Linux/)?.[0],
        hit.ua.match(/(?:Edg|Chrome|Firefox|Version)\/\d{1,4}/)?.[0]].filter(Boolean).join(' ') : bot;
      const key = coordinated ? 'wave:' + hit.ua : kind + ':' + label.toLowerCase();
      if (!result.has(key)) result.set(key, { end, kind, label, denied: 0, limited: 0, pages: 0, assets: 0,
        api: 0, other: 0, successful: 0, ips: coordinated ? pool.size : 0 });
      const row = result.get(key);
      if (!hit.blocked) { row.successful++; continue; }
      row[hit.status === 403 ? 'denied' : 'limited']++;
      row[hit.target]++;
    }
    return [...result.values()].filter(row => row.denied + row.limited > 0);
  }
  return { record, finish };
}
