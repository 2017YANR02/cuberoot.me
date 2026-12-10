import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH } from '@cuberoot/shared/wca-events';
import { EVENT_ID } from './solver-routes';
import { CSTIMER_EVENTS } from './cstimer-scramble';
import { EVENT_NAME_TO_ID } from './event-constants';
import { PAGE_META } from './page-meta';
import { PLATFORM_ROUTES } from './platform-routes';

/** Labels only, never private HTML. SEO noindex does not hide a tool from site navigation. */
export function metadataDestinations(routes: readonly string[]) {
  return routes.flatMap(route=>{
    const meta=PAGE_META[route];
    if(!meta || /(?:^|\/)(?:_|\[)[^/]*|[?#\\]/.test(route) || route.startsWith('tutorial-legacy')) return [];
    const access=/(?:^|\/)admin(?:\/|$)/.test(route)?'admin':/^(account|settings|org|learn)(?:\/|$)/.test(route)?'account':'public';
    return (['en','zh'] as const).map(lang=>({lang,href:`/${route}`,title:meta.title[lang],description:meta.description?.[lang] ?? '',access}));
  });
}

/** Platform uses a catch-all page; concrete entry routes come from its own registry. */
export function platformDestinations() {
  return PLATFORM_ROUTES.filter(route=>!route.pattern.includes(':') && !route.canonicalHref).flatMap(route=>
    (['en','zh'] as const).map(lang=>({lang,href:`/platform${route.pattern?'/'+route.pattern:''}`,title:route.title[lang],description:route.description?.[lang] ?? '',access:route.access})));
}

/** The project picker is closed during SSR, so index its canonical routing data too. */
export function solverDestinations() {
  return Object.values(EVENT_ID).flatMap(event=>{
    const puzzle=CSTIMER_EVENTS.find(p=>p.id===event);
    const english=Object.entries(EVENT_NAME_TO_ID).find(([,id])=>id===event)?.[0] ?? EVENT_DISPLAY_EN[event];
    return (['en','zh'] as const).map(lang=>({lang,href:`/scramble/solver?event=${event}`,title:`${puzzle?.[lang] ?? {en:english,zh:EVENT_DISPLAY_ZH[event]}[lang] ?? event} — ${{en:'Solver',zh:'求解器'}[lang]}`}));
  });
}
