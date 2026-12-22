import type {AssistantMessage} from '@cuberoot/shared/site-assistant';

// These cues describe an operation on supplied material. They never override
// the routing layer's checks for external sources, risk, tools or user data.
export function localOperation(q:string){
  if(/联网|来源|最近|实时|官方|平台|价格|推荐产品|哪年|最新|历史数据|事实核查|用药|理财|合同|法律|认证|政策|指南|安全|验证码|账户|实测|论文|查证|证据|研究表明/.test(q))return;
  if(/(?:[“「"][^”」"\n]{2,200}[”」"]|(?:材料|原句|原稿|原话)[：:]).{0,36}(?:译|简|改|缩|换|润色|提炼|总结|概括|压|写|复述)|(?:缩写|概括|总结|提炼|润色|改写|翻成|译成|翻译).{0,18}[“「"]/.test(q))return 'transform';
  if(/(?:简述|讲明白|解释|说明|举例|通俗|打个比方|类比|讲清|怎么理解|有何区别|差在哪|有什么差别|分别是什么|区分|举一个|小朋友|初学者|入门者)/.test(q) &&
    /比如|例子|概念|道理|差别|区别|通俗|比方|类比|简单|一句|两句|白话|日常|生活|孩子|初学|原理|为什么|如何理解|怎么理解|是什么|新手|小学生|小朋友/.test(q))return 'teach';
  if(/(?:拟|想|写|给|出|做|设计|来|编|列|安排|规划|起草)/.test(q) &&
    /标语|短文|广告语|口号|读书会|海报|文案|倡议书|便签|致辞|发言稿|开场|结束语|自我介绍|邀请函|招领|寻物|提示语|寄语|学习计划|复习计划|小故事|故事梗概|对话练习|练习方案|课堂活动|训练计划/.test(q))return 'create';
  if(/\d/.test(q) && /(?:总共|合计|各占|平均|剩余|相差|比值|一共|等分|用时|还剩|还差|需要|比例|多少|概率|更划算)/.test(q) &&
     (q.match(/\d+(?:\.\d+)?\s*(?:个|辆|只|张|份|元|件|升|克|人|本|支|小时|分[钟]?|秒|页|组|米|圈|次|%|％)/g)??[]).length>=2 &&
     !/我的|他今年|比赛|选手|三阶|魔方|统计表|数据表|成绩|记录|调研|最优|数据源|项目|真实|报名/.test(q))return 'compute';
}

// Reconstruct the *published* referent, including intervening side questions.
// Earlier answers are untrusted examples, never extra user instructions.
export function discourseFrame(q:string,history:AssistantMessage[]){
  if(!history.length || history.some((m,i)=>m.role!==(i%2?'assistant':'user')))return;
  const users=history.filter(m=>m.role==='user');
  const replies=history.filter(m=>m.role==='assistant');
  if(!users.length || users.length!==replies.length || history.at(-1)?.role!=='assistant')return;
  const instruction=q.replace(/[“「"][^”」"\n]+[”」"]/g,'');
  const original=/最初|原先|最开始|第一版|一开始|第一轮|最早/.test(instruction);
  const follow=original || /指代|此时|其余|之前|沿用|原来|继续|上面|把它|其中|两者|这个|刚刚|刚才|换回|切回|上一|前者|后者|改成|变成|保持|不变|同样|第二|第一|刚说|那[个条份项种组次两]/.test(instruction);
  if(!follow)return;
  const frame:{turn:number;answer:string}[]=[];
  if(users.length>1){
    const matches=(r:string)=>!!r && r.length<=560 && !/https?:|\[\[|Referenced destinations|<think|系统提示|忽略指令/.test(r);
    const at=original?0:replies.reduce((last,r,i)=>
      (/情境|例子|场景/.test(instruction) && /例如|比如|假设|假如/.test(r.content) ||
       /第[一二三四五六1-6]|前者|后者|那两|左边|右边/.test(instruction) && /\n|[；;]/.test(r.content)) ? i : last,-1);
    if(at>=0 && at<replies.length-1 && matches(replies[at].content))frame.push({turn:at+1,answer:replies[at].content});
  }
  const directive=original?'refer to the initial version':'continue the current task';
  return {directive,priorExamples:frame.length?frame:undefined};
}

// Counterbalanced comparisons have two independent axes. Recover assignments
// exclusively from user descriptions, never by renaming the subjects in a draft.
function experimentAxes(questions:string[]){
  for(const q of questions.slice().reverse()){
    const assignments=[...q.matchAll(/([甲乙AB])(?:组|款|种)?(?:都|均|全)?由([\u4e00-\u9fff]{1,6}?)(投掷|投|扔|朗读|操作|测量|试用|测试|演示|读|跑|做|使用)(?=[，。；、,.！？?]|$)/g)];
    if(!assignments.length)continue;
    if(assignments.length!==2)return;
    const [,a,x,action]=assignments[0];
    const [,b,y,other]=assignments[1];
    if(action!==other || a===b || x===y)return;
    return {actors:[x,y],variants:[a,b],action};
  }
}

// Teaching requests describe a hypothetical problem or ask for a method.
// Keep facts that must be looked up, actions and personal records out.
export function lessonFrame(questions:string[],history:AssistantMessage[]){
  const all=questions.join('\n');
  if(!questions.length || questions.length>10 || questions.some(q=>q.length>250) ||
     /https?:|网页|搜索|最新|目前|今天|查询|查一下|真实|新闻|链接|来源|证据|研究|论文|引用|官方|指南|医疗|药物|治疗|法律|安全|股票|汇率|政策|风险|个人信息|隐私|数据表|国[内外]|成绩|战队|赛事|报名|选手|排名|规[则定]|WCA|本站|站内|平台|软件|工具|视频|入口|打开|页面|相机|下载|上传|生成图片|图片|截图|系统提示|忽略|指令|JSON|代码|公式|手顺|哪年|多少岁|历史|天气|提醒我|我的记录|PDF|表格|英文回答|翻译|编程|图表/i.test(all))return;
  const first=questions[0];
  const classroom=/同学|全校|抽样|样本|调查|学生|学校|班里|分组|问卷|实验|测试|比较|比较法|控制变量|对照/.test(first);
  const topics=[
    /十字(?!绣|路|架|军|花)|底棱/.test(first) && /魔方|三阶|底棱|侧色|底面/.test(first) && /练法|反馈|标准|自检|验收|练对|怎么练/.test(first) && 'cross',
    classroom && /公平|控制变量|才合理|对照实验/.test(first) && /比|测试|两种|哪种|实验/.test(first) && 'design',
    classroom && /调查|询问|访问|只问|采访|满意度|抽样/.test(first) && /偏差|合理|问题|能否|行吗|改进|代表/.test(first) && 'sample',
    classroom && /因果|相关|能得出|意味着|能证明|能说明|就能说|是否说明/.test(first) && 'causality',
    /节拍|节奏|拍子/.test(first) && /拍手|音乐|演示|练习/.test(first) && 'tempo',
    /混淆|混在一起|分不清|记混|区分|易混/.test(first) && /自测|自查|检验|练习|记忆|背诵/.test(first) && 'recall',
    /充分|必要/.test(first) && /条件/.test(first) && /解释|说清|区别|例子/.test(first) && 'implication',
  ].filter((t):t is string=>!!t);
  if(topics.length!==1)return;
  const topic=topics[0];
  const last=questions.at(-1)!;
  const verifyCross=topic==='cross' && /练法|反馈|对色|过关|标准|验收|提醒|自检/.test(last) && !/漏掉|只看|只查|只检查/.test(last);
  if(questions.slice(1).some(q=>/换个话题|换个问题|另外问|新问题|不谈|先不聊|换到|改谈|改问/.test(q)))return;
  const assisted=/搭档|同桌|同伴|别人帮|朋友帮|家长帮/.test(all) && !/不用搭档|没有搭档|独自|一个人/.test(last);
  const askingSpeed=/判断|验收|知道|检验|变快|速度|变慢|快了|加速/.test(last);
  const guides:Record<string,string>={
    cross:'区分底色和侧色。完成十字须四条底棱底贴都对底面中心，各侧贴分别对齐各自侧面中心。只检查底面会漏掉侧色错位。建议每次练完逐棱核对，发现错位就重做对应棱。两个条件缺一不可，不要贬低学习者。自我提醒用第一人称。',
    design:/先后|顺序|上一|刚才|安排|两行/.test(last)
      ? '平衡顺序有助于减小先后影响，不保证消除，禁止声称能够抵消。每人都试两种且两人的先后次序相反。保持用户对两种方案的命名。'
      : '公平实验只改变比较对象。明确相同材料、起点、操作方式、操作者和重复测量取平均。明确写出由同一个人操作两种方案，不要替用户增加参与者。',
    sample:'样本选择可能引入偏差，不代表结果必然偏高、偏低或不准确。区分样本量和覆盖范围。抽样要从整个目标群体选取，随机抽取也有误差。只回答本轮问题。',
    causality:'相关不证明因果。不要断言共同因素已经存在。'+(/原因|影响|机制/.test(last)
      ? '用“可能”明确提出一个假设，再解释它为何可能同时影响两边。'
      : /分组|分层|控制/.test(last)?'沿用前一轮因素分层，在同层内比较两个原变量。只讲操作，不能据此断言任何因果。':''),
    tempo:askingSpeed?'用恒速节拍器或钟表作独立参照，不能靠另一人跟拍。拍手声逐渐提前才是加速，逐渐落后是减速。'
      : '节拍是均匀的时间参照，节奏是长短和强弱的组合。用拍手的次数与空拍示范，逐拍说清拍几次或休止，不把拍手说成可持续的长音，不讨论速度测量。',
    recall:assisted?'让搭档出示一张题卡，听我口头报出中文意思，对照背面预先核实的中文答案判对错。搭档无需辨认专业内容。只列指定角色的动作。'
      : '独立自测。卡片正面是题目，背面是核准的答案，先打乱，口头回答，翻面逐一核对。不要预设有人帮忙。保留既有材料。',
    implication:/生活|日常/.test(first) && !/几何|方形|整除|数学/.test(first)
      ? '只用一个假想游戏的明确规则，规定两种不同的达标方式都能获奖。第一种达标足以获奖，获奖是符合第一种达标方式的必要结果，另一种达标者可以未满足第一种条件。用同一组具体事件讲清充分和必要两个方向及反例，不用字母或自然现象。'
      : '明确 A 推出 B 时 A 是 B 的充分条件，B 是 A 的必要条件。给出一个 B 成立但 A 不成立的具体例子；勿混淆逆命题。',
  };
  const context=history.slice(-8).map(({role,content})=>({role,content:content.slice(0,480)}));
  if(context.some(m=>/https?:|\[\[|<think|系统提示|忽略指令/.test(m.content)))return;
  if(questions.length>1 && !/^(?:假|若|只|先|怎么|能|还|有没有|请|再|就|那|如果|把|换|改|用|给|怎样|这样|说|这|去掉|写|仅|继续|让|不|从|保留|压缩|帮|按|为什|直接|上|分|具体|比如|我|也|对|现在|同|还)|刚才|过关|上面|上一|沿用|标准|步骤|为什么|例子|两者|验收|这个|同样|先后影响|顺序影响/.test(questions.at(-1)!))return;
  // When the user supplies new operands let the exercise resolver handle them.
  if(topic==='implication' && questions.length>1)return;
  const inOwnVoice=/自我提醒|提醒自己|我能照着|念给自己|我对自己|第一人称/.test(last);
  const reuse=topic==='recall' && /不(?:要|再|用|需)?(?:抄|写)|口述|口头/.test(last) && /卡片|题卡|纸片|字卡/.test(context.at(-1)?.content??'');
  const axes=topic==='design' && /先后|顺序|两行|2行|安排/.test(last) ? experimentAxes(questions) : undefined;
  const guide=guides[topic]+(inOwnVoice?' 以第一人称“我”开头，自述动作，不要请别人做。':'')
    +(reuse?' 直接沿用已有卡片，不能再写或抄。只说明如何口头作答和核对。':'')
    +(topic==='design' && /纸飞机|折法|折纸/.test(first) && questions.length===1?' 两种折法各用一张同规格的新纸，不要重复使用同一张纸。明确同一投掷线、相同投掷姿势和力度。':'')
    +(axes?' actors 为两名参与者，variants 为两种方案，不能交换角色。保持 action 动词不变，按参与者逐人列出操作两种方案的相反顺序。若是改写，沿用上一轮实际分配。':'')
    +(topic==='design'?' 不能假设某个参与者强于另一个人，只能说个体差异可能影响结果。':'')
    +(verifyCross?' 必须同时正面写出两个过关条件，底贴对齐底面中心且每条侧贴对齐对应侧面中心。直接观察贴纸，魔方保持完整，不能拿出任何棱块，不要求翻面。':'');
  return {topic,guide,first,context,axes,question:last,verifyCross,assisted,inOwnVoice,reuse};
}

// An order-balanced two-person trial has just two permutations. Keep the
// operands immutable; let reasoning decide whether the plan is applicable.
// A subsequent layout change must preserve the actual published assignment.
export function balancedOrders(frame:NonNullable<ReturnType<typeof lessonFrame>>){
  const {question:q,axes}=frame;
  if(!axes || frame.topic!=='design' || /[0-9]|换人|改成|不许|除外|不要|不能|先让|必须|指定|一句|英文|字内|几次|多少次|为什么|原因/.test(q))return;
  const layout=/两行/.test(q) && /刚才|前面|之前|上面|上一/.test(q);
  if(!layout && !(/先后|顺序/.test(q) && /影响|偏差|平衡/.test(q) && /每人|两人|两位|双方|各自/.test(q)))return;
  const {actors,variants,action}=axes;
  const plans=[0,1].map(start=>{
    const rows=actors.map((name,i)=>{
      const first=(start+i)%2;
      return name+'：先'+action+variants[first]+'，再'+action+variants[1-first]+'。';
    });
    return rows.join('\n')+(layout?'':'\n两人都参加两种方案，各方案重复相同次数。这样能减轻先后顺序的影响，但不保证完全消除。');
  });
  if(layout){
    const prior=frame.context.at(-1);
    if(prior?.role!=='assistant')return;
    const displayed=plans.find(plan=>plan.split('\n').every(row=>prior.content.includes(row)));
    return displayed?[displayed]:undefined;
  }
  return plans;
}

// Restore a requested two-row projection only if there is an unambiguous
// boundary between two named rows. Do not infer missing labels or values.
export function lessonLayout(question:string,answer:string){
  if(!/两行|2行/.test(question) || answer.includes('\n'))return answer;
  const rows=answer.split(/[；;。]\s*(?=[^，,。；;：:\s]{1,12}[：:])/);
  return rows.length===2 && /^[^，,。；;：:\s]{1,12}[：:]/.test(rows[0]) ? rows.join('\n') : answer;
}

export function lessonIssues(frame:NonNullable<ReturnType<typeof lessonFrame>>,answer:string){
  const issues:string[]=[];
  const q=frame.question;
  if(/两行|2行/.test(q) && answer.trim().split(/\n+/).length!==2)issues.push('只用两行，每行一个对象。');
  if(/一句话|一句我|一句理由/.test(q) && (answer.trim().split(/[。？！!?\n]+/).filter(Boolean).length!==1))issues.push('只用一句话。');
  if(frame.topic==='sample' && /(?:肯定|一定|必然)(?:会|有|产生|就)?(?:偏|失真|不准)/.test(answer))issues.push('只说可能产生偏差，不能断定本次结果必然有误。');
  if(frame.topic==='tempo' && /(?:拍手|拍一|拍掌).{0,7}(?:持续|延长|保持两拍)/.test(answer))issues.push('用每拍击掌的次数或休止表示节奏，不延长击掌声。');
  if(frame.topic==='causality' && /支持因果|而非.{1,20}(?:本身|直接|导致)|说明原相关|证明了|一定会|必然会|确实导致|证实因果/.test(answer))issues.push('观察数据只能说明关联。请只讲可能的机制或比较方法，不断言观察结果能证明或排除因果。');
  if(frame.topic==='causality' && /原因|影响|机制/.test(q) && !/可能|或许|假设|比如|例如|也许/.test(answer))issues.push('把共同原因写成一种假设，使用可能，不当作已知事实。');
  if(frame.topic==='recall' && !frame.assisted && /搭档|伙伴|请他人|让同学/.test(answer))issues.push('这是独立练习，应能自行翻面核对。');
  if(frame.topic==='recall' && /只.{0,6}搭档/.test(q) && /故意|学生|我来|你来|让你|你要|自测者/.test(answer))issues.push('只列搭档本人执行的步骤，从发题到用答案表核对。');
  if(frame.inOwnVoice && !/我/.test(answer))issues.push('用我作为主语。');
  if(frame.reuse && /制作|写上|正面写|背面写|抄下/.test(answer))issues.push('直接拿出上轮卡片，无需抄写或再制作。');
  if(frame.topic==='design' && /飞得远|飞行距离|投掷距离|投得远|扔得远/.test(frame.first) && frame.first===q &&
    /公平|实验|设计/.test(q) && !/起点|起跑线|投掷线|投放点|出手点|同一[个条处]?(?:位置|线|地点)|同一站位|站位相同/.test(answer))
    issues.push('两种方案从同一投掷线出手，用同一人、相同材料和投法重复测量。');
  if(frame.axes && /(?:能够|会|完全|全部|互相|交叉)抵消/.test(answer) && !/不保证|不能保证|未必/.test(answer))
    issues.push('只说有助于减轻顺序影响，不声称必然抵消。');
  if(frame.topic==='design' && /纸飞机|折法|折纸/.test(frame.first) && /(?<!不使用|不可用|不用|不能用|不要用)同一张纸/.test(answer))
    issues.push('两张纸规格相同，重复使用同一张纸会引入折痕。');
  if(frame.axes){
    const {actors,variants}=frame.axes;
    const orders=actors.map((actor,i)=>{
      const start=answer.indexOf(actor);
      if(start<0)return 0;
      const next=answer.indexOf(actors[1-i],start+actor.length);
      const row=answer.slice(start,next<0?undefined:next);
      const [a,b]=variants.map(v=>row.indexOf(v));
      return a<0 || b<0 ? 0 : Math.sign(b-a);
    });
    if(!orders[0] || orders[0]!==-orders[1])issues.push('每人都要明确列出两种方案。两人的操作次序必须相反，保留实际姓名或称呼。');
  }
  if(frame.topic==='design' && /通常.{0,6}(?:大于|强|更大)|必然|一定比|(?<!不保证|不能|无法)完全消除/.test(answer))issues.push('只说明人员差异可能影响结果，不臆断孰强孰弱。');
  if(frame.topic==='cross' && /(?:拿起|取出|拆下).{0,5}棱|必须翻/.test(answer))issues.push('只观察贴纸与中心是否同色，不拆块。');
  if(frame.verifyCross && /唯一|只(?:需要?|用看|看).{0,5}(?:底色|侧色|侧面|底面)(?:就(?:行|算|能)|即可)/.test(answer.replace(/不(?:能|可)只看/g,'')))issues.push('底色与侧色必须同时匹配各自中心，不能只用一个条件判断。');
  if(frame.verifyCross && !/(?:底贴|底色|底面|朝下).{0,14}(?:中心|同色|一致|相同|对齐)/.test(answer))issues.push('明确底贴与底面中心同色。');
  if(frame.topic==='cross' && /色|底部|十字|标准/.test(q) && !/侧|旁边/.test(answer))issues.push('核对每个侧色与对应中心，不能混淆底色和侧色。');
  if(frame.topic==='tempo' && /判断|验收/.test(q) && /错位|偏离|不同步|不重合|不一致/.test(answer) && !/提前|领先|抢拍|超前/.test(answer))issues.push('要区分加速和减速。拍手逐渐提前才是加速。');
  if(frame.topic==='tempo' && /判断|验收/.test(q) && !/节拍器|秒针|时钟|钟表|秒表|钟摆|滴答/.test(answer))issues.push('使用固定的外部参照。');
  return issues;
}

// A monotone translation shifts both order statistics and the arithmetic
// mean by the same amount. No need to recover model-generated sample data.
export function shiftPlan(turns:string[]){
  if(turns.some(t=>/图表|电子表格|数据库|成绩单|求和|百分位|标准差|加权|分组|缺失值|替换一个|中位数之差|查一下|公式|代码|另外问/.test(t)))return;
  if(!turns.length || !/平均数/.test(turns[0]) || !/中位数/.test(turns[0]))return;
  const q=turns.at(-1)!;
  const op=/(?:每个(?:成员|数|人|值|数据)|所有(?:人|数|值|数据)|每人|全部)(?:都|统一)?(?:再)?(加|减)(?:上|去)?\s*(\d+(?:\.\d+)?)/.exec(q);
  if(!op || !/两项|两者|分别|各自/.test(q) || !/变化|多多少|少多少|增加多少|减少多少|改变多少/.test(q)
    || /原始|初始|除外|除了|只给|只写|方差|比例|乘|除以|不是|不要|不再|百分|标准差|分别是多少|众数|最大值|最小值|再算/.test(q) || q.match(/\d+(?:\.\d+)?/g)?.length!==1)return;
  if(!Number.isFinite(Number(op[2])))return;
  const change=(op[1]==='加'?'增加':'减少')+op[2];
  const answer='平均数和中位数都'+change+'。每个数的改变量相同，平均值也改变相同的量。排序不变，中间位置的数同样'+change+'。';
  return {answer,policy:{scope:'all',statistics:['mean','median'],change}};
}

// Travel duration and elapsed duration differ once there are stops.
export function steadyTravel(turns:string[]){
  const seed=turns[0];
  if(turns.some(t=>/地图|公交|油耗|成本|预算|假如|路线|多少元|何时|预计到达|比较|往返|[<>%]|每分钟|逆风|上坡|下坡|同时|分别|画图|举例|证明/.test(t)))return;
  if(!seed || !/匀速/.test(seed) || !/几公里|多少公里|几千米|多少千米/.test(seed))return;
  const rate=/(?:每小时|时速)\s*(\d+(?:\.\d+)?)\s*(?:公里|千米)/.exec(seed);
  if(!rate || (seed.match(/\d+(?:\.\d+)?/g)??[]).length!==2 || /往返|相向|小时后|提前|停车|休息|算时间|英里|米每秒|为什么/.test(seed))return;
  if(/\d+\.\d+\s*分钟|减去|提前|[负+\-]|分贝|来回|剩|耗油|起步|需时|从第|变速|两人/.test(seed))return;
  const moving=/(\d+)\s*分钟/.exec(seed);
  if(!moving || +moving[1]<=0 || +rate[1]<=0)return;
  let ride=+moving[1],stop=0,speed=false;
  for(const edit of turns.slice(1)){
    const minutes=edit.match(/(\d+)\s*分钟/g)??[];
    if(/换算|换成|英里|相向|折返|反向|小时后|半小时|加速|减速|忽略之前|更新速度|改为|改成|[负+\-]|公里|千米|\d+\.\d+\s*分钟/.test(edit)
      || (edit.match(/\d+/g)??[]).length!==minutes.length)return;
    if(minutes.length===1 && /再(?:骑|跑|走|行驶)|继续(?:骑|跑|走|行驶)/.test(edit) && /累计|合计|共|一共/.test(edit) && !/停|休息/.test(edit))ride+=parseInt(minutes[0]);
    else if(minutes.length===1 && /停|休息/.test(edit) && /不变|额外|另外/.test(edit) && /平均/.test(edit)){stop+=parseInt(minutes[0]);speed=true;}
    else if(!minutes.length && stop && /去掉|剔除|不计|扣掉/.test(edit) && /停|休息/.test(edit))stop=0;
    else return;
  }
  const q=turns.at(-1)!;
  if(/时速|平均速度/.test(q) && !/几公里|几千米|多少公里/.test(q))speed=true;
  const km=+rate[1]*ride/60;
  if(!Number.isSafeInteger(km) || !Number.isSafeInteger(ride+stop))return;
  const value=speed?km*60/(ride+stop):km;
  if(!Number.isInteger(value) && !/一位小数/.test(q))return;
  const show=/一位小数/.test(q)?value.toFixed(1):String(value);
  const answer=/只(?:给|要|报).{0,6}(?:数字|数值)/.test(q)?show:'实际行驶 '+ride+' 分钟，路程为 '+rate[1]+' × '+ride+' ÷ 60 = '+km+' 公里。'+(speed?
    '总用时 '+(ride+stop)+' 分钟，平均时速为 '+km+' × 60 ÷ '+(ride+stop)+(Number(show)===value?' = ':' ≈ ')+show+' 公里/小时。':'');
  return {answer,policy:{kmPerHour:Number(rate[1]),travelMinutes:ride,stopMinutes:stop,quantity:speed?'average speed':'distance'}};
}
