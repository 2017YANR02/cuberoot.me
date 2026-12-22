import type { AssistantRoute } from './site_assistant_routing.js';
import { assistantTrace, type AssistantPhase } from './site_assistant_trace.js';
import { redactAssistantText } from './site_assistant_privacy.js';
export { redactAssistantText } from './site_assistant_privacy.js';
import { mkdirSync, openSync, writeFileSync, fsyncSync, closeSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import type { LanguageModelUsage } from 'ai';
import { SITE_ASSISTANT_ANSWER_MAX_LENGTH, SITE_ASSISTANT_QUESTION_MAX_LENGTH, type AssistantAnswer, type AssistantThinkingMode } from '@cuberoot/shared/site-assistant';
import postgres from 'postgres';
import { databaseSettings } from '../db/settings.js';
import type { QueryRunner } from '../db/connection.js';
import { assistantOutboxDirectory, replayAssistantFaults, applyAssistantCompletion, saveAssistantCompletion, removeAssistantCompletion, replayAssistantCompletions } from './site_assistant_outbox.js';
import { assistantAnswerContext, type QueryScope } from './site_assistant_context.js';
import { assistantPrice } from './site_assistant_pricing.js';
import { checkAssistantAlerts, archiveAssistantDays } from './site_assistant_monitor_jobs.js';
import { currentDiagnosticRequestId, diagnosticLog } from '../observability/request.js';
import type { AssistantModelDiagnostic } from './site_assistant_diagnostics.js';
import { ASSISTANT_POLICY_VERSION } from './site_assistant_policy.js';

// Separate, small pool: monitoring must not consume the application's query slots.
const db = postgres({ ...databaseSettings(), max: 2, connect_timeout: 2, idle_timeout: 20,
  connection: { statement_timeout: 1500, lock_timeout: 500 } });
const write: QueryRunner = async <T>(statement: string, params: unknown[] = []) => {
  let index = 0;
  return await db.unsafe(statement.replace(/\?/g, () => `$${++index}`), params as never[]) as unknown as T[];
};
export type AssistantModelPurpose = 'generation' | 'review' | 'transport_retry' | 'format_repair';
export interface AssistantMetrics {
  route?: AssistantRoute;
  turn?: {
    from?: QueryScope['kind'];
    to?: QueryScope['kind'];
    operation: 'request'|'resume'|'edit'|'ask';
    outcome?: 'failed'|'clarification'|'answered'|'empty';
  };
  trace?: ReturnType<ReturnType<typeof assistantTrace>['snapshot']>;
  reviewChecks?: Array<{ before?: string; after?: string; textChanged: boolean }>;
  answerRejections?: Array<{ reason: string }>;
  planChecks?: Array<{ phase:'draft'|'repair'; reason?:string; words:number; minimum?:number; maximum?:number }>;
  contexts?: Array<{ relevance: 'strong' | 'weak'; recentTurns: number; estimatedTokens: number; inputBudget: number; compressed: string[]; layers: Record<string, number> }>;
  stages: Record<string, { calls: number; ms: number; errors: number }>;
  models: Array<{ model: string; thinking: boolean; input: number | null; output: number | null; cached: number | null; reasoning: number | null; durationMs?: number; firstActivityMs?: number; firstTextMs?: number; grossCny?: number | null; cacheAdjustedCny?: {min:number;max:number}|null; tariff?: unknown; round?: number; attempt?: number; purpose?: AssistantModelPurpose; promptFingerprint?: string; configurationFingerprint?: string; failure?: AssistantModelDiagnostic & { upstreamStatus?: number } }>;
  timing?: { version: 1; receivedAt?:number; claimedAt?:number; poolStartMs?:number; queueWaitMs?:number; requestReadyMs?: number; firstProgressMs?: number; responseReadyMs?: number; firstAnswerFromReceiptMs?:number; finishedFromReceiptMs?:number };
  toolTimings?: Record<string, { calls: number; ms: number; errors: number }>;
  embeddings: Array<{ model: string; tokens: number | null; grossCny?: number | null; tariff?: unknown }>;
  searches: Array<{ provider: string; requests: number | null; grossCny: number | null; tariff: unknown }>;
  reranks: Array<{ model: string; candidates: number; tokens: number | null; ms: number; status: string; grossCny: number | null; tariff?: unknown }>;
  policy: { version: string; thinking: AssistantThinkingMode; release?: string };
  tools: Record<string, number>;
  retrievals: Array<{ mode: string; reason?: string; generation?: string; expectedGeneration?:string;releaseId?:string;expectedReleaseId?:string;indexReady?:boolean;coverage?:{pages:number;bodyPages:number;navigationOnly:number;structuredPages:number;datedPages:number};degradedMs?:number;alert?:boolean;hits: Array<{ id: string; href: string; score?: number }> }>;
  cost?: { grossCny: number; unpricedCalls: number };
}
const scope = new AsyncLocalStorage<AssistantMetrics>();
const traces = new WeakMap<AssistantMetrics, ReturnType<typeof assistantTrace>>();
export function recordAssistantRoute({intent,level,basis}: AssistantRoute) {
  const metrics = scope.getStore();
  if (metrics) metrics.route = {intent,level,basis};
}
export function recordAssistantTurn(turn: Pick<NonNullable<AssistantMetrics['turn']>,'from'|'operation'>) {
  const metrics = scope.getStore();
  if (metrics) metrics.turn = turn;
}
export function startAssistantPhase(phase: AssistantPhase) {
  const metrics = scope.getStore();
  return metrics && traces.get(metrics)?.begin(phase);
}
// Record categories, never the wording of a rejected claim or user-supplied term.
export function recordAssistantReviewCheck(before: string | undefined, after: string | undefined, textChanged: boolean) {
  const metrics = scope.getStore();
  if (metrics && (metrics.reviewChecks?.length ?? 0) < 8) {
    (metrics.reviewChecks ??= []).push({ before: before?.split(':',1)[0], after: after?.split(':',1)[0], textChanged });
  }
}
/** Called only after the durable draft write completes. */
export function recordAssistantPersistedAnswer(answer:string) {
  const timing=scope.getStore()?.timing;
  if (answer.trim() && timing?.receivedAt!==undefined) timing.firstAnswerFromReceiptMs ??=Math.max(0,Date.now()-timing.receivedAt);
}
/** Counts and static codes only; no rejected answer text in production logs. */
export function recordAssistantPlanCheck(value:NonNullable<AssistantMetrics['planChecks']>[number]) {
  const metrics=scope.getStore();
  if(metrics && (metrics.planChecks?.length ?? 0)<8)(metrics.planChecks ??= []).push(value);
}
/** Static reason codes only; no question, draft, identifiers or source text. */
export function recordAssistantAnswerRejection(reason: string) {
  const metrics = scope.getStore();
  if (metrics && (metrics.answerRejections?.length ?? 0) < 8) (metrics.answerRejections ??= []).push({ reason });
  diagnosticLog('site_assistant_answer_rejected', { requestId: currentDiagnosticRequestId(), reason }, true);
}
export function recordAssistantContextSelection(value: NonNullable<AssistantMetrics['contexts']>[number]) {
  const metrics = scope.getStore();
  if (metrics && (metrics.contexts?.length ?? 0) < 24) (metrics.contexts ??= []).push(value);
}
export function recordAssistantStage(name: string, ms: number, failed: boolean, tool?: string) {
  const metrics = scope.getStore();
  if (!metrics) return;
  const stage = metrics.stages[name] ??= { calls: 0, ms: 0, errors: 0 };
  stage.calls++; stage.ms += Math.round(ms); stage.errors += Number(failed);
  if (tool) {
    metrics.tools[tool] = (metrics.tools[tool] ?? 0) + 1;
    const timing = (metrics.toolTimings ??= {})[tool] ??= { calls: 0, ms: 0, errors: 0 };
    timing.calls++; timing.ms += Math.round(ms); timing.errors += Number(failed);
  }
}
const token = (value?: number) => Number.isSafeInteger(value) && value! >= 0 ? value! : null;
export function recordAssistantModel(model: string, thinking: boolean, origin = '', step: { round?: number; attempt?: number; purpose?: AssistantModelPurpose; promptFingerprint?: string; configurationFingerprint?: string } = {}) {
  const started = performance.now();
  const endProvider = startAssistantPhase('provider');
  const entry: AssistantMetrics['models'][number] = { model, thinking, ...step, input: null, output: null, cached: null, reasoning: null };
  scope.getStore()?.models.push(entry);
  const finish = (usage?: LanguageModelUsage, failure?: AssistantMetrics['models'][number]['failure']) => {
    endProvider?.();
    entry.durationMs ??= Math.max(0, Math.round(performance.now() - started));
    if (usage) {
      entry.input = token(usage.inputTokens); entry.output = token(usage.outputTokens);
      entry.cached = token(usage.inputTokenDetails?.cacheReadTokens); entry.reasoning = token(usage.outputTokenDetails?.reasoningTokens);
      Object.assign(entry, assistantPrice(model, origin, entry.input, entry.output, entry.cached));
    }
    if (failure) {
      entry.failure = failure;
      diagnosticLog('site_assistant_model_failure', { requestId: currentDiagnosticRequestId(), model, ...step, ...failure }, true);
    }
  };
  return Object.assign(finish, { chunk(type: string) {
    // Count actual provider output, not synthetic SDK start/keepalive frames.
    if (!['text-delta','reasoning-delta','tool-input-delta','tool-call'].includes(type)) return;
    const ms = Math.max(0, Math.round(performance.now() - started));
    entry.firstActivityMs ??= ms;
    if (type === 'text-delta') entry.firstTextMs ??= ms;
  } });
}
export function recordAssistantEmbedding(model: string, origin = '') {
  const entry = { model, tokens: null as number | null };
  scope.getStore()?.embeddings.push(entry);
  return (tokens?: number) => { entry.tokens = token(tokens); Object.assign(entry, assistantPrice(model, origin, entry.tokens)); };
}

/** Provider search intent counts estimate cost; only the provider bill establishes charges. */
export function recordAssistantSearch(origin: string) {
  const beijing = origin === 'https://dashscope.aliyuncs.com' || /^https:\/\/ws-[a-z0-9]+\.cn-beijing\.maas\.aliyuncs\.com$/.test(origin);
  const entry = { provider: 'bailian-search', requests: null as number | null, grossCny: null as number | null,
    tariff: beijing ? { version: 'bailian-web-turbo-2026-10-23', perRequest: 0.003, basis: 'provider_search_intents_estimate', source: 'https://help.aliyun.com/zh/model-studio/web-search/' } : null };
  scope.getStore()?.searches.push(entry);
  return (count?: number) => {
    entry.requests = token(count);
    entry.grossCny = beijing && entry.requests != null ? entry.requests * 0.003 : null;
  };
}

let degradation:{since:number;lastAlert:number}|undefined;
export function assistantRetrievalHealth(value:{mode:string;reason?:string},now=Date.now()) {
  if(value.mode==='hybrid'){degradation=undefined;return {degradedMs:0,alert:false};}
  // Local fallback is recorded after the cause. It must not begin an incident
  // merely because a healthy hybrid search returned no relevant candidates.
  if(value.mode==='local_lexical' && !degradation)return {degradedMs:0,alert:false};
  degradation ??={since:now,lastAlert:0};
  const degradedMs=Math.max(0,now-degradation.since);
  const alert=degradedMs>=15*60_000 && now-degradation.lastAlert>=15*60_000;
  if(alert)degradation.lastAlert=now;
  return {degradedMs,alert};
}
export function recordAssistantRetrieval(value: AssistantMetrics['retrievals'][number]) {
  const health=assistantRetrievalHealth(value);
  if(health.alert && !process.env.VITEST)console.warn(JSON.stringify({event:'site_assistant_retrieval_degraded',mode:value.mode,reason:value.reason,degradedMs:health.degradedMs}));
  const metrics = scope.getStore();
  if (metrics && metrics.retrievals.length < 30) metrics.retrievals.push({ ...value,...health, hits: value.hits.slice(0, 6).map(hit => ({ id: hit.id, href: hit.href, ...(hit.score == null ? {} : { score: Number(hit.score) }) })) });
}

export function recordAssistantRerank(model: string, candidates: number, origin = '') {
  const entry: AssistantMetrics['reranks'][number] = { model, candidates, tokens: null, ms: 0, status: 'pending', grossCny: null };
  scope.getStore()?.reranks.push(entry);
  return (status: string, ms: number, tokens?: number) => {
    entry.status = status; entry.ms = ms; entry.tokens = token(tokens);
    recordAssistantStage('rerank', ms, status !== 'success');
    Object.assign(entry, assistantPrice(model, origin, entry.tokens));
  };
}

function safeResponse(result: AssistantAnswer) {
  // Explicit allowlist; never serialize a request, history, image or provider object.
  const value = JSON.stringify({ sources: result.sources, actions: result.actions, artifacts: result.artifacts }, (_key, item) => typeof item === 'string' ? redactAssistantText(item) : item);
  // Completion journals cap UTF-8 bytes, not JS string length. Leave room for
  // the full answer and telemetry, including Chinese text and emoji.
  return Buffer.byteLength(value, 'utf8') <= 110_000 ? JSON.parse(value) : { sources: result.sources.slice(0, 12).map(s => ({ ...s, title: redactAssistantText(s.title).slice(0,120), href: redactAssistantText(s.href).slice(0,2000) })), truncated: true };
}
const faultId = randomUUID();
const health = { pendingCompletions: 0, failedWrites: 0, lastFailureAt: null as string | null, lastWriteAt: null as string | null };
export function assistantMonitorHealth() { return { ...health }; }
let pending = 0;
async function bestEffort(run: () => Promise<unknown>) {
  // Bound queued writes too, including when the database is unreachable.
  if (pending >= 8) { failed(); return; }
  pending++;
  try { await run(); health.lastWriteAt = new Date().toISOString(); }
  catch { failed(); }
  finally { pending--; }
}
function failed() {
  health.failedWrites++; health.lastFailureAt = new Date().toISOString();
  if (!process.env.VITEST) {
    try {
      const directory=assistantOutboxDirectory();mkdirSync(directory,{recursive:true,mode:0o700});
      const path=join(directory,faultId+'.fault'),tmp=path+'.tmp';
      const fd=openSync(tmp,'w',0o600);try{writeFileSync(fd,JSON.stringify({id:faultId,failures:health.failedWrites,at:health.lastFailureAt}));fsyncSync(fd);}finally{closeSync(fd);}
      renameSync(tmp,path);
    } catch { /* A simultaneous disk and DB outage is exposed by the external heartbeat. */ }
  }
  diagnosticLog('assistant_monitor_write_failed', { failedWrites: health.failedWrites }, true);
}
export interface AssistantMonitorInput { trace?:ReturnType<typeof assistantTrace>; uid: number | null; question: string; lang: string; model: string; streaming: boolean; imageCount: number; historyCount: number; startedAt?: number; receivedAt?:number; claimedAt?:number; poolStartMs?:number; conversationId?: string; parentId?: string; retryOf?: string; scope?: 'chat' | 'index'; thinking?: AssistantThinkingMode }
export async function startAssistantMonitor(input: AssistantMonitorInput, run: QueryRunner = write) {
  const id = randomUUID(), started = input.startedAt ?? performance.now();
  const startedAt = new Date(Date.now() - (performance.now() - started)).toISOString();
  const metrics: AssistantMetrics = { stages: {}, models: [], embeddings: [], searches: [], reranks: [], tools: {}, retrievals: [], policy: { version: ASSISTANT_POLICY_VERSION, thinking: input.thinking ?? 'auto', ...(/^[a-f0-9]{7,40}$/.test(process.env.SITE_ASSISTANT_RELEASE_SHA ?? '')?{release:process.env.SITE_ASSISTANT_RELEASE_SHA}:{}) } };
  const trace = input.trace ?? assistantTrace(started);
  traces.set(metrics, trace);
  if(input.receivedAt!==undefined && input.claimedAt!==undefined)metrics.timing={version:1,receivedAt:input.receivedAt,claimedAt:input.claimedAt,poolStartMs:input.poolStartMs,queueWaitMs:Math.max(0,input.claimedAt-input.receivedAt)};
  let firstAnswer: number | null = null, partial = '', finished = false;
  // Admission is durable before consuming quota or calling a paid model.
  try {
    await run(`INSERT INTO site_assistant_requests (id,user_id,status,lang,model,streaming,image_count,history_count,question,started_at,conversation_id,parent_id,retry_of,scope)
      VALUES (?,?,'running',?,?,?,?,?,?,?,?,(SELECT id FROM site_assistant_requests WHERE id=?::uuid AND user_id=? AND conversation_id=?::uuid),(SELECT id FROM site_assistant_requests WHERE id=?::uuid AND user_id=? AND conversation_id=?::uuid),?)`, [id, input.uid, input.lang, input.model, input.streaming, input.imageCount, input.historyCount, redactAssistantText(input.question).slice(0, SITE_ASSISTANT_QUESTION_MAX_LENGTH), startedAt, input.conversationId ?? id, input.parentId ?? null, input.uid, input.conversationId ?? id, input.retryOf ?? null, input.uid, input.conversationId ?? id, input.scope ?? 'chat']);
  } catch { failed(); throw new Error('Assistant monitoring unavailable'); }
  return {
    id,
    ready() { (metrics.timing ??= { version: 1 }).requestReadyMs = Math.max(0, Math.round(performance.now() - started)); },
    progress() { (metrics.timing ??= { version: 1 }).firstProgressMs ??= Math.max(0, Math.round(performance.now() - started)); },
    async run<T>(callback: () => Promise<T>) {
      const end = trace.begin('dispatch');
      try { return await scope.run(metrics, callback); } finally { end(); }
    },
    text(answer: string) {
      if (!answer.trim()) return;
      firstAnswer ??= Math.round(performance.now() - started);
      partial=answer.slice(0,SITE_ASSISTANT_ANSWER_MAX_LENGTH);
    },
    async finish(status: 'success' | 'error' | 'cancelled' | 'rejected', error?: string, result?: AssistantAnswer) {
      if (finished) return;
      finished = true;
      const duration = Math.round(performance.now() - started);
      if (metrics.timing && input.receivedAt!==undefined) {
        metrics.timing.finishedFromReceiptMs=Math.max(0,Date.now()-input.receivedAt);
        if (status==='success' && result?.answer.trim()) metrics.timing.firstAnswerFromReceiptMs ??=metrics.timing.finishedFromReceiptMs;
      }
      if (status === 'success') (metrics.timing ??= { version: 1 }).responseReadyMs = duration;
      if (metrics.turn) {
        metrics.turn.to = result && assistantAnswerContext(result)?.queryScope?.kind;
        metrics.turn.outcome = status !== 'success' ? 'failed' :
          result?.clarificationOptions?.length ? 'clarification' :
          result?.answer.trim() || result?.artifacts?.length || result?.actions?.length ? 'answered' : 'empty';
      }
      metrics.trace = trace.snapshot();
      const calls = [...metrics.models, ...metrics.embeddings, ...metrics.searches, ...metrics.reranks];
      metrics.cost = { grossCny: calls.reduce((n, call) => n + (call.grossCny ?? 0), 0), unpricedCalls: calls.filter(call => call.grossCny == null).length };
      const snapshot = JSON.parse(JSON.stringify(metrics));
      if (Buffer.byteLength(JSON.stringify(snapshot), 'utf8') > 64_000) {
        snapshot.retrievals = snapshot.retrievals.map((item: AssistantMetrics['retrievals'][number]) => ({ ...item, hits: [] }));
        snapshot.retrievalDetailsTruncated = true;
      }
      const item = { id, createdAt: startedAt, params: [status, error ?? null, new Date().toISOString(), duration, firstAnswer, redactAssistantText(result?.answer ?? partial).slice(0, SITE_ASSISTANT_ANSWER_MAX_LENGTH), result ? safeResponse(result) : null, snapshot, result ? assistantAnswerContext(result) ?? null : null, id] };
      // Disk journal survives PM2 reloads and DB outages. Test runners supply their own DB.
      let path: string | undefined;
      if (run === write) { try { path = await saveAssistantCompletion(item); } catch { failed(); } }
      try {
        await applyAssistantCompletion(item, run);
        if (path) await removeAssistantCompletion(path);
        health.lastWriteAt = new Date().toISOString();
      } catch {
        failed();
        if (path) health.pendingCompletions++;
        else throw new Error('Assistant completion could not be persisted');
      }
    },
  };
}

/** Pre-auth failures contain no text, images, identity or IP. Bounded code vocabulary only. */
export async function recordAssistantEntry(code: string) {
  if (!['invalid_image','invalid_question','unavailable','vision_unavailable','login_required','wca_link_required','account_forbidden','timeout','recording_unavailable'].includes(code)) code = 'unavailable';
  await bestEffort(() => write(`INSERT INTO site_assistant_entry_daily(day,code,requests) VALUES ((NOW() AT TIME ZONE 'Asia/Shanghai')::date,?,1)
    ON CONFLICT(day,code) DO UPDATE SET requests=site_assistant_entry_daily.requests+1`, [code]));
}

export async function cleanAssistantMonitoring(run: QueryRunner = write) {
  await archiveAssistantDays(run);
  await run(`UPDATE site_assistant_requests SET status='interrupted',error_code='process_interrupted',finished_at=NOW()
    WHERE status='running' AND started_at < NOW() - CASE WHEN scope='index' THEN INTERVAL '20 minutes' ELSE INTERVAL '2 minutes' END`);
  await run(`UPDATE site_assistant_requests SET question=NULL,answer=NULL,response=NULL,assistant_context=NULL,review_note=NULL WHERE id IN (
    SELECT id FROM site_assistant_requests WHERE started_at < NOW() - INTERVAL '30 days'
    AND (question IS NOT NULL OR answer IS NOT NULL OR response IS NOT NULL OR assistant_context IS NOT NULL OR review_note IS NOT NULL) ORDER BY started_at LIMIT 1000)`);
  // A new request may carry an older graph. Its inherited expiry, not the new
  // row's creation date, bounds retention of that copied private content.
  await run(`UPDATE site_assistant_requests SET assistant_context=NULL WHERE id IN (
    SELECT id FROM site_assistant_requests WHERE assistant_context->>'expiresAt' <= ?
    ORDER BY started_at LIMIT 1000)`, [new Date().toISOString()]);
  await run(`DELETE FROM site_assistant_requests WHERE id IN (
    SELECT id FROM site_assistant_requests WHERE started_at < NOW() - INTERVAL '90 days' ORDER BY started_at LIMIT 1000)`);
  await run("DELETE FROM site_assistant_audit WHERE at < NOW() - INTERVAL '90 days'");
  await run("DELETE FROM site_assistant_daily WHERE day < CURRENT_DATE - 730");
  await run("DELETE FROM site_assistant_entry_daily WHERE day < CURRENT_DATE - 730");
  await run('UPDATE site_assistant_monitor_state SET last_cleanup_at=NOW() WHERE id=TRUE');
}
export function startAssistantMonitorCleanup() {
  let busy = false;
  const clean = async () => { if (busy) return; busy = true; try { await bestEffort(async () => {
      health.pendingCompletions = await replayAssistantCompletions(write);
      await replayAssistantFaults(write);
      await cleanAssistantMonitoring();
      await checkAssistantAlerts(write, health.pendingCompletions);
    }); } finally { busy = false; } };
  void clean();
  const timer = setInterval(() => { void clean(); }, 60_000);
  timer.unref();
}
