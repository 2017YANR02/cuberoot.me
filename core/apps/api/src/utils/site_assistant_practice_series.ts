import {displayEdit,orderPair} from './site_assistant_turn.js';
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

// Both one-shot and restored worksheets operate on integer centiseconds.
// Never compact failed attempts before deriving the original segment offsets.
function targetRuns(times:(number|null)[],limit:number,inclusive:boolean) {
  return streaks(times.map(v=>v!==null && (inclusive?v<=limit:v<limit)));
}

function countWindows(length:number,width:number) {
  return Math.max(0,length-width+1);
}

function totalWindows(runs:ReturnType<typeof targetRuns>,width:number) {
  return runs.reduce((sum,r)=>sum+countWindows(r.length,width),0);
}

function pairedGaps(first:(number|null)[],second:(number|null)[]) {
  if(first.length!==second.length)return;
  const gaps:number[]=[];
  for(let i=0;i<first.length;i++){
    const a=first[i],b=second[i];
    if(a===null || b===null)return; // Walkovers need an explicit scoring convention.
    gaps.push(a-b);
  }
  return gaps;
}

function netSeconds(gaps:number[]) {
  return gaps.reduce((sum,gap)=>sum+gap,0)/100;
}

function longestWins(gaps:number[],skipTies:boolean) {
  let best=0,run=0;
  for(const gap of gaps){
    if(gap===0 && skipTies)continue;
    run=gap<0?run+1:0;
    best=Math.max(best,run);
  }
  return best;
}

type Measure = { label: string; value: string; unit?: string };

function pairedResult(text: string): Measure | undefined {
  const rows = [...text.matchAll(/(对手|队友|我)\s*[：:]\s*([^；;。！？?\n]+)/g)];
  if (rows.length !== 2) return;
  const mine = rows.find(r => r[1] === '我');
  const rival = rows.find(r => r[1] !== '我');
  if (!mine || !rival) return;
  const me = readTimes(mine[2]), other = readTimes(rival[2]);
  const gaps=me && other && pairedGaps(me,other);
  if(!gaps)return;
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
    return {label:'你的最长连胜',value:String(longestWins(gaps,false)),unit:'把'};
  }
  if (maxGap) return {label:'最大单把绝对差',value:String(Math.max(...gaps.map(Math.abs)) / 100),unit:'秒'};
  if (netGap && !/绝对/.test(ask)) return {label:'你的总用时减去对手总用时',value:String(netSeconds(gaps)),unit:'秒'};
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
  const runs = targetRuns(times,limit,inclusive);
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
  if (window) return {label:`连续 ${n} 把均达标的重叠窗口`,value:String(totalWindows(runs,n)),unit:'个'};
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
  // Inline rows are common on mobile. Extract the numeric spans before
  // splitting clauses, so a decimal comma separator cannot become a name.
  const inline=/^(?:(?:一对一)?同(?:一批|场|组)?打乱[，, ]*)?([\p{Script=Han}]{1,4})\s*(?:用时|耗时)?\s*(\d+(?:\.\d{1,2})?(?:、\d+(?:\.\d{1,2})?)+)秒?[，,]\s*([\p{Script=Han}]{1,4})\s*(?:用时|耗时)?\s*(\d+(?:\.\d{1,2})?(?:、\d+(?:\.\d{1,2})?)+)秒?[，,。](.+)$/u.exec(text);
  if(inline && /连胜|连赢|总用时|累计秒差|净差/.test(inline[5])){
    const [,a,at,b,bt,ask]=inline;
    const actor=a.replace(/(?:用时|耗时)$/,''),other=b.replace(/^对手(?=.{2})/,'').replace(/(?:用时|耗时)$/,'');
    if(!actor || !other || actor===other || !/用时|耗时|秒/.test(text))return;
    const values=[at,bt].map(v=>v.split('、').map(centiseconds));
    if(values[0].length!==values[1].length || values[0].length>500 || values.some(v=>v.some(x=>!x)))return;
    const pair:PairScope={kind:'practice-pair',rows:[{name:actor,times:values[0] as number[]},{name:other,times:values[1] as number[]}],
      metric:'net',racer:'',minuend:'',plus:false,skipTies:false};
    if(/连胜|连赢/.test(ask)){
      const racer=pair.rows.find(r=>ask.includes(r.name+'最长')||ask.includes(r.name+'的最长'));
      if(racer){
        const projected=pairProjection(ask,{...pair,metric:'wins',racer:racer.name});
        if(projected)return projected;
      }
    }
    return pairedDialogue(ask,pair);
  }
  if(previous){
    const q=text.replace(/[。？！?]/g,'').replace(/^(?:如果|这时|现在|若|改为|那么|那就)/,'');
    const names=previous.rows.map(x=>x.name);
    if(previous.metric==='wins'){
      const policy=/^(?:遇到|碰到)?(?:平局|平手|打平)(?:就|改成|改为)?(忽略|跳过|略过|不算这局|当这局不存在|打断|中断)(?:[，,](?:继续算|改算|再算|看)([一-龥]{1,4}))?$/.exec(q);
      if(policy && (!policy[2] || names.includes(policy[2])))
        return renderPair({...previous,racer:policy[2]??previous.racer,skipTies:!/打断|中断/.test(policy[1])});
    }
    const who=names.find(n=>q.includes(n+'最长连胜')||q.includes(n+'的最长连胜'));
    if(who && /平局打断|平手打断|平局跳过|跳过平局/.test(q) && !/减|同时|分别|不打断|不跳过/.test(q))
      return renderPair({...previous,racer:who,metric:'wins',skipTies:q.includes('跳过')});
    if(previous.metric==='wins' && /^(?:碰到|遇到)?(?:平手|平局)(?:就|改为|改成)?(跳过|打断)(?:[，,]其他都?不改)?$/.test(q))
      return renderPair({...previous,skipTies:q.includes('跳过')});
    const change=[...q.matchAll(/([\p{Script=Han}]{1,4}?)(?:改名为|叫)([\p{Script=Han}]{1,4})(?=[，,。]|$)/gu)];
    if(change.length===2 && /最长连胜/.test(q) && names.every(n=>change.some(v=>v[1]===n)) && /最近|沿用|不变/.test(q) && !/打断|跳过|减/.test(q)){
      const rename=(name:string)=>change.find(v=>v[1]===name)?.[2]??name;
      const racer=rename(previous.racer);
      if(rename(names[0])!==rename(names[1]) && racer && q.includes(racer+'的最长连胜'))
        return renderPair({...previous,racer,minuend:rename(previous.minuend),metric:'wins',rows:previous.rows.map(row=>({...row,name:rename(row.name)})) as PairScope['rows']});
    }
    for(const n of names){
      const other=names.find(x=>x!==n)!;
      if(q.includes(n+'减'+other) && /秒差|总用时|净差|累计/.test(q) && !/连胜|反过来|不要|不算|平局|去掉|只算|前\d/.test(q))
        return renderPair({...previous,minuend:n,metric:'net',plus:/符号|正负/.test(q)});
    }
  }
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
    if(sameSheet && state.rows[0].name!==left.name)state.reversed=!state.reversed;
    state.rows=[left,right];
    ask=text.slice(matches[1].index!+matches[1][0].length);
  } else if (/[:：]\s*(?:DNF|\d)/i.test(text)) return; // Reject an unparsed replacement row.
  if (!state) return;
  if(!matches.length && !/减法顺序|相减顺序|被减数|减数|减号/.test(ask)){
    const {order,rest,conflict}=displayEdit(ask);
    if(conflict)return;
    if(order && /两行|行序|显示顺序|展示顺序|上下位置|上下.*位置|表[里中]/.test(ask)){
      const next=orderPair(state.rows,!!state.reversed,order);
      state.rows=next.pair;
      state.reversed=next.reversed;
      ask=rest;
      if(state.metric==='wins' && /^(?:[，, ]|继续|仍然|还是|看的|看|只看|沿用|不变|原来|不改|[。！？?])+$/u.test(ask.replace(state.racer,'')) &&
        state.racer && ask.includes(state.racer))return renderPair(state);
    }
  }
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
  const sameDirection = /(?:仍按|沿用|保持)(?:刚才|之前|最新|原来)?的?方向|照原方向|谁减谁(?:不变|照(?:上轮|上次|原样))|方向(?:不动|不变|照旧)|(?:左右两边|减法|相减).{0,12}(?:刚才|顺序不变|前一题的顺序)/.test(ask);
  const reverse = reversesPracticeDifference(ask) || /^(?:现在|这次|再)?才?(?:反过来|倒过来|反向)减(?:[，,](?:保留|带|含)?(?:正负号|符号))?[。?？]?$/.test(ask);
  if(reverse && sameDirection)return;
  const ties = /跳平|平的|平局|打平|同秒|同分|平手|平分|一样快|相同耗时|两边同时到|碰到相同/.test(ask);
  const skip = /跳平|略[过去]|(?:跳|划|略)过去|跳过|忽略|不(?:中断|截断|打断|断|清零)|当作(?:空轮|没发生)|不清空|接着算|接起来|前后照接|接上|当作没比|拿开/.test(ask)
    || /(?:同秒|平手|平局|打平)[^，。；！？]{0,10}(?:跳开|跨过|视为空白轮)/.test(ask)
    || /(?:平局|平手|同秒|同分)(?:的)?(?:轮次|轮)?(?:过滤|滤|跳|略)掉/.test(ask);
  const skipByDescription = ties && /(?:视作|当作|当成|视为)(?:没发生|未发生|不存在|空轮)|不(?:让|使)连胜(?:归零|中断)|(?:胜场|连胜).{0,8}跨过.{0,5}连|(?:同秒|平局|平手)(?:轮)?不参与.{0,12}(?:拼|接)起来|(?:同秒|打平|平局)原地不动.{0,8}继续累加/.test(ask);
  const skipTies = skip || skipByDescription;
  const breaks = /断开|打断|中断|就断|断链|清零|从头数/.test(ask);
  // A metric mentioned as an aside (or as the reference time for a rule)
  // is not an output request. Keep it in ask for the tie-policy parser.
  const metricRequest = ask.replace(/(?:连胜|净差)(?:暂且|暂时|先)?(?:放一放|放一下|搁置)|(?:插问|问)(?:完)?(?:净差|连胜)(?:之)?前/g, '');
  const wantsWins = /最长几胜|连胜|连(?:续|着)?赢|接连赢|连续获胜|不间断胜场|那串胜场/.test(metricRequest)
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
    if (!state.racer || !mentioned.length && !resumesWins && !/同一人|原选手/.test(ask) && !/^(?:那|还是|如果|换规则|同(?:分|秒)|平(?:局|手)|打平|改|照旧|沿用|最长|最多)/.test(ask.trim())) return;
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
    if (/正(?:数|值|的).{0,4}[+＋]|(?:带|含|有)符号|正负号|正号/.test(ask)) state.plus=true;
    state.metric='net';
  } else return;

  return renderPair(state);
}

export function renderPair(state:PairScope):SheetReply|undefined {
  const actor=state.metric==='net'?state.minuend:state.racer;
  const first=state.rows.find(row=>row.name===actor);
  const other=state.rows.find(row=>row.name!==actor);
  const gaps=first && other && pairedGaps(first.times,other.times);
  if(!gaps)return;
  if(state.metric==='wins')return {answer:String(longestWins(gaps,state.skipTies)),scope:state};
  const n=netSeconds(gaps);
  return {answer:(n>0 && state.plus?'+':'')+String(n),scope:state};
}

// Normalize spoken attempt counts only in the question, never inside a submitted sheet.
function windowUnits(question: string): string {
  const digits = '零一二三四五六七八九';
  return question.replace(/(?<![零〇一二两三四五六七八九十百千万])([一二两三四五六七八九十]+)(?=\s*(?:把|次(?=一窗|练习|训练|记录|按|为|算|可|窗|还原|成绩|计时|[，。；！？,;\s]|$)))/g, (word: string) => {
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
    const perWindow = /([1-9]\d{0,2})\s*(?:把|次|个)(?:(?:相邻|连续)的?(?:成绩|还原)?)?\s*(?:长的(?:滑窗|窗口)|(?:才)?(?:是|算|为|作|做|凑成|构成)?(?:一|1)(?:个)?(?:可?重叠)?窗)/g;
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
  const inline=/^(?:记录|序列)\s*((?:\d+(?:\.\d{1,2})?|DNF)(?:、(?:\d+(?:\.\d{1,2})?|DNF))+)[，,](.+)$/i.exec(text);
  if(inline){
    const clause=windowUnits(inline[2]);
    const limit=/(不超过|低于|小于等于|严格小于)(\d+(?:\.\d{1,2})?)秒/.exec(clause);
    const width=/(?:连续)?(\d+)把(?:一窗|算一窗|的重叠窗口)/.exec(clause);
    const times=readTimes(inline[1]);
    const bound=limit && centiseconds(limit[2]);
    if(times && times.length<=500 && limit && bound && width && +width[1]>0 && +width[1]<=500 &&
      /达标段/.test(clause) && !/不重叠|排除|剔除|跳过|各自|且|另|或者|只看|忽略|去掉/.test(clause)){
      const state:TargetScope={kind:'practice-target',times,width:+width[1],limit:bound,
        inclusive:/不超过|等于/.test(limit[1]),metric:/各达标段及窗口数|每段窗口数/.test(clause)?'segment-windows':'range-windows'};
      return renderTarget(state);
    }
  }
  if(previous){
    const q=windowUnits(text).replace(/[。？！?]$/,'');
    const width=/^(?:窗宽(?:扩大到|改为|缩小到)|改)(\d+)把(?:成窗)?(?:[，,]门槛没变)?[，,](?:仍然)?只(?:报|要)(?:窗口总数|数字)$/.exec(q);
    if(width && +width[1]>=1 && +width[1]<=500)return renderTarget({...previous,width:+width[1],metric:'windows'});
    const bound=/^(?:门槛改到|边界)(\d+(?:\.\d{1,2})?)秒[，,]?(?:含等号|也合格)[，,](?:仍)?只(?:回|要)(?:个数|总窗数)$/.exec(q);
    const seconds=bound && centiseconds(bound[1]);
    if(seconds)return renderTarget({...previous,limit:seconds,inclusive:true,metric:'windows'});
    if(/^(?:恢复到)?每一?段的(?:起止|首尾把序)和窗口数(?:都补回来[，,]别落掉短段)?$/.test(text.replace(/[。？！?]$/,'')))
      return renderTarget({...previous,metric:'segment-windows'});
  }
  // Separate a labelled series from the following threshold clause
  // before scanning it for numbers. Otherwise the limit becomes a solve.
  // Only convert numbers with units in the condition, never solve rows.
  text=text.replace(/^(?:训练)?(?:用时|成绩|记录)(?=\s*(?:\d+(?:\.\d{1,2})?|DNF)\s*[,，、])/i,'记录：')
    .replace(/^按(?:原始|记录|出手)?顺序[，,:： ]+\s*(?=\d|DNF)/i,'记录：')
    .replace(/等于(?:门槛|阈值|上限)(?:也|就)(?:合格|达标|算)/g,'含等号')
    .replace(/(?:各|每)段(?:的)?起止(?:把号|把序)?(?:和|与|及)(?:重叠)?窗口数/g,'每段起止把序和每段窗口数')
    .replace(/(?:连续)?([一二两三四五六七八九十\d]+)把(?:算|为)一窗(?=[，,。]|$)/g,'窗宽$1把')
    .replace(/^(?:我)?(?:练了|练习了|测了|计时了)([一二三四五六七八九十两\d]+)(把|次)(?=\s*[:：])/,'$1$2用时')
    .replace(/(?:每一把|单把)(?=\s*(?:低于|不超过|至多|小于))/,'每把');
  const labelled=/^(?:以下|下面|这里)?(?:是|为)?(?:这)?([一二三四五六七八九十两\d]+)(?:把|次)(?:训练)?(?:成绩|记录|用时)\s*(?:为|是|[:：])?\s*((?:\d+(?:\.\d{1,2})?|DNF)(?:\s*[,，、]\s*(?:\d+(?:\.\d{1,2})?|DNF)){2,})\s*秒?\s*(?:[。；;]|[,，](?=\s*(?:单次|每把|低于|小于|不超过|至多|门槛)))/i.exec(text);
  if(labelled){
    if(Number(windowUnits(labelled[1]+'把').slice(0,-1))!==labelled[2].split(/[,，、]/).length)return;
    text='记录：'+labelled[2]+'。'+text.slice(labelled[0].length);
  }
  text=text.replace(/((?:记录|成绩|训练|用时)(?:为|是))\s*(?=\d)/,'记录：')
    .replace(/(\d|DNF)\s*秒?\s*[,，](?=\s*(?:每把|单次)?(?:低于|小于|不超过|至多|门槛))/i,'$1。')
    .replace(/卡在(\d+(?:\.\d+)?)秒的?都?不算达标/,'等于$1秒排除')
    .replace(/(?:总共|一共|共有|合计)?(?:有)?几窗(?=[?？。]|$)/,'窗口总数')
    .replace(/([一二两三四五六七八九十0-9]+)把(?:达标|合格|连续)?才?(?:算|为|作)一窗/g,'窗宽$1把')
    .replace(/总窗口数/g,'窗口总数')
    .replace(/该段窗口数/,'每段窗口数')
    .replace(/窗数仅报数字/,'只报窗口总数')
    .replace(/每([一二两三四五六七八九十\d]+)把一窗/,'窗宽改为$1把')
    .replace(/(小于等于|小于|低于|不超过|至多|等于|正好|恰好|刚好|门槛为)([一二三四五六七八九十])秒/g,
      (_,op:string,n:string)=>op+'零一二三四五六七八九十'.indexOf(n)+'秒')
    .replace(/严格小于(?!等于)/,'严格低于')
    .replace(/(刚好|恰好|正好)等于(?=\d)/,'$1')
    .replace(/(秒的?)也计上/,'$1也算')
    .replace(/([一二三四五六七八九十])秒整/g,(_,n:string)=>'零一二三四五六七八九十'.indexOf(n)+'秒整')
    .replace(/(\d+)秒整不再算达标/,'等于$1秒排除')
    .replace(/(窗宽)设为/,'$1改为')
    .replace(/连续([一二三四五六七八九十两\d]+)把记一窗/,'连续$1把算一窗')
    .replace(/每个达标段的把序起止/,'每段起止把序')
    .replace(/段内窗口数/,'每段窗口数')
    .replace(/((?:记录|成绩|训练)\s*)(?:为|是)?\s*((?:\d+(?:\.\d{1,2})?|DNF)(?:\s*[,，、]\s*(?:\d+(?:\.\d{1,2})?|DNF)){2,})\s*秒?\s*[，,](?=\s*(?:单次)?(?:低于|小于|不超过|至多|门槛))/i,'$1：$2。')
    .replace(/([一二两三四五六七八九十\d]+)个连续达标算一窗/,'连续$1把算一窗')
    .replace(/(?:起点、终点|起始和结束)/,'起止把序')
    .replace(/各自的窗口数/,'每段的窗口数');
  if(previous){
    const bound=/^(?:把|将)?等于\s*(\d+(?:\.\d{1,2})?)秒的?(?:这次|这回|现在)?(?:先|也)?(排除|剔除|计入|纳入)(?=[，,。！？?]|$)/.exec(text);
    if(bound){
      if(centiseconds(bound[1])!==previous.limit)return;
      text=(/排除|剔除/.test(bound[2])?'不含等号':'含等号')+text.slice(bound[0].length);
    }
  }
  const row=/(?:训练|流水|记录|成绩|用时|复盘)\s*(?:[（(](?:单位[:：]?\s*)?秒[）)])?\s*[：:]\s*([^。；;！？?\n]+)/.exec(text);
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
  const segmentScope=/(?:分|逐|各|每|按)段/.test(ask);
  const ranges=segmentScope && /首尾|两端/.test(ask) || /两端把号|第一把到最后一把|起止|首尾把序|首把.{0,6}末把|每段.*(?:把序|和窗口)|区间/.test(ask);
  const wantCount=/窗口(?:总数|数|个数)|窗口.{0,6}(?:多少|几个)|数.{0,18}窗口|区间和窗口|区间和个数|区间\|个数/.test(ask);
  if (ranges && /最长|最短|首次|哪段最多|不要(?:区间|窗口)|先.{0,5}窗口.{0,8}再/.test(ask)) return;
  if (ranges && groups || /窗口数\s*[/／]\s*段数/.test(ask)) return;
  // Mentioning the window while editing its width or the threshold does
  // not discard a previously requested column. An explicit selection does.
  const segmentsAndWindows = /(?:达标段|连续段|各段|每段|区段|分段)\s*(?:以及|和|与|及|、)\s*(?:重叠)?(?:窗口|滑窗)/.test(ask);
  const localWindowCount = /(?:这段|本段|它|这一段)(?:自己的|自己|能放)?(?:几(?:个)?|多少(?:个)?)?(?:重叠)?窗口/.test(ask);
  const perSegment = !!previous && /(?:每|各|逐|按)段[^，,。；]{0,12}(?:把序|范围|起止)[^，,。；]{0,6}(?:和|及|与|、)(?:各段)?(?:窗|窗口|滑窗)(?:数|个数)/.test(ask) ||
    !!previous && segmentScope && ranges && wantCount && !/总共|总数|合计|一共|共计|加起来|总窗口/.test(ask) &&
    /(?:每|各|逐)段[^，。；,]{0,18}(?:起止|把序|区间)[^，。；,]{0,6}(?:重叠)?(?:窗口|滑窗)数/.test(ask) ||
    segmentScope && /(?:各自|各段|每段|各区间)(?:的)?(?:重叠)?(?:滑窗|窗口|窗)(?:数|个数)/.test(ask) || /(?:各|每)段(?:的)?(?:重叠)?窗口数/.test(ask) || segmentFormat || localWindowCount || /(?:各段|每段|各区间)(?:各自|分别|各)?(?:有|含|包含|能放下|可放下)?(?:几(?:个)?|多少(?:个)?|的)(?:重叠)?(?:窗口|滑窗)|(?:分别|逐段|各自)(?:列出|统计|算出|计算|列|算|的)?(?:重叠)?(?:窗口|滑窗)/.test(ask);
  const lastCombined = previous?.metric === 'both' || previous?.metric === 'range-windows' || previous?.metric === 'segment-windows'
    ? previous.metric : previous?.combinedMetric;
  const wantsBoth = /两项|双项|双列|两个(?:结果|字段)/.test(ask);
  const repeatsSingle = previous && ['windows','groups'].includes(previous.metric)
    && /(?:仍(?:然)?|继续|还是|照上(?:一条|轮)).{0,8}(?:只|仅)(?:写|给|填|报|留)(?:一(?:个|项))?(?:数|个数)/.test(ask);
  const keepMetrics = !!previous && (repeatsSingle || /两个条件|原格式|同样的格式|(?:上(?:一轮|次)|之前)(?:的)?格式|格式(?:也)?(?:照旧|沿用|不动|不变)/.test(ask));
  const hidesDetails = /(?:收起|略去|省略|不列|不要)(?:逐段|分段|各段)(?:表|明细|详情)|(?:逐段|分段)(?:表|明细|详情)收起/.test(ask);
  const totalOnly = hidesDetails && /合计|总数|总共|总个数/.test(ask) || /(?:全表|全组|(?:这些|所有|全部|每个|每一|各个|那几|这几|各)(?:区)?段|全部)(?:合起来|加起来|合计|总共|一共).{0,10}(?:窗口|滑窗)|(?:只|仅)(?:答|交|写|报|给|要)(?:窗口的?)?(?:合计数|总数)/.test(ask);
  const onlyWindows = /(?:只要|只报|只给|继续报)总数/.test(ask) && (!!previous || /窗口/.test(ask)) || totalOnly || /(?:只|仅)(?:看|给|报)(?:总共|一共)(?:有)?(?:几|多少)个窗口|窗口总数只(?:给|报|写)/.test(ask) || /(?:只|仅)(?:看|算|报|给|写|列|要|数|留|抄|填|显示|保留)(?:出)?(?:重叠)?(?:窗口|滑窗)/.test(ask);
  const onlyRanges = /(?:只|仅)(?:报|给|写|列|要)(?:出)?(?:各段|每段|区段|区间|起止)(?:的)?(?:起止)?(?:把序)?\s*(?=$|[。！？；，、\n])/.test(ask);
  let metric: TargetScope['metric'] | undefined;
  if (onlyWindows && onlyRanges) return;
  if (onlyWindows) metric='windows';
  else if (perSegment && (ranges || segmentFormat) && !onlyRanges && !/区间\s*\|\s*(?:个数|总数)/.test(ask)) metric='segment-windows';
  else if (onlyRanges) metric='ranges';
  else if (previous && /(?:零|0)(?:个)?(?:窗口?|滑窗)的?(?:区间|段)/.test(ask) && !/不列|不要|去掉|排除/.test(ask)) metric='segment-windows';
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
  const times=row?readTimes(row[1].replace(/秒\s*$/,'')):previous?.times;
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
  return renderTarget(state);
}

// A one-attempt threshold and overlapping runs share the same ordered sheet.
// Preserve rejected attempts as positions when the reader changes the projection.
function thresholdProjection(question:string,previous?:TargetScope):SheetReply|undefined{
  const q=question.replace(/\s+/g,'').replace(/[。？?！!]$/,'');
  // Separate the threshold predicate from the requested statistic.
  // Width one is an individual hit. Ranges and longest run use the
  // very same positional truth vector, including breaks for DNF.
  if(previous && previous.pendingNumber===undefined && previous.width===1){
    const inclusive=/^(?:刚好|恰好|卡在)?([一二两三四五六七八九十]|\d+(?:\.\d+)?)秒(?:整)?也(?:算进来|算|计入|包含)[，,]?(?:一共|有)?(?:多少|几)把$/.exec(q);
    if(inclusive){
      const token=inclusive[1];
      const limit=centiseconds(/\d/.test(token)?token:String('零一二三四五六七八九十'.indexOf(token.replace('两','二'))));
      if(limit===previous.limit)return renderTarget({...previous,inclusive:true,metric:'windows'});
      return;
    }
    const view=q.replace(/^按(?:上次|刚才|之前|原来)(?:的)?(含等号|不含等号)?(?:的)?(?:条件|标准|规则)[，,]?/,
      (s,b)=>b && previous.inclusive!==(b==='含等号')?s:'');
    if(/^(?:最长连续|连续最长)(?:达标|合格)(?:有|是)?几把(?:[，,？?]DNF(?:算|视为)?(?:中断|打断))?$/i.test(view)){
      const runs=targetRuns(previous.times,previous.limit,previous.inclusive);
      return {answer:String(Math.max(0,...runs.map(r=>r.length))),scope:previous};
    }
    if(/^(?:各段|每段|所有|两段)?(?:达标|合格)(?:段|区间)?(?:分别)?(?:对应|从)?第几把到第几把$/.test(view)){
      const runs=targetRuns(previous.times,previous.limit,previous.inclusive);
      if(view.startsWith('两段') && runs.length!==2)return;
      return renderTarget({...previous,metric:'ranges'});
    }
  }
  const filters=/^(?:(?:三阶|魔方)?(?:训练|练习)?(?:成绩|用时|数据)[为是：:]?)?(?:这几把[：:]?)?(?:([\d.、,DNF]+)秒?[，,])?(?:改成|改为|换成)?(严格低于|严格快于|快于|低于|小于|不超过|不大于|至多)(\d+(?:\.\d{1,2})?)秒(?:的|呢|吗)?[，,]?(有几把|共有多少把|(?:列出|给出|只报)(?:对应|达标)?把序)$/i.exec(q);
  if(filters){
    const times=filters[1]?readTimes(filters[1]):previous?.times;
    const limit=centiseconds(filters[3]);
    if(!times || times.length<2 || !limit)return;
    const inclusive=/不超过|不大于|至多/.test(filters[2]);
    return renderTarget({kind:'practice-target',times,limit,inclusive,width:1,metric:filters[4].includes('把序')?'starts':'windows'});
  }
  if(!previous || previous.pendingNumber!==undefined)return;
  const n=(s:string)=>Number(s)||' 一二三四五六七八九'.indexOf(s.replace('两','二'));
  const length=/^(?:每|改成|改为)?([一二两三四五六七八九\d]+)把连续达标算一(?:次|窗)[，,](?:能|可|允许)重叠[，,](只?有几次|只报总数|列出起点)$/.exec(q);
  if(length && n(length[1])>0 && n(length[1])<=500)
    return renderTarget({...previous,width:n(length[1]),metric:length[2].includes('起点')?'starts':'windows'});
  const replace=/^(?:把|将)?第([一二两三四五六七八九\d]+)把(?:替换成|换成|改为|改成)(\d+(?:\.\d{1,2})?秒|DNF)[，,](?:仍|依旧)?(?:可|允许)重叠[，,](?:报|给出|列出|只报)(各?窗口起点|窗口总数)$/i.exec(q);
  if(!replace)return;
  const index=n(replace[1])-1;
  const next=/^dnf$/i.test(replace[2])?null:centiseconds(replace[2].slice(0,-1));
  if(index<0 || index>=previous.times.length || next===undefined)return;
  const times=previous.times.slice();
  times[index]=next;
  return renderTarget({...previous,times,metric:replace[3].includes('起点')?'starts':'windows'});
}

export function renderTarget(state:TargetScope):SheetReply {
  const {times,width:n,compactRanges}=state;
  const runs=targetRuns(times,state.limit,state.inclusive);
  if(state.metric==='intervals'){
    const windows=runs.flatMap(r=>Array.from({length:countWindows(r.length,n)},(_,i)=>
      (r.start+i+1)+'-'+(r.start+i+n)));
    return {answer:windows.join(',')||'无',scope:state};
  }
  if(state.metric==='starts'){
    const starts=runs.flatMap(r=>Array.from({length:countWindows(r.length,n)},(_,i)=>i+r.start+1));
    return {answer:starts.join(',')||'无',scope:state};
  }
  if (state.metric === 'segment-windows') {
    const entries = runs.map(r => (r.start+1)+'-'+(r.start+r.length)+':'+countWindows(r.length,n));
    return {answer: entries.join(',') || '无', scope:state};
  }
  const count=totalWindows(runs,n);
  const spans = runs.map(r=>(r.start+1)+'-'+(r.start+r.length)).join(',') || '无';
  if (state.metric === 'range-windows') {
    const answer = compactRanges ? spans+'|'+count : `达标区间为 ${spans}。连续 ${n} 把均达标的重叠窗口共 ${count} 个。`;
    return {answer,scope:state};
  }
  const result=state.metric==='ranges'?spans:
    state.metric==='both'?runs.length+'/'+count:state.metric==='windows'?String(count):String(runs.length);
  return {answer:result,scope:state};
}

// Tokenize edits independently from the sequence. No unbound number may
// silently become an attempt, threshold or window length.
function seriesProjection(text:string, prior?:TargetScope):SheetReply|undefined{
  if(prior?.pendingNumber!==undefined || text.length>1800)return;
  // Parse the measurement header independently of the activity. It may
  // name any timed process, but its row count must agree with the vector.
  const raw=text.normalize('NFKC').replace(/\s+/g,'');
  // Strip only the narration. Keep the declared length for verification.
  const described=raw.replace(/^(?:我|我们)?(?:刚才|刚刚|刚|一共)?(?:连续)?(?:练|记|测|做|计时|记录|完成)(?:了)?([一二两三四五六七八九十\d]+(?:次|把))[,;]?(?=(?:用时|时长|耗时|耗秒))/,'$1');
  const header=/^([一二两三四五六七八九十\d]+)(次|把)[\u4e00-\u9fff]{0,8}?(?:耗秒|耗时|用时|时长)(?:依次|分别)?(?:为|是|:)(?=\d|DNF)/i.exec(described);
  if(header && /前|后|排除|跳过|去掉|每|平均|其中|最后|最快|最慢/.test(header[0]))return;
  const q=windowUnits(header ? header[1]+'次记录:'+described.slice(header[0].length) : raw);
  const label=/^(\d+)(?:次|把)(?:练习|训练|成绩|计时|记录)(?:里|中|:)?/.exec(q);
  const data=label?q.slice(label[0].length):q.replace(/^(?:计时|训练|成绩)(?=序列)/,'');
  const list=/^(?:连续)?(?:成绩|用时|记录|序列|顺序|耗时)?(?:依次|分别)?(?:是|为|:)?((?:\d+(?:\.\d{1,2})?|DNF)(?:、(?:\d+(?:\.\d{1,2})?|DNF))+)(?:秒)?[,。;](.+)$/i.exec(data);
  if(label && (!list || list[1].split('、').length!==Number(label[1])))return;
  if(!list && !prior)return;
  const times=list?readTimes(list[1]):prior?.times;
  if(!times || times.length<2)return;
  const previous=list?undefined:prior;
  let clause=list?list[2]:q;
  // Bind the requested axis before reducing the grammar. Window bounds
  // and run bounds refer to different views of the same immutable series.
  const intervals=/(?:各|每个|所有)?窗(?:口)?(?:的)?(?:起止|首尾)(?:位置|把序)?/.test(clause) && !/段|编号|起点|区间|总数|多少/.test(clause);
  if(intervals)clause=clause.replace(/(?:各|每个|所有)?窗(?:口)?(?:的)?(?:起止|首尾)(?:位置|把序)?/,'窗');
  clause=clause.replace(/(?:改为|改成)?(?:卡在|刚好|正好|恰好)(\d+(?:\.\d+)?)秒也(?:算|达标|合格)/g,'不超过$1秒')
    .replace(/重叠(?:照算|照旧|仍算)/g,'可重叠')
    .replace(/(?:恢复|回到)(?=严格|不超过|低于|小于)/g,'')
    .replace(/(?:包括|包含|保留)(?:凑不成窗|不足一窗|达不到窗宽|无法成窗)的(?:段)?/g,'每段窗')
    .replace(/(\d+)把宽/g,'窗宽$1把')
    .replace(/(?:就好|即可)(?=[。?!,;]|$)/g,'');
  // Width, threshold and requested view are separate dimensions. Bind
  // units first so a count can never be mistaken for a limit in seconds.
  clause=windowUnits(clause.replace(/(连续|相邻|每)([一两二三四五六七八九十\d]+)次/g,'$1$2把'))
    .replace(/(连续|相邻|每)(\d+)把(?:都|均)?(?=(?:严格)?[低小不快≤<])/g,'窗宽$2把')
    .replace(/(秒)(?:算作|算|计作|为)(?:一|1)个?窗口/g,'$1窗')
    .replace(/(?:收紧|放宽)(?:为|成|到)(?=(?:严格)?[低小不快≤<])/g,'')
    .replace(/(?:重新|恢复|再)?包含(?=[一二两三四五六七八九十\d]+秒)/g,'含')
    .replace(/(?:总共|一共)有几个/g,'总数');
  // Parse the dimensions before normalising the projection. A bare
  // inclusive/exclusive edit can restate a threshold without changing it.
  clause=windowUnits(clause.replace(/([一二两三四五六七八九十]+)秒/g,(_,n:string)=>windowUnits(n+'把').slice(0,-1)+'秒'))
    .replace(/(?:只)?把(上限|门槛|阈值)(?:放到|设为|改到|定到)/g,'$1改到')
    .replace(/(?:宽度|窗宽)(?:别改|不变|照旧|不动)/g,'')
    .replace(/(?:放开|加回|带上|算上)等号(?:也算)?/g,'含等号')
    .replace(/(?:每|连续|相邻)(\d+)把(?:就|才)?(?:算|成|记)(?:一|1)窗/g,'窗宽$1把')
    .replace(/(?:就算|才算)达标/g,'达标')
    .replace(/(?:包括|包含)(?:不够成窗|没有窗口|不成窗|不足一窗)(?:的段|的)?/g,'')
    .replace(/(?:按段|逐段)(?:列出|给出|列|报)?/g,'每段')
    .replace(/(?:写清|都列上|都列出|也列上)/g,'');
  if(previous && previous.metric==='segment-windows' && /所有段|每段|各段/.test(clause) &&
     !/窗|只|总数|几段|段数|仅/.test(clause))clause+='窗数';
  clause=clause.replace(/(?:严格)?不到(?=\d+(?:\.\d+)?秒)/g,'严格低于')
    .replace(/(\d+)把连续(?:均|都)?(?:达标|合格)(?:算|记|为)?(?:1|一)窗/g,'窗宽$1把')
    .replace(/(?:仍|继续)?含边界/g,'含等号')
    .replace(/(?:仍是|还是|仍为)(\d+)把(?=[,。;]|$)/g,'窗宽$1把');
  clause=clause.replace(/不含(\d+(?:\.\d{1,2})?)秒/g,'严格低于$1秒');
  // Resolve measurement, predicate and output-shape words separately.
  // Only convert a row-order question when it explicitly asks for ranges.
  clause=clause.replace(/恢复(?=严格低于)/g,'').replace(/展示方式/g,'方式')
    .replace(/从?第几(?:把|次)(?:到|至)第几(?:把|次)/g,'起止')
    .replace(/(?:每个?|各)(?:合格|连续合格|达标)段/g,'每段')
    .replace(/(?:别|不要)(?:漏掉|省略|略掉|漏|省去)(?:单把|短段|单次)(?:段)?/g,'')
    .replace(/(?:窗宽|滑窗|窗口)(?:长度)?(?:改成|调整为)?(\d+)把/g,'窗宽$1把')
    .replace(/(\d+)把的(?:滑窗|窗口)/g,'窗宽$1把')
    .replace(/(门槛|上限|阈值)(?:往[上下]移|下调|上调|调整)(?:至|到)/g,'$1改到')
    .replace(/等号(?:处理|规则|判定)?(?:不变|照旧)/g,'')
    .replace(/(?:都|全部)(?:合格|达标)(?=算|记|为)/g,'')
    .replace(/(?:连续|相邻)(\d+)把(?:合格|达标)?(?:算|记|为)(?:1|一)(?:次|窗)/g,'窗宽$1把')
    .replace(/(?:改成|改为)?每(\d+)把(?:统计|计算)(?=,|。|$)/g,'窗宽$1把')
    .replace(/(?:可以|允许)重叠/g,'可重叠').replace(/去掉等号/g,'不含等号')
    .replace(/(?:逐段|每段)列出/g,'每段').replace(/合格把序的起止/g,'起止')
    .replace(/各有几(?:个)?窗/g,'窗数').replace(/以及/g,'和')
    .replace(/只让(小于\d+(?:\.\d+)?秒?)的过/g,'$1')
    .replace(/(\d+)秒?也算达标/g,'等于$1秒也算')
    .replace(/别变|别动|不调整/g,'不变')
    .replace(/(连续\d+把)算一次(?=.*重叠)/g,'$1一窗')
    .replace(/每(\d+)把(?:做|为|算作|算|构成)(?:一)?窗(?:口)?/g,'窗宽$1把')
    .replace(/(?:这一项改掉|一起报|条件收紧到|条件放宽到)/g,'')
    .replace(/改成(?=窗宽)/g,'');
  // Normalize typed slots before binding them. Keep projection and predicate
  // independent: an explicit edit of the bound cannot reset the width.
  clause=clause.replace(/(?:各|每个)达标段/g,'每段').replace(/(?:有哪些|哪些还在)/g,'').replace(/原序号/g,'序号')
    .replace(/(门槛|阈值|上限)(?:提|降|上调|下调)到/g,'$1改到')
    .replace(/严格比较/g,'严格低于门槛')
    .replace(/(?:临界值|边界值)(?:不收|不算|排除)了?/g,'不含等号')
    .replace(/按当前条件|这时|刚才的|窗口要求|总共|一共/g,w=>w==='窗口要求'?'窗口':w.endsWith('共')?'共':'')
    .replace(/([窗宽长])改([一两二三四五六七八九十])(?=,|。|$)/g,(_,k:string,v:string)=>k+'改'+windowUnits(v+'把'));
  // Bind a restated boundary only if the numeric value matches the active one.
  if(previous){
    clause=clause.replace(/^(?:正好|恰好)(\d+(?:\.\d+)?)秒?也算(?:呢)?(?=[?。]|$)/,'$1也计入')
      .replace(/^(?:维持|沿用)含等号但/,'含等号,')
      .replace(/(每窗改成\d+)个/,'$1把');
    const bound=/^(?:重新)?(?:把)?(\d+(?:\.\d{1,2})?)秒?(也纳入|也计入|排除|挡在外)/.exec(clause);
    if(bound){
      if(centiseconds(bound[1])!==previous.limit)return;
      clause=(bound[2].startsWith('也')?'含等号':'不含等号')+clause.slice(bound[0].length);
    }
  }
  clause=clause.replace(/最多(?=\d+(?:\.\d+)?秒)/g,'不超过').replace(/才行|现在|各自|数量|边界照旧|要求|之后|短段也要|全列出/g,'').replace(/算一窗|算1窗/g,'窗').replace(/重叠窗总数/g,'窗口总数');
  // A question about the comparator is not permission to change it.
  if(/(?:含|算|包括|计入|包|要|是)不(?:含|算|包括|计入|包|要|是)|是否|要不要|算吗|含吗|[或还]是(?:否|不含|含等号)/.test(clause))return;
  if(!/窗|几[次把个]|把序|门槛|上限|达标|编号|序号|判定|合格|等号|等于|总数/.test(clause) ||
    /不(?:能|可|允许)?重叠|非重叠|跳过|忽略|不打断|步长|去掉|删除|第|分钟|毫秒|每隔|平均|解释|原因|概率|分别比较|求和|总用时|DNF/.test(clause))return;
  const values:number[]=[],widths:number[]=[];
  let inclusive=false,exclusive=false,conflict=false;
  const source=clause;
  const verdict=boundaryVerdicts(source);
  inclusive=verdict.included || /包含|仍算等号/.test(source) && !/不包含/.test(source);
  exclusive=verdict.excluded;
  // Capture units together with numeric spans. Never infer a window
  // length from a cutoff or the number of rows to output.
  clause=clause.replace(/(?:窗宽|窗长|窗口宽度|每个?窗(?:口)?)(?:只)?(?:需要?|调整|改|变|增加|缩小?|加大|扩大?)?(?:成|为|至|到)?(\d+)把?|(?:连续|相邻)(\d+)(?:把|次)|([0-9]+)把(?:达标)?(?:算|成|作|为)?一?窗/g,(_,a,b,c)=>{
    widths.push(Number(a??b??c));return '窗';
  }).replace(/(不超过|不大于|不高于|小于等于|严格低于|严格小于|低于|小于|严格快于|快于|≤|<|含|(?:时间)?(?:门槛|阈值|上限)(?:改|调|换)?(?:成|到|为)?|门槛把)(\d+(?:\.\d{1,2})?)秒?/g,(_,op,v)=>{
    values.push(centiseconds(v)??0);
    if(/^(?:不|小于等于|≤|含)/.test(op))inclusive=true;
    else if(/低于|小于|快于|</.test(op))exclusive=true;
    return '';
  }).replace(/(?:等于(\d+(?:\.\d{1,2})?)秒?|门槛本身)(?:的)?也?(不)?(?:接纳|接受|算上?|计入|达标|合格)/g,(_,v,neg)=>{
    if(v && centiseconds(v)!==(values[0]??previous?.limit))conflict=true;
    if(neg)exclusive=true;else inclusive=true;
    return '';
  });
  clause=clause.replace(/严格低于门槛/g,'').replace(/(?:从1|自1)(?:开始)?编号/g,'编号');
  if(conflict || inclusive && exclusive || !previous && !/窗/.test(source) && widths.length)return;
  if(/\d|[+\-]|[a-z]/i.test(clause) || widths.length>1 || values.length>1)return;
  const limit=values[0]??previous?.limit;
  const width=widths[0]??previous?.width??(!/窗/.test(clause)?1:undefined);
  const include=inclusive?true:exclusive?false:previous?.inclusive;
  if(!limit || !width || width>500 || include===undefined)return;
  if(/不含(?:等号)?/.test(clause))clause=clause.replace(/不含(?:等号)?/g,'');
  const bySegment=/段/.test(clause) && /窗/.test(clause);
  const indices=/编号|把序|序号/.test(clause) && !bySegment;
  if(indices && width!==1 || /段/.test(clause) && (!bySegment || /几段|段数|共多少段/.test(clause)))return;
  const count=/总数|总共|几[次把个]|窗数|多少|几窗/.test(clause) || !!widths.length && previous?.metric==='starts';
  if((indices || bySegment) && /只(?:报|要|给)?(?:总数|几窗|窗数)/.test(clause))return;
  const metric=intervals?'intervals':bySegment?'segment-windows':indices?'starts':count?'windows':previous?.metric;
  if(!metric || (!values.length && !widths.length && !bySegment && !indices && !intervals && !inclusive && !exclusive))return;
  // Do not take ownership of free-form questions or another domain's filters.
  if(clause.replace(/(?:只|仅)?(?:看|给|报)?总数|共?几[次把个窗]|给我|改成|改为|(?:把|按)?(?:单次|单把)|刚才|列出来|要求|改为|上限|处理|一次|个|窗(?:口)?宽度|达标段|区间|明细|首尾|各自|(?:别|不要)(?:丢掉|漏掉|忽略)(?:短的|短段)|起止|其他|其余|规则|仍带|这次|统计|方式|改回|仍算|接纳|如果|序列|严格|里|及|[才次共看]|不超过|不大于|不高于|换成|每个|有|更改|仍然|沿用|等号|门槛|窗宽|窗长|窗数|窗口|每段|各段|起止|编号|序号|把序|总数|总共|可重叠|允许重叠|重叠|达标|合格|判断|判定|标准|条件|符合|包含|进去|本身|连续|多少|几把|最后|保持|不动|不变|照旧|仍|一窗|也列|写全|列出|给出|现在|还是|所有|每把|单把|再|先|变成|计入|算|才|改|把|到|按|只|仅|报|要|总|窗|段|零|数|含|给|拆回|和|的|了|呢|[。,;?!]/g,''))return;
  return renderTarget({kind:'practice-target',times,limit,inclusive:include,width,metric,
    combinedMetric:bySegment?'segment-windows':previous?.combinedMetric});
}

// Parse one correction against a stable participant key. Display order
// never implicitly changes the operands of a signed measure.
function pairProjection(text:string, state:PairScope):SheetReply|undefined{
  if(text.length>140 || state.rows.length!==2)return;
  const q=windowUnits(text.replace(/\s+/g,'')).replace(/[。！？?]$/,'')
    .replace(/^问回/,'看').replace(/跳过不打断/g,'跳过')
    .replace(/截断/g,'打断').replace(/平局略过/g,'平局跳过').replace(/(平局|平手)(打断|跳过|中断)时/g,'$1$2')
    .replace(/不算胜也不断/g,'不断').replace(/最长几胜/g,'最长连胜几把').replace(/的约定/g,'').replace(/重算$/,'');
  const [a,b]=state.rows;
  if(state.metric==='net'){
    const layout=/^(?:交换|对调|调换)(?:列表中|表中)?(?:两行|行序|上下行)[，,]?(?:减法|方向|减法方向)(?:先)?(?:不动|不变|照旧)(?:[，,]带符号(?:给我|报出)?)?$/.test(q);
    const reverse=/^(?:把|将)?(?:净?差的?|减法|相减)(?:的)?方向(?:倒过来|反过来|对调|调转|掉转|反转)$/.test(q);
    if(layout || reverse)return renderPair({...state,rows:layout?[b,a]:[a,b],
      minuend:reverse?(a.name===state.minuend?b.name:a.name):state.minuend,plus:/带符号/.test(q)||state.plus});
  }
  if(a.name.includes(b.name)||b.name.includes(a.name))return;
  const row=state.rows.find(r=>q.startsWith(r.name));
  const edit=row && /^第(\d+)把(?:更正|修改|改|调整)(?:为|成|到)(\d+(?:\.\d{1,2})?)秒?(?:[，,](?:仍|还|继续)?(?:按|沿用)(?:原|原来|刚才|上次|之前|最新)的?(?:方向|减法|规则)(?:再算|重算)?)?$/.exec(q.slice(row.name.length));
  if(row && edit){
    const i=Number(edit[1])-1,value=centiseconds(edit[2]);
    if(i<0 || i>=row.times.length || !value)return;
    const next={...row,times:row.times.map((v,j)=>i===j?value:v)};
    const rows:PairScope['rows']=row===a?[next,b]:[a,next];
    return renderPair({...state,rows});
  }
  if(/\d|加|不要|不能|不跳|不算平|分别|反转|反过|换成|和|或/.test(q))return;
  const actor=state.rows.find(r=>q.includes(r.name));
  const other=actor===a?b:a;
  const move=actor && q.includes(actor.name) && /(?:排|摆|放)(?:在|到)?(?:首行|第一行|前面|最前)/.test(q);
  const remaining=q.replace(actor?.name??'','').replace(other.name,'');
  if(remaining.replace(/交换|上下行|前后行|第一行|前面|最前|首行|那行|排在|放在|放到|摆|仍然|继续|还是|刚才|沿用|原来|不变|照旧|方向|减法|用时小赢|最长|连胜|连赢|计胜|中断|打断|跳过|跳平|平手|平局|不断|重新|仍|把|的|既不|也|换|看|几|用|[，,。]/g,''))return;
  const rows:PairScope['rows']=move?[actor,other]:state.rows;
  if(state.metric==='net' && actor && /最长连胜|最长连赢/.test(q) && !q.includes(other.name) && !/减法|方向|交换/.test(q)){
    state={...state,metric:'wins',racer:actor.name};
  }
  if(state.metric==='net'){
    if(move && /减法|方向/.test(q) && !q.includes(other.name))return renderPair({...state,rows});
    return;
  }
  const skip=/跳过|跳平|不断/.test(q),stop=/打断|中断/.test(q);
  if(skip && stop || !skip && !stop && !move && !/连胜|连赢/.test(q))return;
  const racer=state.rows.find(r=>q.includes('看'+r.name)||q.includes(r.name+'最长'))?.name??state.racer;
  return renderPair({...state,rows,racer,skipTies:skip || !stop && state.skipTies});
}

// Bind the immutable table first, then independently update the selected
// statistic, participant and tie policy. An intervening view never clears
// an explicit tie policy. Unresolved or mixed requests use the full parser.
function pairedView(text:string,prior?:PairScope){
  let q=text.replace(/\s/g,'').replace(/[，。！？?,!]+$/,'');
  if(q.length>750 || /DNF|DNS|解释|原因|分别|同时|列|只报|过程|打乱顺序|交换|互换|调换|换行|改成\d|改为\d|第\d|不跳|不要|不忽略|不再|几秒钟以内/.test(q))return;
  const row=/([一-龥]{1,6}?)(?:为|用时|用|是|:|：)?(\d+(?:\.\d+)?(?:、\d+(?:\.\d+)?)+)秒?/g;
  const cells=[...q.matchAll(row)];
  let state=prior;
  if(cells.length){
    if(cells.length!==2 || prior || /[:：;；+]/.test(q))return;
    const records=cells.map(cell=>({name:cell[1].replace(/^(?:同一?打乱|同批)/,''),times:readTimes(cell[2])}));
    const [a,b]=records;
    if(!a.name || !b.name || a.name.includes(b.name)||b.name.includes(a.name)||
      !a.times || !b.times || a.times.length!==b.times.length || a.times.some(x=>!x) || b.times.some(x=>!x))return;
    q=q.replace(row,'').replace(/^(?:两人)?每把(?:更快|用时短)者胜[，,]/,'');
    state={kind:'practice-pair',metric:'net',minuend:'',racer:'',skipTies:false,plus:false,
      rows:[{name:a.name,times:a.times as number[]},{name:b.name,times:b.times as number[]}]};
  }
  if(!state || /\d/.test(q))return;
  const [first,second]=state.rows;
  if(!second || state.rows.length!==2 || ![first,second].every(x=>/^[一-龥]{1,5}$/.test(x.name)))return;
  const left=q.indexOf(first.name),right=q.indexOf(second.name);
  if(left>=0 && right>=0 && q.includes('减') && !/平|连|最大|最小|逐|每把|平均|反/.test(q)){
    const [x,y]=left<right?[first,second]:[second,first];
    if(!q.includes(x.name+'总耗时减'+y.name+'总耗时') && !q.includes(x.name+'总用时减'+y.name+'总用时') &&
       !q.includes(x.name+'减'+y.name) && !q.includes(x.name+'总用时减'+y.name))return;
    if(!/净差|总耗时|总用时|合计/.test(q))return;
    return renderPair({...state,metric:'net',minuend:x.name,plus:/带符号|正负/.test(q)});
  }
  if(left>=0 && right>=0)return;
  const racer=left>=0?first.name:right>=0?second.name:state.racer;
  if(!racer || !/连胜|连赢|平局|跳平/.test(q) || /最短|几段|起止|减|哪几|赢了几|总共|算胜场|算赢|算输|平局数/.test(q))return;
  const rule=q.replace(/不打断/g,'跳过');
  const skip=/跳过|忽略|跳平/.test(rule),reset=/打断|中断/.test(rule);
  if(skip && reset || !skip && !reset && !state.racer)return;
  if(rule.replace(racer,'').replace(/最长|连胜|连赢|平局|平手|跳过|忽略|跳平|不加胜|也|打断|中断|回到|再|仍然|仍|沿用|保留|只|改成|改为|看|算|这次|呢|几把|几次|多少|[，,]/g,''))return;
  return renderPair({...state,metric:'wins',racer,skipTies:skip||(!reset&&state.skipTies)});
}

function advancePracticeDialogue(question:string, previous?:QueryScope):SheetReply|undefined {
  if (question.length>8000) return;
  if((!previous || previous.kind==='practice-pair') && !/[+:：;；]|带正|带号|符号|正数/.test(question)){
    const view=pairedView(question,previous);
    if(view)return view;
  }
  // A pair of inline columns is a sheet too. Bind both identity keys
  // before interpreting the sign. Reject partial columns and extra tasks.
  const sheet=/^(?:(?:三阶)?(?:相同|同一|同一批)打乱[，,])?([一-龥A-Za-z]{1,8})(?:是|为)?([\d.]+(?:、[\d.]+)+)秒[，,]([一-龥A-Za-z]{1,8})(?:是|为)?([\d.]+(?:、[\d.]+)+)秒[，,]([^。？！?]+)[。？?]?$/.exec(question);
  if(sheet && sheet[1]!==sheet[3]){
    const [,left,x,right,y,ask]=sheet;
    const a=readTimes(x),b=readTimes(y);
    if(a && b && a.length===b.length && a.length<=500 && a.every(Boolean) && b.every(Boolean)){
      const minuend=[left,right].find(key=>ask.startsWith(key+'减'+(key===left?right:left)));
      if(minuend && /^(?:的)?(?:总用时|用时合计|累计时间)(?:差|相差)?(?:多少|几秒)$/.test(ask.slice(left.length+right.length+1)))
        return renderPair({kind:'practice-pair',rows:[{name:left,times:a as number[]},{name:right,times:b as number[]}],
          metric:'net',minuend,racer:'',skipTies:false,plus:false});
    }
  }
  if(!previous || previous.kind==='practice-target'){
    // Unitless measurements are admissible only when the user specifies
    // a numeric series and an overlapping success predicate. Keep edits
    // separate from the source vector, preserving DNF as an occupied slot.
    // Canonicalise boundary edits before either projection parser runs.
    if(previous){
      question=question.replace(/(?:不再接受|不接受|排除)刚好([一二两三四五六七八九十]+|\d+(?:\.\d+)?)秒/g,
        (_,n:string)=>'严格低于'+windowUnits(n+'把').slice(0,-1)+'秒');
    }
    const normalized=question.replace(/^(?:练习|训练)(?=用时\d)/,'').replace(/^(?:一串|一组)?数据(?=\s*\d)/,'序列')
      .replace(/每项(严格小于|不超过|低于|小于)(\d+(?:\.\d+)?)算成功/,'$1$2秒')
      .replace(/连续([一二两三四五六七八九十\d]+)项成功(?:是|算|计作)一窗/,'连续$1把算一窗')
      .replace(/(?:允许|可以)重叠/g,'可重叠');
    if(previous && previous.pendingNumber===undefined){
      // Short segments are still projected even when countWindows is zero.
      const detail=/^(.+?)[，,](?:段不够|不足|不满)([一二两三四五六七八九十\d]+)把(?:的段)?(?:也要|也得|也)(?:列|列出|保留)[。？?]?$/.exec(normalized);
      if(detail && Number(windowUnits(detail[2]+'把').slice(0,-1))===previous.width){
        const change=targetDialogue(detail[1],previous);
        if(change?.scope.kind==='practice-target' && change.scope.width===previous.width)
          return renderTarget({...change.scope,metric:'segment-windows',combinedMetric:'segment-windows'});
      }
      const correction=/^第([一二两三四五六七八九十\d]+)(?:项|把)(?:改为|改成|记为)(DNF|\d+(?:\.\d{1,2})?)秒?(?:会打断)?[，,](?:请)?(?:列出|给出|报)(?:所有|每个|各)?(?:成功|合格|达标)?段(?:和|及)(?:各自|每段)窗(?:口)?数[。？?]?$/.exec(question);
      if(correction){
        const pos=Number(windowUnits(correction[1]+'把').slice(0,-1))-1;
        const value=correction[2]==='DNF'?null:centiseconds(correction[2]);
        if(!Number.isInteger(pos)||pos<0||pos>=previous.times.length||value===undefined)return;
        const times=previous.times.slice();
        times[pos]=value;
        return renderTarget({...previous,times,metric:'segment-windows',combinedMetric:'segment-windows'});
      }
    }
    if(previous?.width===1 && /最长|第几把到第几把/.test(question)){
      const exact=thresholdProjection(question,previous);
      if(exact)return exact;
    }
    const parsed=seriesProjection(normalized,previous);
    if(parsed)return parsed;
  }else if(previous.kind==='practice-pair'){
    const parsed=pairProjection(question,previous);
    if(parsed)return parsed;
  }
  const projection=thresholdProjection(question,previous?.kind==='practice-target'?previous:undefined);
  if(projection)return projection;
  // Classify an equality edit before rejecting arbitrary sample deletions.
  // targetDialogue still verifies the value against the active limit.
  if(previous?.kind==='practice-target'){
    question=question.replace(/^(?:现在|这次|这回)?(?:把|将)?(?:正好|刚好|恰好)(\d+(?:\.\d{1,2})?)秒的?也?(?:不算了?|不计入|剔除|排除)(?=[，,。！？?]|$)/,'等于$1秒的排除');
  }
  if (question.includes('去掉') && /去掉/.test(question.replace(/(?:等号(?:先|再)?去掉|去掉等号)/g,''))) return;
  if (question.includes('排除') && /排除(?!正好踩线|踩线)/.test(question.replace(boundaryOutcome,'').replace(previous?.kind==='practice-target'?/^等于\s*(?:\d+(?:\.\d{1,2})?|[一二三四五六七八九十])秒的?(?:这次|这回|现在)?(?:先|也)?排除(?=[，,。！？?]|$)/:/^$/,''))) return;
  if (/为什么|解释|同时给原因|列出.*公式|分别算.*净差|成绩排名|官方|数据库|猜|翻译|换算(?!式)|平均|四舍五入|取整|百分|再加|抄错|改秒|改成绩|毫秒|分钟|\+2|只看前|最后几把|前\d+把|忽略.*失败|重新排序|逆序|中位|求和再除/.test(question)) return;
  return pairedDialogue(question,previous?.kind==='practice-pair'?previous:undefined)
    ?? targetDialogue(question,previous?.kind==='practice-target'?previous:undefined);
}

// Reloads and older saved messages can lack a checkpoint. Replay only the
// contiguous user instructions; an unrelated or unsupported turn clears the sheet.
export function practiceDialogueAnswer(question:string, previous?:QueryScope, history: AssistantMessage[]=[]):SheetReply|undefined {
  const reply=advancePracticeDialogue(question,previous);
  if (reply || previous || !history.length || question.length>8000) return reply;
  // Recover from the shape of the source data, not a second vocabulary
  // of follow-up commands which can drift from the transition parser.
  let recovered:PracticeScope|undefined;
  for (const turn of history.slice(-20)) {
    if (turn.role!=='user')continue;
    if (turn.images?.length || turn.content.length>8000){recovered=undefined;continue;}
    if (!recovered && !/(?:\d|dnf)[,，、/\s]+(?:\d|dnf)/i.test(turn.content))continue;
    recovered=advancePracticeDialogue(turn.content,recovered)?.scope;
  }
  return recovered ? advancePracticeDialogue(question,recovered) : undefined;
}
