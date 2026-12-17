import { z } from 'zod';
import { siteFeatureAnswer } from './site_assistant_availability.js';
import type { ReadAssistantIntent } from './site_assistant_intent_read.js';
import { pinyin } from 'pinyin-pro';
import { PAGE_META } from '@cuberoot/shared/page-catalog';
import { ADMIN_INTERNAL_ROUTES, SITE_DIRECTORY_GROUPS, SITE_DIRECTORY_TEXTS } from '@cuberoot/shared/site-directory';
import { ALG_CATALOG } from '@cuberoot/shared/alg-catalog';
import { ASSISTANT_FEATURE_LINKS, ASSISTANT_MODE_DESTINATIONS, assistantOpenTarget, assistantTrainingLinkMode, assistantLinkedPageCommand, assistantLearningDestinations, isAssistantPracticeDestination, assistantPracticeNavigation, assistantMenuSelection, assistantPhraseWords, type AssistantAnswer, type AssistantMessage } from '@cuberoot/shared/site-assistant';

type Lang = 'zh' | 'en';
const normalize = (value:string) => value.normalize('NFKC').toLowerCase().replace(/[。．.!！?？]+$/u,'').replace(/\s+/g,'').trim();
const destinations = new Map<string,{zh:string;en:string}>();
const byName = new Map<string, Set<string>>();
function register(path:string, title:{zh:string;en:string}, aliases:string[] = []) {
  destinations.set(path,title);
  for (const value of [title.zh,title.en,...aliases]) {
    const key=normalize(value);
    const matches=byName.get(key) ?? new Set();
    matches.add(path);
    byName.set(key,matches);
  }
}
for (const group of SITE_DIRECTORY_GROUPS) for (const entry of group.entries) {
  if (entry.internal && !('adminOnly' in entry && entry.adminOnly) && !('lockedForNonAdmin' in entry && entry.lockedForNonAdmin))
    register(entry.href,SITE_DIRECTORY_TEXTS[entry.nameKey]);
}
// PAGE_META includes parameter templates and a few metadata-only keys. A
// template cannot identify a private student, a specific event or a document.
// A bare editor, contract detail or payment callback cannot open a user's object.
const needsObject = new Map([
  ['docs/edit', {zh:'请提供要编辑的协作文档链接。', en:'Please share the document link you want to edit.'}],
  ['admin/team/contract', {zh:'请提供要查看的合同链接。', en:'Please share the contract link you want to view.'}],
  ['membership/checkout', {zh:'请先在会员方案中选择套餐，使用该订单生成的支付入口。', en:'Select a membership plan to get the payment link for that order.'}],
]);
const objectRequests = new Map<string, {zh:string;en:string}>();
for (const [path, prompt] of needsObject) {
  for (const label of Object.values(PAGE_META[path].title)) objectRequests.set(normalize(label), prompt);
}
const metadataOnly=new Set(['workspace','teachers-edit','wca/persons/students','alg/3x3/zbll/simple']);
const restrictedRoots = [
  ...ADMIN_INTERNAL_ROUTES,
  ...SITE_DIRECTORY_GROUPS.flatMap(group => group.entries.filter(entry =>
    ('lockedForNonAdmin' in entry && entry.lockedForNonAdmin) || ('adminOnly' in entry && entry.adminOnly)).map(entry => entry.href)),
];
for (const [path,meta] of Object.entries(PAGE_META)) {
  if (!/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i.test(path) || metadataOnly.has(path) || needsObject.has(path)
    || /^(?:tutorial-legacy|video-recon)(?:[-/]|$)/.test(path) || /(?:^|\/)embed$/.test(path)) continue;
  const href='/'+path;
  if (restrictedRoots.some(root=>href===root || href.startsWith(root+'/'))) continue;
  const title=path.startsWith('admin/') ? {zh:'管理后台'+meta.title.zh,en:'Admin '+meta.title.en} : meta.title;
  if (href === '/music') register(href, {zh:'曲库', en:'Music library'});
  else register(href,title);
}
for (const [puzzle,sets] of Object.entries(ALG_CATALOG)) for(const set of sets) {
  const href='/alg/'+puzzle+'/'+set.slug;
  const prefix=({'2x2':'二阶','3x3':'三阶','4x4':'四阶','5x5':'五阶','6x6':'六阶','7x7':'七阶',
    pyraminx:'金字塔',megaminx:'五魔',skewb:'斜转'} as Record<string,string>)[puzzle] ?? puzzle;
  const label=prefix+set.zh;
  register(href,{zh:label+'公式',en:puzzle+' '+set.en+' algorithms'},[puzzle + set.zh + '公式', ...(puzzle==='3x3'?[set.slug+'公式']:[])]);
  register(href+'/select',{zh:label+'公式训练',en:puzzle+' '+set.en+' practice'},[puzzle + set.zh + '公式训练', ...(puzzle==='3x3'?['练'+set.slug,set.slug+'训练']:[])]);
}
for (const [href, zh, en] of ASSISTANT_FEATURE_LINKS) register(href, {zh, en});
for(const [href,zh,en] of ASSISTANT_MODE_DESTINATIONS) register(href,{zh,en});
for(const [path,zh,en] of [
  ['account/courses','我的课程','My courses'],['account/notes','我的课程笔记','My course notes'],
  ['account/badges','我的学习徽章','My learning badges'],
]) register('/platform/'+path,{zh,en});
register('/jsonEditor', {zh:'JSON 编辑器', en:'JSON editor'});
register('/admin/team', PAGE_META.workspace.title);
register('/teachers/edit', PAGE_META['teachers-edit'].title);
// Keep the short spoken names as aliases and describe the distinction in the choices.
register('/courses', {zh:'教学录播方案', en:'Recorded teaching plans'});
register('/platform/courses', {zh:'学习平台课程', en:'Learning platform courses'});
register('/alg/progress', {zh:'公式学习进度', en:'Algorithm learning progress'});
register('/platform/progress', {zh:'平台课程学习进度', en:'Platform course progress'});
// Spoken task names refer to existing catalog entries. A phrase may deliberately
// name two destinations; preserve their display order through the next turn.
const taskNames:Record<string,string[]> = {
  'forum/search':['搜论坛帖子','搜索论坛帖子','论坛搜索'], 'forum/mine':['查看我的帖子'], 'forum/new':['写论坛帖子'],
  'sim/grips':['看模拟器握姿','查看握姿'], 'recon/submit':['提交我的复盘'],
  'tutorial/lbl':['学层先法'], 'tutorial/f2l':['学F2L'], 'regulation/rules':['查看比赛规则'],
  'wca/comp/stats':['比赛日历统计'], 'wca/records':['查世界纪录页面'],
  'admin/users':['后台用户管理'], 'account/guardian-binding':['绑定监护人'],
  'platform/account/notes':['查看我的课程笔记'], 'platform/account/courses':['查看我的课程'],
  'scramble/gen?mode=batch':['批量打乱','批量生成打乱'], 'scramble/gen?mode=comp':['打印比赛打乱'],
  'scramble/gen?mode=paste':['导入打乱文本'], 'frame-count?mode=record':['视频录制模式'],
  'frame-count?mode=detector':['视频检测模式'], 'recon?favorites=true':['我的复盘收藏','复盘收藏','我的复盘收藏夹'],
  'admin/team?section=schedule':['查看工作排期'], 'admin/team?section=checklists':['员工工作清单'],
  'scramble/solver?event=222':['二阶求解器'], 'scramble/solver?event=333':['三阶求解器'],
  'cube-history?view=compare':['魔方型号对比','魔方历史参数对比'],
  'wca/comp?view=globe':['比赛地图','全球比赛地图'],
  'wca/most_4th_places':['最多第四名榜单','第四名次数榜'],
  'regulation/blindfolded':['盲拧比赛规则'],
  'tutorial/f2l?step=lesson-2':['F2L三步基态'],
  'timer?players=2':['对战计时','同屏计时','同机计时'],
  'timer?players=net':['对战计时','联机对战计时','在线对战计时','线上对战计时','在线上对战计时'],
  'alg/3x3/pll/select':['三阶PLL训练','PLL训练','PLL公式训练'],
  timer:['普通计时器','计时','给魔方计时','魔方计时器','开始计时'],
  'alg/3bld/lookup':['三盲公式查询','查三盲公式','查盲拧公式'],
  'alg/3bld/memo':['练盲拧','练盲拧记忆','盲拧记忆训练'],
  'alg/3bld/edge':['练盲拧','练盲拧公式','棱块公式训练'],
  'alg/3bld/timer':['盲拧计时','盲拧计时器'],
  cross_trainer:['练十字','十字训练器'], 'frame-count':['视频数帧','数视频帧数','给视频数帧'],
  'wca/teams':['战队目录','战队查询'], appearance:['壁纸','主页背景'],
  'scramble/gen':['生成打乱','打乱生成器'], solver:['魔方求解器'],
  recon:['看复盘','看魔方复盘'], sim:['魔方模拟器','模拟器','cube simulator','simulator'], alg:['查公式','公式库'],
  'alg-trainers':['练公式','公式训练'], 'wca/comp':['查比赛','找比赛','比赛查询'],
  search:['查选手','找选手','选手查询'],
};
// Register these natural names in both the exact index and the phonetic index.
for (const count of ['双人','两人','两个人','俩人','二人','2人','2个人']) {
  for (const mode of ['','同屏','同机','一起','同时','对战']) {
    taskNames['timer?players=2'].push(count+mode+'计时',count+mode+'计时器');
  }
}
for(const [path,aliases] of Object.entries(taskNames)) {
  const href='/'+path;
  const title=destinations.get(href) ?? PAGE_META[path]?.title;
  if(title) register(href,title,aliases);
}

// Restrict approximate matches to spoken feature aliases. They always produce a
// choice, even when only one destination survives. Never turn a guess into a jump.
const spokenNames=new Map<string,string[]>();
function syllables(value:string) {
  return pinyin(value,{type:'array',toneType:'none'}).map(part=>part.replace(/ng$/,'n').replace(/^([zcs])h/,'$1'));
}
function nearSyllable(a:string,b:string) {
  if (a.length>b.length) return nearSyllable(b,a);
  if (a.length===b.length) return [...a].filter((ch,i)=>ch!==b[i]).length<=1;
  if (b.length!==a.length+1) return false;
  return [...b].some((_,i)=>b.slice(0,i)+b.slice(i+1)===a);
}
function similarSpokenPaths(subject:string) {
  if (!/^[\p{Script=Han}]{3,12}$/u.test(subject)) return [];
  if (!spokenNames.size) {
    for (const name of byName.keys()) {
      if (/^[\p{Script=Han}]{3,12}$/u.test(name)) spokenNames.set(name, syllables(name));
    }
  }
  const heard=syllables(subject), found=new Set<string>();
  let best=Infinity;
  for (const [name,sounds] of spokenNames) {
    if (sounds.length!==heard.length) continue;
    const different=sounds.filter((part,i)=>part!==heard[i]).length;
    if (different>1 || !sounds.every((part,i)=>nearSyllable(part,heard[i]))) continue;
    if (different>best) continue;
    if (different<best) {best=different;found.clear();}
    for (const href of byName.get(name) ?? []) found.add(href);
  }
  return found.size<=3 ? [...found] : [];
}

// Resolve descriptive requests against registered destinations. Never treat explanatory
// prose, a negated command, or a bare feature mention as permission to navigate.
const describedFeatures: Array<[string,RegExp]> = [
  ['/alg/3bld/edge', /(?:盲拧|三盲).*棱块.*公式|棱块.*盲拧.*公式/],
  ['/wca/comp/stats', /比赛日历.{0,5}统计|日历统计/],
  ['/frame-count', /数帧|逐帧计时/],
  ['/alg/sq1/parity-game', /sq[ -]?1.*奇偶.*(?:游戏|小游戏)/i],
  ['/memo/colpi', /colpi|盲拧.*字母对.*(?:联想词|词库)|字母对联想词/i],
  ['/alg/fto/notation', /fto.*(?:转动)?记号/i],
  ['/scramble/solver?event=222', /二阶.*(?:涂色|涂颜色).*求解/],
  ['/color-test/relations', /对色.*邻色.*(?:测试|小测)|邻色.*对色.*(?:测试|小测)/],
  ['/cross_trainer', /(?:只想练|专练)十字/],
];
function describedPaths(phrase:string) {
  if (/为什么|怎么用|如何用|解释|区别|是否|源码|听说|帮我写|教程怎么|先别|不用|不想打开|什么意思|翻译|不要打开|别打开|是否需要|能不能打开|[“「『]|和.*(?:两个|都)|然后|另外/.test(phrase)) return [];
  const matches=describedFeatures.filter(([,pattern])=>pattern.test(phrase)).map(([href])=>href);
  if (/(?:双人|两个人|两人|俩人|两位|2人).{0,8}计时/.test(phrase)) {
    const remote=/联机|远程|异地|各(?:用|拿)|各自/.test(phrase);
    matches.push(remote?'/timer?players=net':'/timer?players=2');
    if(remote && /共用|同屏|同一台/.test(phrase)) matches.push('/timer?players=2');
  }
  return matches.filter(href=>destinations.has(href));
}

const menuEnumeration=assistantPhraseWords(`
  都有 一共有 能按 按 顺序 给出 全部 所有 完整 的 入口 吗 哪几种 几种 一共 玩法 模式 站内
  各个 能进 能用 可以用 页面 清单 菜单 一份 一个 那份 先搁一下 先 另列 也 列个 列下 列出来 列出 列一下
  重新 编号 编上 序号 号码 挨个 逐个 可选 都列 都 给我 我想 我要 想 让我 把 挑 选 换成 训练 也给
`);
export function learningLinksAnswer(question:string, lang:Lang):AssistantAnswer|undefined {
  const topic=question.normalize('NFKC').trim().replace(/[.?!。！？]+$/u,'');
  if (/^(?:(?:i(?:'d like| want) to |please )?(?:learn|teach me|explain|practi[cs]e|show me)(?: how to do)? |how (?:can|do) i (?:learn|practi[cs]e) )?(?:two|2)[ -]sided? pll recognition$/i.test(topic)
    || /^(?:我想|如何|怎么|教我)?(?:学会|学习|练习|练)?(?:PLL\s*(?:两面|双面)|(?:双面|两面)\s*PLL)\s*(?:识别|观察)$/iu.test(topic)) {
    const zh=lang==='zh';
    const actions=[
      {id:'pll-two-face-guide',href:'/recognize/pll/guide',title:zh?'PLL 两面识别指南':'Two-sided PLL recognition guide'},
      {id:'pll-recognition-practice',href:'/recognize/pll',title:zh?'PLL 识别训练':'PLL recognition trainer'},
    ];
    const answer=zh
      ? '固定观察前面和右面，先看顶层一排有没有相邻同色块或同色的两个角贴（灯眼），再用另一面的颜色顺序排除相似案例。先在指南里对照两个易混案例，再进训练，报出案例名后揭晓答案，每次换一个顶层朝向。'
      : 'Keep the front and right faces in view. On the top row, look for a bar of matching stickers or headlights (matching corner stickers). Use the colour order on the other face to distinguish similar cases. Compare two lookalikes in the guide, then practise naming the case before revealing it. Vary the U-layer angle so you learn the pattern from different views.';
    return {answer:answer+' [[pll-two-face-guide]] [[pll-recognition-practice]]',actions,sources:actions.map(a=>({...a,read:false}))};
  }
  if (/打开|入口|链接|页面/.test(question) && !/只练|训练|识别|区别|介绍|为什么|不要打开|别打开|另外|分别|以及/.test(question)) {
    const sim=/^(?:我想|请|帮我)?(?:打开|进入)(?:本站|站里|网站)?的?(?:虚拟)?魔方模拟器(?:[,，]?(?:直接)?给(?:我)?入口)?[。！？?]?$/.test(question.trim());
    const set=/^(?:我想看|请打开|进入|打开)(?:Roux的?|桥式的?)?([A-Za-z0-9-]+)公式(?:合集|库|大全)(?:[,，]打开对应页面)?[。！？?]?$/i.exec(question.trim())?.[1];
    const href=sim ? '/sim' : set ? '/alg/3x3/'+set.toLowerCase() : undefined;
    if(href && destinations.has(href)) {
      const action={id:'nav:'+href,title:destinations.get(href)![lang],href};
      return {answer:'[['+action.id+']]',sources:[{...action,read:false}],actions:[action],navigation:/给(?:我)?入口|链接/.test(question)?'link':'open'};
    }
  }
  const learning=assistantLearningDestinations(question);
  if(learning && learning.paths.every(path=>destinations.has(path))) {
    const actions=learning.paths.map(href=>({id:'nav:'+href,title:destinations.get(href)![lang],href}));
    return {answer:actions.map((action,i)=>(actions.length>1?(i+1)+'. ':'')+'[['+action.id+']]').join('\n'),sources:actions.map(a=>({...a,read:false})),actions,navigation:learning.mode};
  }
}

export function assistantFeatureAvailability(question:string,lang:Lang) {
  return siteFeatureAnswer(question,lang,destinations,subject=>byName.get(normalize(subject)));
}

export function assistantNavigationRequest(question:string,history:AssistantMessage[],lang:Lang):AssistantAnswer|undefined {
  if (/^(?:where (?:can|do) i (?:check|find|see)|show me|open) (?:the )?newcomer (?:world records?|wr)(?: (?:on|in) (?:this|the) (?:website|site))?[.?!]*$/i.test(question.trim()) ||
    /^(?:本站)?(?:哪里(?:能|可以)?(?:查|看)|打开|找一下)(?:新人|新手)(?:世界纪录|纪录榜)[。！？?]*$/.test(question.trim())) {
    const action={id:'nav:newcomer-records',href:'/wca/wr_newcomer',title:lang==='zh'?'新人世界纪录':'Newcomer world records'};
    return {answer:'[['+action.id+']]',actions:[action],sources:[{...action,read:false}]};
  }
  const links=learningLinksAnswer(question,lang);
  if(links)return links;
  if (assistantLinkedPageCommand(question)) {
    const saved:string[]=[];
    for(let i=history.length-1;i>=0 && history[i].role==='assistant';i-=2) {
      const path=/^Navigation destination: (\/[^\s]+)$/m.exec(history[i].content)?.[1];
      if(!path)break;
      saved.push(path);
    }
    const href=/起初|最初|from the start/i.test(question)?saved.at(-1):saved[0];
    const cues:Record<string,string>={'求解器':'solver','数帧':'frame-count','十字':'cross','case selector':'/select','recognition':'/recognize/'};
    const names=question.toLowerCase().match(/zbll|oll|pll|求解器|数帧|十字|case selector|recognition/g) ?? [];
    if (href && destinations.has(href) && names.every(name=>href.includes(cues[name]??name))) {
      const action={id:'nav:'+href,title:destinations.get(href)![lang],href};
      return {answer:'[['+action.id+']]',sources:[{...action,read:false}],actions:[action],navigation:'open'};
    }
  }
  const practice=assistantPracticeNavigation(question);
  if(practice) {
    const last=history.at(-1);
    const previous=practice.previous && last?.role==='assistant'
      ? /^Navigation destination: (\/[^\s]+)$/m.exec(last.content)?.[1] : undefined;
    const href=practice.href ?? (previous && isAssistantPracticeDestination(previous,question) ? previous : undefined);
    if(href && destinations.has(href)) {
      const action={id:'nav:'+href,href,title:destinations.get(href)![lang]};
      return {answer:'[['+action.id+']]',sources:[{...action,read:false}],actions:[action],navigation:practice.mode};
    }
    if(practice.previous && (previous || /训练|练习|小游戏|trainer|drill/i.test(question)))return {answer:lang==='zh'?'你想打开哪个训练工具？请告诉我名称。':'Which training tool would you like to open?',sources:[]};
  }
  let normalized=question.normalize('NFKC').trim().replace(/[。?!]+$/u,'');
  // Link-only instructions override any navigation verbs inside the negation.
  if (/入口|链接|地址|网址|页面发我/u.test(normalized) && !assistantOpenTarget(normalized)) {
    normalized=normalized.replace(/^(?:不跳转|换个话题),/u,'').replace(/,我自己进去$/u,'').replace(/^把(.+?)的页面链接发来$/u,'给我$1的入口').replace(/的工具页面发我看看$/u,'的入口').replace(/怎么进去\?发链接即可$/u,'的入口').replace(/^(.+?)网址是多少$/u,'$1的入口').replace(/^(?:另一个问题:|接下来|别跳了,|先别跳,)/u,'')
      .replace(/,(?:我自己(?:点|开)|我不需要自动跳过去|不要替我打开)$/u,'')
      .replace(/(?:贴出来|给一个|就行)$/u,'').replace(/^只把|^发一下|^只发/u,'给我')
      .replace(/^给我(.+?)(?:的)?(?:页面)?(?:入口|链接|地址|网址)$/u,'给我$1的入口')
      .replace(/(?:的)?(?:页面)?(?:地址|链接)在哪儿$/u,'的入口在哪里')
      .replace(/^(.+?)的地址$/u,(full,name:string)=>byName.has(normalize(name)) ? name+'的入口' : full);
  }
  const group=/盲拧(?:训练)?|对战计时/u.exec(normalized)?.[0];
  const wantsOptions=/哪些|不同|各个|全部|所有|列全|全列|都列|一次列|能用的|编个号|编号/u.test(normalized);
  const acceptsMenu=group && /列|编号|序号|所有入口/u.test(normalized) && menuEnumeration(normalized.replace(group,''));
  const enumeration=group && (acceptsMenu || wantsOptions && !normalized.replace(group,'').replace(
    /(?:各个|玩法|编号|也给|另列一份|每项|编个号|能不能|全列出来|让我选|列成|清单|列下|我按|挑|的|给我|入口|页面|模式|训练|我想挑个|想挑个|把它们|把能用的|有哪些|一共|不同|一次|全部|所有|列全|列个|列出来|列出|给我看看|我来选|可选|我想|想看|想练|想找|都|把|请|看|[,。?!\s])/gu,'')) ? group : undefined;
  const q=(enumeration ? (enumeration==='对战计时'?'对战计时的入口在哪里':'我想练盲拧') : normalized).replace(/(?:,不用跳|就好)$/u,'')
    .replace(/^(?:能给我|发个|只贴|只想要)(.+?)(?:的)?(?:链接|地址|网址)(?:给我|吗)?$/u,'给我$1的入口')
    .replace(/^(.+?)(?:的)?(?:链接|网址)(?:也给我一个|能发我吗)$/u,'给我$1的入口').trim().replace(/[。.！!？?]+$/u,'').trim()
    .replace(/^(?:[^,]{1,20}不用了,|先|再|这次)?(?=(?:请把|把|只发|给个|发下|给我))/u,'')
    .replace(/^(?:请把|把|只发|给个|发下|给我|我想知道)(.+?)(?:的)?(?:页面)?(?:网址|地址|链接)(?:给我)?(?:就行|吧|呗)?$/u,'给我$1的入口')
    .replace(/^(.+?)(?:的)?网址是什么(?:呀)?$/u,'给我$1的入口')
    .replace(/^想(?:练|找)(.+?)(?:,有哪些训练入口可选|,把不同入口都给我看看)$/u,'我想练$1')
    .replace(/^我想练对战计时$/u,'对战计时的入口在哪里')
    .replace(/^(?:魔方)?整解和阶段求解(?:怎么挑|怎么选)\?两个入口都发一下$/u,'魔方求解器的入口在哪里')
    .replace(/^暂时别跳,\s*(?=(?:把|给我).*(?:入口|链接|地址|网址))/u,'')
    .replace(/^(?:换成|改用)([^,]+),\s*(?:只发|发个)(?:网址|链接)(?:即可)?$/u,'给我$1的入口')
    .replace(/(?:页面)?链接,不用跳$/u,'入口').replace(/(?:网址|地址)(?:贴一下|发我就行)$/u,'入口')
    .replace(/^(?:请贴一下|麻烦把|再发我一个|发我一下|能给我)(.+?)(?:的)?(?:页面链接|入口|网址)吗?$/u,'给我$1的入口')
    .replace(/(?:的)?入口发一个呗$/u,'入口').replace(/^能不能给我一个(.+?)训练入口让我选$/u,'我想练$1')
    .replace(/^两种(.+?)入口都列给我$/u,'给我$1的入口').replace(/^整解和阶段求解这两个入口怎么选$/u,'魔方求解器的入口在哪里')
    .replace(/^(?:换个工具|回到聊天),\s*/u,'')
    .replace(/^(?:我准备|我想和人)(.+?),\s*(?:有(?:什么|哪些)入口(?:可挑)?)$/u,'我想$1')
    .replace(/^两个(.+?)入口该如何选$/u,'$1的入口在哪里')
    .replace(/^(.+?)(?:网址是多少|网址发一下|我只需要链接)$/u,'给我$1的入口')
    .replace(/^(?:能给个|(?:现在)?只给|麻烦发下|发一下)(.+?)(?:的)?(?:网址|地址|入口)吗?$/u,'给我$1的入口')
    .replace(/^(?:我还想找)(.+?),链接给一个$/u,'给我$1的入口')
    .replace(/^给我(.+?)(?:页面)?地址$/u,'给我$1的入口')
    .replace(/(?:就好|就行|吧)$/u,'')
    .replace(/^(?:好|好的|对了)[,，]\s*/u,'')
    .replace(/^这次(?=我想)/u,'')
    .replace(/^(?:麻烦给我一个|给个|我想找)(.+?)(?:的)?(?:入口|链接)$/u,'给我$1的入口')
    .replace(/^只发(.+?)(?:的)?链接给我$/u,'给我$1的链接')
    .replace(/^(.+?)练习有哪些入口可以选$/u,'我想练$1')
    .replace(/^(.+?)入口有两个[,，]区别是什么$/u,'$1的入口在哪里')
    .replace(/^(?:换个工具|回到聊天了)[,，]\s*|^(?:最后|这次)(?=只要|给我|想练)/u,'')
    .replace(/^(?:先别跳(?:转)?|不跳转|别跳转|不要跳转|别打开)[,，]\s*(?=(?:把|给我).*(?:入口|链接|地址|网址))/u,'')
    .replace(/^(?:帮忙找一下|只要)(.+?(?:链接|入口))$/u,'给我$1')
    .replace(/^(?:想|我想)(练.+?)[,，](?:入口给我看看|先列出入口)$/u,'我想$1')
    .replace(/(?:在哪个页面|在哪儿能找到)$/u,'在哪里')
    .replace(/的两个入口怎么选$/u,'的入口在哪里')
    .replace(/(?:的)?(?:链接|入口)也给一个$/u,'的入口在哪里')
    .replace(/^(?:请)?(?:把)?(.+?)(?:的)?(?:链接|入口)发过来$/u,'给我$1的入口');
  // A question about a command previews the same registered destination but
  // never arms navigation or saves an actionable choice list in chat history.
  const hypothetical=/^(?:如果|假如|要是)我(?:说|输入)[“「『"]?(.+?)[”」』"]?[，,]?会(?:发生什么|怎样|怎么样)$/u.exec(q)?.[1];
  const target=assistantOpenTarget(hypothetical ?? q);
  if (hypothetical && !target) return;
  const pointer=normalized.replace(/就好$/u,'就行').replace(/,?不用打开$/u,',不用开');
  const selection=assistantMenuSelection(question) ?? assistantMenuSelection(pointer);
  const ordinal=/^(?:第\s*(\d{1,2}|十[一二三四五六七八九]?|[一二两三四五六七八九])\s*(?:个|项|条)(?:入口|选项)?|(?:the )?(first|second|third|fourth)(?: one| option)?)$/i.exec(target ?? '');
  let paths:string[];
  let approximate=false;
  if(selection || ordinal) {
    let line:string|undefined;
    for (let i=history.length-1;i>=0;i-=2) {
      if (history[i].role!=='assistant') break;
      line=/^Navigation choices: (\[[^\n]+\])$/m.exec(history[i].content)?.[1];
      if (line) {
        if (!group) break;
        const prefix=group==='对战计时'?'/timer?players=':'/alg/3bld/';
        try {
          const options:unknown=JSON.parse(line);
          if (Array.isArray(options) && options.length && options.every(p=>typeof p==='string' && p.startsWith(prefix))) break;
        } catch { /* skip malformed history */ }
        line=undefined;
      }
      // Only an explicit group name can cross an intervening menu or topic.
      if (group) continue;
      // “原菜单” may cross a previous numbered selection, never a new topic.
      const previous=history[i-1];
      if (previous?.role!=='user'
          || !(assistantMenuSelection(previous.content) || /^第.+(?:项|个|条)$/u.test(assistantOpenTarget(previous.content) ?? ''))) break;
    }
    const digits='零一二三四五六七八九';
    const number=ordinal?.[1]?.replace('两','二');
    const index=selection?.index ?? (number?.startsWith('十') ? 10+digits.indexOf(number.slice(1))
      : number ? (/^\d+$/.test(number)?Number(number):digits.indexOf(number))
      : ['first','second','third','fourth'].indexOf(ordinal?.[2]?.toLowerCase() ?? '')+1);
    let href:string|undefined;
    try {const saved=line && JSON.parse(line); if(Array.isArray(saved)) {
      const lastDestination=/^Navigation destination: (\/[^\s]+)$/m.exec(history.at(-1)?.content??'')?.[1];
      const current=lastDestination?saved.indexOf(lastDestination):-1;
      if(selection?.position==='next')href=current>=0?saved[current+1]:undefined;
      else if(selection?.position==='middle')href=saved.length%2?saved[Math.floor(saved.length/2)]:undefined;
      else if(selection?.position==='last')href=saved.at(-1);
      else if(index>=1)href=saved[index-1];
    }} catch { /* legacy or truncated history */ }
    // A named menu must agree with the displayed option. Never open an entry
    // from the timer menu when the visitor explicitly refers to blindfold training.
    if (href && ((question.includes('盲拧') && !href.startsWith('/alg/3bld/'))
        || (question.includes('对战计时') && !href.startsWith('/timer?players=')))) href=undefined;
    if(!href || !destinations.has(href)) return {answer:lang==='zh'?'上一条回复没有这个编号的导航选项。你想打开哪个功能？':'Which feature would you like to open? The previous reply has no such numbered option.',sources:[]};
    paths=[href];
  } else {
    const link=/^(?:请)?(?:给我|发我)(.+?)(?:的)?(?:入口|链接)$|^(.+?)(?:的)?(?:入口|链接)(?:在(?:哪(?:里|儿)?|什么地方)|是什么)?$|^(.+?)在哪(?:里|儿)?(?:打开|找)?$|^(?:我)?(?:从|在)?哪(?:里|儿)(?:能|可以)?(?:进入|找到|打开)(.+)$|^(?:where (?:is|can i find)|link to) (.+)$/i.exec(q);
    const sendLink=/^(?:(?:请)?(?:把)?(.+?)(?:的)?(?:链接|入口)(?:发(?:给我|我)?|给我)(?:一下)?|(?:请)?(?:给我|发我)(?:一个|个)(.+?)(?:的)?(?:入口|链接)|(.+?)怎么(?:进去|进入))$/u.exec(q);
    const task=/^(?:我想要|我想|我要)(.+?)(?:[,，]可以从哪个入口开始)?$/u.exec(q);
    const asksForLink=/(?:给|发)(?:我|个|一个)?[^。！？!?]{0,48}(?:入口|链接)|(?:入口|链接)(?:吗|就好|发我)|哪(?:一|个)页|在哪(?:里|儿)看|哪[里儿]可以/.test(q);
    const subject=target ?? sendLink?.slice(1).find(Boolean) ?? link?.slice(1).find(Boolean) ?? task?.[1] ?? (asksForLink?q:undefined);
    if(!subject) return;
    const name=normalize(subject);
    const objectPrompt=objectRequests.get(name);
    if (objectPrompt) return {answer:objectPrompt[lang], sources:[]};
    const feature=name.replace(/(?:的)?(?:主页|页面|界面)$/u,'');
    // Resolve the whole noun phrase. A timer mentioned inside a how-to question
    // is not a request to open it. A remote opponent uses the online mode.
    paths=[...(byName.get(name) ?? byName.get(feature) ?? [])];
    if (!paths.length && (target || asksForLink || link) && !hypothetical) {
      const generic=/^(?:这个|那个|对应的)?(?:工具|页面|功能)$/.test(target ?? '');
      const phrase=target && !generic ? target : q;
      if (/不含|排除|除了|还要打开|再打开/.test(phrase)) return;
      const alternatives=phrase.split(/或者|还是|或是|或/u);
      if (alternatives.length>1) {
        const groups=alternatives.map(part=>[...(byName.get(normalize(part)) ?? describedPaths(part))]);
        if (groups.some(group=>!group.length)) return;
        paths=[...new Set(groups.flat())];
      } else {
        paths=describedPaths(phrase);
      }
    }
    if (paths.includes('/timer?players=2')) {
      const remote=/(?:异地|不同(?:的)?(?:城市|电脑)|各自(?:的)?(?:电脑|设备)|远程|线上|在线|联机)/u.test(q);
      const sameDevice=/(?:同屏|同机|(?:一台|同一台|同一部|同一块)(?:电脑|设备|手机|屏幕))/u.test(q);
      if (sameDevice && remote) paths=['/timer?players=2','/timer?players=net'];
      else if (remote) paths=['/timer?players=net'];
      else if (sameDevice) paths=['/timer?players=2'];
    }
    if (enumeration==='对战计时') {
      paths=ASSISTANT_MODE_DESTINATIONS.map(([href])=>href).filter(href=>href.startsWith('/timer?players='));
    } else if (enumeration) {
      const trainers=Object.entries(PAGE_META).filter(([path,meta])=>
        path.startsWith('alg/3bld/') && /训练$|练习计时$/u.test(meta.title.zh));
      paths=[...new Set([...paths,...trainers.map(([path])=>'/'+path).filter(path=>destinations.has(path))])];
    }
    if (!paths.length) {
      // Interpret spoken letter names only within an algorithm or practice request.
      // Compare the suffix phonetically too, e.g. 公式 and 公司 in a noisy transcript.
      const spokenPll=/^(三阶)?(?:(?:梯|皮|批)ll|(?:p|皮|批)(?:[艾埃][尔勒]){2})([\p{Script=Han}]{2,4})$/u.exec(feature);
      if (spokenPll) {
        const heard=syllables(spokenPll[2]).join(' ');
        const suffix=['公式训练','训练','公式'].find(label=>syllables(label).join(' ')===heard);
        if (suffix) paths=[...(byName.get((spokenPll[1] ?? '')+'pll'+suffix) ?? [])];
      }
      if (!paths.length) paths=similarSpokenPaths(feature);
      if (!paths.length) return;
      approximate=true;
    }
  }
  const actions=paths.map(href=>({id:'nav:'+href,title:destinations.get(href)![lang],href}));
  const choose=approximate || actions.length>1;
  if (hypothetical) {
    const titles=actions.map(action=>action.title).join(lang==='zh'?'、':', ');
    const explanation=choose
      ? {zh:`我会先请你确认要打开的入口（${titles}），选定后才跳转。`, en:`I would ask you to confirm the destination (${titles}), then open your selection.`}
      : {zh:`单独发送这条指令时，聊天页会直接打开「${titles}」。`,en:`Sending that command on its own would open ${titles} from the chat.`};
    return {answer:explanation[lang],sources:[]};
  }
  const solverChoices=choose && paths.includes('/scramble/solver') && paths.includes('/solver');
  const optionText=(action:typeof actions[number])=>{
    const link='[['+action.id+']]';
    if (!solverChoices) return link;
    if (action.href==='/scramble/solver') return link+(lang==='zh'?' — 想求整个魔方的解，或切换二阶、三阶等项目，选这个。':' — Solve the whole puzzle or switch events, such as 2×2 and 3×3.');
    if (action.href==='/solver') return link+(lang==='zh'?' — 想单独分析三阶十字、XCross 或 F2L 等阶段，选 or18 求解器。':' — Use the or18 solver to study a 3×3 stage such as Cross, XCross or F2L.');
    return link;
  };
  const answer=choose ? (enumeration ? (lang==='zh'?`共有 ${actions.length} 个入口，请选择。`:`Choose from ${actions.length} destinations.`) : lang==='zh'?'请选择要打开的入口。':'Choose the destination you want to open.')+'\n\n'+actions.map((a,i)=>(i+1)+'. '+optionText(a)).join('\n') : '[['+actions[0].id+']]';
  return {answer,actions,sources:actions.map(a=>({...a,read:false})),navigation:choose?'choose':target?'open':'link'};
}

/** Menu ordinals and item ordinals are different coordinates. Always strip
 * the menu qualifier before resolving the item inside the selected menu. */
type TrainingMenu = Extract<import('./site_assistant_context.js').QueryScope,{kind:'training-menu'}>;
function isTrainingPath(path:string) {
  return destinations.has(path) && /^\/(?:recognize\/|alg\/|(?:x?cross_trainer|frame-count)$|scramble\/solver\?event=)/.test(path);
}

function trainingHistory(history:AssistantMessage[]) {
  const shown:string[][]=[];
  for(let i=history.length-1;i>=0 && history[i].role==='assistant';i-=2) {
    const text=history[i].content;
    const one=/^Navigation destination: (\/[^\s]+)$/m.exec(text)?.[1];
    let paths:unknown;
    try { paths=one?[one]:JSON.parse(/^Navigation choices: (\[[^\n]+\])$/m.exec(text)?.[1]??'null'); }catch {break;}
    if(!Array.isArray(paths)||!paths.length||!paths.every(p=>typeof p==='string' && isTrainingPath(p)))break;
    shown.unshift(paths);
  }
  return shown;
}

/** Keep the initial menu and recent choices even after the chat text window
 * rolls forward. Practice ordinals always refer to the displayed order. */
export function trainingMenuScope(actions:NonNullable<AssistantAnswer['actions']>,prior?:TrainingMenu,history:AssistantMessage[]=[]):TrainingMenu|undefined {
  const paths=actions.map(a=>a.href);
  if(!paths.length || paths.length>12 || !paths.every(isTrainingPath))return;
  let number=0;
  const recent=prior?.entries??trainingHistory(history).map(paths=>({paths,menuNumber:number+=Number(paths.length>1)}));
  const menuNumber=(recent.at(-1)?.menuNumber??0)+Number(paths.length>1);
  const entries=[...recent,{menuNumber,paths}];
  // Single-item selections do not create a menu. Retain numbered menus
  // before redundant intermediate selections when the bounded history rolls over.
  while(entries.length>16) {
    const selection=entries.findIndex((entry,i)=>i>0 && i<entries.length-2 && entry.paths.length===1);
    entries.splice(selection>=0?selection:4,1);
  }
  return {kind:'training-menu',entries};
}

function displayedTrainingSelection(question:string,shown:string[][],saved?:TrainingMenu) {
  if(!shown.length || /比赛|选手|成绩|排名|纪录|指南|同时|以及|\b(?:competition|rank|guide|also list)\b/i.test(question))return;
  let q=question.normalize('NFKC').toLowerCase();
  // Resolve the menu coordinate before reading an ordinal for the item.
  q=q.replace(/第([一二三\d])(?:个(?:菜单|清单|列表)|份(?=[里中，,的]))/g,'第$1份菜单')
    .replace(/(?:原来|最早)(?:的|那[个份张])?(?:训练|识别|公式库)?(?=菜单|清单|列表)/g,'原');
  const menus=shown.filter(paths=>paths.length>1);
  let menu=menus.at(-1);
  const named=/第\s*([一二三\d])\s*[张份组](?:菜单|清单|列表|(?=[，,].{0,10}(?:清单|二号|一号))|(?=里[，,]|的(?:第|头|末|中间)))|(?:开头|原来|原始|最开始|最早|最初|原先|新|原)(?:那|的)?(?:张|份)?(?:训练|识别|公式库)?(?:菜单|清单|列表|两个工具|(?=的(?:末项|第|编号)))|(?:original|older|earliest|earlier|first|second|third|newer|recognition|library) (?:recognition |library )?(?:menu|list)|(?:menu|list)\s+(?:number\s+)?(one|two|three|four|\d+)\b/i.exec(q);
  if(named) {
    const term=named[0];
    const coordinate=named[1]??named[2]??/^(first|second|third) (?:list|menu)$/.exec(term)?.[1];
    if(coordinate) {
      const number=({'一':1,'二':2,'三':3,first:1,second:2,third:3,one:1,two:2,three:3,four:4} as Record<string,number>)[coordinate]??Number(coordinate);
      menu=saved?saved.entries.find(e=>e.menuNumber===number && e.paths.length>1)?.paths:menus[number-1];
    }
    else if (/recognition|library/.test(term)) {
      const prefix=term.includes('recognition')?'/recognize/':'/alg/';
      const matching=menus.filter(paths=>paths.every(path=>path.startsWith(prefix)));
      menu=term.includes('original')?matching[0]:matching.length===1?matching[0]:undefined;
    }else menu=/^新|^newer/.test(term)?menus.at(-1):menus[0];
    if(!menu)return;
    q=q.replace(term,' ');
  }
  const latest=shown.at(-1)!;
  if(!menu)menu=[...new Set(shown.flat())];
  if(!q.includes('后面那本') && /刚(?:刚)?(?:发|贴)(?:出)?(?:的)?(?:这|那)|上条给的(?:地址|网址|链接)|刚才发来(?:的)?(?:这|那)|刚(?:刚)?(?:贴出|给我)(?:的)?(?:这|那|地址|链接|网址)|just (?:pasted|sent)|刚存的|刚刚发的|这次给的|刚给的|whose address you just sent|just linked|most recently sent|刚才(?:贴|给)(?:的)?(?:网址|链接)|just gave me (?:the |a )?(?:url|link|address)/.test(q) && latest.length===1)return latest[0];
  if(/最早发的|最先发的/.test(q))return shown[0].length===1?shown[0][0]:undefined;
  if(/第.{0,5}后面那本|after the first/.test(q))return menu[1];
  if(/中间|\bmiddle\b/.test(q) && menu.length%2===1)return menu[(menu.length-1)/2];
  if(/另一个|other link/.test(q) && menu.length===2 && latest.length===1)return menu.find(href=>href!==latest[0]);
  if(/末尾|末项|靠后|排在?最后|最后一|后一(?:个|项|本)|\blast (?:one|entry|item|option|choice)|\blatter\b/.test(q))return menu.at(-1);
  if(/头一(?:个|项)|开头|排头|\bformer\b/.test(q))return menu[0];
  const ordinal=/(倒数第|第|编号|序号)\s*([一二三四五六七八九]|\d+)|([一二三四五六七八九]|\d+)\s*号|\b(?:option|item|entry|choice|number|position)\s+(one|two|three|four|\d+)\b|\b(first|second|third|fourth|penultimate)\b/.exec(q);
  if(!ordinal)return;
  const token=ordinal[2]??ordinal[3]??ordinal[4]??ordinal[5];
  const words:Record<string,number>={first:1,second:2,third:3,fourth:4,one:1,two:2,three:3,four:4,penultimate:2};
  const index=words[token]??(token.length===1 && '一二三四五六七八九'.includes(token)?'一二三四五六七八九'.indexOf(token)+1:Number(token));
  if(index<1 || index>menu.length)return;
  return ordinal[1]==='倒数第'||token==='penultimate'?menu[menu.length-index]:menu[index-1];
}

/** Interpret unfamiliar wording only within the named learning tools or choices
 * actually displayed since the last topic change. The catalog owns every href. */
export async function resolveTrainingLinks(question:string,history:AssistantMessage[],lang:Lang,read:ReadAssistantIntent,saved?:TrainingMenu) {
  const mode=assistantTrainingLinkMode(question);
  if(!mode || /指南|教程|攻略|说明书|\b(?:guide|tutorial|instructions)\b/i.test(question))return;
  const shown=saved?.entries.map(e=>e.paths)??trainingHistory(history);
  const candidates=new Set(shown.flat());
  const names=question.toLowerCase().match(/\b(?:f2l|oll|pll|zbll|cmll)\b/g)??[];
  for(const name of names) {
    for(const path of ['/alg/3x3/'+name,'/alg/3x3/'+name+'/select','/alg/3x3/2-look-'+name,'/recognize/'+name])
      if(destinations.has(path))candidates.add(path);
  }
  if(/十字|\bcross\b/i.test(question))for(const path of ['/cross_trainer','/alg/3x3/cross','/xcross_trainer'])candidates.add(path);
  if(/二阶|涂色|2x2/i.test(question))candidates.add('/scramble/solver?event=222');
  if(/逐帧|数帧|frame counter/i.test(question))candidates.add('/frame-count');
  if(!candidates.size || candidates.size>60)return;
  const entries=[...candidates].filter(path=>destinations.has(path));
  const output=(paths:string[])=>{
    const actions=paths.map(href=>({id:'nav:'+href,href,title:destinations.get(href)![lang]}));
    return {answer:actions.map((a,i)=>(actions.length>1?(i+1)+'. ':'')+'[['+a.id+']]').join('\n'),actions,sources:actions.map(a=>({...a,read:false})),navigation:mode};
  };
  const q=question.normalize('NFKC').toLowerCase();
  const library=/公式(?:库|页|菜单)|\b(?:two|2)[ -]look\s+(?:oll|pll)\b|\blibrar(?:y|ies)\b/.test(q);
  const recognition=/识别|recognition/.test(q);
  const selector=/挑案例|选例|case selector|选例器|训练页/.test(q);
  if(mode==='link' && names.length && new Set(names).size===names.length &&
     !/以及其他|except|除了|除外|不要.*(?:oll|pll)|rather than|instead of/.test(q) &&
     !selector && library!==recognition && !/数帧|十字|求解器|solver|timer/.test(q)) {
    const twoLook=/两步|二步|2.look|two.look/.test(q);
    const paths=names.map(name=>recognition?'/recognize/'+name:'/alg/3x3/'+(twoLook?'2-look-':'')+name);
    if(paths.every(path=>entries.includes(path)))return output(paths);
  }
  if(mode==='link' && /普通十字训练/.test(q) && /十字最优解训练/.test(q) &&
      !/除了|不要|除外|十字扩展|xcross|识别|公式库|求解器|数帧|计时器|以及其他/.test(q)) {
    const paths=['/cross_trainer','/alg/3x3/cross'];
    return output(q.indexOf('普通十字训练')<q.indexOf('十字最优解训练')?paths:paths.reverse());
  }
  if(mode==='link' && names.length===0 && /(?:书签|网址|链接)/.test(q) &&
      /数帧器/.test(q) && /二阶(?:涂色)?求解器|求解器.{0,5}二阶/.test(q) && !/不要|除外|还要|以及|十字|计时/.test(q)) {
    const paths=['/frame-count','/scramble/solver?event=222'];
    return output(q.indexOf('数帧器')<Math.min(...['二阶','求解器'].map(t=>q.indexOf(t)).filter(i=>i>=0))?paths:paths.reverse());
  }
  if((!names.length || names.length===1 && /第.{1,4}项/.test(q)) && !/十字|求解|涂色|视频|桥式|数帧|\band\b(?!\s+(?:open|enter|go to|send|paste|copy)\b)|和|以及/.test(q)) {
    const selected=displayedTrainingSelection(q,shown,saved);
    if(selected && (!names.length || names.some(name=>selected.split('/').includes(name))))return output([selected]);
  }
  const asksNumber=/排在几号|是几号|which number/i.test(q);
  if(asksNumber && mode==='link') {
    const menu=[...shown].reverse().find(paths=>paths.length>1);
    const ordinary=/普通版|普通十字|standard cross/i.test(q) && menu?.indexOf('/cross_trainer');
    if(typeof ordinary==='number' && ordinary>=0) {
      const reply=output([menu![ordinary]]);
      return {...reply,answer:(lang==='zh'?'第 '+(ordinary+1)+' 项':'Item '+(ordinary+1))+' '+reply.answer};
    }
  }
  const crossMenu=shown.filter(paths=>paths.length>1).at(-1);
  if(crossMenu?.includes('/cross_trainer') && crossMenu.includes('/alg/3x3/cross') && !asksNumber &&
      !/除了|不要|之外|区别|另一个|两个|和|both/.test(q)) {
    const regular=/普通版|普通十字|standard cross/.test(q);
    const optimal=/最优解|optimal cross/.test(q);
    if(regular!==optimal)return output([regular?'/cross_trainer':'/alg/3x3/cross']);
  }
  if(shown.length && /刚才|前一个|先前的|之前.*(?:工具|入口)|earlier tool/i.test(q)) {
    const type=/桥式公式库|roux algorithm library/.test(q)?'/alg/3x3/cmll':/涂色|求解器|solv(?:er|ing)/i.test(q)?'/scramble/solver?event=':/数帧|逐帧|frame counter/i.test(q)?'/frame-count':null;
    const matches=type?[...new Set(shown.flat())].filter(path=>path.startsWith(type)):[];
    if(matches.length===1 && !names.length)return output(matches);
  }
  if(/数帧器|frame counter/i.test(q) && !names.length && !/和|以及|\band\b/i.test(q))return output(['/frame-count']);
  const direct=assistantNavigationRequest(question,history,lang);
  if(direct?.navigation && direct.actions?.length && direct.actions.every(action=>entries.includes(action.href)))return direct;
  const instruction='Resolve ONLY a request for training links or an explicit command to open one. Return JSON {"indexes":[...]} using zero-based CATALOG indices in requested display order. Each history row contains catalog indices, chronological order. A numbered menu reference is ONE-based in its ORIGINAL DISPLAYED MENU, not in the catalog. Single history rows record subsequent selections. Resolve first/previous/other from the actual sequence. Distinguish recognition, case selector, algorithm library, two-look and optimal cross. Do not drop a requested item. Return null for an ambiguous or unavailable choice, other task, explanation, hypothetical command, or additional question. Never generate addresses or an answer.';
  const result=await read(instruction,{question,catalog:entries.map((path,i)=>[i,path,destinations.get(path)![lang]]),history:shown.map(paths=>paths.map(path=>entries.indexOf(path)))});
  const parsed=z.object({indexes:z.array(z.number().int().min(0).max(entries.length-1)).min(1).max(12)}).strict().safeParse(result);
  if(!parsed.success)return;
  const indices=parsed.data.indexes;
  if(new Set(indices).size!==indices.length || mode==='open' && indices.length!==1)return;
  return output(indices.map(i=>entries[i]));
}
