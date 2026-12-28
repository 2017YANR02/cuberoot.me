// Pure role analysis shared by source selection, version binding and writers.
// Never change the user's visible text or feed model output back as evidence.
const external=/查找|查询|检索|核实|搜|官网|来源|原文|最新|实时|请给|发我|提供|跳转|打开|网址是|怎么进|https?:|\[\[|WCA|官方|判罚/i;

export function asksImplication(q:string){
  return q.length<150 && !external.test(q) && /入口|链接|网址/.test(q) &&
    /(?:凭|根据|依据|从|由|据此|这就|这样)[^，,。？?!；;]{0,36}(?:推[断出]|证明|断定|意味着|说明|判断|确定)/.test(q) &&
    !/[,，；。](?:再|然后|并|顺便)|在哪|告诉我|附上|需要|我想|给个|给我|只给|页面|操作步骤/.test(q);
}

export function suppliedPremise(q:string){
  return q.length<=200 && !external.test(q) && /规则(?:是|为|如下|[:：])/.test(q) &&
    /都|全部|一律|只要|只有|如果|凡是|必须|必然/.test(q) &&
    /推[断出]|判断|得出|断定|一定|说明|反例|证明|意味着/.test(q);
}

export function premiseUpdate(q:string){
  return !external.test(q) && /^(?:现在|那|再|另|还)?(?:补(?:上|充)?(?:一条|一个|个|一项)|追加(?:一条|一个)|新增(?:一条|一个)|把(?:刚刚|刚才|上轮|上次)(?:加|补)|撤[销回掉](?:刚|上|这))/.test(q) &&
    !/话题|新问题|新任务|日志|记录|提醒|日程|链接|订单|购物车|联系人/.test(q);
}

// An old value is a field-level read inside a transaction with other
// edits. Only an explicit whole-document rewind changes the branch.
export function scopeVersion(q:string){
  // A time reference can be an operand, even when no explicit version
  // number occurs. Keep the current frame for comparisons and partial
  // counterfactuals. Only navigation may discard subsequent revisions.
  if(!/(?:回到|还原|恢复|切回|原稿|版本|原样|撤回|撤销)/.test(q) &&
     (/(?:距|离|较|相对|相比)(?:离|于)?(?:最初|起初|一开始)/.test(q) ||
       /(?:若|如果|假设|假如|要是|假定)/.test(q) && /不改|不变|不动|保持|沿用|照旧|不调整/.test(q)))
    return q.replace(/最初|起初|一开始/g,'初值');
  // Inclusion of the first observation changes the domain of a reduction,
  // not its revision cursor.
  q=q.replace(/(?:最初|起初|一开始)(?=(?:的)?(?:那|这|第)?(?:一|1)?(?:次|个|件|把|轮|段|笔|批|项|名|条|组)(?:也|都|要|算|计|含|纳|除|排|不|$))/g,'第一');
  if(!/互换|交换|对调|反转|改[为成到]|调整|增加|减少|替换/.test(q) ||
     /全文|原稿|回到|从头|整[份个]|方案|第一版|最初的?(?:条件|版本|题目|问题|安排)/.test(q))return q;
  return q.replace(/([一-龥]{1,8})(?:仍|还|继续|保持|不变|照旧)(?:各|然|旧)?(?:按|用|沿用|取|保持)(?:最初|起初|一开始)/g,'$1按原值');
}

// Compose bounded obligations by task kind. No scenario data is interpolated.
// A change of presentation may ask for a short conceptual distinction
// even though the underlying operands are still quantitative. Conversely
// a number of observations alone assigns neither timing nor ownership.
// Send only the policy to the writer. Operands stay in the user channel.
export function evidenceObligations(rows:readonly string[]){
  const current=rows.at(-1);
  if(!current || rows.length>24 || rows.some(r=>r.length>640) ||
    external.test(current) || /写诗|小说|创作|翻译|另举|新问题/.test(current))return '';
  const rules:string[]=[];
  const prior=rows.slice(0,-1).join(' ');
  if(/比较|对比|区分|区别|差别|分别|概括|归纳|总结/.test(current) &&
     !/不要数字|不带数字|只讲概念|仅定义/.test(current) && /\d/.test(prior)){
    rules.push('如本轮比较的是上文中的量，直接用当前版本的具体数值与单位区分，注明各自的生效条件，即使浓缩成一句也不能只复述定义。');
  }
  if(/测量|测验|测试|前测|后测|观测|采样|样本|对照|实验|评估/.test(prior+current) &&
     /比较|区别|对比|进步|效果|补|改善|变化|差异|依据|说明|证据|推断/.test(current)){
    rules.push('核对各对象的测量时间是否明确。次数不代表时点。时点未知时不可断言缺某一端或已测某一端，要按已有测量可能的时间分别回答。');
  }
  return rules.length?'\n'+rules.join(''):'';
}

export function responseObligations(rows:readonly string[]){
  const q=rows.at(-1)??'';
  const source=rows.join('\n');
  if(!source || source.length>1800)return '';
  const rules:string[]=[];
  if(/撤[掉回销]|删去|取消|不再成立/.test(source))
    rules.push('撤回时只撤指定补充，保留其他前提。区分命题、逆命题和逆否命题。');
  if(/互换|交换|反转|反过来|对调|调换|颠倒/.test(source))
    rules.push('将调换作为一次持久更新，明确交换的是哪个属性，重建当前关系后再回答。不得将互换前状态同时当作当前结论。');
  if(/通知|公告|启事|界限|截止|期限/.test(source) && /歧义|当天|含不含|算不算|是否包括/.test(source))
    rules.push('改写时只交付一份成稿，明确写出边界当天是否包含，不沿用原有的歧义表达。');
  if(/分组|实验|试验|对照/.test(source) && /怎么|如何|怎样|设计|改进/.test(q) &&
     /分配|对照|分组|实验方案|试验方案|公平/.test(q))
    rules.push('设计对照时说明如何分配实验单位以避免选择偏差，适用时随机分组、保持其他条件一致并做独立重复。不要假称已经随机。');
  if(/练习|练法|操作|教程|步骤/.test(q))
    rules.push('每步都从上一步结束状态开始，明确如何达到先决条件。初始随机状态不可假设已完成中间步骤。要求对比时两次都要记录。');
  if(/通知|公告|启事|文案|说明书|改写|消除歧义|措辞/.test(source))
    rules.push('只修改要求的字段。不得添加材料未说明的执行规则、收费依据、处罚、例外或承诺。');
  if(/为什么|原因|怎么变|举例|能否|解释|是否|怎么写|怎样写|一定|判断|办法|练法|练习|指标/.test(q))
    rules.push('限定在所问范围，不附加未经验证的推论或唯一性断言。方案中各步骤的起点和前提应相容。观察指标不等于效果证明。');
  if(/翻译|译成|译回/.test(q) && /版本|上[一轮次]|最后|这版|前面/.test(q))
    rules.push('仅翻译用户指定的有效版本，不能恢复已删除的字段或新增条件。');
  if(/(?:凭|据|能否|一定|证明|判断|推断)/.test(q) && /数据|观察|结果|成绩|指标|记录|对照|效果/.test(source))
    rules.push('只根据给出的事实下结论；个例不能证明稳定性或因果关系。');
  if(asksImplication(q))rules.push('只评估推论是否成立，指出缺失前提，不导航或查询实际状态。反例必须与所有已知事实同时成立。');
  return rules.length?'\n'+rules.join(''):'';
}

// Validate prerequisites against the immediately preceding action, not
// against a noun elsewhere in the answer. Flag only explicit contradictions.
export function proceduralIssue(question:string,answer:string){
  if(!/步骤|操作|计划|安排|练法|怎么做|如何做|训练|练习/.test(question) ||
     /翻译|举例|反例|错误示范|原文|引用|指出|纠错/.test(question) ||
     /(?:不要|不能|而非|并非|避免|不应|错误|并不)/.test(answer.slice(0,18)))return;
  const transitions=[
    ['打乱','已(?:经)?(?:复原|还原|做好|完成)'],
    ['清空|删除','仍(?:然)?存在|还在|已(?:经)?保存'],
    ['断开|断网','已(?:经)?连接|处于联网状态'],
  ];
  const parts=answer.split(/[。；;！!\n]+/);
  for(const [action,state] of transitions){
    const invalid=new RegExp('(?:^|[，,:：])\\s*(?:先)?(?:'+action+')[^，,。]{0,12}[，,]\\s*(?:再|然后)?(?:确认|检查|确保)[^，,。]{0,8}(?:'+state+')');
    if(parts.some(s=>invalid.test(s) && !/是否|备份|副本|其他|另一个|没有|不要|之前|先确认|提前|只打乱|仅打乱/.test(s)))
      return '准备操作改变了状态。不要假设其前提仍成立，写明如何建立下一步所需状态，并保留用户给出的时间和数量限制。';
  }
}

// Only validate assertions about the total sample. The retained or valid
// subset of a trimmed average can be smaller, as can a remaining quota.
function incompleteAverageSample(answer:string){
  const text=answer.normalize('NFKC').replace(/\*\*|[ \t]/g,'');
  if(!/ao\d/i.test(text))return false;
  for(const sentence of text.split(/[。！？；\n]/)){
    if(/(?:还差|再做|剩下|去掉|剔除|有效.{0,5}以外|DNF|无法|不够|不能|不足|错误|不成立|假设|如果只)/i.test(sentence))continue;
    const size=sentence.match(/ao([1-9]\d{0,4})/gi);
    if(size?.length!==1)continue;
    const sample=/(?:^|[，：])(?:只用|只需|总共|共|仅需|用|取|收集|记录|每)?(\d{1,5}|[一二两三四五六七八九十])(?:把|次|个)(?:练习|尝试|用时|成绩|数据|结果)?(?:里|中|就|即可|便|可以|能|足以|来|计算|算|取|求|组成|构成|为|得到|形成|一组|一个|[，：])+ao\d/i.exec(sentence);
    if(!sample)continue;
    const n=Number(sample[1])||'零一二三四五六七八九十'.indexOf(sample[1].replace('两','二'));
    if(n>0 && n<Number(size[0].slice(2)))return true;
  }
  return false;
}

export function countInvariant(rows:readonly string[],answer:string){
  if(incompleteAverageSample(answer))return '核对平均样本总数。AoN 需要完整的 N 次尝试，去尾后参与平均的次数另计。';
  const source=rows.join('');
  if(!/单循环/.test(source) || /轮空|弃权|加赛|复赛|双循环|季后赛|对比|举例|另外|假设改为|淘汰/.test(source))return;
  const participants=/(?<![零一二两三四五六七八九十百千万\d])([一二两三四五六七八九十]|\d{1,4})(?:个)?(?:人|队|名选手|支队伍)(?:进行|打|参加|的)?单循环/.exec(source);
  if(!participants)return;
  const number=(s:string)=>/^\d+$/.test(s)?Number(s):'零一二三四五六七八九十'.indexOf(s.replace('两','二'));
  const n=number(participants[1]);
  const results=answer.matchAll(/(?<![零一二两三四五六七八九十百千万\d])([零一二两三四五六七八九十]|\d+)胜\s*([零一二两三四五六七八九十]|\d+)负/g);
  for(const [,w,l] of results)
    if(n>=2 && number(w)+number(l)>n-1 && !/合计|一共|总共|总计|共同|双方|战绩之和/.test(answer))
      return '逐位核对，每位参与者在单循环中最多参加总人数减一场。删去不成立的附加战绩。';
}

// A short update often cannot bind on its own. Follow the dependency of
// the oldest selected event, not just that of the newest question. Require
// a field, an old operand, or an explicit relation shared with the parent.
export function dependsOnInput(child:string,source:string){
  if(!child || !source || child.length>160 || source.length>260 ||
     external.test(child+source) || /[\x60{}<>“「"]|换话题|新问题|从头开始|另一个问题/.test(child+source))return false;
  if(premiseUpdate(child))return true;
  const quantities=(s:string):string[]=>s.match(/\d+(?:\.\d+)?/g)??[];
  const from=quantities(source),to=quantities(child);
  // An explicit plural reference is a dependency when its cardinality
  // matches the preceding measurements. Never import arbitrary earlier
  // operands or reinterpret a new measured subject as a positional edit.
  const ref=/(?:这|那|上述|前面)([两二三四五六七八九2-9])(?:项|组|个数|次|把|条|种|位)/.exec(child);
  const count=ref && (Number(ref[1])||'零一二三四五六七八九'.indexOf(ref[1].replace('两','二')));
  if(count && count===from.length && !/\d+(?:秒|米|元|人|天|件)/.test(child) &&
     /比较|判断|稳定|更[快慢稳好]|能说|差异|确定|说明|结论|证[明实]/.test(child))return true;
  const shared=to.some(n=>from.includes(n));
  const edit=from.length>=2 && to.length>0 && /改|替|换|更正|修正|不变|照旧|仍按|其余/.test(child);
  if(edit && (shared || /其余|其他不变|照旧|同上/.test(child)))return true;
  const parts=(s:string)=>new Set(s.match(/[\u4e00-\u9fff]+/g)?.flatMap(word=>Array.from(word.matchAll(/(?=([\u4e00-\u9fff]{2}))/g),m=>m[1])));
  const parent=parts(source);
  const overlap=[...parts(child)].some(a=>parent.has(a) &&
    !/多少|可以|不能|如何|如果|假如|什么|还能|能否|会不|这样|这个|一个|没有|现在|还是|知道/.test(a));
  // Keep a domain through successive transformations when the same
  // object is explicitly named. A generic verb or question prefix cannot
  // be the only link. An unrelated request with a new object starts over.
  const topical=(s:string)=>s.match(/[一-龥]{2,}(?=时|后|之后|之前|的时候|过程中|里面)/g)??[];
  if(overlap && /怎么|如何|办法|方法|目标|检查|判断|换|变化/.test(child) &&
     topical(child).some(noun=>Array.from(parent).some(term=>
       noun.endsWith(term) && !/这个|那个|上次|什么|一样|如果|想要|怎样|怎么|之前|以后|时间|时候|过程|情况|完成|知道/.test(term))))return true;
  if(!overlap)return false;
  if(edit && /不变/.test(child))return true;
  return /^(?:那|若|再|如果|假如|改|仅|只|保留|沿用|更正|又)/.test(child) &&
    /只要|只有|就|能否|条件|规定|所有|如果|则|确定|推[断出]|每个|必须|可以|能反推/.test(source);
}

// Earlier milestones cannot witness a later state. Keep the source names
// and supported conclusion together so generation and validation agree.
const milestones=[
  {target:/到场|出席|到会/,label:'实际出席',prior:/预计|报名|分组|入选|参赛名单|确认参赛/,
   weak:/(?:报名|录取|参赛|确认|分组)(?:表|记录|名单|人数)/,witness:'本人签到、现场检录或经核实的出席记录'},
  {target:/收到|收货|签收/,label:'收件人收到',prior:/出库|寄出|发货|揽收|派送/,
   weak:/出库单|发货单|揽收记录|寄件凭证|派送记录/,witness:'收件人确认或与对应收件人匹配的签收凭据'},
  {target:/退款到账|实际到账|收到退款/,label:'款项到账',prior:/申请退款|退款申请|受理|审批/,
   weak:/申请记录|受理记录|审批记录/,witness:'到账流水或收款方确认'},
];
function lifecycle(rows:readonly string[]){
  const text=rows.join(' ');
  if(text.length>800 || /小说|编造|虚构|翻译|代码|网址|查询我的|我想查/.test(text))return;
  const matches=milestones.filter(x=>x.target.test(text) && x.prior.test(text));
  return matches.length===1?matches[0]:undefined;
}
// Extend only across transitions of the same entity lifecycle. The
// final operation can ask for a witness or a summary without repeating
// intermediate facts. A new query, separate entity or URL ends the path.
export function milestoneTrail(rows:readonly string[]){
  const tail=rows.slice(-6);
  for(let i=0;i<tail.length-1;i++){
    const chain=tail.slice(i),stage=lifecycle(chain);
    if(!stage || !stage.prior.test(chain[0]) ||
      chain.some(q=>q.length>128 || /换个|另外|新问题|改问|查询|查一下|检索|核实一下|官方|网站|链接|http|来源|原文|[{}<>]|[a-z]{4}\d{2}/i.test(q)))continue;
    if(!stage.target.test(chain[0]) && !stage.target.test(chain[1]))continue;
    if(chain.slice(1).every((q,j)=>stage.prior.test(q)||stage.target.test(q)||
      (j===chain.length-2 && /现有|目前|上述|刚才|已知/.test(q) && /概括|总结|转述|写|拟/.test(q) &&
        !/数字|名单|报道|[0-9]/.test(q))))return chain;
  }
}
export function milestoneGuide(rows:readonly string[]){
  const stage=lifecycle(rows);
  if(stage)return '核实'+stage.label+'需要'+stage.witness+'。计划、意向、名单及上游处理只能证明对应步骤，不能单独作为终态依据。未实测不得当成已发生。';
}
export function milestoneConflict(rows:readonly string[],answer:string){
  const stage=lifecycle(rows);
  if(!stage || /引号|原话|引用|反例/.test(rows.at(-1)??''))return false;
  // Each alternative must independently prove the target. A sentence
  // negating the premise can still recommend it as sufficient after a comma.
  const clauses=answer.replace(/“[^”]*”/g,'').split(/[。！；\n]/);
  if(clauses.some(s=>{
    if(!stage.target.test(s+rows.at(-1)) || /除非|如果|应当核对|不能以|是否以/.test(s))return false;
    const source=/(?:^|[，,：:]|应|须|需|仍|可|请)以([^，。；]{2,56})为准/.exec(s)?.[1];
    return !!source && source.split(/或(?:者)?|、/).some(option=>
      stage.weak.test(option) && !/现场核实|签到|检录|出席|签收|到账|确认收到|核验/.test(option));
  }))return true;
  return clauses.some(sentence=>
    stage.weak.test(sentence) &&
    !/不能|不应|并非|无法|不足|不可|未必|不能仅凭|不代表|不等于|没有|而不是|区别|是否|如果|除非|分别|已签到|签收人/.test(sentence) &&
    /以.{1,48}为准|足以证明|直接证明|可证明|作为.{0,9}凭据|可以确认|即可确认/.test(sentence) &&
    (stage.target.test(sentence) || (stage.target.test(rows.at(-1)??'') &&
      /^(?:请)?以.{1,32}为准$/.test(sentence.trim()) && !/签到|签收|到账|检录|确认收到/.test(sentence))));
}
