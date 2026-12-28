// A short follow-up can be complete locally even when the current
// request alone has no subject. Recover only adjacent, committed user
// inputs. Never treat a generated example as an observed fact.
import type { AssistantMessage } from '@cuberoot/shared/site-assistant';
import type { FlashWork } from './site_assistant_model.js';
import { arithmetic } from './site_assistant_contract.js';
import { unresolvedFields } from './site_assistant_revision_state.js';
import { committedHistory } from './site_assistant_response_scope.js';

const outside = /资料|出处|图表|查找|网站|哪[里儿]|打开|链接|规则|比赛|官方|最新|新闻|我的记录|查记录|成绩单|排名|视频|账户|文档|引用|价格|联网|个人数据|WCA|https?:|代码|系统|指令|[`<>{}\[\]]/i;
const change = /^(?:(?:拿出|取出|抽出|用掉|移除|分出)其中|想|保持|两|这个|最后|照|补|现在|此时|再|那|接着|改|换|把|地点|地址|日期|时间|如果|若|假设|这|最初|刚才|按|仍|只|要是|最后|从|当|又|原|反过来|假如|给|还|能|每|如何|怎样|怎么|为什么|讲给|用|帮我)|改为|换成|记反|变成|调为|改成|更正|不变|刚才|上面|合起来|照旧|此刻|这[两几]|重算/;
const quantitative = /[0-9]+(?:[.][0-9]+)?|[零一二两三四五六七八九十]+(?=[件个把组块支人张份本次日天])/g;
const metric = /均[分值价速]|平均|占比|增幅|百分[比数]|降低|比率|下降|比例|分成|平分|均分|几组|目标|周期|间隔|总量|每组|每份|差值|差多少|相差|差几|周期|相隔|还需|需补|要补/;
const plan = /练习|练法|训练|预判|实操|熟练|停顿|动作/;
const ordered = /[一-龥A-Za-z]{1,6}(?:[、/][一-龥A-Za-z]{1,6}){2,8}/;
const notation = /(?<![a-zA-Z0-9])[URFDLB]w?2?'?(?![a-zA-Z0-9])/;
const educational = /原理|为什么|原因|解释|说明|省力|省功|相同|作用|区别|代表|条件|能否|能不能/;
const readOnly = /只(?:报|要|写|给|答|回|输)[^，。？]{0,5}(?:数|字母|记号|名称|物品名)|别解释/;

const policy = {
  copy: '把各轮输入区分成待传达的事实和写作者的编辑限制。只交付可直接发送的成稿，使用对收件人直接说话的语气，不输出“提醒收件人”等指令。明确的写作对象或人称替代之前的收件人。禁止自称某身份、不要告诉读者某事等写作限制不属于正文，不能变成对收件人的禁令。改掉或未定的字段删除原值，未改的日期、时刻、事项和语气均保留。不得自行声称其他事项已公布或未公布。逐字段核对发布状态，只有输入明确未公布的字段才能写待定，不补充消息来源或计划。事实取代假设时只写事实，原条件句不再有效，英文将假设改为已发生的陈述。',
  plan: '按原项目当前目标选择一个可行练法。直接说明怎么做、如何复核，优先保证正确率，再看动作连贯性。通常两三句。不扩写训练计划或保证效果。',
  comparison: '区分用户已知的比较关系和问句中的假设，补充关系是新前提。逐条核对比较方向与传递性。只回答本轮要求，给出所有能确定的关系，不沿用先前已过时的未知结论。',
  mechanism: '用新条件覆盖旧条件，只解释本轮情形，直接回答时只给结论。简化表达时也保持概念、因果与比较量的区别，不用口语近义词混同不同的物理量，不能把原因直接说成结果本身。',
  quantity: '从第一条用户输入重建各对象的量、单位和统计口径。先确认所求是增量还是目标总量。所有分组的增减总量等于单组增减量乘组数。序号与次数从一开始计，间隔数要扣除起点。按先后逐次执行变化，纠正只替换原字段。保留未改变的值。区分每份与总量、变化量与基数、权重与被平均的指标。先用纯文本等式核对，避免使用 LaTeX。查询不改变状态。检查最终单位和数量级。',
  order: '按用户原始清单逐项执行编辑，移动前先移出，倒数从末尾开始数。读操作不改状态，记录被读对象用于后续指代。输出顺序时列全当前元素，查询单项只给指定的项。',
  notation: "用标准魔方记号。始终正对所转面判断方向，无撇号为顺时针90度，有撇号为逆时针90度，2为半转且逆仍为半转。逆公式先倒序再逐步取逆，单纯倒序不取逆。相邻同层按四分之一圈模4合并。区分原式和修改后的式子，输出实际转法，撇号用英文直撇号。",
};
// Carry the selected objective into the model adapter. An advisory
// envelope alone cannot distinguish a transformation from an inference.
const objective = {
  plan:'practice', copy:'revision', mechanism:'explanation', comparison:'inference',
  quantity:'calculation', order:'calculation', notation:'calculation',
} as const satisfies Record<keyof typeof policy, FlashWork>;

export function localContinuation(history: AssistantMessage[], question: string) {
  if (!question || /备用|备选|替代|时长|秒数|每项|每个练习|局面/.test(question) || question.length > 100 || outside.test(question)) return;
  if (/详细|证明|推导|多种|教程|分别举|列出所有|代码|逐字|原样|裁决|查阅|训练入口|对比选手|复盘/.test(question)) return;
  const committed = committedHistory(history, question, 5);
  const prior = committed.filter(row => row.role === 'user').map(row => row.content.trim());
  let rows = [question];
  for (const row of prior.reverse()) {
    if (!row || row.length > 120 || outside.test(row)) break;
    rows.unshift(row);
    if (!change.test(row) && !/比[^，。？]{1,10}[高矮轻重长短早晚快慢]|记反|合并|变化|改[动为成]|增加|减少|平均|省功|不同|时间|之后|后来|只[把报要]|为什么|不变|条件|比较|加罚|改回|未定|待定|删掉|第二|当前|原[来先]|还需|相差|需要|接着|相同/.test(row)) break;
  }
  // Keep the closest declaration of the subject. Earlier accepted
  // tasks can be present in the same chat after a topic switch.
  const anchor = rows.slice(0,-1).reverse().findIndex(row =>
    /^(?:请|帮我)?(?:解释|我有|请问|给我讲|假设有|新话题|另一个问题)|(?:原题|原始数据)[：:]/.test(row));
  if (anchor >= 0) rows = rows.slice(-anchor - 2);
  const all = rows.join(' ');
  if (/计算器|用户|界面|医疗|用药|服用|律师|股票|投资|诊断|新闻|地震|教程|练习页面|危险|赛事|报名|最新|计时器|求解|盲拧/.test(all)) return;
  const follow = rows.length > 1 && (change.test(question) ||
    /所以|由此|直接回答|去掉|移除|重来|加同样|每[个组份]|需要|需补|一次|课堂|初中|中学/.test(question));
  const hasList = ordered.test(rows[0].replace(/\s/g,'')) && /顺序|次序|从左到右|排列|依次/.test(rows[0]);
  let kind: keyof typeof policy | undefined;
  const writing = /通知|公告|海报|简讯|提醒|文案|短信|群消息|翻成|译成/.test(rows[0]);
  if (writing && /不要自称|别自称|不要告诉|别叫|别提|未定|待定|没定|没公布|未公布|没有公布|暂未|未确认|旧值|删掉|真的|确实发生/.test(all) &&
      !/原文|问句|有没有|是否|写了|承诺|证明|字数|仅答|只问|几个字|哪一|据此|提到|没写|只[给说要]/.test(question) &&
      (rows.length === 1 || /再|改|删|换|补|语气|时间|地点|英文|中文|版本|口吻/.test(question))) {
    kind = 'copy';
  } else if (hasList && /挪|移到|对调|互换|倒数|交换|删除|抽出|反过来|反向|相反/.test(all) &&
      !/快慢|用时|得分|分数|成绩|几秒|名单|赛果/.test(all) && (follow || rows.length === 1 || /首尾|倒数|互换/.test(question))) {
    kind = 'order';
  } else if (notation.test(all) && /魔方|转动|公式|转法|记号|动作|撇号|顶层/.test(all) &&
      /方向|角度|几度|多少度|顺时针|取逆|的逆|逆式|第.{1,3}步|个动作|逆公式|逆呢|抵消|半转|[转做]几次|等价|倒序|撤销/.test(question) &&
      !/镜像|打乱|复原周期|验证|还原|对比|交换子|循环|棱|角块|动画|步数|演示/.test(all)) {
    kind = 'notation';
  } else if ((follow || /该|如果|应该/.test(question)) && /十字|顶层|魔方|速拧|三阶|F2L|OLL|PLL/.test(all) &&
      (plan.test(all) || /检查|判断/.test(all)) && /练习|练法|自查|练对|有效|验收|进步|怎么练|对照|检查/.test(question) &&
      !/计时器|卡片|计划|入口|器材|产品|课程|求解|备选|备用|替代|安排|分钟|时长|各自|分别|每项/.test(all) && !/[两二三四五2-9][个项种条]/.test(question)) {
    kind = 'plan';
  } else if (follow && metric.test(all) && (all.match(quantitative)?.length ?? 0) >= 2 &&
      /平均|记反|重算|百分|分母|基数|比率|合计|分成|每组|每份|平分|均分|剩|增幅|差值|差多少|差几|第.{1,3}次|相隔|周期|总数|总量|总计|长度|需补|要补/.test(question) &&
      !/DNF|Ao\d|中位|分位|方差|抽[取样]|公平|概率|稳定|窗口|不等式|四舍五入/i.test(all)) {
    kind = 'quantity';
  } else if (follow && (all.match(/比[^，,。！？]{1,12}[高矮长短重轻快慢大小早晚]/g)?.length ?? 0) >= 2 && /从.+到|顺序|排|确定|中间/.test(question)) {
    kind = 'comparison';
  } else if (follow && educational.test(all) && /小朋友|小学生|孩子|通俗|小学|初中|中学|讲给|假设|直接回答|哪只|哪种/.test(question) &&
      !/计算|公式推导|翻译|写作|文案|故事|医学|健康|安全/.test(all)) {
    kind = 'mechanism';
  }
  if (!kind) return;
  if (kind !== 'copy' && writing && !hasList) return;
  if (kind === 'copy' && /多个|比较|提取|逐句|原因|分析|标题|下一步|选择|练习计划|给出解释|怎么|哪[个里]|如何|列出|一共|双语|对照/.test(question)) return;
  if (kind === 'notation' && !notation.test(question) && !/上|原|这|那|刚|第|逆/.test(question)) return;
  const strict = kind === 'quantity' && /[，,](?:只|仅)(?:要|给|报|写|输出)(?:数字|数值)[。？?]?$/.test(question) &&
    !/百分|时间|时刻|时分|比例|概率|取整|小数|约数|分数|符号|余数|比率|几成|四舍五入/.test(all);
  if (kind === 'copy' && rows.length === 1 && /^(?:再|换成|改成|改为|还是|接着|然后|只改)/.test(question)) return;
  // Only an explicit reset may supersede intervening operations.
  // The original log is retained for the independent validator.
  const events = kind === 'copy' ? editorialInputs(rows) : kind === 'quantity' ? activeBranch(rows) : rows;
  const confirmed = kind === 'copy' && events.slice(1).some(input =>
    /(?:确实|真的|已经|实际|事实是|已发生)/.test(input) && /发生|过去|已[经改]|事实/.test(input) && !/如果|是否|还没|尚未|假设|[?？]/.test(input));
  const brief = /直接回答|只给结论|直接判断/.test(question) && !/解释|理由|为什么|依据/.test(question);
  const obligations = [
    kind === 'copy' && !/会通知|另行通知|联系|告知|承诺/.test(all) && '不要添加任何承诺，包括后续通知或联系读者的承诺。英文同样遵守。',
    kind === 'mechanism' && '只采用解释现象所必需的机制。区分已知条件与默认假设，不得自行推定其他参数大小、测量结果或额外因果关系。关键概念保留原术语并用日常语言解释。',
    kind === 'quantity' && '时间或主体标签绑定原始数值，不要交换标签。',
    confirmed && '已确认发生，改写成陈述句，去掉原假设的前提词，禁用 if 或 would。',
    kind === 'quantity' && /再过|接下来|往后/.test(question) && '每次相对推进都从上次所问的终点起算，先累计已过的周期，再换算日期。',
    kind === 'plan' && '先确定用户目标是否只涉及局部。考核对象与原练习完全相同，不扩大到下一阶段。',
    brief && '只输出一句直接判断，不重述前提或原因。',
  ].filter(Boolean);
  const current = events.at(-1)!;
  const previous = committed.at(-1);
  const rephrase = kind==='mechanism' && /换成|换个|改成|通俗|改写|简化|换个说法/.test(question) &&
    previous?.role==='assistant' && previous.content.length<=400 && !outside.test(previous.content);
  if(rephrase) obligations.push('previousDraft 仅作改写素材，独立核对。保留关键术语、因果关系和参与对象。比较对象时说清楚哪个物理量相同或近似，不能混淆力、速度和加速度。不要复述旧问题。');
  const context = {
    advisory: true,
    ...(rephrase ? {previousDraft:previous.content} : {}),
    prior: events.slice(0, -1),
    ...(obligations.length ? { requirements: obligations } : {}),
    question: strict ? current.split(/[，,]/).slice(0,-1).join('，') : current,
  };
  // Input data can be scoped to the active branch. Validation always
  // sees the original user requests, including the presentation contract.
  const guide = policy[kind] + ' prior 为用户前提和历次修改，只回答 question。' +
    (strict ? '计算最终结果时区分累计总量与增减量，求剩余时从初始总量扣除所有消耗。中文数量转为数字。本次是计算器输入。只返回一个含运算符的算式，使用题中原始数值和四则运算，不预计算中间值，不写等号、单位或说明。' :
      readOnly.test(question) ? '只输出所要的值，不加解释。' : '保留必要依据，勿重复背景。');
  return { kind, objective:objective[kind], guide, context, requests: rows, project: (answer:string) => {
    if (strict) return evaluateBoundArithmetic(events,answer);
    if (kind==='copy' && !/再通知|另行|告知|联系|let you know|inform|notify/i.test(all)) {
      // Exclude a trailing, unsolicited promise. Don't remove ordinary
      // quoted material or user-provided commitments.
      return answer.replace(/(?:\s+[—–-]\s+|(?<=[.!?])\s+)(?:I|we)(?:'ll| will) (?:let you know|notify you|keep you posted|update you)[^.!?]*[.!]?$/i,'');
    }
    return answer;
  }};
}

function activeBranch(rows: string[]) {
  for (let i = rows.length - 1; i > 1; i--) {
    if (/^(?:现在|请|再|还是)?(?:重新)?(?:从|按|回到)(?:最初|初始|原始|起初)(?:的)?(?:数量|数值|数据|总量|状态)/.test(rows[i]) &&
        !/沿用|保留|上次|刚才|之前|除了|不变/.test(rows[i])) return [rows[0], ...rows.slice(i)];
  }
  return rows;
}

// Separate author-only constraints from the deliverable. Remove an
// explicitly withdrawn venue from model input, not from stored history.
// Leave free-form addresses and quoted material to the document handler.
function editorialInputs(rows: string[]) {
  if (rows.some(row => /原样|逐字|原文|保留原|对照/.test(row))) return rows;
  // Recipient changes replace earlier delivery instructions. Preserve
  // names, times and quoted passages even when they mention a group.
  const audience=rows.reduce((last,row,index)=>
    /^(?:请|现在|再|这次|改为|改成|换成|换为|给我|一[个份条]|适合)*(?:发给|写给|对|给)(?:一[个位名]|单独的?)?(?:国外|我的|外国|同班|身边的?)?(?:朋友|同学|同事|队友|老师|家长)(?:的|说|看|发|用|[，。]|$)/.test(row) ? index : last, -1);
  const pending = unresolvedFields(rows);
  const withdraw = pending.has('地点') && rows.slice(1).some(row =>
    /(?:地点|地名|地址|场地).{0,5}(?:撤回|删除|去掉|删掉)|(?:删除|删掉|去掉).{0,5}(?:地点|地名|地址|场地)/.test(row));
  return rows.map((row,index) => {
    if (/[“”「」"]/.test(row)) return row;
    let value = row.replace(/[，,](?:别|不要|不用)(?:自称|叫人|让大家|宣称自己)[^，。！？,!?]*$/,'');
    if (index<audience && !/一群|[两三四五六七八九十多几]个|们/.test(rows[audience])) {
      value=value.replace(/^(?:请|帮我)?((?:赛前|赛后|课前|课后|活动前|活动后)?)(?:在)?(?:群里|群内|群聊中)?(?:提醒|通知|告诉)(?:大家|各位|全体成员)/,'$1提醒收件人');
    }
    if (withdraw && index === 0) {
      value = value.replace(/^(?:在)?(?:[一-龥]{0,5}(?:礼堂|会场|教室|体育馆|报告厅|会议室))(?=周|星期|明天|今天|上午|下午|晚上)/,'');
    }
    return value || row;
  });
}

export function evaluateBoundArithmetic(rows:readonly string[], answer:string) {
  const expression = answer.normalize('NFKC').trim().replace(/−/g,'-');
  if (!/^[0-9()+*/×÷. -]{3,180}$/.test(expression) || !/[+*/×÷-]/.test(expression.slice(1))) return;
  const values = new Set(['1']);
  for(const row of rows) {
    for(const n of row.match(/\d+(?:\.\d+)?/g) ?? []) values.add(n);
    for(const match of row.matchAll(/(?<![零一二两三四五六七八九十百千万])([零一二两三四五六七八九])(?=[件个把组块支人张份本次天])/g))
      values.add(String('零一二三四五六七八九'.indexOf(match[1].replace('两','二'))));
  }
  if ((expression.match(/\d+(?:\.\d+)?/g) ?? []).some(n => !values.has(n))) return;
  const result = arithmetic(expression)?.answer;
  const balance=groupBalance(rows);
  if (balance && result!==balance.answer) return;
  // With a physical inventory the net change alone is not a balance.
  if (result && Number(result)<0 && /剩/.test(rows.at(-1)??'') &&
      /[件块支张份本]/.test(rows.join('')) && !/欠|缺口|赤字|负/.test(rows.join(''))) return;
  return result;
}

// Conservation of count when pooling physical objects and distributing
// them evenly. Do not infer a transfer from an earlier question, and do
// not bind an incomplete or heterogeneous inventory.
export function groupBalance(rows: readonly string[]) {
  const active=activeBranch([...rows]);
  if(active.length!==3 || active.some(r=>r.length>100))return;
  const [source,split,delta]=active.map(r=>r.normalize('NFKC').replace(/[\s,。?]/g,''));
  const group=/^(?:现在|请|再|还是)?(?:(?:从|按|回到)(?:最初|原始|初始|起初)的?(?:数量|数值|数据|总量|状态)(?:出发)?)?(?:把|将)?(?:两边|所有|全部|它们)?(?:合并|合在一起|合起来|放在一起)?(?:平均分|平分|均分)成([\d一二两三四五六七八九十]+)(组|份|堆|箱)$/.exec(split);
  if(!group)return;
  const change=/^每([组份堆箱])(?:又|再)?各?(拿掉|取走|去掉|拿走|用掉|减去|增加|加上|放入)([\d一二两三四五六七八九十]+)([块个件本支张枚颗])(?:一共|总共|共|总计|合计)?(?:还)?(?:剩下?|有)多少(?:只|仅)(?:要|给|报|写|输出)(?:数字|数值)$/.exec(delta);
  if(!change || change[1]!==group[2])return;
  const count=(t:string)=>/^\d{1,6}$/.test(t)?Number(t):t.length===1?'零一二三四五六七八九十'.indexOf(t.replace('两','二')):-1;
  const groups=count(group[1]),each=count(change[3]);
  const unit=change[4];
  const [initial,query]=source.split(/从|问|怎样|怎么|一共|总共/);
  if(query && !/几|多少|怎样|怎么/.test(query))return;
  const entries=initial.split(/(?=左边|右边|前面|后面|另有)|和|及/).filter(Boolean);
  const parts=entries.map(x=>/^(?:左边|右边|前面|后面|原有|原来有|共有|另有)?(?:有|放了?|装有?)?([\d一二两三四五六七八九十]+)([块个件本支张枚颗])([一-龥]{0,4})$/.exec(x));
  if(parts.some(x=>!x) || new Set(parts.map(x=>x?.[3]).filter(Boolean)).size>1)return;
  if(/一半|每|拿|给|少|多|比|减|加|又|还|剩|没有|大约|约|[.负百千万]/.test(initial))return;
  const terms=[...initial.matchAll(/([\d一二两三四五六七八九十]+)([块个件本支张枚颗])/g)];
  if(terms.length<2 || terms.some(m=>m[2]!==unit || count(m[1])<=0) ||
     initial.match(/[\d一二两三四五六七八九十]+/g)?.length!==terms.length)return;
  const total=terms.reduce((n,m)=>n+count(m[1]),0);
  if(groups<=0 || each<=0 || total%groups!==0)return;
  const perGroup=total/groups+(/增加|加上|放入/.test(change[2])?each:-each);
  if(perGroup<0)return;
  return {answer:String(groups*perGroup),state:{unit,total,groups,perGroup}};
}

// Scalar SI conversions are exact decimal shifts. Decline compound
// units, rates, extra operations or output constraints we cannot satisfy.
const dimensions = [
  { 毫米: -3, 厘米: -2, 米: 0, 千米: 3, 公里: 3 },
  { 毫克: -3, 克: 0, 千克: 3, 公斤: 3, 吨: 6 },
  { 毫升: -3, 升: 0 },
] as const;
export function unitConversion(question: string) {
  const query = question.normalize('NFKC').replace(/\s+/g, '');
  const parts = /^(?:请|帮我|请帮我)?(?:把|将)?(?:[一-龥]{1,6}里的?)?(\d{1,10})(?:\.(\d{1,8}))?([一-龥]{1,2}?)(?:改写[为成]|换算[为成]|转换?[为成]|等于多少|是多少|是几|合多少)([一-龥]{1,2})[?。!]?$/u.exec(query);
  if (!parts) return;
  const [, whole, fraction = '', from, to] = parts;
  const units: Record<string, number> | undefined = dimensions.find(group => Object.hasOwn(group, from) && Object.hasOwn(group, to));
  if (!units) return;
  const shift = units[from] - units[to];
  const digits = whole + fraction;
  const point = whole.length + shift;
  const expanded = point <= 0 ? '0.' + '0'.repeat(-point) + digits :
    point >= digits.length ? digits.padEnd(point, '0') : digits.slice(0, point) + '.' + digits.slice(point);
  const value = expanded.replace(/^0+(?=\d)/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return { answer: value + to, state: { from, to, shift }, requests: [question], task: '按原单位和目标单位独立检查量纲及十进制换算。' };
}


// A request for the next occurrence already advances the cursor by one.
// Only reduce complete, fixed-length intervals in whole days. Leave
// calendar months, working days and conflicting restatements unresolved.
export function elapsedWeekday(rows:readonly string[]) {
  if(rows.length!==2 || rows.some(r=>r.length>96))return;
  const [origin,follow]=rows.map(s=>s.normalize('NFKC').replace(/[ ,。?]/g,''));
  const step=/^(?:再过|再往后|接着过|然后再过)([一二三四五六七八九十两]|[1-9]\d?)个?(?:同样的?|相同的?)?周期(?:后)?(?:是|到|落在)?(?:星期|周)几$/.exec(follow);
  if(!step)return;
  const start=/^[一-龥]{0,8}从(?:周|星期)([一二三四五六日天])开始每(?:隔|过)?([一二三四五六七八九十两]|[1-9]\d?)(天|小时)[一-龥]{0,6}一次(?:即相隔(\d+)小时)?下次(?:是)?(?:星期|周)几$/.exec(origin);
  if(!start || /不|跳|假|排除|工作|休息|延迟|另|除外/.test(origin))return;
  const count=(s:string)=>Number(s)||'零一二三四五六七八九十'.indexOf(s.replace('两','二'));
  const hours=count(start[2])*(start[3]==='天'?24:1);
  if(hours%24 || start[4] && hours!==Number(start[4]))return;
  const week='一二三四五六日',base=week.indexOf(start[1].replace('天','日'));
  const intervals=1+count(step[1]),days=intervals*hours/24;
  return {answer:'从上次算出的周'+week[(base+hours/24)%7]+'再过'+(intervals-1)+'个周期，从起点共经过'+days+'天，是周'+week[(base+days)%7]+'。',
    state:{base,intervals,hours,days}};
}
