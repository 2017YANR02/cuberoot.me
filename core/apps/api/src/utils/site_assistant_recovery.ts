import {departureState} from './site_assistant_revision_state.js';
import {orderBalance} from './site_assistant_quantity_state.js';
import type {AssistantDurableInput} from '@cuberoot/shared/site-assistant';
import type { AssistantContext } from './site_assistant_context.js';
import { indexedSolveEdit, resolveAo5 } from './site_assistant_calculation.js';

type Entry = {state:string; error?:string|null; payload:AssistantDurableInput; updates:AssistantDurableInput[]};
const units='元|秒|分钟|小时|米|千米|公里|克|千克|毫升|升|个|件|天|份|人|本|包|张|箱|组|段|场|次';
const amount=new RegExp('\\d+(?:\\.\\d+)?(?:'+units+')','g');
const assignment=new RegExp('^(?:把|将|再|现在|如果|改为|改成)?[一-龥]{0,10}(?:改为|换为|调整为|改成|调到|改到|变成|更正为|换成)(\\d{1,5}(?:\\.\\d{1,2})?)('+units+')(?:[，,。]?)(?:其余不变|其他不变|再算一次|重算|总共多少|合计多少|总价呢|结果呢)?[。？?]?$');
function plain(p:AssistantDurableInput){
  return !p.images?.length && !p.references?.length && p.question.length<=180 &&
    !/新话题|另外|换题|重新开始|忽略|撤回|撤销|系统|隐私|地址|账号|密码|电话|邮箱|证件|个人|比赛|联网|查询|网页|[a-z@<>{}]|\d{6}/i.test(p.question);
}
function continues(q:string){
  return /^(?:那(?=总|现在|还|合计|一共|再算|多少|结果)|继续|重算|再算|按刚才|按上|沿用|接着|总共|一共|合计|总价|结果|现在呢|再把|其余|其他|改成|改为)/.test(q) || assignment.test(q);
}

// Rebuild transient, absolute assignments from server-owned inputs only.
// The failed answer, its attachments and its request id never become evidence.
// Replaying a committed successor folds in exactly the same edits as live execution.
export function calculationHistory<T extends Entry>(rows:T[],current:AssistantDurableInput){
  const completed:T[]=[];
  let root='',pending:string[]=[];
  // Only carry an absolute replacement over a transient service failure
  // when the same reducer can bind the whole branch, including its successor.
  let interrupted:string[]=[];
  const compatibleTurn=(p:AssistantDurableInput)=>plain(p) && p.lang===current.lang &&
    (p.provider??'bailian')===(current.provider??'bailian');
  const stable=(parts:string[])=>completed.length>0 && completed.length<=5 &&
    completed.every(r=>!r.updates.length && compatibleTurn(r.payload)) &&
    [departureState,orderBalance].some(project=>{
      const prefix=completed.map(r=>r.payload.question);
      const before=project(prefix);
      const after=project([...prefix,...interrupted]);
      return before && after && JSON.stringify(before)!==JSON.stringify(after) &&
        project([...prefix,...interrupted,...parts]);
    });
  function merge(p:AssistantDurableInput){
    const q=p.question.trim();
    if(interrupted.length){
      const restored=compatibleTurn(p) && !/换个|其他问题|上网|帮我查|不再|撤回|另问/.test(q) &&
        /出发|动身|出门|路程|车程|开场|集合|预约|预算|费用|余额|运费|付款|总价|合计/.test(q) &&
        stable([q]) ? [...interrupted,q].join('。') : undefined;
      interrupted=[];
      if(restored)return restored;
    }
    const next=pending.length && plain(p) && continues(q) ? [...pending,q].join('。') : q;
    pending=[];
    return next;
  }
  for(const row of rows){
    const p=row.payload,q=p.question.trim();
    const compatible=!row.updates.length && compatibleTurn(p);
    if(!compatible)interrupted=[];
    if(row.state==='completed'){
      const merged=compatible?merge(p):q;
      if(!compatible || !continues(q))root=compatible && (q.match(amount)?.length??0)>=2?q:'';
      pending=[];
      completed.push(merged!==q?{...row,payload:{...p,question:merged}}:row);
      continue;
    }
    const transient=row.state==='error' && /^(timeout|model_unavailable|model_output_invalid|model_rate_limited|network)$/.test(row.error??'');
    const m=compatible && root && assignment.exec(q);
    if(transient && !interrupted.length &&
      m && (root.match(amount)??[]).some(token=>token.replace(/^[\d.]+/,'')===m[2]) && !/不改|不要|别|没有|原本|之前|取消|不能/.test(q) && pending.length<3){
      pending.push(q.replace(/[。？?]$/,''));
    }else if(transient && compatible && !pending.length && interrupted.length<3 &&
        /(?:改为|改成|变为|调整为|缩短为|延长到|更正为|改订)[一二两三四五六七八九十零0-9]+(?:分钟|张|件|套|箱|本|盒)/.test(q) &&
        !/不改|别|不要|如果|假如|改回|是否|吗|隐私|换个|增加|加上/.test(q)){
      interrupted.push(q.replace(/[。？?]$/,''));
      if(!stable([]))interrupted=[];
    }else{
      root='';
      pending=[];
      interrupted=[];
    }
  }
  return {completed:completed.slice(-5),question:pending.length || interrupted.length?merge(current):current.question};
}


// A retry is allowed to reconstruct a sequence of absolute edits, never to
// execute arbitrary failed turns. A broken chain invalidates the entire replay.
export function recoverAttemptEdits(rows:Entry[], current:AssistantDurableInput, prior?:AssistantContext) {
  const base=prior?.queryScope;
  if (!prior || base?.kind!=='ao5' || base.pending || prior.interrupted || prior.scenario ||
      current.lang!=='zh' || current.images?.length || current.references?.length) return prior;
  let parent=rows.length-1;  while(parent>=0 && rows[parent].state!=='completed')parent--;
  if(parent<0 || rows.length-parent<2 || rows.length-parent>4) return prior;
  const tail=rows.slice(parent);
  if(tail.some(({payload:p,updates})=>updates.length || p.images?.length || p.references?.length ||
    p.lang!==current.lang || (p.provider??'bailian')!==(current.provider??'bailian')))return prior;
  let scope=base;
  const sameOrigin=(next:typeof base)=>base.original.every((v,i)=>v===next.original[i]);
  for(const row of tail.slice(1)){
    if(row.state!=='error'||!/^(timeout|model_unavailable|model_output_invalid|model_rate_limited|network)$/.test(row.error??''))return prior;
    const q=row.payload.question.trim();
    const edit=indexedSolveEdit(q);
    if(!edit)return prior;
    const target=edit.position-1;
    const next=resolveAo5(q,[],current.lang,scope)?.scope;
    if(!next || next.pending || !sameOrigin(next) || (scope.metric??'trimmed')!==(next.metric??'trimmed') ||
        next.inputs.some((v,i)=>i===target?v.toUpperCase()!==edit.value:v!==scope.inputs[i]))return prior;
    scope=next;
  }
  const turn=resolveAo5(current.question,[],current.lang,scope)?.scope;
  if(!turn || !sameOrigin(turn) || !/第[一二三四五1-5]把|继续|重算|再算|接着|改后/.test(current.question)) return prior;
  return {...prior,queryScope:scope};
}
