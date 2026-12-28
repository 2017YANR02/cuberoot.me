import {publicPersonResults} from './site_assistant_public_results.js';
import {presentPersonSection} from './site_assistant_person_data.js';
import {miscHref,personDataPath} from '@cuberoot/shared/site-assistant';
import { createHash } from 'node:crypto';
import type { ReadAssistantIntent } from './site_assistant_intent_read.js';
import { glossaryText, glossaryNotationKey, glossaryListParts, glossaryGroupingSubject } from './site_assistant_glossary_aliases.js';
import { roundAnswer, type RoundRow } from './site_assistant_round.js';
import { checkpointAssistantTool } from './site_assistant_execution.js';
import { attendanceLocationResult } from './site_assistant_locations.js';
import { annualAnswer, fourthsId } from './site_assistant_public_queries.js';
import { z } from 'zod';
import { formatWcaResult } from '@cuberoot/shared/wca-format-result';
import { selectCurrentRecords, personalRecordFlags, type WcaRecordRow } from '@cuberoot/shared/wca-records';
import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import { WCA_EVENT_ORDER, EVENT_DISPLAY_ZH, EVENT_DISPLAY_EN, toWcaEventId } from '@cuberoot/shared/wca-events';
import { localizeCompName } from '@cuberoot/shared/comp-localize';
import { presentCompetitionTable, competitionPlace, assistantEntityParts } from '@cuberoot/shared/site-assistant-competition-table';
import { localizeCity } from '@cuberoot/shared/city-localize';
import type { accountCityQualifier } from '@cuberoot/shared/account';
import { formatDateRangeIso, isValidIsoDate } from '@cuberoot/shared/iso-date';
import { roundChronologicalOrder } from '@cuberoot/shared/wca-round';
import { CONTINENT_CODES, CONTINENT_NAMES } from '@cuberoot/shared/continent';
import { mergeCompetitionIndexes } from '@cuberoot/shared/competition-index';
import { assistantPhraseWords, type AssistantMessage, type AssistantAnswer, type AssistantArtifact, type AssistantSource, type AssistantTable } from '@cuberoot/shared/site-assistant';
import { PHOTO_ALG_SETS, POCKET_PHOTO_ALG_SETS, FOUR_PHOTO_ALG_SETS } from '@cuberoot/shared/cube-photo/lookup';
import { readLatestWin } from './site_assistant_latest_win.js';
import { findAssistantPeople } from './site_assistant_people.js';
import { analysisSchemaCall, analysisQueryCall } from './site_assistant_analysis.js';
import { readAssistantNews } from './site_assistant_news.js';
import { readStatisticsMetadata } from './site_assistant_statistics_metadata.js';
import { readStatisticsRuntime } from './site_assistant_statistics_runtime.js';
import { algorithmCards } from './site_assistant_algorithms.js';
import { formulaReviewCall } from './site_assistant_formula_reviews.js';
import { verifyCubeMovesCall } from './site_assistant_moves.js';
import { competitionScheduleCall, readCompetitionSchedule } from './site_assistant_competition_schedule.js';

const id = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const competitionId = id.refine(value=>!/^\d{4}[A-Z]{4}\d{2}$/.test(value),'This is a person WCA ID; use wcaId, not compId.');
const event = z.enum(WCA_EVENT_ORDER).default('333');
const query = z.string().trim().min(1).max(100);
const date=z.string().refine(isValidIsoDate,'Expected an ISO calendar date');
export const toolCallSchema = z.discriminatedUnion('tool', [
  analysisSchemaCall,
  analysisQueryCall,
  verifyCubeMovesCall,
  formulaReviewCall,
  competitionScheduleCall,
  z.object({ tool: z.literal('deliberate') }).strict(),
  z.object({ tool: z.literal('web_search'), query: z.string().trim().min(2).max(300), recency: z.enum(['any','day','week','month','year']).default('any'), from: date.optional(), to: date.optional(), dateBasis: z.enum(['publication','event']).optional() }).strict().refine(value=>!value.from || !value.to || value.from<=value.to,{message:'Date range is reversed'}),
  z.object({ tool: z.literal('news'), from: date.optional(), to: date.optional(), limit: z.number().int().min(1).max(10).default(5) }).strict().refine(value=>!value.from || !value.to || value.from<=value.to,{message:'Date range is reversed'}),
  z.object({ tool: z.literal('records'), event, asOf:date.optional(),metric:z.enum(['single','average']).optional(), region: z.string().regex(/^(world|[A-Z]{2})$/).default('world') }).strict(),
  z.object({ tool: z.literal('find_person'), query }).strict(),
  z.object({ tool: z.literal('person_countries'), location: z.object({country:z.string().regex(/^[A-Z]{2}$/), view:z.enum(['regions','cities','competitions']),region:z.string().trim().min(1).max(40).regex(/^[\p{L} .’-]+$/u).optional()}).strict().optional(), wcaId: z.string().regex(/^\d{4}[A-Z]{4}\d{2}$/), event: z.enum(WCA_EVENT_ORDER).optional(), from: date.optional(), to: date.optional() }).strict().refine(value=>!value.from || !value.to || value.from<=value.to,{message:'Date range is reversed'}),
  z.object({ tool: z.literal('person_competitions'), wcaId: z.string().regex(/^\d{4}[A-Z]{4}\d{2}$/), event: z.enum(WCA_EVENT_ORDER).optional(), from: date.optional(), to: date.optional(), groupBy: z.literal('year').optional(), view: z.enum(['latest','latest_win']).optional() }).strict().refine(value=>!value.from || !value.to || value.from<=value.to,{message:'Date range is reversed'}).refine(value=>!value.groupBy || !value.view),
  z.object({ tool: z.literal('person'), section:z.enum(['former','peers','podiums','history','best','live','sum','combos','categories']).optional(), wcaId: z.string().regex(/^\d{4}[A-Z]{4}\d{2}$/), event: z.enum([...WCA_EVENT_ORDER, 'all']).default('333'), metric: z.enum(['single','average']).optional(), rankings: z.boolean().optional(), rankRegion: z.string().regex(/^(world|national|[A-Z]{2})$/).optional(), progress: z.boolean().default(false), view: z.enum(['records','profile']).optional() }).strict().refine(value=>!value.section||(!value.progress&&!value.rankings&&!value.rankRegion&&!value.view&&
      !(value.section==='history'&&value.event==='all')),{message:'Use a single page section or a profile request.'})
    .refine(value=>value.event!=='all' || !value.progress,{path:['event'],message:'Progress charts require one event; use all only for current personal bests.'}).refine(value=>value.view!=='profile' || (!value.metric && !value.progress && value.rankings===undefined && !value.rankRegion),{path:['view'],message:'Use records view for metric, rankings or progress requests.'}),
  z.object({ tool: z.literal('rankings'), event, type: z.enum(['single','average']).default('single'), country: z.string().regex(/^([A-Z]{2}|_Asia|_Europe|_Africa|_North America|_South America|_Oceania)?$/).default(''), year: z.number().int().min(2003).max(2100).optional(), limit: z.number().int().min(1).max(20).default(10) }).strict(),
  z.object({ tool: z.literal('competitions'), requiredEvents:z.array(z.enum(WCA_EVENT_ORDER)).max(21).optional(), continent:z.enum(CONTINENT_CODES).optional(), preferRegistrationWindow:z.boolean().optional(), query: z.string().max(100).default(''), city: z.string().trim().min(1).max(100).optional(), country: z.string().regex(/^([A-Z]{2})?$/).default(''), upcoming: z.boolean().default(true), from:date.optional(),to:date.optional(), limit: z.number().int().min(1).max(20).default(10) }).strict().refine(value=>!value.from || !value.to || value.from<=value.to,{message:'Date range is reversed'}),
  z.object({ tool: z.literal('annual_attendance'), limit:z.number().int().min(1).max(20).default(3) }).strict(),
  z.object({ tool: z.literal('competition_round'), compId:competitionId,event,details:z.boolean().optional(),people:z.array(z.string().regex(/^\d{4}[A-Z]{4}\d{2}$/)).min(1).max(20).optional(),round:z.enum(['semifinal','final','first','second','third','f','c','1','2','3','d','e','g','b','h','0']).default('final'),limit:z.number().int().min(1).max(20).default(10) }).strict(),
  z.object({ tool: z.literal('scrambles'), compId: competitionId, event, round: z.string().regex(/^[a-z0-9]{1,2}$/).default('f') }).strict(),
  z.object({ tool: z.literal('recons'), wcaId: z.string().regex(/^\d{4}[A-Z]{4}\d{2}$/).optional(), compId: competitionId.optional(), value: z.number().positive().max(360000).optional(), event: z.string().regex(/^[A-Za-z0-9]+$/).optional(), limit: z.number().int().min(1).max(20).default(10) }).strict(),
  z.object({ tool: z.literal('recon'), id: z.number().int().positive() }).strict(),
  z.object({ tool: z.literal('glossary'), query }).strict(),
  z.object({ tool: z.literal('forum'), query }).strict(),
  z.object({ tool: z.literal('algorithms'), puzzle: id.default('3x3'), set: id.optional(),
    query: z.string().trim().max(100).optional(), caseId: z.number().int().positive().optional(),
    offset: z.number().int().min(0).max(50000).optional(), limit: z.number().int().min(1).max(24).optional(),
    alternative: z.number().int().min(0).max(500).optional(), display: z.enum(['both','image','text']).optional(),
  }).strict(),
  z.object({ tool: z.literal('lookup_cube_photo'), imageRef: z.string().regex(/^(?:current:[0-2]|history:[0-9]:[0-2])$/),
    sets: z.union([z.literal('auto'), z.array(z.enum([...PHOTO_ALG_SETS, ...POCKET_PHOTO_ALG_SETS, ...FOUR_PHOTO_ALG_SETS])).min(1).max(PHOTO_ALG_SETS.length + POCKET_PHOTO_ALG_SETS.length + FOUR_PHOTO_ALG_SETS.length)]).default('auto'),
  }).strict(),
  z.object({ tool: z.literal('statistics'), id: id.optional(), tableKey: z.string().regex(/^[0-9.]{1,40}$/).optional(), offset: z.number().int().min(0).max(50000).optional(), limit: z.number().int().min(1).max(20).default(10) }).strict().refine(value=>!value.tableKey || !!value.id, {path:['id'],message:'A tableKey requires its statistic id. Repeat the id from the previous result; table keys are not global.'}),
  z.object({ tool: z.literal('statistics_metadata'), scope: z.literal('all').optional(), id: id.optional(), view: z.enum(['configuration','runtime']).optional() }).strict().refine(value => !(value.scope && value.id), { message: 'Choose scope all or one id.' }),
  z.object({ tool: z.literal('pages'), query, pageIds: z.array(z.string().max(120)).max(3).default([]), audience: z.enum(['user','developer']).default('user') }).strict(),
  z.object({ tool: z.literal('navigation'), query, kind: z.enum(['all','algorithms','training','solver']).default('all'), pageIds: z.array(z.string().max(200)).max(3).default([]) }).strict(),
]);
export type AssistantToolCall = z.infer<typeof toolCallSchema>;
export interface ToolResult {
  roundRows?: RoundRow[];
  recordHolders?: WcaRecordRow[];
  evidence: unknown; sources: AssistantSource[]; artifacts: AssistantArtifact[];
  outcome?: { state: 'success' | 'empty' | 'partial' | 'temporary_failure' | 'blocked'; reason?: string };
  /** Exact published choices, for visitors explicitly asking to choose conditions first. */
  scopeChoices?: { total: number; titles: string[] };
  reconstructionAnnotations?: string[];
  factualSummary?: string;
}
/** Keep table keys identical for model tools and direct reads, including nested panels. */
export function publishedStatisticTables(data:any,lang:'zh'|'en') {
  const tables:Array<{key:string;title:string;scope:unknown;header:any[];rows:unknown[][]}>=[];
  const walk=(node:any,key:string,labels:string[],header:any[])=>{
    const nextLabels=[...labels,node.titleZh && lang==='zh' ? node.titleZh : node.title ?? (lang==='zh'?node.labelZh:node.labelEn) ?? ''].filter(Boolean);
    const columns=node.header?.length ? node.header : header;
    if (Array.isArray(node.rows) && node.rows.length) tables.push({key,title:nextLabels.join(' › '),scope:node.recordScope,header:columns,rows:node.rows});
    ['metricPanels','panels','sections','sourcePanels'].forEach((field,group)=>node[field]?.forEach((child:any,i:number)=>walk(child,key+'.'+group+'.'+i,nextLabels,columns)));
  };
  walk(data,'0',[],data.header ?? []);
  return tables;
}

export type JsonReader = (url: string) => Promise<any>;
const api = 'https://api.cuberoot.me/v1';
const stat = 'https://static.cuberoot.me/stats';
const url = (path: string, params: Record<string, string | number | undefined>) => {
  const result = new URL(path);
  for (const [key, value] of Object.entries(params)) if (value !== undefined) result.searchParams.set(key, String(value));
  return result.href;
};
const source = (id: string, title: string, href: string, statistics?: AssistantSource['statistics']): AssistantSource =>
  ({ id, title, href, read: true, ...(statistics && { statistics }) });

function statistics(basis: string, updated?: unknown): NonNullable<AssistantSource['statistics']> {
  const date = typeof updated === 'string' ? updated.slice(0, 10) : '';
  return isValidIsoDate(date) ? { basis, dataDate: date } : { basis };
}
const attendancePeriod = (from: string | undefined, to: string | undefined, lang: 'zh'|'en') => {
  if (from && to && from.endsWith('-01-01') && to===from.slice(0,4)+'-12-31') return from.slice(0,4)+(lang==='zh'?' 年':'');
  return from && to ? formatDateRangeIso(from,to) : from ? lang==='zh'?`${from} 起`:`since ${from}` : to ? lang==='zh'?`截至 ${to}`:`through ${to}` : '';
};

interface GlossaryEntry {
  id: number; head?: string; body?: string;
  headEn?: string | null; headZh?: string | null; bodyEn?: string | null; bodyZh?: string | null;
  source?: string;
  updatedAt?: string;
}
/** Resolve a bounded, unambiguous one-hop abbreviation from the same public read.
 * Preserve quoted headings; derived expansions carry both source identities. */
function glossaryExpansions(entries: GlossaryEntry[], selected: GlossaryEntry[]) {
  const parse=(entry:GlossaryEntry)=>(entry.headEn || entry.head || '').normalize('NFKC').match(/^([A-Z][A-Z0-9-]{1,12})\s*\(([^()]{1,160})\)/);
  const records=entries.filter(entry=>Number.isSafeInteger(entry.id) && entry.id>0).map(entry=>{
    const match=parse(entry);return {entry,term:match?.[1] ?? (entry.headEn || entry.head || '').normalize('NFKC').split('(',1)[0].trim(),expansion:match?.[2]};
  });
  const related=new Map<number,GlossaryEntry>();
  const expansions=new Map<number,{expandedEnglish:string;expansionSourceIds:string[]}>();
  for(const entry of selected) {
    const match=parse(entry);if(!match)continue;
    const terms=[...new Set(match[2].match(/\b[A-Z][A-Z0-9-]{1,12}\b/g) ?? [])];
    if(!terms.length || terms.length>4)continue;
    const dependencies=terms.map(term=>records.filter(record=>record.term===term));
    // Missing, ambiguous, recursive and self-referencing definitions are not proof.
    if(dependencies.some(group=>group.length!==1 || group[0].entry.id===entry.id || !group[0].expansion || /\b[A-Z][A-Z0-9-]{1,12}\b/.test(group[0].expansion)))continue;
    const resolved=dependencies.map(group=>group[0]);
    const extra=resolved.filter(record=>!selected.some(item=>item.id===record.entry.id));
    if(new Set([...related.keys(),...extra.map(record=>record.entry.id)]).size>4)continue;
    for(const record of extra)related.set(record.entry.id,record.entry);
    expansions.set(entry.id,{expandedEnglish:match[2].replace(/\b[A-Z][A-Z0-9-]{1,12}\b/g,term=>resolved.find(record=>record.term===term)!.expansion!),
      expansionSourceIds:[`wiki:${entry.id}`,...new Set(resolved.map(record=>`wiki:${record.entry.id}`))]});
  }
  return {entries:[...selected,...related.values()],expansions};
}
function declaredGlossaryAliases(entry: Omit<GlossaryEntry,'id'>) {
  return [entry.bodyEn,entry.bodyZh,entry.body].flatMap(body =>
      typeof body === 'string' ? [...body.matchAll(/^(?:别名|又称|alias(?:es)?|also known as)\s*[:：]\s*([^\n。;；]{1,180})/gim)]
        .flatMap(match => match[1].split(/[、,，|]/).map(glossaryText)) : []);
}
function glossaryMatches(entries: GlossaryEntry[], query: string) {
  const records=entries.filter(entry=>Number.isSafeInteger(entry.id) && entry.id>0).map(entry=>{
    const heads=[entry.headEn,entry.headZh,entry.head].filter((value):value is string=>typeof value==='string' && !!value.trim()).map(glossaryText);
    // Parenthesized expansions belong to their leading term, not every acronym in the definition.
    const aliases=[...new Set([...heads.flatMap(head=>[head,head.split(/[（(]/,1)[0].trim()]),...declaredGlossaryAliases(entry)].filter(Boolean))];
    return {entry,heads,aliases,bodies:[entry.bodyEn,entry.bodyZh,entry.body].filter((value):value is string=>typeof value==='string').map(glossaryText)};
  });
  const normalized=glossaryText(query);
  const exact=(term:string)=>{
    const literal=records.filter(record=>record.aliases.includes(term));
    if(literal.length)return literal;
    const key=glossaryNotationKey(term);
    return key ? records.filter(record=>record.aliases.includes(key)) : [];
  };
  const punctuated=glossaryListParts(normalized);
  const knownTerms=(text:string)=>{
    if(exact(text).length) return [text];
    const connected=text.split(/\s*(?:和|与|及|\b(?:and|versus|vs\.?)\b)\s*/i).filter(Boolean);
    const parts=connected.length>1 ? connected : text.split(' ');
    return parts.every(term=>exact(term).length) ? parts : [text];
  };
  // Split known headings or an explicitly punctuated list; ordinary sentences stay intact.
  const candidates=punctuated.length>1 ? punctuated.flatMap(knownTerms) : knownTerms(normalized);
  const knownList=candidates.every(term=>exact(term).length);
  const punctuatedList=punctuated.length>1 && candidates.some(term=>exact(term).length);
  const terms=!exact(normalized).length && candidates.length>1 && (knownList || punctuatedList)
    ? [...new Set(candidates)] : [normalized];
  const matches=terms.map(term=>{
    const direct=exact(term);
    if(direct.length || glossaryNotationKey(term)) return direct;
    // Unknown terms retain the original full-text/phrase search behavior.
    const contains=(text:string)=>text.includes(term);
    return records.map(record=>({record,rank:record.heads.some(contains)?1:record.bodies.some(contains)?2:0}))
      .filter(match=>match.rank>0).sort((a,b)=>a.rank-b.rank).map(match=>match.record);
  });
  const selected: GlossaryEntry[]=[];
  const seen=new Set<number>();
  // Interleave terms so a broad first term cannot crowd every later term out of the budget.
  for(let index=0; selected.length<8 && matches.some(group=>index<group.length); index++) for(const group of matches) {
    const entry=group[index]?.entry;
    if(entry && !seen.has(entry.id) && selected.length<8) {selected.push(entry);seen.add(entry.id);}
  }
  const total=new Set(matches.flatMap(group=>group.map(record=>record.entry.id))).size;
  return {entries:selected,total,truncated:total>selected.length,unmatchedTerms:terms.filter((_,index)=>!matches[index].length)};
}

/** Closed field lookup only: no generated factual prose can expand the source's scope.
 * Caller excludes history, quoted messages, images and independent requested reads. */
// Only explicit cubing vocabulary may override a general translation.
export function glossaryTranslation(question:string){
  const lookup=/^(?:请|麻烦)?(?:帮我)?(?:在|按|根据|依据|参考|查阅|查询|查一下|查查|查)?(?:本站|站内|网站)(?:的)?(?:术语表?|词典|字典)(?:里|中)?(?:的)?[,，]?\s*(?:查一下|查询|查查|查阅|查)?\s*[“「"]?([a-zA-Z][a-zA-Z0-9 -]{0,35})[”」"]?\s*(?:的)?(?:常用|标准|中文)?(?:译法|翻译|译名|中文名称)(?:是|是什么|是什么词)?[。？?]?$/.exec(question.trim());
  if(lookup)return {term:lookup[1].trim(),english:false};
  const m=/^(?:请)?(?:把|将)?[“「"]?([一-龥]{1,20}?|[a-zA-Z][a-zA-Z0-9 -]{0,35})[”」"]?(?:这一?[个条项]|这一|该)?(?:魔方|速拧)(?:指法|转动)?术语(?:翻译|译)(?:成|为)(英语|英文|中文|汉语)[。？?]?$/.exec(question.trim());
  if(!m||/[一-龥]/.test(m[1])!==/^英/.test(m[2]))return;
  return {term:m[1].trim(),english:/^英/.test(m[2])};
}

export function glossaryFieldAnswer(question:string,query:string,result:ToolResult,lang:'zh'|'en'):AssistantAnswer|undefined {
  const translation=glossaryTranslation(question);
  if(translation&&translation.term===query){
    const data=result.evidence as {entries?:Array<{sourceId:string;headZh?:string;headEn?:string}>;notEvidence?:boolean;truncated?:boolean;contextIncomplete?:boolean;unmatchedTerms?:string[]};
    if(data?.notEvidence||data?.truncated||data?.contextIncomplete||data?.unmatchedTerms?.length)return;
    const matches=data?.entries?.filter(e=>translation.english?e.headZh===query:e.headEn?.toLowerCase()===query.toLowerCase());
    if(matches?.length!==1)return;
    const row=matches[0],source=result.sources.find(s=>s.read&&s.id===row.sourceId);
    const name=(translation.english?row.headEn:row.headZh)?.trim();
    if(!source||!name||name.length>100||/[<>[\]{}\r\n]|https?:/i.test(name))return;
    return {answer:name+' [['+source.id+']]',sources:[source],artifacts:[]};
  }
  if(!/英文(?:全称|名称)|\bEnglish (?:full )?name\b/i.test(question) || !/中文[^。；;\n]{0,12}(?:含义|意思|释义)|\bChinese meaning\b/i.test(question))return;
  if(!/一句话|一句|one sentence/i.test(question))return;
  if(/为什么|为何|怎么|如何|原理|前提|条件|保留|保持|步骤|算法|公式|比较|区别|对比|举例|用途|是否|能否|页面|计时器|论坛|规则|正文|标题|原文|表格|字数|\b(?:why|how|compare|difference|prerequisite|condition|algorithm|example|page|timer|forum|rules?|body|quote|title|table|JSON|words?|explain)\b|不要[^。]{0,12}(?:来源|引用)|without[^.]{0,20}(?:sources|citations)/i.test(question))return;
  const data=result.evidence as {entries?:Array<{sourceId:string;headEn?:string;headZh?:string;expandedEnglish?:string;expansionSourceIds?:string[]}>;truncated?:boolean;contextIncomplete?:boolean;unmatchedTerms?:string[]};
  if(!data?.entries?.length || data.truncated || data.contextIncomplete || data.unmatchedTerms?.length)return;
  const terms=query.split(/\s+/);if(!terms.length || terms.length>4 || terms.some(term=>!/^([A-Z][A-Z0-9]{1,8})$/.test(term)))return;
  // Closed vocabulary, not a broad intent guess: any additional instruction falls back.
  const words=new Set('look up in the site glossary give its fully expanded english full complete name expand every all abbreviation abbreviations and chinese meaning one sentence with source sources citations each respectively please answer respond write'.split(' '));
  let rest=question.normalize('NFKC');
  for(const term of terms)rest=rest.replace(new RegExp(`\\b${term}\\b`,'g'),'');
  rest=rest.replace(/英文|中文|完整|全称|名称|含义|意思|释义|是什么|站内|本站|百科|词条|词典|辞典|字典|术语表|解释|根据|依据|查询|核对|分别|一句话|一句|每句|给出|并给|附上|来源|引用|展开|所有|缩写|只写|请|查|和|及|的|用|都|并|附/g,'')
    .replace(/\b[a-z]+\b/gi,word=>words.has(word.toLowerCase())?'':word).replace(/[^\p{L}\p{N}]/gu,'');
  if(rest)return;
  const sources=new Map(result.sources.filter(source=>source.read).map(source=>[source.id,source]));
  const available=new Set(data.entries.map(entry=>entry.sourceId));
  const used=new Set<string>(),clauses:string[]=[];
  const english=lang==='en' || /\b(?:answer|respond|write) in English\b/i.test(question);
  for(const term of terms) {
    const matches=data.entries.filter(entry=>entry.headEn?.split('(',1)[0].trim()===term);
    if(matches.length!==1)return;
    const entry=matches[0],expanded=entry.expandedEnglish || entry.headEn?.match(/\(([^()]+)\)/)?.[1];
    if(!expanded || !entry.headZh?.trim() || /\b[A-Z][A-Z0-9]{1,8}\b/.test(expanded))return;
    const ids=entry.expandedEnglish?entry.expansionSourceIds:[entry.sourceId];
    if(!ids?.length || !ids.includes(entry.sourceId) || ids.some(id=>!sources.has(id)||!available.has(id)))return;
    ids.forEach(id=>used.add(id));const citations=ids.map(id=>`[[${id}]]`).join('');
    clauses.push(english?`${term} stands for ${expanded}; its Chinese meaning is “${entry.headZh.trim()}” ${citations}`:`${term} 的英文全称是 ${expanded}，中文含义为“${entry.headZh.trim()}”${citations}`);
  }
  const perTerm=/分别|每句|\beach\b|respectively/i.test(question);
  const period=english?'.':'。';
  return {answer:perTerm?clauses.map(clause=>clause+period).join('\n'):clauses.join(english?'; ':'；')+period,sources:[...used].map(id=>sources.get(id)!),artifacts:[]};
}

/** A single named glossary heading is the whole permitted source. */
export function assistantGlossaryHeadingTerm(question:string) {
  const match=question.match(/^(?:只|仅)凭(?:本站|站内)?百科(?:的)?\s*([A-Z][A-Z0-9]{1,8})\s*词条标题[，,：:]?\s*(?:能否|能|是否)[^。？?\n]{1,100}[？?](?:\s*请(?:说明理由|给出依据)(?:并指明依据)?。?)?$/)
    ??question.match(/^Based only on (?:the )?(?:site )?(?:glossary|dictionary) heading for ([A-Z][A-Z0-9]{1,8}),?\s*(?:does|can|is)\b[^.?!\n]{1,100}\?$/i);
  return match?.[1].toUpperCase();
}

/** A heading-only lookup has a closed claim scope. Render the actual fields,
 * including corrections of old assistant claims, instead of rephrasing them
 * into new procedural facts. Mixed tasks and richer documents keep normal review. */
export function glossaryNameOnlyAnswer(question:string, observations:Array<{call:{tool:string;query?:unknown};result:ToolResult}>,lang:'zh'|'en'):AssistantAnswer|undefined {
  // A single explicitly evidence-only property question cannot be answered
  // from headings. Compose the evidence gap without allowing a model to append
  // outside knowledge after a disclaimer. Mixed/format requests stay general.
  const property=question.match(/^(?:只|仅)根据(?:本站|站内)?百科(?:词条)?[，,\s]*([A-Z][A-Z0-9]{1,8})\s*(?:是否|能否)[^。？?\n]{1,60}[？?]?$/)
    ??question.match(/^Based only on (?:the )?(?:site )?glossary,?\s*(?:does|can)\s+([A-Z][A-Z0-9]{1,8})\b[^.?!\n]{1,80}\?$/i);
  const headingTerm=assistantGlossaryHeadingTerm(question);
  if((property || headingTerm) && !/另外|顺便|再写|再给|表格|段落|JSON|\balso\b/i.test(question) && observations.length===1 && observations[0].call.tool==='glossary') {
    const {call,result}=observations[0],term=headingTerm??property![1].toUpperCase();
    const data=result.evidence as {entries?:Array<{sourceId:string;headEn?:string;claimScope?:string}>;truncated?:boolean;contextIncomplete?:boolean;unmatchedTerms?:string[]};
    const entry=data?.entries?.find(e=>e.headEn?.split('(',1)[0].trim()===term),source=result.sources.find(s=>s.id===entry?.sourceId&&s.read);
    if(call.query===term && entry && source && data.entries?.every(e=>e.claimScope==='name_and_translation_only') && !data.truncated && !data.contextIncomplete && !data.unmatchedTerms?.length) {
      return {answer:lang==='zh'?`该百科词条只提供 ${term} 的名称与译名，没有说明所问的性质，因此仅凭该词条无法判断。[[${source.id}]]`:`The retrieved glossary entry only provides the name and translation of ${term}; it does not establish the requested property, so the entry alone cannot answer this question. [[${source.id}]]`,sources:[source],artifacts:[]};
    }
  }
  const expansionOnly=/^(?:[^.?!。？！\n]*\b(?:just|only)\s+(?:the\s+)?(?:full name|expansion|expanded form)\b|[^.?!。？！\n]*(?:只|仅)(?:给|写|答)[^。？！\n]{0,25}全称)/i.test(question)
    && !/译名|翻译|\b(?:translation|translate)\b/i.test(question);
  if(!/含义|意思|全称|定义|\b(?:mean|means|meaning|definition|name|stand for|expansion|expanded form)\b/i.test(question)
    || /另外|顺便|同时|再写|再给|额外|比较|区别|对比|前提|条件|保持|保留|是否|能否|怎么|如何|为什么|举例|公式|表格|段落|字数|不要.{0,12}(?:来源|引用)|\b(?:also|compare|difference|prerequisite|condition|preserv\w*|whether|how|why|example|algorithm|table|paragraph|JSON|words?|without)\b/i.test(question)
    || !observations.length || observations.some(o=>o.call.tool!=='glossary'))return;
  const clauses:string[]=[], sources=new Map<string,AssistantSource>();
  const english=/用英文|用英语|\b(?:answer|respond|write) in English\b/i.test(question) || lang==='en' && !/用中文|answer in Chinese/i.test(question);
  for(const {call,result} of observations) {
    const data=result.evidence as {entries?:Array<{sourceId:string;headEn?:string;headZh?:string;expandedEnglish?:string;expansionSourceIds?:string[];claimScope?:string}>;truncated?:boolean;contextIncomplete?:boolean;unmatchedTerms?:string[]};
    if(!data?.entries?.length || data.truncated || data.contextIncomplete || data.unmatchedTerms?.length)return;
    const terms=typeof call.query==='string'?call.query.split(/[\s,，、/;&+]+/).filter(Boolean):[];
    if(!terms.length || terms.length>4 || terms.some(t=>! /^[A-Z][A-Z0-9]{1,8}$/.test(t)))return;
    // Unknown extra instructions must stay on the general path. A matching
    // keyword alone never authorizes discarding the rest of a mixed request.
    let rest=question.normalize('NFKC');
    for(const term of terms)rest=rest.replace(new RegExp(`\\b${term}\\b`,'g'),'');
    const words=new Set('what does mean means meaning definition define name stand stands for look up in the site glossary give its fully expanded english full complete expand every all abbreviation abbreviations and chinese one sentence with source sources citations each respectively please answer respond write correct correction earlier previous mistaken statement my your only actually is was not it that'.split(' '));
    if(expansionOnly)for(const word of ['just','expansion','form','of','cuberoot','citation','entry','entries','needed','to','support','supports','supporting','provide','include','a','cite','this'])words.add(word);
    rest=rest.replace(/英文|中文|完整|全称|名称|含义|意思|释义|定义|是什么|什么意思|站内|本站|百科|词条|词典|辞典|字典|术语表|解释|根据|依据|查询|核对|分别|一句话|一句|每句|给出|并给|附上|来源|引用|展开|所有|缩写|只写|只要|仅|请|查|和|及|的|用|都|并|附|纠正|更正|之前|刚才|前面|说法|错误|误说|我|你|说|成|不是|而是|是/g,'')
      .replace(/\b[a-z]+\b/gi,word=>words.has(word.toLowerCase())?'':word).replace(/[^\p{L}\p{N}]/gu,'');
    if(rest)return;
    for(const term of terms) {
      const entries=data.entries.filter(e=>e.headEn?.split('(',1)[0].trim()===term);
      if(entries.length!==1 || entries[0].claimScope!=='name_and_translation_only')return;
      const entry=entries[0],name=entry.expandedEnglish || entry.headEn?.match(/\(([^()]+)\)/)?.[1];
      if(!name || !entry.headZh?.trim() || expansionOnly && /\b[A-Z][A-Z0-9]{1,8}\b/.test(name))return;
      const ids=entry.expandedEnglish?entry.expansionSourceIds:[entry.sourceId];
      if(!ids?.length || ids.some(id=>!result.sources.some(s=>s.id===id && s.read)))return;
      for(const id of ids)sources.set(id,result.sources.find(s=>s.id===id)!);
      const citation=ids.map(id=>`[[${id}]]`).join('');
      clauses.push(expansionOnly?`${name} ${citation}`:english?`${term} means ${name} (${entry.headZh.trim()})${citation}`:`${term}：${name}，即“${entry.headZh.trim()}”${citation}`);
    }
  }
  return clauses.length?{answer:[...new Set(clauses)].join(english?'; ':'；')+(english?'.':'。'),sources:[...sources.values()],artifacts:[]}:undefined;
}

/** A complete first glossary answer can precede model composition. Only show
 * a direct field of the uniquely named entry, with its actual provenance. */
export function glossaryItemPreview(item:string, result:ToolResult, lang:'en'|'zh'):AssistantAnswer|undefined {
  const text=item.trim().replace(/[。？?.!！]+$/u,'');
  const name=text.match(/^([A-Z][A-Z0-9-]{1,12})\s*的(?:英文)?全称(?:是什么)?$/)
    ?? text.match(/^what (?:is ([a-z0-9-]+) short for|does ([a-z0-9-]+) (?:stand for|expand to))$/i);
  const usage=text.match(/^([\p{L}\d-]{1,30})(?:有什么用途|在(?:魔方)?(?:转动记号|公式记号|转动序列|记号|公式)(?:里|中)起什么作用)$/u);
  const term=name?.[1] ?? name?.[2] ?? usage?.[1] ?? glossaryGroupingSubject(item);
  if (!term) return;
  if (name) {
    // Reuse validation of all linked expansion source IDs. The lookup may
    // contain other terms, but this preview answers exactly one requirement.
    return glossaryNameOnlyAnswer('Give only the full name of '+term.toUpperCase(),[{call:{tool:'glossary',query:term.toUpperCase()},result}],lang);
  }
  const data=result.evidence as {entries?:Array<{sourceId:string;headZh?:string;headEn?:string;bodyZh?:string;bodyEn?:string}>;notEvidence?:boolean;truncated?:boolean;contextIncomplete?:boolean};
  if(data?.notEvidence || data?.truncated || data?.contextIncomplete)return;
  const key=glossaryNotationKey(term);
  const matches=data?.entries?.filter(row=>row.headZh===term || row.headEn===term
    || (key && row.headEn && glossaryText(row.headEn)===key));
  if(matches?.length!==1)return;
  const row=matches[0], source=result.sources.find(s=>s.read && s.id===row.sourceId);
  const body=lang==='zh'?row.bodyZh:row.bodyEn;
  if(!source || !body || body.length>400 || /\[|https?:\/\//i.test(body)
    || !/用于|用来|用途|\bused (?:to|for)\b|\bfor grouping\b/i.test(body))return;
  return {answer:body+' [['+source.id+']]',sources:[source],artifacts:[]};
}

/** An exact localized entry can supply the definition in a two-part request. */
export function glossaryDefinitionExcerpt(term:string, result:ToolResult, lang:'zh'|'en', oneSentence=false, includeHeading=false):AssistantAnswer|undefined {
  const data=result.evidence as {entries?:Array<GlossaryEntry & {sourceId:string;expandedEnglish?:string;expansionSourceIds?:string[]}>;total?:number;truncated?:boolean;contextIncomplete?:boolean;unmatchedTerms?:string[];notEvidence?:boolean};
  if(data?.total!==1 || !data.entries?.length || data.truncated || data.contextIncomplete || data.notEvidence || data.unmatchedTerms?.length)return;
  const row=data.entries[0], subject=glossaryText(term);
  if (includeHeading && data.entries.some(item=>item.source==='user')) return;
  // Extra entries may only be the verified one-hop expansion of this heading.
  const ids = row.expansionSourceIds;
  if (data.entries.length > 1 && (!includeHeading || !row.expandedEnglish || !ids ||
      ids.length !== data.entries.length || data.entries.some(item=>!ids.includes(item.sourceId)))) return;
  const linked = data.entries.slice(1).map(item=>result.sources.find(s=>s.read && s.id===item.sourceId));
  if (linked.some(s=>!s)) return;
  const heads=[row.headEn,row.headZh,row.head].filter((s):s is string=>!!s).map(glossaryText);
  const names=[...heads.flatMap(head=>[head,head.split('(',1)[0].trim()]),...declaredGlossaryAliases(row)];
  const key=glossaryNotationKey(term);
  if(!names.includes(subject) && !(key && names.includes(key)))return;
  const source=result.sources.find(s=>s.id===row.sourceId && s.read);
  // A glossary lookup asks for the definition. Old as-of examples about
  // champions and events must not be repeated as current facts.
  // The legacy all-rounder entry appends a roster without an as-of date.
  // Keep the definition; other multiline entries may have more conditions.
  const rawBody=(lang==='zh'?row.bodyZh:row.bodyEn)?.trim();
  const entryBody=(row.headEn==='King of All-Rounder'
    ? rawBody?.split(/\r?\n(?:国家|洲际|世界)全能王/u,1)[0] : rawBody)?.replace(/\r?\n/g,' ');
  let body=entryBody?.replace(/\s+https?:\/\/[^\s<>\[\]]+$/iu,'').trim();
  if (lang==='en' && row.headEn==='Inspection') {
    body=body?.replace(/ In WCA competitions, the maximum inspection time is 15 seconds\.$/,'');
  }
  if (lang==='zh' && body) {
    // A term definition does not need a glossary editor's old assessment of
    // the strongest current practitioner, or a simplified event-rule example.
    if (row.headEn === 'Inspection' && body.includes('最长观察时间为15s')) {
      body = '在开始计时还原前观察打乱状态、规划起手的阶段。';
    }
    body = body.replace(/(?<=[。.!])[^。.!]*全世界最强[^。.!]*(?:[。.!]|$)/gu,'').trim();
    body=body.replace(/(?<=[。.!])\s*目前[\s\S]*$/u,'').trim();
    // Legacy entries use shorthand that is ambiguous without the statistic's
    // definition. Only expand the matching old wording, retaining edited entries.
    if (/^AoX(?:\s*\(|$)/i.test(row.headEn ?? '') && body.startsWith('用圆括号将最好和最坏')) {
      body='连续 X 把的去尾平均。按该组的规则去掉最快和最慢成绩，再用剩下的成绩算术平均。';
    } else if (row.headEn==="God's Number" && body.startsWith('魔方群直径')) {
      body='在给定转动计步规则下，先求每个状态的最短复原步数，再取其中的最大值，即魔方群的直径。';
    }
  }
  if (lang==='zh' && /^用右中指做/.test(body ?? '') && /^Use right ring finger to do /i.test(row.bodyEn ?? '')) {
    body='中文词条写的是'+body+'。英文词条把同一动作写为用右手无名指，两处对用指的描述有出入。';
  }
  if (body && oneSentence && lang==='zh') {
    // Some glossary entries append a bilingual swatch list after the
    // explanation. Keep the definition when a short answer is requested.
    const palette=body.match(/^([^:：]+?)\s+[A-Za-z][^:：]*[:：].*#[0-9a-f]{6}/iu);
    const definition = palette?.[1] ?? body;
    // Periods after numbered labels separate a heading from its content,
    // not two sentences. Keep every sense when condensing a dictionary entry.
    const senses = definition.match(/定义\s*\d+[.．、:：]/gu);
    if (senses && senses.length > 1) {
      body = definition.replace(/定义\s*(\d+)[.．、:：]\s*/gu, '定义$1：')
        .replace(/\s+(?=定义\d+：)/gu, '，').replace(/[。.]$/u,'') + '。';
    } else {
      const clauses = definition.split(/。|\.(?:\s+|$)/u).map(s=>s.trim()).filter(Boolean);
      body=clauses.slice(0,2).join('，')+'。';
    }
  }
  let title=(lang==='zh'?row.headZh:row.headEn)?.trim();
  if (includeHeading && title && row.headEn) {
    const label = row.expandedEnglish ? row.headEn.split('(')[0].trim()+' ('+row.expandedEnglish+')' : row.headEn;
    title = lang==='zh' && label!==title ? label+'（'+title+'）' : label;
    // Old bilingual import split 'WCA' onto the end of the English text.
    if (row.bodyEn==='One of WCA events  WCA' && row.bodyZh==='项目之一') {
      body = row.expandedEnglish==='Multi-Blindfolded'
        ? {zh:'在一次尝试中盲拧多个魔方的 WCA 比赛项目。',en:'A WCA event in which you solve multiple cubes blindfolded in one attempt.'}[lang]
        : {zh:'WCA 比赛项目之一。',en:'One of the WCA events.'}[lang];
    }
    // An adjustment heading can describe the move without a separate body.
    // Do not infer mechanics from an arbitrary untranslated abbreviation.
    if (!body && !row.body?.trim() && !row.bodyEn?.trim() && !row.bodyZh?.trim() &&
        /^A[UD]F \(Adjust [UD] Face\)$/.test(label) && /^用[UD]调整[顶底]层$/.test(row.headZh ?? '')) {
      title = label.split(' ')[0];
      body = lang==='zh' ? label.slice(title.length+2,-1)+'，即'+row.headZh+'。' : label.slice(title.length+2,-1)+'.';
    }
  }
  if(!body || !title || !source || body.length>400 || /^(?:see\b|refer to\b|cf\.|参见|详见|另见)/iu.test(body))return;
  // Allow notation such as [A:B], but no links, embedded markup or citation tokens.
  const prose=(title.replace(/\(n>\d+\)/g,'')+' '+body).replace(/\[[A-Za-z\d'′ ,:]+\]/gu,'').replace(/#[0-9a-f]{6}\b/giu,'');
  if(/[\[\]<>|`*_\\#\r\n]|https?:\/\//iu.test(prose))return;
  const sources=[source,...linked.filter(s=>s!==undefined)];
  return {answer:title+(lang==='zh'?'：':': ')+body+sources.map(s=>' [['+s.id+']]').join(''),sources,artifacts:[]};
}

/** Close only explicitly used derived names over their already-read sources. */
export function completeGlossaryExpansionCitations(answer:string,observations:Array<{call:{tool:string};result:ToolResult}>):{answer:string;sourceIds:string[]} {
  const used=new Set<string>();
  for(const {call,result} of observations) {
    if(call.tool!=='glossary')continue;
    const data=result.evidence as {entries?:Array<{sourceId:string;expandedEnglish?:string;expansionSourceIds?:string[]}>;truncated?:boolean;contextIncomplete?:boolean};
    if(!data?.entries || data.truncated || data.contextIncomplete)continue;
    const available=new Set(result.sources.filter(s=>s.read).map(s=>s.id));
    for(const entry of data.entries) {
      const name=entry.expandedEnglish,ids=entry.expansionSourceIds;
      if(!name || !ids?.includes(entry.sourceId) || ids.some(id=>!available.has(id)))continue;
      const at=answer.toLowerCase().indexOf(name.toLowerCase());if(at<0)continue;
      ids.forEach(id=>used.add(id));
      const missing=ids.filter(id=>!answer.includes(`[[${id}]]`));
      if(missing.length)answer=answer.slice(0,at+name.length)+missing.map(id=>`[[${id}]]`).join('')+answer.slice(at+name.length);
    }
  }
  return {answer,sourceIds:[...used]};
}

/** A narrow scope check, not sentence-level entailment. In an empty-body
 * definition lookup, an extra acronym cannot be explained without a source.
 * Check the factual portion of mixed requests too; independent writing is not
 * glossary evidence. Body-backed explanations remain on the normal path. */
export function glossaryDefinitionScopeViolation(question:string,answer:string,observations:Array<{call:{tool:string};result:ToolResult}>):string|undefined {
  if(!/含义|意思|全称|定义|\b(?:meaning|definition|name|stand for)\b/i.test(question)
    || !observations.length || observations.some(o=>o.call.tool!=='glossary'))return;
  const texts:string[]=[question];
  for(const {result} of observations) {
    const data=result.evidence as {entries?:Array<{head?:string;headEn?:string;headZh?:string;expandedEnglish?:string;claimScope?:string}>;truncated?:boolean;contextIncomplete?:boolean};
    if(!data?.entries?.length || data.truncated || data.contextIncomplete || data.entries.some(e=>e.claimScope!=='name_and_translation_only'))return;
    texts.push(...data.entries.flatMap(e=>[e.head??'',e.headEn??'',e.headZh??'',e.expandedEnglish??'']));
  }
  const acronyms=(text:string)=>text.match(/\b[A-Z][A-Z0-9]{1,8}\b/g)??[];
  const allowed=new Set([...texts.flatMap(acronyms),...'A AN THE IS ARE NOT NO AND OR IN OF TO FOR IT YES NOTE ONLY'.split(' ')]);
  const mixed=/另外|顺便|同时|再写|再根据|\b(?:also|in addition|additionally)\b/i.test(question);
  const terms=new Set(texts.slice(1).flatMap(acronyms));
  const clauses=answer.replace(/\[\[[^\]]+\]\]/g,'').split(/[。！？.!?;；\n]|但是|不过|但|\b(?:but|however)\b/i);
  // These observable cubing properties are not entailed by names/translations.
  // A limitation about the source is valid; "does not rotate corners" is still
  // a property claim. This is a bounded guard, not a general entailment model.
  const property=/保持[^。；\n]{0,24}(?:朝向|定向|F2L)|(?:块|角|棱)[^。；\n]{0,24}(?:归位|调整|移动)|(?:顶面|顶层)[^。；\n]{0,12}(?:已同色|已完成定向)|\b(?:preserv\w*|keep\w*|maintain\w*)\b[^.!?;\n]{0,40}\b(?:orientation|F2L)\b|\b(?:move\w*|permut\w*|reposition\w*|rotate\w*|twist\w*)\b[^.!?;\n]{0,35}\b(?:pieces?|corners?|edges?)\b|\b(?:pieces?|corners?|edges?)\b[^.!?;\n]{0,35}\b(?:positions?|orientations?)\b/i;
  const gap=/无法|不能(?:确认|判断|证明|推断)|没有(?:说明|记载|提供|涉及)|未(?:说明|记载|提供|涉及)|不(?:额外补充|足以)|\b(?:cannot|can't|unable to|does not establish|does not state|doesn't establish|doesn't state|not documented|no evidence)\b/i;
  if(clauses.some(clause=>property.test(clause)&&!gap.test(clause)))return 'glossary_heading_scope';
  // Citation syntax is validated separately, and is not generated terminology.
  const factual=mixed?clauses.filter(clause=>acronyms(clause).some(term=>terms.has(term))).join(' '):answer.replace(/\[\[[^\]]+\]\]/g,'');
  const extra=acronyms(factual).find(term=>!allowed.has(term));
  return extra?`glossary_unread_term:${extra}`:undefined;
}

/** Shared attendance set: select actual result rows before deduplicating competitions. */
function selectAttendance(data: {results: Array<{competition_id: string; event_id?: string}>; comps: Array<{id: string; start_date?: string; country_iso2?: string}>}, call: {tool: string; event?: string; from?: string; to?: string}) {
  const attended = new Set(data.results.filter(result=>!call.event || result.event_id===call.event).map(result=>result.competition_id));
  const metadata = new Map(data.comps.map(comp=>[comp.id,comp]));
  const competitions: Array<{id: string; start?: string; country?: string}> = [];
  let unknownDateCompetitions = 0;
  for (const id of attended) {
    const comp = metadata.get(id), parsedDate = date.safeParse(comp?.start_date);
    const start = parsedDate.success ? parsedDate.data : undefined;
    if (!start) {
      unknownDateCompetitions++;
      if (call.from || call.to || call.tool==='person_competitions') continue;
    } else if ((call.from && start<call.from) || (call.to && start>call.to)) continue;
    competitions.push({id,start,country:comp?.country_iso2});
  }
  return {competitions,unknownDateCompetitions};
}

const attendanceWords = assistantPhraseWords(`
  我 我的 把 帮我 和 与 比 去年 前年 今年 年 我在 的 按 统计 次数 场数 参赛 参赛数 比赛
  参加 参加过 有多少 多少 几场 分别 相差 差 多 少 哪些 国家 或 地区 在 每个 各 月份
  比例 是 每次 还原 三阶 比赛中 dnf wca 了 是多少 比赛数 场 多少场
  想盘点 个人 算下来 可以 你 could you break down my competition count competitions by month how did change between and the year before
  一共 正式 同场 多项目 只算一次 帮我数数 数数 不同 不同的 几 过 参赛场数 能 月 拆开 列 列出 没比赛 的月 也 标出来
  吗 多参加 把 两年 总数 列出来 对比 哪一年 跨 举办国 分组 写出 每处 有几场 单次 尝试 中 有几把 占 有效
  和 合计 几成 按 每一把 而非 每一轮 算 里 年份
  last this year which of distinct did compare counts including difference share actual leave dns out were in and of percentage what attempts were dnfs dnf which countries or regions i compete competed
  many each how have attended attend a during from to 3x3 actual
  按年 查查 本人 跑 跑了 赛 同场 算一次 不重复 计场 想 看 十二个月 没去 列零 举办地 赛场
  就 来说 实际 试 几把 其中 占比 尝试 分母 麻烦 清 这个 算法 换 切回 换成 切到
  还 报 没 试过 的话 百分比 怎么算 截至现在 那 是 几场 有 谁 多 两边 都
  同样 列法 只保留 只看 那一年 有比赛 非空 口径 下一年 再往后 到 还是 哪个 记录 回看
  哪里 只说 国家 共 举办地 每个 这一年 年的 前一个年份 仍然 改为 空白月 也要 不看月份 不看月份了
  不看 了 改 按举办国 核对 两年 这两年 差多少 列出 哪个 各自 呢 按这个 就是 照样
  do the same for still counting meet once each which those two years had more by how many now give only total for
  不过 成绩 分 个 查下 本人 全年 站 正式魔方赛 二 改查 同一 口径 站 几站 写 出来 告诉我 多的 那年 回到 比较多的 比较少的 举办
  核账 赛事 是 哪 办 办的 非零 拨到 继续 只列 有 补上 所有 不用 再 改报 对应 总场次 有参赛
  own attendance give number host country go back one calendar same breakdown please that list only months
  in which with keep format but use instead results meets are on run it so far switch to dnfs out
  how many and what if is instead keep denominator visible for my actual percentage
  真正 上手 做了 做 再往前推 一年 三项 数字 照报 去重 不用再算 每一把 到现在为止
  作个 对照 各几次 刚才 提的 第一个 请 办过 另一个 照 格式 保持 后面 包含 零
  最多 最高 哪几个月 最高场数 并列 放到 有什么变化 请列出 所有 在 后一年 那些 里 一共 几个 分别 单看 只要
  给出 有 的 月份 清单 空的 得 告诉我 然后 分到 每个月 空月 照列 接着 该年 实际还原 分子 都给我
  分母 写清 总 把数 率 参过赛 场次 按照 差几场 下年 下一个年份
`);
type SeasonScope=Extract<import('./site_assistant_context.js').QueryScope,{kind:'attendance'}>;
type Season = {years:number[]; recent?:number[]; kind:SeasonScope['measure']; activeMonths:boolean; pick?:'more'|'less'|'nonempty'; comparePeak?:number};
// Interpret changes to a saved attendance report on separate axes: selecting
// another year does not reset its grouping, and regrouping retains the year.
function changeAttendanceReport(question:string,saved:SeasonScope):Season|undefined {
  const q=question.normalize('NFKC').toLowerCase();
  if(/选手|他|她|世界|纪录|记录列表|中国境内|只看中国|在中国|in china|world|record|athlete|城市|项目(?!参加|去重)|[二四五六七]阶|单手|排名|纪录|详细|列出比赛|分别比较|季度|上半年|下半年|截至|top |by city|before june|exclude|other than|since |quarter|which competitions|rank|event except|\b(?:his|her|their)\b/.test(q))return;
  const years=Array.from(q.matchAll(/(?:19|20)\d{2}/g),m=>Number(m[0]));
  const replacement=/((?:19|20)\d{2}) instead of ((?:19|20)\d{2})/.exec(q);
  const fromTo=/((?:19|20)\d{2})\s*年?\s*(?:改为|换成|改成)\s*((?:19|20)\d{2})/.exec(q);
  if(fromTo && years.length===2 && +fromTo[1]===saved.years.at(-1))years.shift();
  if(years.length>1 && !(replacement && +replacement[2]===saved.years.at(-1)))return;
  const peak=/哪个月.{0,14}最多|场次最多的月|largest count|高峰|最忙|busiest|same peak|峰值|最多的是哪几个月|(?:month|months).{0,24}highest count|same peak statistic/.test(q);
  const active=/参赛(?:的)?月份|只(?:看|列|报).{0,8}(?:去过|有比赛|有参赛|非零)|没参赛就略过|only months when i attended|nonempty.month|drop.{0,10}months with no competitions|keep.{0,12}empty months out|非零值|去掉零场|没参赛.{0,6}别列|active.month(?:s| breakdown)|each month when i competed|active months|没去过的月份隐藏/.test(q);
  const twelve=/missing months with zeros|各月份?列全|各月份逐个|没比赛也写\s*0|包括零场|include every zero month|零场也保留|包括从没参赛|完整十二个月|全十二个月|all (?:12|twelve) months/.test(q);
  const country=/countries (?:were|are) hosts|host breakdown|举办国|按国家分|按哪个国家办|host.country breakdown|country that hosted/.test(q);
  const total=/按参赛场数|切回参赛场数|数(?:我参加的|不同的)比赛|按(?:比赛去重|赛事计数)|(?:赛事|独立)场数|参加了多少场赛事|比赛总场数|整年.{0,6}总场数|多少场不同赛事|只数独立比赛|不算把数.{0,16}几场比赛|同样按场来数|回到原先的参赛场数|按场去重|独立的?参赛场数|\b(?:count(?:ing)? (?:distinct )?meets|meet count|number of separate competitions)\b|改成算全年|只数全年参加的比赛|全年参赛总场数|回到总场数|独立比赛(?:总数|数|场次)|count (?:distinct wca meets|competitions attended)|不分组|count all competitions once|distinct competition count|drop the month breakdown/.test(q);
  const forward=/再往后一年|往后一个自然年|顺延一年|往后推一年|下一年|next calendar year|one calendar year later/.test(q);
  const back=/(?:回退|往回|退后)一个?自然年|倒推一年|上(?:一|个)自然年|往前推一个?自然年|one year back|previous calendar year|one year earlier|back one calendar year/.test(q);
  const fewer=/year with fewer competitions|参赛较少的那一年/.test(q);
  const other=/other year of that comparison/.test(q);
  const yearOnly=/(?:这套|这三个)指标|保持这套月份统计|同样.{0,3}三项|这三项.{0,12}(?:照搬|照报)|(?:刚才|原先)那一项.{0,8}再报|同样的三个数字|这套口径|这样分组|same (?:three figures|view)|hold that grouping fixed|月度算法沿用|口径别改|月份列表也重算|same monthly report|that last breakdown|do the same breakdown/.test(q);
  const dnf=/dnfs?/i.test(q) && /3[x×]3|三阶/.test(q) && /实际|尝试|attempt/.test(q);
  const rate=saved.measure==='dnf' && /这一组三阶dnf|沿用三阶dnf|三阶dnf同一组|rate can be calculated|比例能否|零分母|保留.{0,8}dnf|retain the dnf/.test(q);
  if(![dnf,rate,peak,active,twelve,country,total,forward,back,fewer,other,yearOnly].some(Boolean))return;
  if(/以及|同时|每个项目|按项目|城市|比分|地区限定|只算中国|(?:and|also) (?:list|show|include) (?!the count)|by event|how many attempts/i.test(q))return;
  const kind=dnf||rate?'dnf':peak?'peak':country?'country':total?'count':active||twelve?'month':saved.measure;
  const recent=saved.recent;
  const year=other?recent.find(y=>!saved.years.includes(y)):(years[0]??saved.years.at(-1));
  if(!year || kind==='difference' || fewer && recent.length!==2)return;
  const selected=fewer?recent:[years.length?year:year+Number(forward)-Number(back)];
  return {years:selected,recent:[...new Set([...recent.filter(y=>!selected.includes(y)),...selected])].slice(-2),
    kind,activeMonths:kind==='month' && !twelve && (active || saved.activeMonths),...(fewer?{pick:'less'}:{})};
}
export function personalSeasonRequest(question:string,today:string,history:AssistantMessage[]=[], saved?:SeasonScope):Season|undefined {
  if(history.at(-1)?.role==='user')return;
  if(saved) {
    const changed=changeAttendanceReport(question,saved);
    if(changed)return changed;
    const current=seasonTurn(question,today,{years:saved.years,kind:saved.measure,activeMonths:saved.activeMonths},saved.recent);
    return current && {...current,recent:[...new Set([...saved.recent.filter(y=>!current.years.includes(y)),...current.years])].slice(-2)};
  }
  let previous:Season|undefined;
  let recent:number[]=[];
  for (const message of [...history,{role:'user',content:question}]) {
    if(message.role!=='user')continue;
    previous=seasonTurn(message.content,today,previous,recent);
    recent=previous ? [...new Set([...recent.filter(year=>!previous!.years.includes(year)),...previous.years])].slice(-2) : [];
  }
  return previous && {...previous,recent};
}
function seasonTurn(question:string,today:string,prior:Season|undefined,recent:number[]):Season|undefined {
  const q=question.normalize('NFKC').toLowerCase().trim().replace(/[.!?。！？]+$/u,'')
    .replace(/[一二][零〇一二三四五六七八九]{3}(?=年)/gu,word=>[...word.replace(/〇/g,'零')].map(ch=>'零一二三四五六七八九'.indexOf(ch)).join(''));
  if (!prior && !/我|本人|\b(?:my|i)\b/.test(q)) return;
  const year=Number(today.slice(0,4));
  let years=[...new Set(Array.from(q.matchAll(/(?:19|20)\d{2}|今年|去年|前年|this year|last year|(?:the )?year before(?: last)?/g),m=>{
    if (/^\d/.test(m[0])) return Number(m[0]);
    if (/前年|year before/.test(m[0])) return year-2;
    return /去年|last year/.test(m[0]) ? year-1 : year;
  }))];
  if(years.length===1 && /^我(?:想)?(?:查|看)\s*\d{4}\s*年(?:个人|我的)?三阶的?\s*dnf\s*数[、,，]实际还原把数和\s*dnf\s*率$/.test(q))
    return {years,kind:'dnf',activeMonths:false};
  if(years.length===1 && /^(?:for )?\d{4},? list each month when i competed in (?:a )?wca competitions?,? with its count$/i.test(q))
    return {years,kind:'month',activeMonths:true};
  const countWording=q.replace(/^查我/,'我').replace(/(?:同一比赛只算一回|一个赛事只记一场|一个赛事只算一次)/g,'').replace(/正式参赛记录/g,'参赛').replace(/总计|共(?=几场)/g,'');
  if (years.length>2 || !attendanceWords(countWording.replace(/(?:19|20)\d{2}/g,'').replace(/[,.;]/g,' '))) return;
  const comparison=/这两年|两年|two years|those two/i.test(q);
  const pick=/比较多的|比较少的/.test(q)?(q.includes('多')?'more':'less'):undefined;
  if(!years.length && prior) {
    if(comparison || pick)years=recent;
    else if(/另一个年份/.test(q))years=recent.filter(y=>!prior.years.includes(y));
    else if(/前一个年份|第一个年份/.test(q))years=prior.years.slice(0,1);
    else if(/再往前推一年|back one calendar year/.test(q))years=[prior.years.at(-1)!-1];
    else if(/下一年|下年|下一个年份/.test(q))years=[prior.years.at(-1)!+1];
    else years=prior.years;
  }
  if (!years.length || (!prior && !/参赛|比赛|参加|wca|compet|meets|dnf/.test(q)))return;
  const measure=q.replace(/不看月份了?|月份不用再列|不用再算每一把/g,'');
  const dnf=/dnf|分母|占比|百分比|denominator/.test(measure);
  const country=/国家|地区|举办国|举办地|countries|regions|country/.test(measure);
  const monthly=!country && /每个?月|十二个月|按月|各月|几个月|月份|非零|没去的月|空白月|有参赛的月|空月|by month|months?/.test(measure);
  if ((dnf && (monthly || country)) || (dnf && !/三阶|3x3/.test(q) && prior?.kind!=='dnf'))return;
  if(country && /按月|逐月|每个月|by month|each month|月份和|国家和月份|countries and months/i.test(q))return;
  const peak=monthly && /最多|最高|peak/.test(measure);
  const kind=dnf?'dnf':country?'country':peak?'peak':monthly?'month':years.length===2?'difference':
    /几站|几场|场数|场次|多少场|count|total|how many distinct/.test(q)?'count':prior?.kind??'count';
  if (!dnf && /三阶|3x3/.test(q) || (kind==='difference' || !!pick)!==(years.length===2))return;
  if (!prior && kind==='count' && !/数数|多少|几站|几场|场数|次数|count|how many/.test(q))return;
  if(!/\d{4}|去年|今年|前年|下一年|下年|场|月份|月|国|比赛|口径|三项|年份|两年|照报|分母|年|year|month|competition|country|countries|format|dnf/.test(q))return;
  const activeMonths=kind==='month' && !/空白月|十二个月|列零|没去的月份|空月|包含零|包括没有参赛/.test(q.replace(/非空/g,'')) &&
    (/只保留|非零|非空|只列有参赛|有比赛的月份|没赛的月不用写|only months/.test(q) || !!prior?.activeMonths);
  return {years,kind,activeMonths,...(pick?{pick}:{}),
    ...(peak && prior?.kind==='peak' && /变化|change/.test(q)?{comparePeak:prior.years[0]}:{})};
}
/** For paraphrases that the local grammar cannot resolve, the model may
 * choose a supported measure and year operands. It never supplies the counts.
 * Do not turn other people's results, filtered subsets or arbitrary SQL
 * questions into an authenticated profile query. */
export async function interpretPersonalSeason(question:string,today:string,saved:SeasonScope|undefined,read:ReadAssistantIntent):Promise<Season|undefined> {
  const q=question.normalize('NFKC').toLowerCase().replace(/[一二][零〇一二三四五六七八九]{3}/gu,
    word=>[...word.replace(/〇/g,'零')].map(ch=>'零一二三四五六七八九'.indexOf(ch)).join(''));
  const annual=/(?:19|20)\d{2}|今年|去年|前年|this year|last year/.test(q);
  // Event filters, presentation requests and year-to-date comparisons have a
  // separate query path which preserves their complete selection criteria.
  if(!saved && /just the total/i.test(q))return;
  if(/只报总数|不要只报|[二四五六七]阶|\b[24567]x[24567]\b|单手|盲拧|金字塔|(?:三阶|3x3)/i.test(q) &&
     !/dnf|分母|占比/i.test(q))return;
  if(!saved && (/今年.{0,5}去年|去年.{0,5}今年|this year.{0,8}last year/.test(q) ||
     /去年|last year/.test(q) && /国家|countries/.test(q) && !/\d{4}/.test(q)))return;
  if(q.length>300 || !saved && !(annual && /我|本人|\b(?:my|i)\b/.test(q) && /参赛|比赛|成绩|比过几场|dnf|\bwca\b|compet|\bmeets?\b/.test(q)))return;
  if(saved && !/\d{4}|年|月|场|站|数|上回|口径|举办|分母|dnf|calendar|year|months?|countries|measure|same|breakdown|compete/i.test(q))return;
  if(/名次|排名|最快|冠军|城市|三盲|单手|女子|(?:他|她)的|\b(?:ranking|rank|cities|fastest|he|she|their)\b/i.test(q))return;
  const base=Number(today.slice(0,4));
  const explicit=[...q.matchAll(/(?:19|20)\d{2}/g)].map(m=>Number(m[0]));
  const recent=saved?.recent??[];
  const last=saved?.years.at(-1);
  if(explicit.length===2 && explicit[0]!==explicit[1] && /各比过几场|各参加了几场|两年的?(?:总数|场数)/.test(q) &&
      /多多少|相差|差多少/.test(q) && !/项目|分别按|只算|列出比赛|只看/.test(q))
    return {years:explicit,kind:'difference',recent:explicit,activeMonths:false};
  // A relative change inherits the active year, not the wall-clock year.
  // Comparing the two discussed seasons retains both operands until selection.
  if(saved && !/时间段|以前的全部|上半年|下半年|\d+月(?:份)?(?:至|到)|季度|quarter|before june/.test(q)) {
    const reference=explicit.length===1?explicit[0]:last;
    const asksPeak = /(?:最多|最高).{0,6}月份|月份.{0,6}(?:最多|最高)|busiest months?|peak calculation/.test(q);
    const asksTotal = /grand total|just the total number of competitions/.test(q);
    const asksDifference = /how many (?:more|fewer) competitions.{0,90}than in that year/.test(q);
    const extraScope = /举办国|国家|地区|按城市|项目|名单|列出比赛|by (?:country|city|event)|countries|which competitions|and (?:list|compare)|季度|quarter/.test(q);
    if (!extraScope && !/与|对照|对比|变化|changed?|difference/.test(q) && explicit.length<=1 && reference) {
      if (asksDifference && explicit.length===1 && last && last!==reference)
        return {years:[last,reference],kind:'difference',recent:[last,reference],activeMonths:false};
      if (asksPeak || asksTotal) {
        const year = reference - Number(/back one calendar year|preceding calendar year/.test(q));
        return {years:[year],kind:asksPeak?'peak':'count',recent:[...recent.filter(y=>y!==year),year].slice(-2),activeMonths:false};
      }
    }
    const relativeForward=/次年|下一自然年|following calendar year|year after that/.test(q);
    const relativeBack=/preceding calendar year|back one calendar year|退回一年/.test(q);
    const inheritedYear=reference && (relativeForward || relativeBack || /年份往后挪一格/.test(q))
      && !/对照|比较|相差|compare|difference/.test(q) && !/按月|最多|按国|分组|by country|总场数/.test(q)
      ? reference+(relativeBack?-1:1):undefined;
    if(inheritedYear && saved.measure!=='difference')return {kind:saved.measure,years:[inheritedYear],activeMonths:saved.activeMonths,recent:[...new Set([...recent,inheritedYear])].slice(-2)};
    const preserveCountry=explicit.length===1 && saved.measure==='country' && /keep the country split|沿用国家分组/.test(q);
    if(preserveCountry)return {years:explicit,kind:'country',recent:[...new Set([...recent,explicit[0]])].slice(-2),activeMonths:false};
    const yearOnly=/^(?:use|改看|换看|切到|年份换成|用|改用)\s*((?:19|20)\d{2})\s*[,，]?\s*(?:年)?(?:其他照旧|统计方法照旧|其余不变|in its place,? same output)[。.!！]?$/i.exec(q);
    const previousYear=/前面那个年份|前面那年|前一个年份|earlier year we discussed/.test(q);
    if(saved.years.length===1 && explicit.length===1 && explicit[0]!==last && /全年场次相差|difference in (?:attendance|competition counts)/i.test(q)) {
      const years=[last!,explicit[0]];
      return {years,kind:'difference',recent:years,activeMonths:false};
    }
    const ordinalYear=/后面说的年份|头一年/.exec(q);
    if(ordinalYear && recent.length===2 && /非空|有比赛的月/.test(q)) {
      const year=q.includes('头一年')?recent[0]:recent[1];
      return {years:[year],recent:[...recent.filter(y=>y!==year),year],kind:'month',activeMonths:true};
    }
    const selected=/较少|较多|次数少的|次数多的|last nonempty year/.test(q);
    const inherited=previousYear?recent.filter(y=>!saved.years.includes(y)):saved.years;
    const measure=/哪几个月|当月比赛数|按月拆开|有比赛的月份/.test(q)?'month':/项目都算.{0,16}举办地的国家/.test(q)?'country':/一月至十二月|十二月(?:份)?都|所有月份/.test(q)?'month':
      /按举办国家|分举办国家|这样分|host countr/.test(q)?'country':
      /dnf|分母|实做的把数/.test(q)?'dnf':
      /非零月份|按月做个明细|month breakdown/.test(q)?'month':
      /different measure.{0,15}distinct competitions across all events/.test(q)?'count':undefined;
    if(yearOnly || previousYear && inherited.length===1 || selected && recent.length===2 || measure && (/这一年|这年|年不动|same year|项目都算|这几场|这[一二三四五六七八九十\d]+场|这个场数/.test(q) || explicit.length===1 && measure==='month')) {
      const years=yearOnly?[Number(yearOnly[1])]:selected?recent:explicit.length?explicit:inherited;
      const kind=measure??saved.measure;
      if(kind!=='difference' && (selected || years.length===1))return {years,kind,recent:[...new Set([...recent,...years])],
        activeMonths:kind==='month' && !/一月至十二月|十二月(?:份)?都|所有月份/.test(q) && (/非零|零的跳过|跳过零|有比赛的月份|哪几个月/.test(q) || saved.activeMonths),
        ...(selected?{pick:/少/.test(q)?'less':/多/.test(q)?'more':'nonempty'}:{})};
    }
  }
  const possible=new Set([...explicit,...recent,...(last?[last-1,last+1]:[]),base,base-1,base-2]);
  const prompt='Interpret the question about the VISITOR’S OWN official WCA results. If ALL requested information can be computed from the supported measures, return bare JSON {years:[YYYY], measure, activeMonths:false, pick:null}. Measures: count=distinct competitions across ALL events, country=counts by host country across all events, month=counts per month, peak=all months tied for maximum, difference=both calendar years with counts and difference, dnf=3x3 actual attempts, DNS excluded, DNF count and rate. Return null for another subject, unsupported event/filter, part-year cutoff other than this year to date, additional measure, mixed task or ambiguity. No factual answers. Resolve bare changes from saved context, inheriting the measure, activeMonths and year unless the question changes them. Use two years for difference or for pick: "more", "less" or "nonempty" if user asks for the higher/lower/nonempty of two previous years. For country/month grouping ignore event-specific counts only after the user explicitly changes that scope. If the question compares last peak months to new peak months also set comparePeak to the previous year.';
  const raw=await read(prompt,{question:q,today,previous:saved?{...saved,subject:undefined}:null});
  const year=z.number().int().refine(y=>possible.has(y));
  const shape=z.object({years:z.array(year).min(1).max(2),measure:z.enum(['count','country','month','peak','difference','dnf']),
    activeMonths:z.boolean(),pick:z.enum(['more','less','nonempty']).nullish(),comparePeak:year.nullish()}).strict().safeParse(raw);
  if(!shape.success)return;
  const {years,measure,comparePeak}=shape.data;
  const pick=measure==='difference'?undefined:shape.data.pick;
  // An unqualified regrouping uses the current report year, even when the
  // model sees another, more salient year in the recent-year history.
  if(saved?.years.length===1 && !explicit.length && !pick && measure!=='difference' &&
     !/去年|前年|今年|上(?:一|个)|下(?:一|个)|前|后|较|次年|顺延|\b(?:earlier|previous|preceding|following|next|last|this|other|back|later|before|after)\b/i.test(q) &&
     years.some(year=>year!==saved.years[0]))return;
  const activeMonths=measure==='month' && /十二个月|全十二月|including zero|all twelve|所有月份/.test(q)?false:shape.data.activeMonths;
  if(new Set(years).size!==years.length || ((measure==='difference'||!!pick)!==(years.length===2)) ||
    activeMonths && measure!=='month' || comparePeak!=null && measure!=='peak' ||
    explicit.some(y=>!years.includes(y) && y!==comparePeak) ||
    !saved && !explicit.length && !/今|去|前|this year|last year/i.test(q))return;
  return {years,kind:measure,activeMonths,...(pick?{pick}:{}),...(comparePeak?{comparePeak}:{}),
    recent:[...new Set([...recent.filter(y=>!years.includes(y)),...years])].slice(-2)};
}
export async function personalSeasonAnswer(request:NonNullable<ReturnType<typeof personalSeasonRequest>>, wcaId:string|undefined, lang:'zh'|'en', read:JsonReader):Promise<{reply:AssistantAnswer;scope?:SeasonScope}> {
  const zh=lang==='zh';
  if(!wcaId)return {reply:{answer:zh?'请提供或绑定你的 WCA ID，以便查询你的参赛记录。':'Please provide or link your WCA ID to look up your results.',sources:[]}};
  const data=await read(url(api+'/wca/person-page',{wcaId}));
  if (!Array.isArray(data?.results) || !Array.isArray(data?.comps) || !data.profile?.person?.name) throw new Error('source_unavailable');
  const {competitions,unknownDateCompetitions}=selectAttendance(data,{tool:'person_competitions',event:request.kind==='dnf'?'333':undefined});
  const source={id:'attendance:'+wcaId,title:displayCuberName(data.profile.person.name,zh),href:'/wca/persons/'+wcaId,read:true};
  let [first,last]=request.years;
  if(request.pick) {
    const totals=[first,last].map(year=>competitions.filter(c=>c.start!.startsWith(year+'-')).length);
    const delta=totals[1]-totals[0];
    if(request.pick==='nonempty' && totals.filter(Boolean).length!==1)return {reply:{answer:zh?'这两个年份无法按是否参赛唯一确定。请指定年份。':'Which of the two years should I use?',sources:[source]}};
    if(!delta)return {reply:{answer:zh?'这两年的参赛场数相同。要按哪一年统计？':'The two years are tied. Which year should I use?',sources:[source]}};
    if(request.pick==='less'?delta<0:delta>0)first=last;
  }
  const selected=competitions.filter(c=>c.start!.startsWith(first+'-'));
  const counts=new Map<string,number>();
  const add=(key:string)=>counts.set(key,(counts.get(key)??0)+1);
  let answer:string;
  if(request.kind==='dnf') {
    const ids=new Set(selected.map(c=>c.id));
    const rows=data.results.filter((r:{competition_id:string;event_id:string})=>ids.has(r.competition_id)&&r.event_id==='333');
    if(rows.some((r:{attempts?:number[]})=>!Array.isArray(r.attempts))) throw Error('source_unavailable');
    const attempts:number[]=rows.flatMap((r:{attempts:number[]})=>r.attempts).filter((n:number)=>n>0 || n===-1);
    const failures=attempts.filter(n=>n===-1).length;
    answer=zh?`${first} 年三阶共有 ${attempts.length} 次实际还原，其中 ${failures} 次 DNF。`:`In ${first}, ${failures} of ${attempts.length} actual 3×3 attempts were DNFs. `;
    answer+=attempts.length?(zh?'占比 ':'DNF rate: ')+Number((100*failures/attempts.length).toFixed(2))+'%':(zh?'没有实际尝试，比例未定义。':'No attempts, so the rate is undefined.');
  } else if(request.kind==='peak') {
    const peak=(year:number)=>{
      const months=new Map<string,number>();
      for(const c of competitions) if(c.start!.startsWith(year+'-')) {
        const month=c.start!.slice(0,7);
        months.set(month,(months.get(month)??0)+1);
      }
      const max=Math.max(0,...months.values());
      const labels=[...months].filter(([,count])=>count===max).map(([month])=>month).sort();
      if(!max)return zh?year+' 年没有参赛月份。':'No competitions in '+year+'.';
      return labels.join(zh?'、':', ')+(zh?'，每月 '+max+' 场。':' ('+max+' each).');
    };
    answer=(request.comparePeak?peak(request.comparePeak)+' ':'')+peak(first);
  } else if(request.kind==='month') {
    selected.forEach(c=>add(c.start!.slice(5,7)));
    answer=(zh?`${first} 年各月参赛场数（全年 ${selected.length} 场）`:`Monthly competitions in ${first} (${selected.length} total)`)+ '\n'+Array.from({length:12},(_,i)=>{const month=String(i+1).padStart(2,'0');return request.activeMonths && !counts.has(month)?'':first+'-'+month+' '+(counts.get(month)??0);}).filter(Boolean).join('\n');
    if(!selected.length && request.activeMonths)answer+=zh?'没有参赛月份。':'No active months.';
  } else if(request.kind==='country') {
    const regions=new Intl.DisplayNames([zh?'zh-Hans':'en'],{type:'region'});
    selected.forEach(c=>add(c.country && /^[A-Z]{2}$/.test(c.country)?regions.of(c.country)!:(zh?'地区未知':'Unknown region')));
    const unknown=zh?'地区未知':'Unknown region';
    const known=counts.size-Number(counts.has(unknown));
    answer=(zh?`${first} 年共参加 ${selected.length} 场比赛，有 ${known} 个已知举办国家或地区。`:
      `${selected.length} competition${selected.length===1?'':'s'} in ${first}, across ${known} known host countries or regions. `)+[...counts].map(([k,v])=>k+' '+v).join(zh?'，':', ');
  } else if(request.kind==='difference') {
    const second=competitions.filter(c=>c.start!.startsWith(last+'-')).length, diff=second-selected.length;
    answer=zh?`${first} 年 ${selected.length} 场，${last} 年 ${second} 场。${diff===0?'两年持平，相差 0 场':last+' 年比 '+first+' 年'+(diff>0?'多':'少')+Math.abs(diff)+' 场'}。`:`${first}: ${selected.length} competition${selected.length===1?'':'s'}. ${last}: ${second}. Difference: ${Math.abs(diff)} (${diff===0?'unchanged':diff>0?'more':'fewer'} in ${last}).`;
  } else answer=zh?`${first} 年共参加过 ${selected.length} 场比赛。`:`You attended ${selected.length} WCA competition${selected.length===1?'':'s'} in ${first}.`;
  if(unknownDateCompetitions)answer+=zh?' 另有缺少日期的记录，以上仅含可核实的比赛。':' Records without a start date are excluded.';
  const years=request.pick?[first]:request.years;
  const recent=[...new Set([...(request.recent??[]).filter(y=>!years.includes(y)),...years])].slice(-2);
  const period=[...new Set([...years,...(request.comparePeak ? [request.comparePeak] : [])])].join(', ');
  const basis=request.kind==='dnf'
    ? (zh ? '三阶实际还原中 DNF 的占比，分母为有效还原和 DNF 之和。' : '3×3 DNF rate among successful and DNF attempts.')
    : (zh ? '按开始日期统计有正式成绩的不同比赛，包括仅有 DNF 的参赛记录。' : 'Distinct competitions by start date with official results, including DNF-only participation.');
  return {reply:{answer:answer+' [['+source.id+']]',sources:[{...source,statistics:{basis:period+' / '+basis}}],artifacts:[]},
    scope:{kind:'attendance',subject:wcaId,measure:request.kind,years,recent,activeMonths:request.activeMonths}};
}

/** Only fixed public origins/endpoints. Never forwards cookies or credentials. */
async function executeDataTool(call: Exclude<AssistantToolCall, {tool:'pages'|'navigation'|'analysis_schema'|'analysis_query'|'web_search'|'deliberate'|'lookup_cube_photo'|'my_formula_reviews'}>, lang: 'zh'|'en', read: JsonReader, findPeople = findAssistantPeople,today=new Date().toISOString().slice(0,10),timeZone='UTC',preferOfficialProfile=false, cityQualifier?:NonNullable<ReturnType<typeof accountCityQualifier>>): Promise<ToolResult> {
  if (call.tool === 'person_competitions' && call.view==='latest_win') return readLatestWin(call,lang,read);
  if (call.tool === 'person_countries' && call.location) return attendanceLocationResult(call,call.location,lang,read);
  if (call.tool === 'annual_attendance') return annualAnswer(lang,call.limit);
  if (call.tool === 'competition_round') return roundAnswer(call,lang,read);
  if (call.tool === 'competition_schedule') return readCompetitionSchedule(call, lang, read);
  if (call.tool === 'statistics_metadata') return call.view === 'runtime' ? readStatisticsRuntime(call, lang, read, Date.now, timeZone) : readStatisticsMetadata(call, lang);
  if (call.tool === 'news') return readAssistantNews(call, lang, read, timeZone);
  const label = (zh: string, en: string) => ({ zh, en })[lang];
  const name = (raw: string) => displayCuberName(raw, lang === 'zh');
  // Translation is independent of scores and dates. Start it in the same
  // batch and keep the original competition name if the dictionary fails.
  let compNames: Record<string,string> = {};
  const loadNames = async () => {
    if (lang === 'zh' && !(call.tool==='records' && call.asOf)) {
      compNames = await read(`${stat}/comp_names_zh.json`).catch(() => ({}));
    }
  };
  const compName = (id:string, raw:string, date?:string) => localizeCompName(id,raw,lang === 'zh',{date,resolveNameZh:n=>compNames[n] ?? n});
  const out: ToolResult = { evidence: null, sources: [], artifacts: [] };
  const table = (title: string, columns: string[], rows: string[][], links?: string[], columnKinds?: AssistantTable['columnKinds'], cellLinks?: AssistantTable['cellLinks'], identity?: Pick<AssistantTable,'titleHref'|'personCountries'|'standings'>) => out.artifacts.push({ kind:'table', title, columns, rows, links, ...identity, ...(columnKinds ? {columnKinds} : {}), ...(cellLinks ? {cellLinks} : {}) });
  const freshness = async () => (await read(`${api}/wca/historical-ranks/meta`)).lastImportedAt;
  if (call.tool === 'statistics') {
    const entries=call.id===fourthsId ? [{id:fourthsId,titleEn:'Most 4th places',titleZh:'最多第四名'}] : (await read(stat+'/index.json')).categories.flatMap((c:any)=>c.stats);
    const entry=entries.find((e:any)=>e.id===call.id);
    if (!entry) {
      out.evidence={catalog:entries.map((e:any)=>({id:e.id,titleEn:e.titleEn,titleZh:e.titleZh})),instruction:'Choose a catalog id, then inspect available tables. Never invent a stat id.'};
      return out;
    }
    const data=await read(stat+'/'+entry.id+'.json');
    const tables=publishedStatisticTables(data,lang);
    if(tables.length>1) out.scopeChoices={total:tables.length,titles:tables.slice(0,20).map(t=>t.title)};
    const selected=tables.find(t=>t.key===call.tableKey) ?? (tables.length===1?tables[0]:undefined);
    const offset=call.offset ?? 0;
    const choices=selected?[selected]:tables.slice(offset,offset+60);
    out.sources.push(source('stat:'+entry.id,label(entry.titleZh,entry.titleEn),'/wca/'+entry.id));
    out.evidence={id:entry.id,note:lang==='zh'?data.noteZh:data.note,updated:data.updated ?? null,
      instruction:'Published statistical tables may have their own cutoff. Do not claim live coverage, aggregate truncated rows, or filter a global top list as if it were a complete regional ranking.',
      interpretation: selected ? [
        selected.header.some(h=>h.key==='competitions_per_year') && selected.header.some(h=>h.key==='years') ? 'These are annualized averages over a span of years, NOT counts for each calendar year. If asked for year-by-year counts, explain that this table does not contain that series.' : null,
        call.id==='most_records_at_single_competition' ? 'Each row describes a PERSON at a COMPETITION, not an aggregate across everyone at that competition. Do not claim a competition-wide record from these rows. Preserve tied leaders.' : null,
      ].filter(Boolean) : [],
      selected:selected?{...selected,rows:selected.rows.slice(0,call.limit)}:null,
      totalTables:tables.length,nextOffset:!selected && offset+60<tables.length?offset+60:null,
      metrics:data.metricPanels?.map((p:any)=>({id:p.id,label:lang==='zh'?p.labelZh:p.labelEn})),
      tables:choices.map(t=>({key:t.key,title:t.title,recordScope:t.scope,rows:t.rows.length})),tablesTruncated:!selected && offset+60<tables.length,
      availability:tables.length?'published_rows':'published_file_has_no_rows',
      emptyMeaning:tables.length?undefined:'The published file contains no rows. This may reflect unavailable generation/import; it does not prove nobody achieved the statistic.'};
    if (selected) {
      const rows=selected.rows.slice(0,call.limit);
      out.sources[0].statistics=statistics(label(
        `已发布榜单「${selected.title}」，共 ${selected.rows.length} 行，展示前 ${rows.length} 行。`,
        `Published table “${selected.title}”, showing the first ${rows.length} of ${selected.rows.length} rows.`));
      const note=lang==='zh'?data.noteZh:data.note;
      const annualized=selected.header.some(h=>h.key==='competitions_per_year') && selected.header.some(h=>h.key==='years');
      const personCompetition=call.id==='most_records_at_single_competition';
      out.factualSummary=[
        label(`已列出“${selected.title}”的 ${rows.length} 项查询结果。`,`Showing ${rows.length} results for “${selected.title}”.`),
        typeof note==='string'?note:'',
        annualized?label('本表是多年间的年均比赛数，不是每个日历年的比赛数量。','These are annualized averages, not counts for each calendar year.'):'',
        personCompetition?label('每行对应一名选手在一场比赛的结果，不代表整场比赛的总量。','Each row describes one person at one competition, not a competition-wide total.'):'',
        selected.scope && selected.header.some(h=>h.key==='days')?label('表中未提供每条纪录当前是否仍有效的状态，不能仅据保持天数判断其已经被打破。','This table does not provide each record’s current status; its duration alone does not establish that it has been broken.'):'',
      ].filter(Boolean).join(' ');
      const width=Math.max(selected.header.length,...rows.map(row=>row.length));
      const columns=Array.from({length:width},(_,i)=>{
        const header=selected.header[i];
        if (header) {
          const heading = lang === 'zh' ? header.labelZh ?? header.label : header.label;
          if (heading) return heading;
          if (header.key === 'person') return label('选手','Competitor');
          if (header.key === '4th_places') return label('第四名次数','Fourth-place finishes');
          if (header.key) return header.key;
        }
        // Some legacy published tables omit the competition heading while retaining
        // its cells. Preserve the data and label it only from explicit WCA links.
        return rows.every(row=>typeof row[i]==='string' && /\]\(https:\/\/www\.worldcubeassociation\.org\/competitions\//.test(row[i] as string)) ? label('比赛','Competition') : label('补充信息','Additional information');
      });
      table(selected.title,columns,rows.map(row=>Array.from({length:width},(_,column)=>{
      const value=row[column];
      // Text transport for the same published solves-cell contract used by WcaStatView.
      const raw=value && typeof value==='object' && '_type' in value && value._type==='solves' && 'csv' in value ? value.csv : value;
      if (raw && typeof raw==='object' && '_type' in raw && raw._type==='competition-itinerary' && 'competitions' in raw && Array.isArray(raw.competitions)) {
        return raw.competitions.map(c=>`${formatDateRangeIso(c.startDate,c.endDate)} [${c.name}](https://www.worldcubeassociation.org/competitions/${c.id})`).join(' ');
      }
      const published=(Array.isArray(raw)?raw.join(', '):String(raw ?? '')).replace(/<br\s*\/?>/gi,' ');
      const parts=assistantEntityParts(published);
      if (parts.length>1) return published;
      const text=published.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1');
      return selected.header[column]?.key==='person' ? name(text) : text;
      })),undefined,undefined,rows.map(row=>Array.from({length:width},(_,i)=>{
        const value = row[i];
        const link = typeof value === 'string' && /^\s*\[[^\]]+\]\(https:\/\/www\.worldcubeassociation\.org\/(persons|competitions)\/([A-Za-z0-9_-]+)\/?\)\s*$/.exec(value);
        return link ? '/wca/'+(link[1]==='persons'?'persons':'comp')+'/'+link[2] : null;
      })));
    }
  } else if (call.tool === 'records') {
    const [data] = await Promise.all([
      read(`${stat}/records/history/${call.region === 'world' ? 'world' : `country/${call.region}`}.json`),
      loadNames(),
    ]);
    if (call.asOf && (!isValidIsoDate(data.updated) || data.updated<call.asOf || !Array.isArray(data.rows) || !data.rows.length)) throw new Error('Record history does not cover cutoff');
    const rows = selectCurrentRecords((data.rows as WcaRecordRow[]).filter(r => r.e === call.event
      && (!call.asOf || r.d<=call.asOf) && (!call.metric || r.t===(call.metric==='single'?'s':'a'))));
    out.recordHolders = rows;
    const href = `/wca/results?tab=records&rshow=${call.asOf?'history':'current'}&rregion=${call.region}&revent=${call.event}`;
    const formatted = rows.map(r => [r.t === 's' ? label('单次','Single') : label('平均','Average'), formatWcaResult(r.v, r.e, r.t === 's' ? 'single' : 'average'), name(r.pn), r.p, compName(r.c,r.cn,r.d), r.d]);
    out.evidence = { updated: data.updated, event:call.event, region:call.region, ...(call.asOf && {asOf:call.asOf}), columns:['type','result','person','wcaId','competition','date'], rows:formatted };
    out.sources.push(source(`records:${call.region}:${call.event}`, label('WCA 纪录','WCA records'), href, statistics([
      ({zh:EVENT_DISPLAY_ZH,en:EVENT_DISPLAY_EN})[lang][call.event], call.region==='world' ? label('世界纪录','World records') : call.region,
      call.metric==='single' ? label('单次','Single') : call.metric==='average' ? label('平均','Average') : label('单次和平均','Single and average'),
      call.asOf && label('比赛开始日期截至 '+call.asOf,'Competition start dates through '+call.asOf),
    ].filter(Boolean).join(' / '), data.updated)));
    if (call.asOf) {
      const eventName=({zh:EVENT_DISPLAY_ZH,en:EVENT_DISPLAY_EN})[lang][call.event];
      const region=call.region==='world' ? label('世界','world') : call.region;
      const ref=' [['+out.sources[0].id+']]';
      const values=formatted.map(([kind,value,person,,competition,date])=>label(
        `${kind}：${value}${/^\d+\.\d+$/.test(value) && call.event!=='333fm' ? ' 秒' : ''}，${person}，${competition}（${date}）。`,
        `${kind}: ${value}, ${person}, ${competition} (${date}).`)+ref);
      for (const [type,zh,en] of [['s','单次','single'],['a','平均','average']] as const) {
        if ((!call.metric || call.metric===en) && !rows.some(row=>row.t===type)) values.push(label('截至该日，历史数据中尚无'+zh+'纪录。','No '+en+' record appears by this date.')+ref);
      }
      out.factualSummary=[label(`截至 ${call.asOf}，${eventName}${region}纪录（按比赛开始日期统计）：`,
        `As of ${call.asOf}, ${eventName} ${region} records by competition start date:`),...values].join('\n');
    }
    table(call.asOf ? label('截至 '+call.asOf+' 的纪录','Records as of '+call.asOf) : label('当前纪录','Current records'), [label('类型','Type'),label('成绩','Result'),label('选手','Person'),'WCA ID',label('比赛','Competition'),label('日期','Date')], formatted,undefined,['text','text','text','text','text','date'],rows.map(r=>[null,null,`/wca/persons/${r.p}`,null,`/wca/comp/${r.c}`,null]),{personCountries:rows.map(r=>r.pc || null)});
  } else if (call.tool === 'find_person') {
    const rows = await findPeople(call.query);
    out.evidence = rows;
    out.sources = rows.map(r => source(`person:${r.wcaId}`, name(r.name), `/wca/persons/${r.wcaId}`));
    if (rows.length > 1) table(label('匹配的 WCA 选手','Matching WCA competitors'),
      [label('选手','Person'),'WCA ID',label('国家或地区','Country or region')],
      rows.map(r => [name(r.name),r.wcaId,r.country]),rows.map(r => `/wca/persons/${r.wcaId}`),['text','text','country']);
  } else if (call.tool === 'person_competitions') {
    const [page, metadata] = await Promise.all([publicPersonResults(read,call.wcaId), freshness().catch(()=>undefined), call.view==='latest' && loadNames()]);
    const {data}=page;
    const updated=page.official?undefined:metadata;
    const personHref=page.official?'https://www.worldcubeassociation.org/persons/'+call.wcaId:'/wca/persons/'+call.wcaId;
    const title = name(data.profile.person.name);
    // Results contain multiple events/rounds per competition. Count each ID
    // once, including DNF results; unrelated competition metadata is not attendance.
    const {competitions,unknownDateCompetitions} = selectAttendance(data,call);
    if (call.view === 'latest') {
      const sourceId = `person-latest-competition:${call.wcaId}:${call.event ?? 'all'}:${call.from ?? 'all'}:${call.to ?? 'all'}`;
      out.sources.push(source(sourceId, title, personHref, statistics([
        title, call.event && ({zh:EVENT_DISPLAY_ZH,en:EVENT_DISPLAY_EN})[lang][call.event], attendancePeriod(call.from,call.to,lang),
        label('按开始日期取最近有正式成绩的比赛，同日并列','Latest start date among competitions with official results, retaining same-day ties'),
      ].filter(Boolean).join(' / '), updated)));
      const latestDate = competitions.map(comp => comp.start!).sort().at(-1);
      const latestIds = new Set(competitions.filter(comp => comp.start === latestDate).map(comp => comp.id));
      const latest = data.comps.filter((comp: any) => latestIds.has(comp.id))
        .map((comp: any) => ({ id: comp.id, name: compName(comp.id, comp.name ?? comp.id, comp.start_date), start: comp.start_date }));
      out.evidence = { updated, wcaId: call.wcaId, latest, unknownDateCompetitions,
        basis: 'Most recent competition start date among result-bearing competitions in published WCA results. Preserve ties and the import cutoff. Missing dates may affect order. Registration is not attendance.' };
      if (latest.length) {
        for (const comp of latest) out.sources.push(source(`comp:${comp.id}`, comp.name, `/wca/comp/${comp.id}`));
        table(label('最近有正式成绩的比赛', 'Most recent competitions with official results'), [label('比赛','Competition'), label('开始日期','Start date')],
          latest.map((comp: {name: string; start: string}) => [comp.name, comp.start]), latest.map((comp: {id: string}) => `/wca/comp/${comp.id}`));
      }
      return out;
    }
    const years = new Map<string,number>();
    const count = competitions.length;
    if (call.groupBy==='year') for (const comp of competitions) {
      const year = comp.start!.slice(0,4); years.set(year,(years.get(year) ?? 0)+1);
    }
    const byYear = [...years].sort(([a],[b])=>a.localeCompare(b)).map(([year,competitions])=>({year,competitions}));
    out.evidence = {updated,wcaId:call.wcaId,name:title,event:call.event,from:call.from,to:call.to,count,...(call.groupBy==='year'?{byYear}:{}),unknownDateCompetitions,
      basis:'Distinct competition IDs with imported official results, grouped/filtered by competition start date. DNF participation is included. Not a count of rounds, events, registrations or an annualized average. Missing years have zero imported competitions only when unknownDateCompetitions is zero. Coverage ends at the import timestamp, not today.'};
    const period = attendancePeriod(call.from,call.to,lang) || label('全部年份','all years');
    const scope = period + (call.event ? ` ${({zh:EVENT_DISPLAY_ZH,en:EVENT_DISPLAY_EN})[lang][call.event]}` : '');
    out.sources.push(source(`person-competitions:${call.wcaId}:${call.from ?? 'all'}:${call.to ?? 'all'}${call.event?':'+call.event:''}${call.groupBy?':'+call.groupBy:''}`,title,personHref,
      statistics([title, scope, label('按比赛开始日期、比赛 ID 去重，包含有 DNF 成绩的参赛记录','Distinct competitions by start date, including DNF participation')].filter(Boolean).join(' / '), updated)));
    out.factualSummary = (call.from && call.from>today
      ? label(`${period} 尚未发生，当前没有该期间的正式比赛成绩，无法提供未来的确切成绩。`,`The period ${period} is in the future. Official results do not exist yet, so exact future results are unavailable.`)
      : label(`${title}在 ${scope} 参加过 ${count} 场比赛，以比赛开始日期计。`,`${title} competed in ${count} competitions (${scope}), counted by competition start date.`))
      + (unknownDateCompetitions ? label(`另有 ${unknownDateCompetitions} 场比赛缺少有效日期，未计入，以上数量可能不完整。`,` ${unknownDateCompetitions} competitions lack valid dates and are excluded; this count may be incomplete.`) : '');
    if (call.groupBy==='year' && byYear.length) table(label('按年参赛数','Competitions by year'),[label('年份','Year'),label('比赛数','Competitions')],byYear.map(row=>[row.year,String(row.competitions)]));
  } else if (call.tool === 'person_countries') {
    const [data, updated] = await Promise.all([read(url(`${api}/wca/person-page`, {wcaId:call.wcaId})), freshness()]);
    const title = name(data.profile.person.name);
    // Count competition locations from actual result-bearing competitions,
    // never the person's nationality or a truncated global traveler ranking.
    const {competitions,unknownDateCompetitions} = selectAttendance(data,call);
    const counts = new Map<string,number>();
    let unknownCompetitions = 0;
    for (const {country} of competitions) {
      if (!country || !/^[A-Z]{2}$/.test(country)) { unknownCompetitions++; continue; }
      counts.set(country,(counts.get(country) ?? 0)+1);
    }
    const regions = new Intl.DisplayNames([lang === 'zh' ? 'zh-Hans' : 'en'],{type:'region'});
    const countries = [...counts].sort(([a],[b])=>a.localeCompare(b)).map(([iso2,competitions])=>({iso2,name:regions.of(iso2) ?? iso2,competitions}));
    out.evidence = {updated,wcaId:call.wcaId,name:title,event:call.event,from:call.from,to:call.to,countries,unknownCompetitions,unknownDateCompetitions:call.from || call.to ? unknownDateCompetitions : 0,basis:'Competition host country/region, distinct competitions with official results including DNF, filtered by event and competition start date before counting; not nationality or travel without competing. Coverage ends at the import timestamp.'};
    table(label('参赛国家和地区','Countries and regions competed in'),[label('国家或地区','Country or region'),label('比赛数','Competitions')],countries.map(c=>[c.name,String(c.competitions)]));
    const period = attendancePeriod(call.from,call.to,lang);
    const scope = [period,call.event?({zh:EVENT_DISPLAY_ZH,en:EVENT_DISPLAY_EN})[lang][call.event]:''].filter(Boolean).join(' ');
    out.sources.push(source(call.event || call.from || call.to ? `person-countries:${call.wcaId}:${call.from ?? 'all'}:${call.to ?? 'all'}:${call.event ?? 'all'}` : `person:${call.wcaId}`,title,`/wca/persons/${call.wcaId}`,
      statistics([title, scope, label('按比赛开始日期筛选有成绩的比赛，以举办地统计国家和地区','Result-bearing competitions by start date, grouped by host country or region')].filter(Boolean).join(' / '), updated)));
    out.factualSummary = (call.from && call.from>today
      ? label(`${period} 尚未发生，当前没有该期间的正式比赛成绩。`,`The period ${period} is in the future; official results do not exist yet.`)
      : label(`${title}${scope?`（${scope}）`:''}在 ${countries.length} 个国家或地区参赛。以比赛举办地计算。`,`${title} competed in ${countries.length} countries or regions${scope?` (${scope})`:''}. Locations refer to competition hosts.`))
      + ((call.from || call.to) && unknownDateCompetitions ? label(`另有 ${unknownDateCompetitions} 场比赛缺少有效日期，未计入，以上范围可能不完整。`,` ${unknownDateCompetitions} competitions lack valid dates and are excluded; coverage may be incomplete.`) : '')
      + (unknownCompetitions ? label(`另有 ${unknownCompetitions} 场比赛缺少有效举办地，未计入。`,` ${unknownCompetitions} competitions lack a valid host location and are excluded.`) : '');
  } else if (call.tool === 'person' && call.section) {
    const {section,wcaId,event,metric}=call;
    const path=personDataPath(section,wcaId,{event});
    const input:unknown=await read('https://api.cuberoot.me'+path);
    const tables=presentPersonSection(section,input,{kind:'person-data',wcaId,keys:[section],
      events:event==='all'?[]:[event],metric,interval:'month',worlds:false,cancelled:false,streak:false},lang);
    const nonempty=tables.filter(t=>t.rows.length);
    out.artifacts.push(...nonempty);
    out.sources.push(source('person:'+wcaId+':'+section,tables[0]?.title??section,section==='peers'?miscHref(wcaId):'/wca/persons/'+wcaId));
    out.evidence={...call,tables:nonempty.map(t=>({columns:t.columns,rows:t.rows.slice(0,20),totalRows:t.rows.length})),
      note:'The page supplies these values. Do not aggregate a truncated table. Empty or missing records are not zeros.'};
  } else if (call.tool === 'person') {
    const officialUrl='https://www.worldcubeassociation.org/api/v0/persons/'+call.wcaId;
    const official=preferOfficialProfile && !call.progress ? await read(officialUrl).catch(()=>undefined) : undefined;
    const verified=official?.person?.wca_id===call.wcaId && typeof official.person.name==='string' && official.personal_records && typeof official.personal_records==='object';
    const [page, metadata] = verified ? [{data:{profile:official},official:true},undefined] : await Promise.all([
      call.progress && call.event!=='all' ? publicPersonResults(read,call.wcaId,call.event)
        : read(url(`${api}/wca/person-page`, {wcaId:call.wcaId})).then(data=>({data,official:false})),
      freshness().catch(()=>undefined),call.progress && loadNames()]);
    const data=page.data;
    const updated=page.official?undefined:metadata;
    const profile = data.profile;
    const title = name(profile.person.name);
    if (call.view === 'profile') {
      out.evidence = {updated,wcaId:call.wcaId,name:title,country:profile.person.country_iso2,competitionCount:profile.competition_count,medals:profile.medals,historicalRecordBreaks:profile.records};
      out.sources.push(source(`person:${call.wcaId}`,title,`/wca/persons/${call.wcaId}`));
      return out;
    }
    const region = call.rankRegion ?? 'world';
    const country = profile.person.country_iso2 ?? profile.person.country?.iso2;
    const national = region !== 'world';
    const rankField = national ? 'country_rank' : 'world_rank';
    const rankLabel = national
      ? (region === 'national' ? label('全国排名','National rank') : label(new Intl.DisplayNames(['zh'], {type:'region'}).of(region) + '排名', 'Rank in ' + new Intl.DisplayNames(['en'], {type:'region'}).of(region)))
      : label('世界排名','World rank');
    if (national && region !== 'national' && country !== region) {
      out.factualSummary = label(`选手档案未列出${title}的${rankLabel}。国内名次按选手代表的国家或地区统计。`, `The profile does not list a rank in ${region} for ${title}. National ranks are for the country or region represented.`);
      out.evidence = {wcaId:call.wcaId,country,requestedRegion:region,rankAvailable:false};
      out.sources.push(source(`person:${call.wcaId}:rank:${region}`,title,`/wca/persons/${call.wcaId}`));
      return out;
    }
    const eventOrder: readonly string[] = WCA_EVENT_ORDER;
    const personal = Object.entries(profile.personal_records ?? {}).sort(([a],[b])=>eventOrder.indexOf(a)-eventOrder.indexOf(b)).map(([eventId, v]: [string,any]) => ({ event:eventId, single:formatWcaResult(v.single?.best ?? 0,eventId,'single'), average:formatWcaResult(v.average?.best ?? 0,eventId,'average'), singleRank:v.single?.[rankField], averageRank:v.average?.[rankField] }));
    const selected = personal.filter(r=>call.event==='all' || r.event===call.event);
    const metrics = call.metric ? [call.metric] : ['single','average'] as const;
    const rankings = call.rankings !== false;
    const records = selected.map(record=>({event:record.event,...Object.fromEntries(metrics.flatMap(metric=>[
      [metric,call.metric && !(profile.personal_records[record.event]?.[metric]?.best>0) ? null : record[metric]],
      ...(rankings ? [[metric+'Rank',record[metric==='single'?'singleRank':'averageRank']]] : []),
    ]))}));
    const eventLabels = lang === 'zh' ? EVENT_DISPLAY_ZH : EVENT_DISPLAY_EN;
    const eventNames = Object.fromEntries(selected.map(row => [row.event, eventLabels[row.event] ?? row.event]));
    out.evidence = { updated, wcaId:call.wcaId, name:title, event:call.event, ...(call.event === 'all' ? {eventNames} : {}), ...(call.metric ? {metric:call.metric} : {country:profile.person.country_iso2,competitionCount:profile.competition_count,medals:profile.medals,historicalRecordBreaks:profile.records}), ...(rankings ? {rankScope:region,rankField,...(national ? {country} : {})} : {}), personalRecords:records };
    const href = page.official && call.progress ? 'https://www.worldcubeassociation.org/persons/'+call.wcaId : `/wca/persons/${call.wcaId}`;
    if (verified) out.sources.push(source('wca-profile:'+call.wcaId,'WCA '+title,'https://www.worldcubeassociation.org/persons/'+call.wcaId));
    const sourceId = national ? `person:${call.wcaId}:${call.event}:${call.metric ?? 'both'}:rank:${region}` : call.metric || !rankings ? `person:${call.wcaId}:${call.event}:${call.metric ?? 'both'}:${rankings?'ranks':'no-ranks'}:${call.progress?'progress':'current'}` : `person:${call.wcaId}`;
    const metricName = call.metric==='single' ? label('单次','single') : label('平均','average');
    const eventName = call.event==='all' ? label('全部项目','all events') : ({zh:EVENT_DISPLAY_ZH,en:EVENT_DISPLAY_EN})[lang][call.event];
    // A scalar's citation must still distinguish people/events when several
    // values are requested together; the value itself stays concise.
    out.sources.push(source(sourceId, call.metric ? `${title} ${eventName} ${metricName}` : title, href, statistics(
      [title, eventName, call.metric ? metricName : label('单次和平均','Single and average'),
        rankings ? rankLabel : '',
        call.progress ? label('按比赛开始日期记录刷新个人最佳的轮次','Personal best improvements by competition start date') : label('已公布的个人最佳成绩','Published personal bests')].filter(Boolean).join(' / '), updated)));
    const standings: AssistantTable['standings'] = {initial:national?'country':'world', ranks:{}};
    if (rankings && selected.length===1 && call.event!=='all') {
      for (const metric of metrics) {
        const pb=profile.personal_records[selected[0].event]?.[metric];
        if (!pb || !(pb.best>0)) continue;
        const ranks: NonNullable<typeof standings.ranks.single>={};
        for (const scope of ['world','continent','country'] as const) {
          const value=pb[scope+'_rank'];
          if (Number.isSafeInteger(value) && value>0) ranks[scope]=value;
        }
        if (Object.keys(ranks).length) standings.ranks[metric]=ranks;
      }
    }
    if (call.metric && !rankings && !call.progress && call.event!=='all') {
      const raw = profile.personal_records?.[call.event]?.[call.metric]?.best;
      const formatted = raw>0 ? formatWcaResult(raw,call.event,call.metric) + (call.event==='333fm' ? label(' 步',' moves') : !['333mbf','333mbo'].includes(call.event) && raw<6000 ? label(' 秒',' seconds') : '') : '';
      out.factualSummary = raw>0
        ? formatted
        : label(`${title}没有已导入的${eventName}有效${metricName}成绩。`,`${title} has no imported valid ${eventName} ${metricName} result.`);
    } else table(title, [label('项目','Event'),...metrics.flatMap(metric=>[metric==='single'?label('单次','Single'):label('平均','Average'),...(rankings?[rankLabel]:[])])], records.map(record=>[eventNames[record.event],...metrics.flatMap(metric=>[String((record as Record<string,unknown>)[metric] ?? '—'),...(rankings?[String((record as Record<string,unknown>)[metric+'Rank'] ?? '—')]:[])])]),undefined,undefined,undefined,{titleHref:'/wca/persons/'+call.wcaId,...(Object.keys(standings.ranks).length ? {standings} : {})});
    if(call.event==='all') out.factualSummary=label(`已列出${title}全部 ${selected.length} 个有成绩项目的官方个人最佳成绩。`,`Showing ${title}'s official personal bests for all ${selected.length} events with results.`);
    if (call.rankRegion && rankings) {
      out.factualSummary = selected.length
        ? verified ? label(`${title}的${rankLabel}见表，数据来自 WCA 选手档案。`, `${title} ${rankLabel}, from the WCA competitor profile.`) : label(`${title}的${rankLabel}见表，按最近导入的 WCA 个人最佳成绩统计。空缺表示没有对应名次。`, `${title} ${rankLabel}, based on the latest imported WCA personal bests. A dash means no rank is available.`)
        : label(`${title}没有该项目已导入的正式成绩。`, `No official result is available for ${title} in this event.`);
    }
    if (region==='world' && rankings && call.rankRegion && !call.metric && !call.progress && call.event!=='all' && selected.length===1) {
      const record = selected[0];
      const results = metrics.map(metric => {
        const labelMetric = metric==='single' ? label('单次','single') : label('平均','average');
        if (!(profile.personal_records[record.event]?.[metric]?.best>0)) return label(labelMetric+'暂无有效成绩',labelMetric+': no published result');
        const value = record[metric];
        const rank = metric==='single' ? record.singleRank : record.averageRank;
        const standing = rank>0 ? label('世界第 '+rank+' 名','world rank '+rank) : label('暂无世界排名','world rank unavailable');
        return label(labelMetric+' '+value+'（'+standing+'）',labelMetric+' '+value+' ('+standing+')');
      });
      out.factualSummary = label(eventName+'个人最佳成绩：'+results.join('，')+'。',eventName+' personal bests: '+results.join(', ')+'.');
    }
    if (call.progress && call.event!=='all') {
      const dates = new Map<string,string>(data.comps.map((c:any)=>[c.id,c.start_date]));
      const competitions = new Map<string,any>(data.comps.map((c:any)=>[c.id,c]));
      const results = data.results.filter((r:any)=>r.event_id===call.event).sort((a:any,b:any)=>(dates.get(a.competition_id) ?? '').localeCompare(dates.get(b.competition_id) ?? '') || a.competition_id.localeCompare(b.competition_id) || roundChronologicalOrder(a.round_type_id)-roundChronologicalOrder(b.round_type_id));
      const flags = personalRecordFlags(results as Array<{event_id:string;best:number;average:number}>);
      for (const metric of metrics) {
        const points = results.flatMap((r:any)=>{
          const value = metric === 'single' ? r.best : r.average;
          const date = dates.get(r.competition_id);
          if (!date || !(metric==='single' ? flags.get(r)?.bestIsPb : flags.get(r)?.averageIsPb)) return [];
          const competition=competitions.get(r.competition_id);
          return [{date,value,label:formatWcaResult(value,call.event,metric),person:title,
            competition:compName(r.competition_id,competition?.name ?? r.competition_id,date),
            compId:r.competition_id,round:r.round_type_id}];
        });
        if (points.length) out.artifacts.push({kind:'progress',title:`${title} ${metric === 'single' ? label('单次','Single') : label('平均','Average')}`,event:call.event,metric,points});
      }
      out.evidence = {...out.evidence as object, progress:out.artifacts.filter(a=>a.kind==='progress').map(a=>({title:a.title,metric:a.metric,recordPoints:a.points.length,improvementsAfterFirst:Math.max(0,a.points.length-1),first:a.points[0],current:a.points.at(-1),recent:a.points.slice(-5)})), progressionBasis:'Strict round-best PR. Dates are competition start dates, not necessarily the date the solve occurred. Same-day competition order is unknown. The first point is the first valid round result, not the final PR at the end of the first competition. PR points alone do not establish consistency or stability.'};
    }
  } else if (call.tool === 'rankings') {
    const [data] = await Promise.all([
      read(url(`${api}/wca/historical-ranks`, {event:call.event,type:call.type,country:call.country,year:call.year ?? new Date().getUTCFullYear(),size:call.limit,page:1,includeVersion:1})),
      loadNames(),
    ]);
    const updated = 'lastImportedAt' in data ? data.lastImportedAt : await freshness();
    const rows = data.rows.map((r:any)=>[String(r.rank),name(r.name),r.wcaId,formatWcaResult(r.value,call.event,call.type),r.iso2,compName(r.compId,r.compName,r.compDate),r.compDate]);
    const year=call.year ?? new Date().getUTCFullYear();
    out.evidence={updated,...call,year,timeBasis:{kind:'cumulative_snapshot',through:`${year}-12-31`,coverageThrough:updated,
      rowDate:'Date of the competition where this personal best was achieved, NOT the ranking snapshot date.',
      instruction:'Include personal bests achieved in earlier years. This is the cumulative ranking through year end (or latest import for the current year), not a list of results achieved during that year. Do not discard an earlier result or call it out-of-period. For results achieved within a date interval use analysis_query instead.'},total:data.total,columns:['rank','person','wcaId','result','country','competition','date'],rows};
    out.sources.push(source('rankings',label('WCA 排名','WCA rankings'),'/wca/results',statistics([
      ({zh:EVENT_DISPLAY_ZH,en:EVENT_DISPLAY_EN})[lang][call.event],call.country || label('全球','Worldwide'),
      call.type==='single' ? label('单次','Single') : label('平均','Average'),
      label(`截至 ${year} 年末的累计个人最佳排名，覆盖至最近导入的数据`,`Cumulative personal bests through year-end ${year}, limited to the latest import`),
    ].join(' / '), updated)));
    const hasVenue = data.rows.some((r:any)=>r.compCity);
    const displayRows = hasVenue ? rows.map((row:string[],i:number)=>[...row,competitionPlace(data.rows[i].compCity || '',data.rows[i].compCountry || '',lang)]) : rows;
    table(label('排名','Rankings'),[label('名次','Rank'),label('选手','Person'),'WCA ID',label('成绩','Result'),label('代表国家或地区','Representing'),label('比赛','Competition'),label('日期','Date'),...(hasVenue ? [label('举办地','Venue city')] : [])],displayRows,undefined,['text','text','text','text','country','text','date',...(hasVenue ? ['text' as const] : [])],data.rows.map((r:any)=>[null,`/wca/persons/${r.wcaId}`,`/wca/persons/${r.wcaId}`,null,null,r.compId ? `/wca/comp/${r.compId}` : null,null]));
  } else if (call.tool === 'competitions') {
    // WC editions use canonical WCA IDs even when their names change. An
    // explicit edition is historical discovery, not an upcoming-only query.
    const worldQuery=/^(?:wc|世锦赛|世界(?:魔方)?锦标赛|(?:rubik'?s?\s+)?(?:wca\s+)?world\s+(?:cube\s+|rubik'?s?\s+cube\s+)?championships?)(?:\s*(?:19|20)\d{2})*$/i.test(call.query.trim());
    const years:string[]=worldQuery ? call.query.match(/(?:19|20)\d{2}/g) ?? [] : [];
    const upcomingOnly=call.upcoming && years.length===0 && !(call.from && call.from<today) && !(call.to && call.to<today);
    const [upcoming,countries,past]=await Promise.all([
      read(`${stat}/all_upcoming_comps.json`),
      call.continent ? read('https://www.worldcubeassociation.org/api/v0/countries') : undefined,
      upcomingOnly ? undefined : read(`${stat}/all_past_comps.json`),
      loadNames(),
    ]);
    const continentId=call.continent && '_'+CONTINENT_NAMES[call.continent].en;
    const hostCountries=continentId ? new Set((countries as Array<{iso2:string;continent_id:string}>)
      .filter(country=>country.continent_id===continentId).map(country=>country.iso2)) : undefined;
    if (hostCountries?.size===0 && upcoming.length) throw new Error('WCA host continent unavailable');
    const all = upcomingOnly ? upcoming : mergeCompetitionIndexes(past,upcoming);
    const q=call.query.toLocaleLowerCase().replace(/\s/g,'');
    const cityKey = (value: string) => value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, '').replace(/市$/, '');
    const city = call.city && cityKey(call.city);
    let ambiguousCities=0;
    const matchesCity = (host: unknown, country: string, cityZh?:string) => {
      if (!city) return true;
      if (typeof host !== 'string') return false;
      const municipality = host.split(/[,，]/, 1)[0];
      const matched=[host, municipality, localizeCity(municipality, true, country)].some(name => cityKey(name) === city);
      if(!cityQualifier)return matched;
      const chinese=cityQualifier.cityZh.replace(/市$/, '');
      if(municipality.includes(chinese))return true;
      if(!matched)return false;
      const parts=host.split(/[,，]/).slice(1);
      if(parts.length)return parts.some(part=>cityKey(part.replace(/(?:省| province)$/i,''))===cityKey(cityQualifier.province)
        ||cityKey(part.replace(/省$/,''))===cityKey(cityQualifier.provinceZh.replace(/省$/,'')));
      if(cityZh?.includes(chinese))return true;
      ambiguousCities++;
      return false;
    };
    const localizedQuery = lang === 'zh' && /[\u3400-\u9fff]/.test(q);
    const checkedAt=Date.now();
    const registrationPriority=(c:{registration_open?:string;registration_close?:string;registered?:number;competitor_limit?:number})=>{
      if (!(Date.parse(c.registration_open ?? '')<=checkedAt && checkedAt<Date.parse(c.registration_close ?? ''))) return 2;
      return c.competitor_limit && c.competitor_limit>0 && c.registered!==undefined && c.registered>=c.competitor_limit ? 1 : 0;
    };
    let unknownEvents=0;
    const matches=all.filter((c:any)=>(!hostCountries || hostCountries.has(c.country)) && (!upcomingOnly || c.end_date >= today) && (!call.from || c.end_date>=call.from) && (!call.to || c.start_date<=call.to) && (!call.country || c.country===call.country)
      && matchesCity(c.city,c.country,c.city_zh)
      && (worldQuery ? /^WC(?:19|20)\d{2}$/.test(c.id) && (!years.length || years.includes(c.id.slice(2))) : !q || `${c.id} ${c.name} ${c.city}`.toLocaleLowerCase().replace(/\s/g,'').includes(q)
      || (localizedQuery && compName(c.id,c.name,c.start_date).replace(/\s/g,'').includes(q))))
      .filter((c:{events?:string[]})=>{
        if(!call.requiredEvents?.length)return true;
        if(!c.events?.length||!Array.isArray(c.events)){unknownEvents++;return false;}
        const available=new Set(c.events.map(id=>toWcaEventId(id)));
        return call.requiredEvents.every(id=>available.has(id));
      })
      .sort((a:any,b:any)=>(upcomingOnly && call.preferRegistrationWindow ? registrationPriority(a)-registrationPriority(b) : 0)
        || (upcomingOnly ? a.start_date.localeCompare(b.start_date) : b.start_date.localeCompare(a.start_date)));
    const rows=matches.slice(0,call.limit);
    out.evidence={...call,...(call.requiredEvents?.length?{unknownEvents}:{}),...(ambiguousCities?{ambiguousCities}:{}),total:matches.length,returnedRows:rows.length,truncated:rows.length<matches.length,
      coverage:'Matching competitions in the imported site catalogs, filtered before the output limit. total is the full matched catalog count; returnedRows is only the displayed list length. Do not report returnedRows as the total when truncated. This is schedule metadata, not published results or champions, and does not establish that a competition has results. Catalog coverage is not a live exhaustive WCA check. Date filters use competition date overlap, not individual round or solve dates.',
      competitions:rows.map((c:any)=>({...c,name:compName(c.id,c.name,c.start_date)}))};
    const scheduleScope = [upcomingOnly ? label('已收录的近期赛程','Indexed upcoming schedules') : label('已收录的赛程','Indexed schedules'),
      call.continent && CONTINENT_NAMES[call.continent][lang], call.country, call.city, call.query,
      call.from && call.to ? label(`与 ${call.from} 至 ${call.to} 有重叠的赛期`,`Schedules overlapping ${call.from} to ${call.to}`)
        : call.from ? label('结束日期不早于 '+call.from,'Ending on or after '+call.from)
        : call.to && label('开始日期不晚于 '+call.to,'Starting on or before '+call.to),
      label(`匹配 ${matches.length} 场，列出 ${rows.length} 场`,`${matches.length} matches, ${rows.length} listed`)].filter(Boolean).join(' / ');
    out.sources=rows.map((c:any)=>source(`comp:${c.id}`,compName(c.id,c.name,c.start_date),`/wca/comp/${c.id}`,statistics(scheduleScope)));
    const title = matches.length > rows.length
      ? label(`比赛（共 ${matches.length} 场，列出前 ${rows.length} 场）`, `Competitions (first ${rows.length} of ${matches.length})`)
      : label('比赛','Competitions');
    out.artifacts.push(presentCompetitionTable({
      kind:'table', title:call.continent ? title+' '+CONTINENT_NAMES[call.continent][lang] : title, columns:[label('比赛','Competition'),label('城市','City'),label('国家或地区','Country or region'),label('日期','Dates')],
      columnKinds:['text','text','country','date'], links:out.sources.map(source=>source.href),
      rows:rows.map((c:any)=>[compName(c.id,c.name,c.start_date), cityQualifier && lang==='zh'?cityQualifier.provinceZh+cityQualifier.cityZh:competitionPlace(c.city || '',c.country || '',lang,c.city_zh), c.country, formatDateRangeIso(c.start_date,c.end_date)]),
    }, lang));
  } else if (call.tool === 'scrambles') {
    const all=await read(url(`${api}/wca/scrambles`,{compId:call.compId}));
    const rows=all.filter((r:any)=>r.event_id===call.event && r.round_type_id===call.round).slice(0,40);
    out.evidence={...call,rows};
    out.sources.push(source(`scrambles:${call.compId}`,label('官方比赛打乱','Official scrambles'),`/wca/comp/${call.compId}`));
    table(label('官方打乱','Official scrambles'),[label('组','Group'),label('序号','Number'),label('备打','Extra'),label('打乱','Scramble')],rows.map((r:any)=>[String(r.group_id),String(r.scramble_num),r.is_extra ? label('是','Yes') : '',r.scramble]));
  } else if (call.tool === 'recons') {
    const data=await read(url(`${api}/recon/list`,{wcaId:call.wcaId,comp:call.compId}));
    const rows=(Array.isArray(data)?data:data.rows ?? data.recons ?? []).filter((r:any)=>(!call.compId || r.compWcaId===call.compId) && (!call.wcaId || r.personId===call.wcaId) && (!call.event || r.event===call.event || (call.event==='333' && r.event==='3x3')) && (call.value===undefined || Number(r.value)===call.value || Number(r.rawTime)===call.value)).slice(0,call.limit);
    out.evidence=rows.map((r:any)=>({id:r.id,person:r.person,personId:r.personId,event:r.event,value:r.value,rawTime:r.rawTime,comp:r.comp,compWcaId:r.compWcaId,official:r.official,recordType:r.recordType,regionalSingleRecord:r.regionalSingleRecord,date:r.date,stm:r.stm,tps:r.tps,method:r.method}));
    out.sources=rows.map((r:any)=>source(`recon:${r.id}`,`${name(r.person)} ${r.value ?? r.rawTime ?? '—'}`,`/recon/${r.id}`));
    out.factualSummary=label(`已列出 ${rows.length} 条公开复盘。比赛或练习场景以表格中的原始记录为准。`,`Showing ${rows.length} public reconstructions. Competition or practice settings follow the original records in the table.`);
    table(label('公开复盘','Public reconstructions'),[label('选手','Person'),label('成绩','Result'),label('比赛或场景','Competition or setting'),label('日期','Date')],rows.map((r:any)=>[name(r.person),String(r.value??r.rawTime??''),r.comp??'',r.date??'']),undefined,['text','text','text','date'],rows.map((r:any)=>[/^\d{4}[A-Z]{4}\d{2}$/.test(r.personId)?'/wca/persons/'+r.personId:null,'/recon/'+r.id,r.compWcaId?'/wca/comp/'+r.compWcaId:null,null]));
  } else if (call.tool === 'recon') {
    const r=await read(`${api}/recon/${call.id}`);
    if (r.visibility && r.visibility !== 'public') throw new Error('Only published reconstructions are indexed');
    // A deliberate public field projection: never pass author/account fields to the model.
    out.evidence=Object.fromEntries(['id','person','personId','event','value','rawTime','method','date','comp','official','compWcaId','stm','tps','scramble','optimalScramble','wcaScramble','solution','reconstruction','note','oll','pll'].filter(k=>r[k]!=null).map(k=>[k,r[k]]));
    if (typeof r.solution === 'string') {
      Object.assign(out.evidence as object,{solutionLineCount:r.solution.split('\n').filter(Boolean).length,
        annotationMeaning:'The oll/pll legacy storage fields may contain ZBLS/ZBLL or other method labels. They do not establish an OLL/PLL classification. Quote the recorded label without reclassifying it.'});
      out.reconstructionAnnotations=r.solution.split('\n').flatMap((line:string)=>line.includes('//')?[line.slice(line.indexOf('//')+2).trim()]:[]).filter(Boolean);
      table(label('原始复盘步骤','Original reconstruction'),[label('步骤','Step'),label('原始记号与注释','Original notation and annotations')],r.solution.split('\n').filter(Boolean).map((line:string,i:number)=>[String(i+1),line]));
    }
    out.sources.push(source(`recon:${call.id}`,label('复盘','Reconstruction'),`/recon/${call.id}`));
  } else if (call.tool === 'glossary') {
    const data=await read(`${api}/wiki/terms`);
    const allEntries:GlossaryEntry[]=data.sections.flatMap((section:{entries:GlossaryEntry[]})=>section.entries);
    const term = /^sub[ -]?\d+(?:\.\d+)?(?:秒)?$/i.test(call.query.trim()) ? 'Sub-T' : call.query;
    const matches=glossaryMatches(allEntries,term);
    // Older bilingual imports include the opening parenthesis in headEn
    // and swap the Chinese steps. Never pass contradictory translations
    // as quoted evidence. Preserve the source digest before projection.
    const original=glossaryExpansions(allEntries,matches.entries);
    const resolved={...original,entries:original.entries.map(entry=>{
      const canonical=/^(CFOP\s*\(Cross-F2L-OLL-PLL\))/i.exec(entry.head??'')?.[1];
      if(!canonical || !/顶层排列\s*[-–—]\s*顶层色向/.test(entry.head??''))return entry;
      return {...entry,head:canonical,headEn:canonical,headZh:null};
    })};
    const sourceVersion = createHash('sha256').update(JSON.stringify(original.entries.map(entry =>
      [entry.id,entry.updatedAt,entry.head,entry.headEn,entry.headZh,entry.body,entry.bodyEn,entry.bodyZh]))).digest('hex');
    out.evidence={sourceVersion,entries:resolved.entries.map(entry=>({id:entry.id,updatedAt:entry.updatedAt,sourceId:`wiki:${entry.id}`,head:entry.head,body:entry.body,headEn:entry.headEn,headZh:entry.headZh,bodyEn:entry.bodyEn,bodyZh:entry.bodyZh,source:entry.source,
      ...resolved.expansions.get(entry.id),
      hasDescription:!![entry.body,entry.bodyEn,entry.bodyZh].some(value=>value?.trim()),
      claimScope:[entry.body,entry.bodyEn,entry.bodyZh].some(value=>value?.trim())?'entry_text':'name_and_translation_only',
    })),total:matches.total,truncated:matches.truncated,unmatchedTerms:matches.unmatchedTerms,instruction:'These are quoted glossary entries, not independently verified or complete definitions. total counts query matches, excluding linked abbreviation entries. For a full English name, use expandedEnglish when supplied: it is derived from the quoted headings, not itself a quotation; cite ALL expansionSourceIds. Do not leave an abbreviation unexpanded when its linked definition is provided. Cite the sourceId of each other entry used. When claimScope is name_and_translation_only, the entry supports only its name, translation and supplied linked expansion. It cannot verify prerequisites, preserved properties or algorithm behavior, even if these are familiar from general knowledge. For an evidence-only request for such a property, say that the retrieved entry does not establish it; do not fill the gap from memory.'};
    // The page owns its title-derived anchors; do not duplicate its slug algorithm here.
    out.sources=resolved.entries.map(entry=>source(`wiki:${entry.id}`,(lang==='zh'?entry.headZh:entry.headEn)?.trim() || entry.head?.trim() || entry.headEn?.trim() || entry.headZh?.trim() || label('魔方百科','Cubing glossary'),'/wiki'));
  } else if (call.tool === 'forum') {
    const data=await read(url(`${api}/forum/search`,{q:call.query,size:6}));
    out.evidence=data.threads.map((r:any)=>({id:r.id,title:r.title,snippet:r.snippet}));
    if (!data.threads.length) out.outcome={state:'empty',reason:'no_matching_threads'};
    out.sources=data.threads.map((r:any)=>source(`forum:${r.id}`,r.title,`/forum/t/${r.id}`));
  } else if (call.tool === 'algorithms') {
    const path=call.set ? `${api}/alg/sets/${call.puzzle}/${call.set}` : `${api}/alg/sets`;
    const data=await read(path);
    const cards = call.set ? algorithmCards(data, {...call, set:call.set}, lang) : undefined;
    if (cards) out.artifacts.push(cards);
    out.evidence=cards ? {puzzle:cards.puzzle,set:cards.set,total:cards.total,offset:cards.offset,nextOffset:cards.nextOffset,
      items:cards.cards.map(({sticker, ...card}) => card),
      instruction:'The UI renders these exact algorithm cards. Briefly introduce them; do not repeat moves in prose. total counts matching cases, not formulas. nextOffset means this is a partial page, never the entire set. Empty items with nonzero total can mean the requested alternative/offset is unavailable. Follow-ups must reuse these case IDs, alternative indexes and display mode.',
    } : {
      puzzle:call.puzzle,
      sets:data.filter((set:any)=>set.puzzle===call.puzzle).map((set:any)=>({puzzle:set.puzzle,setSlug:set.setSlug,count:set.count,updatedAt:set.updatedAt})),
      instruction:'Complete catalog for this puzzle. count is the number of cases, not formulas. Use these counts for catalog questions; do not reread the catalog or fetch individual formula content to answer them. For other aggregates use analysis_schema / analysis_query.',
    };
    out.sources.push(source(cards ? `algorithms:${call.puzzle}:${call.set}:${call.caseId ?? call.query ?? ''}:${call.offset ?? 0}:${call.alternative ?? 0}` : 'algorithms',cards?.title ?? label('公式库','Algorithms'),call.set ? `/alg/${call.puzzle}/${call.set}` : '/alg'));
  }
  return out;
}

/** Read-only tool checkpoints share the exact validated call, locale and date. */
export async function runDataTool(...args: Parameters<typeof executeDataTool>): Promise<ToolResult> {
  return checkpointAssistantTool(args[0],()=>executeDataTool(...args));
}
