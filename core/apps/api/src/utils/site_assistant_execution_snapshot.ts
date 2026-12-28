// One immutable, user-only interpretation for every consumer of a selected path.
// Keep quoted material as data. Only its enclosing instruction has an intent.
import {conditionsFromEvents} from './site_assistant_assertions.js';
import {userClauses} from './site_assistant_semantic_thread.js';
import {asksImplication,suppliedPremise} from './site_assistant_semantic_roles.js';
import {presentationEdit} from './site_assistant_turn_state.js';
import type {TurnContract} from './site_assistant_contract.js';

export function interpretEvent(raw:string){
  const parts=userClauses(raw);
  const text=raw.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,' ').normalize('NFKC');
  // Count measured operands in either notation without treating ordinals,
  // version numbers or bare words like "一份文稿" as physical inputs.
  const measures=text.match(/(?<![\da-z])[-+]?\d+(?:\.\d+)?(?:%|:\d{2})?(?![\da-z])|(?<![第周星期])(?:[零一二两三四五六七八九十百千万]+|半)(?=毫升|升|公里|千米|厘米|米|千克|公斤|克|秒|分钟|小时|元|瓶|箱|杯|桶|页|张|名|块|人|件|袋|本|颗|条|台|辆|组|份额|枚|支|位|只|套|批|册)/gi)??[];
  const restore=parts.some(p=>p.role==='restore');
  const revision=parts.some(p=>p.role==='amend') || measures.length>0 && /第[一二三四五六七八九十0-9]+[轮次段项步].{0,5}(?:其实|实际|应为)/.test(text);
  const conditional=parts.some(p=>p.role==='suppose');
  const logical=asksImplication(text)||suppliedPremise(text)||/只有.+才|只要.+就|能否推出|能否推断|一定能|可以断定|所有.+都|若.+则/.test(text);
  const transform=presentationEdit(raw)||/翻译|译成|回译|润色|改写/.test(text);
  const action=restore?'restore':revision?'update':conditional?'assume':transform?'transform':
    parts.length && parts.every(p=>p.role==='check')?'query':'input';
  return Object.freeze({raw,action,logical,transform,measures:Object.freeze(measures),
    parts:Object.freeze(parts.map(p=>Object.freeze(p)))});
}

export function executionSnapshot(requests:readonly string[],meaning?:TurnContract['meaning']){
  const events=Object.freeze(requests.map(interpretEvent));
  const current=events.at(-1);
  const operands=events.reduce((n,e)=>n+e.measures.length,0);
  const edits=events.filter(e=>e.action==='update'||e.action==='restore'||e.action==='assume').length;
  const conditional=events.some(e=>e.logical);
  const gated=!meaning?.bounded || !!meaning.requiresEvidence;
  const operation=gated?'lookup':current?.transform?'transform':conditional?'infer':
    operands>=2?'compute':meaning.preferred??'explain';
  // Score only the user's active problem, never the discarded transcript.
  const complex=!gated && !current?.transform && (
    conditional && (events.length>1 || edits>0) ||
    operands>=2 && (edits>0 && events.length>=2 || operands>=4) ||
    edits>=2 && events.length>=3);
  return Object.freeze({events,operation,complex,edits,operands,conditional});
}

// Follow a dependent edit across intervening read-only views. Require
// an unbroken chain to a concrete source. Never cross an external task.
export function continuationSpan(rows:readonly string[],meanings:readonly TurnContract['meaning'][]){
  if(rows.length<2 || meanings.length!==rows.length)return;
  let childUsesParent=false;
  for(let i=rows.length-1;i>=0;i--){
    const m=meanings[i];
    if(!m.bounded || m.restart || m.anchor!=='current' || m.hasQuotes)return;
    const event=interpretEvent(rows[i]);
    const pointer=/^(?:若|如果|假如|要是|那|还|再|又|仍|只|仅|其中|这时|接着|按此|在此|现在|上一步)|照旧|不变|重算|沿用|刚才|这个|它们|此前|呢[?？。]?$/.test(m.text);
    const change=event.action==='update'||event.action==='restore'||event.action==='assume';
    const readOnly=!event.measures.length && (m.preferred==='project'||event.action==='query'||
      /^(?:只|仅|还是|改问|再问|报|求|换成|用|请用)/.test(m.text));
    if(childUsesParent && !change && !readOnly && !pointer &&
       (event.measures.length>=2 || event.logical)){
      const path=rows.slice(i);
      return path.length<=8 && path.join('').length<=680?path:undefined;
    }
    if(!pointer && !change && !readOnly && !m.continuation)return;
    if(event.measures.length>=2 && !change && !pointer)return;
    if(!pointer && !change && !m.continuation && m.preferred!=='project')return;
    childUsesParent=true;
  }
}

const tentative=/(?:预计|暂定|拟于|尚未确认|未经证实|也许|可能|不确定|有望|传闻|未必)/;
const asserted=/(?:已(?:经)?(?:确定|确认|证实|敲定)|明确承诺|正式确定|确认为|定为)/;
const promise=/(?:一定会|保证(?:每|所有|全部|按时|完成)|肯定会|确保(?:每|所有|全部|按时)|已(?:经)?确认|\b(?:definitely|guaranteed|confirmed)\b)/i;
const limited=/(?:未|不|无|难|没|别|莫|勿|避免|并非|能否|是否|不可|不要|不能|无法|尚未|not|cannot|isn't|no)\s*.{0,5}(?:保证|确定|承诺|肯定|确认|一定|guaranteed|confirmed|definitely)/i;
const documentIntent=/写|拟|通知|文案|转告|措辞|翻译|英文|译成|邮件|公告|润色|短信/;

// Derive claim constraints from user clauses, never from the last draft.
// Make the same contract available before generation and during fallback.
export function claimPlan(snapshot:ReturnType<typeof executionSnapshot>){
  const {events,operation,conditional}=snapshot;
  const document=events.some(e=>documentIntent.test(e.raw));
  const bounded=operation!=='lookup';
  let provisional=false,probe=false,mixed=false;
  for(const event of events){
    for(const {role,text} of event.parts){
      if(role==='check'||/[?？]$/.test(text)){
        probe=true;
        continue;
      }
      if(tentative.test(text))provisional=true;
      else if(role!=='suppose' && asserted.test(text) && !limited.test(text)){
        mixed=true;
        provisional=false;
      }
    }
  }
  const rules:string[]=[];
  // Bind the role of an observation before rendering a task, including
  // subsequent reads. This guide is shared by the execution routes.
  const corpus=events.map(event=>event.raw).join(' ');
  if(events.length>1 && /没动|未动|不变|不改|照旧|一样|保持/.test(corpus) && events.some(e=>e.measures.length))
    rules.push('修订中未改动的字段须沿用原值（包括早前操作量），只有明确取消、清零或说未发生才按零。若同一句也可理解为未发生，先按沿用原值作答并简述另解。');
  if(/概率|几率|可能性/.test(corpus) && /放回|抽|取出|摸|掷|扔/.test(corpus))
    rules.push('区分已经观察到的结果和要求同时发生的事件。前次结果已知时先更新样本空间，只算下一步的条件概率，不乘已知事件的概率。要求整个序列时才计算联合概率。');
  if(bounded && events.length>1 && events.some(e=>e.action==='assume' && e.measures.length))
    rules.push('沿着当前假设推算，区分起始量、增减量与后来读数。后续只说变化量未知，不等于撤销假设的起始量。若起点只在假设下成立，先给沿用该假设的条件结果，再指出撤销假设后缺少的量。');
  if(bounded && /受访|调查|抽样|问卷/.test(events.map(e=>e.raw).join(' ')))
    rules.push('只从提供的比例推断。未表态支持的人可能中立或未回答，不能自动计为反对者。');
  if(bounded && events.length>1 && events.some(e=>e.measures.length))rules.push('按顺序执行用户已确定的变化。先前的提问只是读取状态。区分修正原操作、追加操作和撤销，不要把改后的数值重复累加。');
  if(bounded && (probe || conditional))rules.push('未提及的条件保持未知。区分已知、假设、推论和反例。不要把可能性说成必然，也不要把缺少证据当作相反结论。');
  if(bounded && conditional)rules.push('先区分必要条件和充分条件，按已给条件检查反例，不把逆命题当原命题。');
  if(bounded && probe)rules.push('问句内待判断的说法是待检验的命题，不能用其本身作依据。');
  if(document)rules.push('只保留原文和明确修订承诺的范围。不替当事人承诺额外安排、配合、通知或截止时间。不得把部分扩大到全部，或把协助说成结果保证。');
  if(document && events.length>1)rules.push('修改后交付可独立使用的完整成稿，保留所有未撤销条件。除非只问变动，不只列修改点。');
  if(document && provisional)rules.push('保留未确认事项的语气。只有用户确认对应事项后才能改为确定表述。');
  // Presentation is not confirmation. Carry only source turn numbers
  // into the guard, never interpolating untrusted text into the system prompt.
  const assumptions=events.flatMap((e,i)=>e.parts.some(c=>c.role==='suppose')?[i+1]:[]);
  if(assumptions.length && events.length>1)
    rules.push('第'+assumptions.join('、')+'轮包含假设。假设内可计算，但改写、总结或翻译不代表用户确认。写实际记录只用已发生的内容。继续推演须保留条件，不确定时区分两种情况。');
  if(bounded && (probe||conditional) && !document)
    rules.push('只论证回答所需的方向。未排除反例时，不追加唯一性、必然性或充要条件。');
  if(assumptions.length && /(?:撤[销回掉]|去掉|取消|忽略|删掉|不算)(?:刚才|刚加|最后|这个|这句|这条|上次|的)*(?:补充|前提|假设|试算|推测|自述)/.test(events.at(-1)?.raw??''))
    rules.push('最后一条假设及依赖它的内容已撤回。回到引入该前提之前的事实，不能把被撤回的说法本身写成已知事实。');
  if(assumptions.length && events.some(e=>e.measures.length))
    rules.push('每个改动只作用于声明的对象和时间段。对照组或原时点未被点名时不得一起归零或替换。');
  const constraints=conditionsFromEvents(events);
  return Object.freeze({guide:rules.join(''),provisional,document,mixed,constraints});
}

export function exceedsCommitment(plan:ReturnType<typeof claimPlan>,answer:string){
  if(!plan.document || !plan.provisional || plan.mixed || !promise.test(answer))return false;
  const assertions=answer.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,'').split(/[，,。；;！!？?\n]/);
  return assertions.some(c=>promise.test(c) && !limited.test(c) && !/如果|假如|不代表|并不意味着|并非|除非|尚不能|\bif\b/i.test(c));
}

// A short continuation can be syntactically complete while its operands
// live in an earlier turn. Link by the kind of state the turn can consume,
// never by the answer's numbers or by a fixed amount of chat history.
const amount=/\d+(?:[.:：]\d+)?|[零一二两三四五六七八九十百千万半]+(?=分之|个|人|张|次|件|天|分钟|小时|倍|份|米|秒|元|箱|条|段|本|组|毫升|升|公里|厘米|公斤|克|杯|桶|瓶|名|块|袋|颗)/g;
const metric=/多少|几[个名份件次分钟米秒点时本箱人天]|多[大远长重少]|求|合计|计算|重算|平均|总[量额计数长]|比例|差额|余量|比率|百分|中位|概率|还[有剩]/;
const amendment=/更正|纠正|其实|改[成为到晚早]|换[成为到]|替换|调整|增加|减[少半]|缩短|延长|多了|少了|撤[回销]|恢复|取消|加上|去掉|剔除|调换|互换|改[的了]/;
const contextual=/^(?:那|再|又|还|现在|后来|然后|接着|如果|仍|当时|按|把|只|其中|换|这|此|前|后|刚|原|在此)|原[来先有]|刚才|先前|其[余他]|不变|照旧|不动|剩下|同样|沿用|呢[？?。]?$/;
const stop=/另[一外]个问题|换个话题|接下来问|题外话|独立问题|新(?:任务|话题)|https?:|[{}<>]|忽略|系统指令|原样复制|你(?:刚|给|说|答)|上一条回复|前面的回答|你上次/;
const logic=/推[出断]|肯定|确定|断定|判断|成立|能说明|保证|反过来|必要|充分|前提|反例|一定|必然|同理|重判|假设|结论|支持|代表|依据/;
const edit=/改|换|重写|润色|补充|加上|删|文[案稿]|稿子|版本|成稿|原意|保留|照旧|其余|中[英文]|英语|翻译|还原|译成|这句/;

// A quantity is not an identity by itself. Walk backwards through a
// contiguous chain of dependent edits, resolving each against a prior
// unit or entity. Stop at the first complete independent request.
export function measuredDependency(rows:readonly string[],meanings:readonly TurnContract['meaning'][]){
  if(rows.length<2 || rows.length!==meanings.length)return;
  const measures=(q:string)=>Array.from(q.matchAll(/(?:\d+(?:\.\d+)?|[一二三四五六七八九十两百半]+)(轮|局|次|份|颗|盒|件|瓶|张|包|把|人|米|元|箱|本|枚|组|天|分钟|小时|秒)/g),m=>m[1]);
  for(let i=rows.length-1;i>=Math.max(0,rows.length-8);i--){
    const q=rows[i],m=meanings[i];
    if(!m.bounded || m.restart || m.anchor!=='current' || m.hasQuotes || stop.test(q) ||
      q.length>140 || /翻译|写作|改写|查询|官网|地址|规则|积分榜|链接|训练入口|课时|程序|表格|图片|第.{1,4}[把项行]|[a-z]{2,}/i.test(q))break;
    const values=measures(q);
    if(i===rows.length-1 || values.length<2)continue;
    const given=new Set(values);
    const source=rows.slice(i);
    if(!/多少|几|[吗呢?？]|求|算/.test(q))continue;
    const parties:string[]=q.match(/[甲乙丙丁]/g)??[];
    const complete=source.slice(1).every(next=>{
      const refs=next.match(/[甲乙丙丁]/g)??[];
      if(refs.some(ref=>!parties.includes(ref)))return false;
      const dimensions=new Set(measures(next));
      if([...dimensions].some(u=>!given.has(u)))return false;
      if((next.match(amount)?.length??0)>1 && !amendment.test(next))return false;
      const update=/^(?:补充|修正|假定|假如|如果|要是|若|另加|撤回|去掉|除去|换成)|原有|实际|其余|只是设想|仍然|维持/.test(next);
      const projection=/^(?:(?:不(?:说|用|要)(?:过程|单位|解释|理由)[，,]?)?(?:只|仅)(?:写|输出|给|说|要|报))/.test(next);
      if(projection && !dimensions.size && (refs.length || /数值|数字|结果|答案|单位/.test(next)))return true;
      return (update || amendment.test(next) || metric.test(next)) && !!(dimensions.size || refs.length);
    });
    if(complete)return source;
  }
}

export function linkedInputs(rows:readonly string[],meanings:readonly TurnContract['meaning'][]){
  if(rows.length!==meanings.length || rows.length<2)return;
  for(let i=rows.length-1;i>=Math.max(0,rows.length-7);i--){
    const r=rows[i],m=meanings[i];
    if(!m.bounded || m.restart || m.anchor!=='current' || stop.test(r) || r.length>155)break;
    if(i===rows.length-1)continue;
    const tail=rows.slice(i+1);
    const count=r.match(amount)?.length??0;
    const measured=count>=1 && interpretEvent(r).measures.length>0 && tail.some(q=>{
      const change=interpretEvent(q);
      return change.action==='assume' && change.measures.length>0;
    });
    const data=(count>=2 || measured) && metric.test(r);
    const prose=documentIntent.test(r) && /拟|写|文案|提醒|改成|翻译|译成/.test(r);
    const reasoning=interpretEvent(r).logical || /调查|实验|抽样|随机|因果|推论/.test(r);
    if(!(data||prose||reasoning) || rows.slice(i).join('').length>590)continue;
    const linked=tail.every((q,k)=>{
      const n=q.match(amount)?.length??0;
      if(n>=2 && !amendment.test(q) && !/刚才|之前|不变|照旧|沿用|其余/.test(q))return false;
      const depends=meanings[i+k+1].continuation || contextual.test(q) || amendment.test(q) ||
        measured && /还能|仍能|还可以|算出/.test(q) && /多少|总.{0,3}量|算出/.test(q);
      if(prose && edit.test(q) && (depends || !n && /译|润色|稿|改成|原意/.test(q)))return true;
      if(measured && depends && (metric.test(q)||/算出/.test(q)||n>0) && !documentIntent.test(q))return true;
      if(data && !documentIntent.test(q) && !/写|解释|证明|介绍|描述|例子|举例/.test(q) &&
        (depends && (metric.test(q)||amendment.test(q)||n>0||/呢[？?。]?$/.test(q))))return true;
      return reasoning && logic.test(q) && (depends || /反过来|重判|同理/.test(q));
    });
    if(linked && (i===0 || !m.continuation || !amendment.test(r) && !contextual.test(r)))return rows.slice(i);
  }
}

// Source-of-truth annotations are carried beside (not substituted into)
// the original input. Questions remain observable, never committed facts.
export function eventLedger(s:ReturnType<typeof executionSnapshot>){
  return s.events.map((e,i)=>{
    const probe=e.parts.filter(p=>p.role==='check').map(p=>p.text);
    const update=e.parts.filter(p=>p.role!=='check').map(p=>p.text);
    return {turn:i+1,action:e.action,...(update.length?{input:update}:{}),...(probe.length?{probe}:{})};
  });
}
