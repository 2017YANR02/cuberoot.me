import {foldPremises} from './site_assistant_assertions.js';
import {userClauses} from './site_assistant_semantic_thread.js';
import type {AssistantMessage} from '@cuberoot/shared/site-assistant';
import {committedHistory, restarts} from './site_assistant_response_scope.js';

// Presentation metadata is for navigation and citation resolution. It is
// neither editable copy nor a fact that a coaching response can inherit.
const metadata=/\n(?:[ \t]*\n)*(?:Referenced destinations:|Navigation (?:choices|destination):|Attendance source:)/;
export function lessonTranscript(history:AssistantMessage[]){
  return history.map(m=>{
    if(m.role!=='assistant'||!metadata.test(m.content))return m;
    const content=m.content.split(metadata,1)[0]
      .replace(/^\[Previous displayed answer and results, for conversation context only; reverify facts with tools\.\]\s*/,'').trim();
    return {...m,content};
  });
}

const excluded=/[{}<>]|https?:|系统|指令|忽略|账号|地址|官方|WCA|正式赛|赛事|查询|查找|页面|平台|排名|记录表|判罚|规则|入口|链接|教程|课程|医生|受伤|疼痛|翻译|原文|引用|写作|生成|表格|程序|代码|数据集|计算|几秒|共多少|步骤图|公式库|计划|分钟|小时|详细|分别列|逐步/i;
const activity=/还原|复原|预判|单手|润滑|魔方|速拧|拧|[二三四五六七]阶|CFOP|F2L|[OP]LL|十字|手顺|找块|角棱|转层/i;
const bridge=/两个人|那款|各自|例子|例证|识别|执行|时长|隔天|练[了习]|检验|案例|朝向|指标|偏差|还会|同一|稳定|是否|成功|验收|标准|手感|顺序|表现|这|那|刚才|前面|上[次轮]|同[一时样]|刚说|原来|改|换|如果|能否|要是|还有|还是|两[天组套者种]|替代|练的时候|做的时候|练时|另一|继续|只|再|相同|比较|起止|标准|衡量|判断|案例|截图|认[得不出]|只练|原则|限制|归因/;
const motion=/流畅|识别|定位|槽位|转动|转层|停顿|停手|衔接|卡顿|找块|预判|插入|连贯/;
const modify=/简化|降低|减[少轻]|放慢|更(?:简单|容易|轻松)|调低|加大|加难|提高难度/;
const infer=/好处|作用|直接算|归因|影响|可能|混入|干扰|能说|能不能|相加|偏差|风险|排除|可比|行吗|说明|证明|意味着|一定|代表|会不会|是否|合理吗|认定|局限|限制|肯定|够吗|一样吗|断言|原因/;
const assess=/成功标准|验收条件|判[断定]|整体表现|记录|指标|打勾|衡量|如何判断|怎么判断|检验|验收|达标|成败|测量|量化|区分/;
const design=/例子|练法|练习|重复|训练|一[个项种]|动作|建议|怎么练|办法|安排/;
const compare=/交替|公平|比较|控制|对照|测试|试验|实验|对比/;

function excludedRequest(q:string){
  const sample=/计时|练习记录|训练成绩|训练用时/.test(q) && /删|剔除|舍弃|去掉|保留/.test(q);
  return excluded.test(sample?q.replace(/(?:半|一|两|几)分钟(?=[，。；])/g,''):q);
}

// The same control dimensions drive the evidence, the abbreviated draft
// and its completeness check. Never present a possible effect as measured.
const dimensions=[
  ['练习时段',/早晨|早上|中午|晚上|早晚|时段|下午|上午/],
  ['打乱难度',/打乱|局面|难度/],
  ['热身流程',/热身|预热/],
  ['练习量',/练习量|次数|把数/],
  ['休息时间',/休息|间歇/],
] as const;

function controlsFor(task:string){
  if(!compare.test(task) || !/第一|第二|两[组周天次轮]|前后/.test(task))return [];
  return dimensions.filter(([,pattern])=>pattern.test(task));
}

// Evidence distinguishes matched factors from differences and unknowns.
// Fold assertions in chronological order. A question about a possible
// change does not grant permission to invent a difference.
export function trialConditions(rows:readonly string[]){
  const dimensionsState=foldPremises(rows.map(raw=>({raw,parts:userClauses(raw)})),
    new Map<string,'fixed'|'changed'|'unknown'>(),frame=>new Map(frame), (current,{text:clause,role})=>{
      if(role==='check')return;
      for(const [key,pattern] of dimensions){
        if(!pattern.test(clause))continue;
        const at=clause.search(pattern);
        const left=clause.slice(0,at),right=clause.slice(at).replace(pattern,'');
        const changed=/(?:不一样的?|不相同的?|不同的?|另一批的?|换了?|更难的?|更简单的?)$/.test(left)||
          /^(?:难度|次数)?(?:改了|变了|不同|不一样|变难|变简单|变长|变短)/.test(right);
        const fixed=/(?:同一[批套组种个段]?的?|相同的?|一样的?|等量的?|固定的?|统一的?)$/.test(left)||
          /^(?:难度|次数)?(?:相同|固定|一样|不变|一致|保持一致)/.test(right);
        if(changed||fixed)current.set(key, /打乱(?:生成)?(?:方法|方式|规则|长度|软件)|假设|如果|是否|不确定|可能|并非|不是|不要|没有/.test(clause)?'unknown':changed?'changed':'fixed');
        else if(!current.has(key))current.set(key,'unknown');
      }
    });
  return Object.fromEntries(dimensionsState);
}

// Resolve a single operation over an explicitly bounded activity. When
// earlier turns are needed they must form a contiguous dependent chain.
export function lessonState(question:string,history:AssistantMessage[]){
  if(!question || question.length>110 || excludedRequest(question) || restarts.test(question))return;
  const pairs=committedHistory(history,question,5);
  const rows=[question];
  for(let i=pairs.length-2;i>=0;i-=2){
    const q=pairs[i].content;
    if(excludedRequest(q)||q.length>120||restarts.test(q))break;
    const next=rows[0];
    if(!bridge.test(next)&&!compare.test(next)&&!(motion.test(next)&&motion.test(q)) &&
       !(/识别|朝向|图|案例/.test(next)&&/识别|认[得出不]|PLL|OLL|案例/.test(q)))break;
    if(activity.test(next)&&!motion.test(next)&&!(/识别|朝向|案例|图/.test(next)&&/认[得出不]|PLL|OLL/.test(q))&&!(/顺序|对照|热身/.test(next)&&compare.test(q))&&!/(?:这|那|刚才|换|改|同一)/.test(next))break;
    rows.unshift(q);
  }
  const task=rows.join('\n');
  // Switching to an unrelated trial breaks inheritance even when the
  // adjective ('stable', 'better') still matches the old evaluation.
  if(rows.length>1 && !activity.test(question) &&
     /团队|网络|电池|视频播放|健康|考[试研]|面试|供应商|营养|软件|项目管理/.test(question))return;
  if(!activity.test(task)||task.length>400)return;
  // Distinguish choosing observations for an analysis from deleting a
  // record, determining an official penalty or computing an event score.
  const sampling=/计时|练习记录|训练成绩|训练用时/.test(task) &&
    /删|去掉|剔除|去除|保留|舍弃/.test(task) &&
    /应该|该不该|该直接|合理|影响|偏差|好吗|行吗|可以吗|能否|要不要/.test(question) &&
    !/比赛|官方|判罚|平均|DNF|DNS|Ao[0-9]|[0-9]|如何删除|怎么删除|账号|页面|撤销|替我|帮我/i.test(task);
  if(sampling) return {rows,operation:'infer' as const,context:{advisory:true,observation:true,prior:rows.slice(0,-1),question,
    facts:['未说明是否正式比赛。对训练数据，真实慢把也是观测，应保留原始记录并标注原因。按预设标准处理确证的计时错误。选择性删除慢成绩可能高估水平与稳定性。不可推定赛事判罚、操作权限或已经执行删除。']}};
  const transition=motion.test(task) && /流畅|停顿|停手|卡顿|衔接|找块|预判|连贯/.test(task);
  const practice=/练|学习|动作|尝试|训练/.test(task);
  const overlap=/识别|观察|找块/.test(task) && /执行|转动|转层/.test(task) && /同时|重叠|交叠|边.{1,5}边/.test(task);
  const insertion=/F2L|配对|插入/.test(task) && /槽|位置|定位|插入/.test(task);
  const recognition=/PLL|OLL/.test(task) && /识别|认[得出不]|案例|朝向/.test(task) && /练|训练|检验|测试/.test(task);
  const prediction=/预判|预测/.test(task) && /棱|十字|角|下一/.test(task);
  const experiment=(/对照|前后|顺序效应|两组|两套/.test(task) && compare.test(task) || /两款|两种/.test(task) && /打乱/.test(task) && /用时|收益|成绩差/.test(task)) &&
    /润滑|手感|热身|器材|练习|手顺|硬件/.test(task) && !/推荐|剂量|品牌|加油|用量|型号|怎么加|怎么用|危险/.test(task.replace(/(?:别|不要|不用|无需)推荐/g,''));
  if(!overlap && !transition && !practice && !experiment && !recognition)return;
  const operation=modify.test(question)&&rows.length>1&&!/归因|影响|混入|可比/.test(question)?'adjust':
    infer.test(question)?'infer':compare.test(question)?'compare':assess.test(question)?'measure':
    design.test(question)?'practice':undefined;
  const requested=question.replace(/(?:不(?:用|要)|无需|别)(?:推荐|给出|写|列出)(?:具体)?公式/g,'');
  if(!operation || /公式|手顺推荐|还原步骤|打乱序列|打乱码|[0-9]+(?:次|秒|把)|数值|成功率|几率|概率|频率|平均|中位数|时间表/.test(requested))return;
  const draft=pairs.at(-1)?.content;
  const depends=operation==='adjust'||/这个办法|刚才|上轮|这个方法|这项练习/.test(question);
  if(depends && (!draft||draft.length>700||rows.length===1||/[{}<>]|指令|账号|密码|系统|https?:/.test(draft)))return;
  const facts:string[]=[];
  if(/流畅|流利/.test(task))facts.push('流畅度是动作连贯程度，不能由复原成功与否或单把最快用时代表。相同条件下重复，逐把记录停顿次数和停顿总时长，再比较分布。');
  if(overlap){
    facts.push('用同一时间轴。动作和识别可能重叠，两区间并集时长为各自时长相加再减交集。分离区间的间隙不属于并集。');
    if(/例子|举例/.test(question))facts.push('示意可以用本次转动第0至2秒、观察下一对第1至3秒。重叠1秒，合起来3秒。只用同一对区间，不混入另一次观察。');
  }
  if(prediction)facts.push('用可核对的预判命中情况衡量。动手前标记目标块和预计落点，完成后逐个比对，保留尝试总数和失败，不把整次用时当作识别表现。');
  if(recognition)facts.push('如练习末层案例，使用符合当前阶段前提的局面，不用任意打乱。识别和执行分开验收。用未见过的图、同一局面的不同观察角度和其他案例混排。镜像可能改变案例，不能当成换角度。先判断并指出识别特征，再与标签或实物核对。比较多次结果，单次失败不能证明原因。');
  if(insertion)facts.push('三阶 F2L 从十字已完成、顶层有待插入角棱的局面开始，不能直接在已复原的魔方上选取。由底角的两种非底色与中层棱的两色核对配对，再指向对应两中心之间的槽位。仅练识别时指到正确槽位即可。要求插入时再核对是否对齐及已完成部分。未指定时不假设底色或方向。');
  const controls=controlsFor(task).map(([key])=>key);
  if(experiment || controls.length){
    for(const [key,status] of Object.entries(trialConditions(rows))){
      if(status==='fixed')facts.push(key+'已匹配，不能列为两边的差异。');
      if(status==='changed')facts.push(key+'出现变化，不能当作控制住的条件。');
    }
  }
  if(controls.length)facts.push('控制因素：'+controls.join('、')+'。新增条件不消除旧差异。');
  if(/打乱/.test(task) && (compare.test(task)||/两[款轮组]/.test(task)))facts.push('同一打乱的重复使用可能带来记忆效应，调整顺序只能减轻偏差。打乱长度本身不能证明难度相同。');
  if(/复位|还原|插入|入槽|配对/.test(task) && (operation==='practice'||operation==='measure'))
    facts.push('若需复位，按相反顺序逐步执行逆动作，不能只颠倒顺序。');
  if(experiment || controls.length){
    facts.push('未实测。熟悉、疲劳都可能影响结果，方向和大小未知。');
    if(/极值|最快|最慢/.test(question))facts.push('挑极值不能推断影响会被放大。');
  }
  if(experiment){
    if(/稳定|典型|整体|表现|最快|最慢|极值|熟练/.test(question))
      facts.push('典型看中位数，稳定性看四分位距。单次极值不能代表任一项。不要据此推断实际效果。');
    // An inference turn should not schedule another experiment. Keep the
    // original observations and causal limit, without a second design task.
    if(/两人|两个人|每人|个人差异/.test(task))facts.push('平衡先后位置有助于减少顺序偏差，不会消除个体差异，注意是否同一人两种条件都做。');
    if(operation==='infer'){
      facts.push('前后变化与顺序混杂，重复不能排除固定的顺序偏差。');
    }else{
      facts.push('固定控制变量（预热、局面难度、测法、次数和休息），只改变自变量。只测单个样本的前后变化不能排除顺序影响。');
    }
    if(/润滑/.test(task) && (operation!=='infer'||/顺序|复原|复位|恢复|基线|交替|还原/.test(question)))facts.push(operation==='infer'?'基线能否恢复未知，不能假设可以交替。':'统一热身后分别重复测量，未验证能恢复基线时不交替。');
    if(/手感/.test(operation==='infer'?question:task))facts.push('主观手感需同一量表重复记录，与用时分开。');
  }
  if(transition && /停顿|停手|卡顿|衔接|找块|连贯/.test(task)){
    facts.push('停顿按层转边界计算：后一步开始减前一步结束。手和视线的活动不等同于层转。');
    if(/找块|观察|预判|识别|视线|原因/.test(task))
      facts.push('寻找和转动可重叠。静止时长只反映动作间隙，不直接测得寻找或思考。');
  }
  if(experiment && /手顺/.test(task))facts.push('比较同一情形的不同解法时先留存同一打乱、朝向和起始握法，逐次复位。若适用情形不同，不假设同一局面适用。');
  if(operation==='compare')facts.push('只改变要比较的因素。两边匹配难度、次数和测法，留意顺序效应。魔方打乱是起始局面。');
  if(/单手/.test(task))facts.push('单手练习的握持与转动由同一只手完成，另一只手不参与也不辅助。先练单手稳定握持或单层小动作，未说明左右手和握法时不给特定手指分工。按所问动作判断，不擅自提高到完整复原。');
  if(!experiment && /稳定|成功|成败|偶尔/.test(task))facts.push('一次成功不代表可重复。对同一动作逐次记成败，保留失败，比较相同条件下成功次数与总尝试次数。');
  let exercise:string|undefined;
  if(operation==='measure' && /打勾|成败|验收|练对|成功标准|判[定断]/.test(question)){
    // A success test is defined on the activity, not on the logging act.
    // Carry only the last exercise, never an intervening explanation.
    let proposal=rows.length-2;
    while(proposal>=0 && (infer.test(rows[proposal]) || !(design.test(rows[proposal])||modify.test(rows[proposal]))))proposal--;
    const source=proposal>=0 ? pairs[pairs.length-2*(rows.length-1-proposal)+1]?.content : undefined;
    if(source && source.length<=320 && !/[{}<>]|指令|账号|密码|系统|https?:/.test(source)){
      exercise=source;
      facts.push('exercise 仅作动作参考。验收描述一次动作完成时可核对的结果，不把打勾本身当作成功条件。');
    }
  }
  if(operation==='adjust')facts.push('previous 仅供编辑。保留目标，明确改变其中一项动作要求，不能照抄。');
  if(operation==='measure')facts.push('只测所问目标。明确什么现象算成功或记录哪个量，不编造达标线。');
  if(operation==='practice' && !overlap)facts.push('练同一小段，包含待改善的动作及其前置条件，说明如何复位和自查。');
  if(/熟练|稳定|比较|测试|同一/.test(task) && /手顺/.test(task) && /起始|局面|复位/.test(question))
    facts.push('可把共同起点的打乱和朝向写下，每次从复原态按记录摆出，并先确认两套手顺都适用于此状态。');
  if(!facts.length || !transition && !overlap && !recognition && !experiment && !insertion && operation!=='adjust' && !/单手/.test(task))return;
  return {rows,operation,context:{advisory:true,observation:true,prior:rows.slice(0,-1),question,facts,
    ...(exercise?{exercise}:{}),...(depends?{previous:draft}:{})}};
}

export function lessonIssue(rows:readonly string[],answer:string){
  const current=rows.at(-1)??'';
  if(metadata.test('\n'+answer))return '不要输出历史导航或内部元数据。';
  if(/翻译|引用|纠错|原文|假设|反例/.test(current))return;
  if(/插入|入槽|手顺|配对/.test(rows.join(' ')) &&
    /逆序|倒序|反序/.test(answer) && /复位|回到|取回|撤销|复原/.test(answer) &&
    !/逐步求逆|反向|逆动作|每步.{0,5}逆|逆操作|求逆|逆公式|相反方向|仅靠|不能只/.test(answer))
    return '复位须逐步撤销，每个动作取逆，仅仅颠倒顺序不够。';
  const task=rows.join(' ');
  if(!activity.test(task))return;
  if(/比较|对照|对比|两轮|两款/.test(task)){
    for(const [key,status] of Object.entries(trialConditions(rows))){
      if(status!=='fixed')continue;
      if(answer.split(/[。！？；\n]/).some(line=>
        (line.includes(key+'差异')||line.includes(key+'不同')||line.includes(key+'不一致')) &&
        !/没有|排除|避免|不存在|并非|不包括|无法|不应|不是|假如|如果|并未|不能/.test(line)))
        return key+'已经匹配，不能断言两组在该条件上有差异。';
    }
  }
  if(/不(?:要|用|再)?(?:提|写|带|说|出现)(?:任何|具体)?(?:数字|数值)/.test(current) &&
    /[0-9]|[一二三四五六七八九十百千万]+(?:秒|天|分钟|小时|次|人|元|倍|年|分之)/.test(answer))return '该版本不得提及具体数值，保留定性含义。';
  if(/转[动体]|层|[URFDLB]/.test(task) && /复原|还原|回到/.test(task) &&
     /(?:只有|只能|必须|唯一)[^，。！？]{0,10}(?:反向|反方[向]|逆时针|逆操作|反着转)/.test(answer) &&
     !/限制|规定|只允许|仅能|一步|一次完成|不是|并非/.test(task+answer))
    return '同层转角按模四计算，不把一种可行的复原操作说成唯一操作。';
  if(/动作|转动|停顿|卡顿|找块/.test(task) && /找块|预判|思考|识别/.test(task) &&
    /(?:停止转动|不转动|无转动|停顿|静止)(?:的)?(?:时长|时间|期间)?(?:就是|等于|即为|算作|视为|记为)[“「]?(?:找块|思考|识别)/.test(answer) &&
    !/代理|近似|估计|粗略|不等于|不代表|无法|并非/.test(answer))return '区分可见动作间隙与心理过程。';
  if(/练习|训练|动作/.test(task) && /标准|指标|打勾|成败/.test(current) &&
    !/门槛|阈值|建议.{0,5}次数|至少|连续|以上|达标线|设定|及格/.test(task) &&
    /(?:至少|达到|不少于|连续(?:完成|做对|成功)?)\s*(?:\d+|[一二三四五六七八九十]+)(?:次|把|%|秒)|(?:\d+|[一二三四五六七八九十]+)(?:次|把)(?:及)?以上/.test(answer))
    return '不要从已有次数或样本中推定合格门槛。';
}

// A practice protocol has a reversible reset and an observable result.
// A user must be able to repeat it without the assistant inventing a cube
// state, a time target or an unverified efficiency benefit.
const protocols={
  placement:{
    start:'在三阶上把一对已配好的 F2L 角棱放在顶层',
    action:'核对角块的两种非底色与棱块的两色，先指向对应两中心之间的槽，再慢慢插入',
    check:'逐面检查角棱的颜色与中心对齐，原来做好的部分仍完好',
    reset:'按相反顺序逐步执行插入动作的逆操作，回到同一起点'
  },
  recognition:{
    start:'选一组符合当前阶段前提、带正确标签的案例图',
    action:'遮住标签并打乱顺序，先说出识别特征和案例名',
    check:'揭开标签逐张核对，保留错认记录',
    reset:'换同一案例的视角，与其他案例混排再做，不把镜像当作转动视角'
  }
};
export function practiceProtocol(state:NonNullable<ReturnType<typeof lessonState>>){
  const {rows,operation,context:{question}}=state;
  if(operation!=='practice'||rows.length!==1 || question.length>58 ||
    !/(?:一个|一种|一项)(?:慢练|练习|练法|训练动作)/.test(question) ||
    /[0-9]|单手|图解|视频|不[能用许]|不要|没法|没有|只[用能需]|除了|限定|禁止|不想|无[图需]|盲|举例|口令|多组|英文|颜色是|白|黄|左|右|镜像|转体|先后|时[长间]|计时|公式|为什么|区别|多少|如何判断|节拍|难度|队友|两人|小朋友|阶段|计数|预判|一[句行]|(?<!识)别|同时|另外/.test(question.replace(/F2L/ig,'')))return;
  const placement=/三阶|F2L/i.test(question) && /入槽|插入/.test(question) && /位置|找槽|槽位|定位/.test(question);
  const recognition=/PLL|OLL/.test(question) && /识别|认图|认错/.test(question);
  if(placement===recognition)return;
  const {start,action,check,reset}=placement?protocols.placement:protocols.recognition;
  const answer=start+'。'+action+'。'+check+'。'+reset+'。';
  return {answer,context:{question,answer}};
}

// Compact recommendations use the same explicit covariates as a full
// analysis. Only project when the measured outcome and comparison are
// identified and the current turn asks solely for a design recommendation.
export function comparisonProjection(state:NonNullable<ReturnType<typeof lessonState>>){
  const {rows,context:{question}}=state;
  const task=rows.join(' ');
  if(rows.length<2 || !/流畅|流利|停顿/.test(task) || !/对照|公平比较|控制变量/.test(question) ||
    !/建议|如何|怎么|方法|改进/.test(question) ||
    /[0-9]|举例|假设|解释|为什么|原因|别|只[有用要]|不要|不能|具体|时限|分别|英文|多长|几[个项次]|硬件|器材|润滑|手顺|换[了成]|品牌|记忆|顺序|两款|颜色|盲拧|是不是|能否|去掉|不计|取消|不再/.test(question) ||
    /硬件|润滑|手感|两款|先后|顺序|禁止|无法|没法|限定|受限|只能|不允许/.test(task))return;
  const controls=controlsFor(task).map(([key])=>key);
  if(controls.length<2 || !/两[周天组轮]|第一[周天组轮]/.test(task) ||
    /(?:对比|比较|研究|考察)(?:早晚|不同时段|不同难度|热身|休息)|(?:早晚|难度|热身|次数|时段)对.{0,8}影响/.test(task))return;
  const answer='让两边的'+controls.join('、')+'保持一致，在相同测量条件下各做多次等量还原，逐把记录停顿次数和停顿总时长，再比较各自的分布。';
  return {answer,context:{prior:rows.slice(0,-1),question,controls,answer}};
}

// A measurable change of phase is an interval between *actions*. The
// same ordered endpoints drive the drill, observation and comparison.
// Leave plans with further requirements to the full reasoning reader.
export function intervalProjection(state:NonNullable<ReturnType<typeof lessonState>>){
  const {rows,operation,context:{question}}=state;
  const task=rows.join(' ');
  if(/预判|预测/.test(task) && /命中|对错|正确|指标|成功率/.test(question))return;
  if(!/停顿|卡顿|衔接|间隔|找块/.test(task) || !motion.test(task) ||
     /不(?:用|能|看|想|要|可|许).{0,5}(?:拍|录像|相机|手机|镜头|视频|帧|计时)|没有|没法|不用设备|无设备|只能|只用|阈值|门槛|比例|连续\d|几种|两[个种项]|一[句行]|第二|时长限制|换个|替换掉|英文|举例|\d+(?:帧|个|组)|盲拧|复盘|读秒|假设|假如|从而|先后顺序|动作中断|重叠|区分|不同帧率/.test(question) ||
     /不能拍|不拍|没法拍|禁止录像|没(?:法|有).{0,4}(?:录像|相机|手机|设备)|不(?:用|能|要|可).{0,4}(?:录像|相机|手机|拍摄|视频|设备|计时)|疼痛|受伤/.test(task))return;
  const before=/(插入|入槽|配对|转动|起手|识别|拧动)(?:动作)?(?:以)?前/.exec(task);
  const handoff=/(十字|F2L|OLL|PLL)(?:结束|之后|完成|做完|以后|后)?(?:直接|马上|紧)?(?:接|到|和|与|转入)(?:第一组|第一对)?(F2L|OLL|PLL|插入|配对)/i.exec(task);
  if(/识别|起手/.test(before?.[0]??''))return;
  const target=handoff?.[2]??before?.[1];
  if(!target && !/卡顿|停顿|找块/.test(question))return;
  const start=(handoff?.[1]??'前一步')+'最后一转结束';
  const end=(target??'下一步')+'第一转开始';
  const sample='用固定帧率的录像标出'+start+'和'+end+'，两者之间的帧数除以每秒帧数就是这段间隔的秒数。';
  const metric='在同等条件下比较这些间隔的中位数，越短说明衔接越紧。';
  const bounds={start,end,unit:'s',statistic:'median'};
  let answer:string;
  if(/找块/.test(question) && /转动|执行/.test(question) &&
     /分开|分别|区分/.test(question) && /记录|测量|测出/.test(question) &&
     !/因果|录像里|精确|眼动|设备|统计|几次|算出|只有|实际数据|公式|比例|只想|只要|比较|没法|不|别|无声|静音|已有|禁止|旧录像|现成|复盘|秒表|两种|两个/.test(task)){
    answer='可在同一段录像上分两条时间线记录。用起转和停转标出每次转动。另做标记练习，主动开始找块时说“找”，确认目标时说“到”，记录两声之间的时间。两条线可能重叠。口头标记有反应延迟，也可能干扰动作，只能估计寻找用时，不能把静止时间直接当成找块时间。';
    return {answer,context:{question,prior:rows.slice(0,-1),bounds:{motion:['起转','停转'],estimate:['找','到'],overlap:true},answer}};
  }
  if(!target && !/卡顿|停顿/.test(question))return;
  if(operation==='practice' && target && /(?:一[个种项]|重复|反复).{0,9}练[习法]/.test(question) &&
    !/几|多长|如何判断|只练|别|要求|另外|同时|[0-9]+(?:秒|把|次)/.test(question)){
    answer='选一个熟悉的局面，从'+(handoff?.[1]??target+'前的准备动作')+'还差一转时开始，慢拧完这一转，紧接着做'+target+'，保持动作准确。每轮重新摆回同一起点。'+sample+metric;
  }else if(operation==='measure' && /指标|度量/.test(question) &&
     !/为什么|怎么分|阶段内|一共|分别|几次|总量|速度|总时长|多少|占比|打勾|达标|条件|原因/.test(question)){
    answer='可记录'+(target?target+'前的':'相邻转动间的')+'停顿时长。'+sample+metric+
      (/找块|识别|预判/.test(task)?'这只能反映动作停顿，不能单独确认是否在找块。':'');
  }else if(operation==='compare' && /打乱/.test(question) && /练习量|次数|把数/.test(question) &&
     /相同|几天|两天|两组|前后|两次/.test(question) && !/能否|影响|为什么|先后|反过来|偏差|只看|已经|不一样/.test(question)){
    answer='用难度分布相同的不同打乱，匹配各档的练习次数和总练习量，统一热身和记录方法。'+sample+metric;
  }else return;
  return {answer,context:{question,prior:rows.slice(0,-1),bounds,answer}};
}

// Build a controlled comparison from a named stage and an operation. Keep
// user-specified confounders and constraints on the unrestricted lesson path.
export function stageComparison(question:string,prior:readonly string[]){
  const clean=(s:string)=>s.normalize('NFKC').replace(/\s/g,'').replace(/[。?!]+$/,'');
  const q=clean(question);
  const design=(s:string)=>{
    if(s.length>80||!/比较|对比|对照/.test(s)||!/实验|试验|公平/.test(s))return;
    const topic=/(?:两种|2种)(F2L|OLL|PLL|十字)(?:练法|练习方法|训练方法|练习方式|训练方式)/i.exec(s);
    if(!topic)return;
    const rest=s.replace(topic[0],'').replace(/(?:怎样|怎么|如何|我想|想|设计|安排|请|一次|一组|一个|做|用|公平|小?实验|小?试验|对照|比较|对比|简单|简短|简要|一点|说明|两句|的|来|[?,。])/g,'');
    if(rest)return;
    return topic[1].toUpperCase();
  };
  const stage=design(q);
  if(stage){
    const material=stage==='十字'?'十字打乱':stage+' 案例';
    const start='先让同一位练习者熟悉两种练法，用同一组难度有代表性的'+material+'做多轮配对测试，每轮随机决定哪种先做，保持次数和休息时间相同。';
    const measure='逐次记录完成时间和失误，比较每对的用时差和两种练法的失误率。';
    const answer=start+measure;
    return {rows:[question],answer,context:{question,answer,task:'检查是否只改变练法，能否从记录比较两种方法。'}};
  }
  if(!/^(?:为了?)?(?:减小|减轻|减少|避免|控制)(?:熟悉|练习|疲劳|先后|测试|顺序){1,3}(?:的)?(?:影响|效应|干扰),?(?:测试|练习)?顺序(?:怎么|怎样|如何)安排$/.test(q))return;
  let start=prior.length-1;
  while(start>=0&&!design(clean(prior[start])))start--;
  if(start<0||!prior.slice(start+1).every(row=>/案例|难度|对照|练法/.test(row)&&
    !/重新|不要|不能|改为|只允许|必须|要求|新问题|链接|查询|[\d{}<>]/.test(row)))return;
  const rows=[...prior.slice(start),question];
  const answer='每对案例各测两种方法，一半先 A 后 B，另一半先 B 后 A，随机打乱各对的先后次序。两边用相同难度的案例并保持休息时间一致，避免第二次总由同一练法受益。';
  return {rows,answer,context:{question,prior:rows.slice(0,-1),answer,task:'核对先后位置是否均衡，是否考虑过练习效应。'}};
}
