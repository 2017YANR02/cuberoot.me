import {checkConditions} from './site_assistant_assertions.js';
import { claimPlan, exceedsCommitment } from './site_assistant_execution_snapshot.js';
import { conflictingBinding, resolveConditions, staleAssignment } from './site_assistant_condition_frame.js';
import { countInvariant } from './site_assistant_semantic_roles.js';
import { conflictsWithSample } from './site_assistant_sample_ledger.js';
import { contradictsConclusion, metricConflict } from './site_assistant_operand_frame.js';
import { supersededDraftText } from './site_assistant_response_frame.js';
import { widenedDeadline } from './site_assistant_continuity.js';
import { unsupportedClaims } from './site_assistant_dialogue_frame.js';
import { decodePlan, parseAction, planInstruction, type SemanticPlan } from './site_assistant_semantic_plan.js';
import type { taskJournal } from './site_assistant_semantic_state.js';
import { renderExecution } from './site_assistant_execution_plan.js';
import { usableFocusedReply } from './site_assistant_focused.js';

type Task = NonNullable<ReturnType<typeof taskJournal>>;
type Proposal = NonNullable<ReturnType<Task['proposal']>>;
type Inspect = (value:string, rows:string[])=>string[];

function render(draft:string, frame:Proposal, signed:boolean) {
  const answer = /[{}]/.test(draft)
    ? renderExecution({requests:frame.operands,signed},draft) : draft;
  if (answer && usableFocusedReply(answer) && !/[{}]|tool_call|sourceIds|<\/?(?:assistant|system)>/i.test(answer)) return answer;
}

export function executeSemanticPlan(task:Task, raw:string, inspect:Inspect, signed=false) {
  return execute(task,decodePlan(raw),inspect,signed);
}

function execute(task:Task, plan:SemanticPlan|undefined, inspect:Inspect, signed:boolean) {
  if (!plan || plan.op==='lookup') return;
  if (plan.op==='ask') {
    const options = [...new Set(plan.options)];
    if (options.length < 2 || ![plan.answer,...options].every(usableFocusedReply)) return;
    return {kind:'ask' as const, answer:plan.answer, options};
  }
  const frame=task.proposal(plan);
  if (!frame) return;
  const value=render(plan.answer,frame,signed);
  if (!value || inspect(value,frame.requests).length) return;
  return {kind:'answer' as const,answer:value,frame};
}

// An optional extension to the standard answer envelope. A provider without
// structured binding still uses the ordinary calibrated answer/tool parser.
// Do not store an interpretation until its exact answer passed delivery.
export function semanticBinding(task: Task, inspect: Inspect, signed=false) {
  let pending: { answer:string; frame:Proposal } | undefined;
  let clarification: {answer:string;options:string[]} | undefined;
  let rejected=false;
  return {
    get rejected(){return rejected;},
    input:task.input,
    instruction:planInstruction +
      '\nUse this extension only when answering from user inputs. Use the normal tools for outside facts. Keep answerKind "general" and sourceIds [] alongside op.' +
      '\nRead semanticTask.current as the effective state. semanticTask.versions identifies historical versions only. For exact arithmetic write {{expression}} in answer using active numbers and + - * / ().',
    accept(raw:string) {
      pending=undefined;
      clarification=undefined;
      let data:unknown;
      try { data=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')); }
      catch { return rejected ? false : undefined; }
      if(!data || typeof data!=='object' || !Object.hasOwn(data,'op')) return rejected ? false : undefined;
      rejected=true;
      const {answerKind,sourceIds,needsClarification,clarificationChoices,...action}=data as Record<string,unknown>;
      if(needsClarification!==undefined && needsClarification!==(action.op==='ask'))return false;
      if(clarificationChoices!==undefined){
        if(action.op!=='ask' || (action.options!==undefined &&
            JSON.stringify(action.options)!==JSON.stringify(clarificationChoices)))return false;
        action.options=clarificationChoices;
      }
      if (answerKind!==undefined && answerKind!=='general' ||
          sourceIds!==undefined && (!Array.isArray(sourceIds) || sourceIds.length)) return false;
      const result=execute(task,parseAction(action),inspect,signed);
      if(!result)return false;
      rejected=false;
      if(result.kind==='answer') pending=result;
      else clarification=result;
      return result;
    },
    choices:(text:string)=>clarification?.answer===text ? clarification.options.slice() : undefined,
    // Reuse the verified user branch for delivery checks. A changed answer
    // cannot borrow the scope, verdict or journal from a discarded draft.
    requests:(text:string)=>pending?.answer===text ? pending.frame.requests.slice() : undefined,
    committed:(text:string)=>pending?.answer===text ? structuredClone(pending.frame.entries) : undefined,
  };
}
export type SemanticBinding = ReturnType<typeof semanticBinding>;

// One set of independent checks, applied to the selected user version on
// first delivery and on recovery. Evidence/document checks remain separate.
export function verifyTaskClaims(rows: string[], answer: string, constraints: {
  edits?: string[];
  grounded: boolean;
  checkClaims: boolean;
  claims?: ReturnType<typeof claimPlan>;
  conditions?: ReturnType<typeof resolveConditions>;
}) {
  const issues = new Set<string>();
  const question = rows.at(-1) ?? '';
  if (contradictsConclusion(answer)) issues.add('首句与结论相反。独立核对后只保留一致的结论。');
  if (constraints.edits && supersededDraftText(constraints.edits,answer))
    issues.add('文稿中仍有已被替换的旧值，请只保留当前字段。');
  if (/翻译|译成|英语|英文/.test(question) && widenedDeadline(constraints.edits ?? rows,answer))
    issues.add('保留截止边界，不改变截止点是否包括在内。');
  if (constraints.grounded) return [...issues];
  if (conflictsWithSample(rows,answer)) issues.add('按输入顺序更新数据，保留重复项，重新核算当前统计值。');
  if (metricConflict(rows,answer)) issues.add('重新核对计时成绩与用时的排序方向。');
  const count = countInvariant(rows,answer);
  if (count) issues.add(count);
  if(constraints.claims)for(const issue of checkConditions(constraints.claims.constraints,answer))issues.add(issue);
  if (constraints.claims && exceedsCommitment(constraints.claims,answer))
    issues.add('用户只给了暂定或未确认的信息，不得将它写成明确承诺。');
  if (constraints.checkClaims) {
    for (const issue of unsupportedClaims(rows,answer)) issues.add(issue);
    const fields = constraints.conditions ?? resolveConditions(rows);
    if (staleAssignment(fields,answer) || conflictingBinding(fields,answer))
      issues.add('检查当前字段和单位，按本轮生效的值作答。');
  }
  return [...issues];
}
