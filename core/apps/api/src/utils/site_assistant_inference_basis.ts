import {layerSymbols} from './site_assistant_layer_symbols.js';
import {trialOnly,observationSpan,comparisonScope} from './site_assistant_premise_roles.js';
// Independent of an answer draft. Derive only relations that follow from
// a known domain. The model must decide which premises the user supplied.
type Basis={domain:'order'|'incidence'|'composition'|'observation'|'layer'|'motion'|'orientation';facts:string[]};
const statistic=/均值|平均|最快|最慢|中位数|极差|最[大小]值|第几名/;
const comparison=/更快|更慢|更[大小]|比.{0,10}[快慢大小]|谁[快慢]|相同|一样|高于|低于|超过|大于|小于/;
const measurement=/实验|样本|稳定|公平|速度|成绩|调查|对比测试|测试要求|耗时|计时|达标率|抽样|误差/;
const outer=/相邻|相对|对面|交换|先后|顺序|换序|交集|重叠/;
const exclude=/链接|入口|网址|官方|世界|网站|选手资料|推荐|判罚|成绩单|登录|查[询看]|最新|新闻|搜索|图片|我的记录|改写|引用|翻译|文案|代码|(?:新|换个)问题|指令|[{}<>]|https?:|WCA/i;
export function inferenceBasis(rows:readonly string[]):Basis|undefined{
  const text=rows.join(' '),q=rows.at(-1)??'';
  if(!q||text.length>650||exclude.test(text))return;
  const scope=comparisonScope(rows);
  if(scope)return {domain:'order',facts:[scope.rule,...scope.filters.map(({turn,filter})=>'第'+turn+'轮统计条件：'+filter)]};
  const span=observationSpan(q);
  if(span)return {domain:'observation',facts:['区分证据涉及的时间（'+span.observed+'）和要判断的时间（'+span.target+'）。不同时间的事件需要各自的证据，不能从单次记录推断另一时间必然发生或没有发生。']};
  const unsupported=trialOnly(rows);
  if(unsupported.length)return {domain:'observation',facts:[
    '只能报告已确认事实。以下数值只出现在试设中，既不能写成已发生，也不能写成已执行的修改：'+unsupported.join('、')+'。'
  ]};
  if(/稳定|离散|波动|分散/.test(text) && /均值|平均值|中位数|最快|最慢/.test(text) &&
     /哪个|建议|指标|量|代表|相同|稳定/.test(q) && !/训练计划|推荐课程|调整|报名/.test(text))
    return {domain:'order',facts:['稳定性要看波动而非位置。若只能补充一个指标，优先用直接衡量离散程度的量（如标准差），说明如何按同一口径比较。']};
  if(rows.length>1 && /只有.{1,28}才|只要.{1,28}就|^[一-龥]{2,10}都[一-龥]{2,12}[，,。]/.test(rows[0]) &&
      /推[出断]|成立|确定|确认|断定|证明|一定|可能|[吗呢][？?]?$/.test(q) &&
      !/哪个|元素|条例|条款|计划|比赛|规则|来源|链接|训练方法|怎么|为什么/.test(text))
    return {domain:'order',facts:[
      '将规则定向。所有 A 都有 B 等价于没有 B 就不是 A，只有 B 才能 A 同样是 A 推出 B。不能倒推。若撤销逆向规则，原方向和逆否仍有效。问先前推断是否仍成立时，先用旧条件求原结论，再用新条件重判同一命题。'
    ]};
  // Counts belong to the experiment, not to the current event predicate.
  // Do not infer a population or independence without replacement rules.
  if(/概率/.test(q)&&/随机|等可能/.test(text)&&/放回/.test(text)&&!/权重|有偏|不均|不等|停止|直到|抽完|抽光/.test(text)){
    const draws=[...text.matchAll(/(?:抽|摸|取)(?:取)?([一二两三四五六七八九十]|[1-9]\d?)(?:支|枚|只|个|张|次|颗|回|球)/g)];
    const n=draws.length===1?draws[0][1]:undefined;
    if(n && !/又抽|再抽|另抽|改变次数|次数不定|改为.{0,3}次|增加|减少|多抽|少抽/.test(text))
      return {domain:'order',facts:['最后明确的抽取次数为'+n+'，只改放回方式或目标事件时，抽取次数不变。等概率且每次放回混匀时，至少一次命中用一减全未命中的概率。无放回则逐次更新可选数。']};
  }
  if(/(?:各自|每|逐|所有|至少|只知道|仅凭)/.test(text)&&/更[快慢高低]|比.{0,8}[快慢高低]/.test(text)&&/判断|能说|确定|必然|推断|所有|每一?轮/.test(q) && !statistic.test(text))
    return {domain:'order',facts:['区分存在和全称。一个满足条件的例子并不足以覆盖所有项；要否定全称只需一个反例。']};
  if(/两[项种类个门]|交集|并集|既.{1,12}又/.test(text)&&
     (text.match(/\d+个?人/g)?.length??0)>=3 && /至少|最多|至多|都有|都会|人数|多少人|只会|只参加/.test(q))
    return {domain:'order',facts:[...populationBounds(rows),'两个集合的交集人数 = 两个集合人数之和减并集人数。下界是零与两者人数之和减总人数中较大者，上界是较小集合人数。若人人都至少属于其中一个集合，并集就是全集。单独属于某一集合的人数应从该集合扣除交集。']};
  if(statistic.test(text)&&comparison.test(text)&&/各|双方|两[组名个人天]|[甲乙]|逐[个把次项]|每[项把次轮]/.test(text)
      && !/Ao\d|去[掉头尾]|无效|DN[FS]|加权|取整|四舍五入/i.test(text)
      && (comparison.test(q)||statistic.test(q)))return {domain:'order',facts:[
    '同样本量时，若每个对应值都严格更小，令最小逐项差为正数 d。排序后每个对应次序值仍至少差 d（最小值可直接比较另一组最快那次的对应值），故两端、中位数及算术均值都严格更小。只比较一个汇总量一般不能反推逐项或其他指标。先看本轮有没有更强的条件。'
  ]};
  // A revision needs the original draft and constraints, not a new inference.
  if(measurement.test(text)&& !/设计|拟定|制定|改成|改为|改写|安排|方案|计划|步骤/.test(q)&&/抽样|干扰|公平|控制|因素|原因|有偏|偏差|样本|对照|效果|测验|陌生|测试要求/.test(q))
    return {domain:'observation',facts:[
      '样本覆盖、观测指标、干预因素分别核对。不同条件下的结果不能直接相互替代。共同变动不等于共同起作用，不假定任一变量有影响。对未见材料的测试每次须使用未接触过、难度分布可比的不同材料。'
    ]};
  if(/异形|高阶|[四五六七八九]阶|宽转|内层|切片|盲拧|桥式/.test(text))return;
  if(/三阶|3[x×]3/.test(text)&&/棱|角块/.test(text)&&/中心|贴纸|位置|朝向|翻转/.test(text)&&
     /对上|复原|中心|贴纸|位置|朝向|翻转|归位/.test(q) && !/手顺|公式|几种|多少|推导/.test(q))
    return {domain:'orientation',facts:[
      '三阶固定中心决定目标位置。把整块颜色集合与当前位置各中心比较，集合相同就是位置正确；位置正确但两张贴纸恰好反了就能直接判定棱的朝向错。整颗转体不影响匹配。正常转层保持棱翻转和为偶数、角扭转和为零模三。'
    ]};
  if(!/二阶/.test(text) && /三阶|3[x×]3|魔方/.test(text) && /还原|复原/.test(text) &&
     /(?:^|[^A-Za-z])[URFDLB](?:2|'|[^A-Za-z]|$)|转动|转层/.test(text) &&
     /面|同色|不变|复原|还原|状态/.test(q) && !/镜像|几步|公式|求逆|打乱|盲拧|拍摄|计算|视频/.test(text))
    return {domain:'motion',facts:[
      '仅当初态已复原且只转同一外层时，同一外层的多次转动先按带符号四分之一圈数求和，模四为零就全复原；否则该面及其对面各自仍同色，其余四个面各换一条边。先累积所有已执行步骤再求剩余量。询问不会改变状态，未指定方向不得擅定。不同轴不能这样相加。'
    ]};
  if(/(?:三阶|二阶|魔方|[23][x×][23])/.test(text) && /同色|拼好|一面|侧面|侧边|一排/.test(text)
      && /一层|整层|第[一二]层|中间层|侧边|侧面|中心|一排|相邻边|同色/.test(q)
      && !/公式|角块|方向|教程|怎么拼|手顺|打乱|步骤/.test(q))
    return {domain:'layer',facts:[
      '分开验收每层。一个面同色只满足朝向。若此面已同色且相邻四面靠它的一排各自对齐中心（普通二阶只需各排同色），这层就完成了。上轮的假设在同一情境继续有效；一层完成不能保证其他层也好。角棱错位不是单个块独自换位。'
    ]};
  if(/二阶/.test(text))return;
  if(/三阶|魔方/.test(text) && /半圈|半转|顺时针|逆时针/.test(text) && /怎么记|记号|记作|简写/.test(q) && !/相对|对面|转体|方向看|背面|换面|改从|视角/.test(text)){
    const faces=[...new Set(text.match(/[上下左右前后顶底](?=面|层)/g))];
    if(faces.length===1){
      const face=layerSymbols[faces[0]];
      return {domain:'motion',facts:['沿用指定的'+faces[0]+'面 '+face+'，正对它看，顺时针九十度写 '+face+'，逆时针九十度写 '+face+"'，任一方向半圈写 "+face+'2。不要改用其他面举例。']};
    }
  }
  if(outer.test(q)&&/转|面|层|[URFDLB]/.test(q)&&/转|换序|交换/.test(text)&&/魔方|三阶|[URFDLB]和[URFDLB]/.test(text)&&
     !/转体|公式|转速|观察|算法|手顺|速度/.test(text))
    return {domain:'incidence',facts:[
      '固定持方，U/D、R/L、F/B 是三组相对面，每组两外层作用位置不相交，转层可以交换。相邻两面共享一条棱两个角，四分之一转不交换。换序与整颗转体无关。'
    ]};
  if(/\bF2L\b|CFOP/i.test(text)&&!measurement.test(q)&&/几对|多少对|一对|配对|几组|多少组|块|角|棱|槽|位置|哪个层|哪层|顶层/.test(q)&&
     !/公式|手顺|计时|练习|例子|步骤|方案|几步|转体|打乱|[0-9]秒/.test(q))
    return {domain:'composition',facts:[
      '标准三阶 CFOP 的 F2L 有四个槽位，每槽一对共两块，即一个底层角和一条对应的中层棱。目标槽由两个侧色中心确定。十字与四对归位后只需检查顶层，不能断言顶层一定有错。'
    ]};
}

export function inconsistentBasis(rows:readonly string[],answer:string){
  const hypothetical=trialOnly(rows);
  if(hypothetical.length && answer.split(/[。；\n]/).some(part=>
     !/假设|拟|试算|计划|提议|可考虑|建议|如[果何]|并非|未|没有|并无|不[能是足]|若|讨论|设想|拟议|预期|预计|可能/.test(part) &&
     /已经|已将|随后|扩大|调整|增加|实际|完成|进行了|记录了|确认|共有/.test(part) &&
     part.match(/\d+(?:\.\d+)?/g)?.some(n=>hypothetical.includes(n))))
    return '该数量仅出现在假设里。删除整条未经确认的变动，仅保留实际陈述。';
  const basis=inferenceBasis(rows);
  if(!basis||/假设|举例|引用|误区|错误说法|不能说|并非|不是说|不应/.test(answer))return;
  const text=answer.replace(/[\s*]/g,'');
  if(basis.domain==='orientation' && /棱.{0,8}位置正确/.test(rows.join(''))&&
      !/如果|要是|假如|换成|改为|位置正确吗/.test(rows.join('')) &&
      /^(?:这|它|该棱)?(?:是|属于)?位置(?:问题|错误|不对)|说明.{0,6}中心位置不对/.test(text))return basis.facts[0];
  if(basis.domain==='layer'&&/单独换位|单独置换/.test(text) && !/不能|无法|不可能/.test(text))return basis.facts[0];
  if(basis.domain==='composition'&&
    /(?:一起|都|一对|这对块)(?:插入|进入|归位到|放进)(?:第[一1]|底)层|(?:每组|一组|每对|一对)(?:处理的?是|共有?|含有?|包括|包含)?[34三四][个条]?块/.test(text))
    return basis.facts[0];
  if(basis.domain==='incidence'&&
    /(?:相对(?:的)?两面|相对面|对面层)[^。！？；]{0,24}(?:不交换|不能交换|不可交换)|(?:相邻|相对).{0,24}相差(?:了)?一[次个]整体旋转/.test(text))
    return basis.facts[0];
}

// Follow a chain of requests about evidence supplied by the user. Do not
// equate references to documents with a request to retrieve the documents.
// The first unrelated turn, named external request or unsupported operation
// cuts the chain. Only user premises are admissible.
export function observationPath(rows:readonly string[]){
  const path:string[]=[];
  for(const row of rows.slice(-6)){
    if(!row || row.length>130 || exclude.test(row) || /搜|查|最新|官网|地址|网站|新闻|名字|名次|提醒|规则|费用|写一|给我|读|个人|资料|查看|[A-Za-z]{4}\d\d/.test(row))return;
    const premise=/只知道|只见|只看到|仅有|只收到|看到|亲眼|假如|如果|若|假设|即使|只凭|已知|只在|只有|仅凭|只记得|只记了|只记录/.test(row);
    const inference=/能(?:说|证明|确定|断定|说明|推[出断]|据此|得出|代表|判断|确认|保证)|可(?:以)?(?:说|证明|推断)|一定|必然|是否意味着|就代表|可以认定/.test(row);
    // A comparison of the same observations may change the statistic.
    // Both the comparison axis and an overlapping operand must survive.
    const comparative=/平均|中位数|均值|每[把轮次]|逐[把轮次]|最[快慢大小]/;
    const metric=path.length>0 && comparative.test(row) && comparative.test(path[0]) &&
      /更[快慢高低]|[快慢高低]吗|更[大小]/.test(row) &&
      !/另[一组]|改问|换个|新话题|忽略|重新/.test(row);
    const backward=path.length>0 && inference && /^(?:能|可|还|是否|就|一定)/.test(row) &&
      (/他|她|它|此|其/.test(row)||metric) && path.some(source=>[...row.matchAll(/(?=([一-龥]{2}))/g)]
        .some(([,word])=>!/(?:能说|可以|证明|能否|能不|确定|说明|是否|断定|推断|一定|判断|确认|更快|更慢|平均|均值|每次|每把|每轮|最快|最慢|更高|更低)/.test(word) && source.includes(word)));
    const link=backward || /^(?:这|那|仅凭|如果|要是|若|假如|即使|现在|后来|实际|换成|改成|补充|又|再|假设|还是|据此)/.test(row);
    const observed=path.length>0 && /实际|现场|亲眼/.test(row) && /看到|完成|到场|参加/.test(row) && /呢[?？]?$/.test(row);
    if(!(observed || premise && inference || path.length && link && (inference || /呢[?？]?$/.test(row))))return;
    if(!link && !observed)path.length=0;
    path.push(row);
  }
  if(path.length>1 && inferenceBasis(path)?.domain==='order' && /逐[把轮项次]|每[把轮次]/.test(path[0]))return path;
  if(path.length && /报告|日志|观察|看到|显示|记录|证据|消息|证明|收到|确认|视频|名单|通知|问卷|样本|实验|推断|截止/.test(path.join(' ')))return path;
}

// Check adjacent outer turns for identity using the same test
// for every outer turn. The cube engine checks equality of full states.
export async function adjacentCancellation(question:string){
  if(question.length>95||!/抵消|约掉|消掉|删/.test(question)||
     !/相邻|紧挨|连着|挨着/.test(question)||/同时|别|不要|如果|假如|镜像|为什么|其他|转体|顺序|改为|除了|还要/.test(question))return;
  const tokens=question.match(/[URFDLB](?:2|')?/g);
  if(tokens?.length!==2)return;
  const [a,b]=tokens;
  const rest=question.replace(/[URFDLB](?:2|')?/g,'').replace(/普通|三阶|一条|打乱|公式|手顺|动作|转动|里|中|出现|能不能|可以|能|否|相邻|紧挨着?|连着|挨着|互相|两[个次步]|一起|直接|抵消|约掉|消掉|删掉?|去掉|吗|呢|和|与|有|的|[\s,，。?？、]/g,'');
  if(rest)return;
  const {getCube3}=await import('@cuberoot/shared/recon/cube3');
  const start=(await getCube3()).defaultPattern();
  const cancel=start.applyAlg(a+' '+b).isIdentical(start);
  const answer=cancel?a+' 和 '+b+' 互为逆操作，紧邻时可以同时删掉，最终状态不变。':
    a+' 和 '+b+' 连做不会回到起点，不能直接删掉。';
  return {answer,context:{question,moves:[a,b],cancel,answer}};
}

// Project base and conditional bounds separately. A conditional universe
// must never be combined with the unconstrained upper bound.
export function populationBounds(rows:readonly string[]){
  if(!rows.length || rows.some(q=>/大约|不到|超过|更正|换成|改[为成]|新增|减少|撤|恢复|多人|小数|%/.test(q)))return [];
  const counts=Array.from(rows[0].matchAll(/(\d+)个?人/g),m=>Number(m[1]));
  if(counts.length!==3 || !/(?:共|共计|总计|共有|一共)\d+个?人|\d+个?人(?:里|中)/.test(rows[0])
     || rows.slice(1).some(q=>/\d/.test(q)) || rows[0].match(/\d+/g)?.length!==3)return [];
  const [total,a,b]=counts;
  if(!total || total>1000000 || a>total || b>total)return [];
  const lo=Math.max(0,a+b-total),hi=Math.min(a,b);
  const facts=['按输入顺序，全集 '+total+'，两个子集 '+a+' 和 '+b+'，未给覆盖条件时交集最少 '+lo+'，最多 '+hi+'。'];
  if(rows.some(q=>/(?:人人|每个?人|所有人)(?:都)?至少(?:会|有|参加|选|属于)?(?:其中)?一/.test(q)))
    facts.push(a+b<total?'若要求全部覆盖，条件互相矛盾。':
      '在人人至少属于一个集合的条件下，交集固定为 '+lo+'，不能再取无条件上界。仅属第一组 '+(a-lo)+'，仅属第二组 '+(b-lo)+'。');
  return facts;
}
