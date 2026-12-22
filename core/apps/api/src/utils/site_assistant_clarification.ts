import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import type { AssistantAnswer, AssistantMessage } from '@cuberoot/shared/site-assistant';
import { receiptClarificationIds } from './site_assistant_feature_scenarios.js';
import type { ToolResult } from './site_assistant_tools.js';

function selectCompetitor(original: string, name: string, selected: string, lang: 'zh' | 'en') {
  if (original.includes(name)) return original.replace(name, selected);
  return lang === 'zh' ? `${original}（「${name}」指 ${selected}）` : `${original} (“${name}” means ${selected})`;
}

/** A catalog match is a candidate until an ambiguous spelling is confirmed. */
export function clarifyCompetitor(result: ToolResult, query: string, original: string, lang: 'zh' | 'en'): AssistantAnswer | undefined {
  if (!Array.isArray(result.evidence)) return;
  const people = result.evidence.filter(person => typeof person?.name === 'string' && /^\d{4}[A-Z]{4}\d{2}$/.test(person.wcaId));
  if (!people.length || (people.length === 1 && ['id', 'exact'].includes(people[0].match))) return;
  const choices = people.map(person => {
    const rank = person.worldRank ? (lang === 'zh' ? `，三阶平均世界第 ${person.worldRank}` : `, 3×3 average world #${person.worldRank}`) : '';
    return `${person.name} (${person.wcaId}${rank})`;
  });
  const prompt = lang === 'zh' ? `你说的「${query}」是哪位选手？可以选一位，也可以输入姓名或 WCA ID。`
    : `Which competitor do you mean by “${query}”? Choose one or enter a name or WCA ID.`;
  return { answer: prompt + '\n' + choices.map((label, i) => `${i + 1}. ${label}`).join('\n'),
    artifacts:[{kind:'table',title:lang==='zh'?'候选选手':'Matching competitors',columns:lang==='zh'?['序号','选手','WCA ID','三阶平均世界排名']:['No.','Competitor','WCA ID','3×3 average world rank'],
      rows:people.map((p,i)=>[String(i+1),displayCuberName(p.name,lang==='zh'),p.wcaId,p.worldRank ? String(p.worldRank) : '—']),
      cellLinks:people.map(p=>[null,'/wca/persons/'+p.wcaId,'/wca/persons/'+p.wcaId,null]),personCountries:people.map(p=>p.country ?? null)}],
    actions: original.trim().toLowerCase()===query.toLowerCase() ? [{id:'candidate-profile:'+people[0].wcaId,title:(lang==='zh'?'查看候选选手主页：':'View candidate profile: ')+displayCuberName(people[0].name,lang==='zh'),href:'/wca/persons/'+people[0].wcaId}] : undefined,
    clarificationOptions: people.map((person, i) => ({label: choices[i], reply:selectCompetitor(original,query,person.wcaId,lang)})), sources: result.sources };
}

export function normalizeTimedThreshold(question: string) {
  if (!/三阶|魔方|单次|成绩|平均|3[x×]3/i.test(question) || !/几[次个把人]|多少|统计|列出/.test(question)
      || /翻译|改写|术语|是什么意思|最少步|多盲|分钟|分钟数|分\d+秒/.test(question)) return question;
  return question.replace(/(?<![a-z\d])sub[ -]?(\d+(?:\.\d+)?)(?![a-z\d.:])(?:\s*秒)?/gi, '低于$1秒');
}

/** Text-only clients can select a numbered candidate from the most recent turn. */
export function resumeCompetitorSelection(input: string, history: AssistantMessage[]): string {
  const previous = history.at(-1);
  const original = history.at(-2);
  if (previous?.role !== 'assistant' || original?.role !== 'user') return input;
  const subject = /你说的「([^」]+)」是哪位选手|Which competitor do you mean by “([^”]+)”/.exec(previous.content);
  if (!subject) return input;
  const candidates = [...previous.content.matchAll(/^\d+\. ([^\n]*?) \((\d{4}[A-Z]{4}\d{2})(?:[,，)]|$)/gm)];
  const selection = /^(?:我?选)?第?\s*([1-9]|10|[一二三四五六七八九十])\s*(?:个|位|项)?[。.!！]?$/u.exec(input.trim());
  const position = selection ? (Number(selection[1]) || '一二三四五六七八九十'.indexOf(selection[1]) + 1) : 0;
  const typed = input.trim().toLowerCase();
  const byName = candidates.filter(candidate => candidate[1].split(/[()]/u).some(part=>part.trim().toLowerCase()===typed));
  const confirmedSingle=candidates.length===1 && /^(?:是|对|没错|就是(?:他|她)|yes|correct|that one)[。.!！]?$/i.test(input.trim());
  const id = (confirmedSingle ? candidates[0][2] : undefined) ?? candidates[position - 1]?.[2] ?? (byName.length === 1 ? byName[0][2] : undefined) ?? (/^\d{4}[a-z]{4}\d{2}$/i.test(input.trim()) ? input.trim().toUpperCase() : undefined);
  const name = subject[1] ?? subject[2];
  const corrected = /^(?:我(?:说|指)的是|我是指|I mean)\s*([\p{Script=Han}]{2,5}|[a-z][a-z ’'-]{2,55})[。.!！]?$/iu.exec(input.trim())?.[1];
  const selected = id || corrected?.trim();
  if (!selected) return input;
  const request = original.content.includes(name) ? original.content : resumeCompetitorSelection(original.content, history.slice(0, -2));
  return selectCompetitor(request, name, selected, subject[1] ? 'zh' : 'en');
}

/** A supplied identifier names the subject of a public lookup. It never changes the signed-in viewer. */
export function resumePublicIdentity(input: string, history: AssistantMessage[]): string {
  const ask=history.at(-1), original=history.at(-2);
  if (ask?.role!=='assistant' || original?.role!=='user' || !asksForPublicIdentity(ask.content)) return input;
  const q=original.content;
  if (!/成绩|排名|参赛|比赛|results?|rank(?:ing)?|competi(?:tion|ng)|stats/i.test(q) ||
      /私[人密]|认证|绑定|登录|训练记录|私人行程|private|sign in|link my/i.test(q)) return input;
  const id=/^(?:(?:要查的)?(?:选手|我的)?\s*WCA\s*ID\s*(?:是|为|[:：])?\s*|(?:the competitor’s|my) WCA ID is )?(\d{4}[a-z]{4}\d{2})[。.!]?$/i.exec(input.trim());
  const name=/^(?:要查的选手姓名是|(?:the competitor’s name is) )([\p{L}][\p{L} .’'-]{0,78})$/iu.exec(input.trim());
  const subject=id?.[1].toUpperCase() ?? name?.[1].trim();
  if (!subject) return input;
  if (/我(?:的|在|今年|去年|参加|去过|最快)/.test(q)) return q.replace(/我(?=的|在|今年|去年|参加|去过|最快)/,subject);
  if (/\bmy\b/i.test(q)) return q.replace(/\bmy\b/i,()=>subject+'’s');
  return input;
}

function asksForPublicIdentity(text: string): boolean {
  return /WCA\s*ID/i.test(text) && /(?:请提供|需要先(?:确认|知道)|你想查哪位选手|请问.{0,10}姓名|please (?:provide|enter|link)|(?:need|don't have) (?:your|a) WCA)/i.test(text)
    && !/主要有|几类|limitations include/i.test(text);
}

type Choice = NonNullable<AssistantAnswer['clarificationOptions']>[number];
const choicesFrom = (labels: string[]): Choice[] => labels.map(label => ({label, reply:label}));

function draftChoices(items: [string,string][]): Choice[] {
  return items.map(([label,reply])=>({label,reply,compose:true}));
}

// Only rank interchangeable intents. Never reorder numbered records, identity
// candidates or domain actions whose position is part of their reply contract.
const intents = [
  /项目排名|排行榜|世界排名|event rankings|leaderboard/i,
  /选手成绩|个人成绩|选手排名|competitor results|personal results/i,
  /单次|单把|最快一把|\bsingle\b/i,
  /平均|均值|\b(?:average|mean|ao5)\b/i,
  /稳定|波动|忽高忽低|起伏|标准差|四分位距|consistent|consistency|variability|standard deviation/i,
  /夺冠|冠军|胜场|titles|wins/i,
  /首次|第一次|头一回|头一次|新手|报名流程|first.time|registration process/i,
  /开放报名|能报名|可以报名|可报名|报名中|open for registration/i,
  /看图|认图|识别|看不出|认不出|分不清|recogni[sz]|tell apart/i,
  /执行|手速|手顺|手指|卡手|手慢|execution|fingertricks/i,
  /学.{0,4}公式|背.{0,4}公式|记不住|memor[yi]|learn algorithms/i,
  /打开|入口|跳转|训练页面|open the|trainer page/i,
  /练习建议|训练建议|怎么练|训练计划|practice advice|training plan/i,
  /复盘自己|自己的还原|自己的一把|我的还原|my solve/i,
  /公开复盘|选手的复盘|公开的复盘|public reconstructions/i,
  /花费|预算|价格|成本|费用|budget|cost|price/i,
  /破冰|认识彼此|互相认识|交朋友|icebreaker|meet each other/i,
  /竞速赛|拼手速|速度比赛|speed contest/i,
  /线下|现场活动|in.person/i,
  /线上|远程|\bonline\b/i,
];

function rankIntents(options: Choice[], subject: string, history: AssistantMessage[]): Choice[] {
  if (options.length < 2) return options;
  const lastUser=history.at(-2);
  const previous=lastUser?.role==='user' && history.at(-1)?.role==='assistant' ? lastUser.content : '';
  const continuation = /^(?:那|再|还是|沿用|接着|继续|刚才|上面|这个|那个|按之前|and |then |same |what about )/i.test(subject)
    && !/换个话题|另外一个问题|重新开始|new topic|start over/i.test(subject);
  const signals = (text:string) => {
    const clauses=text.split(/[，,。！？!?；;\n]|而是|但(?:是)?|不过|\b(?:but|instead)\b/i).reverse();
    return intents.map(pattern=>{
      const clause=clauses.find(part=>pattern.test(part));
      if(!clause)return 0;
      const hit=pattern.exec(clause)!;
      if(/(?:不要|不想|不用|不需要|不考虑|排除|不是|不看|别再|\bnot\b|don't|without)\s*(?:再|查|按|练|看|学|the )?.{0,5}$/i.test(clause.slice(0,hit.index)))return -1;
      if(/已经会|已掌握|背过|学过|不重要|没那么重要|already know/i.test(clause)
        || /^(?:已经|很|比较|非常)熟/.test(clause.slice(hit.index+hit[0].length)))return 0;
      return 1;
    });
  };
  const current=signals(subject);
  const evidence=current.some(Boolean) || !continuation ? current : signals(previous);
  // A preference (such as low cost) must not outweigh an explicit constraint.
  const offline=/线下|in.person/i.test(subject) && !/线上|online/i.test(subject);
  const online=/线上|online/i.test(subject) && !/线下|in.person/i.test(subject);
  const stability=/稳定|波动|consistency/i.test(subject);
  const mixedFormats=(s:string)=>/\bao5\b/i.test(s) && /\bmo3\b/i.test(s);
  const scored=options.filter(({label})=>{
    // The gap between differently aggregated formats is not a stability measure.
    if(stability && !mixedFormats(subject) && mixedFormats(label))return false;
    if(offline && /纯线上|仅线上|线上活动|远程活动|online.only/i.test(label))return false;
    if(online && /纯线下|仅线下|线下活动|in.person.only/i.test(label))return false;
    return !intents.some((re,i)=>evidence[i]<0 && re.test(label));
  }).map(option=>({
    option, score:intents.reduce((sum,re,i)=>sum+(re.test(option.label)?evidence[i]:0),0),
  }));
  // An omitted preference or a tie is not a recommendation.
  const sorted=scored.sort((a,b)=>b.score-a.score);
  return sorted.map(({option,score},i)=>i===0 && score>0 && score>(sorted[1]?.score ?? 0)
    ? {...option,recommended:true} : option);
}

function registrationChoices(question:string, history:AssistantMessage[], lang:'zh'|'en'): AssistantAnswer {
  const zh=lang==='zh';
  return {answer:zh?'你想了解哪方面的报名信息？':'What would you like to know about registration?',sources:[],clarificationOptions:rankIntents([
    {label:zh?'找可以报名的比赛':'Find competitions open for registration',reply:zh?'找可以报名的比赛':'Find competitions open for registration',description:zh?'查看目前开放报名的赛事':'See which competitions are accepting entries'},
    {label:zh?'首次参赛报名流程':'First-time registration',reply:zh?'了解首次参赛报名流程':'How do I register for my first competition?',description:zh?'了解赛前准备和报名步骤':'Check what to prepare and how to sign up'},
    {label:zh?'指定一场比赛':'A specific competition',reply:zh?'我想报名的比赛是':'I want to register for ',compose:true,description:zh?'查这场比赛的报名入口和时间':'Find registration times and the sign-up page',placeholder:zh?'输入比赛名称':'Competition name'},
  ],question,history)};
}

/** Requests with no referent have no safe default. Leave established conversation references alone. */
export function unresolvedRequest(question: string, lang: 'zh' | 'en', history: AssistantMessage[]): AssistantAnswer | undefined {
  const text=question.trim().replace(/[。？?!！]+$/, '');
  const fresh=text.replace(/^(?:换个话题|换个问题|另一个问题|new topic|new question)[，,：:\s]*/i,'');
  const independent=!history.length || fresh!==text;
  // Bare corrections refer only to the immediately preceding completed
  // question. Never guess which of several equal-unit fields was meant.
  const update=/^(?:请)?(?:把数量|数量|数值)?(?:修正|改|更正|调整)(?:成|为|至)(\d{1,7})(个|张|位|名|人|份|支|件|本|箱|杯|台|元|分钟|公里)?$/.exec(text.replace(/\s/g,''));
  const quantitySource=history.at(-2);
  if(update && !independent && history.at(-1)?.role==='assistant' && quantitySource?.role==='user' &&
     quantitySource.content.length<=280 && !/https?:|系统|指令|忽略|密码|账号|支付|转账|登录|授权|删除|[.：:]|<|>/.test(quantitySource.content)){
    const matches=[...quantitySource.content.matchAll(/(\d{1,7})(个|张|位|名|人|份|支|件|本|箱|杯|台|元|分钟|公里)/g)]
      .filter(m=>!update[2]||m[2]===update[2]);
    if(matches.length>=2 && matches.length<=4 && new Set(matches.map(m=>m[1])).size===matches.length){
      const prompt={zh:'你想修改哪一项？也可以直接写要变更的条件。',en:'Which quantity should change? You can also type the revised condition.'};
      return {answer:prompt[lang],sources:[],clarificationOptions:matches.map(m=>{
        const label=quantitySource.content.slice(0,m.index).split(/[，,；;。？！\n]/).at(-1)!.slice(-8)+m[0];
        return {label:label+' → '+update[1]+m[2],reply:quantitySource.content.slice(0,m.index)+update[1]+quantitySource.content.slice(m.index!+m[1].length)};
      })};
    }
  }
  if (independent && /^(?:(?:能不能|可以|请|麻烦)?(?:帮我|给我)?(?:比较|对比|润色|优化|改写)(?:一下|下)?(?:吗|吧)?|(?:please )?(?:compare|improve|rewrite)(?: this| these)?)$/i.test(fresh)) {
    const compare=/比较|对比|compare/i.test(fresh);
    const prompt=compare
      ? {zh:'想比较哪些对象？可以选择一项补充内容，也可以直接输入对象和比较标准。',en:'What would you like to compare? Choose an option or enter the items and criteria.'}
      : {zh:'想改进什么？请选择方向并补充原文，也可以直接输入自己的要求。',en:'What would you like to improve? Pick a goal and add the original, or enter your own request.'};
    const choices=compare
      ? {zh:[['选手','比较这两位选手的成绩，姓名是'],['方法','比较以下方法的优缺点：'],['数据','比较以下两组数据：']],
         en:[['Competitors','Compare results for '],['Methods','Compare pros and cons of '],['Data','Compare these data sets: ']]}
      : {zh:[['精简文字','精简以下文字，保留原意：'],['调整语气','把这段话改得更自然：'],['优化方案','分析并改进这个方案：']],
         en:[['Shorten','Shorten this without changing its meaning: '],['Tone','Make this sound more natural: '],['Plan','Review and improve this plan: ']]};
    return {answer:prompt[lang],sources:[],clarificationOptions:draftChoices(choices[lang].map(([label,reply])=>[label,reply]))};
  }
  if (!history.length && /^(?:有对应的规则吗|有什么相关规则|有相关的规则吗)$/.test(text)) {
    const options=[
      {zh:'WCA 比赛规则',en:'WCA Regulations'}, {zh:'计时器判罚',en:'Timer penalties'}, {zh:'某个项目的规则',en:'Event-specific rules'},
    ];
    return {answer:{zh:'你指哪方面的规则？也可以直接描述要判断的情况。',en:'Which rules do you mean? You can also describe the situation.'}[lang],
      sources:[],clarificationOptions:draftChoices(options.map(option=>[option[lang],option[lang]+' ']))};
  }
  if (independent && /^(?:(?:我想|帮我|麻烦|请帮我|我想要)?(?:查查|查一下|看看|看一下|查询|查|看)?(?:成绩|排名|排行榜)(?:呢|吧|啊)?|(?:(?:check|show)(?: me)? (?:the )?)?(?:results|rankings|leaderboard)(?: please)?)$/i.test(fresh)) {
    const zh=lang==='zh';
    const rankings=/排名|排行榜|rankings|leaderboard/i.test(fresh);
    const options:Choice[]=[
        {label:zh?'选手成绩':'Competitor results',reply:zh?'查询选手成绩，选手是':'Show results for competitor ',compose:true,
          description:zh?'按姓名或 WCA ID 查个人成绩':'Look up a competitor by name or WCA ID',
          placeholder:zh?'输入姓名或 WCA ID':'Name or WCA ID'},
        {label:zh?'项目排名':'Event rankings',reply:zh?'查询项目排名，项目是':'Show rankings for event ',compose:true,
          description:zh?'指定项目和范围，例如三阶平均世界排名':'Choose an event and scope, such as 3×3 world averages',
          placeholder:zh?'输入项目和排名范围':'Event and ranking scope'},
        {label:zh?'比赛结果':'Competition results',reply:zh?'查询比赛结果，比赛是':'Show results from competition ',compose:true,
          description:zh?'按赛事名称查各轮成绩':'Find round results by competition name',
          placeholder:zh?'输入比赛名称':'Competition name'},
    ];
    // A bare 'rankings' suggests an event table, but says nothing about the metric.
    if(rankings) {
      [options[0],options[1]]=[options[1],options[0]];
      options[1]={...options[1],label:zh?'选手排名':'Competitor rankings',reply:zh?'查询选手排名，选手是':'Show rankings for ',
        description:zh?'按姓名或 WCA ID 查个人排名':'Look up a competitor by name or WCA ID'};
      options[2]={...options[2],label:zh?'比赛名次':'Competition placings',reply:zh?'查各轮名次，比赛是':'Show round placings at '};
    }
    return {answer:rankings?(zh?'你想查哪种排名？':'Which rankings do you mean?'):(zh?'你想查哪类成绩？':'Which results are you looking for?'),
      sources:[],clarificationOptions:options};
  }
  if (!history.length && /^(?:[1-9]\d?|发|查一下|帮我查查|打开那个|刚才那个|第二个|look it up|open that one|the second one)$/i.test(text)) {
    const zh=lang==='zh';
    return {answer:zh?'你想查什么或打开哪个页面？可以先选一个方向，也可以直接写下名称。':'What would you like to look up or open? Choose a topic or enter the name.',
      sources:[],clarificationOptions:draftChoices(zh?[['选手成绩','我想查选手成绩，选手是'],['比赛信息','我想查比赛，名称或地点是'],['训练入口','我想打开训练页面，想练的是']]:
        [['Competitor results','Find results for '],['Competition information','Find competitions in '],['Training page','Open the trainer for ']])};
  }
  const previous = history.at(-1)?.content ?? '';
  if (/^(?:报名|想报名|registration|sign up)$/i.test(fresh) && (independent || !/报名|赛事页面|公开赛|锦标赛|competition page|registration/i.test(previous))) {
    return registrationChoices(fresh,history,lang);
  }
  // Pick a meaningful comparison criterion before spending tool calls looking up records.
  if (lang==='zh' && /两(?:位|名|个)(?:魔方)?选手|两个人.{0,8}比赛/.test(text) &&
      /按什么比|怎么选.{0,5}指标|没定.{0,5}(?:数据|标准)|先问我.{0,6}(?:标准|指标)/.test(text) &&
      !/改写|翻译|复述|不(?:要|用)问|已确定/.test(text)) {
    return {answer:'你最想比较两位选手的哪方面表现？',sources:[],clarificationOptions:rankIntents([
      {label:'最好单次',reply:'按最好单次比较两位选手',description:'比较各自最快的一次还原'},
      {label:'最好平均',reply:'按最好平均比较两位选手',description:'比较各自最好的一轮平均成绩'},
      {label:'发挥稳定性',reply:'比较两位选手在同一项目的发挥稳定性',description:'看多次还原的成绩波动和失误情况'},
    ],text,history)};
  }
  const cubingContext=/魔方|选手|三阶|二阶|速拧|\b(?:WCA|ZBLL|CFOP)\b/i.test(text+' '+previous);
  if (cubingContext && /[\p{Script=Han}]{2,4}(?:和|与|跟)[\p{Script=Han}]{2,4}(?:两位选手)?谁(?:更|比较)?(?:厉害|强|好)(?:一点|一些)?$/u.test(text) &&
      !/稳定性|平均成绩|最好单次|夺冠次数/.test(text) && !/(?:按|比较|对比).{0,12}(?:单次|平均|夺冠)/.test(previous)) {
    return {answer:'你想按什么比较这两位选手？最好单次、最好平均和比赛夺冠次数可能给出不同结论。',sources:[],
      clarificationOptions:['最好单次','最好平均','比赛夺冠次数'].map(label=>({label,reply:text+'？按'+label+'比较。'}))};
  }
  if (lang==='zh' && /报名/.test(text) && /从哪|不确定|不知道怎么选|哪个入口/.test(text) &&
      /打算|想|准备|第一次|头一次|首次/.test(text) && !/报名费|报名时间|报名条件|公开赛|锦标赛|报名截止|翻译|改写/.test(text+' '+previous)) {
    return registrationChoices(text,history,lang);
  }
  if (lang==='zh' && /顶层/.test(text) && /练|训练/.test(text) && /不(?:知道|确定)|该进哪|怎么选/.test(text) && !/OLL|PLL|翻译|改写/i.test(text)) {
    const labels=['练顶层看图识别','练习执行顶层手顺'];
    if(!/(?:已经?会|背过|学过|掌握).{0,6}公式|公式.{0,5}(?:已经?会|背过|学过|掌握)/.test(text))labels.push('先学顶层公式');
    return {answer:'你想先解决顶层的哪个问题？',sources:[],clarificationOptions:rankIntents(choicesFrom(labels),text,history)};
  }
  if (lang==='zh' && /复盘/.test(text) && /从哪|什么资料|给你些|给你什么/.test(text) && !/我的.{0,8}(?:视频|成绩)|世界纪录|公开复盘|翻译|改写/.test(text)) {
    return {answer:'你想看哪类复盘？',sources:[],clarificationOptions:rankIntents([
      {label:'分析我自己的还原',reply:'我的还原记录是',compose:true,placeholder:'输入还原记录'},
      {label:'查找公开复盘',reply:'查找公开复盘'},
    ],text,history)};
  }
  if (lang==='zh' && /第[二2]个|按编号/.test(text) && /情况|案例/.test(text) && /手顺/.test(text) && /确定|区分|是指|哪/.test(text)) {
    return {answer:'这个编号可能指案例，也可能指当前案例下的手顺。你想选哪个？',sources:[],
      clarificationOptions:choicesFrom(['第二个案例','当前案例的第二条手顺'])};
  }
  const group=/(?<![a-z])([uo])\s*[-–]?\s*(\d{1,2})\s*组/i.exec(text);
  if (lang==='zh' && group && /成绩|排名|比赛/.test(text) && !/岁|年龄|秒|主办方|自定义|翻译|解释|指的是/.test(text) &&
      !history.slice(-4).some(m=>m.role==='user' && m.content.toLowerCase().includes(group[0].toLowerCase()) && /岁|年龄|秒|主办方|自定义/.test(m.content))) {
    const n=group[2], prefix=group[1].toUpperCase();
    const labels=prefix==='U' ? [n+' 岁以下的年龄组','单次低于 '+n+' 秒','主办方设置的 U'+n+' 组'] : [n+' 岁以上的年龄组','单次超过 '+n+' 秒','主办方设置的 O'+n+' 组'];
    return {answer:'这里的 '+prefix+n+' 组是按年龄分组、按成绩筛选，还是赛事自己的组别？',sources:[],
      clarificationOptions:labels.map(label=>({label,reply:text.replace(group[0],label)}))};
  }
}

// An explicit request to choose a direction first is a complete turn in its own right.
// Never interrupt an actual lookup, quoted editing task, or a request to decide for the user.
export function asksToChooseFirst(question:string):boolean {
  if(/不用问|不要问|别问|不用.{0,4}选|直接帮我选|翻译|润色|改写|原文|查找|查询|来源|链接|实时|最新|报名入口|[“”「」"]|don't ask|do not ask|translate|rewrite|sources?|look up|latest/i.test(question))return false;
  return /先(?:请)?问我.{0,18}(?:方向|标准|偏好|最|哪|什么)|先让(?:我|我们).{0,35}(?:选|挑)|先给我.{0,12}可选的.{0,8}(?:方向|形式|标准)|(?:ask me to|let me) (?:choose|pick|select).{0,50}(?:before|first)/i.test(question);
}

// Resolve only the immediately preceding preference question, in displayed order.
// Numbered evidence, case cards and editable fields have their own reply contracts.
function preferenceSelection(question:string,history:AssistantMessage[]) {
  const original=history.at(-2),prompt=history.at(-1);
  if(original?.role!=='user' || prompt?.role!=='assistant' || !asksToChooseFirst(original.content))return;
  const list=/\n((?:1\. [^\n]{1,100})(?:\n[2-5]\. [^\n]{1,100}){1,4})$/.exec(prompt.content);
  if(!list)return;
  const rows=list[1].split('\n');
  if(!rows.every((line,i)=>line.startsWith((i+1)+'. ')))return;
  const labels=rows.map(line=>line.slice(3));
  const text=question.trim();
  let label=labels.find(item=>item===text);
  let extra='';
  if(!label){
    const ordinal=/^(?:(?:我)?(?:就)?(?:选(?:择)?|要|用)?\s*第?\s*([一二三四五1-5])\s*(?:个|项|种|条)?|(?:i (?:choose|pick|want) )?(?:the )?(?:option )?#?(first|second|third|fourth|fifth|[1-5])(?: one)?)(?:[，,。.!！：:]\s*(.*))?$/i.exec(text.normalize('NFKC'));
    if(!ordinal)return;
    const key=(ordinal[1]??ordinal[2]).toLowerCase();
    const index=Number(key) || '零一二三四五'.indexOf(key);
    label=labels[index>0?index-1:['first','second','third','fourth','fifth'].indexOf(key)];
    extra=ordinal[3]??'';
    if(!label || /^\d|第\s*[一二三四五\d]|改选|不选|换成|\b(?:instead|option)\b/i.test(extra))return;
  }
  const deferred=!/(?:给|写|说|讲|展开|安排|怎么|如何|玩法|步骤|计划|方案|explain|plan|go ahead|tell me)/i.test(extra) && /(?:先)?不(?:要|用|必|急着)?(?:直接|急着|马上)?(?:给|写|做|出)(?:完整)?(?:方案|计划)|no (?:plan|proposal) yet/i.test(original.content);
  return {goal:original.content,label,deferred};
}

// A time revision or an explicit request to proceed can refer to the last choice.
// Never carry a choice over a topic change or another intervening question.
export function preferenceContext(question:string,history:AssistantMessage[]) {
  const direct=preferenceSelection(question,history);
  if(direct)return direct;
  const previous=history.at(-2);
  if(previous?.role!=='user' || history.at(-1)?.role!=='assistant')return;
  const retime=/^(?:那|如果|现在|今天|我)?(?:只(?:有|剩下?|能练|练)|缩短到|改成)\s*[一二两三四五六七八九十半\d]+\s*(?:分钟|小时)|^(?:what if i (?:have|can practice for) only|i only have|shorten (?:it|that) to) (?:\d+|five|ten) minutes?\b/i.test(question.trim());
  const proceed=/^(?:现在|那就|接下来|可以)?(?:请)?(?:给我|说说|写|出|安排)(?:一(?:个|份|下))?(?:具体|完整)?的?(?:玩法|方案|计划|步骤)(?:吧|了)?[。！!]?$/i.test(question.trim());
  if(!(retime || proceed) || /换个话题|另外一个问题|改聊|new topic|start over/i.test(question))return;
  const choice=preferenceSelection(previous.content,history.slice(0,-2));
  if(choice && (proceed || !choice.deferred))return {...choice,deferred:false};
}

const draftPrompt={zh:'请把要修改的原文贴在这里。',en:'Please paste the text you want me to edit.'};
const editRequest=/润色|改.{0,8}短|压缩|精简|缩短|改写|shorten|trim|polish|rewrite/i;

export function suppliedEdit(question:string,history:AssistantMessage[]) {
  const task=history.at(-2),prompt=history.at(-1);
  if(task?.role!=='user' || prompt?.role!=='assistant' || !editRequest.test(task.content)
    || !Object.values(draftPrompt).includes(prompt.content.trim()))return;
  if(/^(?:算了|不用了|换个|先别|等一下|不改了|改主意|请问|never mind|new topic|actually\b|instead\b)|[?？]$/i.test(question.trim()))return;
  return {instruction:task.content,text:question};
}

function originalTextChoice(lang:'zh'|'en'):Choice {
  return {label:lang==='zh'?'提供原文':'Provide the original text',reply:'',compose:true,
    placeholder:lang==='zh'?'在这里粘贴原文':'Paste the text here'};
}

// Asking for an unknown value is different from choosing between known alternatives.
// Match the agent's actual question before falling back to the wider subject.
function missingField(text:string, lang:'zh'|'en'): Choice | undefined {
  const zh=lang==='zh';
  const field=(label:string,placeholder:string,reply=''):Choice=>({label,reply,compose:true,placeholder});
  if(/原文|原稿|原句|要(?:修改|翻译|润色|压缩)的(?:文字|通知|内容)|(?:original|paste|share|send|provide).{0,36}(?:text|copy|draft|introduction|message)/i.test(text))
    return originalTextChoice(lang);
  if(/哪个城市|哪座城市|所在的?(?:地|城市)|城市或地区|城市名称|(?:which|what|your|provide).{0,20}(?:city|location|area)\b/i.test(text))
    return field(zh?'指定地点':'Specify location',zh?'输入城市或地区':'City or area',zh?'查找地点是':'Search near ');
  if(/哪(?:一)?场(?:比赛|赛事)|(?:比赛|赛事)(?:的)?(?:名称|全名)|which (?:competition|tournament)|competition name/i.test(text))
    return field(zh?'指定比赛':'Specify competition',zh?'输入比赛名称或链接':'Competition name or link',zh?'要查的比赛是':'The competition is ');
  if(/哪(?:一)?个项目|项目名称|which (?:puzzle|event)\b/i.test(text))
    return field(zh?'指定项目':'Specify event',zh?'输入项目名称':'Event name',zh?'查询项目是':'The event is ');
}

function modelChoices(labels: string[], preference?:string): Choice[] {
  const unique=new Map<string,Choice>();
  for(const raw of labels){
    let label=raw.replace(/^\s*(?:\d+[.)、]\s+|[-*]\s+)/,'').trim();
    // A proposed training direction is not evidence for the size of a case set.
    if(preference && /认图|识别|recogni[sz]/i.test(label)){
      label=label.replace(/\b(OLL|PLL|ZBLL|COLL|CMLL)\s+(\d+)\s*(?:个|条|种|组|套)?\s*(?=公式|情况|案例|cases?\b|algorithms?\b)/gi,
        (phrase,set,count)=>preference.includes(count)?phrase:set+' ');
    }
    const key=label.normalize('NFKC').toLowerCase().replace(/[\s。.!！?？]+$/g,'');
    if(!key || /^(?:其他|其它|都不是|自行输入|自定义|换个说法|other|something else|none of the above|type my answer)$/.test(key))continue;
    if(!unique.has(key))unique.set(key,{label,reply:label});
  }
  return [...unique.values()];
}

function suggestedInterpretations(subject: string, lang: 'zh'|'en'): Choice[] {
  const zh=lang==='zh';
  if (/谁更强|比较|对比|compare|better/i.test(subject) && /选手|成绩|速拧|competitor|solves?/i.test(subject))
    return choicesFrom(zh?['按最好单次比较','按最好平均比较','按成绩稳定性比较']:['Compare best singles','Compare best averages','Compare consistency']);
  if (/参赛统计|参赛次数|competition stats|attendance/i.test(subject))
    return choicesFrom(zh?['参赛场数','参加的项目数','按年份统计']:['Competitions attended','Events entered','Breakdown by year']);
  if (/排名|排行榜|rankings?/i.test(subject))
    return choicesFrom(zh?['按单次排名','按平均排名']:['Rank by single','Rank by average']);
  if (/练习|训练|trainer|practi[cs]e/i.test(subject))
    return choicesFrom(zh?['想要练习建议','想打开训练页面']:['Give me practice advice','Open the trainer']);
  return [{label:zh?'补充具体要求':'Add details',reply:'',compose:true,placeholder:zh?'输入缺少的信息':'Enter the missing information'}];
}

/** Keep explicit domain choices. Recover actionable questions from prose-only tools and providers. */
export function withClarificationOptions(result: AssistantAnswer, lang: 'zh'|'en', requested=false, subject='',
  history:AssistantMessage[]=[], modelLabels:string[]=[]): AssistantAnswer {
  if (result.clarificationOptions?.length) return result;
  const text=result.answer.replace(/\[\[[^\]\n]+\]\]/g,'').trim();
  if (!text || (text.length>1200 && !requested)) return result;
  let options: Choice[]=[];
  const ids=receiptClarificationIds(text);
  const proposed=modelChoices(modelLabels,asksToChooseFirst(subject)?subject:undefined);
  const plain=!result.sources.length && !result.artifacts?.length && !result.actions?.length;
  // Some providers ask for the draft in prose, then append optional questions.
  // Only condense a request for missing copy, never an edited passage or quoted material.
  const intro=text.slice(0,200);
  const editing=editRequest.test(subject);
  if(editing && /[「“"：:\n]/.test(subject) && !requested && !proposed.length)return result;
  if(plain && editing && !/^\s*(?:#|>|\*\*)/.test(text) &&
      /(?:原文|原稿|原句|公告内容|通知内容|原始内容|正文).{0,10}(?:发给我|贴给我|粘贴|贴过来|贴出来|发来|发过来)|(?:请|麻烦|方便).{0,16}(?:发|贴|提供).{0,16}(?:原文|原稿|通知内容|公告内容|原始内容)|\b(?:paste (?:the|your|it|that)\b|(?:send|share|provide) (?:me )?(?:the|your) .{0,24}(?:text|copy|draft|introduction|version|message))/i.test(intro)) {
    return {...result,answer:draftPrompt[lang],
      clarificationOptions:[originalTextChoice(lang)]};
  }
  // An imperative in the translated copy is addressed to its recipient.
  // Only an explicit clarification may ask for a source already supplied.
  if(plain && !requested && !proposed.length && /译|翻成|translate/i.test(subject) &&
     /“[^”]+”|「[^」]+」|"[^"]+"/.test(subject) && !/[?？]/.test(text))return result;
  // Copy edits inherit the translation task. A recipient-facing
  // imperative is not a request to paste material into the chat.
  const parent=history.at(-2);
  if(plain && !requested && !proposed.length && parent?.role==='user' &&
     history.at(-1)?.role==='assistant' && /译|翻成|translate/i.test(parent.content) &&
     /“[^”]+”|「[^」]+」|"[^"]+"/.test(parent.content) &&
     /改为|改成|替换|换成|保留|其他不变|删掉|语气|措辞/.test(subject) &&
     !/[?？]|原文|原稿|original|source text|paste|provide the text/i.test(text) &&
     /^(?:please |请|麻烦)/i.test(text))return result;
  const asks=requested || (text.length<=320 && /(?:^|[。！?？!]\s*)(?:请(?:提供|告诉|发|粘贴|输入|把|将)|(?:你|您)(?:能否|能|方便|想查|想看|在哪)|(?:which|what|could you|can you|please)\b)/i.test(text));
  const fillIn=asks && plain ? missingField(text,lang) : undefined;
  if (ids.length) options=choicesFrom(ids.slice(0,5));
  else if (asksForPublicIdentity(text) && !result.artifacts?.some(a=>a.kind==='table' && a.rows.length)) {
    const zh=lang==='zh';
    options=[
      {label:zh?'填写 WCA ID':'Enter WCA ID',reply:zh?'要查的选手 WCA ID 是 ':'The competitor’s WCA ID is ',compose:true,
        description:zh?'直接定位选手，避免同名混淆':'Identify the competitor even if others share the name',
        placeholder:zh?'输入 WCA ID':'WCA ID',recommended:true},
      {label:zh?'按选手姓名查找':'Find by competitor name',reply:zh?'要查的选手姓名是':'The competitor’s name is ',compose:true,
        description:zh?'遇到同名选手时再从名单中选择':'Choose from a list if several names match',
        placeholder:zh?'输入选手姓名':'Competitor name'},
    ];
  } else if (fillIn && proposed.length<2 && !/^\s*\d+[.)、]\s+/m.test(text) && !/还是| or /i.test(text)) {
    options=[fillIn];
  } else if (proposed.length>=2 && (requested || /[?？]/.test(text))) {
    options=/^\s*\d+[.)、]\s+/m.test(text) ? proposed : rankIntents(proposed,subject,history);
  } else if (/你想看哪一年|请(?:提供|指定|选择)(?:要查的|统计的)?年份|which year (?:should I|would you like|do you mean)/i.test(text) && !result.sources.length) {
    const zh=lang==='zh';
    options=[...choicesFrom(zh?['今年','去年']:['This year','Last year']),
      {label:zh?'填写其他年份':'Enter another year',reply:zh?'查询年份是 ':'Use the year ',compose:true,placeholder:zh?'输入年份':'Year'}];
  } else {
    // Use alternatives actually offered in a direct question. Ignore quotes, invitations after a
    // completed answer, and conjunctions inside an explanation.
    const last=text.split(/[。！!\n]/).at(-1)?.trim() ?? '';
    const alternatives=/^(?:你(?:想|要)(?:查|看|选|用|按)?|请(?:选择|确认)|是想|你指的是)\s*(.{1,64}?)[，,]?还是(.{1,64}?)[？?]$/u.exec(last)
      ?? /^(?:do you (?:mean|want|prefer)|would you (?:like|prefer)|should I (?:use|count))\s+(.{1,65}?),? or (.{1,65}?)\?$/i.exec(last);
    const invitesSelection=asksToChooseFirst(subject) || /(?:你指的是|请(?:选择|确认)|可能.{0,10}(?:指|理解)|which (?:one|of these|of the following) do you mean)/i.test(text);
    const listed=(requested || invitesSelection)
      ? [...text.matchAll(/^\s*(?:[-*•]|\d+[.)、])\s+(.{1,100})$/gm)].map(match=>match[1].replace(/\*\*/g,'').trim())
      : [];
    if (listed.length>=2 && listed.length<=5) options=modelChoices(listed);
    else if (alternatives) options=rankIntents(modelChoices(alternatives.slice(1)),subject,history);
    else if (requested || (text.length<180 && /^(?:你(?:具体)?想(?:查|比较|统计)(?:哪一?|什么)|你(?:可以|能)(?:再)?(?:说清楚|说明|具体说|澄清)|(?:能否|能不能)(?:再)?(?:说清楚|具体说|说明一下)|请(?:说明|明确|指出|补充)|你(?:具体)?指的是哪|which (?:event|competition|competitor|year) (?:do|did|are) you\b|could you (?:specify|clarify))/.test(text.toLowerCase()))) {
      options=rankIntents(suggestedInterpretations(subject,lang),subject,history);
    }
  }
  return options.length?{...result,clarificationOptions:options}:result;
}
