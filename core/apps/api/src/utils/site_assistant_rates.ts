// Two-group rates. Preserve denominators and source order across edits.
// A missing count, an unsupported transformation or an unrelated turn must
// invalidate the local interpretation rather than reuse stale percentages.
type Sample = {name:string;total:number;hits:number};
const rate=/(?:合格|及格|达标|通过|好评)率/;
const group=/班|校|组|店|批|上午|下午|时段/;
// Resolve weights as a whole before interpreting quantities. A remaining
// fraction (e.g. a count cut in half) must still invalidate the calculation.
const equalWeights=/(?:权重)?一半一半|各(?:占|算|按)?一半|(?:(?:各自|两边|每组|每班)(?:权重)?|权重)一半|权重(?:对半|各半|五五开)|各占(?:百分之五十|50%)/;
const hasAverage=(q:string)=>/平均|除以?[二2]|等权/.test(q) || equalWeights.test(q);
const direction=/算高|高估|算低|低估|偏高|偏低|更高|更低|高于|低于|多算|少算/;
const absolute=/一定|必然|肯定|总是|总会|总把|一直|必定|一概而论/;
const change=/改|调整|调成|变成|修正|更正|换成|升到|降到/;
const pooled=/整体|总体|实际|真实|合并|汇总|合起来|合到|所有人|全体|全天|一块|总(?:通过|好评|合格|及格|达标)率/;
const numericOnly=/(?:只|仅)(?:要|回|给|贴|写|报|返回|输出)|直接报|百分(?:比|数)(?:就行|就好|即可|足够)/;
const unsafe=/查询|联网|查一下|搜索|链接|网站|比赛|训练|排名|WCA|数据库|文件|截图|上图|[英中]文|翻译|代码|表格|字以内|[一二两三四五六七八九十0-9][段行字]|[二两三四五六七八九十0-9]句|保留(?!上午|下午|[甲乙一二东西大小](?:班|校|组|店|批))|取整|四舍五入|模拟|证明|推导|置信|方差|中位数|排除|剔除|不合格|不及格|未及格|未通过|[负≈~～]|\d[.\-]\d|第三组|三(?:组|所学校|个学校|校|个班|家店|批)|至少|至多|另[外有]|分别列|[；;]/i;

function explanation(q:string,metric:string,all:string) {
  const unit=metric==='好评率'?'评价数':/批|产品|样品|件数|\d件/.test(all)?'件数':'人数';
  const numerator=metric==='好评率'?'好评数':metric.slice(0,-1)+unit;
  const method='整体'+metric+'应按各自的'+unit+'加权，用两边的'+numerator+'之和除以总'+unit+'。';
  const equality='对于两个非空组，只有两边的'+unit+'相同，或者两边的'+metric+'相同时，两种算法结果才相同。';
  if(/权重|加权/.test(q) && /为什么|为啥|凭什么|为何/.test(q) && !hasAverage(q) && !/举|计算|\d/.test(q))
    return '汇总时每个样本都应有同样的分量。每组的权重等于该组'+unit+'除以总'+unit+'，所以'+unit+'越多，权重越大。'+method;
  if(!/两|二|甲乙|上午.*下午|另一个/.test(all) || /人数.*相同.*比例.*相同.*(才|必须)/.test(q))return;
  if(/带数字的反例|数字反例/.test(q) && hasAverage(q) && !/\d|至少|多个|两个反例/.test(q))
    return '不能一概直接平均。等权会忽略两边的'+unit+'差异。'+method+'例如，第一组有 10 个样本，符合要求的有 8 个，第二组 90 个样本中有 18 个符合要求。直接平均是 (80% + 20%) ÷ 2 = 50%，合并是 26 ÷ 100 = 26%。';
  if(/举例|举个|例子|反例|举一|比如|类比|如何判断|给出数据|(?<!合并)计算|是多少|几个|几种|几条|多少|\d|%/.test(q))return;
  if(/(?:率|比例)(?:完全|恰好|都)?(?:相同|一样)/.test(q) && /差别|不同|一样吗|有区别/.test(q))
    return '没有差别。两边的'+metric+'相同，按任意正权重平均都得到这个共同的比例。';
  if(/(?:人数|班级|样本量)(?:都)?(?:一样大|相同|相等)/.test(q) && !/(?:人数|班级|样本量)(?:不同|不一样|不相同)/.test(q) && /也行|可以吗|能否/.test(q))
    return '可以。两边的'+unit+'一样时，各占总'+unit+'的一半，加权平均就等于简单平均。';
  // A larger numerator need not imply a larger rate. Do not infer
  // the sign of the bias from counts alone.
  if(hasAverage(q) && new RegExp(numerator+'(?:更|较)?(?:多|少)').test(q) &&
     /拉高|拉低|抬高|压低|拖低/.test(q) && absolute.test(q)){
    return '不一定。'+metric+'等于'+numerator+'除以该组的总'+unit+'。只看'+numerator+'，无法判断哪组的'+metric+'更高。两组等权时，比例较高的一组把平均值拉高，较低的一组拉低，比例相同则平均值不变。';
  }
  // Equal group weights over-represent the smaller group. Direction,
  // equality and the choice of denominator are separate questions.
  if(hasAverage(q) && direction.test(q) && !/按人数加权后|单独|哪一组|谁的/.test(q)){
    const why='简单平均让两组各占一半。'+unit+'不同时，样本较少的那组权重被放大。这组的'+metric+'高于另一组时，简单平均偏高，低于另一组时则偏低。';
    if(absolute.test(q))return '不一定。'+why+equality;
    if(/为何|为什么|为啥|原因|会不会|可能吗/.test(q))return why+equality;
  }
  if(hasAverage(q) && /人数|样本量|评价量|件数|组别大小/.test(q) &&
     /不同|不一样|不等|差很大|有差距/.test(q) && /相等|等于|相同|一致|一样吗|不一定有误差/.test(q) &&
     !/一定不等|必然不等|总是|一定等|一定相同|一定一样/.test(q))
    return '可以相同。即使两组的'+unit+'不同，只要两组的'+metric+'相同，简单平均和加权平均就都等于这个比例。'+method;
  if(/一定|必然/.test(q) && /错|不同|有差别|不等/.test(q))
    return '不一定。'+equality+method;
  if(!hasAverage(q) || /一句|分别|多少|改成|哪一|如何选/.test(q))return;
  if(/何时|什么时候|什么情况|什么条件|哪些条件/.test(q) && /等于|一致|相同|一样/.test(q))return equality;
  if(!/为何|为啥|原因|为什么|理由|解释|毛病|问题|局限|靠谱吗|能不能|能否|可以|误导/.test(q))return;
  return '直接平均可能偏离整体'+metric+'。因为两边的'+unit+'可能不同，直接平均却让两边各占一半。'+method+equality;
}

function pair(q:string,metric:string): Sample[]|undefined {
  // Accept both "40人中30人通过" and "40人，通过30人".
  const verb=metric.slice(0,-1);
  const rows=[...q.matchAll(/(第?[一二甲乙AB东西大小](?:个|家)?(?:组|班|校|店|批)|首批|次批|上午|下午)?(?:有|也是)?(\d{1,6})(人|件|条)(?:评价)?[，,]?(?:当中|其中|中|里|但)?(?:有)?(?:(合格|及格|通过|过了|达标|好评)(\d{1,6})(?:人|件|条)?|(\d{1,6})(?:人|件|条|个)?(合格|及格|通过|达标|好评))/g)];
  if(rows.length!==2 || q.match(/\d+/g)?.length!==4 || rows[0][3]!==rows[1][3])return;
  if(rows.some(r=>(r[4]||r[7]).replace('过了','通过')!==verb))return;
  const data=rows.map(r=>({name:r[1]??'',total:Number(r[2]),hits:Number(r[5]||r[6])}));
  if(data[0].name && data[0].name===data[1].name)return;
  return data;
}

// Ignore only explicit instructions to keep an existing group unchanged.
// Interpret ordinal references in original input order, never by group size.
function editTarget(q:string,rows:Sample[]){
  const targets=rows.filter((r,i)=>{
    const ordinal='第'+'一二'[i];
    const labels=[r.name];
    if(/店|家/.test(q) && !/班|组|批|^第/.test(r.name))labels.push(ordinal+'家');
    if(/批/.test(r.name) && !/^第/.test(r.name))labels.push(ordinal+'批');
    return labels.some(label=>{
      if(!label)return false;
      const at=q.indexOf(label);
      if(at<0)return false;
      const left=q.slice(0,at),right=q.slice(at+label.length);
      if(/(?:不动|别动|保持|保留|维持|不改)$/.test(left) && /^(?:的?(?:结果|数据|记录))?(?:不变|原样|[,，。]|$)/.test(right))return false;
      return !/^(?:保持|维持)?(?:不变|原样|不动|不改)/.test(right);
    });
  });
  return targets.length===1 ? targets[0] : undefined;
}

function revise(q:string,rows:Sample[],metric:string){
  q=q.replace(/(?:都)?不增删(?:评价|样本|人数)/g,'');
  if(/率互换|互换.{0,4}率/.test(q) && /人数不[换变]/.test(q) && !/\d/.test(q)){
    const [a,b]=rows, x=b.hits*a.total/b.total, y=a.hits*b.total/a.total;
    if(!Number.isInteger(x) || !Number.isInteger(y))return false;
    a.hits=x;b.hits=y;return true;
  }
  const restated=/(?:现在|这回|这次|本次).{0,10}\d+(?:人|件|条)(?:里|中)/.test(q);
  if(!change.test(q) && !restated && !/只(?:通过|合格|及格|达标)\d/.test(q))return false;
  if(/不变.*不变|增加|减少|提高|降低|多了|少了|再加|改回|互换|翻倍|百分之|%/.test(q))return false;
  const row=editTarget(q,rows);
  if(!row)return false;
  const nums=q.match(/\d+/g)?.map(Number)??[];
  if(nums.length===2 && /(?:人|件|条)(?:里|中|，)/.test(q) && q.includes(metric.slice(0,-1))){
    row.total=nums[0];row.hits=nums[1];return true;
  }
  if(nums.length===2 && /把.+换成|从\d+(?:人|件|条)?(?:换成|改为|改成)/.test(q) && q.includes(metric.slice(0,-1)) && nums[0]===row.hits && nums[0]!==row.total){
    row.hits=nums[1];return true;
  }
  if(nums.length!==1 || !new RegExp(metric.slice(0,-1)+'(?:人数|条数|数|件数)?(?:现在|目前)?(?:'+change.source+')?[至到成为]?\\d|\\d+(?:人|件|条)?'+metric.slice(0,-1)).test(q) || /总人数|总数|人数改为.*人中/.test(q))return false;
  row.hits=nums[0];return true;
}

function render(rows:Sample[],q:string,metric:string,precision?:number){
  const [a,b]=rows;
  if(rows.some(r=>r.total<=0 || r.hits<0 || r.hits>r.total))return;
  const sum=a.hits+b.hits, size=a.total+b.total;
  const weighted=100*sum/size;
  const simple=50*(a.hits*b.total+b.hits*a.total)/(a.total*b.total);
  const same=a.hits*b.total===b.hits*a.total || a.total===b.total;
  const percent=(v:number)=>precision===undefined?Number(v.toFixed(4)):v.toFixed(precision);
  if(/能不能|能否|可以|行吗|能直接/.test(q) && hasAverage(q)){
    if(/举|例如|还有|并|多少|百分点/.test(q))return;
    const why=a.total===b.total?'两组权重相同':same?'两组的'+metric+'都是'+percent(weighted)+'%':'两组的分母和比例都不同';
    return (same?'可以':'不可以')+'，因为'+why+'。';
  }
  const diff=/百分点|高估|低估/.test(q);
  // A gap between groups differs from the bias of an equal-weight mean.
  // If no method is specified the general comparison handler owns it.
  const methods=/两种(?:算法|方法|口径)|两个值/.test(q);
  if(diff && !hasAverage(q) && !methods)return;
  const both=(hasAverage(q) && pooled.test(q)) || methods;
  const equalOnly=!both && !diff && /等权/.test(q) && !/原因|步骤|解释|分别|对比|是否|为什么|一样|比较|多少人/.test(q);
  if(!equalOnly && !diff && !both && !pooled.test(q) && !/合计|总共|算一块/.test(q))return;
  if(/分别|各自/.test(q) && !both && !diff)return;
  if(numericOnly.test(q)){
    if(diff || both || /理由|原因|过程|解释|并且/.test(q) || (precision===undefined && (equalOnly || (sum*10000)%size!==0)))return;
    return percent(equalOnly?simple:weighted)+'%';
  }
  const value=(v:number)=> (Math.abs(v-Number(percent(v)))<1e-10?'为 ':'约为 ')+percent(v)+'%';
  if(equalOnly)return '等权平均 = ('+a.hits+'/'+a.total+' + '+b.hits+'/'+b.total+') ÷ 2，结果'+value(simple)+'。';
  if(!diff && !both)return '合并'+metric+' = ('+a.hits+' + '+b.hits+') ÷ ('+a.total+' + '+b.total+')，结果'+value(weighted)+'。';
  if(!same && Math.abs(simple-weighted)<0.0001)return;
  const verdict=same?'两者相差 0':'直接平均'+(simple>weighted?'高 ':'低 ')+percent(Math.abs(simple-weighted));
  const compare=/哪个(?:更)?[高低]|谁(?:更)?[高低]|高低/.test(q);
  const result=same?'两者相同。':(simple>weighted?'等权平均更高。':'合并值更高。');
  return '直接平均'+value(simple)+'，合并后'+value(weighted)+'。'+(diff?verdict+' 个百分点。':compare?result:'');
}

// In deep mode ask the model to interpret the raw counts independently.
// Check the output against the same counts used to compute the answer.
export function rateInputCheck(question:string) {
  const metric=question.match(rate)?.[0];
  if(!metric || hasAverage(question) || /百分点|各自|两种|分别|差别|多少人/.test(question))return;
  const rows=pair(question.replace(/\s/g,''),metric);
  if(!rows)return;
  const expected=rows.flatMap(r=>[r.hits,r.total]);
  return (reply:string|undefined)=>{
    // Accept separators or two explicit fractions, not a bag of numbers.
    const values=reply?.trim().match(/^(\d+)\s*[,，、/]\s*(\d+)\s*[,，、;；\n]\s*(\d+)\s*[,，、/]\s*(\d+)[。.]?$/);
    return !!values && expected.every((value,i)=>Number(values[i+1])===value);
  };
}

// A comparison without further edits can reuse the same independent
// extraction as the combined rate. Do not send older what-if turns
// that no longer describe either sample.
export function rateReviewSource(turns:string[]) {
  const current=turns.at(-1)!;
  if(rateInputCheck(current))return current;
  const prev=turns.at(-2);
  if(prev && /百分点/.test(current) && hasAverage(current) &&
     !change.test(current) && !/\d|修改|变化|翻倍|提高|下降|互换/.test(current) && rateInputCheck(prev))return prev;
}

export function twoGroupRate(turns:string[]){
  if(!turns.length || turns.length>10 || turns.some(s=>s.length>150))return;
  // Presentation digits are not sample counts or edits to the dataset.
  const digits=/(?:保留|精确到)\s*([0-4零一二两三四])\s*位小数/;
  const match=digits.exec(turns.at(-1)!);
  const precision=match ? Math.max('零一二三四'.indexOf(match[1].replace('两','二')),'01234'.indexOf(match[1])) : undefined;
  turns=turns.map(t=>t.replace(digits,''));
  const first=turns[0];
  const implicit=first.match(/\d+(?:人|件|条|个)?(合格|及格|达标|通过|好评)/)?.[1];
  const metric=first.match(rate)?.[0]??(implicit && implicit+'率');
  if(!metric || !group.test(first) || !/两|二|甲|乙|A组|上午|小组|班|批/.test(first))return;
  const all=turns.join(' ');
  if(/请写|帮我写|编写|计算器|公式推导|文案|通知|新闻|画图|怎么查|程序|函数|脚本|编程|个人|我的|数据来源|从哪|举例子|三家|链接|举两个|只给数字|不要单位|仅数字|不含百分号|(?<!百)分数|小数|各有多少|分开算/.test(all))return;
  if(/怎么做表|相对误差|百分数之差|组间差|分开报|按顺序分别|相对变化|推荐|翻成|并列|分两|再用|还要|以及|同时|另外|并给|再给|步骤|再问|(?:还|再)算|顺便|能否举|还有|分别求/.test(turns.at(-1)!) && !/带数字的反例/.test(turns.at(-1)!))return;
  if(unsafe.test(all) ||
    all.match(/(?:通过|好评|合格|及格|达标)率/g)?.some(m=>m!==metric))return;
  const q=turns.at(-1)!;
  if(/合并.{0,3}(?:人数|样本量|条数|件数)|(?:整体|合并|总体).{0,5}(?:几人|多少人|多少件|多少条)|[三四五六七八九十]个(?:小?组|班|学校|店)|如何提升|怎么提高|预测|还是.*好|先后顺序/.test(q))return;
  if(/画|反过来|一共几人|每组|对照表|具体步骤|分别是多少|反例|例子|举例|理由|原因|为什么|解释|请说明|推算/.test(q)
     && /\d|百分点/.test(q))return;
  let rows:Sample[]|undefined;
  for(const turn of turns){
    const s=turn.replace(/\s/g,'');
    const data=pair(s,metric);
    if(data){
      if(data.some(r=>r.total<=0 || r.hits>r.total))return;
      rows=data;continue;
    }
    if(!rows){
      if(/\d|%/.test(s) || !(rate.test(s) || /率|人数|平均|合并|差别|两组|两边/.test(s)))return;
      continue;
    }
    if(/翻倍/.test(s) && !/\d/.test(s) && s.includes('人数和'+metric.slice(0,-1)+'人数')){
      const selected=rows.filter(r=>r.name && s.includes(r.name) && !s.includes(r.name+'不变'));
      if(selected.length!==1)return;
      selected[0].total*=2;selected[0].hits*=2;
      continue;
    }
    const quantities=s.replace(equalWeights,'').replace(/除以2/g,'');
    // Never treat a new observation as a request to redisplay old rows.
    // Only matched edits may change the denominator or pass count.
    if(/补考|漏掉|增补|另有|新增|又有|新通过|改判|追加|多通过|多合格|少通过|少合格|[一二三四五六七八九十两]+(?:人|件|条)(?:通过|合格|未过|成功|好评)/.test(quantities))return;
    if(/\d|翻倍|扩大|改变|一半|改回|互换|增|减|调换|交换|提高|下降/.test(quantities)){
      if(!revise(s,rows,metric))return;
    }else if(/%|百分之|人数不变.*率|换一|删|不再|取消/.test(quantities) || !/等权|所有人|平均|整体|组|班|比例|百分点|是多少|相差|合并|两种/.test(s))return;
  }
  if(rows){
    if(/人数(?:是|有)?多少|几人|共多少人|合格数是多少|合格人数是多少|变化了|比原来|比之前|和上次|增加了|下降了|提升|对比上|人数之差|倒序|先算合并|按班(?!等权|平均)|单独|不算|不是|几倍|分别报|小数|只算平均|求和/.test(q))return;
    const comparePrior=pooled.test(q) && /刚才|上次|上轮/.test(q) && /哪个(?:更)?[高低]|谁(?:更)?[高低]/.test(q)
      && /等权/.test(turns.at(-2)??'');
    return render(rows,comparePrior?q+'两种口径':q,metric,precision);
  }
  return explanation(q,metric,all);
}

// A failed short verification can mean ambiguous data or an output-format
// mismatch. Never interpret a non-empty reply or a previous REJECT as approval.
// Require an independent check of the raw inputs before falling back to the planner.
export async function verifyRateAnswer(turns:string[],answer:string,
  compose:(instruction:string,input:unknown,review?:boolean)=>Promise<string|undefined>){
  const source=rateReviewSource(turns);
  const check=source && rateInputCheck(source);
  const exact=(reply:string|undefined)=>/^OK[.!。]?$/i.test(reply?.trim()??'');
  if(check){
    const counts=await compose('Extract the two original fractions in source order. Numerator is the number meeting the criterion. Denominator is the entire group size. Output only hits1/size1,hits2/size2. Never simplify. Reject unclear data with REJECT.',{source});
    if(check(counts))return true;
    if(!counts?.trim())return false;
    const fresh=await compose('Independently read the raw text, not the percentages. Return four integers hits1,total1,hits2,total2 in source order, with no simplification. Output REJECT for ambiguity.',{source},true);
    return check(fresh);
  }
  const verdict=await compose('核对候选回答是否满足最后一问。检查分组人数或评价数、统计口径、改动与只报百分比的要求。两组人数相同或比例相同时直接平均等于合并值。只答 OK 或 REJECT。',{turns,answer});
  if(exact(verdict))return true;
  if(!verdict?.trim())return false;
  const review=await compose('Independently verify the proposed answer against the full question sequence. Verify each changed count, the sign of any bias, equal-rate and equal-size cases, and the requested format where applicable. Approve only if complete and accurate. Respond with exactly OK or REJECT.',{turns,answer},true);
  return exact(review);
}
