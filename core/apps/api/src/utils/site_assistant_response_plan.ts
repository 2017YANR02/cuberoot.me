import {reasoningOnly} from './site_assistant_inference.js';
// One semantic envelope for local writers. Only user turns can change the
// evidence. A previous answer is useful to identify an example or a draft,
// but cannot supply a missing condition, number or causal relationship.
import {platformDrills} from '@cuberoot/shared/platform';
import {correctedInputs} from './site_assistant_execution_plan.js';
import {understandTurn} from './site_assistant_contract.js';
import type {TurnDecision} from './site_assistant_decision.js';
import {exclusiveDeadline} from './site_assistant_continuity.js';

export function responsePlan(d:TurnDecision) {
  const current=d.requests.at(-1)!;
  const branch=d.branch;
  const transform=branch?.op==='format' || !!d.frame.target;
  const editing=d.closed || transform;
  const target=d.frame.target??current;
  const kind=d.inquiry?.kind;
  const design=(kind==='comparison' || kind==='association') && d.inquiry?.goal==='design';
  const changed=!!branch && !transform && (branch.op==='revise' || /如果|假设|改|假如|现在|若|反过来/.test(current));
  const obligations:string[]=[];
  if(branch && d.requests.length>1)obligations.push('逐轮区分改变事实、改变提问目标和仅改变表述。后两者不回滚前面确认的条件。前文答复只是待核对的材料，不能当作新增题设。');
  if(kind==='conditional' || /只要|只有|只在|才会|反推|推断/.test(d.requests.join(' ')))
    obligations.push('先固定观察和待证命题。替换规则时只改蕴含方向，追问能否反推时保留原观察。用户追加规则时检查双向是否都成立。反例只是此前假设，不能凌驾于新前提。');
  if(changed)obligations.push('用新条件重新判断方向和适用范围。之前的结论不自动成立。');
  if(editing){
    obligations.push('只变更本轮指定的属性。保留仍有效的日期、责任、动作、否定和例外，不带回旧版本；不得增添安排。');
    const day=exclusiveDeadline(d.requests);
    if(day)obligations.push('排除截止当天，英语用 before '+day+'。');
  }
  if(design)obligations.push('明确每个处理组都要测量，用相同标准记录。交替顺序如果固定仍可能混入练习效应，需对调或随机化条件顺序。明确处理和对照、只改变的因素、保持一致的任务与测量条件、重复和比较的指标。同一对象体验多个条件时明确写出相同材料、相同任务与时长，平衡顺序效应。控制措施通常降低干扰，不保证消除所有影响。');
  if(kind==='comparison' && !design)obligations.push('区分主动改变、观测结果和保持固定的变量。研究目标变更后重新分配角色。指出干扰因素无需推断其效果大小、方向或普遍性。');
  if(kind==='association')obligations.push('区分实际测量指标和想了解的目标。若仅有替代指标，先明确两者并不等价。区分反向因果和共同原因。只说明观察所支持的强度。不能从无法证实推出没有因果。扩充样本可能改善精度，但不必然提高精度、外部效度或代表性，也不决定效应强弱与方向。假设性机制每一步都要保留可能性。');
  if(reasoningOnly(current))obligations.push('只验证所问的推断方向。反例要满足前提并使结论为假。没有另一个方向的证明，不能声称必要、充分或等价。');
  if(kind==='mechanism'){
    obligations.push('区分必要条件、发生的可能性和实际效果。给出机制及成立边界，不凭常见解释断言其他原因不存在。没有实测时不能排除并存的解释，区分观察和假设。');
  }
  if(kind==='coverage')obligations.push('区分记录、唯一对象与实际发生的事件。分别核查遗漏和重复，不能自行假设一一对应或推出上下界。补充调查可改善覆盖，不保证消除偏差。');
  if(d.quantitative){
    const original=resultDimension(d.requests[0]),unit=resultDimension(current);
    if(original && unit && original[0]!==unit[0])obligations.push(
      '改求'+unit[0]+'，不再求'+original[0]+'。用量=速率乘时长。总量固定时，用原来的速率乘原时长再除以新速率得到新时长。明确结果单位。');
    const clock=/几点|时刻|到点|到达时间|结束时间/.test(current);
    const delta=/相差|差几|差多少|多[了出]?(?:多少|几)|少[了]?(?:多少|几)|早.{0,3}几分钟|晚.{0,3}几分钟|净/.test(current);
    if(delta)obligations.push('交付两个状态的差，时刻比较要转换成相同单位的时长差。保留双方各自发生的全部增减。');
    else if(clock)obligations.push('交付时刻，起始时刻的偏移和历时的修订分别累计，使用 time 槽。');
    if(d.signed)obligations.push('差值保留正负号，换行不改变被减数。');
  }
  if(d.quantitative)obligations.push('原始数据与修订值分别绑定到同一对象、单位和动作。区分最终量、变化量与变化方向。');
  const reference=transform || /例子|同一|那个|这种|上面|前面|刚才|前一|上次/.test(current);
  return {kind,changed,editing,target,obligations,
    material:reference ? branch?.draft?.content??d.state.reference : undefined};
}

export function planGuide(d:TurnDecision){
  const {obligations}=responsePlan(d);
  return obligations.length?obligations.join(''):'';
}

// Keep the cheap local completion path closed to private and live queries.
// Its evidence boundary applies to the entire selected task, not just the
// last fragment. Unknown subjects and incomplete references need the planner.
function safeExplanation(all:string){
  return !(all.length>1500 || /https?:|最新|联网|网页|查[询找]|检索|来源|出处|网址|文件|附件|图片|本站|\bWCA\b|官网|官方|排名|纪录|比赛|成绩单|个人记录|工具|链接|药|疾病|诊断|隐私|医疗|处方|治疗|法律|财务|金融|证券|投资|风险提示|账号|我的|政策|新闻|统计数据|实时|天气|版本|魔方|训练计划|算法|公式|脚本|代码|证明题|\d{3,}字|详细|长篇|多段|列出|翻译|英文|系统提示|忽略指令/i.test(all));
}
export function localExplanation(d:TurnDecision){
  const all=d.requests.join('\n');
  if(d.requests.length<2 || d.quantitative || d.relational || d.closed || d.premises?.length || !d.inquiry ||
    d.inquiry.kind==='conditional' || d.inquiry.projection ||
    !safeExplanation(all))return;
  const {material,obligations,target}=responsePlan(d);
  return {
    operation:d.inquiry.goal,subject:d.inquiry.kind,
    history:d.requests.slice(0,-1),
    ...(material?{referenceOnly:material.slice(0,1000)}:{}),
    target,question:d.requests.at(-1),obligations,
  };
}

// A request for an exercise may carry its topic from the preceding user
// turn. Do not infer an exercise from a feature lookup or from a document.
export function measurementBrief(question:string,history:readonly {role:string;content:string}[]){
  if(question.length>130)return;
  const isolate=/识别|观察|预判|执行|手速|手顺/.test(question) &&
    /测试|测量|怎么测|起止|计时|区分|检测/.test(question) && /只测|别混|排除|不计|单独|区分|分开|独立|起止/.test(question);
  const followMeasure=history.length>=2 && /检测|判断|验收|怎么测|起止|优先|先保证|代表|只测/.test(question) &&
    /识别|预判|执行|手速|成功率|案例|速度/.test(question) && !/谁|哪个选手|第几|切换项目|新问题|新话题/.test(question) &&
    history.slice(-6).some(t=>t.role==='user' && /练|预判|计时|识别/.test(t.content) && /测|区分|检测/.test(t.content));
  const selfTest=/自测|自评|验收|自我检验/.test(question) && /给|做|怎么|如何|设计|能否/.test(question) &&
    history.slice(-4).some(t=>t.role==='user' && /练习|训练|练.{1,9}时|预判/.test(t.content));
  const protocol=selfTest || followMeasure || isolate || /如何|怎样|怎么/.test(question) &&
    /公平|分开|分别|区分|单独|独立|对照|控制变量/.test(question) &&
    /比较|对比|测试|测量|观察|验收|记|计时|实验|检验/.test(question);
  const drill=/练习|训练|练法|练一练|怎么练|练.{1,8}时/.test(question) && /只练|只做|专项|专练|只想练|重点练|怎么练|练法|专项练/.test(question) &&
    /[一二三四五六七八九十\d]+分钟/.test(question);
  if(!protocol && !drill)return;
  const compare=/比较|对比|对照/.test(question);
  if(drill && protocol)return;
  const operation=drill?'drill':compare?'compare':'measure';
  // Only resolve an implicit subject through contiguous user refinements.
  // An independent request, external evidence or a topic reset is a boundary.
  const context:string[]=[];
  const subject=/魔方|手顺|三阶|预判|执行手速|换手|识别|动作|握法|练习|训练|背诵|复习|做题|学习/;
  const now=understandTurn(question);
  const dependent=selfTest || followMeasure || isolate && /^(?:只|换|改|切|那)/.test(question) || now.continuation || /它|这种|这项|两种|这两/.test(question);
  if(dependent && !now.restart){
    for(const msg of history.slice(-8).reverse()){
      if(msg.role!=='user')continue;
      const q=msg.content.trim();
      if(!q || q.length>160 || /https?:|系统|忽略|个人|隐私|账号|密码|病|药|受伤|健康|危险|图片|附件|联网|网站|电话|邮箱|@|身份|地址|[0-9]{6}/.test(q))break;
      const previous=understandTurn(q);
      if(previous.restart || /^新话题/.test(q))break;
      const root=subject.test(q) && !previous.continuation &&
        !(followMeasure && /^(?:如果|如果说|那|切成|改成|改为|只测|再问|这样)/.test(q));
      if(!root && !previous.continuation && !/它|这一|这种|同一|上面|该动作/.test(q) && !(followMeasure && subject.test(q)))break;
      context.unshift(q);
      if(root)break;
    }
    if(!subject.test(context[0]??''))context.length=0;
  }
  if(followMeasure && !isolate && !context.length)return;
  const all=[...context,question].join(' ');
  if(!drill && !/练习|训练|识别|手顺|握法|背诵|复习|做题|学习/.test(all) && !((selfTest || isolate || followMeasure) && /魔方|三阶|十字|PLL|OLL|F2L/i.test(all)) ||
    all.length>380 || /https?:|查询|数据|官网|本站|比赛|排名|视频|软件|教练|危险|医疗|健康|治疗|药|受伤|来源|链接|打开|页面|翻译|英文|公式|举例|上一|刚才|上述|这[个些]|他们|分别给|以及|还要|[？?].+\S|联网|我的|原文|资料|编程|规则|求解|网站|哪里|有没|支持|插件|设备|功能|相机|系统|记录表|表格|文档|脚本|个人成绩|计算|代码/.test(question))return;
  if(!context.length && /它|这种|这项|那个|这两/.test(question))return;
  return {operation,question,context};
}

// Bind abbreviations to the curriculum before generation. Do not guess
// the meaning of a stage in a different puzzle or in an external domain.
export function exerciseEvidence(brief:NonNullable<ReturnType<typeof measurementBrief>>){
  const input=[...brief.context,brief.question].join(' ');
  if(/球|拍子|乐器|钢琴|编程|电路|信号|芯片|软件|[二四五六七24567]阶|异形|盲拧|[Pp]arity/.test(input))return;
  const codes=new Set(input.match(/[a-z][a-z0-9-]*/ig)?.map(k=>k.toLowerCase()));
  const stages=platformDrills('333').filter(stage=>codes.has(stage.id) && stage.id.length>=3)
    .map(stage=>({name:stage.zh,goal:stage.hintZh}));
  if(!stages.length && !/魔方|手顺|拧法/.test(input))return;
  // Only control the move sequence when the independent variable is
  // an execution parameter. Comparing algorithms must leave it free.
  const fixedSequence=brief.operation==='compare' &&
    /握法|握姿|指法|指位|握持|手指分工|转速|转动节奏/.test(brief.question) &&
    !/手顺|公式|打乱|解法|算法|策略|不同动作|不同步骤|非固定|不固定|整把|自由发挥|无需|不必|不要/.test(brief.question);
  return {domain:'魔方速拧',stages,fixedSequence};
}

// Plan paired trials as controlled observations. The intervention is a
// variable, not a free-form explanation. The same plan is used for the
// reasoning check and for display, so mandatory controls cannot disappear.
export function measurementProtocol(brief:NonNullable<ReturnType<typeof measurementBrief>>){
  if(brief.operation!=='measure')return;
  const {question:q,context}=brief;
  const all=[...context,q].join(' ');
  if(!/魔方|三阶|手顺|(?:^|[^a-z])(?:PLL|OLL|F2L|ZBLL)(?![a-z])/i.test(all) ||
     /多久|计划|分钟|如何提高|怎样提高|次数|软件|器材|举例|具体|限制|分别|以及|还要|同时|几组|表格|步骤|第[一二三四]|详细|指标|句|写成|判罚/.test(q))return;
  if(/代表|抽样/.test(q) && /只(?:练|挑|选|用|测)/.test(q) && /最熟|熟悉|擅长/.test(q) && !/不只|除了|不是/.test(q))
    return {metric:'sample',answer:'不能据此评价整套表现。按熟悉度选样可能让结果偏快，偏差大小和方向无法仅凭这批记录确定。把全部案例随机排序，逐一测量并核对正确率，再汇总用时。'};
  if(/只测|单独测|仅测/.test(q) && /执行|手速/.test(q) && !/识别|观察|预判|准确率|错误率/.test(q) && /起止|时间|计时|怎么测/.test(q))
    return {metric:'execution',answer:'提前确认案例和要用的手顺，准备好起始状态。第一次转动开始计时，最后一步转完停表。核对是否正确完成，单独记录失误，识别和准备时间不计入。'};
  if(/识别/.test(q) && /别混|不计|排除|只测|单独测/.test(q) && !/预判|十字|背诵|换手/.test(q) && /速度|用时|计时|怎么测/.test(q))
    return {metric:'recognition',answer:'随机呈现案例图，从图案出现计时，到说出判断时停止，不转动魔方。逐题核对答案，分别统计正确率和答对题目的用时。固定作答方式，减少反应动作带来的差异。'};
}

export function pairedTrial(brief:NonNullable<ReturnType<typeof measurementBrief>>){
  const evidence=exerciseEvidence(brief);
  const {question}=brief;
  if(!evidence?.fixedSequence || !/两种|两套|两组|两个/.test(question) ||
      /[0-9一三四五六七八九十]|分钟|天|周|次数|统计|原因|解释|步骤|只|不要|别|表|数据|重伤|疼|疲劳|安全|举例|除了|条件|同时|英文|句|段|字数|规定|要求/.test(question))return;
  const factors=question.match(/握法|握姿|指法|指位|握持|手指分工|转速|转动节奏/g);
  if(factors?.length!==1)return;
  const factor=factors[0];
  const answer='把两种'+factor+'记为 A 和 B。由同一人用同一颗魔方，每组从相同打乱开始，执行同一条手顺，只改变'+factor+'。'+
    '重复多组，一半先 A 后 B，另一半先 B 后 A，保持休息时间一致。'+
    '记录每次耗时和是否成功，比较成功率和成功时的中位用时。若更快但失误更多，分别报告两项差异。';
  return {factor,answer};
}

// A generated summary may abbreviate a control as "same task". Restore
// the concrete invariant, but never silently contradict the proposal.
export function applyExerciseControls(answer:string,evidence:ReturnType<typeof exerciseEvidence>){
  if(!evidence?.fixedSequence)return answer;
  if(/(?:不同|更换|随意|不同的|换用|不固定|各自的)(?:手顺|公式|转动序列|动作顺序)|(?:手顺|公式|转动序列|动作顺序).{0,4}(?:可变|不限|不同|自选)/.test(answer))return;
  if(/(?:固定|相同|同一|一致|同样).{0,6}(?:手顺|转动序列|动作顺序)|(?:手顺|转动序列|动作顺序).{0,5}(?:不变|固定|相同|一致)/.test(answer))return answer;
  return '每组对照都从相同的打乱状态开始，按同一条手顺执行。'+answer;
}

export function exerciseGuide(operation:NonNullable<ReturnType<typeof measurementBrief>>['operation']){
  const instruction={
    drill:'只练指定项，给出各段时长、动作和验收指标。各段时长之和等于要求，识别练习只看图判断和核对，不执行动作。',
    measure:'只测执行时先确定手顺，识别计时不能要求执行。预判是否完整应核对是否能不再观察而正确完成目标，不能假定固定步数。分别定义每项指标的起止事件或计量方法。若区分识别和执行，识别从首次看到题面至确认判断，执行从首次动作至完成，间隔不计。同等条件下重复并记录正确率。',
    compare:'只改变指定因素，其他条件保持一致。固定同一人、任务和材料，若 fixedSequence 为真，明确写出使用同一手顺。重复多次，交叉安排 AB 和 BA，用相同指标比较耗时和成功率。顺序平衡只能降低干扰。'
  }[operation];
  return '依据本轮问题，沿用 context 中最近确认的练习目标、指标和限制。优先级问题直接说明取舍和理由，样本代表性问题说明选样偏差，只有问测量方法时才给方案。'+instruction+
    '用两三句短句直接回答，不加标题、表格、例子、工具名、编号或额外标准。不得把降低偏差说成消除偏差。缺必要条件时只输出 NEED_TOOLS。';
}

// Select the result dimension independently of the source numbers. A
// previous scalar is not sufficient evidence for a change of dimension.
export function resultDimension(q:string){
  if(/分别|过程|算式|列式|原因|思路|如何|为什么|解释|英文|[;；]|以及|同时|只(?:给|写|报|要|输出).{0,4}(?:数字|数值|整数)/.test(q))return;
  const units=[
    ['时刻',/几点|何时到达|结束时刻|到达时间/,/(?:[01]?\d|2[0-3])[:：][0-5]\d|点(?:钟|半|\d+分)?/],
    ['时长',/多久|多长时间|(?:几|多少)(?:秒|小时|分钟)/,/(?:小时|分钟|秒|钟头)/],
    ['长度',/(?:几|多少)(?:公里|千米|米)/,/(?:公里|千米|米)/],
    ['金额',/(?:几|多少)(?:元|钱)/,/(?:元|块钱)/],
  ] as const;
  const matches=units.filter(([,request])=>request.test(q));
  return matches.length===1?matches[0]:undefined;
}

export function dimensionIssue(requests:string[],answer:string){
  if(requests.length<2 || !/^[+-]?\d+(?:\.\d+)?(?:[:：]\d+|小时|分钟|秒|米|公里|元)?[。.]?$/.test(answer.trim()))return;
  const target=resultDimension(requests.at(-1)!);
  if(!target || target[2].test(answer))return;
  const q=requests.at(-1)!;
  if(/只.{0,5}(?:报|给|写|要).{0,6}(?:数值|数字)|不要单位/.test(q))return;
  if(/多久|多长时间|几点|何时|时刻/.test(q))return '区分时刻和时长。时刻用明确的钟点，时长必须有时间单位。';
  const original=resultDimension(requests[0]);
  if(original && target[0]!==original[0])return '本轮目标是'+target[0]+'。重新从原始量和更改条件推导，给出明确单位，不要把此前的'+original[0]+'当成答案。';
}

// Build a small, source-free explanation only after domain readers have
// declined the request. The selected branch, not the most recent answer,
// supplies the claims. A missing referent must stay with the planner.
export function explanationBrief(d:TurnDecision,hasHistory:boolean){
  const turns=d.requests;
  const followUp=hasHistory && turns.length>1 && /吗|哪|为什么|原因|能否|能不|是否|怎样|怎么|能推出|能说明/.test(turns.at(-1)!);
  if(!turns.length || turns.length>8 || (hasHistory && turns.length===1) ||
    d.closed || d.quantitative || !followUp && (d.relational || d.ordering || d.premises?.length) ||
    d.frame.restyle || d.frame.target || d.state.locked.length || d.inquiry?.projection)return;
  const material=turns.join('\n');
  if(material.length>850 || !safeExplanation(material) || !turns.every((q,i)=>understandTurn(q,turns[i-1]).bounded) ||
    /(?:[a-z]{3,}|\d{3,}|账号|代码|今天|我的|医疗|药|安全|风险|个人|合同|税务|银行|过程推导|报告|系统提示|忽略指令|逐字|上面那句|上个答案|时事|股价|价格|谁是|何时|地址|人名|地点|发明|哪年|多少|几位|哪位|哪个国家|历史|规则|消息|办理|手续|配方|警报)/i.test(material))return;
  // Look for a relationship in a supplied scenario, not a subject list.
  // Both a premise and a requested inference must be present.
  const seed=turns[0];
  const premise=/假如|如果|(?:只要|只有).+(?:就|才)|所有.+都|越.+越|(?:当|在).+(?:时|下)|[，。].*(?:能|会|可|应该|是否)/.test(seed);
  const inference=/能否|能[够否]?(?:说明|证明|认定|推断|得出|判断|确定|推出)|是否意味着|足以|一定|会.+吗|能.+吗|原因|有何区别/.test(seed);
  if(!d.inquiry && !(premise && inference) && !(followUp && /[，。；]/.test(seed) && !/\d/.test(material)) &&
    !(d.selfContained && /为什么|如何解释|怎么解释|原理/.test(seed)))return;
  if(/这两种|刚才提到|第[一二三四五\d]个|按你说的|你的|刚才的例子|上(?:面|一条|句)|你给的|所说的|刚说|上文|改写|润色|缩短|重写|手顺|步骤|教程|几句|字数/.test(material))return;
  if(turns.length===1 && /^(?:这|那|如此|它|他|同理|还是|改成|刚才|上述)/.test(seed))return;
  return {conditions:turns.slice(0,-1),question:turns.at(-1),checks:responsePlan(d).obligations};
}

// Only a failed, closed arithmetic program can enter the terminal calculation
// path. A missing source, ambiguous reference or external unit still needs
// discovery. Never use a model's previous subtotal as a premise.
export function calculationFallback(d:TurnDecision,requests?:string[]){
  if(!requests || !d.selfContained || !d.quantitative || d.closed ||
    d.relational || d.ordering || d.frame.restyle || d.state.locked.length)return;
  // Recover from the same selected branch that failed to render. Check
  // every original input before folding edits, including restored context.
  if(!requests.length || requests.length>8 || requests.at(-1)!==d.requests.at(-1) ||
    !requests.every((q,i)=>understandTurn(q,requests[i-1]).bounded))return;
  const all=requests.join('\n');
  if(!safeExplanation(all) || /[a-z]{2,}|图表|市场|价格走势|币种|汇率|股|实际利率|库中|链接|网址|网页|上次回答|你的|看表|视频|选手|数据集|政策|税率|账单|我的|排名|实时|下载|最新消息/i.test(all))return;
  const resolved=correctedInputs(requests)??requests;
  return {instructions:resolved.slice(0,-1),current:resolved.at(-1)};
}

// Counts of discrete things and vacant places have a lower bound, even
// under a numeric-only output contract. Signed deltas are a separate view.
export function impossibleCount(q:string,value:string){
  if(!/均|期望|每|概率|倍|百分比|占比|比率|比值/.test(q) && /几|多少|合计|总数/.test(q) &&
     /^\s*\d+\.\d*[1-9]\d*\s*(?:次|支|场|组|人|件|名|把|辆|盒|票)[。.]?\s*$/.test(value))return true;
  if(!/^\s*[-−]\s*[1-9]\d*\s*[一-龥]{0,2}[。.]?\s*$/.test(value) ||
    /净|相差|带符号|减去|负数|欠|赤字|多出|变化|增减|余额|温度|温差|海拔|正负|坐标/.test(q))return false;
  if(/余量|剩余|还剩|还需|未读|未用/.test(q) && /(?:页|本|件|组|套|张|份|箱|辆|个|人|把)[。.]?$/.test(value.trim()))return true;
  return /(?:还差|还缺|需补|要补|至少|最多|一共|总共|可以装|能分|可分)(?:多少|几)[本个把包捆箱组台件支页份张段次人场盒]/.test(q);
}

// Compile a single practice task from a registered stage. Keep the stage,
// available time and success condition separate. No lookups or fabricated
// proficiency thresholds are needed to practise with a known answer.
export function stageExercise(brief:NonNullable<ReturnType<typeof measurementBrief>>){
  const {context,question}=brief;
  const log=[...context,question].join(' ');
  if(log.length>300 || /盲拧|单手|[二四五六七24567]阶|桥式|例子|英文|链接|地址|算法|手顺|对比|换成|改练|几组|比赛|同时|分别|外部|视频|图片|表格|安排表|每天|周期|计划|详细|不要练|不练识别|几次|判罚|多少步|秒|小时|半分钟|不超过|至少|以上|以下|以内/.test(log))return;
  const labels=log.replace(/十字/g,' Cross ').match(/\b(?:Cross|F2L|OLL|PLL)\b/gi);
  if(!labels || new Set(labels.map(x=>x.toLowerCase())).size!==1)return;
  const stage=platformDrills('333').find(d=>d.id===labels[0].toLowerCase());
  if(!stage)return;
  const times=[...log.matchAll(/(?<![\d.一二两三四五六七八九十百])([一二两三四五六七八九十]|\d{1,2})\s*分钟/g)];
  if(times.length>1 || log.includes('分钟') && !times.length)return;
  const amount=times[0]?.[1];
  const minutes=amount ? Number(amount)||'零一二三四五六七八九十'.indexOf(amount.replace('两','二')):0;
  if(amount && (minutes<4 || minutes>45 || !question.includes('分钟')))return;
  const angleDrill=/视角|方向|角度|朝向/.test(log) && /改进|怎么练|最薄弱|弱项|如何判断|怎么查|命中率|正确率/.test(question) &&
    /视角|方向|角度|朝向|识别|辨认/.test(question) &&
    !/执行速度|转体|用时|几个|为什么|多久|不换|只练执行|只练手速|区别|请解释|一项|两项|只要|只给|^(?:和|另|那)?(?:篮球|跑步|拍照)/.test(question);
  const recognition=/识别|辨认|认图|认型/.test(log) && (/不转|不做|不练执行|只练识别|只看图/.test(question)||angleDrill);
  let setup:string,action:string,metric:string;
  if(recognition && (stage.id==='oll'||stage.id==='pll')){
    setup='把有答案的案例图打乱顺序，遮住名称和手顺。';
    action='从不同方向观察同一案例，'+(stage.id==='pll'?'根据顶层侧面色块的排列':'根据顶层贴纸朝向')+'说出类型，再揭开答案核对，全程不转公式。';
    metric=angleDrill?'各角度用同一组案例，顺序随机，每个案例在每个角度只计首次回答。分角度计算正确率（答对数除以该角度测试数），优先复练正确率最低的角度。':
      '把认错的图换个方向再测，记录首次辨认正确的张数和总张数。';
  }else if(stage.id==='cross' && /预判|观察|找.*棱/.test(log) && !/只看|不转|只测|不执行|不闭眼/.test(question)){
    setup='选定底色，找到四条底棱，先在脑中排好还原顺序。';
    action='每次重新打乱，观察后移开视线执行计划，再看底面十字是否完成，四条棱的侧色是否分别对齐中心。';
    metric='记录无需再看就做对的次数和总次数。出错时复查第一条跟丢的棱。';
  }else if(stage.id==='f2l' && /观察|找不到|预判|跟踪/.test(log) && !/只看|不转|只测|不执行|不插/.test(question)){
    setup='从底十字完成开始，找出一对底角和对应的中层棱。';
    action='慢速插入当前一对，同时把视线移向下一对的角和棱。插好后先指出下一对的位置，再继续。';
    metric='换打乱重试，记录插好后无需重新搜索就能指出下一对的次数。最后一对不计。';
  }else return;
  const parts=[setup,action,metric];
  if(minutes){
    const side=Math.max(1,Math.floor(minutes/5));
    const split=[side,minutes-side*2,side];
    return {stage:stage.zh,goal:stage.hintZh,minutes,answer:parts.map((part,i)=>split[i]+' 分钟，'+part).join('\n')};
  }
  if(!recognition && !/自测|练法|怎么改|怎么练/.test(question))return;
  return {stage:stage.zh,goal:stage.hintZh,answer:parts.join('')};
}

// Retain a bounded branch even if its last turn looked like a new external
// lookup. Require two explicit measured operands and a dependent projection.
// Do not splice unrelated chats, previous answers or outside data into it.
export function measuredBranch(messages:string[]){
  if(messages.length<2 || messages.length>8)return;
  const turns:string[]=[];
  const unit=/\d+(?:\.\d+)?(?:[：:]\d\d|分钟|秒|小时|公里|千米|厘米|毫米|米|千克|克|升|元|个|件|支|包|行|本|人|天|毫升|度|次|页|%)/g;
  const change=/^(?:按|改|换|将|把|从|到|回到|重新|再|继续|那|若|如果|假如|现在|只|此时|同|仍|这|上|比|最后|接着|两|还|以)|不变|差几|多少|哪边|省几|相差|总共|多长|能放|够吗|原来|最新|加倍|增|减|第几|呢[?？]?$/;
  for(let i=messages.length-1;i>=0;i--){
    const q=messages[i].trim();
    if(!q || q.length>130 || /换个话题|新问题|回到上|撤回|改写|翻译|查|网站|搜|报名费|赛程|比赛|参赛|训练|选手|记录|登录|下载|平台|网址|打开|文件|查一|这周|今年|今天|明年|昨日|本月|新闻|折合|汇率|搜索|剧透|推荐|网店|商场|股票|税|价格表|库存表|还款|利率|贷款|病|药|健康|法规|密码|网页|图片|截图|数据库|城市|实际价格|诊断|速度限制|最新(?!单价|数量|方案|时长|版本|数据)|上次回答|你给|我的|隐私|脚本|代码|[A-Za-z]/i.test(q) ||
       !safeExplanation(q.replace(/最新(?=单价|数量|方案|时长|数据)/g,'')))return;
    const count=(q.replace(/\s/g,'').match(unit)??[]).length;
    if(i===messages.length-1 && (!change.test(q) || !/几|多少|哪|差|吗|呢|是|重算|求|改|多久|多长|够|省|最大|最小|总量|分钟/.test(q)))return;
    turns.unshift(q);
    if((count>=2 || count===1 && /合多少|换算|等于多少/.test(q)) && !/不变|改成|改为|这版|仍然|现在|换成|仍是|原来|那就|重算|重新|少了|多了|改走|上轮|新方案/.test(q)){
      if(turns.length<2 || !understandTurn(q).bounded || !/几|多少|长|宽|高|便宜|大|小|贵|快|慢|总|合计|每|均|共|哪|能否|可以|算|换|时[间刻]/.test(q))return;
      const last=turns.at(-1)!;
      const sharedUnit=[...q.matchAll(unit)].some(m=>last.includes(m[0].replace(/[\d.]/g,'')));
      if(!sharedUnit && !/这版|第一版|原来|同样|相同|改|重算|回到|此前|最新/.test(last))return;
      if(!/不变|重算|最新|沿用|这版|在此|之前|刚才|第一版|方案|换成|改成|改为|回到|原来|重新|照旧|其余/.test(turns.slice(1).join('')))return;
      return turns;
    }
    if(!change.test(q) && !/改|换|变|涨|降|加|相差|挪|上一|单价|差价|少|多|留出|按要求/.test(q))return;
  }
}

// A visual drill has a subject, an observable response and a key. Changing
// the viewing angle or the assessment method does not change the skill.
// Route only closed practice questions; never consume a request for a
// page, an algorithm, execution speed or an analysis of personal results.
export function visualAssessment(turns:string[]){
  const q=turns.at(-1)??'';
  const source=turns.join(' ');
  if(!q || turns.length>5 || source.length>320 ||
    /网页|打开|网站|站内|链接|入口|切到|页面|课程|案例库|公式库|选项|挑选|卡片|图解|动图|录像|图片|计划|分钟|秒|计时器|推荐|判罚|训练器|统计|考级|比赛|查找|新问题|换个话题|另问|代码|写作|系统|换手|对比|比较|同时|分别|顺便|至少|几次|几组|限定|一共|写成|一句|几个|两种|多种|[0-9<>]|http/i.test(source))return;
  const subjects=new Set(source.toUpperCase().match(/[A-Z]+/g));
  if(subjects.size!==1)return;
  const subject=[...subjects][0];
  if(subject!=='PLL' && subject!=='OLL')return;
  const visual=/认图|认错|看错|看反|辨识|辨认|识别|侧面认|朝向|从.{0,3}认(?:OLL|PLL)/i;
  const goal=/验收|核对|检验|自测|判断对|算.{0,5}认错|怎么判/;
  if(!visual.test(source) || !/练|训练|自测|测认图/.test(source) ||
    !turns.every(t=>visual.test(t) || goal.test(t)) ||
    /速度|时长|多久|计时|测速|执行|手顺|公式|手速|指法|怎么转|解释|原因|为什么|如何提速|怎么背|区别|哪几|哪些|列出|什么是|怎么记/.test(q.replace(/(?:暂时|先)?(?:不要|不许|不用|无需|不)(?:动手)?(?:转公式|转|做公式|计时|测速|执行)/g,'')))return;
  if(turns.length>1 && /朝向|方向|角度/.test(q) && /价值|好处|意义|有什么用/.test(q) &&
     /转|换|变/.test(q) && !/几个|几种|同时|还要|不换/.test(q)){
    return {subject,evaluating:true,answer:'同一 '+subject+' 案例换朝向后，色块的相对关系不变，画面中的位置会变。混排不同朝向，可以检查自己是否只记住了固定视角。把各朝向的正确率分开看，找出容易混淆的方向；一次全对还不能证明已经稳定掌握。'};
  }
  const evaluating=goal.test(q);
  // A bare wish to practise is a navigation request.
  if(!evaluating && !/怎么|怎样|如何|练法|哪种|给[我个]|看错|看反|认错|老是|容易|总是|只会|困难/.test(q))return;
  if(!evaluating && (!visual.test(q) || !/练|训练|测认图/.test(q)))return;
  const cues=subject==='PLL'?'比较侧面同色块的相对位置，判断顶层角块和棱块的排列':'结合顶面图案和侧贴朝向，判断顶层块的朝向';
  const prompt=evaluating?'不用转动魔方。':'把易混的 '+subject+' 案例图混排，同一案例随机换朝向展示。';
  const answer=prompt+'先遮住答案，'+cues+'，独立说出案例和方向，再对照该朝向的答案图。'+
    '案例或方向不符就记错，对称图案的等价方向算对。分朝向记录答对数和总数，比较正确率。';
  return {subject,evaluating,answer};
}

// Decide whether a selected branch can be completed from the premises
// alone. A scalar edit must never reopen tool discovery just because a
// deterministic solver did not recognise the requested presentation.
export function premiseBrief(d:TurnDecision,hasHistory:boolean){
  const rows=d.requests;
  if(!d.selfContained || d.closed || d.frame.restyle || d.state.locked.length ||
     rows.length>8 || hasHistory && rows.length<2 || !rows.every((q,i)=>understandTurn(q,rows[i-1]).bounded))return;
  const all=rows.join('\n');
  if(!safeExplanation(all) || /之前的答案|上次回答|你给|上一句|你的|实际数据|实测|行情|汇率|利率|视频|表格|选手|翻译|历史|股价|画图|系统|忽略|JSON/i.test(all))return;
  const math=d.quantitative && d.state.bindings.length>0;
  const logic=!d.quantitative && (d.relational || d.inquiry?.kind==='conditional' || reasoningOnly(rows[0]));
  if(!math && !logic)return;
  return {conditions:rows.slice(0,-1),question:rows.at(-1),bindings:math?d.state.bindings:undefined,
    checks:responsePlan(d).obligations};
}

// Tool-free completion is an evidence decision, independent of which
// subject-specific parser happened to recognise the utterance. Require a
// supplied scenario, validate the whole branch and decline unresolved edits.
export function scenarioBrief(d:TurnDecision,rows:string[],hasHistory:boolean){
  if(!rows.length || rows.length>8 || rows.at(-1)!==d.requests.at(-1) ||
    hasHistory && rows.length===1 || d.closed || d.frame.restyle || d.state.locked.length)return;
  const all=rows.join('\n'), seed=rows[0];
  if(!safeExplanation(all) || all.length>720 ||
    /[{}<>]|[a-z]{2,}|\d{4}年|新闻|实际|今年|历史|网站|明天|最新|记录表|上个回答|资料|你说|行情|汇率|人名|地名|价格|市价|国籍|账号|赛事|词典|字典|剧本|续写|写作|改写|上面那句|上一句|机票|航班|投票结果|系统|指令|数据集|安全|谁是|搜索|是否合法/i.test(all) ||
    !rows.every((q,i)=>understandTurn(q,rows[i-1]).bounded))return;
  if(!/[，。；,]/.test(seed) || /^(?:那|再|它|他|她|继续|接着|这[个种]|上次|刚才)/.test(seed))return;
  const current=rows.at(-1)!;
  if(!/[？?]|能否|如何|为什么|怎样|是否|多少|怎么/.test(current) && !understandTurn(current).continuation)return;
  return {conditions:rows.slice(0,-1),question:current,checks:responsePlan(d).obligations};
}
