import {assistantPhraseWords,readPracticeAttempts as parsePracticeAttempts,type AssistantAnswer} from '@cuberoot/shared/site-assistant';
import {averageOfN,meanOfN,timedAverageBreakdown,trimCount} from '@cuberoot/shared/timer/stats';
import type {QueryScope} from './site_assistant_context.js';
import type {Solve} from '@cuberoot/shared/timer/types';

// Canonicalize only a fully recognized label before a timed list. The shared
// reader still validates the count, units, penalties and requested operation.
function readPracticeAttempts(question:string){
  // Only an explicit, as-yet unapplied penalty belongs to this attempt.
  // Collapse its internal comma before the shared list reader splits times.
  if(/[+＋]/.test(question))question=question.normalize('NFKC')
    .replace(/(\d(?:秒)?)\s*\(\s*未(?:加罚|计入罚时)\s*,?\s*(?:需|须|应)\s*\+\s*2\s*(?:秒)?\s*\)/g,'$1(+2)')
    .replace(/(ao5)\s*[,。]?\s*(?:请)?(?:列出|给出|写出|说明)(?:具体|详细)?(?:计算)?(?:过程|步骤)[。.!?]?$/i,'$1');
  const direct=parsePracticeAttempts(question);
  if(direct || question.length>1200 || !/ao\d|mo\d|平均/i.test(question))return direct;
  const label=/^(?:我)?(?:刚刚?|今天|刚才)?(?:练完|做完|完成|记录|实测|测|练)?(?:一组[,，])?(?:以下是|如下是|这组|这一组|这轮)?(?:训练表|日志|计时器)?(?:里|中)?(?:按顺序|依次)?(?:有|记录了?)?([三五35](?:次|把|条))?(?:原始|实际)?(?:复原|练习|训练)?(?:计时|成绩|用时|记录|时间)?(?:分别|依次)?(?:是|为)?[:：]?\s*(?=\d|DN[FS])/i.exec(question.trim());
  if(!label?.[0] || !/(?:原始|实际|计时器|训练表|日志|刚|今天|以下是|如下是|这组|这一组|这轮|记录|练完|做完|完成|实测|按顺序|依次)/.test(label[0]))return;
  if(!/秒/.test(question))return;
  return parsePracticeAttempts('训练'+(label[1]?.replace('条','次')??'')+'成绩为'+question.trim().slice(label[0].length));
}

export function suppliedAverage(tokens:string[],n:3|5) {
  // The timer consumes the last n solves. A submitted round instead has
  // exactly n values. Never silently drop leading attempts or parse a suffix.
  const inputs=timedInputs(tokens);
  if(inputs.length!==n || !inputs.every(v=>/^(?:\d+(?:\.\d{1,3})?|DN[FS])$/i.test(v)))return;
  const solves:Solve[]=inputs.map((text,i)=>({id:String(i),ts:i,event:'333',scramble:'',
    penalty:/^DNF$/i.test(text)?'DNF':/^DNS$/i.test(text)?'DNS':'ok',
    timeMs:/^DN[FS]$/i.test(text)?0:Math.round(parseFloat(text)*1000)}));
  if(solves.some(s=>s.penalty==='ok'&&(!Number.isSafeInteger(s.timeMs)||s.timeMs<=0||s.timeMs>86_400_000)))return;
  const actual=n===5?averageOfN(solves,n):meanOfN(solves,n);
  // Verify independently against exact decimal input, without sorting,
  // floating point division or reusing the timer's exclusion indices.
  const finite=inputs.filter(t=>!/^DN/i.test(t)).map(t=>{
    const [seconds,fraction='']=t.split('.');
    return Number(seconds)*1000+Number(fraction.padEnd(3,'0'));
  });
  if(finite.length<(n===5?4:3))return actual===Infinity?actual:undefined;
  const sum=finite.reduce((a,b)=>a+b,0) -
    (n===5 ? Math.min(...finite)+(finite.length===5?Math.max(...finite):0) : 0);
  const unit=sum>=1_800_000?1000:10;
  return actual===Math.floor((sum+1.5*unit)/(3*unit))*unit?actual:undefined;
}

/** Four completed solves and a target trimmed mean, all measured in hundredths. */
function lastAo5Limit(question:string,lang:'zh'|'en') {
  const seconds=String.raw`(\d{1,4}(?:\.\d{1,2})?)`;
  const sep=String.raw`\s*秒?\s*[,，、和]\s*`;
  const pattern=new RegExp('^(?:我(?:要|想要)|目标(?:是)?)?(?:五把平均|Ao5(?:目标)?(?:平均)?)\\s*'+seconds+'\\s*秒[，,。]前[四4]把(?:是|为)?\\s*'+[seconds,seconds,seconds,seconds].join(sep)+'\\s*秒?[，,。]最后一把(?:最慢|最多)(?:能|可以|是)?多少(?:秒)?[？?。]?(?:按\\s*Ao5[。.]?)?$','i');
  const match=pattern.exec(question.trim());
  if(!match) return;
  const [target,...times]=match.slice(1).map(v=>Math.round(Number(v)*100));
  if(!target || target>=60_000 || times.some(v=>!v || v>=60_000)) return;
  const [a,b,c,d]=times.sort((x,y)=>x-y);
  const limit=3*target-b-c;
  const sec=(v:number)=>(v/100).toFixed(2);
  if(limit<a || limit>d) return lang==='zh'?'这个精确目标无法达到。第五把无论多快或多慢，去掉最好和最差后，平均只能在 '+sec((a+b+c)/3)+' 至 '+sec((b+c+d)/3)+' 秒之间。':'That exact target is outside the range of possible trimmed means.';
  if(limit===d) return lang==='zh'?'最后一把没有有限的最慢上限。只要不快于 '+sec(d)+' 秒，第五把会作为最慢成绩去掉，平均正好是 '+sec(target)+' 秒。':'There is no finite upper limit. At '+sec(d)+' s or slower, the last solve is dropped and the mean equals the target.';
  const display=limit+1>=d?(lang==='zh'?'没有有限上限':'unbounded'):sec(limit+1)+(lang==='zh'?' 秒':' s');
  return lang==='zh'?'按未舍入的平均，最后一把最慢为 '+sec(limit)+' 秒。中间三把需合计 '+sec(3*target)+' 秒，扣除 '+sec(b)+' 和 '+sec(c)+' 秒即可。若只要求四舍五入到百分秒后显示目标值，最慢为'+display+'。':'For the exact mean the slowest last solve is '+sec(limit)+' s. For the target rounded to hundredths, the upper limit is '+display+'.';
}
/** Apply corrections to the visitor's five attempts, never to numbers in generated prose. */
export function correctedAo5(question:string,history:{role:string;content:string}[],lang:'zh'|'en') {
  const round=resolveAo5(question,history,lang);
  return round?.clarificationOptions ? undefined : round?.answer;
}

type RoundScope=Extract<QueryScope,{kind:'ao5'}>;
type RoundReview={question:string;original?:string[];before?:string[];inputs:string[]};
type RoundResult={
  scope:RoundScope;
  answer:string;
  review?:RoundReview;
  scalar?:boolean;
  clarificationOptions?:AssistantAnswer['clarificationOptions'];
};
const sameSolve=(a:string,b:string)=>a.toUpperCase()===b.toUpperCase() ||
  (/^\d+(?:\.\d+)?$/.test(a) && Number(a)===Number(b));
const positions=(times:string[],value:string)=>times.flatMap((time,i)=>sameSolve(time,value)?[i+1]:[]);
const attemptNumber=(ord:string)=>Number(ord) || '一二三四五'.indexOf(ord)+1;

function chooseAttempt(scope:RoundScope,lang:'zh'|'en'){
  const {old,next}=scope.pending!;
  const matches=positions(scope.inputs,old);
  if(matches.length<2)return;
  return {scope,answer:{
    zh:'有多把成绩是 '+old+'，要把哪一把改成 '+next+'？',
    en:'Several attempts have a result of '+old+'. Which one should change to '+next+'?',
  }[lang],clarificationOptions:matches.map(n=>{
    const label={zh:'第 '+n+' 把',en:'Attempt '+n}[lang];
    return {label,reply:label};
  })};
}

// An ordered list has two distinct orders: input order for edits and
// duration order for trimming. Bind only a complete five-value clause.
// Do not infer a round from a target, a comparison or a longer series.
// A position refers to the original input order, never the sorted view.
// Resolve assertions against the previous snapshot before committing edits.
// Factor a simple edit into a discourse marker, an original position,
// a replacement and an optional request for the current metric. Match the
// entire utterance: penalties, multiple edits, ties and projections stay
// with their dedicated readers. No normalized model text enters the ledger.
export function indexedSolveEdit(raw:string){
  if(raw.length>140 || /[\r\n]|\d\s+\d/.test(raw))return;
  const text=raw.normalize('NFKC').replace(/\s/g,'').replace(/[。?!]$/,'');
  let tail=text.replace(/^(?:(?:在此基础上|沿用上次结果|基于上次结果|刚才|现在|目前|本次|这回|然后|接着|接下来|再|请|麻烦|帮我|顺便),?)*(?:把|将)?/,'');
  const position=/^第([一二三四五1-5])(?:把|次)(?:的?(?:成绩|用时))?/.exec(tail);
  if(!position)return;
  tail=tail.slice(position[0].length);
  // A judging decision has exactly one outcome. Preserve its original slot
  // and validate the rest of the question before accepting the replacement.
  tail=tail.replace(/^(也|再)?(?:被)?(?:改判|判作|判成|记作|记为|判为)(?:为)?(?=DN[FS])/i,'$1改为')
    .replace(/^(也|再)?(?:没有完成|没完成|未完成|未复原)(?=,|$)/,'$1改为DNF');
  const change=/^(?:也|再)?(?:修正|更正|修改|改|换|调整|订正|更新)(?:为|成|到)(\d{1,5}(?:\.\d{1,3})?秒?|DN[FS])/i.exec(tail);
  if(!change)return;
  tail=tail.slice(change[0].length);
  if(tail && !/^,?(?:请|帮我)?(?:再|重新|重)?(?:计算|算|求|算出)?(?:这组|本轮)?(?:最?新的?|当前的?|现在的?)?(?:Ao5|五次平均|去尾平均|平均(?:值|成绩)?)(?:变成多少|变为多少|是多少|还剩多少|多少|还有效吗|是否有效|呢)?$/i.test(tail))return;
  const value=change[1].replace(/秒$/,'').toUpperCase();
  if(!/^DN[FS]$/.test(value) && !(Number(value)>0 && Number(value)<=86400))return;
  return {position:attemptNumber(position[1]),value};
}

function attemptRevision(q:string,inputs:string[],base:string[]){
  // Resolve an extremum against the current (not the original or sorted)
  // round. A tie does not identify an attempt to modify.
  // Normalize the edit, its unit and the output request separately.
  // Never drop an unparsed change or an alternative condition.
  // Parse the reference, concrete operation and requested projection
  // independently; a correction never resets the rest of the series.
  // Normalize the target, value and requested projection independently.
  // A rank is resolved against the pre-edit order. Equal times remain ambiguous.
  q=q.replace(/(第[一二三四五1-5](?:把|次))(?:准确值|实际值?|正确值)(?:为|是)(?=\d)/,'$1更正为')
    .replace(/(?:补(?:上|一个)?)(加[两二2]秒)(?:的)?(?:罚时|判罚)/,'$1')
    .replace(/[，,](?:改完后|更正后|修改后)?(?:只|仅)?(?:报(?:告)?|给|写|要)?(?:新的?)?\s*(?:五次平均|ao5)(?:是多少|多少|呢)?[？?。]?$/i,'，重算')
    .replace(/^(?:再|接着|然后)?(?:把|将)?(?=(?:末|最后|最[快慢]|第))/,'')
    .replace(/^(末|最后一?)(把|次)/,'第五把')
    .replace(/^((?:第[一二三四五1-5]|最[快慢](?:的?那|的|一)?)(?:把|次))(?:录入|录|填写|记录|输入|写|填|记)错了?[，,]?(?=改|更正|修正|换)/,'$1')
    .replace(/(把|次)也?(?:判|记|改判)(?:作|为|成)?\s*(?=DN[FS])/ig,'$1改为')
    .replace(/(秒|DN[FS]|\d)(?:后|[，,])\s*(?:这[组个轮次])?(?:再|重新)?(?:计算|算|求)?(?:平均值?|Ao5)(?:还)?(?:有吗|有效吗|呢|是多少|多少|怎么算|吗)?[？?。]?$/i,'$1，重算');
  q=q.replace(/[，,](?:请)?(?:再|重新|重)?(?:算|计算|求)(?:一遍|一次)?(?:平均值?|Ao5)[？?。]?$/i,'，重算')
    .replace(/(第[一二三四五1-5](?:次|把))(?:成绩)?(?:录入|录|填写|记录|输入|写|填|记)错了?[,，]?(?:应为|应该是|实际为|正确的是|实际是)(?=\s*\d)/g,'$1更正为')
    .replace(/(第[一二三四五1-5](?:次|把))(?:现在|这回|本次)(?=改判|判|改|记)/g,'$1')
    .replace(/(?:平均值?|Ao5)(?:还|会|是否|有没有)?(?:变|改变|变化|有效)吗[?？。]?$/i,'重算')
    .replace(/(?:平均|Ao5)怎么变[?？。]?$/i,'重算')
    .replace(/改后呢[?？。]?$/,'重算')
    .replace(/^(?:在)?(?:此|上轮|上次|这组)(?:的)?基础上[，,]?/,'')
    .replace(/(改成|改为|记为|判为)(?:未完成|未复原)\s*(?=DNF)/ig,'$1')
    .replace(/(加罚|加)(两|二|2)秒罚时/g,'$1$2秒')
    .replace(/(DNF|DNS)的话(?=[，,。?？]|$)/i,'$1')
    .replace(/^若(?=第)/,'如果')
    .replace(/(第[一二三四五1-5]把)也?(?:没完成|未完成|未复原)(?=[，,。?？]|$)/g,'$1改为DNF')
    .replace(/(?:这组|五次)?(?:平均)?(?:是否)?还(?:能有|是|算)?有效(?:平均|成绩)?吗?[?？。]?$/,'重算');
  q=q.replace(/^(?:将|把)?最([快慢])(?:的那|那|的|一)把(?=换成|改成|改为|判为)/,(s,d)=>{
    if(inputs.some(t=>!Number.isFinite(Number(t))))return s;
    const numbers=inputs.map(Number);
    const t=d==='快'?Math.min(...numbers):Math.max(...numbers);
    return numbers.indexOf(t)===numbers.lastIndexOf(t)?'第'+(numbers.indexOf(t)+1)+'把':s;
  });
  const text=q.replace(/\s/g,'')
    .replace(/(?:最后一?|末)(?:次|把)/g,'第五把')
    .replace(/^(?:若|假如)(?=(?:把|将)?第)/,'')
    .replace(/(第[一二三四五1-5](?:次|把))(?:也|再)?无效了?(?=[,，。？?]|$)/g,'$1改为DNF')
    .replace(/(?:最后|末)的?(DN[FS])(?:还在|保留|不变)(?=[,，。？?]|$)/ig,'第五把仍$1')
    .replace(/^(?:接下来|另外|然后)(?=把?第)/,'')
    .replace(/^(?:再)?(?:让|把|将)?(第[一二三四五1-5](?:次|把))(?:换成|也)?(?=DN[FS])/i,'$1改为')
    .replace(/(第[一二三四五1-5](?:次|把))(?:如果|也)?(?:改记|变成)(?=DNF|DNS|\d)/i,'$1改为')
    .replace(/(第[一二三四五1-5](?:次|把))如果(?=加)/,'$1')
    .replace(/(秒)呢(?=[，,。?？]|$)/,'$1')
    .replace(/(恢复第[一二三四五1-5](?:次|把))有用吗/,'$1')
    .replace(/^(?:把|将)?(第[一二三四五1-5]把)也?(?:记成|改成|改为|记为|判成|判为)(?=DN[FS])/i,'$1改为');
  const clauses=text.split(/[,，；;。？?]/).filter(Boolean).map(c=>c
    .replace(/^(?:要是|若是|倘若|假设)(?=第)/,'如果')
    .replace(/(第[一二三四五1-5](?:次|把))(?:实际为|实为|应为|应是|应该为|正确值是)(?=\d|DN[FS])/i,'$1改为')
    .replace(/^(?:这组|现在|此时)?(?:平均值?|Ao5)(?:会)?(?:变|变化|改变|相差|差)(?:了)?(?:多少|几秒)$/i,'重算')
    .replace(/^(?:重新|再|重)?(?:求|计算|算)(?:一下|一遍|一次)?(?:这组|新的|调整后的|修改后的|更正后的)?(?:平均值?|Ao5)$/i,'重算')
    .replace(/^(?:只|再)?(?:恢复|还原)(第[一二三四五1-5](?:次|把))$/,'$1恢复原值')
    .replace(/仍(?:然)?是(?=DN[FS])/i,'仍')
    .replace(/(?:没完成|未完成|未复原)$/,'DNF')
    .replace(/^按(?:这|当前|修改后的)?[五5](?:次|把)(?:成绩)?(?:重|重新|再)?算(?:一遍|一次|平均)?$/,'重算')
    .replace(/^按(?:相同|原)(?:的)?规则(?:重)?算$/,'重算')
    .replace(/判(?:成|作|定为)?(?=DN[FS])/i,'判为'));
  const changes=new Map<number,string>();
  const asserted=new Set<number>();
  if(text.length>100 || !clauses.length)return;
  for(const clause of clauses){
    if(/^(?:保留|沿用)(?:前面|之前|刚才|上次)(?:的)?(?:加罚|罚时)(?:再算|重算)?$/.test(clause)){
      if(!inputs.some((v,i)=>Math.abs(Number(v)-Number(base[i])-2)<1e-7))return;
      continue;
    }
    if(/^(?:其他|其余|别的)(?:几把|成绩)?(?:都)?(?:不动|不变|照旧|照抄)$/.test(clause) ||
       /^(?:这|还|会)*(?:影响|改变)(?:刚才的?|之前的?|原来的?)?(?:平均值?|Ao5)吗?$/i.test(clause))continue;
    if(/^(?:按Ao5有效吗|平均值?更新下|规则不变|(?:上(?:一处|次)改动|罚时)(?:保留|照算))$/i.test(clause))continue;
    if(/^(?:请说|请问|请告诉我)?(?:现在|这时|此时)?(?:还有没有|是否还有|还有|有没有)?有效平均(?:成绩|值)?(?:吗)?$/.test(clause))continue;
    if(/^(?:新的?|现在|当前|那|这组|平均|结果|Ao5|重新算|重算|再算|是|变成|变为|多少|几秒|还|能报|有效|如何|怎么记|最后|保留两位(?:小数)?|变没变|有变化|会不会动|吗|呢)+$/i.test(clause))continue;
    const penalty=/^((?:仅|只)?恢复)?第([一二三四五1-5])(?:把|次)(?:并|再|也)?(?:加罚|加|罚)(?:两|二|2)秒$/.exec(clause);
    if(penalty){
      const i=(Number(penalty[2])||'零一二三四五'.indexOf(penalty[2]))-1;
      const n=Number(penalty[1]?base[i]:inputs[i]);
      if(!Number.isFinite(n) || n<=0 || n>=86398 || changes.has(i) || asserted.has(i))return;
      changes.set(i,(n+2).toFixed(2));
      continue;
    }
    const m=/^(?:如果|只|将|把|保留|再)*第([一二三四五1-5])(?:次|把)(?:也|再|依然|还是|仍然|仍)?(设为|判为|改判为?|记为|改为|改成|更正为|恢复原成绩|恢复原值|改回原成绩)?(DN[FS]|\d+(?:\.\d{1,2})?)?秒?(?:重算平均|再算平均|重算|呢)?$/i.exec(clause);
    if(!m)return;
    const idx=(Number(m[1])||'零一二三四五'.indexOf(m[1]))-1;
    if(changes.has(idx)||asserted.has(idx))return;
    const value=m[3]?.toUpperCase();
    if(/保留|依然|还是|仍/.test(clause)){
      if(!value || m[2] || !sameSolve(value,inputs[idx]))return;
      asserted.add(idx);
    }else if(m[2] && /原/.test(m[2]) && !value)changes.set(idx,base[idx]);
    else if(m[2] && !/原/.test(m[2]) && value && (/^DN/.test(value)||Number(value)>0 && Number(value)<86400))changes.set(idx,value);
    else return;
  }
  if(changes.size)return inputs.map((v,i)=>changes.get(i)??v);
}

// Bind positional and relative references against the same immutable
// pre-edit sample. A rank is not a position when the requested time ties.
function resolveAttemptReference(text:string, inputs:readonly string[]) {
  const clause=text.replace(/\s/g,'').replace(/[。?？]$/,'')
    .replace(/[,，](?:(?:再|重新)?(?:给|求|算|计算|重算)?(?:Ao5|去尾平均|去头去尾平均)|还有平均吗)$/i,'');
  const edit=/^(?:只|仅)?(?:将|把|恢复)?(?:第([一二三四五1-5])(?:次|把)(?:以?外|之外)的?)?(?:第([一二三四五1-5])(?:次|把)|最([快慢])的?那?(?:次|把))(?:也)?(?:(?:改成|判成|改为|判为|记为|恢复为|为)(DN[FS]|\d+(?:\.\d{1,2})?秒?)|(没完成|未完成|未复原))$/i.exec(clause);
  if(!edit)return;
  const pos=(n:string)=>(Number(n)||'零一二三四五'.indexOf(n))-1;
  let index=pos(edit[2]??'');
  if(edit[3]){
    const values=inputs.map(Number);
    if(!values.every(Number.isFinite) || edit[1])return;
    const time=edit[3]==='快'?Math.min(...values):Math.max(...values);
    index=values.indexOf(time);
    if(index!==values.lastIndexOf(time))return;
  }
  if(index<0 || edit[1] && pos(edit[1])===index)return;
  return '第'+(index+1)+'把改为'+(edit[4]??'DNF');
}

// Select against the declared version, but mutate the current position.
// An invalid attempt has no elapsed time and cannot be the slowest solve.
function timedReference(input:string, values:string[], original:string[], users:string[]){
  const q=input.normalize('NFKC').replace(/\s/g,'').replace(/[?。!]$/,'');
  const added=/^第([一二三四五1-5])(?:把|次)(?:打了|被判|被罚|判了|加罚了?)?(?:加[二两2]|\+2)秒?(?:,?(?:重新|重|再)?算(?:下|一下)?(?:平均|Ao5)?)?$/i;
  const penalty=added.exec(q);
  if(penalty)return '第'+penalty[1]+'把加二秒';
  const edit=/^(?:把|将)?(原本|最初|原来|现在|当前)?最([快慢])的?(?:那|一)?(?:把|次)(改判为?DNF|改为DNF|(?:的)?(?:加[二两2]|\+2)秒?(?:撤销|取消))(?:,?其他判罚保留)?(?:,?(?:会怎样|重算|结果多少|平均是多少|Ao5是多少))?$/i.exec(q);
  if(!edit)return;
  const source=/原本|最初|原来/.test(edit[1])?original:values;
  const valid=source.map(Number).filter(Number.isFinite);
  if(!valid.length)return;
  const n=edit[2]==='快'?Math.min(...valid):Math.max(...valid);
  const indices=source.flatMap((v,i)=>Number(v)===n?[i]:[]);
  if(indices.length!==1)return;
  const at=indices[0], slot='第'+(at+1)+'把';
  if(/DNF/i.test(edit[3]))return slot+'改为DNF';
  // A numeric delta alone cannot establish a penalty. Require the edit
  // in this same round, followed only by edits to other attempts.
  if(Math.round(Number(values[at])*100)-Math.round(Number(original[at])*100)!==200)return;
  for(const prev of users.slice().reverse()){
    const line=prev.normalize('NFKC').replace(/\s/g,'').replace(/[?。!]$/,'');
    const applied=added.exec(line);
    if(applied){
      if((Number(applied[1])||'零一二三四五'.indexOf(applied[1]))===at+1)return slot+'恢复原值';
      continue;
    }
    if(!/^(?:原本|最初|原来|现在|当前)?最[快慢]的?(?:那|一)?(?:把|次)改判为?DNF(?:会怎样)?$/i.test(line))return;
  }
}

function orderedRound(text:string){
  // Preserve operand boundaries before the conversational normalizer
  // removes whitespace. A second row, sixth value or extra unit cannot
  // be absorbed by the instruction grammar below.
  text=text.replace(/(?<=[0-9]|DN[FS])[ \t]+(?=\d|DN[FS])/gi,'、')
    .replace(/([五5][次把])秒数(?=[是为:：])/,'$1用时');
  // The list length, unit and trim operation are independent of whether
  // the speaker describes five inputs or three retained observations.
  text=text.replace(/去尾平均/g,'Ao5').replace(/^(?:五|5)个(?=用时)/,'五次')
    .replace(/去(?:掉)?(?:两端|一个最快和一个最慢)后?[,，]?(?:三次)?(?=平均)/,'去头去尾');
  text=text.replace(/去(?:掉|除)?(?:最好|最快)(?:和|与)?(?:最差|最慢)(?:后)?(?:的)?(?:算|求)?平均/,'去头去尾平均');
  // Map a local timer label to its metric only in an explicit
  // cubing context. Arithmetic means outside it stay untrimmed.
  if(/魔方|三阶|速拧|计时|复原|还原/.test(text) && !/普通|算术|都计入|不去/.test(text)){
    text=text.replace(/五(?:次|把)平均(?:成绩|值)?/g,'Ao5');
  }
  const series=/(?:^|[^\d.])((?:\d+(?:\.\d{1,2})?|DN[FS])(?:\s*秒?\s*[、,，]\s*(?:\d+(?:\.\d{1,2})?|DN[FS])){4})(?![\d.])/i.exec(text);
  if(!series || !/ao5|去头去?尾(?:的)?平均/i.test(text) || !/[五5][次把]|用时|计时|秒/.test(text))return;
  const start=series.index+series[0].length-series[1].length;
  // Politeness tokens can surround an operation on either side of the
  // numbers. Only normalise the instruction, never any measurement.
  const instruction=(part:string)=>part
    .replace(/(?:刚刚?|刚才|已经|刚才又)?(做|练|测|跑|计时|记录)(?:完了?|过了?|了)?(?=[这那一]?[组轮]|[五5][次把])/g,'$1')
    .replace(/(计算|求|算)(?:一下|一遍|一次|一回)/g,'$1');
  const prefix=instruction(text.slice(0,start)),suffix=instruction(text.slice(start+series[1].length));
  // Keep five measured solves as an ordered sample with an explicit
  // metric, even when no separate attempt count was supplied.
  const instructionOnly=(prefix.replace(/^我记的(?=[五5])/,'')+' '+suffix).replace(/ao5/ig,'').replace(/[\s，,。！？?：:]/g,'');
  if(/ao5/i.test(prefix+suffix) && /^(?:魔方|三阶|速拧|我|的|练习?|训练|记录|[五5][把次]|本轮|计时|成绩|时间|用时|按|顺序|依次|分别|[这那一][把组轮次]|跑|做|测|得|了|是|为|秒|请|帮我|计算|算|求|问|出来|结果|多少|几秒|等于|怎么|一下|给我|给出)*$/.test(instructionOnly))
    return series[1].split(/[、，,]/).map(s=>s.replace(/秒|\s/g,'').toUpperCase());
  if(!/^(?:我(?:的)?|这次|今天|昨天|刚才|本次|[这那一]组|一轮|练习?了?|魔方|计时|记录|训练|三阶|比赛|的|[五5][次把]|单次|成绩|用时|顺序|按|依[序次]|分别|[为是]|求|算|计算|ao5|[：:，,]|\s)*$/i.test(prefix) ||
      !/^(?:秒|去(?:掉)?(?:最快(?:和|与)?最慢|一头一尾|头去?尾|极值)后?|[，,？?。]|\s|按(?:比赛方式|比赛规则)?|的|请|帮我?|求|怎么|计算|算|平均值?|成绩|结果|多少|是|ao5)*$/i.test(suffix))return;
  return series[1].split(/[、,，]/).map(v=>v.replace(/[秒\s]/g,''));
}

// A complete sample or one indexed correction is a transaction. Resolve
// its slots before any generic arithmetic or history rewriting. Never
// discard unaccounted-for operands, penalties, filters or output constraints.
function roundTransaction(question:string,saved?:RoundScope):RoundScope|undefined {
  if(question.length>180 || /[\n\r]/.test(question))return;
  const source=question.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
  const roles={
    // Counts are metadata, never an operand. A trimming directive must
    // identify both ends of the sample before we own an average.
    size:/(?:五|5)(?:次|把|个(?=时间|成绩|读数|用时))/y,
    sample:/\d{1,3}(?:\.\d{1,2})?|dn[fs]/y,
    index:/第([一二三四五1-5])(?:把|次|项|个数|个(?=时间|成绩|读数|用时))/y,
    trimmed:/(?:按)?(?:ao5|(?:去掉?|剔除|去除)(?:(?:最快|最好|最小)(?:和|与)?(?:最慢|最差|最大)|两端|一头一尾|头去?尾)(?:后)?)/y,
    average:/平均(?:值|数)?/y,
    edit:/调整|更正|修正|修改|改|替换|更换|只动|记错了?|读错了?|实际|应记|应为|应(?:该)?是/y,
    retain:/(?:其余|其他)(?:不动|不变|照旧|保持)/y,
    ask:/重新计算|计算|核算|重算|重新算|求|算|报|给个|多少|更新|变(?:了)?(?:吗|多少)/y,
    modifier:/用(?=五个成绩)|小组|本轮|这轮|一轮|数据|[那这](?=[五5])|能否|能|可以|今天|本周|最后(?=五次|五把)|真实|读数|把(?=第)|将(?=第)|记录|成绩|计时|训练|用时|秒数|时间|记下|回看|分别|依次|练了|这一?组|新的|帮忙|帮我|麻烦|一下|请|我|这次|只(?=更正|修正|改)|更新|下|再|的|为|是|了|成|到|记|秒|呢|后|吗|[,、:。?!]/y,
  };
  let slot=0,edit=false,trimmed=false,keep=false;
  const inputs:string[]=[];
  let pos=0;
  while(pos<source.length){
    let consumed=false;
    for(const [role,pattern] of Object.entries(roles)){
      pattern.lastIndex=pos;
      const token=pattern.exec(source);
      if(!token)continue;
      if(role==='sample'){
        if(inputs.length && !/[,、]$/.test(source.slice(0,pos)))return;
        inputs.push(token[0].toUpperCase());
      }
      if(role==='index'){
        if(slot||inputs.length)return;
        slot=attemptNumber(token[1]);
      }
      if(role==='trimmed')trimmed=true;
      if(role==='edit')edit=true;
      if(role==='retain')keep=true;
      pos=pattern.lastIndex;
      consumed=true;
      break;
    }
    if(!consumed)return;
  }
  if(!slot && !edit && !keep && inputs.length===5 && trimmed &&
      (/秒|计时/.test(source) || inputs.some(n=>n.includes('.')))){
    return {kind:'ao5',inputs,original:inputs.slice()};
  }
  if(!saved || saved.pending || saved.metric && saved.metric!=='trimmed' || !edit ||
     inputs.length!==1 || !slot || saved.inputs.length!==5)return;
  const next=saved.inputs.slice();
  next[slot-1]=inputs[0];
  return {...saved,inputs:next};
}

export function resolveAo5(question:string,history:{role:string;content:string}[],lang:'zh'|'en',saved?:RoundScope):RoundResult|undefined {
  const assignment=lang==='zh' && saved && !saved.pending && (!saved.metric||saved.metric==='trimmed') &&
    saved.inputs.length===5 ? indexedSolveEdit(question.replace(/^(?:要是|若|如果)(?=第)/,'')) : undefined;
  if(assignment && saved){
    const inputs=saved.inputs.slice();
    inputs[assignment.position-1]=assignment.value;
    if(suppliedAverage(inputs,5)==null)return;
    return renderRound({...saved,inputs},question,question,lang,saved.inputs,suppliedAverage(saved.inputs,5)??undefined);
  }
  const transaction=lang==='zh'?roundTransaction(question,saved):undefined;
  if(transaction){
    const before=saved && transaction.original===saved.original?saved.inputs:undefined;
    const previous=before && /变|差/.test(question)?suppliedAverage(before,5):undefined;
    return renderRound(transaction,question,question,lang,before,previous);
  }
  let before:string[]|undefined;
  let times=saved?.inputs.slice(),original=saved?.original.slice(),previous:number|null|undefined;
  let untrimmed=saved?.metric==='mean';
  const scalarOnly=/(?:仅|只)(?:需)?(?:给|要|报|输出|写)(?:我)?(?:一个)?(?:平均)?(?:数字|数值|结果|[三3]个字母)[。？?]?$/;
  let request=question.replace(/^按\s*Ao5\s*计算(?:这)?(?:五|5)把的?平均[，,：:]\s*((?:\d+(?:\.\d{1,2})?|DNF)(?:\s*[、,，]\s*(?:\d+(?:\.\d{1,2})?|DNF)){4})\s*秒?[。.]?$/i,'五把成绩为$1秒，求Ao5。');
  if(saved && lang==='zh' && question.length<=140 && !/[\n\r]/.test(question)){
    // A reminder about an unchanged attempt is an assertion, not a
    // second mutation. Consume it only if the saved value agrees.
    const confirmed=/^(第[一二三四五1-5]把)(?:恢复|改)为(\d+(?:\.\d{1,2})?)秒[，,]第([一二三四五1-5])把仍是(?:改过的)?(\d+(?:\.\d{1,2})?)秒[，,]重新求Ao5[。?？]?$/i.exec(question);
    if(confirmed){
      const slot=(Number(confirmed[3])||'零一二三四五'.indexOf(confirmed[3]))-1;
      if(Number(saved.inputs[slot])===Number(confirmed[4]))request=confirmed[1]+'改为'+confirmed[2]+'，重算';
    }
    // Parse independent assertions separately from the requested change.
    // A retained penalty must still match its exact physical position.
    const retained=/[，,]保留第([一二三四五1-5])(?:次|把)(?:的)?(DN[FS])(?:呢)?[。？?]?$/i.exec(request);
    if(retained){
      const index=(Number(retained[1])||'零一二三四五'.indexOf(retained[1]))-1;
      const prefix=request.slice(0,retained.index);
      const changed=/^(?:把|将)?第([一二三四五1-5])(?:次|把)(?:恢复|改回)(?:成|到|为)(\d+(?:\.\d{1,2})?)秒?$/.exec(prefix);
      if(!changed || saved.inputs[index]!==retained[2].toUpperCase() || (Number(changed[1])||'零一二三四五'.indexOf(changed[1]))-1===index)return;
      request='第'+changed[1]+'把改为'+changed[2]+'秒，重算';
    }
    // Consume the output constraint before binding the edited attempt.
    request=request.trim()
      .replace(/^(?:然后|接着|再)(?=第[一二三四五1-5](?:把|次)也?(?:判为|改为|记为))/,"")
      .replace(/[，,]\s*(?:(?:这组|该组)?平均(?:还)?有效吗|(?:重新?|再)算这五(?:次|把)|再算平均值?)[？?。]?$/,'，重算')
      .replace(/[，,]\s*(?:这次|此时|现在)?(?:的)?(?:平均值?|Ao5)(?:呢|怎么算|是多少|怎么计算)[？?。]?$/i,'，重算')
      .replace(/^(?:再)?让(?=第)/,'')
      .replace(/^(?:再)?将(?=第)/,'')
      .replace(/(把)也?(?:变成|记作)/,'$1改为')
      .replace(/秒后平均为多少[?？]?$/,'秒，重算')
      .replace(/[，,](?:平均)?只(?:看|报|写)结果[。？?]?$/,'，只给数字')
      .replace(/[，,](?:求新的平均|平均怎么变)[？?。]?$/,'，重算')
      .replace(/^(?:把|将)?(?:开头|第一)(?:的?那|一)把/,'第一把')
      .replace(/^末把/,'第五把')
      .replace(/(把)再(?=记成|记为|改为|换成)/,'$1')
      .replace(/(把)(?:记成|改到)/,'$1改为')
      .replace(/[,，](?:重|再)算\s*Ao5[。?？]?$/i,'，重算')
      .replace(/[,，]平均(?:是)?多少(?:秒)?[？?。]?$/,'，重算')
      .replace(/^把(\d+(?:\.\d+)?)秒的?那(?:把|条)(?:改为|换成|改成)/,'把$1改为')
      .replace(/[,，]只(?:给|报|写)新?的?平均值[。?？]?$/,'，只给数字')
      .replace(/([，,])\s*(?:仅|只)(?:需|需要)?(?:给|写|报|要|回|输出)(?:我)?(?:数字|数值|结果)(?:即可|就好|就行|就够了)[。？?!！]?$/,'$1只给数字')
      .replace(/^(?:我)?(?:说的是|指的是|选的是)(?=第)/,'')
      .replace(/^(?:再)?把(?=第)/,'')
      .replace(/(把)(?:也|这次)?(?:算|判为)\s*(?=DN[FS])/i,'$1改为')
      .replace(/[，,](?:请)?(?:再求平均|重算)[。?？]?$/,'，重算')
      .replace(/(改为|换成)(\d+(?:\.\d+)?)秒[，,]再求平均/,'改为$2，重算')
      .replace(/^(?:把|将)?最后(?:一|那)(?:次|把)/,'第五把')
      .replace(/^我(?=选第)/,'')
      .replace(/(把)也?(?:改记为|记为|改为|改成)/,'$1改为')
      .replace(/[，,](?:平均(?:会)?如何|平均(?:现在)?是多少|重算平均|再算平均|重新算平均|重算平均|重新算)[。？?]?$/,'，重算')
      .replace(/[，,](?:只给数字或DNF|结果就好)[。？！]?$/i,'，只给数字')
      .replace(/^(\d+(?:\.\d{1,2})?)秒那(?:次|把)(?:我)?(?:记错了?)?[，,]?(?:改成|换成|改为)/,'把$1改为')
      .replace(/^(?:选|是)?第([一二三四五1-5])把[，,](?:平均成绩|平均|Ao5)?只(?:给|报)(?:数字|数值|结果)[。！]?$/i,'第$1把，只给数字')
      .replace(/(?:也)?改记为/,'改为')
      .replace(/[，,](?:仍|新平均|再算一次)?只(?:说|给|报|回)结果[。！]?$/,'，只给数字')
      .replace(/[，,](?:还是|继续)?按五把去头尾算[。！]?$/,'，重算')
      .replace(/^(?:最前面|开头)那把也?(?=改为|改成)/,'第一把')
      .replace(/[，,]新的?\s*ao5\s*只报结果[。?？]?$/i,'，只给数字')
      .replace(/[，,]只给数字即可[。?？]?$/,'，只给数字')
      .replace(/^其中一(?:把|次)\s*(\d+(?:\.\d+)?)\s*秒?\s*(?:记为|改成|改为)\s*(?=DN[FS])/i,'把$1改成')
      .replace(/^剩(?:下)?的那(?:把|次)\s*(\d+(?:\.\d+)?)\s*秒?\s*也\s*(?=DN[FS])/i,'把$1改成')
      .replace(/[,，](?:照旧|仍然)?只(?:报|写|要)(?:新的?\s*Ao5\s*)?(?:数值|数字|结果)[。?!？]?$/i,'，只给数字')
      .replace(/第\s*([1-5])\s*(?=把|次)/,'第$1')
      .replace(/(判为|记为)\s*(?=DN[FS])/i,'$1')
      .replace(/^(?:沿用|用)(?:改后|修改后)的(?:成绩|记录)[，,]/,'')
      .replace(/^(?:要是|如果)(?=这组)/,'')
      .replace(/^(切回|改回)(?:去头尾的?)\s*ao5/i,'$1Ao5')
      .replace(/[，,]\s*(?:重算后|直接|新的?\s*ao5\s*)只?(?:给|要)(?:结果|数字|数值)[。？?]?$/i,'，只给数字')
      .replace(/第\s*([一二三四五1-5])\s*次(?=也?改)/,'第$1把')
      .replace(/(改为|改成)\s*(\d+(?:\.\d+)?)\s*秒[，,](?:其余不变[，,])?再算平均[。？?]?$/,'$1$2，重算')
      .replace(/^(?:假如|如果|若)?(?:再)?(?:把|将)?(?:原始的?|原来那?)?(第[一二三四五1-5](?:次|把))(?:设为|换成|订正为|调整成|更正为)/,'$1改为')
      .replace(/^(?:把|将)(?:其中)?(?:那个|这个)(?=\s*\d)/,'把')
      .replace(/[，,]\s*(?:ao5\s*)?(?:重算|重新算|再计算)([。?？]?)$/i,'，重算$1')
      .replace(/呢(?=[，,])/,'')
      .replace(/[，,]\s*(?:还是|仍然|依然|继续)(?:都|全部|全)计入[。?？]?$/,v=>untrimmed?'，重算':v)
      .replace(/^(?:上一组|这组|刚才那组|同一组)?(?:要是|如果)?(?:完全)?不去头尾[，,]?(?:五个|五次|五把)?(?:都算|全算|都计入)?的?(?:算普通|算术)?平均值?呢?[？?。]?$/,'五把不去头尾，算普通平均')
      .replace(/^(?:同一组|这一组|原本那组)(?=改回|切回|换回)/,'')
      .replace(/[，,]\s*只(?:给|写|报|要)\s*(?:ao5\s*的?)?(?:值|数值|结果|数字)[。?？]?$/i,'，只给数字');
  }
  // A projected mean uses the first three positions without dropping
  // the other two. Switching the metric must not undo an edit.
  if(saved && !saved.pending && lang==='zh'){
    const compact=request.replace(/\s/g,'').replace(/[。？?]$/,'');
    if(saved.metric!=='first-three' && !untrimmed && saved.inputs.length===5 &&
       /^(?:若|如果)?(?:只看|只列|列出|给出)?(?:这组|当前|实际)?(?:选的|剩下的|保留的|计入平均的|用于平均的)[三3]把[，,]?(?:分别)?(?:是哪些|是哪几个|是什么)?(?:成绩|用时|数值)?$/.test(compact)){
      const order=saved.inputs.map(t=>/^DN[FS]$/i.test(t)?Infinity:Number(t)).sort((a,b)=>a-b);
      if(!Number.isFinite(suppliedAverage(saved.inputs,5)) || !Number.isFinite(order[3]))return;
      return {scope:saved,answer:order.slice(1,4).join('、')+' 秒',scalar:true,
        review:{before:saved.inputs,original:saved.original,inputs:saved.inputs,question:request}};
    }
    // An identity-only projection must retain the unsorted attempt list
    // for the next edit. A tied extremum has no unique position.
    if(!untrimmed && /^(?:只|仅)(?:给出|列出|告诉我|报|写)(?:当前|这组)?(?:去掉|剔除|去除)的?(?:是)?(?:哪两把|第几把和第几把)$/.test(compact)){
      const values=saved.inputs.map(t=>/^DN[FS]$/i.test(t)?Infinity:Number(t));
      const first=Math.min(...values),last=Math.max(...values);
      if(values.length!==5 || !(first>0) || [first,last].some(n=>values.indexOf(n)!==values.lastIndexOf(n)))return;
      return {scope:saved,answer:[first,last].map(n=>'第'+(values.indexOf(n)+1)+'把').join('和'),
        scalar:true,review:{before:saved.inputs,original:saved.original,inputs:saved.inputs,question:request}};
    }
    const prefix=/^(?:改成|换成)?(?:只看|只算|取)?(?:头|前)[三3]把的?(?:算术)?(?:平均数?|均值)[，,](?:数字即可|只给数字|只回数字)$/.test(compact);
    const update=saved.metric==='first-three' && /^第([一二三四五1-5])把(?:换成|改成|改为)(\d+(?:\.\d{1,2})?)秒?[，,](?:照上条方法|照旧|继续)?只(?:回|给|写)数字$/.exec(compact);
    if(prefix || update){
      const inputs=saved.inputs.slice();
      if(update)inputs[attemptNumber(update[1])-1]=update[2];
      if(update && !(+update[2]>0 && +update[2]<=86400))return;
      const mean=suppliedAverage(inputs.slice(0,3),3);
      if(mean==null)return;
      return {scope:{...saved,inputs,metric:'first-three'},answer:Number.isFinite(mean)?String(Number((mean/1000).toFixed(2))):'DNF',
        scalar:true,review:{before:saved.inputs,original:saved.original,inputs,question:request}};
    }
    if(/^(?:恢复|切回|改回|换回)(?:五把去头尾的?算法|Ao5)(?:[，,]不撤回(?:刚才)?改的成绩)?[，,](?:仍然)?只(?:要数值|给数字)$/i.test(compact)){
      const n=suppliedAverage(saved.inputs,5);
      if(n==null)return;
      return {scope:{...saved,metric:'trimmed'},answer:Number.isFinite(n)?(n/1000).toFixed(2):'DNF',
        scalar:true,review:{before:saved.inputs,original:saved.original,inputs:saved.inputs,question:request}};
    }
    if(saved.metric==='first-three' && !/Ao5|去头尾|五次平均/i.test(question))return;
  }
  if(saved?.pending){
    // Option numbers and solve numbers are not interchangeable.
    const selection=request.replace(/^是(?=第)/,'').replace(/^(?:我)?(?:要|想)?(?:改|换|变)(?:的是|的|成)?(?:原始的?|原来那?)?(?=第)/,'').replace(/[，,]只给数字$/,'');
    const matched=positions(saved.inputs,saved.pending.old);
    const relative=matched.length===2?selection.replace(/^(?:选)?([前后])一个$/,(_,side:string)=>side==='前'?'1':'2'):selection;
    const choice=/^(?:我?选|我要改的是|改的是|就选)?\s*(?:第\s*([1-5一二三四五])\s*(?:把|次)|attempt\s*([1-5])|第?\s*([1-5一二三四五])\s*(?:个|项)?)[。.!！?？]*$/i.exec(relative.trim());
    if(choice){
      const matches=positions(saved.inputs,saved.pending.old);
      const index=choice[3]?matches[attemptNumber(choice[3])-1]:attemptNumber(choice[1]??choice[2]);
      if(!matches.includes(index))return chooseAttempt(saved,lang);
      request='第'+index+'把改成'+saved.pending.next+(saved.pending.scalar || scalarOnly.test(request)?'，只给数字':'');
    }
  }
  // A validated snapshot supersedes replay, including when the original
  // question has fallen out of the short chat history.
  const current={role:'user',content:request};
  for(const message of saved?[current]:[...history,current]) {
    if(message.role!=='user')continue;
    const practice=readPracticeAttempts(message.content);
    if(practice){
      if(!practice.trimmed || practice.inputs.length!==5){
        times=undefined;
        continue;
      }
      times=practice.inputs;
      original=practice.original;
      untrimmed=false;
      before=previous=undefined;
      continue;
    }
    // Normalize an attempt exactly once, including while replaying
    // user history after a path that did not persist a round snapshot.
    let q=message.content.trim()
      .replace(/^(?:如果|假如|若)?(?:这|那)\s*[5五]\s*[把次]中(?:的)?\s*(\d+(?:\.\d{1,3})?|DN[FS])\s*秒?\s*(?:为|是|改为|改成|变成)\s*(DN[FS]|\d+(?:\.\d{1,3})?)\s*秒?\s*[,，]?\s*(?:平均(?:成绩|值)?|Ao5)(?:又|会)?(?:是)?多少(?:秒)?呢?[？?。]?$/i,'把$1改为$2，重算')
      .replace(/(第[一二三四五1-5](?:把|次))(?:没完成|未完成|未复原|没有完成)[，,]?(?:记|算|判)(?:作|成|为)\s*DNF\b/i,'$1改为DNF')
      .replace(/[，,](?:平均|Ao5)(?:呢|怎么算|是多少|怎么计算)[？?。]?$/i,'，重算')
      .replace(/(第[一二三四五1-5]把)(?:我)?(?:记错|写错)了?[，,]\s*(?:实际|应该)?是/g,'$1改为')
      .replace(/(第[一二三四五1-5]把)也?判成/g,'$1改为')
      .replace(/[，,](?:这个平均会变吗|结果呢|平均会变吗)[。?？]?$/,'，重算')
      .replace(/[，,](?:请)?(?:告诉我|说说|注明)?(?:最快和最慢|最好和最差)哪(?:两)?把不算[？?。]?$/,'，说明去掉哪两把')
      .replace(/(DN[FS]|\d)(?:\s*秒)?\s*(?:后再算|后重新算|后重算|再算一遍|呢)(?=[。?？]?$)/i,'$1')
      .replace(/(改成|换成|改为)\s+(?=\d)/g,'$1')
      .replace(/^(?:请)?(?:求|算|计算)(?:一下)?\s*([\d、,.，\sDNFS]+)\s*的五(?:次|把)去头尾平均[。?!？]?$/i,'五把成绩为$1，求Ao5')
      .replace(/^(?:把|将)?最后一个(?=换成|改成)/,'第五把')
      .replace(/[，,]再算一次五(?:次|把)平均[。？?]?$/,'，重算')
      .replace(/^(?:再)?回到去头尾那种算法[，,]只(?:写数值|给数字)[。？?]?$/,'切回Ao5')
      .replace(/(第[一二三四五1-5]把)也换成/g,'$1改为')
      .replace(/^(?:帮我?|请)?(?:算|求|计算)(?:这次|这组)?\s*ao5[，,：:]\s*(?:按顺序|依次|分别)(?:是|为|[:：])?\s*(?=\d|DN[FS])/i,'Ao5：')
      .replace(/(第[一二三四五1-5]把)替换[成为]/g,'$1改成')
      .replace(/^(?:现在)?(?:如果)?不去头尾[，,]普通平均(?:值)?是多少[?？,，]要两位小数[。？?]?$/,'不去头尾，算术平均，保留两位')
      .replace(/^(切回|改回|换回)(?:五次|五把)?去头尾的?算法/,'$1Ao5')
      .replace(/[，,](?:其他|其余)保留[。,，]/,'，')
      .replace(/[，,](?:重新算\s*ao5|重算一次)[。？?]?$/i,'，重算')
      .replace(/恢复成原先的成绩/g,'恢复成原始成绩')
      .replace(/最后(?:那|一)把(?!的)|^末把/g,'第五把')
      .replace(/^(?:我(?:的)?计时的|这次的)(?=五把|5把)/,'')
      .replace(/^(?:请|帮我?)?算\s*ao5[，,：:]\s*(?:按顺序|依次|分别)(?:是|为|[:：])\s*/i,'Ao5：')
      .replace(/([，,。])\s*帮(?:我)?(?:算|求)\s*ao5/gi,'$1求Ao5')
      .replace(/^(第[一二三四五1-5]把)(?:记错了?|写错了?)[，,]\s*(?=改)/,'$1')
      .replace(/^(恢复第[一二三四五1-5]把)(?:原值|原成绩)(?=[，,。]|$)/,'$1')
      .replace(/保留(第[一二三四五1-5]把)(?=\s*DN[FS])/i,'$1保持')
      .replace(/(第[一二三四五1-5]把)也?(?:未完成|算\s*DNF)/gi,'$1改成DNF')
      .replace(/(第[一二三四五1-5]把)换成/g,'$1改为')
      .replace(/[,，]\s*(?:其他保持[，,]\s*)?(?:重算\s*ao5|(?:求|算|计算)新的?\s*ao5|再求一次|现在\s*ao5\s*多少|重新计算)[。？?]?$/i,'，重算')
      .replace(/[,，]\s*(?:结果)?(?:只(?:给|输出)数字|只写三个字母|只用三个字母表示|用三个字母表示)[。？?]?$/,'')
      .replace(/^(?:再)?(?:回到|切回)\s*ao5(?:[，,]\s*仍用改后的记录)?$/i,'切回Ao5')
      .replace(/(第[一二三四五1-5]把)(?:也?改[，,]\s*)?改到(?=\s*\d)/g,'$1改为')
      .replace(/[,，]\s*(?:重新|再)(?:报|列|写出)(?:去掉|剔除|删掉)的两把(?:和|及)\s*ao5[。？?]?$/i,'，重算')
      .replace(/[,，]\s*(?:仍|继续)?按(?:刚才|上次|原来)(?:的)?格式计算[。？?]?$/,'，重算')
      .replace(/(第[一二三四五1-5](?:把|次)也?)(?:被)?改判[为作]?(?=\s*DN[FS])/gi,'$1判为')
      .replace(/(第[一二三四五1-5]把)恢复原(成绩|时间|用时)/g,'$1恢复原始$2')
      .replace(/(第[一二三四五1-5]把)还是(?=\s*DN[FS])/gi,'$1仍是')
      .replace(/[,，]\s*(?:重算(?:这次)?平均|再求平均|(?:现在)?(?:的)?平均还有效吗|(?:现在|这时|此时|新|修改后)的平均是多少)[。？?]?$/,'，重算')
      .replace(/^这(?=[五5](?:把|次))/,'')
      .replace(/(?:请|帮我)(?=算\s*ao5)/i,'')
      .replace(/(ao5)\s*[,，]?\s*(?:并)?(?:指出|说明|讲清|写出|写明)(?:取舍|两端|排除哪两把|去掉的两项)[。？?]?$/i,'$1，说明去掉哪两把')
      .replace(/^(?:帮我|请)?(?:算(?:一?下)?|计算|求)这?\s*[五5]\s*把的?\s*ao5[，,：:]\s*(?:依次|分别)?\s*([0-9、,.，\sDNFS]+?)[，,。]\s*(?:并)?(?:说说?|说明|告诉我|写出|列出)(?:去掉|删掉|剔除)哪两把[。？?]?$/i,'五把成绩为$1，求ao5，说明去掉哪两把')
      .replace(/([五5](?:把|次)(?:成绩)?(?:是|为|[:：])?\s*)((?:\d+(?:\.\d{1,2})?|DN[FS])(?:\s+(?:\d+(?:\.\d{1,2})?|DN[FS])){4})(?=\s*秒?[，,。])/i,
        (_,prefix:string,list:string)=>prefix+list.replace(/\s+/g,'、'))
      .replace(/^(?:请|帮我)?(?:算一下|计算|求)?(?:这组)?\s*ao5\s*[,，:：]\s*(?=[\d.,，、\sDNFS]*\d\.\d)([\d.,，、\sDNFS]+)[。？?]?$/i,'五把成绩为$1，求ao5')
      .replace(/(?<=[0-9FS])\s*算\s*ao5\s*(?:能到多少|是多少|是多少秒)?[？?。]?$/i,'，求ao5');
    if(original && /^(?:还原|恢复|换回|改回)(?:到)?(?:最初|原始|最早|原来)的?(?:[五5]把|五次|整组)(?:成绩|数据)?(?:[，,](?:仅|只)(?:报|要|写|给)(?:平均)?(?:数值|数字|结果))?[。?？]?$/.test(q)){
      before=times?.slice();
      times=original.slice();
      untrimmed=false;
      continue;
    }
    const ordered=orderedRound(message.content.trim())??orderedRound(q);
    if(ordered){
      untrimmed=false;
      times=ordered;
      original=times.slice();
      before=previous=undefined;
      continue;
    }
    const seedText=q
      .replace(/^(?:我(?:的)?)?这\s*([5五])\s*(?=[次把])/,'$1')
      .replace(/^([五5][把次](?:三阶)?(?:成绩|用时)?[^。？！?]+?)(?:[，,。]|\s)\s*(?:请|帮我)?(?:算一下|求|算|计算)?平均(?:成绩|值)?(?:是)?多少秒?呢?[。？?]?$/,'$1，求Ao5')
      .replace(/([，,。])\s*按\s*Ao5\s*(?:给|报|算|求|计算)(?:出)?(?:结果|平均值?)?[。？?]?$/i,'$1求Ao5')
      .replace(/^(三阶|3x3)?连续(?=[五5](?:次|把))/,'$1')
      .replace(/[，,。]\s*(?:按)?(?:去掉|舍去|剔除)(?:一个)?(?:最[快好])和?(?:一个)?(?:最[慢差])(?:后)?的?(?:五次)?平均(?:值)?(?:是)?多少秒?[？?。]?$/,'，求Ao5')
      .replace(/按\s*Ao5\s*(?:规则)?(?:算|计算)(?:均值|平均值?)/i,'求Ao5').replace(/^五次三阶单次(?=是|为)/,'五次成绩')
      .replace(/[，,]\s*(?:按\s*)?Ao5\s*(?:怎么算(?:出来)?|是多少)[。?？]?$/i,'，求Ao5')
      .replace(/^(?:帮我|请)?(?:核对|核|算|计算)(?:一下)?\s*Ao5[，,:：]\s*(?:按)?(?:原始|出手|记录)?顺序(?:是|为)?\s*([\d.、，,\sDNFS]+)秒?[。?？]?$/i,'五把成绩为$1，求Ao5')
      .replace(/([五5](?:次|把)(?:用时|成绩)?)分别([为是])/,'$1$2')
      .replace(/[，,](?:算|求|计算)去头去?尾(?:的)?平均(?:值)?[。?？]?$/,'，求Ao5');
    const seed=/^(?:我(?:的)?)?(?:手动)?(?:记了)?(?:三阶|3x3)?(?:一轮)?[五5](?:把|次)(?:三阶)?(?:成绩|用时)?(?:依次)?(?:是|为|[:：])?\s*((?:\d+(?:\.\d{1,2})?|DN[FS])(?:\s*[、，,]\s*(?:\d+(?:\.\d{1,2})?|DN[FS])){4})\s*秒?[，,。]\s*(?:按\s*(?:WCA|正式)\s*规则\s*)?(?:(?:请算|算(?:一?下)?|求)(?:正式)?\s*(?:我的?|这组的?)?ao5|(?:去掉最快最慢后的)?(?:五次)?平均(?:是)?多少秒?|帮我取比赛平均)(?:(?:[。？?，,]|\s*并)\s*(?:请)?(?:列出|写出|说明|告诉我|讲清)?(?:被)?(?:要)?(?:去掉|剔除|舍去)(?:什么|的(?:两把|成绩)|(?:了)?哪(?:两|2)(?:把|次)))?[。？?]?$/i.exec(seedText);
    if(seed){untrimmed=false;before=undefined;times=seed[1].split(/[、，,]/).map(s=>s.trim());original=times.slice();previous=undefined;continue;}
    if(!times)continue;
    before=times.slice();
    // A relative reference can only undo an attested +2 on a unique
    // position. A bare difference of two seconds is not a penalty.
    const rollback=/^(?:把|将)?(?:加罚|加了两秒|被罚|罚时)的那(?:把|次)(?:恢复|还原)(?:为|成|到)?原(?:值|成绩|时间)(?:[，,]|$)/;
    if(original && rollback.test(q)){
      const lastPenalty=history.filter(m=>m.role==='user').at(-1)?.content;
      const edits=[...(lastPenalty??'').matchAll(/第([一二三四五1-5])(?:把|次)(?:补上?|补一个)?(?:加罚|罚|加)(?:两|二|2)秒/g)];
      if(message!==current || edits.length!==1)return;
      const index=(Number(edits[0][1])||'零一二三四五'.indexOf(edits[0][1]))-1;
      if(Math.abs(Number(times[index])-Number(original[index])-2)>1e-7 || !Number.isFinite(Number(times[index])))return;
      q=q.replace(rollback,'第'+(index+1)+'把恢复原值，');
    }
    const change=!untrimmed && original && times.length===5 && indexedSolveEdit(message===current?question:message.content);
    if(change){
      const updated=times.slice();
      updated[change.position-1]=change.value;
      if(suppliedAverage(updated,5)==null)return;
      previous=suppliedAverage(times,5);
      times=updated;
      continue;
    }
    const reference=original && !untrimmed && (
      (message===current && timedReference(question,times,original,history.filter(m=>m.role==='user').map(m=>m.content))) ||
      resolveAttemptReference(message.content,times));
    const next=original && !untrimmed && attemptRevision(reference || q,times,original);
    if(next){previous=suppliedAverage(times,5);times=next;continue;}
    if(original && /^(?:换回|回到|切回|恢复)(?:最早|原来|起初|最初)(?:给的)?(?:那组|那五把)?成绩[，,]只(?:给|要|写|报)(?:平均值?|Ao5)[，,](?:保留)?两位小数[。？?]?$/i.test(q)){
      times=original.slice();
      untrimmed=false;
      previous=undefined;
      request='恢复原始成绩，只给数字';
      continue;
    }
    // A change of statistic does not undo edits to the original solves.
    if(/^(?:去掉刚才的修改|恢复原始成绩)[，,]改成五把全算的算术平均[。？?]?$/.test(q) && original && saved && saved.inputs.filter((v,i)=>v!==original![i]).length<=1){
      times=original.slice();
      untrimmed=true;
      continue;
    }
    if(/^(?:切回|改回|换回)ao5[，,]只给数字$/i.test(q)){
      untrimmed=false;
      previous=undefined;
      continue;
    }
    if(/^(?:切回|改回|换回|恢复|再算|重新算|重算|按)(?:原来|之前)?的?\s*ao5(?:计算|重算|呢)?[。？?]?$/i.test(q)){
      untrimmed=false;
      previous=undefined;
      continue;
    }
    if(/ao5/i.test(q))untrimmed=false;
    if(q==='五把不去头尾，算普通平均' || /^(?:这组(?:数据|成绩)?|[五5]把)?(?:不再?|别)(?:(?:去(?:掉)?|掐)头尾|去掉最快最慢)[，,]?\s*(?:[五5]把)?(?:算术平均|算普通平均)(?:值)?[，,]?\s*(?:只(?:报|给|写)(?:保留)?两位小数的?(?:数|结果|数字)|保留两位(?:小数)?)[。？?]?$/.test(q)){
      untrimmed=true;
      continue;
    }
    previous=suppliedAverage(times,5);
    let edited=false, valid=true;
    // An instruction to leave a specified solve unchanged must agree with the stored value.
    // Resolve a value-only correction only when it identifies exactly one solve.
    // Normalize positions and the edit operation before matching the value.
    // Never drop a metric change, extra instruction or second correction.
    const normalized=q
      .replace(/^(?:把|将)?(?:开头|最早|最前面)那(?:把|次)/,'第一把')
      .replace(/^(?:把|将)?(?:末尾|最后)那(?:把|次)/,'第五把')
      .replace(/^(?:再)?(?:让)?(第[一二三四五1-5]把)(?:也)?(?:变成了?|成了|改成了?|判为)?(DNF|失败)(?:的话)?(?:[，,]?(?:还)?(?:是多少|结果呢|平均呢|多少|重算))?[？?。]?$/i,'$1改为DNF')
      .replace(/^(?:然后|再|接着)?(?:把|将)?(?=第[一二三四五1-5]把)/,'')
      .replace(/[,，](?:其余|其他)(?:都)?(?:没变|不变|保持原样)(?=[,，。？?]|$)/g,'')
      .replace(/[,，](?:现在|当前|这组|此时)?的?(?:均值|平均值?|ao5)?(?:还有效吗|是否有效|呢|是多少|怎么计算)[。?？]?$/i,'')
      .replace(/首把/g,'第一把')
      .replace(/^(?:仅|只)?撤销(第[一二三四五1-5]把)的?修改/,'恢复$1')
      .replace(/，(?:均值|平均)?只报数字[。？?]?$/,'，只给数字')
      .replace(/，(?:重新算一次并写出剔除项|最终平均呢)[。？?]?$/,'，重算')
      .replace(/(第[一二三四五1-5]把)(?:其实是|实际是|也记为)/,'$1改为')
      .replace(/^(?:再|现在|然后|接着|那就|那)?(?:把|将)?(第[一二三四五1-5](?:次|把))的?(?:成绩|用时)?(?:也)?(?:判为|订正为|更正为|修正为|算作|记作|改记成|调整为|换为|改记为|改成了?)/,'$1改为')
      .replace(/^(?:把|将)?(第[一二三四五1-5](?:次|把))(?:的?成绩)?(?:还原|恢复|改回|换回)(?:到|成|为)?(?:最初|原来|一开始|原始|原(?=值|成绩))的?(?:成绩|值|用时|记录)?(?=[，,。]|$)/,'恢复$1')
      .replace(/[,，]\s*(?:其余|其他)(?:都)?(?:照旧|别动|不动|保持不变)(?=[，,。]|$)/g,'')
      .replace(/[,，]\s*(?:结果)?(?:仅|只)(?:需)?(?:给|要|报|输出|写)(?:我)?(?:一个)?(?:数字|数值|结果|[三3]个字母)[。？?]?$/,'')
      .replace(/^将(?=第)/,'把')
      .replace(/其他不变/g,'其余不变')
      .replace(/(第[一二三四五1-5])次/g,'$1把')
      .replace(/(?:只)?(第[一二三四五1-5]把)恢复(?=[,，。])/g,'恢复$1')
      .replace(/^(?:只)?恢复(?=第)/,'恢复')
      .replace(/(第[一二三四五1-5]把)(?:依然|还是|仍然)/g,'$1仍是')
      .replace(/(第[一二三四五1-5]把)同样/g,'$1也')
      .replace(/(?:后)?[,，]\s*(?:(?:再|重)算|(?:算下|给我|算|求)(?:新|最终)平均|有效平均还在吗|这组能有平均吗|还有平均成绩吗|(?:最终\s*)?(?:ao5|平均)\s*(?:报?多少|怎么变|有变化吗))[。？?]?$/i,'')
      .replace(/(?:改成|改为|判为)\s*(DN[FS])后(?=[,，])/i,'改为$1')
      .replace(/^(?:再|只)把(?=第)/,'把').replace(/^(?:把)?那把\s*(DN[FS]|\d+(?:\.\d{1,2})?)\s*(?:修正|更正)(?:成|为)/i,'把$1改成')
      .replace(/^保持(?:刚才|原来)?顺序[,，]/,'')
      .replace(/(?:后)?[,，]\s*(?:更新(?:一下)?|再算一遍|重新算|重算|新(?:的)?)\s*ao5\s*呢?[？?。]?$/i,'')
      .replace(/第([一二三四五1-5])把恢复(?:为|成|到)?(?:原始|原来|最初)(?:的)?(?:时间|用时|成绩)/g,'恢复第$1把')
      .replace(/末尾那把/g,'最后一把')
      .replace(/第([一二三四五1-5])把也?没完成/g,'第$1把改成DNF')
      .replace(/恢复第([一二三四五1-5])把(?=[，,。？?]|$)|第([一二三四五1-5])把加(?:两|2)秒/g,(_,restore:string,add:string)=>{
        const ord=restore || add;
        const at=Number(ord)?Number(ord)-1:'一二三四五'.indexOf(ord);
        const next=restore?original?.[at]:Number.isFinite(Number(times![at]))?(Number(times![at])+2).toFixed(/\.\d{3}$/.test(times![at])?3:2):undefined;
        if(!next)valid=false;
        return '第'+ord+'把改成'+next;
      });
    const correction=/^(?:那)?(?:我)?把\s*(\d+(?:\.\d{1,3})?|DN[FS])\s*秒?\s*(?:改成|改为|改记为)\s*(DN[FS]|\d+(?:\.\d{1,3})?)\s*秒?\s*(?:[,，。]\s*(?:重算|平均是多少|再算平均))?[？?。]?$/i.exec(normalized);
    if(message===current && correction && original && positions(times,correction[1]).length>1){
      const [,old,next]=correction;
      if(!/^DN/i.test(next) && !(Number(next)>0 && Number(next)<=86400))return;
      return chooseAttempt({kind:'ao5',original,inputs:times,metric:untrimmed?'mean':'trimmed',pending:{old,next,...(scalarOnly.test(request)?{scalar:true as const}:{})}},lang);
    }
    const byValue = normalized.replace(/(第[一二三四五1-5]把)也\s*(?=DN[FS])/gi,'$1改成').replace(/^(?:那)?(?:我)?把\s*(\d+(?:\.\d{1,3})?|DN[FS])\s*秒?\s*(改成|改为|改记为)/i,(_,old:string,verb:string)=>{
      const matches=positions(times!,old);
      if(matches.length!==1){valid=false;return '';}
      return '第'+matches[0]+'把'+verb;
    });
    const edits=byValue.replace(/撤销刚才对(第[一二三四五1-5]把)的修改[,，]恢复/g,'$1恢复为').replace(/最后一把的\s*(DN[FS]|\d+(?:\.\d{1,3})?)\s*留着/i,(_,value:string)=>{
      if(times![4].toUpperCase()!==value.toUpperCase())valid=false;
      return '';
    });
    const remainder=edits.replace(/(?:第([一二三四五1-5])把|最[后末](?:那|一)?把?)(?:\s*(\d+(?:\.\d+)?)\s*)?\s*(?:其实是|(?:超时)?也?(?:改为|改成|改记为|改(?=\s*DN[FS])|更正[成为]|记[作成]|判[作为]?|变[成为])|被改判|(?:申诉(?:成功[,，]?|后))?恢复[为成到]|保持|保留|仍[为是]?|是)\s*(DN[FS]|\d+(?:\.\d{1,3})?)/gi,(operation:string,ordinal:string,old:string,value:string)=>{
      const i=ordinal ? ('一二三四五'.includes(ordinal)?'一二三四五'.indexOf(ordinal):Number(ordinal)-1) : 4;
      if(old && Number(old)!==Number(times![i]))valid=false;
      if(/保持|保留|仍/.test(operation) && times![i].toUpperCase()!==value.toUpperCase() && Number(times![i])!==Number(value))valid=false;
      times![i]=value;edited=true;return '';
    }).replace(/(?:其他|其余|另外)四(?:把|次)不变|其他都?不动|再算平均|再求\s*(?:Ao5|ao5|AO5)|后还有平均成绩吗|后这个平均有效吗|现在还能有有效平均吗|新平均是多少|剩下几把参与平均|结果是多少|这个平均有效吗|再帮我重算一次|这次的|平均变多少|差多少|这组还有平均吗|请重算|如果|这样|裁判|新的\s*Ao5\s*和原先相差几秒|那最终平均呢|平均还能报秒数吗|秒|[；;]|平均和原来差几秒|这组现在有有效平均吗|平均会变成多少|其余不变|再只|刚才|新的平均跟原来差多少|这时还能报一个秒数吗|重算|现在|其他一样|重新算|给我最终平均|还能有平均吗|五次平均还成立吗|平均有变化吗|平均是多少|把|[\s，,。？?]/g,'');
    if(!edited || !valid || remainder){times=undefined;untrimmed=false;}
  }
  if(!times || !original)return;
  const scope:RoundScope={kind:'ao5',original,inputs:times,metric:untrimmed?'mean':'trimmed'};
  return renderRound(scope,request,question,lang,before,previous);
}

export function renderRound(scope:RoundScope,request:string,question:string,lang:'zh'|'en',before?:string[],previous?:number|null):RoundResult|undefined {
  const {inputs:times,original}=scope;
  const scalarOnly=/(?:仅|只)(?:需)?(?:给|要|报|输出|写)(?:我)?(?:一个)?(?:平均)?(?:数字|数值|结果|[三3]个字母)[。？?]?$/;
  if(scope.metric==='first-three'){
    const mean=suppliedAverage(times.slice(0,3),3);
    if(mean==null)return;
    return {scope,answer:Number.isFinite(mean)?String(Number((mean/1000).toFixed(2))):'DNF',
      scalar:true,review:{before,original,inputs:times,question:request}};
  }
  if(scope.metric==='mean'){
    // Preserve the exact solve precision and round only once, after summing.
    if(!times.every(t=>Number(t)>0 && Number(t)<=86400) || /差多少|差几秒|相差|有变化|有效|剩下几把/.test(question))return;
    const sumMs=times.reduce((total,t)=>total+Math.round(Number(t)*1000),0);
    return {scope,answer:(Math.round(sumMs/50)/100).toFixed(2),review:{question:request,original,before,inputs:times},scalar:true};
  }
  const value=suppliedAverage(times,5);
  if(value==null)return;
  const result=Number.isFinite(value)?(value/1000).toFixed(2)+(lang==='zh'?' 秒':' s'):'DNF';
  const comparison=previous==null?'':previous===value?(lang==='zh'?'平均不变。':'Unchanged. '):(lang==='zh'?'平均改变。':'The average changes. ');
  const score=(v:string)=>/^DN[FS]$/i.test(v)?Infinity:Number(v);
  const sorted=[...times].sort((a,b)=>score(a)-score(b));
  const method={
    zh:'去掉 '+sorted[0]+' 和 '+sorted[4]+'，计入 '+sorted.slice(1,4).join('、')+'。'+(Number.isFinite(value)?'':'计入的三把中仍有 DNF 或 DNS。'),
    en:'Drop '+sorted[0]+' and '+sorted[4]+'. Count '+sorted.slice(1,4).join(', ')+'.'+(Number.isFinite(value)?'':' A DNF or DNS remains.'),
  }[lang];
  const change=previous!=null && Number.isFinite(previous) && Number.isFinite(value) && /(?:差|变|变化|改变)了?(?:多少|几秒)|相差/.test(question)
    ? (lang==='zh'?'相差 ':'Difference: ')+(Math.abs(value-previous)/1000).toFixed(2)+(lang==='zh'?' 秒。':' s. ') : '';
  const positionText=lang==='zh' && Number.isFinite(value) && /哪(?:两|2)?把/.test(question)
    ? '去掉第 '+(times.indexOf(sorted[0])+1)+' 把和第 '+(times.lastIndexOf(sorted[4])+1)+' 把。':'';
  const answer=comparison+times.join(', ')+' → Ao5 = '+result+(lang==='zh'?'。':'. ')+change+positionText+method;
  // Plain arithmetic stays fully local. A judgement on user edits or
  // exclusions receives only this round, never unrelated conversation.
  const interpret=before!==undefined || /按顺序|依序|依次|分别|去掉|删掉|剔除|舍去|排除|取舍|两端/.test(question);

  if(/(?:只|仅)(?:报(?:告)?|给|要|写|输出)(?:新的?)?\s*(?:ao5|五次平均)[。？?]?$/i.test(request))
    return {scope,answer:'Ao5 = '+result,scalar:true,review:{question:request,original,before,inputs:times}};
  if(scalarOnly.test(request) ||
    (/(?:用三个字母表示|只写三个字母)[。？?]?$/.test(question) && !Number.isFinite(value)))
    return {scope,answer:Number.isFinite(value)?(value/1000).toFixed(2):'DNF',scalar:true,review:{question:request,original,before,inputs:times}};
  return {scope,answer,review:interpret?{question:request,original:before?original:undefined,before,inputs:times}:undefined};
}

// An explicit replacement and an undo are different state transitions.
// Provide the pre-edit vector, never the computed answer. Keep the original
// snapshot only when the resolver could actually read an original value.
export function independentRoundInputs({question:request,original,before}:RoundReview){
  const replace=before && resolveAttemptReference(request,before);
  if(replace)return {request,before};
  return {request,original,before};
}

// Only narrow a fresh, literal list. Preserve the user's spelling and order
// for the independent reader, without passing the timer's parsed values.
export function literalRoundList(raw:string){
  if(raw.length>512)return;
  const match=/(?:\d+(?:\.\d+)?|DN[FS])(?:\s*[,，、]\s*(?:\d+(?:\.\d+)?|DN[FS])){4}/i.exec(raw);
  if(!match)return;
  const outside=raw.slice(0,match.index)+raw.slice(match.index+match[0].length);
  if(/[\d.+＋]|DN[FS]|罚|取消|更正|改成|改为|撤销|恢复|penalty|undo|replace/i.test(outside.replace(/ao5/gi,'')))return;
  return match[0];
}

// Keep the checked timer result when a language model transposes a
// solve. Make the interpretation auditable instead of initiating another
// model-only calculation. A tie in the scores never changes their indices.
export function checkedRoundAnswer(answer:string,review:RoundReview,
  extraction:string|undefined,lang:'zh'|'en'){
  const {inputs,before}=review;
  const values=extraction?.trim().split(/[,，、\s]+/);
  if(values?.length===5 && values.every((v,i)=>sameSolve(v,inputs[i])))return answer;
  // A reader can transcribe the raw times before penalties. Accept that order
  // only when the same complete request also reproduces the adjusted round.
  if(!before && values?.length===5){
    const practice=readPracticeAttempts(review.question);
    if(practice?.inputs.length===5 && values.every((v,i)=>
      sameSolve(v,practice.original[i]) && sameSolve(inputs[i],practice.inputs[i])))return answer;
  }
  const changes=inputs.flatMap((v,i)=>before && !sameSolve(v,before[i])?
    [(lang==='zh'?'第 '+(i+1)+' 把':'#'+(i+1))+' '+before[i]+' → '+v]:[]);
  // The answer itself includes the entire sequence before trimming.
  const note=changes.length?(lang==='zh'?'本轮按以下修改计算，':'Applied edits: ')+changes.join(', ')+(lang==='zh'?'。':'. '):
    lang==='zh'?'按原始把序计算，未按快慢重新编号。':'Using the original attempt order, before sorting. ';
  return note+'\n'+answer;
}

// Ordinary three-solve means often omit the Mo3 abbreviation. Only accept
// a fully specified batch in seconds. Retain the original order for edits.
export function spokenMeanPlan(question:string,history:{role:string;content:string}[],lang:'zh'|'en'){
  const users=[...history.filter(m=>m.role==='user').map(m=>m.content),question];
  let values:string[]|undefined;
  for(const text of users){
    const q=text.replace(/\s+/g,' ').trim();
    const seed=/^(?:我)?(?:连续)?[三3][次把](?:成绩|用时)?(?:分别)?(?:是|为|用了|[:：])?\s*((?:\d+(?:\.\d{1,2})?秒?\s*[，、,]\s*){2}\d+(?:\.\d{1,2})?)\s*秒[，,。]?\s*(?:帮我|请)?(?:计算|算算|算一下|求)?(?:这三把的)?(?:算术)?平均(?:用时|值|时间)?(?:是多少秒?)?[。?？]?$/.exec(q);
    if(seed){
      values=seed[1].split(/\s*[，、,]\s*/).map(v=>v.replace('秒',''));
      continue;
    }
    if(!values)continue;
    const change=/^第([一二三123])[把次](?:手误[，,])?(?:其实是|改为|改成|更正为)\s*(\d+(?:\.\d{1,2})?)\s*秒[，,。]\s*(?:请)?(?:重算|重新算|更新)(?:这[三3][把次]的)?(?:算术)?平均(?:值|用时)?[。?？]?$/.exec(q);
    if(!change){values=undefined;continue;}
    values[Number(change[1])?Number(change[1])-1:'一二三'.indexOf(change[1])]=change[2];
  }
  if(!values || values.some(t=>Number(t)<=0 || Number(t)>=600))return;
  const mean=suppliedAverage(values,3);
  if(mean==null || !Number.isFinite(mean))return;
  const answer='('+values.join(' + ')+') ÷ 3 = '+(mean/1000).toFixed(2)+{zh:' 秒',en:' s'}[lang];
  return {answer,averages:[{inputs:values,trimmed:false}]};
}

export function spokenMean(...args:Parameters<typeof spokenMeanPlan>){
  return spokenMeanPlan(...args)?.answer;
}

/** Only a complete, explicitly timed list and a single calculation request.
 * Unknown units, penalties, extra questions and stored-record requests stay
 * with the normal planner. Never extract incidental numbers from prose. */
export function suppliedAverageAnswer(question:string,lang:'zh'|'en'):string|undefined {
  return suppliedAveragePlan(question,lang)?.answer;
}

type AveragePlan={answer:string;round?:RoundResult;averages?:AssistantAnswer['averages']};
function timedInputs(tokens:string[]) {
  return tokens.map(v=>v.trim()).map(s=>/^DN[FS]$/i.test(s)?s:s.replace(/\s*(?:秒|seconds?|s)$/i,''));
}
function roundFromTokens(answer:string,tokens:string[]):AveragePlan {
  const inputs=timedInputs(tokens);
  return {answer,round:{answer,scope:{kind:'ao5',inputs,original:inputs.slice()}}};
}

// A complete, explicitly sized training window. Edits to an Ao5 stay
// with resolveAo5 so its original order is available on subsequent turns.
function trainingWindow(question:string,lang:'zh'|'en'):AveragePlan|undefined {
  const practice=readPracticeAttempts(question);
  if(practice){
    const {inputs,trimmed}=practice;
    const answer=trainingResult(inputs,trimmed,lang);
    if(trimmed && inputs.length===5)
      return {answer,round:{answer,scope:{kind:'ao5',inputs,original:practice.original}}};
    return {answer,averages:[{inputs,trimmed}]};
  }
  const match=/^(?:请|帮我|请帮我)?(?:算一下|计算|求|算)?\s*([am]o)([1-9]\d{0,3})\s*[:：]\s*(.+?)[?？。]?$/i.exec(question.trim());
  if(!match)return;
  const trimmed=match[1].toLowerCase()==='ao',n=Number(match[2]);
  if(n>1000 || n<3 || (trimmed && n<=5))return;
  const inputs=timedInputs(match[3].split(/\s*[,，、]\s*|\s+(?=\d|DN[FS])/i));
  if(inputs.length!==n || !inputs.every(v=>/^DN[FS]$/i.test(v) ||
      (/^\d{1,5}(?:\.\d{1,3})?$/.test(v) && Number(v)>0 && Number(v)<=86400)))return;
  return {answer:trainingResult(inputs,trimmed,lang),averages:[{inputs,trimmed}]};
}

function trainingResult(inputs:string[],trimmed:boolean,lang:'zh'|'en'){
  const ms=inputs.map(v=>/^DN/i.test(v)?Infinity:Math.round(Number(v)*1000));
  const {averageMs}=timedAverageBreakdown(ms,trimmed);
  const value=Number.isFinite(averageMs)?(averageMs/1000).toFixed(2)+{zh:' 秒',en:' s'}[lang]:'DNF';
  return (trimmed?'Ao':'Mo')+inputs.length+' = '+value;
}

export function suppliedAveragePlan(question:string,lang:'zh'|'en'):AveragePlan|undefined {
  const window=trainingWindow(question,lang);
  if(window)return window;
  const last=lastAo5Limit(question,lang);
  if(last) return {answer:last};
  const token=String.raw`(?:\d+(?:\.\d{1,3})?\s*(?:秒|seconds?|s)?|DNF|DNS)`;
  const list=String.raw`(${token}(?:\s*(?:[,，、]|和|及|and)\s*${token}){2,4})`;
  if (/^(?:三阶)?五次里有两把\s*DNF[，,]五次平均还有效吗[？?。]?$/i.test(question.trim()))
    return {answer:lang==='zh'?'该五次平均记为 DNF。只能去掉一次最差成绩，两把 DNF 中仍有一把计入中间三次。':'The average is DNF. Only one worst result is dropped, so one of the two DNFs remains among the three counted attempts.'};
  // Recognize a complete timed vector and a trimmed-mean operator
  // independently. Keep the original order in the checkpoint for edits.
  const ordinary=/^(?:三|3)(?:次|把)(?:用时|成绩|计时)(?:依次|分别)?(?:是|为|:)?((?:\d+(?:\.\d{1,3})?秒?[,、]){2}\d+(?:\.\d{1,3})?秒)[,。;](?:求|算|计算|给出)?(?:普通|算术|普通算术)平均(?:值|用时)?(?:是多少)?[。?!]?$/.exec(question.normalize('NFKC').replace(/\s/g,''));
  if(lang==='zh'&&ordinary)return timedAverageAnswer(ordinary[1],3,lang);
  const vector=/^(?:[二三四五六七]阶)?(?:练习|训练|计时)?(?:一组)?(?:[五5](?:次|把)(?:练习|训练|计时)?)?(?:用时|成绩|时间)?(?:分别|依次)?(?:为|是|:)?((?:(?:\d+(?:\.\d{1,2})?秒?|DNF)[,、]){4}(?:\d+(?:\.\d{1,2})?秒?|DNF))[,。;](.+)$/i.exec(question.normalize('NFKC').replace(/\s/g,''));
  if(lang==='zh' && vector && /^(?:问|求|算|计算|给出)?(?:Ao5|去尾平均)(?:是多少)?[。?!]?$/i.test(vector[2]))
    return timedAverageAnswer(vector[1],5,lang);
  if(lang==='zh' && vector && /^(?:去(?:掉)?两头|去(?:掉)?(?:最[快大小好]|最高)(?:和|与|及)?最[慢差低小大]|去掉一[个次]最高和一[个次]最低)(?:后|再)?(?:求|算|取)?(?:平均(?:值)?|均值)(?:保?留(?:到)?(?:小数点?后)?[两二2]位(?:小数)?)?[。?!]?$/.test(vector[2])){
    const inputs=vector[1].replace(/秒/g,'').split(/[,、]/);
    const ms=suppliedAverage(inputs,5);
    if(ms!==undefined)return roundFromTokens(ms!==null && Number.isFinite(ms)?(ms/1000).toFixed(2)+' 秒':'DNF',inputs);
  }
  const spokenList=question.trim().replace(/一次\s*DNF/ig,'DNF').replace(/,\s*and\s+/ig,', ');
  const five=new RegExp(String.raw`^五把(?:成绩)?(?:是|为)\s*${list}[，,。]\s*(?:三阶)?(?:五次)?平均(?:成绩)?是多少[?？。]?$`,'i').exec(spokenList)
    ?? new RegExp(String.raw`^a 3x3 average has times\s+${list}\.\s*what is the average\??$`,'i').exec(spokenList);
  const prefix=new RegExp(String.raw`^(?:请|请帮我|帮我)?(?:计算|求|算)?(?:一下)?(?:这|本轮|这组)?(?:五把|五次|5把)?(?:成绩)?的?\s*(?:ao5|去尾平均)\s*[,，:：]\s*(?:(?:时间|成绩|用时)(?:为|是))?${list}[。？！?]?$`,'i').exec(spokenList);
  if(prefix && /五把|五次|5把|ao5\s*[,，]/i.test(spokenList) && prefix[1].split(/[,，、]/).length===5)return timedAverageAnswer(prefix[1],5,lang);
  const labelled=new RegExp(String.raw`^(?:这)?(?:五(?:把|次)|计时)(?:用时|成绩|结果)?(?:分别)?(?:为|是|[：:])\s*${list}[，,。]\s*(?:请|麻烦)?(?:帮我|给我)?(?:按|求|算|计算)?(?:一下)?\s*ao5\s*(?:求成绩|求平均|怎么算)?[。？！?]?$`,'i').exec(spokenList);
  if(labelled && labelled[1].split(/[,，、]/).length===5)return timedAverageAnswer(labelled[1],5,lang);
  const validity=new RegExp(String.raw`^(?:算|计算)?(?:五次平均|Ao5)(?:时)?(?:结果|成绩)(?:是|为|[:：])\s*${list}[，,。]\s*(?:这组|该组)?平均(?:还)?有效吗[？?。]?$`,'i').exec(spokenList);
  if (validity) {
    const attempts=validity[1].split(/\s*[,，、]\s*/);
    if (attempts.length===5 && attempts.filter(attempt=>/^DN[FS]$/i.test(attempt)).length>=2)
      return roundFromTokens(lang==='zh'?'该组平均为 DNF。五次平均只能剔除一个最差成绩，剩余三把中仍有 DNF 或 DNS。':'The average is DNF. Only one worst result is discarded, leaving a DNF or DNS among the three counted attempts.',attempts);
  }
  if(five)return timedAverageAnswer(five[1],5,lang);
  const trimmedExample=new RegExp(String.raw`^(?:请|帮我|请帮我)?(?:计算|算一下)(?:这)?(?:五|5)(?:次|把)三阶成绩的\s*ao5\s*[:：]\s*${list}[。；;]\s*(?:请)?说明去掉哪两(?:次|把)(?:以及|和)计算结果[。？?]?$`,'i').exec(spokenList);
  if(trimmedExample) {
    const attempts=trimmedExample[1].split(/\s*(?:[,，、]|和|及|and)\s*/i);
    if(attempts.length!==5)return;
    const value=suppliedAverage(attempts,5);
    if(value==null)return;
    const time=(t:string)=>/^DN[FS]$/i.test(t)?Infinity:parseFloat(t);
    const ordered=[...attempts].sort((a,b)=>time(a)-time(b));
    const seconds=(t:string)=>Number.isFinite(time(t)) ? time(t).toFixed(2)+(lang==='zh'?' 秒':' s') : t.toUpperCase();
    const result=Number.isFinite(value)?seconds(String(value/1000)):'DNF';
    const answer=lang==='zh' ? `去掉最快的 ${seconds(ordered[0])} 和最慢的 ${seconds(ordered[4])}。中间三次为 ${ordered.slice(1,4).map(seconds).join('、')}，Ao5 为 ${result}。`
      : `Drop the fastest (${seconds(ordered[0])}) and slowest (${seconds(ordered[4])}). The middle three are ${ordered.slice(1,4).map(seconds).join(', ')}. Ao5 = ${result}.`;
    return roundFromTokens(answer,attempts);
  }
  const replaceSlowest=new RegExp(String.raw`^(?:练习)?成绩(?:是|为)?\s*${list}\s*[,，。]\s*(?:如果|若)?只?把最慢的?(?:一把)?改成\s*(\d+(?:\.\d{1,3})?)\s*秒[,，。]\s*Ao5\s*(?:会不会变|会变吗)[,，。]\s*(?:还是|现在是|变成)几秒[？?。]?$`,'i').exec(question.trim());
  if(replaceSlowest) {
    const times=replaceSlowest[1].split(/\s*(?:[,，、]|和|及|and)\s*/i);
    if(times.length!==5 || times.some(t=>!Number.isFinite(parseFloat(t))))return;
    const originalInputs=timedInputs(times);
    const before=suppliedAverage(times,5);
    const worst=Math.max(...times.map(t=>parseFloat(t)));
    times[times.findIndex(t=>parseFloat(t)===worst)]=replaceSlowest[2];
    const after=suppliedAverage(times,5);
    if(before==null || after==null)return;
    const original=(before/1000).toFixed(2),updated=(after/1000).toFixed(2);
    const averages=[originalInputs,timedInputs(times)].map(inputs=>({inputs,trimmed:true}));
    if(lang==='en')return {averages,answer:'The Ao5 '+(original===updated?'stays the same':'changes')+'. Before: '+original+' s. After: '+updated+' s. Both discard the fastest and slowest solve.'};
    return {averages,answer:(original===updated?'不会变。':'会变。')+'两组都去掉最快和最慢各一把，原 Ao5 为 '+original+' 秒，替换后为 '+updated+' 秒。'};
  }
  // An explicit change to one named attempt is two independent Ao5 calculations.
  const change=new RegExp(String.raw`^(?:三阶|3x3)\s*(?:一轮)?(?:五|5)(?:把|次)(?:成绩)?(?:依次)?(?:是|为|[:：])\s*${list}[。；;，,]\s*(?:WCA\s*)?(?:平均|ao5)(?:成绩)?是多少[？?。]\s*如果把\s*(\d+(?:\.\d{1,3})?)\s*(?:秒)?\s*(?:也)?改成\s*(DNF|DNS)\s*[，,]?\s*(?:平均|ao5)(?:又)?是多少[？?。](?:请说明怎么算[。.]?)?$`,'i').exec(question.trim())
    ?? new RegExp(String.raw`^(?:计算|求)\s*${list}\s*的\s*ao5[。？?]\s*(?:如果|若)(?:再)?把\s*(\d+(?:\.\d{1,3})?)\s*(?:秒)?\s*(?:换成|改成)\s*(DNF|DNS)\s*(?:呢)?[？?。]?$`,'i').exec(question.trim());
  if(change) {
    const times=change[1].split(/\s*(?:[,，、]|和|及|and)\s*/i);
    const indices=times.flatMap((value,i)=>parseFloat(value)===Number(change[2])?[i]:[]);
    if(times.length!==5 || indices.length!==1 || !/(?:秒|\d\.\d)/.test(change[1]))return;
    const calculate=(values:string[])=>suppliedAverageAnswer('what is the ao5 of '+values.map(v=>/^DN[FS]$/i.test(v)?v:parseFloat(v)+' seconds').join(', '),lang);
    const originalInputs=timedInputs(times);
    const before=calculate(times);
    const kept=times.map(t=>/^DN[FS]$/i.test(t)?Infinity:parseFloat(t)).sort((a,b)=>a-b).slice(1,-1);
    const arithmetic=kept.every(Number.isFinite)
      ? (lang==='zh'?' 本轮计算式为 ':' This round uses ')+'('+kept.map(v=>Number.isInteger(v*100)?v.toFixed(2):String(v)).join(' + ')+') ÷ 3.'
      : '';
    times[indices[0]]=change[3];
    const after=calculate(times);
    if(before && after)return {averages:[originalInputs,timedInputs(times)].map(inputs=>({inputs,trimmed:true})),answer:before+arithmetic+'\n'+(lang==='zh'?'把 '+change[2]+' 秒改为 '+change[3]+' 后，':'After replacing '+change[2]+' s with '+change[3]+', ')+after.split(lang==='zh'?'。':'. ')[0]};
    return;
  }
  const zh=new RegExp(String.raw`^(?:([五三53])次)?成绩\s*(?:是|为|[:：])\s*${list}\s*[,，;；]?\s*(?:请)?(?:计算|算一下|求)?\s*(ao5|mo3|五次平均|三次平均)\s*(?:是|为|等于)?\s*(?:多少)?[?？。]*$`,'i').exec(question.trim());
  const en=new RegExp(String.raw`^what(?:'s| is)\s+(?:the\s+)?(ao5|mo3)\s+(?:of|for)\s+${list}\s*\??$`,'i').exec(question.trim());
  // A complete, explicitly named Ao5 with decimal solve times can be
  // written on either side of the list. Leave bare integers, other units,
  // edits, compound requests and arbitrary prose to the regular handlers.
  const direct=new RegExp(String.raw`^(?:请|帮我|请帮我)?(?:计算|求|算一下|算)?\s*ao5\s*[:：]\s*${list}[。?？]?$`,'i').exec(question.trim())
    ?? new RegExp(String.raw`^${list}\s*[,，]?\s*(?:这(?:一)?组|的)?\s*(?:计算|求|算一下|算)?\s*ao5[。?？]?$`,'i').exec(question.trim());
  const raw=zh?.[2]??en?.[2]??direct?.[1];
  if(!raw)return;
  const format=direct || /ao5|五次/i.test(zh?.[3]??en?.[1]??'')?'ao5':'mo3',n=format==='ao5'?5:3;
  if(zh?.[1] && ({五:5,三:3,'5':5,'3':3} as Record<string,number>)[zh[1]]!==n)return;
  return timedAverageAnswer(raw,n,lang,!!direct);
}

// Normalization is a single pass. Re-entering the utterance parser with
// a normalized vector could match its own grammar indefinitely.
function timedAverageAnswer(raw:string,n:3|5,lang:'zh'|'en',direct=false):AveragePlan|undefined{
  const format=n===5?'ao5':'mo3';
  if(!/(?:秒|seconds?|s\b)/i.test(raw.replace(/DNS/gi,'')) && !(direct && /\d\.\d/.test(raw)))return;
  const tokens=raw.split(/\s*(?:[,，、]|和|及|and)\s*/i);
  if(tokens.length!==n)return;
  const value=suppliedAverage(tokens,n);
  if(value==null)return;
  const result=Number.isFinite(value)?(value/1000).toFixed(value>=600_000?0:2):'DNF';
  const unit=Number.isFinite(value)?{zh:' 秒',en:' seconds'}[lang]:'';
  const method=format==='ao5'
    ? {zh:'去掉一个最好和一个最差成绩后，计算剩余三次的平均；两次及以上 DNF/DNS 则为 DNF。',en:'Discard one best and one worst result, then average the remaining three; two or more DNF/DNS results make the average DNF.'}[lang]
    : {zh:'三次全部计入平均；任意一次 DNF/DNS 都使平均为 DNF。',en:'Average all three results; any DNF/DNS makes the mean DNF.'}[lang];
  const answer=`${format} = ${result}${unit}。${method}`.replace(/。/g,lang==='en'?'. ':'。');
  return n===5 ? roundFromTokens(answer,tokens) : {answer,averages:[{inputs:timedInputs(tokens),trimmed:false}]};
}

/** Self-contained two-block arithmetic means, with an explicit overall target.
 * Parse the entire question so extra goals, rounded input, and other average
 * conventions still reach the planner. Work in integer centiseconds. */
export function suppliedTargetMean(question:string,lang:'zh'|'en'):string|undefined {
  const text=question.replace(/\s/g,'');
  const count=String.raw`([1-9]\d{0,4})`;
  const seconds=String.raw`(\d{1,4}(?:\.\d{1,2})?)秒`;
  const block=count+'(?:把|次)(?:的)?(?:算术)?(?:平均|均值)(?:用时|成绩)?(?:是|为)?'+seconds;
  const sequence=new RegExp('^(?:训练记录分成两组[。；;])?(?:我)?前'+block+'[，,；;]后'+block+'[。；;，,]');
  const groups=sequence.exec(text);
  if(!groups)return;
  const combined=new RegExp('^(?:前'+count+'(?:把|次))?(?:合起来|合并|合在一起)(?:的)?(?:算术)?(?:平均|均值)(?:是|为)?多少[？?，,。]');
  const ask=combined.exec(text.slice(groups[0].length));
  if(!ask)return;
  const target=new RegExp('^(?:想|要)?让(?:全部|总共|总计|一共)?'+count+'(?:把|次)(?:的)?(?:算术)?(?:平均|均值)(?:恰好|正好)?(?:是|为)?'+seconds+'[，,]'+
    '(?:接下来|最后|剩下)(?:的)?'+count+'(?:把|次)(?:该|要)?(?:的)?(?:平均|均值)(?:该|需|要)?多少[？?。]?(?:(?:请)?(?:写出|给我|列出)算式[。.]?)?$');
  const goal=target.exec(text.slice(groups[0].length+ask[0].length));
  if(!goal)return;
  const n=Number(groups[1]),m=Number(groups[3]),total=Number(goal[1]),remaining=Number(goal[3]);
  if ((ask[1] && Number(ask[1])!==n+m) || total!==n+m+remaining)return;
  const cents=(value:string)=>Math.round(Number(value)*100);
  const a=cents(groups[2]),b=cents(groups[4]),desired=cents(goal[2]);
  if(!a || !b || !desired)return;
  const used=n*a+m*b, needed=total*desired-used;
  const value=(amount:number)=>(amount/100).toFixed(2);
  const mean=(sum:number,size:number)=>(sum%size?' ≈ ':' = ')+value(sum/size);
  const first='('+n+' × '+groups[2]+' + '+m+' × '+groups[4]+') ÷ '+(n+m)+mean(used,n+m);
  const unit=lang==='zh'?' 秒':' s';
  if(needed<=0)return first+unit+'\n\n'+(lang==='zh'?'已用时间达到或超过目标总用时，剩余每次用时为正，无法达到目标平均。':'The time already used reaches or exceeds the target total, so positive remaining times cannot meet it.');
  return first+unit+'\n\n('+total+' × '+goal[2]+' − '+value(used)+') ÷ '+remaining+mean(needed,remaining)+unit;
}

type TrainingGroup = { label: string; successes: number; trials: number };

function trainingGroup(text: string): TrainingGroup | undefined {
  const zh = /^([A-Z甲乙丙丁])\s*组\s*(?:(?:共|完成|尝试|做了|共做了)\s*)?(\d{1,7})\s*(?:次|把)\s*[,、]?\s*(?:其中)?成功\s*(\d{1,7})\s*(?:次|把)$/i.exec(text);
  const en = /^group\s+([a-z])\s*:?\s*(\d{1,7})\s+success(?:es)?\s+(?:in|out of)\s+(\d{1,7})\s+(?:attempts?|trials?)$/i.exec(text);
  if (!zh && !en) return;
  const label = (zh ?? en)![1].toUpperCase();
  const trials = Number(zh ? zh[2] : en![3]);
  const successes = Number(zh ? zh[3] : en![2]);
  if (trials > 0 && successes <= trials) return {label, trials, successes};
}

// Accept complete requests for these operations. Additional study details,
// statistical tests or presentation constraints need the regular analysis path.
const trainingOperations = {
  comparison: /^(?:(?:请)?(?:分别)?(?:算出|计算|给出|比较|列出)?(?:两组|各组|两组的|各组的)?成功率(?:和|及|与)(?:相差多少个百分点|百分点(?:差|差值))|(?:compare|calculate|give) (?:the |both )?success rates? and (?:the |their )?(?:percentage.point (?:gap|difference)|difference in percentage points))$/i,
  rates: /^(?:(?:请)?(?:分别)?(?:算出|计算|给出|列出)?(?:两组的?|各组的?)?成功率(?:分别)?(?:是多少|各是多少)?|(?:calculate|give) (?:the |both )?success rates?)$/i,
  difference: /^(?:相差多少个百分点|(?:计算|给出)?(?:两组的?)?百分点差(?:值)?|(?:what is|give) the difference in percentage points)$/i,
  causality: /^(?:(?:再)?(?:解释|说明)(?:一下)?为什么(?:这两组(?:数据)?|这些数据|这组数据|这)?(?:无法|不能)(?:证明|说明)(?:(?:训练)?方法(?:有|具有)?)?(?:因果效[果应]|因果关系)|explain why (?:these (?:groups|counts|results|data)|this) (?:cannot|can't|do not|does not) (?:establish|prove|show) (?:causality|a causal effect))$/i,
  retest: /^(?:(?:并)?(?:建议|说明|给出)?(?:如何|怎么)?(?:设计|安排|做)(?:一次|一个)?公平的?(?:复测|对照试验|对照实验)|(?:suggest|design|propose) (?:a |one )?fair retest)$/i,
};

export function suppliedTrainingComparison(question: string, lang: 'zh'|'en'): string | undefined {
  if (!/成功率|success rates?/i.test(question)) return;
  const input = question.normalize('NFKC').trim().replace(/^(?:(?:请)?比较(?:我)?这两组训练|compare (?:my |these )?two training groups)[。.:]\s*/i,'');
  const rows = input.split(/\s*[;。.?!]\s*/).filter(Boolean);
  if (rows.length < 3) return;
  const [a,b] = rows.slice(0,2).map(trainingGroup);
  if (!a || !b || a.label===b.label) return;
  const clauses = rows.slice(2).flatMap(row=>row.split(/\s*,\s*|\s+and\s+(?=(?:explain|suggest|design|propose)\b)/i)).filter(Boolean);
  const operations = new Set<string>();
  for (const clause of clauses) {
    const match = Object.entries(trainingOperations).find(([,pattern])=>pattern.test(clause));
    if (!match) return;
    operations.add(match[0]);
  }
  const showRates = operations.has('rates') || operations.has('comparison');
  const showDifference = operations.has('difference') || operations.has('comparison');
  if (!showRates && !showDifference) return;

  // Cross multiplication keeps the sign and ties exact, even for very close rates.
  const difference = 100 * (a.successes*b.trials - b.successes*a.trials) / (a.trials*b.trials);
  const format = new Intl.NumberFormat('en-US',{maximumSignificantDigits:6,useGrouping:false});
  const name = (group: TrainingGroup) => lang==='en' ? 'Group '+group.label : group.label+(/^[A-Z]$/.test(group.label)?' 组':'组');
  const rates = [a,b].map(group=>{
    const value=100*group.successes/group.trials;
    const percentage=format.format(value);
    const sign=Number(percentage)===value ? ' = ' : ' ≈ ';
    return name(group)+(lang==='zh'?'：':': ')+group.successes+'/'+group.trials+sign+percentage+'%';
  }).join(lang==='zh'?'，':', ')+(lang==='zh'?'。':'.');
  const gap = format.format(Math.abs(difference));
  const rounded = Number(gap)!==Math.abs(difference);
  if (lang==='zh') {
    const comparison = !difference ? '两组成功率相同，相差 0 个百分点。' : name(a)+'比 '+name(b)+(difference>0?'高':'低')+(rounded?'约 ':' ')+gap+' 个百分点。';
    const lines = [[showRates?rates:'',showDifference?comparison:''].filter(Boolean).join(' ')];
    if (operations.has('causality')) lines.push('这两组汇总数只能说明本次观察到的差异。它们没有交代训练方法如何分配、两组任务是否同样难。打乱难度、先后顺序、疲劳和随机波动都可能影响成功率，因此仅凭这些记录无法把差异归因于训练方法。');
    if (operations.has('retest')) lines.push('复测时先定好成功标准和每种方法的尝试次数。把难度相近的任务配成对，每对任务随机分给两种方法，再随机决定执行顺序，统一热身和休息时间。记录每次成败，跨几天重复，再比较两种方法的成功率和百分点差。');
    return lines.join('\n\n');
  }
  const comparison = !difference ? 'The rates are equal (0 percentage points apart).' : name(a)+' is '+(rounded?'about ':'')+gap+' percentage points '+(difference>0?'higher':'lower')+' than '+name(b)+'.';
  const lines = [[showRates?rates:'',showDifference?comparison:''].filter(Boolean).join(' ')];
  if (operations.has('causality')) lines.push('These totals describe the observed rates. They do not tell us how methods were assigned or whether the tasks had comparable difficulty. Task difficulty, order, fatigue and chance could explain the difference, so the counts alone cannot establish a causal effect.');
  if (operations.has('retest')) lines.push('Define success and fix the number of attempts per method in advance. Pair tasks of similar difficulty, randomly assign the two methods within each pair and randomize their order, and keep warm-up and breaks consistent. Record each outcome across several days, then compare the rates and their percentage-point difference.');
  return lines.join('\n\n');
}

const chartComparisonWords=assistantPhraseWords(`
  这次 训练 有 张 一张 用时图 训练图 折线图 可 它 一路 都 在 变快 吗 逐个点 读 一下
  只 比较 首尾 头尾 最后 快了 还是 慢了 相差 几秒 多少秒 秒 一共 缩短 了 多少
  哪 一 段 下降 得 更多 第一 到 第二 第三 天 差 多少 降幅 更大
  compare the first and last point how many seconds faster or slower was it
  week day slowest did exceed than
  which interval dropped more from to second third by much read each trend
`);
export function scoreboardRequest(question:string) {
  const both=/^(?:读|看)?(?:附件|图片|比分图)(?:中|里)?[：: ]*([\p{L}]{1,12}队)\s*(?:和|与)\s*([\p{L}]{1,12}队)各(?:有|得)?(?:几|多少)分[？?，, ]*(?:请分别列出)?[。？?]?$/u.exec(question.trim());
  if (both && both[1]!==both[2]) return {teams:[both[1],both[2]],numberOnly:false,operation:'scores' as const};
  const query=/^(?:附件|图(?:片)?|比分(?:图|表))里?\s*([\p{L}]{1,12}队)\s*(?:领先|比)\s*([\p{L}]{1,12}队)\s*(?:领先|多)?(?:多少|几)分[？?。，, ]*(只(?:给|写|回)(?:数字|数值))?[。？?]?$/u.exec(question.trim());
  if (query && query[1]!==query[2]) return {teams:[query[1],query[2]],numberOnly:!!query[3],operation:'difference' as const};
}

export function scoreboardAnswer(raw:string,request:NonNullable<ReturnType<typeof scoreboardRequest>>) {
  let pair:unknown;
  try { pair=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')); } catch {return;}
  if (pair && typeof pair==='object' && !Array.isArray(pair)) {
    const byTeam=pair as Record<string,unknown>;
    if (Object.keys(byTeam).length!==2 || !request.teams.every(team=>Object.hasOwn(byTeam,team))) return;
    pair=request.teams.map(team=>byTeam[team]);
  }
  if (!Array.isArray(pair) || pair.length!==2 || !pair.every(n=>Number.isSafeInteger(n) && n>=0)) return;
  if(request.operation==='scores')return request.teams.map((name,i)=>name+' '+pair[i]+' 分').join('，')+'。';
  const diff=pair[0]-pair[1];
  if(request.numberOnly)return String(diff);
  if(!diff)return '两队打平，相差 0 分。';
  return request.teams[0]+(diff>0?'领先':'落后')+request.teams[1]+' '+Math.abs(diff)+' 分。';
}

export function chartComparison(question:string) {
  const q=question.normalize('NFKC').toLowerCase();
  if(!chartComparisonWords(q.replace(/[.]/g,'')))return;
  if(/slowest/.test(q) && /last/.test(q) && /by how many seconds/.test(q))return 'slowest-vs-last';
  if(/哪.*段|which interval/.test(q))return 'intervals';
  if(/逐个点|read each/.test(q))return 'trend';
  if(/首尾|头尾|first and last/.test(q))return 'endpoints';
}
export function compareChartReadings(raw:string,kind:NonNullable<ReturnType<typeof chartComparison>>,lang:'zh'|'en') {
  let points:unknown;
  try {points=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));} catch {return;}
  if(!Array.isArray(points) || points.length<2 || points.length>40 ||
    !points.every(p=>Array.isArray(p) && p.length===2 && typeof p[0]==='string' && /^[\p{L}\p{N}. /:_-]{1,32}$/u.test(p[0]) &&
      typeof p[1]==='number' && Number.isFinite(p[1]) && p[1]>=0))return;
  const series=points as [string,number][];
  if(new Set(series.map(([label])=>label)).size!==series.length)return;
  const seconds=series.map(([,value])=>value);
  const first=seconds[0],last=seconds.at(-1)!;
  const difference=(a:number,b:number)=>Number((a-b).toFixed(6));
  const delta=difference(last,first),zh=lang==='zh';
  if(kind==='slowest-vs-last') {
    const max=Math.max(...seconds);
    const labels=series.filter(([,value])=>value===max).map(([label])=>label).join(', ');
    const gap=difference(max,last);
    return zh?`${labels} 最慢，用时 ${max} 秒，比最后一个点多 ${gap} 秒。`:
      `${labels} had the slowest time (${max} s), ${gap} s above the final point (${last} s).`;
  }
  if(kind==='intervals') {
    if(seconds.length!==3)return;
    const left=difference(first,seconds[1]),right=difference(seconds[1],last);
    if(left<0 || right<0)return;
    const gap=Math.abs(difference(left,right));
    if(!zh)return `The first interval dropped by ${left} s and the second by ${right} s. `+(gap===0?'Both drops are equal.':`The ${left>right?'first':'second'} drop is larger by ${gap} s.`);
    return `第一段从 ${first} 秒降到 ${seconds[1]} 秒，缩短 ${left} 秒。第二段从 ${seconds[1]} 秒降到 ${last} 秒，缩短 ${right} 秒。`+(gap===0?'两段降幅相同。':`${left>right?'第一':'第二'}段降幅更大，两段相差 ${gap} 秒。`);
  }
  const endpoints=zh?`从 ${first} 秒到 ${last} 秒，`+(delta===0?'首尾一样快。':`最后${delta>0?'慢':'快'}了 ${Math.abs(delta)} 秒。`):
    `From ${first} s to ${last} s. `+(delta===0?'The first and last times are equal.':`The last time is ${Math.abs(delta)} s ${delta>0?'slower':'faster'}.`);
  if(kind==='endpoints')return endpoints;
  const faster=seconds.slice(1).every((n,i)=>n<seconds[i]);
  const trend=zh?(faster?'每个点都比上一次快。':'并非每个点都比上一次快。'):(faster?'Each time is faster than the previous time.':'The times do not get faster at every point.');
  return trend+' '+series.map(([label,value])=>label+' '+value+(zh?' 秒':' s')).join(zh?'，':', ')+(zh?'。':'. ')+endpoints;
}

/** Interpret face/magnitude separately: B2 and U2 cannot satisfy an F2 question. */
export function requestedCardMove(question:string) {
  const en=/^which (?:line|row) (?:contains|has) (?:a |the )?half turn of the (front|back|up|upper|down|lower|left|right) face[?.!]*$/i.exec(question.trim());
  const zh=/^哪(?:一)?行(?:公式|手顺)?(?:里)?(?:包含|有)([前后上下左右])(?:面)?(?:的)?(?:双转|半转|180度转动)[？?。]*$/.exec(question.trim());
  const double=/^which (?:line|row) (?:contains|has) (?:a |the )?double (front|back|up|down|left|right)[ -]face turn\b[?.!]*(?: include its exact notation[.!]?)?$/i.exec(question.trim());
  const face=(en?.[1]??double?.[1]??zh?.[1])?.toLowerCase();
  const faces:Record<string,string>={front:'F',back:'B',up:'U',upper:'U',down:'D',lower:'D',left:'L',right:'R',前:'F',后:'B',上:'U',下:'D',左:'L',右:'R'};
  if(face)return faces[face]+'2';
  const literal=/^which (?:labeled )?(?:line|row) (?:includes|contains|has) ([URFDLB](?:2|')?)\s*[?.!](?:\s*quote (?:the whole|that) row[.!]?)?$/i.exec(question.trim());
  return literal?.[1].toUpperCase();
}
export function findCardMove(raw:string,move:string,lang:'zh'|'en',numberOnly=false) {
  let rows:unknown;
  try {rows=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));} catch {return;}
  if(!Array.isArray(rows) || !rows.length || rows.length>24 ||
    !rows.every(r=>Array.isArray(r) && r.length===2 && typeof r[0]==='string' && /^[a-z0-9 -]{1,20}$/i.test(r[0]) &&
      typeof r[1]==='string' && /^(?:[URFDLBMESxyzurfdlb]w?(?:2['′’]?|['′’])?\s*)+$/.test(r[1])))return;
  if(move.startsWith('count-row:')) {
    const label=move.slice('count-row:'.length);
    const match=rows.filter(([id])=>id.toLowerCase()===label.toLowerCase());
    if(match.length!==1)return;
    const [id,alg]=match[0];
    const count=alg.match(/[URFDLBMESxyzurfdlb]w?(?:2['′’]?|['′’])?/g)!.length;
    if(numberOnly)return String(count);
    return id+' '+alg+' ('+count+(lang==='zh'?' 步)':' moves)');
  }
  if(move==='compare-lengths' || move==='compare-longer' || move==='shorter-formula') {
    if(rows.length!==2 || rows[0][0]===rows[1][0])return;
    const lengths=rows.map(([,alg])=>alg.match(/[URFDLBMESxyzurfdlb]w?(?:2['′’]?|['′’])?/g)!.length);
    const diff=lengths[0]-lengths[1];
    if(move==='shorter-formula')return diff===0?undefined:rows[diff<0?0:1][1];
    const longer=move==='compare-longer';
    const label=rows[(diff>0)===longer?0:1][0];
    return rows.map(([label,alg],i)=>label+' '+alg+' ('+lengths[i]+')').join('\n')+'\n'+
      (!diff?(lang==='zh'?'两行步数相同。':'Both rows have equal length.'):lang==='zh'?label+(longer?' 行多 ':' 行少 ')+Math.abs(diff)+' 步。':'Row '+label+(longer?' is longer by ':' is shorter by ')+Math.abs(diff)+(Math.abs(diff)===1?' move.':' moves.'));
  }
  const matching=(rows as [string,string][]).filter(([,alg])=>alg.match(/[URFDLBMESxyzurfdlb]w?(?:2|['′’])?/g)?.includes(move));
  if(!matching.length)return lang==='zh'?`图中各行均没有 ${move}。`:`None of the rows contains ${move}.`;
  return matching.map(([label,alg])=>label+' '+alg).join('\n')+' ('+move+')';
}

/** Locate a result by its printed metric; never search the other numeric column. */
export function requestedResultRow(question:string) {
  const singleCell=/\b(?:read|return|give)(?: me)? (?:just|only) the (regular 3x3|3x3 oh|one.handed) (average|single)[.!?]*$/i.exec(question.trim());
  if(singleCell)return {event:singleCell[1].toLowerCase()==='regular 3x3'?'333':'333oh',column:singleCell[2].toLowerCase()==='average'?2:1};
  const en=/^which event (?:in (?:this|the|that) (?:sheet|table) )?(?:had|has) (?:a |an )?(\d+(?:\.\d{1,2})?)\s*(?:s(?:econds?)? )?(single|average)[?.!]*$/i.exec(question.trim());
  const zh=/^(?:这张表里|表中)?哪(?:个|一)项目的(单次|平均)(?:是|为)\s*(\d+(?:\.\d{1,2})?)\s*秒?[？?。]*$/.exec(question.trim());
  if(!en && !zh)return;
  return {value:Number(en?.[1]??zh![2]),column:/single|单次/i.test(en?.[2]??zh![1])?1:2};
}
export function findResultRow(raw:string,request:{value?:number;event?:string;column:number},lang:'zh'|'en') {
  let rows:unknown;
  try {rows=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));}catch{return;}
  const seconds=(s:unknown)=>typeof s==='string' && /^\d{1,4}(?:\.\d{1,2})?$/.test(s);
  if(!Array.isArray(rows)||!rows.length||rows.length>64||!rows.every(row=>Array.isArray(row) &&
      row.length===3 && typeof row[0]==='string' && /^[\p{L}\p{N} ×x-]{1,40}$/u.test(row[0]) &&
      row.slice(1).every(cell=>seconds(cell)||cell===null)))return;
  if(request.event) {
    const label=request.event==='333'?/^3[x×]3(?:[x×]3)?(?: cube)?$/i:/^(?:3[x×]3(?:[x×]3)? (?:oh|one.handed)|one.handed)$/i;
    const selected=rows.filter(row=>label.test(row[0].trim()) && seconds(row[request.column]));
    return selected.length===1?String(selected[0][request.column]):undefined;
  }
  const matches=rows.filter(row=>seconds(row[request.column]) && Number(row[request.column])===request.value);
  if(!matches.length)return;
  const label=lang==='zh'?(request.column===1?'单次':'平均'):(request.column===1?'single':'average');
  return matches.map(row=>row[0]+' '+label+' '+row[request.column]+(lang==='zh'?' 秒':' s')).join('\n');
}

type ResultsSheet = Extract<import('./site_assistant_context.js').QueryScope,{kind:'results-sheet'}>;
export function sheetNumber(question:string,sheets:ResultsSheet['sheets'],previous?:ResultsSheet['event'], previousSheet?:number):{event:ResultsSheet['event'];selected:number;answer:string}|undefined {
  let q=question.toLowerCase().replace(/我的(?=(?:这张|那张)?(?:比赛)?成绩表)/g,'');
  if(!sheets.length || /为什么|请解释|and why|what about my|还有|分别|list both|both values|which is|排名|我的|个人最佳|训练计划|世界|纪录|四阶|二阶|排名|percent|rank|record|personal best|4x4|2x2|相加|总和|合计|乘|sum|ratio|percent|多少倍|百分比/.test(q))return;
  // Item names describing the table headings do not select both rows.
  q=q.replace(/^.*?\b(?:lists|shows)\b[^.!?]*[.!?]\s*(?=read|give|return)/,'')
    .replace(/(?:把)?(?:单次|平均)换成(单次|平均)/g,'$1');
  // Signs in a formatting suffix are not additional subtraction operators.
  const signed=/正负号|正号|加号|带符号|有符号|正差带\+|\b(?:leading plus|plus (?:sign|or minus)|(?:keep|retain) the sign|explicit sign|signed (?:number|difference|result|format|convention))\b/i.test(q);
  q=q.replace(/[,，。.;；]\s*(?:(?:正差|正数|正值|差是正的).{0,10}(?:[+加]|正号)|正负号|(?:有符号|差值保留|保留正负号)|(?:give|use) (?:an? )?(?:explicit sign|plus or minus)|(?:just|only) the signed|(?:same|keep that) signed).*$/i,'');
  const minus=q.split(/\bminus\b|\bless\b(?!\s+than)|减去?/);
  if(minus.length===2) {
    const left=sheetNumber(minus[0],sheets,previous,previousSheet);
    if(!left)return;
    // Output instructions such as “only the signed difference” describe
    // the subtraction as a whole, not another operation on the right cell.
    const rightOperand=minus[1].replace(/[,，。.;；]\s*(?:请|只|光|数字|保留|输出|直接|just\b|only\b|give\b|return\b|include\b|i (?:need|want)\b|with (?:a |the )?(?:plus|minus|sign)\b|output\b|number\b|digits\b).*$/i,'');
    const right=sheetNumber(rightOperand,sheets,left.event,left.selected);
    if(!right)return;
    const difference=Math.round(Number(left.answer)*100)-Math.round(Number(right.answer)*100);
    const magnitude=/绝对值|magnitude|absolute/.test(q);
    const prefix=signed && !magnitude && difference>0?'+':'';
    return {...left,answer:prefix+((magnitude?Math.abs(difference):difference)/100).toFixed(2)};
  }
  if(minus.length>2)return;
  const average=/average|平均/.test(q),single=/single|单次/.test(q);
  const diff=/gap|differ|slower|apart|save on|差|慢多少|慢几|快了多少|减/.test(q);
  const oh=/one.handed|\boh\b|单手/.test(q),regular=/regular|普通三阶|三阶(?!单手)|3[x×]3/.test(q.replace(/3[x×]3 (?:oh|one.handed)|三阶单手/g,''));
  const event=oh?'oh':regular?'regular':previous;
  if(!event || !(average||single||diff))return;
  const first=/(?:first|original|initial|earlier) (?:sheet|table|upload|image|screenshot|oh|regular)|第(?:一|1)(?:张|份)|(?:最先发|先传)的|(?:最开始|最先)(?:那|的)?张|[原旧老](?:表|图)/.test(q);
  const newest=/updated|latest|revised|replacement|new(?:er)? (?:sheet|table)|(?:next|second) (?:upload|image|sheet|table)|(?:sheet|table|image|upload) (?:two|2)\b|第(?:二|2)(?:张|份)|后(?:发|传)的|后一张|新表|(?:最新|新)图|今天/.test(q);
  const other=/the other (?:sheet|upload|image|table)|另一张(?:图|表)/.test(q);
  const selected=other && sheets.length===2 && previousSheet!==undefined?1-previousSheet:first?0:newest?sheets.length-1:previousSheet??sheets.length-1;
  const latest=sheets[selected];
  if(!latest)return;
  const col=average?1:0;
  const cross=/(?:between|across).{0,16}(?:sheets|tables)|比较两张表|两张表.{0,20}(?:相比|相差|差)/.test(q);
  let cents:number;
  if(cross && diff && sheets.length===2 && average!==single && !(regular&&oh))cents=Math.abs(sheets[1][event][col]-sheets[0][event][col]);
  else if(cross)return;
  else if(diff && average!==single && (regular&&oh || /两项|两行|both events/.test(q)))cents=Math.abs(latest.regular[col]-latest.oh[col]);
  else if(diff && (single&&average || /two oh times/.test(q)) && !(regular&&oh))cents=Math.abs(latest[event][0]-latest[event][1]);
  else if(!diff && average!==single && !(regular&&oh))cents=latest[event][col];
  else return;
  return {event,selected,answer:(cents/100).toFixed(2)};
}

/** Explain standalone timer terms from the same rule that scores the solves.
 * Leave numeric examples, comparisons and competition formats to their own routes. */
export function averageDefinition(question:string, lang:'zh'|'en'):string|undefined {
  const text=question.normalize('NFKC').trim().replace(/[?？。!！.]+$/u,'').trim();
  const match=/^(?:(?:请问|请解释一下|解释一下|什么是)?(?:魔方)?(?:计时)?(?:里|中)?的?|what (?:is|does) (?:an? )?)\s*ao\s*([1-9]\d{0,3})(?:\s*(?:是什么意思|是什么|怎么计算|怎么算|的定义|mean|stand for))?$/i.exec(text);
  if(!match || /^ao\s*\d+$/i.test(text))return;
  const n=Number(match[1]);
  if(n<3)return;
  const trim=trimCount(n);
  return lang==='zh'
    ? 'Ao'+n+' 是 Average of '+n+' 的缩写。在魔方根计时器中，取连续 '+n+' 次成绩，去掉最快和最慢各 '+trim+' 次，计算剩余 '+(n-2*trim)+' 次的算术平均值。'
    : 'Ao'+n+' means Average of '+n+'. In CubeRoot, discard the fastest '+trim+' and slowest '+trim+' of '+n+' consecutive solves, then average the remaining '+(n-2*trim)+'.';
}
