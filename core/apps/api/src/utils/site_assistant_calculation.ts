import {assistantPhraseWords} from '@cuberoot/shared/site-assistant';
import {averageOfN,meanOfN} from '@cuberoot/shared/timer/stats';
import type {Solve} from '@cuberoot/shared/timer/types';

export function suppliedAverage(tokens:string[],n:3|5) {
  const solves:Solve[]=tokens.map((text,i)=>({id:String(i),ts:i,event:'333',scramble:'',
    penalty:/^DNF$/i.test(text)?'DNF':/^DNS$/i.test(text)?'DNS':'ok',
    timeMs:/^DN[FS]$/i.test(text)?0:Math.round(parseFloat(text)*1000)}));
  if(solves.some(s=>s.penalty==='ok'&&(!Number.isSafeInteger(s.timeMs)||s.timeMs<=0||s.timeMs>86_400_000)))return;
  return n===5?averageOfN(solves,n):meanOfN(solves,n);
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
  let times:string[]|undefined,previous:number|null|undefined;
  for(const message of [...history,{role:'user',content:question}]) {
    if(message.role!=='user')continue;
    const q=message.content.trim();
    const seed=/^(?:我(?:的)?)?(?:三阶|3x3)?(?:一轮)?[五5](?:把|次)(?:三阶)?(?:成绩|用时)?(?:依次)?(?:是|为|[:：])?\s*((?:\d+(?:\.\d{1,2})?|DN[FS])(?:\s*[、，,]\s*(?:\d+(?:\.\d{1,2})?|DN[FS])){4})\s*秒?[，,。]\s*(?:按\s*(?:WCA|正式)\s*规则\s*)?(?:(?:请算|求)(?:正式)?\s*ao5|(?:五次)?平均(?:是)?多少秒?|帮我取比赛平均)(?:[。？?，,]\s*(?:请)?(?:列出|写出|说明)(?:被)?(?:去掉|剔除)的(?:两把|成绩))?[。？?]?$/i.exec(q);
    if(seed){times=seed[1].split(/[、，,]/).map(s=>s.trim());previous=undefined;continue;}
    if(!times)continue;
    previous=suppliedAverage(times,5);
    let edited=false, valid=true;
    // An instruction to leave a specified solve unchanged must agree with the stored value.
    // Resolve a value-only correction only when it identifies exactly one solve.
    const byValue = q.replace(/^(?:那)?(?:我)?把\s*(\d+(?:\.\d{1,2})?|DN[FS])\s*秒?\s*(改成|改为|改记为)/i,(_,old:string,verb:string)=>{
      const matches=times!.flatMap((v,i)=>v.toUpperCase()===old.toUpperCase() || Number(v)===Number(old)?[i]:[]);
      if(matches.length!==1){valid=false;return '';}
      return '第'+(matches[0]+1)+'把'+verb;
    });
    const edits=byValue.replace(/撤销刚才对(第[一二三四五1-5]把)的修改[,，]恢复/g,'$1恢复为').replace(/最后一把的\s*(DN[FS]|\d+(?:\.\d{1,2})?)\s*留着/i,(_,value:string)=>{
      if(times![4].toUpperCase()!==value.toUpperCase())valid=false;
      return '';
    });
    const remainder=edits.replace(/(?:第([一二三四五1-5])把|最[后末](?:那|一)?把?)(?:\s*(\d+(?:\.\d+)?)\s*)?\s*(?:其实是|(?:超时)?也?(?:改为|改成|改记为|改(?=\s*DN[FS])|更正[成为]|记[作成]|判作|判)|被改判|(?:申诉(?:成功[,，]?|后))?恢复[为成到]|保持|保留|仍[为是]?|是)\s*(DN[FS]|\d+(?:\.\d{1,2})?)/gi,(_,ordinal:string,old:string,value:string)=>{
      const i=ordinal ? ('一二三四五'.includes(ordinal)?'一二三四五'.indexOf(ordinal):Number(ordinal)-1) : 4;
      if(old && Number(old)!==Number(times![i]))valid=false;
      times![i]=value;edited=true;return '';
    }).replace(/(?:其他|其余|另外)四(?:把|次)不变|这次的|平均变多少|差多少|这组还有平均吗|请重算|如果|这样|裁判|新的\s*Ao5\s*和原先相差几秒|那最终平均呢|平均还能报秒数吗|秒|[；;]|平均和原来差几秒|这组现在有有效平均吗|平均会变成多少|其余不变|再只|刚才|新的平均跟原来差多少|这时还能报一个秒数吗|重算|现在|其他一样|重新算|给我最终平均|还能有平均吗|五次平均还成立吗|平均有变化吗|平均是多少|把|[\s，,。？?]/g,'');
    if(!edited || !valid || remainder)times=undefined;
  }
  if(!times)return;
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
  const change=previous!=null && Number.isFinite(previous) && Number.isFinite(value) && /差多少|差几秒|相差/.test(question)
    ? (lang==='zh'?'相差 ':'Difference: ')+(Math.abs(value-previous)/1000).toFixed(2)+(lang==='zh'?' 秒。':' s. ') : '';
  return comparison+times.join(', ')+' → Ao5 = '+result+(lang==='zh'?'。':'. ')+change+method;
}

/** Only a complete, explicitly timed list and a single calculation request.
 * Unknown units, penalties, extra questions and stored-record requests stay
 * with the normal planner. Never extract incidental numbers from prose. */
export function suppliedAverageAnswer(question:string,lang:'zh'|'en'):string|undefined {
  const last=lastAo5Limit(question,lang);
  if(last) return last;
  const token=String.raw`(?:\d+(?:\.\d{1,3})?\s*(?:秒|seconds?|s)?|DNF|DNS)`;
  const list=String.raw`(${token}(?:\s*(?:[,，、]|和|及|and)\s*${token}){2,4})`;
  if (/^(?:三阶)?五次里有两把\s*DNF[，,]五次平均还有效吗[？?。]?$/i.test(question.trim()))
    return lang==='zh'?'该五次平均记为 DNF。只能去掉一次最差成绩，两把 DNF 中仍有一把计入中间三次。':'The average is DNF. Only one worst result is dropped, so one of the two DNFs remains among the three counted attempts.';
  const spokenList=question.trim().replace(/一次\s*DNF/ig,'DNF').replace(/,\s*and\s+/ig,', ');
  const five=new RegExp(String.raw`^五把(?:成绩)?(?:是|为)\s*${list}[，,。]\s*(?:三阶)?(?:五次)?平均(?:成绩)?是多少[?？。]?$`,'i').exec(spokenList)
    ?? new RegExp(String.raw`^a 3x3 average has times\s+${list}\.\s*what is the average\??$`,'i').exec(spokenList);
  const validity=new RegExp(String.raw`^(?:算|计算)?(?:五次平均|Ao5)(?:时)?(?:结果|成绩)(?:是|为|[:：])\s*${list}[，,。]\s*(?:这组|该组)?平均(?:还)?有效吗[？?。]?$`,'i').exec(spokenList);
  if (validity) {
    const attempts=validity[1].split(/\s*[,，、]\s*/);
    if (attempts.length===5 && attempts.filter(attempt=>/^DN[FS]$/i.test(attempt)).length>=2)
      return lang==='zh'?'该组平均为 DNF。五次平均只能剔除一个最差成绩，剩余三把中仍有 DNF 或 DNS。':'The average is DNF. Only one worst result is discarded, leaving a DNF or DNS among the three counted attempts.';
  }
  if(five)return suppliedAverageAnswer('成绩是 '+five[1]+'，求 ao5',lang);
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
    return lang==='zh' ? `去掉最快的 ${seconds(ordered[0])} 和最慢的 ${seconds(ordered[4])}。中间三次为 ${ordered.slice(1,4).map(seconds).join('、')}，Ao5 为 ${result}。`
      : `Drop the fastest (${seconds(ordered[0])}) and slowest (${seconds(ordered[4])}). The middle three are ${ordered.slice(1,4).map(seconds).join(', ')}. Ao5 = ${result}.`;
  }
  const replaceSlowest=new RegExp(String.raw`^(?:练习)?成绩(?:是|为)?\s*${list}\s*[,，。]\s*(?:如果|若)?只?把最慢的?(?:一把)?改成\s*(\d+(?:\.\d{1,3})?)\s*秒[,，。]\s*Ao5\s*(?:会不会变|会变吗)[,，。]\s*(?:还是|现在是|变成)几秒[？?。]?$`,'i').exec(question.trim());
  if(replaceSlowest) {
    const times=replaceSlowest[1].split(/\s*(?:[,，、]|和|及|and)\s*/i);
    if(times.length!==5 || times.some(t=>!Number.isFinite(parseFloat(t))))return;
    const before=suppliedAverage(times,5);
    const worst=Math.max(...times.map(t=>parseFloat(t)));
    times[times.findIndex(t=>parseFloat(t)===worst)]=replaceSlowest[2];
    const after=suppliedAverage(times,5);
    if(before==null || after==null)return;
    const original=(before/1000).toFixed(2),updated=(after/1000).toFixed(2);
    if(lang==='en')return 'The Ao5 '+(original===updated?'stays the same':'changes')+'. Before: '+original+' s. After: '+updated+' s. Both discard the fastest and slowest solve.';
    return (original===updated?'不会变。':'会变。')+'两组都去掉最快和最慢各一把，原 Ao5 为 '+original+' 秒，替换后为 '+updated+' 秒。';
  }
  // An explicit change to one named attempt is two independent Ao5 calculations.
  const change=new RegExp(String.raw`^(?:三阶|3x3)\s*(?:一轮)?(?:五|5)(?:把|次)(?:成绩)?(?:依次)?(?:是|为|[:：])\s*${list}[。；;，,]\s*(?:WCA\s*)?(?:平均|ao5)(?:成绩)?是多少[？?。]\s*如果把\s*(\d+(?:\.\d{1,3})?)\s*(?:秒)?\s*(?:也)?改成\s*(DNF|DNS)\s*[，,]?\s*(?:平均|ao5)(?:又)?是多少[？?。](?:请说明怎么算[。.]?)?$`,'i').exec(question.trim())
    ?? new RegExp(String.raw`^(?:计算|求)\s*${list}\s*的\s*ao5[。？?]\s*(?:如果|若)(?:再)?把\s*(\d+(?:\.\d{1,3})?)\s*(?:秒)?\s*(?:换成|改成)\s*(DNF|DNS)\s*(?:呢)?[？?。]?$`,'i').exec(question.trim());
  if(change) {
    const times=change[1].split(/\s*(?:[,，、]|和|及|and)\s*/i);
    const indices=times.flatMap((value,i)=>parseFloat(value)===Number(change[2])?[i]:[]);
    if(times.length!==5 || indices.length!==1 || !/(?:秒|\d\.\d)/.test(change[1]))return;
    const calculate=(values:string[])=>suppliedAverageAnswer('what is the ao5 of '+values.map(v=>/^DN[FS]$/i.test(v)?v:parseFloat(v)+' seconds').join(', '),lang);
    const before=calculate(times);
    const kept=times.map(t=>/^DN[FS]$/i.test(t)?Infinity:parseFloat(t)).sort((a,b)=>a-b).slice(1,-1);
    const arithmetic=kept.every(Number.isFinite)
      ? (lang==='zh'?' 本轮计算式为 ':' This round uses ')+'('+kept.map(v=>Number.isInteger(v*100)?v.toFixed(2):String(v)).join(' + ')+') ÷ 3.'
      : '';
    times[indices[0]]=change[3];
    const after=calculate(times);
    if(before && after)return before+arithmetic+'\n'+(lang==='zh'?'把 '+change[2]+' 秒改为 '+change[3]+' 后，':'After replacing '+change[2]+' s with '+change[3]+', ')+after.split(lang==='zh'?'。':'. ')[0];
    return;
  }
  const zh=new RegExp(String.raw`^(?:([五三53])次)?成绩\s*(?:是|为|[:：])\s*${list}\s*[,，;；]?\s*(?:请)?(?:计算|算一下|求)?\s*(ao5|mo3|五次平均|三次平均)\s*(?:是|为|等于)?\s*(?:多少)?[?？。]*$`,'i').exec(question.trim());
  const en=new RegExp(String.raw`^what(?:'s| is)\s+(?:the\s+)?(ao5|mo3)\s+(?:of|for)\s+${list}\s*\??$`,'i').exec(question.trim());
  if(!zh&&!en)return;
  const raw=zh?.[2]??en![2],format=/ao5|五次/i.test(zh?.[3]??en![1])?'ao5':'mo3',n=format==='ao5'?5:3;
  if(zh?.[1] && ({五:5,三:3,'5':5,'3':3} as Record<string,number>)[zh[1]]!==n)return;
  // At least one explicit seconds unit is required; bare numbers could be FMC.
  if(!/(?:秒|seconds?|s\b)/i.test(raw.replace(/DNS/gi,'')))return;
  const tokens=raw.split(/\s*(?:[,，、]|和|及|and)\s*/i);
  if(tokens.length!==n)return;
  const value=suppliedAverage(tokens,n);
  if(value==null)return;
  const result=Number.isFinite(value)?(value/1000).toFixed(value>=600_000?0:2):'DNF';
  const unit=Number.isFinite(value)?{zh:' 秒',en:' seconds'}[lang]:'';
  const method=format==='ao5'
    ? {zh:'去掉一个最好和一个最差成绩后，计算剩余三次的平均；两次及以上 DNF/DNS 则为 DNF。',en:'Discard one best and one worst result, then average the remaining three; two or more DNF/DNS results make the average DNF.'}[lang]
    : {zh:'三次全部计入平均；任意一次 DNF/DNS 都使平均为 DNF。',en:'Average all three results; any DNF/DNS makes the mean DNF.'}[lang];
  return `${format} = ${result}${unit}。${method}`.replace(/。/g,lang==='en'?'. ':'。');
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
