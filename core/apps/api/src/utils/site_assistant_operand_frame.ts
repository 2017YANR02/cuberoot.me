// A writer and a validator must read the same version. Only annotate literal
// user operands. No inference from the assistant's wording or a tool result.
const unsafe=/https?:|[{}<>]|网页|来源|撤销|切回|恢复原|回到|附件|系统提示/;
const numbers:Record<string,number>={'半小时':30,'半个小时':30,'一刻钟':15,'三刻钟':45,'半分钟':0.5};
const timeLiteral=/(?<![一二三四五六七八九十\d.])(?:半个?小时|[一三]刻钟|半分钟)|(?<![\d.:])(?:[01]?\d|2[0-3])[:：][0-5]\d(?![\d.:])/g;
export function normalizedTime(literal:string){
  if(Object.hasOwn(numbers,literal))return numbers[literal];
  const [h,m]=literal.split(/[:：]/);
  return Number(h)*60+Number(m);
}

export function readConstraints(rows:readonly string[]){
  if(rows.length<2 || rows.length>8 || rows.some(s=>s.length>180 || unsafe.test(s)))return '';
  const question=rows.at(-1)!;
  const source=rows.join(' ');
  if(/译|改写|原文|通知|造句|文案|抄写|引用|写一|句子|解释词/.test(source))return '';
  if(/证明|说明|证实|认定|推断|推知/.test(question) && /许可|预约|计划|预定|批准|报名|允许|申请|审批|能用|可以/.test(source))
    return '先判断材料的时间、对象和事件是否对应。严格区分许可、意向与实际发生。只说材料能直接支持的事实，间接线索不能作为履行证明。';
  if(/排除|控制|影响|干扰|实验|归因/.test(question) &&
     /比较|对比|改变|变化|提高|证明|影响|因果/.test(source))
    return '先回答本轮要控制或排除的因素，明确说出该因素并给出可执行的控制方法；不可只讨论上轮因素。原比较对象不变，区分干预、混杂、结果和测量顺序。';
  if(/这个解释|这种说法|这个理由|这一解释|上述原因/.test(question))
    return '若上文有不同解释，分别点明各解释在新条件下能否成立以及原因。不要用无明确主语的肯定或否定开场。';
  if(!/几|多少|时[间刻]|总共|合计|还需|结束|到达|算|用时|时速/.test(question) ||
      !/分钟|小时|刻钟/.test(source) || /[秒：:]\d{2}[.:：]|秒表|时区|日期|代码|比例尺为/.test(source))return '';
  const times=[...new Set(source.match(timeLiteral)??[])];
  if(!times.length || times.length>6)return '';
  const units=times.map(s=>s+'='+normalizedTime(s)+'分钟').join('，');
  return '统一以分钟计算。'+units+'。时刻是距零点的分钟数，时长是间隔。分别更新起点和各段时长，最后转回时刻并标明是否跨日。总时长包含停顿时，有效工作时长等于总时长减停顿。倒求速度或效率用有效时长。';
}

// Derive a target variable only from an explicit control request. Reject
// stale dissertations about a different variable in the preceding turn.
export function omittedFocus(question:string,answer:string){
  const mention=/^(?:为了?|想|要|怎么|如何)?(?:排除|控制|消除)([\p{Script=Han}]{2,12}?)(?:不同|差异|不一致)?的(?:影响|干扰)[，,。?？]/u.exec(question)?.[1];
  if(!mention || /这个|上面|其他|别的|其余|这些/.test(mention))return false;
  const pairs=[...mention.matchAll(/(?=([一-龥]{2}))/g)].map(m=>m[1]);
  return pairs.length>0 && !pairs.some(p=>answer.includes(p)) && /[一-龥]/.test(answer);
}

// Recheck only fully parsed equalities. Seconds displays, unknown units,
// approximations and quotations never serve as a proof.
export function clockConflict(text:string){
  if(text.length>2000 || /约|大概|时区|秒|错误|不对|反例|[“”"]|≈/.test(text))return false;
  const clauses=text.normalize('NFKC').replace(/[\s]/g,'').replace(/−/g,'-').split(/[。;,!]/);
  for(const clause of clauses){
    const match=/^(?:[一-龥]{0,10}[:为是])?((?:[01]?\d|2[0-3]):[0-5]\d)((?:[+-]\d{1,4}分钟?){1,8})=(次日|第二天|翌日|当天)?((?:[01]?\d|2[0-3]):[0-5]\d)$/.exec(clause);
    if(!match)continue;
    let sum=normalizedTime(match[1]);
    for(const delta of match[2].matchAll(/[+-]\d+/g))sum+=Number(delta[0]);
    if(sum<0 || sum>=2880)continue;
    if(sum%1440!==normalizedTime(match[4]) || match[3] && (match[3]==='当天')!==(sum<1440))return true;
  }
  return false;
}

// Output restrictions are applied after resolving the operands. The same
// relative operations apply to the focused reader and the tools fallback.
export function samplingContract(rows:readonly string[]){
  const source=rows.join(' ');
  const q=rows.at(-1)??'';
  if(!/稳定|波动|离散|方差/.test(source)||!/计时|每把|单次|选手|成绩|用时|最好平均|轮次/.test(source)||
    /改写|翻译|文案|原文|只给|物理|材料|系统/.test(q))return '';
  if(/失败|无效|DNF/.test(q) && /删|忽略|剔除|排除/.test(q))
    return '说明剔除后仅能描述成功样本，失败风险被隐藏，可能产生选择偏差；不能断言成功子集的数值或方差必然向某一方向变化。';
  if(/哪些|数据|信息|采集|记录/.test(q))
    return '列出每轮每次的原始用时和失败标记（DNF），比较成功用时波动时另报失败率，不能只收集有效平均。';
  return '单个最优统计值不能代表总体集中趋势或波动；区分单轮和全部尝试，不能从最好平均相等推出整体平均相等。';
}

export function operandGuide(rows:readonly string[]){
  const q=rows.at(-1)??'';
  if(!q || rows.length>8 || rows.some(r=>unsafe.test(r)) || rows.join('').length>720 ||
     /改写|翻译|译为|剧本|代码|程序|编程|文案|示例代码|照抄|原文/.test(q))return '';
  const source=rows.join(' ');
  const hints:string[]=[];
  // Limit inferences by the operation, not by a list of example topics.
  if(/对比|比较|对照|实验|是否导致|归功|归因|能说明|变化/.test(source) &&
     /干扰|因素|影响|问题|能否|推断|结论|导致|可能|为什么/.test(q))
    hints.push('仅说明题设能证明的关系。多项条件一起变化会混淆归因。判断混杂时只用一句话点明用户明确说发生变化的条件和不能单独归因的对象，不列举题设外的实际差异，不推断方向、难易或机理。');
  if(/相同|一样|相等|相反/.test(q))hints.push('分别计算两边后只给一个一致判断，避免先写肯定再推翻。');
  if(/指什么|是什么意思|什么叫|如何理解|是什么含义|含义是什么/.test(q))
    hints.push('先给核心定义和判断标准。只解释所问概念，区分通常做法与必要条件；不要推测后续步骤、无法完成的后果或扩展到其他语境。');
  if(/反过来|逆命题|反之|倒过来|前提|充分|必要/.test(q))
    hints.push('保留原定义的全部前提。否定逆命题时给出符合前提的反例，不得省略限定条件或把单个性质说成定义。');
  if(/语气|措辞|语义|口气/.test(q))hints.push('区分能力、可能性、承诺和已发生的事实，不得把有能力做某事说成一定会做。');
  if(/只说|只报|仅回答|只回答/.test(q))hints.push('只给明确指定的字段，不重复前面的结论或理由。');
  if(/总.{0,3}(?:时间|用时|时长)|合计|共需/.test(q) && !/相差|差多少|节省|多用|少用/.test(q))
    hints.push('最后答案给更新后的总量，不给相对原来的差值。');
  const sampling=samplingContract(rows);
  if(sampling)hints.push(sampling);
  if(/(?:[上下左右前后]面|方向|视角)/.test(source) && /[UDLRFB]/.test(source) && /转动|回到|还原|相当/.test(q))
    hints.push('观察方向只影响所见的顺逆，不能改变记号实际操作。只问合成结果时不要额外描述视觉方向。');
  if(/撰写|起草|写一/.test(q) && /公告|通知|简报|交接/.test(q))
    hints.push('只转述给出的事实和动作，省去落款日期、额外要求与套话。');
  if(/平均|除以|比率/.test(q))
    hints.push('区分精确值和近似值。不能整除时保留分数或标明约等于。');
  if(/^[a-z][^\p{Script=Han}]{12,}$/iu.test(q) && !/chinese|mandarin|translate|in (?:spanish|french|german|japanese)/i.test(q))
    hints.push('Answer this English question in English.');
  if(/打乱/.test(source) && /复原|还原|逆序/.test(q))
    hints.push('区分复原目标与实现路径，逆序列是可行解，但达到同一状态的手顺可以不同。');
  if(/打乱|魔方|复原|练习|用时|一把/.test(source) && /测试|误判|对照|记录|偏差|打乱难度/.test(q))
    hints.push('不要用序列步数当作难度。计时成绩最好的一把是全体有效用时中的最小值，绝不能说成最大值或上尾。随机分配降低偏差，不保证有限样本完全平衡。');
  if(/魔方|打乱|复原|三阶|单次|每把|一把|DNF/.test(source) &&
     /成绩|耗时|最好|达标|用时|稳定|DNF|秒/.test(source)){
    hints.push('计时项目有效用时越短越好。DNF 是未完成，不是用时。个人检验要写明样本、达标界线、失败处理，注明是自定建议。只问原因则不另列标准。');
  }
  if(rows.length>1 && /only (?:the )?(?:new |updated |final )?number|只(?:报|写|要|给)(?:数字|数值|数)/i.test(q))
    hints.push('在内部独立复核本轮条件、增减项与最终数值。输出只有数字，不输出推理内容。');
  if(rows.length>1 && /条件|约定|假设|规则|只有|前提/.test(source) && /能|证|推出|判断|确定|成立|说明/.test(q))
    hints.push('规则被替换时只用新蕴含关系。若已知后件不成立，前件也不成立。先核对逆否再下结论，不保留已推翻的初步判断。');
  if(/概率|几率/.test(q) && /抽|摸|选取|拿出|放回/.test(source))
    hints.push('按事件顺序更新每类数量，抽样前重算总量，逐次核对是否放回。用普通分数 a/b 表示。');
  if(rows.length>1 && /倒过来|反过来|交换|互换|反向/.test(q) && /减|差值|净差/.test(source))
    hints.push('若只交换被减数和减数，新差应与旧差互为相反数。两边若有相同增减，差值不变，不能只更新一边。');
  if(rows.length>1 && /换算|表示|单位|改[用为报]|折合/.test(q) && /米|克|升|小时|分钟|千瓦|公顷/.test(q))
    hints.push('只换单位时，按全部生效的增减重新求上一问的最终量，再只换算该量。禁止用未修改的初值。区分长度、面积和体积的换算倍率。');
  return hints.join(' ');
}

// The response guard rejects arbitrary objects. A numeric TeX fraction
// has no object fields. Convert only flat, positive-denominator operands.
// A mathematical label is prose, not a nested answer envelope. Decode
// only flat labels and elementary arithmetic; leave other braces intact
// so the existing structured-output and tool guards still reject them.
// Normalize bounded display arithmetic before validators look for
// object syntax. Keep unknown TeX, structured output and links intact.
function displayArithmetic(value:string){
  // Inline numeric operands in markdown are data, not program code.
  const input=value.replace(/(?<!\x60)\x60[0-9.,、 +%×÷=()-]{1,96}\x60(?!\x60)/g,'')
    .replace(/(?<!\x60)\x60(?:DNF|DNS|\d+(?:\.\d+)?)(?:[、, ]+(?:DNF|DNS|\d+(?:\.\d+)?))*\x60(?!\x60)/g,'');
  if(value.length>3000 || /https?:|\x60|["<>]|\[\[|tool_call|sourceIds|answerKind/i.test(input))return value;
  return value.replace(/\\\[([^\[\]]{1,360})\\\]/g,(original,expression:string)=>{
    const math=plainFractions(expression.trim())
      .replace(/\\[dt]?frac\{([0-9.×÷+*/()− -]{1,90})\}\{([0-9.×÷+*/()− -]{1,90})\}/g,'(($1)/($2))')
      .replace(/\\approx(?![a-zA-Z])/g,'≈')
      .replace(/\\text\{\s*(千克|克|米|分钟|秒|小时|元|个|次|件|分|厘米|毫米|公里)\s*\}/g,' $1');
    return /^[\d\s.+*()/%％×÷≈=−-]+(?:千克|克|米|分钟|秒|小时|元|个|次|件|分|厘米|毫米|公里)?$/.test(math) && /\d/.test(math)?math:original;
  });
}

export function calculationText(value:string){
  value=displayArithmetic(value);
  if(value.length>3000 || /https?:|\x60|["<>]|\[\[|tool_call|sourceIds|answerKind/i.test(value) ||
     /[{}]/.test(value) && !/\\\([^\n]*[=+\-×÷]([^\n]*)\\\)/.test(value))return value;
  value=value.replace(/(\d[\d.%％)]*\s*)\\approx\s*(?=[+-]?\d)/g,'$1≈');
  const flat=value.replace(/\\\(([^\n]{1,300}?)\\\)/g,(_,body:string)=>
    '('+body.replace(/\\text\{([一-龥a-zA-Z ]{1,20})\}/g,'$1').replace(/\\approx(?![a-zA-Z])/g,'≈')+')');
  const rendered=plainFractions(flat);
  return /[{}]/.test(rendered)?value:rendered;
}

export function plainFractions(value:string){
  if(!/\\(?:[dt]?frac|(?:times|div)(?![a-zA-Z]))/.test(value) || /\x60|https?:|["“”]|[<>]/.test(value))return value;
  return value.replace(/\\(?:[dt]?frac)(\d)([1-9])(?!\d)/g,'($1/$2)').replace(/\\times(?![a-zA-Z])/g,'×').replace(/\\div(?![a-zA-Z])/g,'÷').replace(/\\[dt]?frac\{(-?\d{1,12})\}\{([1-9]\d{0,11})\}/g,'($1/$2)');
}

// This checks consistency, not provenance. Never feed model-produced
// numbers into the next turn or substitute them for verified tool data.
// Require a contiguous, homogeneous list and an explicit named extremum.
export function inconsistentExtremum(text:string){
  if(text.length>700 || /[“”「」"]|并非|不(?:是|算)|如果|假设|举例|改前|改后|原先|之前|曾经|后来/.test(text))return false;
  const statement=text.replace(/[ \t*]/g,'');
  const match=/(?:^|[，,。；;\n])([一-龥A-Za-z]{1,8}?)(?:的)?(?:用时|耗时|时间|时长|长度|距离|重量|分数|得分|数值|数量)?(最长|最短|最高|最低|最大|最小|最多|最少|最快|最慢)[：:，,。；;\n]/.exec(statement);
  if(!match)return false;
  const values=new Map<string,number>();
  const items=[...statement.matchAll(/(?:^|[，,、：:；;\n])([一-龥A-Za-z]{1,8}?)[:：]?(-?\d{1,9}(?:\.\d{1,6})?)(分钟|秒|小时|毫秒|厘米|毫米|米|千克|克|人|个|分|元|件|次)(?=$|[，,、。；;\n])/g)];
  const unit=items[0]?.[3];
  if(items.length<2 || items.length>24)return false;
  for(const [i,item] of items.entries()){
    const prior=items[i-1];
    if(item[3]!==unit || values.has(item[1]) ||
       prior && item.index!==prior.index+prior[0].length)return false;
    values.set(item[1],Number(item[2]));
  }
  const claimed=values.get(match[1]);
  if(claimed===undefined || /快|慢/.test(match[2]) && !/分钟|秒|小时/.test(unit))return false;
  const best=/长|高|大|多|慢/.test(match[2])?Math.max:Math.min;
  return claimed!==best(...values.values());
}

export function contradictsConclusion(value:string){
  if(inconsistentExtremum(value))return true;
  // Reject a draft that visibly retracts its own opening verdict. A
  // change of subject or an explicitly hypothetical alternative is valid.
  if(value.length<=400 && !/[“「"]|如果|假如|分别|但|其他|反例|前者|后者/.test(value)){
    const verdict=/^(?:结论[:：])?(不一样|不相同|不同|相同|一样)[。！]/.exec(value);
    const revised=/(?:等等|等一下|更正|算错|重新计算).{0,25}?(?:两[者组项]|二者)(?:其实|实际|实际上|应当|是)*(不一样|不相同|不同|相同|一样)/.exec(value);
    if(verdict && revised && verdict[1].startsWith('不')!==revised[1].startsWith('不'))return true;
  }
  if(value.length>420 || /[「」<>]|分别|另一|原先|本来|开始时|后来|之前|现在则|前者|后者|反例/.test(value))return false;
  // Require matching predicates, not just two different polarities in
  // adjacent sentences. "Cannot infer X, only Y" is normally consistent.
  const unquoted=value.replace(/“[^”]*”|"[^"]*"/g,'');
  // A self-correction at the end does not make a contradictory opening
  // safe to publish. Compare only bare verdicts with a single referent.
  const first=/^(?:结论[：:])?(一样|相同|不一样|不同|不相同)[。！]/.exec(unquoted);
  if(first && !/但|如果|假设|另一|对比|原来|之前|现在|改[为成]|[“”]/.test(value)){
    const end=/(?:[，,。；](?=两组|两者|二者|两项)|所以|因此|实际上|其实|即|可见|结论是)[，,:：]?(?:两者|二者|两组|两项|比例|结果|数值|均值|平均|中位数|是|都|的|均|比率|达标率|成功率){0,6}(不相同|不一样|相同|不同|一样)[。！]?$/.exec(unquoted);
    if(end && first[1].startsWith('不')!==end[1].startsWith('不'))return true;
  }
  // Require a matching assertion predicate and an explicit conclusion.
  // Do not mix two subjects, quotations or contrastive subquestions.
  const negative=/^(?:结论[：:])?(?:不能|无法|不可)(确认|判断|断定|确定|证明)[。！]/.exec(unquoted);
  if(negative && !/但|若|如果|例[如子]|分别|假[如设]|除非|反例|只要|然而|能否|是否/.test(unquoted)){
    const end=unquoted.split(/因此|所以|由此|可见/);
    if(end.length===2 && !/不能|无法|不可能|不足|仅能|只能/.test(end[1]) &&
       end[1].includes('可以'+negative[1]) && !/仅|部分|另|而非|至于|其他|不代表|不同|至少/.test(end[1]))return true;
  }
  // A bare affirmative cannot introduce an explicit final statement
  // that the requested result is indeterminate (single proposition only).
  if(/^能[。！]/.test(unquoted) && /(?:无法|不能)(?:唯一|明确)?确定[。！]?$/.test(unquoted) &&
     !/但|不过|如果|若|至于|另|前提/.test(unquoted))return true;
  // An explicit answer and the final decision must agree on the same
  // epistemic predicate. Do not compare a quoted question with its answer.
  const polarity=/^(不|无)?(能|法)(确定|断定|确认|判断)[。！]/.exec(unquoted);
  if(polarity){
    const end=/(?:因此|所以|故|综上|可见|结论.{0,8}?)[，,:：]?(不|无)?(?:能|法)(确定|断定|确认|判断)[。！]?$/.exec(unquoted);
    if(end && end[2]===polarity[3] && Boolean(end[1])!==Boolean(polarity[1]))return true;
  }
  const verdict=/^(相同|一样|不同|不相同|不一样)[。！,，：]/.exec(unquoted);
  const end=/(?:因此|所以|故|可见|总之|结论是)[，,]?(?:两者|二者|两个|最终)?(?:的)?(?:结果|效果|状态)?(相同|一样|不同|不相同|不一样)[。！]?$/.exec(unquoted);
  if(verdict && end && verdict[1].startsWith('不')!==end[1].startsWith('不'))return true;
  const unresolved=/^(?:还|仍|尚)?(?:不能|无法|难以)(?:确定|确认|判断)([一-龥]{0,4})(有没有|是不是|能不能|是否有)([一-龥]{1,8})[。；]/.exec(unquoted);
  if(!unresolved)return false;
  const [,subject,modal,object]=unresolved;
  const outcomes=modal==='是不是'?['是','不是']:modal==='能不能'?['能','不能']:['有','没有','无'];
  const final=unquoted.replace(/[。！!]+$/,'');
  if(/(?:不能|无法|难以|不足以|不能据此)(?:推出|判断|确定|断定|确认|得出)[一-龥]{1,15}$/.test(final))return false;
  return outcomes.some(v=>['推出','判断','确定','断定','确认','得出'].some(op=>final.endsWith(op+subject+v+object)));
}

// Direction belongs to the measured variable. Scores and times can have
// opposite rankings. Never apply this rule to points, counts or quotations.
export function metricConflict(rows:readonly string[],answer:string){
  const text=rows.join(' ');
  if(!/打乱|魔方|计时|用时|秒/.test(text) || !/最快|最好|最慢|最差/.test(rows.at(-1)??'') ||
     /积分|得分|步数|成功率|排名|分数|原话|翻译|改写|照抄|为什么错/.test(text))return false;
  const s=answer.replace(/[*“”\s]/g,'');
  if(/不是|并非|不应|不能说|误以为|误认为|反例/.test(s))return false;
  return /(?:最快|最好)(?:的)?(?:一次|一把|用时|成绩)?(?:往往|等于|意味着|就是|属于|是|为|取)[^，。！？；]{0,14}(?:最大值|上尾|最高用时)|(?:最慢|最差)的?(?:一次|一把|用时|成绩)?(?:就是|等于|属于|是|为|取)[^，。！？；]{0,14}(?:最小值|下尾|最低用时)/.test(s)
    || /只取上尾.{0,30}最小值|只取下尾.{0,30}最大值/.test(s);
}
