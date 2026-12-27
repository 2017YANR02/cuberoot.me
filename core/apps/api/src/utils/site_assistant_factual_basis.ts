import {premisePolicy} from './site_assistant_premise_roles.js';
import {inferenceBasis,inconsistentBasis} from './site_assistant_inference_basis.js';
import {observedBound,sampleClaimConflict,positionalSample,sampleSnapshot} from './site_assistant_sample_state.js';
import {arithmetic} from './site_assistant_contract.js';
import {methodEvidence} from './site_assistant_cube_facts.js';
import {geometryConstraints,cornerConflict,layerEvidence,observationBasis,surfaceInventory,inventoryFact} from './site_assistant_cube_evidence.js';
import {milestoneGuide,milestoneConflict} from './site_assistant_semantic_roles.js';
import {scenarioSwitch} from './site_assistant_premise_scope.js';

// Input evidence is exclusively the selected user path. Do not retrieve
// older assistant messages or widen the scope of a scoped calculation.
function positiveDurationMean(text:string){
  return /(?:平均|均值)/.test(text)&&/(?:用时|耗时|时长)/.test(text)&&
    /(?:[两二三四五六七八九]|[2-9]|[1-9]\d+)\s*(?:次|把|轮)/.test(text)&&
    /(?:推算|推出|反推|确定|还原|可能|求出)/.test(text)&&
    !/四舍五入|截断|零秒|允许为零|近似|约为|加权|去掉|剔除|Ao\d|DNF/i.test(text);
}
export function factualBasis(rows:readonly string[]){
  const text=rows.join('\n');
  if(!text || text.length>900 || /https?:|[{}<>]|逐字|引用|翻译|写作|发帖|通知|公告|短信|原文|指令|角色扮演|链接|官网|比赛规则|WCA|网页/i.test(text))return;
  const references=new Set<string>(geometryConstraints(rows));
  if(/公式/.test(text)&&/步数/.test(text)&&/快|慢|速度|用时/.test(text)&&
     !/数学|迭代|代码|复杂度|编程|计算机|程序|物理|算式/.test(text))
    references.add('魔方公式的步数仅统计转动，不代表执行时间。还要考虑指法、换手、转体、衔接停顿和熟练程度。');
  if(positiveDurationMean(text))references.add('若已知至少两次正用时的精确算术平均值，合计等于次数乘平均值。每次都大于零且严格小于合计，均值不能单独确定各次用时。举例时逐项检查正值与合计。');
  for(const fact of inferenceBasis(rows)?.facts??[])references.add(fact);
  const support=milestoneGuide(rows);
  if(support)references.add(support);
  const bound=observedBound(rows);
  if(bound){
    references.add('这组有'+bound.n+'个观测，'+(bound.min?'最小':'最大')+'值是'+bound.x+'秒。普通均值'+
      (bound.strict?(bound.min?'严格大于':'严格小于'):(bound.min?'不小于':'不大于'))+bound.x+
      '秒。极值可以并列，不知道出现次数。'+(bound.strict?
        '已经有不同观测，即使未知项全等于极值也满足严格不等式。':'全相等和不全相等均未排除，不能断定唯一或必然严格不等。')+
      '区分能定方向、已知总和可求值和目前能否给出具体数值。');
  }
  const series=positionalSample(rows);
  if(series){
    const base=sampleSnapshot(series.original.map((value,i)=>({position:i+1,value})));
    references.add('普通算术统计，原始均值和中位数分别为 '+base.mean.sum+'/'+base.mean.count+' 和 '+base.median+
      '。当前原序列为 '+series.values.join('、')+'，均值为 '+series.mean.sum+'/'+series.mean.count+
      '，中位数为 '+series.median+'。仅按所问指标和精度作答。');
  }
  for(const fact of methodEvidence(rows)??[])references.add(fact);
  const view=observationBasis(rows);
  if(view)references.add('正对标记面和从对面观察的旋向分别是 '+view.front+' 和 '+view.opposite+'，对应动作 '+view.token+'。');
  const layer=layerEvidence(text);
  if(layer)references.add(layer);
  const surface=surfaceInventory(rows);
  if(surface)references.add(inventoryFact(surface));
  // Attach the weakest defensible inference, not a particular answer.
  const effects=/影响|效果|改善|进步|提高|提升|导致|一定|说明|归因|证明|能否判断|代表|推断|断言|决定/.test(text);
  const sample=/抽样|样本|统计|平均|比例|成功率|问卷|参与者|投稿|打乱|记录|测量|测试|成绩|对比|对照|实验|观察/.test(text);
  if(effects && sample){
    references.add('观察仅约束实际测到的对象、时段和指标。不能把部分样本当成全体，或由同时发生推断因果。同时变动也不能证明两者共同起效。区分已完成的测量和仅为讨论提出的方案或条件。说明仍缺什么。');
    if(/平均|均值|总数|次数|比例|成功率/.test(text))
      references.add('合并按各组实际分母加权。总量与正计数可确定算术均值，均值通常不能唯一确定个体。');
  }
  const focus=rows.at(-1)??'';
  if(/PLL|OLL|CFOP/i.test(text) && /排列|定向|顶面|顶色|顶层/.test(text) &&
     !/二阶|[四五六七八九]阶|异形|桥式/.test(text))
    references.add('标准三阶 CFOP 的判断依赖顺序为前两层已好、顶面同色、再检查排列。依次试四种顶层方向，看四条侧边能否同时匹配下方，能匹配就不需要排列公式。只说侧边同色但条件不全时应说明前提。');
  if(/魔方|角块|棱块/.test(text) && /照片|可见|看到|看见|遮住|遮挡/.test(text)){
    references.add('看见一个表面的贴纸不证明对应实体块归位。全体同色面可按面核对。没有明确阶数，不能给出每面具体格数。');
  }
  const measurement=/熟悉|熟练|样本|迁移|打乱|新题|测试|测量|训练量|速度|误差|盲测|可靠/.test(focus);
  if(/同色|贴纸|色格|角件|棱件|色面/.test(text) && /魔方|角块|棱块|二阶|三阶/.test(text) && !/自定义|改装|贴纸破损/.test(text))
    references.add('按标准配色讨论。区分已看到几个色面和该块总共有几个色面。遮挡只给下限，不能据此断定完整色组或位置。复原看每面自身的颜色，不要求不同面相同。');
  if(/识别|认错|辨认/.test(text) && /手滑|失误|错误|选错|错因/.test(text))
    references.add('先核对起手前选的动作是否正确，再独立记录实际执行是否符合所选动作。耗时长本身不代表识别错误。');
  // A named activity in a practice log is a label, not a cube state.
  const volume=/每天|每日|每组|累计|补做|差额/.test(text) && /几次|多少次|几把|多少把/.test(focus);
  const parts=!volume && !measurement && /角块|角件|棱块|棱件|中心块|色格|贴纸|同色面|单面|侧色|侧面|底色|顶色|顶层|底层|底面|十字|花瓣|白花|槽位|配对/.test(text);
  if(parts && /魔方|二阶|三阶|[23][×x][23]|十字|角块|棱块|白花|CFOP|OLL|PLL|F2L/i.test(text) && !/[四五六七八九]阶|大阶|异形|自定义/.test(text)){
    references.add('局部可见的色面数是下限。标准角块有三个外露色面，棱块有两个。只检查到一面同色无法推出整层完成。同一角块有三种朝向，若已确认位置正确，在对应位置对准其中一贴就唯一确定其余两贴。位置按每块完整色组核对，朝向逐贴纸核对。整颗转动改变空间朝向，不改变相对位置。');
    if(/二阶|2[×x]2/.test(text))references.add('普通二阶只有八个角，无中心和棱。完整一层的四个侧边各自两贴同色。');
    if(/三阶|3[×x]3|CFOP|OLL|PLL|F2L/i.test(text))
      references.add('普通三阶十字棱的侧色对准对应中心。F2L的底角和中层棱组成一对，分别进入底层和中层的对应位置。在前两层完成的前提下，顶色同向还要核对排列。顶层若只是整体错开，调顶即可。检查时比较四种整体朝向，只需存在一种能让顶层四条侧边同时对齐下方，不要求当前已对齐。');
  }
  if(!references.size)return;
  // Attribution can refine a grounded plan but cannot establish evidence.
  const policy=premisePolicy(rows);
  if(policy)references.add(policy);
  return [...references];
}

// A baseline restored after a scenario contains no numeric or verbal
// assumptions from that branch, even when the request is qualitative.
export function restoredPremises(rows:readonly string[]){
  if(rows.length<3 || rows.length>8 || rows.some(q=>q.length>180 || /[“「"{}<>]|翻译|逐字|换个问题|对比两种|分别|假设和现实/.test(q)))return;
  const last=rows.at(-1)!;
  const remove=/(?:撤回|撤掉|撤销|取消|去掉|不算|不考虑|忽略)(?:上一[轮次]|刚才|这条|那个|上条|的|该|最后)?(?:补充|假设|设想|假定|试算|模拟|条件)/.test(last);
  const retract=/^(?:撤回|取消|撤销|去掉)([^，,。]{1,10})(?:那|这|的)?(?:一?条|一?项|条件|设定)[，,。]?/.exec(last);
  const previous=rows.at(-2)!;
  const match=retract?.[1].replace(/[那这的]$/,'');
  const named=match && match.length>=2 && scenarioSwitch(previous)==='whatIf' &&
    previous.includes(match) && !rows.slice(0,-2).some(q=>scenarioSwitch(q)==='whatIf' && q.includes(match));
  if(!remove && !named && scenarioSwitch(last)!=='base')return;
  if(scenarioSwitch(rows[0])==='whatIf')return;
  let start=-1;
  for(let i=1;i<rows.length-1;i++){
    const role=scenarioSwitch(rows[i]);
    if(role==='base')start=-1;
    else if(role==='whatIf' && start<0)start=i;
  }
  if(start<1 || /(?:比较|列出|提到|包括|回顾|解释).{0,6}(?:假设|试算)|同时|都要/.test(last))return;
  if(rows.slice(start,-1).some(q=>/订正|其实|更正|改口|实测|现实|实际|确认了/.test(q)))return;
  if(named && !remove && start!==rows.length-2)return;
  return [...rows.slice(0,start),last];
}


// Check complete asserted arithmetic expressions only. Do not treat a
// counterexample, quotation, approximate value or unit conversion as equality.
export function invalidEquality(answer:string){
  if(!answer.includes('=') && !answer.includes('＝'))return false;
  for(const raw of answer.normalize('NFKC').replace(/−/g,'-').split(/[。!?,，;\n]/)){
    if(raw.length>220 || /[“”「」"~≈]|例如|约|假设|错误|并非|不对|不是|四舍五入|取整|模|比例尺|换算|秒表/.test(raw))continue;
    const claim=/^(?:[一-龥 ]{0,14}[:为是]|\s*)?\s*([0-9().+*/×÷ -]{3,150})=\s*(-?\d{1,10}(?:\.\d{1,6})?)\s*(%|秒|分|件|次|元|个|人|张|把|组|盒)?\s*\.?$/.exec(raw);
    if(!claim || !/[+*/×÷-]/.test(claim[1].trim().slice(1)))continue;
    const value=arithmetic(claim[1].trim())?.answer;
    if(value===undefined)continue;
    const expected=Number(value)*(claim[3]==='%'?100:1);
    if(Number.isFinite(expected) && Math.abs(expected-Number(claim[2]))>1e-8)return true;
  }
  return false;
}

export function factualIssues(rows:readonly string[],answer:string){
  const source=rows.join('\n');
  if(/引用|错误示范|原话|逐字|翻译|代码|找错|改错|照抄|判断正误/.test(rows.at(-1)??''))return [];
  const errors:string[]=[];
  if(positiveDurationMean(source)&&/(?:可以|可|能)(?:是|为|取)任意正数/.test(answer)&&
     !/只要|前提|小于|低于|不超过|范围内|小于总/.test(answer))
    errors.push('单次用时有上界，不能无条件取任意正数。请核对每个用时为正且总和不变。');
  // Only compare a polarity claim with the result for one metric.
  // Multiple subjects, counterfactual branches and quotations need separate
  // scopes and cannot be checked by a single binary verdict.
  const last=rows.at(-1)??'';
  const metrics=last.match(/中位数|平均数?|均值|总数|总量|总和|差值|次数|结果|比率|数量/g);
  if(metrics?.length===1 && /相同|一样|不变|变了|不同|变化/.test(last) &&
     !/如果|假设|若|例如|[「“]|与此相反|分别|另一种/.test(answer)){
    const text=answer.replace(/[\s*]/g,'');
    const opening=/^(?:结论[:：])?(不同|不相同|不一样|变了|有变化|相同|一样|不变|没变|没有变化)[。！,，]/.exec(text);
    const same=/(?:没有变[化动]?|没变|未变|不变|仍(?:然)?(?:相同|一样)|保持一致)/;
    const changed=/(?:有所变化|发生(?:了)?变化|并不相同|不相同|并不一样|变了)/;
    if(opening){
      const rest=text.slice(opening[0].length);
      const positive=/^(?:相同|一样|不变|没变|没有变化)$/.test(opening[1]);
      if((positive?changed:same).test(rest) && !/(?:但|不过|而)(?:平均|中位|总数|总和|比例|次数|范围|极差)/.test(rest))
        errors.push('核对同一指标的前后数值，开头的判断必须与最终计算结论一致。');
    }
  }
  // An explicit comparison to the baseline can be checked without
  // relying on the writer repeating the same value in both sentences.
  if(metrics?.length===1 && /原来|最初|原始/.test(last) && /一样|相同|有变化|不变|不同/.test(last) &&
     !/舍入|取整|精度|约等|四舍五入|保留|是否可能/.test(last)){
    const key=metrics[0];
    const data=positionalSample(rows);
    if(data && /^(?:平均数?|均值|中位数)$/.test(key)){
      const base=sampleSnapshot(data.original.map((value,i)=>({position:i+1,value})));
      const equal=key==='中位数'?base.median===data.median:base.mean.sum===data.mean.sum;
      const lead=answer.replace(/[\s*]/g,'');
      if(equal?/^(?:不同|不相同|不一样|变了|有变化)[。！,，]/.test(lead):
         /^(?:一样|相同|不变|没变|没有变化)[。！,，]/.test(lead))
        errors.push('从原始样本和修订样本独立重算所问指标，纠正首句比较结果。');
    }
  }
  if(/(?:[“”"]?prior[“”"]?|requestLog|semanticTask|operandLedger)(?:字段|为空|未提供|是空|也为空)/i.test(answer.replace(/\s/g,'')) &&
     !/prior|requestLog|semanticTask|operandLedger/i.test(source))
    errors.push('不要向用户展示内部输入字段。检查所选条件，缺少条件时明确所缺信息。');
  if(/魔方|角块|棱块/.test(source) && /照片|可见|看到|看见|遮住|遮挡/.test(source) &&
     !/阶|[0-9][x×]|九格|9格/.test(source) && !/例如|如果|假设|以.{1,6}为例|以三阶|对于三阶/.test(answer) &&
     /(?:每面|正面|背面|面[的上]?)(?:共|有|的)?[九9]格/.test(answer))
    errors.push('未指明阶数。只说明与阶数无关的结论，不能擅自假定格数。');
  const bound=observedBound(rows);
  if(bound && !bound.strict && !/假设|要是|假如|如果|例如|比如|未必|不一定|不代表|无法确认|不能断定|未说明/.test(answer) &&
     /(?:只有|仅有)(?:最[快慢大小])?(?:一|1)[次把]|(?:均值|平均值?)(?:必然|一定|必定|肯定)(?:大于|高于|小于|低于|超过)/.test(answer))
    errors.push('极值的出现次数并未给定。先检验全体取相同值这个可行样本，再判断是否能给出严格不等式。');
  if(bound?.strict && /均值|平均/.test(last) && /相比|大小|高低/.test(last) && !/能|可以|吗|是否/.test(last) &&
     /^(?:不能|可以|能|不行)[，。]/.test(answer))
    errors.push('当前问的是大小关系，直接给出方向和原因，不沿用上一轮的是非结论。');
  if(bound?.strict && /均值|平均/.test(last) && /相比|大小|高低|大于|小于/.test(last) &&
     /(?:无法|不能|没法)(?:确定|判断).{0,24}(?:高还是低|大还是小|高低|大小)/.test(answer))
    errors.push('均值无法精确计算也可能存在严格界限，先检验极值和其他观测是否相等。');
  const conflict=inconsistentBasis(rows,answer);
  if(conflict)errors.push(conflict);
  if(milestoneConflict(rows,answer))errors.push(milestoneGuide(rows)!);
  if(/魔方|三阶|二阶/.test(source) && /整颗|整体转动|整个魔方|转体/.test(last) &&
     /(?:会|能)(?:不会|不能)?(?:把|将)?(?:已经|已)?(?:复原的)?打乱|会破坏/.test(last) &&
     !/不打乱|不会打乱|不破坏|不会破坏|单层|只转|再做/.test(last) &&
     /^(?:会|能)[。，！,]/.test(answer) && /不改变|不影响|仍然各自同色|保持复原/.test(answer))
    errors.push('首句须回答用户所问的谓词。整体换向保持每块的相对关系，不能一边肯定打乱一边说明仍然复原。');
  if(cornerConflict(rows,answer))errors.push('按三个相对色轴核对候选色。每个标准角从每对相对色中各取一个。');
  if(sampleClaimConflict(rows,answer))errors.push("从用户原始顺序重放各次更正，分别核算原始和当前样本，核对正文里每个统计值。");
  if(invalidEquality(answer))errors.push('正文中有等式两侧数值不一致。按原始数值和百分号重新验算。');
  if(/角块|棱块|中心块|二阶|三阶|魔方|十字|花瓣|小花|白花|F2L|OLL|PLL/i.test(source)){
    for(const statement of answer.split(/[。！？；\n]/)){
      if(/“|「|假设|错误|误以为|不能|并非|不是|不代表|并不|不等于|不一定|而非|没有|无需|不能说/.test(statement))continue;
      if(/花瓣|花|雏菊/.test(source) && /([白黄红橙蓝绿])(?:色)?(?:小?花|花瓣).{0,30}(?:围[在绕着]*|放[在到]|靠[着近])\1(?:色)?中心/.test(statement))
        errors.push('阶段与参照面冲突。核对目标贴纸朝向及目标中心和对色中心的区别。');
      if(/(?:顶面|顶色|一面).{0,7}(?:同色|全黄|统一).{0,7}(?:一定|必然|肯定|就说明|就代表)(?:已经|已)?(?:复原|还原|排列正确|整层完成)/.test(statement))
        errors.push('只确认了一个表面，不能推断其他贴纸或整层的位置。');
    }
  }
  return errors;
}

// The state transition has already been applied. Do not present it a
// second time as a data mutation. Retain the unabridged input for audits.
export function activePremiseRead(source:readonly string[]){
  if(source.length>8)return;
  for(let end=source.length;end>=3;end--){
    const rows=restoredPremises(source.slice(0,end));
    if(!rows)continue;
    const next=source.slice(end);
    if(next.some(q=>scenarioSwitch(q)!==undefined ||
       !/举例|例子|举一|反例|示例|刚才|只给|只说|只写|只要|仅报|前面|原来|用一句/.test(q) ||
       /另一个|换个话题|新问题|其他|改为|换成|再加|假如|假设|写作|翻译|打开|网站|链接|来源/.test(q)))return;
    const last=rows.at(-1)!;
    const current=last.replace(/^(?:撤回|取消|撤销|撤掉|忽略)[\u4e00-\u9fff]{0,12}(?:那条|这条|一项|前提|假设|试算|设想|假定|条件)[，,。]\s*/u,'');
    const active=[...rows.slice(0,-1),current||last,...next];
    return {rows:[...rows,...next],prior:active.slice(0,-1),question:active.at(-1)!};
  }
}
