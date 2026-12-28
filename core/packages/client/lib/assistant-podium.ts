import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import { formatWcaResult } from '@cuberoot/shared/wca-format-result';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH } from '@cuberoot/shared/wca-events';
import type { AssistantAnswer, AssistantTable } from '@cuberoot/shared/site-assistant';
import { readCompetitionJson } from './competition-refresh';
import { buildPersonRoundChangeListMap, fetchResultChangesByComp, type ResultChange } from './result-watch-api';
import {
  compYearFromSlug, computePlaces, computePodiumGroups, isAvgRankedFormat, loadCompDual, makeEffRank, type PodiumSnapshot,
} from './competition-podium';

export type PodiumRequest = NonNullable<AssistantAnswer['podium']>;
type Snapshot = PodiumSnapshot & {partial?:boolean;stale?:boolean;source?:string;name?:string};
export function projectPodium(request:PodiumRequest, data:Snapshot, lang:'zh'|'en', dual:Set<string>, changes?:Map<string,ResultChange[]>) {
  if(data.partial || data.slug!==request.id || !Array.isArray(data.events))throw Error('Incomplete competition identity');
  const eventNames=lang==='zh'?EVENT_DISPLAY_ZH:EVENT_DISPLAY_EN;
  const score=makeEffRank(data.users,changes);
  const table:AssistantTable={
    kind:'table',title:request.title===data.slug?data.name||data.slug:request.title,titleHref:'/wca/comp/'+data.slug,
    columns:lang==='zh'?['项目','名次','选手','单次','平均']:['Event','Place','Competitor','Single','Average'],
    rows:[],cellLinks:[],personCountries:[],
  };
  const groups=computePodiumGroups(data,compYearFromSlug(data.slug),dual,changes);
  const selected=data.events.filter(e=>request.event==='all'||request.event===e.i);
  for(const {ev,rd,rows} of groups){
    if(!selected.includes(ev))continue;
    const places=computePlaces(rows,isAvgRankedFormat(rd.f),score);
    for(const [index,row] of rows.entries()){
      const place=places[index], person=data.users[String(row.n)], {a,b}=score(row);
      if(!place || place>request.limit || b<=0)continue;
      if(row.e!==ev.i || !ev.rs.some(r=>r.i===row.r) || !person?.name?.trim() || person.number!==row.n ||
        !Number.isSafeInteger(a)||!Number.isSafeInteger(b))throw Error('Invalid competition result');
      table.rows.push([eventNames[ev.i]||ev.name,String(place),displayCuberName(person.name,lang==='zh'),
        formatWcaResult(b,ev.i,'single'),formatWcaResult(a,ev.i,'average')]);
      const href=/^\d{4}[A-Z]{4}\d{2}$/.test(person.wcaid)?'/wca/persons/'+person.wcaid:null;
      table.cellLinks!.push([null,null,href,null,null]);
      table.personCountries!.push(person.countryId??person.region??null);
    }
  }
  return {table:table.rows.length?table:undefined,stale:!!data.stale,live:data.source==='cubing'||data.source==='wca_live',
    absent:!selected.length,pending:selected.filter(e=>!groups.some(g=>g.ev===e)).length};
}

export async function readPodium(request:PodiumRequest,lang:'zh'|'en',signal:AbortSignal) {
  if(!/^[a-zA-Z][a-zA-Z0-9]{1,95}$/.test(request.id))throw Error('Invalid competition ID');
  const [data,dual,changes]=await Promise.all([
    readCompetitionJson<Snapshot>('/api/comp/'+request.id+'?v=5',signal),
    loadCompDual(),
    fetchResultChangesByComp(request.id,500,signal).catch(()=>[]),
  ]);
  signal.throwIfAborted();
  return projectPodium(request,data,lang,new Set(dual[request.id]??[]),buildPersonRoundChangeListMap(changes));
}
