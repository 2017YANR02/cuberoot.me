// A scope is a view over user events. It contains no generated premises,
// system instructions from the request, or output from earlier tools.
export type Act='given'|'amend'|'suppose'|'check'|'restore';
const barrier=/换个(?:话题|问题)|新(?:话题|问题)|另(?:一|问)|重新开始|从头开始|忽略|\[\[|[{}<>]|https?:|系统指令|附件|上网|查找|帮我查|来源链接|站内|网站|给.{0,4}链接|打开|入口|最新|当前排名|WCA|官方|条例|判罚|登录|天气|提醒我/i;
const amend=/补(?:一)?(?:个|条)条件|新增(?:条件|规定)|改为|更正|订正|加长|缩短|改成|改到|调整|修正|取代|替换|替掉|代替|换掉|实际|应该是|换成|变成|改用|改订|增加|减少|增至|减至|延长|推迟|提前|交换|补充|更新|取消|反过来|再加|再减|追加|补上|只改|多了|(?<!多)少了|(?:多|少)(?:花|用|走|出|耗|付|收)了?\d|(?:再|又)(?:来|买|添|增|减|去|加|取|放|删|多)\d|改[周到]|加倍|减半|去掉|删掉|核实后.{0,16}是\d/;
const restore=/恢复|撤销|撤回|还原成|改回|退回到|回到|切回/;
const assume=/假设|假如|假定|如果|要是|若|换做|设想/;
const checks=/能否|是否|反推|凭|可以说|就能|能说明|能判断|能认定|能证明|代表|意味着|就一定|肯定|能推出|可以推出|结论|足以|必然/;
const depends=/^(?:那|再|这|它|其余|其中|这样|照|按|刚才|上次|现在|沿用|后来|最后|前者|后者|还|接下来|那么|原先|我说|我想问|其他|别的|他|她|剩下)|不变|照旧|前面|上[一轮]|刚[刚才]|一样|原来|以前|呢[？?。]?$|最初|一开始/;
const quantify=/多少|合计|总共|相差|一共|还差|每[人件次天]|最多|最少|几点|平均|中位|比例|百分|概率|变化量|总数|算一下|重算|剩几|几[名个次分张秒人]/;
const observe=/数据|测量|记录|观察|测试|样本|测验|实验|原因|导致|结果|可靠|归因|判断|依据|证据|调查|推断|推出|说明|条件|证明|确定|推理/;
const quantitativeInput=/\d+(?:[.:：]\d+)?\s*(?:[%％]|[个分秒时次元块人名米厘米克页天支件份张本盒把轮票点组道瓶箱套位条颗枚])/;
const material=/改写|润色|翻译|译成|译回|英文|英语|写一|文案|通知|拟一|写成|句子|措辞/;
function act(s:string):Act{
  // A question about an edit is not confirmation of that edit.
  if(assume.test(s))return 'suppose';
  if(/^(?:谁(?:是|第|最)|(?:最多|至少|最少|恰好|总共|一共|合计)[一-龥]{0,5}几[人名个组份件本次场])/.test(s))return 'check';
  if(/(?:能否|是否|要不要|可不可以|可以).{0,14}(?:改|换|调|撤)|(?:可以吗|行吗|对不对|对吗)$/.test(s))return 'check';
  if(restore.test(s))return 'restore';
  if(amend.test(s) || /(?:互换|反转|调换|对调|颠倒|反过来)(?:了|以后|之后)?$/.test(s))return 'amend';
  // A declarative relation is input, not a challenge to that relation.
  // Keep probes with modal verbs and terminal question marks read-only.
  if(/[\d一二三四五六七八九十]\s*(?:[毫厘千公]?[米克升]|[元人份个秒])\s*(?:相当于|代表|对应|等于|折合)/.test(s) &&
     !/能|能否|是否|几|多少|吗|为何|是不是/.test(s))return 'given';
  return checks.test(s)||/吗$|什么|怎样|怎么|如何|为何|为什么|是不是|有没有|会不会|哪里|何时/.test(s)?'check':'given';
}
// Keep the punctuation of a question until after classification. A quoted
// command is data, and the scope of an if-clause ends at the sentence.
export function userClauses(row:string){
  const clauses:{text:string;role:Act}[]=[];
  let hypothetical=false;
  // Scan once. A malformed or unmatched quote must not backtrack through
  // the rest of the message, nor expose embedded edits as new commands.
  let quote='',start=0;
  for(let i=0;i<row.length;i++){
    const char=row[i];
    if(quote){
      if(char===quote)quote='';
    }else if(char==='“' || char==='「' || char==='"'){
      quote=char==='“'?'”':char==='「'?'」':'"';
    }
    if(i+1<row.length && (quote || !/[，,。；;？?！!\n]/.test(char)))continue;
    const part=row.slice(start,i+1);
    start=i+1;
    const text=part.replace(/[，,。；;？?！!\n]$/,'').trim();
    if(!text)continue;
    const masked=text.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,'_');
    let role=act(masked);
    if(role==='suppose')hypothetical=true;
    // An elliptical what-if applies within its scenario, but a request
    // for permission, a challenge or a quoted change never commits it.
    if(role==='amend' && /呢$/.test(masked) && !/能否|是否|能不能|可不可以|有没有|怎么|为何|为什么|要不要|可否|别|不要|不必|能改|可以/.test(masked))
      role='suppose';
    if(role!=='suppose' && (/[？?]$/.test(part) || /(?:吗|可否|行不行|好不好|对不对)$/.test(masked) ||
       /^(?:是否|能否|可否|要不要|能不能|可不可以|不要|不必|别|不能|不许)/.test(masked)))role='check';
    if(hypothetical && role!=='check')role='suppose';
    clauses.push({text,role});
    if(/[。；;？?！!\n]$/.test(part))hypothetical=false;
  }
  return clauses;
}
function related(before:string,next:string){
  const ignored=/^(?:如果|怎么|什么|是否|如何|这个|多少|可以|我们|一个|需要|帮我|请问|都是|已经|的是|能否|可以|一样|不能|有几|使用|我要)$/;
  return [...next.matchAll(/(?=([一-龥]{2}|[A-Za-z]{2,}))/g)].some(m=>!ignored.test(m[1])&&before.includes(m[1]));
}
export function semanticThread(rows:readonly string[],clauses?:readonly ReturnType<typeof userClauses>[]){
  if(!rows.length || rows.length>8 || rows.some(s=>!s.trim()||s.length>165||barrier.test(s)) || rows.join('').length>660)return;
  const input=rows.slice();
  const roles=input.map((row,i)=>(clauses?.[i]??userClauses(row)).map(c=>c.role));
  const root=input[0], q=input.at(-1)!;
  const numeric=quantitativeInput.test(root) && quantify.test(input.join(' '));
  const evidence=observe.test(root)||checks.test(root);
  const document=material.test(root);
  if(!document && !numeric && !evidence)return;
  for(let i=1;i<input.length;i++){
    const line=input[i];
    const anchored=related(input.slice(0,i).join(' '),line);
    if(!anchored && !depends.test(line) && !roles[i].some(a=>a==='amend'||a==='restore'||a==='suppose'))return;
    if(!anchored && quantitativeInput.test(line) && !numeric && !document && !depends.test(line))return;
    if(!anchored && !depends.test(line) && /^请|帮我|我想|另一|^有个/.test(line))return;
  }
  const checking=checks.test(q)||observe.test(q);
  const kind=document?'draft':numeric && (!checking||quantify.test(q))?'compute':'infer';
  const policy='按时间顺序读用户输入，分句标签按标点对应。given 为题设，amend 只更新点名字段，suppose 在该假设分支内推演，check 只问不改，restore 只回退指定部分。每条变化只应用一次。只答最后一轮，格式服从当前要求。'+
    (kind==='compute'?'在内部核算每步，区分初始量、变化量与终值。改统计口径时仍使用修正后的原始数值。除非用户限制格式，用简短算式给结果和单位。':
     kind==='infer'?'先区分观测、猜测和结论。只能把用户明确陈述的条件当作已知。未提供的信息标成未知，可能性不得写成事实。判断推论时检查反例；不追加无关建议。':
     '除明确改动外，保留最新有效的每项要求，包含角色、时态、地点、日期、数量与包含边界。只交付当前版本。');
  return {kind,roles,policy,rows:()=>input.slice()};
}

// A scoped reader may itself be the final authority on a narrowed view.
// Never refill a redacted, reordered, rolled-back or differently rooted log.
export function completeBranch(selected:readonly string[],transcript:readonly string[]){
  if(selected.length<2 || selected.length>=transcript.length ||
     selected[0]!==transcript[0] || selected.at(-1)!==transcript.at(-1))return;
  const thread=semanticThread(transcript);
  if(!thread || thread.kind==='draft')return;
  let i=0;
  for(const [index,s] of transcript.entries()){
    if(s===selected[i])i++;
    else if(!thread.roles[index].some(a=>a==='amend'||a==='suppose') && !quantitativeInput.test(s))return;
  }
  return i===selected.length?thread:undefined;
}

// Close a reference across an intervening inspection. A shared word
// alone is not enough. The last question must use an earlier subject,
// link to a more recent quantity and depend on the previous context.
export function referencedPremises(rows:readonly string[], selected:readonly string[]){
  const offset=rows.length-selected.length;
  if(offset<=0 || selected.length<2 || !selected.every((s,i)=>s===rows[offset+i]))return;
  const last=selected.at(-1)!;
  if(!depends.test(last) && !/已有|已知|上述|先前|此前|原有|刚才|前述/.test(last))return;
  const measurements=selected.slice(0,-1).join(' ').match(new RegExp(quantitativeInput,'g'))??[];
  if(!measurements.some(value=>last.match(new RegExp(quantitativeInput,'g'))?.includes(value)))return;
  const subjects=(s:string)=>Array.from(s.matchAll(/(?=([一-龥]{2}))/g),m=>m[1])
    .filter(t=>!/^(?:多少|可以|怎么|现在|原来|一个|只有|全部|能否|什么|是否|如果|目前|还是|这个|其中|就是|不变|改为|已经|继续|刚才|只要|人员|结果|情况|怎样|给我)$/.test(t));
  const keys=subjects(last).filter(k=>!selected.slice(0,-1).some(r=>r.includes(k)));
  for(let i=offset-1;i>=Math.max(0,rows.length-8);i--){
    const source=rows[i];
    if(!keys.some(key=>source.includes(key)))continue;
    const path=rows.slice(i);
    if(path.join('').length>660 || path.some(q=>barrier.test(q) || q.length>165) ||
       !path.slice(1,-1).every((q,j)=>{
         const parts=userClauses(q);
         const inspection=parts.some(p=>p.role==='check') && !quantitativeInput.test(q) &&
           !parts.some(p=>p.role==='amend'||p.role==='restore'||p.role==='suppose');
         return inspection || related(path.slice(0,j+1).join(' '),q) &&
           (depends.test(q) || assume.test(q) || amend.test(q));
       }))continue;
    return path;
  }
}

// Check assertions, not mentions in questions, illustrations or negations.
// Report concrete conflicts to the existing single repair transaction.
export function inferenceIssues(thread:ReturnType<typeof semanticThread>,answer:string){
  if(thread?.kind!=='infer')return [];
  const rows=thread.rows();
  const source=rows.join(' ');
  if(/反例|例子|比如|例如|举例|假设一个|虚构|创作|翻译/.test(rows.at(-1)!))return [];
  const assertions=answer.split(/[。！；\n]/).filter(s=>s.trim() &&
    !/例如|比如|未必|不一定|不能|未提供|假如|如果|不代表|无法|不意味着|可能|未说明|没有证据|未证实|不确定|不等于|不足以|假设|并非|若|[?？]/.test(s));
  const issues:string[]=[];
  // A claim of missing evidence must not contradict an explicit premise.
  // Only exact, unrevoked assertions qualify, never an embedded antecedent
  // of a rule, a quotation, an earlier question or a hypothetical.
  if(!/撤|恢复|只留|不再|取消|更正|改为|去掉|删掉|假设|如果|若/.test(source)){
    const given=new Set(rows.flatMap(userClauses).filter(c=>c.role==='given' &&
      !/只有|只要|凡是|所有|可能|据说|未必|不确定|假如|是否|[“”"]/.test(c.text))
      .map(c=>c.text.replace(/^(?:已知|给定)/,'').replace(/\s/g,'')));
    for(const [,quote] of answer.matchAll(/(?<!不)(?:缺少|缺乏|没给出|未给出|未提供|没有说明)\s*[“「"]([^”」"]{4,64})[”」"]/g)){
      if(!given.has(quote.replace(/\s/g,'')))continue;
      issues.push('声称缺少的事实已在用户题设中明确给出。请使用它重新推断，不要把同轮事实当成待证明的问题。');
      break;
    }
  }
  const citations=/研究表明|调查显示|数据显示|实验证明|根据统计|官方公布|权威机构|据报道/;
  if(!citations.test(source) && assertions.some(s=>citations.test(s)))
    issues.push('未给出可核实的引用，不要将一般推测写成调查或权威结论。');
  if(!/证明了|确定是|已证实|只改变|已知|假定|必然|唯一原因是|规定/.test(source) &&
     assertions.some(s=>/足以证明|已经证明|唯一原因是|完全是因为|必定是|可以排除所有|必然是由|一定是因为/.test(s)))
    issues.push('检查是否有其他解释。给定的观察不能直接排除未测量的影响。');
  return issues;
}
