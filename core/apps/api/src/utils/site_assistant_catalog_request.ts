import { EVENT_DISPLAY_ZH } from '@cuberoot/shared/wca-events';
import { localizeCompName } from '@cuberoot/shared/comp-localize';
import { competitionPlace, presentCompetitionTable } from '@cuberoot/shared/site-assistant-competition-table';
import { formatDateRangeIso, isValidIsoDate } from '@cuberoot/shared/iso-date';
import type { AssistantAnswer, AssistantMessage } from '@cuberoot/shared/site-assistant';
import type { ReadAssistantIntent } from './site_assistant_intent_read.js';
import type { JsonReader } from './site_assistant_tools.js';

const catalog = 'https://static.cuberoot.me/stats/';
const compact = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
// Strip conversational framing independently of the requested fields. Any
// remaining topic (fees, cutoffs, examples, a second subject...) still falls
// through so that a partial lookup cannot silence another question.
// Conversational framing recurs across directory, dictionary and threshold
// requests. Remove it after the domain fields; substantive qualifiers such
// as registration, another metric or an example must remain visible.
const framing = /(?:没懂|明白|确认|名字|帮|行程还没定|想去现场|去现场|没看懂|看不懂|为什么叫|为什么|我得|先|帮查|提到|简单|说明白|对照|对应|知道|只想|只|顺带|顺手|顺便|找到|找|放在|在那|那一行|一行|同一|出来|行吗|得|个|一起|这条线|麻烦|打算|出行前|顺便|朋友|大家|请问|帮我|给我|我想|请|我|想|能不能|能|也|再|一下|一眼|一起|看看|看|核对|具体|分别|需要|到底|吗|呢|吧|和|跟|与|以及|的|了|在|到|把|是|用|给|从|还|[\p{P}\s])/gu;
// A statement about why someone is looking something up is not a filter.
// Match a whole introductory clause so that e.g. a trip budget survives.
const catalogLead = /^(?:(?:我)?(?:准备|安排|在安排|打算)(?:做)?(?:出行表|观赛行程|去现场)|(?:家里人|朋友|我)(?:也)?想去看|想查一下赛历|我在排(?:周末|假期)的行程)[，,：:]/u;
const dictionaryLead = /^(?:(?:我)?(?:在看|读)(?:英文的?)?(?:魔方|速拧)(?:笔记|教程)|(?:群里|朋友|解说)(?:在)?(?:讨论|讲)(?:魔方|速拧)|看教程时卡住了|魔方词典里有个词)[，,：:]/u;
function fieldsOnly(text: string, fields: RegExp) {
  // Presentation requests can occur before or after the actual field name.
  const content = text.replace(/(?:顺便|麻烦|请)?(?:写|说|说明)(?:一下|清楚)|(?:请|帮我)说明/gu, '');
  return !content.replace(fields, '').replace(framing, '');
}
// Unknown wording is not evidence of an additional task. Ask only whether
// the verified projection fully covers the request; the model cannot choose
// a record, fabricate a value or change the columns.
async function coversCatalogRequest(question: string, projection: string, readIntent?: ReadAssistantIntent) {
  if (!readIntent || /报名|费用|交通|住宿|资格|训练|给.{0,3}例子|举例|区别|比较|来源链接|翻译成英文|为什么会/.test(question)) return false;
  const decision = await readIntent(
    'Decide whether the proposed lookup alone completely answers this entire user request, including every constraint and subquestion. Ignore conversational framing. If ambiguous, or any other information is needed, return {"complete":false}. Otherwise return {"complete":true}. Only classify scope.',
    {question, projection});
  return typeof decision === 'object' && decision !== null && 'complete' in decision && decision.complete === true;
}
interface CalendarEntry {id:string; name:string; country:string; city:string; city_zh?:string; start_date:string; end_date:string}

const cityByOfficialId=/^([A-Za-z][A-Za-z0-9]*\d{4})\s*(?:(?:这场|这届)\s*(?:WCA\s*)?(?:世界锦标赛|比赛|赛事))?\s*(?:在哪个城市举办|在哪里举办|的举办城市是哪里)[？?，,。 ]*(?:(?:给|附上)(?:我)?(?:可核对的|官方)?(?:赛事|比赛)?(?:链接|网址))?[。？?]?$/i;
export async function specificCompetitionPlaceOrDates(question:string,history:AssistantMessage[],read:JsonReader):Promise<AssistantAnswer|undefined> {
  const city=cityByOfficialId.exec(question.trim());
  const dates=/^(?:还是|回到)(?:这届|这场|刚才的)(?:世锦赛|比赛|赛事)[，, ]*(?:从哪一天办到哪一天|起止日期是什么|几号开始几号结束)[？?。 ]*(?:两个日期都给我)?[。？?]?$/.test(question.trim());
  const previous=dates ? history.filter(turn=>turn.role==='user').at(-1)?.content : undefined;
  const id=(city ?? (previous && cityByOfficialId.exec(previous.trim())))?.[1];
  if (!id) return;
  const comp=await read('https://www.worldcubeassociation.org/api/v0/competitions/'+id);
  if (comp?.id!==id) return;
  const value=dates ? (isValidIsoDate(comp.start_date) && isValidIsoDate(comp.end_date) ? comp.start_date+' 至 '+comp.end_date : undefined)
    : (typeof comp.city==='string' && comp.city.trim() ? competitionPlace(comp.city,comp.country_iso2 ?? '', 'zh') : undefined);
  if (!value) return;
  return {answer:value+' [[comp:'+id+']]',sources:[{id:'comp:'+id,title:comp.name||id,href:'https://www.worldcubeassociation.org/competitions/'+id,read:true}]};
}

/** Project only the requested facts from the positively identified competition. */
export async function clarifiedCompetition(question:string,today:string,read:JsonReader,history:AssistantMessage[]=[]):Promise<AssistantAnswer|undefined>{
  const activeIds=(text:string)=>[...new Set([...text.matchAll(/\b[A-Za-z][A-Za-z0-9_-]{1,94}(?:19|20)\d{2}\b/g)]
    .filter(m=>!/(?:不是|不要|排除|并非)\s*$/.test(text.slice(0,m.index))).map(m=>m[0]))];
  let ids=activeIds(question);
  if(!ids.length&&/(?:这场|那场|这站|这届|该赛事|它的)/.test(question)&&!/换|改成|另|不是|排除/.test(question)){
    const last=history.filter(m=>m.role==='user').at(-1);
    if(last)ids=activeIds(last.content);
  }
  if(ids.length!==1)return;
  const id=ids[0];
  const intent=question.replace(/(?:不是问|不查|不是查)[^，,。；;]{1,24}[，,。；;]/gu,'');
  const historyStatus=/(?:当时|那(?:一)?天|那时候).{0,16}(?:能报|资格|能否报|名额|剩|能不能报)/.test(intent);
  const listEvents=historyStatus && /哪些项目|项目(?:清单|有哪些)|开(?:了|设)什么/.test(intent);
  if(/报名费|提醒我|帮我设|给我设|候补|轮次|决赛|几点|如何|为什么|顺便|路线|天气|交通|酒店|冠军|成绩|退费|退赛|退报名|奖励|门票|直播|电话|邮[箱件]|日程|周边|取消.{0,3}提醒/.test(intent)
    || !listEvents && /名额|资格|个人|项目/.test(intent))return;
  const city=/城市/.test(question);
  const dates=/几号到几号|起止日期|从哪一天.{0,3}哪一天/.test(intent);
  const status=/报名(?:提醒|(?:已经|早已|还没|已)?结束|还来得及|截止了?吗)|还(?:能|可以|来得及)报(?:名)?|开报提醒/.test(intent);
  const registerLink=/报名(?:入口|链接|网址|页面)|官方报名/.test(question);
  if(!listEvents&&!city&&!dates&&!status&&!registerLink&&!/官方.{0,6}(?:链接|网址|页面|地址)/.test(question))return;
  const comp=await read('https://www.worldcubeassociation.org/api/v0/competitions/'+id);
  if(comp?.id!==id)return;
  const href='https://www.worldcubeassociation.org/competitions/'+id+(registerLink?'/register':'');
  const source={id:'comp:'+id,title:comp.name||id,href,read:true};
  const parts:string[]=[];
  if(listEvents){
    if(!Array.isArray(comp.event_ids)||!comp.event_ids.length||!comp.event_ids.every((v:unknown)=>typeof v==='string'&&Object.hasOwn(EVENT_DISPLAY_ZH,v)))return;
    parts.push('公布项目：'+comp.event_ids.map((v:string)=>EVENT_DISPLAY_ZH[v]).join('、')+'。要核实你当时能报哪些，还需要当时的资格条件和带日期的报名记录或名额快照。');
  }
  if(city){if(typeof comp.city!=='string'||!comp.city.trim())return;parts.push(competitionPlace(comp.city,comp.country_iso2??'','zh'));}
  if(dates){if(!isValidIsoDate(comp.start_date)||!isValidIsoDate(comp.end_date))return;parts.push(comp.start_date+' 至 '+comp.end_date);}
  if(status){
    if(!isValidIsoDate(comp.end_date)||comp.end_date>=today)return;
    parts.push('比赛已于 '+comp.end_date+' 结束，报名已截止。'+(/提醒/.test(question)?'现在设置开报提醒已没有作用。':''));
  }
  if(!parts.length)return {answer:'[['+source.id+']]',sources:[{...source,title:registerLink?'官方报名页面':'官方赛事页面'}]};
  return {answer:parts.join('，')+' [['+source.id+']]',sources:[source]};
}

/** Resolve a named calendar entry before searching by pieces of its title.
 * A second name, filter, or an unanswered extra question leaves this route. */
export async function competitionLocationAnswer(q:string, read:JsonReader, readIntent?: ReadAssistantIntent):Promise<AssistantAnswer|undefined> {
  // An exact official ID resolves past competitions as well as future ones.
  if (!/城市|省市|举办地|地点|什么地方|哪个地方|在哪[儿里]?.{0,2}办/.test(q) || !/首日|日期|哪天|开赛|时间|几号|几月几[日号]/.test(q)) return;
  const [rows,names] = await Promise.all([read(catalog+'all_upcoming_comps.json'),read(catalog+'comp_names_zh.json')]);
  if (!Array.isArray(rows)) return;
  const input = compact(q);
  const matches = rows.flatMap((c:CalendarEntry) => {
    if (!c.id || !c.name || !c.city || !isValidIsoDate(c.start_date) || !isValidIsoDate(c.end_date)) return [];
    const name = localizeCompName(c.id,c.name,true,{date:c.start_date,resolveNameZh:n=>names[n] ?? n});
    const alias = [c.id,c.name,names[c.name],name].filter((s):s is string=>typeof s==='string' && s.length>2)
      .map(compact).sort((a,b)=>b.length-a.length).find(n=>input.includes(n));
    return alias ? [{c,name,alias}] : [];
  });
  // Short display names can be contained in a full official name. A second
  // independent occurrence still denotes a different requested competition.
  matches.sort((a,b)=>b.alias.length-a.alias.length);
  if (!matches.length) return;
  const {c,name,alias} = matches[0];
  const remainder=input.replace(catalogLead,'').replace(alias,'').replace(/^想把加进日历[，,。]/u,'');
  if(matches.slice(1).some(m=>m.alias===alias || !alias.includes(m.alias) || remainder.includes(m.alias)))return;
  const fields = /想去|我在做出行清单|我需要|请帮我核实|并附|赛事编号是|比赛名字|详情页|它的|首日|这场|举行|写上|几月几[日号]|承办|别落下|点击|点进去看|就好|可点的|一起列|具体在哪儿办|举办城市|哪儿|一起放|点名字|开赛日期|赛程表?|现场|行程|没定|点|同一行|跳到|想知道|准备订车票|这站|我在找|要能|捞一下|整理|对一下|可点|能点|比赛名请链接过去|链接过去|赛程表|哪个地方|车票|详情|我在排赛历|想在表里看到|可点击的赛事名|想收藏|收藏|查一下|查|开赛日|开始|开赛|日期|哪天|几号|哪座|哪个|什么时候|什么地方|省市|城市|举办地|地点|时间|赛历|资料|赛程卡|比赛页|赛事页|比赛名|赛事名|比赛|赛事|入口|链接|在哪里|在哪座|在哪个|在哪|哪里|哪儿|同一张表|一行表格|表格|表里|一行|点进去|点名字|放|进|看详情|列|举办|办|去|能|给出|[\p{P}\s]/gu;
  if (!fieldsOnly(remainder, fields) && !await coversCatalogRequest(q,
    `One row giving only ${name}, its official dates, city, region and competition link`, readIntent)) return;
  const href='/wca/comp/'+c.id;
  return {answer:'赛事资料',sources:[{id:'comp:'+c.id,title:name,href,read:true}],artifacts:[presentCompetitionTable({kind:'table',title:'比赛',columns:['比赛','城市','国家或地区','日期'],
    columnKinds:['text','text','country','date'],rows:[[name,competitionPlace(c.city,c.country,'zh',c.city_zh),c.country,formatDateRangeIso(c.start_date,c.end_date)]],links:[href]},'zh')]};
}

export function requestedCandidateName(q:string) {
  const candidateIntent = /同名|同音|重名|候选|(?:编号|名单).{0,4}(?:我选|我认)|确定是哪位|到底是哪位|确认对应哪个|确认(?:是哪|编号|身份)|不确定是哪|可能符合|可能的(?:人|选手)|自己挑|读音|怕对错人|不止一[位个]|好几位|选项.{0,2}挑|区分|先选对人|先确认|让我挑|哪些选手|哪几个选手/;
  if (!candidateIntent.test(q) || /成绩多少|冠军|比赛有几|对比|排名多少|参赛多少/.test(q)) return;
  const beforeHomophone = /(?:和|与)([\p{Script=Han}]{2,4})同音的/u.exec(q);
  if (beforeHomophone) return beforeHomophone[1];
  const quoted = /[“「"‘]([\p{Script=Han}]{2,4})[”」"’]/u.exec(q);
  if (quoted) return quoted[1];
  // A surname begins after the name cue and ends before a relative clause,
  // punctuation or a question particle. Never send surrounding prose to lookup.
  const introduced = /(?:读音是|名字听起来像|^查(?=[\p{Script=Han}]{2,4}——)|名字是|名字叫|名字叫作|听起来叫|听起来是|念作|提到了?|好像是|写着|听见|看到|在找|问一下|名叫|同名查询[：:]|选手\s+|查人\s+|查一下(?!听起来|名叫|叫)|叫|写|查\s*WCA\s*里的|找选手[：:]|选手名[：:]|查人[：:]|挑[：:])\s*([\p{Script=Han}]{2,4}?)(?=——|这位|的(?=[，。？,])|的\s*WCA\s*选手|的(?:人|那位|选手|候选)|[吗，。,：:；;”」"？?\s]|$)/u.exec(q);
  return introduced?.[1];
}

/** An option submits the original task with its name replaced by the chosen
 * ID. A directory-only task then ends with one confirmed profile. */
export function selectedDirectoryId(question: string, history: AssistantMessage[]) {
  const original = history.at(-2), choices = history.at(-1);
  if (original?.role !== 'user' || choices?.role !== 'assistant' || !choices.content.includes('是哪位选手')) return;
  const id = question.match(/\d{4}[A-Z]{4}\d{2}/)?.[0];
  const name = requestedCandidateName(original.content);
  if (name && id && original.content.replace(name,id) === question && choices.content.includes(id)) return id;
}

function definitionRequest(q:string) {
  // Explicit verification, expansion and page instructions use the grounded
  // glossary workflow, which retains all required sources for the answer.
  if (/查(?:站内)?百科|全称|根据.{0,12}页面|再根据/u.test(q)) return;
  const cubingContext=/术语|词典|百科|复盘|魔友|速拧|魔方|笔记|解说|教程/.test(q);
  q=q.replace(dictionaryLead,'');
  if (!/怎么理解|中文名|名词|意思|含义|解释|指什么|怎么翻|什么概念|中文对照|表达什么/.test(q) || !cubingContext)return;
  const chunks=q.match(/[A-Za-z][A-Za-z0-9'’ -]*/g)?.map(x=>x.trim());
  if(chunks?.length!==1)return;
  const term=chunks[0];
  const fields=/教练在笔记里写了|用中文讲讲|也告诉我|它叫什么|我看速拧教程遇到|能告诉我|在魔方里的|第一次在魔方社听到|词条里的|并解释|怎么理解|的时候|魔方名词|魔方术语|问个|魔友说的|遇到|一般|中文名字|名词|讲清楚|带上|按术语|中文名称|中文叫什么|中文名|中文对照|为什么叫|提到|魔方词典|翻一下|翻|名称|查一下|解说说到|这里|没学过|魔方圈|魔方里|讲这个词|中文词名|中文对照|加一句|实际表达|中文也写一下|笔记里标着|请解惑|魔方词典中|复盘笔记|是什么概念|什么概念|通常|怎么叫|对应哪个|一句|新手求教|也说一下|讲清|查个词|具体|看不懂|中文名|第一次|听到|有人|看到|写|看|复盘|是什么|这一|什么|告诉|以及|及|站内|本站|这个|词典|词条|速拧|术语名|术语|中文|词|它|意思|名称|名字|叫法|叫什么|口中|魔友|怎么说|怎么翻译|怎么翻|解释|含义|指什么|是什么|百科|请|顺便|告诉我|能用|想查一下|在|的是|的|里|和|吗|[\p{P}\s]/gu;
  return {term, complete: fieldsOnly(q.replace(term,''), fields)};
}

export function definitionSubject(q: string) {
  const request = definitionRequest(q);
  return request?.complete ? request.term : undefined;
}

export async function resolveDefinitionSubject(q: string, readIntent: ReadAssistantIntent) {
  const request = definitionRequest(q);
  if (request && (request.complete || await coversCatalogRequest(q,
    `Only the Chinese glossary name and dictionary meaning of ${request.term}`, readIntent))) return request.term;
}

/** Both numbers must have an explicit role. Minutes, FMC and multi-blind
 * cannot inherit the meaning of a timed solve in seconds. */
export function thresholdVerdict(q:string):AssistantAnswer|undefined {
  const spoken=/^(?:赛后)?(?:别人|队友|朋友)说[“「"]?差一点\s*(sub[ -]?\d+(?:\.\d+)?)[”」"]?[。？，, ]*(.+)$/i.exec(q);
  if (spoken && spoken[2].toLowerCase().includes(spoken[1].toLowerCase())) q=spoken[2];
  const directComparison=/(\d+(?:\.\d+)?)\s*秒(?:本身|整|正好)?(?:算|算不算|能叫)\s*sub[ -]?(\d+(?:\.\d+)?)\s*(?:吗|么)?[?？。]?$/i.test(q);
  if ((!directComparison && !/标签|行不行|对不对|有问题吗|达标|算不算|算达成|算进|够没够|能叫|过线|合适吗|算错|能说|算进|够到|填.*对吗/.test(q)) || /最少步|多盲|分钟|分\d|罚|DNF|平均|几把|举例|为什么.*以及/i.test(q))return;
  const terms=[...q.matchAll(/\bsub\s*[- ]?(\d+(?:\.\d+)?)\b/gi)];
  const times=[...q.matchAll(/(\d+(?:\.\d+)?)\s*秒/g)];
  if(terms.length!==1 || times.length!==1 || terms[0].index===times[0].index)return;
  if (/[-−－]\s*$/.test(q.slice(0,times[0].index))) return;
  const fields=/本身|正好|整|么|准备记成|行不行|实际|这么写|刚刚|达标没|严格界限|说明白|说明|速拧术语|速拧|含等号|叫(?=\s*(?:达标|过线))|比(?=算)|交成绩时|刚做完|今天测了一把|记了一把|进|有问题|打|标签|边界|叫作|对不对|按术语|解释一下|说说|怎么|写了|刚拧|严格不等式|离|给个|算错|他的说法|按|发动态|会不会|判断依据|有把|自己|这一把|条件是什么|朋友|的说法|他的|请判断|速拧术语|有没有|够到|解释界线|核一下|术语用法|对吗|填|刷到|跑出|够没够|定的|判断|能叫|为什么|严格线|计时|是否|过线|门槛|算进|没有|标成|合适|三阶单手|二阶|三阶|四阶|五阶|六阶|七阶|金字塔|斜转|魔表|五魔方|单次|实测|达标|算不算|这把|这次|目标|成绩|要求|临界值|等号|大家|说清|等于|算|练|时|说|我|吗|的|是|了|[\p{P}\s]/gu;
  if (!fieldsOnly(q.replace(terms[0][0],'').replace(times[0][0],''), fields)) return;
  const cutoff=Number(terms[0][1]), t=Number(times[0][1]);
  if(!Number.isFinite(cutoff)||!Number.isFinite(t)||cutoff<=0||t<=0)return;
  return {answer:`${t<cutoff?'达标':'未达标'}。sub${terms[0][1]} 要求严格低于 ${cutoff} 秒。${times[0][1]} 秒${t===cutoff?'正好等于':t<cutoff?'低于':'高于'}这个界限。`,sources:[]};
}

// Older ranking responses omit the venue. Index the published competition
// catalog once, retaining only the two location fields used in the table.
export async function readVenueIndex(read:JsonReader) {
  const rows:CalendarEntry[]=await read(catalog+'all_past_comps.json');
  return new Map(rows.filter(c=>c.id && c.city && c.country).map(c=>[c.id,{city:c.city,country:c.country}]));
}
