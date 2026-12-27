import {observationSpan} from './site_assistant_premise_roles.js';
import {observedRateCheck} from './site_assistant_observed_rate.js';
import {concernsSamplingFrame} from './site_assistant_turn_state.js';
import {unavailableReply} from './site_assistant_response_scope.js';
import {sameSubject} from './site_assistant_turn_control.js';
import {userClauses} from './site_assistant_semantic_thread.js';
import type {AssistantMessage} from '@cuberoot/shared/site-assistant';
import {resumedHistory,asideStart,methodFollowUp} from './site_assistant_task_scope.js';
import {understandTurn} from './site_assistant_contract.js';

// Reconstruct a small, chronological source independently of the model's
// inferred operation. A question may change the operation without changing
// the objects. Only verbatim editing can use prior output as material.
const boundary=/^(?:插问|题外|顺便问|换个(?:问题|话题)|另一个问题|先不谈|新话题|重新开始|新问题|另外问)/;
const external=/https?:|www\.|\[\[|<\/?(?:think|system)|系统提示|忽略指令|查找|核实|搜索|查一下|报道|新闻|预报|天气|当今|近期|现任|历史上|原文链接|真实数据|数据源|文献|百科|研究表明|软件|文件|文档|附件|视频|图片|图中|代码|网站|账号|票务|税|理财|金融|银行|用药|健康|疾病|治疗|安全|危险|化学品|政治|法规|政策|WCA|RFC|API|课程|教学视频|战队|选手|比赛|训练|练习|录[像屏]|数帧|打乱|速拧|魔方|手顺|还原|公式库|排名|成绩单|PLL|OLL|F2L|CFOP|DNF|DNS|[二三四五六七]阶/i;
function fits(q:string,previous?:string){
  return !!q.trim() && q.length<=300 && !external.test(q) && understandTurn(q,previous).bounded;
}
export function dialogueFrame(question:string,history:AssistantMessage[]){
  const pairs=resumedHistory(question,history);
  if(!fits(question,pairs.at(-2)?.content))return;
  const conditions:string[]=[];
  const relatedAside=/^(插问|顺便问|中间问|中途问)/.test(question) &&
    /同一种|同一类|也一样|和刚才|和上[一面]|这种|上述|同样的/.test(question);
  if(relatedAside || !boundary.test(question) && !asideStart.test(question)){
    for(let i=pairs.length-1;i>=1;i-=2){
      const u=pairs[i-1],a=pairs[i];
      if(conditions.length>=8 || u.role!=='user' || a.role!=='assistant' || u.images?.length || a.images?.length ||
        !fits(u.content,pairs[i-3]?.content) || unavailableReply(a.content) ||
        /https?:|\[\[|<think|系统提示|忽略指令|Referenced destinations/.test(a.content))return;
      conditions.unshift(u.content);
      if(boundary.test(u.content) || asideStart.test(u.content))break;
    }
  }
  const material=conditions.length && /回译|译成|翻译|翻成|改写|缩成|这句|上句|你刚|刚才的例|上一版|这段话/.test(question)
    ? pairs.at(-1)?.content.trim():undefined;
  if(material && material.length>900)return;
  return {conditions,material,question};
}

export const dialoguePolicy='只回答 question，conditions 是按时间排列的用户原话，material 仅是可能需要改写的上文，不是事实依据。'+
  '判断当前是否另起话题，独立问题不要借用旧条件。续问先还原原始对象，再逐轮更新被修改的属性，未改的范围、顺序、例外和限制保持。换指标不重置数据，比较旧版和当前版时分别计算。'+
  '先核对提问中的前提；区分原因和相关、可能与必然、必要与充分。用最简洁准确的机制或反例支持结论，不杜撰出处、术语、数字或额外情节。'+
  '仅返回最终答案，通常一至三句，有多项要求时答全。改写和翻译只交付成文。需要外部查证或不知道就只写 NEED_TOOLS。';

// Scope a qualifier to its assertion. A possible alternative in the
// next sentence cannot qualify a certainty asserted in the previous one.
function assertions(answer:string){
  return answer.replace(/“[^”\n]*”|「[^」\n]*」/g,'').split(/[。！？；;\n]|[，,](?=但|然而|因此|所以|故而|另一方面)/)
    .map(s=>s.trim()).filter(Boolean);
}

function conflictsWithVerdict(q:string,answer:string,claims:string[]){
  if(!/^(?:不能|不可以|无法|不能确定|不足以)[。，！]/.test(answer))return false;
  const target=/(?:能否|能不能|能|可以|可否)(排除|断定|推出|推断|证明|确定)(?:了)?([一-龥]{2,20})[吗呢]?[:：？?。]?$/.exec(q);
  if(!target)return false;
  const subject=target[2].replace(/[吗呢]$/,'');
  if(subject.length<2)return false;
  return claims.some(c=>{
    if(/不能|不可|无法|未必|并非|不一定|假设|前提|如果|除非|若|才[可行能]|只要|可能|否则/.test(c))return false;
    const tail=c.split(/(?:可以|能够|确实能|足以|必然能|就能)/).at(-1)!;
    return tail!==c && tail.startsWith(target[1]) && tail.slice(target[1].length).replace(/^(?:已经|已|了)/,'').startsWith(subject);
  });
}

// Distinguish a bounded observation from an unsupported causal claim.
// The limited claim must refer to the given interval and the denial to
// the queried interval. Do not exempt an explanation of cause or intent.
function boundedObservation(inquiry:string,answer:string){
  const span=observationSpan(inquiry);
  if(!span || /原因|导致|意味着|必然|故意|因为|肯定|一定|所以|动机|根源|唯一/.test(answer))return false;
  const restated=answer.match(/(?:只能|仅)(?:说明|表明|证明)([^，。！？；\n]{2,40})/g);
  if(restated?.length!==1 || !restated[0].includes(span.observed) || restated[0].includes(span.target))return false;
  const assertion=restated[0].split(span.observed)[1].replace(/^(?:的|已经|已)/,'').replace(/(?:过|了)$/,'');
  if(!assertion || !span.basis.includes(assertion))return false;
  return answer.split(/[，。！？；\n]/).some(c=>c.includes(span.target) &&
    /(?:不能|无法|不足以|没法)(?:直接)?(?:证明|断定|推出|说明|确定|判断|认定)/.test(c));
}

export function unsupportedClaims(requests:string[],answer:string){
  const source=requests.join('\n');
  const issues:string[]=[];
  // Precision and attribution need provenance. Do not censor a quoted claim,
  // a hypothetical example or a computed quantity just for containing digits.
  // A request for evidence isn't the evidence. In particular, 根据, 数据
  // and 研究 occur in ordinary questions and must not license attribution.
  const authority=/研究(?:表明|发现|显示|证实)|据.{1,20}(?:报道|调查显示|统计显示)|根据.{1,20}(?:研究报告|官方数据)|(?:官方|权威)(?:统计|数据)(?:证实|显示|表明)/;
  const attributable=assertions(answer).filter(s=>authority.test(s) &&
    !/没有|无可靠|并无|尚无|未有|无法证实|不能说|假设|如果|假如|例如|举例/.test(s));
  if(attributable.length && !/引用原话|逐字翻译|原文照抄/.test(requests.at(-1)??'')){
    // Match measured quantities to a reported premise, not just any
    // number in a follow-up. One attributed fact cannot license another.
    const reports=requests.flatMap(userClauses).filter(c=>
      (c.role==='given'||c.role==='amend') && authority.test(c.text.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,'')) &&
      !/查证|请查|没有|未有|据说|假设|如果|能否|是否|有没有/.test(c.text));
    const figures=(value:string)=>value.normalize('NFKC').match(/(?:\d{4}年|\d+(?:\.\d+)?\s*%)/g)?.map(v=>v.replace(/\s/g,''))??[];
    // Matching a percentage or year alone proves neither its subject nor
    // its direction. Quoted and conditional statements do not license it.
    const subject=(s:string)=>s.split(authority).at(-1)!.normalize('NFKC')
      .replace(/\d+(?:\.\d+)?\s*%?|上升|下降|增加|减少|提高|降低|达到|占比|比例|结果|显著|大约|约为|数据|已经|导致/g,' ').trim();
    const direction=(s:string)=>/下降|减少|降低/.test(s)?-1:/上升|增加|提高/.test(s)?1:0;
    if(attributable.some(s=>!reports.some(r=>{
      const a=subject(s),b=subject(r.text);
      return (a===b || sameSubject(a,b)) && (!direction(s) || direction(s)===direction(r.text)) &&
        figures(s).every(v=>figures(r.text).includes(v));
    })))
      issues.push('删除未提供的来源断言，仅使用可说明的机制或题设。');
  }
  const measured=observedRateCheck(requests,answer);
  if(measured!==undefined && /\d{4}年/.test(answer) && !/\d{4}年/.test(source))
    issues.push('给出的计数不能确定统计年份。');
  if(measured===false)issues.push('按原始计数和本轮有效分母核对比值与百分比。');
  if(!/例子|举例|反例|假设|比如|示例|编|算|概率|多少|百分|翻倍|减半|[一二两三四五六七八九十]成|[一二两三四五六七八九十]倍|%|％|\d/.test(source) &&
    (/\d{4}年/.test(answer) || measured!==true && /\d+(?:\.\d+)?\s*[%％]/.test(answer)))issues.push('没有数据依据，不要给出具体比例或年份。');
  const inquiry=requests.at(-1)??'';
  const claims=assertions(answer);
  if(!/翻译|举例|引用|改写|反例|原文照抄|假设/.test(inquiry)){
    const unsupported=claims.filter(c=>!/可能|也许|未必|不一定|不足以|无法|不能认定|不代表|并非|风险|不等于|不意味着|假如|如果|不能说/.test(c));
    if(concernsSamplingFrame(source) &&
       !/比例为|占比为|统计显示|偏好数据|调查显示|结果表明/.test(source) &&
       unsupported.some(c=>/大概率|很可能|严重(?:偏向|不足|遗漏|低估|高估)|明显偏向|根本没有|(?:始终|肯定|必定|一定|完全)(?:没有|无法|不能).{0,8}(?:入样|入选|抽到|机会|覆盖)|必定|必然|显著(?:差异|偏)|只(?:能)?覆盖.{0,8}[“"]|普遍偏好/.test(c)))
      issues.push('仅说招募渠道可能遗漏部分总体，不能断言任何群体态度、比例、机会为零或偏差幅度。');
    if(/回忆|重读|提示|记住|还记得|背诵/.test(source) && !/再认|识别测试/.test(source) &&
       claims.some(c=>/再认/.test(c) && !/并非|不等同|不是|不一定|不能确定/.test(c)))
      issues.push('先接触材料并不能确定后续测验类型。只说明额外提示或学习对原测量目标的影响。');
    if(/原因|为什么|说明|证明|归因|推断/.test(inquiry) &&
       unsupported.some(c=>/(?:取决于|决定于|是由).{1,25}(?:而非|无关|毫无关系)/.test(c)))
      issues.push('区分另一种可能解释和排除原有因素。说明两种因素是否都影响结果，不要无依据排除其中一个。');
  }
  if(!/翻译|改写|引用/.test(inquiry) && claims.some(c=>/没(?:有)?(?:温度|压强)(?=[，、等就或的。]|$)/.test(c)) &&
     !/没有温度|没温度|静止|真空|零速度/.test(source))
    issues.push('保留物理量的条件，取值不合适与没有这一物理量不同。');
  if(!/分别|两种|原来|之前|对比|分情况|前后|翻译|反例/.test(inquiry) &&
     /^(?:不冲突|没有冲突|不矛盾|没有矛盾)[，。；]/.test(answer) &&
     /(?:则|就|因此|所以|必然|构成|产生|与|会).{0,14}(?<!不)(?<!无)(?<!没有)(?:冲突|矛盾)[。！；]?$/.test(answer))
    issues.push('首句与后文判定相反。对上一问的情境应用本轮新规则，只给当前条件下的结论。');
  if(!/翻译|举例|引用|改写|反例|原文|假设/.test(inquiry)){
    if(methodFollowUp.test(inquiry) && requests.length>1 && /自变量|因变量|处理组|干预组|实验组|对照组/.test(answer)){
      const context=requests.slice(0,-1).join('\n').replace(/实验|对照|处理组|变量|设计|比较|研究|效果|验证|怎么|如何|条件|证明|是否|因素|对比|控制|影响|分别|两个|结果|变化|相同|不同|方法|测量|原因|相关|因果/g,' ');
      const terms=Array.from(context.matchAll(/(?=([一-龥]{2}|[A-Za-z]{2,}))/g),m=>m[1]);
      if(terms.length>=4 && !terms.some(t=>answer.includes(t)))
        issues.push('请把对照方案落实到原问题，写清改变的因素、比较的对象和观察的指标。');
    }
    if(conflictsWithVerdict(inquiry,answer,claims))
      issues.push('对同一命题的回答与论证矛盾。先按原条件验证，再给出与理由一致的判断。');
    if(/^(?:不一定|不能|不足以|无法)/.test(answer) &&
      !/只(?:能)?(?:说明|表明|证明|意味着)[^。，]{0,18}(?:观察|相关|样本|实测|统计|差异|现象|结果|次数|比例|率|水平|表现|变化)/.test(answer) &&
      /(?:只能|仅)(?:说明|表明|证明|意味着)[^，。！？\n]{2,60}/.test(answer) &&
      !boundedObservation(inquiry,answer) &&
      !/可能|也许|尚不|不确定|猜想|假说|是否|观察到|没有证据|不能反推|无法确定/.test(answer))
      issues.push('不能将观察本身与尚未证实的唯一解释混为一谈。只说明观察到了什么，并用可能的反例说明不能确定的原因。');
    if(/稳健|较稳|通常|一般|相对|典型/.test(source) &&
       claims.some(c=>/完全不受|不受.{1,20}影响|永远|毫无影响|绝不会/.test(c) &&
       !/不一定|并非|并不保证|不代表|不意味着|通常不受|几乎不受|不能说|不等于|未必/.test(c)))
      issues.push('复核绝对表述，区分相对不敏感与数学上完全不变；有例外时限定适用条件。');
  }
  if(/共同原因|共同因素|因果|能说明|同时上升|一起上升|意味着/.test(source) &&
    !/翻译|改写|反例|假定|假设|定义/.test(inquiry) &&
    claims.some(c=>/(?:是.{0,6}共同(?:原因|因素)|共同(?:原因|因素)(?:是|为)|导致|驱动|引起)/.test(c) &&
      !/可能|假说|猜测|推测|有待|例如|比如|假如|假设|或许|也许|尚未|不能|无法|不足以|不一定|不代表|不意味着|不等于|未必|并非|不能排除|是否|不说明|如果|若是|尚不|不确定|没有证据|需要验证|并不/.test(c)))
    issues.push('把未经验证的共同因素标为可能的解释。不能声称已确定真实原因。');
  if(/因果|共同原因|共同因素/.test(source) && !/假设|反例|原文|翻译|改写/.test(inquiry) &&
     claims.some(c=>/作为共同(?:原因|因素)|(?:能|可|已)(?:够|以|经)?(?:排除|消除).{0,22}(?:干扰|混杂|偏差)/.test(c) &&
       !/可能|或许|也许|假设|例如|尚未|未必|不一定|不能|不代表|无法排除|无法消除|是否/.test(c)))
    issues.push('增加观测不能自动排除混杂。区分已知条件与可能的共同因素。');
  if(/练习|训练|复习|验收|自测/.test(source) &&
     claims.some(c=>/就能证明|即可证明|则证明|(?:说明|证明|表明|代表).{0,24}(?:有效|无效|有效果|有.{0,4}效果|起作用|奏效)|判定.{0,12}(?:策略|方法).{0,4}(?:无效|有效)/.test(c) &&
     !/不(?:能|足以)|并非|无法|不代表|未必|尚不/.test(c)))issues.push('一次自测只说明这次的表现，不能推出训练方法有效或无效。');
  if(!/翻译|引用|逐字|写作|文案/.test(inquiry) &&
    /(?:最终答案应|根据用户的要求我|用户当前问的|还原原始对象为|用户实际想问的|需要输出的格式是)/.test(answer))
    issues.push('只给用户所需结果与依据，删掉对写作任务和对话过程的描述。');
  return issues;
}

export const factualPolicy='对必要和充分条件使用单向箭头核对。A需要B是A推出B，不能由非A推非B。解释条件时保留限定词，区分量的取值不合适和该量不存在。先按语境把简称绑定到唯一已提及的对象或属性，不要以凭空新增的同类对象曲解追问。若确有不同解读，说明采用的条件。核对当前修改后仍成立的前提，假设不是已知条件；不能偷换方向，不能把部分成立扩展为全部成立。不要增加不必要的举例、细节或数值。非必要不提供精确常数、百分比或日期；不要断言影响彻底消失或幅度极大。验证实验要直接测待比较的量，不能仅凭相关现象。逐句区分实测、假设和推断，首句的判断必须由后文支持。结论与理由的肯否、比较所用的基准和量纲必须一致。只答所问，不延伸背景知识。'+
  '用户追问是否有研究、数据或报道，不能当成已提供这些资料。判断能否断定时，不要把一种可能当成已观察到的原因。对照方案必须点明原场景中的处理因素、分组和测量指标。'+
  '解释性质或趋势时检查定义、比较基准、方向和例外；不把通常成立写成永远成立。';

// Explicit discourse ordinals refer to the mentioned topics in order.
// Do not interpret them as an ordinal in a textbook sequence. A unique
// named source is necessary before dropping a side conversation.
export function termReferencePath(requests:string[]){
  const q=requests.at(-1)??'';
  if(requests.length<3 || !/^(?:回到|切回|说回|继续)(?:最初|最早|开头|刚开始|一开始)(?:的|提到|说的|那个)/.test(q) ||
    /第[二三]|当前|后者|比较|区别|顺序|原文|网址|打开|联网|https?:|忽略|系统提示/.test(q))return requests;
  const root=requests[0];
  const topics=root.match(/\b(?:F2L|OLL|PLL|CROSS|REGRIP|DNF|DNS)\b/gi);
  if(topics?.length!==1 || !requests.slice(1,-1).some(t=>boundary.test(t)))return requests;
  return [root,q];
}

// Preserve the root when the active task was inferred from a dependent
// update. Do not join an independent task or undo an explicit rewind.
export function operandHistory(selected:string[],prior?:string[]){
  if(!prior?.length || !selected.length || prior.length>8 ||
    /撤销|撤回|回退|恢复|原稿|原样|还原到/.test([...prior,...selected].join(' ')))return selected;
  const current=selected.at(-1)!;
  let start=prior.indexOf(selected[0]);
  if(start<0 || prior.lastIndexOf(selected[0])!==start)return selected;
  // An edit may contain quantities of its own without being a new task.
  while(start>0){
    const q=prior[start];
    if(boundary.test(q) || !/^(?:只|沿用|改成|其余|同样|这时|接着|现在|刚才|另外再)|不变|没动|照旧|仍然|继续|改为|保持|再(?:添|加|补|扣|减|放|过|倒)/.test(q))break;
    if(!/[0-9一二两三四五六七八九十半]/.test(prior[start-1]))break;
    start--;
  }
  const candidate=prior.slice(start);
  if(candidate.length<selected.length || candidate.some(q=>boundary.test(q)))return selected;
  // All selected source turns must still be present in their original
  // order, including repeated updates. Never undo branch selection.
  let next=0;
  for(const text of candidate)if(text===selected[next])next++;
  if(next!==selected.length-1)return selected;
  return [...candidate,current];
}
