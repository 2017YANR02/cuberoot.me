// An index into the active user requests, never another transcript. It
// separates the assertions in a question from the proposition being tested.
// Authored drafts, quotes and tool output have their own versioning rules.
import {userClauses} from './site_assistant_semantic_thread.js';
import {scenarioSwitch} from './site_assistant_premise_scope.js';

const proposal=/^(?:那|再|现在)?(?:把|将)?.{0,18}(?:改成|改为|换成|扩大到|增加到|缩小到|调整到)/;
const realized=/实测|实际上|实际为|已经|已确认|确实|更正|记错|刚才说错|修正|补充/;
const probe=/^(?:那|这样|这时|就|据此|现在|到底|究竟|又|还)*(?:能|可否|是否|会不会|是不是|意味着|说明|算不算|足以|如何|怎样|怎么|为什么|要不要|需要|有什么|有多少|多少|哪个|谁|什么|请问)/;
const report=/有把握|原封不动|事实|写进|已知|已确认|现有信息|目前.*(?:写|确定|确认|知道)/;
export function premiseRoles(rows:readonly string[]){
  if(rows.length<2 || rows.length>14 || rows.some(row=>row.length>250 || /[“「"{}<>]|https?:|翻译|逐字|改写|润色|代码|创作|帮我写/.test(row)))return;
  const claims:string[]=[],trials:string[]=[];
  for(const [i,row] of rows.entries()){
    const branch=scenarioSwitch(row);
    const parts=row.split(/[，,；;。？！?!]/).map(x=>x.trim()).filter(Boolean);
    if(!parts.length)continue;
    const question=parts.findIndex(s=>probe.test(s)||/[吗呢么]$/.test(s));
    const end=question<0 ? (/[?？]$/.test(row)?parts.length-1:parts.length) : question;
    const prefix=parts.slice(0,end).join('，');
    if(branch==='whatIf'||(proposal.test(row)&&!realized.test(row)&&branch!=='base')){
      trials.push(String(i+1));
    }else if(prefix && !probe.test(prefix) && !/^(?:换个|给我|继续|只要|只问|帮我|请|告诉|列出|你怎么看|再问|比如|举例|沿用)/.test(prefix)){
      claims.push(String(i+1));
    }
  }
  if(!claims.length && !trials.length)return;
  return {claims,trials,report:report.test(rows.at(-1)!)};
}

export function premisePolicy(rows:readonly string[]){
  const roles=premiseRoles(rows);
  if(!roles)return;
  const notes=['按轮序累加前提，仅替换明确改动的条件。不要把问题本身当断言。'];
  if(roles.claims.length)notes.push('核对第'+roles.claims.join('、')+'轮的陈述部分，已给出的条件不用重问。');
  if(roles.trials.length)notes.push('第'+roles.trials.join('、')+'轮的设定可用于推演，不能据此报告已经发生。');
  if(/呢[?？。]?$/.test(rows.at(-1)!) && /若|要是|如果|假设|实际|相同|换成/.test(rows.at(-1)!))
    notes.push('把本轮新增设定与此前未撤销的条件合并，重新判定，不沿用旧结论。');
  if(roles.report)notes.push('事实摘要只保留用户确认的内容，方案和猜测须排除或明确标注。');
  return notes.join('');
}

// Preserve verbatim clauses and chronology. A predicate tested in a
// previous turn names a target, not another fact to add to the state.
// Derive this projection after branch selection. Never reattach old rows.
export function inferenceEvents(context:unknown,rows:readonly string[]){
  if(rows.length<2 || rows.length>8 || !context || typeof context!=='object' ||
     !('prior' in context) || !Array.isArray(context.prior) ||
     context.prior.length!==rows.length-1 || !context.prior.every((s,i)=>s===rows[i]) ||
     !('question' in context) || context.question!==rows.at(-1) ||
     rows.some(q=>/[“「"{}<>]|https?:/.test(q)))return context;
  const {prior,...data}=context;
  const labels={check:'旧问题',given:'输入',suppose:'假设',amend:'变更',restore:'恢复'};
  const events=prior.map(q=>userClauses(q).flatMap(c=>{
    const split=splitProbe(c.text);
    if(split)return [[labels[c.role==='suppose'?'suppose':'given'],split.basis],[labels.check,split.probe]];
    const probe=c.role==='given' && /(?:多少|几[名次秒人]|呢)[?？]?$/.test(c.text);
    return [[probe?labels.check:labels[c.role],c.text]];
  }));
  if(events.some(parts=>!parts.length))return context;
  const current=rows.at(-1)!;
  const added=/(?:呢|的话)[?？。]?$/.test(current) && !/如何|什么|怎么|哪个|能否|是否|为什么|多少|能[不否]|确定吗/.test(current) &&
    /若|如果|要是|又|实际|亲眼|另外|补充|改为|换成|改成|相同|也|再/.test(current);
  return {...data,events,...(added?{operation:'把当前陈述作为新增条件，重答最近的相关问题。勿反过来要求用旧信息证明新条件。'}:{})};
}

// At a fact-only export the source of every trial-only quantity must
// still be clear. A later confirmation releases the guard. This applies
// to reports, not predictions or quantitative what-if questions.
export function trialOnly(rows:readonly string[]){
  const roles=premiseRoles(rows);
  if(!roles?.report || !/报告|事实|原封不动|已确认|如实/.test(rows.at(-1)!))return [];
  const numbers=(s:string)=>s.match(/\d+(?:\.\d+)?/g)??[];
  const actual=new Set<string>(),trials=new Set<string>();
  for(const [i,row] of rows.entries()){
    const trial=roles.trials.includes(String(i+1));
    if(i>0&&!trial && /确实如此|已经按|已经照|已完成|实测如此|证实了/.test(row))trials.clear();
    for(const n of numbers(row))(trial?trials:actual).add(n);
  }
  return [...trials].filter(n=>!actual.has(n));
}

// The measured population (or interval) is independent of its latest
// value. A request to return to a measure applies it to BOTH snapshots.
// Keep the original source text so the writer cannot infer the measure
// from a previously rendered answer.
export function comparisonScope(rows:readonly string[]){
  if(rows.length<2 || rows.length>8 || rows.some(s=>s.length>160 || /[“「"{}<>]|https?:|翻译|代码|改写|另一个问题|换个话题/.test(s)))return;
  const q=rows.at(-1)!;
  if(!/原先|原来|最初|一开始|原口径|按原|仍按|切回|照旧/.test(q) ||
    !/变化|相差|差了?|增减|[快慢多少高低长短]了|节省|有无改善|提高|降低/.test(q) ||
    /两种|两个口径|新旧口径|分[别开]|对照口径/.test(q))return;
  const filters=rows.slice(0,-1).flatMap((s,i)=>userClauses(s)
    .filter(c=>c.role!=='check' && /只(?:算|看|记|计|统计|考虑|包含)|仅(?:算|看|记|计|统计|考虑|包含)|不含|不计入|口径|排除/.test(c.text))
    .map(c=>({turn:i+1,filter:c.text})));
  if(!filters.length || !rows.slice(0,-1).some(s=>/\d/.test(s)))return;
  return {filters,rule:'先锁定本轮要求的比较范围。把同一个筛选条件分别应用到最初和修改后的数据，再比较两值。只切换统计范围，不撤回数据修改。范围外的变化不计入差值。'};
}

// Recover the proposition boundary even when the user omitted the comma.
// A past question can supply a premise and a probe in the very same clause.
function splitProbe(text:string){
  const match=/^(.{2,90}?)(能否|能不能|能|是否能|可否|可以|足以)(证明|说明|判断|断定|推断|认定|确定|确认|推出|保证)(.{1,72})$/.exec(text);
  if(!match || /不|无法|不能|没法|未必|并非|想|怎样|如何|为什么|可能|有没有|是不是|是否/.test(match[1].slice(-2)))return;
  return {basis:match[1],probe:match.slice(2).join('')};
}

// Only a directly attested time span can justify a temporal restatement.
// The mere presence of a time in a question never constitutes evidence.
export function observationSpan(request:string){
  if(request.length>150 || /[“「"{}<>]|一直|连续|每天|两天|两次|都|各自|跨|规定|必须|前提|只要|仅当|如果.*那么/.test(request))return;
  const parts=request.split(/[，,；;。]/);
  const split=splitProbe(parts.at(-1)!);
  const basis=split?.basis??(parts.length===2?parts[0]:'');
  const probe=split?.probe??parts.at(-1)!;
  if(!basis || parts.length>2 || !/证明|说明|推断|推出|判断|断定|确定|认定|保证/.test(probe) ||
     !/看到|记录|收到|邮件|日志|报告|照片|录像|视频|实测|观察|凭/.test(basis))return;
  const span=/昨天|今天|明天|上周|本周|下周|上月|本月|下月|去年|今年|明年/g;
  const a=basis.match(span),b=probe.match(span);
  if(a?.length!==1 || b?.length!==1 || a[0]===b[0] || /将|预计|预告|预测|计划|预订|保证|不|没|未/.test(basis))return;
  const sameScale=['昨天今天明天','上周本周下周','上月本月下月','去年今年明年'].some(set=>set.includes(a[0])&&set.includes(b[0]));
  if(sameScale)return {basis,observed:a[0],target:b[0]};
}
