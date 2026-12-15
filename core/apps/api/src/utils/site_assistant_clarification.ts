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

/** Requests with no referent have no safe default. Leave established conversation references alone. */
export function unresolvedRequest(question: string, lang: 'zh' | 'en', history: AssistantMessage[]): AssistantAnswer | undefined {
  const text=question.trim().replace(/[。？?!！]+$/, '');
  if (!history.length && /^(?:有对应的规则吗|有什么相关规则|有相关的规则吗)$/.test(text)) {
    const options=[
      {zh:'WCA 比赛规则',en:'WCA Regulations'}, {zh:'计时器判罚',en:'Timer penalties'}, {zh:'某个项目的规则',en:'Event-specific rules'},
    ];
    return {answer:{zh:'你指哪方面的规则？也可以直接描述要判断的情况。',en:'Which rules do you mean? You can also describe the situation.'}[lang],
      sources:[],clarificationOptions:draftChoices(options.map(option=>[option[lang],option[lang]+' ']))};
  }
  if (!history.length && /^(?:(?:我想|帮我|麻烦)?(?:查查|查一下|看看|看一下|查询|查|看)?(?:成绩|排名)(?:呢)?|(?:(?:check|show)(?: me)? (?:the )?)?(?:results|rankings))$/i.test(text)) {
    const zh=lang==='zh';
    return {
      answer:zh?'你想看一位选手的成绩、某个项目的排名，还是一场比赛的结果？':'Are you looking for a competitor’s results, event rankings, or results from a competition?',
      sources:[], clarificationOptions:draftChoices(zh?
        [['一位选手的成绩','查询选手成绩，选手是'],['一个项目的排名','查询项目排名，项目是'],['一场比赛的结果','查询比赛结果，比赛是']]:
        [['Competitor results','Show results for competitor '],['Event rankings','Show rankings for event '],['Competition results','Show results from competition ']]),
    };
  }
  if (!history.length && /^(?:[1-9]\d?|发|查一下|帮我查查|打开那个|刚才那个|第二个|look it up|open that one|the second one)$/i.test(text)) {
    const zh=lang==='zh';
    return {answer:zh?'你想查什么或打开哪个页面？可以先选一个方向，也可以直接写下名称。':'What would you like to look up or open? Choose a topic or enter the name.',
      sources:[],clarificationOptions:draftChoices(zh?[['选手成绩','我想查选手成绩，选手是'],['比赛信息','我想查比赛，名称或地点是'],['训练入口','我想打开训练页面，想练的是']]:
        [['Competitor results','Find results for '],['Competition information','Find competitions in '],['Training page','Open the trainer for ']])};
  }
  const previous = history.at(-1)?.content ?? '';
  if (/^(?:报名|想报名)$/.test(text) && !/报名|赛事页面|报名入口|competition page|公开赛|锦标赛/i.test(previous)) {
    return {answer:'你想找目前可以报名的比赛，了解首次报名流程，还是报名某一场？',sources:[],clarificationOptions:[
      ...choicesFrom(['找可以报名的比赛','了解首次参赛报名流程']),
      ...draftChoices([['指定一场比赛','我想报名的比赛是']]),
    ]};
  }
  const cubingContext=/魔方|选手|三阶|二阶|速拧|\b(?:WCA|ZBLL|CFOP)\b/i.test(text+' '+previous);
  if (cubingContext && /[\p{Script=Han}]{2,4}(?:和|与|跟)[\p{Script=Han}]{2,4}(?:两位选手)?谁(?:更|比较)?(?:厉害|强|好)(?:一点|一些)?$/u.test(text) &&
      !/稳定性|平均成绩|最好单次|夺冠次数/.test(text) && !/(?:按|比较|对比).{0,12}(?:单次|平均|夺冠)/.test(previous)) {
    return {answer:'你想按什么比较这两位选手？最好单次、最好平均和比赛夺冠次数可能给出不同结论。',sources:[],
      clarificationOptions:['最好单次','最好平均','比赛夺冠次数'].map(label=>({label,reply:text+'？按'+label+'比较。'}))};
  }
  if (lang==='zh' && /(?:打算|想要|准备|打算去)报名/.test(text) && /哪个|哪一个|从哪|不确定/.test(text) && !/报名费|报名时间|报名条件/.test(text)) {
    return {answer:'你要了解报名流程、找可报名的比赛，还是核对某场比赛的费用或项目？',sources:[],
      clarificationOptions:[...choicesFrom(['了解首次报名流程','查可以报名的赛事']),...draftChoices([['核对指定比赛的费用或项目','我想核对这场比赛的']])]};
  }
  if (lang==='zh' && /顶层/.test(text) && /练|训练/.test(text) && /不(?:知道|确定)|该进哪|怎么选/.test(text) && !/OLL|PLL/i.test(text)) {
    return {answer:'你想看图认出顶层情况、练习执行手顺，还是先学顶层公式？',sources:[],
      clarificationOptions:choicesFrom(['练顶层看图识别','练习执行顶层手顺','先学顶层公式'])};
  }
  if (lang==='zh' && /复盘/.test(text) && /从哪|什么资料|给你些|给你什么/.test(text) && !/我的.{0,8}(?:视频|成绩)|世界纪录|公开复盘/.test(text)) {
    return {answer:'你想分析自己的一把还原，还是查看选手已公开的复盘？',sources:[],
      clarificationOptions:[...draftChoices([['分析我自己的还原','我的还原记录是']]),...choicesFrom(['查找公开复盘'])]};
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

function suggestedInterpretations(subject: string, lang: 'zh'|'en'): Choice[] {
  const zh=lang==='zh';
  if (/参赛统计|参赛次数|competition stats|attendance/i.test(subject))
    return choicesFrom(zh?['参赛场数','参加的项目数','按年份统计']:['Competitions attended','Events entered','Breakdown by year']);
  if (/排名|排行榜|rankings?/i.test(subject))
    return choicesFrom(zh?['按单次排名','按平均排名']:['Rank by single','Rank by average']);
  if (/练习|训练|trainer|practi[cs]e/i.test(subject))
    return choicesFrom(zh?['想要练习建议','想打开训练页面']:['Give me practice advice','Open the trainer']);
  return draftChoices(zh?[['补充名称或条件','我指的是'],['换个说法','']]:
    [['Specify the name or condition','I mean '],['Rephrase my request','']]);
}

/** Keep explicit domain choices. Recover actionable questions from prose-only tools and providers. */
export function withClarificationOptions(result: AssistantAnswer, lang: 'zh'|'en', requested=false, subject=''): AssistantAnswer {
  if (result.clarificationOptions?.length) return result;
  const text=result.answer.replace(/\[\[[^\]\n]+\]\]/g,'').trim();
  if (!text || (text.length>1200 && !requested)) return result;
  let options: Choice[]=[];
  const ids=receiptClarificationIds(text);
  if (ids.length) options=choicesFrom(ids.slice(0,5));
  else if (asksForPublicIdentity(text) && !result.artifacts?.some(a=>a.kind==='table' && a.rows.length)) {
    const zh=lang==='zh';
    options=[{label:zh?'填写 WCA ID':'Enter WCA ID',reply:zh?'要查的选手 WCA ID 是 ':'The competitor’s WCA ID is ',compose:true},
      {label:zh?'按选手姓名查找':'Find by competitor name',reply:zh?'要查的选手姓名是':'The competitor’s name is ',compose:true}];
  } else if (/你想看哪一年|请(?:提供|指定|选择)(?:要查的|统计的)?年份|which year (?:should I|would you like|do you mean)/i.test(text) && !result.sources.length) {
    const zh=lang==='zh';
    options=[...choicesFrom(zh?['今年','去年']:['This year','Last year']),
      {label:zh?'填写其他年份':'Enter another year',reply:zh?'查询年份是 ':'Use the year ',compose:true}];
  } else {
    // Use alternatives actually offered in a direct question. Ignore quotes, invitations after a
    // completed answer, and conjunctions inside an explanation.
    const last=text.split(/[。！!\n]/).at(-1)?.trim() ?? '';
    const alternatives=/^(?:你(?:想|要)(?:查|看|选|用|按)?|请(?:选择|确认)|是想|你指的是)\s*(.{1,64}?)[，,]?还是(.{1,64}?)[？?]$/u.exec(last)
      ?? /^(?:do you (?:mean|want|prefer)|would you (?:like|prefer)|should I (?:use|count))\s+(.{1,65}?),? or (.{1,65}?)\?$/i.exec(last);
    const invitesSelection=/(?:你指的是|请(?:选择|确认)|可能.{0,10}(?:指|理解)|which (?:one|of these|of the following) do you mean)/i.test(text);
    const listed=(requested || invitesSelection)
      ? [...text.matchAll(/^\s*(?:[-*•]|\d+[.)、])\s+(.{1,100})$/gm)].map(match=>match[1].replace(/\*\*/g,'').trim())
      : [];
    if (listed.length>=2 && listed.length<=5) options=choicesFrom([...new Set(listed)]);
    else if (alternatives) options=choicesFrom(alternatives.slice(1).map(s=>s.trim()));
    else if (requested || (text.length<180 && /^(?:你(?:具体)?想(?:查|比较|统计)(?:哪一?|什么)|你(?:可以|能)(?:再)?(?:说清楚|说明|具体说|澄清)|(?:能否|能不能)(?:再)?(?:说清楚|具体说|说明一下)|请(?:说明|明确|指出|补充)|你(?:具体)?指的是哪|which (?:event|competition|competitor|year) (?:do|did|are) you\b|could you (?:specify|clarify))/.test(text.toLowerCase()))) {
      options=suggestedInterpretations(subject,lang);
    }
  }
  return options.length?{...result,clarificationOptions:options}:result;
}
