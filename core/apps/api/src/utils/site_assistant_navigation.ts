import { pinyin } from 'pinyin-pro';
import { PAGE_META } from '@cuberoot/shared/page-catalog';
import { SITE_DIRECTORY_GROUPS, SITE_DIRECTORY_TEXTS } from '@cuberoot/shared/site-directory';
import { ALG_CATALOG } from '@cuberoot/shared/alg-catalog';
import { ASSISTANT_FEATURE_LINKS, ASSISTANT_MODE_DESTINATIONS, assistantOpenTarget, isAssistantPracticeDestination, assistantPracticeNavigation, assistantMenuSelection, assistantPhraseWords, type AssistantAnswer, type AssistantMessage } from '@cuberoot/shared/site-assistant';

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
const restrictedRoots=SITE_DIRECTORY_GROUPS.flatMap(group=>group.entries.filter(entry=>
  ('lockedForNonAdmin' in entry && entry.lockedForNonAdmin) || ('adminOnly' in entry && entry.adminOnly)).map(entry=>entry.href));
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
export function assistantNavigationRequest(question:string,history:AssistantMessage[],lang:Lang):AssistantAnswer|undefined {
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
  const selection=assistantMenuSelection(normalized);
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
      if (!/菜单|清单|列表|那组|原来|刚才/u.test(question) || previous?.role!=='user'
          || !(assistantMenuSelection(previous.content) || /^第.+(?:项|个|条)$/u.test(assistantOpenTarget(previous.content) ?? ''))) break;
    }
    const digits='零一二三四五六七八九';
    const number=ordinal?.[1]?.replace('两','二');
    const index=selection?.index ?? (number?.startsWith('十') ? 10+digits.indexOf(number.slice(1))
      : number ? (/^\d+$/.test(number)?Number(number):digits.indexOf(number))
      : ['first','second','third','fourth'].indexOf(ordinal?.[2]?.toLowerCase() ?? '')+1);
    let href:string|undefined;
    try {const saved=line && JSON.parse(line); if(Array.isArray(saved)) href=saved.at(index<0?index:index-1);} catch { /* legacy or truncated history */ }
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
