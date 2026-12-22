import { assistantPhraseWords, isAssistantNavigationTarget, type AssistantAnswer } from '@cuberoot/shared/site-assistant';

type Label = {zh:string; en:string};
type Feature = {path:string; hint?:Label};

// These are different operations on different inputs. An algorithm alone
// supplies neither the initial cube state nor the timestamps of a solve.
const playback:Feature = {path:'/sim',hint:{
  zh:'把公式粘贴到「解法」，用「上一步」「下一步」逐步查看转动，也可以连续播放。',
  en:'Paste the algorithm into Solution. Use Step back and Step forward to inspect each move, or play it continuously.',
}};
const stages:Feature = {path:'/timer',hint:{
  zh:'打开带有转动记录的三阶成绩，在成绩详情看自动分段和分步分析。只有用时或一串公式，不能据此还原每段耗时。',
  en:'Open a 3×3 result with recorded moves to see the automatic stage breakdown in the solve details. A time or an algorithm alone cannot give you stage times.',
}};
const video:Feature = {path:'/frame-count?mode=detector',hint:{
  zh:'导入三阶还原视频，核对打乱和还原区间，再查看识别出的转动和分段。遮挡或画面不清时可能无法识别。',
  en:'Import a 3×3 solve video, check the scramble and solve interval, then review the detected moves and stages. Occlusion or blurry footage can prevent detection.',
}};
const commutator:Feature = {path:'/alg/commutator',hint:{
  zh:'输入三阶公式，尝试分解成换位子记号，也可以反向展开。',
  en:'Enter a 3×3 algorithm to look for a commutator decomposition or expand commutator notation.',
}};
const cross:Feature = {path:'/alg/3x3/cross',hint:{
  zh:'选择十字，在「最优解」模式对照答案，或在「智能魔方」模式连接魔方练习。',
  en:'Select Cross. Use Optimal solution to compare solutions or Smart cube to connect your cube and practise.',
}};
const frames:Feature = {path:'/frame-count',hint:{
  zh:'导入录像，逐帧标出起止位置得到用时。算 TPS 还需要步数，用步数除以用时（秒）。',
  en:'Mark the start and end frames to measure time. For TPS, divide the move count by elapsed seconds.',
}};

// Accept reordering and fillers, but require every word to belong to the
// operation. A request for a different capability must not get a partial yes.
const stepDescription=assistantPhraseWords(`
  我 想 有 能 可以 支持 用 自动 自动地 自动化 在线 帮我 给我 把 将 输入 粘贴 进去 后 站里 一招一招 单步 拆 录了 一把 在哪儿 看 一条 一段 一次 一串 每个 每一步 的 出 来
  三阶 魔方 智能魔方 蓝牙魔方 计时器 成绩详情 转动记录 公式 还原 复原 解法 步骤 过程 动作 转动 顺序
  分解 拆解 拆分 拆开 切分 分成 分段 阶段 按 成 为 并 分步 分析 逐步 一步 一步地 逐招 逐个动作 一步一步 一步步 播放 演示 查看 回放 看 展示 显示
  cfop cross f2l oll pll 十字
  automatically automatic break down split a an my the cube algorithm solution solve moves into individual steps
  go stage breakdown by stages smart cube turn turns step - move play back through see show me
`);
const pairedTools=assistantPhraseWords(`
  我 想 要 请 在 用 cuberoot 你们 网站 本站 上 站内 智能魔方 连接 连 计时器 练 练习 十字 最优 解
  再 顺便 给 我 的 三阶 录像 视频 数帧 逐帧计时 算 tps 和 还有 以及 这 两个 功能 分别 哪个 页面 哪里 直接 发 链接 入口
`);

// Keep the complete object of a capability question. Only strip a request
// wrapper; unsupported qualifiers must survive for the product-help route.
const site=/^(?:在)?(?:你们的?网站|这个平台|平台|网页端|咱们网站|你们站|这个网站|这个站|网站|本站|站内|这里|这儿|你们这儿?|你们|咱们|cuberoot(?:网站)?)(?:上|里)?的?/;
const request=/^(?:是否(?:有|可以|能够?|支持|提供|具备)|有没有|有无|有|提供|具备|支持不支持|支持|能否|能不能|能够|可不可以|可以|能|(?:在)?哪(?:里|儿)(?:能|可以|有))/;
function availabilityTopic(text:string) {
  const english=/^(?:(?:does (?:this site|the website|cuberoot|it)|do you) (?:have|offer|support)|is there|can (?:i|cuberoot|this site)) (.+)$/.exec(text);
  if(english)return english[1].replace(/ (?:on (?:this site|cuberoot)|here)$/,'').replace(/ (?:feature|tool)$/,'');
  let zh=text.replace(/\s+/g,'').replace(/^(?:请问一下|请问|我想知道|想问一下|想问问)[,:]?/,'')
    .replace(site,'').replace(/[,?。](?:如果有|有的话)?[,]?(?:请|麻烦)?(?:直接)?(?:给|发|提供)(?:我)?(?:一下|个|一个)?(?:跳转)?(?:链接|入口)$/,'')
    .replace(/(?:[吗么嘛呢])?[,?](?:还)?能(?:否)?算tps[吗么]?$/,'算tps');
  // Keep only recognised background clauses. Do not discard an arbitrary
  // first half: it could contain another request or an exclusion.
  zh=zh.replace(/^(?:(?:我和朋友|我们)(?:在不同城市|不在一起|异地)|(?:我)?想(?:看[看下]?全球比赛分布|从头学三阶|入门三阶)),/,'');
  // Convert trailing questions ("复盘有吗", "想练十字，有这个功能吗")
  // without treating a bare instruction to open a page as an inquiry.
  const suffix=/,?(?:支持吗|有吗|有没有|能用吗|有这(?:个|项|种)功能吗|(?:的)?功能(?:在哪儿?|在哪里|怎么用|怎么打开)|在哪[里儿]?看|本站能做吗)$/;
  if(suffix.test(zh))zh=zh.replace(suffix,'');
  else if(!request.test(zh)){
    if(!/,(?:在哪里|在哪儿|能|可以|有)|(?:能|可以|有).+[吗么]$/.test(zh))return;
  }
  return zh.replace(request,'').replace(site,'').replace(/^(?:一个|一种|个|用本站|我想|我只想)/,'')
    .replace(/^(?:帮我找|给我发?|发我)(?:一个|个|一下)?/,'')
    .replace(/^(?:同时)?(?:找到|找|直接|地方|提前)/,'')
    .replace(/(?:这)?(?:两个|这[个项种])?(?:的?(?:功能|工具|页面|入口|链接|模块))?(?:可以用)?(?:[吗么嘛呢])?$/,'');
}

const solverHint={
  zh:'按实物填好各面的颜色，再求解查看还原步骤。',
  en:'Fill in the sticker colours from your puzzle and solve to see the moves.',
};
const aliases:ReadonlyArray<[RegExp,string]>=[
  [/^(?:用摄像头)?录制复盘视频$/, '/frame-count?mode=record'],
  [/^(?:三阶)?赛前训练$/, '/comp-sim'],
  [/^(?:三阶)?层先法教程$/, '/tutorial/lbl'],
  [/^(?:三盲|盲拧)记忆训练$/, '/alg/3bld/memo'],
  [/^sq-?1奇偶(?:性)?小游戏$/, '/alg/sq1/parity-game'],
  [/^(?:批量生成|一次生成(?:很多|多)条)打乱$|^generate scrambles in bulk$/, '/scramble/gen?mode=batch'],
  [/^(?:把)?比赛打乱(?:排版)?打印$/, '/scramble/gen?mode=comp'],
  [/^(?:远程|在线)?联机对战计时$/, '/timer?players=net'],
  [/^(?:选手)?成绩排名$/, '/wca/results?tab=rank'],
  [/^(?:wca)?比赛列表$/, '/wca/comp?view=list'],
  [/^(?:比赛)?地球仪模式$/, '/wca/comp?view=globe'],
  [/^(?:用)?卡片模式(?:浏览|查看)比赛$/, '/wca/comp?view=card'],
  [/^(?:能)?(?:看|查看|查)?战队成员$/, '/wca/teams'],
  [/^(?:查看|查|看)?wca(?:竞赛)?规则原文$/, '/regulation/full'],
  [/^(?:看|查看)?我收藏的复盘$/, '/recon?favorites=true'],
  [/^魔方(?:型号)?参数对比$/, '/cube-history?view=compare'],
  [/^(?:切换|更换)?主页壁纸$/, '/appearance'],
  [/^查看历史会议$/, '/meet?view=past'],
];

function namedFeature(subject:string, lookup:(s:string)=>ReadonlySet<string>|undefined):Feature[]|undefined {
  const topic=subject.replace(/^(?:an?|the) /,'').replace(/^(?:practi[cs]e|learn) /,'').replace(/×/g,'x');
  if(/^(?:自动)?(?:分解|拆解|分段)$/.test(topic))return [playback,stages,commutator];
  if(/^(?:在)?模拟器(?:里|上)?画(?:箭头|图)$/.test(topic))return [{path:'/sim?tool=draw',hint:{
    zh:'在绘图模式中选择三阶魔方，使用立体视图，展开「箭头标注」。',
    en:'In drawing mode, choose a 3×3 cube and expand Arrow annotations in a 3D view.',
  }}];
  const decomposition=/^(?:自动)?(?:把)?(?:三阶)?(?:公式|解法)?(?:分解(?:成|为))?(?:换位子|交换子)(?:记号)?(?:展开|分解|拆解|分解器)?$/;
  if(decomposition.test(topic) || /^(?:可以)?分解(?:三阶)?公式(?:为|成)换位子$|^commutator(?: decomposition)?$/.test(topic))return [commutator];
  if(/^(?:用|导入)?(?:三阶)?(?:视频|录像)(?:自动)?(?:复盘|识别转动|分段|分析还原步骤)$|^(?:自动)?(?:复盘|分析)三阶(?:还原)?(?:视频|录像)$|^video reconstruction$/.test(topic))return [video];
  if(/^(?:给)?(?:三阶)?(?:录像|视频)?(?:数帧|逐帧计时)(?:功能)?(?:算tps)?$|^逐帧(?:量|看)(?:一下)?(?:复原|还原)用了多久$|^count frames$/.test(topic))return [frames];
  if(/^(?:用|连接?)?(?:智能魔方)?(?:来)?(?:练习?)?(?:三阶)?(?:十字(?:最优解?|最少步)|最优十字)(?:的)?(?:专项)?(?:训练|练习)?$|^optimal cross trainer$/.test(topic))return [cross];
  const split=/分解|拆解|拆分|拆开|切分|分段|分成|分步分析|分步还原|break down|split|stage breakdown/.test(topic);
  const play=/逐步|逐招|逐个动作|一步一步|一步步|一招一招|单步|分步(?:播放|演示|查看|回放)|播放公式|公式播放|step[ -]by[ -]step|move by move/.test(topic);
  if((split||play) && stepDescription(topic)){
    if(/智能魔方|蓝牙魔方|计时器|成绩详情|smart cube/.test(topic))return [stages];
    if(/公式|解法|还原步骤|还原过程|复原步骤|algorithm|solution|solve moves/.test(topic)){
      if(/cfop|阶段|stages/.test(topic))return [stages];
      return play?[playback]:[playback,stages];
    }
  }
  const solve=/^(?:给|按我手上)?(二阶|三阶|2x2|3x3)(?:魔方| cube )?(?:有|的颜色)?(?:在线|自动)?(?:涂色|填色)?(?:求解器?|生成还原步骤|solver)$/.exec(topic);
  if(solve)return [{path:'/scramble/solver?event='+(/二|2/.test(solve[1])?'222':'333'),hint:solverHint}];
  if(/^(?:用)?(?:连接?)?(?:蓝牙|智能)魔方(?:连接?)?(?:计时器?|训练)$|^(?:计时器能)?(?:连接?|接)(?:蓝牙|智能)魔方$/.test(topic))
    return [{path:'/timer',hint:{zh:'在计时器中连接兼容的智能魔方。',en:'Connect a compatible smart cube in the timer.'}}];
  const players=/^([二两三四234])(?:个)?人(?:共用一台设备|同屏|同时|同机)?计时(?:器|的模式)?$/.exec(topic);
  if(players){
    const count=players[1].replace('两','二');
    return [{path:'/timer?players='+(Number(count)||'零一二三四'.indexOf(count))}];
  }
  const recognition=/^(?:三阶)?(?:练习?)?(?:三阶)?([a-z0-9]+)(?:识别(?:训练|练习)?| recognition(?: trainer)?)$/.exec(topic);
  if(recognition)return [{path:'/recognize/'+recognition[1]}];
  const library=/^(?:看)?(?:三阶)?([a-z0-9]+)的?公式库$/.exec(topic);
  if(library || /^(?:三阶)?cfop公式$/.test(topic)){
    const set=library?.[1]??'cfop';
    return (set==='cfop'?['f2l','oll','pll']:[set]).map(s=>({path:'/alg/3x3/'+s}));
  }
  const sim=/^(?:模拟(?!器)(.+)|(.+?)的?模拟器)$/.exec(topic);
  const key=sim?(sim[1]??sim[2]).replace(/^sq-1$/,'sq1').replace(/^五魔方$/,'五魔')+'模拟器':topic;
  const alias=aliases.find(([pattern])=>pattern.test(key));
  if(alias)return [{path:alias[1]}];
  const matches=lookup(key);
  if(matches?.size && matches.size<=5)return [...matches].map(path=>({path}));
}

// Only the immediately following compatible noun may supply an omitted
// suffix ("二阶和三阶求解器"). Resolve every part before answering yes.
function resolveFeatures(topic:string, lookup:(s:string)=>ReadonlySet<string>|undefined) {
  const subjects=topic.split(/和|、|以及|与| and /);
  if(subjects.length>5)return;
  const unique=new Map<string,Feature>();
  for(let i=subjects.length-2;i>=0;i--){
    const suffix=/^(?:二阶|三阶|[a-z0-9]+)(求解器|公式库|识别训练|识别|模拟器)$/.exec(subjects[i+1])?.[1];
    if(suffix && /^(?:二阶|三阶|[a-z0-9]+)$/.test(subjects[i]))subjects[i]+=suffix;
  }
  for(const subject of subjects){
    const features=namedFeature(subject,lookup);
    if(!features?.length || features.length+unique.size>5)return;
    for(const feature of features)unique.set(feature.path,feature);
  }
  return [...unique.values()];
}

export function featureReply(lang:keyof Label,destinations:ReadonlyMap<string,Label>,features:Feature[],intro:Label={zh:'有。',en:'Yes.'}):AssistantAnswer|undefined {
  const actions:NonNullable<AssistantAnswer['actions']>=[];
  const lines:string[]=[];
  for(const {path,hint} of features) {
    const title=destinations.get(path);
    if(!title || !isAssistantNavigationTarget(path) || (path!=='/dev/changelog' && /^\/(?:admin|dev|teachers)(?:\/|$)/.test(path)))return;
    const action={id:'nav:'+path,href:path,title:title[lang]};
    actions.push(action);
    lines.push((features.length>1?actions.length+'. ':'')+'[['+action.id+']]'+(hint?' '+hint[lang]:''));
  }
  return {answer:[intro[lang],...lines].filter(Boolean).join('\n'),actions,
    sources:actions.map(action=>({...action,read:false})),navigation:actions.length>1?'choose':'link'};
}

// Use only exact public catalog matches for generic existence questions.
// In particular, a page title in a longer claim is not proof of that claim.
export function siteFeatureAnswer(
  question:string, lang:keyof Label, destinations:ReadonlyMap<string,Label>,
  lookup:(subject:string)=>ReadonlySet<string>|undefined,
):AssistantAnswer|undefined {
  if(question.length>220 || /翻译|改写|引用|“|「|比赛中|为什么|开发|源码|\b(?:translate|rewrite|why)\b/i.test(question))return;
  const q=question.normalize('NFKC').trim().replace(/[。?!.]+$/u,'').toLowerCase();
  const compact=q.replace(/\s+/g,'');
  const reply=(features:Feature[],intro?:Label)=>featureReply(lang,destinations,features,intro);
  if(/^(?:change|switch)(?: (?:the |your )?language)? to english$/.test(q))
    return {answer:'I can reply in English. To change the website language, open Settings (设置), select Language (语言) and choose English.',sources:[]};
  if(/^(?:请|为我|帮我)?(?:解释|介绍)(?:一下)?wca(?:的)?(?:比赛|竞赛)?规则$/.test(compact))
    return reply([{path:'/regulation/rules'},{path:'/regulation/full'}],{
      zh:'WCA 规则规定了正式比赛怎样进行，包括器材要求、观察和计时、成绩判定及各项目的特殊要求。初次参赛建议先看第 3 条的魔方要求和附则 A 的速拧流程，再查对应项目的附则。',
      en:'The WCA Regulations cover equipment, inspection, timing, judging and event-specific procedures. Start with Article 3 on puzzles and Article A on speed solving, then check the article for your event.'});
  if(/^(?:本站|网站|cuberoot)?(?:最近|近期)(?:有|上线了)(?:什么|哪些)新功能(?:上线)?$/.test(compact))
    return reply([{path:'/dev/changelog'}],{zh:'可以按日期查看本站更新日志。日志记录的是项目改动，不能仅凭提交时间确认每项功能的上线时间。',en:'Browse the site changelog by date. A recorded change alone does not establish when a feature went live.'});
  if(/^(?:你(?:都)?(?:可以|能)做些?什么|你有哪些功能|本站有哪些功能|what can you do)$/.test(q))
    return reply([{path:'/site'}],{zh:'我能帮你查公式和比赛、分析成绩、安排练习，也能直接给你站内工具的链接。所有入口见站点目录。',en:'I can find algorithms and competitions, analyse results, suggest practice and link to tools in the site directory.'});
  if(/^(?:i want to learn |show me |我想学)?(?:1|one)[ -]?look tcp (?:for |on )?fto$/.test(q))
    return reply([{path:'/alg/fto/tcp'},{path:'/alg/fto/1l3t'}],{
      zh:'TCP 是三角组合与排列。如果你想一步完成最后三个三角，请看 1L3T。',en:'TCP is Triangle Combination and Permutation. For the last three triangles in one look, use 1L3T.'});
  if(/^(?:怎么|如何|在哪)?(?:修改|更换|设置|换)?(?:该网站|本站|网站|主页)?的?(?:壁纸|主页背景|全站背景)$/.test(compact))return reply([{path:'/appearance'}],{zh:'打开「外观」，在「全站背景」中选择静态或动态背景。',en:'Choose a homepage background in Appearance.'});
  if(/(?:十字最优|最优十字)/.test(compact) && /数帧|逐帧计时/.test(compact) && /哪个页面|入口|链接/.test(compact) && pairedTools(compact)){
    const tools=[cross,frames];
    if(compact.search(/数帧|逐帧计时/)<compact.indexOf('十字'))tools.reverse();
    return reply(tools,{zh:'这两项都有。',en:'Both are available.'});
  }
  // Check known limitations before matching any positive feature in the question.
  const subject=compact.replace(site,'').replace(/^我/,'');
  const videoAttachment=/^(?:能否|能不能|可以|能)(?:在)?(?:这个)?(?:聊天里|聊天框|对话里|给你|向你)?(?:直接)?(?:上传|传|发送|发给你|发)(?:一段|一些|个)?(?:视频|录像)(?:给你)?(?:帮忙看)?吗?$/;
  if(videoAttachment.test(subject) || /^can i (?:give|send|upload|show) (?:(?:you|u) )?(?:some |a )?videos?(?: to you| here| to (?:this|the) chat)?$/.test(q))
    return reply([video],{zh:'聊天里暂不支持直接上传视频，可以发关键帧截图。要分析还原录像，请用视频复盘。',en:'This chat accepts images, not video files. Send key frames here or use video reconstruction for solve footage.'});
  const timing=/^(?:可以|能否|能不能)?(?:只靠|只用|仅凭|只有|只知道)(?:一条|一串)?(?:公式|解法|总用时),?(?:能|可以)?(?:自动)?(?:知道|反推出|计算|算出|分析|推断|还原)(?:每个阶段|各阶段|每段|分段|每一步|(?:十字|cross|f2l|oll|pll)(?:和(?:十字|cross|f2l|oll|pll))?)(?:的)?(?:用时|花了多少时间|各?用了几秒)吗?$/;
  if(timing.test(subject))
    return reply([stages],{zh:'不能。需要带时间的转动记录。',en:'No. Time-stamped moves are required.'});
  const filter=subject.replace(/^(?:能否|能不能|可以|能)/,'').replace(/吗$/,'');
  if(/^(?:战队(?:名单|目录)?(?:能否|能不能|可以|能)?按城市筛选|按城市筛选战队(?:名单|目录)?)$/.test(filter))
    return reply([{path:'/wca/teams'}],{zh:'不能按城市筛选。战队页可以按厂商和战队查看选手名单。',en:'There is no city filter. Browse members by brand and team.'});
  const topic=availabilityTopic(q) ?? (/^[二三]阶求解$/.test(compact)?compact:undefined);
  if(!topic || /另外|还是|除了|不想|不需要|不要|不能|是否需要|并且|顺便|\b(?:or|without|except)\b/.test(topic))return;
  const features=resolveFeatures(topic,lookup);
  if(!features?.length)return;
  if(/^(?:自动)?(?:分解|拆解|分段)$/.test(topic))
    return reply(features,{zh:'你想逐步看公式、分析还原阶段，还是分解成换位子？',en:'Do you want to step through moves, analyse solve stages or find a commutator?'});
  if(features.includes(playback) && features.includes(stages))
    return reply(features,{zh:'有。模拟器可以逐步演示公式，计时器可以自动分段分析还原记录。',en:'Yes. Use the simulator for individual moves or the timer for automatic solve stages.'});
  return reply(features);
}
