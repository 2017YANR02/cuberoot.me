import { semanticJournal, type Journal } from './site_assistant_semantic_state.js';
import {isDeepStrictEqual} from 'node:util';
import {undoRequest} from './site_assistant_branch.js';
import {unavailableReply} from './site_assistant_response_scope.js';
import {bookmark,canBookmark} from './site_assistant_state.js';
import { roundRowSchema } from './site_assistant_round.js';
import { z } from 'zod';
import { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { FUN_STATS, ownerDataViews, isAssistantSourceHref, type AssistantAnswer, type AssistantMessage, type AssistantSource, type AssistantTable } from '@cuberoot/shared/site-assistant';
import type { QueryRunner } from '../db/connection.js';
import { toolCallSchema, type AssistantToolCall, type ToolResult } from './site_assistant_tools.js';
import { assistantMemorySchema, updateAssistantMemory } from './site_assistant_memory.js';

export const ASSISTANT_CONTEXT_VERSION = 1;
export const ASSISTANT_CONTEXT_TTL_MS = 30 * 86400_000;
export const ASSISTANT_CONTEXT_MAX_BYTES = 48_000;
const sourceSchema = z.object({ id: z.string().max(200), title: z.string().max(160), href: z.string().max(2000).refine(isAssistantSourceHref), read: z.boolean() }).strict();
const tableSchema = z.object({ kind: z.literal('table'), title: z.string().max(160), columns: z.array(z.string().max(100)).max(20),
  rows: z.array(z.array(z.string().max(500)).max(20)).max(20), links: z.array(z.string().max(2000).refine(isAssistantSourceHref)).max(20).optional(),
  cellLinks: z.array(z.array(z.string().max(2000).refine(isAssistantSourceHref).nullable()).max(20)).max(20).optional(),
}).strict();
const factKeys = new Set(['wcaId','name','event','country','country_iso2','from','to','count','competitionCount','unknownDateCompetitions','unknownCompetitions','total','updated','importedAt','lastImportedAt','basis','progressionBasis','availability','unit','recordScope','note','metric','type','scope']);
const factSchema = z.record(z.string().max(80), z.union([z.string().max(500), z.number().finite(), z.boolean(), z.null()]))
  .refine(value => Object.keys(value).length<=24 && Object.keys(value).every(key => factKeys.has(key)));
// Monitoring can import context before the tool schemas finish initializing.
const observationSchema = z.object({ call: z.lazy(()=>toolCallSchema), sourceIds: z.array(z.string().max(200)).min(1).max(12),
  dataVersion: z.string().max(120).nullable(), facts: factSchema, roundRows:z.array(roundRowSchema).max(20).optional(), tables: z.array(tableSchema).max(3),
}).strict();
const wcaIdSchema=z.string().regex(/^\d{4}[A-Z]{4}\d{2}$/);
const watchIds = z.array(z.string().regex(/^[A-Za-z0-9_-]{1,100}$/)).max(160);
const sheetTime=z.number().int().positive().max(999999);
const sheetReading=z.object({regular:z.tuple([sheetTime,sheetTime]),oh:z.tuple([sheetTime,sheetTime])}).strict();
const practiceTime = z.number().int().positive().max(9_999_999);
const practiceAthlete = z.object({name:z.string().min(1).max(20),times:z.array(practiceTime).min(1).max(500)}).strict();
const termCode=z.string().regex(/^[EC][OP]$/);
const measures=z.array(z.enum(['attempts','people','events'])).min(1).max(3).optional();
const boundary=z.enum(['strict','inclusive','ask']);
// An attempt keeps its input position even when it is discarded in the mean.
const solveToken=z.string().max(12).regex(/^(?:DN[FS]|\d+(?:\.\d{1,3})?)$/i)
  .refine(v=>/^DN/i.test(v) || (Number(v)>0 && Number(v)<=86400));
const fiveSolves=z.array(solveToken).length(5);
const catalogueSet=z.enum(['OLL','PLL']);
const standardLabel=z.string().regex(/^(?:PEP|RFC) (?:0|[1-9]\d{0,4})$/);
const sampleValues=z.array(z.number().int().min(0).max(999999)).min(3).max(20);
const headcount=z.number().int().min(0).max(10_000_000);
const cohort=z.string().regex(/^[\p{Script=Han}A-Za-z]{1,12}$/u);
const queryScopeSchema=z.discriminatedUnion('kind',[
  z.object({kind:z.literal('progress'),subject:wcaIdSchema,event:z.enum(WCA_EVENT_ORDER),metric:z.enum(['single','average'])}).strict(),
  z.object({kind:z.literal('podium'),id:z.string().regex(/^[A-Za-z][A-Za-z0-9]{1,95}$/),
    event:z.union([z.enum(WCA_EVENT_ORDER),z.literal('all')]).optional(),limit:z.union([z.literal(1),z.literal(3)])}).strict(),
  z.object({kind:z.literal('home-events'),recommend:z.literal(true).optional(),city:z.string().min(1).max(80).optional(),events:z.array(z.enum(WCA_EVENT_ORDER)).max(21).optional(),
    from:z.string().refine(isValidIsoDate).optional(),to:z.string().refine(isValidIsoDate).optional()}).strict(),
  z.object({kind:z.literal('fun-board'),board:z.object({
    id:z.string().refine(id=>FUN_STATS.some(stat=>stat.id===id)),region:z.enum(['world','CN','US','JP','asia','europe']),
    event:z.union([z.enum(WCA_EVENT_ORDER),z.literal('')]),year:z.number().int().min(0).max(2099),
    sort:z.enum(['solve','attempt','rounds']),page:z.literal(1),typeAvg:z.boolean(),limit:z.number().int().min(1).max(100).optional(),
  }).strict()}).strict(),
  z.object({kind:z.literal('owner-data'),view:z.string().max(50).refine(key=>Object.hasOwn(ownerDataViews,key)),period:z.string().max(40).optional(),events:z.array(z.enum(WCA_EVENT_ORDER)).max(21).optional()}).strict(),
  z.object({kind:z.literal('person-data'),wcaId:wcaIdSchema,name:z.string().max(200).optional(),
    keys:z.array(z.enum(['best','former','peers','live','podiums','sum','history','combos','subset','categories'])).min(1).max(10),
    events:z.array(z.string().regex(/^[a-z0-9]{1,12}$/)).max(21),metric:z.enum(['single','average']).optional(),
    level:z.enum(['world','continent','country']).optional(),interval:z.enum(['year','month']),year:z.number().int().optional(),
    peerMetric:z.enum(['closest','met','streak','regions']).optional(),
    peerRank:z.number().int().min(1).max(999999).optional(),sharedCount:z.number().int().nonnegative().optional(),
    peerId:wcaIdSchema.optional(),worlds:z.boolean(),cancelled:z.boolean(),streak:z.boolean()}).strict(),
  z.object({kind:z.literal('population'),labels:z.tuple([cohort,cohort]),total:headcount,a:headcount,b:headcount,shared:headcount,
    measure:z.enum(['union','intersection','neither','exclusive','first','second']),format:z.enum(['count','number','fraction'])}).strict()
    .refine(s=>s.labels[0]!==s.labels[1] && s.total>0 && s.shared<=Math.min(s.a,s.b) && s.a+s.b-s.shared<=s.total),
  z.object({kind:z.literal('sample'),original:sampleValues,values:sampleValues,
    pending:z.object({old:z.number().int().min(0).max(999999),next:z.number().int().min(0).max(999999)}).strict().optional(),
    measures:z.array(z.enum(['mean','median','range','sum'])).min(1).max(4)}).strict()
    .refine(s=>s.original.length===s.values.length && new Set(s.measures).size===s.measures.length)
    .refine(s=>!s.pending || s.pending.old!==s.pending.next && s.values.filter(v=>v===s.pending?.old).length>=2),
  z.object({kind:z.literal('ao5'),original:fiveSolves,inputs:fiveSolves,metric:z.enum(['trimmed','mean','first-three']).optional(),
    pending:z.object({old:solveToken,next:solveToken,scalar:z.literal(true).optional()}).strict().optional()}).strict().refine(s=>{
      if(!s.pending)return true;
      const comparable=(v:string)=>/^dn/i.test(v)?v.toUpperCase():Number(v);
      const old=comparable(s.pending.old);
      return old!==comparable(s.pending.next) && s.inputs.filter(v=>comparable(v)===old).length>1;
    }),
  z.object({kind:z.literal('catalogue-pair'),pair:z.tuple([catalogueSet,catalogueSet]),
    selected:catalogueSet.optional(),reduced:z.boolean()}).strict().refine(s=>s.pair[0]!==s.pair[1]),
  z.object({kind:z.literal('standard-pair'),choosing:z.literal(true).optional(),reversed:z.literal(true).optional(),bare:z.literal(true).optional(),labels:z.tuple([standardLabel,standardLabel]),
    selected:z.union([z.literal(0),z.literal(1)]).optional(),
    field:z.enum(['title','authors','created','published','version','status','category']).optional()}).strict()
    .refine(s=>s.labels[0]!==s.labels[1] && (!s.choosing || s.selected===undefined && !!s.field)),
  z.object({kind:z.literal('publisher'),href:z.string().url().max(300)}).strict(),
  z.object({kind:z.literal('bulletins'),list:z.array(z.string().regex(/^news:[a-z0-9-]{1,200}$/)).max(10),
    active:z.array(z.string().regex(/^news:[a-z0-9-]{1,200}$/)).max(3),zone:z.string().max(80)}).strict(),
  z.object({kind:z.literal('annual-pending'),year:z.number().int().min(1900).max(2099).optional(),
    cutoff:z.number().int().positive().max(8640000).optional(),boundary,measures}).strict()
    .refine(s=>!s.year || !s.cutoff),
  z.object({kind:z.literal('annual-attempts'),year:z.number().int().min(1900).max(2099),
    cutoff:z.number().int().positive().max(8640000),boundary,measures}).strict(),
  z.object({kind:z.literal('term-pair'),form:z.enum(['short','full']).optional(),pair:z.tuple([termCode,termCode]),
    selected:termCode.optional(),choosing:z.boolean().optional(),reversed:z.boolean()}).strict()
    .refine(s=>s.pair[0]!==s.pair[1] && (!s.selected || (!s.choosing && s.pair.includes(s.selected)))),
  z.object({kind:z.literal('annual-pair'),year:z.number().int().min(1900).max(2099),
    ids:z.tuple([wcaIdSchema,wcaIdSchema]),reversed:z.boolean().optional(),view:z.enum(['best','stability','both','rounds'])}).strict(),
  z.object({kind:z.literal('formula'), alg:z.string().min(1).max(600), originalAlg:z.string().min(1).max(600).optional(),
    lastMeasurePair:z.array(z.enum(['moved','cycles','period'])).length(2).optional(),
    lastMirror:z.object({alg:z.string().min(1).max(600),plane:z.enum(['M','E','S'])}).strict().optional(),
    operations:z.array(z.enum(['M','E','S','reduce','period','moved','cycles'])).min(1).max(7)}).strict(),
  z.object({kind:z.literal('watch'), declared:watchIds, seen:watchIds, active:watchIds, pending:watchIds,
    awaiting:watchIds, dispatchOrder:watchIds.optional(), unassignedReceipt:z.enum(['success','failure']).optional(), receiptCandidates:watchIds.optional(), showReceipts:z.boolean().optional(), deltaOnly:z.boolean().optional(), preferDelta:z.boolean().optional(), lastRemoved:watchIds, lastAdded:z.number().int().nonnegative().optional()}).strict(),
  z.object({kind:z.literal('attendance'),subject:wcaIdSchema,
    years:z.array(z.number().int().min(1900).max(2100)).min(1).max(2),
    recent:z.array(z.number().int().min(1900).max(2100)).min(1).max(2),
    measure:z.enum(['count','difference','country','month','peak','dnf']),activeMonths:z.boolean()}).strict(),
  z.object({kind:z.literal('win'), subject:wcaIdSchema, first:wcaIdSchema, event:z.enum(WCA_EVENT_ORDER).optional()}).strict(),
  z.object({kind:z.literal('record'), event:z.enum(WCA_EVENT_ORDER), asOf:z.string().refine(isValidIsoDate),
    metric:z.enum(['single','average']).optional()}).strict(),
  z.object({kind:z.literal('results-sheet'), sheets:z.array(sheetReading).min(1).max(2), selected:z.number().int().min(0).max(1).optional(), event:z.enum(['regular','oh'])}).strict().refine(s=>s.selected===undefined || s.selected<s.sheets.length),
  z.object({kind:z.literal('ruling'), unit:z.enum(['seconds','degrees']), value:z.number().nonnegative().max(120)}).strict(),
  z.object({kind:z.literal('practice-pair'),rows:z.tuple([practiceAthlete,practiceAthlete]),
    reversed:z.boolean().optional(),minuend:z.string().max(20),racer:z.string().max(20),metric:z.enum(['net','wins']),skipTies:z.boolean(),plus:z.boolean()}).strict()
      .refine(s=>s.rows[0].name!==s.rows[1].name && s.rows[0].times.length===s.rows[1].times.length &&
        !!(s.metric==='wins'?s.racer:s.minuend) &&
        [s.racer,s.minuend].every(name=>!name || s.rows.some(row=>row.name===name))),
  z.object({kind:z.literal('practice-target'),times:z.array(practiceTime.nullable()).min(1).max(500),
    limit:practiceTime,inclusive:z.boolean(),width:z.number().int().min(1).max(500),
    pendingNumber:z.number().int().min(1).max(500).optional(),
    compactRanges:z.boolean().optional(),metric:z.enum(['both','windows','intervals','starts','ranges','groups','range-windows','segment-windows']),
    combinedMetric:z.enum(['both','range-windows','segment-windows']).optional()}).strict(),
  z.object({kind:z.literal('training-menu'), entries:z.array(z.object({
    menuNumber:z.number().int().nonnegative(),paths:z.array(z.string().startsWith('/').max(160)).min(1).max(12),
  }).strict()).min(1).max(16)}).strict(),
  z.object({kind:z.literal('calendar'), ids:z.array(z.string().regex(/^[A-Za-z0-9_-]{1,100}$/)).min(1).max(20),
    ordinal:z.number().int().min(1).max(20).optional(), facets:z.object({listEvents:z.boolean(),registration:z.boolean(),listLocation:z.boolean().optional()}).optional()}).strict().refine(s=>!s.ordinal || s.ordinal<=s.ids.length),
]);
export type QueryScope=z.infer<typeof queryScopeSchema>;
export const validTaskScope=(scope:unknown):scope is QueryScope=>queryScopeSchema.safeParse(scope).success;
// A bookmark is executable task state only. Never archive page URLs, model
// drafts, attachments, credentials or a cached answer as reusable evidence.
function revisable(s:QueryScope){
  return s.kind==='practice-pair' || s.kind==='practice-target' && !s.pendingNumber ||
    (s.kind==='sample'||s.kind==='ao5') && !s.pending;
}
function sameDataset(a:QueryScope,b:QueryScope){
  switch(a.kind){
    case 'ao5':case 'sample':return b.kind===a.kind && isDeepStrictEqual(a.original,b.original);
    case 'practice-target':return b.kind===a.kind && isDeepStrictEqual(a.times,b.times);
    case 'practice-pair':return b.kind===a.kind && a.rows.every(row=>b.rows.some(peer=>isDeepStrictEqual(row,peer)));
    default:return false;
  }
}
const failedTurns=new WeakSet<AssistantAnswer>();
const parents=new WeakMap<AssistantAnswer,{prior:AssistantContext;undo:boolean}>();
const topicSchema = z.object({
  scope: queryScopeSchema.refine(canBookmark),
  episodeId: z.string().max(40).optional(),
}).strict();
const maxTopics = 6;
const maxTopicBytes = 12_000;
const contextSchema = z.object({ version: z.literal(ASSISTANT_CONTEXT_VERSION), createdAt: z.string().datetime(), expiresAt: z.string().datetime(),
  sources: z.array(sourceSchema).max(12), observations: z.array(observationSchema).max(6), memory: assistantMemorySchema.optional(),
  journal:semanticJournal.optional(),
  queryScope:queryScopeSchema.optional(),
  // Only typed, locally reproducible inputs. No answers, identities or URLs.
  interrupted:z.literal(true).optional(),
  revisions:z.array(queryScopeSchema.refine(revisable)).max(16).optional(),
  topics:z.array(topicSchema).max(maxTopics).optional(),
  scenario: z.object({key:z.string().regex(/^[0-9a-f]{64}$/), log:z.string().max(10000)}).strict().optional(),
}).strict();
export type AssistantContext = z.infer<typeof contextSchema>;
export interface AssistantObservation { call: AssistantToolCall; result: ToolResult }
// Internal metadata never enters JSON/SSE, public shares or model-authored answers.
const answerContexts = new WeakMap<AssistantAnswer, AssistantContext>();
export const assistantAnswerContext = (answer: AssistantAnswer) => answerContexts.get(answer);

// Evict inactive tasks before sacrificing an active query or source data.
function trimTopics(context:AssistantContext) {
  if (!context.topics) return;
  while (context.topics.length && (context.topics.length>maxTopics ||
      Buffer.byteLength(JSON.stringify(context.topics))>maxTopicBytes ||
      Buffer.byteLength(JSON.stringify(context))>ASSISTANT_CONTEXT_MAX_BYTES))
    context.topics.pop();
  if (!context.topics.length) delete context.topics;
}

// Keep the identity or order established by this answer, never cached standings or availability.
export function rememberQueryScope(answer:AssistantAnswer,scope:QueryScope) {
  const context=answerContexts.get(answer);
  if(failedTurns.has(answer))return answer;
  const valid=queryScopeSchema.safeParse(scope);
  if (context && valid.success) {
    const next={...context,queryScope:valid.data,topics:context.topics?.filter(t=>t.scope.kind!==valid.data.kind)};
    delete next.journal;
    const entry=parents.get(answer);
    const parent=entry?.prior;
    const old=parent?.queryScope;
    if(old && sameDataset(old,valid.data) && revisable(old) && revisable(valid.data)){
      const versions=parent?.revisions?.slice()??[];
      if(entry?.undo && isDeepStrictEqual(versions.at(-1),valid.data))
        versions.pop();
      else if(!isDeepStrictEqual(old,valid.data))versions.push(old);
      while(versions.length>16 || Buffer.byteLength(JSON.stringify(versions))>12000)versions.shift();
      if(versions.length)next.revisions=versions;
    }
    if(Buffer.byteLength(JSON.stringify(next))>ASSISTANT_CONTEXT_MAX_BYTES)delete next.revisions;
    if (!next.topics) delete next.topics;
    trimTopics(next);
    if (Buffer.byteLength(JSON.stringify(next))<=ASSISTANT_CONTEXT_MAX_BYTES) answerContexts.set(answer,next);
  }
  return answer;
}

/** Attach only a server-validated worked example to the private conversation state. */
export function rememberScenarioLog(answer:AssistantAnswer, scenario:NonNullable<AssistantContext['scenario']>) {
  const context=answerContexts.get(answer);
  if(context && scenario.log.length<=10000) {
    const next={...context,scenario,topics:context.topics?.slice()};
    delete next.journal;
    trimTopics(next);
    if(Buffer.byteLength(JSON.stringify(next))<=ASSISTANT_CONTEXT_MAX_BYTES) answerContexts.set(answer,next);
  }
  return answer;
}

/** Extend the existing private JSON snapshot; never expose memory in answers,
 * shares or accept a client-provided graph. Ordinary chat now retains context too. */
export function rememberAssistantConversation(answer: AssistantAnswer, question: string, history: AssistantMessage[], prior?: AssistantContext, now = Date.now(), resumedFrom?: string | null) {
  const validPrior = prior ? parseAssistantContext(prior, now) : undefined;
  if(unavailableReply(answer.answer) && !answer.artifacts?.length && !answer.actions?.length){
    failedTurns.add(answer);
    if(validPrior){
      // Preserve only a typed calculation, without stale retrieval results,
      // drafts or the failed user mutation. Keep the original expiry.
      const {version,createdAt,expiresAt,queryScope,revisions}=validPrior;
      answerContexts.set(answer,queryScope && revisable(queryScope)
        ? {version,createdAt,expiresAt,queryScope,revisions,sources:[],observations:[],interrupted:true}
        : validPrior);
    }
    else answerContexts.delete(answer);
    return answer;
  }
  if(validPrior && !resumedFrom){
    parents.set(answer,{prior:validPrior,undo:undoRequest.test(question.trim())});
  }
  const evidence = answerContexts.get(answer);
  const context: AssistantContext = { ...(evidence ?? { version: ASSISTANT_CONTEXT_VERSION,
    createdAt: new Date(now).toISOString(), expiresAt: new Date(now + ASSISTANT_CONTEXT_TTL_MS).toISOString(), sources: [], observations: [] }),
    // Carrying a graph must not keep its old private content alive indefinitely.
    ...(validPrior ? { createdAt: validPrior.createdAt, expiresAt: validPrior.expiresAt } : {}),
    memory: updateAssistantMemory(validPrior?.memory, history, question, answer.answer, answer.sources.map(source => source.id), resumedFrom),
  };
  delete context.journal;
  delete context.queryScope;
  delete context.revisions;
  delete context.scenario;
  const active = validPrior?.queryScope;
  const topics = (validPrior?.topics ?? []).filter(item=>item.scope.kind!==active?.kind);
  const scope=active && bookmark(active);
  if(scope){
    const episodeId=validPrior.memory?.episodes.at(-1)?.id;
    const item = {scope,episodeId};
    if (Buffer.byteLength(JSON.stringify(item))<=maxTopicBytes) topics.unshift(item);
  }
  context.topics = topics;
  trimTopics(context);
  while (Buffer.byteLength(JSON.stringify(context)) > ASSISTANT_CONTEXT_MAX_BYTES && context.memory!.episodes.length > 1) {
    const removed = context.memory!.episodes.shift()!;
    context.memory!.edges = context.memory!.edges.filter(edge => edge.from !== removed.id && edge.to !== removed.id);
  }
  // Source-backed snapshots keep priority over optional derived memory at the
  // persistence boundary. Neither the journal nor the 30-day retention expands.
  if (Buffer.byteLength(JSON.stringify(context)) > ASSISTANT_CONTEXT_MAX_BYTES) delete context.memory;
  answerContexts.set(answer, context);
  return answer;
}

function tableSnapshot(table: AssistantTable): z.infer<typeof tableSchema> | undefined {
  if (table.columns.length > 20) return;
  const rows: string[][] = [];
  for (const row of table.rows.slice(0, 20)) {
    // Never cut a cell or skip a middle row: ordinal references keep their order.
    if (row.length > 20 || row.some(cell => cell.length > 500)) break;
    rows.push([...row]);
  }
  const links = table.links?.slice(0, rows.length);
  const cellLinks = table.cellLinks?.slice(0, rows.length);
  const parsed = tableSchema.safeParse({ kind: 'table', title: table.title.slice(0, 160), columns: table.columns,
    rows, ...(links ? { links } : {}), ...(cellLinks ? { cellLinks } : {}) });
  return parsed.success ? parsed.data : undefined;
}
function dataVersion(result: ToolResult) {
  if (!result.evidence || typeof result.evidence !== 'object') return null;
  const data = result.evidence as Record<string, unknown>;
  for (const key of ['generation', 'sourceVersion', 'importedAt', 'lastImportedAt', 'updated', 'dataUpdatedAt']) {
    if (typeof data[key] === 'string') return `${key}:${data[key]}`.slice(0, 120);
  }
  return null; // Capture time is never substituted for a source's version.
}
function resultFacts(result: ToolResult) {
  if (!result.evidence || typeof result.evidence !== 'object' || Array.isArray(result.evidence)) return {};
  const input = result.evidence as Record<string, unknown>;
  return Object.fromEntries(Object.entries(input).filter(([key, value]) => factKeys.has(key)
    && (value === null || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)) || (typeof value === 'string' && value.length <= 500))).slice(0, 24));
}

/** Only selected adapter results are retained. No assistant prose or client tables. */
export function rememberAssistantContext(answer: AssistantAnswer, observations: AssistantObservation[], prior?: AssistantContext, now = Date.now()): AssistantAnswer {
  const validPrior=prior ? parseAssistantContext(prior,now) : undefined;
  const selected = new Set(answer.sources.map(source => source.id));
  const sources = answer.sources.slice(0, 12).flatMap(({ statistics: _displayScope, ...source }) => {
    const parsed = sourceSchema.safeParse({ ...source, title: source.title.slice(0, 160) });
    return parsed.success ? [parsed.data] : [];
  });
  const safeIds = new Set(sources.map(source => source.id));
  const kept: AssistantContext['observations'] = [];
  for (const { call, result } of observations.slice().reverse()) {
    if (['deliberate', 'analysis_schema', 'web_search', 'news'].includes(call.tool)) continue;
    if(result.outcome && !['success','partial'].includes(result.outcome.state)) continue;
    if(result.evidence && typeof result.evidence==='object' && 'notEvidence' in result.evidence && result.evidence.notEvidence) continue;
    const sourceIds = result.sources.filter(source => selected.has(source.id) && safeIds.has(source.id)).map(source => source.id).slice(0, 12);
    if (!sourceIds.length) continue;
    const item = observationSchema.safeParse({ call, sourceIds, dataVersion: dataVersion(result), facts: resultFacts(result),
      ...(call.tool === 'competition_round' && result.roundRows ? {roundRows:result.roundRows} : {}),
      tables: result.artifacts.filter((artifact): artifact is AssistantTable => artifact.kind === 'table').slice(0, 3).flatMap(table => tableSnapshot(table) ?? []) });
    if (item.success) kept.unshift(item.data);
    if (kept.length === 6) break;
  }
  // A clarification/general turn can carry a still-valid reference snapshot,
  // without turning the new assistant text into evidence or extending its TTL.
  if (!kept.length && validPrior) { answerContexts.set(answer, validPrior); return answer; }
  if (validPrior) {
    const sourceById = new Map([...validPrior.sources, ...sources].map(source => [source.id, source]));
    const observationsByKey = new Map<string, AssistantContext['observations'][number]>();
    for (const item of [...validPrior.observations, ...kept]) {
      const sourceIds = item.sourceIds.filter(id => sourceById.has(id));
      if (!sourceIds.length) continue;
      const key=JSON.stringify(item.call);
      observationsByKey.delete(key);
      observationsByKey.set(key, { ...item, sourceIds });
    }
    const combinedSources=[...sourceById.values()].slice(-12);
    const availableSources=new Set(combinedSources.map(source=>source.id));
    const combined: AssistantContext = { version: ASSISTANT_CONTEXT_VERSION,
      createdAt: validPrior.createdAt, expiresAt: validPrior.expiresAt,
      sources: combinedSources, observations: [...observationsByKey.values()].slice(-6).map(item=>({...item,sourceIds:item.sourceIds.filter(id=>availableSources.has(id))})).filter(item=>item.sourceIds.length>0) };
    while (combined.observations.length && Buffer.byteLength(JSON.stringify(combined)) > ASSISTANT_CONTEXT_MAX_BYTES) combined.observations.shift();
    if (combined.observations.length) { answerContexts.set(answer, combined); return answer; }
  }
  if (!kept.length) return answer;
  const context: AssistantContext = { version: ASSISTANT_CONTEXT_VERSION, createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + ASSISTANT_CONTEXT_TTL_MS).toISOString(), sources, observations: kept };
  while (context.observations.length && Buffer.byteLength(JSON.stringify(context)) > ASSISTANT_CONTEXT_MAX_BYTES) context.observations.shift();
  if (context.observations.length) answerContexts.set(answer, context);
  return answer;
}

export function parseAssistantContext(value: unknown, now = Date.now()): AssistantContext | undefined {
  if (!value || Buffer.byteLength(JSON.stringify(value)) > ASSISTANT_CONTEXT_MAX_BYTES) return;
  const parsed = contextSchema.safeParse(value);
  if (!parsed.success) return;
  const context = parsed.data, created = Date.parse(context.createdAt), expires = Date.parse(context.expiresAt);
  if (created > now || expires <= now || expires - created > ASSISTANT_CONTEXT_TTL_MS || created >= expires) return;
  if(context.journal && (context.interrupted || context.queryScope || context.scenario || context.sources.length || context.observations.length))return;
  if(context.interrupted && (!context.queryScope || !revisable(context.queryScope) || context.memory ||
     context.sources.length || context.observations.length || context.scenario || context.topics))return;
  if(context.revisions?.some(v=>!context.queryScope || !sameDataset(v,context.queryScope)))return;
  const ids = new Set(context.sources.map(source => source.id));
  if (context.observations.some(item => item.sourceIds.some(id => !ids.has(id)))) return;
  return context;
}

export async function restoreAssistantContext(run: QueryRunner, uid: number, conversationId?: string, parentId?: string, now = Date.now()) {
  if (!conversationId || !parentId) return;
  const rows = await run<{ assistant_context: unknown }>(`SELECT assistant_context FROM site_assistant_requests
    WHERE id=? AND user_id=? AND conversation_id=? AND scope='chat' AND status='success'
      AND started_at>NOW()-INTERVAL '30 days' AND assistant_context IS NOT NULL`, [parentId, uid, conversationId]);
  return parseAssistantContext(rows[0]?.assistant_context, now);
}

/** Recover up to five complete pairs even when the client's transport budget
 * omitted older messages. Walk parent links, never the latest rows of a chat:
 * regeneration/edit branches must not inherit a sibling's answers. */
export async function restoreAssistantHistory(run: QueryRunner, uid: number, conversationId: string, parentId: string, client: AssistantMessage[]) {
  const rows = await run<{ question: string; answer: string; depth: number }>(`WITH RECURSIVE ancestors AS (
    SELECT id,parent_id,question,answer,1 AS depth FROM site_assistant_requests
      WHERE id=? AND user_id=? AND conversation_id=? AND scope='chat' AND status='success'
        AND started_at>NOW()-INTERVAL '30 days' AND question IS NOT NULL AND answer IS NOT NULL
    UNION ALL
    SELECT r.id,r.parent_id,r.question,r.answer,a.depth+1 FROM site_assistant_requests r
      JOIN ancestors a ON r.id=a.parent_id
      WHERE a.depth<5 AND r.user_id=? AND r.conversation_id=? AND r.scope='chat' AND r.status='success'
        AND r.started_at>NOW()-INTERVAL '30 days' AND r.question IS NOT NULL AND r.answer IS NOT NULL
  ) SELECT question,answer,depth FROM ancestors ORDER BY depth DESC`, [parentId, uid, conversationId, uid, conversationId]);
  if (!rows.length) return client;
  // Keep the client's recent presentation/images verbatim, adding only an exact
  // matching ancestor prefix. A mismatched/edited payload is never spliced into
  // an unrelated server branch. Empty clients can restore the canonical pairs.
  const questions = client.filter(message => message.role === 'user').map(message => message.content);
  const prefix = rows.length - questions.length;
  if (prefix < 0 || (client.length && (client[0].role !== 'user' || !questions.length))
    || questions.some((question, index) => rows[prefix + index].question !== question)) return client;
  const older: AssistantMessage[] = rows.slice(0, prefix).flatMap(row => [
    { role: 'user' as const, content: row.question }, { role: 'assistant' as const, content: row.answer },
  ]);
  return [...older, ...client];
}

/** Cached cells answer only explicit references to the earlier displayed table.
 * New measures, scope changes and current facts must run their tools again. */
export function assistantSnapshotReference(question: string): boolean {
  return /(?:第\s*[一二两三四五六七八九十\d]+\s*(?:行|名|位)|\b(?:first|second|third|\d+(?:st|nd|rd|th))\s+(?:row|person|place)\b)/i.test(question)
    && !/现在|当前|最新|纪录|改成|换成|去年|今年|平均|城市数|国家数|只看|只算|筛选|中国|世界|亚洲|\b(?:19|20)\d{2}\b|\b(?:current|latest|now|record|average|instead|last year|this year|China|world|Asia|filter)\b/i.test(question);
}

export function assistantContextPeople(context?: AssistantContext) {
  if (!context) return [];
  return [...new Set(context.observations.flatMap(item => [JSON.stringify(item.call), ...Object.values(item.facts).map(String), ...item.tables.flatMap(table => table.rows.flat()),
    ...item.tables.flatMap(table=>[...(table.links ?? []),...(table.cellLinks?.flat().filter((link):link is string=>!!link) ?? [])]),
    ...item.sourceIds].flatMap(text => text.match(/\b\d{4}[A-Z]{4}\d{2}\b/g) ?? [])))];
}

function assistantRankOrdinal(text: string) {
  const match = text.match(/第?\s*([一二两三四五六七八九十\d]+)\s*(?:名|位|行)|\b(first|second|third|\d+(?:st|nd|rd|th))\s+(?:rank|place|row|person)\b/i);
  if (!match) return;
  const value = match[1] ?? ({ first: '1', second: '2', third: '3' }[String(match[2]).toLowerCase()] ?? String(match[2]).replace(/(?:st|nd|rd|th)$/i, ''));
  const ordinal = ordinalValue(value);
  return Number.isInteger(ordinal) && ordinal >= 1 && ordinal <= 20 ? ordinal : undefined;
}

function assistantRankObservation(context?: AssistantContext) {
  return [...(context?.observations ?? [])].reverse().find(item => item.call.tool === 'rankings' && item.tables.length);
}

function assistantRankedPersonId(context: AssistantContext | undefined, ordinal: number) {
  const observation = assistantRankObservation(context);
  if (!observation || observation.call.tool !== 'rankings') return;
  for (const table of [...observation.tables].reverse()) {
    const rankColumn = table.columns.findIndex(column => /^(?:名次|排名|rank)$/i.test(column.trim()));
    const idColumn = table.columns.findIndex(column => /^(?:wca\s*id|wcaid|选手\s*id|person\s*id)$/i.test(column.trim()));
    if (rankColumn < 0 || idColumn < 0) continue;
    const rows = table.rows.filter(row => Number(row[rankColumn]) === ordinal);
    const ids = [...new Set(rows.map(row => row[idColumn]).filter(value => /^\d{4}[A-Z]{4}\d{2}$/.test(value ?? '')))];
    if (ids.length === 1 && rows.length === 1) return { wcaId: ids[0], event: observation.call.event };
  }
}

// A request to refresh the same query keeps its period and filters. A question
// about who holds a position *now* uses the current ranking below.
export function assistantRequestsRefresh(question: string) {
  return /^(?:那?现在呢|最新的?呢|(?:按|用)?(?:同样|原来|刚才|相同)的?(?:条件|口径).{0,5}(?:刷新|再查|重查)(?:一下|一次)?|刷新(?:刚才的?|原来的?)?(?:排名|榜单|表格|词条|资料)|refresh(?: the)? (?:same query|table|ranking|entry|document)|what about now)[？?。.!！\s]*$/i.test(question.trim());
}

/** Resolve narrow contextual follow-ups only from server-retained ranking rows. */
export function assistantContextFollowUpCall(question: string, history: AssistantMessage[], context?: AssistantContext): Extract<AssistantToolCall, { tool: 'person' | 'rankings' }> | undefined {
  const ranking = assistantRankObservation(context);
  if (!ranking || ranking.call.tool !== 'rankings') return;
  if (assistantRequestsRefresh(question) && context?.observations.at(-1) === ranking) return { ...ranking.call };
  const fresh = /现在|当前|目前|最新|\b(?:now|current|currently|latest|today)\b/i.test(question);
  if (fresh) {
    const ordinal = assistantRankOrdinal(question);
    if (!ordinal) return;
    return { tool: 'rankings', event: ranking.call.event, type: /平均|\baverage\b/i.test(question) ? 'average' : ranking.call.type,
      country: ranking.call.country, year: new Date().getUTCFullYear(), limit: Math.max(ordinal, ranking.call.limit) };
  }
  if (!/(?:他|她|其)(?:的)?平均|\b(?:his|her|their)\s+average\b/i.test(question)) return;
  const previousUser=[...history].reverse().find(message=>message.role==='user');
  const ordinal=previousUser ? assistantRankOrdinal(previousUser.content) : undefined;
  if (!ordinal) return;
  const person = assistantRankedPersonId(context, ordinal);
  return person ? { tool: 'person', wcaId: person.wcaId, event: person.event, progress: false, view: 'records', metric:'average', rankings:false } : undefined;
}

export function assistantContextSources(context?: AssistantContext): AssistantSource[] {
  if (!context) return [];
  const ids = new Set(context.observations.filter(item => item.roundRows?.length || item.tables.length || Object.keys(item.facts).length).flatMap(item => item.sourceIds));
  return context.sources.filter(source => ids.has(source.id));
}

function ordinalValue(value: string) {
  const numeric = Number(value);
  if (Number.isInteger(numeric)) return numeric;
  const chinese: Record<string, number> = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
  if (value === '十') return 10;
  if (value.startsWith('十')) return 10 + (chinese[value.slice(1)] ?? 0);
  if (value.endsWith('十')) return (chinese[value.slice(0, -1)] ?? 1) * 10;
  return chinese[value];
}

/** Resolve only an explicit request for a displayed row/person/result. */
export function resolveAssistantSnapshotAnswer(question: string, context?: AssistantContext, lang:'zh'|'en'='zh') {
  if (!context) return;
  if(/刚才|上(?:一)?轮|之前|previous|earlier/i.test(question) && /(?:表|table).*(?:哪一年|年份|which year)|which year.*table/i.test(question)) {
    const item=[...context.observations].reverse().find(item=>item.tables.length);
    const source=context.sources.find(source=>source.read && item?.sourceIds.includes(source.id));
    if(item?.call.tool==='rankings' && source) return {source,answer:lang==='zh'
      ? `上一轮表格的查询年份是 ${item.call.year} 年。 [[${source.id}]]`
      : `The previous table was queried for ${item.call.year}. [[${source.id}]]`};
    return;
  }
  if (!assistantSnapshotReference(question)) return;
  const match = question.match(/第\s*([一二两三四五六七八九十\d]+)\s*(行|名|位)|\b(first|second|third|\d+(?:st|nd|rd|th))\s+(row|person|place)\b/i);
  if (!match) return;
  const ordinal = ordinalValue(match[1] ?? ({ first: '1', second: '2', third: '3' }[String(match[3]).toLowerCase()] ?? String(match[3]).replace(/(?:st|nd|rd|th)$/i, '')));
  if (!Number.isInteger(ordinal) || ordinal < 1) return;
  const isRow = match[2] === '行' || /\brow\b/i.test(match[4] ?? '');
  const isPerson = /谁|姓名|名字|选手|\b(?:who|name|person|competitor)\b/i.test(question);
  const isResult = /成绩|用时|结果|时间|\b(?:result|time|average|single)\b/i.test(question);
  if (!isPerson && !isResult) return;
  const observation=[...context.observations].reverse().find(item=>item.tables.length);
  if(observation) {
    const source = context.sources.find(item => item.read && observation.sourceIds.includes(item.id));
    if (!source) return;
    // Multiple tables or tied ranks need clarification, never an arbitrary row.
    if(observation.tables.length!==1) return;
    for (const table of observation.tables) {
      const rankColumn = table.columns.findIndex(column => /^(?:名次|排名|rank)$/i.test(column.trim()));
      if(!isRow && (rankColumn<0 || table.rows.filter(row=>Number(row[rankColumn])===ordinal).length!==1)) return;
      const rowIndex = isRow ? ordinal - 1 : table.rows.findIndex(row => Number(row[rankColumn]) === ordinal);
      const row = table.rows[rowIndex];
      if (!row) continue;
      const column = isPerson && !isResult
        ? table.columns.findIndex(value => /选手|姓名|名字|person|competitor|^name$/i.test(value))
        : table.columns.findIndex(value => /成绩|用时|result|time|average|single/i.test(value));
      if (column < 0 || !row[column]) continue;
      const label = isRow ? `第${ordinal}行` : `第${ordinal}名`;
      const answer = lang==='en'
        ? `In the previously displayed ${table.title}, ${isRow?'row':'rank'} ${ordinal}: ${table.columns[column]} — ${row[column]}. [[${source.id}]]`
        : isPerson && !isResult
        ? `上一轮展示的${table.title}中，${label}是 ${row[column]}。 [[${source.id}]]`
        : `上一轮展示的${table.title}中，${label}的${table.columns[column]}为 ${row[column]}。 [[${source.id}]]`;
      return { answer, source };
    }
  }
}

export function commitTaskJournal(answer: AssistantAnswer, journal: Journal) {
  const context = answerContexts.get(answer);
  if (!context || failedTurns.has(answer) || answer.sources.length || answer.artifacts?.length ||
      answer.actions?.length || answer.clarificationOptions?.length) return answer;
  const next = parseAssistantContext({...context, journal});
  if (next) answerContexts.set(answer,next);
  return answer;
}
