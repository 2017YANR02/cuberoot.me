import { assistantToolKey } from './site_assistant_policy.js';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import type { AssistantToolCall, ToolResult, runDataTool } from './site_assistant_tools.js';

export class AssistantSteered extends Error {}
export interface AssistantExecution {
  boundary(): Promise<void>;
  tool(call: AssistantToolCall, key: string, run: () => Promise<ToolResult>): Promise<ToolResult>;
  scope: string;
  bindings?: string;
  messages?: readonly string[];
}
const execution = new AsyncLocalStorage<AssistantExecution>();
export const withAssistantExecution = <T>(state: AssistantExecution, run: () => Promise<T>) => execution.run(state, run);
export const assistantExecutionMessages = () => execution.getStore()?.messages;
export const assistantExecutionBoundary = () => execution.getStore()?.boundary();
/** Keep a bounded set of independent reads in flight. Consume outcomes in
 * planner order so completion order never changes citations or tool IDs. */
export async function readAssistantBatch<T, R>(items: readonly T[], concurrency: 2 | 3 | 4,
  read: (item: T) => Promise<R>, signal?: AbortSignal): Promise<PromiseSettledResult<R>[]> {
  const results = new Array<PromiseSettledResult<R>>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length && !signal?.aborted) {
      const index = next++;
      try { results[index] = { status: 'fulfilled', value: await read(items[index]) }; }
      catch (reason) { results[index] = { status: 'rejected', reason }; }
    }
  }
  await Promise.all(Array.from({length: Math.min(concurrency, items.length)}, worker));
  signal?.throwIfAborted();
  return results;
}

// Only adjacent, validated public lookups may share a wave. Resolve the
// wave lazily so a preceding identity lookup can stop to ask the user first.
// Unknown tools, web budgets, private data and schema-dependent calls are barriers.
export function independentReadBatch(calls: readonly (AssistantToolCall | undefined)[], start:number,
  resolvedPeople:ReadonlySet<string>, called:ReadonlySet<string>, unavailable:ReadonlySet<string>) {
  const batch=new Map<string,Parameters<typeof runDataTool>[0]>();
  for (const call of calls.slice(start,start+4)) {
    if (!call || unavailable.has(call.tool)) break;
    switch (call.tool) {
      case 'person':
      case 'person_competitions':
      case 'person_countries':
        if (!resolvedPeople.has(call.wcaId)) return batch;
        break;
      case 'competitions':
      case 'rankings':
      case 'records':
      case 'glossary':
      case 'recon':
        break;
      default: return batch;
    }
    const key=assistantToolKey(call);
    if (!called.has(key)) batch.set(key,call);
  }
  return batch;
}

// One set of reads per turn. A short preview shares the download with a
// required lookup, but neither subscriber owns the other one's deadline.
export function createTurnReader<T>(turn:AbortSignal,load:(url:string,signal:AbortSignal)=>Promise<T>) {
  type Entry={work:Promise<T>;controller:AbortController;waiting:number;settled:boolean};
  const entries=new Map<string,Entry>();
  function start(url:string):Entry {
    const controller=new AbortController();
    const signal=AbortSignal.any([turn,controller.signal]);
    const entry:Entry={controller,waiting:0,settled:false,work:Promise.resolve().then(()=>{
      signal.throwIfAborted();
      return load(url,signal);
    }).finally(()=>{entry.settled=true;})};
    entries.set(url,entry);
    return entry;
  }
  return async (url:string,caller=turn):Promise<T>=>{
    const signal=caller===turn?turn:AbortSignal.any([turn,caller]);
    signal.throwIfAborted();
    const entry=entries.get(url)??start(url);
    if(entry.settled)return entry.work;
    entry.waiting++;
    return new Promise<T>((resolve,reject)=>{
      const cancel=()=>{
        if(--entry.waiting===0 && !entry.settled){
          entries.delete(url);
          entry.controller.abort(signal.reason);
        }
        reject(signal.reason);
      };
      signal.addEventListener('abort',cancel,{once:true});
      entry.work.then(resolve,reject).finally(()=>signal.removeEventListener('abort',cancel));
    });
  };
}

// Share capacity, never responses, across requests to the same public origin.
// Hand each freed slot directly to the oldest waiter to prevent queue jumping.
const sourceOrigins = new Map<string, { active: number; waiting: Set<() => void> }>();
const sourceConcurrency = 8;
export async function withAssistantSourceSlot<T>(origin: string, signal: AbortSignal, read: (signal: AbortSignal) => Promise<T>): Promise<T> {
  signal.throwIfAborted();
  const pool = sourceOrigins.get(origin) ?? {active: 0, waiting: new Set<() => void>()};
  sourceOrigins.set(origin, pool);
  if (pool.active < sourceConcurrency) {
    pool.active++;
  } else {
    await new Promise<void>((resolve, reject) => {
      const resume = () => {
        signal.removeEventListener('abort', abort);
        resolve();
      };
      const abort = () => {
        pool.waiting.delete(resume);
        reject(signal.reason);
      };
      pool.waiting.add(resume);
      signal.addEventListener('abort', abort, {once: true});
    });
  }
  try {
    signal.throwIfAborted();
    return await read(signal);
  } finally {
    const next = pool.waiting.values().next().value;
    if (next) {
      pool.waiting.delete(next);
      next();
    } else if (--pool.active === 0) {
      sourceOrigins.delete(origin);
    }
  }
}

function canonical(value: unknown): unknown {
  if(Array.isArray(value))return value.map(canonical);
  if(value && typeof value==='object')return Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,item])=>[key,canonical(item)]));
  return value;
}
/** Only validated server calls are cached. Scope-dependent tools bind the full request. */
export async function checkpointAssistantTool(call: AssistantToolCall, run: () => Promise<ToolResult>, scoped=false): Promise<ToolResult> {
  const state=execution.getStore();
  if(!state)return run();
  await state.boundary();
  const key=createHash('sha256').update(JSON.stringify(canonical({version:1,call,bindings:state.bindings,scope:scoped?state.scope:undefined}))).digest('hex');
  return state.tool(call,key,run);
}

const reused = new WeakSet<object>();
export function markAssistantToolReused(result: ToolResult) { reused.add(result); return result; }
export function assistantToolWasReused(result: unknown) { return !!result && typeof result==='object' && reused.has(result); }

export async function limitedText(response: Response, limit: number): Promise<string> {
  if (!response.body) throw new Error('empty response');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) throw new Error('response too large');
      chunks.push(value);
    }
  } finally { await reader.cancel(); }
  return Buffer.concat(chunks).toString('utf8');
}
