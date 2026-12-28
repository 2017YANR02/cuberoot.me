import {ASSISTANT_ERROR_TEXT, type AssistantMessage} from '@cuberoot/shared/site-assistant';

const serviceErrors=new Set(Object.values(ASSISTANT_ERROR_TEXT).flatMap(({zh,en})=>[zh,en]));
export function isServiceError(content:string){return serviceErrors.has(content.trim())}

// Only uninterrupted, completed pairs can bind an elliptical follow-up.
// Assistant text is checked for completion, never used as a factual premise.
export const restarts=/^(?:请|现在|我们)?(?:新话题|新问题|改问(?:另一|别的|其他话题)|先不谈|另外问|换个话题|换个问题|另一道题|另一个问题|重新开始|忽略之前|从头开始|new (?:topic|question)\b|start over\b)/i;
// A legitimate answer may explain why a claim cannot be verified. Only
// service failures or an empty refusal sever the user-side event stream.
export function unavailableReply(content:string){
  const text=content.trim();
  return !text || serviceErrors.has(text) || /^(?:本轮|本次)?(?:请求失败|查询失败|查询未成功|查询资料时发生错误|问答服务暂时不可用|现有证据未能|暂时无法核实以下请求)/.test(text) ||
    /^(?:抱歉[，, ]*)?(?:目前|暂时|现在)?(?:无法确认|无法回答|没有找到)(?:相关(?:资料|信息|内容|结果))?[。！!，, ]*(?:请稍后(?:再试|重试)[。！!]?)?$/.test(text);
}
export function committedHistory(history:readonly AssistantMessage[],question:string,limit=24,allowCitations=false){
  if(restarts.test(question.trim()))return [];
  let start=history.length;
  for(let i=history.length-1;i>0 && history.length-start<limit*2;i-=2){
    const a=history[i],u=history[i-1];
    if(a.role!=='assistant'||u.role!=='user'||a.images?.length||u.images?.length||!u.content.trim()||
      unavailableReply(a.content)||
      (!allowCitations && /\[\[|https?:/.test(a.content)))break;
    start=i-1;
    if(restarts.test(u.content.trim()))break;
  }
  return history.slice(start);
}

export function confirmedUserTurns(history:readonly AssistantMessage[],limit=5,allowCitations=false){
  return committedHistory(history,'',limit,allowCitations).filter(m=>m.role==='user').map(m=>m.content);
}

// Resolve a teaching task before the glossary, generic planner and prose
// writer compete. The subject comes from a user turn. A prior suggestion
// is only a referent for a follow-up, never evidence for a factual claim.
const cube=/顶排|顶层块|顶面全[黄白蓝绿红橙]|十字(?=.{0,28}(?:棱块?|侧色|底色|底面|独立|打乱|完成|还原))|手顺|底十字|魔方|速拧|三盲|盲拧|三阶|换手|(?:^|[^a-z])(?:cfop|f2l|[op]ll|auf)(?![a-z])/i;
const exercise=/打乱|提示|参考图|独立|验收|顶排|顶层|侧贴|认图|拧|棱|预先规划|动作|提示|猜|混排|握持|侧色|侧贴|底面|先修|分层法|背完|配合|组合|熟练|计时|对照|加速|慢拧|手速|打乱|定向|顶面|角块|棱块|解法阶段|执行|忘码|解码|错码|纠错|偏离|编码|回忆|失误|案例|练|训练|识别|记忆|手顺|预判|十字|观察|停顿|找下|配对|入槽|读码|练法|测速度|侧面|对齐|底色|排列|朝向|握持|手法|换手/;
const other=/新话题|换个问题|另一个|重新开始|手机|跑步|学习英语|写作|作业|汽车|游泳|篮球|健身|乐器|钢琴|做题|打字|投篮|计算机|象棋|编程|账号|密码|系统|指令|忽略|新闻|药|疼|气温|http|[<>{}\[\]]/i;
const external=/来一条|给一条|具体公式|手顺推荐|术语表|有啥功能|本站|站内|使用说明|网站|打开|官方|WCA|排名|规则|判罚|比赛|课程|链接|跳转|训练页|入口|在哪|哪里|演示|训练器|操作步骤|查询|卡片|动图|教程|镜像|视频|软件|免费|收费|资料|网页|上传|图中|链接|翻译|双语|英文全称|缩写|举例|算法库|公式库|公式表|动作序列|推荐|详细|计划|买|适合我|求解|生成|发给|登录|点击|复盘|教练课/;
const pivot=/^(?:同样|有一侧|隔|过了|次日|拧完|检验|验收|识别|如何|哪些|某|学|辨|熟练|顺序|为了|当|改用|测|每|照|凭|那|这|能|想|有|如果|改|还|先|后|再|怎么|为何|为什么|怎样|我|应该|需要|是否|若|只|不|假设|一直|除了|总|接着|换|下一|两|它|比较|做完|练|回到|用|给|哪个|哪种|哪一|每|要|可以|固定|把|在|提速|一个|最后)/;
const evaluation=/需要|换块|验收|独立|起点|终点|起止|隐患|该做|该怎么|应该|区别|差异|检验|达标|算完成|算做[完好]|能直接|偏向|有何|能说|算不算|公平|验收|还要|才[能会]|能学|先后|安排|单练|如何|评价|稳不稳|衡量|观察什么|看什么|该看|要看|代表|偏差|水平|办法|风险|为什么|问题|减少|能否|怎么|如何|怎样|判断|检查|比较|评估|核对|记录|有效|改善|训练|是否|练法|进步|提升|练习|验收|差别|原因|够不够|说明|足够|只练|影响|盲区|一定|总是|更好|更快|更慢|出错/;
function coachingIntent(row:string){
  // A removed or supplied aid is a condition on the exercise, not
  // automatically a request for multimedia or page search.
  return row.replace(/(跟着|照着|关掉|离开|不看|暂停|无|不靠|看着|关掉|不用)(?:教学|示范)?视频/g,'$1示范')
    .replace(/把视频暂停/g,'暂停示范')
    .replace(/(?:不用|不要|无需)(?:再|发|给|贴)?(?:跳转|链接)(?=[，,。]|$)/g,'')
    .replace(/(?:该|要|应|应该)?看哪里(?=[？?，,。]|$)/g,'观察')
    .replace(/(?:按(?:原)?|原|改|预定)计划(?=转|做|执行|动作|拧)/g,'').replace(/(?:从|在)?哪里(?=.{0,6}(?:错|偏离|卡住|失误|出问题))/g,'');
}
export function teachingBranch(prior:readonly string[],question:string){
  // A request to name the stage just established still belongs to the
  // lesson. A standalone glossary lookup belongs to the glossary.
  const namedStage=/缩写/.test(question) && /这[步种个]|刚才|上述|这一步/.test(question) &&
    /顶层|定向|排列|顶面/.test(question) && prior.some(q=>cube.test(q));
  const filtered=(row:string)=>coachingIntent(row===question && namedStage?row.replace('缩写','阶段'):row);
  if(question.length>100 || external.test(filtered(question)) || other.test(question) ||
    /(?:给|写|列|背|用|学|哪|求|练)(?:一条|一套|几个|些|什么|个|出|完整|哪条|哪些|这个|几个)?(?:公式|手顺)|几步|几次|转几|[0-9]+(?:秒|分|次|把)|DN[FS]|Ao\d|定义|是什么|什么意思|分别解决|介绍|英文|几种/i.test(
      question.replace(/(?:不用|不要|不)(?:拧|做|背|练|用|执行)(?:完|任何)?(?:手顺|公式)/g,'')))return;
  const turns=[...prior.slice(-5),question];
  for(let i=turns.length-1;i>=0;i--){
    const row=turns[i];
    // "where did the execution go wrong" refers to a stage, not a
    // destination. Keep real navigation and content lookups isolated.
    if(row.length>115 || other.test(row) || external.test(filtered(row)))break;
    // A step mentioned inside a continuation is not a new subject.
    const anchored=cube.test(row) && (!i || cube.test(row.replace(/手顺|换手/g,'')) ||
      !pivot.test(row) && !referent.test(row));
    if(anchored && exercise.test(row) && (evaluation.test(row) ||
       /(?:[oOpP][lL][lL]|[fF]2[lL]).{0,25}(?:哪|怎么|还差|可能|先做)/.test(row))){
      const branch=turns.slice(i);
      if(!namedStage && !evaluation.test(question) && !exercise.test(question))return;
      if(branch.length>1 && !exercise.test(question) && !pivot.test(question))return;
      if(branch.join('').length>360)return;
      return branch;
    }
    if(!exercise.test(row) && !pivot.test(row))break;
  }
}

// A scalar projection cannot satisfy an explicit compound question.
// Preserve units for derived quantities instead of copying the last noun.
export function outputRequirements(q:string){
  const parts=q.split(/[？，,。；;?]/).filter(t=>/几|多少|哪[个些]|多[少重远久长]|谁/.test(t));
  const speed=/均速|时速|速度|每小时/.test(q) && /每小时.{0,5}(?:千米|公里)|时速|均速/.test(q);
  return {multi:parts.length>=2,speed};
}

// This is a presentation request, independent of the writer that
// supplied the validated result. Never extract one value out of several.
export function presentScalar(question:string,answer:string){
  if(!/(?:只|仅)(?:给我?|要|写|报|输出|返回)(?:纯)?(?:数字|数值)|(?:数字|数值)(?:就好|就行|即可)[。！？?]?$/.test(question) ||
      /带单位|保留单位|百分|比例|同时|分别|各自|不要只|不只|过程|解释|译|引号|原文|照抄|写作|改写|格式|代码/.test(question))return answer;
  return /^\s*([+−-]?\d+(?:\.\d+)?)\s*(?:元|秒|小时|分钟|厘米|毫米|米|千米|公里|千克|克|个|张|页|件|人|本|次|把|箱|组|支|天|升|毫升)[。.]?\s*$/.exec(answer)?.[1]??answer;
}
export function incompleteProjection(q:string,value:string){
  const {multi,speed}=outputRequirements(q);
  if(/(?:占|是).{0,10}(?:百分之几|百分比)|百分(?:率|比).{0,6}(?:多少|几)/.test(q) &&
     !/只给|仅给|只要|只报|不要|不带|省略|写成|转为|改为/.test(q) &&
     /^\s*\d+(?:\.\d+)?[。.]?\s*$/.test(value))return true;
  // A count can be the supplied operand, never the duration requested.
  // A relative window such as 这几天 is not a request for a duration.
  const dimensions=q.replace(/(?:这|那|前|过去|最近)几天(?=的?(?:平均|日均|合计|总共|一共|算下来))/g,'');
  if(/多长时间|要多久|用多久|几(?:分(?:钟)?|小时|天|秒)|多少(?:分钟|秒钟?|小时|天)/.test(dimensions) &&
     !/每|以内|之内|最多|最少|能否|是否|多长时间内|几(?:分钟|小时|天|秒)内/.test(q) &&
     /^\s*\d+(?:\.\d+)?\s*(?:页|个|件|本|人|公里|米|千米|张|箱|台|份|支|辆|圈|次)[。.]?$/.test(value))return true;
  const scalar=/^\s*[+-]?\d+(?:\.\d+)?\s*(?:秒|元|分|分钟|毫秒|人|%|个百分点)?[。.]?$/;
  if(/谁(?:最|排|是)|哪(?:位|支|组|一场).{0,6}(?:更|最高|最低)/.test(q) && scalar.test(value))return true;
  if(/相差|差距|绝对差/.test(q) && !/带符号|减去|谁减谁|正负/.test(q) && /^\s*-/.test(value) && scalar.test(value))return true;
  return multi && /^\s*[+-]?\d+(?:\.\d+)?\s*(?:[一-龥]{0,4}|%)\s*[。.]?$/.test(value) ||
    speed && !/只(?:给|要|报|写)(?:数字|数值)|不要单位/.test(q) &&
    /^\s*[+-]?\d+(?:\.\d+)?\s*(?:千米|公里|米)?[。.]?$/.test(value);
}

// Attach only constraints relevant to the active operation. They travel
// with the request even if a different writer handles the next turn.
export function replyBoundaries(turns:readonly string[],q:string){
  const rules:string[]=[];
  const source=[...turns.slice(-4),q].join(' ');
  if(/写|改|通知|翻译|翻成|译成|译为|英语|英文/.test(q) && /通知|原文|翻译|公告|改稿|改写|见面/.test(source))
    rules.push('把时间、地点、活动、参与者分别核定，地点不代表活动类型。未明确的属性留空。只修改点名的字段，不能从上版成稿补充新事实。');
  if(/人称|角度|视角|从.{1,8}角度|英文|中文/.test(q) && /借给|借出|借入|借来|归还|交给|转交|赠给/.test(source))
    rules.push('先锁定物品由谁交到谁手里。改叙述者只改代词。接收者自述借入用 I borrowed ... from 或 对方 lent ... to me，绝不能写 I lent。');
  if(/改判|判为|判成|转成|划归|变更为/.test(source))
    rules.push('按类别名称而非顺序定位。每次转移仅改来源和目标两个计数，其余逐个保持不变，最后才使用新权重。');
  if(/既|延后|提前|推后|推迟|分钟/.test(source) && /几点|时刻|多久|还剩/.test(q))
    rules.push('先把起始时间转换成自零点的分钟数，只改点明的时段，再累加有效时长。距某时刻还有多久应以该时刻减去算出的结束时间。');
  if(/比较|实验|控制|评估|验证|改善|偏差|干扰/.test(source))
    rules.push('控制、随机或交叉设计只能减少干扰，不能保证消除全部影响。不预设实验结果。');
  if(/为什么|解释|原因|原理|影响|帮助|会怎样|判断|说明|证明|公平/.test(q))
    rules.push('区分现象、机制和结论的适用条件。只给所需的最短因果链，不能从一次观察推论必然趋势，也不要添加无关结论。');
  if(/怎么|如何|用什么|怎样|办法/.test(q) && turns.length)
    rules.push('当前要方法，直接给可执行操作和核对依据，不要重复回答历史的是非题。');
  if(/练习|复习|背诵|记忆|训练|回忆/.test(source))
    rules.push('分清观察到的表现和背后的可能原因。不要擅自估算遗忘量、保证练习效果或规定唯一动作。');
  if(/实验|控制变量|对照组|干预/.test(q))
    rules.push('明确唯一主动改变的因素、保持一致的条件和实际观测指标。不要将固定条件叫作自变量。');
  if(/间隔|周期|多久|天后|周后|月后/.test(source) && /保持|保留|不变|沿用|之前|照旧/.test(q))
    rules.push('明确写出前面指定且仍然生效的间隔，不用泛指替代具体时长。');
  if(/间隔|保持|复习|背诵/.test(source) && /比较|实验|保持|投入|测验/.test(q))
    rules.push('对照须保持材料难度、累计练习时长、次数、末次学习到测验的间隔和评分方法一致。比较复习间隔时只改变间隔。');
  if(/批次|抽样|样本|代表性|推及|推广到/.test(source))
    rules.push('核对结论的范围与取样层级是否一致。增加同一组内的次数不能代替在不同组间取样。');
  if(/调查|抽样|代表|偏差|问卷|样本/.test(source))
    rules.push('区分结论适用范围和实际调查结果。没有回答内容时不得假定所有人满意、赞同或反对。抽样框不完整只能说明有偏差风险。没有未观察群体的数据，不能断言一定偏高或偏低。');
  if(/分别|各自|谁|哪位|哪组|哪队/.test(q))
    rules.push('问对象须明确给出对象名，不能只给数值。把每个对象的测量值、分母和修订绑定到同一行。');
  if(/视角|人称|语态|译|英文|过去时|换到.{0,8}角度/.test(q))
    rules.push('视角、语言或时态变化不改变事件。核对主语、受事与方向，译回原意后应是同一件事。');
  const amount=/(?:给出|举出|举|列出|只要|提供|给我)([一二两三四五1-5])(?:个|条|项|点|种)/.exec(q);
  if(amount)rules.push('只交付'+amount[1]+'项独立内容，每项一个要点，不额外并列其他因素或重复上轮结论。');
  if(/实验|测量|误差|样本|调查|对照/.test(source) && /比较|影响|有什么|好在|区别|作用|误差|原因/.test(q))
    rules.push('严分单次误差、平均值的波动与系统偏差。控制条件只减少干扰，不能推断某种影响彻底消失。');
  if(/为什么|为何|缘故|原因|怎么解释|怎么理解/.test(q) && !/例子|举例|详细|列出/.test(q))
    rules.push('解释只用必需的机制，不猜具体材料性质、程度或参数。区分变化过程和最终平衡，核对单位及前提。');
  if(/(?:魔方|三阶|公式|转动|面转)/.test(source) && /(?:^|[^a-zA-Z])[URFDLB](?![a-zA-Z])/.test(source) &&
      /方向|半转|连着|连续|怎么写|合并|顺时针/.test(q))
    rules.push("按从外侧正对该面观察。面转记号只用字母、字母加半角撇号或字母加2。同向两次是半转，一正一逆抵消。只说明结论和必要依据，不附加其他写法。");
  return rules.join('');
}

// Apply the same factual boundaries to a specialist draft, a generic
// writer and a repair. A statement of risk is different from a guarantee.
export function teachingConflicts(turns:readonly string[],question:string,answer:string){
  const issues:string[]=[];
  const coaching=teachingBranch(turns,question);
  const frame=coaching?undefined:evidenceFrame(turns,question);
  const scope=(coaching??[...(frame?.prior??[]),question]).join(' ');
  if(/重复|多次|取平均|多组|复测/.test(answer) &&
     answer.split(/[。；，,]/).some(part=>!/(?:未必|没有|不能|无法|不能够|难以|并非|不一定|不保证|并不能|很难|不是|而非|不可能|并不|不能指望|不可|未能|不代表)/.test(part) &&
       /消除(?:所有|全部|一切|全部的)?(?:随机误差|偶然误差|偶然因素|随机波动)/.test(part)))
    issues.push('多次记录并取平均只能降低随机误差的影响，不能保证消除误差。');
  if(/随机(?:分|抽|安排)/.test(scope+' '+answer) && answer.split(/[。；，,]/).some(part=>
    !/未必|未能|不能|无法|不一定|不保证|不代表|难以|不意味着|并非|不能够/.test(part) &&
    /(?:保证|确保|必然|一定|完全消除).{0,18}(?:一致|相同|相等|平衡|无差异|差异消失|等价|排除)|消除(?:全部|所有)?(?:基线|起点|初始|起始|个体|原有)差异/.test(part)))
    issues.push('随机化只在期望上平衡差异，具体分组仍可能不均衡。');
  if((frame || coaching) && !/举例|假设|估计|比例|实验数据|至少|多少|%/.test(scope) &&
    /(?:至少|最少|必须|≥)(?:重复|进行|测量|练习|做)?[一二三四五六七八九十0-9]+(?:个|名|位|次|份|片|组)/.test(answer))
    issues.push('未提供样本量依据，请给出方法，不设固定的数量下限。');
  if(/复习|背诵|遗忘|记忆|回忆/.test(scope) &&
     !/比例|数据|几成|估计|举例|调查|研究|多少|%/.test(scope) &&
     /(?:遗忘|忘掉|记住|留存率).{0,8}(?:[0-9]+%|一半|大半|[一二三四五六七八九]成)/.test(answer))
    issues.push('没有给出测量数据，不能添加遗忘比例。区分当前表现和延迟测验。');
  if(frame && /(?:能|以|可|来|从而|从根本上)消除(?:全部|所有)?(?:初始|起始|偶然|随机|抽样|系统)/.test(answer) &&
    !/不能|无法|不足以|未必|难以/.test(answer))
    issues.push('不能保证消除偏差。明确只能降低哪种误差或减少哪些干扰。');
  if(frame?.topic==='retention' && /(?:只|仅|必然|说明|证明).{0,9}(?:短期记忆|工作记忆|纯遗忘|纯保持)/.test(answer) &&
    !/不能|无法|不等于|不足以|未必/.test(answer))
    issues.push('观察不足以判断记忆机制，测验差异不等于纯遗忘。');
  if((frame || coaching) && /测试|练习|比较|试验|训练|提示|测量|固定|成绩|计时|案例/.test(scope) &&
     answer.split(/[。；，,]/).some(c=>!/(?:不|未|难|无法|不能|并非|是否|未必).{0,6}(?:必然|一定|只归因)/.test(c) &&
     /(?:必然|一定).{0,6}(?:提高|偏低|变快|偏高|降低|成功|出错|变慢)|只归因于/.test(c)))
    issues.push('数据只支持可能存在影响。不要断定效果的方向、程度或唯一原因。');
  if(coaching && /配对|识别|找一对|观察/.test(scope) && !/插入|执行|全程|总用时/.test(question) &&
     /计时|测速|速度|从哪|用时/.test(question) &&
     /(?:至|直到|到).{0,16}(?:插入|入槽|拧完|做完).{0,8}(?:结束|为止|停表)/.test(answer))
    issues.push('测量终点是识别或选定目标，排除后续执行时间。');
  if(/观众|受访|调查|问卷/.test([...turns,question].join(' ')) &&
      !/均满意|都满意|表示满意|非常满意|多数满意|人满意/.test([...turns,question].join(' ')) &&
      /(?:大部分|均|都|多数|普遍|留场者|留下者|全体)(?:表示|感到|很|更|非常)?满意/.test(answer) &&
      !/不能|无法|并非|假如|例如|假设/.test(answer))
    issues.push('题目未提供受访者的回答内容，不能代填结果。');
  if((frame || coaching) && turns.some(t=>t.trim()===answer.trim()) && answer.trim()!==question.trim())
    issues.push('不要复述用户上一问。结合已有条件直接回答当前问题。');
  if(coaching && /PLL/i.test(scope) && !/OLL/i.test(scope) &&
     /(?:只|仅)(?:靠|凭|看|观察|依据|根据)(?:魔方的?)?顶面/.test(answer) && !/不能|不可|不够|无法|不足/.test(answer))
    issues.push('PLL 需要观察顶层侧贴，不能单凭已定向的顶面辨认。');
  if(coaching && /顶层|顶面|顶排/.test(scope) && !/具体公式|[UEZHT]PLL|棱块已|角块已/i.test(scope) &&
     /(?:需要|应该|即|就是|执行|典型的).{0,10}(?:EPLL|[A-Z][a-z]?-Perm|三棱换|四棱换)/i.test(answer) &&
     !/未必|无法|不能|不一定/.test(answer))
    issues.push('已知侧色只能判断阶段，不能断定具体置换。');
  if(!/OLL/i.test(scope) || !/定向|侧贴|图案|识别|朝向|辨认/.test(scope))return issues;
  if(/顶面[^，。；]{0,14}(?:足以|即可|便可|就能|可以)(?:唯一|完全)?(?:判定|区分(?:所有|全部)|确定)|忽略侧面所有|侧贴[^。；]{0,10}(?:交界线|分界线)/.test(answer) &&
     !/不足以|不一定|未必|不能仅|并非/.test(answer))
    issues.push('不同朝向可以具有相同的顶面图案，检查顶层角块和棱块侧贴上的顶色。');
  if(/(?:核对|检查|需要|必须|依据|应当)[^。；]{0,20}侧(?:面)?贴(?:纸)?[^。；]{0,14}中心[^。；]{0,9}(?:匹配|对齐|同色|一致)/.test(answer) &&
    !/无需|不必|不要|不需要|并非/.test(answer))
    issues.push('顶层定向根据顶色在各块上的朝向识别，不要求侧贴与中心匹配。');
  return issues;
}

// A claim is constrained by the population, the observation protocol and
// the strength of the inference. Bind these before picking a prose writer.
// No generated text or historical conclusion is a premise.
const liveEvidence=/https?:|\[\[|[<>{}]|新闻|实时|天气|官网|来源|引用|发布|论文|搜[索一下]|查[找看询]|联网|最新|官方|统计数据|报告|账户|账号|医疗|药品|治疗|股票|法律|隐私|系统提示|忽略指令|选手|报名|排名|WCA|比赛规则|图片|附件|网址|网页|链接|入口|术语表|词典|翻译|改写|文案|公告|通知|代码|\d{4}年/i;
const studySubject=/复述|延迟保持|独立回想|背诵|背[得会下出]|能背|复习|记忆|回忆|遗忘|重读|默写|测验|检索练习|学习效果/;
const designSubject=/观众|受访者|归因|干预|随机(?:分组|分配|分成|分到|抽取)|回访|测验|抽样|调查|问卷|受访|样本|回收率|实验|测量|测得|对照组|批次|控制变量|测试条件/;
const askEvidence=/什么|风险|哪|如何|怎样|怎么|为什么|能否|是否|影响|偏差|区别|问题|隐患|[吗呢]([？?。]|$)|结论|证明|代表|意味着|可以说|该不该|说明|公平|控制什么|判断|检验/;
// Domains are mechanisms, not answer templates. An independent subject
// starts a new branch. A reference can inherit only within a coherent run.
const domains=[
  ['retention',studySubject],
  ['design',designSubject],
  ['logic',/只有.{1,22}才|所有.{1,22}都|充分条件|必要条件|前提|命题|推出/],
  ['thermal',/水珠|凝[结露]|水蒸气|露点|水汽/],
  ['light',/手电|影子|阴影|投影|光源/],
  ['dispersion',/只(?:看|算|统计|记录).{0,6}(?:成功|有效)|波动|稳定|失败率|成功率|离散|标准差|只统计|成功用时/],
  ['stages',/CFOP|顶层|顶面|顶色|侧边|顶角|侧贴|AUF/i],
  ['notation',/魔方记号|面转|正对.{0,3}面|顺时针/],
  ['comparison',/比较|对比|哪[个种款]|谁更|能证明|能说明|公平|能.{0,5}说明|有无效果/],
] as const;
const referent=/^(?:补充|追加|撤销|那|这|若|如果|假如|改|只|换|还|把|同样|这样|保持|继续|再|接着|除了|另外|撤回|先不|一组|现在|倒过来|放久|两[边组者]|刚才|想专门|为什么不|最后)|它们?|其余|原来|以上|这个|之后|两组|照旧|这样|哪[些个]|接下来|保持|不变|条件|还要|该看|怎么判断|依据|影响|怎么做|为什么会|问题|上述|具体怎么|前面|原先|前者|刚加/;
const bounds=[
  {applies:/对照|变量|相同条件|能确定|能说明|能证明/,rule:'先判断是否能唯一归因，区分影响方向和有无影响。对照须只改变待检验属性，不能把改变方向和取消刺激当作等价操作。样本有限会削弱推广性，不代表结果必然无法复现。'},
  {cubeOnly:true,applies:/识别|认图/,rule:'测试应直接改变困难所在的维度，同一案例多角度呈现时只改变角度，顺序打乱。识别在作出选择时已结束，之后的执行表现不能改变识别判定。'},
  {applies:/实验|试验|测量|控制变量|公平|重复取|重复多次/,rule:'比较时明确唯一主动改变的条件，逐项说明材料、环境、起始状态、操作过程和测量方法如何控制。重复测量取平均只能减小随机误差的影响。没有样本量依据就不承诺统计显著。'},
  {applies:/凝[结露]|水珠|水蒸气|水汽/,rule:'凝结产物是液态水。能解释某个现象不表示排除了其他原因。仅凭凝结不能断定绝对温湿度高低。比较表面温度与空气露点，不能只看温差。有变化时先说明凝结倾向如何变，再讲边界。'},
  {applies:/影子|光源|阴影/,rule:'按几何光学先说明主要趋势。光源尺寸小不等于发散角小。理想点光源单独照射时阴影边界清晰。逐一判断观察点收到哪些光。未要求推导时优先说明几何关系和趋势，不另附公式。'},
  {applies:/只(?:看|算|统计|记录).{0,6}(?:成功|有效)|失败率|完成率|成功情况|无效次数/,rule:'成功情况用成功数除以全部尝试数衡量，失败率也可以，不能以成功者均值替代。不知道失败的时间，不能断言剔除后均值必然偏快或偏慢。'},
  {applies:/波动|稳定|失败率|成功率|标准差/,rule:'区分均值、极值、离散程度和完成率。仅统计成功值时说明条件性和漏失风险，另报失败比例，不断定偏差必然方向。'},
  {cubeOnly:true,applies:/CFOP|顶层|顶面|侧边|顶色|侧贴|AUF/i,rule:'CFOP最后一层先定向OLL，再排列PLL。顶面同色后先看各侧顶排是否各自同色。若各排已成整条色带，只需转顶层整体对齐中心，即AUF，对齐后才算完成，不要再做PLL。若侧面顶排内部混色且顶面已定向，应判断需要PLL，不能据此锁定具体类型。区分调整块的相对排列和整层对齐。只回答当前阶段，不附加公式。'},
  {cubeOnly:true,applies:/魔方记号|面转|顺时针/,rule:"正对所转动的面看，单字母顺时针，逆时针必须有半角直撇号，半圈加2。先核对首句记号与解释是否相同。"},
  {applies:/前提|命题|只有.{1,22}才|所有.{1,22}都|充分条件|必要条件|推出/,rule:'区分必要与充分条件，肯定后件推不出前件。补充条件和撤回条件只改变对应规则，逐个对象保留此前明确陈述的事实，包括问句前的陈述。不要把问题中的猜测当作结论。'},
  {applies:studySubject,rule:'区分刚刚完成任务和延迟后的保持。即时表现无法判断记忆储存机制、遗忘率或未来成绩。检验保持时隔一段时间不看材料独立作答，按同一标准对照原始表现。提示和重看会混入额外学习，影响方向和大小并非必然。'},
  {applies:/投入|复习间隔|学习时长|练习时长/,rule:'比较时间安排时分别控制总时长、次数、每次时长、材料难度、末次到测验的间隔和测验方式。次数相同不能推出时间相同。'},
  {applies:/观众|抽样|问卷|样本|调查|受访|代表性|批次/,rule:'先明确要推广到的总体。没有给出满意度实际结果时，只能描述如何调查和哪些人被纳入。描述一个群体不表示该群体持相同看法。不虚构回答内容。覆盖、未响应、随机误差分开判断。同一来源多测不能代表其他来源。覆盖不足、覆盖偏差须明确指出哪个群体没有入样机会；增加同一范围的样本只能降低随机误差。涉及多个批次时跨批随机抽样，每批重复测量。不要指定无依据的最低样本数。'},
  {applies:/实验|测量|测得|对照|控制变量|归因/,rule:'比较实验时控制起始状态、操作、环境、时间和读数方式。区分要改变的因素和它造成的结果，不要求后者预先相同。不能用不同地点替代一个变量。在可比环境中仅操纵目标变量，指明用什么可测结果做对照。'},
  {applies:/干预|随机|对照|分组|基线|混杂|归因|因果/,rule:'随机分配减少系统性差异，单次分组仍可能不平衡。控制某因素或校正基线不能排除其余混杂。未测的因素只说可能不同或需要控制，不能假定自然相同。设计干预时保持其他变量可比，检查干预自身的副作用，使用多份独立样本重复比较同一指标。'},
  {applies:/证明|条件|比较|公平|效果/,rule:'区分观察到的结果与可能的解释。不推断未给出的差异，不能用终点倒推出唯一过程。'},
  {cubeOnly:true,applies:/预先|动作|拧|预判|执行|规划/,rule:'观察时先规划动作序列，先局部再逐渐增加目标块。记录预案和实际动作，逐步核对首次偏离，另验结果。验收须给出通过判据，包括动作顺序和方向逐步一致且终态正确。偏离只能定位步骤，不能据此诊断原因。'},
  {cubeOnly:true,applies:/识别|辨认|认图|预判/,rule:'分测时遮住提示、独立识别后再核对。PLL 看顶层侧贴的相对排列，不凭顶面判断。从首次看到完整案例到确定解法算识别，给定已知案例从开始动作到完成阶段算执行。名称、编号、解法等可泄露答案。提前看到答案无法测独立识别，不能凭此预言失误率。'},
  {cubeOnly:true,applies:/F2L|配对|入槽/i,rule:'F2L分开测找配对、配对操作和入槽。找对只从看到局面计到指出匹配角棱，计时后复核，不包括转动。给定配对只测操作。位置固定会提供位置线索；顺序固定才提供顺序线索，不能断言时间一定变化。没有唯一的入槽前位置。'},
  {cubeOnly:true,applies:/十字/,rule:'十字棱只有两张贴纸。核对底色朝下和侧色对中心；底色朝下已确定朝向正确，若侧色错就是位置错。不据此推断其他块能否归位。分别指出本轮的已满足项和未满足项。'},
  {cubeOnly:true,applies:/OLL|顶层定向/i,rule:'定向看顶色在顶层角块和棱块全部贴纸上的分布。顶面相同，侧贴上的顶色仍可能不同。无需参考侧面中心，勿引入位置排列或整体对齐作为定向判据。'},
  {cubeOnly:true,applies:/独立|参考图|验收|记忆/,rule:'先分清检验目标。只在检验迁移时用未练过的同难度案例，复用同样打乱不能确认迁移。核对已记的手顺时用原案例，无提示完成并记录，然后与标准手顺逐步比对。只回答当前所问的理由或方法。'},
  {cubeOnly:true,applies:/训练|计时|稳定|验收|测量/,rule:'一次记录只是一个样本，并非必然是极值。重复测试要保留失败记录，没给定标准时不要发明最低次数。'},
  {cubeOnly:true,applies:/慢拧|预判|配对|入槽/,rule:'在当前动作已经熟练时，把主要视线提前转到下一对的角块与棱块。目标是减少停顿，不限定目标块在哪层或强制动作。'},
] as const;

function topicOf(q:string){
  return domains.find(([,re])=>re.test(q))?.[0];
}

export function evidenceFrame(prior:readonly string[],question:string){
  const eligible=(q:string)=>!!q && q.length<=148 && !liveEvidence.test(q) &&
    !/换个话题|重新开始|另一个问题|新问题|忽略前面|只给数字|算式|公式|代码|分别列出|时政|患者|疼痛|司法|安全|今年|明年|去年|模型|系统|软件|手机|电脑|价格|花费|\d+\s*(?:元|克|米|%)|几倍|求值|等于多少|求解|报名|哪一年|哪一天|多少钱|有多少|第几|排行|比较价格|当前|本周|现在的|哪家|网址|网站|来源|查询|文献|推荐|规则|成绩单|视频|怎么用|网页|哪个牌|这张|哪一款|证明题|写一|步骤图|怎么算|软件下载|新闻|疾病|药物|投资|时事|政策|现任|预测|平台|登录|API|APP|程序|DNS|AO\d|三盲|计时器|手顺|训练器|练习页/i.test(q);
  if(!eligible(question) || !askEvidence.test(question) && !/风险|怎么|哪|调整|阶段|缩写|还要做|作用|什么|为何|理由|怎么看|理解|多久/.test(question))return;
  if(teachingBranch(prior,question))return;
  const chain=[question];
  let topic=topicOf(question);
  for(const row of prior.slice(-5).reverse()){
    if(/新话题|换个问题|另一个|重新开始/.test(chain[0]))break;
    if(!eligible(row) || chain.join('').length+row.length>500)break;
    const next=chain[0], prev=topicOf(row);
    // An amendment may cite the subject from an intervening factual
    // statement instead of restating the implication. Keep that statement
    // only if its subject also occurs in the amendment.
    const participant=topic==='logic' && /^(?:补充|追加|撤销|撤回)/.test(next) &&
      row.split(/[，,。；]/).some(part=>{const who=/^([一-龥]{2,5}?)(?:已经|已|没|未|有)/.exec(part)?.[1];return who && next.includes(who)});
    const governing=topic==='logic' && prev==='logic' && chain.length>1 &&
      /^(?:补充|追加|撤销|撤回)/.test(chain[1]) && /^(?:[一-龥]{2,5})(?:已经|已|没|未|有)/.test(next);
    if(!participant && !governing && !referent.test(next) && !(topic==='retention' && prev==='retention' && /延迟|隔|测验/.test(next)) && !(!topic && /[吗呢？?]|风险|结论|偏差|判断|验证/.test(next)))break;
    if(prev && topic && prev!==topic && ![prev,topic].includes('comparison') &&
       ![prev,topic].every(t=>['design','retention','dispersion'].includes(t)))break;
    if(!prev && !participant && !referent.test(row) && !/隔|(?:周|天|月|时)后|前提|条件|推[出断]|能否|能说|照着|态度|排列|还有|问题/.test(row))break;
    chain.unshift(row);
    if(prev && (!topic || topic==='comparison'))topic=prev;
  }
  const subject=chain.join(' ');
  if(!topic || topic==='comparison' && !/变量|条件|测[试量]|实验|干扰|归因|证明|公平|分组|处理组|相比.{0,10}影响/.test(subject))return;
  // Refuse unrelated follow-ups, including fresh personal or online requests.
  if(!topicOf(question) && !referent.test(question) &&
     !/代表|判断|隐患|结论|风险|缺陷|原因|验证|控制|指标|怎么做|怎么办|怎么改|检验|干扰|偏差|比较|更合适|还能|证明/.test(question))return;
  if(topic==='dispersion' && !/秒|用时|成绩|稳定性|波动|平均|失败|尝试|单次/.test(subject))return;
  if(topic==='stages' && !/CFOP|OLL|PLL|AUF|魔方|三阶/i.test(subject))return;
  if(topic==='notation' && !/魔方|面转|[URFDLB]'/.test(subject))return;
  if(!['stages','notation','dispersion'].includes(topic) && /魔方|PLL|F2L|OLL|三阶|盲拧|DNF|识别训练|还原/i.test(subject))return;

  const rules=claimRules(chain);
  if(!rules.length)return;
  return {topic,prior:chain.slice(0,-1),question,rules};
}

export function claimRules(turns:readonly string[]){
  const subject=turns.join(' ');
  const coaching=cube.test(subject);
  return bounds.filter(b=>b.applies.test(subject) &&
    (coaching || !('cubeOnly' in b)) &&
    !(b.applies===studySubject && /三盲|盲拧/.test(subject))).map(b=>b.rule);
}

// In a choice between inverse face turns, direction is defined by the
// observer. Do not resolve a changed viewpoint or any missing option.
export function faceDirection(question:string){
  if(question.length>86 || !/哪个|哪一[个种]|哪种/.test(question) ||
    /背面看|相反|反过来|不[是为对属]|不表示|并非|错误|哪个不|何时|顺着|相区别|解释|为什么|从.{0,5}看|不是|不算|举例|分别|两个都|还是说|旋转魔方|视频|链接|公式|动画|换手|演示|[0-9]/.test(question))return;
  const pair=question.match(/[URFDLB]'?/g);
  if(pair?.length!==2 || pair[0][0]!==pair[1][0] || pair[0]===pair[1])return;
  const direction=question.match(/[顺逆]时针/g);
  const face=pair[0][0];
  const side='上右前下左后'['URFDLB'.indexOf(face)];
  const labels=question.match(/[上下左右前后]面/g);
  if(direction?.length!==1 || !labels?.length || labels.some(s=>s!==side+'面') ||
     !question.includes('正对'+side+'面') || /[a-zA-Z]/.test(question.replace(/[URFDLB]'?/g,'')))return;
  const token=face+(direction[0]==='逆时针'?"'":'');
  return {face,direction:direction[0],answer:/只给|只要|只写/.test(question)?token:
    token+'。正对'+side+'面看，'+face+" 为顺时针，"+face+"' 为逆时针。"};
}
