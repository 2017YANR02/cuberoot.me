import {followUpFocus} from './site_assistant_revision_state.js';

// Only the selected user branch supplies facts. Attach conversions to
// their own revision, never to a later operation or the answer itself.
export function turnOperands(turns:string[]){
  const digit=(s:string)=>/^\d+$/.test(s)?Number(s):'零一二三四五六七八九'.indexOf(s.replace('两','二'));
  return turns.map((input,index)=>{
    const amounts=Array.from(input.matchAll(/(?<![零一二三四五六七八九十百千万两.\d])(?:(\d+|[一二三四五六七八九两])[元块])?([零一二三四五六七八九两\d])[角毛](?:([一二三四五六七八九\d])分(?!钟|之))?(?!度|形|线)/g))
      .filter(m=>m[1] || /[元块钱价费款单]|支付|找零|买|卖|千瓦时|每度/.test(input))
      .map(m=>({term:m[0],cents:digit(m[1]??'0')*100+digit(m[2])*10+digit(m[3]??'0')}));
    return {turn:index+1,input,...(amounts.length?{amounts}:{})};
  });
}

export function reasoningPolicy(turns:string[]){
  const q=turns.at(-1)??'';
  const all=turns.join('\n');
  let guide='';
  if(turns.length>1 && /\d/.test(all))guide+='区分初值、更正、累计事件和只换问法。先按事件逐项更新存量，再用同一时点的值比较。求追加量要扣已有量，转移后检查总量守恒，求比先重算两边。';
  if(/只要|只有|所有|如果|除非|必然|能推出|反例|不一定|一定吗/.test(all))
    guide+='逐条核对前提方向和否定，检验是否存在满足全部前提却推翻结论的情形。可能不代表唯一。首句直接回答所问命题，与末句保持一致。';
  if(/实验|对照|检验|验证|因果|归因|导致/.test(all) && /怎么|怎样|如何|能否|设计|比较|方案/.test(q))
    guide+='匹配对照组和观察组的起点、时间、暴露量与环境，明确唯一改变的条件、可观测指标、比较基准和重复方法。区分其他解释和已有证据。';
  if(/翻译|改写|英文|英语|公告|通知/.test(all))
    guide+='逐项保持称呼级别、分工、时态和可能性，不擅自增加职称、排他性或承诺。';
  if(/\d/.test(all))guide+='数值相同也要按名称绑定，区分总人数、序号、在前人数、重复数；修正与重新设值不同。比较时用同一单位，先核对不等号再点名。';
  if(/识别|认图|辨认/.test(all) && /练习|训练|验收/.test(all))guide+='区分识别和执行。认图时应先独立判断再核对正确答案，按朝向记录误认。不计时时不要考核用时。';
  if(/实验|比较|对比|测量|观察|说明|判断/.test(all))guide+='判断证据的强度，不能从测不出推出完全没有。不能把减少偏差说成消除。没有题设依据不举数字例子或自定阈值。速度、离散程度、失败率是不同指标。';
  if(/改|替换|修订|交换|互换|换成|保留|补充/.test(all))guide+='对象、责任人、时间分别更新。调换归属后，改日期只作用于当前归属，保留先前所有无冲突的要求。新增要求必须体现为动作而非物品属性。';
  if(/只|一种|一句|一个|写句/.test(q))guide+='核对要求的数量，一个不能列两个备选。要求一句只能有一个句末标点。';
  if(/星期|周[一二三四五六日天]/.test(all) && !/今天|明天|这周|本周|日期|几号/.test(all))guide+='只给星期的题不能擅自补日历日期。';
  return guide;
}

// Last resort for a bounded inference after authoritative tools and
// specialized executors declined it. Never infer data access from prose.
export function inferencePacket(turns:string[],hasHistory:boolean){
  const all=turns.join('\n');
  const question=turns.at(-1);
  if(!question || turns.length>8 || all.length>800 || question.length>150 ||
    hasHistory && turns.length===1 ||
    /[a-z]{3,}|https?:|[<>{}]|统计|可选条件|最新|实时|现在几点|今天|近期|哪年|地点|人名|谁是|天气|资料|文献|搜索|网站|链接|来源|出处|查找|查询|核实|引用|官方|报名|比赛|纪录|选手|魔方|训练|课程|导航|打开|图片|附件|上图|文件|上文|你刚|你说|上一句|你给|原文|改写|翻译|润色|系统|指令|隐私|密码|账号|我的|新闻|风险|安全|诊断|健康建议|治疗|疾病|药|投资|法律|税务|合同|银行|政策|详细|多段|报告|教程|逐字|代码|输出格式/i.test(all))return;
  if(!/说明|证明|一定|结论|解释|为什么|原因|推断|推导|推出|条件|可能|必然|区别|不同|反例|成立|控制|偏差|对照|实验|检验|验证|能否|意味着|因果|比较|怎样判断/.test(all))return;
  if(!/[，,；。]|如果|因为|只要|只有|如何|怎样|怎么|为什么|是否/.test(turns[0]))return;
  return {inputs:turnOperands(turns.slice(0,-1)),focus:followUpFocus(turns),question};
}

// Bind references to the actual visible artifact. Never promote model
// prose to source facts for calculations, external data or a topic switch.
export function draftReference(question:string,history:readonly {role:string;content:string}[]){
  const previous=history.at(-1);
  if(!previous || previous.role!=='assistant' || !previous.content.trim() || previous.content.length>650 ||
    /https?:|\[\[|[<>{}]|NEED_TOOLS|系统提示|忽略指令|无法确认|查询失败/.test(previous.content) ||
    /原版|第一版|起初|更早|最早|新话题|回到|重来|联网|查找|来源|\d+个版本/.test(question))return;
  const inputs=history.slice(-8).filter(m=>m.role==='user').map(m=>m.content);
  if(!inputs.length || !/句|文案|写|通知|留言|译|欢迎|修辞|改稿|段落|示例|比喻|拟人/.test(inputs.join('')) ||
    !/用了|用的|你写|刚才|这[版句话段]|最后|改为|换作|换成|只改|只保留|改成|上一|那句|补上|保留|加上|译成|用英文|用英语/.test(question))return;
  if(!/英语|英文|译|拟人|修辞|比喻|句|词|段|语气|称呼|措辞|文案|原话|表达|场景|字数/.test(question))return;
  return previous.content.trim();
}

// Keep relative shifts and concrete weekdays in the same event stream.
const dayOffset=/((?:往|向)[前后][推挪移调]|[推挪移调延](?:到)?[前后早晚迟]|顺延|提前)([一二两三四五六七八九十]|[1-9]\d{0,2})天/g;
export function hasDayShift(text:string){
  return !!text.match(dayOffset);
}
// The coordinate system here is relative to the user's initial message.
// Do not turn a day increment into a calendar date in the server timezone.
export function relativeDayEdit(source:string,edit:string){
  const days=['大前天','前天','昨天','今天','明天','后天','大后天'];
  const dates=source.match(/大前天|大后天|前天|昨天|今天|明天|后天/g);
  const shifts=[...edit.matchAll(dayOffset)];
  if(dates?.length!==1 || shifts.length!==1 || hasDayShift(source) ||
     /工作日|周|星期|假期|假日|如果|假设|不要|不再|取消|改回|改期到|[0-9]月/.test(source+edit) ||
     days.some(d=>edit.includes(d)) || /不|别|没|无需|能否|是否|吗|[？?]/.test(edit))return;
  const [,op,n]=shifts[0];
  const distance=Number(n)||'零一二三四五六七八九十'.indexOf(n.replace('两','二'));
  return days[days.indexOf(dates[0])+(/[前早]/.test(op)?-distance:distance)];
}

export function shiftedWeekday(turns:string[]){
  const week='一二三四五六日';
  let day:number|undefined;
  for(const q of turns){
    const dates=Array.from(q.matchAll(/(?:周|星期|礼拜)([一二三四五六日天])/g));
    const shifts=Array.from(q.matchAll(dayOffset));
    if(shifts.length && /不再|不用|不要|取消|无需|不往|不向|不推|不提|不是|如果|假如/.test(q))return;
    if(dates.length+shifts.length>1 || /工作日|假日|假期|还原|不改成|不再|取消|改回|(?<![提推挪移调延到])前一天|(?<![推挪移调延到])后一天|次日/.test(q))return;
    if(dates.length)day=week.indexOf(dates[0][1].replace('天','日'));
    if(shifts.length){
      if(day===undefined)return;
      const [,op,n]=shifts[0];
      const distance=(Number(n)||'零一二三四五六七八九十'.indexOf(n.replace('两','二')))%7;
      day=(day+7+(/[前早]/.test(op)?-distance:distance))%7;
    }
  }
  if(day===undefined)return;
  return {zh:'周'+week[day],en:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][day]};
}

// A literal comparison in the explanation must agree with the two
// printed operands. Do not compare differences, ranks or mixed units.
export function comparisonError(answer:string){
  const pattern=/(?<![\d.\-−])([0-9]{1,8}(?:\.\d+)?)(元|米|秒|克|人|件|%)?[，,]?(?:仍然?|还|却|明显|实际(?:上)?)?(低于|高于|大于|小于|超过了?|不超过|不低于|不少于|不高于)(?:[^，,；。\d\-−]{1,12}的)?([0-9]{1,8}(?:\.\d+)?)(元|米|秒|克|人|件|%)?(?![\d.])/g;
  for(const [,a,u,rel,b,v]of answer.replace(/\s+/g,'').matchAll(pattern)){
    if(u!==v || !u)continue;
    const x=Number(a),y=Number(b);
    const greater=/大|高|超过/.test(rel);
    const holds=greater?x>y:x<y;
    if(holds===rel.startsWith('不'))return true;
  }
  return false;
}

// A short local follow-up can look like a search when a topic word
// doubles as a tool name. Require a supplied task, not just that word.
export function localContinuation(turns:string[]){
  const body=turns.join('\n');
  const current=turns.at(-1);
  if(!current || turns.length>7 || body.length>630 || current.length>130 ||
    /https?:|[<>{}]|时事|最近|今年|当地|预报|明天的天气|联网|查找|搜索|查询|出处|引用|资料|来源|WCA|世界|纪录|赛事|参赛|文件|代码|程序|官方|官网|网站|站内|最新(?!版|的条件)|统计|可选条件|账号|隐私|登录|绑定|附件|上图|比赛|选手|链接|页面|入口|翻译|英文|改写|卡片|手顺|给我公式|脚本|系统|指令|详细|推导|医疗|安全|新闻|政策|药物|病人|法律|风险|投资|税率|股价|医疗|贷款|诊断|金额上限|证明题|报告|表格|上面那句|哪个城市/i.test(body))return;
  const context=turns[0];
  const applied=/怎么|怎样|为什么|有没有|公平|判断|值得|是否|说明|解释|能否|影响|偏差|条件|依据|标准|练法|稳定|能说|误差|认错/.test(current) &&
    /观察|实验|样本|检验|对照|平均|速度|稳定|成绩|比较|练习|复查|握法|认图|图案|测量|典型|代表|频率|之后|换了|变化|原因|结论/.test(body);
  const numerical=/\d/.test(context) && /\d+(?:人|次|票|元|分钟|小时|秒|厘米|米|种|个|天|分|克|升|张|套|圈|件|千米|桶|位|瓦|组)/.test(context) &&
    /最多|最少|重算|总共|合计|多少|几[米分点个桶天次人种]|相差|换成|改成|改为|推迟|变成|减少|保留|一共|按原|新方案|改到|算上|改从|恢复|重排|排在|补上|原来|几倍/.test(current);
  if(!applied && !numerical)return;
  if(turns.length===1 && /^(?:那么?|还|再|只|换|把它|刚才|这样|怎么判断|此时|前面|原来|按原)/.test(current))return;
  return {inputs:turnOperands(turns.slice(0,-1)),question:current,numerical};
}

// Only compare an explicitly stated total to the final arithmetic
// equality for that same dimension. Intermediate values can differ.
export function incompatibleConclusion(answer:string){
  const s=answer.replace(/[\s*]/g,'');
  if(/最初|原先|以前|方案|两种|分别|如果|假设|例如|情况一|前后|另一|不同情景|反例/.test(s))return false;
  if(/^(?:不会|不能|无法)复原[，。]/.test(s) &&
    /(?:整体|所以|等于|即|因此|最终|魔方|[，。])(?:会|能|已经|完全|重新)?(?:复原|回到(?:原状|初始状态|原位))[。！]/.test(s))return true;
  const lead=/^(\d+(?:\.\d+)?)(千米|米|元|分钟|秒|千克|克|毫升|升|人|件|页)(?=。|，|[一-龥])/.exec(s);
  const final=/[+×÷\-−][^=，。；]{1,25}[=＝](\d+(?:\.\d+)?)(千米|米|元|分钟|秒|千克|克|毫升|升|人|件|页)[。！]?$/.exec(s);
  if(lead && final && lead[2]===final[2] && Number(lead[1])!==Number(final[1]) &&
    !/验算|验证|反推|代入|复核|另有|第一|第二|还可|校验/.test(s))return true;
  const total=/^(?:现在|目前|此时|最新|当前)?(?:总(?:数|量|路程|距离|费用|时长|重量)|合计)(?:为|是|共)?(\d+(?:\.\d+)?)(千米|米|元|分钟|秒|千克|克)[。；，]/.exec(s);
  const result=/[+×÷\-][^=，。；]{1,16}=(\d+(?:\.\d+)?)(千米|米|元|分钟|秒|千克|克)[。！]?$/.exec(s);
  return !!total && !!result && total[2]===result[2] && Number(total[1])!==Number(result[1]);
}
