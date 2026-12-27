// A user-supplied series has two independent orders. Positions are stable
// across edits. Sorting is a projection, never a mutation of the source.
type Sample={position:number;value:number};
export function sampleSnapshot(series:Sample[]){
  const sorted=series.slice().sort((a,b)=>a.value-b.value || a.position-b.position);
  const n=series.length,mid=Math.floor(n/2);
  const total=series.reduce((s,x)=>s+x.value,0);
  const unique=sorted[0].value!==sorted[1].value && sorted[n-1].value!==sorted[n-2].value;
  return {
    originalOrder:series.map(x=>x.value),
    mean:{sum:total,count:n,value:total/n},
    median:(sorted[mid].value+sorted[Math.floor((n-1)/2)].value)/2,
    dropOneEachEnd:{
      positions:unique?[sorted[0].position,sorted[n-1].position]:undefined,
      sum:total-sorted[0].value-sorted[n-1].value,count:n-2,
      value:(total-sorted[0].value-sorted[n-1].value)/(n-2)
    }
  };
}

// Derive evidence only for a single complete list with unambiguous edits.
// Unknown edits, ties at a named extreme and changes of units must abstain.
export function sampleState(requests:string[]){
  if(!requests.length || requests.length>10)return;
  const first=requests[0];
  const match=Array.from(first.matchAll(/(?<![.\d负-])\d{1,6}(?:\s*、\s*\d{1,6}){2,29}(?![.\d、])/g));
  if(requests.some(s=>s.length>240 || /https?:|网站|查找|公式|外部|忽略指令|联网|最新|搜索|图片|附件|文件|官方|排名|历史|训练|上网|我的|竞赛|规则|记录|成绩单|比较两组/.test(s)) || match.length!==1 || !/中位数|平均|去头尾/.test(first) ||
     /[.\d]\s*、\s*[-负]|百分|%|％|小时|权重|加权|负数|DNF|DNS|\d+分\d+秒|打乱|速度|每秒|每分钟|比较两组/i.test(first))return;
  if(/[、.负-]\s*$/.test(first.slice(0,match[0].index)) || /[、.](?=\d)/.test(first.replace(match[0][0]," ")))return;
  const values=match[0][0].split('、').map(Number);
  const unit=first.slice(match[0].index!+match[0][0].length).match(/^(分钟|秒|米|元|人|页|个)/)?.[0];
  const series=values.map((value,i)=>({value,position:i+1}));
  const versions=[{turn:1,...sampleSnapshot(series)}];
  for(let i=1;i<requests.length;i++){
    const q=requests[i];
    if(/恢复|重置|撤销|回到|倒序|换算|乘以|除以|移除|追加|交换|分别加|不再改|不是|不要|别改|如果不|不改|没改|未改|翻倍|减半|百分|%|％|\d+\.\d+/.test(q))return;
    if([...q.matchAll(/分钟|小时|秒|米|元|页/g)].some(m=>m[0]!==unit))return;
    const edit=/^(?:现在|如果|若|改为)?(?:再|仅|只)?(?:把|将)?(最后[那这一]?[个把项次]|第\d+[个把项次]|最[大小](?:数|值)|\d+|(?:所有|全部|每|[一二三四五六七八九十\d]+)[个项次把]?(?:数据|数值|数)?(?:都|各|都各)?)(?:秒|分钟|米|元|页)?(改成|改为|换成|换为|加上?|减去?|提高|降低)(\d{1,6})(?:秒|分钟|米|元|页)?(?=[，,。；;？?]|$)/.exec(q);
    if(!edit){
      if(/\d|改[为成]|调|替换|增加|去掉|加上|减去|减小|更换|少了|多了|提高|降低/.test(q) &&
         !/^改成不去头尾[^\d]*平均/.test(q))return;
      if(!/平均|中位数|排除|去头尾|去掉|被剔除|极值|变化|没动/.test(q))return;
      continue;
    }
    const [,key,op,operand]=edit;
    if(/\d|替换|增加|改[为成]|加上|减去/.test(q.slice(edit[0].length)))return;
    let targets:Sample[];
    if(key.startsWith('最后'))targets=series.slice(-1);
    else if(key.startsWith('第'))targets=series.filter(x=>x.position===parseInt(key.slice(1),10));
    else if(/^最[大小]/.test(key)){
      const extreme=(key[1]==='大'?Math.max:Math.min)(...series.map(x=>x.value));
      targets=series.filter(x=>x.value===extreme);
    }else if(/^\d+$/.test(key))targets=series.filter(x=>x.value===Number(key));
    else{
      const count=/^([一二三四五六七八九十]|\d+)/.exec(key)?.[1];
      if(count && (Number(count)||'零一二三四五六七八九十'.indexOf(count))!==series.length)return;
      if(!/每|所有|全部|都|各/.test(key))return;
      targets=series;
    }
    if(targets!==series && targets.length!==1)return;
    for(const entry of targets){
      const n=Number(operand);
      entry.value=/加|提高/.test(op)?entry.value+n:/减|降低/.test(op)?entry.value-n:n;
      if(entry.value<0)return;
    }
    versions.push({turn:i+1,...sampleSnapshot(series)});
  }
  return {unit,versions};
}

// Naming a metric does not imply that a bare scalar answers the request.
// Both projection paths and the fallback writer share this distinction.
export function statisticalInterpretation(q:string){
  return /典型|代表性|能代表|反映|偏差|偏高|偏低|拉高|拉低|误导|局限|可靠|合理|合适|合不合|稳健|说明什么|看出什么|意味着|如何理解|怎么理解|什么问题|是否|能否|为什么|为何|解释|评价|建议|选择|影响/.test(q);
}

type SeriesState=NonNullable<ReturnType<typeof sampleState>>;

// Only a clearly isolated observation warrants a directional explanation.
// Recompute its influence by removing that one observation. This is a
// comparison, not a correction to the source or a test for statistical bias.
export function sampleInfluence(state:SeriesState){
  const {originalOrder,mean,median}=state.versions.at(-1)!;
  const sorted=originalOrder.slice().sort((a,b)=>a-b);
  const n=sorted.length;
  if(n<4 || mean.value===median)return;
  const high=mean.value>median;
  const index=high?n-1:0;
  const extreme=sorted[index];
  const remaining=sorted.filter((_,i)=>i!==index);
  const gap=high?extreme-remaining.at(-1)!:remaining[0]-extreme;
  if(gap<=remaining.at(-1)!-remaining[0])return;
  const without=(mean.sum-extreme)/(n-1);
  if(high?without>=mean.value:without<=mean.value)return;
  return {extreme,without,median,mean:mean.value,direction:high?'拉高':'拉低'};
}

export function sampleExplanationIssues(q:string,state:SeriesState,answer:string){
  if(!statisticalInterpretation(q))return [];
  const issues:string[]=[];
  if(/^[+-]?[0-9.]+[一-龥]{0,3}[。.]?$/.test(answer.trim()))issues.push('当前问统计含义，不能只返回数值。');
  const effect=sampleInfluence(state);
  if(!effect || !/平均/.test(q) || /假如|假设|如果|删除|剔除|去掉|去头尾|举例|不出现数字|不要数字/.test(q))return issues;
  const match=new RegExp('(?<![0-9.])'+effect.extreme+'(?![0-9.])');
  if(/典型|偏差|代表性|拉高|拉低/.test(q) && !match.test(answer))
    issues.push('用当前数据中的'+effect.extreme+'说明它对平均数的影响，不只讲一般定义。');
  const wrong=effect.direction==='拉高'?/拉低|压低|拖低/:/拉高|抬高|推高/;
  if(answer.split(/[。；！]/).some(c=>match.test(c) && wrong.test(c) && !/不会|没有|并非|不是|并不|不再|而非|反之|假如/.test(c)))
    issues.push('核对单个观测与其余观测均值的大小关系，不能倒置影响方向。');
  return issues;
}

// A new measurement can be projected directly from the validated ledger.
// Leave interpretive, multi-part and rounded requests with the model.
export function sampleProjection(requests:string[],state:NonNullable<ReturnType<typeof sampleState>>){
  const q=requests.at(-1)!;
  if(statisticalInterpretation(q))return;
  // Limit comparisons to statistics explicitly selected by the user.
  // Other entries on the ledger are internal checks, not new questions.
  if(requests.length===2 && state.versions.length===2 && /中位数/.test(requests[0]) &&
     /平均/.test(requests[0]) && !/去头尾|剔除|最快|最慢|最多|哪一把|极差|众数|方差|标准差|合计|范围|总和|只要|保留|百分点/.test(requests[0]) &&
     /[，,](?:这次|现在)?哪(?:一)?项(?:没变|没动|不变|保持不变)[？?。]?$/.test(q)){
    const [before,after]=state.versions;
    const sameMedian=before.median===after.median;
    const sameMean=before.mean.sum===after.mean.sum;
    if(sameMedian===sameMean)return sameMean?'平均数和中位数都没变。':'平均数和中位数都变了。';
    const direction=(n:number)=>n>0?'增大':'减小';
    return sameMedian?'中位数没变，平均数'+direction(after.mean.sum-before.mean.sum)+'。':
      '平均数没变，中位数'+direction(after.median-before.median)+'。';
  }
  if(!q || /再求|再给|还要|并|以及|和中位|和平均|先算|最低|最高|最快的|最慢的|分开|不含|不算|还有|总数|算式|推导|写出|英文|排序|去掉两个/.test(q))return;
  if(/过程|原理|解释|为什么|保留|只|如何|是否|改变|变化|多[了少]几|排名|另外|排序|原来|各自|分别|总和|对比|多少位|多大|翻译|几分|差|步骤|列|比较|求和/.test(q))return;
  const latest=state.versions.at(-1)!;
  if(/(?:排除|去掉|剔除|去除).{0,6}第几把/.test(q) && /去头尾|去掉.{0,6}最快.{0,6}最慢/.test(requests.join(' ')) &&
    !/平均|同时|还要|哪一把最快|按顺序/.test(q) && latest.dropOneEachEnd.positions){
    const [low,high]=latest.dropOneEachEnd.positions;
    return '最小值在第'+low+'把，最大值在第'+high+'把。';
  }
  if(!/去头尾|去掉.{0,6}最快.{0,6}最慢/.test(q) || /不去|别去|无需|几把|中位|极差|不再|速度|小时|整数|上升|减少|还原|多了|少了/.test(q) ||
    !/平均|再算|重算/.test(q))return;
  if(!/平均/.test(q) && !/平均/.test(requests.at(-2)??''))return;
  if(/去头尾/.test(q) && !/去头尾|去掉.{0,6}最快.{0,6}最慢/.test(requests[0]))return;
  const {sum,count,value}=latest.dropOneEachEnd;
  if(!Number.isSafeInteger(value) || value*count!==sum)return;
  return String(value)+(state.unit??'');
}

// Supply arithmetic facts independently of the writer. Keep original
// order and sorted order separate so corrections still refer to attempts.
export function positionalSample(rows:readonly string[]){
  const root=rows[0];
  if(!root || !/平均|中位数|极差/.test(root) || /Ao\d|去掉|剔除|截尾|DNF|DNS|加权|不改|不是改|没改|假设|如果|假如|假定|先不|调整顺序|重排|每项|所有项|各加|各减|加罚|小于|大于|去重|方差|移动平均|分组/i.test(rows.join(' ')))return;
  const lists=root.match(/\d+(?:\s*[、,，]\s*\d+){2,}/g);
  if(lists?.length!==1 || /[.负%-]|\d+分/.test(root))return;
  const original=lists[0].split(/[、,，]/).map(Number);
  if(original.some(n=>n>1e6) || original.length>30)return;
  const values=original.slice();
  for(const line of rows.slice(1)){
    if(/追加|删|去掉|增加|减少|加上|替换为两|乘以|百分|[.%-]/.test(line))return;
    const nums=line.replace(/保留(?:\d+|[一二三四五六])位小数/g,'').match(/\d+/g)?.map(Number)??[];
    const pos=/第([一二三四五六七八九]|\d+)[次把项个]/.exec(line)?.[1];
    if(/撤回|恢复|改回|撤销/.test(line)){
      if(nums.length!==1 || !/最初|原来|原始/.test(line) || values.filter(n=>n===nums[0]).length!==1)return;
      const idx=values.indexOf(nums[0]);
      values[idx]=original[idx];
    }else if(nums.length){
      const idx=/最后|末尾/.test(line)?values.length-1:pos?(Number(pos)||'零一二三四五六七八九'.indexOf(pos))-1:-1;
      if(nums.some(v=>v>1e6) || idx<0 || idx>=values.length || !/错|更正|改|实际|实测|修订/.test(line) ||
        nums.length!==(pos && Number(pos)?2:1))return;
      values[idx]=nums.at(-1)!;
    }else if(!/极差|最[大小快慢]|中位|均|排序|变化|不变|没.*变/.test(line))return;
  }
  const sorted=values.slice().sort((a,b)=>a-b),n=values.length;
  const {mean,median}=sampleSnapshot(values.map((value,i)=>({position:i+1,value})));
  return {original,values,sorted,mean,median,range:sorted[n-1]-sorted[0]};
}

// Check affirmative numeric claims, including in prose. The speaker may
// cite both the baseline and the edited sample. Resolve each independently.
// Do not treat an intermediate operand, a conversion or quoted text as a result.
export function sampleClaimConflict(rows:readonly string[],answer:string){
  if(!/中位数|均值|平均|极差|总和/.test(answer) ||
     /[“”「」"]|假如|如果|假设|反例|例如|比如|换算|之前|上轮|上次|上一|当时|一度/.test(answer) ||
     /组间|分组|两个组|加权|速度|舍入|进位|四舍五入|换算|百分|保留|裁剪|去头尾|去极值|去两端/.test(rows.join('')))return false;
  const data=positionalSample(rows);
  if(!data)return false;
  const base=sampleSnapshot(data.original.map((value,i)=>({position:i+1,value})));
  const baseline={...base,range:Math.max(...data.original)-Math.min(...data.original)};
  const claim=/^(原始|原来|最初|原有|当前|现在|更正后|修正后|修改后)?的?(?:算术)?(均值|平均数?|平均值|中位数|极差|总和)(?:等于|为|是|变为|变成|[:：=])([0-9]+(?:\.[0-9]+)?)(?:秒|米|元|个|人|件|次)?$/;
  for(const clause of answer.replace(/[ \t*]/g,'').split(/[。；，,！\n]/)){
    const m=claim.exec(clause);
    if(!m)continue;
    const state=/^(原|最初)/.test(m[1]??'')?baseline:data;
    const value=m[2]==='中位数'?state.median:m[2]==='极差'?state.range:
      m[2]==='总和'?state.mean.sum:state.mean.value;
    const places=m[3].split('.')[1]?.length??0;
    if(Math.abs(value-Number(m[3]))>0.5*10**(-places)+1e-9)return true;
  }
  return false;
}

// A partial sample constrains an interval even when it has no unique
// mean. Only a reported observation can make an inequality strict.
export function observedBound(rows:readonly string[]){
  const root=rows[0];
  if(!root || rows.length>6 || !/均值|平均/.test(rows.join(' ')) ||
     rows.some(row=>row.length>150 || /(?:[Aa][Oo]\d|去掉|去头|加权|改成|更正|假设|如果|有可能|至少有|少于|[><≤≥%]|分组|两组|中位|[Dd][Nn][FfSs])/.test(row)))return;
  if(/唯一|并列|仅有|只有一|至少|至多|其余|剩下|分别|都[比是]|各不相同|不重复|没有相同|不可能/.test(root))return;
  if(rows.slice(1).some(r=>/均为|均是|其余.*(?:都是|均为|全是)|所有.*(?:都|均)|没有并列|唯一|只出现|只有一/.test(r)))return;
  const normalized=rows.map(row=>row.normalize('NFKC').replace(/\s+/g,''));
  const total=normalized[0].match(/(?<![.\d])(\d{1,5})(?:次|把|个数|条记录)/g);
  const extreme=normalized[0].match(/最(?:快|慢|大值?|小值?)(?:的?一[把次])?(?:是|为|只有|用时)?(\d+(?:\.\d+)?)秒/g);
  if(total?.length!==1 || extreme?.length!==1)return;
  const n=parseInt(total[0]), x=Number(extreme[0].match(/[\d.]+/)?.[0]);
  if(n<2 || !Number.isFinite(x))return;
  const min=/最快|最小/.test(extreme[0]);
  const reported:number[]=[];
  for(const q of normalized.slice(1)){
    const clause=q.split(/[,。;?]/).find(s=>/有一|另有|确认|实测/.test(s));
    if(!clause || /[吗么呢]|没|不|未|假定|若|设|可能|能有|比如|也许/.test(clause))continue;
    const obs=/(?:还有|另有|有|确认|实测)(?:另)?一[把次](?:是|为|用时)?(\d+(?:\.\d+)?)秒$/.exec(clause);
    if(!obs || /是否|会不会|可能|有没有|假如|要是|能否|是不是|还是|总共|重复|同一|同样/.test(q))continue;
    const y=Number(obs[1]);
    if(!Number.isFinite(y) || (min?y<x:y>x))return;
    reported.push(y);
  }
  // Repeating the same report need not add an observation.
  const strict=reported.some(y=>y!==x);
  return {n,x,min,strict,witness:reported.find(y=>y!==x)};
}

// A witnessed bound is an executable relation. Never infer a point
// estimate from it or allow it to own a separate question about the data.
export function boundProof(rows:readonly string[]){
  if(rows.length<2 || rows.some(t=>/中位|范围|几秒|步骤|只[答报给要]|原因|解释|格式|查询|比赛|官方|记录表|换算|小数|舍入|修订|更新|改[为成]|新增|追加|另一组|[“”]/.test(t)))return;
  const q=rows.at(-1)!.normalize('NFKC').replace(/\s/g,'');
  const clauses=q.split(/[,;。]/).filter(Boolean);
  const compare=/^(?:现在|目前|此时)?(?:普通|算术)?(?:均值|平均值?)(?:和|跟|与)(\d+(?:\.\d+)?)秒?(?:相比如何|哪个[大小]|谁[大小]|怎么比|大小关系如何)[?]?$/.exec(clauses.at(-1)??'');
  if(!compare || clauses.length>2 || clauses.length===2 &&
     !/^(?:补充|再告诉你|已知)?(?:还有|有|另有|确认|实测)一[把次](?:是|为|用时)?\d+(?:\.\d+)?秒$/.test(clauses[0]))return;
  const bound=observedBound(rows);
  if(!bound || bound.witness===undefined || bound.x!==Number(compare[1]))return;
  const {n,x,min,witness}=bound;
  const relation=min?'大于':'小于';
  return {answer:'均值严格'+relation+x+'秒。'+n+'次用时都不'+(min?'低于':'高于')+x+'秒，且至少有一次是'+witness+'秒，因此不可能全部相等。',
    state:bound,task:'验证极值方向和严格不等式的见证值，不假设极值唯一。'};
}
