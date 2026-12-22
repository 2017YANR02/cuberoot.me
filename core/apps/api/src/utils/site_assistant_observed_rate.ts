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
  if(requests.length<2 || !/[％%÷/]/.test(answer))return;
  const normalized=answer.normalize('NFKC');
  const rates=[...normalized.matchAll(/(?<![\d.])([+-]?\d{1,12}(?:\.\d{1,12})?)\s*%/g)];
  const fractions=[...normalized.matchAll(/(?<![\d.])([+-]?\d{1,12})\s*[/÷]\s*(\d{1,12})(?![\d.])/g)];
  if(!rates.length && !fractions.length)return;
  const proof=outcomeRateProof(requests);
  if(!proof)return;
  const {numerator,population}=proof.state;
  return fractions.every(([,a,b])=>Number(b)>0 && Number(a)*population===numerator*Number(b)) &&
    rates.every(([,n])=>{
      const precision=n.split('.')[1]?.length??0;
      const error=Math.abs(Number(n)*population-numerator*100);
      return error<=(0.5*10**-precision+1e-12)*population;
    });
}
