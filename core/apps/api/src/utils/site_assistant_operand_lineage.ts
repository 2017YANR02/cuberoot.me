// A positional edit depends on an ordered source even when the replacement
// shares no words with that source. Bind only a contiguous series of edits
// and reads. A second source, restart or unrelated utterance is a barrier.
const barrier=/新问题|换个话题|另一个问题|重新开始|忽略|不要参考|无关|https?:|[{}<>]/;
const position=/(?:前|后|头|末|首|尾|最后|第[一二三四五六七八九十\d]+)(?:面)?(?:一)?[个项条步行列位组次]|两[个项条步行列]|它们|这组|这两/;
const action=/替换|换成|改为|改成|交换|互换|合并|对调|倒序|反转|删掉|删除|重排|去掉/;
const derived=/合并|改完|替换|改动|变换|调整|操作|上一步|刚才|这样|以上|原来|最初|起初|原始|起点|第一版|原版|初始/;
const literal=/(?:^|[^A-Za-z0-9])(?:[A-Z](?:2'?|')?|\d+(?:\.\d+)?)(?![A-Za-z0-9])/g;
export function operandLineage(rows:readonly string[]){
  const end=rows.at(-1);
  if(!end || rows.length<3 || end.length>96 ||
      !(derived.test(end) || position.test(end) && action.test(end)))return;
  let edits=0;
  for(let i=rows.length-1;i>=Math.max(0,rows.length-7);i--){
    const row=rows[i];
    if(row.length>150 || barrier.test(row))return;
    const tokens=row.match(literal)??[];
    if(i<rows.length-1 && tokens.length>=2 && !action.test(row)){
      if(!edits || !/顺序|序列|依次|分别|跟|再|然后|接|[、,，]|\s/.test(row))return;
      return rows.slice(i);
    }
    if(action.test(row) && position.test(row))edits++;
    else if(!derived.test(row) || tokens.length>1)return;
  }
}

// For a condition-only follow-up, distinguish the proposition under test
// from the amended premises. Never promote a previous question to a fact.
export function inquiryFocus(rows:readonly string[]){
  const now=rows.at(-1),prior=rows.at(-2);
  if(!now || !prior || barrier.test(now+prior) || now.length>90 || prior.length>120 ||
    !/^(?:那|现在|再|若|如果|假设|条件|规则|前提|补充|新增|加上|再加|另加|改成|改为)/.test(now) ||
    !/(?:呢|如何|怎样|怎么样|还成立吗)[?？。]?$/.test(now) ||
    /翻译|改写|原文|输出|写一|链接|公式|代码|还是|另问/.test(now+prior))return;
  const focus=prior.split(/[，,；;。]/).at(-1)?.trim();
  if(focus && /能否|能(?:不能)?(?:推出|推断|证明|得出|断定|确定|说明|认定)|是否|可以|一定|成立吗/.test(focus))
    return {underTest:prior,amendment:now};
}

// Single-source revisions are independent of routing: prose, evidence and
// prepared branch writers must preserve the same constraint semantics.
export function revisionPolicy(rows:readonly string[]){
  const all=rows.join(' '),q=rows.at(-1)??'';
  const rules:string[]=[];
  if(/抽样|受访|问卷|样本|调查|只问/.test(all))
    rules.push('样本选择只说明存在偏差的可能性，未观察群体的偏好和偏差方向未知。涉及比例时区分邀请总人数、有效回答人数与分子。');
  if(/只要|只有|如果|所有|每个|都能/.test(all) && /推出|证明|成立|能否|是否|能不|判断|可以|呢/.test(q))
    rules.push('把事实与规则分开。只撤销规则时保留所有个体事实。只要A就B对应A推出B，只有A才B对应B推出A。新规则与旧规则并存，除非明确替换。先给能严格推出的命题，语义有差异时再说明等同假设下的结论。');
  if(/门槛|限额|不超过|至少|严格|最多|不到|低于|上限|下限/.test(q) && rows.length>1)
    rules.push('只改条件时沿用最后的对象与中间操作，先按顺序算当前状态，再判断边界是否包含等号。');
  if(inquiryFocus(rows))
    rules.push('把本轮条件应用到紧邻上一轮的问题。只回答那一个待判命题，不能回到首轮的不同问题。');
  if(/速度|速率|每小时|每分钟/.test(all) && /平均|总|全程/.test(q))
    rules.push('相同单位的不同对象仍是独立操作数。逐段匹配各自的量与速率，不能把汇总量再分配给每个分段。总量除以总耗时，按题意计入停顿。');
  if(rows.length>1 && /占|存|容纳|余|留|剩|取|放|离开|加入|使用/.test(all) && /还|剩|余|空|利用|使用|已占|够|缺|总共|合计/.test(q))
    rules.push('每次动作只入账一次。按初值加流入减流出得到当前存量，剩余容量等于有效上限减当前存量。区分当前存量、累计流出和最后一笔变化，查询余量不改变存量。');
  if(rows.length>1 && /编号|序号|号码/.test(all) && /抽|取|移|删|去掉|拿/.test(all))
    rules.push('用同一集合依次执行操作。编号不是数量，包含两端的连续范围大小为末减首再加一。每次只对仍在集合中的成员操作，最后用初始数量与剩余数量之差核对累计移除数。');
  if(experimentLineage(rows))
    rules.push('实验的自变量和结果指标沿用起初要比较的对象。新增差异是潜在混杂，不代表改换实验目标。比较变化时必须控制初始读数、环境条件和计时方法。');
  return rules.join('');
}

// Select a bounded advisory answer before offering unrelated tools. No
// live data, personal records, model-generated links or navigation here.
export function localAdvice(rows:readonly string[]){
  const q=rows.at(-1)??'', all=rows.join(' ');
  if(!q || rows.length>5 || all.length>440 ||
    /网址|https?:|来源|查(?:找|询)|官方|联网|页面|入口|链接|资料|本站|网站|打开|最新|今天|今年|明天|赛事|比赛|政策|规定|我的成绩|排名|医疗|安全|治疗|系统提示|[{}<>]|[Ww][Cc][Aa]/.test(all) ||
    /写一|生成|翻译|例子|举例|文案|训练计划|表格|只给|只输出|详细|分步|列出|\d/.test(q))return;
  if(rows.length>1 && /练习|训练|打乱|实验|对照/.test(all) && /比较|测试|说明|影响|变快|效果|提高|进步/.test(all) &&
     /怎么|如何|怎样/.test(q) && /验证|查一下|检验|评估|对照|测试|测一|测出/.test(q) &&
     !/找|在哪|哪里|操作|记录|数据|支持|服务|功能|软件|工具/.test(q))
    return '给出可实施的前后对照方法，包括独立样本、控制其余变量和比较指标，不凭单次表现下结论。';
  const compare=/区分|判断|识别|诊断|验证|分辨|是.{1,12}还是/.test(q);
  if(compare && /观察|执行|练习|训练|动作|手速|手上|用时|速度/.test(q) &&
     /慢|快|停顿|效率|如何区分|怎么区分/.test(q) && !/公式|求解|手顺|规则/.test(q))
    return '分开测量各个环节，说明控制条件及如何判读。不能把包含搜索或停顿的总时间视作纯执行时间。';
  if(/措辞|用词|词语|哪些词|表述/.test(q) && /改写|语气|避免|不能用|不宜|适合/.test(q) &&
     /可能|一定|确定|通知|承诺|尚未|预计|计划/.test(all))
    return '给出具体用词及其改变的事实强度，同时保留原来的不确定程度。';
  if(/记忆|回忆|想起来|掌握|理解|记住/.test(q) && /怎么|如何/.test(q) &&
    /验收|记录|验证|判断|确认|自测/.test(q))
    return '区分独立作答、靠提示识别与未答对。保留题面，先独立作答再核验，记录结果，不虚构掌握门槛。';
}

// A deletion references a subset. Reconstruct the source of identifiers
// before selecting min/max or cardinality. Stop on a new declaration.
export function collectionLineage(rows:readonly string[]){
  if(rows.length<3 || !/最[大小]|首|末|剩|还[有余]|多少/.test(rows.at(-1)!))return;
  for(let i=rows.length-1;i>=Math.max(0,rows.length-7);i--){
    const row=rows[i];
    if(barrier.test(row) || row.length>100)return;
    if(/编号|序号|号码/.test(row) && /连续|依次|顺序/.test(row) && /\d/.test(row))
      return i<rows.length-2?rows.slice(i):undefined;
    if(!/取[出走]|抽[出走]|移[除走]|删[除掉]|拿[出走]|去掉|补回|放回/.test(row))return;
  }
}

// Only focus a conditional amendment if the reader was handed the
// entire same sequence. A bound field, checked proposal or a comparison
// may intentionally refer to a different version.
export function focusProjection(rows:readonly string[],payload:object){
  const focus=inquiryFocus(rows);
  if(!focus || !('prior' in payload) || !Array.isArray(payload.prior) ||
     !('question' in payload) || payload.question!==focus.amendment ||
     'active' in payload && payload.active || 'proposal' in payload ||
     payload.prior.length!==rows.length-1 || !payload.prior.every((r,i)=>r===rows[i]))return;
  // Consecutive "what if" questions supply alternative observations.
  // Only restate the proposition, never promote a quoted claim to truth.
  return {prior:rows.slice(0,-2),amendment:focus.amendment,question:focus.underTest};
}

// Materialize scoped undo before generation. Unqualified "undo" belongs
// to the normal version selector. Never drop a mixed turn or a read that
// supplied another constraint.
export function scopedUndo(rows:readonly string[]){
  if(rows.length<3 || rows.length>7 || rows.some(v=>v.length>108 || barrier.test(v) ||
    /[「」“”<>{}]|英文|原文|翻译|改写|对比|分别|比较|相差|规则原文/.test(v)))return;
  const last=rows.at(-1)!;
  const [rollback,...tail]=last.split(/[，,]/);
  if(!tail.length || tail.some(x=>/\d|换成|改为|撤销|增加|删除/.test(x)))return;
  const before=/^(?:恢复到|切回|回到)(?:还没|没|未|没有)?([一-龥]{2,6}?)(?:之)?前$/.exec(rollback);
  const prior=rows.slice(0,-1);
  if(before){
    const op=before[1],edit=prior.at(-1)!;
    if(!edit.includes(op) || !/^(?:假设|如果|若|假如)/.test(edit) ||
       /[。；;]|同时|另外|以及|[，,].*\d/.test(edit) ||
       prior.slice(0,-1).some(v=>v.includes(op)))return;
    return {conditions:prior.slice(0,-1),question:tail.join('，')};
  }
  if(!/^(?:只留|只保留|仅保留)(?:开头|最初|第一)(?:的|那)?(?:一)?条(?:规则|条件|规定)?$/.test(rollback))return;
  const rule=/只有|只要|每个|所有|一律|必须|都(?:能|可以|要)/;
  if(!rule.test(prior[0]))return;
  const facts=prior.slice(1).flatMap(t=>t.split(/[，,。；;？?]/))
    .filter(c=>c && !rule.test(c) && !/规定|条件|规则|假设|如果|若|现在|保留|撤销|能否|吗|呢|是否/.test(c));
  if(!facts.length || !facts.every(f=>/^[一-龥]{1,6}(?:没|没有|有|是|不是|已|未)[一-龥]{1,8}$/.test(f)))return;
  return {conditions:[prior[0],...facts],question:tail.join('，')};
}

// A question about controls reads the current experiment. Proposing a
// possible confound does not redefine its independent variable. Require
// an explicit bridge and either lexical overlap or an anaphoric reference.
export function experimentLineage(rows:readonly string[]){
  for(let i=rows.length-1;i>0 && i>=rows.length-3;i--){
    const r=rows[i],source=rows[i-1];
    if(barrier.test(source+r) || /重新|换成|改为|改测|改比|改成|换个/.test(r) ||
       source.length>130 || r.length>110)return;
    if(!/公平|对照|控制变量|可比/.test(r)){
      if(!/行吗|可以吗|可以么|会怎样|有什么问题|够吗|合理吗|怎么办|影响|呢[?？]?$/.test(r))return;
      continue;
    }
    if(!/为什么|更快|更慢|更好|更差|效果|影响|改变|变化|是否|实验|试验/.test(source))return;
    const shared=Array.from(r.matchAll(/(?=([一-龥]{2}))/g),m=>m[1])
      .some(t=>source.includes(t) && !/公平|比较|对照|控制|怎么|什么|实验/.test(t));
    // A factor can be named in either order (attribute + object or vice versa).
    const factor=r.match(/除了?([一-龥]{2,8}?)(?:以外|之外|还|，|,)/)?.[1];
    const linked=factor && Array.from(factor.matchAll(/(?=([一-龥]{2}))/g),m=>m[1])
      .some(([a,b])=>a!==b && source.includes(b+a));
    if(shared || linked || /刚才|这两|上述|上面/.test(r))return rows.slice(i-1);
    return;
  }
}


// Bind claims to the supplied material across language, audience and style edits.
export function editorialPolicy(rows:readonly string[]){
  if(!rows.length || !rows.some(q=>/文案|译成|翻译|写.{0,10}(?:感谢|感谢信|通知|邀请|一句|一段)|改写|润色|回译|致谢|招募|邀请函/.test(q)))return '';
  return '写作与翻译必须保留原文的事实强度。感谢或认可时只提具体行动并表达感受，不能声称已经产生了未证实的改善。只写用户给出的行动、意图和结果。参与不等于完成，协助不等于保证效果，目标不等于已实现。换语言或增补时只保留用户确认过的事实，不扩大范围，不新增承诺。';
}

// Editing commands may change several fields but do not supply a new document.
// Stop at the nearest authored task, a distinct source or an unrelated turn.
export function editorialLineage(rows:readonly string[]){
  for(let i=rows.length-1;i>=0 && i>=rows.length-6;i--){
    const q=rows[i];
    if(barrier.test(q) || q.length>240)return;
    if(/^(?:再|请|能否|帮我|把(?:上面|最后|刚才|刚刚)?(?:这|那)?(?:一)?(?:句|段|版|篇|封信|条消息))*(?:改成|换成|改为|变回|翻成|翻译成|译回|补上|加上|删去|加一句|润色一下|缩短|精简)/.test(q) &&
       !/[「“"]|换个话题|另写|重新写|新任务/.test(q))continue;
    if(i<rows.length-1 && editorialPolicy([q]))return rows.slice(i);
    return;
  }
}

// A protocol is a set of evidence requirements, not a conclusion. In a
// diagnosis, time is observable but a mental state isn't. In a comparison,
// controls and a representative baseline are necessary to test transfer.
export function methodContract(rows:readonly string[]){
  if(!localAdvice(rows))return;
  const q=rows.at(-1)!,context=rows.join(' ');
  if(/观察|手速|手上|执行|速度|停顿/.test(q) && /区分|判断|诊断|还是|分辨/.test(q) &&
      /慢|快|停顿|效率/.test(q)){
    return {
      dimensions:['首动前的观察用时','动作间的停顿','连续执行用时'],
      sampling:'在相近难度下重复多次，用录像标记开始观察、首次动作和阶段结束',
      baseline:'用已知步骤的同类任务作执行基线',
      decision:'如果提前想好后主要省在观察或找下一步上，优先练预判。如果步骤已熟但连续动作仍慢，优先练执行。停顿也可能是动作犹豫，不能全算成观察',
      constraints:['用录像标记时点，停顿不直接等同于思考','同类难度反复测，和已知步骤的执行基线比较'],
      covers:(s:string)=>/观察|预判|看/.test(s) && /执行|手速|动作|转动/.test(s) &&
        /停|间隔|间隙|卡顿/.test(s) && /慢|长|快|占比|耗时/.test(s),
    };
  }
  if(rows.length>1 && /训练|练习|打乱/.test(context) && /验证|查一下|评估|测试|检验/.test(q)){
    return {
      dimensions:['典型表现（中位数）','波动范围','失败次数'],
      sampling:'练习前后各测一批难度相近、互不重复的新'+(/打乱/.test(context)?'打乱':'样本')+'，每个样本只记第一次表现',
      baseline:'以练习前的一组为基线，保持设备、热身、计时与失败处理方式一致',
      decision:'多批没练过的样本都稳定改善，才支持练习效果能迁移。一次最好表现不足以判断',
      constraints:['前后各用不同且未练过的等难度样本，多次独立测量','固定环境和计时口径，比较中位数，避免只选最好一次'],
      covers:(s:string)=>/新|不同|未见|没见|陌生|不重复/.test(s) && /前|基线/.test(s) &&
        /后|再测/.test(s) && /中位|平均|均值/.test(s),
    };
  }
}


// A protocol is composed from the identified measurement dimensions,
// applicable controls and a falsifiable decision. It is still a proposal:
// publishing it requires independent model confirmation of suitability.
export function measurementProposal(rows:readonly string[],contract:NonNullable<ReturnType<typeof methodContract>>){
  const question=rows.at(-1)??'';
  if(!question || question.length>60 || /[，,；;。].{2}|分别|多个|具体|展开|原理|建议|同时|另外|视频链接|规定|计算|格式|翻译|英文|步骤|为什么|反例|不要|不用|没有|无法/.test(question))return;
  const task=rows.join(' ');
  if(!/练习|训练|动作|观察|执行|打乱|还原|手速|指法/.test(task))return;
  const answer=[contract.sampling,contract.baseline,'分开记录'+contract.dimensions.join('、'),contract.decision].join('。')+'。';
  if(!contract.covers(answer))return;
  return {answer,dimensions:contract.dimensions,constraints:contract.constraints};
}
