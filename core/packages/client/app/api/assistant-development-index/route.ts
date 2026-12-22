import {publicArticle} from '../../../lib/assistant-publications';
import timeline from '../../[lang]/dev/architecture/timeline_commits.json';
import { createHash } from 'node:crypto';
import { metadataDestinations, platformDestinations, solverDestinations } from '../../../lib/assistant-destinations';
import sitemap from '../../sitemap';
import { PAGE_META } from '@cuberoot/shared/page-catalog';
import { isPublicRoute } from '../../../lib/assistant-public-route';

// Dev pages render on demand. Register their labels for discovery, then let
// the API read the live HTML in the requested language after a page is selected.
const updated = new Date().toISOString();
export function GET(request: Request) {
  if (process.env.NODE_ENV !== 'development') return new Response(null, {status:404});
  const routes = sitemap().map(entry => new URL(entry.url).pathname.slice(1));
  const pages = routes.flatMap(route => {
    const meta = PAGE_META[route];
    if (!route || /[?#\\[\]]/.test(route) || !isPublicRoute('/en/' + route)) return [];
    return (['zh','en'] as const).map(lang => ({lang, href:'/' + route, title:meta?.title[lang] ?? route.split('/').join(' '), text:'',...publicArticle({lang,href:'/'+route})}));
  });
  const destinations = [...metadataDestinations(routes), ...platformDestinations(), ...solverDestinations()];
  const body = JSON.stringify({version:3,updates:timeline.slice(-3), onDemand:true, updated, pages, destinations});
  const etag = '"' + createHash('sha256').update(body).digest('hex') + '"';
  const headers = {'Cache-Control':'no-cache', ETag:etag, 'Content-Type':'application/json'};
  return request.headers.get('if-none-match') === etag
    ? new Response(null, {status:304, headers})
    : new Response(body, {headers});
}
