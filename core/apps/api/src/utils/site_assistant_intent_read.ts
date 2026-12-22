import { AssistantSteered } from './site_assistant_execution.js';
import { assistantDeadline } from './site_assistant_diagnostics.js';
import type { assistantBudget } from './site_assistant_latency.js';

// A constrained interpretation pass for supported operations. It cannot issue
// tools, construct URLs, or supply factual results.
export type ReadAssistantIntent=(instruction:string,context:Record<string,unknown>)=>Promise<unknown>;

export function intentJson(text:string):unknown {
  try { return JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')); }
  catch { return undefined; }
}

/** Request-local only. Classifiers can propose operations, never an answer.
 * A missed deadline leaves the original question for the normal planner. */
export function scheduledIntentReader(
  budget: ReturnType<typeof assistantBudget>, parent: AbortSignal, deep: boolean,
  classify: (instruction: string, context: Record<string, unknown>, signal: AbortSignal) => Promise<unknown>,
): ReadAssistantIntent {
  const pending = new Map<string, Promise<unknown>>();
  // A failed optional parser must not start a sequence of competing
  // classifiers. Keep successful reads available to their original callers.
  let failed=false;
  return async (instruction, context) => {
    parent.throwIfAborted();
    const key = JSON.stringify([instruction, context]);
    const existing = pending.get(key);
    if (existing) return existing;
    if(failed)return;
    const ms = budget.intentMs(deep);
    if (ms < 150) return;
    const deadline = budget.optional(parent, ms);
    const result = assistantDeadline(() => {
      deadline.throwIfAborted();
      return classify(instruction, context, deadline);
    }, deadline).then(value=>{
      if(value==null)failed=true;
      return value;
    }).catch(error => {
      failed=true;
      parent.throwIfAborted();
      if (error instanceof AssistantSteered) throw error;
      return undefined;
    });
    pending.set(key, result);
    return result;
  };
}
