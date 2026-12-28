/** All modes share the same delivery target. Hard safety timeouts still apply
 * to required evidence and the user's requested reasoning. Never manufacture a
 * successful answer when only part of the question is verified. */
export const ASSISTANT_TARGET_MS = 5000;
const deliveryReserveMs = 350;

export function assistantBudget(started = performance.now()) {
  const until = started + ASSISTANT_TARGET_MS - deliveryReserveMs;
  const remaining = () => Math.max(0, Math.floor(until - performance.now()));
  // Start the shared allowance lazily, after local routing. Later classifiers
  // cannot restart the clock or spend the primary generation's reservation.
  let intentUntil: number | undefined;
  let observedMs = 0;
  let optionalReviewTaken=false;
  function fits(stage:'secondSearch'|'extraReview'){
    return remaining()>=Math.max(stage==='secondSearch'?2500:1350,observedMs);
  }
  return {
    // Only speculative work is gated. Never cancel a required reasoning
    // pass or an evidence correction to satisfy the delivery target.
    observeModel(ms:number) {
      if(Number.isFinite(ms)) observedMs=Math.max(observedMs,Math.ceil(ms));
    },
    intentMs(deep: boolean) {
      const now = performance.now();
      intentUntil ??= now + 1600;
      return Math.max(0, Math.min(Math.floor(intentUntil - now), remaining() - (deep ? 2800 : 2100)));
    },
    remaining,
    // The published text remains available if the optional vector search
    // stalls. Leave time for synthesis even when a queued turn starts late.
    knowledgeMs(){
      return Math.min(650,Math.max(0,remaining()-Math.max(2100,observedMs)));
    },
    // Only speculative work competes with delivery. A required correction,
    // original evidence read or requested reasoning must still finish.
    fits,
    // An editor and an audit share one optional pass. This reservation is
    // not used for required deep reasoning or a failed evidence check.
    reserveReview(){
      if(optionalReviewTaken || !fits('extraReview'))return false;
      optionalReviewTaken=true;
      return true;
    },
    optional(parent: AbortSignal, maxMs: number) {
      const ms = Math.min(maxMs, remaining());
      return AbortSignal.any([parent, ms > 0 ? AbortSignal.timeout(ms)
        : AbortSignal.abort(new DOMException('Optional work budget exhausted', 'TimeoutError'))]);
    },
    // A final attempt is useful only if there is time for more than its backoff.
    retryFits(backoff: number, minWorkMs: number) {
      return remaining() >= backoff + minWorkMs;
    },
  };
}

// Overlap a slow public origin with a read-only replica, without racing
// their authority. Only a transient failure can release the replica result.
export async function preferPrimarySource<T>(
  primary:()=>Promise<T>, replica:(signal:AbortSignal)=>Promise<T>,
  transient:(reason:unknown)=>boolean, delayMs:number, caller?:AbortSignal,
):Promise<T>{
  caller?.throwIfAborted();
  const controller=new AbortController();
  const signal=caller ? AbortSignal.any([caller,controller.signal]) : controller.signal;
  let pending:Promise<T>|undefined;
  const prepare=()=>{
    if(signal.aborted || pending)return;
    pending=Promise.resolve().then(()=>{signal.throwIfAborted();return replica(signal);});
    // A speculative failure must not reject the official lookup.
    void pending.catch(()=>{});
  };
  const timer=setTimeout(prepare,delayMs);
  try{
    const result=await primary();
    caller?.throwIfAborted();
    return result;
  }catch(error){
    caller?.throwIfAborted();
    if(!transient(error))throw error;
    prepare();
    return await pending!;
  }finally{
    clearTimeout(timer);
    controller.abort();
  }
}

// Required inference keeps thinking enabled. Only choose the bounded provider
// profile for a self-contained text task with no pending evidence or tools.
export function boundedInference(work:{
  thinking:boolean;hasSources:boolean;requiresTools:boolean;hasAttachments:boolean;
  operation?:string;review:boolean;longForm:boolean;
}){
  if(!work.thinking || work.requiresTools || work.hasAttachments || work.hasSources || work.longForm)return false;
  return work.review || ['explain','compose','transform','project','compute'].includes(work.operation??'');
}

// Tool selection is not a second full solution. Use the short reasoning
// profile only to bind a known operation, never to cap a long-form response.
export function focusedSelection(work:{
  thinking:boolean; first:boolean; plain:boolean; focused:boolean;
  grounded:boolean; longForm:boolean; external:boolean;
}){
  return work.thinking && work.first && work.plain && work.focused && !work.grounded &&
    !work.longForm && !work.external;
}

// A request envelope is a set of named fields. Preserve the order of
// values inside it (messages, rows and operands can be positional).
export function compositionKey(system:string,context:unknown,verify:boolean){
  // Compare the request envelope and structured task fields, never reorder
  // a row, array or user-supplied document. Metadata objects are unordered.
  function canonical(value:unknown, depth=0):unknown {
    if(!value || typeof value!=='object' || Object.getPrototypeOf(value)!==Object.prototype)return value;
    const fields=value as Record<string,unknown>;
    return Object.fromEntries(Object.keys(fields).sort().map(key=>[
      key, depth===0 && ['policy','constraints','bindings','conditions'].includes(key)
        ? canonical(fields[key],1) : fields[key],
    ]));
  }
  return JSON.stringify([verify,system,canonical(context)]);
}

// The lifetime is a single request, not an account or conversation.
// A retry after failure is permitted. A verification is not a generation,
// and an optional caller's deadline must not cancel a required inference.
export function turnComposer<T>(parent:AbortSignal,run:(system:string,context:unknown,verify?:boolean,signal?:AbortSignal)=>Promise<T>,onReuse?:()=>void){
  const results=new Map<string,Promise<T>>();
  return (system:string,context:unknown,verify=false,signal=parent)=>{
    signal.throwIfAborted();
    if(signal!==parent)return run(system,context,verify,signal);
    const key=compositionKey(system,context,verify);
    const saved=results.get(key);
    if(saved){
      onReuse?.();
      return saved;
    }
    const value=run(system,context,verify,signal);
    results.set(key,value);
    void value.then(result=>{if(result==null)results.delete(key);},()=>results.delete(key));
    return value;
  };
}

// A stalled connection is different from a model still reasoning. Watch
// gaps between meaningful tokens of a buffered, side-effect-free read.
// The caller owns a single retry allowance for the whole turn.
export async function watchInferenceProgress<T>(
  parent:AbortSignal, delayMs:number,
  read:(signal:AbortSignal,progress:()=>void,retry:boolean)=>Promise<T>,
  claimRetry:()=>boolean,
):Promise<T>{
  parent.throwIfAborted();
  const stalled=new AbortController();
  const signal=AbortSignal.any([parent,stalled.signal]);
  let retry=false;
  const timer=setTimeout(()=>{
    if(parent.aborted || !claimRetry())return;
    retry=true;
    stalled.abort(new DOMException('No inference progress','TimeoutError'));
  },delayMs);
  let listening=true;
  try{
    const value=await read(signal,()=>{if(listening && !signal.aborted)timer.refresh();},false);
    parent.throwIfAborted();
    if(!retry)return value;
  }catch(error){
    parent.throwIfAborted();
    if(!retry)throw error;
  }finally{
    listening=false;
    clearTimeout(timer);
  }
  // The first transport has stopped. Never race two paid completions.
  parent.throwIfAborted();
  return read(parent,()=>{},true);
}

// A silent first token can indicate provider-wide congestion. When even a
// short generation takes several seconds, keep waiting on the original
// connection instead of discarding it for another call to the same queue.
// This gate only controls speculative restarts, never a required generation.
export function silentRetryGate(now=()=>performance.now()){
  let next=0;
  return {
    slow(ms:number){
      if(ms>=3000)next=now()+30000;
    },
    tryRestart(){
      if(now()<next)return false;
      next=now()+3000;
      return true;
    }
  };
}
