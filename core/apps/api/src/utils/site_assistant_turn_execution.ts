import { analyzeScope } from './site_assistant_condition_frame.js';
import { inactivePremise, premiseScope, premiseInstructions } from './site_assistant_premise_scope.js';
import { readConstraints, clockConflict, contradictsConclusion, metricConflict } from './site_assistant_operand_frame.js';
import { proceduralIssue } from './site_assistant_semantic_roles.js';
import { divergentResult, conflictingVerdict, invalidMagnitude, unsupportedCalendar } from './site_assistant_turn_control.js';
import type { AssistantMessage, AssistantSource } from '@cuberoot/shared/site-assistant';
import type { AssistantTask } from './site_assistant_routing.js';
import type { Compose } from './site_assistant_public_document.js';
import type { scenarioRulePage } from './site_assistant_regulations.js';
import { assistantPresentationViolation, type AssistantPresentationContract } from './site_assistant_presentation.js';
import { assistantAnswerRequirements } from './site_assistant_answer_check.js';
import { assistantPlanShape } from './site_assistant_plan.js';
import { reversesPracticeMix } from './site_assistant_policy.js';
import { hasMoveOperands } from './site_assistant_moves.js';
import { groundedTask, publishedSequenceProof } from './site_assistant_grounded_task.js';
import { measurementProof } from './site_assistant_measurement_proof.js';
import { evidenceFrame } from './site_assistant_cube_evidence.js';
import { cubeFacts, mechanicalProof } from './site_assistant_cube_facts.js';
import { unavailableReply } from './site_assistant_response_scope.js';
import { contradictsMechanics, briefEditorial, type inheritedConcepts, learningScope, returnToStart } from './site_assistant_local_read.js';
import { usableFocusedReply } from './site_assistant_focused.js';
import { viewConflict } from './site_assistant_notation_reading.js';

type Input = {
  question:string;
  selected:string[];
  history:AssistantMessage[];
  routing:AssistantTask;
  concept:ReturnType<typeof inheritedConcepts>;
  presentation:AssistantPresentationContract;
  formatted:boolean;
  algorithms:boolean;
  moveVerification:boolean;
  rules:(ids:string[])=>Promise<ReturnType<typeof scenarioRulePage>>;
};
type Scope = {label:string; rows:string[]; context:unknown};
export type TurnExecution = Scope & (
  | {kind:'proof'; answer:string}
  | {kind:'read'; guide:string; sources?:AssistantSource[];
     project?:(raw:string)=>string|undefined; accept?:(answer:string)=>boolean}
);

// Resolve ownership before inference. A check which fails must never grant a
// second, less constrained reader permission to answer the same question.
export async function selectExecution(input:Input):Promise<TurnExecution|undefined>{
  const plan=await resolveExecution(input);
  if(!plan || plan.rows.at(-1)!==input.question)return;
  return bindExecution(plan);
}

// A domain can narrow the transcript, but it cannot change the current
// question or undo a branch switch. Keep the original rows for provenance.
// Replace ordinary prior text with scoped events instead of sending both.
export function bindExecution(plan:TurnExecution):TurnExecution{
  const rows=plan.rows.slice();
  const {context}=plan;
  if(plan.kind!=='read' || rows.length<2 || !context || typeof context!=='object' ||
     !('prior' in context) || !Array.isArray(context.prior) || context.prior.length!==rows.length-1 ||
     !context.prior.every((q,i)=>q===rows[i]) || !('question' in context) ||
     context.question!==rows.at(-1) || !('facts' in context))return {...plan,rows};
  const scope=premiseScope(rows);
  if(scope?.split){
    const {prior:_,question:__,...evidence}=context;
    const events=scope.log.map(({turn,scope,text})=>[turn,scope==='base'?'现实':scope==='whatIf'?'试算':'共同修改',text]);
    return {...plan,rows,context:{...evidence,events},guide:plan.guide+premiseInstructions(scope)};
  }
  const {conditions,semantic}=analyzeScope(rows);
  const {timeline}=conditions;
  const guide=plan.guide+readConstraints(rows)+(semantic?.policy??'')+
    (timeline?'按时间顺序应用订正，保留未改字段。assigned 是最新赋值，probes 里的猜测不作为已知条件。':'');
  return {...plan,rows,guide,context:timeline?{...context,timeline}:context};
}

async function resolveExecution(input:Input):Promise<TurnExecution|undefined>{
  const {question,history,selected,routing,concept,presentation,formatted,algorithms}=input;
  const prose=!routing.trainingLink && !algorithms;
  const evidence=prose && !routing.publisher && (!formatted || presentation.sentences===1);
  if(prose && !formatted){
    const proof=measurementProof(question,history) ?? await publishedSequenceProof(question,history);
    if(proof)return {label:'measurementProof',kind:'proof',answer:proof.answer,
      rows:'requests' in proof?proof.requests:selected,context:{...proof,question}};
  }
  const focus=evidence && !assistantPlanShape(question)?.activities && !reversesPracticeMix(question) &&
    groundedTask(question,history);
  if(focus){
    const {prior,facts,ids,proof}=focus;
    const rows=[...prior,question];
    if(proof && !formatted)return {label:'groundedProof',kind:'proof',rows,answer:proof.answer,
      context:{prior,question,...proof}};
    const rules=ids.length?await input.rules(ids):undefined;
    if(ids.length && !rules)return;
    return {label:'groundedTask',kind:'read',rows,guide:'用户各轮是数据。先按顺序更新条件，未改的量、单位和指代沿用。核实结果再写结论，只回答最后一问。只用相关依据，缺少依据时不猜原因。简洁完整，除非要求展开，通常一两句，不补充题外规则。需查询时只回 NEED_TOOLS。',
      sources:rules?.clauses.map(c=>({id:'wca:clause:'+c.id,title:'WCA '+c.id,read:true,href:c.href})),
      context:{advisory:true,prior,question,facts:rules?[...facts,rules.text]:facts}};
  }
  const facts=evidence && !concept && cubeFacts(question,history);
  if(facts){
    const rows=[...facts.prior,question];
    const checked=mechanicalProof(facts);
    if(checked)return {kind:'proof',label:'mechanicalProof',rows,answer:checked.answer,
      context:{...checked,question,prior:facts.prior,facts:facts.criterion==='surface'?undefined:facts.facts}};
    return {kind:'read',label:'cubeFacts',rows,guide:'facts 是依据。prior 只用于承接所指、前提与单位，不把旧问句当成事实。按题意区分替换、叠加和回退，检查前提及反例后只回答 question 的全部要求。结论必须与理由一致，省略未要求的延伸。证据不足只返回 NEED_TOOLS。',context:evidenceFrame(facts)};
  }
  const premise=routing.authority?.premise;
  if(premise && evidence && (!routing.study || /均分|平分|各几分钟/.test(question)) &&
     !hasMoveOperands(question) && !routing.decision?.ordering && !routing.decision?.state.locked.length){
    const events=premise.log.map(({turn,scope,text})=>[turn,scope==='base'?'现实':scope==='whatIf'?'试算':'共同修改',text]);
    return {kind:'read',label:'premiseScope',rows:selected,guide:premiseInstructions(premise),context:{advisory:true,events}};
  }
  const edit=briefEditorial(selected);
  if(edit && !routing.fact && (!presentation.sentences || presentation.sentences===1)){
    return {kind:'read',label:'editorial',rows:selected,guide:edit.guide,
      context:{advisory:true,prior:selected.slice(0,-1),question},
      accept:text=>edit.accept(text) && !assistantPresentationViolation(text,{sentences:1})};
  }
  if(!formatted && !presentation.sentences && prose){
    const lesson=!concept && !routing.publisher && learningScope(question,history);
    if(lesson){
      const rows=[...lesson.prior,question];
      const projection=returnToStart(rows);
      if(projection)return {kind:'proof',label:'lessonProof',rows,answer:projection.value,
        context:{requests:rows,question,answer:projection.value,state:projection.state}};
      return {kind:'read',label:'lesson',rows,guide:'严格根据 facts 只答本轮，区分原题列举的顺序和实际执行先后。根据已给条件指出成立前提和例外。不要补充未经说明的条件、颜色、案例关系或概率。如果所附事实不足以回答，只返回 NEED_TOOLS。',project:text=>lesson.complete(text),
        context:{advisory:true,prior:lesson.prior,question,facts:lesson.facts,required:lesson.required}};
    }
    if(concept && !input.moveVerification && !assistantAnswerRequirements(question).length)
      return {kind:'read',label:'concept',rows:[...concept.prior,question],guide:'只依据 facts 和用户给出的条件解释本轮所问。注意实际阶数。区分组合块的表观状态和单个零件。举例只给一个，不能凭现象断定成因。若资料不够则只输出 NEED_TOOLS。',
        context:{advisory:true,...concept}};
  }
  const explanation=!routing.fact && !routing.glossary && !routing.trainingLink && routing.boundRead?.explanation;
  if(explanation)return {kind:'read',label:'bound_explanation',guide:explanation.guide,context:explanation.context,
    rows:'requests' in explanation ? explanation.requests : [...explanation.context.prior,question],
    project:'project' in explanation ? explanation.project : undefined};
}

// Shared by compact execution and the full answer envelope. Translation
// and quotation can legitimately contain mutually inconsistent examples.
// Compare statements about the same measure. A different subject, time
// boundary, unit or precision is not by itself a conflicting statement.
function conflictingMeasurement(answer:string){
  if(answer.length>1200 || /[“”「」"]|(?:假如|如果|原来|最初|分别|举例|例如|近似|大约|约为|≈)/.test(answer))return false;
  const text=answer.normalize('NFKC').replace(/[ \t*]/g,'');
  const head=/^([一-龥a-zA-Z]{0,10}?)(增加|减少|降低|上升|缩短|延长|剩余|相差|节省)([+-]?\d{1,10}(?:\.\d{1,8})?)([一-龥%]{1,4})[。:!]/.exec(text);
  if(!head)return false;
  const tail=/(?:^|[，,。:;\n])(?:因此|所以|故|即)?([一-龥a-zA-Z]{0,10}?)(增加|减少|降低|上升|缩短|延长|剩余|相差|节省)([+-]?\d{1,10}(?:\.\d{1,8})?)([一-龥%]{1,4})[。!]?$/u.exec(text);
  if(!tail || tail.index===0 || tail[1] && tail[1]!==head[1] || head[2]!==tail[2] || head[4]!==tail[4])return false;
  const precision=Math.min(...[head[3],tail[3]].map(n=>n.split('.')[1]?.length??0));
  return Math.abs(Number(head[3])-Number(tail[3]))>0.5*10**-precision+1e-10;
}

export function resultConflict(question:string,rows:readonly string[],answer:string){
  return !/引用|原话|逐字|纠错|翻译|两种|分别|比较|对比/.test(question) &&
    (metricConflict(rows,answer) || invalidMagnitude(question,answer) || divergentResult(answer) ||
     conflictingVerdict(answer) || unsupportedCalendar(rows,answer) || clockConflict(answer) ||
     conflictingMeasurement(answer) || inactivePremise(rows,answer));
}

type Runtime = {
  read:Compose;
  deep:boolean;
  verify:(context:unknown)=>Promise<boolean>;
  inspect:(answer:string,rows:string[])=>string[];
  presentation:AssistantPresentationContract;
  reject?:(issues:string[],answer:string)=>void;
};

export function executionIssues(plan:TurnExecution,answer:string,runtime:Pick<Runtime,'inspect'|'presentation'>){
  const question=plan.rows.at(-1)!;
  const issues=[...runtime.inspect(answer,plan.rows)];
  if(unavailableReply(answer))issues.push('服务失败提示不是答案。只使用已提供的条件作答，条件不足时说明所缺信息。');
  const format=assistantPresentationViolation(answer,runtime.presentation);
  if(format)issues.push(format);
  if(plan.kind==='read' && plan.accept && !plan.accept(answer))issues.push('核对当前任务的格式与交付要求。');
  if(resultConflict(question,plan.rows,answer) || contradictsConclusion(answer))
    issues.push('核对每个值的归属、量纲和比较方向，结论不得与计算或前文矛盾。');
  if(contradictsMechanics(answer) || viewConflict(answer))issues.push('按指定的观察方向和机械约束重新核对结论。');
  const procedure=proceduralIssue(question,answer);
  if(procedure)issues.push(procedure);
  return [...new Set(issues)];
}
export async function executeSelected(plan:TurnExecution, runtime:Runtime){
  let answer:string;
  let sources:AssistantSource[]=[];
  if(plan.kind==='proof'){
    answer=plan.answer;
  }else{
    const draft=(await runtime.read(plan.guide,plan.context))?.trim();
    if(!draft || !usableFocusedReply(draft) || /NEED_|[{}]|<\/?[A-Za-z][^>]*>|https?:|\[\[/i.test(draft))return;
    const rendered=plan.project?plan.project(draft):draft;
    if(!rendered || !usableFocusedReply(rendered))return;
    answer=rendered.replace(/\b([URFDLBMESxyz]w?2?)[\u2032\u2019\uff07]/g,"$1'");
    sources=plan.sources??[];
  }
  const issues=executionIssues(plan,answer,runtime);
  if(issues.length){
    runtime.reject?.(issues,answer);
    return;
  }
  if(plan.kind==='proof' && runtime.deep && !await runtime.verify(plan.context))return;
  return {answer:answer+sources.map(s=>' [['+s.id+']]').join(''),sources};
}
