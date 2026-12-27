// A change in reporting population is not an edit to the observations.
// Rebuild the partitions from the source rather than rounded answers.
export function outcomeRateProof(rows:readonly string[]){
  const [source,...updates]=rows;
  if(!source || source.length>300 || !updates.length || !/DNF/i.test(source)||!/DNS/i.test(source))return;
  const items=[...source.matchAll(/(成功|DNF|DNS)\s*(\d{1,6}|[一二两三四五六七八九十])\s*(?:次|把|场)/gi)];
  const counts=new Map(items.map(m=>[m[1].toUpperCase(),Number(m[2])||'〇一二三四五六七八九十'.indexOf(m[2].replace('两','二'))]));
  if(items.length!==3 || counts.size!==3 || [...counts.values()].some(v=>v<1))return;
  const rest=items.reduce((t,m)=>t.replace(m[0],''),source);
  if(/[0-9]|不成功|未成功|不含|没有|失败|至少|已经包含|其中|无效|如果|假设|更正|追加|不是|另有|约|除外|不要|不计|未完成|为零/.test(rest))return;
  if(!counts.has('成功')||!counts.has('DNS')||!counts.has('DNF'))return;
  const success=counts.get('成功')!,dnf=counts.get('DNF')!,dns=counts.get('DNS')!;
  const tried=success+dnf;
  let population=tried, initial:number|undefined, metric:string|undefined;
  for(const raw of updates){
    const q=raw.replace(/[\s，,]/g,'').replace(/(?:改回|恢复到?|切回|回到|还原到?)(?=(?:最初|原始|起初|最早))/,'');
    if(q.length>38 || /也算失败|也算成功|不计入成功|不计入失败/.test(q))return;
    // Only accept an edit to the reporting basis. Any unbound
    // action, quantity or extra deliverable must go to the full reader.
    const words=q.replace(/成功率|失败率|实际尝试|实际出发|实际上场|未尝试|未出发|没出发|未上场|没上场|DNS|分母|最初|最早|起初|原始|多少|改成|改为|改看|改问|再算|现在|仍然|切回|沿用|只拿|只用|只按|把|将|若|如果|按|以|仅|拿|作|为|当|用|算上|包含|包括|也算|计入|算进|算入|不计|不算|排除|剔除|去掉|扣除|算|连|也|再|报|是|那么|那|多大|呢|的|[?？。]/gi,'');
    if(words)return;
    const successRate=q.includes('成功率'), failureRate=q.includes('失败率');
    if(successRate&&failureRate)return;
    if(successRate||failureRate)metric=successRate?'成功率':'失败率';
    if(!metric)return;
    const missed=/DNS|未出发|没出发|未上场|没上场|未尝试/i.test(q);
    const baseline=/最初|最早|起初|原始/.test(q);
    if(baseline){
      if(!initial || !q.includes('分母') || missed)return;
      population=initial;
    }else if(missed){
      if(/不计|不算|排除|剔除|去掉|扣除/.test(q))population=tried;
      else if(/包含|包括|也算|计入|算进|算入|算上/.test(q)&&!/不|别|除/.test(q))population=tried+dns;
      else return;
    }else if(/实际尝试|实际出发|实际上场/.test(q)&&!/不|除/.test(q))population=tried;
    else if(!/^(?:那|那么|改看|改问|现在|再算)?(?:成功率|失败率)(?:呢|是多少|多大)?[?？]?$/.test(q))return;
    initial??=population;
  }
  const numerator=metric==='成功率'?success:dnf;
  if(metric==='失败率'&&population!==tried)return; // DNS as a failure requires an explicit definition.
  const pct=numerator*100/population;
  return {state:{success,dnf,dns,tried,population,numerator},answer:metric+'为 '+numerator+'/'+population+
    (Number.isInteger(pct)?' = ':' ≈ ')+Number(pct.toFixed(2))+'%，分母'+(population===tried?'只含实际尝试':'包含未出发')+'。'};
}

// A parsed population is quantitative evidence even if written out in words.
// Independently check the displayed numbers, allowing for display rounding.
// An unexplained number in the answer never supplies its own denominator.
export function observedRateCheck(requests:readonly string[],answer:string){
  if(!requests.length || !/[％%÷/]/.test(answer))return;
  const normalized=answer.normalize('NFKC');
  const rates=[...normalized.matchAll(/(?<![\d.])([+-]?\d{1,12}(?:\.\d{1,12})?)\s*%/g)];
  const fractions=[...normalized.matchAll(/(?<![\d.])([+-]?\d{1,12})\s*[/÷]\s*(\d{1,12})(?![\d.])/g)];
  if(!rates.length && !fractions.length)return;
  const proof=outcomeRateProof(requests)??(requests.length===1?binaryRateProof(requests):undefined);
  if(!proof)return;
  const {numerator,population}=proof.state;
  return fractions.every(([,a,b])=>Number(b)>0 && Number(a)*population===numerator*Number(b)) &&
    rates.every(([,n])=>{
      const precision=n.split('.')[1]?.length??0;
      const error=Math.abs(Number(n)*population-numerator*100);
      return error<=(0.5*10**-precision+1e-12)*population;
    });
}

export const digits='零一二三四五六七八九';
export function belowHundred(word:string){
  const [a,b]=word.replace('两','二').split('十');
  return String(b===undefined?digits.indexOf(a):(a?digits.indexOf(a):1)*10+digits.indexOf(b));
}

// Fixed population with two mutually exclusive outcomes. Reclassifying
// existing observations conserves the total. Do not infer it from a rate,
// or mix corrections with new trials or excluded attempts.
export function binaryRateProof(rows:readonly string[]){
  const normalize=(q:string)=>q.normalize('NFKC').replace(/[\s,。?！!]/g,'');
  const [first,...changes]=rows.map(normalize);
  if(!first||first.length>180)return;
  const source=first.replace(/(?<![零一二两三四五六七八九十百千])([一二两三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])(?=[次把场])/g,belowHundred);
  const initial=/^(?:一组|本组|这组|训练|练习)?(?:如果|若|已知|共|总共|一共|假设|做了|练了)?([1-9]\d{0,5})(?:次|把|场)(?:复原|还原|练习|训练|测试|尝试|比赛)?(?:之?中|里)?(?:共|有|其中|其中有)?(\d{1,6})(?:次|把|场)(成功|失败)(?:求|计算|算|问|请算|请计算|给我)?(成功率|失败率)(?:是|为)?(?:多少|百分之几|多少%|是多少%)?$/.exec(source);
  if(!initial)return;
  const total=Number(initial[1]),count=Number(initial[2]);
  if(count>total)return;
  const original=initial[3]==='成功'?count:total-count;
  let successes=original,metric=initial[4];
  for(const q of changes){
    const anchor=/^(?:(?:重新|再|现在|改为|改成|回到|按|以|切回|沿用)*(最初|原来|原始|当前|刚才|上次)的?(?:这|那)?(?:(\d{1,6})(?:次|把|场)|一批|数据|结果)?(?:里|中)?)/.exec(q);
    if(anchor?.[2] && Number(anchor[2])!==total)return;
    if(anchor && /最初|原来|原始/.test(anchor[1]))successes=original;
    const body=q.slice(anchor?.[0].length??0);
    const transfer=/^(?:如果|若|假如|再|把|将|其中|有)*(\d{1,6}|[一二两三四五六七八九十])(?:次|把|场)(成功|失败)(?:改成|更正为|改为|调整为|变成|换成)(成功|失败)/.exec(body);
    if(transfer){
      if(transfer[2]===transfer[3])return;
      const amount=Number(transfer[1])||'〇一二三四五六七八九十'.indexOf(transfer[1].replace('两','二'));
      if(amount<1)return;
      successes+=transfer[2]==='成功'?-amount:amount;
      if(successes<0||successes>total)return;
    }
    const target=/^(?:再算|计算|改看|改问|求|算|那|此时|现在|新的|重新算)?(成功率|失败率)?(?:为|是)?(?:多少|百分之几|多少%)?呢?(?:别加解释|不用解释)?$/.exec(body.slice(transfer?.[0].length??0));
    if(!target || (!transfer&&!target[1]))return;
    metric=target[1]??metric;
  }
  const numerator=metric==='成功率'?successes:total-successes;
  const percentage=numerator*100/total;
  const exact=numerator*10000%total===0;
  return {answer:metric+(exact?'为':'约为')+Number(percentage.toFixed(2))+'%。',state:{population:total,numerator,metric,successes,original}};
}
