import { readPracticeAttempts, type AssistantAnswer, type AssistantAverage } from '@cuberoot/shared/site-assistant';
import { timedAverageBreakdown } from '@cuberoot/shared/timer/stats';
import { formatWcaResult } from './wca-format-result';

type Practice=ReturnType<typeof readPracticeAttempts>;

export function averageDetails({inputs,trimmed}:AssistantAverage,practice?:Practice) {
  if (!Array.isArray(inputs) || inputs.length<3 || inputs.length>1000 || typeof trimmed!=='boolean' ||
      !inputs.every(v=>typeof v==='string' && /^(?:DN[FS]|\d{1,5}(?:\.\d{1,3})?)$/i.test(v))) return;
  const times=inputs.map(v=>/^DN/i.test(v) ? Infinity : Math.round(Number(v)*1000));
  if (times.some(v=>v<=0 || (v!==Infinity && v>86_400_000))) return;
  const {dropped,averageMs}=timedAverageBreakdown(times,trimmed);
  const labels=times.map((ms,i)=>{
    if (!Number.isFinite(ms)) return inputs[i].toUpperCase();
    // Preserve milliseconds supplied by the user until the final rounding.
    return ms%10 ? inputs[i] : formatWcaResult(ms/10,'333','single',{timeUnit:'seconds'});
  });
  const kept=labels.filter((_,i)=>!dropped.has(i));
  const valid=Number.isFinite(averageMs);
  const total=formatWcaResult(valid ? averageMs/10 : -1,'333','average',{timeUnit:'seconds'});
  // Structured inputs already include penalties. Annotate only the matching revision.
  const penalties=practice && practice.trimmed===trimmed && practice.inputs.length===inputs.length &&
    practice.inputs.every((v,i)=>v===inputs[i] || Number(v)===Number(inputs[i]))
    ? practice.original.flatMap((raw,i)=>raw===practice.inputs[i]?[]:[{index:i,raw,adjusted:labels[i]}]) : [];
  return {inputs,labels,dropped,kept,valid,total,averageMs,trimmed,penalties};
}

export type AverageDetails=NonNullable<ReturnType<typeof averageDetails>>;

// Older conversations and free-form replies have no structured calculation.
// Only accept a full series with a matching result, never isolated numbers
// from a formula, a record table or an example in a rule explanation.
function recoverAverage(question:string,answer:string,practice?:Practice) {
  if (/步数|分钟|排名|纪录|举例|示例|example/i.test(question)) return;
  if (!practice && /[+＋]\s*[2２]/.test(question)) return;
  if (!/平均|[am]o\d|average|mean/i.test(question) && !/→ Ao5 =/i.test(answer)) return;
  const clean=answer.replace(/\*{1,2}/g,'');
  const details=practice ? averageDetails(practice,practice) : recoverPlainSeries(question,clean);
  if (!details) return;
  const results=Array.from(clean.matchAll(/(?:平均(?:值|成绩)?|[am]o\d+|average|mean|结果|[=≈])\s*(?:为|是|is|[:：=≈])?\s*(DNF|\d+(?:\.\d+)?)(?!\d|\.\d)/gi),m=>m[1]);
  const final=results.at(-1) ?? clean.trim().match(/^(DNF|\d+(?:\.\d+)?)\s*(?:秒|s|seconds?)?[。.]?$/i)?.[1];
  if (!final || (final.toUpperCase()!==details.total && Number(final)!==Number(details.total))) return;
  return details;
}

function recoverPlainSeries(question:string,clean:string) {
  const list=/(?:^|[^\d.:])((?:\d{1,5}(?:\.\d{1,3})?\s*(?:秒|s\b)?|DN[FS])(?:\s*[,，、]\s*(?:\d{1,5}(?:\.\d{1,3})?\s*(?:秒|s\b)?|DN[FS])){2,})(?![\d:]|\.\d)/i;
  const arrow=clean.indexOf('→ Ao5 =');
  const ordered=arrow<0 ? '' : clean.slice(0,arrow).split(/[\n。]/).at(-1)!;
  const named=clean.match(/(?:成绩|用时|times|attempts)\s*(?:分别)?(?:为|是|[:：])\s*([^\n。；;]+)/i)?.[1];
  const sequence=list.exec(ordered)?.[1] ?? list.exec(question)?.[1] ?? list.exec(named ?? '')?.[1];
  if (!sequence || !/秒|DN[FS]|\d\.\d|[am]o\d/i.test(sequence+question)) return;
  const inputs=sequence.split(/\s*[,，、]\s*/).map(s=>s.trim().replace(/(\d)\s*(?:秒|s)$/i,'$1'));
  const n=inputs.length;
  const explicit=/(?:ao|mo|average of |mean of )\s*(\d+)/i.exec(question);
  if (explicit && Number(explicit[1])!==n) return;
  const ordinary=/普通的?平均|算术平均|(?:不要?|别|没有?)(?:去掉?|剔除|删除|舍弃|去除)|全部计入|全算|mean of|mo\d/i.test(question);
  if (ordinary && /\bao\d|→ Ao5 =/i.test(question+' '+clean)) return;
  // A matching total alone cannot identify which solves were included.
  // An explicit choice from the server takes precedence in answerAverages.
  const trimmed=!ordinary && (n===5 || !!explicit || /去头尾|去尾平均/.test(question));
  if (!ordinary && !trimmed && n!==3) return;
  return averageDetails({inputs,trimmed});
}

export function answerAverages(question:string,result:AssistantAnswer) {
  if (result.clarificationOptions?.length || /^\s*[\[{]/.test(result.answer) || /(?:只|仅)(?:需)?(?:给|报|写|要|回|输出)(?:我)?(?:一个)?(?:数字|结果|数值|答案)|(?:answer|number) only/i.test(question)) return [];
  const practice=readPracticeAttempts(question);
  if (Array.isArray(result.averages) && result.averages.length) {
    const sets=result.averages.map(set=>set && averageDetails(set,practice));
    return sets.every((set):set is AverageDetails=>!!set) ? sets : [];
  }
  if (result.artifacts?.length || result.sources.length) return [];
  const details=recoverAverage(question,result.answer,practice);
  return details ? [details] : [];
}

// Only shorten the calculator's own template. Keep the full reply for
// history, copying, and text-only clients, including the order of attempts.
export function compactAverageText(answer:string) {
  return answer
    // The card already shows all five attempts in their original order.
    .replace(/^(?:按原始把序计算，未按快慢重新编号。|Using the original attempt order, before sorting\. ?)\n(?=[\d.DNFS, ]+ → Ao5 = )/i,'')
    .replace(/(?:\d+(?:\.\d+)?|DN[FS])(?:, (?:\d+(?:\.\d+)?|DN[FS])){4} → Ao5 = /i,'Ao5 = ')
    .replace(/去掉 [\d.DNFS]+ 和 [\d.DNFS]+，计入 [\d.DNFS、]+。(?:计入的三把中仍有 DNF 或 DNS。)?$/i,'')
    .replace(/ Drop [\d.DNFS]+ and [\d.DNFS]+\. Count [\d.DNFS, ]+\.(?: A DNF or DNS remains\.)?$/i,'')
    .trim() || answer;
}
