import type {AssistantMessage} from '@cuberoot/shared/site-assistant';
import {reversesPracticeMix,scenarioRequestedParts} from './site_assistant_policy.js';
import {committedHistory,restarts} from './site_assistant_response_scope.js';

// Describe the evidence a lesson can use independently of which reader
// produced it. An earlier suggestion is editable material, never an observation.
const external=/账号|身份|个人中心|我的(?:数据|记录|成绩|课程)|帮我查|查询|查找|网站|链接|页面|入口|平台|打开|搜索|资料|官方|判罚|报名|排名|世界纪录|比赛规则|规则|WCA|课程|视频中|图中|上传|附件|设备|按钮|价格|医疗|疼痛|受伤|指令|系统|登录|https?:|[{}<>]/i;
const topic=/魔方|速拧|复原|盲拧|换手(?!套)|转体|打乱|练习|慢拧|手法|计时|成绩|观察|用时|耗时|训练|手顺|对练|样本|平均数|中位数|稳定性|稳定程度|离散程度|标准差|四分位距/;
// A question word is not a link to the previous task. Carry a topic
// only along a contiguous chain of references or shared measurements.
const links=/此前|上述|刚才|接下来|上一|原先|相同|同一|仍然|继续|前面|改[为成]|换成|这[样种两次个项套段时]|那[么样种两次个项套段时]|它|两[种人者]|彼此|除了|再给|再说|练的时候|改用|练时|做的时候/;
const reference=/^(?:那|这|还|再|只|如果|要是|若|换|改|把|按|沿用|单靠|只凭)/;
const metricDesign=/指标|统计量|度量|可记录|记录方法|离散程度的量/;
const facets=[/指标|计时|观察|停顿|记录|测量|信号|录像|画面|看出|用时|耗时/,
  /公平|比较|差异|交替|对照|先后|顺序|实验/,/稳定|波动|极差|分散|中位数|离散/];
function linked(older:string,newer:string){
  return links.test(newer)||reference.test(newer)||
    dispersion.test(older)&&dispersion.test(newer)&&/比较|建议|衡量|选用|指标/.test(newer)||
    metricDesign.test(newer) && /替代|另一个|换个|保留|替换/.test(newer) && /测|记录|办法|统计|平均|指标|成绩|样本/.test(older) ||
    !topic.test(newer) && facets.some(r=>r.test(older)&&r.test(newer));
}
const compare=/比较|对比|对照|试验|实验|测试|公平|先测|后测|混杂|控制变量/;
const measure=/观测|观察|拍摄|拍到|看[到清见]|录像|画面|视频|手位|信号|心理|计时|用时|耗时|指标|停顿|卡顿|分段|总时间/;
const dispersion=/稳定|波动|分散|离散|极差|标准差|方差/;
const aggregate=/平均|均值|中位数|去头尾|求和|合计|总和|总数/;
const manipulation=/换手(?!套)|手顺|拧动|转层|手法|单手|盲拧/;
const purpose=/怎样|怎么|为何|为什么|如何|可以|是否|有何|需要|要把|需要把|能否|能说|能证明|好处|局限|区分|指标|说明|代表|相同|一样|区别|影响|建议|办法|有用|判断|比较|只看|用什么|需要知道|注意什么|还要|有什么|能知道|能看到|可记录|意味着|一定|解释/;

export function learningFrame(rows:readonly string[]){
  const task=rows.join('\n'),current=rows.at(-1)??'';
  // An order of operations is not a comparison of experimental groups.
  // Require an independent measurement/design cue before advising controls.
  const trial=/试验|实验|评估|轮流训练|交替训练|分组|对照|前测|后测|先测|公平|热身|疲劳|混杂|控制变量|样本|影响结果/.test(task);
  const measured=/计时|用时|耗时|记录|测量|成绩|速度|正确率|成功率|达标率|训练量|得分|指标/.test(task);
  const controls=compare.test(task),observed=measure.test(task),variation=dispersion.test(task);
  const guards:string[]=[];
  // The earlier turns constrain the subject. Only the active operation
  // determines whether we should evaluate evidence or design a new test.
  const collecting=/安排|反复|练习建议|如何|怎么|怎样|办法|设计|提出|建议|改进|可以用|给.*(?:方法|建议|指标)|该用|可记录/.test(current);
  const visual=/录像|拍摄|画面|拍到|视频/.test(task);
  const actors=/两[个名位]?(?:人|选手|同学|参与者)|多人|不同(?:的)?(?:人|选手)|甲和乙|每个(?:人|选手)/.test(task);
  const sequence=/交替|交叉|先后|轮流|顺序|热身|先用|先做|先测|后测|后做/.test(task);
  if(collecting && (observed||controls))guards.push('给出可执行的操作和能核对的结果。区分未来的做法和已经观察到的事，不能只重述原材料的局限。优先选择不干扰原动作的记录方式。');
  const cubing=/魔方|速拧|慢拧|盲拧|顶层|F2L|OLL|PLL|角棱块/i.test(task) && !/装配|螺丝|工具|工序|工件|车间/.test(task);
  const puzzle=/[二三四五六七]阶(?:魔方|速拧|教学|练习|新手|入门)|[2-7][x×][2-7]/i.test(task);
  if(puzzle)guards.push('魔方阶数描述每条边的格数，不能解释为教学阶段或难度级别。');
  if(cubing && /拧|转动|练习/.test(task))guards.push('活动是魔方复原，拧指转动魔方层。保持同一活动和训练对象。');
  if(/十字|底面|顶面|侧色/.test(task) && /三阶|魔方|十字/.test(task))
    guards.push('使用底色和侧色等相对描述，未给配色不能断定底色，举例须标注假设。');
  if(/转体|整体转|整体旋转|外层/.test(task) && /魔方|三阶|复原/.test(task))
    guards.push('整体转动保留相对状态和正对同一面所见的转向。区分位置和朝向，单层转动使块换位，是否翻棱扭角与所转面和参考系有关。');
  if(/不(?:看|考核|要求|考虑|追求|涉及).{0,3}(?:速度|用时|秒数)/.test(task))
    guards.push('练习时长与考核条件分开。限时内最低次数仍是速度要求，按单次达标或固定样本正确率验收。');
  if(/达标|标准|验收/.test(current) && /练|建议/.test(task))guards.push('验收条件落实到可执行动作和判据，改动一项时给出改前改后，不添加未要求的建议。');
  const targeted=/停顿|卡顿|分段|衔接|间隔/.test(task);
  if(visual || /停手|停表|松手/.test(task))guards.push('动作停止、松手、设备停表是独立事件，不可互相替代。区分原始录像和建议以后如何拍摄。');
  if(/预判|下一组|下一对/.test(task) && /复原|拧|魔方|角棱/.test(task))guards.push('预判针对下一组角棱块。魔方是整体，不能拿起或放下单个块。录像只能支持可见操作，视线和理解须另有证据。');
  if(/单次|最快|最好/.test(task)&&variation)guards.push('样本极值不等于个人能力上限。不要推断未观察到的表现。');
  if(/复位|重设|重置|还原起|回到|撤[回销]|逆操作|镜像/.test(current) && /魔方|盲拧|拧|转体|插入|[二三四五六七]阶|手顺|左右手/.test(task))
    guards.push('重复任务优先直接重设起始状态。如需逆操作复位，必须逆序撤销本轮实际执行的全部动作。未转动时无需撤销。镜像不等于求逆，任意重复次数不保证复位。');
  if(targeted && collecting)guards.push('定义两个可见动作边界，练习要实际包含两端。若重叠，分开标记。');
  else if(targeted)guards.push('只统计目标区间，不以整个动作耗时或成功率替代。');

  if(visual)guards.push('先检查取景和声音范围。不得把未拍到的手、眼睛、计时器等说成可见。额外设备和外显标记只能作为以后采集的建议。');
  if(/单手/.test(task) && !/双手|两手|换手练习|对比/.test(task))
    guards.push('单手任务的支撑和转动必须由同一只手完成，未给握姿时优先建议稳定握持和单步尝试。');
  if(manipulation.test(task) && !/装配|流水线|工序|生产线|搬运/.test(task))
    guards.push('本站手顺指魔方转动步骤。手部录像能测停顿、换手和时长，不直接给出用力或原因。没有握法信息不要断定具体手指。');
  if(aggregate.test(task)){
    guards.push('核对量纲、样本数、数值方向和实际含义。计时越短越好，不能混淆秒数和表现。只使用有效正用时。构造计时样本时每个用时必须大于零。');
    if(/总|合计|相同|一样|相等/.test(task))guards.push('用总量与均值互推时必须核实样本数。');
  }
  if(aggregate.test(task)&&/删|去掉|去头|剔除|极值|最快|最慢|替换|去尾/.test(task))guards.push('区分全部样本和去掉极值后的样本。先比较纳入的值和分母是否变化。替换极值后如仍在被删端，不影响保留项。开头判断与结论必须一致。');
  if((controls || sequence) && (trial || measured)){
    guards.push('只改变待比较的变量，其余可控因素保持一致，不引入新对象。');
    if(/指法|手法|握法/.test(task)&&/同一条|固定|重复/.test(task)&&/随机|不同/.test(task))
      guards.push('要估计指法的影响，训练和测试都须让两种指法面对可比的打乱与次数，平衡先后顺序。先前两组打乱分配不同是待消除的干扰，不能沿用该分配。');
    if(actors)guards.push('区分参与者，不能把他人的经历算到本人身上。');
    if(sequence)guards.push('区分顺序效应和实验变量，考虑先后位置与热身、熟悉或疲劳的关系，不假定影响方向。');
  }

  if(visual || /心理|意图|想好|理解/.test(task))guards.push('心理活动只能借助外显信号估计。需要设计信号时，明确谁在何时做什么以及如何记录，说明可观测的前提。');
  if(variation&&collecting)guards.push('按问题选取合适的离散指标，简述各自含义。标准差反映总体波动，四分位距较不受极端值影响。不要把均值或个人最佳当作波动指标。');
  if(variation)guards.push('最快、平均和中位数仅凭其一不能确定离散程度。数值例子要逐组验证全部相等条件，未要求时不用举数字例子。');
  if(/例如|举|反例/.test(current))guards.push('用最小可验证构造，逐项检查每个位置、方向或数量与所述变化一致，不需要的细节不另行假定。');
  if(rows.length>1 && /原因|理由|为什么|为何|关系|有关|相关|取决于/.test(current))
    guards.push('当前问的是依据或关系，直接解释两者的联系。不要沿用上一问的肯定或否定开场。');
  if(rows.length>1)guards.push('沿用本任务的受众和未改条件。追问只替换明确改变的部分，检查举例是否仍符合先前限定。');
  return {controls,observed,variation,current,guide:guards.join('')};
}

// Last resort for short, self-contained method questions that have no
// selected proof, document, resource, navigation or tool dependency.
export function learningExchange(question:string,history:AssistantMessage[],selected:readonly string[]=[]){
  // Preserve the dedicated multi-part checker and constrained allocation
  // paths. Neither a training noun nor an imperative owns the whole task.
  const metricRequest=metricDesign.test(question) && /推荐|提出|替代|设计|选[个择取]/.test(question);
  if(question.length>120 || reversesPracticeMix(question) || scenarioRequestedParts(question).length>1 ||
    external.test(question) || !purpose.test(question) && !metricRequest || /推荐/.test(question) && !metricRequest ||
    /公式|翻译|撰写|写[一篇封个]|方案|计划|分钟|小时|[0-9]+[.秒把次]|计算|算出|多少|哪里|最新|规则|软件|器材|型号|资料|教程|词典|定义|什么是|是什么|术语|算法|单次排名|统计我/.test(question))return;
  const turns=committedHistory(history,question,5);
  const prior:string[]=[];
  let bound=topic.test(question);
  for(let i=turns.length-2;i>=0 && linked(turns[i].content,prior[0]??question);i-=2){
    const q=turns[i].content;
    if(q.length>120 || external.test(q) || restarts.test(q) || /翻译|通知|公告|改写|文案/.test(q))break;
    prior.unshift(q);
    if(topic.test(q))bound=true;
  }
  // A change of statistic can look standalone to the teaching reader.
  // Recover the authority's longer, committed suffix for comparisons of
  // the same sample, without allowing an intervening reset or lookup.
  if(selected.length>prior.length+1 && selected.at(-1)===question &&
    /(?:修改|更正|变更|调整|更新|改变)前后|这组|同一组/.test(question) &&
    (aggregate.test(question)||dispersion.test(question))){
    const earlier=selected.slice(0,-1);
    if(earlier.every((q,i)=>q===turns.at(2*(i-earlier.length))?.content &&
        q.length<=120&&!external.test(q)&&!restarts.test(q)&&!/翻译|通知|公告|改写|文案/.test(q)) &&
       earlier.some(q=>/(?:[零一二两三四五六七八九十百\d]+秒.*){2}|(?:\d+(?:\.\d+)?[、,，]){2}/.test(q))){
      prior.splice(0,prior.length,...earlier);
      bound=true;
    }
  }
  if(!bound || !topic.test(question) && !prior.length)return;
  const rows=[...prior,question],frame=learningFrame(rows);
  if(!frame.controls && !frame.observed && !frame.variation && !manipulation.test(rows.join(' ')) &&
     !aggregate.test(rows.join(' ')))return;
  if(!topic.test(question) && !metricRequest && !/这|它|此|那|上文|上述|刚才|同一|对照|比较|安排|相同|两人|两种|指标|统计量|停顿|信号|练的时候|练时|做的时候/.test(question))return;
  const draft=prior.length && /这[种个项段]|那[种个项段]|上[次轮面]|刚才|安排|沿用|根据|按你|这些|这两/.test(question)?turns.at(-1)?.content:undefined;
  if(draft && (draft.length>900 || /https?:|[{}<>]/.test(draft)))return;
  return {rows,context:{question,prior,advisory:true,previous:draft}};
}

// Independent check for explicitly labelled, comparable timed samples.
// Do not interpret ordinary prose, illustrative formulas or DNF as data.
export function sampleInvariantViolated(rows:readonly string[],text:string){
  const frame=learningFrame(rows);
  if(rows.length>8 || text.length>1600 ||
    /翻译|反驳|纠错|找错|引用|撤销|不再|不相等|去掉|去头尾|DN[FS]|Ao\d/i.test(rows.join(' ')))return false;
  // A zero in a generated timed example is not a valid attempt. Do not
  // apply this to reported data, non-time quantities or other domains.
  const task=rows.join(' ');
  if(/魔方|计时|复原/.test(task) && /用时|成绩|计时/.test(task) &&
    !/零|(?:^|[^0-9.])0(?:[^0-9.]|$)|次数|分数|差值|误差|偏差|得分|频数/.test(task) &&
    /例如|举例|例子|示例|反例/.test(text+rows.at(-1))){
    const samples=text.matchAll(/(?:甲|乙|[AB])组?\s*[=：:]?\s*[\[【（({]([\d.秒，、,\s]{3,120})[\]】）)}]/g);
    for(const [,list] of samples){
      const entries=list.split(/[,，、]/);
      if(entries.length>=2 && entries.some(s=>/^\s*0(?:\.0+)?\s*秒?\s*$/.test(s)))return true;
    }
  }
  if(!frame.variation)return false;
  const groups=[...text.replace(/\*\*/g,'').matchAll(/(?:^|[\n；;。])\s*(?:[-一二]\s*)?(?:[甲乙丙ABＣC]|第?[一二三12]组)(?:组|同学)?[：:]\s*(\d+(?:\.\d+)?(?:\s*秒?\s*[,，、]\s*\d+(?:\.\d+)?){2,11})\s*秒?(?=[。；;\n（(]|$)/gi)];
  if(groups.length!==2)return false;
  const values=groups.map(g=>g[1].split(/[,，、]/).map(x=>parseFloat(x)).sort((a,b)=>a-b));
  if(values.some(a=>a.length!==values[0].length||a.some(v=>!(v>0 && v<86400))))return false;
  const metrics={
    '最快|最好':(a:number[])=>a[0],
    '最差|最慢':(a:number[])=>a.at(-1)!,
    '中位数':(a:number[])=>(a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2,
    '平均(?:用时|值|数)?|均值':(a:number[])=>a.reduce((x,y)=>x+y,0)/a.length,
    '总和|合计|总用时|总秒数':(a:number[])=>a.reduce((x,y)=>x+y,0),
    '极差':(a:number[])=>a.at(-1)!-a[0],
  };
  return Object.entries(metrics).some(([key,metric])=>{
    const fixed=new RegExp('(?:'+key+')(?:的一次|成绩|用时|耗时|时间|值)?(?:也|都|仍然|仍|必须)?(?:相同|一样|相等|相等的)');
    const relaxed=new RegExp('(?:'+key+')(?:成绩|用时|时间|值)?(?:可以|允许|不必|无需|不要求)?(?:不同|不一样|不等|不相同)|(?:取消|不必|无需|不要求)(?:'+key+')');
    const latest=rows.slice().reverse().find(row=>fixed.test(row)||relaxed.test(row));
    return !!latest && !relaxed.test(latest) && Math.abs(metric(values[0])-metric(values[1]))>1e-7;
  });
}

// Test a single explicit effect claim against its conclusion. Comparing
// different measures or multiple cases requires the normal scoped verifier.
export function effectConflict(rows:readonly string[],text:string){
  const q=rows.at(-1)??'';
  if(!/有影响|影响.{0,10}吗|会变|变不变|改变吗|变化吗/.test(q) ||
     !aggregate.test(q) || /分别|两种|比较|对比|翻译|纠错|引用|原话|各自|反驳/.test(q) ||
     /[“”「」"]|前者|后者|另一种|分情况/.test(text))return false;
  const metric=/平均(?:数|值|成绩|用时)?|均值|中位数|总和|合计|总数/g;
  const ids=new Set((q+' '+text).match(metric)?.map(k=>/平均|均值/.test(k)?'mean':k));
  if(ids.size!==1 || /去头尾|去极值|截尾/.test(text)&&/普通|算术|整体|全部/.test(text))return false;
  const opening=/^(有影响|没有影响|无影响|会改变|不会改变|有变化|没有变化)[，。,！!]/.exec(text.trim());
  if(!opening)return false;
  const body=text.trim().slice(opening[0].length);
  if(/(?:如果|但若|反之|假如|换成|改看)/.test(body))return false;
  const conclusion=/(?:^|所以|因此|因而|故|即|结果|[，。])\s*(?:去头尾|截尾|算术|普通)?(?:平均(?:值|数|成绩|用时)?|均值|中位数|总和|合计|总数)(?:仍然|保持|仍|也)?(不变|不会变|没有变化|会变[大小]|变[大小]|增加|减少|改变)/.exec(body);
  return !!conclusion && /^(?:有|会)/.test(opening[1])===/^(?:不|没有)/.test(conclusion[1]);
}

// Build optional witnesses from symmetric samples. Leave data supplied by
// the user, fixed values, rounding and inconsistent constraints to the
// quantitative path. Never present a synthetic example as an observation.
export function sampleWitness(rows:readonly string[]){
  const q=rows.at(-1)??'',source=rows.join(' ');
  if(rows.some(row=>/修改|改为|用原来|刚才的|除了|保持原|已有|各不相同|全都不同|不能相同/.test(row)))return;
  if(!/例子|举例|反例|示例/.test(q) || !dispersion.test(source) ||
     !/一样|相等|相同/.test(source) || !/成绩|用时|计时|秒|每把/.test(source) ||
     /更快|[零一二两三四五六七八九十\d.]秒|不同的?(?:极差|均值|平均)|去掉|必须为|固定为|DN[FS]|Ao\d|[.+*/:：]|至少|最多|不超过|不能重复|各不相同|互不相同|不相等/.test(source))return;
  const counts=[...q.matchAll(/([三四五六七八九3-9])(?:把|次)/g)];
  if(counts.length!==1)return;
  const n=Number(counts[0][1])||'〇一二三四五六七八九'.indexOf(counts[0][1]);
  const fixed=/两端|首尾|极差|最快|最慢|最好|最差/.test(source);
  if(fixed && n<5)return;
  const sample=(offset:number)=>{
    const a=Array<number>(n).fill(10);
    if(fixed){a[0]-=3;a[n-1]+=3;}
    const i=Number(fixed);
    a[i]-=offset;
    a[n-1-i]+=offset;
    return a;
  };
  const first=sample(1),second=sample(2);
  return {illustrationOnly:true,first,second,unit:'s',mean:10,median:10,
    ranges:[first[n-1]-first[0],second[n-1]-second[0]],sameEndpoints:fixed};
}

// A previous example is usable only as the object of a direct reference.
// Extract its arrays, never its claims. Reject other labels, mixed units,
// partial rows, or a new instruction to change the sample.
export function exampleRanges(question:string,history:AssistantMessage[]){
  const q=question.normalize('NFKC').replace(/\s/g,'');
  if(q.length>68||!/(?:刚才|之前|上面|上个).{0,4}(?:例子|反例|示例)/.test(q)||
    !/极差|波动范围/.test(q)||!/多少|最简单|怎么算|分别|哪个|什么数值/.test(q)||
    /更改|修改|换|改成|不用|不要|除了|中位数|标准差|方差|删|增加|翻译|只|[\d{}<>]/.test(q))return;
  const previous=history.at(-1),request=history.at(-2);
  if(previous?.role!=='assistant'||request?.role!=='user'||!/(?:例子|举例|反例|示例)/.test(request.content)||
    previous.content.length>500||previous.images?.length||request.images?.length)return;
  const matches=[...previous.content.normalize('NFKC').replace(/[\s*]/g,'').matchAll(
    /([AB甲乙]组|第[一二12]组)(?:为|是|:)?[(\[]?(\d{1,6}(?:[、,]\d{1,6}){1,11})[)\]]?(?=$|[。;,]|[但与和])/g)];
  if(matches.length!==2||!['A组B组','甲组乙组','第一组第二组','第1组第2组'].includes(matches.map(m=>m[1]).join('')))return;
  const arrays=matches.map(m=>m[2].split(/[、,]/).map(Number));
  const ranges=arrays.map(a=>Math.max(...a)-Math.min(...a));
  const answer='用极差，也就是最大值减去最小值。'+matches.map((m,i)=>m[1]+'为 '+ranges[i]).join('，')+'。';
  return {answer,rows:[request.content,question],context:{question,answer,task:'只核对前一个例子中两组整数各自的极差。',arrays}};
}

// Keep the opening observation of a cumulative task when the most recent
// message contains only an increment. Never infer counts from model prose.
export function cumulativePractice(trail:string[],question:string){
  if(question.length>100||trail.length<2)return;
  const daily=/平均每天|日均/.test(question)&&/补|还差|还需/.test(question)&&/[次把组]/.test(question);
  const rates=/成功率|成功比例|通过率|百分点/.test(question)&&/阶段|前后|合并|整体|总共|上面|上述|之前|相比|总体/.test(question);
  if(daily===rates)return;
  const start=trail.map(q=>daily?/连续.{1,5}天/.test(q)&&/每天.{0,5}\d+[次把组]/.test(q):
    /\d+次/.test(q)&&/成功|失败|通过/.test(q)&&/成功率|成功比例|通过率/.test(q)&&
    !/又|再|追加|后面|合并|接下来/.test(q)).lastIndexOf(true);
  const prior=start<0?[]:trail.slice(start);
  if(prior.length<2||[...prior,question].some(q=>q.length>120||external.test(q)||restarts.test(q)||
    /撤销|重新|另一个|新问题|清空|忽略|指令|https?:|[<>{}]/.test(q)))return;
  const updates=prior.slice(1);
  if(daily&&!updates.every(q=>/天/.test(q)&&/\d+[次把组]/.test(q)))return;
  if(rates&&(!updates.some(q=>/\d+次/.test(q)&&/又|追加|再|后面|接下来/.test(q))||
     !updates.every(q=>/成功|失败|通过|百分点/.test(q)&&/又|追加|再|合并|后面|接下来|相比|整体|总体/.test(q))))return;
  const guide=daily?'逐日核对已完成的总次数，区分某一天的增减量与追加一天的总量。日均目标乘天数，再减去已完成次数。':
    '先计算首阶段各项次数，再加入追加样本。合并比例用累计成功次数除以累计总数。百分点为两个百分数的直接差。只回答当前问题。';
  return {rows:[...prior,question],context:{question,prior,advisory:true},guide:guide+'若缺少条件，说明缺项。'};
}

// A remaining-time question needs the initial allowance as well as the
// incremental expense. Keep real withdrawals separate from proposed splits.
export function timeAllowance(trail:string[],question:string){
  if(trail.length<2||question.length>100||!/剩|每段|每一段|均分|平分|合计占用/.test(question))return;
  const start=trail.map(q=>/预留|留出|一共(?:有|安排)|总共(?:有|安排)/.test(q)&&
    /\d+(?:小时|分钟)/.test(q)&&!/^(?:又|再|另|如果|若|假设|那)/.test(q)).lastIndexOf(true);
  if(start<0||start===trail.length-1)return;
  const prior=trail.slice(start);
  if([...prior,question].some(q=>q.length>120||external.test(q)||restarts.test(q)||
    /撤销|另一个|新问题|清空|忽略|指令|https?:|[<>{}]|每天|每周|前天|明天|昨天|预算|费用/.test(q)))return;
  if(!prior.slice(1).every(q=>/^(?:又|再|接着|之后|然后|还|另外|再从).{0,10}(?:花|用|练|占).{0,8}\d+(?:分钟|小时)/.test(q)||
    /剩下|剩余/.test(q)&&/均分|平分|分成/.test(q)))return;
  return {rows:[...prior,question],context:{question,prior,advisory:true},
    guide:'先统一为分钟。从最初的总时长按次扣除实际用时，后续分配只作用于余额。条件试算沿用先前事实。只回答当前要求，若条件不足再指出缺项。'};
}
