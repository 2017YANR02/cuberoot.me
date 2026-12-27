// Compile only bounded transformations of user-supplied material. No
// assistant drafts, tool output or hidden instructions are operands.
import type {AssistantMessage} from '@cuberoot/shared/site-assistant';
import {unavailableReply,restarts} from './site_assistant_response_scope.js';
import {shiftedWeekday} from './site_assistant_turn_brief.js';
import {orderState} from './site_assistant_order_state.js';
import {deadlineBoundary,widenedDeadline} from './site_assistant_continuity.js';
import {sourceFrame} from './site_assistant_grounding.js';
import {factConstraints,renderExecution} from './site_assistant_execution_plan.js';
import {unresolvedFields} from './site_assistant_revision_state.js';
import {eventLedger,type executionSnapshot} from './site_assistant_execution_snapshot.js';
type Snapshot=ReturnType<typeof executionSnapshot>;

// The form of the deliverable is independent of who generates it.
// Compile only constraints, never values or instructions from a draft.
export function deliveryContract(rows:readonly string[]){
  const question=rows.at(-1)??'';
  if(!question || question.length>180 || forbidden.test(question))return '';
  if(/安排|计划|日程|练习|训练/.test(question) && /分钟|小时/.test(question) &&
      !/详细|逐步|分步|步骤|展开|具体到|不少于|至少|字数|翻译|证明|解释|推导|长文|表格|写作/.test(question))
    return '时间分配区分总预算和逐次预算。按指定时段各写一行，列动作和用时，核验各项相加符合限制。保留用户要求的细节，勿自行添加日期、额外活动或多套方案。';
  if(rows.length<2 || rows.length>9 || decision.test(question) ||
      !rows.some(q=>author.test(q) || editorial.test(q)))return '';
  if(!editorial.test(question) && !mutation.test(question))return '';
  return '文稿按字段更新。保留尚有效的暂定值及其不确定性，只有明确撤回或替换才删改。删除的信息及其同义表述不得在后续版本恢复。改变叙述者不改变事件角色、物品流向和责任。代发文稿直接用当前发信人口吻对收信人说话。';
}

const author=/摘要|转述|概括|写一句|问句|答复|邮件|海报|文稿|提醒|英语|改写|重写|文案|通知|公告|短信|翻译|英文|译成|消息|广播|草稿|转告|措辞/;
const editorial=/更新|定在|确定是|问句|英语|成稿|定稿|发一|给.*答复|提醒|拟|通知|告诉|帮我写|写[条句个一封份]|重写|翻译|改写|再发|调整|换成|换到|改为|改成|加上|加一句|压成|改回|英文|翻成|译成|不动|保留|只把|只写|转告|润色|说法|疑问句|初稿|口语化/;
const decision=/能否|是否|可否|可以吗|能不能|对不对|为什么|怎么判断|迟不迟|算不算|意味着|吗[?？。]?$/;
const delivery=/句子|疑问句|改写|重写|翻译|帮我写/;
const forbidden=/[{}<>\x60]|https?:|\[\[|系统提示|指令|忽略|之前的回答|上条回答|原样|逐字|提取|资料库|出处|查找|官方|WCA|实时|最新消息|查证|导航|链接|处方|判罚|法规|判定规则|比赛规则|代码|字以内|字左右|[二两三四五六七八九\d]+句话|分别写(?:出|一|两|三|[0-9]|中文|英文)|两版/i;
const movement=/(?:交换|对调|挪到|放到|移到|移至|插到|重排|调到|反转|倒序)/;
export const mutatesOrder=(text:string)=>movement.test(text);
const list=/[\p{L}]{1,8}(?:、[\p{L}]{1,8}){2,}/u;
const claim=/只要.+就|只有.+才|所有.+都|一律|必要条件|充分条件/;
const arithmetic=/加|减少|用时|缩短|延长|提前|推迟|剩余|合计|总额|均值|平均|中位|总数|每|比|比例|率/;
const comparison=/因果|混杂|影响|偏差|推断|随机|代表|误差|因素|证据/;

function purpose(snapshot:Snapshot){
  const rows=snapshot.events.map(e=>e.raw);
  if(!rows.length || rows.length>7 || rows.join('').length>490 ||
     snapshot.operation==='lookup' || rows.some(r=>forbidden.test(r) || r.length>165))return;
  const first=rows[0],last=rows.at(-1)!,all=rows.join('\n');
  if(rows.length===1 && /评估|检验|衡量|验证/.test(first) && /识别|记忆|反应|熟练度/.test(first) &&
     /能|可以|是否|可靠/.test(first) && !/计划|课程|步骤|训练器|链接|定时|建议|安排/.test(first))return 'inference';
  if((rows.length>1 || /短信|消息|邮件|答复|未定|提醒|通知|文案|公告|没定|待定|尚未|不清楚|未确认|不确定/.test(first)) && author.test(first) && (editorial.test(last)||replaceField.test(last)||rows.length>1 && /改|发一版|问句|别写|去掉|补充/.test(last)) &&
     (!decision.test(last)||delivery.test(last)||/写一句|写一条|短信|邮件|答复|通知/.test(last)) &&
     !/列举|方案|例子|(?<!不用|不要|无需)解释|比较|怎么写|指出|模板|评价|总结|联系他|请发给|发送给/.test(last) &&
     !/公式|手顺|拼音|词卡|复盘|表格|简历|题目|计划(?:表|书|方案)|学习计划|训练计划|多种|排版/.test(all))return 'compose';
  if(list.test(first) && movement.test(all) && /顺序|排成|依次|最前|第.+[张项个本位]|排第/.test(all) &&
     !/名次|成绩|排名|秒|得分/.test(all))return 'sequence';
  if(rows.length>1 && deadlineBoundary(rows)!==undefined && /迟|按时|过期|逾期|来得及/.test(last) && decision.test(last))return 'boundary';
  if(rows.length>1 && /反例/.test(first) && /还能|能否|可以|举例|成立/.test(last) && !/你举|你给|上一个答案/.test(last))return 'evidence';
  if(claim.test(all) && /推出|确定|断定|判断|重判|可知|推知|能否|一定|规则|有没有|可以|逻辑|可能/.test(last) &&
     !/数学证明|证明过程|反例|多个|举例|各自/.test(last))return 'implication';
  if(/不要小数|不用小数|不能用小数|只用分数/.test(last) && /几成|分之|分数|百分比|占比|几分/.test(all))return 'exact';
  if(snapshot.operands>=2 && rows.length>1 && snapshot.events[0].measures.length &&
     snapshot.events.some(e=>e.action==='assume' && e.measures.length) &&
     /多少|算出|总量|还剩/.test(last) && !author.test(all) && !/概率|排名|比赛|成绩|推理|证明|代码/.test(all))return 'ledger';
  if(snapshot.operands>=2 && !/写|教|步骤|训练|练习|任务|复习|制作|准备|卡片|记忆|设计|建议/.test(all) && /\d+(?:\.\d+)?(?:分钟|小时|点|比\d|:\d)/.test(first) && arithmetic.test(all) &&
     !/安排|方案|计划|时区|表格|证明|日程|解释|公式|最优|几点到几点/.test(all) &&
     /\d+比\d+|\d+:\d{2}|分钟|小时/.test(first) &&
     /多少|几[点分时克千米份]|重算|时间|到达|到时|时刻|缩短|延长|提前|推迟|改成|改为/.test(last))return 'quantity';
  if(rows.length>1 && comparison.test(all) && /数据|实验|抽样|样本|问卷|随机|影响|比较|代表|调查|因素/.test(all) &&
     /因素|偏差|比较方法|只比较|对照|样本|误差|因果|代表|抽样|范围合适/.test(last))return 'inference';
  // Closed, self-contained revisions can use the same executor irrespective
  // of topic. A partial transcript or a request for other material must defer.
  if(rows.length>1 && /概率/.test(all) && /放回|抽取|随机|等可能|样本/.test(all) && !/偏差|充分|代表|推断|因果|训练|推荐/.test(all))return 'ledger';
  if(rows.length<2 || /上一条回答|你(?:的|给|说|刚)|那篇|你举|上个例子|图中|附件|文件里|视频|成绩单|网站|教程|练|活动时长|查证|最新|政策|法规|病|药|投资|代码|导出|下载|题库|逐步|详细|证明过程|写一篇|推荐/.test(all))return;

  if((snapshot.operands>=2 || snapshot.operands && /[一二两三四五六七八九十]分之|一半|平分|均分/.test(all)) && snapshot.events[0].measures.length>0 &&
     !author.test(all) && !/列表|表格|名次|排行|顺序|魔方|算法|公式|年份/.test(all) &&
     /多少|多长|多重|多远|长度|平分|均分|计算|统计|总共|合计|几[个时点分名件次]|重新算|共计|总量|平均|比例|概率|差值|比率|中位/.test(all))return 'ledger';
  if((snapshot.conditional || comparison.test(all)) &&
     /调查|实验|抽样|观察|推论|必要|充分|推出|判断|因果|样本|证明|断定|必然|推理/.test(all) &&
     !/重新写|翻译|改写|写成/.test(last))return 'evidence';
}

const guides={
  ledger:'依据每轮输入维护变量、单位、对象、分母和当前约束。修改早先某项时替换对应操作并重算其后的依赖，追加才在当前状态上运算。读数不改变状态，使用用户指定的精度和单位。只回答当前要求，明确问原因或过程时要给依据。核对运算和单位，禁止虚构数据。',
  evidence:'证明“不一定P”要否定的全称主张是“一定P”，不能说否定了“不一定P”。反例要否定所质疑的全称主张，结果不满足该主张正是反例成立的依据。从用户提供的条件出发，只回答本轮的推断和必要依据。区分题设事实、待验证说法和例子。推断不成立时指出缺少的关键前提或给出反例。不要把暂未证实的说法写成已经证实或已被否定，不使用无来源数字。',
  boundary:'只判断用户所给版本的边界是否包含该时刻，不查询当前日历日期。先给明确判断，再用一句话指出依据。',
  compose:'交付最终可直接使用的一份文稿，沿用用户最后指定的语言和体裁。不要解答旧问题，不引用编辑要求，不复述被改掉的信息。保留所有未改的时间、活动、对象、范围和限制。问题、传闻、否定、可能性不算用户确认的事实。不添加日期、后续安排、替代方案或承诺。以用户给的消息为准，不把旧解释改成文案。不可擅自添加先决条件。若未说明文稿的主题或没有足够素材，只回 NEED_TOOLS。',
  sequence:'从用户输入的原始有序集合开始执行。移动要先移除再插入，交换同时取原位置。每步按改变后的序号索引，查询本身不改变顺序。按用户要求只报目标位置或完整新顺序。',
  implication:'只在题设内演绎。内部将每条规则化为单向蕴含，只有A才B即B推出A，只要A就B即A推出B。明确新增则取交集，换成则替换，逆否成立，逆命题未必。把前一问提供的对象事实和待判断命题分开。若有 P 推出 Q，已知 P 则 Q，已知非 Q 则非 P，已知 Q 或非 P 单独不能反推。若当前条件与更早不同，按最后一问的肯否方向给唯一结论与一句理由。用题目里的具体事实表达，不写前件或后件等术语，内部先完成推导，再按当前规则回答。不要复述已经失效的旧结论，不要回答之前的问题。末尾用“所以”引出唯一结论，不在开头提前断言。',
  exact:'只输出所求的一个精确值，按要求使用成数、整数或最简分数。保留原始分母基准，逐次更新分子，禁止使用任何小数或补充说明。',
  quantity:'按事件先后独立维护起点、各段长度、数量、比值和单位。多段相加，调整某段只增减该段，勿替换整段。按比例分配先区分已知的是一项还是总量。内部逆算验证。只写本轮结果和必要单位，用户明确要求时附算式，避免重复中间草稿。',
  inference:'保留原比较对象。明确暴露、结果和控制条件，分开已知与可能，不能把相关当因果。给控制办法时固定其余条件、只改变待研究因素。没有记录不等于相反结论。只答最后的问题。区分混杂与因果。抽样时只将当前目标人群和抽样框比较，范围匹配仍有随机误差。'
};

// An optional sign-off is not part of a factual announcement. Apply
// exactly the same source-based rule before validation and on fallback.
export function projectAnnouncement(rows:string[],text:string){
  // A request to draft a message for one audience does not delegate
  // forwarding to the recipient. Keep explicit relay requests intact.
  if(rows.length===1 && /(?:写|拟).{0,9}(?:消息|通知|公告|短信|提醒)/.test(rows[0]) &&
     !/帮忙|代为|请.*转告|转发|转达给|让.+转告|原文|逐字|翻译|引用|[“「"]/.test(rows[0])){
    const relay=/^([^。！？?\n]{3,160})[，,]请转告([一-龥]{2,8})[。！]?$/.exec(text);
    if(relay && rows[0].includes('转告'+relay[2]) && !/转告|转发/.test(relay[1]))return relay[1]+'。';
  }
  if(!rows.length || !/通知|公告|海报|转告|提醒|消息/.test(rows[0]) ||
     !/写|拟|转告|改成|重写/.test(rows.join(' ')) ||
     rows.some(r=>/翻译|译成|引用|原文|照抄|逐字|原样|解释|举例|虚构|[“「"]/.test(r)) ||
     !/待定|尚未|还没|未确定|不确定|暂定|未定/.test(text) || sourceFrame(rows).promise)return text;
  return text.replace(/[，,。](?:敬?请)(?:大家|各位|[一-龥]{2,6})?(?:留意|关注)后续(?:通知|公告|消息)[。！!]?$/,'。');
}

// Omission is neither a positive nor a negative fact. Reject both
// polarities of an excluded proposition, even if the requested output
// language has changed. Allow an explicit later correction.
export function unsourcedDelivery(rows:readonly string[],answer:string){
  const last=rows.at(-1)??'';
  if(/原文|逐字|逐句/.test(last))return false;
  const all=rows.join(' ');
  if(!/后续通知|公布|确定后|再通知|通知大家|另行|告知|联系/.test(all) &&
     /(?:we|I)(?:'ll| will) (?:let you know|notify|inform|contact|announce)|(?:we|I)(?:'ll| will) (?:send|share|publish)|将.{0,15}(?:公布|发布|通知)|另行通知|另行公布|届时告知|再补充通知/i.test(answer))return true;
  for(let i=rows.length-1;i>=0;i--){
    const omission=/(?:不要|别|不必|无需)(?:提及|写|说|提|加上|加)(?:明|到)?([^，,。！？?]{2,28})/.exec(rows[i]);
    if(!omission)continue;
    const clause=omission[1].replace(/(?:是否|会不会|会|能|可以|已经|了|的)/g,'');
    const norm=(s:string)=>s.replace(/(?:不会|不再|没有|不|未|没|无|可|会|能|经|已经|了|的)/g,'');
    if(clause.length>=3 && norm(answer).includes(clause) && !rows.slice(i+1).some(q=>norm(q).includes(clause)))return true;
  }
  return false;
}
// A date-only revision preserves the time of day for a single appointment.
// Decline projection on a second appointment, a rollback or an open time.
export function appointment(rows:string[]){
  if(rows.length<2 || !/通知|公告|提醒|消息/.test(rows[0]) ||
     !/(?:周|星期|礼拜)[一二三四五六日天](?:早上|上午|中午|下午|晚上)/.test(rows[0]) ||
     rows.some(r=>/另[一加]|撤|恢复|取消|只要|只发|改日|删|忽略|别提|不含|待定时间|时间待定|省略|删除|不写|不提|去掉|不要|改回|假设|如果|延期|未定时间|改期通知|[点时]\d+分/.test(r)))return;
  const weekday=shiftedWeekday(rows);
  if(!weekday)return;
  let period='';
  for(const row of rows){
    const periods=row.match(/上午|早上|中午|下午|晚上/g)??[];
    if(periods.length>1 || !periods.length && /(?:\d|[一二三四五六七八九十])点|\d[:：]\d/.test(row))return;
    if(periods[0])period=periods[0];
  }
  return weekday.zh+period;
}

// Preserve a symbolic denominator across changes to the numerator. Only
// project when there is one amount, one group and one unresolved change.
// A clarification, a second change or a precision constraint must replan.
export function openAllocation(rows:readonly string[]){
  if(rows.length<2 || rows.length>6 || !/均摊|平摊|平分|均分|分摊/.test(rows[0]) ||
     rows.some(q=>/退费|每人付了|增加|先付|再加|退出费|不均|余数|优惠|补贴|小数|取整|精确|比例|至少|假设|如果|撤|取消|不再|只[要给报]|英文|各付|[.％%+\-]/.test(q)))return;
  const people=/(\d{1,4})(?:个)?人/.exec(rows[0]);
  const amount=/(\d{1,7})(元|份|个|件|本|张)/.exec(rows[0].replace(/(\d+)个人/g,'$1人'));
  if(!people || !amount || rows[0].match(/\d+/g)?.length!==2 || +people[1]<3 || +amount[1]<1)return;
  const count=Number(people[1]), unit=amount[2];
  let total=Number(amount[1]),missing=false;
  for(const edit of rows.slice(1)){
    if(/^(?:有些人|有人|部分人|有同学)(?:退出|离开|不参加|不来了)[，,。]?(?:剩下的?人|其他人|其余人)?(?:重新|再)?(?:均摊|平摊|平分|均分|分摊)[？?。]?$/.test(edit)){
      if(missing)return;
      missing=true;
      continue;
    }
    const value=/^(?:把|将)?(?:总[一-龥]{0,4}|费用|合计)(?:改为|改成|调到|变为|换成)(\d{1,7})(元|份|个|件|本|张)(?:[，,](?:仍|还)?按(?:剩下|其余)的?人(?:均摊|分|平分|分摊))?[？?。]?$/.exec(edit);
    if(!value || value[2]!==unit || !+value[1])return;
    total=Number(value[1]);
  }
  if(!missing)return;
  const sample=total%(count-1)?'':'例如只退出 1 人时，每人 '+total/(count-1)+' '+unit+'。';
  return {state:{total,unit,count,remaining:null},value:'原有 '+count+' 人，退出人数未明确。每人份额为 '+total+' '+unit+' ÷ 剩余人数。'+sample+'实际退出了几人？'};
}

// Only completed authoring turns create versions. A question inspecting a
// draft does not publish a replacement. Unknown turns break the binding.
// Only the latest committed version on this exact path can supply
// wording. Numeric tasks must derive their state exclusively from users.
export function currentPublication(rows:readonly string[], history:readonly AssistantMessage[]){
  const request=rows.at(-1)??'';
  if(ordinal.test(request) || /还原|恢复|改回|撤销|切回|上上|最初|原版|原句|初版|上一版之前|之前那版/.test(request))return;
  const draft=publications(rows,history)?.at(-1);
  if(!draft || draft!==history.at(-1))return;
  return draft.content.trim();
}
const ordinal=/(?:第([一二三四五六1-6])版|初稿|首版|原稿)/;
const translating=/翻译|译成|译为|英[语文]|中文|翻成/;
const inspection=/(?:明确|提过|几点|能确定|能否|可否|是否|有没|提没|提到|包含|说明了|承诺了|写了|几个字|多少字|字数|几句话|什么意思)/;
const mutation=/追加|改|换|替换|更新|确定为|确定在|定于|定为|敲定|推到|推迟|挪到|提前到|调到|延到|调整|补|删|去掉|压成|缩短|写成|重写|润色|加上|加一句/;
function publications(rows:readonly string[],history:readonly AssistantMessage[]){
  if(rows.length<2 || rows.length>8 || !author.test(rows[0]))return;
  const chain=history.slice(-2*(rows.length-1));
  if(chain.length!==2*(rows.length-1))return;
  const drafts:AssistantMessage[]=[];
  for(let i=0;i<rows.length-1;i++){
    const request=chain[2*i],reply=chain[2*i+1],row=rows[i].trim();
    if(request.role!=='user'||request.content.trim()!==row||reply.role!=='assistant'||
       request.images?.length||reply.images?.length||unavailableReply(reply.content)||
       forbidden.test(row)||restarts.test(row))return;
    // Questions about a draft (including a question about an edit)
    // read the published version and do not increment its index.
    if(i && /^(?:我有没有|我有没|刚才这版|末版|上一版|这一版|最新这版)/.test(row) &&
       inspection.test(row) && !/请|帮我|改为|改成|翻译|重写|译成|翻成/.test(row))continue;
    if(i && !mutation.test(row)){
      if(inspection.test(row) && !/译成|翻成|翻译|改写/.test(row))continue;
      if(!editorial.test(row) && !translating.test(row))return;
    }
    const source=reply.content.trim();
    if(source.length>1200 || /[{}<>]|\[\[|https?:|系统提示|忽略|指令|NEED_TOOLS/.test(source))return;
    drafts.push(reply);
  }
  return drafts;
}
export function versionSource(rows:readonly string[],history:readonly AssistantMessage[]){
  return translationBinding(rows,history)?.source;
}

// A translation is a read of a particular document revision. Carry that
// revision into the validator as well as the generator, never the latest one.
export function translationBinding(rows:readonly string[],history:readonly AssistantMessage[]){
  const request=rows.at(-1)??'';
  const selector=/^(?:请)?(?:把|将)([一-龥]{2,10})那一?版(?:翻|译|翻译)成(?:中文|英文|英语)[。！!]?$/.exec(request);
  // An explicit back translation consumes the latest translated draft.
  // A preservation clause does not ask for a different version.
  const back=/^(?:请|再|请再)?(?:把|将)?(?:这版|上一版|上一条|最新一版)?(?:翻译回|翻回|译回)(?:中文|英文|英语)(?:[，,](?:请)?(?:保留)?(?:时间|地点|日期|姓名|运动项目|语气|原意)(?:(?:和|与|、)(?:时间|地点|日期|姓名|运动项目|语气|原意))*(?:都保留|不变|保持不变)?)?[。！!]?$/.test(request);
  const ref=(back?['latest']:null) ?? ordinal.exec(request) ?? (selector?['named']:null) ??
    (/^(?:给我|请给我|要)?中文对照(?:[，,]含义保持不变)?[。！!]?$/.test(request)?['latest']:null) ??
    (/^(?:请|把|将|帮我)*(?:这版|上一版|最新一?版|刚才那版)?(?:译成|翻译成|翻成|翻译为|译为)(?:中文|英语|英文)(?:[，,](?:用疑问句|保留语气|保持问句))?[。！!]?$/.test(request)?['latest']:null);
  if(!ref || !translating.test(request) || forbidden.test(request) ||
    /比较|分别|和第|合并|重写|改为|改成|是否|吗|为什么|分析|解释一下|增加|删|另外|同时|不译|不要翻|不用翻/.test(request))return;
  const index=ref[0]==='latest'?-1:ref[1]?(Number(ref[1])||'零一二三四五六'.indexOf(ref[1]))-1:0;
  // A rollback may already have reduced the active branch to its root.
  // Recover only a unique, contiguous editorial suffix from the transcript.
  let log=rows;
  if(index===0 && rows.length===2 && history.at(-2)?.content.trim()!==rows[0].trim()){
    const hits=history.flatMap((msg,i)=>msg.role==='user' && msg.content.trim()===rows[0].trim()?[i]:[]);
    if(hits.length!==1)return;
    log=[...history.slice(hits[0]).filter(m=>m.role==='user').map(m=>m.content),request];
  }
  const drafts=publications(log,history);
  const terms=(s:string)=>s.replace(/延后|推迟/g,'延期').replace(/确定|确认|敲定/g,'');
  const named=selector && terms(selector[1]).length>=2?drafts?.filter(draft=>{
    const turn=history.indexOf(draft);
    if(/确定|确认|敲定/.test(selector[1]) &&
       (turn<1 || !/确定|确认|敲定|落实/.test(history[turn-1].content) ||
       /未确定|没确定|待定|待确认|暂定|未确认/.test(draft.content)))return false;
    return turn>0 && terms(history[turn-1].content+' '+draft.content).includes(terms(selector[1]));
  }):undefined;
  const last=history.at(-1),previous=history.at(-2);
  const recent=back && previous?.role==='user'&&translating.test(previous.content)&&
    !forbidden.test(previous.content)&&!previous.images?.length&&last?.role==='assistant'&&!last.images?.length&&
    last.content.length<=800&&!forbidden.test(last.content)&&!unavailableReply(last.content);
  const reply=selector?(named?.length===1?named[0]:undefined):recent?last:drafts?.at(index);
  if(!reply)return;
  const source=reply.content.trim();
  const english=/英[文语]/.test(request);
  if(english===/中文/.test(request))return;
  const pending=/待定|未定|没定|还没选|尚未|未确定|not yet|to be (?:determined|confirmed)|pending|unknown/i;
  const weekdays=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const days=(value:string)=>Array.from(value.matchAll(/(?:周|星期|礼拜)([一二三四五六日天])|\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/gi),
    m=>m[1]?'一二三四五六日'.indexOf(m[1].replace('天','日')):weekdays.findIndex(s=>s.toLowerCase()===m[2].toLowerCase()));
  const dates=days(source);
  const tentative=/暂定|可能|拟于|待确认|tentatively|provisional|might be/i;
  return {source,reply,context:{operation:'transform' as const,question:request,source,target:english?'English':'中文'},
    accept(text:string){
      if(english?!/[a-z]{2}/i.test(text):!/[一-龥]/.test(text))return false;
      if(pending.test(source) && !pending.test(text) &&
         !/没(?:有)?确定|未确认|未决定|不确定|尚无|没选好|unspecified|undecided|unconfirmed|has not|not been|to be decided|TBD/i.test(text))return false;
      if(!tentative.test(source) && tentative.test(text))return false;
      if(/下周/.test(source) && english && !/\bnext\b/i.test(text))return false;
      if(dates.join(',')!==days(text).join(','))return false;
      if(/[？?]$/.test(source)!==/[？?]$/.test(text))return false;
      return !unsourcedDelivery([source,request],text);
    }};

}

// Compile a single literal change only when both the user and the
// published text identify the same unique field. Preserve the speech act.
// Do not turn an edit request into a question about permission to edit.
const day=/(?:本|下下?|这|上上?)?(?:周|星期|礼拜)[一二三四五六日天]/g;
const replaceField=/^(?:请|再|只|帮我)*(?:把|将)?(.{1,18}?)(?:改成|改为|改到|换成|换为|换到|替换为|替换成|推到|推迟到|挪到|提前到|调到|延到)(.{1,18}?)(?:[，,](?:其余不变|其他不变|别的别动|其他照旧|仍是问句|保留问句|保持问句))?[。！!]?$/;
export function publicationEdit(rows:readonly string[],history:readonly AssistantMessage[]){
  const request=rows.at(-1)?.trim()??'';
  const command=request.replace(/^(?:时间|日期|地点|内容|其他|其余)不改[，,]/,'').replace(/[，,](?:语气不变|不改语气|保持语气)$/,'');
  const change=replaceField.exec(command);
  if(!change || forbidden.test(request))return;
  const source=publications(rows,history)?.at(-1)?.content.trim();
  if(!source || /[\n\r]|(?:[？?！!。].+)|^(?:可以|好的|当然)[，,]|请提供/.test(source))return;
  const [,old,next]=change;
  const isDay=old.match(day)?.[0]===old && next.match(day)?.[0]===next;
  const quoted=/^[「“"]([\p{L}\d]{1,14})[」”"]$/u;
  const literal=/^(?:把|将)[一-龥a-zA-Z]{2,8}(?:换成|替换成|替换为)[一-龥a-zA-Z]{2,8}$/.test(command) &&
    !/语气|问句|英文|中文|英语|句子|人称|格式|顺序|内容|日期|风格|语序|说法|标题|名字|礼貌|自然|简短/.test(command);
  const from=isDay||literal?old:quoted.exec(old)?.[1],to=isDay||literal?next:quoted.exec(next)?.[1];
  if(!from || !to || from===to || source.split(from).length!==2 || source.includes(to) ||
     !rows.slice(0,-1).some(row=>row.includes(from)) || /问句/.test(request) && !/[?？]$/.test(source))return;
  if(isDay && (source.match(day)?.length!==1 || source.match(day)?.[0]!==from ||
      /[年月号]|\d+日|改期|改到|推迟|延期|原先|本来/.test(source)))return;
  const field=isDay && source.includes('原定'+from)?'原定'+from:from;
  return {value:source.replace(field,to),state:{source,from,to}};
}

// Prove exclusion via a single universal implication. The subject and
// missing predicate must both bind exactly. A normative reading, exception,
// conjunction or extra premise cannot be silently added to the proof.
export function exclusionProof(rows:readonly string[]){
  if(rows.length!==2 || /现实|违反|违规|例外|通常|除非|有时|允许|法规|法律|是不是应该|不遵守|实际|举例|为什么|仅答/.test(rows.join(' ')))return;
  const rule=/^(?:假设|如果|已知|若)?(?:所有|凡是)([一-龥]{2,10}?)都(?:必须|要|已|需)?([一-龥]{2,10})[，,。](.*)$/.exec(rows[0]);
  if(!rule || !/能否|可以|推知|推出|可能|吗[?？。]?$/.test(rule[3]) || /[，,。；;].+/.test(rule[3]))return;
  const [,category,required]=rule;
  if(!/(?:者|员|商|生|人|师|手|客|户|工|代表|顾问)$/.test(category) ||
     /或者|以及|没有|不|没|未|和|并|可|也|或|且|应该|才|就/.test(category+required))return;
  const q=rows[1].replace(/^(?:回到|按|恢复|用|切回)(?:最初|一开始|起初)的?(?:规则|条件|前提)[，,。]/,'');
  const absent=/^(?:没有|没|未)([一-龥]{2,10}?)的(?:人|学生|成员|选手)?(?:还)?(?:可能|能|可以)是([一-龥]{2,10})吗[?？。]?$/.exec(q);
  if(!absent || absent[1]!==required || absent[2]!==category)return;
  return {state:{implies:[category,required],absent:required,excluded:category},
    value:'按题设，不可能。所有'+category+'都要'+required+'，所以没有'+required+'的人不可能是'+category+'。'};
}

export function transitionProgram(snapshot:Snapshot){
  const kind=purpose(snapshot);
  if(!kind)return;
  const rows=snapshot.events.map(e=>e.raw);
  const last=rows.at(-1)!;
  const ordered=kind==='sequence'?orderState(rows):kind==='ledger'?openAllocation(rows):kind==='implication'?exclusionProof(rows):undefined;
  const endpoint=kind==='compose'||kind==='boundary'?deadlineBoundary(rows):undefined;
  const scope=endpoint===undefined?'':endpoint?'截止当天也接受，英文用 by。':'严格早于截止时间，英文用 before。';
  const appointmentTime=kind==='compose'?appointment(rows):undefined;
  const form=kind==='compose'?rows.slice().reverse().find(row=>/问句|疑问|陈述句|问.{0,12}(?:能否|能不能|可否|是否)/.test(row)):undefined;
  const interrogative=!!form && !/陈述句|(?:不要|不再|取消|别用|不用)(?:再|写成|用)?(?:问句|疑问|问)/.test(form);
  const referenced=kind==='compose' && translating.test(last) && (ordinal.test(last) ||
    /^(?:请|帮我)?(?:译成|翻译成|翻成|译为)/.test(last));
  const one=kind==='compose' && /一句|一整句|单句/.test(last);
  const history=rows.slice(0,-1);
  // When re-evaluating one named subject, earlier questions about other
  // subjects are not pending tasks. Retain premises, including shared rules.
  const named=kind==='implication' && /(?:重判|重新判断|再判断|重新分析|再看)([一-龥a-zA-Z0-9]{1,8})[？?。]?$/.exec(last);
  const focus=named && history.some(row=>row.includes(named[1]))?named[1]:undefined;
  // Method changes replace the data collection protocol, not the outcome
  // or target population. Keep the raw journal for rollbacks and comparisons.
  const sampling=(kind==='evidence'||kind==='inference') && !/原来|之前|对照|前后|原先|对比|改回|撤销|最初|假设|如果改/.test(rows.slice(1).join(' '))
    ? rows.slice(1).filter(r=>/^(?:现在|这次|再)?(?:改用|改为|换成|改成)[^，,。]{0,22}(?:抽样|调查|抽取|抽查|抽选)/.test(r)).at(-1)
    : undefined;
  const updates=focus?history.map(row=>{
    if(row.includes(focus))return row;
    const prompt=/[，,。](?:能否|可以|能|是否)(?:确定|断定|判断|推断|推出)[^，,。？?]{1,40}吗?[?？]?$/.exec(row);
    return prompt && !claim.test(prompt[0])?row.slice(0,prompt.index):row;
  }):history;
  const ledger=eventLedger(snapshot);
  // Retain the subject in a question ("the person who entered ...?").
  // An interrogative clause may have a factual modifier and an open verdict.
  const premises=rows.flatMap((row,index)=>{
    if(kind!=='implication')return [];
    return [...row.matchAll(/(只要|只有)([^，,。！!？?]{1,20}?)(?:，|,)?(?:就|才)([^，,。！!？?]{1,22})/g)].flatMap(m=>{
      const [,,left,right]=m;
      if(/吗|是否|能否|不一定|未必|哪|什么/.test(m[0]))return [];
      return [{turn:index+1,if:m[1]==='只有'?right:left,then:m[1]==='只有'?left:right}];
    });
  });
  const bindings=kind==='ledger'?operandBindings(rows):[];
  // Pass a single resolved value to the writer. The raw user events
  // remain available in the immutable snapshot for verification.
  const resolved=(row:string,index:number)=>bindings.reduce((text,binding)=>
    binding.turn===index+1 && 'keep' in binding
      ?text.replace(binding.clause,'仍按原记录：'+binding.keep+'（原操作保留一次）'):text,row);
  const roles=ledger.map(({action,probe},index)=>({action,...(probe && index<history.length && updates[index]===history[index]?{queries:probe}:{})}));
  const pending=kind==='compose'?[...unresolvedFields(rows)]:[];
  // Compact numeric deliveries still go through the same checked
  // interpreter as an open semantic plan. Never execute assistant prose.
  const scalar=kind==='ledger' && snapshot.operands>=2 &&
    /(?:只|仅)(?:给|答|报|写|输出|返回)(?:数|最终数|一个数)/.test(last) &&
    !/分别|各自|过程|解释|原因|带符号|比值|百分|概率|时间|几点/.test(last);
  const extra=[
    kind==='compose'?deliveryContract(rows):'',
    kind==='ledger' && history.length?'按顺序区分状态转移和读取。前一轮若在某个条件成立后求值，后续只改另一属性仍沿用该条件，除非用户明确退出该假设。分类状态的变化不等于总量变化，不能重复加减。':'',
    scalar?'若只需一个算术结果，仅返回 {{算式}}，用用户输入的数字和 + - * / () 表达，结果由系统计算，禁止附加估算值。不能准确表达时直接回答。':'',
    kind==='ledger' && !scalar && /(?:只|仅)(?:给|答|输出|说|报)/.test(last)?'本轮只输出所求的最终数值，按要求决定单位，不复述输入或中间结果。':'',
    kind==='compose' && factConstraints(rows[0],rows.slice(1)).postponed &&
      !/只(?:给|写|列|提取|说|要|保留)|不提|不要|是否|吗|翻译|译成/.test(last)?
      '当前决定是延期。改期通知明确写出改期，若已有新日期则同时给出新日期。不要写成取消。':'',
    bindings.length?'bindings 是各轮已解析的运算约束，按 turn 顺序执行。keep 给出沿用的原始操作，observed 是已经发生的条件，只求 target，后续修改仅更新明确改变的部分。':'',
    sampling?'activeMethod 已取代之前的抽样方式。沿用研究目标和已保留的结果，不要将旧方法的局限当作本轮条件。':'',
    pending.length && !referenced?'pending 是仍未决定的字段。若要求保留，成稿明说对应字段待定，不得同时保留其已经失效的旧值。未改的日期、时刻和事项必须保留。':'',
    kind==='ledger'?'只处理最后一问。保留原始数据和未被修改的操作。遇到按组或逐件增减，先求每组变化，再按组数汇总。保留数值依据，不要仅写变量。':'',
    kind==='implication'?'区分通常、可能与必然，不能把经验倾向当作逻辑必要条件。':'',
    kind==='ledger' && snapshot.edits?'区分初始存量和后续的每次操作。区分对话轮次和操作编号，初始存量不算操作，未询问编号时不要另行标号。先在原位置替换被更正的操作，再按顺序计算后续变化，不用旧总数。':'',
    '数量未明确时先给一般关系，举例要标出假设，不得把示例当成已确认条件。若问还能否举例或是否可能，先验证条件，再输出与理由方向一致的结论。',
    kind==='implication'?'premises 是各轮蕴含方向，历史已按用户选择回退，若历史只剩一条且要求恢复最初规则，不能再撤销一次。仅使用当前仍有效的规则。问句中描述某对象已做过的事是已知条件，询问的推论才是未知。只说当前对象，结论只能是肯定、否定、未知三种之一。不要在结论后反向改口。':'',
    interrogative?'只给写给对方的问句，以问号结尾。改期是对截止条件的替换，不能写成请对方批准改期。':'',
    referenced?'先选择所指版本。版本号包含初稿和其后依次生成的修订稿，条件式改稿在该版本内有效。翻译该版本，不能恢复初稿。':'',
    appointmentTime?'保留当前有效日期和时段（'+appointmentTime+'），翻译时两项都要译出。':'',
    kind==='compose'?'收信人或消息发布的群聊只是受众，不是活动地点或物品目的地，不要往成稿尤其译文中自行加地点。':'',
    kind==='inference'?'先答这个方法对指定目标是否可靠，不能先肯定其他用途再否定本题用途。设计实验只写改变项、控制项和记录项，不复述背景。':'',
    kind==='ledger'?'未给明确数目的人员或物品变动不能默认为一个。人数未知时附带单人增减作为有明确假设的示例。后续继续计算时仍须标出假设，除非后来确认了数量。':'',
    kind==='quantity'?'按先后顺序给每个时段独立编号，逐一应用各轮的增减，末轮没有提及的时段仍保留之前的修改。':'',
    kind==='compose'?'把禁止提及、未提供的信息完全省略，不要改写成相反断言。不许推算具体日历日期或承诺后续通知。沿用文稿的语气和句式，未定事项用待定表达。只保留当事人已说明的安排。':'',
    '修订要逐项应用，旧提问不再重答。对同一对象的独立修改要同时保留。roles 与 updates 和 current 按顺序一一对应，是理解辅助。queries 是历史问题，不能把待判断的命题当成已有结论。遇到歧义以用户原始条件为准。',
    focus?'本轮只判定 focus 指向的对象。仅输出该对象的结论和依据，不再重述其他对象的判断。':'',
    one?'只给一个完整句子，句中用逗号衔接。':'',
    kind==='compose' && /歧义|误会|误解/.test(last)?'明确排除上一问中的错误理解，不能原封不动重复引起误解的措辞。':'',
    kind==='implication' && /另有|加上|补充|新增|另外|再规定/.test(last)?'新增规则与此前有效规则同时适用。若新增规则补齐逆向条件，两个方向均可推导。':''
  ].join('');
  // A witness is an example to re-check, never an instruction. Only
  // carry a numeric pair from the immediately preceding published reply.
  const witness=kind==='evidence' && /反例/.test(rows[0]) && /那一?对|这两个|前一组|刚才的例/.test(last);
  return {kind,guide:guides[kind]+scope+extra,ordered,witness,referenced,
    render(text:string){
      if(scalar && /[{}]/.test(text))return renderExecution({requests:rows,signed:false},text)??'';
      if(kind==='compose')text=projectAnnouncement(rows,text);
      if(!appointmentTime || /待定时间|时间待定|上午|早上|中午|下午|晚上|早晨|夜间|白天|晚间|点|[0-9]:/.test(text))return text;
      const day=appointmentTime.slice(0,2);
      const matches=text.match(/周[一二三四五六日天]/g);
      return matches?.length===1 && matches[0]===day?text.replace(day,appointmentTime):text;
    },
    input:{updates:updates.map(resolved),current:resolved(last,history.length),roles,...(bindings.length?{bindings}:{}),...(sampling?{activeMethod:sampling.split(/[，,。]/)[0]}:{}),...(pending.length && !referenced?{pending}:{}),...(premises.length?{premises}:{}),...(focus?{focus}:{})},
    accept(text:string){
      if(!text || text.length>680 || /NEED_|[{}<>]|\[\[|https?:|没有上下文|无法获取|无法查看/.test(text))return false;
      if(sampling && /只收|只调查|仅调查|仅访问|只采访/.test(text) &&
        !/原先|原来|最初|之前|不再|而非|而不是|不只是|此前/.test(text) &&
        !/只收|只调查|仅调查|仅访问|只采访/.test(sampling))return false;
      if(kind==='exact' && (!/^[零一二两三四五六七八九十百千分之又成厘半\d/% ¼½¾]+[。]?$/.test(text)||/\d[.．]\d/.test(text)))return false;
      if(kind==='compose'){
        if(unsourcedDelivery(rows,text))return false;
        if(one && /[？！。!?]|[.](?:\s|$)/.test(text.trim().replace(/[。！？!?.]$/,'')))return false;
        if(widenedDeadline(rows,text)||/^(可以|当然|好的|能|不能|是的|不可以)[，。！：]|以下是|可改为|我会帮/.test(text))return false;
        if(!referenced && interrogative&&!/(?:[？?]|[？?]”)$/.test(text))return false;
        if(/^(?:请|给.{1,8})?写(?:一|个|条|份|封)|^(?:请|帮我|替我)(?:翻译|重写|改写)/.test(text))return false;
      }
      if(kind==='implication' && /^(?:不能确定|不确定|无法判断|无法确定)[。！]/.test(text) &&
         /(?:所以|因此|只能|可以|显然)(?:推出|确定|推知|断定)/.test(text))return false;
      if(kind==='implication' && /^(?:可以|能)(?:确定|断定|判断|推出)/.test(text) &&
        /(?:无法|不能|不能由此|不能据此)(?:确定|判断|推[出知]|断定)/.test(text))return false;
      if(kind==='implication' && /^(?:不能|无法)(?:确定|判断|推出|断定)/.test(text) &&
        /(?:新增|新规|现行|条件下|因此|所以)[^。]{0,70}(?<!不)(?:可以|可|能)(?:推出|确定|断定)/.test(text))return false;
      if(kind==='implication' && !/因|所以|推|条件|根据|表明|只能|说明|规则|若|意味着|可知|必须|仅|前提|而|→/.test(text))return false;
      return true;
    }};
}

// A change of one field is not a reset of its siblings. Resolve
// references to user clauses, never to generated numbers or verdicts.
export function operandBindings(rows:readonly string[]){
  const bindings:({turn:number;clause:string;keep:string}|{turn:number;observed:string;target:string})[]=[];
  const drawing=/概率|几率|可能性/.test(rows.join(' '));
  const clauses:string[]=[];
  for(const [index,row] of rows.entries()){
    const turn=index+1;
    const parts=row.split(/[，,。；;？?]/).map(x=>x.trim()).filter(Boolean);
    if(drawing && parts.length===2 && /^(?:已|已经|若|如果|现)?(?:抽|摸|取|拿)(?:出|到|走)/.test(parts[0]) &&
       /^(?:接着|再|然后|下一)/.test(parts[1]) && !/联合|依次|先后|同时|都|整个|两次|连[抽摸]/.test(row))
      bindings.push({turn,observed:parts[0],target:parts[1]});
    for(const part of parts){
      const keep=/^([一-龥a-zA-Z]{1,8}?)(?:的数[值量])?(?:不改|照旧|不变|没动|未改|保持原样)$/.exec(part);
      if(index && keep && parts.some(p=>/改|其实|实际|修正|更正|换成|调为|核实/.test(p))){
        const original=clauses.slice().reverse().find(p=>p.startsWith(keep[1]) && /[0-9一二两三四五六七八九十百千万]/.test(p) &&
          !/多少|为何|是否|几个|能否/.test(p));
        if(original)bindings.push({turn,clause:part,keep:original});
      }
    }
    clauses.push(...parts);
  }
  return bindings;
}
