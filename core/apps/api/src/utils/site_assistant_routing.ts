import {peerRequest} from './site_assistant_misc_intent.js';
import {dataTurn} from './site_assistant_data_turn.js';
import {semanticPolicy} from "./site_assistant_semantic_plan.js";
import {executionRead} from './site_assistant_bound_turn.js';
import {undoRequest} from './site_assistant_branch.js';
import {restarts,unavailableReply,teachingBranch} from './site_assistant_response_scope.js';
import {asksImplication} from './site_assistant_semantic_roles.js';
import {resolveDialogue,type turnAuthority} from './site_assistant_turn_authority.js';
import {localDraftRequest} from './site_assistant_task_scope.js';
import {hypotheticalInference} from './site_assistant_inference.js';
import {evidenceText} from './site_assistant_grounding.js';
import type {TurnDecision} from './site_assistant_decision.js';
import type {TurnContract} from './site_assistant_contract.js';
import {asksAboutOfficialChange} from './site_assistant_publication_time.js';
import {strictOutput} from './site_assistant_delivery.js';
import {turnState} from './site_assistant_state.js';
import {resolveTurnEdit} from './site_assistant_semantics.js';
import {renderSample,sampleTurn} from './site_assistant_sample.js';
import {prepareWriting} from './site_assistant_task.js';
import {performanceIntent} from './site_assistant_performance.js';
import {studyIntent} from './site_assistant_study.js';
import {researchScope} from './site_assistant_research.js';
import { assistantTrainingLinkMode, resolveAssistantTime, type AssistantMessage, type AssistantAverage } from '@cuberoot/shared/site-assistant';
import { assistantAnswerRequirements } from './site_assistant_answer_check.js';
import { renderRound,resolveAo5, spokenMeanPlan, suppliedAveragePlan } from './site_assistant_calculation.js';
import { unresolvedRequest } from './site_assistant_clarification.js';
import { weekendCompetitionRequest } from './site_assistant_competition_lookup.js';
import { assistantContextPeople, assistantRequestsRefresh, type AssistantContext } from './site_assistant_context.js';
import { personalLearningRequest } from './site_assistant_course_progress.js';
import { roundEventMentions } from './site_assistant_event_scope.js';
import { focusedConversation } from './site_assistant_focused.js';
import { explicitNotationLookup, glossaryGroupingSubject } from './site_assistant_glossary_aliases.js';
import { committedPrefix,refersToDisplayedAnswer } from './site_assistant_memory.js';
import { assistantFeatureAvailability, assistantNavigationRequest, learningComparison, recognitionLink } from './site_assistant_navigation.js';
import { bulletinQuestion, recentHeadlineCount } from './site_assistant_news.js';
import { publishedFactIntent } from './site_assistant_page_facts.js';
import { isTrainingDecision } from './site_assistant_policy.js';
import { publisherTarget } from './site_assistant_public_document.js';
import { publicFactRequest } from './site_assistant_public_facts.js';
import { currentTimedRecord, publicLeaderboard } from './site_assistant_public_queries.js';
import { eventPracticeAnswer } from './site_assistant_practice.js';
import { practiceDialogueAnswer, renderPair,renderTarget } from './site_assistant_practice_series.js';
import { conversationRuling } from './site_assistant_regulations.js';
import { assistantAttendanceScope, personalRankRequest } from './site_assistant_scope.js';
import { selfContainedScrambleCode } from './site_assistant_scramble_code.js';
import { requestsStatisticsMetadata, statisticsMetadataFollowUp } from './site_assistant_statistics_metadata.js';
import { assistantGlossaryHeadingTerm, glossaryTranslation } from './site_assistant_tools.js';
import { workoutAnswer } from './site_assistant_workout.js';
import { assistantWebRequestScope, assistantWebRequirement } from './site_assistant_web.js';

const levels = {
  navigation:'L0', calculation:'L0', results:'L1', competitions:'L1', bulletins:'L1',
  knowledge:'L2', rules:'L2', writing:'L3', conversation:'L3',
  external:'L4', complex:'L4', clarification:'clarify', unknown:'fallback',
} as const;
type Intent = keyof typeof levels;
export type AssistantRoute = {
  level: typeof levels[Intent];
  intent: Intent;
  basis: 'handler'|'scope'|'semantic'|'fallback';
};

function route(intent: Intent, basis: AssistantRoute['basis']): AssistantRoute {
  return {intent, level:levels[intent], basis};
}

// Establish an explicit boundary before resolving identities or proposing
// handlers. Keep quoted material, attachments and batched instructions intact.
export function taskBoundary(input:Pick<AssistantTaskInput,'question'|'history'|'priorContext'>,eligible:boolean){
  if(!eligible)return input;
  const {history,question}=input;
  if(restarts.test(question.trim()))return {history:[],priorContext:undefined};
  // A saved numeric transaction may not force a standalone explanation
  // through discovery. Require a new subject and no backward references.
  const prior=input.priorContext;
  if((prior?.queryScope?.kind==='ao5'||prior?.queryScope?.kind==='sample') &&
     !prior.interrupted && !prior.scenario && !prior.observations.length && !prior.sources.length &&
     /为什么|原因|用途|用来做什么|作用|原理/.test(question) &&
     /练习|练魔方|训练|学习|原理|工具|方法/.test(question) &&
     !/\d|平均|成绩|计时|单次|用时|数据|数值|均值|这|那|它|他|她|上[一轮次面]|刚才|前面|刚刚|之前|继续|还是|换|改|原来|保留|一样|如上|根据|结合|为何如此|这种|再|还|比较|对比|样本|[Aa][Oo]|[Dd][Nn][FfSs]/.test(question))
    return {history:[],priorContext:undefined};
  for(let i=history.length-1;i>=0;i--){
    const m=history[i];
    if(m.role==='user' && restarts.test(m.content.trim()))
      return {...input,history:history.slice(i)};
    if(m.role==='assistant' && unavailableReply(m.content))
      return {...input,history:history.slice(i+1),priorContext:i===history.length-1 && !input.priorContext?.interrupted?undefined:input.priorContext};
  }
  if(!input.priorContext?.queryScope && !input.priorContext?.observations.length &&
     !input.priorContext?.scenario && history.length<=10 && history.every((m,i)=>m.role===(i%2?'assistant':'user'))){
    const prefix=committedPrefix(input.priorContext?.memory,history);
    if(prefix.length && prefix.every(m=>!unavailableReply(m.content) && !restarts.test(m.content)))
      return {...input,history:[...prefix,...history]};
  }
  return input;
}

// Semantic hints never authorize a data read, remove a required citation, or
// establish an identity. Executable candidates come from the domain parsers.
function topic(input:string): Intent | undefined {
  const q = input.normalize('NFKC').trim();
  const subject = q.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,' ');
  const lookup = /联网|检索|官网|查询|核实|查下|查一|原文|出处|\b(search|look up|official|sources?)\b/i.test(subject);
  if (!lookup && /翻译|译成|改写|润色|拟一|写一|写个|编写|起草|虚构|文案|广播稿|取名|起名|想.{0,16}(?:标题|名字|名称|口号)|通知稿|\b(translate|draft|compose|rewrite|write)\b/i.test(subject)) return 'writing';
  if (/导航到|前往|跳[转到回]|直达|带我去|带路|打开|点开|进入|去往|返回.{0,10}页|开第|入口|怎么进|在哪.{0,4}(?:看|进|找)|链接|网址|(?:给|发|贴|要|看|直达|页面|访问|入口)(?:个|出)?地址|\b(open|navigate|link|url|take me to)\b/i.test(subject)
    && !/解释|介绍|比较|分析|附上|并给|出处|查证|原文|联网|\b(explain|compare|with|include|cite)\b/i.test(subject)) return 'navigation';
  if (/(?:手表|蓝牙|智能魔方|小程序|训练器|计时器|模拟器|手环|watch|smart cube|timer|trainer|simulator)/i.test(subject)
    && /支持|可以|能否|还能|是否|如何|怎么|功能|同步|导[入出]|\b(support|sync|import|export|can)\b/i.test(subject)) return 'knowledge';
  if (/判罚|规则|判什么|怎么判(?!断)|如何判(?!断)|裁判|比赛时|\b(regulations?|penalt(?:y|ies)|judge)\b/i.test(subject)) return 'rules';
  if (/术语|词典|释义|什么意思|啥意思|的区别|指什么|如何练|怎么练|训练方法|练习建议|计时器|模拟器|本站|同步|\b(glossary|meaning|definition|difference between|what does .* mean)\b/i.test(subject)) return 'knowledge';
  if (/逆公式|镜像|逆序|复原周期|重复.{0,10}(?:回|复原)|窗宽|窗口|达标段|连胜|净差|连续.{0,5}把|\b(inverse|mirror|cycle length)\b/i.test(subject)
    || /\d+(?:\.\d+)?\s*[,、 ]\s*\d+(?:\.\d+)?\s*[,、 ]/.test(subject) && /计算|算|平均|几把|达标|\bao\d+\b|average/i.test(subject)) return 'calculation';
  if (/紧张|安慰|鼓励|心态|焦虑|放松|motivat|nervous/i.test(subject) && !lookup) return 'conversation';
  if (/报名|参赛|比赛日程|(?:多少|哪些|近期|举行|附近|接下来).{0,8}比赛|参加.{0,5}多少.{0,4}比赛|\b(registration|upcoming competitions?)\b/i.test(subject)) return 'competitions';
  if (/排名|排行|世界[纪记]录|冠军|参赛成绩|夺冠|\d{4}[a-z]{4}\d{2}|\b(world records?|rankings?|results?|averages?)\b|(?:多少|几|统计).{0,12}sub[- ]?\d/i.test(subject)
    || roundEventMentions(subject).length && /单次|平均|最快|成绩|前\d|纪录|第几|低于|sub\d/i.test(subject)) return 'results';
  if (/WCA.{0,10}(?:公告|新闻)|\bWCA (news|announcements?)\b/i.test(subject)) return 'bulletins';
  // In a supplied example, rain and temperature can be variables rather
  // than requests for a forecast. Keep actual lookups on the web path.
  if(!lookup && hypotheticalInference(subject))return 'conversation';
  if(!lookup && /例子|举例/.test(subject) && /因果|相关性/.test(subject) &&
    !/今天|明天|实时|预报|气象|最新|新闻|https?:|实测|数据|最近/.test(subject))return 'conversation';
  if (lookup || /\b(?:pypi|npm|arxiv|crossref)\b|https?:\/\/|天气|降雨|下雨|气温|日出|日落|空气质量|汇率|兑.{0,5}元|时刻表|高铁|新闻|实时|最新|刚发布|\b(weather|forecast|latest|today|release notes|RFC|PEP)\b/i.test(subject)) return 'external';
  if (/\b(?:CFOP|OLL|PLL|CMLL|ZBLL|AUF|F2L|1LLL|SQ-?1|WCA|DNF|DNS)\b|手顺|公式|魔方|复形|速拧|盲拧|\bcubing\b/i.test(subject)) return 'knowledge';
  if (/解释|举例|讲|计划|讨论|推荐|建议|点子|办法|意见|安慰|为什么|怎么|修改|比较|区别|哪种|如何|列.{0,6}(?:种|条|个)|\b(how|why|explain|suggest|plan)\b/i.test(subject)) return 'conversation';
}

export interface AssistantTaskInput {
  boundedHistory?:boolean;
  // The address can only be bound after explicit restarts and prior-scope
  // filtering. Do not let a resumed topic or paraphrase authorize a read.
  dataRequest?:Pick<Parameters<typeof dataTurn>[0],'question'|'resource'>;
  question:string;
  lang:'zh'|'en';
  history:AssistantMessage[];
  selectionHistory?:AssistantMessage[];
  instructions?: readonly string[];
  hasImages?:boolean;
  explicitContext?:boolean;
  viewerWcaId?:string;
  priorContext?:AssistantContext;
  timeZone:string;
  now?:Date;
}

export function requestedAssistantLimit(question: string): number | undefined {
  const matches=[
    ...question.matchAll(/前\s*(\d{1,3}|[一二两三四五六七八九十]{1,3})(?=$|[\s，。！？?、,.]|位|名|人|是谁|分别|的成绩)/g),
    ...question.matchAll(/\btop\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/gi),
    ...question.matchAll(/(?:前|最近(?:的)?|最多(?:的)?|只(?:要|看|保留|列出)|(?:数量)?改(?:为|成))\s*(?:最近(?:的)?|前)?\s*(\d{1,2}|[一二两三四五六七八九十]{1,3})\s*(?:名|位|条|项|个|场)(?!月|年|周|星期|小时|天)/g),
    ...question.matchAll(/(\d{1,2}|[一二两三四五六七八九十]{1,3})\s*(?:条|场)\s*(?:WCA\s*)?(?:(?:二阶|三阶|四阶|五阶|单手|盲拧)的?)?(?:公开复盘|比赛|复盘)/gi),
    ...question.matchAll(/\b(?:only|first|last|top|latest)\s+(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:public\s+)?(?:reconstructions?|competitions?|records?|results?|entries)\b/gi),
  ];
  const match=matches.sort((a,b)=>(b.index ?? 0)-(a.index ?? 0))[0];
  if(!match) return;
  const digits: Record<string,number>={一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
  const english:Record<string,number>={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
  const text=match[1].toLowerCase();
  const value=english[text] ?? (/^\d+$/.test(text)?Number(text):text.includes('十')?(digits[text.split('十')[0]]??1)*10+(digits[text.split('十')[1]]??0):digits[text]);
  return value>=1 && value<=20?value:undefined;
}

export const glossaryReference = /百科|词条|词典|辞典|字典|术语表|\b(?:glossary|dictionary)\b/i;

/** Explicit glossary lookups with identifiable terms can bypass model planning.
 * This selects a read, never an answer; the normal evidence/review path follows. */
export function requestedAssistantGlossary(question:string): {tool:'glossary';query:string}|undefined {
  const translation=glossaryTranslation(question);
  if(translation)return {tool:'glossary',query:translation.term};
  const headingTerm=assistantGlossaryHeadingTerm(question);
  if(headingTerm)return {tool:'glossary',query:headingTerm};
  if(!glossaryReference.test(question))return;
  const clauses=question.split(/[；;。？！.!?\n]/).filter(clause=>
    glossaryReference.test(clause)
    && /查|核对|根据|依据|含义|全称|意思|定义|\b(?:look up|check|consult|according to|meaning|define|definition|stand for|expand|expansion|expanded form|full name)\b/i.test(clause));
  // Negative or conditional requests stay with the planner instead of speculatively reading.
  if(question.split(/[；;。？！.!?\n]/).filter(clause=>glossaryReference.test(clause)).some(clause=>/不要|不用|不查|不必|不需|无需|无须|(?<!分)别(?:查|读|用|从|看|核对|参考)|如果|假如|\b(?:not|don't|without|avoid|unless|if)\b/i.test(clause)))return;
  // A source request can precede the numbered questions in its own sentence.
  // Only bypass the planner when every item names its lookup subject.
  const items=assistantAnswerRequirements(question);
  if (items.length>=2 && items.length<=4) {
    const names=items.map(item=>{
      const term=item.trim().match(/^([\p{L}\d-]{1,30})\s*(?:的(?:英文)?全称|有什么用途|在(?:魔方)?(?:转动记号|公式记号|转动序列|记号|公式)(?:里|中)起什么作用|展开为)/u)
        ?? item.trim().match(/^what\s+(?:is\s+([\w-]+)\s+short for|does\s+([\w-]+)\s+(?:stand for|mean|expand to))\b/i);
      return term?.[1] ?? term?.[2] ?? glossaryGroupingSubject(item);
    });
    if (names.every((name):name is string=>!!name)) return {tool:'glossary',query:[...new Set(names)].join('、')};
  }
  const terms=[...new Set(clauses.flatMap(clause=>clause.match(/\b[A-Z][A-Z0-9]{1,8}\b/g) ?? []))];
  if(terms.length && terms.length<=4)return {tool:'glossary',query:terms.join(' ')};
  const notation=explicitNotationLookup(question);
  if(notation)return {tool:'glossary',query:notation};
}

/** Only explicit source requests establish a server-side obligation here.
 * Ambiguous questions still use the planner and the actual evidence types. */
export function requestedAssistantEvidence(question: string): 'pages'|'statistics_metadata'|'navigation'|'auto' {
  if(asksImplication(question))return 'auto';
  // An explicit request to omit steps is not a request for UI instructions.
  // Strip only that bounded phrase, preserving any independent feature request.
  question=question.replace(/(?:不要|无需|不(?:要)?添加|不需要)(?:提供|介绍|解释|添加)?(?:操作步骤|使用步骤)|\b(?:do not|don't|without) (?:add(?:ing)? |include |including )?(?:operating|operation) steps\b/gi,'');
  // Availability instructions describe how to handle missing parts, not where
  // factual evidence must come from. Keep explicit source clauses intact.
  question=question.split(/[，,；;。？！\n]/).filter(clause=>!/^\s*(?:(?:请|先)|(?:answer|explain)\s+)?(?:有资料的部分|(?:查不到|无法查询|没有资料|无资料|未查到|没查到)的部分|parts? (?:with|without) (?:available )?(?:information|sources)|unavailable parts?)/i.test(clause)).join('；');
  const linkOnly=/(?:只|仅)(?:需要|要|给我|提供|返回|想要)?[^。？！；;\n]{0,16}(?:入口|链接)|\b(?:only|just)\b[^.?!；;\n]{0,40}\b(?:link|entry|url)\b|^(?:打开|查看|进入|前往)[^。？！；;\n]{0,40}(?:页面|主页|入口)[?？。!！\s]*$|^(?:open|show|go to|view)[^.?!；;\n]{0,40}\b(?:page|profile|entry)\b[?？.?!\s]*$/i.test(question)
    && !/(?:不要|别|不能)(?:只|仅)|\bnot (?:only|just)\b/i.test(question);
  if(linkOnly) return 'navigation';
  // Mixed UI operation requests keep the page obligation.
  if(requestsStatisticsMetadata(question) && publishedFactIntent(question)?.href!=='/alg/double-zbll-about' && !/怎么用|如何使用|操作步骤|如何操作|点击|\b(?:how to use|click|operating steps)\b/i.test(question)) return 'statistics_metadata';
  // Separate independent clauses: "有资料的部分先答；查不到的部分说明状态"
  // describes partial availability, not a request for website page evidence.
  // A glossary definition is verified by the glossary tool, not by a page
  // passage. Preserve independent page/rule/UI obligations in mixed requests.
  const pageQuestion=question.split(/[；;。？！\n]/).filter(clause=>
    !glossaryReference.test(clause)
    || /页面|网页|文档|规则|条款|报道|功能|按钮|操作|使用|支持|\b(?:page|documentation|rules?|article|feature|button|use|support)\b/i.test(clause)).join('；');
  // A reader mentioning an article as background has not requested a lookup.
  // Replace only the past-tense verb, leaving a later request in that clause intact.
  const sourceQuestion = pageQuestion.replace(/(^|[.;；!?([“]\s*)(I|we) (?:have (?:already )?|already )?read (?=(?:an? |some |the )(?:article|page|document)\b)/gi, '$1$2 saw ');
  const sourceRequest=/(?:根据|依据|按照|只按|请按|按|查阅|核对|读取|读|查看)[^。？！；;\n]{0,80}(?:资料|页面|网页|文档|规则|条款|报道)|(?:资料|页面|网页|文档|站内|本站)[^。？！；;\n]{0,50}(?:核对|说明|解释|确定|确认|计算|回答)|(?:根据|依据|按照|只按|请按|按)[^。？！；;\n]{0,24}(?:站内|本站)[^。？！；;\n]{0,50}(?:案例|示例)|\b(?:according to|based on|read|check|consult)\b[^.?!;\n]{0,80}\b(?:page|documentation|document|rules|article|site example)\b/i.test(sourceQuestion);
  const featureQuestion=glossaryReference.test(question)
    ? question.replace(/(?:[;,；，]\s*|\band\s+)?(?:cite|(?:give|include|provide)\s+)(?:\s+)?(?:the\s+)?(?:glossary\s+)?(?:entry|entries|citations?|sources?)\s+(?:(?:needed\s+)?to support|that supports?)\s+(?:it|that|this|the)(?:\s+(?:expansion|name|definition))?(?=\s*(?:[.!?;；]|$))/gi,'')
    : question;
  // A physical timer mat in a puzzle narrative does not describe the site's timer.
  const ownCode=selfContainedScrambleCode(question);
  const featureContext=(ownCode? pageQuestion.replace(/(?:rubik.s cube\s+)?timer website|my (?:own )?(?:cube )?timer|自己.{0,6}计时器/gi,'personal program') : pageQuestion).replace(/\b(?:lying|sitting|resting|placed|standing) on (?:a |the )?timer (?:pad|mat)\b/gi,'')
    .replace(/\bI (?:have )?(?:added|implemented|built) (?:in )?(?:a |my own )?feature\b/gi,'I implemented it');
  const toolOperation=featureContext.split(/[.!?;；\n]/).some(clause=>
    /\b(?:does|can|how (?:to use|does))\b[^.!?;；]{0,40}\b(?:this|the|your|site|online) tool\b|\b(?:this|the|your|site|online) tool\b[^.!?;；]{0,32}\b(?:supports?|defaults? to|can)\b/i.test(clause));
  // Device names alone are ambiguous. Physical contact with a puzzle,
  // hands or sensors does not request a site feature lookup. Keep
  // explicit requests for pages, products and regulations intact.
  const physical=/起表|开表|按停|停表|启动计时器|计时器启动/.test(featureContext) &&
    /感应区|手掌|手指|双手|一只手|松开|拿住|手持|抓住/.test(featureContext) &&
    !/支持|功能|软件|网页|站内|本站|网站|蓝牙|连接|型号|默认|按钮|键盘|设备|手机|界面|按键|触屏|设置|规则|规定|判罚|条款/.test(featureContext);
  // Untimed/timed practice describes the exercise, not necessarily
  // the site's timer. Preserve explicit page, feature and source requests.
  const trainingMethod=(/练法|训练方法|练习方法|怎么练|如何练|训练建议|练习建议/.test(pageQuestion) ||
    /计时/.test(pageQuestion) && !!teachingBranch([],pageQuestion)) &&
    !/网站|网页|站内|本站|入口|链接|功能|支持|计时器|训练器|按钮|设置|软件|哪里|打开|教程|工具|资料|课程/.test(pageQuestion);
  const featureBehavior=toolOperation || (!trainingMethod && !physical && /(?:计时器|计时(?!的?(?:练习|活动|步骤|子步骤|检查)|课(?:堂)?(?:训练|记录|成绩)?[（(]秒[）)])|训练器|求解器|公式训练|本站|本网站|站内|网站功能|\btimer\b|\bfeature\b)/i.test(featureContext)
    && /(?:(?:是否|能否|可以)(?!说|认为|断定|证明|认定|推断|断言)|支持|有没有|默认|怎么用|如何使用|操作步骤|如何操作|\b(?:does|can|support|default|how to use|how does)\b)/i.test(pageQuestion))
    || (glossaryReference.test(question) && /怎么用|如何使用|操作步骤|功能|按钮|支持|\b(?:how to use|features?|buttons?|support)\b|\bhow does\b.*\bwork\b/i.test(featureQuestion));
  if(featureBehavior || asksAboutOfficialChange(question)) return 'pages';
  return sourceRequest ? 'pages' : 'auto';
}


export interface AssistantTask {
  data?:ReturnType<typeof dataTurn>;
  semantics:ReturnType<typeof semanticPolicy>;
  output:ReturnType<typeof strictOutput>;
  contract?:TurnContract;
  decision?:TurnDecision;
  authority?:ReturnType<typeof turnAuthority>;
  state:ReturnType<typeof turnState>;
  resolution?:ReturnType<typeof resolveTurnEdit>;
  route:AssistantRoute;
  annual:ReturnType<typeof performanceIntent>;
  study:ReturnType<typeof studyIntent>;
  research:ReturnType<typeof researchScope>;
  contextualFollowUp:boolean;
  evidenceQuestion:string;
  requestedLimit:number|undefined;
  timeContext:ReturnType<typeof resolveAssistantTime>;
  webRequirement:ReturnType<typeof assistantWebRequirement>;
  webScope:ReturnType<typeof assistantWebRequestScope>;
  attendanceScope:ReturnType<typeof assistantAttendanceScope>;
  resolvedPeople:Set<string>;
  asksAboutSelf:boolean;
  entryOnlyRequest:boolean;
  boundRead?:ReturnType<typeof executionRead>;
  requestedEvidence:ReturnType<typeof requestedAssistantEvidence>;
  learning:ReturnType<typeof personalLearningRequest>;
  weekend:ReturnType<typeof weekendCompetitionRequest>;
  headlineCount:number|undefined;
  bulletin:Extract<AssistantContext['queryScope'], {kind:'bulletins'}>|undefined;
  news:boolean;
  publisher:ReturnType<typeof publisherTarget>;
  fact:ReturnType<typeof publicFactRequest>;
  record:ReturnType<typeof currentTimedRecord>;
  board:ReturnType<typeof publicLeaderboard>;
  clarification:ReturnType<typeof unresolvedRequest>;
  navigation:ReturnType<typeof assistantNavigationRequest>;
  learningComparison:ReturnType<typeof learningComparison>;
  feature:ReturnType<typeof assistantFeatureAvailability>;
  glossary:ReturnType<typeof requestedAssistantGlossary>;
  sample:ReturnType<typeof sampleTurn>;
  generation?:ReturnType<typeof prepareWriting>;
  average:string|undefined;
  averages?:AssistantAverage[];
  round:ReturnType<typeof resolveAo5>;
  workout:string|undefined;
  focused:boolean;
  trainingDecision:boolean;
  allowComposition:boolean;
  practice:ReturnType<typeof eventPracticeAnswer>;
  dialogue:ReturnType<typeof practiceDialogueAnswer>;
  trainingLink:ReturnType<typeof assistantTrainingLinkMode>;
  rank:ReturnType<typeof personalRankRequest>;
  rulings:ReturnType<typeof conversationRuling>;
}

/** One shared interpretation per turn. Keep competing candidates for
 * mixed requests, and let each handler enforce its original output guards. */
export function interpretAssistantTask(input:AssistantTaskInput):AssistantTask {
  const {question,lang,viewerWcaId,timeZone,hasImages=false,
    instructions=[question],now=new Date()} = input;
  const eligible=!hasImages && !input.explicitContext && instructions.length===1;
  const {history,priorContext}=input.boundedHistory ? input : taskBoundary(input,eligible);
  const {contract,decision,authority}=eligible?resolveDialogue(question,history):{};
  const entryIntent=question.replace(/(?:术语|词汇)解释(?=[，,](?:直接|只|仅)?(?:发|给|贴|打开))/,'术语').replace(/(?:不用|无需|不要|不必)(?:再|详细)?(?:介绍|解释|讲解)?(?:教程|步骤|说明)[。！!？?\s]*/g,'');
  const entryOnlyRequest=!asksImplication(question) && !hasImages && instructions.length===1 && /入口|链接|网址|\b(?:entry|link|url)\b/i.test(question.replace(/\b(?:new|menu|scrambler|catalog|translation|database|log) entr(?:y|ies)\b/gi,''))
    && !/怎么|如何|步骤|教程|说明|介绍|解释|讲解|总结|原理|区别|功能|多少|几(?:个|次|场|秒)|是谁|比较|分析|统计|计算|翻译|写|生成|\b(?:how|why|explain|compare|summarize|write|translate|calculate|steps|tutorial|instructions?|features?|results?|records?|count)\b/i.test(entryIntent);
  const users=history.filter(turn=>turn.role==='user');
  const previous=users.at(-1)?.content;
  const evidenceRequest=hasImages?question:localDraftRequest(question,history)??question;
  const evidenceQuestion=statisticsMetadataFollowUp(evidenceRequest,previous ?? '');
  // A rule set by the visitor is a calculation parameter. Keep independent
  // references to official rules, pages or evidence in the same question.
  const state=turnState(priorContext);
  const contextual=state.active?.kind;
  const evidenceInput = contextual === 'practice-pair' || contextual === 'practice-target'
    ? evidenceQuestion
      .replace(/(?:按|沿用)(?:最近|上轮|之前|刚才)的?(?:平局|平手|跳平)规则(?=重算|再算|计算|继续|[，。])/g,'沿用计算口径')
      .replace(/(?:按(?:照)?|沿用)(?:新|旧|原|(?:刚刚|刚才|之前|上(?:一)?轮)(?:确定|约定)?的?)(?:等号|含等号|边界取值|跳平|平局处理)(?:的)?规则/g, '沿用计算口径')
      .replace(/按(?:照)?(?:新|旧|原|最后的?|当前的?|上轮的?|(?:刚刚|刚才|之前|上(?:一)?轮)(?:确定|约定)?的|正负号|符号|打平|平局)规则(?=再|重|作答|计算|报|算|给|[，。；！？]|$)/g,'沿用计算口径')
    : evidenceQuestion;
  // An executable local operation determines the evidence boundary.
  // Do not reinterpret an in-memory metric as an external rule lookup.
  const boundRead=eligible && lang==='zh' && !priorContext?.queryScope && !priorContext?.observations.length &&
    !priorContext?.scenario ? executionRead(history,question,authority?.rows()??[question]):undefined;
  const requestedEvidence = hasImages || boundRead?.proof ||
    (boundRead?.explanation && 'statisticalInference' in boundRead.explanation.context) ||
    (boundRead?.explanation && /计时|时长|耗时/.test(question) &&
      ('resolutionGiven' in boundRead.explanation.context || /判断|是否|比较|衡量|检验/.test(question)) &&
      !asksAboutOfficialChange(question)) ? 'auto' : requestedAssistantEvidence(evidenceText(evidenceInput,previous));
  const learning = personalLearningRequest(question);
  const asksAboutSelf=/我的|我自己|我本人|我(?:一共|总共|总计|已经)?(?:去过|去|参加过|参加|参赛|比过)|\bmy\b|\b(?:have|did) I\b|\bI (?:have|competed|visited)\b/i.test(question);
  let requestedLimit:number|undefined;
  for(const instruction of instructions) {
    const limit=requestedAssistantLimit(instruction);
    if(limit!==undefined)requestedLimit=limit;
    else if(/全部|所有|不限数量|\b(?:all (?:records|results|entries|reconstructions|competitions)|no limit)\b/i.test(instruction))requestedLimit=undefined;
  }
  const weekend = weekendCompetitionRequest(question);
  const calendarQuestion = weekend?.phrase === '周末' ? question.replace('周末', '本周末') : question;
  const timeContext=resolveAssistantTime(calendarQuestion,now,timeZone);
  const attendanceScope=assistantAttendanceScope(question,history,now,timeZone,viewerWcaId);
  const webRequirement=assistantWebRequirement(evidenceRequest);
  const webScope=assistantWebRequestScope(question,timeContext);
  const resolvedPeople=new Set([question,...users.map(m=>m.content)]
    .flatMap(text=>text.match(/\b\d{4}[A-Z]{4}\d{2}\b/g) ?? []));
  const contextualFollowUp=assistantRequestsRefresh(question) || refersToDisplayedAnswer(question,history.at(-1)) || /(?:第\s*[一二两三四五六七八九十\d]+\s*(?:行|名|位)|刚才|上一轮|上轮|前面|那个|这场|该选手|他的|她的|它的|其平均|我说的是|改成|换成|去年|今年|城市数|国家数|\b(?:first|second|third|row|his|her|their|that one|same|instead|last year|this year|average)\b)/i.test(question);
  if(contextualFollowUp) for(const id of assistantContextPeople(priorContext)) resolvedPeople.add(id);
  if(viewerWcaId)resolvedPeople.add(viewerWcaId);

  const bulletin=state.read('bulletins');
  const previousPublisher=state.read('publisher')?.href;
  const previousVersion=eligible && !priorContext?.scenario && requestedEvidence==='auto' &&
    undoRequest.test(question.trim()) ? priorContext?.revisions?.at(-1) : undefined;
  const undo=previousVersion?.kind===contextual ? previousVersion : undefined;
  const resolution=!undo && eligible && lang==='zh' && !priorContext?.scenario && requestedEvidence!=='statistics_metadata'
    ? resolveTurnEdit(question,state.active) : undefined;
  const operand=resolution?.kind==='edit'?resolution.question:question;
  const publisher=eligible && webRequirement.minimum===1 && requestedEvidence!=='statistics_metadata'
    ? publisherTarget(question,history,previousPublisher) : undefined;
  const headlineCount=eligible ? recentHeadlineCount(question) : undefined;
  const news=eligible && bulletinQuestion(question,bulletin);
  const fact=eligible && webRequirement.minimum===1 ? publicFactRequest(question) : undefined;
  const record=eligible && lang==='zh' && requestedEvidence==='auto' ? currentTimedRecord(question,history) : undefined;
  const board=eligible && requestedEvidence==='auto' ? publicLeaderboard(question,previous) : undefined;
  const clarification=eligible && (history.length>0 || !contextual) ? unresolvedRequest(question,lang,history) : undefined;
  const feature=eligible && requestedEvidence!=='statistics_metadata' ? assistantFeatureAvailability(question,lang) : undefined;
  const navigation=eligible && !asksImplication(question) ? assistantNavigationRequest(question,history,lang,input.selectionHistory) : undefined;
  const glossary=eligible && !entryOnlyRequest ? requestedAssistantGlossary(question) : undefined;
  const canCalculate=eligible && (requestedEvidence==='auto' ||
    requestedEvidence==='pages' && !/链接|出处|条款|原文|引用|sources?|citations?|links?/i.test(question));
  const savedRound=state.read('ao5');
  const edited=undo?.kind==='ao5' ? renderRound(undo,question,question,lang,savedRound?.inputs)
    : canCalculate && !resolution && !undo ? resolveAo5(question,history,lang,savedRound) : undefined;
  const localAverage=canCalculate && requestedEvidence==='auto' && !edited;
  const sample=undo?.kind==='sample'?renderSample(undo,state.read('sample')?.values)
    : localAverage && lang==='zh' && !priorContext?.scenario && !priorContext?.observations.length
    ? sampleTurn(operand,state.read('sample')) : undefined;
  const mean=localAverage && !sample ? spokenMeanPlan(question,history,lang) : undefined;
  const supplied=localAverage && !sample && !mean ? suppliedAveragePlan(question,lang) : undefined;
  const round=edited ?? supplied?.round;
  const average=sample?.answer ?? round?.answer ?? mean?.answer ?? supplied?.answer;
  const averages=round ? [{
    inputs:round.scope.metric==='first-three' ? round.scope.inputs.slice(0,3) : round.scope.inputs,
    trimmed:!round.scope.metric || round.scope.metric==='trimmed',
  }] : mean?.averages ?? supplied?.averages;
  const trainingLink=eligible ? resolution?.kind==='edit' && resolution.menuOrder ? 'link' as const : assistantTrainingLinkMode(question) ??
    (/识别/.test(question) && recognitionLink(question,lang)?'link' as const:undefined) ??
    (state.read('training-menu') && /(?:排在|是)第?几号|(?:最开始|最初|最早|第[一二][条项]).{0,8}(?:链接|网址)|^(?:回到|切回|打开)(?:最开始|最初|最早)(?:的|那个|的那个)?(?:公式库|识别训练|训练页)[。！]?$/.test(question)?'link':undefined) : undefined;
  const auto=eligible && requestedEvidence==='auto';
  const change=auto && resolution?.kind==='edit'?resolution.conditions:undefined;
  const annual=change?.kind==='annual' ? {kind:'threshold' as const,count:change.count} :
    auto && lang==='zh' ? performanceIntent(question,history,state.active) : undefined;
  const canRead=eligible && lang==='zh' && requestedEvidence!=='statistics_metadata';
  const study=canRead ? studyIntent(operand,history,state.active) : undefined;
  // Rebuild publisher URLs from validated labels only. Keep the original
  // pair even when the last reply used just one record or no citations.
  const savedPair=state.read('standard-pair');
  const research=canRead ? researchScope(savedPair ? [operand] : [...users.slice(-5).map(m=>m.content),question],savedPair) : undefined;
  const workout=auto && lang==='zh' ? workoutAnswer(question,history) : undefined;
  const practice=auto ? eventPracticeAnswer(question,lang,history) : undefined;
  const dialogue=undo?.kind==='practice-pair'?renderPair(undo):undo?.kind==='practice-target'?renderTarget(undo):
    change?.kind==='practice-target'?renderTarget(change.next):auto && lang==='zh' ? practiceDialogueAnswer(question,state.active,history) : undefined;
  const rank=auto ? personalRankRequest(question,history) : undefined;
  const rulings=conversationRuling(question,history,state.read('ruling'));
  const trainingDecision=isTrainingDecision(question);
  const focused=eligible && requestedEvidence==='auto' && focusedConversation(question,history);
  // Local edits can mention the latest draft or ask to preserve the
  // original sentence. Keep actual requests for sources on the lookup route.
  const editingDraft=focused && users.length>0 && /翻译|译成|译为|翻成|改写|润色|(?:写|留).{0,8}(?:通知|邀请|便条|消息|留言|短信)/.test(users[0].content);
  const topicOf=(text:string)=>topic(editingDraft?text
    .replace(/^最新(?:这|那)(?:条|段|句|版)(?=换成|翻译|改写|译成)/,'上文')
    .replace(/(?:将|把|用|保留|按|照)最新(?:的)?(?:版本|稿子|译文|文案|安排)/g,'改写上文')
    .replace(/(?:问句|句子|译文)原文(?=保留|不变|照搬|[，,])/g,'原句'):text);
  // Decide evidence scope once for both classification and retrieval.
  // Preserve the original question for computation and answer generation.
  const explicit=eligible ? topicOf(evidenceText(question,previous)) : undefined;
  function select(): AssistantRoute {
    if (!eligible) return route('complex','handler');
    if (resolution?.kind==='ask') return route('clarification','handler');
    if (annual) return route(annual.kind==='missing-pair'?'clarification':'results','handler');
    if (study?.state || study?.catalogue) return route('knowledge','handler');
    if (clarification) return route('clarification','handler');
    if (average || dialogue || workout) return route('calculation','handler');
    if (publisher || fact || research) return route('external','handler');
    if (headlineCount || news) return route('bulletins','handler');
    if (record || board || attendanceScope || rank || auto && peerRequest.test(question)) return route('results','handler');
    if (weekend) return route('competitions','handler');
    if (navigation || requestedEvidence==='navigation') return route('navigation','handler');
    if (feature || glossary || requestedEvidence==='statistics_metadata') return route('knowledge','handler');
    if (rulings.current) return route('rules','handler');
    if (practice) return route('knowledge','handler');
    // Formatting edits and deictic references can refine an earlier task.
    // Never infer a destination or an identity from a semantic hint.
    const edit=/^(?:请|帮我)?(?:再|改|换|接着|继续|还是|切[到换回]|只|那|它|他|她|第|上次|刚才|开头|标题|结尾|正文|字数|语气|格式|(?:把|将)(?:第|时间|范围|地区|项目|年份|选手|条件|日期|门槛|人数|窗宽)|用英文|用中文|what about|instead|now |make it|in English|and )/i;
    const continuation=!!decision?.state.priorRequests.length || contextualFollowUp || edit.test(question.trim());
    const reset=contract?.meaning.restart ?? restarts.test(question.trim());
    if (continuation && !reset && (!explicit || explicit==='conversation')) {
      if (state.intent) return route(state.intent,'scope');
      for (const turn of users.slice(-6).reverse()) {
        const inherited=topicOf(turn.content);
        if (inherited) return route(inherited,'scope');
        if (!edit.test(turn.content.trim())) break;
      }
    }
    if (explicit) return route(explicit,'semantic');
    if (trainingLink) return route('navigation','semantic');
    if (/语气|简短|扩写|精简|去掉|删掉|重写|标题|写法|措辞|短一|长一|正式些|口语化|\b(shorter|tone|rewrite)\b/i.test(question) && previous) return route('writing','semantic');
    if (focused) return route('conversation','handler');
    if (requestedEvidence==='pages') return route('knowledge','handler');
    return route('unknown','fallback');
  }
  const selected=select();
  // An actual local match must reach its executor before a general writer.
  // Semantic hints alone cannot short-circuit the evidence-aware planner.
  const needsHandler=selected.basis==='handler' && selected.level!=='L3';
  const allowComposition=webRequirement.minimum===1 && focused && !trainingDecision && !contextual && !priorContext?.scenario &&
    !priorContext?.observations.length && !needsHandler && selected.level!=='L4';
  const output=eligible?strictOutput(question):undefined;
  // Reserve resolved tasks before choosing a writer. No composer may
  // reinterpret a typed task or replace a pending evidence lookup.
  const data=input.dataRequest && eligible && !entryOnlyRequest && requestedEvidence==='auto'
    ? dataTurn({...input.dataRequest,history,prior:priorContext?.queryScope,year:Number(timeContext.today.slice(0,4))})
    : undefined;
  const specialized=!!(data || output || resolution || clarification || trainingDecision || navigation ||
    rulings.current || trainingLink || news || publisher || feature || research || fact ||
    study || glossary || dialogue || average || learning.course || learning.review ||
    decision?.state.locked.length || decision?.ordering || decision?.closed ||
    boundRead?.proof || boundRead?.publication);
  return {
    data,contract,decision,authority,output,state,sample,generation:allowComposition?prepareWriting(question,history):undefined,
    semantics:semanticPolicy(selected,contract?.meaning,specialized),route:selected, resolution, annual, study, research, contextualFollowUp, evidenceQuestion, requestedLimit, timeContext, webScope, webRequirement, attendanceScope, resolvedPeople, asksAboutSelf,
    boundRead, entryOnlyRequest, requestedEvidence, learning, weekend, headlineCount, bulletin, news, publisher,
    fact, record, board, clarification, navigation, feature, glossary, average, averages, round, focused, trainingDecision, allowComposition,
    learningComparison:eligible && lang==='zh' && requestedEvidence==='auto'
      ? learningComparison(question,input.selectionHistory??history):undefined,
    workout, practice, dialogue, trainingLink, rank, rulings,
  };
}
