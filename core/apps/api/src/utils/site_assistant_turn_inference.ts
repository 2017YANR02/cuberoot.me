import {createAssistantModel} from './site_assistant_model.js';
import {recordAssistantStage} from './site_assistant_monitor.js';
import {assistantBudget,compositionKey,turnComposer,silentRetryGate,watchInferenceProgress} from './site_assistant_latency.js';

// One service-wide cooldown for this provider. No prompts or identities.
const flashRetries=silentRetryGate();

export function silentTransportTiming(thinking:boolean,tokens:number){
  if(!thinking)return {silenceMs:1800,reserveMs:1500};
  return tokens<=384 ? {silenceMs:850,reserveMs:2300} : {silenceMs:1000,reserveMs:3200};
}

type Client = ReturnType<typeof createAssistantModel>;
type Completion = ReturnType<Client['complete']>;

// Stable identity for readers which parse and validate their own output.
export const decisionText = () => true;

// One invocation scope per incoming message. Share only standalone, text-only
// computations. Stateful SDK clients own their own native messages, tool IDs,
// streaming callbacks, and recovery transcript, even after a failed attempt.
export function turnInference(startedAt?:number, create = createAssistantModel, streaming=false) {
  const budget = assistantBudget(startedAt);
  const ids = new WeakMap<object,number>();
  let next = 0;
  let retriedStall=false;
  function id(value:object) {
    if(!ids.has(value)) ids.set(value,++next);
    return ids.get(value);
  }
  const reads = new Map<string,Completion>();
  const reused=()=>recordAssistantStage('reuseInference',0,false);
  // A composition can acquire a shorter child deadline. Coalesce requests
  // from the same owner before creating that deadline, never across owners.
  function composer<T>(signal:AbortSignal,run:Parameters<typeof turnComposer<T>>[1]){
    return turnComposer(signal,run,reused);
  }
  const model:typeof createAssistantModel = (...args) => {
    const [config,transport,signal,guide,history,images,memory] = args;
    const client = create(...args);
    let used = false;
    return {
      ...client,
      async complete(options) {
        signal.throwIfAborted();
        const share = !used && !guide && !history?.length && !images?.length && !memory &&
          options.isolated && options.finalOnly && options.allowTools === false && !options.onText && !options.followUp && !options.acceptLocalEnvelope &&
          !options.attempt && !options.round && !options.structuredPlan && !options.onInferenceProgress &&
          (!options.acceptsDecisionText || options.acceptsDecisionText === decisionText) &&
          (!options.purpose || options.purpose==='generation' || options.purpose==='review');
        used = true;
        const run = async () => {
          const start = performance.now();
          const flash=config.model==='deepseek-flash' && config.baseUrl==='https://api.deepseek.com';
          try{
            if(streaming && share && !retriedStall && flash && options.scenarioProse &&
               options.maxTokens<=2048 && options.purpose==='generation' && budget.remaining()>3600){
              // Count only silence. Keep enough of the turn for a second,
              // non-overlapping completion, including a fresh reasoning pass.
              const timing=silentTransportTiming(options.thinking===true,options.maxTokens);
              return await watchInferenceProgress(signal,timing.silenceMs,(child,onInferenceProgress,retry)=>{
                const isolated=create(config,transport,child,guide);
                return isolated.complete({...options,onInferenceProgress,
                  purpose:retry?'transport_retry':'generation'});
              },()=>{
                // Restarting discards the entire in-flight reasoning pass.
                // Reserve a full new pass at the measured mode-specific P95;
                // otherwise keep listening to the original request.
                const restartMs=timing.reserveMs;
                if(retriedStall || budget.remaining()<restartMs || !flashRetries.tryRestart())return false;
                retriedStall=true;
                recordAssistantStage('silentTransport',timing.silenceMs,true);
                return true;
              });
            }
            const value = await client.complete({...options,purpose:options.purpose ?? 'generation'});
            signal.throwIfAborted();
            return value;
          }finally{
            const duration=performance.now()-start;
            budget.observeModel(duration);
            if(flash && options.maxTokens<=4096 && !signal.aborted)flashRetries.slow(duration);
          }
        };
        if(!share) return run();
        const {system,context,acceptsDecisionText,semantic,...policy} = options;
        const key = JSON.stringify([id(config),id(transport),id(signal),!!acceptsDecisionText,
          // A validated task owns its persisted proposal. Do not let an
          // equal text request from a different owner borrow that verdict.
          semantic ? id(semantic) : null,
          compositionKey(system,context,options.purpose==='review'),
          compositionKey('',{...policy,purpose:options.purpose??'generation'},false)]);
        const prior = reads.get(key);
        if(prior) {
          const value = await prior;
          signal.throwIfAborted();
          reused();
          return structuredClone(value);
        }
        // Keep the snapshot private: presentation and citation handlers mutate results.
        const pending = run().then(value=>structuredClone(value));
        reads.set(key,pending);
        try {
          const value = await pending;
          if(!value.answer.trim() || value.calls.length) reads.delete(key);
          return structuredClone(value);
        } catch(error) {
          reads.delete(key);
          throw error;
        }
      }
    };
  };
  return {model,budget,composer};
}
