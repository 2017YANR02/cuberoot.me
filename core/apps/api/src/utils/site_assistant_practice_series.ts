import type { AssistantMessage } from '@cuberoot/shared/site-assistant';
import type { QueryScope } from './site_assistant_context.js';

// Local training sheets use the visitor's times, in their original order.
// Keep centiseconds throughout, including when subtracting the two athletes' totals.
const seconds = /^\d{1,5}(?:\.\d{1,2})?$/;
function centiseconds(token: string): number | undefined {
  if (!seconds.test(token)) return;
  const [whole, fraction = ''] = token.split('.');
  const value = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (value > 0) return value;
}

function readTimes(text: string): (number | null)[] | undefined {
  const tokens = text.trim().split(/\s*[,，、/]\s*|\s+/);
  if (tokens.length > 500) return;
  const times: (number | null)[] = [];
  for (const token of tokens) {
    if (/^dnf$/i.test(token)) times.push(null);
    else {
      const time = centiseconds(token);
      if (time === undefined) return;
      times.push(time);
    }
  }
  return times;
}

function streaks(matches: boolean[]) {
  const runs: { start: number; length: number }[] = [];
  for (let i = 0; i < matches.length; i++) {
    if (!matches[i]) continue;
    if (i > 0 && matches[i - 1]) runs[runs.length - 1].length++;
    else runs.push({ start: i, length: 1 });
  }
  return runs;
}

type Measure = { label: string; value: string; unit?: string };

function pairedResult(text: string): Measure | undefined {
  const rows = [...text.matchAll(/(对手|队友|我)\s*[：:]\s*([^；;。！？?\n]+)/g)];
  if (rows.length !== 2) return;
  const mine = rows.find(r => r[1] === '我');
  const rival = rows.find(r => r[1] !== '我');
  if (!mine || !rival) return;
  const me = readTimes(mine[2]), other = readTimes(rival[2]);
  if (!me || me.length !== other?.length) return;
  const gaps: number[] = [];
  for (let i = 0; i < me.length; i++) {
    const a = me[i], b = other[i];
    if (a === null || b === null) return; // Walkovers require an explicit scoring convention.
    gaps.push(a - b);
  }
  const ask = text.slice(rows[1].index! + rows[1][0].length);
  if (/累计(?:领先|赢家)|总比分|百分比|平局算|算半胜|按排名/.test(ask)) return;
  const scoreline = /胜.*平.*负|赢.*平.*输/.test(ask);
  const winStreak = /连胜|连(?:续)?赢|不间断胜场/.test(ask) && /最长|最多/.test(ask);
  const maxGap = /(?:最大|最多).*?(?:绝对差|秒差|差几秒)|(?:秒差|绝对差).*?最大/.test(ask);
  const netGap = /我(?:的(?:总耗时|总用时|合计))?\s*减(?:去)?\s*(?:对手|队友)/.test(ask) && /总|合计|汇总|累计/.test(ask);
  const changes = /领先方|赢家|获胜者/.test(ask) && /互换|换了|不同/.test(ask)
    && /(?:忽略|跳过)(?:打平|平局)|平局(?:跳过|略过)/.test(ask);
  if ([scoreline, winStreak, maxGap, netGap, changes].filter(Boolean).length !== 1) return;
  if (scoreline) {
    if (!/(?:我|我的).*(?:胜|赢|战绩)/.test(ask)) return;
    return {label:'你的胜/平/负',value:[gaps.filter(t => t < 0).length, gaps.filter(t => t === 0).length, gaps.filter(t => t > 0).length].join('/')};
  }
  if (winStreak) {
    if (!/我/.test(ask) || /平局|持平|打平|对手|队友/.test(ask)) return;
    return {label:'你的最长连胜',value:String(Math.max(0, ...streaks(gaps.map(t => t < 0)).map(r => r.length))),unit:'把'};
  }
  if (maxGap) return {label:'最大单把绝对差',value:String(Math.max(...gaps.map(Math.abs)) / 100),unit:'秒'};
  if (netGap && !/绝对/.test(ask)) return {label:'你的总用时减去对手总用时',value:String(gaps.reduce((a,b) => a + b, 0) / 100),unit:'秒'};
  if (!changes) return;
  const winners = gaps.filter(t => t !== 0).map(Math.sign);
  return {label:'跳过平局后的赢家更替',value:String(winners.filter((winner,i) => i > 0 && winner !== winners[i-1]).length),unit:'次'};
}

function targetResult(text: string): Measure | undefined {
  const row = /(?:流水|记录|复盘|训练|成绩)\s*(?:[（(](?:单位[:：]?\s*)?秒[）)])?\s*[：:]\s*([^。；;！？?\n]+)/.exec(text);
  if (!row) return;
  const times = readTimes(row[1]);
  if (!times) return;
  const rest = text.slice(row.index + row[0].length);
  const bounds = [...rest.matchAll(/(不超过|至多|严格低于|低于|小于)\s*(\d+(?:\.\d{1,2})?)\s*秒/g)];
  if (bounds.length !== 1 || /等于.{0,5}(?:也算|不算)|平线|至少|超过.{0,4}也算/.test(rest)) return;
  const bound = bounds[0], limit = centiseconds(bound[2]);
  if (limit === undefined || !/达标|过线/.test(rest)) return;
  const inclusive = /不超过|至多/.test(bound[1]);
  const runs = streaks(times.map(t => t !== null && (inclusive ? t <= limit : t < limit)));
  const longest = /最长|最多.{0,4}把连/.test(rest);
  const single = /单独一把的达标段|前后都没有相邻达标|长度(?:等于|为)(?:一|1)把?的达标段/.test(rest);
  const groups = !single && /几段|共多少段|有多少段|达标段.*(?:多少|几个)|数数.*达标段/.test(rest);
  const window = /窗口|起点|滑动/.test(rest) && /重叠|每一把都可以作为起点/.test(rest);
  const first = /首次|最早|第一次/.test(rest) && /把序|序号|第几把|哪一把/.test(rest);
  if ([longest,single,groups,window,first].filter(Boolean).length !== 1) return;
  if (longest) return {label:'最长连续达标',value:String(Math.max(0, ...runs.map(r => r.length))),unit:'把'};
  if (single) return {label:'仅一把的达标段',value:String(runs.filter(r => r.length === 1).length),unit:'段'};
  if (groups) return {label:'连续达标区段',value:String(runs.length),unit:'段'};
  const size = /(?:连(?:续|达)?|每)\s*([1-9]\d{0,2})\s*把/.exec(rest);
  if (!size || /不(?:许|可|能|允许)?重叠/.test(rest)) return;
  const n = Number(size[1]);
  if (window) return {label:`连续 ${n} 把均达标的重叠窗口`,value:String(runs.reduce((total,r) => total + Math.max(0, r.length - n + 1),0)),unit:'个'};
  const run = runs.find(r => r.length >= n);
  if (!run && !/(?:无|没)[^。？?]{0,12}(?:填|给|记|写)\s*0/.test(rest)) return;
  return {label:`首次连续 ${n} 把达标的结束把序`,value:String(run ? run.start + n : 0)};
}

export function practiceSeriesAnswer(question: string): string | undefined {
  if (question.length > 8000 || !question.includes('秒')) return;
  const brief = /(?:只|仅)(?:给|写|发|报|填|要)\s*(?:一个)?(?:数值|数字|整数|胜数)/.test(question);
  if (/另外|以及|并且|同时|还要|哪些|分别列|列出|哪几|为什么|解释|过程|理由|平均|中位|百分|换成|改为|假设|若|如果|不要|毫秒|分钟|跳过\s*DNF|忽略\s*DNF|DNF\s*(?:跳过|忽略|不(?:中断|打断|算))|取整|四舍五入|小数位|保留|去掉|排除|剔除|只看|倒序|从后|正号|不含第|只取|仅取|仅算|从第|(?:前|最后)\s*[2-9二两三四五六七八九十]\s*把|\+2|不打断/i.test(question)) return;
  const result = pairedResult(question) ?? targetResult(question);
  if (!result) return;
  return brief ? result.value : `${result.label}为 ${result.value}${result.unit ?? ''}。`;
}

type PairScope = Extract<QueryScope, {kind:'practice-pair'}>;
type TargetScope = Extract<QueryScope, {kind:'practice-target'}>;
type PracticeScope = PairScope | TargetScope;
type SheetReply = { answer: string; scope: PracticeScope };

// Reordering score rows is a display edit. A reversal must refer to the
// subtraction or its operands, even when both instructions share one turn.
function reversesPracticeDifference(question: string): boolean {
  const operand = /操作数|被减数|减数|减号(?:两边|左边|右边)|减法|相减|减式|算式左右|带符号差|净差|那个差|总用时差/;
  const swap = /对换|对调|互换|交换|调(?:换|个位置)|倒转|反转|倒过来|反过来|颠倒|改用反方向|变号|(?:取|的)相反数/;
  return question.split(/(?:[，,。；;！？!?]|但是|但|然后)/).some(clause => {
    const negated = /(?:别|不(?:要|用|必|再)?)(?:把.{1,8})?(?:变号|取相反数|对换|对调|调换|互换|交换|倒转|反转|颠倒|倒过来|反过来)/.test(clause);
    if (negated || /行序|两行|上下行/.test(clause)) return false;
    // The old right operand becomes the new left operand even if neither
    // athlete is named again.
    const oldRightFirst = /(?:减号(?:右边|后面)|(?:右项|右边的总数)|被减掉的)[^，。；！？]{0,10}(?:当被减数|作被减数|去减|减左项)/.test(clause);
    return oldRightFirst || operand.test(clause) && swap.test(clause)
      || /被减数(?:换成|改用)(?:刚才的|原来的|之前的|上次的)减数|减数(?:.{0,5}放到|(?:做|当|作为)(?:这回|这次)?的?)被减数/.test(clause);
  });
}

function pairedDialogue(text: string, previous?: PairScope): SheetReply | undefined {
  const matches = [...text.matchAll(/(?:^|[。；;：:\n])\s*([\p{L}]{1,20})\s*[:：]\s*((?:\d|DNF)[^；;。！？?\n]*)/giu)];
  let state = previous && {...previous};
  let ask = text;
  if (matches.length) {
    if (matches.length !== 2 || matches[0][1] === matches[1][1]) return;
    const [left,right] = matches.map(m => ({name:m[1],times:readTimes(m[2])}));
    const valid = (r:typeof left): r is PairScope['rows'][0] =>
      !!r.times?.length && r.times.every(t => t !== null);
    if (!valid(left) || !valid(right) || left.times.length !== right.times.length) return;
    const sameSheet = previous && [left,right].every(row => previous.rows.some(old =>
      old.name === row.name && old.times.length === row.times.length && old.times.every((v,i) => v === row.times[i])));
    if (!sameSheet) {
      if (previous && /换行|行序|重排|换个顺序|重抄|方向不变/.test(text)) return;
      if (!/秒/.test(text)) return;
      state = {kind:'practice-pair',rows:[left,right],minuend:'',racer:'',metric:'net',plus:false,skipTies:false};
    }
    if (!state) return;
    state.rows=[left,right];
    ask=text.slice(matches[1].index!+matches[1][0].length);
  } else if (/[:：]\s*(?:DNF|\d)/i.test(text)) return; // Reject an unparsed replacement row.
  if (!state) return;
  const [a,b]=state.rows;
  if (/胜率|总比分|平均|打平算赢|平局算胜|绝对值|最大.*净差|为何|原因|多长时间/.test(ask)) return;
  const actor='('+[a.name,b.name].sort((x,y)=>y.length-x.length).join('|')+')';
  const total = '(?:的)?(?:总用时|总耗时|合计|总秒数|总时间)?';
  const direction = new RegExp(actor + total + '(?:里)?\\s*(?:减去?|扣(?:掉|除)|[-−])\\s*' + actor).exec(ask)
    ?? new RegExp(actor+'在前[，,、 ]+'+actor+'在后').exec(ask);
  // Resolve the two arithmetic roles by identity, even when only one side
  // is named. A displayed row position never assigns an arithmetic role.
  const assigned = new Set<string>();
  const assignments = new RegExp(actor+'(?:的合计|的总用时)?(?:这[一两]?栏|那[一两]?栏)?(?:现在|也)?(?:作为|当作|当|作|为|是|算在|放在|(?:放|移|换)到)\\s*(被减数|减数|减号左边|减号右边)','gu');
  function assignRole(participant: string, role: string) {
    const left = role === '被减数' || role === '减号左边';
    assigned.add(left ? participant : participant === a.name ? b.name : a.name);
  }
  for (const match of ask.matchAll(assignments)) assignRole(match[1], match[2]);
  const roleFirst = new RegExp('(被减数|(?<!被)减数|减号左边|减号右边)\\s*(?:现在|这次)?(?:换成|换为|改成|改为|改用|换用|是|用|取)\\s*'+actor,'gu');
  for (const match of ask.matchAll(roleFirst)) assignRole(match[2], match[1]);
  if (/减号[左右]边/.test(ask)) {
    const otherSide = new RegExp('[，,、；;]\\s*([左右]边)(?:换成|换为|改成|改为|改用|换用|是|用|取)\\s*'+actor,'gu');
    for (const match of ask.matchAll(otherSide)) assignRole(match[2], '减号'+match[1]);
  }
  if (direction) assigned.add(direction[1]);
  if (assigned.size > 1) return;
  const minuend = [...assigned][0];
  const sameDirection = /照原方向|谁减谁(?:不变|照(?:上轮|上次|原样))|方向(?:不动|不变|照旧)|(?:左右两边|减法|相减).{0,12}(?:刚才|顺序不变|前一题的顺序)/.test(ask);
  const reverse = reversesPracticeDifference(ask);
  const ties = /平的|平局|打平|同秒|同分|平手|平分|一样快|相同耗时|两边同时到|碰到相同/.test(ask);
  const skip = /略[过去]|(?:跳|划|略)过去|跳过|忽略|不(?:中断|截断|打断|断|清零)|当作(?:空轮|没发生)|不清空|接着算|接起来|前后照接|接上|当作没比|拿开/.test(ask)
    || /(?:同秒|平手|平局|打平)[^，。；！？]{0,10}(?:跳开|跨过|视为空白轮)/.test(ask)
    || /(?:平局|平手|同秒|同分)(?:的)?(?:轮次|轮)?(?:过滤|滤|跳|略)掉/.test(ask);
  const skipByDescription = ties && /(?:视作|当作|当成|视为)(?:没发生|未发生|不存在|空轮)|不(?:让|使)连胜(?:归零|中断)|(?:胜场|连胜).{0,8}跨过.{0,5}连|(?:同秒|平局|平手)(?:轮)?不参与.{0,12}(?:拼|接)起来|(?:同秒|打平|平局)原地不动.{0,8}继续累加/.test(ask);
  const skipTies = skip || skipByDescription;
  const breaks = /断开|打断|中断|就断|断链|清零|从头数/.test(ask);
  // A metric mentioned as an aside (or as the reference time for a rule)
  // is not an output request. Keep it in ask for the tie-policy parser.
  const metricRequest = ask.replace(/(?:连胜|净差)(?:暂且|暂时|先)?(?:放一放|放一下|搁置)|(?:插问|问)(?:完)?(?:净差|连胜)(?:之)?前/g, '');
  const wantsWins = /连胜|连(?:续|着)?赢|接连赢|连续获胜|不间断胜场|那串胜场/.test(metricRequest)
    || state.metric==='wins' && ties && (skipTies || breaks);
  const wantsNet = /净差|总用时相减|总耗时相减|减法顺序|减法方向/.test(metricRequest) || !!minuend || reverse || sameDirection;
  if (wantsWins && wantsNet) return;
  const asksTieRule=/(?:平局|打平|同秒|同分|平手).{0,8}(?:是否|会不会|算不算).{0,5}(?:打断|中断|断)|(?:平局|打平|同秒|同分|平手).{0,8}(?:打断|中断).{0,4}(?:吗|么)/.test(ask);
  if (asksTieRule && !/改成|改为|假设|如果|按另一种/.test(ask)) {
    const rule=state.skipTies?'不会。当前口径跳过平局，不增加胜场，也不中断连胜。':'会。当前口径要求逐把获胜，平局会中断连胜。';
    if (!/几把|多少把|最长多少/.test(ask)) return {answer:rule,scope:state};
    // Let the normal conversational path explain both the rule and the count.
    return;
  }
  if (wantsWins) {
    const mentioned=state.rows.filter(r=>ask.includes(r.name));
    if (mentioned.length>1 || /累计|总胜|胜率|净胜/.test(ask.replace(/(?:不|未)累计胜场/g,''))) return;
    const hasPriorRacer = !!state.racer;
    const resumesWins = /(?:切回|回到|接着|继续)(?:上(?:一轮|次)(?:的)?)?.{0,4}连胜/.test(metricRequest);
    state.racer=mentioned[0]?.name || (state.metric==='wins' || resumesWins ? state.racer : '');
    if (!state.racer || !mentioned.length && !resumesWins && !/^(?:那|还是|如果|换规则|同(?:分|秒)|平(?:局|手)|打平|改|照旧|沿用|最长|最多)/.test(ask.trim())) return;
    // A named competitor can change independently of the previous tie rule.
    // Recognize the instruction to keep a rule only when we already have one.
    const inheritsTies = hasPriorRacer && ask.split(/[，,。；;！？!?]/).some(clause =>
      /平局|同秒|平手|打平/.test(clause) &&
      /沿用|继承|照搬|照旧|保持|不变|原封不动|不换|仍按|继续用|照(?:前面|上轮|刚才)|按(?:上|前一)|还是.{0,10}(?:规则|口径|约定)|怎样判.{0,4}就怎样判/.test(clause)
    );
    if (ties && !skipTies && !breaks && !inheritsTies || /两种|分别|各算|都算一遍/.test(ask)) return;
    if (ties && (skipTies || breaks)) state.skipTies=skipTies;
    // The tie policy belongs to the worksheet. Switching metrics or racers
    // preserves it until an explicit rule change or a new worksheet.
    state.metric='wins';
  } else if (wantsNet || state.metric==='net' && /方向照旧|方向不动/.test(ask)) {
    if (minuend) {
      if (direction && direction[1]===direction[2]) return;
      state.minuend=minuend;
    } else if (reverse && state.minuend) state.minuend=state.minuend===a.name?b.name:a.name;
    if (!state.minuend) return;
    if (/正(?:数|值|的).{0,4}[+＋]|带符号|有符号|正号/.test(ask)) state.plus=true;
    state.metric='net';
  } else return;

  const first=(state.metric==='net'?state.minuend:state.racer)===a.name?a:b;
  const other=first===a?b:a;
  if (first.times.length!==other.times.length) return;
  const gaps=first.times.map((v,i)=>v-other.times[i]);
  if (state.metric==='net') {
    const n=gaps.reduce((a,b)=>a+b,0);
    return {answer:(n>0 && state.plus?'+':'')+String(n/100),scope:state};
  }
  const compared=state.skipTies?gaps.filter(v=>v!==0):gaps;
  return {answer:String(Math.max(0,...streaks(compared.map(v=>v<0)).map(r=>r.length))),scope:state};
}

// Normalize spoken attempt counts only in the question, never inside a submitted sheet.
function windowUnits(question: string): string {
  const digits = '零一二三四五六七八九';
  return question.replace(/(?<![零〇一二两三四五六七八九十百千万])([一二两三四五六七八九十]+)(?=\s*(?:把|次(?=还原|成绩|计时|[，。；！？,;\s]|$)))/g, (word: string) => {
    const parts = word.replace(/两/g,'二').split('十');
    if (parts.some(v => v.length > 1) || parts.length > 2) return word;
    if (parts.length === 1) return String(digits.indexOf(parts[0]));
    return String((parts[0] ? digits.indexOf(parts[0]) : 1) * 10 + (parts[1] ? digits.indexOf(parts[1]) : 0));
  });
}

// Read the verdict attached to equality, independently of changes to the
// numeric limit. A reference such as “等号照旧” contains no new verdict.
const boundaryOutcome = /(?:等于(?:上限|门槛|界线|标准|阈值)?|(?:卡|落)在(?:上限|门槛)|秒整|门槛本身|在门槛上|[压碰踩卡擦]线|边界值?|临界值)(?:上|的|那把|成绩|这次|这回|这把|从达标段|从合格段|也|仍然|仍|要|照样|同样|就|给|记为|视为|改判|判为|判)*(不(?:再)?|也别|别)?(剔除|排除|算(?:过|进去|入)?|通过|过|合格|达标|纳入|计入|收(?:进去|下)?(?!紧|窄)|包括进来)/g;

function boundaryVerdicts(ask: string) {
  const negative = /(?:不要|不再|不|别)(?:包含|含|带)(?:边界|临界值|等号)/g;
  let included = /(?:包含|含|带)(?:边界|临界值|等号)|等号(?:先|再)?(?:算上|加上|补上|加回)|(?:算上|加上|补上)等号/.test(ask.replace(negative,''))
    || /等于门槛.{0,8}放回来/.test(ask);
  let excluded = negative.test(ask) || /严格(?:低于门槛|口径|(?:低于|小于)才)|排除(?:正好)?踩线|(?:撤掉|取消|去掉)等号|等号(?:先|再)?(?:撤掉|取消|去掉|拿掉)/.test(ask);
  // A transition specifies the destination comparator even if no seconds are repeated.
  for (const edit of ask.matchAll(/(?:切|改|调|换|转)(?:回|到|为|成)(小于等于|不超过|严格小于|严格低于)(?!\s*\d)/g)) {
    if (edit[1].startsWith('严格')) excluded = true;
    else included = true;
  }
  for (const match of ask.matchAll(boundaryOutcome)) {
    const exclusion = match[2] === '剔除' || match[2] === '排除';
    if (Boolean(match[1]) !== exclusion) excluded = true;
    else included = true;
  }
  return {included, excluded};
}

// Bind counts to the object being sized. Only within a window clause can
// “占三把” be a capacity; the stride and a single attempt's cutoff are independent.
function practiceWindowSize(question: string): number | null | undefined {
  const sizes = new Set<number>();
  const batches = new Set<number>();
  for (const text of windowUnits(question).split(/[，,。；;！？!?\n]/)) {
    const field = /(?:窗宽|窗长|窗口|滑窗|每(?:一|扇)?窗|一(?:个|扇)?窗|连续把数)(?:的?(?:长度|宽度|把数|长))?(?:里|内)?(?:\s*(?:从|由)\s*(?:原值|\d+(?![\d.])\s*把?))?\s*(?:(?:现在|一次|每次|仍|应该|要|需|能|可|连续|连着|连看|看|有)\s*)*(?:恢复[成到为]|(?:重设|设|改|调|换|变|拉|缩|压|回|扩大|缩小|加宽|更新|延长|缩短|延长或缩短)(?:为|成|到|至|作|取)|仍是|到|为|是|占(?:满)?|容纳|涵盖|覆盖|固定|取|按|以|放下?|含|包含|装下?|用|改算)?\s*(?:(?:相邻|连续|连着)(?:的)?\s*)?([1-9]\d{0,2})(?:\s*(?:把|次))?(?![\d.秒分])/g;
    for (const match of text.matchAll(field)) sizes.add(Number(match[1]));
    const perWindow = /([1-9]\d{0,2})\s*(?:把|次|个)(?:(?:相邻|连续)的?(?:成绩|还原)?)?\s*(?:长的(?:滑窗|窗口)|(?:才)?(?:是|算|为|作|做|凑成|构成)?(?:一|1)(?:个)?(?:重叠)?窗)/g;
    for (const match of text.matchAll(perWindow)) sizes.add(Number(match[1]));
    // Bind an attempt count to its window in either word order. Ignore
    // separate stride instructions, result counts and durations.
    if (/窗/.test(text) && !/步长|步幅|滑动一把|滑一把|每次向后/.test(text)) {
      const consecutiveAttempts = /(?:相邻|连续)\s*([1-9]\d{0,2})\s*(?:条|把|个)(?:连续)?(?:达标|合格|全|成绩|值|还原|计时)/g;
      for (const m of text.matchAll(consecutiveAttempts)) sizes.add(Number(m[1]));
    }
    const consecutive = /(?:连续|连着|占满)(?:的|取)?\s*([1-9]\d{0,2})\s*(?:把|次)/g;
    for (const match of text.matchAll(consecutive)) sizes.add(Number(match[1]));
    const batch = /每\s*([1-9]\d{0,2})\s*把/.exec(text);
    if (batch && Number(batch[1]) > 1) batches.add(Number(batch[1]));
  }
  const candidates = sizes.size ? sizes : batches;
  return candidates.size > 1 ? null : candidates.values().next().value;
}

function targetDialogue(text: string, previous?: TargetScope): SheetReply | undefined {
  const row=/(?:训练|流水|记录|成绩|复盘)\s*(?:[（(](?:单位[:：]?\s*)?秒[）)])?\s*[：:]\s*([^。；;！？?\n]+)/.exec(text);
  // Only discard a question about equality when the user explicitly carries the
  // previous answer forward. Otherwise it needs an answer or clarification.
  const rawAsk = row ? text.slice(row.index + row[0].length) : text;
  const ask = rawAsk.replace(
    /(?:(?:[碰压踩卡]线|等于门槛|边界)(?:的)?算不算|(?:是否|要不要)(?:包?含|带)等号|含不含等号|边界是否(?:计入|纳入))[，,\s]*(?:仍然|还是|仍|都|就)?(?:继续那样|照旧|(?:按(?:照)?|沿用|照)(?:刚才|前一轮|上(?:一轮|一问|轮|次)|原先|之前)(?:来|的(?:约定|规则|处理)|处理)?)/g,''
  ).replace(/(?:保留|沿用)(?:我们)?(?:刚才|上轮|先前|原来)(?:用的|的)(?:严格或含等号|含等号或严格)(?:口径|规则)/g,'');
  // A colon introducing a named threshold in seconds is a field edit, not a replacement sheet.
  const unlabelled = ask.replace(/(?:门槛|上限|阈值|界限|达标线|合格线|界线)\s*[:：]\s*\d+(?:\.\d{1,2})?\s*秒(?=$|[\s。；，,;！？])/g,'');
  if (!row && (!previous || /[:：]\s*(?:DNF|\d)/i.test(unlabelled))) return;
  const bounds=[...ask.matchAll(/(不超过|至多|严格低于|小于等于|低于|小于)\s*(\d+(?:\.\d{1,2})?)\s*秒/g)];
  if (bounds.length>1 || /高于|大于|不少于|超过/.test(ask.replace(/不超过/g,''))) return;
  // An equality-only follow-up can carry a new time as well as a new comparator.
  const equality = /(?:刚好|恰好|正好)(?:卡在)?\s*(\d+(?:\.\d{1,2})?)\s*秒(?:的)?\s*(?:也)?(?:过|算|达标|合格)/.exec(ask);
  const bound=bounds[0];
  // Natural-language edits can put the new seconds and the equality rule
  // in separate clauses. They still describe the same boundary.
  // A named threshold and its unit belong together in either order, e.g.
  // “把上限往下调至 10 秒” and “以 10 秒为上限”. Collect competing values so
  // that an ambiguous edit cannot silently reuse the previous threshold.
  const clauses = ask.split(/[，,。；;！？!?\n]/);
  const namedAmounts = clauses
    .filter(clause => /门槛|上限|阈值|界限|达标分界|过线值|(?:达标|及格|合格|分界|目标)线|界线|线(?:调|提|移|改|换|降|升|放宽|收紧)/.test(clause))
    .flatMap(clause => {
      const destination = /(?:从|由)\s*\d+(?:\.\d{1,2})?\s*秒\s*(?:[上下]调|调|改|换|升|降)(?:至|到|为|成)\s*(\d+(?:\.\d{1,2})?)\s*秒/.exec(clause);
      if (destination) return [destination[1]];
      if (previous && !/秒/.test(clause)) {
        const edit = /(?:门槛|上限|阈值|界线)(?:的)?(?:数字|数值)?(?:改|调|替|换|设)(?:到|成|为|作|至)\s*(\d+(?:\.\d{1,2})?)\s*$/.exec(clause);
        return edit ? [edit[1]] : [];
      }
      return [...clause.matchAll(/(?<![\d.\-])(\d+(?:\.\d{1,2})?)\s*秒/g)].map(match => match[1]);
    });
  const suffixLimit = /(\d+(?:\.\d{1,2})?)\s*秒(?:以内|之内)/.exec(ask);
  const amounts = [...namedAmounts, bound?.[2], equality?.[1], suffixLimit?.[1]].filter((v): v is string => v !== undefined);
  const limit = amounts.length ? centiseconds(amounts[0]) : undefined;
  if (amounts.length && (limit === undefined || amounts.some(v => centiseconds(v) !== limit))) return;
  if (/人数|几个人|达标率|成功率|不计入把序/.test(ask)) return;
  const stride = /步长\s*(?:改为|改成|调到|为|是)?\s*(\d+|[一二两三四五六七八九十]+)\s*把/.exec(ask);
  if (stride && !['1','一'].includes(stride[1])) return;
  if (/含不含等号|(?:是否|要不要)(?:包?含|带)等号/.test(ask)) return;
  if (/(?:等于|[压踩碰卡]线|门槛上|边界|等号)[^，。；！？?]{0,15}(?:算不算|算吗|是否|能否|要不要)/.test(ask)) return;
  const verdict = boundaryVerdicts(ask);
  const strict = verdict.excluded;
  const equalCounts = verdict.included || !!equality;
  const comparatorIncludes = bound ? /不超过|至多|等于/.test(bound[1]) : undefined;
  if (suffixLimit && comparatorIncludes === false) return;
  const wantsInclusive = equalCounts || (!!suffixLimit && !strict) || comparatorIncludes === true;
  const wantsStrict = strict || comparatorIncludes === false;
  if (wantsStrict && wantsInclusive) return;
  const include = wantsInclusive ? true : wantsStrict ? false : undefined;
  const width = practiceWindowSize(ask);
  if (width === null) return;
  const windows=/窗口|滑窗/.test(ask);
  const segmentDetails = /(?:逐段|每段|分段|段)(?:的)?明细|逐段格式|分段表/.test(ask);
  const segmentFormat = /起\s*[-–至]\s*止\s*[:：]\s*(?:个数|窗口数)/.test(ask);
  const groups=/段数|数达标段|几段|多少段/.test(ask);
  const ranges=/两端把号|第一把到最后一把|起止|首尾把序|首把.{0,6}末把|每段.*(?:把序|和窗口)|区间/.test(ask);
  const wantCount=/窗口(?:总数|数|个数)|窗口.{0,6}(?:多少|几个)|数.{0,18}窗口|区间和窗口|区间和个数|区间\|个数/.test(ask);
  if (ranges && /最长|最短|首次|哪段最多|不要(?:区间|窗口)|先.{0,5}窗口.{0,8}再/.test(ask)) return;
  if (ranges && groups || /窗口数\s*[/／]\s*段数/.test(ask)) return;
  // Mentioning the window while editing its width or the threshold does
  // not discard a previously requested column. An explicit selection does.
  const segmentsAndWindows = /(?:达标段|连续段|各段|每段|区段|分段)\s*(?:以及|和|与|及|、)\s*(?:重叠)?(?:窗口|滑窗)/.test(ask);
  const localWindowCount = /(?:这段|本段|它|这一段)(?:自己的|自己|能放)?(?:几(?:个)?|多少(?:个)?)?(?:重叠)?窗口/.test(ask);
  const perSegment = segmentFormat || localWindowCount || /(?:各段|每段|各区间)(?:各自|分别|各)?(?:有|含|包含|能放下|可放下)?(?:几(?:个)?|多少(?:个)?|的)(?:重叠)?(?:窗口|滑窗)|(?:分别|逐段|各自)(?:列出|统计|算出|计算|列|算|的)?(?:重叠)?(?:窗口|滑窗)/.test(ask);
  const lastCombined = previous?.metric === 'both' || previous?.metric === 'range-windows' || previous?.metric === 'segment-windows'
    ? previous.metric : previous?.combinedMetric;
  const wantsBoth = /两项|双项|双列|两个(?:结果|字段)/.test(ask);
  const repeatsSingle = previous && ['windows','groups'].includes(previous.metric)
    && /(?:仍(?:然)?|继续|还是|照上(?:一条|轮)).{0,8}(?:只|仅)(?:写|给|填|报|留)(?:一(?:个|项))?(?:数|个数)/.test(ask);
  const keepMetrics = !!previous && (repeatsSingle || /两个条件|原格式|同样的格式|(?:上(?:一轮|次)|之前)(?:的)?格式|格式(?:也)?(?:照旧|沿用|不动|不变)/.test(ask));
  const hidesDetails = /(?:收起|略去|省略|不列|不要)(?:逐段|分段|各段)(?:表|明细|详情)|(?:逐段|分段)(?:表|明细|详情)收起/.test(ask);
  const totalOnly = hidesDetails && /合计|总数|总共|总个数/.test(ask) || /(?:全表|全组|(?:这些|所有|全部|每个|每一|各个|那几|这几|各)(?:区)?段|全部)(?:合起来|加起来|合计|总共|一共).{0,10}(?:窗口|滑窗)|(?:只|仅)(?:答|交|写|报|给|要)(?:窗口的?)?(?:合计数|总数)/.test(ask);
  const onlyWindows = totalOnly || /(?:只|仅)(?:看|给|报)(?:总共|一共)(?:有)?(?:几|多少)个窗口|窗口总数只(?:给|报|写)/.test(ask) || /(?:只|仅)(?:看|算|报|给|写|列|要|数|留|抄|填|显示|保留)(?:出)?(?:重叠)?(?:窗口|滑窗)/.test(ask);
  const onlyRanges = /(?:只|仅)(?:报|给|写|列|要)(?:出)?(?:各段|每段|区段|区间|起止)(?:的)?(?:起止)?(?:把序)?\s*(?=$|[。！？；，、\n])/.test(ask);
  let metric: TargetScope['metric'] | undefined;
  if (onlyWindows && onlyRanges) return;
  if (onlyWindows) metric='windows';
  else if (perSegment && (ranges || segmentFormat) && !onlyRanges) metric='segment-windows';
  else if (onlyRanges) metric='ranges';
  else if (segmentDetails && lastCombined) metric=lastCombined;
  else if (ranges) {
    const retainRange = !row && previous?.metric === 'range-windows'
      && /别省|不要省|保留|同一行|照旧/.test(ask);
    metric=wantCount || windows || retainRange ? 'range-windows' : 'ranges';
  }
  else if (groups) metric=windows ? 'both' : 'groups';
  else if (segmentsAndWindows) {
    if (!previous) return;
    metric=lastCombined ?? (previous.metric==='groups' ? 'both' : 'range-windows');
  } else if (wantsBoth && lastCombined) metric=lastCombined;
  else if (keepMetrics || wantsBoth && previous) metric=previous.metric;
  else if (windows && (wantCount || !previous || !width)) metric='windows';
  if (row && (!metric || limit === undefined || include === undefined || !width || !/秒/.test(text))) return;
  const times=row?readTimes(row[1]):previous?.times;
  if (!times || times.length>500 || /非重叠|不(?:能|可|允许)?重叠|不.{0,3}滑动|忽略\s*DNF|DNF\s*(?:略过|不(?:断|算|中断|打断))/.test(ask)) return;
  if (!metric && limit===undefined && include===undefined && !width) return;
  const n=width ?? previous?.width;
  if (!n || n>500) return;
  const nextLimit=limit ?? previous?.limit;
  const inclusive=include ?? previous?.inclusive;
  const nextMetric=metric ?? previous?.metric;
  if (nextLimit===undefined || inclusive===undefined || !nextMetric) return;
  const compactRanges = /[|｜]/.test(ask) || (!row && previous?.compactRanges === true);
  const combinedMetric = nextMetric==='both' || nextMetric==='range-windows' || nextMetric==='segment-windows' ? nextMetric : row ? undefined : lastCombined;
  const state:TargetScope={kind:'practice-target',times,limit:nextLimit,inclusive,width:n,metric:nextMetric,compactRanges,combinedMetric};
  const runs=streaks(times.map(v=>v!==null && (state.inclusive?v<=state.limit:v<state.limit)));
  const windowCount = (length: number) => Math.max(0,length-n+1);
  if (state.metric === 'segment-windows') {
    const entries = runs.map(r => (r.start+1)+'-'+(r.start+r.length)+':'+windowCount(r.length));
    return {answer: entries.join(',') || '无', scope:state};
  }
  const count=runs.reduce((sum,r)=>sum+windowCount(r.length),0);
  const spans = runs.map(r=>(r.start+1)+'-'+(r.start+r.length)).join(',') || '无';
  if (state.metric === 'range-windows') {
    const answer = compactRanges ? spans+'|'+count : `达标区间为 ${spans}。连续 ${n} 把均达标的重叠窗口共 ${count} 个。`;
    return {answer,scope:state};
  }
  const result=state.metric==='ranges'?spans:
    state.metric==='both'?runs.length+'/'+count:state.metric==='windows'?String(count):String(runs.length);
  return {answer:result,scope:state};
}

function advancePracticeDialogue(question:string, previous?:QueryScope):SheetReply|undefined {
  if (question.length>8000) return;
  if (question.includes('去掉') && /去掉/.test(question.replace(/(?:等号(?:先|再)?去掉|去掉等号)/g,''))) return;
  if (question.includes('排除') && /排除(?!正好踩线|踩线)/.test(question.replace(boundaryOutcome,''))) return;
  if (/为什么|解释|同时给原因|列出.*公式|分别算.*净差|成绩排名|官方|数据库|猜|翻译|换算(?!式)|平均|四舍五入|取整|百分|再加|抄错|改秒|改成绩|毫秒|分钟|\+2|只看前|最后几把|前\d+把|忽略.*失败|重新排序|逆序|中位|求和再除/.test(question)) return;
  return pairedDialogue(question,previous?.kind==='practice-pair'?previous:undefined)
    ?? targetDialogue(question,previous?.kind==='practice-target'?previous:undefined);
}

// Reloads and older saved messages can lack a checkpoint. Replay only the
// contiguous user instructions; an unrelated or unsupported turn clears the sheet.
export function practiceDialogueAnswer(question:string, previous?:QueryScope, history: AssistantMessage[]=[]):SheetReply|undefined {
  const reply=advancePracticeDialogue(question,previous);
  if (reply || previous || !history.length || !/达标|过线|净差|门槛|减|连胜|连赢|窗口|把序|段数|方向/.test(question)) return reply;
  let recovered:PracticeScope|undefined;
  for (const turn of history.slice(-20)) {
    if (turn.role==='user') recovered=turn.images?.length ? undefined : advancePracticeDialogue(turn.content,recovered)?.scope;
  }
  return recovered ? advancePracticeDialogue(question,recovered) : undefined;
}
