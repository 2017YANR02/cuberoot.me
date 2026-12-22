import {asksImplication} from './site_assistant_semantic_roles.js';
import {inquiryOf} from './site_assistant_inference.js';
import {reviseQuantities} from './site_assistant_turn_state.js';
// Track facts and the intended scope of an edit separately from a previous
// completion. A draft can be a formatting reference but never a new premise.
export function sourceFrame(requests:string[]){
  const source=requests[0];
  const revisions=requests.slice(1);
  const changes=new Map<string,string>();
  const originalNumbers=source.match(/\d+(?:\.\d+)?/g)??[];
  const original=originalNumbers.length===1?originalNumbers[0]:undefined;
  for(const q of revisions){
    const only=/^(?:数字|数值|数量)?(?:修正|更正|改)(?:为|成)(\d+(?:\.\d+)?)(?![.\d])/.exec(q);
    if(original && only && q.match(/\d+(?:\.\d+)?/g)?.length===1){
      changes.set(original,only[1]);
    }
    for(const [,old,next] of q.matchAll(/(\d+(?:\.\d+)?)\s*(?:更正|纠正|修改|替换|改|换|调整)(?:为|成|至|到)\s*(\d+(?:\.\d+)?)/g)){
      for(const [k,v] of changes)if(v===old)changes.set(k,next);
      changes.set(old,next);
    }
  }
  const context=requests.join('\n');
  return {
    corrections:Object.fromEntries(changes),
    provisional:/拟[于定]|计划|目标|力争|暂定|打算|有望|预计|希望/.test(source),
    unverified:/未[定明]|没确定|未敲定|未[经能]?核[实准]|尚未|待[定核确]|还不清楚/.test(context),
    observational:/调查|样本|问卷|抽样|实验|推断|因果|推论|能否说明|能证明/.test(context),
    hypothetical:/假定|前提|已知|假设|如果|只要|只有|能断定/.test(source),
    process:/报名|登记|申请|提交|收[到集]|意向/.test(source),
    promise:/另行|后续|随后|将[会由在]|届时|第一时间|再行|另发|稍后|承诺|公布|公示|通知大家/.test(context),
  };
}

export function groundingGuide(frame:ReturnType<typeof sourceFrame>){
  return [
    '仅回答当前请求，按先后应用用户的修改，保留未改变的事实、对象、限制及指定格式。旧答只供指代，不能当成事实。禁止新增人物、安排、评价或承诺。',
    frame.provisional && '计划值不等于硬上限，更不是实际完成值。',
    frame.process && '区分记录份数、去重人数、申请、录取和实际到场。推论要检查所有缺失前提。',
    frame.unverified && '未核实的对象必须明确保留为未核实，不能由其他数量代替。',
    frame.observational && '区分观察和因果。交代样本偏向和适用范围，没有检验不得称显著。仅在要求设计实验时写对照、控制条件、重复、指标与判断标准。',
    frame.hypothetical && '严格按给定前提推理，不引入题外例外。区分逆命题和逆否命题。',
  ].filter(Boolean).join('');
}

// Compare whole day expressions. Substring matching turns "the day
// after tomorrow" into tomorrow and incorrectly rejects valid revisions.
const days=[
  /前天|前日|\b(?:the )?day before yesterday\b|\btwo days ago\b/i,
  /后天|后日|\b(?:the )?day after tomorrow\b|\bin two days\b/i,
  /昨日|昨天|\byesterday\b/i,
  /明日|明天|\btomorrow\b/i,
  /今天|今日|\btoday\b/i,
];
function relativeDays(text:string){
  const found=new Set<number>();
  days.forEach((day,id)=>{
    text=text.replace(new RegExp(day.source,'gi'),()=>{found.add(id);return ' ';});
  });
  return found;
}

export function groundingIssues(requests:string[],answer:string){
  const f=sourceFrame(requests);
  const issues:string[]=[];
  const source=requests.join(' ');
  const current=requests.at(-1)!;
  if(/翻成|翻译|译成|译回|继续英文|回译|重写|用英语/.test(source) && !/为什么|只译|只翻|能否|是否|吗[?？]/.test(current)){
    const scope=requests.map(q=>/(?:只限|仅限|不限|不只限|不再限|改为|换成)(?:在)?(?:周|星期)[一二三四五六日天]/.exec(q)?.[0]).filter(Boolean).at(-1);
    if(scope && /^(?:只限|仅限)/.test(scope) && !/only|exclusively|restricted to|limited to|只在|只有|仅|限于|只限|才可|才能/i.test(answer))
      issues.push('保留星期限制的排他性，译成英文需用 only 或同义限定。');
    if(/没说|未知|不详|未说明/.test(requests[0]) && /通过|获批|录取/.test(requests[0]) && !/已确认|已通过|无需提|不写/.test(source) &&
       !/未说明|没说|不详|未知|未明确|unknown|unspecified|not (?:yet )?(?:stated|given|specified|provided|known|reported)|unclear|no (?:information|figure|number)/i.test(answer))
      issues.push('保留未提供的通过或录取数量，不得省略该信息缺口。');
  }
  const prefix=/(?:以|改成|用)\s*([A-Za-z]{1,16})\s*开头/.exec(current);
  if(prefix && !answer.trimStart().startsWith(prefix[1]))issues.push('以指定的英文单词开头。');
  const suppliedDays=relativeDays(source), outputDays=relativeDays(answer);
  if(!suppliedDays.size && outputDays.size)
    issues.push('不添加题中未提供的相对日期。');
  if(/翻译|译成|翻成|译回|英文|英语|回译/.test(source) &&
    !/删|去掉|不要|无需|不提|不写|对照|之前|旧版|原先|时区|提前|推迟|延后|顺延|明后天|昨天和|如何|为什么|只要|只译|只给/.test(current)){
    const active=requests.map(relativeDays).filter(set=>set.size).at(-1);
    if(active?.size===1 && (outputDays.size || relativeDays(current).size) &&
      (!outputDays.size || [...outputDays].some(id=>!active.has(id))))
      issues.push('核对修订后的相对日期，翻译时不得增加、遗漏或改变它。');
  }
  if(!f.promise && /留意后续|关注后续|敬候通知|stay tuned|另行(?:通知|公布)|敬请(?:关注|期待|留意)|请(?:持续|密切)?关注后续|(?:后续|稍后|届时|随后|我们|将会?|会尽快).{0,10}(?:公布|发布|公示|通知大家|告知大家)/.test(answer))
    issues.push('删除未提供的后续发布、通知或承诺。');
  if(!/原[先稿来]|更正前|改[动了]|变化|对比|之前|旧|差[值了]/.test(requests.at(-1)!)){
    const digits:string[]=answer.match(/\d+(?:\.\d+)?/g)??[];
    for(const [old,next] of Object.entries(f.corrections)){
      if(old!==next && digits.includes(old) && !digits.includes(next))
        issues.push('核实更正后的数值，不能退回旧值。');
    }
  }
  return issues;
}

// Explicit contextual references work even when the new turn no longer
// looks like the same type of task (editing -> inference -> calculation).
export function refersToContext(current:string,prior:string[]){
  if(!prior.length)return false;
  if(/(?:据|基于|根据|结合|按照?)(?:此|前提|以上|前面|上(?:述|文)|题设|给定|材料|这些)|(?:这|那)(?:两|几|一|些|项|张|句话|种|份)|不也|要是|其余不动|这一句|最终这版|用一句话|第[一二三四]张|难道|还算|可见|也就是说|由此|能否据|反之|反过来/.test(current))return true;
  const words=current.match(/[\u4e00-\u9fff]{3,}|[a-z]{3,}/ig)??[];
  const source=prior.join('\n');
  return words.some(word=>Array.from({length:word.length-2},(_,i)=>word.slice(i,i+3))
    .some(part=>!/为什么|能不能|有哪些|是不是|可不可|怎么做|是什么|怎么样|有没有|请解释|一句话|给一个/.test(part) && source.includes(part)));
}

// Match only a replacement with a unique source span. Keep current source
// text separate from a previous model draft, even for chained renames.
export function materialEdits(requests:string[]){
  let material=requests[0];
  const edits=new Map<string,string>();
  for(const q of requests.slice(1)){
    // An implicit correction can bind only to a single event of the
    // same kind. Conflicting or multiple mentions need disambiguation.
    // Resolve an omitted subject only if exactly one named activity
    // carries the event status. Never treat a change of format as a rename.
    const subject=/^(?:请)?(?:换|改|替换)(?:成|为)([一-龥]{2,10}(?:会|课|赛|展|讲座|活动|放映|演出))(?=[,，。]|$)/.exec(q);
    if(subject && !/英文|中文|简短|标题|一句|语气/.test(subject[1])){
      const mentions=[...material.matchAll(/(?:的|举行|举办)([一-龥]{2,10}?)(?=取消|暂停|延期|推迟|停办)/g)];
      const prior=mentions.length===1?mentions[0][1]:undefined;
      if(prior && prior!==subject[1] && material.split(prior).length===2 && !/和|以及|与|或|及/.test(prior)){
        material=material.replace(prior,subject[1]);
        edits.delete(subject[1]);
        for(const [key,value] of edits)if(value===prior)edits.set(key,subject[1]);
        edits.set(prior,subject[1]);
        continue;
      }
    }
    const rename=/^(?:说的|讲的|指的|其实)是([一-龥]{2,8}(?:会|课|赛|展|讲座|活动))(?=[,，。]|$)/.exec(q);
    if(rename){
      const names=[...material.matchAll(/(?:的|举办|举行)([一-龥]{2,8}?(?:会|课|赛|展|讲座|活动))(?=推迟|延期|取消|暂停|[,，。])/g)];
      if(names.length===1 && names[0][1].at(-1)===rename[1].at(-1) && material.split(names[0][1]).length===2){
        const old=names[0][1];
        if(old!==rename[1]){
          for(const [key,v] of edits)if(v===old)edits.set(key,rename[1]);
          edits.set(old,rename[1]);
          material=material.replace(old,rename[1]);
        }
      }
      continue;
    }
    const pair=/^(?:请)?(?:把|将)?[“「"]?([一-龥A-Za-z0-9]{1,16}?)[”」"]?(?:替换|修改|换|改)(?:成|为)[“「"]?([一-龥A-Za-z0-9]{1,16})[”」"]?(?=[，,。！!]|$)/.exec(q);
    if(!pair)continue;
    const [,a,b]=pair;
    if(/^\d+(?:\.\d+)?(?:[年月日时分秒人位个名张台份本件次米元天场页套把轮组小时分钟]|%)*$/.test(b) || /\d/.test(a) || a===b || material.split(a).length!==2 || /日期|时间|形式|语气|中文|英文|标题|格式|数字|人称|行|段|话/.test(a))continue;
    // A short noun may name the end of a compound. Leave uncertain
    // boundaries to the writer rather than fabricating a new compound.
    if(a.length===1 && /[一-龥]/.test(material[material.indexOf(a)-1]??''))continue;
    material=material.replace(a,b);
    edits.delete(b);
    for(const [key,v] of edits)if(v===a)edits.set(key,b);
    edits.set(a,b);
  }
  material=reviseQuantities(material,requests.slice(1));
  // Supersede an event status only for a single source event.
  if(edits.size && !/同时|分别|另有|以及/.test(material) &&
     requests.slice(1).some(q=>!/[?？]|不是|并非|不再/.test(q) && /(?:改为|改成|是|确定)(?:延期|推迟)/.test(q)) &&
     (material.match(/取消|暂停|停办/g)??[]).length===1)
    material=material.replace(/(?:取消|暂停|停办)了?(?:[，,](?:不是|并非)(?:延期|推迟))?/,'延期');
  return {material,removed:[...edits.keys()],current:[...new Set(edits.values())]};
}

export function teachingDomain(source:string){
  const kind=inquiryOf(source);
  if(kind==='coverage')return 'sampling';
  if(/解释|说明|怎么理解|什么意思/.test(source) && /成语|俗语|谚语|格言|[“「"][一-龥]{4,10}[”」"]/.test(source)
     && !/翻译|出处|谁说|规则|专业|术语|比赛|公式|网站|例外|政策|科学|物理|化学/.test(source) && !kind)return 'illustration';
  if(kind==='association')return 'causality';
  if(kind==='comparison')return 'experiment';
  // A hypothetical boundary condition in a physical explanation isn't
  // a logical implication. Keep the same classification through delivery.
  if(kind==='mechanism' && /热|烫|温度|冷暖|蒸发|凝结|光源|气压/.test(source) &&
     !/命题|充分|必要条件|前提|反例|若且唯若/.test(source))return 'mechanism';
  // Classify the relation being asked about, independently of topic nouns.
  const direction=/更高|更低|更多|更少|较高|较低|较多|较少|越.{1,14}越/.test(source);
  if(direction && /能说|可以说|能否说|就说明|能说明|说明了|可推|证明|可见|据此/.test(source) &&
    /引起|带来|改善|提高|提升|影响|导致|促进|降低|造成|有用/.test(source))return 'causality';
  if(/调查|抽样|样本|问.{1,20}代表|代表全|支持率|断言|只问.{2,20}全|取样|受访|抽取|问卷|全校|投票|自愿填|推及/.test(source))return 'sampling';
  if(/实验|对照组|公平比较|(?:如何|怎么).{0,8}比较.{0,18}快慢|验证.{1,32}影响|比较.{2,24}公平|变量|公平.{0,6}比较|公平测试|对照试验|设计试验/.test(source))return 'experiment';
  if(/因果|共同原因|相关性|能证明.{1,30}提高|能据此认定|能否据此认定/.test(source))return 'causality';
  if(/假设|已知|前提|只要|只有|如果.{1,30}就|能推出|能断定|必然|倘若|充分条件|必要条件|能否断定|逆命题/.test(source))return 'logic';
  if(kind==='conditional')return 'logic';
  if(/中位数|众数|平均数|百分位数/.test(source) && /解释|例子|含义|意思|什么是/.test(source))return 'summary';
  if(kind==='mechanism' || /为什么|为何|原理|小朋友|给孩子|起了什么作用|物理现象|水珠|凝结|凝露|结露|结霜|起雾|水雾|蒙上雾|雾气|水蒸气|露点|视差|热传递/.test(source))return 'mechanism';
}

export function teachingGuide(kind:ReturnType<typeof teachingDomain>){
  switch(kind){
    case 'illustration':return '原句是要说明的概念。沿用概念，按当前要求举例或说明适用范围。例子只展示一种可能情形，不许诺时间或结果。追问是否必然时先判断，并指出缺失的前提，不能宣称结果只有一种。';
    case 'summary':return '用有序小样本解释统计量并核对样本数、秩、频率和单位。中位数两侧严格大于和严格小于它的数量都至多占一半，不能说恰好各一半。奇数取中间项，偶数取中间两项均值。众数可能不唯一。';
    case 'causality':return '区分相关和因果。共同原因不同于结果影响原因的反向因果。混杂因素只是可能的解释，不能擅自引入观察期限和人群或排除其他原因。观察期变长不能保证样本增加、相关更稳定或排除混杂。随机试验是方法之一。复述时不额外断定均值、对照组或频率。举例时共同原因对两者分别只能是可能的作用。';
    case 'logic':return '如果甲就乙是甲推出乙，不能反推。只有甲才乙则是乙推出甲，甲是必要条件。遇到修改，用新关系覆盖旧关系。只从明示条件推演。只要A就B时，非B可推出非A；只有A才B时，非B无法确定A真假。不能由不满足充分条件断言结果不会发生。先确定本轮有效的蕴含方向，逆否等价，逆命题不等价。反例必须满足所有未撤销前提。开头和结论极性一致。';
    case 'experiment':return '重复读同一样本不等于独立重复。只能减小部分随机波动的影响，避免声称能排除个体差异或消除误差。问操作差异时只比较干预阶段，不臆断初始状态。相同均值不证明没有效应或统计不显著。只答当前问。完整方案写出分组、相同初始条件与时长、如何测净变化、独立样本重复和判定方向。比较速度和总量用不同指标。';
    case 'sampling':return '同一人多次出现时按唯一对象抽样，未回应者的态度未知。只描述可能的偏差，绝不能断言样本偏好更高更低。区分总体、抽样框、回答者和测量指标。名册去重后等概率不放回抽取，不能保证每次样本都具代表性。随机抽样应以目标个体为单位，避免重复计入。措辞用可能偏向，不臆断群体偏好、显著性或偏差必然消失。';
    case 'mechanism':return '涉及平衡须说明温度等条件，区分宏观净变化与双向微观运动。先判断变化方向，写清比较基准、物理过程和成立条件，再用通俗语言。物质、能量和信号不同；微观变化不等于整体移动，气体不是小液滴。未给材料、温差等条件时不猜材料或主次。问是否唯一时，只需给一条同样可行的其他机制。';
    default:return '';
  }
}

// Accept a user-supplied status report only when its factual boundary
// is explicit. There is no general exemption for news or external data.
export function isSuppliedBrief(source:string){
  return (/交接|通知|公告|群消息|简报|进展说明|内部消息|导语/.test(source) ||
    /只根据.{0,8}[句段话]/.test(source) && /“[^”]+”/.test(source) && /未确认|还没.{0,6}确认|尚未确定/.test(source)) &&
    /原文|只知道|[“「"]|待核实|未核实|暂未|尚未|未定|没确定|延期|推迟|未知|收到/.test(source) &&
    !/新闻报道|检索|查找|搜索|实时|最新|参考|求证|官方|今年|联网|网址|链接|证据/.test(source);
}

export function claimChecks(requests:string[],answer:string){
  const source=requests.join('\n');
  const issues:string[]=[];
  if(/零下|低于.{0,4}熔点/.test(source) && /冰|固体/.test(source) && /会.{0,4}升华|会.{0,6}变成水蒸气|直接升华|必然升华/.test(answer) && !/可能|取决|条件|湿度|未必|不一定/.test(answer))
    issues.push('低温本身不足以确定会发生净升华，未问升华可以不谈。');
  if(/抽样|随机抽|投票/.test(source) && /独立/.test(answer) && /等概率|机会相等|概率相等|简单随机/.test(answer) && !/独立编号|不独立|并非独立|有放回/.test(answer))
    issues.push('从名单不放回随机抽取固定人数，入样机会相等但相互不独立。');
  if(/因果|据此认定/.test(source) && /需.{0,9}随机.{0,6}(?:实验|试验)才|要.{0,6}因果需.{0,5}随机|只能(?:通过|靠|采用|使用|用|进行|借助)?随机(?:分配|分组|实验|对照|试验|干预)/.test(answer))
    issues.push('随机对照只是可选方式，不能断言它是因果识别的必要条件。');
  if(/零下|低于熔点/.test(source) && /冰|固体/.test(source) && /不能吸热|无法.{0,5}吸热/.test(answer))
    issues.push('低于熔点仍可能吸热升温，不能把吸热等同于熔化。');
  if(/实验|抽样|调查|对照|重复测|公平|偏差/.test(source)){
    // Bind negation to the individual assertion. A negated limitation
    // must not trigger a repair, or excuse an unrelated positive claim.
    if(answer.split(/[，,。；;！\n]/).some(clause=>
      /消除(?:了)?(?:所有|一切|个体|选择|抽样|随机|全部)?(?:误差|差异|偏差)|保证数据有效|确保.{0,10}统计有效性|排除个体差异/.test(clause) &&
      !/(?:未必|不|难以|未|无法|并非|避免误以为|很难).{0,9}(?:消除|保证|确保|排除)/.test(clause)))
      issues.push('有限样本与重复实验只能减小某些误差的影响，列出仍存在的限制。');
    if(/样本|抽样|偏差|调查/.test(answer) && /天然高于|偏好必然|必然高于|必然低于|一定(?:偏高|偏低)|会被系统性高估|必然偏向|显著高于/.test(answer) && !/显著性检验|显著高于|必然偏向/.test(source))
      issues.push('选择偏差的方向取决于不同群体响应和偏好，缺少比较证据时用可能表述。');
  }
  if(/鼓励|表扬|夸|肯定/.test(source) && !/要求承诺/.test(source) &&
      /肯定会|一定会|只是时间问题|保证进步|必定会/.test(answer) && !/不保证|不能保证|未必/.test(answer))
    issues.push('肯定已经做到的事，不保证将来的结果。');
  if(/解释|原理|为何|为什么|现象/.test(source)){
    if(/只反射|完全不反射|全部吸收|百分之百吸收/.test(answer) &&
        !/理想|完全吸收|不一定|并非|不能说/.test(source+answer))
      issues.push('区分真实材料的主要反射与理想的完全吸收。');
    if(/蒸发|晾|干燥/.test(source) && /看不见的小?水珠|小水珠.{0,10}(?:跳|飞|跑)到空气/.test(answer))
      issues.push('区分液滴与气态分子。蒸发产生水蒸气。');
  }
  return issues;
}

export function evidenceText(text:string,previous?:string){
  if(asksImplication(text))text=text.replace(/入口|链接|网址/g,'对象');
  // A retained quantity is local only if the previous user turn actually
  // changed it. Do not treat an arbitrary request for the latest value as local.
  if(previous && /再|改|增加|减少|另加|更正|补|多|少/.test(previous) &&
     !/联网|实际|查|官方|最新消息|实时|数据源|新闻|报道|网站|天气|发布|市场|据说|当前|记录/.test(text+previous)){
    text=text.replace(/(维持|保持|沿用|仍按|照用)最新(?:的)?(人数|数量|总数|余量|长度|距离|单价|条件)/g,'$1上轮$2')
      .replace(/最新([一-龥]{1,3})的(?:全部|所有)([一-龥])(?=[，,。？?])/g,(phrase,action,unit)=>
        previous.includes(action) && previous.includes(unit)?'更新后'+action+'的全部'+unit:phrase);
  }
  // "Latest" may refer to the user's data revision. Require a local
  // numeric change followed by a projection. A live record stays external.
  if(previous && /改|增|减|更正|补|调|多|少/.test(previous) &&
     /(?:\d|[一二两三四五六七八九十半])(?:圈|小时|天|分钟|秒|米|公里|千克|元|个|人|张|件|台|页|份)/.test(previous) &&
     /算|多少|几[米元人件台页份]|合计|总共/.test(text) &&
     !/实际|查|官网|官方|服务|实时|记录|价格|最新消息|订单|物流|天气|新闻|发布|排名|赛事|比赛|网站|我的|WCA|政策|网站|https?:|成交|市场|航班|进度|链接|来源|账户|联网/i.test(text+previous))
    text=text.replace(/(?:仍按|按|照|沿用|根据)最新的?(?:状态|条件|数据|数值|版本)/g,'按改后条件');
  // A rule supplied by the user can be queried without fetching external
  // rules. Only strip the local reference, never other evidence markers.
  if(previous && /凡|前提|如果|只在.{1,38}才|只有|只要|都|一律|无一例外|按规则|条件/.test(previous) &&
     !/官方|官网|竞赛|比赛|判罚|选手|条款|条文|来源|文献|联网|网站|操作规程|规定条文|政策|法规|法律|查询|查找|WCA|魔方|链接|判例|安全|最新/i.test(text+previous))
    text=text.replace(/(?:按|符合|根据|依照)(?:这条|这两条|两条|上述|新|该)?规则(?=能|可|不|却|下|的|[，,])/g,'按题设');
  // A deictic reference can select one of the visitor's premises.
  // Leave evidence intent intact for mixed requests or external rules.
  if(previous && inquiryOf(previous)==='conditional' && /推断|推出|必然|反推|一定|成立|能否|可能/.test(text) &&
     !/查|官方|官网|站内|网站|网页|资料|文档|比赛|政策|法[律规]|条[款文]|规定|裁判|竞赛|判罚|选手|魔方|来源|引用|链接|联网|安全|新闻|最新|WCA|https?:/i.test(text+previous))
    text=text.replace(/(?:按(?:照)?|沿用|根据|依据|依照)(?:(?:前|后|上|下)(?:一)?(?:个|条)|刚才的|上轮的|前面的|题中的)规则(?=[，,。；;]|能否|能|可|是否)/g,'按题设');
  if(previous && /都|如果|只有|只要|前提/.test(previous) &&
     !/官网|官方|判罚|政策|法律|法规|比赛|WCA|查|联网|网站|最新|实际|条文|限时/.test(text+previous))
    text=text.replace(/(?:去掉|取消|撤销|撤回)刚(?:才)?(?:补|加|说)的[一-龥]{0,6}规则(?=[，,])/g,'去掉刚加的前提');
  if(previous && /时[间刻]|改|更正|写|通知|公告|消息|暂|取消|延期|译/.test(previous) &&
     /英文|英语|译|改写|润色|压缩|重写|摘出/.test(text) &&
     !/搜索|查询|查找|官方|报道|发布|政策|新闻|联网|网站|今日|公告原文|搜一下|查一下|提供来源/.test(text))
    text=text.replace(/最新(?:的)?(?:版本|一版|稿子|稿件|译稿|草稿)/g,'上轮版本');
  // A medium in a sampling frame and a state in an implication
  // are not requests to open a page. Preserve other evidence triggers.
  if(!/查找|查一下|帮我查|查阅|访问|网址|链接|入口|页面|跳转|本站|本网站|平台|功能|应用|工具|导航|给我打开|帮我打开|请打开|WCA|比赛|赛事|魔方|官方|法规|政策|安全|药物|医疗|判罚/i.test(text)){
    const relation=inquiryOf(text);
    // A subject grade in a supplied observational study is a measured
    // variable. Preserve lookup intent, names and explicit evidence requests.
    if((relation==='association' || previous && (inquiryOf(previous)==='association' ||
        /共同原因|影响|混杂|因果|分数/.test(previous) && /(?:如果|假如|两组|假设|起点|基线)/.test(text))) &&
        /学校|学生|同学|期末|测验|考试|班级|学科/.test((previous??'')+text) &&
        !/个人|本人|我的|选手|训练|成绩单|查|排名|来源|报告|检索|搜索|上线|发布|最近|今年|最新/.test(text))
      text=text.replace(/成绩/g,'分数');
    if(relation==='coverage' && /留言|评论|评价|浏览|顾客|买家|受访/.test(text))
      text=text.replace(/网站(?=上|中|里|留|写|发|评论|的)/g,'线上渠道');
    if(relation==='conditional'){
      text=text.replace(/^(?:现在|若|把)?(?:前提|规则)(?=改为|改成|换成|改用)/,'前提')
        .replace(/(?<=[一-龥])打开(?=时|才|就|，|,|则|后)/g,'开启');
    }
  }
  if(previous && /只要.{1,30}就|只有.{1,30}才/.test(previous) &&
     !/WCA|法规|比赛|官方|政策|法律|医疗|安全|最新|条文|赛事|判罚|魔方|查阅|网站|出处|搜索/i.test(previous+text))
    text=text.replace(/^(?:依照|按照|按|根据)(?:现在|当前|刚才|上面|后面|前面|修改后|更改后|原先|上述|新|第二条|第一条)的?(?:这条|这个)?规则(?=[，,].{1,50}(?:一定|必然|能否|断定|推出|说明|吗|呢|是否|什么))/,'按已知前提');
  // 'Latest' may name a local draft. Only resolve a bounded operation
  // on a previously requested writing task, never a search for a new notice.
  if(previous && /提醒|写|转述|夸|公告|通知|翻译|稿|译成|更正|改成|其余不变/.test(previous) &&
     /^(?:请)?(?:将|把)?最新(?:的|一版)?(?:提醒|草稿|文案|版本|译文|句子|这句)(?:语)?(?:改写|改用|译成|翻译|翻成|压缩|润色)/.test(text) &&
     !/搜索|联网|查询|公告原文|政策|公开|发布|新闻|搜一下/.test(text))
    text=text.replace('最新','上轮');
  // A study can mention grades without asking for a WCA result. Keep
  // named results, current data and external lookups on the evidence path.
  if(previous && /分数|考试|测验|因果|相关性/.test(previous) &&
     /共同原因|同时影响|混杂|因果/.test(text) && !/查|搜索|比赛|选手|排名|WCA|魔方|成绩单/.test(text))
    text=text.replace(/成绩/g,'分数');
  if(previous && /放回|抽取|摸球/.test(previous) && /概率|几率/.test(text))
    text=text.replace(/(?:不?放回|抽取)规则/g,'抽样条件');
  if(previous && /时长|分钟|起始|起点|结束|终点|小时/.test(previous))
    text=text.replace(/最新(?:的)?时长(?=换|转|用|写)/g,'上述时长');

  // Only a local implication can bind a rule reference. The caller still
  // checks the rest of the text for external evidence and protected subjects.
  if(previous && /只要.{1,24}就|只有.{1,24}才|假定规则没变|假设规则不变/.test(previous) &&
     !/WCA|法规|比赛|判罚|官方|竞赛|政策|条款|法律|医疗|安全|最新|赛事|条文|章程|网站|魔方|查阅|裁判|依据来源/i.test(previous+text)){
    text=text.replace(/^(?:假定|假设|若|如果)(?:这条|该|原)?规则(?=没变|不变|保持|成立)/,'假定前提')
      .replace(/^换(?:一)?条规则(?=[，,：:]只(?:有|要).{1,24}(?:就|才))/,'替换前提')
      .replace(/^按(?:照)?(?:第[一二两12]条|这条|原|新)规则(?=[，,].{1,24}(?:能|说明|确定|推断|推[出得]|断定))/,'按题设前提');
  }
  if(!previous || !/假设|已知|前提|只要|只有/.test(previous) ||
      /WCA|法规|比赛|判罚|官方|竞赛|政策|条款|法律|医疗|安全|最新/i.test(previous+text))return text;
  return text.replace(/(?:假设|若|如果|按|按此|按该|根据上述|依照前述)(?:这条|以上|上述|原|该|这项)?规则(?=严格执行|成立|不变|有效|执行|得到遵守|被遵守|，|,)/g,'假设题设前提')
    .replace(/(?:按|依据)(?:该|上述|这条|题中)规则(?=判断|推断|推理)/g,'按题设前提');
}

// A postponed event keeps its original date as provenance. A later
// confirmation replaces the pending destination, never adds a second event.
export function scheduleState(requests:string[]){
  const [source,...changes]=requests;
  // An explicit status correction can turn a cancellation into a
  // postponement without replacing the original date.
  if(/通知|公告|通告/.test(source) && /取消|暂停/.test(source) &&
     changes.some(q=>/(?:改成|改为|实际是|是)(?:延期|推迟|改期)/.test(q) && !/不是|并非|不再|是否|如果|[？?]/.test(q)) &&
     /待定|未定|未确定|没敲定|没定/.test(changes.join(' ')) &&
     !/取消|恢复|照常|暂停|另加|新增|周[一二三四五六日天]|[0-9]|已经确定|已定/.test(changes.join(' '))){
    const dates=source.match(/(?:下|本|这)?周[一二三四五六日天](?:上午|下午|早上|晚上|中午|晚)?/g);
    if(dates?.length===1)return {original:dates[0],replacement:undefined,scope:'活动延期而非取消，保留原定日期和时段，新日期仍未定。'};
  }
  if(!/通知|公告|群消息|通告|消息|告示/.test(source) || !/延期|推迟|改期/.test(source) ||
     /另加|新增|多场|恢复|取消|不再延期|照常举行|再办|两场|不再推迟|加开|拟定|可能|如果/.test(requests.join(' ')))return;
  const dates=/(?:下|本|这)?周[一二三四五六日天](?:上午|下午|早上|晚上|中午)?/g;
  const days=source.match(dates);
  if(days?.length!==1 || !/待定|另定|尚未|暂未|未定|没确定|未敲定|还没定|还不知道|尚不知道/.test(source))return;
  let replacement:string|undefined;
  for(const q of changes){
    // A negated mention of a superseded day is not another edit.
    const instruction=q.replace(/(?:而非|而不是|并非)(?:下|本|这)?周[一二三四五六日天]/g,'')
      .replace(/(?:不要|别|不再)(?:再)?(?:出现|写|提|保留)(?:下|本|这)?周[一二三四五六日天]|(?:下|本|这)?周[一二三四五六日天](?:不要|别|不再)(?:再)?(?:出现|写|提|保留)/g,'')
      .replace(/(?:保留|带上|注明)(?:下|本|这)?周[一二三四五六日天](?=(?:这个)?原定)/g,'');
    const day=instruction.match(dates);
    if(day && day.length>1)return;
    if(day && /(?:敲定|确定|改|调整|推迟|顺延|定|更正|修正|纠正|新日期|新时间)(?:在|为|到|成|至|是)(?:下|本|这)?周/.test(q))replacement=day[0];
    else if(day && day[0]!==days[0])return;
    if(/仍待定|再次推迟|还没定|尚未确定|不确定|再延期|暂缓/.test(q))return;
  }
  return {original:days[0],replacement,scope:'只有一场活动，原定日期仅表示改期前的安排。没有新日期则仍待定，有新日期则替代原安排。'};
}

// Recognize only a single affirmative implication and an explicit denial
// of its consequent. Do not infer the converse or assume a real-world rule.
export function implicationProof(requests:string[]){
  if(requests.length!==2)return;
  const [seed,q]=requests;
  const rule=/^(?:假设|已知|题设|规定)+(?:，|,)?只要([\u4e00-\u9fff]{2,12})[，,]?就([亮响开停关][\u4e00-\u9fff]{1,6})[，,。]/.exec(seed);
  if(!rule || /并|也|或|只有|可能|除非|未|不|没|无|通常|有时|另外|否则/.test(rule[1]+rule[2]) ||
    !/按(?:该|上述|这条|题中)规则|严格按|根据前提/.test(q) || !/判断|推断|推出|推理/.test(q) ||
    /假如|改变|故障|失效|除外|没有不|反例|不能|只有|充分|必要|其他|反过来|仅|只|英文/.test(q))return;
  const [,premise,effect]=rule;
  const verb=effect[0],object=effect.slice(1);
  if(!q.includes(object+'没'+verb) && !q.includes('没有'+effect) && !q.includes('未'+effect))return;
  return {premise,effect,conclusion:'否定前件',proof:'已给出前件推出后件，现明确否定后件，按逆否命题必定否定前件。'};
}

// Keep the selected abbreviation separate from the fields in the card.
export function resultWordCard(turns:string[]){
  const first=turns[0];
  if(turns.some(q=>q.length>84 || /新话题|另一个问题|[A-Za-z]{2,}/.test(q.replace(/\bDN[FS]\b/gi,''))))return;
  if(!/中英文|中英双语|英汉|双语/.test(first) || !/逐字母|每个字母|各字母/.test(first) ||
      turns.some(q=>/判罚|平均|规则|来源|表格|计算|案例|举例|造句|链接|对比成绩|多少|为什么|最新|官网|比赛/.test(q)))return;
  const codes=turns.flatMap(q=>q.toUpperCase().match(/\bDN[FS]\b/g)??[]);
  if(!codes.length || first.match(/\bDN[FS]\b/gi)?.length!==1)return;
  const q=turns.at(-1)!;
  if(turns.length>1 && new Set(codes).size===2 && /一句中文|中文一句/.test(q) && /区分|区别/.test(q))
    return 'DNF 表示该次尝试没有取得有效成绩，DNS 表示选手有资格进行该次尝试但没有开始。';
  const name=(c:string)=>c==='DNF'?'Did Not Finish':'Did Not Start';
  if(/(?:只|仅).{0,16}(?:完整英[语文]|英文全称)/.test(q)){
    const keys=[...new Set(codes)];
    const code=/第一个|最初|前者/.test(q)?keys[0]:/第二个|后者/.test(q)?keys[1]:codes.at(-1);
    return code && name(code);
  }
  if(turns.length>1 && (!/排版|格式|同样|照旧|相同|也来/.test(q)||!/\bDN[FS]\b/i.test(q)))return;
  const code=codes.at(-1)!;
  const words=name(code);
  const letters=words.split(' ').map(w=>w[0]+' = '+w).join('，');
  const definition=code==='DNF'?'未完成，该次尝试没有取得有效成绩。No valid result was recorded for the attempt.':
    '未开始，选手有资格进行该次尝试但没有开始。The eligible competitor did not start the attempt.';
  return code+' ('+words+')\n'+letters+'\n'+definition;
}
