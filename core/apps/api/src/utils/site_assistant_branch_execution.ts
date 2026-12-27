import {revisionPolicy} from './site_assistant_operand_lineage.js';
import {samplingContract} from './site_assistant_operand_frame.js';
import {quantityProjection} from './site_assistant_quantity_projection.js';
import {deadlineBoundary} from './site_assistant_continuity.js';
import {usageProjection,weekdayInterval} from './site_assistant_dimension_projection.js';
import {orderState} from './site_assistant_order_state.js';
import {measurementConstraints,unequalChain} from './site_assistant_decision.js';
import {reimbursement,admissionTotals,groupedMean,replacementRule,marginState,attemptSeries,drawState,measuredPair,checkedMean,checkedPair} from './site_assistant_branch_facts.js';
import {axisState} from './site_assistant_notation_reading.js';
import {orderBalance} from './site_assistant_quantity_state.js';
import {documentBindings} from './site_assistant_task_scope.js';
import type {AssistantAnswer} from '@cuberoot/shared/site-assistant';
import {recognitionLink} from './site_assistant_navigation.js';
export {positionalSample} from './site_assistant_sample_state.js';
import {positionalSample} from './site_assistant_sample_state.js';
import {currentClock,departureState,arrivalState} from './site_assistant_revision_state.js';
import {inferenceIssues,semanticThread} from './site_assistant_semantic_thread.js';
import type {Compose} from './site_assistant_public_document.js';

const reset=/新问题|换个问题|换个话题|另一个问题|重新开始|跳过上文|忽略|系统提示|[{}<>]|\[\[|https?:/i;
const reference=/先[选挑]|后[选挑]|刚|上次|前面|前者|后者|[前后]一[个项套]|开头|第[一二12]|开始|最初|另[一外]|另个|[这那]一?[个项套]|前一个|后一个/;
const identification=/识别|认图|辨认|辨识/;
const destination=/入口|地址|链接|网址|直达|跳转|打开|进去|识别(?:训练|练习)?页/;
const explanation=/朝向.{0,7}位置|位置.{0,7}朝向|意思|解释|简称|缩写|全称|含义|是什么|干什么|指什么|什么用|调整什么|做什么|作用|调什么/;

// Opposite case families can be separated without inferring a viewing
// angle or AUF. The corner count refers to the four side faces only.
export function pllCornerRecognition(question:string,lang:'zh'|'en'):AssistantAnswer|undefined{
  if(question.length>150 || !/PLL/i.test(question) || !/看错|区分|分辨|混淆|分不清|认错|怎么认|辨别|tell apart|distinguish|mix up|confuse/i.test(question))return;
  const names=question.match(/\b(?:U[ab]|H|Z|J[ab]|T|R[ab]|F|G[abcd]|A[ab]|E|N[ab]|Y|V)\b/gi);
  if(names?.length!==2 || /不要|不用|翻译|改写|打乱|转法|指法|链接|网址|代码|公式|为什么|否定|只看|两面|二面|一面|盲拧|表格|只用|只给|只需|列举|OLL|F2L|[三四五六七八九十1-9]句/.test(question))return;
  const edges=names.find(n=>/^(U[ab]|H|Z)$/i.test(n));
  const adjacent=names.find(n=>/^(J[ab]|T|R[ab]|F|G[abcd])$/i.test(n));
  if(!edges||!adjacent)return;
  const answer={
    zh:`先看四个侧面顶排两端的角块贴纸，${edges} 的四个侧面都是两端同色，${adjacent} 只有一个侧面两端同色。把这两种情况随机混练，每次随机转动顶层，先报名称再复原，认错时停下来逐面核对。`,
    en:`Compare the two top corners on each side face. They match on all four sides for ${edges} and on just one side for ${adjacent}. Mix the two cases with random top turns, name each one before solving, then check all four sides after a mistake.`,
  }[lang];
  return {answer,sources:[]};
}

// The cursor and the action are independent. Naming a target moves the
// cursor, explaining it never replays a previous navigation operation.
export function recognitionCursor(rows:readonly string[]):AssistantAnswer|undefined{
  if(!rows.length || !identification.test(rows[0]) || !destination.test(rows[0]))return;
  if(rows.length===1 && (!/顶层(?:方向|定向|朝向|排列|置换|位置)的?(?:识别|辨认|辨识)/.test(rows[0]) ||
      /以外|除外|两种|另外|以及|还要|加上|顺便|同时|教程|课程|[，,]再/.test(rows[0])))return;
  const seen:string[]=[];
  let current:string|undefined;
  for(const line of rows){
    if(reset.test(line)||/公式|手顺|比较|区别|两个|全部|第三|同时|不要.{0,4}(OLL|PLL)|不是|别的训练/i.test(line))return;
    const names=line.replace(/顶层(?:方向|定向|朝向)(?=的?(?:识别|辨认|辨识))/g,'OLL')
      .replace(/顶层(?:排列|置换|位置)(?=的?(?:识别|辨认|辨识))/g,'PLL').toUpperCase().match(/\b(?:OLL|PLL)\b/g)??[];
    if(names.length>1 || !names.length && !reference.test(line))return;
    if(names.length){
      current=names[0]!;
      if(!seen.includes(current))seen.push(current);
    }else if(/开头|最初|开始|第[一1]|前者|前一项|先[选挑]/.test(line))current=seen[0];
    else if(/后[选挑]/.test(line) && seen.length===2)current=seen[1];
    else if(/第[二2]|后者|后一项/.test(line))current=seen[1];
    else if(/另[一外]|另个/.test(line))current=seen.find(x=>x!==current);
    if(!current)return;
  }
  const operation=rows.at(-1)!.replace(/(?:不|别|不要|不用)(?:再|自动)?(?:跳转?|打开|进去)/g,'');
  if(destination.test(operation) || /识别(?:训练|练习)?页/.test(operation)){
    if(/不(?:要|必)?(?:发|给)|不需要|不是|别发|不跳转.{0,4}也不/.test(operation))return;
    if(/不要|不用|(?<!识)别|不想|拒绝|第三方|外站|取消|同时|并且|顺便/.test(operation))return;
    const link=recognitionLink(current+'识别入口','zh');
    if(link && /打开|跳转|进去/.test(operation) && !/链接|地址|网址/.test(operation))return {...link,navigation:'open' as const};
    return link;
  }
  if(explanation.test(operation))return {answer:current==='OLL'
    ?'OLL（Orientation of the Last Layer）指顶层定向，让顶面朝上的贴纸同色。'
    :'PLL（Permutation of the Last Layer）指顶层排列，保持定向不变，把顶层角块和棱块换到正确位置。',sources:[]};
}

const external=/实时|新闻|来源|搜[索一下]|查[询一下]|最新(?!的?(?:计算|减法|差值|结果|间隔|时长|合计|数据组|版本的文稿))|网页|项目页|站内|入口|链接|地址|打开.{0,8}(页面|功能|软件)|视频教程|图表|上传|\bWCA\b|规则|判罚|排名|世界纪录|战队|我的成绩|个人成绩|提醒我|公式库|代码|编程|按键|绑定|设置|图中|图片|截图|文件|导出|成绩单/i;
const curriculum=/\b(?:CFOP|F2L|OLL|PLL)\b|十字棱|底棱|白十字|底角|中棱/i;
const notation=/\b[URFDLB](?:2|')?(?![a-z])/;
const movement=/转动|转向|方向|往哪|往那|往左|往右|背面|顶面|正面|逆时针|顺时针|底面|角度|半圈|视角|转多少|符号/;
const causal=/能说|归给|归因|归功|断言|因果|导致|能说明|能证明|可推出|能推出|必然|就一定|只要.+就|只有.+才|能保证/;
const constraints=/预算|折扣|运费|配送费|送货费|单价|每件|优惠|九折/;
const editing=/改|换|调整|推迟|变更|延后|往后|提前|以后|之前|恢复|保持|保留|沿用|回到|交换|相反|补充|刚才|前面|后面|要求|上次|原来|时间|地点|场地|送|收|改|迟到|不变|目前|重算|翻译|译回|稿|时态|中文|英文|重发|改动|最初/;

// Only accept bounded closed tasks with a continuing subject. A tool,
// explicit switch or ambiguous new task belongs to the normal planner.
// A premise supplied by the user can be replaced in a later hypothetical.
// Keep source requests, official regulations and unrelated new topics external.
export function localImplication(rows:readonly string[]){
  // A modal question requests a test of sufficiency. It cannot supply
  // the very implication that would settle it.
  if(/(?:有没有可能|是否|是不是|难道|能否|可否|会不会)(?:真的|仅仅)?只要/.test(rows[0]??'') &&
     !/规则|已知|假定|前提|规定/.test(rows[0]??''))return false;
  if(!rows.length || rows.length>8 || !/只有.{1,32}才|只要.{1,32}就|如果.{1,32}那么|[“「"]凡[^，。？！]{1,25}(?:都|皆|均)[^，。？！]{1,25}[”」"]/.test(rows[0]))return false;
  return rows.every(q=>q.length<=155 && !reset.test(q) &&
    !external.test(q.replace(/(?:[这那]条)?[新旧原]?规则|文件(?=只有|只要)/g,'')) &&
    !/官方|比赛|条款|法规|查阅|依据哪|引用|法律|制度|网站|附件|下载|保存|魔方|裁判|报名|软件|产品|本站|账号|计时器|用户协议/.test(q) &&
    /推出|推断|确认|证明|意味着|说明|代表|可知|断定|如果|假设|必要|充分|成立|一定|必然|反例|是否|倒推|已知|结论|能.{1,12}吗/.test(q));
}

export function branchPlan(rows:readonly string[],thread=semanticThread(rows)){
  const implication=localImplication(rows);
  // A controlled variable is not a request for an application setting.
  const experiment=/比较|实验|对比/.test(rows[0]??'') && /归给|归因|变量|造成/.test(rows[0]) &&
    rows.slice(1).every(q=>/只说|统一|假设|如果|要是|若|控制|代表|试验|实验/.test(q) && !/系统|页面|软件|应用|怎么设置/.test(q));
  if(!rows.length || rows.length>8 || rows.some(x=>!x || x.length>155 || reset.test(x)||!implication && external.test(experiment?x.replace(/统一.{0,6}设置/,''):
    /译成|翻译|翻成/.test(rows[0])?x.replace(/(?:根据|按|依照)最新版(?:本|译文)?/g,''):x)))return;
  const root=rows[0],question=rows.at(-1)!;
  const all=rows.join(' ');
  const turns=rows.slice(1);
  let state:object|undefined;
  let scalar:string|undefined;
  let policy:string;
  const timing=/公式/.test(root)&&/步数/.test(root)&&/快|慢|速度|用时/.test(root)&&
    !/数学|迭代|代码|复杂度|编程|计算机|程序|物理|算式/.test(all);
  const subject=timing?'这里的公式是魔方转动序列。区分步数与实际执行用时，结合指法衔接、换手或熟练度解释。':/魔方|三阶|二阶|速拧|换手|底棱|顶层|角块|棱块|十字棱|CFOP|F2L|PLL|OLL/.test(root)?'语境为魔方，保持领域，不引入其他场景。':'';
  const projection=quantityProjection(rows)??(turns.length ? orderState(rows)??weekdayInterval([...rows])??usageProjection([...rows]) : undefined);
  const split=reimbursement(rows);
  const mean=groupedMean(rows);
  const margin=marginState(rows);
  const travel=departureState(rows),arrival=arrivalState(rows);
  const sample=positionalSample(rows);
  const pair=measuredPair(rows),series=attemptSeries(rows),draw=drawState(rows);
  const simple=!/过程|步骤|为什么|解释|详细|列式|原因|只给|只报|只写|仅|分别|逐|同时|是否|对吗|对不对|除了|还要|并且|如果不是/.test(question);
  const revision=/邀请|招募|公告|通知|提醒/.test(root) && /写|拟|改成/.test(root) &&
    !/表格|多版|长文|文章|详细|分段|字以|营销|代码/.test(all) &&
    turns.every(q=>/换|变|改|推后|重发|一版|调整|翻译|英文|中文|口吻|语气|最后定为|现在定|更新|之前的消息|缩成/.test(q));
  const classification=turns.length && /区分|区别|各自|分别/.test(root) &&
    (root.match(/\b[A-Z][A-Z0-9]{1,8}\b/g)??[]).length===2 &&
    /归|分类|哪一类|算哪|属于/.test(all) && /归|哪|呢|算|如果/.test(question);
  if(projection){
    state=projection.state;
    scalar=projection.value;
    policy='核对最终查询维度和最新版本。'+('dayOffset' in state?'按起点分钟数加时长，全天为 1440 分钟。':
      'offset' in state?'含首日的末日偏移为天数减一，offset 是末日之后的天数。':
      'view' in state && 'unit' in state?'按所选范围汇总并保留单位。':'名次看排序，行号看原表。');
  }else if(split){
    state=split;
    scalar=String(split.transfer);
    policy='仅核对其他人应转给垫付者的合计金额，不含垫付者本人的份额。';
  }else if(mean){
    state=mean;
    if(/(?:只|直接)(?:给|报|写)(?:出)?(?:数字|数值|结果)/.test(question) && !/理由|过程|解释|分别|单位/.test(question) &&
       Number.isSafeInteger(Math.round(mean.mean*100)) && Math.abs(mean.mean-Number(mean.mean.toFixed(2)))<1e-10)scalar=String(Number(mean.mean.toFixed(2)));
    if(!scalar && /等权|简单平均|按人数加权/.test(question) && /多少|结果|新的平均/.test(question) &&
       !/只|仅|为何|过程|原因|列式|计算方法|为什么|差|比较|变化|分别|哪|解释|保留|小数|单位|中位|[％%]/.test(question) &&
       /秒/.test(root) && !/分钟|毫秒|小时/.test(all) && Number.isSafeInteger(mean.mean))
      scalar='当前平均为 '+mean.mean+' 秒。';
    policy='按当前权重计算，组均值等权时不乘人数，按人加权时各组权重为人数。只使用最新组均值。只有计算前后结果相同才可说仍是原值。';
  }else if(pair){
    if(!checkedPair(pair))return;
    state=pair;
    if(simple){
      const {subtraction:sub,faster,gapMs}=pair;
      if(sub && /减|相反|反过来|差值|方向|换行|书写|左右对调|符号/.test(question) && !/毫秒|几分|多快|谁|哪位/.test(question)){
        // Preserve the signed expression in one unit. The verifier checks
        // the operands, rather than reversing an already signed difference.
        state={milliseconds:pair.milliseconds,minuend:sub.left,subtrahend:sub.right};
        const fixed=sub.seconds.toFixed(gapMs%10?3:2);
        const signed=(sub.seconds>0?'+':'')+fixed;
        const order=/先(?:列|写|放)?([甲乙丙丁AB])[,，]?后(?:列|写|放)?([甲乙丙丁AB])/.exec(question);
        if(order && (order[1]===order[2] || !order.slice(1).every(n=>n in pair.milliseconds)))return;
        const display=order?order.slice(1).map(n=>n+' '+pair.milliseconds[n]/1000+' 秒').join('，')+'。':'';
        scalar=/只(?:要|给|报|写)(?:出)?(?:带)?(?:正负|符号|和|的|数值|数字)+[。?？]?$/.test(question)?signed
          :display+sub.left+' − '+sub.right+' = '+signed+' 秒。';
      }else if(/谁快|谁更快|哪位|领先/.test(question) && !/方向|减|算式/.test(question)){
        scalar=gapMs?faster+'快 '+(/毫秒/.test(question)?gapMs+' 毫秒。':gapMs/1000+' 秒。'):'两者用时相同。';
      }
    }
    policy=scalar && 'minuend' in state
      ? '核对指定方向，行序不改变减法。用 (milliseconds[minuend] - milliseconds[subtrahend]) / 1000 核对秒数，方向已经更新一次。'
      : '只按最终数值比较，时长较小者快。gapMs 是正差的毫秒数，subtraction 是指定算式，有符号、单位秒。改变展示顺序不改变减数。';
  }else if(series){
    if(!checkedMean(series))return;
    state=series;
    if(simple && (rows.length===1 ? /(?:平均(?:值|成绩)?(?:是|为)?(?:多少|几秒)|求(?:平均|Ao5)|算(?:平均|Ao5))[？?。]?$/i.test(question) &&
       !/和单次|和最快|几把|哪些|又|再求|次要|哪个|顺便|为何|如何|平均.{1,12}平均/.test(question) :
       !/普通|算术|最好|单次|差值|相差|比较|变化|还剩几|哪几|如何|几把|单位|毫秒/.test(question)) &&
       /平均|重算|再算|算一次/.test(question)){
      scalar=series.trimmedSeconds==='DNF'?'平均为 DNF。去掉最快和最慢各一把后，剩余成绩中仍有 DNF。'
        :'去头尾平均为 '+series.trimmedSeconds+' 秒。';
    }
    if(simple && /(?:中间|计入|参与|保留).{0,5}(?:三|3)(?:把|次|个)|(?:三|3)(?:把|次)(?:计入|参与|保留)的?(?:用时|时间|成绩)/.test(question) &&
       !/第[二三四234].{0,4}至|按时间|按把序|排序|平均值|分别第/.test(question))
      scalar='计入平均的三次为 '+series.counted.join('、')+' 秒。';
    if(simple && /平均.{0,6}(?:变化|改变|变吗)/.test(question) && !/多少|几秒|原因/.test(question) && series.beforeMean!==undefined)
      scalar=(series.beforeMean===series.trimmedSeconds?'没有变化，仍为 ' : '有变化，从 '+series.beforeMean+' 变成 ')+series.trimmedSeconds+
        (series.trimmedSeconds==='DNF'?'。':' 秒。');
    if(series.trimmedSeconds==='DNF' && /平均.{0,6}有效/.test(question) && !/为何|怎么|分别|还有哪些/.test(question))
      scalar='平均无效，记为 DNF。五次只去掉一个最差成绩，计入平均的三次中仍有 DNF。';
    policy='按最终序列作答。去头尾用 trimmedSeconds，普通平均用 arithmeticMean，最好单次用 bestSeconds。DNF 作为最差值参与去尾，剩余仍有 DNF 就不产生有效平均。';
  }else if(draw){
    state=draw;
    scalar=draw.fraction;
    policy='left 和 total 是当前抽样前的有效数量。已移除的物品只扣除一次，放回后恢复原数量。单次等可能抽取按目标数量除以总数，给出最简分数。';
  }else if(arrival){
    state=arrival;
    if(simple)scalar='预计 '+arrival.arrival+' 到达。';
    policy='从已确定的出发时刻加上路程用时得到到达时刻，出发调整已计入。';
  }else if(travel && turns.every(line=>/时间|时刻|提前|迟|行程|路|集合|出发|预约|分钟|几点/.test(line))){
    state=travel;
    if(simple && !/怎么计算|几分钟|提前多少|要不要|可不可以|到达时间|最早|中途/.test(question)){
      scalar=/只|仅/.test(question)?travel.latestDeparture:'最晚 '+travel.latestDeparture+' 出发。';
    }
    policy='按最新时刻倒推，路程和提前量各减一次。只报时刻时用24小时制。';
  }else if(sample && turns.length){
    // This is supporting evidence for prose. A numeric projection must
    // reach the typed statistics executor, never a generative branch.
    if(/(?:只|仅)(?:给|要|报|写|输出|返回)(?:出)?(?:纯)?(?:数字|数值)/.test(question))return;
    state=sample;
    policy='按计算结果回答。值的位置修正只影响该次。解释时检查修改前后排序，不得把被替换的数误称为最大或最小。';
  }else if(margin){
    state=margin;
    policy='使用已核算的余量，正数表示富余，负数表示缺口。到站时间加换乘时长等于就绪时刻。可用余额扣除所需数量后再与留底比较。';
    if(margin.balanceUnit!==undefined){
      scalar=/(?:只|仅)(?:写|给|报|要|输出)(?:纯)?数字/.test(question)?String(margin.stock):'剩余 '+margin.stock+' '+margin.balanceUnit+'。';
    }else if(/(?:只|仅)(?:写|给|报|要|输出)(?:纯)?数字/.test(question) && /比.{0,9}多|富余|差多少|差几|缺几/.test(question) && !/至少需要|最多能|能不能|是否/.test(question)){
      scalar=String(Math.abs(margin.marginMinutes??margin.margin));
    }else if(margin.margin!==undefined && /比(?:新|当前)?留底多(?:多少|几)/.test(question) &&
      !/原来|原先|之前|最大|最多|为何|过程|理由|需要增加/.test(question)){
      scalar='现有 '+margin.stock+'，取走 '+margin.demand+' 后剩 '+margin.after+'，'+
        (margin.margin<0?'离留底还差 '+(-margin.margin):margin.margin===0?'刚好达到留底':'比留底多 '+margin.margin)+'。';
    }else if(margin.margin!==undefined && /够|全给|够分|缺多少|多多少/.test(question) &&
      !/最多|分别|多少人|怎么|为什么|过程|列式|还能借|只(?:给|报|答|写)|还是/.test(question)){
      scalar='现有 '+margin.stock+'，扣除 '+margin.demand+' 后剩 '+margin.after+'。需要预留 '+margin.reserve+
        (margin.margin<0?'，不够，还差 '+(-margin.margin):margin.margin===0?'，刚好足够':'，足够，富余 '+margin.margin)+'。';
    }else if(margin.marginMinutes!==undefined && /赶得上|来得及|富余|还剩|赶上|接上|空出|距离发车/.test(question) &&
      !/如果还|最晚|至少|再早|几点到|只[给要报答写]|仅|怎么|过程|解释/.test(question)){
      const m=margin.marginMinutes;
      scalar=(m>=0?'赶得上。':'赶不上。')+'到站时间是 '+margin.arrival+'，换乘 '+margin.transferMinutes+' 分钟后是 '+
        margin.ready+'，'+(m===0?'正好到发车时间。':'比 '+margin.deadline+(m>0?' 早':' 晚')+Math.abs(m)+' 分钟。');
    }
  }else if(implication){
    scalar=replacementRule(rows);
    policy='用满足前提的反例检验。一个系统能在 A 时自动产生 B，不能排除其他方式产生 B；已 B 不代表 A。先重建当前的单向规则。只有 A 才 B 表示 B 推出 A，一旦 A 就 B 或只要 A 就 B 表示 A 推出 B。新规则取代旧规则后不能混用。“能做”只表示可行，不等于实际发生。允许逆否，不可肯定后件或否定前件。每轮假设只用于该问。区分“能否推断”和“能否做”。若问有无资格，缺少必要条件就直接回答不能做，不要说无法确定。首句与理由必须一致。';
  }else if(/功劳|归因|原因|导致|影响/.test(root) && /比较|相比|对照/.test(all) &&
     /选|挑|标准|可比|基准|漏洞/.test(question) && /影响|同时|期间|其他因素|另外/.test(all)){
    policy='辨别要评估的干预与同期变化。对照组应只缺少目标干预，同期外部变化的影响尽可能与实验组相当，或做相应调整。不能声称未观察的条件成立。';
  }else if(/比较|对比|实验/.test(root) && /变量|干扰|控制|影响|差异/.test(all) &&
    /(?:一个|一项|一种).{0,12}(?:条件|因素|变量)/.test(question) && /保持|控制|统一|固定/.test(question)){
    policy='只给一个可直接控制、尚未统一的独立变量及具体控制方法，不举并列例子，不使用笼统的复合条件。';
  }else if(experiment){
    policy='比较实验中，记录各个条件及最近一次修改。已统一的条件不再列为差异。只要变量名称时只列当前未控制的变量，不复述上一次的答案。区分混杂因素与样本代表性。';
  }else if(turns.length>=2 && /区分|区别|各自|分别/.test(root) &&
     /^(?:前|后)(?:一|1)?(?:种|者|项|类)/.test(question) &&
     /词卡|全称|翻译|英文|中文|缩写|含义/.test(question) &&
     (root.match(/\b[A-Z][A-Z0-9]{1,8}\b/g)??[]).length===2 &&
     turns.slice(0,-1).every(q=>/归|类别|分类|哪一类|算哪|属于|如果/.test(q))){
    state={selectedExample:turns.at(question.startsWith('后')?-2:-3)};
    policy='前后按用户给出案例的顺序确定。先按 selectedExample 所述情况判断对应的类别，再按要求输出该项内容。';
  }else if(classification){
    policy='分类时必须给出对应的原始类别名称，说明依据。条件反转时重新在原候选集内选择。仅排除上一项不构成回答。';
  }else if(revision && (/不承诺|不保证|未确定|尚未|可能|不确定/.test(root) || turns.length>0 && /英文|中文|翻译|译成|口吻|语气/.test(all)) &&
      !/可以|知道吗|能否|能认为|能确定|断言|推断|推出|断定|依据|根据/.test(question)){
    const relevant=rows.map(x=>x.replace(/还是(?:一行|一句|一段)/g,'').replace(/推后(?=.{1,4}分钟)/g,'推迟'));
    const time=currentClock({source:root,changes:relevant.slice(1,-1),question:relevant.at(-1)!});
    const doc=documentBindings(rows);
    const audience=/(?:请|通知|提醒|给|向|[，,])([一-龥]{1,6}(?:班|队|组|社团|同学|成员|志愿者))(?=带|参加|注意|[，,。]|$)/.exec(root)?.[1];
    // Carry the purpose independently of mutable logistical details.
    // Preserve the difference between unavailable and never promised.
    const subject=root.match(/[\u4e00-\u9fff]{1,6}(?:体验|分享|讲座|交流|比赛|排练|培训|读书会|试音|演出|招募|值班)(?=邀请|通知|公告|活动|提醒|[，。、,]|$)/)?.[0];
    const sourceClauses=root.split(/[，,。；;]/).filter(s=>/不承诺|不保证|可能|尚未|待定|暂定|试音/.test(s));
    state={time,weekday:doc.weekday,language:doc.language,audience,subject,sourceClauses};
    policy='交付一份独立可读的完整成稿，保留活动名，即使只要求一句。仅修改指定字段。sourceClauses 中未修订的限制与事实必须保留。未承诺不能写成明确不提供。场地确认不代表活动确定。时间使用最终钟点，不能只写推迟多久。保留组织、受众、活动和用途，不能擅自引入选拔或竞赛语义。活动翻译保留原用途，未写选拔的设备或声音检查用 sound check，不许引入 audition 或 tryout。只输出最终修订稿。保留活动性质、星期、具体时段、地点和携带要求，按事件顺序修改。物品及数量须准确，翻译时不能更换物品种类。不可擅自引入夜场等新设定。最后要求一句时用单个完整句，不加标题或前言。';
  }else if(/公告|告示|通知|简章|启事/.test(root) && /能否|能认为|据此|断定|推断|推出|断言|依据|根据/.test(all) &&
      turns.every(q=>/根据|说明|当天|条件|能|据此|范围|公告|是否|确认|断定|推断|还|如果|补充/.test(q))){
    policy='阅读推断，按原文和后续补充的最新有效条件判断。明确写出事件、范围和日期，不要用孤立的“能/不能”回答。判断受影响时肯定即受影响，恢复之日起不再暂停。若范围有多种解释，写清属于哪一范围、排除哪一范围。未提及的服务不推测。';
  }else if(/均值|平均|方差/.test(root) && /稳定|波动|离散/.test(all) && turns.every(x=>/成绩|稳定|比较|波动|均值|方差|差距|指标|更稳|用时|最好/.test(x))){
    policy='区分集中趋势与离散程度。按问题要求给定数量的指标，说明相同单位下数值的方向与含义。不能凭部分统计量断言所有原始值相等。';
  }else if(/样本|抽样|估计全|推及全|调查/.test(root) && /偏[差误]|代表性|抽样/.test(root) &&
      turns.every(q=>/人数|数量|样本|调查|访问|人|偏|断言|抽样|估计|代表性|解决|问卷/.test(q))){
    policy='先直接给结论和必要理由，区分抽样框、实际样本和目标总体。指出谁的入样概率不同，避免给未观察的人群编造行为或相关性。扩大原样本不能排除选择偏差，偏差方向需要组间数据，不得假定某人群必然缺席或构成样本多数。只按当前要求作答。';
  }else if(/声|敲击/.test(root) && /传播|声速/.test(root) &&
      !/录音|音乐|噪声|分贝|音频/.test(all) && turns.every(q=>/传播|声音|声速|回声|路径|到达/.test(q))){
    if(/铁轨|钢轨/.test(root) && !/真空|隔音|排除|不考虑|水中|只经过|只沿/.test(all))
      state={typicalPaths:['沿钢轨传播的纵波','空气中的直达声']};
    policy='后续省略路径名称时沿用原场景。在通常条件下说明具体哪条先到及依据。比较每条路径用时需用距离除以该介质声速，多段相加。不能假设不同介质中声速相同。固体钢中纵波远快于空气声波；有两次到达不等于发生反射。不给无关数值。';
  }else if(/质量|重量/.test(root) && /密闭|封闭|密封/.test(root) && /蒸发|融化|化成|熔化|凝结/.test(all) &&
      turns.every(q=>/水|物质|质量|总重|称|瓶|密封|守恒|逸出/.test(q)) && !/核反应|化学|相对论|浮力|误差|压力|加压/.test(all)){
    policy='按当前称量范围判断质量。封闭系统与外界无物质交换，但允许能量交换，不能称为孤立系统。相变不改变物质总质量。开口后如有物质逸出，称量范围内质量减少，把逸出部分一起计入则总质量不变。简短回答最后一个问题。';
  }else if(/为什么|为何|原因|原理|一定|可能/.test(root) && /水珠|结露|冷凝|起雾|湿了/.test(root) &&
      /冷|冰|凉|温度/.test(root) && turns.every(q=>/湿度|瓶|水|温度|空气|凝结|解释/.test(q))){
    policy='按当前条件解释相变。区分水汽来源、表面温度和露点。情境改变时重新核对每种解释的必要条件。若瓶内无水就不能解释成漏水，外界水汽遇冷凝结仍可能发生。指代可能涉及不同解释时，分别点名每种解释是否成立，不单说是或否。只说明所问现象与必要机制，未提供温湿度时使用条件句，不要扩展其他问题。';
  }else if(/蒸发|湿度|吹风|风速|风一吹/.test(root) && /原因|为什么|为何|原理/.test(root) &&
      turns.every(q=>/温度|气温|水|蒸发|风|湿度|控制|条件|热量/.test(q))){
    policy='按当前固定条件解释传热或传质。先答比较方向，再说明物理机制。体感改变不表示气温一定改变。若只问控制条件，严格按要求的项数逐一列出独立变量。';
  }else if(/电流|安培/.test(root) && /伏/.test(root) && /功率|瓦/.test(root) &&
      turns.every(q=>/运行|功率|电压|电流|耗电|瓦时/.test(q)) && !/交流|相位|电阻|电费|效率|峰值/.test(all)){
    policy='按恒定输入计算。分别维护电压、电流和运行时间。减半只影响指定量。电压乘最新电流得到瓦数，再乘最新小时数得瓦时，除以一千才是千瓦时。仅换单位时保留全部已修改的参数，不能恢复初值。';
  }else if(/相对|同向|反向/.test(root) && /匀速|速度/.test(root) &&
      /相对|方向|朝哪|从.+看|多走/.test(question) && !/加速度|变速|过程|碰撞/.test(all)){
    policy='以观察者所在物体为参照，目标相对速度为目标速度减观察者速度，沿用当前方向。只回答本轮所问的量和方向，不再回答前面的是非题。';
  }else if(/温度|热量|导热|更凉|更烫|摸起来/.test(root) && /为什么|原理|解释|原因|是因为|一定|能否|能不能/.test(root) &&
      turns.every(q=>/测量|验证|温度|触感|感觉|导热|热量|凉|烫|手|皮肤/.test(q))){
    policy='区分观测、机制和条件。热量从温度高处传向低处。三者完全同温时没有净热流，不能再归因于导热或传热快慢。泛问触觉时说皮肤和物体间热交换的方向和快慢，不能假定热量只传给手。同温不同材料，手更冷时导热较快者通常感觉较暖，不假定温差或感受差距如何变化。触觉取决于与皮肤的热交换，未测量时温度相同只能是热平衡假设。要求实验时采用同一接触探头依次测量，避免反光面直接红外测温，等读数稳定，误差内接近不代表严格相等。不要添加未要求的步骤。';
  }else if(/(?:每|一)(?:辆|组|班|排|箱|桌|间)/.test(root) && /至少|最少|最多/.test(root) &&
      /能坐|座位|容量|可容纳|能装|最多装/.test(root) && turns.every(q=>/预留|请假|取消|人数|占座|留出|留在|另运|留位|数量|缺席|调整|改成|余量/.test(q))){
    policy='每组预留从原容量扣除，留在原地不运送的物品从需求扣除。分别维护可用容量和实际需求的最新值。取消预留只恢复容量，不能撤销人员变更。最少组数向上取整，剩余可容纳数量等于组数乘以每组可用容量减去实际需求。要求沿用上一问时保留全部所求量。';
  }else if(/元|单价|票价/.test(root) && /满.{1,8}减|优惠券|满减/.test(all) && turns.length &&
     turns.every(q=>/价|钱|付|费|减|门槛|满|优惠|免|折扣|数量|改|保留/.test(q))){
    const totals=admissionTotals(rows);
    if(totals){
      state=totals;
      if(totals.shortfall && /差|还欠/.test(question) && !/过程|列式|总价|实付|只|仅|为什么/.test(question))
        scalar='不能使用。优惠前共 '+totals.subtotal+' 元，距离 '+totals.threshold+' 元还差 '+totals.shortfall+' 元。';
      if(/实付|实际扣款/.test(question) && /只(?:要|给|报)数字/.test(question))scalar=String(totals.payable);
    }
    policy='重建各类计费数量，免单者不计入金额。按折前实际应付金额判断最新优惠门槛，未达到时回答不能使用及还差多少钱；达标后才扣一次优惠额。取消优惠后恢复原价。平摊后若一人垫付，其他人的合计转账是总额减去垫付者自己那一份。按当前问题要求输出。';
  }else if(thread?.kind==='compute' && turns.length && /[0-9]/.test(root) &&
      !/公式|动作|转法|记号|训练|时长分配|求逆|练习|计划|提醒|写作|翻译|手顺|教程|DNF|窗口|打乱|排名|表格|草稿|报价单|平均|概率|优惠|比赛|折扣|正负号|净差|[a-z]/i.test(all) &&
      /余额|剩余|还剩|借|归还|扣除|库存|至少|余量|富余|换乘|到站|出发|到达|行程|路程/.test(all)){
    state={edits:thread.roles};
    policy=thread.policy+'重算每轮有效余额。先执行收支或时长更新，再与保留量或截止时刻比较。更正替换对应字段，后续仍保留未改的需求量，不能把假设支出提前扣除。跨日统一用分钟。多问要答结论及差额；只要数字时只输出数值。';
  }else if((curriculum.test(root)||/魔方|三阶|十字/.test(root)) && /自查|过关|验收|判[断别]|合格|拼对|配对|放对|达标|错位/.test(question) &&
      /十字|F2L|角棱/.test(all) && !/链接|教程|公式|步骤|列出|计算|录像|求解|还原法/.test(question)){
    const orientation=/(?:白|黄|红|橙|蓝|绿)(?:色)?(?:面|中心|面中心)?(?:放在|朝|在|放)(?:上|下|左|右|前|后)/g;
    const anchors=all.match(orientation);
    if(anchors?.length===1)state={orientation:anchors[0]};
    policy=stageCheckPolicy;
  }else if(curriculum.test(root) && /办法|建议|具体|阶段|之间|各做|动作|计时|间隔|测量|怎么量|练法|为什么|对齐|拼对|侧色/.test(root) &&
      !/公式|手顺|算法|怎么去|教程|识别训练|给我.*训练|网站|计时器|成绩记录|跳转|报名|求解/.test(all.replace(/(?:不用|不要|别|无需)(?:给|写|列|发)?公式/g,'')) &&
      turns.every(x=>curriculum.test(x)||/这|那|步|组|前者|后者|配|棱|角|十字|位置|方向|认全|观察|动手|转|次|练|时间|秒|间隔|停顿|瓶颈|自检|验收/.test(x))){
    policy='三阶教学。验收标准只针对当前完成状态，不额外规定次数和速度。观察是第一转前，可拿起查看，不能预设目标块所在层；定位练习在第一转前从全魔方各层指出目标块，逐个核对两色后记成功率，合并批次先把失败数换算成成功数再相加。单次或多次成功不保证以后。时间读早要加回，读晚要扣除。十字的目标色与同色中心同面，每条棱的另一色对相邻侧面中心。沿用用户拿法，整体朝上或朝下均不影响是否完成，不指定必须朝下，F2L 逐对匹配底层角块与中层棱块并插入，OLL 定向，PLL 排列。块的目标位置不等于它当前所在位置。练习给实际动作和可检验标准。测量相邻阶段空档用前段最后动作结束到下段首个实际转动开始的时间差，视频不能据以确定心理识别开始时间，单个间隔不能判定原因。';
  }else if(notation.test(root) && movement.test(root) && !/周期|验证|动画|公式|打乱|模拟器|复原步骤|阶|宽转/.test(all) &&
     turns.every(x=>movement.test(x)||notation.test(x)||/还原态|几度|哪边看|视线|转几次|连续|重复/.test(x))){
    const axis=axisState(rows);
    if(!axis)return;
    state=axis;
    if(simple && !/解释|为何|为什么|过程|步骤|几次|几度|角度|多少度|夹角|并且|同时|区别|是不是|是否|吗/.test(question)){
      if(/方向|视角|顺时针|往哪/.test(question)){
        scalar=(axis.observer==='正对该面'?'正对'+axis.face:'从'+axis.face+'的对面')+'看，'+(axis.apparent==='半圈'?'顺时针或逆时针转半圈（180°）都可以':axis.apparent)+'。';
      }else if(/等价|简写|合并|化简/.test(question))scalar=axis.net;
    }
    policy="用 active 中的 face、apparent 回答方向，用 net 回答已执行动作的合成。面转以正对该面为准，无撇号顺时针，' 逆时针，2 为180度。从相反侧看视觉方向反转，物理动作不变。每次只展开本轮指明的动作次数。同面按四分之一圈累加模4。";
  }else if(/译成|翻译|翻成/.test(root) && deadlineBoundary([...rows])!==undefined &&
      /算迟|迟到|符合|按时|逾期|来得及/.test(question) && !/翻译|英文|译成|解释原文/.test(question)){
    policy='按最近一次修订的真实时间和边界判断，日期改动不改变是否接受整点。直接回答是否符合并给出有效截止时刻。';
  }else if(/(?:译成|翻译|译为).{0,8}英[语文]/.test(root) && /[“「"]/.test(root) &&
      turns.length && turns.every(q=>/条件|换成|改成|加上|补上|推迟|提前|译文/.test(q)) &&
      /(?:点|:\d{2})(?:以后|之后|以前|之前)|不晚于|最迟/.test(all) &&
      !/对照|对比|意思|含义|解释|两版|是否|可以吗|中文|角色/.test(all)){
    policy='只输出更新后的英文译文。保留日期、地点和原文参与者。取最后一次修订后的边界，严格晚于用 after，严格早于用 before，不晚于用 by。';
  }else if(/(?:翻译|译成|翻成|译为).{0,8}英[语文]/.test(root) && /点|[:：]\d{2}/.test(all) &&
      turns.length && turns.every(q=>/交|截止|时间|改|换|提前|推迟|延期|日期|界线|放宽|收紧|反过来|重译|译文/.test(q)) && !/是否|解释|两个版本|对比|区别|算迟|迟到|中文/.test(question)){
    policy='只给更新后的英语译文。保留原动作、物品和有效日期。先应用否定或反转要求确定当前义务，区分禁止提前和必须提前，最后按最新要求确定是否包含边界。允许整点时用 by 表示最迟，严格早于用 before。星期按变化顺延，不自行补全具体年月日。';
  }else if(/(?:翻译|译成|译为|通知|通告|公告|消息)/.test(root) && turns.every(x=>editing.test(x)||/属于|谁的|告诉我|别的|重写|语言/.test(x)) &&
    (/双方|长幼|角色|收件人|出借|借给|哥哥|姐姐|弟弟|妹妹/.test(all)||/(?:周|星期)[一二三四五六日天]/.test(root) && /往后|推迟|往前|延后|恢复/.test(all)) &&
    !/对照|分段|逐字|原文不动|多种|双语|两个版本|两版|表格|字以内/.test(all)){
    const doc=documentBindings(rows);
    state=doc;
    const roles=doc.roles;
    policy=(doc.language==='zh'?'用中文交付。':doc.language==='en'?'Deliver only the English sentence, respecting subject and object in active. ':'')+
      (roles?'当前施事为'+roles.actor+'，接收人为'+roles.recipient+'。角色调整已执行完毕，不能再次交换。翻译为英文时不能擅加第一人称，主动句以 '+roles.subject+' 开头。':'')+
      '按原文的角色和所有权翻译。原文无第一人称时不要加我或我的。交换双方时先交换角色再处理物主代词；日期、时态、语言修改不能还原角色。逐次移动星期。按最近指定的目标语言输出最终版本，不提修改过程。';
  }else if(constraints.test(root) && /\d+元/.test(root) && /多少|够|合计|总价/.test(root) &&
     turns.every(x=>constraints.test(x)||editing.test(x)||/合计|总计|多少|结算|应付/.test(x))){
    const balance=orderBalance(rows);
    if(!balance)return;
    state=balance;
    if(!/过程|解释|列式|怎么算|对比|为什么|分别|单价|明细|数字|多[少付]|省了/.test(question.replace(/(?:结算|剩|差|金额|应付)多少/g,''))){
      const money=balance.total+' 元';
      const delta=balance.balance>=0?'够，还剩 '+balance.balance+' 元':'不够，还差 '+(-balance.balance)+' 元';
      if(/只|直接/.test(question) && /应付|总价|结算/.test(question) && !/剩|差|够/.test(question))scalar=money;
      else if(/预算|还剩|够|差|剩多少/.test(question)||/预算|够/.test(root) && !/付|合计|总共|结算|总价|费用/.test(question))
        scalar='合计 '+money+'，预算'+delta+'。';
    }
    policy='按字段保留有效数量、单价、折扣适用对象、一次性费用和预算。比较某个初始字段只读该字段，不回滚别的条件。实际结算与余额分开计算。';
  }else if(turns.length && /平均|均分|平分/.test(all) &&
      /等分|分给|均分|平分|每人/.test(all) && /\d+、\d+|\d+[,，]\d+|\d+个|\d+人/.test(all) &&
      /整除|余数|整[个颗只件张]|至少|剩余|平均分/.test(all) && !/成绩|比赛|下单|预算|单价|价格|概率/.test(all)){
    policy='区分总份数、人数、每人份数、余数。人数变动不改变物品总数，要求补足时将总数向上取整到人数的倍数。后续引用上次分配时用补足的总数。只交付最终结果与所需依据，不展示草稿。';
  }else if(turns.length && /(?:说明|手册|简章|告示|通知|广告|条件|门槛|文章|资料)/.test(root) &&
     /超过|至少|未满|满[0-9]|不得|不超过|以内|以下|大于|小于|达到/.test(question) && !/法律|政策|法定|条例|条文|现实中|真实情况/.test(all)){
    policy='只按给定字面条件判断边界，不引入地区、机构或其他未提供的规定。区分恰好相等和严格不等。';
  }else if(turns.length && /(?:录像|视频|测量|计时|记录)/.test(root) && /秒|时间差/.test(root) &&
      /判断|能说|能确定|举证|证明|认定|原因|归因/.test(question)){
    policy='单个观测只说明所给数据，不能判定原因。区分测量事实和可能解释，不推测用户具体操作。';
  }else if(turns.length && /周[一二三四五六日天]|星期[一二三四五六日天]/.test(root) && /连续|持续|共计/.test(root) &&
      !/今天|本月|节假日|工作日|[0-9]月|周末除外/.test(all) && turns.every(q=>/日|天|期|周|缩短|延长/.test(q))){
    policy='按天数与星期循环推演，每次更新起点和持续天数后重新计算终点。若首日计入，末日偏移为天数减一，次日再加一天。';
  }else if((causal.test(root) || /[甲乙丙丁].{0,6}[甲乙丙丁].{0,6}(?:先到|后到|更早|更晚)/.test(root)) &&
     !/判定|比赛|规则|证件|资格|算法|法律|疾病|药品|合同/.test(all) &&
     (thread || turns.every(x=>causal.test(x)||/^(?:如果|即使|哪怕|要是|假如|即便)|甲|乙|丙|丁|条件|题设|确定|假设|期间|训练|情形|反推|正常|影响|实验|波动|统计量|标准差|平均/.test(x)))){
    policy='对假设的变化只说明推断是否改变及缺少的证据，不要评价任何人的水平、表现或趋势。区分观察与推断，不编造论据。若要求推荐一个指标，只给一个并说明解读方式。只按给定事实推断，明确能确定和不能确定的部分。按时间替换已修改的前提，不继承例子中的假设。“只有 A 才 B”中 A 是必要条件，B 推出 A。可直接用箭头说明推导方向，不要重复改写逻辑术语。区分必要与充分，串联可传递的关系。未给出的偏差、变量差异和未测量的影响只可说可能，不能断定有无、大小或来源。反例须满足全部条件。';
    if(/相关|关联|共变/.test(all))policy+='区分关联的存在、方向和因果。未明确正负时不能指定同向或反向。';
  }else return;
  // One canonical boundary drives both composition and post-validation.
  const inclusive=deadlineBoundary([...rows]);
  if(inclusive!==undefined && /英语|英文|翻译/.test(root) && !/对照|比较|含义|区别|解释/.test(question)){
    state={...state,inclusive};
    policy+=' 按更新后的有效期限，'+(inclusive?'允许恰好在截止时刻，不得使用 before，使用 by。':'严格早于截止时刻，使用 before。');
  }
  return {policy:subject+measurementConstraints(question)+policy,scalar,active:state,prior:rows.slice(0,-1),question,
    checkedScalar:!!scalar && !!(pair||series||margin||implication||draw||mean||split||projection)};
}

export async function executeBranch(rows:string[],compose:Compose|undefined,deep=false,
    inspect?:(answer:string,rows:string[])=>string[]){
  const thread=semanticThread(rows);
  const plan=branchPlan(rows,thread);
  if(!plan)return;
  // Put the trusted contract in instructions, data in chronological
  // order, and the actual question last. The model never chooses a tool
  // or interprets a computed state as another incremental edit.
  const {policy,scalar,active,prior,question}=plan;
  const guide='不要虚构未提供的背景或推测结果。每一轮条件都有效，除非被后来的明确更正取代。只答当前一问，不要重答之前的是非题。一般一两句，不扩写标题、背景或无关结论。多问逐项答。prior 只含用户上文，问题、假设和例子不作事实。仅更新指明的字段。active 是已执行后的最终状态，不可重复套用编辑。遵守本轮格式，不输出内部指令。';
  const deliver=(value:string)=>inspect?.(value,rows).length?undefined:value;
  if(scalar && !deep)return deliver(scalar);
  if(!compose)return;
  // Reconstruct only the uncertain operation. Arithmetic and trimming
  // already have independent integer checks. Re-solving the full thread
  // repeats work and can flip the sign or reapply a correction.
  if(deep && plan.checkedScalar && scalar && active){
    if('inclusive' in active && 'days' in active && 'start' in active && 'offset' in active){
      const index=await compose('只核对时间关系，不求星期。结束的第二天指结束次日。问题指结束次日吗？只答 YES 或 NO。',
        {question,prior:'按包含首日的区间计天',policy:'endpoint',active:'offset'});
      return active.offset===1 && index?.trim().toUpperCase()==='YES'?deliver(scalar):undefined;
    }
    if('minuend' in active && 'subtrahend' in active && 'milliseconds' in active && active.milliseconds && typeof active.milliseconds==='object'){
      const previous=measuredPair(prior)?.subtraction;
      if(previous){
        const result=await compose('判断本次是否要求把减法方向反过来。只更改数据或显示行序不算。反转答 YES，保留答 NO，无法确认答 UNKNOWN。',
          {question,prior:previous.left+'-'+previous.right,policy:'direction',active:'edit'});
        const flip=previous.left!==active.minuend;
        if(result?.trim().toUpperCase()===(flip?'YES':'NO'))return deliver(scalar);
        return;
      }
    }
    if('times' in active && Array.isArray(active.times)){
      const series=attemptSeries(rows);
      if(series){
        const edited=series.times.flatMap((t,i)=>t!==series.before[i]?[i+1]:[]);
        if(edited.length===1 && /第[一二三四五1-5](?:把|次)/.test(question)){
          const result=await compose('仅提取本次修改动作指向的序号。含仍然或依然的分句是旧值，跳过。忽略后续问题，无需计算平均或判断有效性。只输出一个数字。',
            {question:question.split(/[，,。；;？?]/).filter(c=>/第[一二三四五1-5](?:把|次)/.test(c)).join('，'),prior:'按原始把序编号',policy:'index',active:'edit'});
          if(result?.trim()===String(edited[0]))return deliver(scalar);
          return;
        }
      }
    }
  }
  const task=scalar?{...active,proposal:scalar}:active;
  const validate=plan.checkedScalar?'独立检查输入、单位、运算方向和所问范围。若 proposal 正确完整，只答 OK。若所问范围不同、条件不足或计算不一致，只答 REJECT。':
    scalar?'先独立核算 proposal，若完整正确只答 OK，否则直接写出纠正后的最终答复。':'';
  const instructions=plan.checkedScalar
    ? '只做一次独立核验，不写解答。prior 和 question 是题设，active 为更新后的状态。'+
      (active && 'minuend' in active?policy:'')+validate
    : guide+policy+samplingContract(rows)+revisionPolicy(rows)+validate;
  // A scalar display request is not a one-token reasoning contract.
  // Let the writer calculate the intermediate quantities first, then
  // project the display value only after checking the arithmetic.
  const numericOnly=!plan.checkedScalar && !scalar && rows.length>=3 &&
    /(?:只|仅)(?:给|报|输出|写|回)[^，。！？]{0,10}(?:数字|数值)[。！？]?$/.test(question) &&
    !/百分|比例|分数|小数|保留|取整|分别|时间|日期|时刻|编号|[<>]/.test(question) &&
    rows.filter(r=>/\d/.test(r)).length>=2;
  const draft=await compose(numericOnly
    ?'核对累计变化。每个变动只应用一次，修订门槛或计算方法时不撤销已经发生的变动。输出简短的算式和最终一行纯数字。'+revisionPolicy(rows)
    :instructions,{prior,active:task,question:numericOnly?
      question.replace(/(?:只|仅)(?:给|报|输出|写|回)([^，。！？]{0,10})(?:数字|数值)[。！？]?$/,'计算$1数值'):question,
      policy,resolvedInput:true});
  if(numericOnly && (!draft || unequalChain(draft) || !/(?:^|\n)-?\d+(?:\.\d+)?$/.test(draft.trim())))return;
  const raw=numericOnly?draft?.trim().split('\n').at(-1):draft;
  const answer=raw?.trim();
  if(!answer || !/≈|反例|不成立|不正确|错在/.test(answer) && unequalChain(answer) || /\[\[|^\s*[{[]|请提供.{0,10}(?:上文|上下文)/.test(answer) || inferenceIssues(thread,answer).length)return;
  if(scalar && /^OK[.!。]?$/i.test(answer))return deliver(scalar);
  // Never publish free-form corrections to independently calculated fields.
  if(plan.checkedScalar)return;
  if(/^(?:NEED_TOOLS|OK|REJECT|UNKNOWN)\b/i.test(answer))return;
  return deliver(answer);
}

export const stageCheckPolicy='只给可直接观察的验收标准，保留题设中的持方朝向。十字要目标色与同色中心同面，四条棱侧色各对中心，不强制目标色朝下。若只问十字则不涉及 F2L。F2L 检查角棱是否相邻配成同槽的一对，两种侧色分别对齐，入槽后两侧颜色对中心且底色朝底面。要求口诀则只写一句。';
