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

export function countInvariant(rows:readonly string[],answer:string){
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
  const shared=to.some(n=>from.includes(n));
  const edit=from.length>=2 && to.length>0 && /改|替|换|更正|修正|不变|照旧|仍按|其余/.test(child);
  if(edit && (shared || /其余|其他不变|照旧|同上/.test(child)))return true;
  const parts=(s:string)=>new Set(s.match(/[\u4e00-\u9fff]+/g)?.flatMap(word=>Array.from(word.matchAll(/(?=([\u4e00-\u9fff]{2}))/g),m=>m[1])));
  const parent=parts(source);
  const overlap=[...parts(child)].some(a=>parent.has(a) &&
    !/多少|可以|不能|如何|如果|假如|什么|还能|能否|会不|这样|这个|一个|没有|现在|还是|知道/.test(a));
  if(!overlap)return false;
  if(edit && /不变/.test(child))return true;
  return /^(?:那|若|再|如果|假如|改|仅|只|保留|沿用|更正|又)/.test(child) &&
    /只要|只有|就|能否|条件|规定|所有|如果|则|确定|推[断出]|每个|必须|可以|能反推/.test(source);
}
