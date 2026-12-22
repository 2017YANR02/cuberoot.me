import {contradictsConclusion} from './site_assistant_operand_frame.js';
import {userClauses} from './site_assistant_semantic_thread.js';
// Source-only view shared by short writers. A question is a request, not
// an assertion. A change is applied once, before projecting an answer.
const external=/统计|可选条件|可选项|怎么用|使用方法|https?:|来源|出处|引用|发布|报道|网址|官网|新闻|天气|最新|实时|网页|文献|检索|链接|搜索|政策|规定|法律|药物|诊断|治疗|理财|危险|隐私|上传|附件|图片|站内|账号|主页|功能|项目|规则|比赛|排名|选手|纪录|记录|登录|魔方|公式|训练|WCA|API|[a-z]{5}/i;
const update=/修改|改[为成作]|换成|替换|变成|取消|更正|调整|现在|不再|只在|仅当|重新|变为/;
const restore=/恢复|改回|撤销|回到|还原|最初|原来那/;
const implication=/只[有在].{1,40}才|仅当|当且仅当|只要.{1,40}就|如果.{1,40}(?:就|则)|若.{1,40}则/;
const empirical=/控制变量|固定哪些|隐患|偏差|排除|干扰|可靠|证明|导致|影响|因为|说明|观察|实验|调查|能否|意味着|肯定|一定|推断|结论|判断|为什么|为何|原理|可能|解释|原因/;
export function turnControl(turns:readonly string[]){
  if(!turns.length || turns.length>10 || turns.some(t=>!t.trim() || t.length>260) ||
     turns.join('').length>900 || external.test(turns.join('')))return;
  const question=turns.at(-1)!;
  const events=turns.map((input,index)=>({
    index,kind:restore.test(input)?'restore':update.test(input)?'revision':index?'request':'initial',input
  }));
  const conditional=turns.some(t=>implication.test(t));
  const numeric=turns.some(t=>/\d/.test(t)) && /多少|差|比率|概率|均|总|几|多长|计算|结果|比例|数字/.test(question);
  const explain=turns.some(t=>empirical.test(t));
  if(!conditional && !numeric && !explain && !events.some(e=>e.kind==='revision'||e.kind==='restore'))return;
  // Never resolve a replacement as a second simultaneous law. Retain
  // earlier wording for explicit comparisons and undo operations.
  const policy=[
    turns.length>1?'按时间顺序从用户原文重建当前状态，每次修改只执行一次。新假设覆盖同一字段，保留未变条件。恢复指定字段从原文取值。每个对象独立更新。保留、不动指保留修改后的值。仅重做点名对象，其他的增减继续生效。旧问题的猜测和上次回答都不作事实。仅回答末问。':'',
    conditional?'先把当前规则转成有向蕴含。只在A时才B是B推出A，A是B的必要条件，B是A的充分条件。按最新规则检查逆向、否定及反例；不要沿用被替换的方向。':'',
    numeric?'先按对象和单位核算结果，再写首句。逐项检查计数边界、权重、比较基准。比较不同方案时分别从共同初值重算。增减和撤销先按对象列出仍有效的项目，再从初值结算，不对已更新的中间结果重复扣减。一个结果只报一次。':'',
    explain?'以给定观察为限，区分可行解释与必然结论。核对推断适用范围、混杂因素和反例。提出实验时明确要改变哪个量、哪些量必须保持一致、测什么，以及不同观测分别支持哪一种解释。检查是否把目标变量误固定。不要从一般机制断言具体物品成分、故障或实验结果。':''
  ].filter(Boolean).join('');
  return {events,policy,conditional,explain,numeric,changes:changeLog(turns)};
}

// Eligible only at the last local fallback after capability/source gates.
// A fragment without an identified parent must never start a new thread.
export function premiseContext(turns:readonly string[],followUp:boolean){
  const state=closedInquiry(turns,followUp);
  if(!state || /翻译|润色|撰写|改写|通知|代码|列表|表格|文案|原句|引用|哪年|谁发明|推荐|请查/.test(turns.join('')))return;
  return {operands:state.conditions,question:state.current,policy:state.policy,changes:state.changes};
}

export function divergentResult(answer:string){
  const compact=answer.normalize('NFKC').replace(/[\s*]/g,'');
  // Some providers emit both a preliminary headline and a revised
  // headline. A repair marker alone is not proof of contradiction.
  if(compact.length<=3000 && /修正|更正|重新计算|重新审/.test(compact)){
    const initial=/^([^。!?=\d]{0,22})([+-]?\d+(?:\.\d+)?)(毫升|升|千克|克|厘米|米|分钟|秒|元|人|件|个|次|%)[。!]/.exec(compact);
    const revised=compact.split(/(?:修正后(?:的)?(?:答案|回答|结果)|答案|最终结果)[:为]/).at(-1);
    if(initial && revised && revised!==compact){
      const latest=/^([^。!?=\d]{0,22})([+-]?\d+(?:\.\d+)?)(毫升|升|千克|克|厘米|米|分钟|秒|元|人|件|个|次|%)(?:[。!]|$)/.exec(revised);
      if(latest && (!latest[1] || latest[1]===initial[1]) && latest[3]===initial[3] && +latest[2]!==+initial[2])return true;
    }
  }
  if(compact.length>1500 || /分[别为]|对比|方案[一二]|先前|原先|最初|以前|前后|情形|大约|约为|≈|举例|反例/.test(compact))return false;
  // Bind a residual headline only to a final subtraction in the same
  // unit. A later division (e.g. batches needed) measures something else.
  const residual=/^(?:还)?(?:剩下?|剩余|余下?)(\d+(?:\.\d+)?)([一-龥]{1,3})[。!]/.exec(compact);
  if(residual && !/起初|原有|假如|如果|后来|还可|预计|原本|原来|本来/.test(compact)){
    const balance=/(?:^|[。:;,])(\d{1,12})[-−](\d{1,12})=(\d{1,12})([一-龥]{1,3})[。!]?$/.exec(compact);
    if(balance && balance[4]===residual[2] && +balance[1]-Number(balance[2])===+balance[3] &&
       +balance[3]!==+residual[1])return true;
  }
  // A labelled input section lists operands, not a result headline.
  if(/^(?:题设|已知|有效|原始|给定|当前)(?:条件|数据|信息|输入|前提):/.test(compact))return false;
  const head=/^(?:(?:还)?(?:相差|差|缺|剩|剩余|余下|还需)|[^。!?,;:\d]{0,18}(?:为|是|得|:))?([+-]?\d+(?:\.\d+)?)(%|元|秒|分钟|小时|千米|米|人|次|件|个|克|升|天)(?:[一-龥]{1,4})?[。!,;]/.exec(compact);
  // A final equality with the same unit can contradict the headline
  // even without an explicit self-correction marker.
  const bound=/^(?:至少|至多|最多|最少)([0-9]+(?:\.\d+)?)(千米\/小时|米\/秒|公里\/小时|元|分钟|秒)[。!]/.exec(compact);
  if(bound){
    const result=/(?:至少|至多|最多|最少)(?:为|是)?[^。!?=]{1,64}=([0-9]+(?:\.\d+)?)[)）]?(千米\/小时|米\/秒|公里\/小时|元|分钟|秒)[。!]?$/.exec(compact);
    if(result && result[2]===bound[2] && Number(bound[1])!==Number(result[1]))return true;
  }
  if(!head)return false;
  const tail=/(?:最终(?:答案|结果)?|答案|故结果|结论|所以结果|因此结果)(?:是|为|:)?(?:还)?(?:相差|差|缺|剩|剩余|余下|还需)?([+-]?\d+(?:\.\d+)?)(%|元|秒|分钟|小时|千米|米|人|次|件|个|克|升|天)(?:[一-龥]{1,4})?[。!]?$/u.exec(compact);
  return !!tail && head[2]===tail[2] && Number(head[1])!==Number(tail[1]);
}

// A verification belongs to its evidence snapshot, not to a transient
// object identity. Only exact, tool-free, fully reviewed payloads qualify.
export function reviewReceipts(){
  const receipts=new Set<string>();
  function key(payload:unknown,scope:unknown){
    return JSON.stringify([scope,payload]);
  }
  return {
    mark:(payload:unknown,scope:unknown)=>{receipts.add(key(payload,scope));},
    has:(payload:unknown,scope:unknown)=>receipts.size>0 && receipts.has(key(payload,scope))
  };
}

// Match topic overlap across adjacent turns without equating common
// conversational fragments or taking the assistant's wording as a premise.
const topicTokens=(s:string)=>{
  const tokens=new Set<string>();
  for(const m of s.matchAll(/[a-zA-Z]{2,}|[\u4e00-\u9fff]+/g)){
    const word=m[0].toLowerCase();
    if(/^[a-z]/.test(word)){tokens.add(word);continue;}
    const clean=word.replace(/为什么|怎么样|哪一个|是什么|怎么|到底|是否|还是|不是|我们|一个|两个|之前|以前|这样|如果|现在|多少|改成|能否|可以|什么|有关|相同|重新|一下|只要|给我|帮我|需要|原因|只有|时候/g,' ');
    for(let i=1;i<clean.length;i++)if(clean[i]!==' '&&clean[i-1]!==' ')tokens.add(clean.slice(i-1,i+1));
  }
  return tokens;
};
export function sameSubject(first:string,second:string){
  const words=topicTokens(first);
  return [...topicTokens(second)].some(t=>words.has(t));
}

// A replacement changes one premise; questions and choices of view do not.
// Keep explicit back references separate from asserting an old value anew.
export function changeLog(requests:readonly string[]){
  const steps=requests.map((s,i)=>({i,s}));
  const log:{from:number;to:number;before:string;after:string}[]=[];
  for(const {i,s} of steps){
    for(const match of s.matchAll(/(\d+(?:\.\d+)?)([一-龥]{0,2}?)(?:改为|改成|换成|变更为|更正为|替换为)(\d+(?:\.\d+)?)([一-龥]?)/g)){
      const [,before,unit,after,suffix]=match;
      if(unit && suffix && suffix!==unit[0] || before===after)continue;
      const prior=steps.slice(0,i).filter(t=>t.s.match(/\d+(?:\.\d+)?/g)?.includes(before));
      if(prior.length!==1 || prior[0].s.match(/\d+(?:\.\d+)?/g)?.filter(v=>v===before).length!==1)continue;
      if(log.some(x=>x.before===before))continue;
      log.push({from:prior[0].i,to:i,before,after});
    }
  }
  return log;
}

export function unsupportedCalendar(inputs:readonly string[],answer:string){
  // Relative weekday arithmetic does not uniquely determine an absolute date.
  if(!inputs.length || !inputs.some(q=>/(?:周|星期|礼拜)[一二三四五六日天]/.test(q)) ||
    !inputs.some(q=>/写|提醒|通知|转告|留言|翻译|译成|改成/.test(q)) ||
    inputs.some(q=>/今天|明天|本周|下周|这周|日期|日历|年月|\d+[年月日号]|\d[-/.]\d|[一二三四五六七八九十]+月|[a-z]{3}/i.test(q)))return false;
  return /\d{1,2}月\d{1,2}[日号]|\d{4}-\d\d?-\d\d?|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d/i.test(answer);
}

// Do not route around public/private data sources. Facts which need a
// lookup go to the normal planner even if an earlier turn was self-contained.
export function closedInquiry(requests:readonly string[],hasHistory:boolean){
  if(hasHistory && requests.length<2 || !requests.length || requests.length>8)return;
  const all=requests.join('\n');
  if(all.length>650 || external.test(all) || /教程|练习|程序|写作|翻译|发送|报告|摘要|审核|清单|列出|创作|详细|逐个|推荐|日期|用户|系统|指令|[{}<>]|哪年|代码|视频|消息|上传|症状|温度预报|昨天的新闻|当地|药|安全|治疗|健康|人身|电击|火灾|救援|枪|爆炸|毒|票价|购买|合同|法律|隐私|财务|选项|实时|资料|专利|政策|论文|作者|排名|原文|引文|材料|网站|网络上|打开|登录|个人信息|账号|选手|网址|最新|今天|明年|今年|查找|搜索|谁是|卡片/.test(all))return;
  const state=turnControl(requests);
  if(!state || !(state.explain || state.conditional || state.numeric && /\d+[^\n]*\d+/.test(all)))return;
  return {conditions:state.events.slice(0,-1),current:requests.at(-1)!,changes:state.changes,policy:state.policy};
}

// Require a complete, positive assertion before comparing polarity.
// Negations in quotes, questions and a switch of target are not verdicts.
export function conflictingVerdict(text:string){
  if(contradictsConclusion(text))return true;
  const s=text.normalize('NFKC').replace(/[\s*]/g,'');
  if(/例如|原先|之前|如果|假如|原来|分别|第一|第二|[？?]/.test(s))return false;
  // A quoted premise can occur between two assertions; only compare
  // unquoted predicates at the two ends of the same argument.
  const first=/^(不)?(保留|通过|入选|达标|合格|满足|成立|计入|符合|允许|接受|入围|适用)[。!]/.exec(s);
  if(first){
    const last=/(?:因此|所以|故|由此|因而|综上|最终)[,:]?(?:应该|应当|应|仍然|仍)?(不(?:应该|应当|应)?)?([一-龥]{2})[。!]$/.exec(s);
    if(last && first[2]===last[2] && !!first[1]!==!!last[1])return true;
  }
  if(/[“”"]/.test(s))return false;
  const start=/^(不能|不应|不可以|不会|不|可以|会|应该|应当|应)?([一-龥]{2,6})[。!]/.exec(s);
  if(!start?.[1])return false;
  const end=/(?:故|可见|因此|所以|因而|最终|结论是|综上)[,:]?(不能|不应|不可以|不会|不|可以|会|应该|应当|应)?([一-龥]{2,6})[。!]$/.exec(s);
  return !!end && start[2]===end[2] && start[1].startsWith('不')!==!!end[1]?.startsWith('不');
}

// A directional description already encodes the sign. Never flip the
// value locally: a negative saving can mean the wrong option was chosen.
export function invalidMagnitude(question:string,answer:string){
  if(/带符号|负数|正负|公式|算式|方向|翻译|引用|原文|纠错|举例|反例|净差|负值/.test(question) ||
    !/便宜|节省|少[花付用]|相差|差多少|快多少|慢多少|贵多少|划算/.test(question))return false;
  const m=/(?:便宜|节省|少[花付用]|贵|相差|快|慢)(?:了|约|大约|为)?[-−](\d+(?:\.\d+)?)(?:元|块|秒|分|小时|天)/.exec(answer.normalize('NFKC').replace(/[\s*]/g,''));
  return !!m && Number(m[1])>0;
}

// Normalize a single affirmative implication without giving any derived
// status to an earlier model answer. Ambiguous compound rules stay unbound.
export function premiseEdge(previous:string|undefined,current:string){
  const explicit=/只要|只在|只有|当且仅当|如果|若|一旦|除非/;
  const subject=explicit.test(current)?current:previous;
  const evidenceRequest=current.replace(/^(?:按(?:照)?|沿用|根据|依据|依照)(?:(?:后|上)一?(?:个|条)|刚才的|上述|这个|这条|该)规则[，,]/,'');
  if(!subject || subject.length>100 || external.test(subject+evidenceRequest) ||
    /否定|改回|最初|前一个|前一条|先前|原来|两条|比较|对比|推翻|错误|例子|引号|复制|翻译|原文/.test(current))return;
  const rule=/^(?:已知|假设|若|设|改为|改成|规则为|规则改为)?(只有|只在|只要)([一-龥]{2,14}?)(?:的时候|时)?[，,]?(才|就)([一-龥]{2,14})(?:[，,。；;]|$)/.exec(subject);
  if(!rule || (rule[1]==='只要')!==(rule[3]==='就'))return;
  const [,kind,left,,right]=rule;
  if(left===right || /没有|不|未|无|没|并|或者|同时|以及|可能|或|除非|仅|才|就|吗|呢|是否|如果/.test(left+right))return;
  if(subject!==current && (!/推断|推出|反推|一定|规则|成立|前提/.test(current) ||
     !/^(?:按|根据|沿用|依照).{0,8}(?:规则|前提)/.test(current) && !sameSubject(left+' '+right,current)))return;
  const [sufficient,necessary]=kind==='只要'?[left,right]:[right,left];
  return {sufficient,necessary,entails:[sufficient,necessary]};
}

// A quantified rule and a fact about a subject are different records.
// Evaluate both truth values of each predicate; an absent observation
// never means "false". Unsupported clauses invalidate the whole read.
export function predicateProjection(log:readonly string[]){
  if(log.length<2 || log.length>8 || log.some(q=>q.length>110 ||
    /[a-z0-9<>]|官网|官方|法律|医疗|安全|来源|引用|查找|规定中|是不是|举例|解释|为什么|另一个问题|不是|例外|除非|或者|同时|可能|通常|有时|部分/i.test(q)))return;
  const key=(s:string)=>s.replace(/了/g,'');
  const rule=/^(?:如果|若|假设|已知)?(?:规定|约定|所有|凡是)?(?:可以|能)?([一-龥]{2,10}?)的(?:人|同学|学生|成员|选手)?都(?:可以|能)?([一-龥]{2,10})$/;
  const facts=new Map<string,boolean>();
  let predicates:string[]=[];
  let reverse=false;
  let subject='';
  for(const [index,line] of log.entries()){
    const parts=line.replace(/[？?。]$/,'').split(/[，,。；;：:]/);
    const question=parts.pop()!;
    if(index===0){
      const first=rule.exec(parts.shift()??'');
      if(!first || /没|未|不|无|和|或|且|也|都|的|才|只|应|必|可|能/.test(first[1]+first[2]))return;
      predicates=first.slice(1).map(key);
      if(predicates[0].includes(predicates[1]) || predicates[1].includes(predicates[0]))return;
    }
    let changed=false;
    for(const part of parts){
      if(/^(?:再给|增加|加上|补充|再加)(?:一个|一条)?(?:条件|规则)$/.test(part)){
        if(changed || reverse)return;
        changed=true;
        continue;
      }
      if(/^(?:去掉|删除|撤销)(?:刚|刚刚)?(?:增加|新增|加上|添加)的(?:条件|规则)$/.test(part)){
        if(!reverse || changed)return;
        reverse=false;
        continue;
      }
      if(/^(?:仅|只)?按(?:最初|原来|第一条)(?:的)?(?:规则|条件)?$/.test(part)){
        reverse=false;
        continue;
      }
      if(changed){
        const edge=rule.exec(part);
        if(!edge || key(edge[1])!==predicates[1] || key(edge[2])!==predicates[0])return;
        reverse=true;
        changed=false;
        continue;
      }
      const fact=key(part);
      if(!fact.endsWith(predicates[1]))return;
      const binding=/^([一-龥]{2,4}?)(没有|没|未|已|已经)?$/.exec(fact.slice(0,-predicates[1].length));
      if(!binding || /没|未|已|无|不|谁|别|该|都|或|和|假|若|按|如果|应该|再|又|可能/.test(binding[1]))return;
      subject=binding[1];
      const value=!/没|未/.test(binding[2]??'');
      if(facts.has(subject) && facts.get(subject)!==value)return;
      facts.set(subject,value);
    }
    if(changed || !subject)return;
    const ask=key(question).replace(/^(?:这样|那么|按现有条件|按当前规则|现在|此时)/,'');
    const who=[...facts.keys()].find(person=>ask.startsWith(person))??subject;
    const predicate=ask.replace(new RegExp('^'+who),'').replace(/^(?:可以肯定|可以确定|一定|可以|能否|能|会|肯定|必然)/,'').replace(/吗$/,'');
    // Ellipsis is unambiguous only when this turn repeated the full
    // consequence and the shorter request cannot name the other side.
    const ellipsis=index>0 && /^(?:入|进|参加|通过|领取|获得|加入|使用|申请)$/.test(predicate) &&
      predicates[0].startsWith(predicate) && !predicates[1].startsWith(predicate) &&
      key(line).includes(predicates[0]);
    if(predicate!==predicates[0] && !ellipsis)return;
    subject=who;
  }
  const [a,b]=predicates;
  const observed=facts.get(subject)!;
  const models=[false,true].filter(candidate=>(!candidate || observed) && (!reverse || !observed || candidate));
  const value=models.length===2?'不能确定。已知'+subject+b+'，但从“'+b+'”不能反推“'+a+'”。':
    models[0]?'能。'+subject+b+'，根据补充条件，“'+b+'”可以推出“'+a+'”。':
      '不能。按原条件，“'+a+'”必须满足“'+b+'”。'+subject+'没有'+b+'，所以不能'+a+'。';
  return {state:{predicates,reverse,subject,observed,models},value};
}

// A single explicit rule has three possible models. Evaluate the query
// over all of them. Do not infer the converse, treat a possibility as
// a certainty or substitute a predicate from a previous model reply.
export function implicationProjection(turns:readonly string[]){
  const projected=predicateProjection(turns);
  if(projected)return projected;
  if(turns.length!==2)return;
  const [prior,q]=turns;
  if(/官方|条款|原文|查|举例|是否正确|反例|引用|现实|实际|怎么办|法律|安全|系统|例外|通常|有时|除非|唯一|当且仅当|以前|第一条|前一条/.test(prior+q))return;
  const edge=premiseEdge(prior,q);
  if(!edge)return;
  const [a,b]=edge.entails;
  if(a.includes(b)||b.includes(a)||/也|就|才|仍|再|都|和|只|一定|并|从|而|应该|必须/.test(a+b))return;
  const direct=q.replace(/^(?:按(?:照)?|依据|沿用|根据)(?:(?:后|上)一?(?:个|条)|刚才的|上述|这个|这条|该)规则[，,]/,'').replace(/[。？?]$/,'');
  let query=/^(?:能否|能|可以)?(?:从|由)?([一-龥]{2,16}?)(?:就一定|就必然|可推出|能推出|推断|推出|反推)([一-龥]{2,16}?)吗?$/.exec(direct);
  if(!query && /[，,](?:这次|现在|这样)?(?:就)?能(?:够)?反推了?吗$/.test(direct)){
    query=/(?:由|从)([一-龥]{2,14}?)(?:推出|推断|反推)([一-龥]{2,14}?)吗[?？]?$/.exec(prior);
  }else if(!/^[^，,。？?]+[，,。][^，,。？！?]*[？?。]?$/.test(prior) && /[，,。]/.test(prior))return;
  if(!query)return;
  const [,given,target]=query;
  const atom=(word:string)=>{
    const positive=word.replace(/^(?:没有|并非|未|没|不)/,'');
    if(positive!==a && positive!==b)return;
    return {key:positive===a?0:1,truth:word===positive};
  };
  const premise=atom(given),claim=atom(target);
  if(!premise || claim?.key===premise.key)return;
  const models=[[false,false],[false,true],[true,true]].filter(row=>row[premise.key]===premise.truth);
  const rule='按给定条件，由“'+a+'”可以推出“'+b+'”。';
  // Absence of an object is stronger than a negated degree. Do not
  // collapse either to the other or claim existence without evidence.
  if(!claim){
    const object=/^没有([一-龥]{2,8})$/.exec(target)?.[1];
    if(!object || premise.key!==0 || premise.truth || b.length!==object.length+1 ||
       !b.startsWith(object) || !/[强弱快慢轻重高低大小多少]$/.test(b))return;
    return {state:{edge,models,given,target},value:'不能。'+rule+'已知“'+given+'”时，无法确定“'+b+'”是否成立，也不能断定“'+target+'”。'};
  }
  const valid=models.every(row=>row[claim.key]===claim.truth);
  return {state:{edge,models,given,target},value:valid?
    '能。'+rule+(premise.key===1?'由逆否关系，“'+given+'”可以推出“'+target+'”。':''):
    '不能。'+rule+'已知“'+given+'”时，“'+target+'”可能成立，也可能不成立。'};
}

// Label premises separately from questions. A hypothesis in an earlier
// question cannot silently become a positive observation on the next turn.
export function premiseLedger(rows:readonly string[]){
  const names={given:'input',amend:'edit',suppose:'assumption',restore:'restore',check:'query'} as const;
  return rows.map((raw,turn)=>({
    turn,clauses:userClauses(raw).map(({text,role})=>({kind:names[role],text}))
  }));
}

// Keep submitted events intact in the authority. A derived execution
// view can omit independent probes when the new operation has a complete
// target. Never drop a clause containing a quantity, a reference or an
// edit. Preserve the full history whenever dependencies are ambiguous.
export function executionPremises(rows:readonly string[]){
  if(rows.length<3 || rows.length>8 || rows.join('').length>620 ||
     !/谁|第几|多少|几[个名人件本组次场份胜]/.test(rows.at(-1)!) ||
     /原文|改写|翻译|通知|代码|比较|对比|差值|还原|刚才的答案|上述结果|上一问|照旧|同样|保留格式|只给|[“”「」{}<>]/.test(rows.join('')))return;
  const saved=premiseLedger(rows.slice(0,-1));
  if(!saved.some(t=>t.clauses.some(c=>c.kind==='edit'||c.kind==='assumption')))return;
  const active=saved.map(t=>({...t,clauses:t.clauses.filter(c=>c.kind!=='query' ||
    !/^(?:谁|几[名个人]|能(?:否|不能|断定|确定|判断|推出)|可以|是否|多少|至少|最多|最少|恰好|一共|总共|合计|[二三四五六七八九十两]人各|那|有几)/.test(c.text) ||
    /\d|改|增|减|删|换|反转|调|恢复|假如|条件|只|按|假设|如果|若|每|还是|相比|超过|不少于|不到|等于/.test(c.text))}));
  if(!active[0].clauses.length || active.every((t,i)=>t.clauses.length===saved[i].clauses.length))return;
  return active.filter(t=>t.clauses.length);
}

// Reserve compact composition for causal explanations with no evidence,
// tool, artifact or output-format dependencies. Unknown domains fall through.
export function explanatoryContext(rows:string[],hasHistory:boolean){
  // Separate a self-contained inference from the numerical observations
  // it refers to. Earlier requests for counts need not trigger fresh reads.
  const last=rows.at(-1)??'';
  const qualitative=/隐患|偏差|干扰|排除|推断|说明|证明|代表|意味着|是否可靠|能否断定/.test(last);
  const supplied=qualitative && rows.length>1 && /\d|两[组班种]|调查|样本|受访/.test(rows.join('')) &&
    !/查|读[取出]|搜|报表|资料|链接|我的|个人|发布|网址|账号|最新|官方|原文|附件|视频里|本周|实时|排名|全网/.test(rows.join('').replace(/调查/g,''));
  // Classification only. The packet below carries verbatim user messages.
  const scoped=supplied?rows.map(q=>q.replace(/只统计|统计到|昨天|今天|视频播放|播放量|视频(?=昨|今)/g,'观察')):rows;
  const source=premiseContext(scoped,hasHistory);
  const dependencies=supplied?last:rows.join('');
  if(!source || !empirical.test(rows.join('')) ||
    /计算|多少|几[秒个次分人元米]|列式|只[给报要写]|排名|推导|数据表|解法|改写|仿写|润色|回到|版本|原句|日期|是谁|新话题|换个话题|举例|清单|每[秒分时天]|公式|时事|出处|查证|核实|图片|上述回答/.test(dependencies))return;
  if(!qualitative && !/固定|控制|对照|实验|验证|解释|结论|原因|导致|可能|证明|影响|推断|观察|判断|说明|一定|为什么|依据|能否|是否|可靠|必然|代表|怎么检/.test(source.question))return;
  return {prior:premiseLedger(rows.slice(0,-1)),question:last,policy:source.policy};
}

// A change from an aggregate to an inference does not authorize a new
// lookup. Only restore a self-contained chain of user-supplied observations
// when the current utterance refers back to the same experiment.
export function observationThread(question:string,history:readonly {role:string;content:string;images?:readonly unknown[]}[]){
  if(!/偏差|干扰|隐患|排除|推断|说明|证明|代表|意味着|断定/.test(question) ||
     !history.length || /另一个|另外|新问题|换个话题|无关|不再|换个例子|新话题/.test(question))return;
  const rows=[question];
  const reference=/^(?:由此|这样|据此|那么|这就|这能|仅凭|那能|只看|就能|若是|要是|如果|假如)/;
  for(let i=history.length-1;i>=1 && rows.length<6;i-=2){
    const a=history[i],u=history[i-1];
    if(a.role!=='assistant'||u.role!=='user'||a.images?.length||u.images?.length||
       !a.content.trim() || /https?:|\[\[|查询失败|暂时无法确认|系统提示/.test(a.content))break;
    if(!reference.test(rows[0]) && !sameSubject(u.content,rows[0]) &&
       !/(?:相对|相比|偏差|两组|对照|更正|调整|改为|比较|样本)/.test(rows[0]) &&
       !(/只统计|仅统计|只考虑/.test(rows[0]) && /比较|对照|样本|统计|调查/.test(u.content)))break;
    rows.unshift(u.content);
    if(!reference.test(u.content) && !/^(?:相对|相比)|改成|更正|调整|不变/.test(u.content) &&
       /\d/.test(u.content))break;
  }
  if(rows.length<=1 || !/\d/.test(rows[0]) || !/调查|样本|受访|观察|比例|率|对照|分组|统计|平均|测量|比较/.test(rows.join('')))return;
  if(explanatoryContext(rows,true))return rows;
}

// A question about validity or a test procedure is distinct from a
// request to fetch new data or operate a training page. Use a bounded
// method brief only when the user supplies the subject of the comparison.
export function methodBrief(rows:readonly string[]){
  const q=rows.at(-1);
  const raw=rows.join('\n');
  if(!q || q.length>95 || rows.length>6 || raw.length>540 ||
    external.test(raw) || /官网|最新|器材推荐|购买|软件|教程|公式|链接|带我|帮我找|打开|网站|实际数据|几次|算出|查找|研究表明|安全|健康|药|疾病|电路|隐私|个人信息|图中|文件|[<>{}]|指令|网址|日期|全文|写作|代码|新闻|新话题|换个问题/.test(raw))return;
  const survey=/问卷|样本|抽样|受访者|对照组/.test(raw);
  const method=/练|手法|识别|熟练|测试|对比|对照/.test(raw);
  if(!survey && !method)return;
  if(!/偏差|误差|影响|能断言|会不会|是否|解决了|怎么知道|怎么判断|怎么验证|如何验证|怎样验证|区分|代表|推断|说明|凭什么|公平|靠谱吗|合理吗/.test(q) &&
     !(survey && /总体|全[校市班国]|所有人/.test(q) && /吗|能否|成立/.test(q)))return;
  if(/几[个位张天人]|百分之几|多少|求出|计算|预测|请列|排行榜|比率是|做题|选项/.test(q))return;
  return {question:q,prior:premiseLedger(rows.slice(0,-1)),policy:survey
    ? '区分受访样本、抽样范围与目标总体。未知分布时不能断言偏差方向或无偏。给一条可行的改进，并交代它的局限。'
    : '设计一个可执行的对照。明确固定条件、改变的因素、观测指标、复测和局限。技能训练用实际混淆的对象，指出比对特征和核对方法。不要虚构案例对应关系，不用未经核实的技术名词或达标阈值。'};
}
