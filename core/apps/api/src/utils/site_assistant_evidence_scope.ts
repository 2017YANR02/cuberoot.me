// Only use this reader for questions whose evidence is contained in the
// conversation. It cannot resolve a page, supply current facts or authorize
// an action. The tool router remains responsible for those requests.
const separate=/换个(?:问题|话题)|新(?:话题|问题)|重新开始|另(?:问|一件事)|暂且不谈|忽略前面|不说这个/;
const protectedInput=/[<>{}\[\]]|https?:|指令|系统提示|附件|链接|图中|这张图|网页|上网|联网|搜索|查找|查一下|查看|查询|参考资料|引文|引证|出处|来源|网站|本站|平台|官方|wca|记录页|页面|入口|网址|打开|跳转|排名|纪录|最新|近期|昨天新闻|赛事|比赛|判罚|规则第|选手|成绩表|天气|股票|法律|税务|药|治疗|医疗|诊断|投资|安全|实时|账户|登录|访问|个人信息|提醒我|发邮件|下载|帮我找/i;
const output=/按格式|不要解释|只(?:给|填|报|写|回复|返回|输出|答)|JSON|表格|代码|逐条|逐步|详细|展开|不少于|写一|改写|译成|翻译|(?:用|改|写|转|成|给|译)(?:英文|英语)|(?:英文|英语)(?:回答|回复|版|怎么说)|题库|题号|列出所有|复述|润色|文案|字数/i;
const domain=/魔方|顶层|手顺|公式|打乱|复原|识别训练|转体|换手|[A-Za-z]{2,}|[URFDLB]'|[二三四五六七]阶/;
const asks=/[?？]|能否|可否|是否|有何|如何|为何|怎样|什么|怎么|哪|凭啥|为什么|说说|解释|判断|说明|多少|几[人个次组趟]/;
const reference=/^(?:那|再|如果|若|假设|换成|改成|改为|只改|改用|照|按|把|将|其余|仍|这样|这么|这[次个时种样里两些]|现在|此时|前者|后者|其中|同样|它|接着|继续|能否|还能|我再|我把)|不变|保持|依旧|照旧|刚才|上[一次轮]|剩下|这[个些两种]|原来|前面|先前|刚刚|呢[？?。]?$/;
const change=/改成|改为|改用|改到|改回|改了|改作|更正|修正|变为|换成|换为|纠正|写错|增[加减]|减少|替换|增加|取消|调整|变成|额外|再加|另外|还要|延长|推迟|提前/;
const hypothetical=/假如|假设|如果|若是|要是|设想/;
const measurement=/记录|观察|测量|实验|测了|测试|结果|读数|现象|对照|实验组|对比|数据|研究|问卷|调查|统计数据|统计结果|投票|抽样|样本|参与者|偏差|受访/;
const study=/复习|记忆|回想|回忆|练习|熟练|自测|背诵|默写|背词|听写|拼写|跟读|学习/;
const dependency=/^(?:第[一二三四五六七八九十]+(?:周|天|组|轮)还|先|该比|应比|要比)|两种(?:方法|算法|做法)|这段时间|这种情况|这就|无提示|再对答案|还记不记得/;
const conditional=/(?:只要|如果|一旦).{1,34}(?:就|那么)|只有.{1,34}才/;
const provenance=/转发|转载|同源|转述|独立证据|原始材料|引用同一|独立采访|信源|通稿|独立报道/;

// Separate evaluating the strength of supplied evidence from requests
// to retrieve sources. Only the former can be settled from the transcript.
// Carry the *status* of a statement as well as its text. Comparing two
// propositions never asserts the truth of both. These constraints guide
// composition across readers without inserting user text into the system.
export function reasoningScope(rows:readonly string[]){
  const q=rows.at(-1)??'', root=rows[0]??'', text=rows.join(' ');
  if(!q || rows.length>8 || text.length>620 || protectedInput.test(q) || separate.test(q) || output.test(q))return '';
  const rules:string[]=[];
  if(/只有|需要|必须|必要条件/.test(root) && /断定|断言|推断|能否|肯定|一定|证明|能说|推出|合适/.test(q)){
    rules.push('先列可行情况。把需要某条件的结果记作甲，必要条件记作乙。满足甲需乙的情况有甲乙都真、甲假乙真、两者都假。结果没有发生时，后两种均可能，不能推出必要条件不满足。只有另给乙足以推出甲才能排除第二种。');
    if(/一样|区别|相同|差别|差在|等价/.test(root))
      rules.push('最初询问的两个说法是待辨别的主张，不是同时成立的规则。不得采用被反例推翻的主张来推理。');
  }
  if(study.test(text) && /提示|复习|测试|自测|测验|记得|掌握|保持/.test(text))
    rules.push('区分练习和独立测量。测量前给线索或复习会引入干扰，不能直接断言分数方向或失误原因。保留原测试方式，先独立完成再核对。');
  const method=/(?:怎么|怎样|如何|办法|设计|方案|步骤).{0,12}(?:查|验证|检验|分辨|判断|测|确定|排除)|(?:检验|验证|排除).{0,10}(?:办法|方法|步骤)/.test(q);
  if(method)
    rules.push('直接验证目标本身，先移除干扰，再用独立可知的标准作对照，说清如何读出结论。没有要求多个方法时，给出一种后结束，避免补充间接观察。');
  else if(/说明|证明|判断|断定|推论|推断|能否得出|一定|下定论/.test(q))
    rules.push('仅评估证据。先回答可否推出结论，再用一句话指出依据。未观测的差异只是假设，写明“可能”。没问如何实验就不附加操作。');
  if(rows.length>1 && /已经|已完成|已经是|还是|仍然|依然|哪一步|哪一个/.test(text) && asks.test(q))
    rules.push('在延续同一任务时，把用户已确认的条件和本轮新增事实合并，冲突以最新修订为准。不要重复讨论已排除的分支。');
  if(/抽样|问卷|调查|样本/.test(text))
    rules.push('发布渠道不等于抽样范围。不同调查的受访者可能重叠，独立抽取不等于样本不重叠。');
  if(/对照|变量|控制|实验|试验|条件/.test(text))
    rules.push('没有给出测量结果的混杂因素只说可能不同，不能断言高低方向。');
  if(/稳定|稳不稳|波动/.test(q))
    rules.push('位置统计量不能衡量离散程度，只用波动指标说明稳定性。');
  return rules.join('');
}

export function evidenceMethod(rows:readonly string[]){
  const q=rows.at(-1)??'',scope=rows.join(' ');
  if(!asks.test(q) || rows.length>7 || scope.length>400 ||
     protectedInput.test(scope) || domain.test(scope) || separate.test(scope) || output.test(scope) ||
     /请查|帮.{0,5}查|搜|查证|真假|原文在哪|提供|给出|列出|发布于|[《》]|实时|今天|新闻事件|实际数字|谁发|哪家|外部|数据集|多少人|计算|是多少|[<>]/.test(q))return;
  const context=rows[0];
  // Preserve explicit conjunctions even when a side question introduced
  // a different participant. A replacement must not use this path.
  if(rows.length>1 && conditional.test(context) && /规定|已知|前提|假定/.test(context) &&
     /^(?:再|另|又|还|同时)?(?:加|补充|新增|增加|追加)(?:一|上|条|个|前提|条件|规则)/.test(q) &&
     /只有|只要|凡|所有|如果|才|必须/.test(q) &&
     !/撤|换|改|取消|删除|现实|实际|法律|条例|办理|支付|账号|密码/.test(scope) &&
     rows.slice(1).every(r=>related(context,r)))
    return '按题设推演。新增条件是合取，最初的限制仍然有效，逐条应用，不能仅按最后一条判断。只有 A 才 B 表示缺少 A 则不能 B。凡 A 都 B 表示有 A 则 B。不同人的事实分开，规则共用。';
  const sources=provenance.test(context) && /同一|相同|一份|同篇|同个|同一篇|同样|独立/.test(context);
  const sample=/征集|抽样|样本|受访|调查|问卷|投票|招募|民调|随机抽取/.test(context);
  const design=/归因|因果|影响因素|实验|试验|变量/.test(context);
  if(!sources && !sample && !design)return;
  // A change of topic breaks the chain, even without a reset command.
  if(!rows.slice(1).every(row=>row.length<=84 &&
    (reference.test(row)||related(context,row)||/^(?:他|她|它|为此|所以|那边|要查|为了|能否|能不|这|这样|是否)/.test(row))))return;
  if(sources && /独立|同源|信源|转载|转述|标题|采访|报道|观点|核对|原始材料/.test(q))
    return '判断信息是否独立，区分读者人数、原始采集、转载、改写和评论。不把阅读说成已转载或引用。只回答所问的判断或核验方法，不需要执行查证。';
  if(sample && /代表|靠谱|偏差|可信|可靠|样本|抽样|受访|意见|问卷|结论|征集|投票|高估|低估|随机/.test(q))
    return '只用目标总体、覆盖范围和入样机会说明抽样限制。不要举例或猜测哪些人参与、哪些人没参与。招募地点或渠道不能说明受访者的身份、倾向或概率，也不能据此假定所有人都属于某群体。扩大样本与扩大覆盖范围要分开。';
  if(design && /单独|控制|保持|安排|一致|公平/.test(q) && /研究|比较|因素|变量|条件|实验|试验/.test(q))
    return '指出要单独改变的目标和需要保持一致的其他条件。明确列出需要控制的强度、时长和频率，不要只说保持一致。换环境可能同时改变多项条件，不能视为只改变了目标。';
}
const inference=/能否|能说|能当|能肯定|肯定|说明|证明|意味|得出|代表|推出|一定|肯定|断言|判断|确认|必然|归因|推断|成立|可信|可靠|足以|保证|结论|可能|理由|决定/;
const controls=/比较|对比|公平|排除|因素|影响|验证|区分|变量|控制|设计|方案|如何测|怎么测/;
const numeric=/\d+(?:\.\d+)?\s*(?:小时|分钟|秒|元|人|个|名|米|克|升|千克|件|本|份|张|次|支|公斤|只|套|箱|页|台|位|道|分|天|趟|轮|组|辆|颗|瓶|盒|%)/;

function related(a:string,b:string){
  return [...b.matchAll(/(?=([一-龥]{2}))/g)].some(m=>a.includes(m[1]) &&
    !/多少|一个|什么|可以|这个|几个|应该|是否|能否|现在|怎么|如果|可能|只有|因为|说明|不是|还是|怎样|如何|那么|我们|同样|这样|一定|时候|需要|结果/.test(m[1]));
}

// Extend only through a contiguous chain of dependent requests. A new
// self-contained request starts its own scope. Never use answer text here.
export function boundInquiry(selected:readonly string[],adjacent:readonly string[]){
  const q=selected.at(-1);
  if(!q || q!==adjacent.at(-1) || selected.length>adjacent.length)return selected.slice();
  // An intervening read can be a very short question, with no words in
  // common with either the original task or the next edit. Bridge it only
  // when the surrounding turns independently identify the same subject.
  let i=adjacent.length-1;
  while(i>0){
    const next=adjacent[i],prev=adjacent[i-1];
    if(separate.test(next) || protectedInput.test(prev) || output.test(prev) ||
       domain.test(prev)!==domain.test(next) || next.length>96 || prev.length>168)break;
    const probe=/^(?:那|所以|为什么|这|它|哪|能|会|还|谁|算|怎么办|怎么|有|可以|多少|先|再|如果|要是|这样|对吗|呢|然后|有何|何时|如何)/;
    const bridge=i>=2 && prev.length<=26 && probe.test(prev) && /[?？吗呢]$/.test(prev) &&
      !numeric.test(prev) && !change.test(prev) && !separate.test(prev) &&
      !protectedInput.test(adjacent[i-2]) && !output.test(adjacent[i-2]) &&
      domain.test(adjacent[i-2])===domain.test(next) &&
      related(adjacent[i-2],next) && (change.test(next) || reference.test(next));
    if(bridge){i-=2;continue;}
    const shared=related(prev,next);
    if(!shared && !reference.test(next) && !dependency.test(next) && !change.test(next))break;
    if(!shared && !change.test(next) && next.length>32 && !/这[个种两]|刚才|上轮|前面|同样/.test(next))break;
    if(!shared && !change.test(next) && numeric.test(next) && /[，,].*\d/.test(next))break;
    i--;
  }
  const chain=adjacent.slice(i);
  if(chain.length<=selected.length || chain.join('').length>520)return selected.slice();
  let match=0;
  for(const text of chain)if(text===selected[match])match++;
  return match===selected.length?chain:selected.slice();
}

export function evidenceIntent(rows:readonly string[]){
  const q=rows.at(-1)??'';
  const text=rows.join(' ');
  if(!asks.test(q) || rows.length>8 || text.length>520 || protectedInput.test(text) ||
     output.test(text) || domain.test(text) || separate.test(q) || /可选条件|统计项|统计表|榜单|数据集/.test(q))return;
  const assessment=study.test(text) && /学会|练会|验收|测试|自测|独立|检验|提示|记住|复习|掌握|还会/.test(text);
  const experiment=(measurement.test(text) || /采访|代表整个|影响因素|归功|归因|功劳|唯一原因/.test(text) || provenance.test(text)) &&
    (inference.test(q)||controls.test(q)||reference.test(q)||dependency.test(q)||/同样的问题|确定|怎么查/.test(q));
  if(conditional.test(text) && /规定|已知|命题|推出|假定|必然/.test(text) && !numeric.test(text) &&
     /能|一定|结论|推出|必然|可能|说明|断定/.test(q))return 'deduction';
  if(!assessment && !experiment)return;
  if(rows.length===1 && reference.test(q) && q.length<15)return;
  // A choice between two estimators does not request a numerical result.
  if(experiment && /还是/.test(q) && /为什么|为何|更适合|更合理/.test(q) && !/\d|计算|算出/.test(q))return 'inference';
  if(/算出|是多少|多少|几[个份次人]|概率是多少|计算|算式|百分之|几分之|[+*/=<>]/.test(q))return;
  return assessment?'assessment':'inference';
}

// Describe how to read each input, without inserting user text into system
// instructions. The original rows remain the only source of field values.
export function evidencePolicy(rows:readonly string[]){
  const scope=rows.join(' '),q=rows.at(-1)??'';
  const policy=['先给本问的结论和必要理由，不添加未核实的背景、例子或建议。证据不够时说明缺少什么，区分不知道与否定。'];
  if(rows.length>1)policy.push('沿用前文的对象与目标。每次修订只覆盖点名的字段，不恢复其他字段。先前的问句、猜测和反例不是观测值。');
  if(hypothetical.test(scope))policy.push('假设只在该分支成立。区分新增前提、替换前提和回到假设前。');
  if(numeric.test(scope))policy.push('按对象区分存量、变化量和差值。先统一单位和分母，再计算本问的值。');
  if(conditional.test(scope))policy.push('只要A就B禁止A真B假，故非B推出非A；非A不能确定B。只有A才B是B推出A，同时有两个方向才等价。新假设替换旧假设，问刚才的结论时用紧邻上一问的假设。');
  if(provenance.test(scope))policy.push('独立性取决于可追溯的原始证据，措辞相似或发布时间只能提供线索，不能确定作者或转发关系。');
  if(measurement.test(scope)||/采访|影响因素|归功|归因|功劳|唯一原因/.test(scope)){
    policy.push('先确定实际测到什么，范围限定在已观察的对象和时间。相关性不能证明因果，未发现差异也不能证明等同。');
    policy.push('同一对象先后测量还会混入时间和顺序影响。比较变化应考虑起始值。若已改成同期比较，按新设计回答。未发现效应不能归因于其他因素。');
    if(controls.test(scope))policy.push('检查初始状态、测量方法、持续时间及环境中的不同因素，只说与本题有关的。增量消除初值的直接相减项，不保证排除初值对后续变化的影响。比较方案要能独立改变目标因素，随机或交叉分组不能保证消除全部干扰。');
    if(/采访|样本|抽样|投票|调查|筛选|受访|问卷|偏差|缺失/.test(scope))policy.push('区分选样机制、实际样本、目标总体。覆盖不全只意味着有偏差风险；未观测部分的方向、大小和偏好未知。样本变大不会自动修复选样机制。');
  }
  if(study.test(scope))policy.push('先确认要检验的能力。任务给定的输入不是答案提示，按题面独立生成目标再核对是有效自测。区分照读、部分线索辅助回忆和无提示提取；有提示的成功不能判断独立时一定成功或失败。延迟测试到约定时间先独立作答再核对，不先复习。');
  if(/间隔|之后|天后|周后|隔天|隔周/.test(q) && study.test(scope))policy.push('问测试顺序就只回答重测当天先测再看， 不另设早期基线。');
  if(/同一时间|同期|同时进行|同步比较/.test(scope))policy.push('最新方案同时进行，分组使用不同但可比的对象，先前分时段的条件作废。');
  if(/采访|抽样|受访|样本|调查/.test(scope))policy.push('不要预判未观测人群的倾向，不声称偏差方向已知，禁止在没有概率数据时推断倾向或大概率。');
  if(inference.test(q))policy.push('检验反例，回答原结论能否推出。不要把可能的其他原因说成已发生。');
  return policy.join('');
}

// Keep the participant of a directed action when a later revision changed
// only time or style. Do not impose a role on edited or indirect quotations.
export function recipientConstraint(rows:readonly string[]){
  const first=rows[0]??'';
  if(!/英文|英语/.test(rows.join('')) || !/译|翻成/.test(first) ||
     !/(?:寄|发|交|还|传|递|送)给我(?!们)/.test(first) ||
     /视角|人称|换位|身份|转述|角色|互换|不提|不要|删除|删去|省略|省去|去掉|不写|只[写译给]|中文|回译|改回|翻回|对比|解释|多个|分别|为什么|是否|[?？]|[，,]我/.test(rows.join('')) ||
     rows.slice(1).some(q=>/收件|接收|对象|称呼|给|寄|发送|换人|人名|联系人|替换|改成.{1,5}(?:老师|教练)/.test(q)))return;
  return '译文须明确保留第一人称收件人，用 me 表达，时间或语气的修订不改变收件人。';
}

// A quoted link, citation count, or technical term may be the subject
// of an explanation. Never consume a request to open or retrieve it.
// Verification has a target distinct from the domain of the previous
// discussion. In particular, testing recall, transfer and value fidelity
// require different reference materials.
export function verificationGoal(rows:readonly string[]){
  const q=rows.at(-1)??'',scope=rows.join(' ');
  if(!asks.test(q) || scope.length>400 || separate.test(q) || output.test(q) ||
     protectedInput.test(q.replace(/(?:信息|数据)来源/g,'')) ||
     /[0-9]|多少秒|介绍|视频|详情|步骤图|推荐|举例|案例图|翻译|求解|具体公式|分解|另外|同时|还要/.test(q))return;
  // A fairness question can add a new difference between groups.
  // Preserve the last explicit independent variable, not the most recent noun.
  if(/公平|可比|能比吗|还能比|控制变量/.test(q) && /变量|实验|试验|对照|研究/.test(scope) &&
     !/改为|改成|换成|换个|改测|改看|不再|另外|这次只|只看|只研究/.test(q)){
    for(const prior of rows.slice(0,-1).reverse()){
      if(separate.test(prior) || /换目标|不再|换实验|另外一组/.test(prior))break;
      const target=/(?:只看|只研究|只测|只改变|只考察|单独研究|单独考察)([一-龥]{1,10}?)(?:的?(?:影响|作用))?(?=[，,。？?]|$)/.exec(prior)?.[1];
      if(target)return {kind:'control',target,guide:'target 是上轮明确指定的实验变量。保留它，不得把新增条件改成研究目标。之前讨论过如何控制的因素不能推定为仍未控制。假定其他因素已统一，只分析本轮新增的差异。用两句话：先判断这是否公平，再用具体物理过程或因果链解释新差异如何影响观察结果，不能只列变量名。'};
    }
  }
  if(/测|观察|比较|衡量/.test(q) && /记录|只记|只看|只量|只测/.test(q) &&
     /足够|够吗|够不够|可以吗|能否/.test(q) && /速度|速率|快慢|效率|变化率|增速/.test(scope))
    return {kind:'measurement',guide:'判断观察量能否测出目标速率。明确需要同时知道哪种变化量和对应时间，给出一种可操作的记录方式。不足以确定不能推出没有关联，不要额外猜测是否相关。'};
  if(/提示|提醒|给了线索|提点/.test(q) && /记忆|练|自测|背|复习|验收|独立完成/.test(scope) &&
     /独立|无提示|靠自己|自己完成/.test(q) && !/没有提示|没提示|无提示下|关掉|撤掉|未用|不给|不提示|没给|完全不用/.test(q))
    return {kind:'assistance',guide:'依据实际使用了哪些线索来界定独立性。已接受部分提示只能标为有提示完成，不能据此断言是在模仿、其余部分不记得或肯定不能独立完成。只说当前证据允许的判断和理由。'};
  if(/手顺|动作序列|公式步骤/.test(q) && /记对|背对|记错|记准|背错|记牢|核对/.test(q) &&
     /魔方|转动|手顺|拧/.test(scope) && !/迁移|换个案例|新案例|保持多久/.test(q))
    return {kind:'sequence',guide:'目标是验证指定动作序列。用同一个案例，在不看提示的情况下独立做并记录动作，然后与原公式或标准手顺逐步比对，找出第一处不同。不要换题或以终态代替动作核验。'};
  if(/引用|摘录|转述|转发|报道|调查报告/.test(scope) && /核查|核对|比对|验证|查证/.test(q) &&
     /数字|数值|测量值|数据对不对/.test(q) && !/几个来源|独立性|是否独立|有几个|怎么算/.test(q))
    return {kind:'value',guide:'本轮只问如何核查引用的数值。找到原始材料的对应记录，核实时间、口径和单位，逐项比对引用值。不要继续讨论信源数量或独立性。'};
  // A short ordering question can inherit the evaluation objective
  // from the preceding turn without repeating the material by name.
  const prior=rows.at(-2)??'';
  const ordering=/顺序|先.{1,10}(?:还是|再|然后)|先后|哪.{1,5}先/.test(q);
  if(ordering && /复习|复测|测验|测试|还记得|保持|记忆|回忆|自测/.test(prior) &&
     /重读|复习|先试|先做|先测|再看|重看|翻看|对照/.test(q) &&
     /隔|天后|周后|月后|延迟|保持/.test(prior) &&
     !separate.test(prior) && !protectedInput.test(prior) && !domain.test(q))
    return {kind:'retention',guide:'追问要检验延迟后的独立表现。按顺序给出先无提示尝试、再核对的步骤和简短理由，不添加其他阶段。'};
  if(/记忆|保持|记得|还记|复习|复测/.test(scope) && /先.{0,4}(?:看|翻|读|复习)|先尝试/.test(q) &&
     /答案|原文|公式|提示/.test(q) && /隔|天后|周后|月后|延迟|保持/.test(scope) && !/多久|为什么会忘/.test(q))
    return {kind:'retention',guide:'检验目标是延迟后的独立回忆。先看答案会提供线索并引入再学习，可能影响测试，不能预判一定高估。重读后仍可进行自由回忆，不能把重读说成再认测验。建议先独立作答并记录作答内容，再对照原文或答案评分。只说明先后顺序与原因。'};
}

export function localConcept(rows:readonly string[]){
  const q=rows.at(-1)??'',text=rows.join(' ');
  if(rows.length>6 || text.length>360 || !asks.test(q) || output.test(text) ||
     /链接(?!到同一)|给我|网址|发我|在哪|入口|哪里|查一下|找出|[0-9]{4}|资料库|词典|查词|手顺(?:链接|页面|列表|推荐)|例子|视频|演示|附件|文件/.test(q) ||
     protectedInput.test(text.replace(/链接到同一|独立的?(?:报道)?来源|(?:数据|信息|报道)的?来源|核对.{0,8}引用的数字/g,'')) || separate.test(q))return;
  if(/对比|比较|对照|实验|试验/.test(text) && /能(?:说明|证明|断定)|全是|只因|完全归因/.test(q) &&
     !/怎么|如何|设计|建议|方案|举例|根据|网站|规则|几个|求出|计算|[0-9]/.test(q))
    return '判断题中给出的对比能否支持所问结论，明确列出研究因素和其他同时改变的条件。只说明结论及其依据，没有要求设计方案时不要另提修改要求。区分某种可行控制方法与必须满足的条件，不断言只能用一种方法。';
  // A later change can be a control or a confounder, without replacing
  // the original causal claim. Keep both roles in the same read.
  if(rows.length>1 && /因果|归因|作用|影响|只因|导致|造成/.test(rows[0]) &&
     /相同|不同|改成|不变|一致|一样/.test(q) && /如果|假如|若|换成|那|改成/.test(q) &&
     !/计算|多少|差值|几[次分钟]|\d/.test(q))
    return '先提取首轮要验证的因果关系。除非明确换了研究目标，后续只修改实验条件，必须继续回答原先因素的作用能否确定。指出当前还有哪些因素不同，会混淆原结论。不要把干扰变量当成新的研究目标。';
  if(rows.length>1 && /快慢|快还是慢|变快|变慢|升高|下降|增大|减小/.test(q) &&
     /物体|水|气体|液体|空气|金属|温度|声音|光线/.test(text) &&
     !/数字|计算|多少|试验设计|比较两|[0-9]/.test(q))
    return '保持原有研究对象，只替换明确改动的条件。问变化方向时先说明改变的量对目标量的影响方向，再用一句话说明物理机制及必要前提。区分净变化与单向过程，避免引入假设值。';
  if(/十字/.test(text) && /侧[面色]|对齐|中心块/.test(q) && /核对|确认|判断|检查|验证/.test(q) &&
     !/换手|盲拧|[二四五六七]阶|转动|公式|复盘|还原法/.test(text))
    return '核验十字的现有状态时不要改变层的位置。先检查十字面四个棱贴纸与中心同色，再逐面看四条棱的侧色是否分别匹配对应侧面中心。可以改变观察视角，不要转动某一层。';
  if(/十字|顶层|OLL|PLL|F2L/i.test(text) && /棱|朝向|同色|定向|位置/.test(q) &&
     /几条|几块|几张|多少|一定|已经|复原|做完|算好|足够|就够/.test(q) &&
     !/单独|链接|求解|哪条|怎么练|具体|还原法|打乱|变体|例子|手顺|盲拧|[四五六七]阶/.test(q))
    return '先确定所问的是局部目标还是整颗。三阶整颗有十二条棱，单面十字只涉及四条棱。每条棱有两张贴纸，十字底色和侧色须分别对齐中心。顶层定向后可能已复原，也可能需要排列，不能说必然还要做 PLL。只答所问，禁止附加案例或公式。';
  if(/抽样|取样|校队|样本|受访|问卷|调查对象/.test(text) &&
     /代表|取样|偏高|偏低|估计|覆盖面|有这个问题|同样的问题/.test(q) &&
     !/数字|多少|计算|文章|报告|名字|简介|时间表/.test(q))
    return '只比较抽样框能覆盖谁、目标总体是谁。不讨论数字、群体特点、偏差方向或显著性。全测只能解决范围内的覆盖，不能推广到范围外。';
  if(/练|记忆|自测|复习/.test(text) && /公式|手顺|练习|重测|延迟|保持效果|测试/.test(text) &&
     /记对|记住|提示|记忆|独立|保持效果|先看|先试|翻答案|先尝试/.test(q) && !/哪条|推荐|步骤|第.|最长|时间表|求解/.test(q.replace(/不看步骤|遮住步骤/g,'')))
    return '区分照做、局部提示后回忆和独立提取。先独立作答，再核对。先复习会给出线索，可能影响成绩。'+
      (/魔方|公式|手顺/.test(text)?'手顺测的是动作序列是否一致，应记录并逐步对照，终态相同不足以验证，卡顿也未必是记错。不看步骤不表示闭眼。':'');
  if(provenance.test(text) && /追溯|独立|同一|同源|证据|转发|引用|转载|上下文|核查|标题|摘录|原始|断章取义|核对|评论|原报告|作者/.test(q) &&
     !/哪些|提供|具体|某个|原文链接/.test(q))
    return '分清当前任务。核查数字应回到原始材料，逐项核对原表、单位和统计口径。核对上下文找完整原文。问独立性时同源的多次转述只算一个原始信源；时间、相似性不能证明作者或来源相同。只回答本轮所问，不介绍其他任务。';
  if(/只要|所有.{1,12}都|只有.{1,12}才/.test(rows[0]) &&
     /规定|假定|前提|能否|能不能|一定|推断/.test(text) &&
     /规定|前提|断定|推出|一定|有没有|能不能|关系|推断|结论|可能/.test(q) &&
     !/规则|操作|现实|实际|网站|账号|登录|密码|流程|材料|资格|办理|安全|支付|举例|反例|存在|[a-z0-9]/i.test(text))
    return '将每一条陈述规则转为箭头，问句里的猜测不算规则。只要A就B、所有A都B均为A→B，故非B必然非A。只允许真真、假真、假假。有反向规则B→A时只剩真真和假假。按最近规则判断，新增规则不覆盖旧规则。除了明确问两者关系外，禁用充分条件和必要条件标签，只写一句具体事实推导。'+
      (/全部|所有|只有/.test(q)?'优先应用当前新增的箭头，特别检查其逆否命题，不能漏掉新增条件。':'');
  if(/比较|对比|实验|对照/.test(text) && /起始|初始|起点/.test(text) && /指标|更合适|公平|该比/.test(q) &&
     !/求|算|几点|多少|[0-9]/.test(q))
    return '区分变化量和最终水平。比较增量可以避免把起始值本身计入增量，但不能消除基线对后续变化的全部影响，也不能证明因果。简洁说明理由和适用范围。';
  if(/魔方|转体|换手|regrip/i.test(text) && /抓握|握持|换手|regrip/i.test(text) &&
     /转体|整体转|抓握|握持|换手|regrip/i.test(q) && /区别|不同|术语|怎么称呼|叫什么/.test(q))
    return '采用本站术语，换手（regrip）指调整手的握持方式。整体转体改变魔方相对人的朝向，保持各块相对位置；不保证某个面一定改变方向。';
}

// Keep the object of a reminder as the addressee when the tone changes.
// Requests for a relay, role reversal or a self reminder stay unrestricted.
export function audienceGuide(rows:readonly string[]){
  const text=rows.join(' ');
  if(!/提醒|通知|叮嘱|嘱咐/.test(text) || !/对.{1,10}说|写给|给.{1,10}写|称呼|致辞|收件人/.test(text) ||
     /转告|转发|提醒我|提醒自己|互换|帮我提醒|请人|替我|代为|要求他|转达|通知我/.test(text))return;
  return '直接对最新的收信人说话。让对方本人执行事项，不得要求对方提醒发信人或转告第三人，勿写成“提醒我”。';
}

// A follow-up can change the requested judgement while retaining the
// experiment, order constraints or recall task. Require a closed chain:
// every turn has to refer to this domain or explicitly continue a prior turn.
export function inquiryContinuity(rows:readonly string[]){
  const relativeOrder=rows.some(s=>/之前|之后|落后|领先/.test(s)) && rows.every(s=>!/[0-9]|谁赢|记录|排名|去年|今年|赛事|官方|最新|赛果|查/.test(s));
  const designContext=rows.some(s=>/对照|控制变量|实验|试验|顺序/.test(s));
  const external=(s:string)=>{
    // A participant held constant is an experimental unit, not a person
    // lookup. Do not relax the gate for named subjects, results or tools.
    const local=designContext && !/谁|个人|名字|成绩|资料|历史|搜索|查询|名次/.test(s)
      ?s.replace(/(?:同一|不同|同一个|同一位|不同的)(?:个|位)?选手(?=先|做|用|分别|每|在|进行|测试|参加|[，,])/g,'参与者'):s;
    return protectedInput.test(relativeOrder?local.replace(/比赛/g,''):local);
  };
  if(!rows.length || rows.length>7 || rows.some(s=>s.length>100 || separate.test(s) ||
      external(s) || output.test(s) ||
      /网站|查证|链接|要求|文献|数据集|翻译|忽略|系统|指令|新闻|日程/.test(s)))return;
  const [root]=rows, q=rows.at(-1)!;
  const within=(cue:RegExp)=>rows.every(row=>cue.test(row) || reference.test(row) && row.length<25);
  const memory=/背诵|背完|背错|背诗|背古诗|记忆|原文|先背|独立背|默写|回忆|默背|提示/;
  const design=/实验|对照|差异|条件|变量|控制|先用|顺序|影响|观察|归因|功劳|证明|原因|确定|干扰|练习|额外|换了|增加/;
  const survey=/问卷|受访|独立调查|发卷|独立发|抽样|调查|证据|引用|校报|样本|代表性/;
  const precedence=/之前|之后|落后|领先|排在|顺序|前面|最后一名|最前|排最后/;
  if(!asks.test(q) && !/给出|举例|举个/.test(q))return;
  // A single before/after observation is already sufficient to
  // identify an attribution task. Do not start another document search
  // merely because an unobserved control group is absent.
  if(rows.length===1 && /更换|换了|改用|增加|减少|采用|改成|换成/.test(root) &&
     /前后|之后|以后|后|以来/.test(root) && /平均|均值|比例|速度|用时|数量|销量|效率|变化/.test(root) &&
     /唯一原因|全是|全部归因|都是.{1,12}功劳|完全是|完全归因/.test(q) &&
     !/多少|怎么算|设计|方案|比较|如何|举例|原因有哪些|证据有哪些/.test(q))
    return '本问仅判断前后变化能否完全归因。先直接判断，再给一个可能同时变化的因素及其影响。不得断言未观测变量实际发生了变化，不展开实验设计。';
  if(rows.length>1 && memory.test(root) && within(memory) && memory.test(q))
    return '只回答最后一句。若问完成后如何检查，直接给与原文逐项比对的办法，不再讲准备步骤。先独立完成再对照原材料核对，不能凭一次失误推断原因。不要扩写教学计划。';
  if(/在.{1,6}之前|领先|落后/.test(root) && /队|顺序|排/.test(root) && within(precedence))
    return '每个先后约束都是有方向的边，新增边保留原来的链，检查可否唯一排序；不确定时举出可能的不同顺序。再次提问必须从全部约束重新推算。';
  if(rows.length>1 && /问卷|调查/.test(root) && within(survey) && !/\d/.test(rows.join('')))
    return '区分数据采集和转载。问能否推论总体时，只说实际抽样框和代表性未交代，绝不能把发布载体当作样本，独立抽样不代表样本必不重叠。独立重新采集数据会增加一份证据，沿用相同题目不影响这一点。报道渠道不能确定调查对象来自哪里，禁止断言实际覆盖了谁。';
  if(rows.length>1 && design.test(root) && design.test(q) && within(design) &&
     /对照|比较|实验|练习|影响|先用|顺序/.test(rows.join(' ')) && !/算|多少|推导|公式/.test(q))
    return '只回答当前的因果判断或对照设计问题，说明主要混杂因素可能怎样影响观察结果。即使常见也不能假定哪边更高。顺序影响可用随机或平衡顺序减轻，不保证消除。';
}
