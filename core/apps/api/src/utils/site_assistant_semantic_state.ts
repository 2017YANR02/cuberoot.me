import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { AssistantMessage } from '@cuberoot/shared/site-assistant';
import { committedHistory } from './site_assistant_response_scope.js';
import type { SemanticPlan, SemanticPolicy } from './site_assistant_semantic_plan.js';

const index = z.number().int().min(1).max(24);
const offset = z.number().int().nonnegative().max(640);
// Persist only provenance. No additional copy of the question, draft or
// model-generated content. Rehydrate exclusively against committed user turns.
export const semanticJournal = z.array(z.object({
  digest: z.string().regex(/^[a-f0-9]{64}$/),
  base: index.optional(),
  edits: z.array(z.tuple([index,offset,offset,offset,offset])).max(12).optional(),
}).strict()).min(1).max(24);
export type Journal = z.infer<typeof semanticJournal>;
type Entry = Journal[number];
type Row = { id:number; text:string };
type Frame = { rows:Row[]; replaced:string[] };
const digest = (s:string) => createHash('sha256').update(s).digest('hex');

// Exact spans cannot split a decimal, a signed value or a surrogate pair.
function splits(text:string, offset:number) {
  if (offset<=0 || offset>=text.length) return false;
  return /[\uD800-\uDBFF]/.test(text[offset-1]) || /[\uDC00-\uDFFF]/.test(text[offset]) ||
    /\d/.test(text[offset]) && (/[\d+-]/.test(text[offset-1]) || /\d\.$/.test(text.slice(0,offset))) ||
    /\d/.test(text[offset-1]) && /^\.\d/.test(text.slice(offset));
}

// Bind a complete token, not a substring inside an unrelated amount.
// Offsets are UTF-16 because the persisted edit log uses String.slice.
function span(text:string, fragment:string, unique:boolean){
  if(!fragment)return;
  let hit:number|undefined;
  for(let from=text.indexOf(fragment);from>=0;from=text.indexOf(fragment,from+1)){
    if(splits(text,from)||splits(text,from+fragment.length))continue;
    if(hit!==undefined)return;
    hit=from;
    if(!unique)break;
  }
  return hit;
}

// Revision messages can repeat a superseded value (e.g. "from X to Y").
// Do not register it as an operand just because it appears in the edit log.
// Keep unedited rows intact, including the same value in a different field.
function executionInputs(frame: Frame, entries: Journal) {
  const decimal = /\d+(?:\.\d+)?/g;
  const retired = new Set(frame.replaced.flatMap(text=>text.match(decimal) ?? []));
  return frame.rows.map(({id,text})=>!entries[id-1].edits ? text :
    text.replace(decimal, n=>retired.has(n) ? ' ' : n));
}

function replay(inputs: string[], journal: Journal) {
  if (inputs.length !== journal.length) return;
  const frames: Frame[] = [];
  for (const [i, entry] of journal.entries()) {
    const text = inputs[i];
    if (!text || entry.digest !== digest(text) || (i === 0) !== (entry.base === undefined)) return;
    const parent = entry.base ? frames[entry.base - 1] : undefined;
    if (entry.base && !parent) return;
    const rows = parent?.rows.map(r => ({...r})) ?? [];
    const replaced = parent?.replaced.slice() ?? [];
    const spans = new Map<number,number>();
    // All changes read the same parent. Right-to-left application keeps
    // earlier offsets stable even if replacement lengths differ.
    for (const [id, begin, end, from, to] of entry.edits ?? []) {
      const target = rows.find(r => r.id === id);
      if (!target || begin >= end || end > (spans.get(id) ?? target.text.length) ||
          from >= to || to > text.length || splits(target.text,begin) || splits(target.text,end) ||
          splits(text,from) || splits(text,to)) return;
      spans.set(id, begin);
      replaced.push(target.text.slice(begin,end));
      target.text = target.text.slice(0,begin) + text.slice(from,to) + target.text.slice(end);
      if (target.text.length > 640) return;
    }
    rows.push({id:i+1,text});
    frames.push({rows,replaced});
  }
  return frames;
}

// Resolve saved parent links against the transcript before any specialist
// chooses a topic. Keep the unfiltered transcript for validating future edits.
// Never synthesize assistant messages or reapply a delta to a patched row.
export function activeTranscript(history: AssistantMessage[], question:string, saved?:Journal) {
  if (!saved?.length) return history;
  const pairs=committedHistory(history,question,24).slice(-2*saved.length);
  const inputs=pairs.filter(row=>row.role==='user').map(row=>row.content);
  const frame=replay(inputs,saved)?.at(-1);
  // A journal can be a strict suffix of the restored history even
  // without an undo. Older topics must not become operands again.
  if (!frame || frame.rows.length===saved.length && history.length===pairs.length) return history;
  return frame.rows.flatMap(({id})=>pairs.slice(2*id-2,2*id));
}

export function taskJournal(history: readonly AssistantMessage[], question: string, selected: readonly string[],
    policy: SemanticPolicy, saved?: Journal) {
  if(policy.owner!=='prose')return;
  return openJournal(history,question,selected,policy,saved);
}

function openJournal(history:readonly AssistantMessage[],question:string,selected:readonly string[],
    policy:SemanticPolicy,saved?:Journal){
  if (selected.at(-1) !== question || question.length > 640) return;
  const available = committedHistory(history, question, 24).filter(m => m.role === 'user').map(m => m.content);
  const restored = !policy.reset && saved?.length && saved.length < 24
    ? replay(available.slice(-saved.length),saved) : undefined;
  // A previous checkpoint may contain abandoned alternatives. An explicit
  // selection must agree with either the transcript or its active lineage.
  const parent=selected.slice(0,-1);
  const activeIds=restored?.at(-1)?.rows.map(row=>row.id)??[];
  const start=available.length-(restored?.length??0);
  const activeInputs=activeIds.map(id=>available[start+id-1]);
  const agrees=(rows:readonly string[])=>parent.length===rows.length && parent.every((q,i)=>rows[i]===q);
  const resume=restored && (!parent.length || agrees(activeInputs) || agrees(available.slice(-restored.length)))
    ? restored : undefined;
  if (restored && !resume) return;
  const count = policy.reset ? 0 : resume ? resume.length : selected.length-1;
  if (count >= 24 || count > available.length) return;
  const prior = count ? available.slice(-count) : [];
  if (!resume && prior.some((s,i) => s !== selected[i])) return;
  if (prior.join('').length + question.length > 3200) return;
  const journal: Journal = resume && saved ? structuredClone(saved)
    : prior.map((s,i) => ({digest:digest(s), ...(i ? {base:i} : {})}));
  const frames = resume || replay(prior,journal);
  if (!frames) return;
  const latest = frames.at(-1);
  const current = latest?.rows ?? [];
  const proposal = (plan: SemanticPlan) => {
    if (plan.op === 'lookup' || plan.op === 'ask') return;
    if (plan.op === 'start' && (policy.dependent || policy.anchor !== 'current') && prior.length) return;
    if (policy.anchor === 'prior' && ((plan.op!=='restore' && plan.op!=='edit') ||
        plan.base!==journal.at(-1)?.base)) return;
    const base = plan.op === 'start' ? undefined : plan.base;
    const anchoredEdit = plan.op==='edit' && (policy.anchor==='prior' || policy.anchor==='original');
    if (base && (!frames[base-1] || (plan.op !== 'restore' && !anchoredEdit && base !== prior.length) ||
        (policy.anchor === 'original' && base !== 1))) return;
    const next: Entry = {digest:digest(question), ...(base ? {base} : {})};
    if (plan.op === 'edit') {
      next.edits = [];
      for (const [id, old, value] of plan.changes) {
        const source = frames[plan.base-1].rows.find(r => r.id === id)?.text;
        if (!source || old === value) return;
        const start=span(source,old,true),from=span(question,value,false);
        if(start===undefined || from===undefined)return;
        next.edits.push([id,start,start+old.length,from,from+value.length]);
      }
      next.edits.sort((a,b) => b[1]-a[1]);
    }
    const entries = base ? [...journal,next] : [next];
    const inputs = base ? [...prior,question] : [question];
    const state = replay(inputs,entries)?.at(-1);
    if (!state) return;
    return { entries, active:state.rows.map(row => row.text), operands:executionInputs(state,entries),
      requests:state.rows.map(row => inputs[row.id-1]) };
  };
  // The immutable user transcript supplies provenance. Executable views
  // exclude abandoned branches, even after several read-only continuations.
  return { proposal, resumed:!!resume, size:count,
    lineage:current.map(row=>row.id),
    input:{question, current:structuredClone(current), versions:prior.map((text,i)=>({id:i+1,text,base:journal[i].base}))} };
}

// An executed local transition has already selected its parent. Publish the
// same provenance as a structured proposal, without asking a model to plan
// again. Never treat a redacted view, an undo or a non-contiguous selection
// as a new linear history. In particular a longer saved branch must not
// silently win over a narrower executor selection.
export function completedTransition(history: readonly AssistantMessage[], selected: readonly string[],
    policy: SemanticPolicy, saved?: Journal) {
  const question=selected.at(-1);
  if (!question || selected.length<2 || policy.reset || policy.anchor!=='current') return;
  // A checked local executor and a writer advance the same user lineage.
  // This does not grant executors the right to take model-supplied edits.
  if(policy.owner!=='executor' && policy.owner!=='prose')return;
  const task=openJournal(history,question,selected,policy,saved);
  if (!task || task.lineage.length!==selected.length-1 ||
      task.lineage.some((id,i)=>task.input.versions[id-1].text!==selected[i])) return;
  const frame=task.proposal({op:'continue',base:task.size,answer:''});
  if (!frame || frame.requests.length!==selected.length ||
      frame.requests.some((text,i)=>text!==selected[i])) return;
  return frame.entries;
}
