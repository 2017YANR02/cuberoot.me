import {revisionJournal,quantityEdits,unresolvedFields} from './site_assistant_revision_state.js';
import {turnOperands} from './site_assistant_turn_brief.js';
import {activeBranch} from './site_assistant_branch.js';
import {arithmetic,exactExpression} from './site_assistant_contract.js';
import type {TurnDecision} from './site_assistant_decision.js';

// The only authoritative values are those supplied by the user. Never feed
// a published total back into the next calculation as a new operand.
const decimal=/\d+(?:\.\d+)?/g;
const clock=/\b([01]?\d|2[0-3])[:：]([0-5]\d)\b/g;
const numberWords='零一二三四五六七八九十';
// Bind the whole rate before interpreting any component digit. A second
// place or a decimal point represents tenths of a discount unit.
function discountRates(text:string){
  const rates=[];
  for(const [source,word] of text.matchAll(/(?<![.\d零一二三四五六七八九十点])([一二三四五六七八九](?:点?[零一二三四五六七八九])?|[1-9](?:\.?\d)?)\s*折/g)){
    const digits=word.replace(/[.点]/g,'').replace(/[零一二三四五六七八九]/g,d=>String(numberWords.indexOf(d)));
    rates.push({source,factor:Number('0.'+digits)});
  }
  // 折 gives the remaining proportion. 成 after a change verb
  // is a relative delta applied to the running amount, never the base.
  for(const [source,action,word] of text.matchAll(/(上涨|涨价?|上调|提高|增加|下调|降低|下降|降价?|减少)(?:了)?([一二两三四五六七八九1-9])成(?!本|绩|功|员|分|为|品|果|就|年|以上|以下|左右|多|半)/g)){
    const tenths=Number(word)||numberWords.indexOf(word.replace('两','二'));
    rates.push({source,factor:(10+(/降|下|减/.test(action)?-tenths:tenths))/10});
  }
  return rates.sort((a,b)=>text.indexOf(a.source)-text.indexOf(b.source));
}

export function hasCalculationInputs(text:string){
  const numbers=text.match(/\d+(?:\.\d+)?/g)?.length??0;
  if(numbers>=2)return true;
  if(numbers!==1 || !/\d(?:元|块|件|人|千克|克|米|升|公里)/.test(text))return false;
  return discountRates(text).some(r=>!/\d/.test(r.source));
}
// Feed the same dimensional conversions to the arithmetic plan and its
// interpreter. Restrict factors to explicitly named source and target units.
export function measureConversions(requests:string[]){
  const s=requests.join(' ').replace(/\s+/g,'').replace(/(\d+)分(?=\d+秒)/g,'$1分钟');
  // A rate names both a measure and a unit of time. Accept a bare
  // minute only in a duration context, never a count of points or money.
  const hourly=/时速|每小时|[米里]\s*[/／]小时/.test(s);
  const minutes=/分钟|\d分(?=钟|[,，。；;]|回程|返程)/.test(s) && !/分[数值钱币]|得分|评分|满分|角钱|元/.test(s);
  const units=[
    ['公里','米',1000],['千米','米',1000],['千克','克',1000],['公斤','克',1000],
    ['米','厘米',100],['小时','分钟',60],['分钟','秒',60],['升','毫升',1000],['千瓦','瓦',1000]
  ] as const;
  return units.filter(([from,to])=>{
    if(from==='小时' && hourly && minutes)return true;
    if(from==='千瓦')return /(?:^|[^千])瓦(?:灯|时|的|[，。；,]|$)/.test(s) && /千瓦时|度电|耗电.{0,5}度|每度/.test(s);
    if(to.includes(from))return s.includes(to) && s.replaceAll(to,'').includes(from);
    return s.includes(from) && (s.replaceAll(from,'').includes(to) ||
      from==='小时' && /每小时|时速/.test(s) && /多久|多长时间/.test(s));
  })
    .map(([from,to,factor])=>({from,to,factor}));
}
function elapsedMinutes(q:string){
  if(/时差|时区|早上|下午|凌晨|晚上|天后|跨月|隔天|航班|火车|次次日|前一天|提前|推迟|次日.*次日/.test(q))return;
  const pair=[...q.matchAll(clock)];
  if(pair.length!==2)return;
  const [start,end]=pair;
  const between=q.slice(start.index!+start[0].length,end.index);
  if(!/^\s*(?:到|至|~|～|—|-)\s*(?:次日|第二天|翌日)?\s*$/.test(between))return;
  const delta=(Number(end[1])-Number(start[1]))*60+Number(end[2])-Number(start[2])+
    (/次日|第二天|翌日/.test(between)?1440:0);
  return delta>=0 && delta<=1440 ? delta:undefined;
}

function register(requests:string[]){
  const values=new Set(['0','1','100']);
  const dimensions=requests.join(' ');
  // The two legs of a round trip supply a count, not a presumption
  // about equal speeds. The plan must still specify what gets doubled.
  if(/往返|来回|去程.{0,40}(?:回程|返程|回来)/.test(dimensions) &&
    /公里|千米|米|分钟|小时|时速/.test(dimensions))values.add('2');
  // Use the same conversion as the writer. A decimal price is executable
  // only when it was derived from an actual currency literal.
  for(const turn of turnOperands(requests))for(const {cents} of turn.amounts??[]){
    if(Number.isSafeInteger(cents))values.add(String(cents/100));
  }
  for(const {from,factor} of measureConversions(requests)){
    values.add(String(factor));
    for(const q of requests)for(const [,n] of q.matchAll(new RegExp('([一二两三四五六七八九十])'+from,'g')))
      values.add(String(n==='两'?2:numberWords.indexOf(n)));
  }
  const times=new Set<string>();
  // A ratio's denominator is a derived operand, just like a percentage
  // factor. Derive it locally from the stated terms, never from a draft.
  const ratios:{left:number;right:number;sum:number;turn:number}[]=[];
  for(const [index,q] of requests.entries()){
    if(/配比|比例|调配|混合|按.{1,15}分配/.test(requests[0]) && !/时间|时刻|点钟|小时|分钟|比分|比赛|概率|赔率|[.％%]/.test(q)){
      const parts=Array.from(q.matchAll(/(?<![0-9:：.比])([1-9]\d{0,4})\s*[:：比]\s*([1-9]\d{0,4})(?![0-9:：.比])/g));
      if(parts.length===1 && !/[:：比]\s*\d+\s*[:：比]/.test(q)){
        const [,a,b]=parts[0];
        const sum=Number(a)+Number(b);
        ratios.push({left:Number(a),right:Number(b),sum,turn:index+1});
        values.add(String(sum));
      }
    }
    for(const [,hour,minute] of q.matchAll(clock))times.add(Number(hour)+':'+minute);
    for(const n of q.replace(clock,' ').match(decimal)??[])values.add(n);
    // Ratios, percentages and fractional time units are operands, too.
    for(const [,percent] of q.matchAll(/(\d+(?:\.\d+)?)\s*[%％]/g)){
      const factor=arithmetic(percent+'/100')?.answer;
      if(factor)values.add(factor);
    }
    if(/一半|减半|一分为二|半(?:个|价|小时|分钟|圈|箱|票|米|桶|袋|千克)/.test(q)){
      values.add('2');
      values.add('0.5');
    }
    if(/半(?:个)?小时/.test(q))values.add('30');
    // Consume a mixed number as one literal in the stated unit.
    for(const [,word] of q.matchAll(/(?<![\d.零一二两三四五六七八九十百千万])([一二两三四五六七八九十]|\d{1,6})(?:个|圈|天|小时|米|公斤|千克|桶|袋|箱|分钟)半/g)){
      const whole=/^\d/.test(word)?Number(word):word==='两'?2:numberWords.indexOf(word);
      values.add(String(whole+0.5));
    }
    // Resolve a single unambiguous start/end pair before generation.
    // A clock literal must still never authorize unrelated clock digits.
    const minutes=elapsedMinutes(q);
    if(minutes!==undefined)values.add(String(minutes));
    for(const [,n] of q.matchAll(/([一二两三])刻钟/g)){
      values.add(String((n==='两'?2:numberWords.indexOf(n))*15));
    }
    // A discount is a ratio, not an amount. Never allow an arbitrary
    // intermediate total merely because the model wrote it in the plan.
    for(const {factor} of discountRates(q))values.add(String(factor));
    for(const [n] of q.matchAll(/(?<![零一二两三四五六七八九十百千万])[一二两三四五六七八九十](?=题|页|枚|位|名|倍|人|个|次|组|份|段|张|场|天|瓶|只|节|台|件|米|本|箱|轮|桶|辆|包|袋|排|把|分|小时|圈|套|块|班|桌|批|元)/g))
      values.add(String(n==='两'?2:numberWords.indexOf(n)));
  }
  return {values,times,ratios};
}

// The writer and evaluator must agree on the exact operand vocabulary.
// Keep clock literals separate: the digits in a time are not free inputs.
export function expressionInput(requests:string[]){
  requests=correctedInputs(requests)??requests;
  const {values,times,ratios}=register(requests);
  // Pair each edit with its own unit-bearing operands. A number in
  // another turn is neither a substitution nor a previously computed value.
  const timeline=requests.map((text,i)=>{
    const changes=i?quantityEdits(text):[];
    const discounts=discountRates(text);
    return {
    ...(changes.length?{changes}:{}),
    ...(discounts.length?{discounts}:{}),
    turn:i+1,text,subjects:[...new Set(text.match(/[甲乙丙丁]/g)??[])],elapsedMinutes:elapsedMinutes(text),quantities:text.match(/\d+(?:\.\d+)?(?:[:：]\d{2}|\s*(?:小时|分钟|公里|千米|厘米|千克|毫升|[年月日天分秒升克米元折人次本份包个%]))?/g)??[],
    };
  });
  // A change to the requested view is not a rollback. Bind comparison
  // operands to their snapshots before the model chooses a formula.
  const current=requests.at(-1)??'';
  const comparison=/第一版|最初|原始|原来|上(?:一)?版|上次|前一轮/.test(current) &&
    /相差|相比|比|差多少|快了|少了|多了|早|晚|差几/.test(current);
  const additive=timeline.filter(row=>/再(?:升|降|添|加|走|跑|等)|又加|多[走用上]|少[走用上]|增[加长]|缩短|延长/.test(row.text));
  const revisions=timeline.filter(row=>/改为|改成|更正|改到|缩为|换成|改由|改走/.test(row.text));
  const {bindings}=revisionJournal(requests);
  const context=timeline.length<2?undefined:{
    ...(bindings.length?{bindings}:{}),
    ...(comparison?{compareTo:/第一版|最初|原始/.test(current)?'初版':/上(?:一)?版|前一轮|上次/.test(current)?'前一版':'按原文确定比较基准'}:{}),
    ...(additive.length?{deltaTurns:additive.map(row=>row.turn)}:{}),
    ...(revisions.length?{replacementTurns:revisions.map(row=>row.turn)}:{}),
  };
  const subjects=timeline.at(-1)?.subjects;
  const focus=subjects?.length===1 && timeline.slice(0,-1).some(row=>row.subjects.includes(subjects[0])) &&
    new Set(timeline.flatMap(row=>row.subjects)).size>1 && !/比较|谁|多于|少于|相差|一共|合计|总共|两者|[比与和及]/.test(requests.at(-1)!)
    ?subjects[0]:undefined;
  return {...(context&&Object.keys(context).length?{edits:context}:{}),...(focus?{focus}:{}),...(ratios.length?{ratios}:{}),numbers:[...values],clocks:[...times],conversions:measureConversions(requests),timeline};
}

// A format retry sometimes returns just the executable expression. Give
// it the same interpreter and input allowlist as a delimited slot. Never
// adopt a literal answer, partial equation, or model-supplied intermediate.
export function expressionTemplate(raw?:string){
  if(!raw || raw.length>260)return raw;
  // Recover only a complete expression in a single presentation wrapper.
  // A mixed explanation, equality or claimed intermediate must not be executed.
  const plain=raw.trim().normalize('NFKC').replace(/−/g,'-');
  const wrapped=/^\x60\x60\x60(?:text|math|plaintext)?\s*\n([^\n\x60]+)\n\x60\x60\x60$/i.exec(plain)
    ?? /^\x60([^\n\x60]+)\x60$/.exec(plain);
  const body=(wrapped?.[1]??plain).trim().replace(/^(?:结果|答案|合计|总计|计算结果)\s*:\s*/,'');
  if(/^(?:\{\{[^{}\n]+\}\}|(?:[0-9(.+-]|ceil\(|floor\(|ratio\(|fraction\(|abs\(|mod\(|slack\(|time\()[0-9+*/×÷:(),. -]+)(?:[一-龥]{0,3}|%)?[。.]?$/.test(body))raw=body;
  // Accept a single result label, not arbitrary surrounding calculations.
  const labelled=/^(?:答案|总计|合计|结果|总量|计算结果|最终结果|总金额|总时间)\s*[为是：:]\s*(\{\{[^{}\n]+\}\}\s*[一-龥%]{0,4})[。.]?$/.exec(raw.trim());
  if(labelled)return labelled[1];
  // A single fenced function is already an execution program. Never
  // execute a free-form fragment or an unregistered literal.
  if(/[{}｛｝]/.test(raw))return raw;
  const operation=/^((?:ceil|floor|mod|slack|abs|fraction|ratio|time)\([0-9:, +*/×÷().-]{1,110}\))([一-龥]{0,3})[。.]?$/.exec(raw.trim());
  if(operation)return '{{'+operation[1]+'}}'+operation[2];
  const single=/^([\d +*/×÷().-]{3,120})(分钟|小时|千克|千米|毫升|公里|秒|元|米|克|升|人|件|份|张|本|个)?[。]?$/.exec(raw.trim());
  if(!single || !/\d\s*\)*\s*[+*/×÷-]/.test(single[1]) || /\d\s+\d/.test(single[1]))return raw;
  return '{{'+single[1]+(single[2]??'')+'}}';
}
function checkedExpression(expr:string,allowed:Set<string>){
  expr=expr.trim().replace(/^-/,'0-').replace(/\(\s*-/g,'(0-');
  // Only bounded decimal arithmetic. No code interpreter, identifiers,
  // exponent notation, implicit rounding or unvalidated intermediate totals.
  if(expr.length>120 || !/^[\d +*/×÷().-]+$/.test(expr))return;
  const operands=expr.match(decimal);
  if(!operands?.length)return;
  // Preserve decimal precision. Number conversion can alias long operands.
  const canonical=(s:string)=>s.includes('.')?s.replace(/0+$/,'').replace(/\.$/,''):s;
  if(operands.some(n=>!allowed.has(n))){
    const equivalents=new Set([...allowed].map(canonical));
    if(operands.some(n=>!equivalents.has(canonical(n))))return;
  }
  return expr;
}

function valueOf(expr:string,allowed:Set<string>){
  const normalized=checkedExpression(expandQuotients(expr),allowed);
  if(!normalized)return;
  if(/^\d{1,12}(?:\.\d{1,6})?$/.test(normalized))return normalized;
  return arithmetic(normalized)?.answer;
}

function quotient(expr:string,allowed:Set<string>){
  const normalized=checkedExpression(expandQuotients(expr),allowed);
  if(!normalized)return;
  return exactExpression(/^\d+(?:\.\d+)?$/.test(normalized)?normalized+'*1':normalized);
}

// A ratio inside arithmetic is an exact quotient, never the formatted
// "a:b" display. Expand only innermost binary operations. Their operands
// are still validated by the same literal and division-by-zero checks.
function expandQuotients(expr:string){
  for(let pass=0;pass<8;pass++){
    const match=Array.from(expr.matchAll(/\b(?:ratio|fraction)\(/g)).at(-1);
    if(!match)break;
    const start=match.index!+match[0].length;
    let depth=0,comma=-1,end=start;
    for(;end<expr.length;end++){
      if(expr[end]==='(')depth++;
      else if(expr[end]===')'){if(depth===0)break;depth--;}
      else if(expr[end]===',' && depth===0){if(comma!==-1)return expr;comma=end;}
    }
    if(end===expr.length || comma<=start || comma>=end-1)break;
    expr=expr.slice(0,match.index)+'(('+expr.slice(start,comma)+')/('+expr.slice(comma+1,end)+'))'+expr.slice(end+1);
  }
  return expr;
}

function evaluate(slot:string,{values,times}:Pick<ReturnType<typeof register>,"values"|"times">):string|undefined{
  slot=slot.normalize('NFKC').replace(/−/g,'-').replace(/\s*([(),:])\s*/g,'$1').trim();
  // Resolve integer period operations inside the same checked program.
  // Validate all literals before adding *any* intermediate to the bank.
  const period=/\b(gcd|lcm)\((\d{1,8}),(\d{1,8})\)/.exec(slot);
  if(period){
    if(slot.length>160 || (slot.match(decimal)??[]).some(n=>!values.has(n)) ||
      /[.)\w]$/.test(slot.slice(0,period.index).trim()) ||
      /^[.(\w]/.test(slot.slice(period.index+period[0].length).trim()))return;
    const a=BigInt(period[2]),b=BigInt(period[3]);
    if(!a || !b)return;
    let x=a,y=b;
    while(y)[x,y]=[y,x%y];
    const result=String(period[1]==='gcd'?x:a/x*b);
    if(result.length>12)return;
    if(period[0]===slot)return result;
    return evaluate(slot.replace(period[0],result),{values:new Set([...values,result]),times});
  }
  // Preserve exact quotients when no finite decimal exists. Both
  // arguments are checked using the same input vocabulary as other slots.
  // Expand nested operands independently. Adjacent calls are arithmetic,
  // not one outer ratio with an operator hidden in its denominator.
  const outer=/^(fraction|ratio)\((.*)\)$/.exec(slot);
  const fraction=outer && /^(fraction|ratio)\(([\d ()+*/.×÷-]+),([\d ()+*/.×÷-]+)\)$/.exec(
    outer[1]+'('+expandQuotients(outer[2])+')');
  if(fraction){
    const a=quotient(fraction[2],values),b=quotient(fraction[3],values);
    if(!a || !b || b.numerator<=0n)return;
    const numerator=a.numerator*b.denominator,denominator=a.denominator*b.numerator;
    let x=numerator<0n?-numerator:numerator,y=denominator;
    while(y)[x,y]=[y,x%y];
    const left=numerator/x,right=denominator/x;
    if(String(left).length>16 || String(right).length>15)return;
    if(fraction[1]==='ratio')return left+':'+right;
    return right===1n?String(left):left+'/'+right;
  }
  // Conventional unary ceil/floor and the two-argument form both consume
  // validated input operands. Avoid rounding before an integer boundary.
  const rounded=/^(ceil|floor)\(([^,]+)\)$/.exec(slot);
  if(rounded){
    const v=quotient(rounded[2],values);
    if(!v || v.numerator<0n)return;
    const n=(v.numerator+(rounded[1]==='ceil'?v.denominator-1n:0n))/v.denominator;
    return String(n).length<=15?String(n):undefined;
  }
  // Evaluate a bounded inner function before its enclosing arithmetic.
  // Validate the unexpanded literals first. A computed result must never
  // authorize an otherwise unregistered constant elsewhere in the input.
  const inner=/(?<![.\w])(?:ceil|floor|mod|slack|abs)\([\d .+*/×÷,-]+\)/.exec(slot);
  if(inner && inner[0]!==slot){
    if(slot.length>160 || /[)0-9.]$/.test(slot.slice(0,inner.index).trim()))return;
    if((slot.match(decimal)??[]).some(n=>!values.has(n)))return;
    const n=evaluate(inner[0],{values,times});
    if(!n || !/^\d{1,12}(?:\.\d{1,6})?$/.test(n))return;
    const expanded=slot.replace(inner[0],'('+n+')');
    return evaluate(expanded,{values:new Set([...values,n]),times});
  }
  const time=/^time\((\d\d?):([0-5]\d),(.+)\)$/.exec(slot);
  if(time){
    const [,hour,min,offset]=time;
    if(!times.has(Number(hour)+':'+min))return;
    const minutes=Number(valueOf(offset,values));
    if(!Number.isSafeInteger(minutes)||Math.abs(minutes)>1440)return;
    const t=(Number(hour)*60+Number(min)+minutes+1440)%1440;
    return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
  }
  // Quotient and packing slack must use the same integer capacity.
  const remainder=/^mod\(([^,]+),([^,]+)\)$/.exec(slot);
  if(remainder){
    const a=valueOf(remainder[1],values),b=valueOf(remainder[2],values);
    if(!a || !b || !/^\d{1,15}$/.test(a) || !/^\d{1,15}$/.test(b) || !BigInt(b))return;
    return String(BigInt(a)%BigInt(b));
  }
  const divide=/^(ceil|floor|slack)\(([^,]+),([^,]+)\)$/.exec(slot);
  if(divide){
    const a=valueOf(divide[2],values),b=valueOf(divide[3],values);
    if(!a || !b || ![a,b].every(v=>/^\d{1,15}(?:\.\d{1,8})?$/.test(v)))return;
    // Integer arithmetic in the finest unit. A binary float quotient
    // can round down even for an exact number of portions.
    const digits=Math.max(...[a,b].map(v=>v.split('.')[1]?.length??0));
    const scale=10n**BigInt(digits);
    const units=(v:string)=>{
      const [whole,fraction='']=v.split('.');
      return BigInt(whole)*scale+BigInt(fraction.padEnd(digits,'0'));
    };
    const total=units(a),size=units(b);
    if(!size)return;
    if(divide[1]==='slack'){
      const slack=(size-total%size)%size;
      const fraction=String(slack%scale).padStart(digits,'0').replace(/0+$/,'');
      return String(slack/scale)+(fraction?'.'+fraction:'');
    }
    return String(divide[1]==='ceil'?(total+size-1n)/size:total/size);
  }
  const abs=/^abs\((.+)\)$/.exec(slot);
  const value=valueOf(abs?.[1]??slot,values);
  return abs?value?.replace(/^-/,''):value;
}

// A sequence is a small acyclic program, not a list of assumed intermediate
// answers. Only earlier evaluated steps are addressable, never another slot,
// turn or model-supplied result. Each operation retains the arithmetic bounds.
function executeSteps(expr:string,bank:ReturnType<typeof register>){
  const parts=expr.split(';');
  if(parts.length===1)return evaluate(expr,bank);
  if(parts.length>8)return;
  const results:string[]=[];
  for(const part of parts){
    const refs=[...part.matchAll(/#([1-8])(?!\d)/g)];
    if(results.length && !refs.some(r=>Number(r[1])===results.length))return;
    if(refs.length>6 || refs.some(r=>!results[Number(r[1])-1]))return;
    const values=new Set(bank.values);
    // Validate literal operands before exposing the computed ones.
    const literal=part.replace(/#[1-8](?!\d)/g,' ').replace(clock,' ');
    if((literal.match(decimal)??[]).some(n=>!values.has(n)))return;
    const expanded=part.replace(/#([1-8])(?!\d)/g,(_,id:string)=>{
      const v=results[Number(id)-1];
      values.add(v.replace(/^-/,''));
      return '('+v+')';
    });
    const result=evaluate(expanded.trim(),{values,times:bank.times});
    if(!result)return;
    if(results.length===parts.length-1)return result;
    if(!/^-?\d{1,12}(?:\.\d{1,6})?$/.test(result))return;
    results.push(result);
  }
}

// One authoritative copy of each user turn. Normalization and the
// interpreter must use the same operand bank. Do not turn tentative
// entity bindings or a model's earlier subtotals into a parallel ledger.
export function calculationPacket(operands:ReturnType<typeof expressionInput>,unit?:string){
  const {timeline,numbers,clocks,conversions,ratios,focus}=operands;
  const events=timeline.map(({turn,text,discounts,elapsedMinutes})=>({turn,text,discounts,elapsedMinutes}));
  return {inputs:events.slice(0,-1),current:events.at(-1),requestedUnit:unit,focus,
    allowed:{numbers,clocks:clocks.length?clocks:undefined,conversions,ratios}};
}

// Only describe operations available to this particular writer. Scalar
// generation and a general explanatory comparison have different contracts.
export function programGuide(packet:ReturnType<typeof calculationPacket>,single:boolean){
  const input=[...packet.inputs,packet.current].map(row=>row?.text).join(' ');
  return [
    '只答 current 中的最后请求，包括全部子问。inputs 是按时间排序的原始题设。逐轮修改同一份状态，每一笔只用一次。discounts 中的 factor 是变化后的乘数，按先后顺序各乘一次。更正替换原值，增减从当时值起算，撤销仅消去指定操作。比较历史版本不回滚。区分变化量和新总量。',
    '用 {{四则算式}} 代替每个计算结果，单位在外。仅用 allowed 中的原数、半角括号和 + - * /。展开中间量，不心算填数，不写等式。若缺条件只问缺项。',
    packet.allowed.clocks?'时刻用 {{time(HH:MM,分钟增量算式)}}。第一项原样复制 allowed.clocks 中的锚点，第二项只写相对分钟数，倒推时取负号，不能填计算出的时刻或午夜以来总分钟。':'',
    /%|％|折|成|比|率|倍|平均|分数/.test(input)?'百分数用 {{分子算式/(分母算式)*100}}%，检查分母随条件的变化，区分合并加权和各组等权。问哪个比例更高必须明说对象，未问差距则不要附加差值。最简比用 ratio(a,b)，分数用 fraction(a,b)。':'',
    /组|至少|最多|每|余|装|分|整|批/.test(input)?'按所求量决定是否取整。可用 ceil(a,b) 向上取整、floor(a,b) 向下取整、mod(a,b) 余数、slack(a,b) 空位，分别以 a 为总量、b 为容量。':'',
    /周期|同时|同一|一起|相遇|相隔|共同|重合|间隔/.test(input)?'可用 lcm(a,b) 或 gcd(a,b)。分清次数与间隔数，核对首尾是否计入。':'',
    single?'只交付一个 {{算式}} 和要求的单位。':'按本轮要求写简短结论，需要时附依据。普通差距用 abs(算式)，问谁多或少须交代方向。'
  ].filter(Boolean).join('');
}

export const executionGuide='重放用户给出的操作，只在前次数据上修改本轮明确指定的字段，先落实每次发生的变化，再回答最后一问。不要把上一轮输出当输入。'+
  '生成简短中文答案模板。把每个待算数值用双花括号包住原始四则表达式，交给计算器代入。不要自行心算或同时写结果。'+
  '只能用题设原数及0、1、100、conversions提供的单位换算因子和半角 + - * / ( )。若多次重复有间隔且首尾不休息，间隔数为次数减1。每次操作需要重算。输入百分数先除100转为比例。件数、人数、把数必须是整数。占比、成功率等用 {{分子/分母*100}}% ，倍数用 {{第一项/第二项}}倍。仅两项之比用 {{ratio(第一项算式,第二项算式)}}，不要除以总量。最简分数使用 {{fraction(分子算式,分母算式)}}。支持 {{abs(表达式)}}、向上取整 {{ceil(总量,容量)}}、向下取整 {{floor(总量,容量)}}、取整后的余数 {{mod(总量,容量)}}、空位 {{slack(总量,容量)}}、时刻 {{time(HH:MM,增加分钟的算式)}}。把函数用在算式中时不要省略乘号。'+
  '共同周期用 lcm(a,b)，最大公因数用 gcd(a,b)，参数只用题设正整数。优先用一条带括号的完整算式。不要用井号、变量、分号、等号或多段计算。'+
  '单值只用一个槽，单位写在括号外。新值仅替换指定条件，添加量须累计，比较时保留此前所有变动。比较增减时须写方向和变化量。区分平均各组的比率和合并分母后求率。余量与补齐所需空位不同。不要输出草稿或思考过程。需要解释时另给关键依据。不能列式时据实回答，缺关键条件时提问。';

// A model can omit the delimiters around every expression, or
// concatenate a spurious equality with a valid answer. Recover only
// complete expression rows, using the same operand bank as typed slots.
export function checkedCalculation(turn:TurnDecision,draft:string){
  const question=turn.requests.at(-1)??'';
  const result=/[{}]/.test(draft)?renderExecution(turn,draft):draft;
  if(!result || /只(?:要|给|写)?(?:算式|表达式)|列式|不要算|不求值/.test(question))return result;
  const lines=result.trim().split('\n');
  if(lines.some(line=>{
    const eq=/^\s*(-?\d+(?:\.\d+)?)\s*[=＝]\s*(-?\d+(?:\.\d+)?)(?=\s*(?:[一-龥%]{0,3}[。！]?)\s*$)/.exec(line);
    return eq && Number(eq[1])!==Number(eq[2]);
  }))return;
  if(lines.length>8 || !/[*/×÷+]/.test(result) || /\d{4}-\d+-\d+/.test(result))return result;
  const expr=/^((?:[^0-9=＝：:]{1,24}[：:])?\s*)([0-9+*/×÷(). -]{3,140})\s*((?:平方|立方)(?:毫米|厘米|分米|千米|米)|[一-龥]{0,3}|%)[。]?$/;
  const fields=lines.map(line=>expr.exec(line));
  if(!fields.every(row=>row && /\d\s*\)*\s*[+*/×÷-]/.test(row[2])))return result;
  const unit=/(?:多少|几)((?:平方|立方)?(?:毫米|厘米|分米|千米|米)|毫升|千克|分钟|小时|公斤|公里|杯|份|盒|件|升|元|包|个|辆|人|本|袋|次|页|张)[呢啊了？?。]*$/.exec(question)?.[1];
  const last=fields.at(-1)!;
  if(fields.length>1 && (!last[1].trim() || !question.includes(last[1].split(/[：:]/)[0].trim())))return;
  const value=renderExecution(turn,'{{'+last[2].trim()+'}}'+(last[3]||unit||''));
  if(!value || /最多|至少|整[杯个件]|余下/.test(question) && /\d\.\d/.test(value))return;
  return value;
}
export function renderExecution(turn:Pick<TurnDecision,'requests'|'signed'>,raw:string){
  const active=correctedInputs(turn.requests)??turn.requests;
  const bank=register(active);
  // Restore a folded conversion inside a checked expression only if
  // the input has a literal in the source unit and the requested target
  // is explicit. Do not add converted numbers to the free operand bank.
  if(raw.includes('{{') && raw.length<=320)for(const {from,to,factor} of measureConversions(active)){
    const target=active.at(-1)??'';
    if(!(from.includes(to)?target.replaceAll(from,''):target).includes(to))continue;
    for(const m of active.join(' ').matchAll(new RegExp('(?<![.0-9+-])(\\d{1,8})\\s*'+from+'(?![厘毫千])','g'))){
      if(!bank.values.has(m[1]))continue;
      const converted=Number(m[1])*factor;
      if(!converted || bank.values.has(String(converted)))continue;
      raw=raw.replace(/\{\{[0-9+*/().\s-]{1,128}\}\}/g,slot=>
        slot.replace(new RegExp('(?<![.0-9])'+converted+'(?![.0-9])','g'),'('+m[1]+'*'+factor+')'));
    }
  }
  // Collapse only the explicit minor-to-major conversion inside a slot.
  // Never register a free standing 100-fold amount as a valid input.
  if(/元|角|毛/.test(active.at(-1)??'') && !/分币|多少分|几分/.test(active.at(-1)??'')){
    const cents=turnOperands(active).flatMap(row=>row.amounts?.map(a=>a.cents)??[]);
    if(cents.length)raw=raw.replace(/\{\{[^{}\n]{1,160}\}\}/g,slot=>
      slot.replace(/(?<=[{(×*+\-])(\d{1,10})[\/÷]100(?=[}×*+\-/)])/g,(expr,n:string)=>
        cents.includes(Number(n))?String(Number(n)/100):expr));
  }
  // Accept presentation-only variants before considering another inference.
  // Never split free text into executable parts or evaluate foreign syntax.
  // Some providers wrap a single executable expression in a math fence
  // or put the requested unit inside it. Unwrap only a complete scalar.
  const wrapped=/^\s*(?:\$\$|\$|\x60)(\{\{[^{}\n]{1,140}\}\})(?:\$\$|\$|\x60)\s*([一-龥]{0,3})\s*$/u.exec(raw);
  if(wrapped)raw=wrapped[1]+wrapped[2];
  raw=raw.trim().replace(/｛｛/g,'{{').replace(/｝｝/g,'}}')
    .replace(/\{\{([^{}\n]{1,160})\}\}/g,(_,body:string)=>'{{'+body.normalize('NFKC')+'}}');
  raw=raw.replace(/^\{\{([^{}\n]+?)\s*(分钟|小时|千克|千米|毫升|公里|秒|元|米|克|升|人|件|份|张|本|个)\}\}([。.]?)$/,(_,expr:string,unit:string,end:string)=>
    turn.requests.some(q=>new RegExp('(?<![千厘毫公美欧])'+unit).test(q))?'{{'+expr+'}}'+unit+end:raw);
  const q=turn.requests.at(-1)!;
  // Select the display dimension independently from the operation. In
  // particular "x is how many times y" isn't a request for "x:y times".
  if(!/最简比|几比几|比号|比值与|比例尺/.test(q)){
    raw=raw.replace(/^\{\{ratio\(([^{}]+)\)\}\}\s*(倍|分钟|小时|天|千克|千米|毫升|公里|厘米|秒|元|米|克|升|人|件|份|张|本|个|[×*]\s*100[%％])?[。.]?$/, (whole,args:string,unit?:string)=>{
      const expanded=expandQuotients('ratio('+args+')');
      if(unit && !unit.includes('100'))return '{{'+expanded+'}}'+unit;
      if(/几倍|多少倍/.test(q))return '{{'+expanded+'}}倍';
      if(/几分之几|最简分数/.test(q))return '{{fraction('+args+')}}';
      if(unit || /百分之几|百分比|百分数|占比|率(?:为|是)?多少|出席率|命中率|正确率|退货率|成功率/.test(q)){
        const percent=expanded+'*100';
        return valueOf(percent,bank.values)!==undefined?'{{'+percent+'}}%':'({{fraction('+percent+',1)}})%';
      }
      return whole;
    });
  }
  // A unit outside a quotient must not leave a multiplication in prose.
  raw=raw.replace(/^\{\{(ratio\([^{}]+\))\}\}\s*([*×/]\s*\d+(?:\.\d+)?)\s*(公里每小时|千米每小时|分钟|小时|秒|米|元|克|升|天)[。.]?$/,
    (_,term:string,factor:string,unit:string)=>'{{'+expandQuotients(term)+factor+'}}'+unit);
  const only=/只(?:要|给|报|写|输出|返回)(?:带符号的?)?(?:数值|数字|整数|纯数字)|(?:数字|给数)(?:即可|就行)|纯数字/.test(q);
  // A repeated scalar gloss is not a second source of truth. If the
  // whole response is a single executable value with an identical unit,
  // publish only the evaluated slot. Never discard other results or prose.
  const echo=/^(\{\{[^{}\n]{1,160}\}\})([一-龥]{1,4})[，,]\s*(?:即|也就是|也即|等于)\s*[+-]?\d+(?:\.\d+)?\2[。.]?$/.exec(raw);
  if(echo && /^(?:小时|分钟|秒|千克|克|千米|米|厘米|毫米|毫升|升|元|人|个|件|份|张|本)$/.test(echo[2]) &&
     !/分别|过程|解释|算式|原因|两种|同时/.test(q))raw=echo[1]+echo[2];
  // Reject prose that supplies its own result alongside an evaluated slot.
  // Outside slots only literal input references are permitted.
  const outside=raw.replace(/\{\{[^{}\n]{1,160}\}\}/g,' ');
  if(/#\d/.test(outside) || (outside.match(decimal)??[]).some(v=>!turn.requests.some(q=>q.match(decimal)?.includes(v))))return;
  // If a time-of-day expression is the sole requested endpoint, derive
  // its day offset from the same operands as the displayed clock.
  const endpoint=/\{\{time\((\d\d?):([0-5]\d),([^{}]+)\)\}\}/.exec(raw);
  if(endpoint && /跨天|跨日|过午夜/.test(q) && !/另|分别|时区|时差|星期|周[一二三四五六日天]/.test(q) &&
    (raw.match(/\{\{/g)??[]).length===1 && bank.times.size===1){
    const delta=Number(valueOf(endpoint[3],bank.values));
    if(Number.isSafeInteger(delta) && delta>=0 && delta<=1440){
      const next=Number(endpoint[1])*60+Number(endpoint[2])+delta>=1440;
      if(/^(?:不|是否|有没有|会不会|不会|会|次日|当天|当日|跨天|跨日|午夜)/.test(raw) && raw.replace(endpoint[0],'').length<24 &&
        !/原因|为什么|过程|解释|只|不写/.test(q) && /结束|几点|时刻|到达|时间/.test(q) && !/时长|多久|还有|剩余/.test(q))
        raw=(next?'会跨天，次日':'不会跨天，当天')+endpoint[0]+'。';
    }
  }
  // A writer can display two derivations followed by their difference.
  // Verify both expressions against the original register independently.
  // Permit only an exact restatement in the final subtraction, never a
  // rounded subtotal or a new operand visible to another calculation.
  const parts=[...raw.matchAll(/\{\{([0-9 ().+*/×÷-]{1,120})\}\}/g)];
  if(parts.length===3 && raw.match(/\{\{/g)?.length===3 &&
     /相差|差多少|差几|差额|节省|省多少|少用|多用|变化量|减少了多少/.test(q)){
    const pair=/^\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*$/.exec(parts[2][1]);
    if(pair){
      const [a,b]=parts.slice(0,2).map(m=>valueOf(m[1].trim(),bank.values));
      if(a===pair[1] && b===pair[2] && a!==b){
        const verified=arithmetic(a+'-'+b);
        if(verified)raw=raw.slice(0,parts[2].index)+'{{('+parts[0][1]+')-('+parts[1][1]+')}}'+raw.slice(parts[2].index!+parts[2][0].length);
      }
    }
  }
  let failed=false,slots=0;
  const answer=raw.trim().replace(/\{\{([^{}\n]{1,160})\}\}/g,(_,expr:string)=>{
    const result=executeSteps(expr.trim(),bank);
    slots++;
    if(result===undefined){failed=true;return '';}
    return turn.signed && Number(result)>0?'+'+result:result;
  });
  if(failed || !slots || slots>12 || /[{}]|NEED_TOOLS|[+\-]{2}\d/.test(answer))return;
  const scalar=/^([+-]?\d+(?:\.\d+)?)\s*(?:(?:平方|立方)(?:毫米|厘米|分米|千米|米)|[\p{Script=Han}]{1,3}|%)?[。.]?$/u.exec(answer);
  if(only && slots===1 && scalar)return scalar[1];
  // Restore the omitted label only when both the question and the
  // supplied quantities use a single compatible unit. No implicit scaling.
  if(slots===1 && /^[+-]?\d+(?:\.\d+)?$/.test(answer) && !/单位|不要|纯数|仅|数字|比值|倍数|换算|分别|符号|只报数|只写数/.test(q)){
    const unit=/^(?:.*?)(?:多少|几)(公里|千米|厘米|毫米|米|小时|分钟|秒|元|千克|页|台|人|张|册|件|题)(?:[?？。]|呢|啊|了|呀)*$/.exec(q)?.[1];
    if(unit){
      const family=[/公里|千米|厘米|毫米|米/g,/小时|分钟|秒/g,/千克|公斤|克/g,/元|角|分币/g].find(re=>new RegExp(re.source).test(unit));
      const seen=family?turn.requests.join(' ').match(family):undefined;
      if(!seen || seen.every(x=>x===unit))return answer+unit;
    }
  }
  // A change from surface area to perimeter resets the power of the
  // original length unit. Do not infer any conversion or mixed scale.
  if(!only && /周长|面积/.test(q) && !/单位|仅|比例|之比|几倍|百分|换算|只给|只报|增加了|减少了|相差/.test(q) &&
     !/周长.*面积|面积.*周长/.test(q) && /(?:^|周长|面积)(?:是|为|等于|变为|变成|是原来)?\s*\d+(?:\.\d+)?$/.test(answer)){
    const scales=new Set(turn.requests.join(' ').match(/公里|千米|厘米|毫米|分米|米/g));
    if(scales.size===1)return answer+(/面积/.test(q)?'平方':'')+[...scales][0];
  }
  return answer;
}

// Reduce changes on the selected branch. The prior assistant messages
// are display snapshots, never sources of claims or edit instructions.
export function activeRequests(requests:string[]){
  return activeBranch(requests,q=>q);
}

export function factConstraints(source:string,edits:string[]){
  // Status and publication of a replacement date are independent facts.
  // Fold the active branch chronologically. Mentioning an old status in a
  // question, a negation or a format directive is not a new decision.
  let suspended=false,postponed=false;
  const pending=unresolvedFields([source,...edits]).size>0;
  for(const [index,request] of [source,...edits].entries()){
    for(const clause of request.split(/[，,。；;！!]/)){
      if(!clause || /[？?]|是否|不要提|别提|不能出现|不要写|仍保留原/.test(clause))continue;
      if(/恢复(?:运行|上课|开放|原定)|照常|取消(?:该|这|上|前)|正常进行|不再取消|按原计划|改为开放|重新开放/.test(clause))
        suspended=postponed=false;
      else if(!/不再|并非|不是|未曾|不取消|别|不要/.test(clause)){
        if(/停课|取消|暂停|停办|停运|关闭|停用/.test(clause) && (!index || /现|改为|改成|决定|宣布|已经|仍|照旧|继续/.test(clause))){
          suspended=true;
          postponed=false;
        }
        if(/(?:改为|改成|确定|决定|是|已经|宣布)(?:仅|只|暂时)?(?:延期|推迟|延后)/.test(clause)){
          suspended=false;
          postponed=true;
        }
      }
    }
  }
  const removed=new Set<string>();
  for(const q of edits){
    const change=/(?:把|将)?[“「"]([^”」"]{1,32})[”」"](?:换|改|替换)(?:为|成)[“「"]([^”」"]{1,32})[”」"]/.exec(q);
    if(change){
      removed.delete(change[2]);
      if(!change[2].includes(change[1]))removed.add(change[1]);
    }
    if(/删除|去掉|移除|不[提写]|省略/.test(q) && /位置|地点|地址/.test(q)){
      for(const [,place] of source.matchAll(/(?:在|于|[，,、：:])([一-龥]{2,8})(?=拾获|捡到|发现|举行|举办)/g))removed.add(place);
    }
    if(/恢复|加回|还原|重新加/.test(q))removed.clear();
  }
  return {suspended,postponed,pending,removed:[...removed]};
}

// A literal correction supersedes an input, not every occurrence of its
// unit. Resolve only a single unique label. Do not
// collapse changes of state, comparisons, reversions or dependent totals.
export function correctedInputs(requests:string[]){
  if(requests.length<2 || requests.length>12 ||
    /恢复|还原|撤销|原来|最初|前后|前一|原值|原价|原任务|原计划|相较|比之前|之前的|相同的|按原|不改|不用改|不要改|没改|未改|别改|撤回|回到|相比|原始|改前|修改前|最早|起初|之前那|第一版|初版|两版|两个版本|百分|%|折扣|[:：]\d/.test(requests.join(' ')))return;
  const current=requests.slice();
  let changed=false;
  for(let i=1;i<current.length;i++){
    const edit=current[i];
    // A measurement bias corrects one original slot. Bind only an
    // unambiguous key and identical units, never an increase in activity.
    const correction=edit.replace(/(?:实际|其实)?比(?:原来|原先|原始|原)?(?:记载|记录|读数|登记|写的|记的)(多|少)(?=了?\d)/,(_,dir)=>dir==='少'?'记多':'记少');
    const bias=/^(?:把|将)?([一-龥A-Za-z]{1,12}?)(?:记|抄|填|读|报|算)(多|少)了?(\d{1,7})([一-龥]{1,3})(?=$|[，,。；;])/.exec(correction);
    if(bias && !/\d/.test(correction.slice(bias[0].length))){
      const [,key,sign,delta,unit]=bias;
      const prefix=current[0];
      const at=prefix.indexOf(key);
      const field=prefix.slice(at+key.length).match(/^([^，,。；;、\d]{0,6}?)(\d{1,7})(?!\d)/);
      if(at>=0 && at===prefix.lastIndexOf(key) && field && !/每|平均|比|多|少|超过|不足|至少|最多|约/.test(field[1]) &&
         !current.slice(1,i).some(s=>s.includes(key) && /\d/.test(s))){
        const pos=at+key.length+field[1].length;
        const tail=prefix.slice(pos+field[2].length);
        const value=Number(field[2])+(sign==='多'?-1:1)*Number(delta);
        if(value>=0 && tail.startsWith(unit) && /^(?:$|[、，,。；;])/.test(tail.slice(unit.length))){
          current[0]=prefix.slice(0,pos)+value+tail;
          current[i]=correction.slice(bias[0].length).replace(/^[，,。；;]/,'') || '按已更正的输入重算';
          changed=true;
          continue;
        }
      }
    }
    const literal=edit.match(decimal);
    if(!literal || literal.length!==1)continue;
    const m=/^([一-龥]{1,12}?)(?:看错了?[，,]?)?(末位|最后一位|末尾数字)?(?:更正为|改成|换为|改为|修正为|变更为|缩到|改到|调到|调整为|提高到|提升至|提速到|降到|降至|升至|是)(\d+(?:\.\d+)?)(?![\d.])/.exec(edit);
    if(!m || (!m[2] && m[0].endsWith('是'+m[3])) || /[负减增涨跌加降]/.test(m[1]))continue;
    const label=m[1].replace(/^把|^将/,'');
    const first=current[0];
    const fields=[...first.matchAll(decimal)];
    const places=fields.filter(f=>first.slice(0,f.index).split(/[，,。；;、\d]/).at(-1)?.includes(label));
    // Repeated subjects can own several quantities. A repeated mention
    // alone is not an assignment. Only resolve an adjacent value when
    // the edit identifies that attribute or a unique named field.
    const speed=m[0].includes('提速到');
    const concrete=fields.filter(f=>{
      const clause=first.slice(0,f.index).split(/[，,。；;、\d]/).at(-1)??'';
      if(!speed)return clause.endsWith(label);
      // An object may be mentioned again in a relative distance. Resolve
      // the speed slot only when the unit or a parallel rate is explicit.
      const noun=clause.replace(/(?:速度|时速)$/,'');
      const matches=noun===label || noun===label+'车' || noun===label+'船';
      if(!matches)return false;
      const suffix=first.slice(f.index!+f[0].length);
      if(/^(?:公里|千米|米)?每(?:小时|分钟|秒)/.test(suffix) || /速度|时速/.test(clause))return true;
      return /^(?:[,，。；;、]|$)/.test(suffix) &&
        /(?:每(?:小时|分钟|秒)|(?:每(?:小时|分钟|秒)(?:行驶?|跑|走)?|时速)\d+(?:\.\d+)?(?:千米|公里|米)?)[,，、]$/.test(first.slice(0,f.index!-clause.length));
    });
    const unique=places.length===1 && first.split(label).length===2;
    if(!label || (!unique && (!speed || concrete.length!==1)))continue;
    const field=unique?places[0]:concrete[0],old=field[0],start=field.index!;
    if(speed && (!concrete.includes(field) || !/时速|速度|每小时|每分钟|每秒/.test(first)))continue;
    if(/(?:提高到|提升至|调到|降到|降至|升至)/.test(m[0]) && !concrete.includes(field))continue;
    if(m[2] && m[3].length!==1)continue;
    const next=m[2]?old.slice(0,-1)+m[3]:m[3];
    const unit=/^(?:公里每小时|千米每小时|米每秒|公里|千米|厘米|分钟|小时|毫升|千克|秒|米|元|克|升|吨)/;
    const before=first.slice(start+old.length).match(unit)?.[0],after=edit.slice(m[0].length).match(unit)?.[0];
    if(after && before!==after || current.slice(1,i).some(s=>s.includes(label) && /\d/.test(s)))continue;
    if(speed && /(?:之后|途中|中途|接下来|分段|前半|后半|剩余|再过|先跑|先走|停留|已走|出发后|追上后)/.test(current.slice(0,i+1).join(' ')))continue;
    // Refuse implicit unit substitution, ranges and compound changes.
    if(/^[%％折]|^(?:至|到|[-~])\d/.test(edit.slice(m[0].length)) ||
      !/^\d+(?:\.\d+)?$/.test(next))continue;
    current[0]=first.slice(0,start)+next+first.slice(start+old.length);
    current[i]=edit.slice(m[0].length).replace(unit,'').replace(/^[，,。]/,'') || '按已更正的输入重算';
    changed=true;
  }
  return changed?current:undefined;
}

// For a closed two-option price comparison, derive the conclusion from
// exactly the same evaluated totals as the display. Keep the general
// writer for mixed currencies, multiple criteria and non-scalar offers.
function comparePriceIntent(question:string){
  if(!/便宜|省钱|划算|更省|费用低/.test(question) ||
     !/差|多少元|几元|省多少/.test(question) ||
     /原因|过程|解释|为什么|单价|每[件个斤公斤米]|单独|百分|折合|汇率|性价比|预算|只要|只给|表格|比较优|还是|不考虑|如何/.test(question) ||
     !/元|块钱/.test(question))return false;
  return true;
}

// For a binary choice request two independently executable totals. The
// writer identifies the alternatives but never computes the winner or gap.
export function pairedPriceGuide(requests:string[]){
  const question=requests.at(-1)??'';
  // A comparison may refer back to two sequential alternatives.
  // Do not infer a pair from a single quote or a list with more choices.
  const alternative=requests.length===3 && /哪个方案|哪种方案|哪个更|哪种更/.test(question) &&
    /元|块钱/.test(requests[0]) && /^(?:如果|若|换成|另一|改成|改为|先)/.test(requests[1]);
  if(!comparePriceIntent(question) || (!alternative && !/两(?:种|家|个|项|套)|二选一|二者|两者/.test(question)) ||
    /三种|第三|分别说明|[美澳欧港日加]元|千元|万元|亿元|折合|手续费率|四舍五入|取整|(?:折扣|优惠)上限|按件|区间|还有|顺便|并且/.test(requests.join(' ')))return;
  return '比较两个最终付款金额。只写两行：方案一（简短名称）：{{原始算式}}元 和 方案二（简短名称）：{{原始算式}}元。按用户提出的顺序，每行代入该方案完整的操作顺序，名称中不要写数字。由系统计算差额和推荐，勿自行生成。';
}

export function priceComparison(question:string,rendered:string){
  if(!comparePriceIntent(question) || rendered.length>280)return;
  const line=/^((?:方案|选项|方式|计划|商店|套餐)[甲乙丙丁一二三四A-D1-4])((?:[（(][^\d()（）\n]{1,20}[）)])?)\s*[：:]\s*(\d{1,9}(?:\.\d{1,2})?)\s*元?[。.]?$/;
  const entries=rendered.trim().split('\n').map(s=>s.trim()).filter(Boolean);
  if(entries.length<2 || entries.length>4 || entries.slice(2).some(s=>
    !/^(?:差额|差价|相差|差值|两者相差|(?:方案|选项|方式|计划|商店|套餐)[甲乙丙丁一二三四A-D1-4](?:更|最))/.test(s) ||
    /但|如果|条件|另|不含|要看|假设|前提|建议|除|税|不计|限制/.test(s)))return;
  const a=line.exec(entries[0]),b=line.exec(entries[1]);
  if(!a || !b || a[1]===b[1] || a[1].slice(0,-1)!==b[1].slice(0,-1))return;
  const difference=Math.round(Number(a[3])*100)-Math.round(Number(b[3])*100);
  const cheaper=difference<0?a:b;
  const conclusion=difference===0?'两者同价，相差 0 元。':
    cheaper[1]+cheaper[2]+'更省，相差 '+String(Math.abs(difference)/100)+' 元。';
  return entries.slice(0,2).join('\n')+'\n'+conclusion;
}
