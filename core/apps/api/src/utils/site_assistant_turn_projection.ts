import type {AssistantMessage} from '@cuberoot/shared/site-assistant';
import {currentClock} from './site_assistant_revision_state.js';
import {deadlineBoundary} from './site_assistant_continuity.js';

// Immutable facts are projected from user events, never from intermediate
// answers. Ambiguous inputs go to the regular solver with the full journal.
// A source row never changes identity when a subsequent read asks for a
// different ordering. Replay only complete, adjacent, closed operations.
export function timedObservations(turns:readonly string[]){
  const rows=turns.slice(-8).map(t=>t.normalize('NFKC').replace(/\s/g,'')
    .replace(/(\d)秒、(?=\d)/g,'$1、'));
  let start=rows.length-1;
  while(start>=0 && !(/\d秒[,。]/.test(rows[start]) && /\d、\d/.test(rows[start])))start--;
  if(start<0)return;
  const log=rows.slice(start);
  if(log.some(t=>t.length>110 || /[<>%]+|DN[FS]|比赛|罚|官方|每把|扣|加|去掉|排除|只[要写给]|仅|不要|表格|说明|为什么|规则|如果|假设|假如|不算|不计|不改|撤回|另外|新问题|[+-]/i.test(t)))return;
  const seed=/^([一-龥,:]{0,28})(\d{1,5}(?:\.\d\d?)?(?:、\d{1,5}(?:\.\d\d?)?){1,19})秒[,。](.+)$/.exec(log[0]);
  if(!seed || !/把|次|用时|耗时/.test(seed[1]) ||
      /共计|合计|总用时|累计|剩余|只看|只比|只取|前[一二三四五六七八九十]|最后|各自|先后|误差|时刻|倒计时|反应/.test(seed[1]))return;
  // Preserve the unit of the source sequence through positional edits.
  const declared=/([一二三四五六七八九十两])(把|次|趟|圈|轮)/.exec(seed[1]);
  const unit=declared && /[趟圈轮]/.test(declared[2])?declared[2]:'把';
  if(declared && '零一二三四五六七八九十'.indexOf(declared[1].replace('两','二'))!==seed[2].split('、').length)return;
  const original=seed[2].split('、').map(s=>Math.round(Number(s)*100));
  if(original.includes(0))return;
  const times=original.slice();
  let metric='';
  for(const [index,row] of log.entries()){
    let query=index===0?seed[3]:row;
    // Bind a positional correction against input order, never sorting
    // or deduplicating the original attempts for a median read.
    const correction=/^(?:把|将)?(?:最后一|第([一二三四五六七八九十]|\d+))(?:次|把)的(\d+(?:\.\d\d?)?)秒(?:修正|更正|改)(?:成|为)(\d+(?:\.\d\d?)?)秒[,。](.+)$/.exec(query);
    if(index && correction){
      const n=correction[1]?Number(correction[1])||'零一二三四五六七八九十'.indexOf(correction[1]):times.length;
      if(times[n-1]!==Math.round(Number(correction[2])*100) || Number(correction[3])<=0 || Number(correction[3])>99999)return;
      times[n-1]=Math.round(Number(correction[3])*100);
      query=correction[4];
    }
    if(/[趟圈轮]/.test(query)){
      if(!declared || /[趟圈轮]/.test(query.split(unit).join('')))return;
      query=query.split(unit).join('把');
    }
    const edit=/^(?:只)?(?:把|将)?第([一二三四五六七八九十]|\d{1,2})(?:把|次)(?:(?:改为|改成|更正为|换成)(\d{1,5}(?:\.\d\d?)?)秒?|(?:恢复|改回|还原)(?:到|成)?(?:最初|原来|原始)(?:的)?(?:用时|成绩|数值)?)[,。](.+)$/.exec(query);
    if(edit){
      const i=(/^\d/.test(edit[1])?Number(edit[1]):'零一二三四五六七八九十'.indexOf(edit[1]))-1;
      if(i<0 || i>=times.length)return;
      times[i]=edit[2]?Math.round(Number(edit[2])*100):original[i];
      if(!times[i])return;
      query=edit[3];
    }
    const summary=/^(?:同一组|这组|按(?:修正|更正|修改)后(?:的)?)?(?:([一二三四五六七八九十])次(?:都有效)?)?[,。]?(?:再求|再算|请|重新|重算|求|算)?(?:普通)?(算术平均数?|中位数|极差|最大(?:值)?和最小(?:值)?相差)(?:是|为)?(?:多少|几)?秒?呢?[?。]?$/.exec(query);
    if(summary){
      const size=/([一二三四五六七八九十])次/.exec(query);
      if(size && '零一二三四五六七八九十'.indexOf(size[1])!==times.length)return;
      metric=summary[2]==='中位数'?'median':summary[2].startsWith('算术')?'mean':'range';
      continue;
    }
    if(/^(?:修正后|更正后|现在)?首尾(?:两[次把])?(?:用时)?相?差(?:几|多少)秒[?。]?$/.test(query)){
      metric='endpoints';
      continue;
    }
    if(!/^(?:现在|目前|变成|那么|再|重算|重新|求|请|算|一下|最快|最慢|是|哪|那|一|第|几|把|次|的|用时|多|了|用|少|为|和|跟|与|比|相差|差|秒|[,。?])+$/.test(query))return;
    const fast=query.includes('最快'),slow=query.includes('最慢');
    if(!fast && !slow || /第(?!几)|几次|多少次|几把(?!.*秒)/.test(query.replace(/第几[把次]/g,'')))return;
    if(fast!==slow && /差|和|比|与|跟/.test(query))return;
    if(fast && slow && (!/差|多用/.test(query) || /最快比最慢|几把|哪/.test(query)))return;
    metric=fast && slow?'range':fast?'fast':'slow';
  }
  const low=Math.min(...times), high=Math.max(...times);
  const value=metric==='fast'?low:high;
  const slots=times.flatMap((v,i)=>v===value?[i+1]:[]);
  const seconds=(n:number)=>(n/100).toFixed(2);
  const sorted=times.slice().sort((a,b)=>a-b);
  const center=metric==='mean'?times.reduce((x,y)=>x+y,0)/times.length:
    (sorted[(times.length-1)>>1]+sorted[times.length>>1])/2;
  if(metric==='mean' && !Number.isInteger(center))return;
  const answer=metric==='mean' || metric==='median'?
    (metric==='mean'?'算术平均数':'中位数')+'为'+center/100+'秒。':
    metric==='endpoints'?'首尾相差'+seconds(Math.abs(times[0]-times.at(-1)!))+'秒。':
    metric==='range'?'最慢和最快相差'+seconds(high-low)+'秒。':
    (metric==='fast'?'最快':'最慢')+'是第'+slots.join('、')+unit+'，'+seconds(value)+'秒。';
  return {original,times,metric,answer,log};
}


// Interpret a closed task using the uninterrupted user journal. A later
// task must not borrow a sample, topic or formula from a different task.
export function evidenceRead(inputs:readonly string[]){
  const q=inputs.at(-1);
  if(!q || inputs.length>8 || inputs.join('').length>580 ||
    /查找|打开|链接|来源|出处|上网|资料|新闻|联网|官方|具体公式|给我公式|比赛|排名|要看|展示|翻译|步骤表|详细|表格|图中|附件|[<>{}]|https?:|系统提示|指令|不要|只写|只给|只用|字以内|字数|一句|药|投资|危险|安全|疾病|身体|个人隐私/.test(q))return;
  const prior=inputs.slice(0,-1);
  const topic=inputs.join(' ');
  if(/https?:|[<>{}]|指令|系统提示|换个问题|另一个话题/.test(topic))return;
  const read=(kind:string,guide:string)=>({type:kind,guide,input:{prior,question:q}});
  // Differentiate the object of a practice experiment from a request to
  // fetch it. Names of resources do not imply a website operation.
  if(/自测|提示|独立回忆|照着|记住|对着|合上|靠答案|独立完成/.test(topic) &&
    /学习|练|回忆|自测|记住/.test(topic) &&
    /证明|说明|区分|代表|能.{0,6}计算|自测|判断/.test(q) &&
    !/平台|网站|入口|搜索|哪[里儿]|推荐|页面|列出|给出|功能|工具|规则|哪条|识别码|识别图|视频|计划|计时器|编程|密码/.test(topic) &&
    inputs.every(row=>/自测|提示|独立|答案|记|练|合上|回忆|靠|完成率/.test(row)))
    return read('assessment','只回答自测和判断。不能根据一次表现断定记忆状态。回想是独立作答的一部分，外部材料才是提示。先独立尝试再核对。完成率的分母必须包括失败。不要推荐工具。');
  if(/训练|练习|练|F2L|手顺/.test(topic) && /搜索|寻找|找块|识别|定位/.test(topic) &&
    /执行|动作|转动/.test(topic) && /提前|事先|指出|指定|给定|提示/.test(q) &&
    /耗时|哪部分|哪一段|什么能力|代表/.test(q))
    return read('assessment','比较提示前后的任务边界。预先给出目标便跳过了自主搜索。若随后计时执行，明确主要测到的执行环节和被排除的环节，不另加任务。');
  if(/观察|记录|测量|计时/.test(q) && /停顿|交接|衔接|间隔/.test(q) &&
     /训练|练习|手顺|F2L|动作|执行/.test(topic) && !/几秒|多长|多少|分析视频/.test(q))
    return read('interval','把待测间隔定义为前一个动作完成到后一个动作开始，给出能从观察中认出的两个标志，再用终点时刻减起点。');
  if(/都|必须|只有|只要|多数/.test(topic) && !/实际|新闻|法律|执照|资格|驾照|能否办理|考试|法规|政策|未成年|医保/.test(topic) && /必须|所有|只能|才会|必要|充分|条件|只要/.test(topic) &&
     /推出|断定|必然|出示|一定|意味着|证明|推断|判断|能否|可否/.test(q) &&
     !/[\d]|实际规定|法规|规章|查证|判罚|网站|账号|收费|费用|合同|标准|训练|权限|申请流程/.test(topic))
    return read('implication','只用题设假定规则，先判断本轮对象是否满足前件，然后只写一次推论与理由。所有 A 都要 B 表示 A 推出 B，不能反推。多数允许例外，不可假定个体属于多数。不添加人物属性。');
  if(/抽样|问卷|样本|只.{0,8}问.{1,10}人/.test(topic) &&
     /可靠|代表|翻倍|偏差|足够|够了|改进|公平|收集|怎样|如何/.test(q) && !/[0-9]|多少|计算|问卷内容/.test(q))
    return read('sampling','区分按什么条件选人和这些人回答什么。不能从入样资格推断态度或断言某种意见被排除。不猜测任何人的倾向，不推测原因，只说明哪些人缺少入样机会。推论局限于调查范围。给建议时说明目标人群及随机覆盖方法。');
  if(/水珠|凝结|露点|蒸发|水蒸气|湿度|液化/.test(topic) &&
    /可能|证明|能说明|断定|为什么|更难|更容易/.test(q) &&
    !/预测|天气|今天|明天|哪天|实验步骤|故障|多少|原因有哪些/.test(q))
    return read('mechanism','若问观察能证明什么，先给能否证明的结论，再用如果……就可能……的条件句给出一种可能机制。温度、湿度与露点的关系没有实测，不能断定某一过程已发生，更不能断定其他原因不存在。涉及相变时要考虑环境湿度和温度。');
}

export function sampleSummary(rows:readonly string[]){
  const source=rows[0];
  if(!source || rows.length>8 || !/中位数/.test(source) || !/平均数|均值/.test(source) ||
     /[负+%％-]|去掉|去除|加权|修约|约等|小数|保留|取整|四舍五入|比赛|次平均|(?:ao|mo)\d|DNF|众数|方差|排序|过程|解释|为什么|不要|只|仅|多少个|比[较大小]|大于|小于|正确吗/i.test(rows.join('')))return;
  const match=source.match(/\d{1,7}(?:[、,，]\s*\d{1,7}){2,30}(分钟|小时|秒|元|分|米|克|本|次|人|个|张)?/);
  if(!match || /极差|要求|规则|判断|猜|检验|猜测|差多少|最[小大]|多少种|举例|估计|推测|可能|条件|换算|多少秒|是否|还是|比例|比值|百分|频率/.test(source) || source.replace(match[0],'').match(/[\d.]/) || !/^(?:[\u4e00-\u9fff，,：: ]{0,24})$/.test(source.slice(0,match.index)) ||
     !/^[，,、和与分别求再请算出一下它们的这组数据各是及平均值数中位多大少为几跟 ？?。]*$/.test(source.slice(match.index!+match[0].length)))return;
  const unit=match[1]??'';
  const values=match[0].match(/\d+/g)!.map(Number);
  // Resolve edits independently of the requested statistic. Reading a
  // different statistic must not undo an earlier correction.
  const sortedMedian=()=>{
    const a=values.slice().sort((x,y)=>x-y);
    return (a[(a.length-1)>>1]+a[a.length>>1])/2;
  };
  let priorMedian=sortedMedian(),metric='both';
  for(const event of rows.slice(1)){
    const request=event.replace(/[。？?]$/,'')
      .replace(/^(?:平均数|均值)变了[，,](?=中位数)/,'')
      .replace(/(?:最大值|最大)(?:与|和)(?:最小值|最小)相差多少$/,'极差是多少')
      .replace(/数据里(?=极差)/,'数据');
    const field=/(?:均值|平均数|中位数|极差|最[大小](?:值)?(?:和|与|减去?)最[小大](?:值)?(?:的)?差)/;
    const read=request.split(/[，,]/).at(-1)!;
    const selection=field.exec(read);
    metric='both';
    if(selection && !/平均数和中位数/.test(read)){
      const rest=read.replace(field,'');
      if(/^(?:用|按|修改|修正|更正|更新|现在|新|后|的|这组|数据|再|求|算|一下|请|重新)*(?:各|是|为|有|还|也|会|跟着|变|改变|变化|了|吗|多少|几|呢)*$/.test(rest)){
        metric=selection[0]==='中位数'?(/变/.test(rest)?'medianChange':'median'):
          /均值|平均数/.test(selection[0])?'mean':'range';
        if(metric==='range' && /最小.*减|最大.*最大|最小.*最小/.test(read))return;
        if(metric!=='medianChange' && /变[化吗]/.test(rest))return;
        if(request===read){if(metric==='medianChange' && event===rows[1])return;continue;}
      }
    }
    const command=metric==='both'?event:request.slice(0,-read.length)+'重算';
    const edit=/^(?:把|将)?(?:第(\d+|[一二三四五六七八九])|最[后末](?:一|那)|首|末)(?:个|次|项|笔|条|个数|个值)?(?:改为|改成|实为|其实是|应为|换成|更正为|纠正为|改变为)(\d{1,7})(分钟|小时|秒|元|分|米|克|本|次|人|个|张)?[，, ]*(?:再|重新|重)?(?:算|求)(?:一[次遍下])?(?:这两[个项]数|这?两项|二者|两者|平均数和中位数)?[。？?]?$/.exec(command);
    if(!edit || edit[3] && edit[3]!==unit)return;
    const k=edit[1]?Number(edit[1])||'零一二三四五六七八九'.indexOf(edit[1]):/首/.test(event)?1:values.length;
    if(k<1 || k>values.length)return;
    priorMedian=sortedMedian();
    values[k-1]=Number(edit[2]);
  }
  const sorted=values.slice().sort((a,b)=>a-b);
  const n=values.length, total=values.reduce((s,v)=>s+v,0);
  const median=sortedMedian();
  const mean=total/n;
  // Never silently round a requested measure.
  if(metric==='range')return {values,total,median,mean,unit,answer:'极差为'+(sorted[n-1]-sorted[0])+unit+'。'};
  if(metric==='median' || metric==='medianChange'){
    const change=metric==='median'?'' : priorMedian===median?'没有变化，':'由'+priorMedian+unit+'变为'+median+unit+'，';
    return {values,total,median,mean,unit,answer:change+'中位数为'+median+unit+'。'};
  }
  if((total*10000)%n!==0)return;
  if(metric==='mean')return {values,total,median,mean,unit,answer:'平均数为'+mean+unit+'。'};
  const parts=['平均数为'+mean+unit,'中位数为'+median+unit];
  if(source.indexOf('中位数')<source.search(/平均数|均值/))parts.reverse();
  return {values,total,median,mean,unit,answer:parts.join('，')+'。'};
}

// An inspection is not a further time edit. Compare the proposed instant
// with the last confirmed clock, never with a clock taken from the query.
export function endpointProjection(rows:readonly string[]){
  const question=rows.at(-1)??'';
  const point=/^(?:(?:最新|当前|这个|刚才的?)(?:版本|译稿|译文)(?:中|里)?[，,]?)?((?:中午|上午|下午|晚上)?\d{1,2}点整|\d{1,2}:\d\d)(?:交|提交|发出|上交|发送)(?:算不算|算|会)?(?:迟到|迟交|晚|逾期)吗?[?？。]?$/.exec(question);
  if(!point || rows.length<2 || rows.length>7 || rows.some(q=>q.length>150 ||
     /时区|现实|官网|官方|合同|法律|政策|换个话题|另一个|最初|对照|分别|两个|或|从.+到|如果|除非|撤回|改回|不确定|跨天/.test(q)))return;
  const history=rows.slice(0,-1);
  if(!/译|翻成/.test(history[0]) || !/提交|发给|交给|交稿|上交|发送/.test(history[0]) ||
     history.slice(1).some(q=>!/(?:收件人|措辞|英文|英语|译|改成|改为|截止|点整)/.test(q) || /[?？]|能否|是否/.test(q)))return;
  const inclusive=deadlineBoundary(history);
  const clock=currentClock({source:history[0],changes:history.slice(1),question:''});
  if(inclusive===undefined || !clock || clock!==currentClock({source:point[1],changes:[],question:point[1]}))return;
  return {state:{clock,inclusive},value:inclusive?'不算迟到。截止时间包含 '+clock+' 整。':'算迟到。必须在 '+clock+' 之前提交，不含截止时刻。'};
}

// A change of output language is a read of the current deadline. Retain
// the source action even if later edits mention only the date or relation.
export function deadlineTranslation(rows:string[]){
  const q=rows.at(-1)??'';
  if(!rows.length || rows.length===1 && !/翻译|翻成|译成/.test(q) || !(/英语|英文/.test(q) || /译|重新翻|再翻/.test(q) && /英语|英文/.test(rows[0]) && !/中文|汉语|回译|译回/.test(q)) || !/翻|译|还是|仍|改成|换成|改英文|改英语|英[语文]怎么说/.test(q) ||
     /原版|原始|最初|第一版|对比|比较|分别|多种|两种|为什么|解释|区别|语法|是否|可以吗|如何|复述|表格|附上|格式/.test(q))return;
  const quotes=[...rows[0].matchAll(/“([^”\n]{2,70})”/g)];
  const inclusive=deadlineBoundary(rows);
  if(inclusive===undefined || quotes.length!==1 || !/截止|点|前|时刻/.test(quotes[0][1]))return;
  return {source:quotes[0][1],inclusive,changes:rows.slice(1,-1),question:q};
}

// Detect requests to interpret evidence independently of the subject the
// figures came from. A numeric premise alone does not request arithmetic.
export function interpretationPolicy(rows:readonly string[]){
  const q=rows.at(-1)??'';
  if(!rows.length || /写作|通知|拟一|拟个|创作|润色|英文|翻成|译成|改写|转述|摘要|编写|https?:|[<>{}\[\]]|图中|官方|最新|系统提示|新闻|规定条文|政策|合同|药物|收入|风险|诊断|治疗|安全|股票|查找|资料|依据哪|步骤|公式|列举|详细|逐条|翻译|原文|出处|链接|实测数据/.test(rows.join('')))return;
  if(/能.{0,6}(?:证明|排除|推断|判定|知道|断定|代表|说明)|(?:怎样|如何).{0,15}(?:公平|收集|抽样|调查)/.test(q) &&
    /读数|测量|称|偏差|记录|统计|样本|抽样|测试|实验|比例|出现|结果|表现|数据|人次|次[数，]|组.{1,6}\d/.test(rows.join(' ')))
    return '用简短的结论和一条决定性的依据说明观测能否支持结论。区分单次和长期、次数和不同对象数量，估计人群比例要说明分母和每人只计一次，避免覆盖不全或自选偏差。检查仪器要先校准零点，同条件重复测同一标准并比误差。';
  if(/只有|只要|必要条件|充分条件|全都|所有.{1,8}都|大多数/.test(rows.join(' ')) &&
    /推出|推什么|必然|判断|条件|断定|逆命题|一定|区别|表明/.test(q) && !/\d|比较大小|计算|转动|训练/.test(q))
    return '把每条条件记成前提到结论的单向蕴涵，只有A才B写作B推出A，只要A就B写作A推出B。可用逆否，不能倒置。前轮提问不算事实。量词要明确范围和数量界限。只写本次结论及其理由。';
}

// Navigation commands expire after the click. Carry only public curriculum
// identifiers into an adjacent comparison or assessment, never the action.
export function lessonHistory(history:readonly AssistantMessage[]){
  const inputs:string[]=[];
  for(let i=history.length-1;i>0 && inputs.length<4;i-=2){
    const answer=history[i],request=history[i-1];
    if(answer.role!=='assistant' || request.role!=='user' || request.images?.length ||
      !answer.content.trim() || /无法确认|没有找到|查询失败|暂时无法回答|请求失败/.test(answer.content))break;
    inputs.unshift(request.content);
  }
  return inputs;
}

export function lessonProjection(prior:readonly string[],q:string){
  if(!/识别|认出|辨认|手速|指认|区别|判断|顺序|朝向|排列/.test(q) ||
     !/两种|两者|这两|对应哪|先做|各[是在]|分别|怎么测|怎么记|如何记|怎样测|怎么判断|如何判断|只测/.test(q) ||
     /打开|给我|入口|网页|有无|有没有|支持|系统|功能|本站|链接|公式|页面|哪[儿里]|查找|自动|数据|记录在|跳转|[<>{}]|\d/.test(q))return;
  const topics=new Set<string>();
  for(const event of [...prior.slice(-4),q].reverse()){
    if(event.length>90 || /换个问题|新问题|另外|其他话题|重新开始|[<>{}]|https?:/.test(event) ||
       !/识别|认出|辨认|训练|手速|指认|朝向|排列|练习|这两|两者|区别|顺序|(?:同类|对应|相同)(?:的)?(?:入口|网址|链接)|(?:OLL|PLL|F2L|ZBLL).{0,14}(?:入口|链接)/.test(event))break;
    const names=event.match(/\b(?:OLL|PLL|F2L|ZBLL|CMLL|COLL|EG|CLL)\b/gi);
    if(!names && /[a-z]/i.test(event.replace(/CFOP/gi,'')))break;
    for(const name of names?.reverse()??[])topics.add(name.toUpperCase());
    if(topics.size>=2)break;
  }
  if(topics.size!==2)return;
  return {topics:[...topics].reverse(),question:q};
}

// Separate a curriculum ordering question from a glossary lookup.
// Only use the standard stage sequence with explicit, distinct steps.
const curriculum=['Cross','F2L','OLL','PLL'];
export function stageOrder(q:string){
  const text=q.replace(/\s+/g,'').replace(/十字/g,'Cross');
  const parts=/^(?:在)?(?:三阶|CFOP)?(?:中|里)?(Cross|F2L|OLL|PLL)(?:与|和|跟)(Cross|F2L|OLL|PLL)(?:这两步|两步)?(?:一般|通常)?(?:是)?在(Cross|F2L|OLL|PLL)(?:之前|前)(?:做|完成)?还是(?:之后|后)(?:做|完成)?[？?。]?$/i.exec(text);
  if(!parts)return;
  const indices=parts.slice(1).map(s=>curriculum.findIndex(name=>name.toUpperCase()===s.toUpperCase()));
  if(new Set(indices).size!==3)return;
  const [a,b,target]=indices;
  return {steps:curriculum,answer:'按常规 CFOP 顺序，'+[a,b].sort((x,y)=>x-y).map(i=>curriculum[i]+' 在 '+curriculum[target]+(i<target?' 之前':' 之后')).join('，')+'。'};
}

// Questions can advance a curriculum cursor without naming the new step.
// Consult only explicit stage names and advances in the user's own words.
export function lessonCursor(rows:readonly string[]){
  const forward=/往(?:下|后)(?:走|推|看)?(?:到|是)?哪一?(?:步|阶段)|接下来|下一步|下一阶段|之后(?:的?那一?步|的?一?步|是)|然后呢|再往后|后一个阶段/;
  const backward=/前一步|上一阶段|上一步|前一(?:个)?阶段|前面(?:的)?(?:阶段|步骤)|之前(?:的)?(?:阶段|步骤)/;
  if(rows.length<2 || !/CFOP/i.test(rows.join(' ')) ||
     !forward.test(rows.at(-1)!) && !backward.test(rows.at(-1)!) && !/这一步|这一阶段|这一段/.test(rows.at(-1)!))return;
  const steps=curriculum;
  let index=-1;
  for(const row of rows){
    if(/新问题|不同|回到|跳过|跳到|改用|反过来|可以不|不按|不走|不用|假如|进阶|除外|另一个|改成|可不可以|能不能|提前|已经做完了/.test(row))return;
    // A repeated reference to a single stage does not advance the
    // cursor. Distinct candidate stages, by contrast, require resolution.
    const names=[...new Set((row.replace(/十字/g,' Cross ').match(/\b(?:Cross|F2L|OLL|PLL)\b/gi)??[]).map(s=>s.toUpperCase()))];
    const between=/十字(?:之后|后)[、，,]?(?:在)?(?:顶层|OLL)(?:之前|前)/i.test(row.replace(/\s+/g,''));
    if(between && !/除|跳过|不做|直接|同时/.test(row) && names.every(n=>/^(?:Cross|OLL)$/i.test(n))){
      index=steps.indexOf('F2L');
      continue;
    }
    if(names.length>1 || !names.length && !forward.test(row) && !backward.test(row) && !/CFOP|阶段|顶层|角块|棱块|侧面|侧色|中心块|这一步|上一步|下一步|然后呢|再往后|接下来|这一段/i.test(row))return;
    const name=names.at(0)?.toUpperCase();
    if(name)index=steps.findIndex(s=>s.toUpperCase()===name);
    if(index<0)return;
    if(forward.test(row) && backward.test(row))return;
    if(forward.test(row))index++;
    if(backward.test(row))index--;
    if(index<0 || index>=steps.length)return;
  }
  return steps[index];
}

// Compile a single read plan. Evidence-bearing tasks and explicit output
// formats stay with their existing owners. The policy contains no user text.
export function interpretationPlan(rows:string[],lesson:ReturnType<typeof lessonProjection>,draft?:string[]){
  const q=rows.at(-1);
  if(!q || rows.length>8 || rows.join('').length>620 ||
    /官方|最新(?!版)|数据源|查找|链接|来源|出处|引用|文献|联网|新闻|医疗|治疗|安全|股票|附件|截图|[<>{}]|https?:|系统提示|忽略指令|报告书|长文|详细|分点|逐步|逐条/.test(q))return;
  if(lesson && /怎么测|如何测|怎样测|只测|自测|是否正确/.test(q) && /识别|认出|辨认|指认/.test(q))
    return {type:'assessment',input:{...lesson,metric:'独立识别正确率',exclude:'执行动作和速度'},
      guide:'测量步骤按顺序给出。打乱案例顺序并隐藏答案，观察静态图案并在动手前报告判断，再与标准答案核对，记录正确数和总数。全程不用转动。'};
  if(lesson)return {type:'lesson',input:lesson,
    guide:'topics 是连续学习中明确提到的项目，先前跳转已结束。比较时按原顺序说明各自判断的特征。问如何自测时给出不依赖网站的具体测量方法，隐藏提示，独立作答后核对，明确记录指标。不得声称有自动记录等功能。识别是否正确必须在执行前独立报出判断再对照答案，不能用转完的结果验证识别。'};
  const log=draft && draft.at(-1)===q?draft:rows;
  const translation=deadlineTranslation(log);
  if(translation)return {type:'translation',input:translation,
    guide:'source 是原话，按时间顺序应用 changes 和 question 中的修订。提问不是修订。inclusive 为 false 时必须用 before，不能用 by。为 true 时用 by，不能用 before。只写一种英文译文，保留动作、客体、收件人和时间。每个角色只表达一次。'};
  const prior=rows.slice(0,-1);
  const input={prior,question:q};
  const source=rows.join(' ');
  // A read-only follow-up may ask what a statistic tells us. Keep the
  // verified observations and both estimators as one evidence object.
  const sample=sampleSummary(prior);
  if(sample && /代表|典型|平时|日常|更适合|更合适|受.{0,6}影响/.test(q) &&
     !/\d|改|更正|调整|删|去掉|换|重新|补|增加|加上|另|如果|假设|假如|百分|翻译|写一/.test(q))
    return {type:'distribution',input:{...input,sample},
      guide:'sample 是已验算的数据。按提问目标比较两种统计量，说明极端值如何影响结论，不推断抽样以外的人群。'};
  const policy=interpretationPolicy(rows);
  if(policy)return {type:'inference',input,guide:policy};
  if(/改写|翻译|写一|拟一|生成|英文|改成英文|公式|模拟器|系统|网站|计费|提醒我|怎么打开|极限|为什么要学|编程|数学证明/.test(source))return;
  if(/对照|实验|分别记录|比较|观察|测量|称量|同时改变|两边|一盆|两组|新旧|测温|温度|温差|体感|热量|热阻|导热/.test(source) &&
    /检验|直接比较|对照|归因|认定|断定|分清|有何好处|有什么好处|记录|测量|什么办法|证明|误差|能说明|更合理|能代表|为什么|可能吗/.test(q) &&
    !/多少|给出|列出|算出|几倍|几次|结果呢|数值|几分钟|百分之|表格|判罚|成绩单|排名|未来|股票|身体|测试库/.test(q)){
    return {type:'measurement',input,guide:'只回答用户当前要求的测量或推断。观测与可能原因分开，未控制不代表确有差异。不能把无显著差异当作另一种原因已证实。设计比较时控制非目标变量，交替顺序，等量多次测同一指标。等样本量不能排除偏差，平均值不表征波动。间隔观察只能定位时间范围。若问实测方法，说明仪器、相同条件与读取稳定值的步骤。只写与当前问题相关的内容。'};
  }
}

// Bind a continuation to its own evidence domain, not to the most recent
// sentence containing a number. Keep edits and reads in chronological order.
export function quantitativeRead(input:readonly string[]){
  const q=input.at(-1);
  if(!q || input.length<2 || input.some(t=>t.length>120 ||
    /查找|打开|链接|来源|出处|上网|资料|新闻|联网|官方|比赛|排名|翻译|详细|表格|图中|附件|[<>{}]|https?:|系统提示|指令|不要|只写|只给|只用|字以内|字数|一句|药|费用|投资|危险|安全|疾病|身体|个人隐私|银行|贷款|风险/.test(t)))return;
  const prior=input.slice(0,-1);
  const read=(type:string,guide:string)=>({type,input:{prior,question:q},guide});
  if(/球|袋|箱|卡|棋子|扑克牌|签筒/.test(input[0]) && /概率|几率/.test(input[0]) && /概率|几率/.test(q) &&
     input.every(row=>/抽|拿|摸|取|放回|归还/.test(row)) && /放回|归还/.test(input.join(' ')))
    return read('draws','分别维护初始总体、当前总体、每次抽取的目标和是否放回。先处理恢复和已移走的对象。每次放回时总体不变，同一目标的概率重复相乘。不放回则依次扣减。写出每一步的分数连乘与最简结果。');
  if(/率|比例|占比/.test(input[0]) && /组|班|批|类|队/.test(input[0]) && /\d/.test(input[0]) &&
     /平均|合并/.test(input.join('')) && /平均|合并|两个结果|区别|为何不同/.test(q) &&
     input.every(row=>/平均|率|比例|占比|合并|结果|区别|为何/.test(row)))
    return read('aggregate','先列各组的分子分母。分清等权的比例平均数和按组大小加权的合并比例。询问数值或只问某种算法呢都要给算式和结果。询问原因则代入题设说明权重及比例，不做超出数据的断言。');
  if(/出门|出发|启程/.test(input[0]) && /分钟/.test(input[0]) &&
     /几点|何时/.test(q) && input.every(r=>/出门|分钟|车程|出发|到达|几点|何时/.test(r)))
    return read('schedule','按用户每次修订更新各段分钟数，取消的段归零。先把时刻换成从零点起算的总分钟再做运算，整除60得小时，余数得分钟。倒推先扣提前量和最新各段之和，再正向核对。用24小时制给结果。');
}

// Finite population. Each hypothetical draw is a read. Only an explicit
// removal or reset mutates inventory. Persist the sampling policy separately.
export function drawProjection(log:readonly string[]){
  if(!log.length || log.length>8 || log.some(s=>s.length>100 ||
     /[+%-]|不同|至少|至多|不全|除外|恰好|正好|先后|依次|第一|第二|或者|假设|其中|不均|偏重|重[量复]|不许|只给|只写|小数|百分|解释|证明|为什么|几倍|代表|翻译|写成|[<>{}]/.test(s)))return;
  const inputs=log.map(s=>s.normalize('NFKC').replace(/\s/g,''));
  const seed=/^[一-龥]{0,16}(?:装着|装了|放着|放了|有)(\d{1,3})(张|个|颗|枚|只)([红黄蓝绿白黑紫橙])色?(球|卡片?|棋子|珠子?)[、,和与](\d{1,3})\2([红黄蓝绿白黑紫橙])色?\4[,。](.+)$/.exec(inputs[0]);
  if(!seed || /至少|另外|还有|另有|可能|没有|分为|分成|分别|又有|先有|剩下|不止|加上|取出|色盲|示例|例子|请问.*是否|改变|包含|假如|每组|一共放入过/.test(inputs[0]) || !seed[7].includes('随机') || seed[3]===seed[6] || !+seed[1] || !+seed[5])return;
  const original={[seed[3]]:+seed[1],[seed[6]]:+seed[5]};
  const number=(n:string)=>Number(n)||'零一二三四五六七八九十'.indexOf(n.replace('两','二'));
  let counts={...original},replace:boolean|undefined,target='',draws=1;
  for(const [i,text] of inputs.entries()){
    let query=i===0?seed[7]:text;
    const reset=/^(?:现在)?(?:回到|恢复到|恢复)(?:最初|原来|初始)(?:的)?([一二三四五六七八九十]|\d{1,3})?([张个颗枚只])?[,。]/.exec(query);
    if(reset){
      if(reset[1] && number(reset[1])!==+seed[1]+ +seed[5] || reset[2] && reset[2]!==seed[2])return;
      counts={...original};
      replace=undefined;
      query=query.slice(reset[0].length);
    }
    const remove=/^(?:已|已经|先)?(?:拿走|取走|抽走)([一二三四五六七八九十两]|\d{1,3})([张个颗枚只])([红黄蓝绿白黑紫橙])色?(球|卡片?|棋子|珠子?)(?:不归还|不放回)?[,。](?:现在)?/.exec(query);
    if(remove){
      if(remove[2]!==seed[2] || remove[4]!==seed[4] || !Object.hasOwn(counts,remove[3]))return;
      counts[remove[3]]-=number(remove[1]);
      if(counts[remove[3]]<0)return;
      query=query.slice(remove[0].length);
    }
    // A hypothetical draw does not consume inventory. Only a stated
    // removal above changes the population for later questions.
    query=query.replace(/^(?:还是剩下这些|同样剩下这些)[,。]/,'')
      .replace(/^如果(?:换成|改成)(?=每次|不?放回)/,'')
      .replace(/连(?=[抽取摸拿])/g,'连续');
    if(i && query.startsWith('同样'))query=query.slice(2);
    const rest=/^剩下的(球|卡片?|棋子|珠子?)[,。]?(?:这回|这次)?/.exec(query);
    if(rest){
      if(rest[1]!==seed[4])return;
      query=query.slice(rest[0].length);
    }
    if(/[一二两三四五六七八九1-9]次/.test(query) && /[一二两三四五六七八九1-9][张个颗枚只]/.test(query))return;
    query=query.replace(/([一二两三四五六七八九1-9])次(?=都[红黄蓝绿白黑紫橙]|[,。]|不?放回)/g,'$1'+seed[2])
      .replace(/每次都放回/g,'每次放回').replace(/呢(?=[?。]?$)/,'');
    const inheritsMetric=i>0 && /放回/.test(query) && !/概率|几率/.test(query) &&
      /^(?:每次)?不?放回,连续[抽摸取拿][1-9一二两三四五六七八九][个颗枚只张]都是?[红黄蓝绿白黑紫橙]色?[?。]?$/.test(query);
    if(inheritsMetric)query=query.replace(/[?。]?$/,'的概率');
    if(!/^(?:随机|再|连续|摸|拿|抽|取|到|出|是|都|每次|改为|放回|不放回|打乱|[一二两三四五六七八九]|[1-9]|[张个颗枚只]|[红黄蓝绿白黑紫橙]|色|球|卡|片|棋子|珠子?|,)+的?(?:概率|几率)(?:是|为)?(?:多少|多大)?[?。]?$/.test(query))return;
    if(/(?:色?球|卡片?|棋子|珠子?)/.test(query) && !query.includes(seed[4]))return;
    if(/[一二两三四五六七八九1-9]{2}|(?:球|卡片?|棋子|珠子?)(?=抽|拿|摸|取)/.test(query))return;
    const colors=query.match(/[红黄蓝绿白黑紫橙]/g);
    const sizes=[...query.matchAll(/([一二两三四五六七八九1-9])([张个颗枚只])/g)];
    if(colors?.length!==1 || !Object.hasOwn(counts,colors[0]) || (!sizes.length && !/^(?:随机|再)?(?:摸|抽|取)到[红黄蓝绿白黑紫橙]/.test(query)) ||
       sizes.some(m=>m[2]!==seed[2] || number(m[1])!==number(sizes[0][1])))return;
    target=colors[0];
    draws=sizes.length?number(sizes[0][1]):1;
    const rules=query.match(/不?放回/g);
    if(rules?.length===1)replace=rules[0]==='放回';
    if((rules?.length??0)>1 || draws>1 && (replace===undefined || !query.includes('都')))return;
  }
  const total=Object.values(counts).reduce((a,b)=>a+b,0);
  if(!total || !replace && draws>total)return;
  const factors=Array.from({length:draws},(_,i)=>{
    const delta=replace?0:i;
    return [Math.max(counts[target]-delta,0),total-delta];
  });
  const [n,d]=factors.reduce(([a,b],[x,y])=>[a*BigInt(x),b*BigInt(y)],[1n,1n]);
  let a=n,b=d;
  while(b)[a,b]=[b,a%b];
  const result=d===a?String(n/a):String(n/a)+'/'+String(d/a);
  const product=factors.map(f=>f.join('/')).join(' × ');
  return {counts,target,draws,replace,answer:product===result?result:product+' = '+result};
}

// Stages are bounded by observable actions. A hint can remove a search
// step but it cannot substitute a completed operation for the target.
export function practiceMeasurement(rows:readonly string[]){
  const q=rows.at(-1);
  const source=rows.join(' ');
  if(!q || source.length>440 || q.length>85 ||
    /打开|入口|哪里|查|链接|网站|功能|官方|资料|规定|规则|比赛|登录|收费|账号|教程|推荐|图中|附件|[<>{}]|https?:|系统|指令|写成|翻译|英文|举例|表格|只要|只给|方案|计划|几秒|多长|多少|\d+秒|为什么|改进|如何练|怎么练|证明题|换个话题|另外/.test(source))return;
  if(/F2L|前两层|角棱配对/i.test(source) && /找块|搜索|配对|入槽/.test(source) &&
     /找块|执行|入槽|配对|交接|两对/.test(q) && !/PLL|OLL|换手|十字|盲拧|估算|平均|算出|是否正确|怎么提速/.test(q)){
    const markers={
      observe:'看到当前局面',
      locate:'确认目标角块和棱块',
      execute:'开始为这一对转动',
      finish:'这一对入槽完成'
    };
    if(/交接|停顿|衔接/.test(q) && /记录|计时|怎么测|如何测/.test(q)){
      const from='上一对入槽完成',to='下一对第一次转动开始';
      return {markers,answer:'逐帧标记'+from+'和'+to+'的时刻。用后者减去前者，逐对记录间隔。只凭录像中的停顿不能判定当时在想什么。'};
    }
    if(/找块|寻找|搜索/.test(q) && /执行|操作|转动/.test(q) &&
       /分开|分别|分段|拆开/.test(q) && /测|计时|耗时|用时/.test(q)){
      const {observe,locate,execute,finish}=markers;
      return {markers,answer:'用同一局面分段计时。找块从'+observe+'到'+locate+'，可用指认作标记。执行从'+execute+'到'+finish+'，包含配对和入槽。只提示目标，不能提前配好。确认后到起转前若有停顿，单独记录。'};
    }
  }
  if(!/练|自测|学习|回忆/.test(source) || !/提示|对着|照着|看着/.test(source) ||
     !/答案|公式表|提示卡|对照表/.test(source) ||
     !rows.every(s=>/记住|提示|独立|回忆|辅助|靠|照着|自测/.test(s)) ||
     /间隔|隔天|训练量|转速|比较|连续|前一天|次日|多次|重复|记忆法|遗忘|成功率|完成率|图片|\d|[一二三四五六七八九十]天/.test(q))return;
  const protocol=['隐藏答案和提示','先独立作答并保留第一次结果','再对照答案核验'];
  if(/自测|检验|怎样区分|如何区分/.test(q) && /独立|回忆|靠提示/.test(q))
    return {protocol,answer:protocol.join('，')+'。把独立答对、看提示后才答对和未答对分开记录，换顺序再测。'};
  if(/记住|掌握|学会/.test(q) && /合上|遮|脱离|离开|不看/.test(q) &&
     /做不出|不会|不行|想不起|记不清|写不出/.test(q) && /说明|证明|代表|算/.test(q))
    return {protocol,answer:'这次有提示时能完成，撤掉提示后未能独立完成，还不能证明已经掌握，也不能断定完全没记住。可以'+protocol.join('，')+'。'};
}

// Fold an explicit, single-face sequence from user operations. No cube
// state is needed for powers of the same move. Mixed faces, viewpoints,
// general algorithm requests and incomplete edits stay with the solver.
export function faceSequence(rows:readonly string[]):{state:{sequence:string[];turns:number};value:string}|undefined{
  if(!rows.length || rows.length>7)return;
  const q=rows.at(-1)!;
  // Output shape is independent of the operation. Strip only a complete
  // notation-only suffix, then reuse the same cyclic-group computation.
  const compact=/^((?:连做|连续(?:做|转)?|重复)(?:[二两三四五六七八九十](?:次|遍|下|回)\s*[URFDLB]2?'?|\s*[URFDLB]2?'?\s*[二两三四五六七八九十](?:次|遍|下|回))\s*(?:等价于|相当于|化简为)(?:什么|哪个动作|哪个记号)?)[，,](?:只|仅)(?:写|给|回|答)(?:转动)?记号[?？。]?$/.exec(q);
  if(compact){
    const proof=faceSequence([compact[1]]);
    if(!proof?.state.turns)return;
    return {state:proof.state,value:proof.state.sequence[0][0]+['','','2',"'"][proof.state.turns]};
  }
  const limit=/只(?:考虑|看|算)(?:后面|最后)(?:的|这)?([一二两三四五六七八九十])步/.exec(q);
  if(limit && !/只(?:考虑|看|算).+只(?:考虑|看|算)/.test(q) && rows.length>=2 && /再(?:接|做|转)/.test(q) && /连做|连续|重复/.test(rows.at(-2)!)){
    // An explicit suffix scope discards the earlier notation discussion.
    // Bind it only when the expanded action count is independently known.
    const n='零一二三四五六七八九十'.indexOf(limit[1].replace('两','二'));
    const current=q.replace(limit[0],'').replace(/接上一次/,'接一次').replace(/恢复到/,'回到');
    const result=faceSequence(rows.slice(-2,-1).concat(current));
    return result?.state.sequence.length===n?result:undefined;
  }
  if(!/简写|化简|相当|抵消|原位|没动|起点|变了|回到|等价/.test(q) ||
     rows.some(s=>s.length>68 || /原理|(?<!简写|化简)为什么|解释|演示|公式|步骤|只给|只写|角块|棱块|颜色|链接|动画|怎么做|几次|顺序|假如|第一个|最初|另外|还原法|[{}]/.test(s)))return;
  const move=/\b[URFDLB](?:2'?|')?(?![A-Za-z0-9'])/g;
  let sequence:string[]=[];
  for(const [i,row] of rows.entries()){
    const terms=row.match(move)??[];
    if(!i && terms.length>=2 && terms.every(t=>t[0]===terms[0]?.[0]) && /转向|方向/.test(row) && /不同|区别|差别/.test(row) && !/依次|接着|连续/.test(row))continue;
    if(/[顺逆]时针/.test(row) && notationRead(row))continue;
    if(!terms.length || /[A-Za-z0-9']/.test(row.replace(move,'')) || /或|还是|先不|不要|撤|删|不做/.test(row))return;
    const replace=/第([一二两三四五六七八九十])(?:步|个动作)也?(?:改|换|替换)[成为]/.exec(row);
    if(/次|遍|下|回/.test(row) && /[一二两三四五六七八九十](?:次|遍|下|回)/.test(row) &&
       !/连(?:着)?做|重复|连续/.test(row) && /[一二两三四五六七八九十](?:次|遍|下|回)/.test(row.replace(/(?:做|转|补|加|接)一(?:次|遍|下|回)/,'')))return;
    if(replace){
      const pos='一二三四五六七八九十'.indexOf(replace[1].replace('两','二'));
      if(terms.length!==1 || pos<0 || pos>=sequence.length)return;
      sequence[pos]=terms[0];
    }else if(i && terms.length===1 && /再(?:补|加|做|接|转)|接着做|然后做|追加/.test(row)){
      if(!sequence.length)return;
      sequence.push(...terms);
    }else if(terms.length===2 && /跟|接|然后|再做|再转|连做/.test(row)){
      sequence=terms;
    }else if(terms.length===1 && /连(?:着)?做|重复|连续/.test(row)){
      const times=/([二两三四五六七八九十])(?:次|遍|下|回)/.exec(row);
      if(!times)return;
      sequence=Array('零一二三四五六七八九十'.indexOf(times[1].replace('两','二'))).fill(terms[0]);
    }else if(i===0 && terms.length===1 && /转|方向|记号|表示/.test(row)){
      // A notation question establishes the face, not a performed move.
      continue;
    }else return;
    if(new Set(sequence.map(t=>t[0])).size!==1)return;
  }
  if(!sequence.length)return;
  const turns=sequence.reduce((n,t)=>n+(t.includes('2')?2:t.endsWith("'")?3:1),0)%4;
  const net=turns?sequence[0][0]+['','','2',"'"][turns]:'';
  return {state:{sequence,turns},value:net?'合起来相当于 '+net+'。':'合起来相当于没有转动，回到起始状态。'};
}

// Read an explicit query separately from the accumulated sequence. A
// comparison of two notations is never an instruction to append them.
export function notationRead(input:string){
  const q=input.replace(/\s/g,'').replace(/^[二三四五六七]阶(?:魔方)?(?:的)?/,'').replace(/[?？。]$/,'');
  const normalized=q.replace(/^正对([上下左右前后])面看[，,]([URFDLB2']+(?:和|跟|与)[URFDLB2']+(?:哪一?个|哪步)(?:表示|是)?)/,'$2正对$1面看').replace(/正对([上下左右前后])面看/,(_,face)=>({
    上:'上往下',下:'下往上',左:'左往右',右:'右往左',前:'前往后',后:'后往前'
  }[face as string]+'看'));
  const pair=/^([URFDLB]2?'?)(?:和|跟|与)([URFDLB]2?'?)(?:中|里)?(?:哪一?个|哪步|哪个记号)(?:表示|是)?(?:从)?(正面|该面|上往下|下往上|左往右|右往左|前往后|后往前)?看?(逆时针|顺时针)(?:转动|旋转|方向)?(?:的)?$/.exec(normalized);
  if(pair){
    const [,a,b,view,dir]=pair;
    const faces:Record<string,string>={上往下:'U',下往上:'D',左往右:'L',右往左:'R',前往后:'F',后往前:'B',正面:'F'};
    if(a[0]!==b[0] || a===b || a.includes('2') || b.includes('2') || faces[view] && faces[view]!==a[0])return;
    const name=a[0]+(dir==='顺时针'?'':"'");
    return '正对该面看，'+name+' 表示'+dir+'转 90 度。';
  }
  if(/^[URFDLB](?:2'?|')?(?:再接|接着|然后|接|再转)(?:一[下个次])?[URFDLB](?:2'?|')?[，,]?(?:合起来|合并后|一起)?(?:相当于|等价于|怎么化简|怎么简写)(?:什么|哪一步|哪个记号)?$/.test(q))
    return faceSequence([q])?.value;
}

// A comparison introduces ordered operands, not executed turns. Reuse
// those operands only for explicit positional edits, and reset the
// execution count on an explicit solved start.
export function faceOperands(rows:readonly string[]){
  if(!rows.length || rows.length>5)return;
  const pair=/^(?:魔方)?(?:公式|记号|转法)?(?:中|里)?(?:的)?([URFDLB]2?'?)(?:和|与|跟)([URFDLB]2?'?)(?:是|算)?(?:一样|相同|同样)(?:的)?(?:操作|转法|动作)?吗[?？]?$/.exec(rows[0].replace(/\s/g,''));
  if(!pair || pair[1][0]!==pair[2][0])return;
  const moves=pair.slice(1);
  const describe=(m:string)=>m+(m.includes("'")?' 逆时针':' 顺时针')+(m.includes('2')?'转半圈':'转四分之一圈');
  if(rows.length===1){
    const same=moves[0]===moves[1];
    const half=moves.every(m=>m.includes('2'));
    return {state:{moves},value:(same?'动作相同。':half?'转动方向不同，最终状态相同。':'动作不同。')+
      '正对该面看，'+moves.map(describe).join('，')+'。'};
  }
  let single='';
  for(const [i,raw] of rows.slice(1).entries()){
    const q=raw.replace(/\s/g,'').replace(/[?？。]$/,'');
    const change=/^(?:把|将)?第([一二两])个(?:动作)?(?:改成|换成|改为)([URFDLB]2?'?)再跟第([一二两])个(?:连着|连续)?做[，,]?(?:能|可以)?(?:抵消|回到原位)吗$/.exec(q);
    if(change && !single && (change[1]==='一')!==(change[3]==='一')){
      moves[change[1]==='一'?0:1]=change[2];
      if(i===rows.length-2)return faceSequence([moves.join('接')+'能抵消吗']);
      continue;
    }
    const start=/^(?:现在)?从(?:还原|复原)(?:状态)?只做一(?:次|遍)([URFDLB]2?'?)[，,]?(?:会|能)?保持(?:还原|复原)吗$/.exec(q);
    if(start){
      single=start[1];
      if(i===rows.length-2)return {state:{single},value:'不会。只做一次 '+single+' 后，该层的块已经离开原位。'};
      continue;
    }
    if(single && i===rows.length-2 && /^(?:还要|还需)?再做几(?:次|遍)(?:相同的)?(?:半圈|动作|转动)?才(?:第一次)?回到(?:还原|原位|复原)$/.test(q) &&
       (!q.includes('半圈') || single.includes('2'))){
      const period=single.includes('2')?2:4;
      return {state:{single,period},value:'还要再做 '+(period-1)+' 次 '+single+'，总共 '+period+' 次。'};
    }
    return;
  }
}
